/**
 * The memory aid for מ: the letter itself, drawn as a friendly creature.
 * Its opening at the bottom left is a mouth – when it eats something tasty it says "מְמְמְ".
 * The strokes follow the tracing guide in content/letters.ts, so the creature IS the letter.
 */
import { motion } from 'framer-motion';

export type MouthState = 'closed' | 'open' | 'chew';

export function MemMonster({ size = 360, mouth = 'closed', color = '#8a3ffc', bounce = true }: { size?: number; mouth?: MouthState; color?: string; bounce?: boolean }) {
  const strokes = [
    'M17 16 L28 27 L27 86',
    'M28 27 Q34 18 46 18 L76 18 Q84 18 84 26 L84 86 L56 86',
  ];
  const ry = mouth === 'open' ? 9 : mouth === 'chew' ? [2, 8, 2, 8, 2] : 2;
  return (
    <motion.div animate={bounce ? { y: [0, -8, 0], scaleY: [1, 1.03, 1] } : {}} transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
      style={{ width: size, height: size, transformOrigin: '50% 100%' }}>
      <svg viewBox="0 0 100 100" width={size} height={size} style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id="memBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c79bff" /><stop offset="1" stopColor={color} /></linearGradient>
        </defs>
        <ellipse cx="52" cy="97" rx="40" ry="4" fill="rgba(40,10,80,.18)" />
        {/* body = the letter */}
        {strokes.map((d) => <path key={d + 's'} d={d} stroke="#4b1fa0" strokeWidth="16" fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        {strokes.map((d) => <path key={d} d={d} stroke="url(#memBody)" strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        {strokes.map((d) => <path key={d + 'h'} d={d} stroke="#fff" strokeOpacity=".35" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" transform="translate(-1.5 -2)" />)}
        {/* eyes */}
        {[[52, 13], [69, 10]].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="7" fill="#fff" stroke="#4b1fa0" strokeWidth="1.6" />
            <motion.circle cx={x + 1} cy={y + 1} r="3.4" fill="#2a1450" animate={{ cx: mouth === 'open' ? [x + 1, x - 1.5, x + 1] : x + 1 }} transition={{ duration: 0.6 }} />
            <circle cx={x + 2.2} cy={y - 0.6} r="1.2" fill="#fff" />
            <motion.rect x={x - 8} y={y - 8} width="16" fill={color} rx="2" animate={{ height: [0, 0, 16, 0] }} transition={{ repeat: Infinity, duration: 4, times: [0, 0.9, 0.95, 1] }} />
          </g>
        ))}
        {/* cheeks */}
        <circle cx="80" cy="34" r="3.4" fill="#ff8fc4" opacity=".8" />
        {/* the mouth: the opening between the left leg and the bottom bar */}
        <motion.ellipse cx="42" cy="86" rx="7.5" fill="#7a1035" stroke="#4b1fa0" strokeWidth="1.6" animate={{ ry }} transition={mouth === 'chew' ? { duration: 0.9 } : { type: 'spring', stiffness: 300, damping: 14 }} />
        <motion.ellipse cx="42" cy="88.5" rx="4" fill="#ff6b8b" animate={{ ry: mouth === 'open' ? 3 : 0.6, opacity: mouth === 'closed' ? 0 : 1 }} />
      </svg>
    </motion.div>
  );
}

/**
 * Generic letter creature for letters that have no illustrated memory aid yet:
 * the letter sits on a friendly body with eyes and a mouth (mouth at the same spot as the mem creature's,
 * so the feeding games work the same for every letter).
 */
export function LetterBuddy({ char, size = 360, mouth = 'closed', color = '#8a3ffc' }: { char: string; size?: number; mouth?: MouthState; color?: string }) {
  const ry = mouth === 'open' ? 8 : mouth === 'chew' ? [2, 7, 2, 7, 2] : 2;
  return (
    <motion.div animate={{ y: [0, -8, 0], scaleY: [1, 1.03, 1] }} transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
      style={{ width: size, height: size, transformOrigin: '50% 100%' }}>
      <svg viewBox="0 0 100 100" width={size} height={size} style={{ overflow: 'visible' }}>
        <defs>
          <radialGradient id="buddyBody" cx="35%" cy="28%" r="80%"><stop offset="0" stopColor="#d9bcff" /><stop offset=".55" stopColor={color} /><stop offset="1" stopColor="#4b1fa0" /></radialGradient>
        </defs>
        <ellipse cx="50" cy="97" rx="36" ry="4" fill="rgba(40,10,80,.18)" />
        <rect x="14" y="16" width="72" height="74" rx="24" fill="url(#buddyBody)" stroke="#fff" strokeWidth="3" />
        <text x="50" y="66" textAnchor="middle" fontSize="44" fontWeight="700" fill="#fff" fontFamily="Fredoka, sans-serif" style={{ paintOrder: 'stroke' }} stroke="#4b1fa0" strokeWidth="2">{char}</text>
        {[[38, 14], [62, 14]].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="7.5" fill="#fff" stroke="#4b1fa0" strokeWidth="1.6" />
            <circle cx={x + 1} cy={y + 1} r="3.6" fill="#2a1450" />
            <circle cx={x + 2.2} cy={y - 0.6} r="1.2" fill="#fff" />
          </g>
        ))}
        <circle cx="24" cy="76" r="3.4" fill="#ff8fc4" opacity=".8" />
        <motion.ellipse cx="42" cy="86" rx="8" fill="#7a1035" stroke="#fff" strokeWidth="1.6" animate={{ ry }} transition={mouth === 'chew' ? { duration: 0.9 } : { type: 'spring', stiffness: 300, damping: 14 }} />
      </svg>
    </motion.div>
  );
}
