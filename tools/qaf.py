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
API = os.environ.get("QAF_API", "https://api.qaf.ai/v1")
WEEKLY = 2500
# Where each group of passages should be found. Widened automatically if nothing matches.
GENRES = {"tahawi": ["creed"], "riyad": ["hadith-collections"], "bukhari": ["hadith-collections"]}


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


def search(query, genres=None, limit=10, pause=time.sleep, token=key):
    """One search. Cached, kept under the minute limit, and never retried blindly."""
    body = {"query": query[:2000], "limit": limit, "locale": "ar"}
    if genres:
        body["filters"] = {"genres": genres}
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
    """The share of our words found together in the passage, and the words that differ.

    Only one stretch of their text counts, about as long as ours. Otherwise common words
    scattered through a long page would add up to a match that is not there.
    """
    a, b = plain(ours).split(), plain(theirs).split()
    if not a or not b:
        return 0.0, a
    longest = difflib.SequenceMatcher(None, a, b, autojunk=False).find_longest_match(0, len(a), 0, len(b))
    if not longest.size:
        return 0.0, a
    slack = len(a) // 4 + 3
    start = max(0, longest.b - longest.a - slack)
    stretch = b[start : longest.b - longest.a + len(a) + slack]
    blocks = difflib.SequenceMatcher(None, a, stretch, autojunk=False).get_matching_blocks()
    found = {i for m in blocks for i in range(m.a, m.a + m.size)}
    return len(found) / len(a), [w for i, w in enumerate(a) if i not in found]


def where(hit):
    pages = ", ".join(f"vol. {p.get('vol')}, p. {p.get('page')}" for p in hit.get("pages") or [])
    return f"{hit['book'].get('titleArabic') or hit['book'].get('title')}, {hit['author'].get('nameArabic') or hit['author'].get('name')}. {pages}"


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
    """The closest passages, best first. Tries the expected genre, then every book."""
    ranked = []
    for genres in [GENRES.get(passage["group"]), None]:
        if genres is None and ranked and ranked[0][0] >= 0.9:
            break
        hits = find(passage["arabic"], genres)
        ranked += [(*compare(passage["arabic"], h.get("text", "")), h) for h in hits]
        ranked.sort(key=lambda row: -row[0])
    return ranked


def check(groups):
    todo = [p for p in passages() if not groups or p["group"] in groups]
    lines = ["# Passages checked against Qaf", "", "A match is evidence for the reviewer, not approval.", ""]
    tally = {"same words": 0, "nearly": 0, "not found": 0}
    for p in todo:
        ranked = best(p)
        score, missing, hit = ranked[0] if ranked else (0, [], None)
        verdict = "same words" if score >= 0.995 else "nearly" if score >= 0.8 else "not found"
        tally[verdict] += 1
        lines.append(f"## {p['id']} {p['label']}".rstrip())
        lines.append(f"{verdict} ({score:.0%})" + (f": {where(hit)} <{hit.get('turathUrl') or hit.get('url')}>" if hit else ""))
        if hit and missing:
            lines.append("Ours only: " + " ".join(missing))
        lines += ["", "> " + p["arabic"], ""]
        print(f"{verdict:11} {score:4.0%}  {p['id']}", flush=True)
    CACHE.mkdir(parents=True, exist_ok=True)
    report = CACHE / "report.md"
    report.write_text("\n".join(lines))
    print(", ".join(f"{n} {name}" for name, n in tally.items()), f"-> {report.relative_to(ROOT)}")


def main(argv=None):
    parser = argparse.ArgumentParser(description="Look up classical books through Qaf.")
    sub = parser.add_subparsers(dest="do", required=True)
    s = sub.add_parser("search")
    s.add_argument("query")
    s.add_argument("--genre", action="append", help="e.g. hanbali-fiqh, creed, hadith-collections")
    s.add_argument("--limit", type=int, default=5, choices=range(1, 21), metavar="1-20")
    c = sub.add_parser("check")
    c.add_argument("group", nargs="*")
    args = parser.parse_args(argv)
    try:
        if args.do == "check":
            check(args.group)
        else:
            for hit in search(args.query, args.genre, args.limit):
                print(f"{where(hit)}\n{hit.get('turathUrl') or hit.get('url')}\n{hit.get('text', '').strip()}\n")
    except QafError as error:
        sys.exit(str(error))


if __name__ == "__main__":
    main()
