/**
 * A station = a world. Flow: intro cut-scene → world hub (activity spots) → activity (title card + engine)
 * → activity reward → … → finale → station reward → back to the map (next station opens).
 */
import { AnimatePresence, motion } from 'framer-motion';
import { ComponentType, useEffect, useMemo, useRef, useState } from 'react';
import { go, useNav } from '../game/nav';
import { useProfile, updateProfile } from '../progress/store';
import { STATIONS, ActivityDef, EngineId, StationDef } from '../stations/stations';
import { FinaleScene } from '../stations/Finales';
import { EngineCtx, EngineEnv } from '../minigames/core';
import { ChoiceGame, PopGame, CatchGame, FishingGame, FlyGame, RaceGame, JumpGame, MazeGame } from '../minigames/ChoiceGames';
import { DragGame, BuildGame, SortGame, StoryOrderGame } from '../minigames/DragGames';
import { ExploreLetters, TeachVowel, HiddenGame, TraceGame, MemoryGame, TrainGame, SceneGame, CommandGame, StoryGame } from '../minigames/SpecialGames';
import { MeetLetter, Mnemonic, StartsWith, YesNo, FeastActivity } from '../kinder/KinderGames';
import { MeetNumber, CountGame, MathGame } from '../gan/NumberGames';
import { Otti, useOttiMood } from '../characters/Otti';
import { Ambient } from '../animations/Ambient';
import { Icon, Img, PauseOverlay, ProfileChip, RoundButton, SpeechBubble, speakLine, say } from '../components/ui';
import { PHRASES } from '../content/phrases';
import { UI } from '../content/uiLines';
import { narrator } from '../audio/narrator';
import { requestMusic } from '../audio/music';
import { sfx } from '../audio/sfx';
import { fx } from '../animations/fx';
import { completeActivity, completeStation, itemById, STICKERS } from '../progress/rewards';
import { setJustUnlocked } from './MapScene';
import { sleep } from '../utils/rng';

export const ENGINES: Record<EngineId, ComponentType> = {
  'explore-letters': ExploreLetters, 'teach-vowel': TeachVowel, pop: PopGame, choice: ChoiceGame, drag: DragGame, hidden: HiddenGame,
  trace: TraceGame, memory: MemoryGame, train: TrainGame, build: BuildGame, sort: SortGame, catch: CatchGame, fishing: FishingGame,
  fly: FlyGame, race: RaceGame, jump: JumpGame, maze: MazeGame, scene: SceneGame, command: CommandGame, story: StoryGame, 'story-order': StoryOrderGame,
  'meet-letter': MeetLetter, mnemonic: Mnemonic, 'starts-with': StartsWith, 'yes-no': YesNo, feast: FeastActivity,
  'meet-number': MeetNumber, count: CountGame, math: MathGame,
};
/** Engines where Otti is part of the game itself (no guide Otti in the corner). */
const OWN_OTTI: EngineId[] = ['jump', 'maze', 'command', 'story'];
export const COSTUME: Record<number, string> = { 0: 'h_bow', 1: 'h_party', 2: 'h_cap', 3: 'h_pirate', 4: 'h_wizard', 5: 'h_astro', 6: 'h_pirate', 7: 'h_chef', 8: 'h_wizard', 9: 'h_flower', 10: 'h_crown' };
const hatImg = (id?: string) => (id ? `assets/decor/${id}.webp` : undefined);

type Phase = 'intro' | 'hub' | 'actintro' | 'activity' | 'actdone' | 'finaleintro' | 'finale' | 'reward';

export function StationScene() {
  const nav = useNav();
  const n = nav.station ?? 1;
  const def = STATIONS.find((s) => s.n === n)!;
  const profile = useProfile()!;
  const sp = profile.stations[n];
  const firstVisit = sp.done.length === 0 && !sp.completed;
  const direct = nav.activity ? def.activities.find((a) => a.id === nav.activity) ?? null : null;
  const [phase, setPhase] = useState<Phase>(direct ? 'actintro' : nav.activity === 'finale' ? 'finaleintro' : import.meta.env.DEV && nav.activity === 'reward' ? 'reward' : firstVisit ? 'intro' : 'hub');
  const [act, setAct] = useState<ActivityDef | null>(direct);
  const [result, setResult] = useState<{ stars: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [mood, playMood] = useOttiMood('idle');

  useEffect(() => { requestMusic(phase === 'finale' || phase === 'reward' ? 'finale' : def.mood); }, [phase]);
  useEffect(() => { updateProfile((p) => { p.lastLocation = { screen: 'station', station: n }; }); return () => narrator.stop(); }, []);

  const startActivity = (a: ActivityDef) => { narrator.stop(); sfx('magic'); setAct(a); setPhase('actintro'); };
  const env: EngineEnv | null = useMemo(() => act && ({
    act, station: def, otti: playMood,
    finish: ({ rounds, firstTry }) => {
      const ratio = rounds ? firstTry / rounds : 1;
      const stars = ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
      completeActivity(n, act.id, stars);
      setResult({ stars });
      setTimeout(() => setPhase('actdone'), 900);
    },
  }), [act, runKey]);

  const Engine = act ? ENGINES[act.engine] : null;
  const allDone = def.activities.every((a) => profile.stations[n].done.includes(a.id));

  return (
    <div className="layer" style={{ overflow: 'hidden' }}>
      {/* world */}
      <motion.div className="layer" initial={firstVisit ? { scale: 1.35, filter: 'blur(8px)' } : { scale: 1.05 }} animate={{ scale: phase === 'hub' ? 1 : 1.04, filter: 'blur(0px)' }} transition={{ duration: firstVisit ? 2.2 : 0.8, ease: 'easeOut' }}>
        <Img src={def.bg} className="bg-img" />
      </motion.div>
      {(phase === 'activity' || phase === 'finale') && <div className="layer" style={{ background: 'radial-gradient(ellipse at 50% 55%, rgba(255,255,255,.12), rgba(30,10,60,.28))' }} />}
      <Ambient kind={def.ambient} count={14} />

      <AnimatePresence mode="wait">
        {phase === 'intro' && <Intro key="intro" def={def} onDone={() => setPhase('hub')} />}
        {phase === 'hub' && <Hub key="hub" def={def} onPick={startActivity} onFinale={() => setPhase('finaleintro')} allDone={allDone} />}
        {phase === 'actintro' && act && <ActIntro key="ai" act={act} def={def} onGo={() => setPhase('activity')} />}
        {phase === 'activity' && act && Engine && env && (
          <motion.div key={'act' + runKey + act.id} className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <EngineCtx.Provider value={env}><Engine /></EngineCtx.Provider>
          </motion.div>
        )}
        {phase === 'actdone' && act && result && <ActDone key="ad" stars={result.stars} onNext={() => { setResult(null); setAct(null); setPhase('hub'); }} onAgain={() => { setResult(null); setRunKey((k) => k + 1); setPhase('activity'); }} />}
        {phase === 'finaleintro' && <FinaleIntro key="fi" def={def} onGo={() => setPhase('finale')} />}
        {phase === 'finale' && <motion.div key="fin" className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><FinaleScene station={def} onDone={() => setPhase('reward')} /></motion.div>}
        {phase === 'reward' && <StationReward key="rw" def={def} />}
      </AnimatePresence>

      {/* guide Otti during activities */}
      {phase === 'activity' && act && !OWN_OTTI.includes(act.engine) && (
        <div style={{ position: 'absolute', left: -6, bottom: -16, zIndex: 15 }}>
          <Otti size={230} mood={mood} hat={hatImg(profile.hat ?? COSTUME[n])} onClick={() => { sfx('giggle'); playMood('laugh', 1200); }} />
        </div>
      )}
      {phase === 'activity' && act?.engine !== 'story' && <SpeechBubble x={14} y={668} maxWidth={250} fontSize={23} />}

      {/* top-left controls */}
      {phase !== 'reward' && (
        <div style={{ position: 'absolute', left: 20, top: 18, display: 'flex', gap: 12, zIndex: 30 }}>
          <RoundButton icon={phase === 'hub' || phase === 'intro' ? Icon.home : Icon.back} small label={phase === 'hub' ? 'חזרה למפה' : 'חזרה לעולם'} color="orange"
            onClick={() => {
              narrator.stop();
              if (phase === 'hub' || phase === 'intro') go('map'); else { setAct(null); setPhase('hub'); }
            }} />
          {(phase === 'activity' || phase === 'finale') && <RoundButton icon={Icon.pause} small label="הפסקה" onClick={() => { narrator.stop(); setPaused(true); narrator.say(UI.pause); }} />}
        </div>
      )}
      {phase === 'hub' && <div style={{ position: 'absolute', right: 22, top: 18, zIndex: 30 }}><ProfileChip profile={profile} /></div>}
      <AnimatePresence>{paused && <PauseOverlay onResume={() => { narrator.stop(); setPaused(false); }} onHome={() => { setPaused(false); narrator.stop(); go('map'); }} />}</AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------- intro cut-scene
function Intro({ def, onDone }: { def: StationDef; onDone: () => void }) {
  const [line, setLine] = useState(-1);
  const [mood, playMood] = useOttiMood('talk');
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    (async () => {
      await sleep(1300);
      sfx('whoosh');
      for (let i = 0; i < def.intro.length && alive.current; i++) {
        setLine(i);
        if (i === 0) playMood('wave', 1800); else if (i === def.intro.length - 1) playMood('excited', 1800);
        await narrator.say(def.intro[i]);
        await sleep(250);
      }
      if (alive.current) onDone();
    })();
    return () => { alive.current = false; };
  }, []);
  return (
    <motion.div className="layer" exit={{ opacity: 0 }}>
      <motion.div initial={{ y: -260, rotate: -6 }} animate={{ y: 0, rotate: -2 }} transition={{ delay: 0.5, type: 'spring', stiffness: 90 }}
        className="wood title-plaque" style={{ position: 'absolute', top: 40, left: '50%', translate: '-50% 0', padding: '16px 46px', fontSize: 58, whiteSpace: 'nowrap', zIndex: 4 }}>
        {def.world}
      </motion.div>
      <motion.div initial={{ x: -500 }} animate={{ x: 0 }} transition={{ delay: 1, type: 'spring', stiffness: 60, damping: 12 }} style={{ position: 'absolute', left: 300, bottom: 40, zIndex: 5 }}>
        <Otti size={380} mood={line < 0 ? 'run' : mood} hat={hatImg(COSTUME[def.n])} />
      </motion.div>
      <AnimatePresence mode="wait">
        {line >= 0 && (
          <motion.div key={line} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}
            className="speech-bubble nq" style={{ left: 690, bottom: 380, maxWidth: 760, fontSize: 40, transformOrigin: '0% 100%' }}>
            {def.intro[line]}
            <svg width="40" height="30" style={{ position: 'absolute', bottom: -26, left: 30 }}><path d="M0 0 L40 0 L8 28 Z" fill="#fff" /></svg>
          </motion.div>
        )}
      </AnimatePresence>
      <button className="btn3d white" style={{ position: 'absolute', right: 40, bottom: 36, fontSize: 28, zIndex: 6 }} onClick={() => { alive.current = false; narrator.stop(); onDone(); }}>דלגו</button>
    </motion.div>
  );
}

// ---------------------------------------------------------------- world hub
function Hub({ def, onPick, onFinale, allDone }: { def: StationDef; onPick: (a: ActivityDef) => void; onFinale: () => void; allDone: boolean }) {
  const profile = useProfile()!;
  const sp = profile.stations[def.n];
  const [mood, playMood] = useOttiMood('idle');
  const nextIdx = def.activities.findIndex((a) => !sp.done.includes(a.id));
  useEffect(() => {
    const t = setTimeout(() => {
      if (allDone && !sp.completed) { playMood('excited', 2000); say(UI.finaleReady); }
      else if (sp.done.length === 0) say(UI.stationHub);
    }, 700);
    return () => clearTimeout(t);
  }, []);
  return (
    <motion.div className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div initial={{ y: -200 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 120 }} className="wood title-plaque"
        style={{ position: 'absolute', top: 18, left: '50%', translate: '-50% 0', padding: '10px 40px', fontSize: 44, whiteSpace: 'nowrap', zIndex: 4 }}>
        <span className="nq">{def.title}</span>
      </motion.div>
      {/* trail connecting the spots */}
      <svg className="layer" viewBox="0 0 1600 900" style={{ pointerEvents: 'none' }}>
        <polyline points={def.activities.map((a) => `${a.pos[0]},${Math.min(a.pos[1], 735)}`).join(' ')} fill="none" stroke="rgba(255,255,255,.75)" strokeWidth="14" strokeDasharray="2 30" strokeLinecap="round" />
      </svg>
      {def.activities.map((a, i) => {
        const done = sp.done.includes(a.id);
        const open = done || i <= Math.max(nextIdx, 0) || sp.completed;
        const isNext = i === nextIdx;
        const stars = sp.bestStars[a.id] ?? 0;
        return (
          <motion.button key={a.id} aria-label={a.title} disabled={!open}
            initial={{ scale: 0, y: 60 }} animate={{ scale: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.07, type: 'spring', stiffness: 220, damping: 14 }}
            whileHover={open ? { scale: 1.08, y: -6 } : {}} whileTap={open ? { scale: 0.94 } : {}}
            onClick={() => (open ? onPick(a) : (sfx('oops'), narrator.say(UI.actLocked)))}
            style={{ position: 'absolute', left: a.pos[0] - 110, top: Math.min(a.pos[1], 735) - 130, width: 220, height: 250, background: 'none', border: 'none', padding: 0, cursor: open ? 'pointer' : 'default', zIndex: 3 }}>
            <div className={isNext ? 'pulse-glow' : ''} style={{ position: 'absolute', left: 20, top: 10, width: 180, height: 180, borderRadius: '50%', background: a.challenge ? 'radial-gradient(circle at 35% 30%, #fff3b0, #ffb020 70%, #c96f00)' : 'radial-gradient(circle at 35% 30%, #ffffff, #e6d8ff 60%, #b593ff)', border: '6px solid #fff', boxShadow: '0 10px 0 rgba(60,20,120,.35), 0 18px 24px rgba(0,0,0,.3)', display: 'grid', placeItems: 'center', filter: open ? 'none' : 'grayscale(.9) brightness(.8)' }}>
              <motion.img src={a.icon} alt="" animate={isNext ? { y: [0, -10, 0], rotate: [-4, 4, -4] } : {}} transition={{ repeat: Infinity, duration: 1.6 }} style={{ width: 140, height: 140, objectFit: 'contain', pointerEvents: 'none' }} />
            </div>
            {!open && <div style={{ position: 'absolute', left: 82, top: 72, width: 56, height: 56, borderRadius: '50%', background: '#6b5a8a', border: '4px solid #fff', padding: 10 }}>{Icon.lock}</div>}
            {done && <div style={{ position: 'absolute', left: 50, top: -14, display: 'flex' }}>{[0, 1, 2].map((k) => <div key={k} style={{ width: 40, height: 40, opacity: k < stars ? 1 : 0.3 }}>{Icon.star}</div>)}</div>}
            <div className="nq" style={{ position: 'absolute', left: -10, right: -10, top: 186, padding: '4px 10px', borderRadius: 18, background: 'rgba(255,255,255,.92)', border: `4px solid ${a.challenge ? '#ff9f1c' : def.color}`, color: 'var(--ink)', fontSize: 24, fontWeight: 700, lineHeight: 1.2 }}>
              {a.challenge ? 'אתגר: ' : ''}{a.title}
            </div>
          </motion.button>
        );
      })}
      {/* finale portal */}
      <motion.button aria-label="משימת הסיום" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.8 }}
        onClick={() => (allDone || sp.completed ? onFinale() : (sfx('oops'), narrator.say(UI.finaleLocked)))}
        whileHover={allDone ? { scale: 1.08 } : {}}
        style={{ position: 'absolute', left: 1385, top: 690, width: 210, height: 190, background: 'none', border: 'none', cursor: 'pointer', zIndex: 3 }}>
        <motion.div className={allDone ? 'pulse-glow' : ''} animate={allDone ? { rotate: [0, 360] } : {}} transition={{ repeat: Infinity, duration: 10, ease: 'linear' }}
          style={{ position: 'absolute', left: 40, top: 0, width: 150, height: 150, borderRadius: '50%', background: allDone || sp.completed ? 'conic-gradient(#ffd23f, #ff5d9e, #8a3ffc, #2ccfc4, #ffd23f)' : 'conic-gradient(#aaa, #888, #aaa)', border: '6px solid #fff', boxShadow: '0 10px 24px rgba(0,0,0,.35)' }} />
        <div style={{ position: 'absolute', left: 80, top: 40, width: 70, height: 70 }}>{allDone || sp.completed ? Icon.star : Icon.lock}</div>
        <div className="nq" style={{ position: 'absolute', left: 0, right: 0, top: 150, borderRadius: 18, background: 'rgba(255,255,255,.95)', border: '4px solid #ffd23f', color: 'var(--ink)', fontSize: 24, fontWeight: 700 }}>משימת הסיום</div>
      </motion.button>
      <div style={{ position: 'absolute', left: -6, bottom: -16, zIndex: 6 }}>
        <Otti size={240} mood={mood} hat={hatImg(profile.hat ?? COSTUME[def.n])} onClick={() => { sfx('giggle'); playMood('laugh', 1200); speakLine(PHRASES.tickle); }} />
      </div>
      <SpeechBubble x={210} y={650} maxWidth={560} fontSize={28} />
    </motion.div>
  );
}

// ---------------------------------------------------------------- activity title card
export function ActIntro({ act, def, onGo }: { act: ActivityDef; def: StationDef; onGo: () => void }) {
  const fired = useRef(false);
  const goOnce = () => { if (fired.current) return; fired.current = true; narrator.stop(); onGo(); };
  useEffect(() => {
    let alive = true;
    (async () => { await sleep(400); await narrator.say(act.intro); if (alive) { await sleep(500); goOnce(); } })();
    return () => { alive = false; };
  }, []);
  return (
    <motion.div className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ background: 'rgba(30,10,60,.35)', display: 'grid', placeItems: 'center' }} onClick={goOnce}>
      <motion.div initial={{ scale: 0.3, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 13 }} style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
        <div style={{ width: 300, height: 300, borderRadius: '50%', background: act.challenge ? 'radial-gradient(circle at 35% 30%, #fff3b0, #ffb020 70%)' : 'radial-gradient(circle at 35% 30%, #fff, #d9c5ff 70%)', border: '10px solid #fff', display: 'grid', placeItems: 'center', boxShadow: '0 20px 40px rgba(0,0,0,.35)' }}>
          <motion.img src={act.icon} alt="" animate={{ rotate: [-6, 6, -6], y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 2 }} style={{ width: 220, height: 220, objectFit: 'contain' }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 760 }}>
          {act.challenge && <div className="outline-text" style={{ fontSize: 40, fontWeight: 700, color: '#ffd23f' }}>אתגר!</div>}
          <div className="outline-text nq" style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.1 }}>{act.title}</div>
          <div className="glass nq" style={{ padding: '12px 26px', fontSize: 32, color: 'var(--ink)' }}>{act.intro}</div>
          <button className="btn3d green" style={{ alignSelf: 'flex-start', fontSize: 40 }} onClick={(e) => { e.stopPropagation(); goOnce(); }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>משחקים! <span style={{ width: 36, height: 36, display: 'inline-block' }}>{Icon.play}</span></span>
          </button>
        </div>
      </motion.div>
      <div style={{ position: 'absolute', left: 40, bottom: -10 }}><Otti size={260} mood="point" hat={hatImg(COSTUME[def.n])} /></div>
    </motion.div>
  );
}

// ---------------------------------------------------------------- activity completed
/** `lines`: said instead of the default praise (the kindergarten app adds an invitation to go on). */
export function ActDone({ stars, onNext, onAgain, lines }: { stars: number; onNext: () => void; onAgain: () => void; lines?: string[] }) {
  useEffect(() => {
    sfx('bigSuccess'); fx.confettiRain(2);
    if (lines) narrator.say(lines); else speakLine(PHRASES.activityDone);
    [0, 1, 2].slice(0, stars).forEach((k) => setTimeout(() => { sfx('star'); fx.burst(640 + k * 160, 380, 'star', 14); }, 600 + k * 450));
  }, []);
  return (
    <motion.div className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ background: 'rgba(30,10,60,.55)', display: 'grid', placeItems: 'center', zIndex: 40 }}>
      <motion.div initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring' }} style={{ textAlign: 'center' }}>
        <div className="outline-text" style={{ fontSize: 80, fontWeight: 700 }}>כל הכבוד!</div>
        <div style={{ display: 'flex', gap: 30, justifyContent: 'center', margin: '30px 0' }}>
          {[0, 1, 2].map((k) => (
            <motion.div key={k} initial={{ scale: 0, rotate: -180 }} animate={{ scale: k < stars ? 1 : 0.7, rotate: 0, opacity: k < stars ? 1 : 0.35 }} transition={{ delay: 0.6 + k * 0.45, type: 'spring' }} style={{ width: 150, height: 150, filter: k < stars ? 'drop-shadow(0 0 20px #ffd23f)' : 'grayscale(1)' }}>{Icon.star}</motion.div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 30, justifyContent: 'center' }}>
          <button className="btn3d white nq" onClick={onAgain}>שׁוּב!</button>
          <motion.button className="btn3d green nq pulse-glow" animate={{ scale: [1, 1.08, 1] }} transition={{ delay: 1.8, repeat: Infinity, duration: 1.4 }} onClick={onNext}>הַלְאָה</motion.button>
        </div>
      </motion.div>
      <div style={{ position: 'absolute', left: 30, bottom: -10 }}><Otti size={280} mood="dance" /></div>
    </motion.div>
  );
}

export function FinaleIntro({ def, onGo }: { def: StationDef; onGo: () => void }) {
  useEffect(() => { let alive = true; (async () => { sfx('magic'); await narrator.say(def.finaleIntro); if (alive) onGo(); })(); return () => { alive = false; }; }, []);
  return (
    <motion.div className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => { narrator.stop(); onGo(); }} style={{ display: 'grid', placeItems: 'center', background: 'radial-gradient(circle, rgba(255,230,120,.35), rgba(30,10,60,.6))' }}>
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1, rotate: [0, -3, 3, 0] }} transition={{ type: 'spring' }} className="wood title-plaque" style={{ padding: '20px 60px', fontSize: 64 }}>משימת הסיום!</motion.div>
      <div className="glass nq" style={{ position: 'absolute', bottom: 260, padding: '14px 30px', fontSize: 36, maxWidth: 1000, textAlign: 'center', color: 'var(--ink)' }}>{def.finaleIntro}</div>
      <div style={{ position: 'absolute', left: 60, bottom: -10 }}><Otti size={300} mood="excited" hat={hatImg(COSTUME[def.n])} /></div>
    </motion.div>
  );
}

// ---------------------------------------------------------------- station reward
function StationReward({ def }: { def: StationDef }) {
  const [granted, setGranted] = useState<string[] | null>(null);
  useEffect(() => {
    const g = completeStation(def.n);
    setGranted(g);
    sfx('bigSuccess'); fx.fireworks(8); fx.confettiRain(4);
    (async () => { await speakLine(PHRASES.stationDone); await narrator.say([UI.medal, def.reward.medalName]); if (def.reward.items.length) narrator.say(UI.newItem); })();
  }, []);
  const items = def.reward.items.map(itemById).filter(Boolean);
  const sticker = STICKERS.find((s) => s.id === def.reward.sticker);
  const leave = () => {
    narrator.stop();
    if (def.n === 10) go('certificate');
    else { setJustUnlocked(def.n + 1); go('map'); }
  };
  return (
    <motion.div className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ background: 'radial-gradient(circle at 50% 40%, rgba(255,230,140,.5), rgba(40,10,80,.8))', zIndex: 40 }}>
      <div className="spin-slow" style={{ position: 'absolute', left: 500, top: 0, width: 600, height: 600, borderRadius: '50%', background: 'conic-gradient(from 0deg, rgba(255,230,120,0), rgba(255,230,120,.5), rgba(255,230,120,0), rgba(255,230,120,.5), rgba(255,230,120,0), rgba(255,230,120,.5), rgba(255,230,120,0))' }} />
      <motion.img src={def.n === 10 ? 'assets/props/trophy.webp' : 'assets/props/medal.webp'} alt="" initial={{ y: -600, rotate: -30 }} animate={{ y: 0, rotate: [0, -8, 8, 0] }} transition={{ type: 'spring', stiffness: 80, damping: 10 }}
        style={{ position: 'absolute', left: 650, top: 70, width: 300, filter: 'drop-shadow(0 0 40px rgba(255,220,100,.9))' }} />
      <div className="outline-text nq" style={{ position: 'absolute', top: 420, left: 0, right: 0, textAlign: 'center', fontSize: 64, fontWeight: 700 }}>{def.reward.medalName}</div>
      <div style={{ position: 'absolute', top: 530, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 40 }}>
        {items.map((it, i) => it && (
          <motion.div key={it.id} initial={{ scale: 0, y: 100 }} animate={{ scale: 1, y: 0 }} transition={{ delay: 1.2 + i * 0.3, type: 'spring' }} style={{ textAlign: 'center' }}>
            <div style={{ width: 150, height: 150, borderRadius: 30, background: 'rgba(255,255,255,.9)', border: '6px solid #fff', display: 'grid', placeItems: 'center' }}><img src={it.img} alt="" style={{ width: 120, height: 120, objectFit: 'contain' }} /></div>
            <div className="outline-text" style={{ fontSize: 24, fontWeight: 700, marginTop: 6 }}>{it.name}</div>
          </motion.div>
        ))}
        {sticker && (
          <motion.div initial={{ scale: 0, rotate: 30 }} animate={{ scale: 1, rotate: -6 }} transition={{ delay: 2.2, type: 'spring' }} style={{ textAlign: 'center' }}>
            <div style={{ width: 150, height: 150, borderRadius: '50%', background: 'radial-gradient(circle, #fff, #ffe9a8)', border: '6px dashed #ff5d9e', display: 'grid', placeItems: 'center' }}><img src={sticker.img} alt="" style={{ width: 110, height: 110, objectFit: 'contain' }} /></div>
            <div className="outline-text" style={{ fontSize: 24, fontWeight: 700, marginTop: 6 }}>מדבקה: {sticker.name}</div>
          </motion.div>
        )}
      </div>
      <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 3 }} className="btn3d green" style={{ position: 'absolute', bottom: 50, left: '50%', translate: '-50% 0', fontSize: 40 }} onClick={leave}>
        {def.n === 10 ? 'לתעודה שלי!' : 'למפה – התחנה הבאה נפתחה!'}
      </motion.button>
      <div style={{ position: 'absolute', left: 40, bottom: -10 }}><Otti size={300} mood="dance" hat={hatImg(COSTUME[def.n])} /></div>
      {void granted}
    </motion.div>
  );
}
