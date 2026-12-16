/** Ambient life: drifting clouds, butterflies, sparkles, bubbles, stars, leaves, fireflies, petals, notes, dust. */
import { motion } from 'framer-motion';
import { memo, useMemo } from 'react';
import { rand } from '../utils/rng';

export type AmbientKind = 'sparkles' | 'bubbles' | 'stars' | 'leaves' | 'petals' | 'dust' | 'notes' | 'fireflies' | 'butterflies' | 'clouds';

export function Butterfly({ color = '#ff8fd0', size = 46 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" style={{ overflow: 'visible' }}>
      <motion.g animate={{ scaleX: [1, 0.25, 1] }} transition={{ duration: 0.28, repeat: Infinity }} style={{ originX: 0.5 }}>
        <path d="M20 20 C 8 4, 0 12, 6 20 C 0 28, 10 34, 20 22 C 30 34, 40 28, 34 20 C 40 12, 32 4, 20 20Z" fill={color} stroke="#fff" strokeWidth="1.5" />
        <circle cx="11" cy="15" r="3" fill="#fff" opacity=".7" /><circle cx="29" cy="15" r="3" fill="#fff" opacity=".7" />
      </motion.g>
      <rect x="19" y="12" width="2.4" height="16" rx="1.2" fill="#4a2a6a" />
    </svg>
  );
}

export function Cloud({ w = 220, opacity = 0.95 }: { w?: number; opacity?: number }) {
  return (
    <svg width={w} height={w * 0.5} viewBox="0 0 200 100" style={{ opacity }}>
      <defs><radialGradient id="cg" cx="50%" cy="30%" r="70%"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#e4ecff" /></radialGradient></defs>
      <path d="M30 80 C 5 80, 5 50, 30 48 C 30 22, 70 14, 86 34 C 98 10, 150 12, 152 44 C 182 40, 196 78, 168 82 Z" fill="url(#cg)" />
    </svg>
  );
}

const shapes: Record<string, (c: string, s: number) => JSX.Element> = {
  sparkles: (c, s) => <svg width={s} height={s} viewBox="0 0 20 20"><path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8Z" fill={c} /></svg>,
  stars: (c, s) => <svg width={s} height={s} viewBox="0 0 20 20"><path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8Z" fill={c} /></svg>,
  bubbles: (_c, s) => <div style={{ width: s, height: s, borderRadius: '50%', border: '2px solid rgba(255,255,255,.9)', background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,.8) 0 12%, rgba(200,240,255,.25) 13%, rgba(255,180,255,.15))' }} />,
  leaves: (c, s) => <svg width={s} height={s} viewBox="0 0 20 20"><path d="M2 18 C 2 6, 10 2, 18 2 C 18 12, 12 18, 2 18Z" fill={c} /><path d="M3 17 L15 5" stroke="rgba(0,0,0,.2)" /></svg>,
  petals: (c, s) => <svg width={s} height={s} viewBox="0 0 20 20"><ellipse cx="10" cy="10" rx="9" ry="5" fill={c} /></svg>,
  dust: (c, s) => <div style={{ width: s / 2, height: s / 2, borderRadius: '50%', background: c, boxShadow: `0 0 ${s}px ${c}` }} />,
  fireflies: (c, s) => <div style={{ width: s / 2.5, height: s / 2.5, borderRadius: '50%', background: '#fffbd0', boxShadow: `0 0 ${s}px ${s / 3}px ${c}` }} />,
  notes: (c, s) => <svg width={s} height={s} viewBox="0 0 20 20"><path d="M7 15 a3 3 0 1 1 -1 -2 V3 l9 -2 v11 a3 3 0 1 1 -1 -2 V4 l-7 1.5Z" fill={c} /></svg>,
};
const COLORS: Record<string, string[]> = {
  sparkles: ['#fff6a8', '#ffffff', '#ffd23f'], stars: ['#fff6a8', '#ffffff', '#a8e6ff'], bubbles: ['#fff'], leaves: ['#7cd65a', '#ffb347', '#5bbf3a'],
  petals: ['#ffc0dd', '#fff', '#d9b8ff'], dust: ['#ffe9a8', '#fff'], fireflies: ['#ffe066', '#c9ff8a'], notes: ['#8a3ffc', '#2ccfc4', '#ff5d9e'],
};

export const Ambient = memo(function Ambient({ kind, count = 18, area = { x: 0, y: 0, w: 1600, h: 900 } }: { kind: AmbientKind; count?: number; area?: { x: number; y: number; w: number; h: number } }) {
  const items = useMemo(() => Array.from({ length: count }, (_, i) => ({
    i, x: area.x + rand(0, area.w), y: area.y + rand(0, area.h), s: rand(10, 26), d: rand(5, 14), delay: rand(0, 6),
    c: (COLORS[kind] ?? ['#fff'])[i % (COLORS[kind]?.length ?? 1)], dx: rand(-120, 120), dy: rand(-160, 160),
  })), [kind, count]);

  if (kind === 'clouds') {
    return (
      <div className="layer" style={{ pointerEvents: 'none' }}>
        {items.slice(0, count).map((it) => (
          <motion.div key={it.i} style={{ position: 'absolute', top: rand(10, 160), left: 0 }} initial={{ x: it.x - 200 }} animate={{ x: [it.x - 300, it.x + 1700] }} transition={{ duration: 80 + it.d * 6, repeat: Infinity, ease: 'linear', delay: -it.delay * 10 }}>
            <Cloud w={140 + it.s * 6} opacity={0.85} />
          </motion.div>
        ))}
      </div>
    );
  }
  if (kind === 'butterflies') {
    return (
      <div className="layer" style={{ pointerEvents: 'none' }}>
        {items.map((it) => (
          <motion.div key={it.i} style={{ position: 'absolute', left: it.x, top: it.y }}
            animate={{ x: [0, it.dx, it.dx * -0.6, 0], y: [0, it.dy * 0.5, -it.dy * 0.4, 0], rotate: [0, 15, -10, 0] }}
            transition={{ duration: it.d * 1.6, repeat: Infinity, ease: 'easeInOut', delay: it.delay }}>
            <Butterfly color={['#ff8fd0', '#ffd23f', '#8fd3ff', '#c79bff'][it.i % 4]} size={34 + it.s} />
          </motion.div>
        ))}
      </div>
    );
  }
  const rising = kind === 'bubbles' || kind === 'notes' || kind === 'fireflies' || kind === 'dust';
  const falling = kind === 'leaves' || kind === 'petals';
  return (
    <div className="layer" style={{ pointerEvents: 'none' }}>
      {items.map((it) => (
        <motion.div key={it.i} style={{ position: 'absolute', left: it.x, top: rising ? area.y + area.h : falling ? area.y - 30 : it.y }}
          animate={rising ? { y: [0, -(area.h + 60)], x: [0, it.dx * 0.5, -it.dx * 0.3], opacity: [0, 1, 1, 0] }
            : falling ? { y: [0, area.h + 60], x: [0, it.dx, -it.dx * 0.5], rotate: [0, 180, 360] }
              : { scale: [0.2, 1, 0.2], opacity: [0, 1, 0], rotate: [0, 90] }}
          transition={{ duration: rising || falling ? it.d * 1.4 : it.d * 0.5, repeat: Infinity, delay: it.delay, ease: rising || falling ? 'linear' : 'easeInOut' }}>
          {(shapes[kind] ?? shapes.sparkles)(it.c, it.s)}
        </motion.div>
      ))}
    </div>
  );
});
