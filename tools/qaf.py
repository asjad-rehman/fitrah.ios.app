#!/usr/bin/env python3
"""Look up classical books through Qaf while writing lessons. A development tool only.

Nothing here ships in the app, and a match is never an approval: a scholar still reviews
every lesson. Only text from books, or a question about them, may be sent. Qaf passes
searches on to other companies, so never send anything about a person.

Store the key once. It goes into the macOS Keychain, never into a file or a command:
    security add-generic-password -a "$USER" -s sabilo-qaf -w

    python3 tools/qaf.py search "وضع اليدين في الصلاة" --genre hanbali-fiqh
    python3 tools/qaf.py check            # every Arabic passage the app quotes
    python3 tools/qaf.py check riyad      # one group
    python3 tools/qaf.py check --save     # and record the pages for the review document

Results are kept in dist/qaf (ignored by git), so repeating a search is free.
"""
import argparse
import difflib
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "dist" / "qaf"
PRINTED = ROOT / "apps" / "mobile" / "tools" / "printed.json"
API = os.environ.get("QAF_API", "https://api.qaf.ai/v1")
WEEKLY = 2500
# The printed books our passages are cited from, by Qaf book ID (looked up 2026-12-11).
BOOKS = {
    "riyad": "e00bbfbb-b2d2-551a-b6e3-5776189010da",
    "bukhari": "f66e9fd8-0e7a-5185-857b-020567db2646",
    "tahawi": "1b010809-0da3-52ab-8e14-7756c76b4a71",  # only the creed's own words, not the notes
    "qurtubi": "1a428049-5e7a-57f9-bcfc-f3291fe5ad9a",
    "ihya": "dbafcbaa-78d9-53b6-9126-ac447d067f25",
    "ibn-rushd": "3e6bc278-9f55-5b5c-88d6-a59f163b7e33",
    "sarakhsi": "29abc869-4c6c-5de9-b4a5-09477c649a2f",
    "wasit": "378a99d3-2ed7-56ef-a74b-18fe15cb5c0b",
    "mughni": "6c65dbe3-5196-50d8-913e-863d4455ff9b",
    "khiraqi": "2a45b728-7da1-5c43-a0cb-1660c0a4425e",
    "zad": "ed46465f-15ee-545f-adb2-9739b554d87a",
    "rawd": "d09b5df5-7c0d-5173-8ad2-204e6ede60a0",
    "nur-al-idah": "736bd14a-e7e3-52e8-ab6f-4f07e4aa9f3f",
    "hidayah": "ba1f5303-5a3d-5bee-a33d-3c321de667d6",
    "risalah": "f6c5a539-895b-5067-99e9-a94efedf1e1c",
    "mudawwanah": "e4b08507-bd01-5f0d-8672-3b2ca112f923",
    "majmu": "d63cbfce-8dcb-52c0-8364-abad51f30686",
    "muslim": "96426ae3-0ba2-5af9-8687-18b9e190b99b",
}


class QafError(Exception):
    """Something the person running the tool can act on."""


def key() -> str:
    found = subprocess.run(
        ["security", "find-generic-password", "-s", "sabilo-qaf", "-w"],
        capture_output=True, text=True, check=False,
    )
    value = found.stdout.strip()
    if not value.startswith("qaf_sk_"):
        raise QafError("No Qaf key in the Keychain. See the top of tools/qaf.py.")
    return value


def search(query, genres=None, limit=20, pause=time.sleep, token=key, books=None):
    """One search. Cached, kept under the minute limit, and never retried blindly."""
    body = {"query": query[:2000], "limit": limit, "locale": "ar"}
    if genres or books:
        body["filters"] = {
            **({"genres": genres} if genres else {}),
            **({"bookIds": [BOOKS.get(b, b) for b in books]} if books else {}),
        }
    raw = json.dumps(body, ensure_ascii=False, sort_keys=True).encode()
    saved = CACHE / f"{hashlib.sha256(raw).hexdigest()[:24]}.json"
    if saved.exists():
        return json.loads(saved.read_text())["results"]
    for attempt in range(3):
        request = urllib.request.Request(
            f"{API}/search", data=raw, method="POST",
            headers={"Authorization": f"Bearer {token()}", "Content-Type": "application/json",
                     "User-Agent": "source-check/1"},
        )
        try:
            with urllib.request.urlopen(request, timeout=40) as reply:
                data = json.loads(reply.read())
            if not isinstance(data.get("results"), list):
                raise QafError("Qaf answered in a shape this tool does not know.")
            CACHE.mkdir(parents=True, exist_ok=True)
            saved.write_text(json.dumps(data, ensure_ascii=False))
            pause(1.1)
            return data["results"]
        except urllib.error.HTTPError as error:
            try:
                detail = json.loads(error.read() or b"{}")
            except ValueError:
                detail = {}
            reason = (detail.get("data") or {}).get("reason")
            if error.code == 429 and reason == "minute" and attempt < 2:
                pause(int(error.headers.get("Retry-After") or 30) + 1)
                continue
            if error.code == 429 and reason == "week":
                raise QafError(f"This week's {WEEKLY} searches are used up.") from None
            if error.code in (401, 403) or reason == "invalid_keys":
                raise QafError("Qaf did not accept the key.") from None
            raise QafError(f"Qaf refused the search ({error.code} {detail.get('code', '')}).") from None
        except (urllib.error.URLError, TimeoutError) as error:
            raise QafError(f"Could not reach Qaf: {error}") from None
    raise QafError("Qaf is busy. Try again in a minute.")


def plain(text):
    """Letters only: no vowel marks, punctuation or spelling variants of the same letter."""
    text = re.sub(r"صل[ىي] الله عليه و ?سلم|رض[ىي] الله (?:تعال[ىي] )?عنه(?:ما|م|ا)?|ﷺ", " ", bare(text))
    return " ".join(re.findall(r"[ء-ي]+", text))


def bare(text):
    text = re.sub(r"[ؐ-ًؚ-ٰٟۖ-ۭـ]", "", text)
    return re.sub("[أإآٱ]", "ا", text).replace("ى", "ي").replace("ة", "ه").replace("ئ", "ء").replace("ؤ", "ء")


def compare(ours, theirs):
    """How closely a passage matches: the share of our words it has, ours only, theirs only.

    Only one stretch of their text counts, about as long as ours. Otherwise common words
    scattered through a long page would add up to a match that is not there. "Theirs only"
    is what the book has between our first and last words, so a dropped word shows up.
    """
    a, b = plain(ours).split(), plain(theirs).split()
    if not a or not b:
        return 0.0, a, []
    longest = difflib.SequenceMatcher(None, a, b, autojunk=False).find_longest_match(0, len(a), 0, len(b))
    if not longest.size:
        return 0.0, a, []
    slack = len(a) // 4 + 3
    start = max(0, longest.b - longest.a - slack)
    stretch = b[start : longest.b - longest.a + len(a) + slack]
    blocks = [m for m in difflib.SequenceMatcher(None, a, stretch, autojunk=False).get_matching_blocks() if m.size]
    mine = {i for m in blocks for i in range(m.a, m.a + m.size)}
    book = {i for m in blocks for i in range(m.b, m.b + m.size)}
    extra = [stretch[i] for i in range(min(book), max(book) + 1) if i not in book]
    return len(mine) / len(a), [w for i, w in enumerate(a) if i not in mine], extra


def where(hit):
    pages = ", ".join(f"vol. {p.get('vol')}, p. {p.get('page')}" for p in hit.get("pages") or [])
    return f"{hit['book'].get('titleArabic') or hit['book'].get('title')}, {hit['author'].get('nameArabic') or hit['author'].get('name')}. {pages}"


def printed_pages(passage, hit):
    """The pages our words fall on. Qaf usually marks where a new page starts inside the text.

    Where a mark is missing the exact page cannot be known, so every page of the hit is given.
    """
    first = (hit.get("pages") or [{}])[0]
    page, vol, text = first.get("page"), first.get("vol"), hit.get("text", "")
    pieces = re.split(r"⦗([٠-٩]+)⦘", text)
    every = sorted({p["page"] for p in hit.get("pages") or [] if p.get("page")})
    if len(pieces[1::2]) < len(every) - 1:
        return {"vol": vol, "pages": every}
    starts, words = [(0, page)], len(plain(pieces[0]).split())
    for number, piece in zip(pieces[1::2], pieces[2::2]):
        starts.append((words, int(number.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")))))
        words += len(plain(piece).split())
    a, b = plain(passage["arabic"]).split(), plain(" ".join(pieces[0::2])).split()
    longest = difflib.SequenceMatcher(None, a, b, autojunk=False).find_longest_match(0, len(a), 0, len(b))
    begin, end = longest.b - longest.a, longest.b - longest.a + len(a) - 1
    on = [n for i, (at, n) in enumerate(starts) if at <= end and (i + 1 == len(starts) or starts[i + 1][0] > begin)]
    return {"vol": vol, "pages": sorted(set(on)) or [page]}


def numbered(passage, hits):
    """For a numbered hadith, prefer the place in the book that carries our number."""
    wanted = re.search(r"hadith (\d+)", passage["label"])
    if not wanted:
        return hits[0]
    top = [h for h in hits if h[0] >= 0.9]
    for row in top:
        text = re.sub("[\u200e\u200f]", "", row[3]["text"].translate(str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")))
        parts = re.split(r"(?m)^\s*(?:\d+\s*/\s*)?(\d{1,4})\s*[-–]", text)
        for number, body in zip(parts[1::2], parts[2::2]):
            if number == wanted.group(1) and compare(passage["arabic"], body)[0] >= 0.85:
                return row
    return hits[0]


def passages():
    node = os.environ.get("NODE", "node")
    done = subprocess.run(
        [node, "--import", "./src/__tests__/ts-resolver.mjs", "tools/passages.ts"],
        cwd=ROOT / "apps" / "mobile", capture_output=True, text=True, check=False,
    )
    if done.returncode:
        raise QafError("Could not read the passages: " + done.stderr.strip()[-300:])
    return json.loads(done.stdout)


def best(passage, find=search):
    """The closest passages, best first. Looks in the cited book, then in every book."""
    ranked = []
    for books in [[passage["book"]], None]:
        if books is None and ranked and ranked[0][0] >= 0.9:
            break
        hits = find(passage["arabic"], books=books)
        ranked += [(*compare(passage["arabic"], h.get("text", "")), h) for h in hits]
        ranked.sort(key=lambda row: (-row[0], len(row[2])))
    return ranked


def check(groups, save=False):
    todo = [p for p in passages() if not groups or p["group"] in groups]
    found = {}
    lines = ["# Passages checked against Qaf", "", "A match is evidence for the reviewer, not approval.", ""]
    tally = {"same words": 0, "nearly": 0, "not found": 0}
    for p in todo:
        ranked = best(p)
        score, missing, extra, hit = numbered(p, ranked) if ranked else (0, [], [], None)
        verdict = "same words" if score >= 0.995 and not extra else "nearly" if score >= 0.8 else "not found"
        tally[verdict] += 1
        if hit and score >= 0.8:
            place = printed_pages(p, hit)
            url = hit.get("turathUrl") or hit.get("url")
            found[p["id"]] = {
                "book": hit["book"].get("titleArabic"), **place,
                "url": re.sub(r"(print_page=\d+%2C)\d+$", rf"\g<1>{place['pages'][0]}", url),
                "result": verdict,
                **({"oursOnly": missing} if missing else {}), **({"bookOnly": extra} if extra else {}),
            }
        same = hit and hit["book"]["id"] == BOOKS[p["book"]]
        lines.append(f"## {p['id']} {p['label']}".rstrip())
        lines.append(f"{verdict} ({score:.0%})" + (f": {where(hit)} <{hit.get('turathUrl') or hit.get('url')}>" if hit else ""))
        if hit and missing:
            lines.append("Ours only: " + " ".join(missing))
        if extra:
            lines.append("The book only: " + " ".join(extra))
        lines += ["", "> " + p["arabic"], ""]
        note = "" if same or not hit else f"  (only in {hit['book'].get('titleArabic')})"
        print(f"{verdict:11} {score:4.0%}  {p['id']}{'  ours only: ' + ' '.join(missing) if missing else ''}{'  book only: ' + ' '.join(extra) if extra else ''}{note}", flush=True)
    CACHE.mkdir(parents=True, exist_ok=True)
    report = CACHE / "report.md"
    report.write_text("\n".join(lines))
    if save:
        PRINTED.write_text(json.dumps(found, ensure_ascii=False, indent=2) + "\n")
    print(", ".join(f"{n} {name}" for name, n in tally.items()), f"-> {report.relative_to(ROOT)}")


def main(argv=None):
    parser = argparse.ArgumentParser(description="Look up classical books through Qaf.")
    sub = parser.add_subparsers(dest="do", required=True)
    s = sub.add_parser("search")
    s.add_argument("query")
    s.add_argument("--genre", action="append", help="e.g. hanbali-fiqh, creed, hadith-collections")
    s.add_argument("--book", action="append", help="a name from BOOKS in this file, or a Qaf book ID")
    s.add_argument("--limit", type=int, default=5, choices=range(1, 21), metavar="1-20")
    c = sub.add_parser("check")
    c.add_argument("group", nargs="*")
    c.add_argument("--save", action="store_true", help="record volumes and pages for the review document")
    args = parser.parse_args(argv)
    try:
        if args.do == "check":
            check(args.group, args.save)
        else:
            for hit in search(args.query, args.genre, args.limit, books=args.book):
                print(f"{where(hit)}\n{hit.get('turathUrl') or hit.get('url')}\n{hit.get('text', '').strip()}\n")
    except QafError as error:
        sys.exit(str(error))


if __name__ == "__main__":
    main()
