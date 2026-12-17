#!/usr/bin/env python3
"""Make new access codes for the full game.

Usage:  python3 tools/make_codes.py <how-many> <plain-list-file> [label]
  - adds the codes' fingerprints (SHA-256) to src/access/codeHashes.ts
  - appends the readable codes to <plain-list-file> (keep it private, NOT in this public repo)
Then rebuild and publish the site (see README) so the new codes work.
"""
import hashlib, re, secrets, sys
from pathlib import Path

SALT = 'otti-access-v1:'   # must match src/access/access.ts
HASHES = Path(__file__).resolve().parent.parent / 'src/access/codeHashes.ts'

def h(code: str) -> str:
    return hashlib.sha256((SALT + code).encode()).hexdigest()

def main():
    n, out = int(sys.argv[1]), Path(sys.argv[2])
    label = sys.argv[3] if len(sys.argv) > 3 else 'קונה'
    src = HASHES.read_text()
    have = set(re.findall(r"'([0-9a-f]{64})'", src))
    codes = []
    while len(codes) < n:
        c = f'{secrets.randbelow(10**8):08d}'
        if h(c) not in have and c[0] != '0':
            have.add(h(c)); codes.append(c)
    lines = ''.join(f"  '{h(c)}',\n" for c in codes)
    HASHES.write_text(src.replace('];', lines + '];', 1))
    with out.open('a', encoding='utf-8') as f:
        for c in codes:
            f.write(f'{c[:4]}-{c[4:]},{label},\n')
    print('\n'.join(f'{c[:4]}-{c[4:]}' for c in codes))

if __name__ == '__main__':
    main()
