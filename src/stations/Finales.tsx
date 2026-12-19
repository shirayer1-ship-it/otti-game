/**
 * The ten celebratory station finales. Each one is a short reading mission whose progress is
 * shown by a big, physical spectacle (wagons join a train, locks fall off a mirror, scoops stack…),
 * ending in a cinematic payoff.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import type { Round, Token } from '../game/types';
import type { StationDef, FinaleId } from './stations';
import { EngineCtx, EngineEnv, useRounds, TokenFace, Progress, skinColor, elPt, PromptBar, sleep } from '../minigames/core';
import { Stimulus } from '../minigames/Stimulus';
import { Otti, OttiMood, useOttiMood } from '../characters/Otti';
import * as G from '../learning/generators';
import { activeProfile } from '../progress/store';
import { BASE_LETTERS } from '../content/letters';
import { TREASURE_CLUES } from '../content/stories';
import { wordById } from '../content/words';
import { sfx } from '../audio/sfx';
import { fx } from '../animations/fx';
import { narrator } from '../audio/narrator';
import { UI } from '../content/uiLines';
import { shuffle, rand } from '../utils/rng';
import { Ambient } from '../animations/Ambient';
import { FeastFinale } from '../kinder/KinderGames';

type Gen = () => Round[];
const P = () => activeProfile();
const ROUNDS: Record<Exclude<FinaleId, 'chest' | 'feast'>, Gen> = {
  parade: () => G.syllableListenRounds(P(), 4, ['kamatz', 'patach']),
  train: () => G.wordPictureRounds(P(), 5, 3, ['shva'], 'picture-to-word'),
  mirror: () => G.wordPictureRounds(P(), 5, 4, ['hiriq'], 'word-to-picture'),
  rocket: () => G.wordListenRounds(P(), 3, 5, ['holam'], UI.rocketCode),
  castle: () => G.wordPictureRounds(P(), 4, 6, ['shuruk', 'kubutz'], 'picture-to-word'),
  cone: () => G.wordListenRounds(P(), 5, 7, ['segol', 'tsere']),
  bigbook: () => G.wordPictureRounds(P(), 4, 8, undefined, 'word-to-picture'),
  party: () => G.sentencePictureRounds(P(), 4, 9),
  treasure: () => TREASURE_CLUES.map((c, i) => {
    const tok = (id: string): Token => {
      const w = wordById(id);
      return { id: 'P' + id, kind: 'picture', text: w?.text ?? 'תֵּבָה', say: w?.text ?? 'תֵּבָה', image: w?.image ?? 'assets/props/chest.webp' };
    };
    return { id: 'tc' + i, prompt: [c.text], promptText: c.text, target: tok(c.answer), options: shuffle(c.options.map(tok)), skills: ['skill:read-clue', 'skill:sentence-meaning'], data: { clue: c.text } };
  }),
};

export function FinaleScene({ station, onDone }: { station: StationDef; onDone: () => void }) {
  const [mood, playMood, setMood] = useOttiMood('idle');
  const [phase, setPhase] = useState<'play' | 'end'>('play');
  const env: EngineEnv = useMemo(() => ({
    act: { id: 'finale', engine: 'choice', title: station.title, icon: '', intro: station.finaleIntro, pos: [0, 0] },
    station, otti: playMood, finish: () => setPhase('end'),
  }), []);
  useEffect(() => { if (phase === 'end') setMood('excited'); }, [phase]);
  return (
    <EngineCtx.Provider value={env}>
      <div className="layer">
        {station.finale === 'feast' ? <FeastFinale onDone={onDone} />
          : station.finale === 'chest' ? <ChestFinale phase={phase} onEnd={() => setPhase('end')} onDone={onDone} mood={mood} />
          : <QuizFinale id={station.finale} phase={phase} onDone={onDone} mood={mood} setMood={setMood} />}
      </div>
    </EngineCtx.Provider>
  );
}

// ---------------------------------------------------------------- chest (station 1)
function ChestFinale({ phase, onEnd, onDone, mood }: { phase: string; onEnd: () => void; onDone: () => void; mood: OttiMood }) {
  const letters = useMemo(() => BASE_LETTERS.map((l, i) => ({ l, x: rand(240, 1360), y: rand(140, 560), r: rand(-20, 20), i })), []);
  const [got, setGot] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  useEffect(() => { const t = setTimeout(() => narrator.say(G.INSTR.treasureLetters), 400); return () => clearTimeout(t); }, []);
  const collect = (id: string, name: string, at: { x: number; y: number }) => {
    if (got.includes(id)) return;
    sfx('coin'); fx.trail(at.x, at.y); narrator.say(name);
    const n = [...got, id]; setGot(n);
    if (n.length === 22) setTimeout(async () => { setOpen(true); sfx('chest'); narrator.say(UI.chestOpen); fx.fireworks(6); fx.confettiRain(3); await sleep(4200); onDone(); }, 900);
  };
  void phase; void onEnd;
  return (
    <div className="layer">
      <div className="glass nq" style={{ position: 'absolute', top: 18, left: '50%', translate: '-50% 0', padding: '10px 30px', fontSize: 34, fontWeight: 700, color: 'var(--ink)', zIndex: 5 }}>{G.INSTR.treasureLetters} <span style={{ color: '#8a3ffc' }}>{got.length}/22</span></div>
      {letters.map(({ l, x, y, r, i }) => (
        <AnimatePresence key={l.id}>
          {!got.includes(l.id) && (
            <motion.button aria-label={l.name} exit={{ left: 770, top: 640, scale: 0.2, opacity: 0, transition: { duration: 0.7 } }}
              initial={{ scale: 0 }} animate={{ scale: 1, y: [0, -16, 0], rotate: [r, -r, r] }} transition={{ scale: { delay: i * 0.05 }, y: { repeat: Infinity, duration: 2 + (i % 4) * 0.4 }, rotate: { repeat: Infinity, duration: 3 } }}
              onPointerDown={(e) => collect(l.id, l.name, elPt(e.currentTarget))}
              style={{ position: 'absolute', left: x, top: y, width: 120, height: 120, borderRadius: '50%', border: '5px solid #fff', background: `radial-gradient(circle at 35% 30%, #fff, ${skinColor(i)} 70%)`, cursor: 'pointer', boxShadow: '0 0 20px rgba(255,240,150,.7)' }}>
              <span className="nq" style={{ fontSize: 76, fontWeight: 700, color: 'var(--ink)', lineHeight: 1 }}>{l.char}</span>
            </motion.button>
          )}
        </AnimatePresence>
      ))}
      <motion.div animate={open ? { scale: [1, 1.3, 1.15] } : { scale: [1, 1.04, 1] }} transition={open ? { duration: 0.8 } : { repeat: Infinity, duration: 1.4 }} style={{ position: 'absolute', left: 640, top: 560, width: 320 }}>
        {open && <motion.div className="spin-slow" style={{ position: 'absolute', inset: -160, borderRadius: '50%', background: 'conic-gradient(from 0deg, rgba(255,230,120,0), rgba(255,230,120,.6), rgba(255,230,120,0), rgba(255,230,120,.6), rgba(255,230,120,0))' }} />}
        <img src={open ? 'assets/props/chest_open.webp' : 'assets/props/chest.webp'} alt="" style={{ width: 320, position: 'relative' }} />
      </motion.div>
      <div style={{ position: 'absolute', left: 30, bottom: -10 }}><Otti size={260} mood={open ? 'dance' : mood} /></div>
    </div>
  );
}

// ---------------------------------------------------------------- generic "read to build the spectacle"
function QuizFinale({ id, phase, onDone, mood, setMood }: { id: Exclude<FinaleId, 'chest' | 'feast'>; phase: string; onDone: () => void; mood: OttiMood; setMood: (m: OttiMood) => void }) {
  const rounds = useMemo(() => ROUNDS[id](), []);
  const api = useRounds(rounds, { successMs: 1700 });
  const [done, setDone] = useState(0);
  useEffect(() => { if (api?.locked) setDone(api.index + 1); }, [api?.locked]);
  const total = rounds.length;
  const progress = phase === 'end' ? total : done;
  // ending cinematic
  useEffect(() => {
    if (phase !== 'end') return;
    let alive = true;
    (async () => {
      const line: Record<string, string> = { parade: UI.paradeStart, train: UI.trainGo, mirror: UI.mirrorOpen, rocket: UI.countdown, castle: UI.castleDone, cone: UI.coneTry, bigbook: UI.bookOpen, party: UI.partyStart, treasure: UI.treasureFound };
      if (id === 'rocket') { sfx('tick'); await sleep(900); sfx('tick'); await sleep(900); sfx('tick'); await sleep(900); sfx('launch'); }
      narrator.say(line[id]);
      setMood(id === 'cone' ? 'eat' : 'dance');
      if (id === 'cone') { await sleep(2600); setMood('fall'); sfx('splash'); narrator.say(UI.coneFall); }
      fx.confettiRain(3);
      if (['rocket', 'treasure', 'party', 'castle'].includes(id)) fx.fireworks(id === 'treasure' ? 10 : 6);
      await sleep(id === 'rocket' ? 4200 : 4600);
      if (alive) onDone();
    })();
    return () => { alive = false; };
  }, [phase]);
  return (
    <div className="layer">
      <Spectacle id={id} progress={progress} total={total} end={phase === 'end'} mood={mood} />
      {phase === 'play' && api && (
        <>
          <PromptBar api={api} />
          <div key={api.key} style={{ position: 'absolute', top: 112, right: 60, width: 520, display: 'flex', justifyContent: 'center', zIndex: 6 }}>
            <div style={{ transform: 'scale(.72)', transformOrigin: 'top center' }}><Stimulus api={api} size={260} /></div>
          </div>
          <div style={{ position: 'absolute', bottom: 70, right: 40, display: 'flex', gap: 18, zIndex: 6 }}>
            {api.round.options.map((t, i) => (
              <motion.div key={t.id + api.key} initial={{ y: 200 }} animate={{ y: 0 }} transition={{ delay: 0.2 + i * 0.08 }}>
                <TokenFace t={t} skin="card" w={180} h={180} color={skinColor(i)} pad={t.kind === 'picture' ? 0.85 : 0.66} hint={api.isTarget(t) ? api.hint : 0} dim={api.hint === 2 && !api.isTarget(t)}
                  onTap={(e) => { if (api.locked) return; if (api.hint === 2 && !api.isTarget(t)) return; sfx('tap'); api.answer(api.isTarget(t), elPt(e.currentTarget), { token: t }); }} />
              </motion.div>
            ))}
          </div>
          <Progress index={api.index} total={api.total} />
        </>
      )}
    </div>
  );
}

/** The big visual of each finale, driven by progress (0..total). */
function Spectacle({ id, progress, total, end, mood }: { id: Exclude<FinaleId, 'chest' | 'feast'>; progress: number; total: number; end: boolean; mood: OttiMood }) {
  const f = progress / total;
  const otti = (size = 240, style: React.CSSProperties = { left: 40, bottom: -10 }) => <div style={{ position: 'absolute', ...style, zIndex: 4 }}><Otti size={size} mood={mood} /></div>;
  switch (id) {
    case 'parade':
      return (
        <div className="layer">
          <motion.div animate={end ? { x: [0, 1700] } : {}} transition={{ duration: 4.5, ease: 'linear' }} style={{ position: 'absolute', left: 60, top: 430, display: 'flex', gap: 20, flexDirection: 'row-reverse' }}>
            {Array.from({ length: progress }, (_, i) => (
              <motion.div key={i} initial={{ y: -300, scale: 0 }} animate={{ y: [0, -20, 0], scale: 1 }} transition={{ y: { repeat: Infinity, duration: 0.5, delay: i * 0.1 } }}>
                <TokenFace t={{ id: 'p' + i, kind: 'syllable', text: ['בָּ', 'מַ', 'לָ', 'דַּ', 'נָ', 'סַ'][i % 6] }} skin="balloon" w={150} h={170} color={skinColor(i)} />
              </motion.div>
            ))}
            <motion.img src="assets/words/w_drum.webp" alt="" animate={{ rotate: [-5, 5, -5] }} transition={{ repeat: Infinity, duration: 0.5 }} style={{ width: 170, alignSelf: 'flex-end' }} />
          </motion.div>
          <Ambient kind="notes" count={end ? 14 : 4} />
          {otti()}
        </div>
      );
    case 'train':
      return (
        <div className="layer">
          <div style={{ position: 'absolute', left: 0, right: 0, top: 590, height: 26, background: 'repeating-linear-gradient(90deg,#7a4a24 0 30px, transparent 30px 60px)' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 606, height: 10, background: '#555' }} />
          <motion.div animate={end ? { x: 1900 } : { x: 0 }} transition={{ duration: 4, ease: 'easeIn' }} style={{ position: 'absolute', left: 80, top: 370, display: 'flex', alignItems: 'flex-end', flexDirection: 'row-reverse', gap: 4 }}>
            <img src="assets/props/train.webp" alt="" style={{ height: 250 }} />
            {Array.from({ length: progress }, (_, i) => (
              <motion.img key={i} src="assets/props/wagon.webp" alt="" initial={{ x: -300, opacity: 0 }} animate={{ x: 0, opacity: 1 }} style={{ height: 160 }} />
            ))}
          </motion.div>
          {end && <motion.div animate={{ x: [0, 1900] }} transition={{ duration: 4, ease: 'easeIn' }} style={{ position: 'absolute', left: 60, top: 280 }}><Ambient kind="dust" count={8} area={{ x: 0, y: 0, w: 300, h: 100 }} /></motion.div>}
          {otti(200, { left: 20, bottom: 0 })}
        </div>
      );
    case 'mirror':
      return (
        <div className="layer">
          <motion.div animate={end ? { scale: [1, 1.15, 1.1], filter: ['brightness(1)', 'brightness(1.8)', 'brightness(1.3)'] } : {}} transition={{ duration: 2 }} style={{ position: 'absolute', left: 360, top: 140, width: 380 }}>
            <img src="assets/props/mirror.webp" alt="" style={{ width: 380 }} />
            {Array.from({ length: total }, (_, i) => (
              <motion.div key={i} animate={i < progress ? { y: 400, rotate: 90, opacity: 0 } : { y: 0 }} transition={{ duration: 0.9 }}
                style={{ position: 'absolute', left: 150, top: 80 + i * 70, width: 80, height: 70 }}>
                <svg viewBox="0 0 24 24" width="80" height="70"><rect x="4" y="10" width="16" height="12" rx="3" fill="#ffd23f" stroke="#b9851c" strokeWidth="1.5" /><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="#b9851c" strokeWidth="2.5" fill="none" /></svg>
              </motion.div>
            ))}
          </motion.div>
          <motion.div animate={end ? { left: 470, bottom: 300, scale: 0.2, opacity: 0 } : { left: 40, bottom: -10 }} transition={{ delay: 1.6, duration: 1.6 }} style={{ position: 'absolute', zIndex: 4 }}><Otti size={240} mood={mood} /></motion.div>
        </div>
      );
    case 'rocket':
      return (
        <div className="layer">
          <motion.div animate={end ? { y: [0, 10, -1400] } : {}} transition={{ delay: 2.7, duration: 2.6, ease: 'easeIn', times: [0, 0.15, 1] }} style={{ position: 'absolute', left: 420, top: 150, width: 300 }}>
            <img src="assets/props/rocket.webp" alt="" style={{ width: 300 }} />
            {end && <motion.div initial={{ opacity: 0 }} animate={{ opacity: [0, 1], scaleY: [0.3, 1.4, 1] }} transition={{ delay: 2.6, repeat: Infinity, duration: 0.25 }} style={{ position: 'absolute', left: 105, top: 400, width: 90, height: 180, borderRadius: '50% 50% 50% 50% / 30% 30% 70% 70%', background: 'radial-gradient(circle at 50% 20%, #fff, #ffd23f 40%, #ff5d2e 75%, transparent)' }} />}
            <div style={{ position: 'absolute', left: -110, top: 120, display: 'flex', flexDirection: 'column', gap: 18 }}>
              {Array.from({ length: total }, (_, i) => <motion.div key={i} animate={{ background: i < progress ? '#5ccf4a' : '#555', boxShadow: i < progress ? '0 0 24px #5ccf4a' : 'none' }} style={{ width: 54, height: 54, borderRadius: '50%', border: '5px solid #fff' }} />)}
            </div>
          </motion.div>
          {end && <CountDown />}
          {otti(220, { left: 40, bottom: -10 })}
        </div>
      );
    case 'castle':
      return (
        <div className="layer">
          <div style={{ position: 'absolute', left: 280, top: 120, width: 560, height: 560, overflow: 'hidden' }}>
            <motion.img src="assets/props/castle.webp" alt="" animate={{ clipPath: `inset(${100 - Math.max(0.12, f) * 100}% 0 0 0)` }} transition={{ duration: 0.9 }} style={{ width: 560, height: 560, objectFit: 'contain', position: 'absolute', bottom: 0 }} />
            <img src="assets/props/castle.webp" alt="" style={{ width: 560, height: 560, objectFit: 'contain', opacity: 0.18, filter: 'grayscale(1)' }} />
          </div>
          {end && <motion.img src="assets/props/crab.webp" alt="" animate={{ x: [0, 200, 0], rotate: [0, 10, -10, 0] }} transition={{ repeat: Infinity, duration: 2 }} style={{ position: 'absolute', left: 860, top: 600, width: 140 }} />}
          {otti()}
        </div>
      );
    case 'cone':
      return (
        <div className="layer">
          <div style={{ position: 'absolute', left: 430, top: 120, width: 300, height: 660, display: 'flex', flexDirection: 'column-reverse', alignItems: 'center' }}>
            <svg width="300" height="300" viewBox="0 0 300 300"><path d="M10 10 L290 10 L150 295 Z" fill="#e8a65a" stroke="#fff" strokeWidth="7" />{[50, 100, 150, 200].map((y) => <path key={y} d={`M${10 + y * 0.49} ${y} L${290 - y * 0.49} ${y}`} stroke="#b97a35" strokeWidth="4" />)}</svg>
            {Array.from({ length: progress }, (_, i) => (
              <motion.div key={i} initial={{ y: -700 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 13 }} style={{ marginBottom: -40, zIndex: i }}>
                <svg width={290 - i * 6} height="110" viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M4 40 C 0 14, 24 2, 50 2 C 76 2, 100 14, 96 40 C 92 50, 84 42, 76 52 C 66 60, 58 48, 50 56 C 42 62, 34 48, 26 54 C 16 58, 6 50, 4 40 Z" fill={['#ff8fc4', '#fff3c4', '#8b5a3c', '#9be7a3', '#c7a7ff'][i % 5]} stroke="#fff" strokeWidth="2" /></svg>
              </motion.div>
            ))}
          </div>
          <motion.div animate={end ? { left: 470, bottom: 240 } : { left: 40, bottom: -10 }} transition={{ delay: 2.4, duration: 0.8 }} style={{ position: 'absolute', zIndex: 20 }}><Otti size={240} mood={mood} /></motion.div>
        </div>
      );
    case 'bigbook':
      return (
        <div className="layer">
          <motion.img src={end ? 'assets/props/bigbook_open.webp' : 'assets/props/bigbook.webp'} alt="" key={String(end)} initial={{ scale: 0.8 }} animate={{ scale: 1 }} style={{ position: 'absolute', left: 250, top: 180, width: 620 }} />
          {!end && <div style={{ position: 'absolute', left: 450, top: 600, display: 'flex', gap: 10 }}>{Array.from({ length: total }, (_, i) => <motion.div key={i} animate={{ scale: i < progress ? [1, 1.4, 1] : 1, background: i < progress ? '#ffd23f' : 'rgba(255,255,255,.4)' }} style={{ width: 40, height: 40, borderRadius: '50%', border: '4px solid #fff' }} />)}</div>}
          {end && ['lion', 'rabbit', 'dragon', 'elephant', 'butterfly', 'star'].map((w, i) => {
            const img = wordById(w)?.image;
            return img ? <motion.img key={w} src={img} alt="" initial={{ left: 520, top: 380, scale: 0.1 }} animate={{ left: 200 + i * 200, top: 80 + (i % 2) * 140, scale: 1, rotate: [0, 360] }} transition={{ delay: 0.4 + i * 0.25, duration: 1.2 }} style={{ position: 'absolute', width: 180 }} /> : null;
          })}
          {otti()}
        </div>
      );
    case 'party':
      return (
        <div className="layer">
          <div style={{ position: 'absolute', left: 220, top: 300, display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            {Array.from({ length: Math.min(4, progress) }, (_, i) => (
              <motion.img key={i} src={`assets/props/villager${i + 1}.webp`} alt="" initial={{ y: 500 }} animate={end ? { y: [0, -40, 0], rotate: [-6, 6, -6] } : { y: 0 }} transition={end ? { repeat: Infinity, duration: 0.6, delay: i * 0.1 } : { type: 'spring' }} style={{ height: 300 }} />
            ))}
          </div>
          <svg className="layer" viewBox="0 0 1600 900" style={{ pointerEvents: 'none' }}>
            <path d="M0 60 Q 400 200 800 80 Q 1200 200 1600 60" stroke="#fff" strokeWidth="4" fill="none" />
            {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${i * 100 + 30} ${100 + Math.sin(i / 2.5) * 50} l20 44 l20 -44 z`} fill={skinColor(i)} />)}
          </svg>
          {end && <Ambient kind="notes" count={14} />}
          {otti()}
        </div>
      );
    case 'treasure':
      return (
        <div className="layer">
          <svg className="layer" viewBox="0 0 1600 900" style={{ pointerEvents: 'none' }}>
            <path d="M120 760 C 300 600, 260 420, 480 400 C 700 380, 620 560, 860 520" stroke="#8c5427" strokeWidth="10" strokeDasharray="6 26" strokeLinecap="round" fill="none" />
            {[0, 1, 2, 3].map((i) => <circle key={i} cx={[220, 330, 560, 820][i]} cy={[680, 470, 400, 525][i]} r="26" fill={i < progress ? '#ffd23f' : 'rgba(255,255,255,.6)'} stroke="#fff" strokeWidth="5" />)}
          </svg>
          <motion.div animate={end ? { scale: [1, 1.3, 1.2] } : {}} style={{ position: 'absolute', left: 760, top: 360, width: 240 }}>
            {end && <div className="spin-slow" style={{ position: 'absolute', inset: -120, borderRadius: '50%', background: 'conic-gradient(from 0deg, rgba(255,230,120,0), rgba(255,230,120,.6), rgba(255,230,120,0), rgba(255,230,120,.6), rgba(255,230,120,0))' }} />}
            <img src={end ? 'assets/props/chest_open.webp' : 'assets/props/chest.webp'} alt="" style={{ width: 240, position: 'relative' }} />
            {end && <motion.img src="assets/props/trophy.webp" alt="" initial={{ y: 0, scale: 0.2 }} animate={{ y: -260, scale: 1.2 }} transition={{ delay: 0.8, duration: 1.2 }} style={{ position: 'absolute', left: 40, top: 0, width: 160 }} />}
          </motion.div>
          <motion.div animate={{ left: [120, 220, 330, 560, 820][Math.min(progress, 4)] - 110, top: [760, 680, 470, 400, 525][Math.min(progress, 4)] - 230 }} transition={{ duration: 1.2 }} style={{ position: 'absolute', zIndex: 4 }}><Otti size={200} mood={mood} /></motion.div>
        </div>
      );
  }
}

function CountDown() {
  const [n, setN] = useState(3);
  useEffect(() => { const t = setInterval(() => setN((x) => x - 1), 900); return () => clearInterval(t); }, []);
  return (
    <AnimatePresence>
      {n > 0 && <motion.div key={n} initial={{ scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} className="outline-text" style={{ position: 'absolute', left: 0, right: 0, top: 260, textAlign: 'center', fontSize: 260, fontWeight: 700, zIndex: 30 }}>{n}</motion.div>}
    </AnimatePresence>
  );
}

export type { ReactNode };
