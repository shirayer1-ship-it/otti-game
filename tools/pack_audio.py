#!/usr/bin/env python3
"""Pack the narration clips of a build into a few files, for hosts that limit file counts.
Usage: python3 tools/pack_audio.py dist [packs=8]
Writes dist/audio/packs/p<n>.mp3 + dist/audio/packs.json and removes dist/audio/v/.
The game (src/audio/narrator.ts) uses the packs when packs.json exists, else the single clips.
(Renamed from pack-index.json when the voice changed, so old cached game code never pairs new offsets with old packs.)"""
import hashlib, json, os, shutil, sys
dist = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 8
src = os.path.join(dist, "audio", "v"); out = os.path.join(dist, "audio", "packs")
os.makedirs(out, exist_ok=True)
files = sorted(f for f in os.listdir(src) if f.endswith(".mp3"))
total = sum(os.path.getsize(os.path.join(src, f)) for f in files); per = total / n
index, pack, off, fh = {}, 0, 0, open(os.path.join(out, "p0.mp3"), "wb")
for f in files:
    if off > per and pack < n - 1:
        fh.close(); pack += 1; off = 0; fh = open(os.path.join(out, f"p{pack}.mp3"), "wb")
    data = open(os.path.join(src, f), "rb").read()
    fh.write(data); index[f[:-4]] = [pack, off, len(data)]; off += len(data)
fh.close()
# version tag: changes whenever any clip changes, so caches (service worker CacheFirst) never mix old packs with a new index
h = hashlib.sha1()
for f in files: h.update(f.encode()); h.update(open(os.path.join(src, f), "rb").read())
index["_v"] = h.hexdigest()[:10]
json.dump(index, open(os.path.join(dist, "audio", "packs.json"), "w"), separators=(",", ":"))
shutil.rmtree(src)
print(f"{len(files)} clips -> {pack + 1} packs, {total / 1e6:.1f} MB")
