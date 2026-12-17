#!/usr/bin/env python3
"""Regenerate the narration clips with an ElevenLabs voice (shira's cloned voice "oti").

  node tools/dump_content.mjs
  python3 tools/gen_narration_eleven.py            # all clips -> public/audio/v/*.mp3 + manifest.json
  python3 tools/gen_narration_eleven.py --missing  # only clips that do not exist yet
  python3 tools/gen_narration_eleven.py --older-than <unix time>  # resume: redo clips older than that
  python3 tools/gen_narration_eleven.py --only "טקסט" ["טקסט" ...]   # redo specific lines

Needs the API key: an `xi-api-key` header for api.elevenlabs.io (stored as a network secret in the
cloud environment, or set ELEVEN_API_KEY locally). Model eleven_v3 (the one that speaks Hebrew).
Cost: about 1 credit per character, ~24k credits for the whole game.
Pronunciation fixes (e.g. the name אותי -> "Oti") come from speech_text() in gen_narration_edge.py.
"""
import concurrent.futures as cf, json, os, subprocess, sys, tempfile, time
import requests
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_narration import key, ROOT, OUT  # noqa: E402
from gen_narration_edge import speech_text, AF  # noqa: E402

VOICE = os.environ.get("ELEVEN_VOICE", "xnTckEoe57Nc5H4ZaEVP")  # "oti" (shira's clone)
MODEL = os.environ.get("ELEVEN_MODEL", "eleven_v3")
SETTINGS = {"stability": 0.5, "similarity_boost": 1.0}  # "natural" (shira's pick 2026-12-17: best pronunciation)
HEAD = {"xi-api-key": os.environ["ELEVEN_API_KEY"]} if os.environ.get("ELEVEN_API_KEY") else {}
# Clips edited by hand (shira approved them); a full run leaves them alone. eeccf640 = "צֵירֵה" alone,
# cut from the sentence clip 05356518 (4.63s-5.20s), because the voice never said the word right on its own.
KEEP = {"eeccf640"}
JOBS = int(os.environ.get("JOBS", "3"))  # Starter plan allows 3 parallel requests


def clean(raw, dst):
    """Trim silence, then normalise loudness. Two ffmpeg runs: silenceremove followed by loudnorm in one
    filter chain sometimes hangs forever (ffmpeg bug), so the trimmed audio goes through a wav file."""
    trim, norm_ = AF.rsplit(",loudnorm", 1)
    wav = raw + ".wav"
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", raw, "-af", trim, wav], check=True, timeout=60)
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", wav, "-af", "loudnorm" + norm_, "-ac", "1",
                    "-ar", "24000", "-b:a", "64k", dst], check=True, timeout=60)
    os.unlink(wav)


def tts(text, dst):
    for attempt in range(5):
        try:
            r = requests.post(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128",
                              headers=HEAD, timeout=180,
                              json={"text": speech_text(text), "model_id": MODEL, "language_code": "he", "voice_settings": SETTINGS})
            if r.status_code == 200 and len(r.content) > 500:
                with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as f:
                    f.write(r.content)
                    raw = f.name
                clean(raw, dst)
                os.unlink(raw)
                return True
            print("  !", r.status_code, r.text[:160], flush=True)
            if r.status_code in (401, 402, 403):
                return False  # key / quota problem: retrying will not help
        except Exception as e:
            print("  !", type(e).__name__, e, flush=True)
        time.sleep(3 + attempt * 5)
    return False


if __name__ == "__main__":
    items = json.load(open(os.path.join(ROOT, "tools", ".content.json")))["narration"]
    uniq = {}
    for it in items:
        uniq.setdefault(key(it["text"]), it["text"])
    if "--only" in sys.argv:
        want = set(sys.argv[sys.argv.index("--only") + 1:])
        todo = [(k, t) for k, t in uniq.items() if t in want]
    elif "--missing" in sys.argv:
        todo = [(k, t) for k, t in uniq.items() if not os.path.exists(os.path.join(OUT, k + ".mp3"))]
    elif "--older-than" in sys.argv:  # resume a stopped run: redo clips not written since this unix time
        since = float(sys.argv[sys.argv.index("--older-than") + 1])
        def fresh(k):
            f = os.path.join(OUT, k + ".mp3")
            return os.path.exists(f) and os.path.getsize(f) > 500 and os.path.getmtime(f) >= since
        todo = [(k, t) for k, t in uniq.items() if not fresh(k)]
    else:
        todo = list(uniq.items())
    if "--only" not in sys.argv:
        todo = [(k, t) for k, t in todo if k not in KEEP]
    print(f"{len(uniq)} clips, generating {len(todo)} (~{sum(len(speech_text(t)) for _, t in todo)} chars)", flush=True)
    failed = []
    with cf.ThreadPoolExecutor(JOBS) as ex:
        for i, ((k, t), ok) in enumerate(zip(todo, ex.map(lambda kt: tts(kt[1], os.path.join(OUT, kt[0] + ".mp3")), todo))):
            if not ok:
                failed.append(t)
            if (i + 1) % 100 == 0:
                print(f"[{i + 1}/{len(todo)}]", flush=True)
    manifest = {k: 1 for k in uniq if os.path.exists(os.path.join(OUT, k + ".mp3"))}
    json.dump(manifest, open(os.path.join(ROOT, "public", "audio", "manifest.json"), "w"))
    print("manifest:", len(manifest), "clips; failed:", len(failed))
    for t in failed:
        print("  FAILED", t)
