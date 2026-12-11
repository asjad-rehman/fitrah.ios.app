"""Run with: python3 -m unittest tools/test_qaf.py  (no key and no network needed)"""
import importlib.util
import io
import json
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

spec = importlib.util.spec_from_file_location("qaf", Path(__file__).with_name("qaf.py"))
qaf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(qaf)

# The documented shape: https://docs.qaf.ai/reference/passages/search-passages
HIT = {
    "id": "00000000-0000-0000-0000-000000000000", "title": "Test book, vol. 4, p. 233",
    "url": "https://qaf.ai/p/test", "turathUrl": "https://app.turath.io/test", "text": "الكلام الطيب صدقة",
    "pages": [{"vol": "4", "page": 233}],
    "book": {"id": "b", "title": "Test", "titleArabic": "كتاب"},
    "author": {"id": 1, "name": "Author", "nameArabic": "مؤلف"}, "versionId": 1, "sequenceNumber": 2,
}


def refused(code, reason=None, retry=None):
    body = json.dumps({"code": "x", "status": code, "message": "", "data": {"reason": reason}}).encode()
    return urllib.error.HTTPError("u", code, "", {"Retry-After": retry} if retry else {}, io.BytesIO(body))


def answered(data):
    reply = mock.MagicMock()
    reply.__enter__.return_value.read.return_value = json.dumps(data).encode()
    return reply


class Search(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        patch = mock.patch.object(qaf, "CACHE", self.folder)
        patch.start()
        self.addCleanup(patch.stop)
        self.waits = []

    def run_search(self, *replies):
        with mock.patch("urllib.request.urlopen", side_effect=replies) as call:
            found = qaf.search("سؤال", ["creed"], pause=self.waits.append, token=lambda: "qaf_sk_test")
        return found, call

    def test_sends_only_documented_fields_and_saves_the_answer(self):
        found, call = self.run_search(answered({"results": [HIT]}))
        sent = json.loads(call.call_args[0][0].data)
        self.assertEqual(sent, {"query": "سؤال", "limit": 20, "locale": "ar", "filters": {"genres": ["creed"]}})
        self.assertEqual(found, [HIT])
        again, call = self.run_search()
        self.assertEqual(again, [HIT])
        call.assert_not_called()

    def test_never_saves_the_key(self):
        self.run_search(answered({"results": [HIT]}))
        self.assertNotIn("qaf_sk_", "".join(f.read_text() for f in self.folder.iterdir()))

    def test_waits_out_the_minute_limit(self):
        found, _ = self.run_search(refused(429, "minute", "7"), answered({"results": []}))
        self.assertEqual(found, [])
        self.assertEqual(self.waits[0], 8)

    def test_stops_when_the_week_is_used_or_the_key_is_refused(self):
        for reply, words in [(refused(429, "week", "9999"), "used up"), (refused(401), "did not accept"),
                             (refused(429, "invalid_keys"), "did not accept"), (answered({}), "shape")]:
            with self.assertRaisesRegex(qaf.QafError, words):
                self.run_search(reply)
        self.assertEqual(self.waits, [])


class Compare(unittest.TestCase):
    def test_ignores_vowels_and_spelling_but_not_words(self):
        self.assertEqual(qaf.compare("إِنَّ الصِّدْقَ يَهْدِي", "قال إن الصدق يهدى إلى البر")[0], 1)
        score, missing, extra = qaf.compare("الصدق يهدي إلى البر", "الكذب يهدي إلى البر")
        self.assertEqual((score, missing, extra), (0.75, ["الصدق"], []))
        self.assertEqual(qaf.compare("الصدق", "")[0], 0)

    def test_shows_a_word_the_book_has_and_we_dropped(self):
        score, missing, extra = qaf.compare("بني الإسلام خمس", "قال بني الإسلام على خمس شهادة")
        self.assertEqual((score, missing, extra), (1, [], ["علي"]))

    def test_words_scattered_through_a_page_are_not_a_match(self):
        ours = "من صام رمضان ثم اتبعه ستا"
        gap = " كلمة اخرى بعيدة جدا" * 12
        page = gap.join(ours.split())
        self.assertLess(qaf.compare(ours, page)[0], 0.5)
        self.assertEqual(qaf.compare(ours, gap + " " + ours + gap)[0], 1)

    def test_looks_in_every_book_when_the_cited_one_does_not_match(self):
        asked = []

        def find(query, books):
            asked.append(books)
            return [] if books else [HIT]

        ranked = qaf.best({"book": "tahawi", "arabic": HIT["text"]}, find)
        self.assertEqual(asked, [["tahawi"], None])
        self.assertEqual(ranked[0][0], 1)
        self.assertIn("vol. 4, p. 233", qaf.where(ranked[0][3]))

    def test_names_every_page_when_the_exact_one_is_not_marked(self):
        ours = {"arabic": "الكلام الطيب صدقة"}
        two = {"pages": [{"vol": "4", "page": 8}, {"vol": "4", "page": 9}]}
        marked = {**two, "text": "باب في الأدب ⦗٩⦘ الكلام الطيب صدقة"}
        unmarked = {**two, "text": "باب في الأدب الكلام الطيب صدقة"}
        self.assertEqual(qaf.printed_pages(ours, marked)["pages"], [9])
        self.assertEqual(qaf.printed_pages(ours, unmarked)["pages"], [8, 9])
        self.assertEqual(qaf.printed_pages(ours, HIT)["pages"], [233])


if __name__ == "__main__":
    unittest.main()
