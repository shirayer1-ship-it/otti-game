/**
 * Kindergarten engines for world 0 (one letter at a time):
 *  - MeetLetter   (הצגה): the letter, its name, its sound and three pictures that start with it
 *  - Mnemonic     (תומך זיכרון): the letter as a hungry creature that says "מְמְמְ" when it eats
 *  - StartsWith   (מודעות פונולוגית): which picture starts with the sound? (3 pictures)
 *  - YesNo        (מודעות פונולוגית): does this picture start with the sound? feed it or not
 *  - FeastFinale  (משימת סיום): feed the creature every picture that starts with the sound
 * Writing reuses the existing trace engine.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Token } from '../game/types';
import { useEngine, useRounds, PromptBar, Progress, elPt, hear, sleep, Pt } from '../minigames/core';
import { useActRounds } from '../minigames/ChoiceGames';
import { ListenButton } from '../minigames/Stimulus';
import { letterById } from '../content/letters';
import { wordById } from '../content/words';
import { narrator } from '../audio/narrator';
import { sfx } from '../audio/sfx';
import { fx } from '../animations/fx';
import { shuffle, sample, rand } from '../utils/rng';
import { MemMonster, LetterBuddy, MouthState } from './MemMonster';
import { LESSONS, K, LetterLesson } from './lessons';
import { LETTER_AIDS, LetterAid, AidMove } from './letterAids';
import { LetterCreature } from './LetterCreature';
import { lessonPictures } from './world0';
import { lessonById, GanLesson } from '../gan/content';

const findLesson = (id: string): GanLesson | LetterLesson => lessonById(id) ?? LESSONS[id] ?? LESSONS.mem;
const useLesson = () => {
  const { act } = useEngine();
  return findLesson(act.props?.lesson ?? 'mem') as GanLesson;
};
/** The letter's creature: the illustrated מ, or a generic letter buddy. */
export function Muncher({ lesson, size, mouth }: { lesson: LetterLesson; size: number; mouth: MouthState }) {
  if (lesson.letter === 'mem') return <MemMonster size={size} mouth={mouth} />;
  return <LetterBuddy char={letterById(lesson.letter).char} size={size} mouth={mouth} />;
}

/** Word with its first letter (and its nikud) highlighted. */
export function FirstLetterWord({ text, size = 48, color = '#e5367a' }: { text: string; size?: number; color?: string }) {
  const m = text.match(/^.[\u0591-\u05C7]*/u);
  const head = m ? m[0] : '';
  return (
    <span className="nq" dir="rtl" style={{ fontSize: size, fontWeight: 700, color: 'var(--ink)', whiteSpace: 'nowrap' }}>
      <span style={{ color }}>{head}</span>{text.slice(head.length)}
    </span>
  );
}

export function LastLetterWord({ text, size = 48, color = '#e5367a' }: { text: string; size?: number; color?: string }) {
  const m = text.match(/.[\u0591-\u05C7]*$/u);
  const tail = m ? m[0] : '';
  return (
    <span className="nq" dir="rtl" style={{ fontSize: size, fontWeight: 700, color: 'var(--ink)', whiteSpace: 'nowrap' }}>
      {text.slice(0, text.length - tail.length)}<span style={{ color }}>{tail}</span>
    </span>
  );
}

/** The letter's closing feast as an activity (kindergarten app). */
export function FeastActivity() {
  const env = useEngine();
  return <FeastFinale lessonId={env.act.props?.lesson ?? 'mem'} onDone={() => env.finish({ rounds: 1, firstTry: 1 })} />;
}

function NextButton({ onClick }: { onClick: () => void }) {
  return (
    <motion.button initial={{ scale: 0 }} animate={{ scale: [1, 1.08, 1] }} transition={{ scale: { repeat: Infinity, duration: 1.4 } }}
      className="btn3d green nq" style={{ position: 'absolute', right: 60, bottom: 40, fontSize: 44, zIndex: 20 }} onClick={() => { narrator.stop(); onClick(); }}>
      {K.next}
    </motion.button>
  );
}

function PictureCard({ t, size = 230, onTap, children, glow }: { t: Token; size?: number; onTap?: (e: React.PointerEvent) => void; children?: React.ReactNode; glow?: boolean | 0 | 1 | 2 }) {
  return (
    <motion.div onPointerDown={onTap} whileTap={{ scale: 0.94 }} animate={glow === 2 ? { scale: [1, 1.12, 1] } : glow ? { scale: [1, 1.05, 1] } : {}} transition={glow ? { repeat: Infinity, duration: 0.9 } : {}}
      role="button" aria-label={t.say ?? t.text}
      style={{ position: 'relative', width: size, height: size, borderRadius: 34, background: 'linear-gradient(180deg,#fffef8,#f6ead0)', border: '7px solid #fff', boxShadow: glow ? '0 0 0 8px rgba(255,210,63,.9), 0 14px 24px rgba(0,0,0,.28)' : '0 10px 0 #d9c39a, 0 16px 24px rgba(0,0,0,.25)', display: 'grid', placeItems: 'center', cursor: onTap ? 'pointer' : 'default', touchAction: 'none' }}>
      {t.image && <img src={t.image} alt="" draggable={false} style={{ width: '82%', height: '82%', objectFit: 'contain', pointerEvents: 'none' }} />}
      {children}
    </motion.div>
  );
}

/** Small "hear the name" button on a card (does not answer). */
function HearDot({ t }: { t: Token }) {
  return (
    <button aria-label="הַשְׁמָעָה" onPointerDown={(e) => { e.stopPropagation(); sfx('tap'); hear(t); }}
      style={{ position: 'absolute', top: -18, right: -18, width: 64, height: 64, borderRadius: '50%', border: '4px solid #fff', background: 'radial-gradient(circle at 35% 30%, #a6fff6, #2ccfc4 60%)', display: 'grid', placeItems: 'center', padding: 12, boxShadow: '0 4px 0 #0e8a86' }}>
      <svg viewBox="0 0 24 24" fill="#fff"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16 8.5a5 5 0 0 1 0 7" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" /></svg>
    </button>
  );
}

/** Chewing helper: open → chew → closed. */
function useMouth() {
  const [mouth, setMouth] = useState<MouthState>('closed');
  const timer = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timer.current.forEach(clearTimeout), []);
  const eat = (delay = 450) => {
    timer.current.forEach(clearTimeout);
    setMouth('open');
    timer.current = [
      setTimeout(() => { setMouth('chew'); sfx('crunch'); }, delay),
      setTimeout(() => setMouth('closed'), delay + 1000),
    ];
  };
  return { mouth, setMouth, eat };
}

/** A thing that flies into the creature's mouth when `eaten` (used with AnimatePresence). */
function Flyer({ id, x, y, mouthAt, size, children, onPointerDown, shake }: { id: string; x: number; y: number; mouthAt: Pt; size: number; children: React.ReactNode; onPointerDown?: (e: React.PointerEvent) => void; shake?: boolean }) {
  return (
    <motion.div key={id} onPointerDown={onPointerDown}
      initial={{ scale: 0, left: x, top: y }} animate={shake ? { scale: 1, left: x, top: y, x: [0, -16, 16, -10, 0] } : { scale: 1, left: x, top: y, x: 0 }}
      exit={{ left: mouthAt.x - size / 2, top: mouthAt.y - size / 2, scale: 0.1, rotate: 40, transition: { duration: 0.45, ease: 'easeIn' } }}
      transition={{ scale: { type: 'spring', stiffness: 220, damping: 14, delay: rand(0, 0.3) } }}
      style={{ position: 'absolute', width: size, height: size, zIndex: 6, cursor: 'pointer', touchAction: 'none' }}>
      {children}
    </motion.div>
  );
}

// ================================================================ 1. MEET THE LETTER
export function MeetLetter() {
  const env = useEngine();
  const lesson = useLesson();
  const letter = letterById(lesson.letter);
  const isFinal = !!lesson.final;
  const words = useMemo(() => lessonPictures(isFinal ? lesson.endWords ?? [] : lesson.words.slice(0, 3)), []);
  const [shown, setShown] = useState(0);
  const [pulse, setPulse] = useState(false);
  const [done, setDone] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    (async () => {
      await sleep(500);
      setPulse(true);
      await narrator.say([K.meetThis, letter.name]);
      if (!alive.current) return;
      await sleep(250);
      if (isFinal) await narrator.say(K.finalNote);
      else await narrator.say([K.meetSays, lesson.sound, lesson.sound], { caption: `${K.meetSays} ${lesson.sound}` });
      setPulse(false);
      for (let i = 0; i < words.length && alive.current; i++) {
        setShown(i + 1); sfx('pop');
        await sleep(350);
        await narrator.say(words[i].say!);
        await sleep(300);
      }
      if (!alive.current) return;
      await narrator.say(K.meetTap);
      setDone(true);
    })();
    return () => { alive.current = false; };
  }, []);
  const tapLetter = (e: React.PointerEvent) => {
    sfx('magic'); const p = elPt(e.currentTarget); fx.burst(p.x, p.y, 'sparkle', 16);
    narrator.say(isFinal ? [letter.name] : [letter.name, lesson.sound], { caption: isFinal ? letter.name : `${letter.name} – ${lesson.sound}` });
  };
  return (
    <div className="layer">
      <motion.div initial={{ scale: 0, rotate: -12 }} animate={{ scale: pulse ? [1, 1.08, 1] : 1, rotate: 0 }} transition={pulse ? { repeat: Infinity, duration: 0.9 } : { type: 'spring', stiffness: 160, damping: 12 }}
        onPointerDown={tapLetter} role="button" aria-label={letter.name}
        style={{ position: 'absolute', left: 1030, top: 120, width: 420, height: 420, borderRadius: 60, background: 'radial-gradient(circle at 40% 30%, #ffffff, #e9dcff 65%, #c7a6ff)', border: '10px solid #fff', boxShadow: '0 16px 0 #9a6ae0, 0 26px 40px rgba(0,0,0,.3)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
        <div className="nq" style={{ fontSize: 330, lineHeight: 1, color: '#8a3ffc', fontWeight: 700, marginTop: -30 }}>{letter.char}</div>
      </motion.div>
      <div className="outline-text nq" style={{ position: 'absolute', left: 1030, width: 420, top: 560, textAlign: 'center', fontSize: 64, fontWeight: 700 }}>
        {letter.name}{!isFinal && <span style={{ color: '#ffd23f' }}> · {lesson.sound}</span>}
      </div>
      {shown > 0 && <div className="glass nq" style={{ position: 'absolute', left: 330, top: 60, padding: '6px 26px', fontSize: 34, fontWeight: 700, color: 'var(--ink)' }}>{isFinal ? K.wordsEnd : K.meetWords}-{letter.char}</div>}
      <div style={{ position: 'absolute', left: 280, top: 150, width: 640, display: 'flex', flexWrap: 'wrap', gap: 40, justifyContent: 'center' }}>
        {words.slice(0, shown).map((w, i) => (
          <motion.div key={w.id} initial={{ y: 120, opacity: 0, rotate: -8 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, marginTop: i === 2 ? 0 : 0 }}>
            <PictureCard t={w} size={i === 2 ? 240 : 250} onTap={() => { sfx('tap'); hear(w); }} />
            {isFinal ? <LastLetterWord text={w.text} size={52} /> : <FirstLetterWord text={w.text} size={52} />}
          </motion.div>
        ))}
      </div>
      {done && <NextButton onClick={() => env.finish({ rounds: 1, firstTry: 1 })} />}
    </div>
  );
}

// ================================================================ 2. MEMORY AID
export function Mnemonic() {
  const lesson = useLesson();
  const aid = lesson.letter !== 'mem' ? LETTER_AIDS[lesson.letter] : undefined;
  return aid ? <AidScene letter={lesson.letter} aid={aid} /> : <MemMnemonic />;
}

function MemMnemonic() {
  const env = useEngine();
  const lesson = useLesson();
  const m = lesson.mnemonic;
  const foods = useMemo(() => lessonPictures(m.foods), []);
  const { mouth, eat, setMouth } = useMouth();
  const [line, setLine] = useState(-1);
  const [ready, setReady] = useState(false);
  const [eaten, setEaten] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const alive = useRef(true);
  const MON = { x: 360, y: 150, s: 480 };
  const mouthAt = { x: MON.x + MON.s * 0.42, y: MON.y + MON.s * 0.86 };
  useEffect(() => {
    alive.current = true;
    (async () => {
      await sleep(600);
      for (let i = 0; i < m.story.length && alive.current; i++) {
        setLine(i);
        if (i === 1) setMouth('open');
        if (i === 2) { setMouth('chew'); setTimeout(() => setMouth('closed'), 1000); }
        await narrator.say(m.story[i]);
        if (i === 1) setMouth('closed');
        await sleep(350);
      }
      if (alive.current) setReady(true);
    })();
    return () => { alive.current = false; };
  }, []);
  const feed = (t: Token) => {
    if (!ready || eaten.includes(t.id) || done) return;
    const n = [...eaten, t.id];
    setEaten(n);
    eat();
    setTimeout(() => { fx.hearts(mouthAt.x, mouthAt.y - 60, 8); narrator.say(m.yum); }, 450);
    if (n.length === foods.length) {
      setTimeout(async () => {
        setLine(m.story.length);
        fx.confettiRain(1.5); sfx('bigSuccess');
        await narrator.say(m.closing);
        setDone(true);
      }, 2200);
    }
  };
  const caption = line >= m.story.length ? m.closing : line >= 0 ? m.story[line] : '';
  return (
    <div className="layer">
      <AnimatePresence mode="wait">
        {caption && (
          <motion.div key={caption} initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}
            className="glass nq" style={{ position: 'absolute', top: 24, left: '50%', translate: '-50% 0', padding: '10px 34px', fontSize: 38, fontWeight: 700, color: 'var(--ink)', whiteSpace: 'nowrap', zIndex: 10 }}>
            {caption}
          </motion.div>
        )}
      </AnimatePresence>
      <div style={{ position: 'absolute', left: MON.x, top: MON.y }} onPointerDown={() => { if (ready) { sfx('giggle'); setMouth('open'); setTimeout(() => setMouth('closed'), 700); } }}>
        <MemMonster size={MON.s} mouth={mouth} />
      </div>
      <AnimatePresence>
        {mouth === 'chew' && (
          <motion.div key="mmm" initial={{ opacity: 0, y: 0, scale: 0.5 }} animate={{ opacity: 1, y: -50, scale: 1 }} exit={{ opacity: 0 }}
            className="outline-text nq" style={{ position: 'absolute', left: mouthAt.x - 260, top: mouthAt.y - 40, fontSize: 70, fontWeight: 700, color: '#ffd23f', zIndex: 8 }}>
            מְמְמְ
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {ready && foods.filter((f) => !eaten.includes(f.id)).map((f) => {
          const i = foods.indexOf(f);
          const x = 1000 + (i % 2) * 260, y = 190 + Math.floor(i / 2) * 270;
          return (
            <Flyer key={f.id} id={f.id} x={x} y={y} size={210} mouthAt={mouthAt} onPointerDown={() => feed(f)}>
              <motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 1.6 + i * 0.2 }}><PictureCard t={f} size={210} /></motion.div>
            </Flyer>
          );
        })}
      </AnimatePresence>
      {done && <NextButton onClick={() => env.finish({ rounds: 1, firstTry: 1 })} />}
    </div>
  );
}

// ---------------------------------------------------------------- memory aid for every other letter
const MOVES: Record<AidMove, Record<string, number[]>> = {
  jump: { y: [0, -110, 0, -40, 0], scaleY: [1, 0.9, 1.05, 0.95, 1] },
  bigjump: { y: [0, -220, 0, -60, 0], rotate: [0, -8, 0, 6, 0] },
  kick: { rotate: [0, -14, 10, 0], x: [0, -20, 10, 0] },
  drum: { y: [0, 14, 0, 14, 0], rotate: [0, 4, 0, 4, 0] },
  giggle: { rotate: [0, -7, 7, -7, 7, -4, 0], scaleY: [1, 0.96, 1.03, 0.96, 1] },
  flash: { scale: [1, 1.06, 1, 1.06, 1] },
  buzz: { x: [0, -40, 30, -30, 20, 0], y: [0, -30, -10, -36, -12, 0] },
  breathe: { scaleY: [1, 1.08, 1, 1.08, 1], scaleX: [1, 1.04, 1, 1.04, 1] },
  sing: { scaleY: [1, 1.12, 1.02, 1.12, 1], y: [0, -20, 0, -20, 0] },
  nod: { rotate: [0, 9, 0, 9, 0] },
  wiggle: { skewX: [0, 10, -10, 8, -8, 0] },
  look: { rotate: [0, -6, 6, -6, 0], x: [0, -14, 14, 0] },
  puff: { scale: [1, 1.16, 0.94, 1] },
  shake: { x: [0, -16, 16, -12, 12, -6, 0] },
  dance: { rotate: [0, -10, 10, -10, 10, 0], y: [0, -40, 0, -40, 0] },
  stretch: { scaleY: [1, 1.22, 1.22, 1], y: [0, 0, 0, 0] },
  chew: { scaleY: [1, 0.94, 1.03, 0.94, 1] },
};

/** Drawn things to tap (when there is no fitting word picture). */
function AidThing({ kind, size }: { kind: string; size: number }) {
  const s = { width: size, height: size, filter: 'drop-shadow(0 8px 6px rgba(0,0,0,.25))' };
  if (kind === '@bubble') return (
    <svg viewBox="0 0 100 100" style={s}>
      <defs><radialGradient id="aidBub" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#fff" /><stop offset=".5" stopColor="#bfe9ff" stopOpacity=".55" /><stop offset="1" stopColor="#7fb8ff" stopOpacity=".8" /></radialGradient></defs>
      <circle cx="50" cy="50" r="42" fill="url(#aidBub)" stroke="#fff" strokeWidth="3" />
      <ellipse cx="36" cy="32" rx="10" ry="6" fill="#fff" opacity=".9" transform="rotate(-30 36 32)" />
    </svg>
  );
  if (kind === '@drop') return (
    <svg viewBox="0 0 100 100" style={s}>
      <path d="M50 6 C66 34 80 50 80 66 A30 30 0 0 1 20 66 C20 50 34 34 50 6 Z" fill="#4fb4ff" stroke="#1f6fc0" strokeWidth="4" />
      <ellipse cx="38" cy="62" rx="6" ry="11" fill="#fff" opacity=".7" />
    </svg>
  );
  if (kind === '@note') return (
    <svg viewBox="0 0 100 100" style={s}>
      <path d="M40 74 L40 18 L80 10 L80 64" stroke="#7a3cf0" strokeWidth="8" fill="none" strokeLinejoin="round" />
      <ellipse cx="30" cy="76" rx="14" ry="10" fill="#7a3cf0" transform="rotate(-20 30 76)" />
      <ellipse cx="70" cy="66" rx="14" ry="10" fill="#7a3cf0" transform="rotate(-20 70 66)" />
    </svg>
  );
  if (kind === '@seed') return (
    <svg viewBox="0 0 100 100" style={s}>
      {[[38, 40, -20], [60, 36, 25], [50, 58, 0], [30, 62, 30], [68, 60, -30]].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx="9" ry="14" fill="#c8913f" stroke="#6b4414" strokeWidth="3" transform={`rotate(${r} ${x} ${y})`} />
      ))}
    </svg>
  );
  if (kind === '@leaf') return (
    <svg viewBox="0 0 100 100" style={s}>
      <path d="M50 50 L92 40 A44 40 0 1 1 86 30 Z" fill="#5cc24a" stroke="#2c7a1f" strokeWidth="4" strokeLinejoin="round" />
      <path d="M50 50 L20 40 M50 50 L30 74 M50 50 L66 82" stroke="#2c7a1f" strokeWidth="3" opacity=".6" />
    </svg>
  );
  return null;
}

function AidScene({ letter, aid }: { letter: string; aid: LetterAid }) {
  const env = useEngine();
  const CRE = { x: 300, y: 210, s: 440 };
  const face = { x: CRE.x + (CRE.s * aid.face.mouth[0]) / 100, y: CRE.y + (CRE.s * aid.face.mouth[1]) / 100 };
  const tapSelf = aid.items.length === 0;
  const stay = aid.itemFx === 'stay';
  const goal = tapSelf || stay ? aid.taps ?? 3 : aid.items.length;
  const things = useMemo(() => aid.items.map((k, i) => {
    const pic = k.startsWith('@') ? null : lessonPictures([k])[0];
    return { id: `${k}-${i}`, kind: k, pic };
  }), []);
  const [line, setLine] = useState(-1);
  const [ready, setReady] = useState(false);
  const [used, setUsed] = useState<string[]>([]);
  const [count, setCount] = useState(0);
  const [beat, setBeat] = useState(0);
  const [talking, setTalking] = useState(false);
  const [done, setDone] = useState(false);
  const busy = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    (async () => {
      await sleep(600);
      for (let i = 0; i < aid.story.length && alive.current; i++) {
        setLine(i);
        if (i === aid.story.length - 2) { setTalking(true); setBeat((b) => b + 1); }
        await narrator.say(aid.story[i]);
        setTalking(false);
        await sleep(300);
      }
      if (alive.current) setReady(true);
    })();
    return () => { alive.current = false; };
  }, []);

  const act = (x: number, y: number) => {
    if (!ready || done || busy.current) return false;
    busy.current = true;
    setTimeout(() => { busy.current = false; }, 900);
    const n = count + 1;
    setCount(n);
    setBeat((b) => b + 1);
    setTalking(true);
    setTimeout(() => setTalking(false), 1100);
    fx.burst(x, y, 'sparkle', 12);
    sfx(aid.move === 'jump' || aid.move === 'bigjump' ? 'boing' : aid.move === 'breathe' ? 'snore' : 'pop');
    narrator.say(aid.act, { interrupt: true });
    if (n >= goal) {
      setTimeout(async () => {
        setLine(aid.story.length);
        fx.confettiRain(1.5); sfx('bigSuccess');
        await narrator.say(aid.closing);
        setDone(true);
      }, 1800);
    }
    return true;
  };
  const tapThing = (id: string, x: number, y: number) => {
    if (used.includes(id) && !stay) return;
    if (!act(x, y)) return;
    if (!stay) setUsed((u) => [...u, id]);
    if (aid.itemFx === 'out') fx.smoke(x, y - 60, 6);
  };

  const caption = line >= aid.story.length ? aid.closing : line >= 0 ? aid.story[line] : '';
  const move = MOVES[aid.move];
  const visible = things.filter((t) => stay || aid.itemFx === 'out' || !used.includes(t.id));
  const SZ = stay ? 280 : 190;
  const posOf = (i: number) => stay ? { x: 1020, y: 300 } : { x: 940 + (i % 3) * 215, y: 200 + Math.floor(i / 3) * 250 + (i % 2) * 40 };
  return (
    <div className="layer">
      <AnimatePresence mode="wait">
        {caption && (
          <motion.div key={caption} initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}
            className="glass nq" style={{ position: 'absolute', top: 24, left: '50%', translate: '-50% 0', padding: '10px 34px', fontSize: 36, fontWeight: 700, color: 'var(--ink)', maxWidth: 1450, textAlign: 'center', zIndex: 10 }}>
            {caption}
          </motion.div>
        )}
      </AnimatePresence>
      <motion.div key={beat} animate={beat ? move : {}} transition={{ duration: 1 }}
        style={{ position: 'absolute', left: CRE.x, top: CRE.y, transformOrigin: '50% 100%', cursor: tapSelf ? 'pointer' : 'default', touchAction: 'none' }}
        onPointerDown={() => { if (tapSelf) act(face.x, face.y - 40); else if (ready && !busy.current) { sfx('giggle'); setBeat((b) => b + 1); } }}>
        <LetterCreature letter={letter} aid={aid} size={CRE.s} talking={talking} active={talking} />
      </motion.div>
      <AnimatePresence>
        {talking && (
          <motion.div key={'say' + beat} initial={{ opacity: 0, y: 0, scale: 0.5 }} animate={{ opacity: 1, y: -50, scale: 1 }} exit={{ opacity: 0 }}
            className="outline-text nq" style={{ position: 'absolute', left: CRE.x + CRE.s * 0.55, top: CRE.y - 70, fontSize: 64, fontWeight: 700, color: '#ffd23f', zIndex: 8, whiteSpace: 'nowrap' }}>
            {aid.act}
          </motion.div>
        )}
      </AnimatePresence>
      {ready && tapSelf && !done && count === 0 && (
        <motion.div animate={{ y: [0, -18, 0], scale: [1, 0.92, 1] }} transition={{ repeat: Infinity, duration: 1 }}
          style={{ position: 'absolute', left: CRE.x + CRE.s * 0.7, top: CRE.y + CRE.s * 0.55, fontSize: 90, pointerEvents: 'none', zIndex: 9 }}>👆</motion.div>
      )}
      <AnimatePresence>
        {ready && visible.map((t) => {
          const i = things.indexOf(t);
          const { x, y } = posOf(i);
          const out = aid.itemFx === 'out' && used.includes(t.id);
          const body = t.pic
            ? <PictureCard t={t.pic} size={SZ} />
            : <div style={{ width: SZ, height: SZ, display: 'grid', placeItems: 'center' }}><AidThing kind={t.kind} size={SZ * 0.9} /></div>;
          const inner = (
            <motion.div key={stay ? count : 0} animate={stay && count ? { scale: [1, 0.86, 1.06, 1] } : { y: [0, -10, 0] }} transition={stay && count ? { duration: 0.35 } : { repeat: Infinity, duration: 1.6 + i * 0.2 }}
              style={{ filter: out ? 'grayscale(1) brightness(.85)' : undefined, opacity: out ? 0.55 : 1 }}>{body}</motion.div>
          );
          if (aid.itemFx === 'pop' || aid.itemFx === 'out' || stay) {
            return (
              <motion.div key={t.id} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 1.7, opacity: 0, transition: { duration: 0.3 } }}
                transition={{ type: 'spring', stiffness: 220, damping: 14, delay: rand(0, 0.3) }}
                onPointerDown={() => tapThing(t.id, x + SZ / 2, y + SZ / 2)}
                style={{ position: 'absolute', left: x, top: y, width: SZ, height: SZ, zIndex: 6, cursor: 'pointer', touchAction: 'none' }}>
                {inner}
              </motion.div>
            );
          }
          return (
            <Flyer key={t.id} id={t.id} x={x} y={y} size={SZ} mouthAt={face} onPointerDown={() => tapThing(t.id, face.x, face.y)}>{inner}</Flyer>
          );
        })}
      </AnimatePresence>
      {done && <NextButton onClick={() => env.finish({ rounds: 1, firstTry: 1 })} />}
    </div>
  );
}

// ================================================================ 3. WHICH PICTURE STARTS WITH THE SOUND
export function StartsWith() {
  const lesson = useLesson();
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 2300 });
  const { mouth, eat } = useMouth();
  const [gone, setGone] = useState<string | null>(null);
  useEffect(() => setGone(null), [api?.key]);
  if (!api) return null;
  const MON = { x: 1120, y: 120, s: 300 };
  const mouthAt = { x: MON.x + MON.s * 0.42, y: MON.y + MON.s * 0.86 };
  const tap = (t: Token) => (e: React.PointerEvent) => {
    if (api.locked) return;
    if (api.hint === 2 && !api.isTarget(t)) return;
    const ok = api.isTarget(t);
    if (ok) {
      setGone(t.id); eat(500);
      api.answer(true, elPt(e.currentTarget), { silent: true });
      narrator.say([t.say!, lesson.mnemonic.yum]);
    } else { sfx('tap'); api.answer(false, elPt(e.currentTarget)); }
  };
  return (
    <div className="layer">
      <PromptBar api={api} />
      <div style={{ position: 'absolute', left: MON.x, top: MON.y }}><Muncher lesson={lesson} size={MON.s} mouth={mouth} /></div>
      <div style={{ position: 'absolute', left: 560, top: 170, display: 'flex', alignItems: 'center', gap: 30 }}>
        <ListenButton onTap={api.replay} size={150} />
        <div className="outline-text nq" style={{ fontSize: 150, fontWeight: 700, lineHeight: 1 }}>{lesson.sound}</div>
      </div>
      <div key={api.key} style={{ position: 'absolute', top: 470, left: 280, right: 60, display: 'flex', justifyContent: 'center', gap: 60 }}>
        <AnimatePresence>
          {api.round.options.filter((t) => t.id !== gone).map((t, i) => (
            <motion.div key={t.id} initial={{ y: 200, opacity: 0 }} animate={{ y: 0, opacity: api.hint === 2 && !api.isTarget(t) ? 0.4 : 1 }}
              exit={{ x: 260, y: -260, scale: 0.1, rotate: 40, opacity: 0, transition: { duration: 0.5, ease: 'easeIn' } }}
              transition={{ delay: 0.1 + i * 0.1, type: 'spring', stiffness: 200, damping: 15 }}>
              <PictureCard t={t} size={260} onTap={tap(t)} glow={api.isTarget(t) ? api.hint : 0}><HearDot t={t} /></PictureCard>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ 4. YES / NO – feed it to the letter or not
export function YesNo() {
  const lesson = useLesson();
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 2200, promptDelay: 700 });
  const { mouth, eat } = useMouth();
  const [fate, setFate] = useState<'eat' | 'away' | null>(null);
  useEffect(() => setFate(null), [api?.key]);
  if (!api) return null;
  const pic: Token = api.round.data!.picture;
  const MON = { x: 1100, y: 330, s: 360 };
  const mouthAt = { x: MON.x + MON.s * 0.42, y: MON.y + MON.s * 0.86 };
  const choose = (id: 'yes' | 'no') => (e: React.PointerEvent | React.MouseEvent) => {
    if (api.locked) return;
    if (api.hint === 2 && api.round.target.id !== id) return;
    const ok = api.round.target.id === id;
    if (!ok) { sfx('tap'); api.answer(false, elPt(e.currentTarget as Element)); return; }
    if (id === 'yes') {
      setFate('eat'); eat(550);
      api.answer(true, mouthAt, { silent: true });
      narrator.say([pic.say!, lesson.mnemonic.yum]);
    } else {
      setFate('away'); sfx('whoosh');
      api.answer(true, elPt(e.currentTarget as Element), { silent: true });
      narrator.say([pic.say!, `${K.notThis}-${lesson.sound}`], { caption: `${pic.say} – ${K.notThis}${lesson.sound}` });
    }
  };
  const glowYes = api.round.target.id === 'yes' ? api.hint : 0;
  const glowNo = api.round.target.id === 'no' ? api.hint : 0;
  return (
    <div className="layer">
      <PromptBar api={api} />
      {/* the picture in question */}
      <AnimatePresence>
        {fate !== 'eat' && fate !== 'away' && (
          <motion.div key={api.key} initial={{ scale: 0, rotate: -10 }} animate={{ scale: 1, rotate: 0 }}
            exit={fate === 'eat' ? {} : {}} transition={{ type: 'spring', stiffness: 200, damping: 13 }}
            style={{ position: 'absolute', left: 660, top: 140 }}>
            <PictureCard t={pic} size={320}><HearDot t={pic} /></PictureCard>
          </motion.div>
        )}
        {fate === 'eat' && (
          <motion.div key={api.key + 'e'} initial={{ left: 660, top: 140, scale: 1 }} animate={{ left: mouthAt.x - 160, top: mouthAt.y - 160, scale: 0.08, rotate: 50 }} transition={{ duration: 0.55, ease: 'easeIn' }}
            style={{ position: 'absolute' }}><PictureCard t={pic} size={320} /></motion.div>
        )}
        {fate === 'away' && (
          <motion.div key={api.key + 'a'} initial={{ left: 660, top: 140, scale: 1, opacity: 1 }} animate={{ left: 200, top: -400, scale: 0.5, rotate: -30, opacity: 0 }} transition={{ duration: 0.8, ease: 'easeIn' }}
            style={{ position: 'absolute' }}><PictureCard t={pic} size={320} /></motion.div>
        )}
      </AnimatePresence>
      {/* YES: the letter's mouth (right side, RTL) */}
      <motion.div onPointerDown={choose('yes')} role="button" aria-label={K.yes} whileTap={{ scale: 0.95 }}
        animate={glowYes ? { scale: [1, 1.06, 1] } : {}} transition={{ repeat: Infinity, duration: 0.9 }}
        style={{ position: 'absolute', left: MON.x, top: MON.y, cursor: 'pointer', filter: glowYes ? 'drop-shadow(0 0 30px #ffd23f)' : undefined }}>
        <Muncher lesson={lesson} size={MON.s} mouth={mouth === 'closed' && !api.locked ? 'open' : mouth} />
        <div className="btn3d green nq" style={{ position: 'absolute', left: 70, top: -110, fontSize: 40, pointerEvents: 'none', whiteSpace: 'nowrap' }}>{K.yes} {lesson.sound}</div>
      </motion.div>
      {/* NO */}
      <motion.button onClick={choose('no')} aria-label={K.no} whileTap={{ scale: 0.92 }}
        animate={glowNo ? { scale: [1, 1.1, 1] } : {}} transition={{ repeat: Infinity, duration: 0.9 }}
        style={{ position: 'absolute', left: 330, top: 520, width: 230, height: 230, borderRadius: '50%', border: '10px solid #fff', background: 'radial-gradient(circle at 35% 30%, #ffd1dc, #ff5d7a 65%, #c22f52)', boxShadow: glowNo ? '0 0 0 10px rgba(255,210,63,.9), 0 12px 0 #8e1d3a' : '0 12px 0 #8e1d3a, 0 20px 30px rgba(0,0,0,.3)', cursor: 'pointer', display: 'grid', placeItems: 'center' }}>
        <svg viewBox="0 0 24 24" width="60%"><path d="M6 6 L18 18 M18 6 L6 18" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" /></svg>
        <div className="outline-text nq" style={{ position: 'absolute', bottom: -66, fontSize: 44, fontWeight: 700 }}>{K.no}</div>
      </motion.button>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ FINALE – the feast
export function FeastFinale({ onDone, lessonId = 'mem' }: { onDone: () => void; lessonId?: string }) {
  const lesson = findLesson(lessonId);
  const items = useMemo(() => {
    const yes = sample(lessonPictures(lesson.words), Math.min(5, lesson.words.length)).map((t) => ({ t, ok: true }));
    const no = sample(lessonPictures(lesson.others), 3).map((t) => ({ t, ok: false }));
    const spots: Pt[] = [[270, 110], [530, 130], [790, 105], [1050, 130], [1310, 110], [290, 380], [1110, 390], [1350, 400]].map(([x, y]) => ({ x, y }));
    return shuffle([...yes, ...no]).map((it, i) => ({ ...it, at: spots[i] }));
  }, []);
  const total = items.filter((i) => i.ok).length;
  const { mouth, eat } = useMouth();
  const [eaten, setEaten] = useState<string[]>([]);
  const [shake, setShake] = useState<string | null>(null);
  const [end, setEnd] = useState(false);
  const MON = { x: 600, y: 480, s: 370 };
  const mouthAt = { x: MON.x + MON.s * 0.42, y: MON.y + MON.s * 0.86 };
  useEffect(() => { const t = setTimeout(() => narrator.say([K.feast, lesson.sound], { caption: `${K.feast} ${lesson.sound}` }), 500); return () => clearTimeout(t); }, []);
  const tap = (it: { t: Token; ok: boolean }) => {
    if (end || eaten.includes(it.t.id)) return;
    if (!it.ok) {
      sfx('oops'); setShake(it.t.id); setTimeout(() => setShake(null), 600);
      narrator.say([it.t.say!, `${K.notThis}-${lesson.sound}`], { caption: `${it.t.say} – ${K.notThis}${lesson.sound}` });
      return;
    }
    const n = [...eaten, it.t.id];
    setEaten(n); eat(450); sfx('coin');
    setTimeout(() => fx.hearts(mouthAt.x, mouthAt.y - 80, 8), 450);
    narrator.say([it.t.say!, lesson.mnemonic.yum]);
    if (n.length === total) {
      setEnd(true);
      setTimeout(async () => {
        sfx('bigSuccess'); fx.fireworks(6); fx.confettiRain(3);
        await narrator.say(K.feastDone);
        await sleep(1200);
        onDone();
      }, 1800);
    }
  };
  return (
    <div className="layer">
      <div className="glass nq" style={{ position: 'absolute', top: 18, left: '50%', translate: '-50% 0', padding: '10px 30px', fontSize: 34, fontWeight: 700, color: 'var(--ink)', zIndex: 10, whiteSpace: 'nowrap' }}>
        {K.feast} {lesson.sound} <span style={{ color: '#8a3ffc' }}>{eaten.length}/{total}</span>
      </div>
      <AnimatePresence>
        {items.filter((it) => !eaten.includes(it.t.id)).map((it) => (
          <Flyer key={it.t.id} id={it.t.id} x={it.at.x} y={it.at.y} size={190} mouthAt={mouthAt} shake={shake === it.t.id} onPointerDown={() => tap(it)}>
            <PictureCard t={it.t} size={190}><HearDot t={it.t} /></PictureCard>
          </Flyer>
        ))}
      </AnimatePresence>
      <motion.div style={{ position: 'absolute', left: MON.x, top: MON.y }} animate={end ? { scale: [1, 1.15, 1], rotate: [0, -6, 6, 0] } : {}} transition={{ repeat: end ? Infinity : 0, duration: 0.8 }}>
        <Muncher lesson={lesson} size={MON.s} mouth={mouth} />
      </motion.div>
    </div>
  );
}

/** For quick reference / tests. */
export const firstLetterOf = (id: string) => wordById(id)?.plain[0];
