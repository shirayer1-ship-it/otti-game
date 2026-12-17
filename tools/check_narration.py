#!/usr/bin/env python3
"""Transcribe narration clips with ElevenLabs speech-to-text and list clips whose words differ from the text.

  python3 tools/check_narration.py [--min-chars 12] > report.txt

Catches dropped, added or garbled words (not wrong vowels: the transcript is unvoweled).
Only sentences (>= --min-chars letters) are checked; single syllables/words are too short to judge.
"""
import concurrent.futures as cf, difflib, json, os, re, sys
import requests
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_narration import key, ROOT, OUT  # noqa: E402
from gen_narration_eleven import HEAD  # noqa: E402

MIN = int(sys.argv[sys.argv.index("--min-chars") + 1]) if "--min-chars" in sys.argv else 12


def words(s):
    s = re.sub(r"[\u0591-\u05C7]", "", s)
    s = re.sub(r"[^\u05D0-\u05EAa-zA-Z ]", " ", s)
    s = re.sub(r"\b(Oti|אוטי|אותי)\b", "אותי", s)
    return [re.sub(r"[וי]", "", w) for w in s.split()]  # ignore full/defective spelling differences


def stt(path):
    for _ in range(4):
        try:
            r = requests.post("https://api.elevenlabs.io/v1/speech-to-text", headers=HEAD, timeout=120,
                              files={"file": open(path, "rb")}, data={"model_id": "scribe_v1", "language_code": "heb"})
            if r.status_code == 200:
                return r.json().get("text", "")
        except Exception:
            pass
    return None


if __name__ == "__main__":
    items = json.load(open(os.path.join(ROOT, "tools", ".content.json")))["narration"]
    uniq = {}
    for it in items:
        uniq.setdefault(key(it["text"]), it["text"])
    todo = [(k, t) for k, t in uniq.items() if len(re.sub(r"[^\u05D0-\u05EA]", "", t)) >= MIN]
    print(f"checking {len(todo)} clips", file=sys.stderr)
    def one(kt):
        k, t = kt
        return k, t, stt(os.path.join(OUT, k + ".mp3"))
    bad = []
    with cf.ThreadPoolExecutor(4) as ex:
        for k, t, heard in ex.map(one, todo):
            if heard is None:
                bad.append((0, k, t, "(no transcript)")); continue
            a, b = words(t), words(heard)
            r = difflib.SequenceMatcher(None, a, b).ratio()
            if r < 1:
                bad.append((r, k, t, heard))
    bad.sort()
    for r, k, t, h in bad:
        print(f"{r:.2f} {k}\n  text:  {t}\n  heard: {h}")
    print(f"{len(bad)} of {len(todo)} differ", file=sys.stderr)
