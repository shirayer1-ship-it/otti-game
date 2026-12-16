/**
 * Otti – the hero. A layered SVG character with soft 3D shading and a full set of moods.
 * Moods drive body / arm / foot / tentacle / eye / mouth animation via framer-motion.
 * Talking is automatic while the narrator speaks (unless `talking` is forced).
 */
import { motion } from 'framer-motion';
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { narrator } from '../audio/narrator';

export type OttiMood =
  | 'idle' | 'happy' | 'talk' | 'laugh' | 'run' | 'jump' | 'dance' | 'excited' | 'surprised' | 'think'
  | 'encourage' | 'point' | 'sleep' | 'fall' | 'spin' | 'sad' | 'wave' | 'sing' | 'eat';

interface Props {
  mood?: OttiMood;
  size?: number;
  look?: { x: number; y: number };    // -1..1 pupil direction
  talking?: boolean;
  hat?: string;                       // image url of a hat
  flip?: boolean;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
  autoTalk?: boolean;
}

const loop = { repeat: Infinity, ease: 'easeInOut' as const };

function useNarratorTalking(enabled: boolean) {
  const [t, setT] = useState(false);
  useEffect(() => (enabled ? narrator.subscribe((s) => setT(s.speaking)) : undefined), [enabled]);
  return t;
}

export const Otti = memo(function Otti({ mood = 'idle', size = 260, look, talking, hat, flip, onClick, className, style, autoTalk = true }: Props) {
  const uid = useId().replace(/:/g, '');
  const narr = useNarratorTalking(autoTalk && talking === undefined);
  const isTalking = talking ?? narr;
  const [blink, setBlink] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(0);

  // blinking
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const go = () => { t = setTimeout(() => { setBlink(true); setTimeout(() => setBlink(false), 130); go(); }, 1800 + Math.random() * 3200); };
    go();
    return () => clearTimeout(t);
  }, []);
  // talking mouth flaps
  useEffect(() => {
    if (!isTalking) { setMouthOpen(0); return; }
    const iv = setInterval(() => setMouthOpen(0.25 + Math.random() * 0.75), 110);
    return () => clearInterval(iv);
  }, [isTalking]);

  const eyeClosed = blink || mood === 'sleep' || mood === 'laugh';
  const pupil = useMemo(() => {
    if (mood === 'think') return { x: -8, y: -14 };
    if (mood === 'sleep') return { x: 0, y: 0 };
    if (look) return { x: look.x * 13, y: look.y * 11 };
    return { x: 3, y: 2 };
  }, [mood, look]);

  const body = bodyAnim(mood);
  const armL = armAnim(mood, 'l');
  const armR = armAnim(mood, 'r');
  const feet = feetAnim(mood);
  const tent = tentacleAnim(mood);
  const g = (n: string) => `${uid}${n}`;

  const eyeScale = mood === 'surprised' ? 1.14 : 1;
  const mouth = mouthPath(mood, isTalking ? mouthOpen : -1);

  return (
    <div className={className} style={{ width: size, height: size * 1.13, position: 'relative', cursor: onClick ? 'pointer' : undefined, ...style }} onClick={onClick}>
      <svg viewBox="0 0 300 340" width="100%" height="100%" style={{ overflow: 'visible', transform: flip ? 'scaleX(-1)' : undefined }} aria-label="אותי">
        <defs>
          <radialGradient id={g('body')} cx="38%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#8ff7ea" />
            <stop offset="42%" stopColor="#36d3c6" />
            <stop offset="80%" stopColor="#16a9a5" />
            <stop offset="100%" stopColor="#0d8886" />
          </radialGradient>
          <radialGradient id={g('purple')} cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#c47cff" />
            <stop offset="55%" stopColor="#8b31e0" />
            <stop offset="100%" stopColor="#5e18a8" />
          </radialGradient>
          <linearGradient id={g('tent')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#2cc6bd" />
            <stop offset="16%" stopColor="#5f7fe8" />
            <stop offset="30%" stopColor="#8a3ffc" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
          <radialGradient id={g('belly')} cx="50%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#fffaf0" />
            <stop offset="70%" stopColor="#fbe7c2" />
            <stop offset="100%" stopColor="#efd09c" />
          </radialGradient>
          <radialGradient id={g('sclera')} cx="45%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="75%" stopColor="#f3f0fb" />
            <stop offset="100%" stopColor="#cfc6e6" />
          </radialGradient>
          <radialGradient id={g('iris')} cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#9a5cf0" />
            <stop offset="60%" stopColor="#5d1fa8" />
            <stop offset="100%" stopColor="#3a0e75" />
          </radialGradient>
          <radialGradient id={g('shine')} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(255,255,255,.75)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
          <clipPath id={g('eyeclip')}><circle cx="172" cy="152" r="56" /></clipPath>
        </defs>

        {/* ground shadow */}
        <motion.ellipse cx="150" cy="326" rx="92" ry="12" fill="rgba(30,10,60,.28)"
          animate={mood === 'jump' || mood === 'excited' ? { rx: [92, 60, 92], opacity: [0.3, 0.12, 0.3] } : mood === 'fall' ? { rx: 110 } : { rx: 92 }}
          transition={mood === 'jump' ? { ...loop, duration: 0.9 } : mood === 'excited' ? { ...loop, duration: 0.45 } : { duration: 0.3 }} />

        <motion.g style={{ originX: 0.5, originY: 1 }} animate={body.animate} transition={body.transition}>
          {/* feet */}
          <motion.g animate={feet.l} transition={feet.t} style={{ originX: 0.6, originY: 0.3 }}>
            <ellipse cx="104" cy="300" rx="38" ry="24" fill={`url(#${g('purple')})`} />
            <ellipse cx="96" cy="292" rx="16" ry="7" fill="rgba(255,255,255,.28)" />
          </motion.g>
          <motion.g animate={feet.r} transition={feet.t} style={{ originX: 0.4, originY: 0.3 }}>
            <ellipse cx="200" cy="302" rx="42" ry="25" fill={`url(#${g('purple')})`} transform="rotate(-8 200 302)" />
            <ellipse cx="190" cy="292" rx="17" ry="7" fill="rgba(255,255,255,.28)" />
          </motion.g>

          {/* tentacle */}
          <motion.g animate={tent.animate} transition={tent.transition} style={{ originX: 0.85, originY: 1 }}>
            <path d="M138 90 C 130 56, 134 26, 112 10 C 90 -6, 54 2, 50 32 C 46 60, 78 72, 94 54 C 106 40, 96 24, 82 28"
              fill="none" stroke={`url(#${g('tent')})`} strokeWidth="27" strokeLinecap="round" />
            <path d="M118 16 C 96 0, 66 6, 60 28" fill="none" stroke="rgba(255,255,255,.4)" strokeWidth="6" strokeLinecap="round" />
          </motion.g>

          {/* back arm (left on screen) */}
          <motion.g animate={armL.animate} transition={armL.transition} style={{ originX: 0.92, originY: 0.75 }}>
            <rect x="8" y="176" width="70" height="40" rx="20" fill={`url(#${g('body')})`} transform="rotate(-28 62 196)" />
          </motion.g>

          {/* body */}
          <path d="M150 74 C 228 74, 262 150, 258 214 C 254 278, 208 312, 150 312 C 92 312, 44 280, 42 214 C 40 146, 74 74, 150 74 Z" fill={`url(#${g('body')})`} />
          <ellipse cx="112" cy="122" rx="42" ry="26" fill={`url(#${g('shine')})`} opacity=".7" transform="rotate(-30 112 122)" />
          {/* spots */}
          <ellipse cx="70" cy="168" rx="20" ry="32" fill={`url(#${g('purple')})`} transform="rotate(14 70 168)" />
          <circle cx="98" cy="214" r="10" fill={`url(#${g('purple')})`} />
          <ellipse cx="74" cy="250" rx="17" ry="20" fill={`url(#${g('purple')})`} />
          <circle cx="98" cy="282" r="12" fill={`url(#${g('purple')})`} />
          <circle cx="236" cy="246" r="9" fill={`url(#${g('purple')})`} />
          {/* eyebrow */}
          <motion.path d="M122 96 Q 160 82 194 92" stroke={`url(#${g('purple')})`} strokeWidth="11" strokeLinecap="round" fill="none"
            animate={{ y: mood === 'surprised' ? -10 : mood === 'sad' ? 6 : mood === 'think' ? -4 : 0, rotate: mood === 'think' ? -6 : mood === 'sad' ? 8 : 0 }} />

          {/* belly / muzzle */}
          <path d="M96 214 C 96 196, 120 190, 150 192 C 196 194, 226 196, 228 222 C 232 262, 196 284, 162 284 C 122 284, 96 262, 96 214 Z" fill={`url(#${g('belly')})`} />

          {/* mouth */}
          <path d={mouth.d} fill={mouth.fill} stroke="#6b2347" strokeWidth={mouth.stroke} strokeLinecap="round" strokeLinejoin="round" />
          {mouth.tongue && <path d={mouth.tongue} fill="#ff7aa2" />}
          {mood !== 'sleep' && <ellipse cx="112" cy="234" rx="13" ry="7" fill="rgba(255,120,160,.35)" />}
          <ellipse cx="214" cy="236" rx="12" ry="7" fill="rgba(255,120,160,.35)" />

          {/* eye */}
          <motion.g animate={{ scale: eyeScale }} style={{ originX: 0.5, originY: 0.5 }}>
            <circle cx="172" cy="152" r="60" fill="#0f8f8c" opacity=".35" />
            <circle cx="172" cy="152" r="56" fill={`url(#${g('sclera')})`} />
            <g clipPath={`url(#${g('eyeclip')})`}>
              <motion.g animate={{ x: pupil.x, y: pupil.y }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
                <circle cx="176" cy="154" r="31" fill={`url(#${g('iris')})`} />
                <motion.circle cx="176" cy="154" r="16" fill="#1d0638" animate={{ r: mood === 'surprised' ? 11 : mood === 'excited' ? 18 : 16 }} />
                <circle cx="186" cy="142" r="8" fill="#fff" />
                <circle cx="168" cy="166" r="3.5" fill="rgba(255,255,255,.8)" />
              </motion.g>
              {/* eyelid */}
              <motion.path d="M100 80 L 250 80 L 250 152 Q 172 172 100 152 Z" fill={`url(#${g('body')})`}
                initial={false} animate={{ y: eyeClosed ? 0 : -82 }} transition={{ duration: eyeClosed && blink ? 0.06 : 0.12 }} />
              {(mood === 'laugh') && <path d="M136 156 Q 172 128 208 156" stroke="#3a0e75" strokeWidth="7" fill="none" strokeLinecap="round" />}
              {(mood === 'sleep') && <path d="M136 150 Q 172 168 208 150" stroke="#0b6b69" strokeWidth="6" fill="none" strokeLinecap="round" />}
            </g>
            <circle cx="172" cy="152" r="56" fill="none" stroke="#0e7f7c" strokeWidth="3" opacity=".5" />
          </motion.g>

          {/* front arm (right on screen) */}
          <motion.g animate={armR.animate} transition={armR.transition} style={{ originX: 0.08, originY: 0.85 }}>
            <rect x="224" y="176" width="70" height="40" rx="20" fill={`url(#${g('body')})`} transform="rotate(-34 240 196)" />
            <ellipse cx="268" cy="168" rx="12" ry="6" fill="rgba(255,255,255,.3)" transform="rotate(-34 268 168)" />
          </motion.g>

          {hat && <image href={hat} x="70" y="-18" width="150" height="120" preserveAspectRatio="xMidYMax meet" />}
        </motion.g>

        {mood === 'sleep' && <ZZZ />}
        {mood === 'sing' && <Notes />}
        {mood === 'think' && <Thought />}
      </svg>
    </div>
  );
});

function ZZZ() {
  return (
    <g fontFamily="Fredoka, sans-serif" fontWeight="700" fill="#fff" stroke="#5b1fb0" strokeWidth="3" paintOrder="stroke">
      {[0, 1, 2].map((i) => (
        <motion.text key={i} x={236} y={90} fontSize={26 + i * 8}
          animate={{ x: [236, 256 + i * 6, 276], y: [96, 60 - i * 10, 20 - i * 16], opacity: [0, 1, 0] }}
          transition={{ duration: 2.4, delay: i * 0.8, repeat: Infinity }}>Z</motion.text>
      ))}
    </g>
  );
}
function Notes() {
  return (
    <g fill="#ffd23f" stroke="#5b1fb0" strokeWidth="3" paintOrder="stroke" fontSize="40">
      {[0, 1, 2].map((i) => (
        <motion.text key={i} x={240} y={120} animate={{ x: [240, 270 - i * 40, 300 - i * 70], y: [140, 80, 20], opacity: [0, 1, 0], rotate: [0, 15, -10] }} transition={{ duration: 2, delay: i * 0.6, repeat: Infinity }}>♪</motion.text>
      ))}
    </g>
  );
}
function Thought() {
  return (
    <motion.g animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 2, repeat: Infinity }}>
      <circle cx="252" cy="78" r="8" fill="#fff" stroke="#d9c8ff" strokeWidth="3" />
      <circle cx="270" cy="52" r="13" fill="#fff" stroke="#d9c8ff" strokeWidth="3" />
      <ellipse cx="292" cy="16" rx="26" ry="20" fill="#fff" stroke="#d9c8ff" strokeWidth="3" />
      <text x="282" y="26" fontSize="28" fontWeight="700" fill="#8a3ffc">?</text>
    </motion.g>
  );
}

// ---------- animation tables ----------
function bodyAnim(m: OttiMood) {
  switch (m) {
    case 'jump': return { animate: { y: [0, -90, 0, 0], scaleY: [0.9, 1.06, 0.88, 1], scaleX: [1.08, 0.96, 1.1, 1] }, transition: { ...loop, duration: 0.9, times: [0, 0.45, 0.85, 1] } };
    case 'excited': return { animate: { y: [0, -26, 0], scaleY: [1, 1.04, 0.95] }, transition: { ...loop, duration: 0.45 } };
    case 'dance': return { animate: { rotate: [-10, 10, -10], y: [0, -16, 0, -16, 0], x: [-10, 10, -10] }, transition: { ...loop, duration: 1 } };
    case 'run': return { animate: { y: [0, -14, 0], rotate: [6, 8, 6] }, transition: { ...loop, duration: 0.32 } };
    case 'laugh': return { animate: { rotate: [-4, 4, -4], y: [0, -6, 0], scaleY: [1, 0.96, 1] }, transition: { ...loop, duration: 0.3 } };
    case 'surprised': return { animate: { y: [0, -30, 0], scaleY: [1, 1.1, 1], rotate: [0, -4, 0] }, transition: { duration: 0.5 } };
    case 'think': return { animate: { rotate: [-3, -6, -3], y: [0, -3, 0] }, transition: { ...loop, duration: 2.4 } };
    case 'sleep': return { animate: { scaleY: [1, 0.95, 1], scaleX: [1, 1.03, 1], rotate: -6, y: 6 }, transition: { ...loop, duration: 2.6 } };
    case 'fall': return { animate: { rotate: [0, -20, 85, 80, 85], y: [0, -40, 40, 30, 40], x: [0, 10, -40, -40, -40] }, transition: { duration: 1.1, times: [0, 0.25, 0.7, 0.85, 1] } };
    case 'spin': return { animate: { rotate: [0, 360], y: [0, -60, 0] }, transition: { duration: 0.9, ease: 'easeInOut' as const } };
    case 'sad': return { animate: { scaleY: 0.96, rotate: 3, y: 4 }, transition: { duration: 0.6 } };
    case 'encourage': return { animate: { y: [0, -10, 0], rotate: [0, -3, 0] }, transition: { ...loop, duration: 0.8 } };
    case 'eat': return { animate: { scaleY: [1, 0.94, 1.03, 1], y: [0, 4, -2, 0] }, transition: { ...loop, duration: 0.5 } };
    default: return { animate: { scaleY: [1, 1.025, 1], scaleX: [1, 0.99, 1], y: 0, rotate: 0, x: 0 }, transition: { ...loop, duration: 2.8 } };
  }
}
function armAnim(m: OttiMood, side: 'l' | 'r') {
  const L = side === 'l';
  switch (m) {
    case 'wave': return L ? { animate: { rotate: 0 }, transition: {} } : { animate: { rotate: [-40, -8, -40] }, transition: { ...loop, duration: 0.5 } };
    case 'excited': case 'jump': return { animate: { rotate: L ? [50, 70, 50] : [-24, -46, -24] }, transition: { ...loop, duration: 0.45 } };
    case 'dance': return { animate: { rotate: L ? [40, -10, 40] : [10, -42, 10] }, transition: { ...loop, duration: 0.5 } };
    case 'run': return { animate: { rotate: L ? [-20, 30, -20] : [30, -30, 30] }, transition: { ...loop, duration: 0.32 } };
    case 'think': return L ? { animate: { rotate: 0 }, transition: {} } : { animate: { rotate: 38, x: -40, y: 22 }, transition: { duration: 0.4 } };
    case 'point': return L ? { animate: { rotate: 0 }, transition: {} } : { animate: { rotate: [-8, -14, -8], x: 14 }, transition: { ...loop, duration: 0.9 } };
    case 'encourage': return { animate: { rotate: L ? 60 : -40 }, transition: { type: 'spring' as const, stiffness: 200 } };
    case 'surprised': return { animate: { rotate: L ? 65 : -46 }, transition: { duration: 0.2 } };
    case 'laugh': return { animate: { rotate: L ? [10, 25, 10] : [10, -5, 10] }, transition: { ...loop, duration: 0.3 } };
    case 'sad': case 'sleep': return { animate: { rotate: L ? -25 : 30 }, transition: { duration: 0.6 } };
    case 'sing': return { animate: { rotate: L ? [40, 55, 40] : [-24, -42, -24] }, transition: { ...loop, duration: 0.8 } };
    case 'eat': return { animate: { rotate: L ? 20 : [10, -20, 10], x: L ? 0 : -20 }, transition: { ...loop, duration: 0.5 } };
    default: return { animate: { rotate: L ? [0, 6, 0] : [0, -6, 0], x: 0, y: 0 }, transition: { ...loop, duration: 2.8 } };
  }
}
function feetAnim(m: OttiMood) {
  if (m === 'run') return { l: { rotate: [-25, 25, -25], y: [0, -10, 0] }, r: { rotate: [25, -25, 25], y: [-10, 0, -10] }, t: { ...loop, duration: 0.32 } };
  if (m === 'dance') return { l: { y: [0, -14, 0, 0] }, r: { y: [0, 0, 0, -14] }, t: { ...loop, duration: 0.5 } };
  if (m === 'excited') return { l: { y: [0, -8, 0] }, r: { y: [-8, 0, -8] }, t: { ...loop, duration: 0.25 } };
  return { l: { rotate: 0, y: 0 }, r: { rotate: 0, y: 0 }, t: { duration: 0.3 } };
}
function tentacleAnim(m: OttiMood) {
  if (m === 'excited' || m === 'jump' || m === 'dance') return { animate: { rotate: [-14, 14, -14] }, transition: { ...loop, duration: 0.4 } };
  if (m === 'surprised') return { animate: { rotate: [0, 18, -6, 0], scale: [1, 1.12, 1] }, transition: { duration: 0.5 } };
  if (m === 'sad' || m === 'sleep') return { animate: { rotate: -22, y: 8 }, transition: { duration: 0.8 } };
  if (m === 'think') return { animate: { rotate: [-4, 6, -4] }, transition: { ...loop, duration: 1.6 } };
  return { animate: { rotate: [-5, 5, -5] }, transition: { ...loop, duration: 3 } };
}
function mouthPath(m: OttiMood, talk: number) {
  // talk: -1 = not talking, 0..1 openness
  if (talk >= 0) {
    const o = 8 + talk * 26;
    return { d: `M132 236 Q 162 ${236 - 4} 192 236 Q 190 ${236 + o} 162 ${238 + o} Q 134 ${236 + o} 132 236 Z`, fill: '#8a1f4a', stroke: 4, tongue: talk > 0.5 ? `M146 ${236 + o * 0.7} Q 162 ${236 + o * 0.35} 178 ${236 + o * 0.7} Q 162 ${240 + o} 146 ${236 + o * 0.7} Z` : undefined };
  }
  switch (m) {
    case 'surprised': return { d: 'M150 246 a 13 16 0 1 0 26 0 a 13 16 0 1 0 -26 0', fill: '#8a1f4a', stroke: 4 };
    case 'sad': return { d: 'M138 262 Q 162 244 188 262', fill: 'none', stroke: 6 };
    case 'think': return { d: 'M146 254 Q 166 250 184 242', fill: 'none', stroke: 6 };
    case 'sleep': return { d: 'M150 252 a 10 6 0 1 0 22 0 a 10 6 0 1 0 -22 0', fill: '#8a1f4a', stroke: 3 };
    case 'idle': return { d: 'M134 240 Q 162 262 192 240', fill: 'none', stroke: 6 };
    case 'eat': return { d: 'M132 236 Q 162 232 192 236 Q 188 270 162 272 Q 136 270 132 236 Z', fill: '#8a1f4a', stroke: 4, tongue: 'M146 258 Q 162 250 178 258 Q 162 270 146 258 Z' };
    default: // happy, laugh, excited, ...
      return { d: 'M128 232 Q 162 226 198 232 Q 194 280 162 282 Q 130 280 128 232 Z', fill: '#8a1f4a', stroke: 4, tongue: 'M142 266 Q 162 252 184 266 Q 162 284 142 266 Z' };
  }
}

/** Plays a mood once then returns to `base`. */
export function useOttiMood(base: OttiMood = 'idle') {
  const [mood, setMood] = useState<OttiMood>(base);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const baseRef = useRef(base);
  baseRef.current = base;
  const play = useCallback((m: OttiMood, ms = 1400) => {
    setMood(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMood(baseRef.current), ms);
  }, []);
  useEffect(() => { setMood(base); }, [base]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [mood, play, setMood] as const;
}
