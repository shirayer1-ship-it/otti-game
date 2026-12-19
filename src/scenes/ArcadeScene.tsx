/**
 * Bonus arcade: a modular set of mechanics (balloons, race, jump, catch, memory, fishing, spaceship,
 * maze, drag-match, puzzle) fed with content from the stations the child has already opened –
 * weighted toward weaker items (spaced review). Pure fun + review; no new material.
 */
import { motion } from 'framer-motion';
import { ComponentType, useEffect, useMemo, useState } from 'react';
import { go, useNav } from '../game/nav';
import { useProfile, updateProfile, activeProfile } from '../progress/store';
import { STATIONS, ActivityDef, EngineId } from '../stations/stations';
import { EngineCtx, EngineEnv } from '../minigames/core';
import { PopGame, CatchGame, FishingGame, FlyGame, RaceGame, JumpGame, MazeGame } from '../minigames/ChoiceGames';
import { DragGame, BuildGame } from '../minigames/DragGames';
import { MemoryGame } from '../minigames/SpecialGames';
import * as G from '../learning/generators';
import { VOWELS, VowelId } from '../content/niqqud';
import { Otti, useOttiMood } from '../characters/Otti';
import { Icon, Img, ProfileChip, RoundButton, SpeechBubble, say, speakLine } from '../components/ui';
import { PHRASES } from '../content/phrases';
import { UI } from '../content/uiLines';
import { sfx } from '../audio/sfx';
import { requestMusic } from '../audio/music';
import { narrator } from '../audio/narrator';
import { fx } from '../animations/fx';
import { grantSticker } from '../progress/rewards';

interface ArcadeGame { id: string; title: string; engine: EngineId; icon: string; bg: string; skin?: ActivityDef['skin']; props?: Record<string, any>; rounds: (st: number, v: VowelId[]) => ActivityDef['rounds'] }

const syl = (instr?: string) => (st: number, v: VowelId[]) => (p: any) => (st <= 1 || !v.length ? G.letterRounds(p, 6, G.INSTR.popLetter) : G.syllableListenRounds(p, 6, v, [], instr));
const words = (instr?: string) => (st: number) => (p: any) => (st <= 1 ? G.letterRounds(p, 6) : G.wordListenRounds(p, 6, Math.max(2, st), undefined, instr));

const GAMES: ArcadeGame[] = [
  { id: 'balloons', title: 'בלונים', engine: 'pop', skin: 'balloon', icon: 'assets/decor/d_balloons.webp', bg: 'assets/bg/sky.webp', rounds: syl() },
  { id: 'race', title: 'מרוץ', engine: 'race', icon: 'assets/props/car.webp', bg: 'assets/bg/race.webp', rounds: words() },
  { id: 'jump', title: 'קפיצות', engine: 'jump', icon: 'assets/props/stone.webp', bg: 'assets/bg/s3.webp', rounds: syl(G.INSTR.jumpTo) },
  { id: 'catch', title: 'תופסים', engine: 'catch', skin: 'star', icon: 'assets/words/w_star.webp', bg: 'assets/bg/night.webp', rounds: syl(G.INSTR.catchSyllable) },
  { id: 'memory', title: 'זיכרון', engine: 'memory', icon: 'assets/props/chest.webp', bg: 'assets/bg/s8.webp', rounds: () => undefined },
  { id: 'fishing', title: 'דיג', engine: 'fishing', icon: 'assets/props/fishrod.webp', bg: 'assets/bg/sea.webp', rounds: words(G.INSTR.fishWord) },
  { id: 'space', title: 'חללית', engine: 'fly', icon: 'assets/props/rocket.webp', bg: 'assets/bg/s5.webp', rounds: syl(G.INSTR.flyTo) },
  { id: 'maze', title: 'מבוך', engine: 'maze', icon: 'assets/props/gate.webp', bg: 'assets/bg/s8.webp', rounds: (st) => (p: any) => G.wordPictureRounds(p, 4, Math.max(2, st), undefined, 'picture-to-word') },
  { id: 'match', title: 'התאמה', engine: 'drag', icon: 'assets/words/w_lion.webp', bg: 'assets/bg/s1.webp', props: { mode: 'token-to-target' }, rounds: (st) => (p: any) => (st <= 2 ? G.letterToPictureRounds(p, 5) : G.wordPictureRounds(p, 5, st, undefined, 'word-to-picture')) },
  { id: 'puzzle', title: 'פאזל מילים', engine: 'build', skin: 'wagon', icon: 'assets/props/wagon.webp', bg: 'assets/bg/s3.webp', rounds: (st, v) => (p: any) => G.buildWordRounds(p, 4, Math.max(2, st), v.length ? [v[v.length - 1]] : undefined) },
];
const ENGINE: Partial<Record<EngineId, ComponentType>> = { pop: PopGame, race: RaceGame, jump: JumpGame, catch: CatchGame, memory: MemoryGame, fishing: FishingGame, fly: FlyGame, maze: MazeGame, drag: DragGame, build: BuildGame };

export function ArcadeScene() {
  const nav = useNav();
  const profile = useProfile()!;
  const [mood, playMood] = useOttiMood('idle');
  const [playing, setPlaying] = useState<ArcadeGame | null>(null);
  const [done, setDone] = useState(false);
  const st = Math.max(1, ...STATIONS.filter((s) => profile.stations[s.n]?.unlocked).map((s) => s.n));
  const vowels = (Object.keys(VOWELS) as VowelId[]).filter((v) => VOWELS[v].station <= st && v !== 'shva' && v !== 'hataf');

  useEffect(() => { requestMusic('arcade'); const t = setTimeout(() => say(UI.arcadeWelcome), 500); return () => clearTimeout(t); }, []);

  const env = useMemo<EngineEnv | null>(() => {
    if (!playing) return null;
    const station = STATIONS.find((s) => s.n === Math.min(st, 10))!;
    const act: ActivityDef = { id: 'arcade-' + playing.id, engine: playing.engine, title: playing.title, icon: playing.icon, intro: '', skin: playing.skin, props: { ...playing.props, pairs: st <= 1 ? 'letters' : 'words', station: Math.max(2, st) }, rounds: playing.rounds(st, vowels), pos: [0, 0] };
    return {
      act, station, otti: playMood,
      finish: () => {
        updateProfile((p) => { p.bonusPlays += 1; });
        if ((activeProfile()?.bonusPlays ?? 0) >= 5) grantSticker('st-arcade');
        sfx('bigSuccess'); fx.confettiRain(2); speakLine(PHRASES.activityDone);
        setDone(true);
      },
    };
  }, [playing]);

  if (playing && env) {
    const Engine = ENGINE[playing.engine]!;
    return (
      <div className="layer" style={{ overflow: 'hidden' }}>
        <Img src={playing.bg} className="bg-img" />
        <EngineCtx.Provider value={env}><Engine /></EngineCtx.Provider>
        {!['jump', 'maze'].includes(playing.engine) && <div style={{ position: 'absolute', left: -6, bottom: -16, zIndex: 15 }}><Otti size={220} mood={mood} hat={profile.hat ? `assets/decor/${profile.hat}.webp` : undefined} /></div>}
        <SpeechBubble x={14} y={668} maxWidth={250} fontSize={23} />
        <div style={{ position: 'absolute', left: 20, top: 18, zIndex: 30 }}>
          <RoundButton icon={Icon.back} small color="orange" label="חזרה לאולם המשחקים" onClick={() => { narrator.stop(); setPlaying(null); setDone(false); }} />
        </div>
        {done && (
          <motion.div className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ background: 'rgba(30,10,60,.55)', display: 'grid', placeItems: 'center', zIndex: 40 }}>
            <div style={{ textAlign: 'center' }}>
              <motion.img src="assets/props/trophy.webp" alt="" initial={{ scale: 0 }} animate={{ scale: 1, rotate: [0, -10, 10, 0] }} style={{ width: 220 }} />
              <div className="outline-text" style={{ fontSize: 70, fontWeight: 700 }}>ניצחון!</div>
              <div style={{ display: 'flex', gap: 24, justifyContent: 'center', marginTop: 20 }}>
                <button className="btn3d white" onClick={() => { setDone(false); const g = playing; setPlaying(null); setTimeout(() => setPlaying(g), 50); }}>שוב!</button>
                <button className="btn3d green" onClick={() => { setDone(false); setPlaying(null); }}>עוד משחקים</button>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    );
  }
  return (
    <div className="layer" style={{ overflow: 'hidden' }}>
      <Img src="assets/bg/night.webp" className="bg-img" />
      <div className="layer" style={{ background: 'radial-gradient(ellipse at 50% 40%, rgba(120,60,220,.15), rgba(20,5,50,.45))' }} />
      <motion.div initial={{ y: -200 }} animate={{ y: 0 }} className="wood title-plaque" style={{ position: 'absolute', top: 22, left: '50%', translate: '-50% 0', padding: '10px 46px', fontSize: 52 }}>אולם המשחקים</motion.div>
      <div style={{ position: 'absolute', top: 150, left: 300, right: 60, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 26, direction: 'rtl' }}>
        {GAMES.map((g, i) => (
          <motion.button key={g.id} aria-label={g.title} initial={{ scale: 0, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: i * 0.06, type: 'spring' }}
            whileHover={{ scale: 1.08, y: -8 }} whileTap={{ scale: 0.94 }} onClick={() => { sfx('magic'); narrator.stop(); setPlaying(g); }}
            style={{ height: 290, borderRadius: 40, border: '7px solid #fff', backgroundImage: `linear-gradient(180deg, rgba(255,255,255,0) 50%, rgba(40,10,80,.7)), url(${g.bg})`, backgroundSize: 'cover', backgroundPosition: 'center', boxShadow: '0 12px 0 rgba(30,10,60,.5), 0 20px 30px rgba(0,0,0,.4)', cursor: 'pointer', position: 'relative', overflow: 'hidden' }}>
            <motion.img src={g.icon} alt="" animate={{ y: [0, -12, 0], rotate: [-5, 5, -5] }} transition={{ repeat: Infinity, duration: 2 + (i % 3) * 0.4 }} style={{ position: 'absolute', left: '50%', top: 30, translate: '-50% 0', width: 160, height: 160, objectFit: 'contain', filter: 'drop-shadow(0 10px 8px rgba(0,0,0,.35))' }} />
            <div className="outline-text" style={{ position: 'absolute', bottom: 18, left: 0, right: 0, fontSize: 36, fontWeight: 700 }}>{g.title}</div>
          </motion.button>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 20, top: 18, display: 'flex', gap: 14, zIndex: 30 }}>
        <RoundButton icon={Icon.home} label="חזרה למפה" color="orange" onClick={() => { narrator.stop(); go('map'); }} />
        <ProfileChip profile={profile} />
      </div>
      <div style={{ position: 'absolute', left: -10, bottom: -16, zIndex: 6 }}><Otti size={260} mood={mood} hat={profile.hat ? `assets/decor/${profile.hat}.webp` : undefined} onClick={() => { sfx('giggle'); playMood('dance', 1600); }} /></div>
      <SpeechBubble x={14} y={420} maxWidth={270} fontSize={26} />
    </div>
  );
}
