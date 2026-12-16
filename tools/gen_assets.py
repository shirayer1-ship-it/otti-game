#!/usr/bin/env python3
"""Generate the game's illustrated assets with xAI's Grok image model.

Usage:  python3 tools/gen_assets.py tools/asset_manifest.json [--only id1,id2] [--force]

Each manifest entry: {"id", "dir", "prompt", "ar" ("16:9" | "1:1" ...), "key": "white"|"green"|null, "size": max px}
 - Raw generations are cached in tools/.raw/ (git-ignored) so post-processing can be re-run for free.
 - key != null  -> background is removed (flood fill from the border), result trimmed and saved as transparent WebP.
 - key == null  -> saved as an opaque WebP (backgrounds), resized to `size` width.
Requires network access to api.x.ai (an XAI_API_KEY header is injected by the environment proxy,
or set XAI_API_KEY yourself).
"""
import base64, json, os, sys, concurrent.futures as cf
import numpy as np
import requests
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "tools", ".raw")
OUT = os.path.join(ROOT, "public", "assets")
STYLE = ("3D animated children's movie style, Pixar-like, soft global illumination, soft shadows, "
         "vibrant cheerful colors (turquoise, purple, green, warm yellow), rounded friendly chunky shapes, "
         "high quality render, no text, no letters, no words, no watermark")
NATURAL = ("3D animated children's movie style, Pixar-like, soft global illumination, soft shadows, "
           "true-to-life natural colors so a young child instantly recognizes it, rounded friendly shapes, "
           "high quality render, no text, no letters, no words, no watermark")
ISO = {"white": "isolated single object centered, on a plain solid pure white background, nothing else in the image",
       "green": "isolated single object centered, on a plain solid pure bright green (#00FF00) chroma key background, nothing else in the image"}


def generate(entry):
    raw = os.path.join(RAW, entry["id"] + ".png")
    if os.path.exists(raw) and not FORCE:
        return raw
    prompt = entry["prompt"]
    if entry.get("key"):
        prompt += ", " + ISO[entry["key"]]
    prompt += ", " + (NATURAL if entry.get("style") == "natural" else STYLE)
    body = {"model": os.environ.get("IMG_MODEL", "grok-imagine-image"), "prompt": prompt, "n": 1,
            "response_format": "b64_json", "aspect_ratio": entry.get("ar", "1:1")}
    headers = {"Authorization": "Bearer " + os.environ.get("XAI_API_KEY", "proxy")}
    for attempt in range(3):
        try:
            r = requests.post("https://api.x.ai/v1/images/generations", headers=headers, json=body, timeout=300)
            if r.status_code == 200:
                with open(raw, "wb") as f:
                    f.write(base64.b64decode(r.json()["data"][0]["b64_json"]))
                return raw
            print("  !", entry["id"], r.status_code, r.text[:200], flush=True)
        except Exception as e:  # network hiccup
            print("  !", entry["id"], e, flush=True)
    return None


def key_out(im, kind):
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    h, w, _ = a.shape
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = np.median(border, axis=0)
    dist = np.sqrt(((a - bg) ** 2).sum(-1))
    lo, hi = (38, 90) if kind == "green" else (22, 60)
    cand = dist < hi
    lab, _ = ndimage.label(cand)
    edge_labels = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    edge_labels = edge_labels[edge_labels > 0]
    bgmask = np.isin(lab, edge_labels)
    alpha = np.ones((h, w), np.float32)
    # inside the border-connected region: fully transparent when close to bg, ramp otherwise
    ramp = np.clip((dist - lo) / (hi - lo), 0, 1)
    alpha[bgmask] = ramp[bgmask]
    # also remove enclosed holes of pure background colour (e.g. between legs)
    holes = (dist < lo * 0.7) & ~bgmask
    lab2, n2 = ndimage.label(holes)
    if n2:
        sizes = ndimage.sum(holes, lab2, range(1, n2 + 1))
        big = np.isin(lab2, np.where(sizes > h * w * 0.002)[0] + 1)
        alpha[big] = 0
    alpha = ndimage.gaussian_filter(alpha, 0.7)
    if kind == "green":  # despill
        g = a[..., 1]; m = np.maximum(a[..., 0], a[..., 2])
        a[..., 1] = np.where(g > m, m + (g - m) * 0.15, g)
    rgba = np.dstack([np.clip(a, 0, 255), np.clip(alpha * 255, 0, 255)]).astype(np.uint8)
    out = Image.fromarray(rgba, "RGBA")
    bbox = out.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    if bbox:
        pad = 6
        out = out.crop((max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(w, bbox[2] + pad), min(h, bbox[3] + pad)))
    return out


def process(entry, raw):
    os.makedirs(os.path.join(OUT, entry["dir"]), exist_ok=True)
    dst = os.path.join(OUT, entry["dir"], entry["id"] + ".webp")
    im = Image.open(raw)
    size = entry.get("size", 512 if entry.get("key") else 1600)
    if entry.get("key"):
        im = key_out(im, entry["key"])
        im.thumbnail((size, size), Image.LANCZOS)
        im.save(dst, "WEBP", quality=86, method=6)
    else:
        im = im.convert("RGB")
        if im.width != size:
            im = im.resize((size, round(im.height * size / im.width)), Image.LANCZOS)
        im.save(dst, "WEBP", quality=82, method=6)
    return dst


def run(entry):
    raw = generate(entry)
    if not raw:
        return entry["id"], None
    return entry["id"], process(entry, raw)


if __name__ == "__main__":
    FORCE = "--force" in sys.argv
    only = None
    if "--only" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1].split(","))
    reprocess = "--reprocess" in sys.argv
    os.makedirs(RAW, exist_ok=True)
    entries = json.load(open(sys.argv[1]))
    if only:
        entries = [e for e in entries if e["id"] in only]
    todo = entries
    if not FORCE and not reprocess:
        todo = [e for e in entries if not os.path.exists(os.path.join(OUT, e["dir"], e["id"] + ".webp"))]
    print(f"{len(todo)} assets to build", flush=True)
    with cf.ThreadPoolExecutor(int(os.environ.get("JOBS", "6"))) as ex:
        for i, (eid, dst) in enumerate(ex.map(run, todo)):
            print(f"[{i + 1}/{len(todo)}] {eid} -> {dst}", flush=True)
