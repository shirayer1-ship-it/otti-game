/**
 * Shared particle system (one canvas over the stage). Used for confetti, sparkles, pops, smoke,
 * bubbles, fireworks and the "star flies to the counter" reward. Stage coordinates (1600x900).
 */
import { useEffect, useRef } from 'react';
import { getState } from '../progress/store';

type Kind = 'confetti' | 'sparkle' | 'star' | 'smoke' | 'bubble' | 'heart' | 'spark' | 'dust' | 'flame';
interface P {
  kind: Kind; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number;
  rot: number; vr: number; color: string; g: number; drag: number; grow?: number;
  target?: { x: number; y: number }; from?: { x: number; y: number }; onArrive?: () => void; t?: number; ctrl?: { x: number; y: number };
}

const PALETTE = ['#ffd23f', '#2ccfc4', '#8a3ffc', '#ff5d9e', '#5ccf4a', '#ff9f1c', '#6fd3ff'];
let parts: P[] = [];
let running = false;
let ctx: CanvasRenderingContext2D | null = null;
export const starTarget = { x: 280, y: 60 };
const listeners = new Set<() => void>();

const rm = () => getState().settings.reducedMotion;
const r = (a: number, b: number) => a + Math.random() * (b - a);

function add(p: Partial<P> & { kind: Kind; x: number; y: number }) {
  parts.push({ vx: 0, vy: 0, life: 0, max: 1, size: 10, rot: 0, vr: 0, color: '#fff', g: 0, drag: 0.98, ...p } as P);
  if (!running) { running = true; requestAnimationFrame(loop); }
}

let last = 0;
function loop(t: number) {
  const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
  last = t;
  if (!ctx) { running = false; last = 0; return; }
  ctx.clearRect(0, 0, 1600, 900);
  parts = parts.filter((p) => p.life < p.max);
  for (const p of parts) {
    p.life += dt;
    if (p.target && p.from && p.ctrl) {
      // quadratic bezier flight
      const k = Math.min(1, p.life / p.max);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const a = p.from, c = p.ctrl, b = p.target;
      p.x = (1 - e) * (1 - e) * a.x + 2 * (1 - e) * e * c.x + e * e * b.x;
      p.y = (1 - e) * (1 - e) * a.y + 2 * (1 - e) * e * c.y + e * e * b.y;
      p.rot += dt * 8;
      if (k >= 1 && p.onArrive) { const f = p.onArrive; p.onArrive = undefined; f(); burst(b.x, b.y, 'sparkle', 8); }
      if (Math.random() < 0.6) add({ kind: 'sparkle', x: p.x, y: p.y, vx: r(-30, 30), vy: r(-30, 30), max: 0.5, size: r(3, 7), color: '#fff3a0' });
    } else {
      p.vy += p.g * dt; p.vx *= p.drag; p.vy *= p.drag;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.grow) p.size += p.grow * dt;
    }
    draw(ctx, p);
  }
  if (parts.length) requestAnimationFrame(loop);
  else { running = false; last = 0; listeners.forEach((l) => l()); }
}

function starPath(c: CanvasRenderingContext2D, R: number, r2: number) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2; const rr = i % 2 ? r2 : R; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath();
}

function draw(c: CanvasRenderingContext2D, p: P) {
  const k = p.life / p.max;
  const alpha = p.kind === 'smoke' ? 0.55 * (1 - k) : p.kind === 'star' && p.target ? 1 : 1 - Math.pow(k, 3);
  c.save(); c.globalAlpha = Math.max(0, alpha); c.translate(p.x, p.y); c.rotate(p.rot);
  switch (p.kind) {
    case 'confetti': c.fillStyle = p.color; c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2 * Math.abs(Math.cos(p.life * 8)) + 2); break;
    case 'sparkle': case 'spark': {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, p.size * 2); g.addColorStop(0, '#fff'); g.addColorStop(0.3, p.color); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, p.size * 2, 0, Math.PI * 2); c.fill(); break;
    }
    case 'star': {
      c.shadowColor = 'rgba(255,200,0,.9)'; c.shadowBlur = 18;
      const g = c.createRadialGradient(-p.size * 0.3, -p.size * 0.3, 1, 0, 0, p.size); g.addColorStop(0, '#fff9c4'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#ff9f1c');
      c.fillStyle = g; starPath(c, p.size, p.size * 0.48); c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); break;
    }
    case 'smoke': { const g = c.createRadialGradient(0, 0, 0, 0, 0, p.size); g.addColorStop(0, p.color); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, p.size, 0, Math.PI * 2); c.fill(); break; }
    case 'flame': { const g = c.createRadialGradient(0, 0, 0, 0, 0, p.size); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.4, '#ffb02e'); g.addColorStop(1, 'rgba(255,80,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, p.size, 0, Math.PI * 2); c.fill(); break; }
    case 'bubble': c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.5; c.fillStyle = 'rgba(180,240,255,.25)'; c.beginPath(); c.arc(0, 0, p.size, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(-p.size * 0.35, -p.size * 0.35, p.size * 0.2, 0, Math.PI * 2); c.fill(); break;
    case 'heart': c.fillStyle = p.color; c.beginPath(); const s = p.size / 2; c.moveTo(0, s); c.bezierCurveTo(-2 * s, -s / 2, -s, -2 * s, 0, -s); c.bezierCurveTo(s, -2 * s, 2 * s, -s / 2, 0, s); c.fill(); break;
    case 'dust': c.fillStyle = p.color; c.beginPath(); c.arc(0, 0, p.size, 0, Math.PI * 2); c.fill(); break;
  }
  c.restore();
}

export function burst(x: number, y: number, kind: Kind | 'pop' | 'success' = 'sparkle', count = 24, colors = PALETTE) {
  const n = rm() ? Math.ceil(count / 4) : count;
  if (kind === 'success') { burst(x, y, 'confetti', 26); burst(x, y, 'sparkle', 14); return; }
  if (kind === 'pop') { burst(x, y, 'confetti', 18, colors); burst(x, y, 'spark', 10, ['#ffffff']); return; }
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = kind === 'smoke' ? r(20, 90) : r(150, 520);
    add({
      kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (kind === 'confetti' ? 220 : 0),
      max: kind === 'smoke' ? r(1, 1.8) : kind === 'confetti' ? r(1.2, 2.2) : r(0.4, 0.9),
      size: kind === 'confetti' ? r(10, 18) : kind === 'smoke' ? r(20, 40) : kind === 'bubble' ? r(6, 16) : r(4, 9),
      grow: kind === 'smoke' ? 60 : 0, rot: r(0, 6), vr: r(-10, 10), color: colors[i % colors.length],
      g: kind === 'confetti' ? 900 : kind === 'smoke' ? -40 : kind === 'bubble' ? -120 : 0, drag: kind === 'confetti' ? 0.97 : 0.93,
    });
  }
}

export function confettiRain(seconds = 2.5) {
  const n = rm() ? 30 : 160;
  for (let i = 0; i < n; i++) {
    setTimeout(() => add({ kind: 'confetti', x: r(0, 1600), y: -20, vx: r(-60, 60), vy: r(100, 300), max: 4, size: r(12, 20), rot: r(0, 6), vr: r(-8, 8), color: PALETTE[i % PALETTE.length], g: 180, drag: 0.995 }), (i / n) * seconds * 1000);
  }
}

export function fireworks(count = 6) {
  for (let i = 0; i < (rm() ? 2 : count); i++) {
    setTimeout(() => {
      const x = r(250, 1350), y = r(120, 380);
      const col = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      for (let j = 0; j < 48; j++) {
        const a = (j / 48) * Math.PI * 2, sp = r(220, 340);
        add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, max: 1.3, size: 4.5, color: col, g: 160, drag: 0.96 });
      }
    }, i * 380);
  }
}

export function smoke(x: number, y: number, n = 6) {
  for (let i = 0; i < n; i++) add({ kind: 'smoke', x: x + r(-20, 20), y: y + r(-10, 10), vx: r(-60, 60), vy: r(20, 90), max: r(1.2, 2.2), size: r(25, 45), grow: 50, color: 'rgba(240,240,250,.9)', g: -10, drag: 0.97 });
}
export function flame(x: number, y: number, n = 4) {
  for (let i = 0; i < n; i++) add({ kind: 'flame', x: x + r(-14, 14), y, vx: r(-30, 30), vy: r(200, 380), max: r(0.25, 0.5), size: r(14, 26), color: '#ff0', g: 0, drag: 0.95 });
}
export function trail(x: number, y: number, color = '#fff3a0') {
  add({ kind: 'sparkle', x, y, vx: r(-20, 20), vy: r(-20, 20), max: 0.6, size: r(4, 8), color });
}
export function bubbles(x: number, y: number, n = 10) { burst(x, y, 'bubble', n); }
export function hearts(x: number, y: number, n = 8) { burst(x, y, 'heart', n, ['#ff5d9e', '#ff8fc4', '#ffd23f']); }

/** A star flies from (x,y) to the star counter, then `onArrive` is called. */
export function flyStar(x: number, y: number, onArrive?: () => void, delay = 0) {
  setTimeout(() => {
    const to = { ...starTarget };
    add({ kind: 'star', x, y, from: { x, y }, target: to, ctrl: { x: (x + to.x) / 2 + r(-200, 200), y: Math.min(y, to.y) - r(100, 260) }, max: rm() ? 0.5 : 0.95, size: 26, onArrive });
  }, delay);
}

export function FxCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    ctx = ref.current!.getContext('2d');
    return () => { ctx = null; };
  }, []);
  return <canvas ref={ref} width={1600} height={900} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 40 }} />;
}

export const fx = { burst, confettiRain, fireworks, smoke, flame, trail, bubbles, hearts, flyStar };
