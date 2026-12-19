/**
 * Shared mini-game machinery:
 *  - useRounds(): runs a list of rounds with the feedback ladder
 *    (success → confetti + star + Otti joy; mistake → "almost!" → hint → demonstration + a similar item later)
 *  - mastery + history recording, star rewards
 *  - <TokenFace/> renders letters / syllables / words / pictures inside a themed "skin" (balloon, shell, mirror…)
 */
import { motion } from 'framer-motion';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Round, Token } from '../game/types';
import type { ActivityDef, Skin, StationDef } from '../stations/stations';
import type { OttiMood } from '../characters/Otti';
import { narrator } from '../audio/narrator';
import { sfx } from '../audio/sfx';
import { fx } from '../animations/fx';
import { PHRASES, type Line } from '../content/phrases';
import { speakLine } from '../components/ui';
import { updateProfile, activeProfile } from '../progress/store';
import { applyAnswer } from '../learning/mastery';
import { addStars } from '../progress/rewards';
import { shuffle, sleep } from '../utils/rng';

// ---------------------------------------------------------------- engine context
export interface EngineEnv {
  act: ActivityDef;
  station: StationDef;
  otti: (m: OttiMood, ms?: number) => void;
  finish: (r: { rounds: number; firstTry: number }) => void;
  /** Praise lines for a right answer (default PHRASES.success, which talks about reading). */
  success?: Line[];
}
export const EngineCtx = createContext<EngineEnv>(null as any);
export const useEngine = () => useContext(EngineCtx);

export interface Pt { x: number; y: number }

/** Speaks a round's prompt (instruction + item). */
export function sayPrompt(r: Round) {
  return narrator.say(r.prompt, { caption: r.promptText ?? r.prompt.join(' ') });
}

export interface RoundsApi {
  round: Round;
  index: number;
  total: number;
  attempts: number;
  /** 0 = normal, 1 = hint showing, 2 = answer revealed (demonstration) */
  hint: 0 | 1 | 2;
  /** bump when a new round starts (use as a React key for entry animations) */
  key: string;
  locked: boolean;
  /** Report an answer. Returns true if correct. */
  answer: (correct: boolean, at?: Pt, opts?: { token?: Token; silent?: boolean; hold?: boolean }) => Promise<boolean>;
  /** Advance after a correct answer that used `hold` (engine played its own animation). */
  next: () => void;
  replay: () => void;
  isTarget: (t: Token) => boolean;
}

/**
 * Round runner with the gentle feedback ladder. `successMs` is how long the success
 * moment lasts before the next round appears.
 */
export function useRounds(initial: Round[], opts: { successMs?: number; autoPrompt?: boolean; promptDelay?: number } = {}): RoundsApi | null {
  const env = useEngine();
  const [queue, setQueue] = useState<Round[]>(initial);
  const [index, setIndex] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [hint, setHint] = useState<0 | 1 | 2>(0);
  const [locked, setLocked] = useState(false);
  const stats = useRef({ firstTry: 0, scored: 0, retried: new Set<string>() });
  const round = queue[index];
  const total = initial.length;
  const doneRef = useRef(false);

  useEffect(() => {
    if (!round) return;
    if (opts.autoPrompt === false) return;
    const t = setTimeout(() => sayPrompt(round), opts.promptDelay ?? 450);
    return () => clearTimeout(t);
  }, [round?.id, index]);

  const advance = useCallback(() => {
    setAttempts(0); setHint(0); setLocked(false);
    if (index + 1 >= queue.length) {
      if (doneRef.current) return;
      doneRef.current = true;
      env.finish({ rounds: stats.current.scored, firstTry: stats.current.firstTry });
    } else setIndex((i) => i + 1);
  }, [index, queue.length, env]);

  const answer = useCallback(async (correct: boolean, at?: Pt, o: { token?: Token; silent?: boolean; hold?: boolean } = {}) => {
    if (locked || !round) return false;
    const p = { x: at?.x ?? 800, y: at?.y ?? 450 };
    if (correct) {
      setLocked(true);
      const first = attempts === 0 && hint === 0;
      const isRetry = round.id.includes('~');
      if (!isRetry) { stats.current.scored += 1; if (first) stats.current.firstTry += 1; }
      // learning record
      updateProfile((pr) => applyAnswer(pr, { skills: round.skills, attempts: attempts + 1, usedHint: hint >= 1, shownAnswer: hint >= 2, station: env.station.n }));
      sfx(first ? 'bigSuccess' : 'success');
      fx.burst(p.x, p.y, 'success', first ? 40 : 24);
      env.otti(first ? (Math.random() < 0.5 ? 'excited' : 'jump') : 'happy', 1600);
      if (!o.silent) {
        const sayTok = o.token?.say ?? o.token?.text;
        narrator.stop();
        const praise = env.success ?? PHRASES.success;
        if (sayTok && o.token?.kind !== 'picture') narrator.say([sayTok]).then(() => speakLine(praise));
        else speakLine(praise);
      }
      fx.flyStar(p.x, p.y, () => { sfx('star'); addStars(1); }, 250);
      if (!o.hold) { await sleep(opts.successMs ?? 1500); advance(); }
      return true;
    }
    // ----- mistake: never punish
    const a = attempts + 1;
    setAttempts(a);
    sfx('oops');
    env.otti('encourage', 1400);
    if (a === 1) speakLine(PHRASES.tryAgain);
    else if (a === 2) {
      setHint(1);
      await speakLine(PHRASES.hint);
      if (round.hint) narrator.say(round.hint); else sayPrompt(round);
    } else {
      setHint(2);
      speakLine(PHRASES.showAnswer, { extra: [round.target.say ?? round.target.text] });
      // schedule a similar item later in the activity (spaced retry)
      if (!stats.current.retried.has(round.id)) {
        stats.current.retried.add(round.id);
        setQueue((q) => [...q, { ...round, id: round.id + '~', options: shuffle(round.options) }]);
      }
    }
    return false;
  }, [locked, round, attempts, hint, env, advance]);

  const api = useMemo<RoundsApi | null>(() => round ? ({
    round, index: Math.min(index, total - 1), total, attempts, hint, locked, key: round.id + ':' + index,
    answer, next: advance, replay: () => sayPrompt(round),
    isTarget: (t: Token) => t.id === round.target.id || (t.kind === round.target.kind && t.text === round.target.text && t.kind !== 'picture'),
  }) : null, [round, index, total, attempts, hint, locked, answer, advance]);
  if (import.meta.env.DEV) (window as any).__rounds = api; // QA hook (dev builds only)
  return api;
}

// ---------------------------------------------------------------- visuals
const SKIN_COLORS = ['#ff5d9e', '#2ccfc4', '#ffd23f', '#8a3ffc', '#5ccf4a', '#ff9f1c', '#3d8bff'];
export const skinColor = (i: number) => SKIN_COLORS[i % SKIN_COLORS.length];

/** Font size that fits `text` (Hebrew, with nikud) into a box `box` px wide. */
export function fitWidth(text: string, box: number) {
  const n = Math.max(1, [...text.replace(/[\u0591-\u05C7]/g, '')].length);
  return Math.min(box * 0.78, (box * 1.18) / (n * 0.56));
}
/** Fit font size to the text length. */
export function fitFont(text: string, base: number) {
  const n = [...text.replace(/[֑-ׇ]/g, '')].length;
  if (n <= 2) return base;
  if (n <= 4) return base * 0.78;
  if (n <= 7) return base * 0.6;
  if (n <= 12) return base * 0.45;
  return base * 0.34;
}

/** Background shape for a skin. Size w×h. */
export function SkinShape({ skin, w, h, color }: { skin: Skin | 'plain'; w: number; h: number; color: string }) {
  const id = useMemo(() => 'g' + Math.random().toString(36).slice(2, 8), []);
  const grad = (
    <defs>
      <radialGradient id={id} cx="35%" cy="30%" r="80%">
        <stop offset="0" stopColor="#fff" stopOpacity=".95" />
        <stop offset=".25" stopColor={color} stopOpacity=".95" />
        <stop offset="1" stopColor={color} />
      </radialGradient>
      <linearGradient id={id + 'w'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c98a4b" /><stop offset="1" stopColor="#8c5427" /></linearGradient>
      <linearGradient id={id + 'p'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffdf6" /><stop offset="1" stopColor="#f3e2c0" /></linearGradient>
    </defs>
  );
  const S = (children: ReactNode, vb = '0 0 100 100') => (
    <svg viewBox={vb} width={w} height={h} preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, overflow: 'visible', filter: 'drop-shadow(0 8px 8px rgba(0,0,0,.25))' }}>{grad}{children}</svg>
  );
  switch (skin) {
    case 'balloon':
      return S(<>
        <path d="M50 118 C 46 108, 54 104, 50 96" stroke="#fff" strokeWidth="1.2" fill="none" />
        <ellipse cx="50" cy="46" rx="44" ry="50" fill={`url(#${id})`} />
        <path d="M45 95 L55 95 L50 89 Z" fill={color} />
        <ellipse cx="32" cy="26" rx="9" ry="14" fill="#fff" opacity=".55" transform="rotate(-25 32 26)" />
      </>);
    case 'bubble':
      return S(<>
        <circle cx="50" cy="50" r="48" fill="rgba(180,240,255,.25)" stroke="rgba(255,255,255,.9)" strokeWidth="2.5" />
        <circle cx="50" cy="50" r="46" fill="none" stroke="url(#rb)" strokeWidth="3" opacity=".6" />
        <defs><linearGradient id="rb" x1="0" x2="1"><stop offset="0" stopColor="#ff8fd0" /><stop offset=".5" stopColor="#8ff0ff" /><stop offset="1" stopColor="#ffe36e" /></linearGradient></defs>
        <ellipse cx="30" cy="28" rx="12" ry="7" fill="#fff" opacity=".8" transform="rotate(-35 30 28)" />
      </>);
    case 'star': case 'meteor':
      return S(skin === 'star'
        ? <path d="M50 2 L63 34 L98 36 L71 58 L80 94 L50 74 L20 94 L29 58 L2 36 L37 34 Z" fill={`url(#${id})`} stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
        : <><path d="M10 50 C 4 24, 30 4, 54 8 C 84 12, 98 34, 92 60 C 86 88, 52 98, 30 88 C 14 80, 14 66, 10 50 Z" fill="#9a7c6a" stroke="#fff" strokeWidth="3" /><circle cx="34" cy="34" r="8" fill="#7c5f4f" /><circle cx="70" cy="66" r="10" fill="#7c5f4f" /><circle cx="68" cy="28" r="5" fill="#7c5f4f" /></>);
    case 'shell':
      return S(<>
        <path d="M50 98 C 14 96, 0 64, 6 40 C 12 14, 34 2, 50 2 C 66 2, 88 14, 94 40 C 100 64, 86 96, 50 98 Z" fill={`url(#${id})`} stroke="#fff" strokeWidth="3" />
        {[-34, -17, 0, 17, 34].map((a) => <path key={a} d={`M50 96 L${50 + a * 1.2} 8`} stroke="rgba(255,255,255,.45)" strokeWidth="2.5" />)}
      </>);
    case 'scoop':
      return S(<>
        <path d="M6 62 C 0 30, 22 4, 50 4 C 78 4, 100 30, 94 62 C 90 70, 84 64, 78 72 C 72 80, 64 70, 56 78 C 48 86, 42 72, 34 78 C 26 84, 20 70, 12 74 C 6 76, 7 68, 6 62 Z" fill={`url(#${id})`} stroke="#fff" strokeWidth="3" />
        <ellipse cx="30" cy="24" rx="12" ry="7" fill="#fff" opacity=".5" transform="rotate(-25 30 24)" />
      </>);
    case 'leaf':
      return S(<>
        <path d="M50 98 C 10 80, 2 40, 20 12 C 34 2, 66 2, 80 12 C 98 40, 90 80, 50 98 Z" fill={`url(#${id})`} stroke="#fff" strokeWidth="3" />
        <path d="M50 96 L50 8" stroke="rgba(255,255,255,.6)" strokeWidth="3" />
      </>);
    case 'planet':
      return S(<>
        <circle cx="50" cy="50" r="40" fill={`url(#${id})`} />
        <ellipse cx="50" cy="54" rx="56" ry="12" fill="none" stroke="#ffe8a8" strokeWidth="5" opacity=".9" transform="rotate(-14 50 54)" />
      </>);
    case 'mirror':
      return S(<>
        <ellipse cx="50" cy="50" rx="46" ry="49" fill="#f7c948" stroke="#b9851c" strokeWidth="3" />
        <ellipse cx="50" cy="50" rx="38" ry="41" fill="#dff7ff" />
        <path d="M24 30 Q 32 18 44 14" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".9" />
        {[[50, 2], [50, 98], [2, 50], [98, 50]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="#ff5d9e" stroke="#fff" strokeWidth="1.5" />)}
      </>);
    case 'sign': case 'gate':
      return S(<>
        <rect x="44" y="60" width="12" height="40" fill="#8c5427" />
        <rect x="2" y="6" width="96" height="62" rx="10" fill={`url(#${id}w)`} stroke="#5d3413" strokeWidth="3" />
        <rect x="8" y="12" width="84" height="50" rx="7" fill={`url(#${id}p)`} />
      </>);
    case 'book':
      return S(<>
        <path d="M2 10 Q 26 2 50 12 Q 74 2 98 10 L98 92 Q 74 84 50 94 Q 26 84 2 92 Z" fill={color} />
        <path d="M6 12 Q 28 6 50 16 L50 90 Q 28 80 6 88 Z M94 12 Q 72 6 50 16 L50 90 Q 72 80 94 88 Z" fill={`url(#${id}p)`} />
        <path d="M50 16 L50 90" stroke="#d8c39e" strokeWidth="2" />
      </>);
    case 'speech':
      return S(<>
        <path d="M10 4 H90 Q98 4 98 12 V70 Q98 78 90 78 H34 L18 96 L22 78 H10 Q2 78 2 70 V12 Q2 4 10 4 Z" fill="#fff" stroke={color} strokeWidth="4" />
      </>);
    case 'stone': case 'mound':
      return S(skin === 'stone'
        ? <><ellipse cx="50" cy="60" rx="48" ry="34" fill="#8fa0b3" /><ellipse cx="50" cy="52" rx="46" ry="32" fill="#b9c7d6" /><ellipse cx="36" cy="40" rx="14" ry="6" fill="#fff" opacity=".45" /></>
        : <><path d="M2 96 C 10 40, 30 18, 50 18 C 70 18, 90 40, 98 96 Z" fill="#f2cf8a" stroke="#d7a85a" strokeWidth="3" /><circle cx="30" cy="70" r="2" fill="#d7a85a" /><circle cx="64" cy="52" r="2" fill="#d7a85a" /></>);
    case 'tube':
      return S(<>
        <rect x="18" y="2" width="64" height="8" rx="3" fill="#cfe8ff" stroke="#fff" strokeWidth="2" />
        <path d="M24 8 V78 A26 22 0 0 0 76 78 V8 Z" fill="rgba(220,245,255,.55)" stroke="#fff" strokeWidth="3" />
        <path d="M27 50 V78 A23 19 0 0 0 73 78 V50 Z" fill={color} opacity=".85" />
      </>);
    case 'wagon':
      return S(<>
        <rect x="4" y="10" width="92" height="66" rx="10" fill={`url(#${id})`} stroke="#fff" strokeWidth="3" />
        <rect x="12" y="18" width="76" height="50" rx="6" fill="#fff8ec" />
        <circle cx="24" cy="86" r="12" fill="#4b3a6b" stroke="#fff" strokeWidth="3" /><circle cx="76" cy="86" r="12" fill="#4b3a6b" stroke="#fff" strokeWidth="3" />
      </>);
    case 'drum':
      return S(<>
        <path d="M6 24 V76 Q50 100 94 76 V24" fill={color} stroke="#fff" strokeWidth="3" />
        {[18, 34, 50, 66, 82].map((x) => <path key={x} d={`M${x} 34 L${x + 8} 80`} stroke="#fff" strokeWidth="2.5" opacity=".7" />)}
        <ellipse cx="50" cy="24" rx="44" ry="18" fill="#fff7e8" stroke="#d9c6a0" strokeWidth="3" />
      </>);
    case 'monster':
      return S(<>
        <ellipse cx="50" cy="56" rx="46" ry="42" fill={`url(#${id})`} />
      </>);
    case 'bed':
      return S(<>
        <rect x="2" y="56" width="96" height="30" rx="6" fill="#8ad8ff" stroke="#fff" strokeWidth="3" />
        <rect x="2" y="30" width="12" height="66" rx="4" fill="#f5a3c7" /><rect x="86" y="40" width="12" height="56" rx="4" fill="#f5a3c7" />
        <rect x="14" y="10" width="72" height="56" rx="14" fill="#fff" stroke={color} strokeWidth="4" />
      </>);
    case 'customer':
      return S(<path d="M10 4 H90 Q98 4 98 12 V80 Q98 88 90 88 H10 Q2 88 2 80 V12 Q2 4 10 4 Z" fill={`url(#${id}p)`} stroke={color} strokeWidth="4" />);
    case 'card': default:
      return S(<>
        <rect x="2" y="2" width="96" height="96" rx="16" fill={`url(#${id}p)`} stroke="#fff" strokeWidth="4" />
        <rect x="8" y="8" width="84" height="84" rx="12" fill="none" stroke={color} strokeWidth="3" strokeDasharray="6 5" opacity=".7" />
      </>);
  }
}

/** Displays a token's content (text with nikud and/or picture). */
export function TokenContent({ t, size, color = '#3a2363', pictureOnly, textOnly }: { t: Token; size: number; color?: string; pictureOnly?: boolean; textOnly?: boolean }) {
  if (!textOnly && t.image && (t.kind === 'picture' || pictureOnly)) {
    return <img src={t.image} alt="" draggable={false} style={{ width: size, height: size, objectFit: 'contain', pointerEvents: 'none', filter: 'drop-shadow(0 4px 4px rgba(0,0,0,.2))' }} />;
  }
  if (t.kind === 'mark') {
    return <div className="nq" style={{ fontSize: size * 1.25, lineHeight: 1, color: '#8a3ffc', fontWeight: 700, pointerEvents: 'none', marginTop: -size * 0.15 }}>{t.text}</div>;
  }
  return (
    <div className="nq" dir="rtl" style={{ fontSize: fitWidth(t.text, size), color, fontWeight: 700, lineHeight: 1.25, whiteSpace: 'nowrap', textShadow: '0 2px 0 rgba(255,255,255,.7)', pointerEvents: 'none' }}>
      {t.text}
    </div>
  );
}

/** A token inside a skin – the standard pickable item. */
export function TokenFace({ t, skin, w, h, color, hint, dim, onTap, style, textColor, pad = 0.66, children }: {
  t: Token; skin: Skin | 'plain'; w: number; h: number; color: string; hint?: 0 | 1 | 2 | boolean; dim?: boolean; onTap?: (e: React.PointerEvent) => void; style?: React.CSSProperties; textColor?: string; pad?: number; children?: ReactNode;
}) {
  const inner = Math.min(w, h) * pad;
  const contentTop = skin === 'balloon' ? '-8%' : skin === 'sign' || skin === 'gate' ? '-28%' : skin === 'bed' ? '-22%' : skin === 'scoop' ? '-10%' : skin === 'wagon' ? '-14%' : skin === 'drum' ? '-46%' : skin === 'speech' ? '-14%' : skin === 'mound' ? '20%' : skin === 'tube' ? '-20%' : '0';
  return (
    <motion.div
      role="button" aria-label={t.say ?? t.text} tabIndex={0}
      onPointerDown={onTap} onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && onTap) onTap(e as any); }}
      animate={hint === 2 ? { scale: [1, 1.18, 1], rotate: [0, -4, 4, 0] } : hint ? { scale: [1, 1.08, 1] } : {}}
      transition={hint ? { repeat: Infinity, duration: 0.9 } : {}}
      style={{ position: 'relative', width: w, height: h, display: 'grid', placeItems: 'center', cursor: onTap ? 'pointer' : 'default', opacity: dim ? 0.45 : 1, touchAction: 'none', ...style }}>
      {hint ? <div style={{ position: 'absolute', inset: -18, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,240,120,.85), rgba(255,240,120,0) 70%)' }} /> : null}
      <SkinShape skin={skin} w={w} h={h} color={color} />
      <div style={{ position: 'relative', marginTop: contentTop, display: 'grid', placeItems: 'center' }}>
        <TokenContent t={t} size={inner} color={textColor} />
      </div>
      {children}
    </motion.div>
  );
}

/** The "instruction" plaque at the top of a game: speaker button + text. */
export function PromptBar({ api, extra }: { api: RoundsApi; extra?: ReactNode }) {
  return (
    <motion.div key={api.key} initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      style={{ position: 'absolute', top: 18, left: '50%', translate: '-50% 0', display: 'flex', alignItems: 'center', gap: 16, zIndex: 20 }}>
      <motion.button whileTap={{ scale: 0.9 }} aria-label="השמעה חוזרת" onClick={() => { sfx('tap'); api.replay(); }}
        className="round-btn teal" style={{ width: 84, height: 84 }}>
        <svg viewBox="0 0 24 24" fill="#fff"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" /></svg>
      </motion.button>
      <div className="glass nq" style={{ padding: '10px 30px', fontSize: 34, fontWeight: 700, color: 'var(--ink)', whiteSpace: 'nowrap', maxWidth: 1100, overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {api.round.promptText ?? api.round.prompt[0]}
      </div>
      {extra}
    </motion.div>
  );
}

/** Round progress pearls. */
export function Progress({ index, total }: { index: number; total: number }) {
  return (
    <div style={{ position: 'absolute', bottom: 16, left: '50%', translate: '-50% 0', display: 'flex', gap: 10, zIndex: 20, padding: '8px 16px', borderRadius: 999, background: 'rgba(40,16,80,.35)' }}>
      {Array.from({ length: total }, (_, i) => (
        <motion.div key={i} animate={{ scale: i === index ? 1.3 : 1 }} style={{ width: 22, height: 22, borderRadius: '50%', border: '3px solid #fff', background: i < index ? 'radial-gradient(circle at 35% 30%, #fff7b0, #ffd23f 60%, #ff9f1c)' : i === index ? '#fff' : 'rgba(255,255,255,.3)' }} />
      ))}
    </div>
  );
}

/** Speak a token (tap-to-hear). */
export function hear(t: Token | string) {
  const s = typeof t === 'string' ? t : t.say ?? t.text;
  narrator.say([s], { caption: s });
}

/** Simple centre-of-event helper (stage coordinates). */
import { clientToStage, elementCenter } from '../game/Stage';
export const evPt = (e: { clientX: number; clientY: number }) => clientToStage(e.clientX, e.clientY);
export const elPt = (el: Element | null) => elementCenter(el);

/** Pointer-drag helper: drag an element, report drop point. Works with mouse + touch. */
export function useDrag(onDrop: (id: string, at: Pt) => void) {
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; ox: number; oy: number } | null>(null);
  const ref = useRef(drag);
  ref.current = drag;
  useEffect(() => {
    if (!drag) return;
    const mv = (e: PointerEvent) => { const p = clientToStage(e.clientX, e.clientY); setDrag((d) => d && { ...d, x: p.x, y: p.y }); };
    const up = (e: PointerEvent) => { const p = clientToStage(e.clientX, e.clientY); const d = ref.current; setDrag(null); if (d) onDrop(d.id, p); };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up, { once: true });
    return () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
  }, [!!drag]);
  const start = (id: string, e: React.PointerEvent) => {
    e.preventDefault();
    const p = clientToStage(e.clientX, e.clientY);
    const c = elementCenter(e.currentTarget);
    setDrag({ id, x: p.x, y: p.y, ox: p.x - c.x, oy: p.y - c.y });
    sfx('pick');
  };
  return { drag, start };
}

/** Did the child's answer land within r px of a point? */
export const near = (a: Pt, b: Pt, r = 140) => Math.hypot(a.x - b.x, a.y - b.y) < r;

export { sleep };
