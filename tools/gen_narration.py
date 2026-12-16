#!/usr/bin/env python3
"""Generate Hebrew narration clips with xAI text-to-speech.

  node tools/dump_content.mjs          # writes tools/.content.json (all narration texts)
  python3 tools/gen_narration.py       # generates public/audio/v/<key>.mp3 + public/audio/manifest.json

Each clip key is FNV-1a(UTF-8(NFC(text))) – identical to clipKey() in src/audio/narrator.ts, so any
pre-recorded MP3 named that way is used automatically. To replace the synthetic voice with real
recordings, drop MP3 files with the same names into public/audio/v/ (see docs/narration-script.md).
Options: --verify  transcribe word/sentence clips back (speech-to-text) and report mismatches.
"""
import json, os, re, subprocess, sys, tempfile, unicodedata, concurrent.futures as cf
import requests

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "audio", "v")
VOICE = os.environ.get("VOICE", "cosmo")
PITCH = float(os.environ.get("PITCH", "1.12"))   # >1 = higher, cuter voice for Otti
HEAD = {"Authorization": "Bearer " + os.environ.get("XAI_API_KEY", "proxy")}


def norm(t):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", t)).strip()


def key(t):
    h = 0x811C9DC5
    for b in norm(t).encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def tts(text, dst):
    for attempt in range(3):
        try:
            r = requests.post("https://api.x.ai/v1/tts", headers=HEAD, timeout=120,
                              json={"text": norm(text), "voice_id": VOICE, "language": "he"})
            if r.status_code == 200 and len(r.content) > 500:
                with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as f:
                    f.write(r.content)
                    raw = f.name
                af = (f"asetrate=24000*{PITCH},aresample=24000,atempo={1 / PITCH:.4f},"
                      "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,"
                      "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,"
                      "loudnorm=I=-16:TP=-1.5:LRA=11")
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", af, "-ac", "1", "-ar", "24000",
                                "-b:a", "64k", dst], check=True)
                os.unlink(raw)
                return True
            print("  !", r.status_code, r.text[:120], flush=True)
        except Exception as e:
            print("  !", e, flush=True)
    return False


def stt(path):
    with open(path, "rb") as f:
        r = requests.post("https://api.x.ai/v1/stt", headers=HEAD, files={"file": f}, data={"language": "he"}, timeout=120)
    return r.json().get("text", "") if r.status_code == 200 else ""


def plain(t):
    return re.sub(r"[^א-ת ]", "", t).strip()


if __name__ == "__main__":
    items = json.load(open(os.path.join(ROOT, "tools", ".content.json")))["narration"]
    os.makedirs(OUT, exist_ok=True)
    todo = [it for it in items if not os.path.exists(os.path.join(OUT, key(it["text"]) + ".mp3"))]
    print(f"{len(items)} clips, {len(todo)} to generate", flush=True)

    def job(it):
        return it, tts(it["text"], os.path.join(OUT, key(it["text"]) + ".mp3"))

    with cf.ThreadPoolExecutor(int(os.environ.get("JOBS", "8"))) as ex:
        for i, (it, ok) in enumerate(ex.map(job, todo)):
            if i % 50 == 0 or not ok:
                print(f"[{i + 1}/{len(todo)}] {'ok' if ok else 'FAILED'} {it['text'][:40]}", flush=True)

    manifest = {key(it["text"]): 1 for it in items if os.path.exists(os.path.join(OUT, key(it["text"]) + ".mp3"))}
    json.dump(manifest, open(os.path.join(ROOT, "public", "audio", "manifest.json"), "w"))
    # human-readable recording script
    os.makedirs(os.path.join(ROOT, "docs"), exist_ok=True)
    with open(os.path.join(ROOT, "docs", "narration-script.md"), "w", encoding="utf-8") as f:
        f.write("# תסריט קריינות – אותי\n\nכל שורה: שם קובץ (`public/audio/v/<key>.mp3`) | סוג | טקסט.\n"
                "להחלפת הקול הסינתטי בהקלטה אמיתית – הקליטו את הטקסט ושמרו בשם הקובץ המופיע.\n\n| קובץ | סוג | טקסט |\n|---|---|---|\n")
        for it in sorted(items, key=lambda x: x["kind"]):
            f.write(f"| {key(it['text'])}.mp3 | {it['kind']} | {it['text']} |\n")
    print("manifest:", len(manifest), "clips")

    if "--verify" in sys.argv:
        check = [it for it in items if it["kind"] in ("word", "sentence", "story") and len(plain(it["text"])) >= 3]
        bad = []

        def v(it):
            got = plain(stt(os.path.join(OUT, key(it["text"]) + ".mp3")))
            return it, got

        with cf.ThreadPoolExecutor(8) as ex:
            for it, got in ex.map(v, check):
                want = plain(it["text"])
                if got.replace(" ", "") != want.replace(" ", ""):
                    bad.append((it["text"], got))
        with open(os.path.join(ROOT, "docs", "narration-verify.md"), "w", encoding="utf-8") as f:
            f.write(f"# בדיקת קריינות אוטומטית (תמלול חוזר)\n\nנבדקו {len(check)} קטעים; {len(bad)} שונים מהטקסט.\n"
                    "שוני אינו בהכרח שגיאה (מנוע התמלול כותב לפעמים כתיב מלא או מילה דומה), אך כדאי להאזין להם.\n\n| טקסט | תמלול |\n|---|---|\n")
            for t, g in bad:
                f.write(f"| {t} | {g} |\n")
        print("verify: mismatches", len(bad), "of", len(check))
