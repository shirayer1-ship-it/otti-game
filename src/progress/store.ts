/**
 * Local persistence for profiles, progress, mastery and settings (localStorage, versioned).
 * Tiny external store + React hook (no backend, nothing leaves the device).
 */
import { useSyncExternalStore } from 'react';
import type { Gender } from '../content/phrases';

export interface Mastery {
  attempts: number;       // answered rounds
  correct: number;        // rounds eventually answered correctly
  firstTry: number;       // rounds answered correctly on the first attempt
  hints: number;          // rounds where a hint was shown
  streak: number;         // consecutive first-try successes
  level: number;          // 0..1 estimated mastery (EMA)
  lastSeen: number;       // timestamp
  lastWrong?: number;
}

export interface StationProgress {
  unlocked: boolean;
  completed: boolean;
  activity: number;       // index of the next activity to play (resume point)
  done: string[];         // activity ids completed at least once
  stars: number;
  bestStars: Record<string, number>;
}

export interface PlacedItem { id: string; x: number; y: number; scale: number; flip?: boolean; z: number }

export interface Profile {
  id: string;
  name: string;
  gender: Gender;
  avatar: string;
  color: string;
  createdAt: number;
  lastPlayed: number;
  stars: number;          // spendable/visible star count (never decreases on mistakes)
  totalStars: number;
  stations: Record<number, StationProgress>;
  mastery: Record<string, Mastery>;
  inventory: string[];    // reward item ids
  stickers: string[];
  medals: string[];
  house: PlacedItem[];
  hat?: string;
  playMs: number;
  sessions: { start: number; ms: number }[];
  history: { t: number; skill: string; ok: boolean; first: boolean; station: number }[];
  bonusPlays: number;
  certificate?: number;   // timestamp when the journey was finished
  lastLocation?: { screen: 'map' | 'station'; station?: number };
}

export interface Settings {
  music: boolean; voice: boolean; sfx: boolean;
  musicVolume: number; reducedMotion: boolean; voiceProvider: 'auto' | 'recorded' | 'browser' | 'off';
  sessionMinutes: number; // recommended session length (0 = no reminder)
  parentPin?: string; micEnabled: boolean; captions: boolean;
}

export interface SaveData { version: 2; profiles: Profile[]; activeId?: string; settings: Settings }

// the kindergarten app ("הגן של אותי", VITE_APP=gan) keeps its own save, separate from the reading journey
const KEY = (import.meta as any).env?.VITE_APP === 'gan' ? 'otti-gan-save-v1' : 'otti-save-v2';
const defaultSettings: Settings = {
  music: true, voice: true, sfx: true, musicVolume: 0.5, reducedMotion: false, voiceProvider: 'auto',
  sessionMinutes: 20, micEnabled: false, captions: true,
};

function load(): SaveData {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    if (raw) {
      const d = JSON.parse(raw) as SaveData;
      d.settings = { ...defaultSettings, ...d.settings };
      d.profiles.forEach(migrateProfile);
      return d;
    }
  } catch (e) { console.warn('save load failed', e); }
  const prefersReduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { version: 2, profiles: [], settings: { ...defaultSettings, reducedMotion: prefersReduced } };
}

function migrateProfile(p: Profile) {
  p.stations ??= {}; p.mastery ??= {}; p.inventory ??= []; p.stickers ??= []; p.medals ??= [];
  p.house ??= []; p.sessions ??= []; p.history ??= []; p.bonusPlays ??= 0; p.playMs ??= 0;
  for (let s = 1; s <= 10; s++) p.stations[s] ??= newStation(s === 1);
}

export const newStation = (unlocked: boolean): StationProgress => ({ unlocked, completed: false, activity: 0, done: [], stars: 0, bestStars: {} });

let state: SaveData = load();
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('save failed', e); }
  }, 150);
}
/** Synchronously flush pending writes (used on page hide). */
export function flushSave() {
  clearTimeout(saveTimer);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave(); });
}

export function getState() { return state; }
export function setState(fn: (d: SaveData) => void) {
  const next = structuredClone(state);
  fn(next);
  state = next;
  persist();
  listeners.forEach((l) => l());
}
export function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }

export function useSave<T>(sel: (d: SaveData) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state), () => sel(state));
}
export const useProfile = () => useSave((d) => d.profiles.find((p) => p.id === d.activeId));
export const useSettings = () => useSave((d) => d.settings);
export const activeProfile = () => state.profiles.find((p) => p.id === state.activeId);

export function updateProfile(fn: (p: Profile) => void) {
  setState((d) => { const p = d.profiles.find((x) => x.id === d.activeId); if (p) fn(p); });
}

export function createProfile(name: string, gender: Gender, avatar: string, color: string): Profile {
  const p: Profile = {
    id: Math.random().toString(36).slice(2, 10), name, gender, avatar, color,
    createdAt: Date.now(), lastPlayed: Date.now(), stars: 0, totalStars: 0, stations: {}, mastery: {},
    inventory: ['d_rug', 'd_plant'], stickers: [], medals: [], house: [], playMs: 0, sessions: [], history: [], bonusPlays: 0,
  };
  migrateProfile(p);
  setState((d) => { d.profiles.push(p); d.activeId = p.id; });
  return p;
}

/** Open stations 1..upTo for a profile (a child who can already read starts further on; earlier stations stay open for practice). */
export function unlockUpTo(id: string, upTo: number) {
  setState((d) => {
    const p = d.profiles.find((x) => x.id === id);
    if (p) for (let n = 1; n <= Math.min(10, upTo); n++) p.stations[n].unlocked = true;
  });
}

export function selectProfile(id: string | undefined) {
  setState((d) => {
    d.activeId = id;
    const p = d.profiles.find((x) => x.id === id);
    if (p) { p.lastPlayed = Date.now(); p.sessions.push({ start: Date.now(), ms: 0 }); if (p.sessions.length > 200) p.sessions.shift(); }
  });
}

export function deleteProfile(id: string) {
  setState((d) => { d.profiles = d.profiles.filter((p) => p.id !== id); if (d.activeId === id) d.activeId = undefined; });
}

export function resetProfileProgress(id: string) {
  setState((d) => {
    const p = d.profiles.find((x) => x.id === id);
    if (!p) return;
    Object.assign(p, { stars: 0, totalStars: 0, stations: {}, mastery: {}, inventory: ['d_rug', 'd_plant'], stickers: [], medals: [], house: [], history: [], certificate: undefined, hat: undefined });
    migrateProfile(p);
  });
}

export function updateSettings(fn: (s: Settings) => void) { setState((d) => fn(d.settings)); }

export function exportData() { return JSON.stringify(state, null, 2); }
export function wipeAll() { localStorage.removeItem(KEY); state = load(); listeners.forEach((l) => l()); }

/** Adds play time to the active session (called every few seconds while playing). */
export function tickPlayTime(ms: number) {
  updateProfile((p) => {
    p.playMs += ms;
    const s = p.sessions[p.sessions.length - 1];
    if (s) s.ms += ms;
  });
}

/** Test hook: replace state (used by unit tests). */
export function __setStateForTests(d: SaveData) { state = d; }
