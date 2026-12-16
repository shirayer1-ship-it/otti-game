/**
 * Synthesised sound effects (no files needed, tiny, instant). Every effect is gentle:
 * there is no harsh buzzer – a mistake plays a soft, friendly "boop".
 */
import { audio } from './engine';
import { getState } from '../progress/store';

type Env = { a?: number; d?: number; s?: number; r?: number; peak?: number };

function tone(freq: number, dur: number, type: OscillatorType = 'sine', env: Env = {}, when = 0, slideTo?: number, dest?: AudioNode) {
  const { ctx, sfxGain } = audio();
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  const { a = 0.005, d = dur * 0.3, s = 0.4, r = dur * 0.6, peak = 0.5 } = env;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.linearRampToValueAtTime(peak * s, t + a + d);
  g.gain.linearRampToValueAtTime(0, t + a + d + r);
  o.connect(g); g.connect(dest ?? sfxGain);
  o.start(t); o.stop(t + a + d + r + 0.05);
}

function noise(dur: number, filterFreq = 2000, when = 0, peak = 0.4, type: BiquadFilterType = 'lowpass', sweepTo?: number) {
  const { ctx, sfxGain } = audio();
  const t = ctx.currentTime + when;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(filterFreq, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g); g.connect(sfxGain);
  src.start(t); src.stop(t + dur);
}

const C5 = 523.25;
const semis = (n: number, base = C5) => base * Math.pow(2, n / 12);

export const SFX = {
  tap: () => tone(semis(7), 0.08, 'triangle', { peak: 0.25 }),
  pop: () => { tone(900, 0.09, 'sine', { peak: 0.45 }, 0, 260); noise(0.08, 3000, 0, 0.25); },
  bubble: () => tone(400, 0.12, 'sine', { peak: 0.35 }, 0, 1200),
  pick: () => tone(semis(12), 0.07, 'square', { peak: 0.08 }),
  drop: () => { tone(320, 0.12, 'triangle', { peak: 0.35 }, 0, 180); },
  whoosh: () => noise(0.35, 400, 0, 0.35, 'bandpass', 3000),
  swoosh: () => noise(0.25, 3000, 0, 0.25, 'bandpass', 600),
  sparkle: () => [0, 4, 7, 12, 16].forEach((n, i) => tone(semis(n + 12), 0.18, 'sine', { peak: 0.15 }, i * 0.045)),
  star: () => { tone(semis(19), 0.12, 'triangle', { peak: 0.22 }); tone(semis(24), 0.25, 'sine', { peak: 0.2 }, 0.07); },
  success: () => [0, 4, 7, 12].forEach((n, i) => tone(semis(n), 0.22, 'triangle', { peak: 0.28 }, i * 0.075)),
  bigSuccess: () => { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(semis(n), 0.3, 'triangle', { peak: 0.25 }, i * 0.07)); setTimeout(() => SFX.sparkle(), 450); },
  oops: () => { tone(330, 0.16, 'sine', { peak: 0.25 }, 0, 300); tone(262, 0.22, 'sine', { peak: 0.22 }, 0.13, 250); },
  boing: () => tone(180, 0.35, 'sine', { peak: 0.4, s: 0.6 }, 0, 520),
  jump: () => tone(300, 0.18, 'square', { peak: 0.08 }, 0, 700),
  land: () => { tone(120, 0.12, 'sine', { peak: 0.5 }, 0, 60); noise(0.1, 600, 0, 0.2); },
  splash: () => { noise(0.5, 1800, 0, 0.35, 'lowpass', 300); tone(700, 0.2, 'sine', { peak: 0.15 }, 0.05, 1400); },
  launch: () => { noise(2.2, 200, 0, 0.6, 'lowpass', 2500); tone(80, 2, 'sawtooth', { peak: 0.08, a: 0.3, s: 1, r: 0.5 }, 0, 400); },
  firework: () => { noise(0.08, 5000, 0, 0.4, 'highpass'); for (let i = 0; i < 6; i++) noise(0.05, 4000, 0.1 + Math.random() * 0.4, 0.15, 'highpass'); },
  chest: () => { [0, 3, 7, 10, 14, 17, 21, 24].forEach((n, i) => tone(semis(n - 5), 0.4, 'sine', { peak: 0.18 }, i * 0.06)); },
  page: () => noise(0.25, 2500, 0, 0.2, 'bandpass', 1200),
  choo: () => { noise(0.25, 1200, 0, 0.3, 'bandpass'); noise(0.25, 1200, 0.3, 0.3, 'bandpass'); tone(587, 0.5, 'triangle', { peak: 0.12 }, 0.6); tone(740, 0.5, 'triangle', { peak: 0.12 }, 0.6); },
  crunch: () => { for (let i = 0; i < 4; i++) noise(0.05, 1500 + Math.random() * 1500, i * 0.07, 0.3, 'bandpass'); },
  slurp: () => tone(300, 0.4, 'sine', { peak: 0.2 }, 0, 900),
  giggle: () => [0, 1, 2, 3].forEach((i) => tone(semis(7 + (i % 2) * 3), 0.07, 'triangle', { peak: 0.2 }, i * 0.09)),
  snore: () => { noise(0.6, 300, 0, 0.15, 'lowpass'); tone(90, 0.6, 'sine', { peak: 0.1 }, 0, 70); },
  magic: () => { for (let i = 0; i < 10; i++) tone(semis(12 + ((i * 5) % 17)), 0.2, 'sine', { peak: 0.1 }, i * 0.04); },
  tick: () => tone(1500, 0.03, 'square', { peak: 0.05 }),
  coin: () => { tone(988, 0.08, 'square', { peak: 0.1 }); tone(1319, 0.2, 'square', { peak: 0.1 }, 0.08); },
  engine: () => tone(90, 0.5, 'sawtooth', { peak: 0.06, s: 1 }, 0, 160),
  build: () => { tone(220, 0.08, 'square', { peak: 0.1 }); noise(0.1, 800, 0.02, 0.2); },
  zap: () => tone(1200, 0.2, 'sawtooth', { peak: 0.06 }, 0, 200),
  fall: () => tone(800, 0.6, 'sine', { peak: 0.2 }, 0, 120),
};

export type SfxName = keyof typeof SFX;
export function sfx(name: SfxName) {
  if (!getState().settings.sfx) return;
  try { SFX[name](); } catch { /* audio not ready */ }
}
