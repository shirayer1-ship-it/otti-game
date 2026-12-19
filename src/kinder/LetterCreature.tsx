/**
 * A letter drawn as its memory-aid character (like the מ creature in MemMonster.tsx):
 * the body is the letter itself, built from its tracing strokes, with a face and a few small extras.
 */
import { motion } from 'framer-motion';
import { letterById } from '../content/letters';
import type { LetterAid } from './letterAids';

const W = (id: string) => `assets/words/w_${id}.webp`;
const pathOf = (pts: number[][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');

export function LetterCreature({ letter, aid, size = 420, talking = false, active = false }: { letter: string; aid: LetterAid; size?: number; talking?: boolean; active?: boolean }) {
  const L = letterById(letter);
  const [light, main, dark] = aid.color;
  const gid = `lc-${letter}`;
  const strokes = L.strokes.map(pathOf);
  const props = aid.props ?? [];
  const { eyes, mouth, sleepy } = aid.face;
  const [mx, my] = mouth;
  return (
    <motion.div animate={{ y: [0, -8, 0], scaleY: [1, 1.03, 1] }} transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
      style={{ width: size, height: size, transformOrigin: '50% 100%' }}>
      <svg viewBox="0 0 100 100" width={size} height={size} style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"><stop offset="0" stopColor={light} /><stop offset="1" stopColor={main} /></linearGradient>
        </defs>
        <ellipse cx="50" cy="99" rx="40" ry="4" fill="rgba(40,10,80,.18)" />
        {props.includes('pond') && <ellipse cx="24" cy="98" rx="18" ry="5" fill="#5fc3f0" stroke="#2a7fb0" strokeWidth="1.2" />}
        {props.includes('teddy') && (
          <g>
            <image href={W('teddy_bear')} x="34" y="44" width="40" height="40" />
            <motion.text x="70" y="40" fontSize="12" fontWeight="700" fill="#fff" stroke={dark} strokeWidth="0.8"
              animate={{ opacity: [0, 1, 0], y: [44, 30, 22] }} transition={{ repeat: Infinity, duration: 2.2 }}>Z</motion.text>
          </g>
        )}
        {props.includes('wings') && (
          <g>
            {[[38, 4], [64, 4]].map(([x, y], i) => (
              <motion.ellipse key={i} cx={x} cy={y} rx="12" fill="rgba(230,250,255,.9)" stroke="#8fc9e8" strokeWidth="1.2"
                animate={{ ry: [7, 3, 7] }} transition={{ repeat: Infinity, duration: 0.3 }} />
            ))}
          </g>
        )}
        {/* body = the letter */}
        {strokes.map((d, i) => <path key={'s' + i} d={d} stroke={dark} strokeWidth="16" fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        {strokes.map((d, i) => <path key={'b' + i} d={d} stroke={`url(#${gid})`} strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        {strokes.map((d, i) => <path key={'h' + i} d={d} stroke="#fff" strokeOpacity=".35" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" transform="translate(-1.5 -2)" />)}
        {/* zayin's stripes: a bee */}
        {props.includes('wings') && [36, 50, 64].map((y) => <line key={y} x1="45" x2="57" y1={y} y2={y} stroke="#3a2a00" strokeWidth="3" strokeLinecap="round" opacity=".75" />)}
        {props.includes('siren') && (
          <motion.circle cx="47" cy="2" r="6.5" stroke={dark} strokeWidth="1.4"
            animate={{ fill: active ? ['#ff3b3b', '#3b7bff', '#ff3b3b'] : '#ff8080' }} transition={{ repeat: active ? Infinity : 0, duration: 0.5 }} />
        )}
        {props.includes('headband') && <path d="M14 2 Q26 -4 40 4" stroke="#ff3b6b" strokeWidth="4" fill="none" strokeLinecap="round" />}
        {props.includes('scarf') && <path d={`M${mx - 14} ${my + 7} Q${mx} ${my + 12} ${mx + 14} ${my + 7}`} stroke="#ff5f5f" strokeWidth="5" fill="none" strokeLinecap="round" />}
        {props.includes('tongue') && (
          <motion.path d="M14 46 L4 46 M4 46 L0 42 M4 46 L0 50" stroke="#e8264a" strokeWidth="2" fill="none" strokeLinecap="round"
            animate={{ opacity: talking ? 1 : [0, 0, 1, 0] }} transition={{ repeat: Infinity, duration: 1.6 }} />
        )}
        {props.includes('beak') && <path d="M80 15 L92 19 L80 23 Z" fill="#ff9a1a" stroke="#a34800" strokeWidth="1.2" strokeLinejoin="round" />}
        {props.includes('ears') && <path d="M22 12 Q8 16 12 34 Q20 30 28 16 Z" fill="#7a4a1f" stroke={dark} strokeWidth="1.4" />}
        {props.includes('gems') && [[16, 12, '#ff4d6d'], [49, 14, '#3dc1ff'], [84, 12, '#7cd65a']].map(([x, y, c]) => (
          <circle key={String(x)} cx={x as number} cy={y as number} r="4.5" fill={c as string} stroke="#fff" strokeWidth="1.2" />
        ))}
        {props.includes('notes') && talking && (
          <motion.text x="40" y="0" fontSize="14" fill="#fff" stroke={dark} strokeWidth="0.6" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0], y: [0, -16] }} transition={{ repeat: Infinity, duration: 1 }}>♪</motion.text>
        )}
        {/* face */}
        {eyes.map(([x, y], i) => {
          const blink = { repeat: Infinity, duration: 4, times: [0, 0.9, 0.95, 1] };
          return sleepy && !talking ? (
            <g key={i}>
              <circle cx={x} cy={y} r="7" fill={main} stroke={dark} strokeWidth="1.6" />
              <path d={`M${x - 4.5} ${y + 0.5} Q${x} ${y + 4} ${x + 4.5} ${y + 0.5}`} stroke="#2a1450" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            </g>
          ) : (
            <g key={i}>
              <motion.ellipse cx={x} cy={y} rx="7" fill="#fff" stroke={dark} strokeWidth="1.6" animate={{ ry: [7, 7, 0.8, 7] }} transition={blink} />
              <motion.g animate={{ opacity: [1, 1, 0, 1] }} transition={blink}>
                <circle cx={x + 1} cy={y + 1} r="3.4" fill="#2a1450" />
                <circle cx={x + 2.2} cy={y - 0.6} r="1.2" fill="#fff" />
              </motion.g>
            </g>
          );
        })}
        <circle cx={eyes[1][0] + 9} cy={eyes[1][1] + 9} r="3" fill="#ff8fc4" opacity=".75" />
        {talking
          ? <motion.ellipse cx={mx} cy={my} rx="4.2" fill="#7a1035" stroke={dark} strokeWidth="1.2" animate={{ ry: [1.5, 4, 1.5, 4, 1.5] }} transition={{ duration: 0.9 }} />
          : <path d={`M${mx - 4} ${my - 1} Q${mx} ${my + 3.5} ${mx + 4} ${my - 1}`} stroke="#2a1450" strokeWidth="1.8" fill="none" strokeLinecap="round" />}
      </svg>
    </motion.div>
  );
}
