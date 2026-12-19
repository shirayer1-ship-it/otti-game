/**
 * What the teacher opened and what the child finished in "הגן של אותי" (this device only).
 * Station keys: L:<letter id>, F:<final id>, X:world1, N:<1..20>, X:math
 */
import { useSyncExternalStore } from 'react';

export interface GanData { open: string[]; done: Record<string, string[]>; finished: string[] }
const KEY = 'otti-gan-progress-v1';
const DEFAULT: GanData = { open: ['L:alef', 'N:1'], done: {}, finished: [] };

function load(): GanData {
  try { const raw = localStorage.getItem(KEY); if (raw) return { ...DEFAULT, ...JSON.parse(raw) }; } catch { /* ignore */ }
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
