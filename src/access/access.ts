/**
 * Paid access. Station 1 is a free trial; stations 2-10 need a personal access code.
 * The site is static, so this is a simple lock: codes are checked against SHA-256 fingerprints
 * (the readable codes are not in the code), and an accepted code is remembered on this device.
 */
import { useSyncExternalStore } from 'react';
import { CODE_HASHES } from './codeHashes';

const SALT = 'otti-access-v1:';
const KEY = 'otti-access';
export const FREE_STATIONS = 1;
const valid = new Set(CODE_HASHES);
const ls = new Set<() => void>();

const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const hasAccess = () => { const v = read(); return !!v && valid.has(v); };
export const stationNeedsCode = (n: number) => n > FREE_STATIONS && !hasAccess();
export function useAccess() {
  return useSyncExternalStore((l) => { ls.add(l); return () => { ls.delete(l); }; }, hasAccess);
}

export const normalizeCode = (s: string) => s.replace(/[^0-9]/g, '');

async function sha256(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Returns true and remembers the code if it is valid. */
export async function tryCode(input: string): Promise<boolean> {
  const code = normalizeCode(input);
  if (code.length !== 8) return false;
  const h = await sha256(SALT + code);
  if (!valid.has(h)) return false;
  try { localStorage.setItem(KEY, h); } catch { /* ignore */ }
  ls.forEach((l) => l());
  return true;
}
