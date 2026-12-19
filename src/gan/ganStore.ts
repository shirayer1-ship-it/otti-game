/**
 * What the teacher opened and what the child finished in "הגן של אותי" (this device only).
 * Station keys: L:<letter id>, F:<final id>, X:world1, N:<1..20>, X:math
 */
import { useSyncExternalStore } from 'react';
import { LETTERS } from '../content/letters';

export interface GanData { open: string[]; done: Record<string, string[]>; finished: string[]; v?: number }
const KEY = 'otti-gan-progress-v1';
/** For now every letter (and final form) starts open (shira, 2026-12-19); the adults' area can still close them. */
const ALL_LETTERS = LETTERS.map((l) => (l.final ? 'F:' : 'L:') + l.id);
const V = 2;
const DEFAULT: GanData = { open: [...ALL_LETTERS, 'N:1'], done: {}, finished: [], v: V };

function load(): GanData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d: GanData = { ...DEFAULT, ...JSON.parse(raw) };
      if ((d.v ?? 1) < V) { d.open = [...new Set([...d.open, ...ALL_LETTERS])]; d.v = V; } // once: open all letters on devices that already played
      return d;
    }
  } catch { /* ignore */ }
  return structuredClone(DEFAULT);
}
let data = load();
const ls = new Set<() => void>();
function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ } ls.forEach((l) => l()); }

export const useGan = () => useSyncExternalStore((l) => { ls.add(l); return () => { ls.delete(l); }; }, () => data);
export const getGan = () => data;
export function updateGan(fn: (d: GanData) => void) { const next = structuredClone(data); fn(next); data = next; save(); }

export const isOpen = (d: GanData, key: string) => d.open.includes(key);
export const isFinished = (d: GanData, key: string) => d.finished.includes(key);
export function setOpen(keys: string[], open: boolean) {
  updateGan((d) => { const s = new Set(d.open); keys.forEach((k) => (open ? s.add(k) : s.delete(k))); d.open = [...s]; });
}
/** Records a finished activity; returns true when the whole station has just been completed. */
export function markActivity(key: string, actId: string, allIds: string[]) {
  let completedNow = false;
  updateGan((d) => {
    const list = new Set(d.done[key] ?? []); list.add(actId); d.done[key] = [...list];
    if (allIds.every((id) => list.has(id)) && !d.finished.includes(key)) { d.finished.push(key); completedNow = true; }
  });
  return completedNow;
}
export function resetProgress() { updateGan((d) => { d.done = {}; d.finished = []; }); }
