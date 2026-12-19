# Generate missing clips for a JSON list of lines (cloned voice, ElevenLabs). Usage: python3 tools/gen_narration_gan.py lines.json
# Lines of 3+ words are sent without niqqud (shira: full niqqud on whole sentences sounds worse).
import json, os, re, sys, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_narration import key, ROOT, OUT
import gen_narration_eleven as E
NQ = re.compile(r'[\u0591-\u05C7]')
lines = json.load(open(sys.argv[1]))
orig = E.speech_text
def st(t):  # her preference: full niqqud on whole sentences sounds worse; keep it only for short bits
    return orig(NQ.sub('', t) if len(t.split()) >= 3 else t)
E.speech_text = st
todo = [(key(t), t) for t in lines]
def job(kt):
    k, t = kt
    ok = E.tts(t, os.path.join(OUT, k + '.mp3'))
    print('ok ' if ok else 'ERR', k, t[:40], flush=True); return ok
with cf.ThreadPoolExecutor(3) as ex: res = list(ex.map(job, todo))
man = json.load(open(os.path.join(ROOT, 'public/audio/manifest.json')))
for k, _ in todo:
    if os.path.exists(os.path.join(OUT, k + '.mp3')): man[k] = 1
json.dump(man, open(os.path.join(ROOT, 'public/audio/manifest.json'), 'w'))
print('done', sum(res), 'of', len(res))
