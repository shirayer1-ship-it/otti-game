/**
 * Procedural background music: a tiny step sequencer with a mood per world.
 * Soft, low-volume and looping; automatically ducked while Otti speaks.
 * Calm "music box" arrangement: every lead is a soft bell (sine/triangle, no square waves), no drums
 * except a light shaker, 15% slower, quieter, so it stays in the background behind Otti's voice.
 */
import { audio } from './engine';
import { getState } from '../progress/store';

export type Mood = 'map' | 'intro' | 'letters' | 'clinic' | 'park' | 'mirrors' | 'space' | 'beach' | 'icecream' | 'library' | 'village' | 'story' | 'house' | 'arcade' | 'finale' | 'parents' | 'none';

interface MoodDef { bpm: number; root: number; scale: number[]; prog: number[]; lead: OscillatorType; pattern: number[]; bass: boolean; drums: 'soft' | 'none' | 'beat' | 'shaker'; pad?: boolean; swing?: number }

const MAJ = [0, 2, 4, 5, 7, 9, 11], PENTA = [0, 2, 4, 7, 9], LYD = [0, 2, 4, 6, 7, 9, 11], DOR = [0, 2, 3, 5, 7, 9, 10];
const MOODS: Record<Exclude<Mood, 'none'>, MoodDef> = {
  map: { bpm: 104, root: 60, scale: MAJ, prog: [0, 5, 3, 4], lead: 'triangle', pattern: [0, -1, 2, -1, 4, 2, -1, 1, 0, -1, 4, -1, 2, -1, 1, -1], bass: true, drums: 'soft' },
  intro: { bpm: 84, root: 62, scale: LYD, prog: [0, 1, 0, 4], lead: 'sine', pattern: [4, -1, -1, 2, -1, -1, 5, -1, 4, -1, -1, 2, -1, 1, -1, -1], bass: false, drums: 'none', pad: true },
  letters: { bpm: 112, root: 60, scale: PENTA, prog: [0, 3, 4, 0], lead: 'square', pattern: [0, 2, 4, -1, 2, -1, 0, -1, 4, 3, 2, -1, 1, -1, 0, -1], bass: true, drums: 'beat' },
  clinic: { bpm: 108, root: 65, scale: MAJ, prog: [0, 3, 4, 3], lead: 'triangle', pattern: [0, -1, 0, 2, -1, 4, -1, 2, 5, -1, 4, -1, 2, -1, -1, -1], bass: true, drums: 'soft' },
  park: { bpm: 100, root: 62, scale: MAJ, prog: [0, 4, 5, 3], lead: 'triangle', pattern: [2, 4, -1, 4, 5, -1, 4, -1, 2, -1, 0, -1, 1, 2, -1, -1], bass: true, drums: 'shaker' },
  mirrors: { bpm: 126, root: 63, scale: LYD, prog: [0, 1, 0, 1], lead: 'sine', pattern: [0, 4, 7, 4, 0, 4, 7, 4, 1, 4, 6, 4, 1, 4, 6, 4], bass: true, drums: 'none', pad: true, swing: 0 },
  space: { bpm: 72, root: 57, scale: LYD, prog: [0, 4, 5, 1], lead: 'sine', pattern: [4, -1, -1, -1, 6, -1, -1, 5, -1, -1, 4, -1, -1, -1, 2, -1], bass: false, drums: 'none', pad: true },
  beach: { bpm: 112, root: 65, scale: MAJ, prog: [0, 3, 4, 0], lead: 'triangle', pattern: [0, -1, 2, 4, -1, 4, 2, -1, 0, -1, 4, -1, 5, 4, 2, -1], bass: true, drums: 'shaker', swing: 0.12 },
  icecream: { bpm: 118, root: 67, scale: PENTA, prog: [0, 5, 3, 4], lead: 'square', pattern: [4, 2, 0, 2, 4, -1, 4, -1, 3, 1, 3, -1, 2, -1, -1, -1], bass: true, drums: 'beat' },
  library: { bpm: 88, root: 57, scale: DOR, prog: [0, 3, 6, 4], lead: 'sine', pattern: [0, -1, 2, -1, 4, -1, 6, -1, 4, -1, 2, -1, 3, -1, 1, -1], bass: true, drums: 'none', pad: true },
  village: { bpm: 116, root: 62, scale: MAJ, prog: [0, 3, 0, 4], lead: 'triangle', pattern: [0, 0, 2, -1, 4, 4, 2, -1, 3, 3, 1, -1, 2, -1, 0, -1], bass: true, drums: 'beat', swing: 0.15 },
  story: { bpm: 96, root: 60, scale: MAJ, prog: [0, 5, 3, 4], lead: 'triangle', pattern: [4, -1, 5, 4, 2, -1, 0, -1, 1, -1, 2, 4, 2, -1, -1, -1], bass: true, drums: 'soft', pad: true },
  house: { bpm: 90, root: 65, scale: MAJ, prog: [0, 3, 1, 4], lead: 'sine', pattern: [2, -1, 4, -1, 7, -1, 4, -1, 1, -1, 3, -1, 5, -1, 3, -1], bass: true, drums: 'none', pad: true },
  arcade: { bpm: 132, root: 60, scale: PENTA, prog: [0, 0, 3, 4], lead: 'square', pattern: [0, 2, 4, 2, 0, 2, 4, 7, 4, 2, 0, 2, 1, 2, 3, 4], bass: true, drums: 'beat' },
  finale: { bpm: 120, root: 60, scale: MAJ, prog: [0, 3, 4, 0], lead: 'square', pattern: [0, -1, 0, 4, -1, 4, 7, -1, 6, -1, 4, -1, 5, -1, 7, -1], bass: true, drums: 'beat' },
  parents: { bpm: 80, root: 60, scale: MAJ, prog: [0, 3, 0, 4], lead: 'sine', pattern: [-1, -1, 2, -1, -1, -1, 4, -1, -1, -1, 2, -1, -1, -1, 0, -1], bass: false, drums: 'none', pad: true },
};

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

let current: Mood = 'none';
let timer: ReturnType<typeof setInterval> | undefined;
let step = 0, nextTime = 0, moodGain: GainNode | null = null;

function note(dest: AudioNode, freq: number, t: number, dur: number, type: OscillatorType, peak: number) {
  const { ctx } = audio();
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
}
function hat(dest: AudioNode, t: number, peak: number, len = 0.04) {
  const { ctx } = audio();
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
  const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
  const g = ctx.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t);
}
function kick(dest: AudioNode, t: number) {
  const { ctx } = audio();
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
  g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.2);
}

const CALM = 0.85; // tempo factor
function calm(d: MoodDef): MoodDef {
  return { ...d, bpm: Math.round(d.bpm * CALM), lead: d.lead === 'square' || d.lead === 'sawtooth' ? 'triangle' : d.lead, drums: d.drums === 'none' ? 'none' : 'shaker' };
}

function schedule() {
  if (current === 'none' || !moodGain) return;
  const def = calm(MOODS[current]);
  const { ctx } = audio();
  const sixteenth = 60 / def.bpm / 4;
  while (nextTime < ctx.currentTime + 0.25) {
    const bar = Math.floor(step / 16) % def.prog.length;
    const chordRoot = def.prog[bar];
    const s = step % 16;
    const t = nextTime + (s % 2 === 1 ? (def.swing ?? 0) * sixteenth : 0);
    const deg = (i: number) => { const sc = def.scale; const n = chordRoot + i; return def.root + sc[((n % sc.length) + sc.length) % sc.length] + 12 * Math.floor(n / sc.length); };
    const p = def.pattern[s];
    if (p >= 0) note(moodGain, mtof(deg(p) + 12), t, sixteenth * 2.2, def.lead, 0.06);
    if (def.bass && s % 8 === 0) note(moodGain, mtof(deg(0) - 24), t, sixteenth * 6, 'sine', 0.11);
    if (def.bass && s % 8 === 6) note(moodGain, mtof(deg(4) - 24), t, sixteenth * 2, 'sine', 0.06);
    if (def.pad && s === 0) [0, 2, 4].forEach((i) => note(moodGain!, mtof(deg(i)), t, sixteenth * 15, 'sine', 0.035));
    if (def.drums === 'beat') { if (s % 4 === 0) kick(moodGain, t); if (s % 2 === 1) hat(moodGain, t, 0.05); }
    if (def.drums === 'soft' && s % 8 === 0) kick(moodGain, t);
    if ((def.drums === 'soft' || def.drums === 'shaker') && s % 2 === 1) hat(moodGain, t, 0.025, 0.06);
    nextTime += sixteenth; step++;
  }
}

export function playMusic(mood: Mood) {
  const settings = getState().settings;
  if (!settings.music) mood = 'none';
  if (mood === current) return;
  stopMusic();
  current = mood;
  if (mood === 'none') return;
  try {
    const { ctx, musicGain } = audio();
    musicGain.gain.value = 0.1 + settings.musicVolume * 0.35;
    moodGain = ctx.createGain(); moodGain.gain.value = 0;
    moodGain.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.2);
    moodGain.connect(musicGain);
    step = 0; nextTime = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 60);
  } catch { current = 'none'; }
}

export function stopMusic() {
  clearInterval(timer);
  if (moodGain) {
    const g = moodGain; const { ctx } = audio();
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    setTimeout(() => g.disconnect(), 1500);
  }
  moodGain = null; current = 'none';
}
export const currentMood = () => current;
export function refreshMusic() { const m = current; current = 'none'; playMusic(m === 'none' ? lastRequested : m); }
let lastRequested: Mood = 'none';
export function requestMusic(m: Mood) { lastRequested = m; playMusic(m); }
