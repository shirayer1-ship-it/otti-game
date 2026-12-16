export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const randInt = (a: number, b: number) => Math.floor(rand(a, b + 1));
export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
export function sample<T>(arr: T[], n: number): T[] { return shuffle(arr).slice(0, n); }
/** Weighted sample without replacement. */
export function weightedSample<T>(items: T[], weight: (t: T) => number, n: number): T[] {
  const pool = items.map((t) => ({ t, w: Math.max(0.0001, weight(t)) }));
  const out: T[] = [];
  while (out.length < n && pool.length) {
    const total = pool.reduce((s, x) => s + x.w, 0);
    let r = Math.random() * total;
    let i = 0;
    for (; i < pool.length - 1; i++) { r -= pool[i].w; if (r <= 0) break; }
    out.push(pool[i].t);
    pool.splice(i, 1);
  }
  return out;
}
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
