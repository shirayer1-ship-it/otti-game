/**
 * "הגן של אותי" – the kindergarten app (its own build and link: VITE_APP=gan).
 * Screens: home (two gardens) → letters map (א–ת, final letters, and world 1 of the reading journey)
 *          → numbers map (1–20 and a closing +/− station) → a station hub → activities.
 * The teacher decides which stations are open (teacher area, behind an adult question).
 */
import { AnimatePresence, motion } from 'framer-motion';
import { ComponentType, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Stage } from '../game/Stage';
import { FxCanvas, fx } from '../animations/fx';
import { installUnlock } from '../audio/engine';
import { loadManifest, narrator, hasClip } from '../audio/narrator';
import { requestMusic } from '../audio/music';
import { sfx } from '../audio/sfx';
import { getState, setState, useProfile, createProfile, updateProfile } from '../progress/store';
import { Otti, OttiMood, useOttiMood } from '../characters/Otti';
import { Ambient } from '../animations/Ambient';
import { AccessCodeModal } from '../access/AccessCodeModal';
import { hasAccess } from '../access/access';
import { MusicToggle, SpeechBubble, Img, Icon, speakLine, say } from '../components/ui';
import { PHRASES, type Line } from '../content/phrases';
import { EngineCtx, EngineEnv } from '../minigames/core';
import { ENGINES, ActIntro, ActDone } from '../scenes/StationScene';
import { FinaleScene } from '../stations/Finales';
import type { ActivityDef, StationDef } from '../stations/stations';
import { LETTER_LESSONS, FINAL_LESSONS, letterActivities, numberActivities, MATH_ACTIVITIES, WORLD1, ganStation } from './content';
import { useGan, isOpen, isFinished, markActivity, setOpen, resetProgress, GanData } from './ganStore';
import { Logo } from '../scenes/Splash';
import { randInt } from '../utils/rng';

export const GL = {
  welcome: 'לְאָן הוֹלְכִים הַיּוֹם?',
  lettersTour: [
    'בָּרוּכִים הַבָּאִים לְגַן הָאוֹתִיּוֹת!',
    'בַּשְּׁבִיל הַזֶּה גָּרוֹת 22 אוֹתִיּוֹת, מֵ-א וְעַד ת. נַכִּיר אוֹתָן אַחַת אַחַת, לְפִי הַסֵּדֶר.',
    'הָאוֹת הַזּוֹהֶרֶת מְחַכָּה לָנוּ. לַחֲצוּ עָלֶיהָ כְּדֵי לְהִתְקַדֵּם בַּשְּׁבִיל!',
    'בָּעִגּוּל גָּרוֹת הָאוֹתִיּוֹת הַסּוֹפִיּוֹת, וּבְסוֹף הַשְּׁבִיל מְחַכֶּה לָנוּ בֵּית הָאוֹתִיּוֹת הַקָּסוּם!',
  ],
  lettersAgain: 'לַחֲצוּ עַל הָאוֹת הַזּוֹהֶרֶת, וְנַמְשִׁיךְ בַּשְּׁבִיל!',
  numbersTour: [
    'בָּרוּכִים הַבָּאִים לְגַן הַמִּסְפָּרִים!',
    'בַּשְּׁבִיל הַזֶּה מְחַכִּים לָנוּ הַמִּסְפָּרִים מֵאַחַת וְעַד עֶשְׂרִים. נַכִּיר כָּל מִסְפָּר וְנִסְפֹּר יַחַד.',
    'הַמִּסְפָּר הַזּוֹהֵר מְחַכֶּה לָנוּ. לַחֲצוּ עָלָיו כְּדֵי לְהִתְקַדֵּם בַּשְּׁבִיל!',
    'וּבְסוֹף הַשְּׁבִיל נְחַבֵּר וּנְחַסֵּר עַד עֶשֶׂר!',
  ],
  numbersAgain: 'לַחֲצוּ עַל הַמִּסְפָּר הַזּוֹהֵר, וְנַמְשִׁיךְ לִסְפֹּר!',
  visitLetter: 'בָּאנוּ לְבַקֵּר אֶת הָאוֹת',
  hubFirst: 'יֵשׁ כָּאן כַּמָּה מִשְׂחָקִים. מַתְחִילִים בַּמִּשְׂחָק הַזּוֹהֵר, וְעַל כָּל מִשְׂחָק מְקַבְּלִים כּוֹכָב!',
  locked: 'זֶה עוֹד סָגוּר. מְבֻגָּר יִפְתַּח אֶת זֶה בְּקָרוֹב!',
  hub: 'בַּחֲרוּ מִשְׂחָק. הַמִּשְׂחָק הַזּוֹהֵר מְחַכֶּה לָכֶם!',
  stationDone: 'כָּל הַכָּבוֹד! סִיַּמְתֶּם אֶת כָּל הַמִּשְׂחָקִים כָּאן!',
  world1: 'בֵּית הָאוֹתִיּוֹת הַקָּסוּם',
  math: 'חִבּוּר וְחִסּוּר',
  finale: 'מְשִׂימַת הַסִּיּוּם',
  actDone: ['כָּל הַכָּבוֹד! סִיַּמְתֶּם אֶת הַמִּשְׂחָק!', 'יֵשׁ! הִצְלַחְתֶּם! קִבַּלְתֶּם כּוֹכָבִים!', 'וָואוּ, אֵיזֶה יֹפִי שֶׁל מִשְׂחָק!'],
  actNext: 'לַחֲצוּ עַל "הַלְאָה", וּמִשְׂחָק חָדָשׁ מְחַכֶּה לָכֶם!',
  medal: 'סִיַּמְתֶּם אֶת כָּל הַמִּשְׂחָקִים בַּתַּחֲנָה, וְקִבַּלְתֶּם מֶדַלְיָה!',
  medalNext: 'לַחֲצוּ עַל הַכַּפְתּוֹר, וְנַמְשִׁיךְ בַּשְּׁבִיל לַתַּחֲנָה הַבָּאָה!',
};

// Praise in the numbers garden: no "you read it" lines; recorded neutral lines + "זיהית" lines.
const NUM_SUCCESS: Line[] = [
  'יש! הצלחנו!', 'וואו! מדהים!', 'בול! בדיוק ככה!', 'הידד! עוד כוכב!', 'נכון מאוד!', 'יופי טופי!', 'כל הכבוד!', 'מושלם!', 'העין שלי מנצנצת משמחה!',
  { m: 'זִיהִיתָ נָכוֹן!', f: 'זִיהִית נָכוֹן!' },
  { m: 'אַתָּה מַכִּיר אֶת הַמִּסְפָּרִים!', f: 'אַתְּ מַכִּירָה אֶת הַמִּסְפָּרִים!' },
  'סָפַרְנוּ בְּדִיּוּק!',
];

// ------------------------------------------------------------------ navigation
type Screen = { s: 'splash' } | { s: 'intro' } | { s: 'home' } | { s: 'letters' } | { s: 'numbers' } | { s: 'station'; key: string } | { s: 'teacher' };
let screen: Screen = { s: 'splash' };
const nls = new Set<() => void>();
export const ganGo = (s: Screen) => { narrator.stop(); screen = s; nls.forEach((l) => l()); };
const useScreen = () => useSyncExternalStore((l) => { nls.add(l); return () => { nls.delete(l); }; }, () => screen);

// ------------------------------------------------------------------ stations
const U = (p: string) => p;
interface GanStationDef { key: string; title: string; kind: 'letter' | 'final' | 'world1' | 'number' | 'math'; label: string; acts: ActivityDef[]; bg: string; garden: 'letters' | 'numbers' }
const WORLD1_FINALE: ActivityDef = { id: 'g-world1-finale', engine: 'choice', title: GL.finale, icon: 'assets/props/chest.webp', intro: WORLD1.finaleIntro, pos: [0, 0] };
export const GAN_STATIONS: GanStationDef[] = [
  ...LETTER_LESSONS.map((l) => ({ key: 'L:' + l.letter, title: l.name, kind: 'letter' as const, label: l.char, acts: letterActivities(l), bg: 'assets/bg/house.webp', garden: 'letters' as const })),
  ...FINAL_LESSONS.map((l) => ({ key: 'F:' + l.letter, title: l.name, kind: 'final' as const, label: l.char, acts: letterActivities(l), bg: 'assets/bg/house.webp', garden: 'letters' as const })),
  { key: 'X:world1', title: GL.world1, kind: 'world1', label: '', acts: [...WORLD1.activities, WORLD1_FINALE], bg: WORLD1.bg, garden: 'letters' },
  ...Array.from({ length: 20 }, (_, i) => ({ key: 'N:' + (i + 1), title: String(i + 1), kind: 'number' as const, label: String(i + 1), acts: numberActivities(i + 1), bg: 'assets/bg/sky.webp', garden: 'numbers' as const })),
  { key: 'X:math', title: GL.math, kind: 'math', label: '', acts: MATH_ACTIVITIES, bg: 'assets/bg/sky.webp', garden: 'numbers' },
];
const stationOf = (key: string) => GAN_STATIONS.find((s) => s.key === key)!;

// ------------------------------------------------------------------ app shell
export function GanApp() {
  const sc = useScreen();
  const profile = useProfile();
  useEffect(() => {
    installUnlock(); loadManifest();
    if (!getState().profiles.length) createProfile('', 'm', 'cust1', '#2ccfc4');
    else if (!getState().activeId) setState((d) => { d.activeId = d.profiles[0].id; });
  }, []);
  const key = sc.s + ('key' in sc ? sc.key : '');
  const backdrop = sc.s === 'home' ? 'assets/bg/intro.webp' : sc.s === 'letters' ? 'assets/bg/map.webp' : sc.s === 'numbers' ? 'assets/bg/sky.webp' : sc.s === 'station' ? stationOf(sc.key).bg : 'assets/bg/intro.webp';
  return (
    <Stage backdrop={backdrop}>
      <AnimatePresence mode="wait">
        <motion.div key={key} className="layer" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.25 } }} transition={{ duration: 0.45 }}>
          {sc.s === 'splash' && <GanSplash />}
          {profile && sc.s === 'intro' && <GanIntro />}
          {profile && sc.s === 'home' && <Home />}
          {profile && sc.s === 'letters' && <LettersMap />}
          {profile && sc.s === 'numbers' && <NumbersMap />}
          {profile && sc.s === 'station' && <GanStationScene def={stationOf(sc.key)} />}
          {sc.s === 'teacher' && <Teacher />}
        </motion.div>
      </AnimatePresence>
      {sc.s !== 'teacher' && sc.s !== 'splash' && <MusicToggle />}
      <FxCanvas />
    </Stage>
  );
}

// ------------------------------------------------------------------ shared bits
function Wood({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <div className="wood title-plaque nq" style={{ padding: '6px 46px', fontSize: 50, whiteSpace: 'nowrap', ...style }}>{children}</div>;
}
function HomeBtn({ onClick, label = 'חזרה' }: { onClick: () => void; label?: string }) {
  return (
    <button aria-label={label} onClick={() => { sfx('tap'); onClick(); }} className="round-btn orange" style={{ position: 'absolute', left: 24, top: 20, zIndex: 30 }}>{Icon.home}</button>
  );
}
function Chip({ done, total }: { done: number; total: number }) {
  return (
    <div className="nq" style={{ position: 'absolute', top: 30, right: 30, zIndex: 20, display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(255,255,255,.92)', border: '4px solid #fff', borderRadius: 999, padding: '6px 22px 6px 14px', boxShadow: '0 6px 0 rgba(91,31,176,.25)', fontSize: 30, fontWeight: 700, color: 'var(--ink)' }}>
      <span style={{ width: 38, height: 38, display: 'block' }}>{Icon.star}</span>{done} מִתּוֹךְ {total}
    </div>
  );
}
function smoothPath(pts: [number, number][]) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  return d;
}
function MapPath({ pts }: { pts: [number, number][] }) {
  const d = useMemo(() => smoothPath(pts), []);
  return (
    <svg className="layer" viewBox="0 0 1600 900" style={{ pointerEvents: 'none' }}>
      <defs><filter id="gps"><feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#3d5a10" floodOpacity=".35" /></filter></defs>
      <path d={d} stroke="#c7a878" strokeWidth="70" fill="none" strokeLinecap="round" filter="url(#gps)" />
      <path d={d} stroke="#f3e5c8" strokeWidth="58" fill="none" strokeLinecap="round" />
      <path d={d} stroke="#fff8ea" strokeWidth="30" fill="none" strokeLinecap="round" strokeDasharray="38 22" opacity=".85" />
      <motion.path d={d} stroke="#ffd23f" strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray="2 26" animate={{ strokeDashoffset: [0, -56] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }} opacity=".9" />
    </svg>
  );
}
const GRAD = {
  purple: ['radial-gradient(circle at 35% 30%, #c79bff, #8a3ffc 55%, #5b1fb0)', '#3e1580'],
  teal: ['radial-gradient(circle at 35% 30%, #8ff7ec, #23c4b8 55%, #0e8a86)', '#0a6462'],
  green: ['radial-gradient(circle at 35% 30%, #a8f596, #3fbf3a 55%, #237a24)', '#1b5e1c'],
  gold: ['radial-gradient(circle at 35% 30%, #fff7c2, #ffd23f 55%, #e09a00)', '#9a6400'],
  gray: ['radial-gradient(circle at 35% 30%, #e6e1ee, #a99fbb 60%, #7a7090)', '#5b5370'],
};
type BadgeState = 'locked' | 'open' | 'next' | 'done';
function Badge({ x, y, label, state, base, size = 104, onClick, ariaLabel, delay = 0 }: { x: number; y: number; label: string; state: BadgeState; base: 'purple' | 'teal'; size?: number; onClick: () => void; ariaLabel: string; delay?: number }) {
  const s = state === 'next' ? size + 26 : size;
  const [bg, sh] = GRAD[state === 'done' ? 'green' : state === 'next' ? 'gold' : state === 'locked' ? 'gray' : base];
  return (
    <motion.button aria-label={ariaLabel} onClick={onClick} className={state === 'next' ? 'pulse-glow nq' : 'nq'}
      initial={{ scale: 0 }} animate={{ scale: 1, y: state === 'next' ? [0, -8, 0] : 0 }} whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
      transition={{ scale: { delay, type: 'spring', stiffness: 260, damping: 15 }, y: { repeat: Infinity, duration: 1.4 } }}
      style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: '50%', background: bg, border: '6px solid #fff', boxShadow: `0 7px 0 ${sh}, 0 14px 18px rgba(0,0,0,.3)`, display: 'grid', placeItems: 'center', fontSize: label.length > 1 ? s * 0.46 : s * 0.6, fontWeight: 700, lineHeight: 1, color: state === 'next' ? '#5a2a00' : '#fff', textShadow: state === 'next' ? 'none' : '0 3px 0 rgba(0,0,0,.28)', padding: 0, cursor: 'pointer' }}>
      {label}
      {state === 'done' && <span style={{ position: 'absolute', top: -12, left: -12, width: 42, height: 42, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%,#8ff07a,#2ea52a)', border: '3px solid #fff', display: 'grid', placeItems: 'center', padding: 8 }}>{Icon.check}</span>}
      {state === 'locked' && <span style={{ position: 'absolute', bottom: -10, left: -10, width: 40, height: 40, borderRadius: '50%', background: '#6b5a8a', border: '3px solid #fff', padding: 8, display: 'grid' }}>{Icon.lock}</span>}
    </motion.button>
  );
}
function stateOf(d: GanData, key: string, nextKey: string | undefined): BadgeState {
  if (!isOpen(d, key)) return 'locked';
  if (isFinished(d, key)) return 'done';
  return key === nextKey ? 'next' : 'open';
}
const nextOpen = (d: GanData, keys: string[]) => keys.find((k) => isOpen(d, k) && !isFinished(d, k));
function enterStation(d: GanData, key: string, playMood?: (m: any, ms?: number) => void) {
  if (!isOpen(d, key)) { sfx('oops'); playMood?.('think', 1500); narrator.say(GL.locked); return; }
  sfx('magic'); ganGo({ s: 'station', key });
}

// ------------------------------------------------------------------ opening (like "מסע הקריאה שלי")
// The first tap ("יוצאים לדרך!") also unlocks sound on tablets, so Otti's voice is heard from the start.
// The whole kindergarten app needs an access code (the same codes as the reading journey; one entered
// there is already remembered here, same site).
function GanSplash() {
  const [ask, setAsk] = useState(false);
  useEffect(() => { fx.burst(800, 300, 'sparkle', 30); }, []);
  const proceed = () => { fx.burst(800, 640, 'success'); setTimeout(() => ganGo({ s: 'intro' }), 350); };
  const start = () => {
    if (ask) return;
    sfx('magic'); requestMusic('intro');
    if (hasAccess()) proceed(); else setAsk(true);
  };
  return (
    <div className="layer" onClick={start} style={{ cursor: 'pointer' }}>
      <Img src="assets/bg/intro.webp" className="bg-img" />
      <Ambient kind="fireflies" count={26} />
      <div className="layer" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 50 }}>
        <Logo />
        <motion.div initial={{ scale: 0, rotate: -6 }} animate={{ scale: 1, rotate: -2 }} transition={{ delay: 1.1, type: 'spring' }} className="wood title-plaque nq" style={{ padding: '10px 46px', fontSize: 46, marginTop: 6 }}>
          הַגַּן שֶׁל אוֹתִי
        </motion.div>
      </div>
      <motion.div initial={{ y: 500 }} animate={{ y: 0 }} transition={{ delay: 0.2, type: 'spring', stiffness: 80, damping: 11 }} style={{ position: 'absolute', left: 560, top: 380 }}>
        <motion.div animate={{ y: [0, -24, 0], rotate: [-2, 3, -2] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}>
          <Img src="assets/otti.webp" style={{ width: 380 }} />
        </motion.div>
      </motion.div>
      <motion.button className="btn3d green nq" initial={{ scale: 0 }} animate={{ scale: [1, 1.08, 1] }} transition={{ delay: 1.6, scale: { repeat: Infinity, duration: 1.4, delay: 1.6 } }}
        style={{ position: 'absolute', left: 1040, top: 660, fontSize: 56, padding: '22px 70px' }} onClick={(e) => { e.stopPropagation(); start(); }}>
        יוֹצְאִים לַדֶּרֶךְ!
      </motion.button>
      <AnimatePresence>
        {ask && (
          <div onClick={(e) => e.stopPropagation()}>
            <AccessCodeModal title="🔒 הַגַּן שֶׁל אוֹתִי" product="הגן של אותי"
              text={<>כדי להיכנס לגן, מקלידים כאן את קוד הגישה.<br />מספיק פעם אחת בכל מכשיר.</>}
              onClose={() => setAsk(false)} onUnlocked={() => { setAsk(false); setTimeout(proceed, 500); }} />
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Otti introduces himself, with the recorded lines of the reading journey's opening
// (audio key = the recorded text; the bubble shows it with niqqud).
const INTRO_LINES: [string, string][] = [
  [PHRASES.introFirst[0] as string, 'הַיי! שָׁלוֹם! קוֹרְאִים לִי אוֹתִי!'],
  [PHRASES.introFirst[1] as string, 'אֲנִי יְצוּר קָטָן עִם עַיִן אַחַת גְּדוֹלָה, וַאֲנִי הֲכִי אוֹהֵב אוֹתִיּוֹת!'],
  [PHRASES.introFirst[2] as string, 'יֵשׁ לִי מַסַּע קְרִיאָה עֲנָק, וַאֲנִי צָרִיךְ חָבֵר לַהַרְפַּתְקָה.'],
];
function GanIntro() {
  const [mood, setMood] = useState<OttiMood>('jump');
  const done = useRef(false);
  const finish = () => { if (done.current) return; done.current = true; narrator.stop(); sfx('pop'); ganGo({ s: 'home' }); };
  useEffect(() => {
    requestMusic('intro');
    let cancelled = false;
    (async () => {
      await new Promise((r) => setTimeout(r, 900));
      if (cancelled) return;
      setMood('wave');
      for (const [audio, caption] of INTRO_LINES) {
        if (cancelled) return;
        await narrator.say(audio, { caption });
        if (!cancelled) setMood('happy');
      }
      if (!cancelled) { await new Promise((r) => setTimeout(r, 600)); if (!cancelled) finish(); }
    })();
    return () => { cancelled = true; narrator.stop(); };
  }, []);
  return (
    <div className="layer">
      <Img src="assets/bg/intro.webp" className="bg-img" />
      <Ambient kind="fireflies" count={22} />
      <motion.div initial={{ y: 600, rotate: -30 }} animate={{ y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 70, damping: 10 }} style={{ position: 'absolute', left: 90, top: 330 }}>
        <Otti size={380} mood={mood} onClick={() => { sfx('giggle'); setMood('laugh'); setTimeout(() => setMood('happy'), 1500); }} />
      </motion.div>
      <SpeechBubble x={360} y={340} maxWidth={700} fontSize={36} />
      <button className="btn3d white nq" style={{ position: 'absolute', right: 40, bottom: 40, fontSize: 28 }} onClick={finish}>דַּלְּגוּ</button>
    </div>
  );
}

// ------------------------------------------------------------------ home
// The first time the home screen opens (right after Otti's intro), Otti explains the two gardens and
// lights up each one while he talks about it. Later visits just ask "where to today?".
const HOME_TOUR: { line: string; focus: 'letters' | 'numbers' | null }[] = [
  { line: 'בַּגַּן שֶׁלִּי יֵשׁ שְׁנֵי גַּנִּים קְסוּמִים!', focus: null },
  { line: 'בְּגַן הָאוֹתִיּוֹת נַכִּיר אֶת כָּל הָאוֹתִיּוֹת מֵ-א עַד ת. נִשְׁמַע אוֹתָן, נִכְתֹּב אוֹתָן בָּאֶצְבַּע וּנְשַׂחֵק בִּצְלִילִים.', focus: 'letters' },
  { line: 'בְּגַן הַמִּסְפָּרִים נִסְפֹּר מִ-1 עַד 20, וּבַסּוֹף גַּם נְחַבֵּר וּנְחַסֵּר!', focus: 'numbers' },
  { line: 'אָז לְאָן יוֹצְאִים לְהַרְפַּתְקָה הַיּוֹם? לַחֲצוּ עַל הַגַּן שֶׁבְּחַרְתֶּם!', focus: null },
];
let toured = false;
/** Says lines one after another. A line with no recording yet stays in the bubble long enough to read. */
async function sayLines(lines: (string | string[])[], cancelled: () => boolean, onLine?: (i: number) => void) {
  for (let i = 0; i < lines.length; i++) {
    if (cancelled()) return;
    onLine?.(i);
    const parts = Array.isArray(lines[i]) ? (lines[i] as string[]) : [lines[i] as string];
    const t0 = Date.now();
    await narrator.say(parts);
    const len = parts.join(' ').length;
    const left = 1200 + len * 45 - (Date.now() - t0);
    if (!cancelled() && left > 0 && !parts.every(hasClip)) await new Promise((r) => setTimeout(r, left));
  }
}
const seenTour = new Set<string>();
/** First visit in this session: the full explanation; later visits: one short reminder. */
function useTour(id: string, first: string[], again: string) {
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      if (seenTour.has(id)) { say(again); return; }
      seenTour.add(id);
      sayLines(first, () => cancelled);
    }, 700);
    return () => { cancelled = true; clearTimeout(t); };
  }, []);
}
function Home() {
  const [mood, playMood] = useOttiMood('wave');
  const [focus, setFocus] = useState<'letters' | 'numbers' | null>(null);
  useEffect(() => {
    requestMusic('intro');
    let cancelled = false;
    const t = setTimeout(async () => {
      if (toured) { say(GL.welcome); return; }
      toured = true;
      await sayLines(HOME_TOUR.map((x) => x.line), () => cancelled, (i) => { setFocus(HOME_TOUR[i].focus); if (HOME_TOUR[i].focus) playMood('point', 2500); });
      if (!cancelled) setFocus(null);
    }, 800);
    return () => { cancelled = true; clearTimeout(t); };
  }, []);
  const Gate = ({ x, img, title, sub, color, to, a, b }: { x: number; img: string; title: string; sub: string; color: 'orange' | 'teal'; to: 'letters' | 'numbers'; a: [string, string]; b: [string, string] }) => (
    <motion.button key={to} aria-label={title} onClick={() => { toured = true; sfx('whoosh'); ganGo({ s: to }); }} whileHover={{ scale: 1.04, y: -6 }} whileTap={{ scale: 0.97 }}
      initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: focus && focus !== to ? 0.45 : 1, scale: focus === to ? 1.08 : 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14, delay: to === 'letters' ? 0.2 : 0.35, opacity: { duration: 0.4 }, scale: { type: 'spring', stiffness: 200, damping: 14 } }}
      style={{ position: 'absolute', left: x, top: 250, width: 520, height: 600, background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
      <motion.div className="pulse-glow" animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 2 + (to === 'letters' ? 0 : 0.4) }}
        style={{ position: 'absolute', left: 60, top: 0, width: 400, height: 320, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
        <Img src={img} style={{ maxWidth: 330, maxHeight: 300, objectFit: 'contain' }} />
      </motion.div>
      <span className="nq" style={{ position: 'absolute', left: 40, top: 50, fontSize: 72, fontWeight: 700, color: a[1], WebkitTextStroke: '4px #fff', paintOrder: 'stroke fill', transform: 'rotate(-12deg)' } as any}>{a[0]}</span>
      <span className="nq" style={{ position: 'absolute', right: 40, top: 30, fontSize: 64, fontWeight: 700, color: b[1], WebkitTextStroke: '4px #fff', paintOrder: 'stroke fill', transform: 'rotate(10deg)' } as any}>{b[0]}</span>
      <div className="stone-plate" style={{ position: 'absolute', left: 20, top: 300, width: 480, height: 150, display: 'grid', placeItems: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="nq" style={{ fontSize: 58, fontWeight: 700, color: 'var(--ink)', lineHeight: 1.1 }}>{title}</div>
          <div className="nq" style={{ fontSize: 28, fontWeight: 600, color: '#7a5a2a' }}>{sub}</div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 480, display: 'flex', justifyContent: 'center' }}><span className={`btn3d ${color} nq`} style={{ fontSize: 40 }}>נִכְנָסִים!</span></div>
    </motion.button>
  );
  return (
    <div className="layer" style={{ overflow: 'hidden' }}>
      <Img src="assets/bg/intro.webp" className="bg-img" />
      <div className="layer" style={{ background: 'radial-gradient(ellipse at 50% 60%, rgba(30,10,60,0) 40%, rgba(30,10,60,.45) 100%)' }} />
      <div style={{ position: 'absolute', top: 22, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, zIndex: 5 }}>
        <Logo size={0.6} />
        <Wood style={{ fontSize: 40, transform: 'rotate(-2deg)' }}>הַגַּן שֶׁל אוֹתִי</Wood>
      </div>
      {Gate({ x: 930, img: 'assets/map/m1.webp', title: 'גַּן הָאוֹתִיּוֹת', sub: 'מֵ-א עַד ת', color: 'orange', to: 'letters', a: ['א', '#8a3ffc'], b: ['ב', '#ff5d9e'] })}
      {Gate({ x: 150, img: 'assets/decor/d_balloons.webp', title: 'גַּן הַמִּסְפָּרִים', sub: 'מִ-1 עַד 20', color: 'teal', to: 'numbers', a: ['1', '#2ccfc4'], b: ['2', '#ff9f1c'] })}
      <motion.div initial={{ y: 400 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 80, damping: 12, delay: 0.3 }} style={{ position: 'absolute', left: 650, top: 470 }}>
        <Otti size={300} mood={mood} onClick={() => { sfx('giggle'); playMood('laugh', 1500); speakLine(PHRASES.tickle); }} />
      </motion.div>
      <SpeechBubble x={560} y={330} maxWidth={480} fontSize={28} />
      <button aria-label="אזור המבוגרים" onClick={() => ganGo({ s: 'teacher' })} className="round-btn small" style={{ position: 'absolute', right: 22, bottom: 20, zIndex: 20, opacity: 0.85 }}>{Icon.gear}</button>
      <div className="nq" style={{ position: 'absolute', right: 104, bottom: 38, fontSize: 20, fontWeight: 700, color: '#fff', textShadow: '0 2px 3px rgba(0,0,0,.6)' }}>אֵזוֹר הַמְּבֻגָּרִים</div>
    </div>
  );
}

// ------------------------------------------------------------------ letters map
const LPTS: [number, number][] = [
  ...Array.from({ length: 8 }, (_, i) => [1420 - i * 140, 270] as [number, number]),
  ...Array.from({ length: 7 }, (_, i) => [440 + i * 148, 500] as [number, number]),
  ...Array.from({ length: 7 }, (_, i) => [1328 - i * 148, 730] as [number, number]),
];
const W1 = { x: 250, y: 770 };
function LettersMap() {
  const d = useGan();
  const [mood, playMood] = useOttiMood('idle');
  const keys = [...LETTER_LESSONS.map((l) => 'L:' + l.letter)];
  const allKeys = [...keys, ...FINAL_LESSONS.map((l) => 'F:' + l.letter), 'X:world1'];
  const next = nextOpen(d, allKeys);
  useEffect(() => { requestMusic('map'); }, []);
  useTour('letters', GL.lettersTour, GL.lettersAgain);
  const pathPts: [number, number][] = [[1530, 190], ...LPTS.slice(0, 8), [300, 385], ...LPTS.slice(8, 15), [1470, 615], ...LPTS.slice(15), [W1.x + 40, W1.y - 30]];
  const cx = 170, cy = 440;
  const w1State = stateOf(d, 'X:world1', next);
  return (
    <div className="layer" style={{ overflow: 'hidden' }}>
      <Img src="assets/bg/map.webp" className="bg-img" />
      <MapPath pts={pathPts} />
      <HomeBtn onClick={() => ganGo({ s: 'home' })} />
      <div style={{ position: 'absolute', top: 18, left: 0, right: 0, display: 'flex', justifyContent: 'center', zIndex: 10 }}><Wood style={{ transform: 'rotate(-1.5deg)' }}>גַּן הָאוֹתִיּוֹת</Wood></div>
      <Chip done={allKeys.filter((k) => isFinished(d, k)).length} total={allKeys.length} />
      {LETTER_LESSONS.map((l, i) => (
        <Badge key={l.letter} x={LPTS[i][0]} y={LPTS[i][1]} label={l.char} ariaLabel={l.name} state={stateOf(d, 'L:' + l.letter, next)} base="purple" delay={i * 0.02} onClick={() => enterStation(d, 'L:' + l.letter, playMood)} />
      ))}
      {/* final letters island */}
      <div className="stone-plate" style={{ position: 'absolute', left: cx - 150, top: cy - 150, width: 300, height: 300, borderRadius: '50%' }} />
      <div className="nq" style={{ position: 'absolute', left: cx - 62, top: cy - 44, width: 124, textAlign: 'center', fontSize: 30, fontWeight: 700, color: '#0d6f6a', lineHeight: 1.15 }}>סוֹף<br />מִלָּה</div>
      {FINAL_LESSONS.map((l, k) => {
        const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
        return <Badge key={l.letter} x={Math.round(cx + 100 * Math.cos(a))} y={Math.round(cy + 100 * Math.sin(a))} size={80} label={l.char} ariaLabel={l.name} state={stateOf(d, 'F:' + l.letter, next)} base="teal" onClick={() => enterStation(d, 'F:' + l.letter, playMood)} />;
      })}
      <Wood style={{ position: 'absolute', left: cx - 130, top: cy - 232, width: 260, textAlign: 'center', padding: '6px 0', fontSize: 28, transform: 'rotate(-3deg)' }}>אוֹתִיּוֹת סוֹפִיּוֹת</Wood>
      {/* the shared station: world 1 of the reading journey */}
      <motion.button aria-label={GL.world1} onClick={() => enterStation(d, 'X:world1', playMood)} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
        style={{ position: 'absolute', left: W1.x - 130, top: W1.y - 190, width: 260, height: 240, background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
        <motion.div className={w1State === 'next' ? 'pulse-glow' : ''} animate={w1State === 'next' ? { y: [0, -10, 0] } : {}} transition={{ repeat: Infinity, duration: 1.4 }}
          style={{ position: 'absolute', left: 40, top: 0, width: 180, height: 150, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', filter: w1State === 'locked' ? 'grayscale(.85) brightness(.85)' : undefined }}>
          <Img src="assets/map/m1.webp" style={{ maxWidth: 170, maxHeight: 150, objectFit: 'contain', filter: 'drop-shadow(0 8px 6px rgba(0,0,0,.3))' }} />
        </motion.div>
        <div className="stone-plate" style={{ position: 'absolute', left: 10, top: 140, width: 240, height: 86, display: 'grid', placeItems: 'center', padding: '0 16px' }}>
          <div className="nq" style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink)', lineHeight: 1.15, textAlign: 'center' }}>{GL.world1}</div>
        </div>
        {w1State === 'locked' && <div style={{ position: 'absolute', right: 14, top: 120, width: 48, height: 48, borderRadius: '50%', background: '#6b5a8a', border: '4px solid #fff', padding: 9, display: 'grid' }}>{Icon.lock}</div>}
        {w1State === 'done' && <div style={{ position: 'absolute', right: 14, top: 120, width: 52, height: 52, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%,#8ff07a,#2ea52a)', border: '4px solid #fff', padding: 9, display: 'grid' }}>{Icon.check}</div>}
      </motion.button>
      <div style={{ position: 'absolute', right: 0, bottom: -12, zIndex: 12 }}><Otti size={190} mood={mood} onClick={() => { sfx('giggle'); playMood('laugh', 1200); }} /></div>
      <SpeechBubble x={600} y={445} maxWidth={440} fontSize={26} />
    </div>
  );
}

// ------------------------------------------------------------------ numbers map
const NPTS: [number, number][] = [
  ...Array.from({ length: 10 }, (_, i) => [1420 - i * 122, 320] as [number, number]),
  ...Array.from({ length: 10 }, (_, i) => [322 + i * 122, 600] as [number, number]),
];
const MATH = { x: 1450, y: 835 };
function NumbersMap() {
  const d = useGan();
  const [mood, playMood] = useOttiMood('idle');
  const keys = [...Array.from({ length: 20 }, (_, i) => 'N:' + (i + 1)), 'X:math'];
  const next = nextOpen(d, keys);
  useEffect(() => { requestMusic('map'); }, []);
  useTour('numbers', GL.numbersTour, GL.numbersAgain);
  const pathPts: [number, number][] = [[1530, 240], ...NPTS.slice(0, 10), [200, 460], ...NPTS.slice(10), [1520, 690], [MATH.x, MATH.y - 40]];
  const mState = stateOf(d, 'X:math', next);
  return (
    <div className="layer" style={{ overflow: 'hidden' }}>
      <Img src="assets/bg/sky.webp" className="bg-img" />
      <MapPath pts={pathPts} />
      <HomeBtn onClick={() => ganGo({ s: 'home' })} />
      <div style={{ position: 'absolute', top: 18, left: 0, right: 0, display: 'flex', justifyContent: 'center', zIndex: 10 }}><Wood style={{ transform: 'rotate(-1.5deg)' }}>גַּן הַמִּסְפָּרִים</Wood></div>
      <Chip done={keys.filter((k) => isFinished(d, k)).length} total={keys.length} />
      {NPTS.map(([x, y], i) => {
        const n = i + 1;
        return (
          <div key={n}>
            <Badge x={x} y={y} label={String(n)} ariaLabel={String(n)} state={stateOf(d, 'N:' + n, next)} base="teal" size={100} delay={i * 0.02} onClick={() => enterStation(d, 'N:' + n, playMood)} />
            {n <= 10 && (
              <div aria-hidden style={{ position: 'absolute', left: x - 44, top: y + 70, width: 88, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 4, direction: 'ltr', background: 'rgba(255,255,255,.88)', borderRadius: 12, padding: 5, pointerEvents: 'none' }}>
                {Array.from({ length: n }, (_, k) => <span key={k} style={{ width: 12, height: 12, borderRadius: '50%', background: '#ff5d9e', border: '2px solid #fff' }} />)}
              </div>
            )}
          </div>
        );
      })}
      <motion.button aria-label={GL.math} onClick={() => enterStation(d, 'X:math', playMood)} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
        style={{ position: 'absolute', left: MATH.x - 130, top: MATH.y - 175, width: 260, height: 230, background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
        <motion.div className={mState === 'next' ? 'pulse-glow' : ''} animate={mState === 'next' ? { y: [0, -10, 0] } : {}} transition={{ repeat: Infinity, duration: 1.4 }}
          style={{ position: 'absolute', left: 60, top: 0, width: 140, height: 130, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', filter: mState === 'locked' ? 'grayscale(.85) brightness(.85)' : undefined }}>
          <Img src="assets/props/trophy.webp" style={{ maxWidth: 130, maxHeight: 130, objectFit: 'contain' }} />
        </motion.div>
        <div className="stone-plate" style={{ position: 'absolute', left: 20, top: 128, width: 220, height: 80, display: 'grid', placeItems: 'center' }}>
          <div className="nq" style={{ fontSize: 26, fontWeight: 700, color: 'var(--ink)', lineHeight: 1.1, textAlign: 'center' }}>{GL.math}<br /><span style={{ fontSize: 22, direction: 'ltr', display: 'inline-block' }}>+ −</span></div>
        </div>
        {mState === 'locked' && <div style={{ position: 'absolute', right: 20, top: 110, width: 48, height: 48, borderRadius: '50%', background: '#6b5a8a', border: '4px solid #fff', padding: 9, display: 'grid' }}>{Icon.lock}</div>}
        {mState === 'done' && <div style={{ position: 'absolute', right: 20, top: 110, width: 52, height: 52, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%,#8ff07a,#2ea52a)', border: '4px solid #fff', padding: 9, display: 'grid' }}>{Icon.check}</div>}
      </motion.button>
      <div style={{ position: 'absolute', left: -6, bottom: -12, zIndex: 12 }}><Otti size={200} mood={mood} onClick={() => { sfx('giggle'); playMood('laugh', 1200); }} /></div>
      <SpeechBubble x={190} y={790} maxWidth={560} fontSize={26} />
    </div>
  );
}

// ------------------------------------------------------------------ station (hub + activities)
type Phase = 'hub' | 'actintro' | 'activity' | 'actdone' | 'finale' | 'celebrate';
function spotPositions(n: number): [number, number][] {
  const left = 340, right = 1360;
  const row = (k: number, y: number, wave: boolean): [number, number][] => Array.from({ length: k }, (_, i) => [k === 1 ? 850 : right - (i * (right - left)) / (k - 1), wave ? (i % 2 ? y + 170 : y) : y]);
  if (n <= 5) return row(n, 360, true);
  const top = Math.ceil(n / 2);
  return [...row(top, 330, false), ...row(n - top, 600, false).reverse()];
}
function GanStationScene({ def }: { def: GanStationDef }) {
  const d = useGan();
  const profile = useProfile()!;
  const [phase, setPhase] = useState<Phase>('hub');
  const [act, setAct] = useState<ActivityDef | null>(null);
  const [stars, setStars] = useState(1);
  const [runKey, setRunKey] = useState(0);
  const [mood, playMood] = useOttiMood('idle');
  const isWorld1 = def.kind === 'world1';
  const ganDef = useMemo(() => ganStation(def.title, def.bg), []);
  const station: StationDef = isWorld1 ? WORLD1 : ganDef;
  const done = d.done[def.key] ?? [];
  const nextIdx = def.acts.findIndex((a) => !done.includes(a.id));
  const allIds = def.acts.map((a) => a.id);
  useEffect(() => { requestMusic(isWorld1 ? 'letters' : def.garden === 'numbers' ? 'space' : 'letters'); }, []);
  useEffect(() => {
    if (phase !== 'hub') return;
    let cancelled = false;
    const t = setTimeout(() => {
      if (done.length > 0) { say(nextIdx >= 0 ? GL.hub : GL.stationDone); return; }
      const lines: (string | string[])[] = def.kind === 'letter' || def.kind === 'final' ? [[GL.visitLetter, def.title]] : [];
      sayLines([...lines, GL.hubFirst], () => cancelled);
    }, 600);
    return () => { cancelled = true; clearTimeout(t); };
  }, [phase]);
  const record = (id: string) => {
    if (markActivity(def.key, id, allIds)) { setPhase('celebrate'); return true; }
    return false;
  };
  const start = (a: ActivityDef) => {
    narrator.stop(); sfx('magic'); setAct(a);
    setPhase(a.id === WORLD1_FINALE.id ? 'finale' : 'actintro');
  };
  const env: EngineEnv | null = useMemo(() => act && ({
    act, station, otti: playMood, success: def.garden === 'numbers' ? NUM_SUCCESS : undefined,
    finish: ({ rounds, firstTry }) => {
      const ratio = rounds ? firstTry / rounds : 1;
      setStars(ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1);
      setTimeout(() => { if (!record(act.id)) setPhase('actdone'); }, 900);
    },
  }), [act, runKey]);
  const Engine: ComponentType | null = act ? ENGINES[act.engine] : null;
  const back = () => { narrator.stop(); ganGo({ s: def.garden }); };
  const pos = spotPositions(def.acts.length);
  const bigLabel = def.kind === 'letter' || def.kind === 'final' || def.kind === 'number' ? def.label : '';
  return (
    <div className="layer" style={{ overflow: 'hidden' }}>
      <Img src={def.bg} className="bg-img" />
      {phase === 'activity' && <div className="layer" style={{ background: 'radial-gradient(ellipse at 50% 55%, rgba(255,255,255,.12), rgba(30,10,60,.28))' }} />}
      <AnimatePresence mode="wait">
        {phase === 'hub' && (
          <motion.div key="hub" className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div style={{ position: 'absolute', top: 16, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 20, zIndex: 4 }}>
              <Wood style={{ transform: 'rotate(-1.5deg)' }}>{bigLabel ? <span style={{ fontSize: 64 }}>{bigLabel}</span> : null} {def.kind === 'number' ? '' : def.title}</Wood>
            </div>
            <svg className="layer" viewBox="0 0 1600 900" style={{ pointerEvents: 'none' }}>
              <polyline points={pos.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="rgba(255,255,255,.75)" strokeWidth="14" strokeDasharray="2 30" strokeLinecap="round" />
            </svg>
            {def.acts.map((a, i) => {
              const isDone = done.includes(a.id), isNext = i === nextIdx;
              const [x, y] = pos[i];
              return (
                <motion.button key={a.id} aria-label={a.title} onClick={() => start(a)}
                  initial={{ scale: 0, y: 60 }} animate={{ scale: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.07, type: 'spring', stiffness: 220, damping: 14 }} whileHover={{ scale: 1.08, y: -6 }} whileTap={{ scale: 0.94 }}
                  style={{ position: 'absolute', left: x - 110, top: y - 130, width: 220, height: 260, background: 'none', border: 'none', padding: 0, cursor: 'pointer', zIndex: 3 }}>
                  <div className={isNext ? 'pulse-glow' : ''} style={{ position: 'absolute', left: 20, top: 10, width: 180, height: 180, borderRadius: '50%', background: a.challenge || a.id === WORLD1_FINALE.id ? 'radial-gradient(circle at 35% 30%, #fff3b0, #ffb020 70%, #c96f00)' : 'radial-gradient(circle at 35% 30%, #ffffff, #e6d8ff 60%, #b593ff)', border: '6px solid #fff', boxShadow: '0 10px 0 rgba(60,20,120,.35), 0 18px 24px rgba(0,0,0,.3)', display: 'grid', placeItems: 'center' }}>
                    <motion.img src={a.icon} alt="" animate={isNext ? { y: [0, -10, 0], rotate: [-4, 4, -4] } : {}} transition={{ repeat: Infinity, duration: 1.6 }} style={{ width: 130, height: 130, objectFit: 'contain', pointerEvents: 'none' }} />
                  </div>
                  {isDone && <div style={{ position: 'absolute', left: 50, top: -14, display: 'flex' }}>{[0, 1, 2].map((k) => <div key={k} style={{ width: 40, height: 40 }}>{Icon.star}</div>)}</div>}
                  <div className="nq" style={{ position: 'absolute', left: -10, right: -10, top: 186, padding: '4px 10px', borderRadius: 18, background: 'rgba(255,255,255,.94)', border: `4px solid ${a.challenge ? '#ff9f1c' : '#8a3ffc'}`, color: 'var(--ink)', fontSize: 24, fontWeight: 700, lineHeight: 1.2 }}>{a.title}</div>
                </motion.button>
              );
            })}
            <div style={{ position: 'absolute', left: -6, bottom: -16, zIndex: 6 }}><Otti size={230} mood={mood} hat={profile.hat ? `assets/decor/${profile.hat}.webp` : undefined} onClick={() => { sfx('giggle'); playMood('laugh', 1200); speakLine(PHRASES.tickle); }} /></div>
            <SpeechBubble x={220} y={880} maxWidth={620} fontSize={28} />
          </motion.div>
        )}
        {phase === 'actintro' && act && <ActIntro key="ai" act={act} def={station} onGo={() => setPhase('activity')} />}
        {phase === 'activity' && act && Engine && env && (
          <motion.div key={'act' + runKey + act.id} className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <EngineCtx.Provider value={env}><Engine /></EngineCtx.Provider>
          </motion.div>
        )}
        {phase === 'finale' && (
          <motion.div key="fin" className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <FinaleScene station={WORLD1} onDone={() => { if (!record(WORLD1_FINALE.id)) { setAct(null); setPhase('hub'); } }} />
          </motion.div>
        )}
        {phase === 'actdone' && <ActDone key="ad" stars={stars} lines={[GL.actDone[Math.floor(Math.random() * GL.actDone.length)], GL.actNext]} onNext={() => { setAct(null); setPhase('hub'); }} onAgain={() => { setRunKey((k) => k + 1); setPhase('activity'); }} />}
        {phase === 'celebrate' && <Celebrate key="cel" label={bigLabel || def.title} onDone={back} />}
      </AnimatePresence>
      {phase === 'activity' && act && !['jump', 'maze', 'command', 'story'].includes(act.engine) && (
        <div style={{ position: 'absolute', left: -6, bottom: -16, zIndex: 15 }}><Otti size={230} mood={mood} onClick={() => { sfx('giggle'); playMood('laugh', 1200); }} /></div>
      )}
      {phase === 'activity' && <SpeechBubble x={14} y={668} maxWidth={250} fontSize={23} />}
      {phase === 'actdone' && <div style={{ position: 'absolute', inset: 0, zIndex: 45, pointerEvents: 'none' }}><SpeechBubble x={300} y={880} maxWidth={560} fontSize={28} /></div>}
      {phase === 'celebrate' && <div style={{ position: 'absolute', inset: 0, zIndex: 45, pointerEvents: 'none' }}><SpeechBubble x={1570} y={780} side="right" maxWidth={440} fontSize={28} /></div>}
      {phase !== 'celebrate' && (
        <div style={{ position: 'absolute', left: 20, top: 18, zIndex: 30 }}>
          <button aria-label={phase === 'hub' ? 'חזרה למפה' : 'חזרה לתחנה'} className="round-btn orange small" onClick={() => { narrator.stop(); if (phase === 'hub') back(); else { setAct(null); setPhase('hub'); } }}>{phase === 'hub' ? Icon.home : Icon.back}</button>
        </div>
      )}
    </div>
  );
}

function Celebrate({ label, onDone }: { label: string; onDone: () => void }) {
  useEffect(() => { sfx('bigSuccess'); fx.fireworks(6); fx.confettiRain(3); let c = false; sayLines([GL.medal, GL.medalNext], () => c); return () => { c = true; }; }, []);
  return (
    <motion.div className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ background: 'radial-gradient(circle at 50% 40%, rgba(255,230,140,.5), rgba(40,10,80,.8))', zIndex: 40 }}>
      <div className="spin-slow" style={{ position: 'absolute', left: 500, top: 0, width: 600, height: 600, borderRadius: '50%', background: 'conic-gradient(from 0deg, rgba(255,230,120,0), rgba(255,230,120,.5), rgba(255,230,120,0), rgba(255,230,120,.5), rgba(255,230,120,0), rgba(255,230,120,.5), rgba(255,230,120,0))' }} />
      <motion.img src="assets/props/medal.webp" alt="" initial={{ y: -600, rotate: -30 }} animate={{ y: 0, rotate: [0, -8, 8, 0] }} transition={{ type: 'spring', stiffness: 80, damping: 10 }} style={{ position: 'absolute', left: 670, top: 40, width: 260, filter: 'drop-shadow(0 0 40px rgba(255,220,100,.9))' }} />
      <div className="outline-text nq" style={{ position: 'absolute', top: 440, left: 0, right: 0, textAlign: 'center', fontSize: 80, fontWeight: 700 }}>{label}</div>
      <div className="outline-text nq" style={{ position: 'absolute', top: 560, left: 0, right: 0, textAlign: 'center', fontSize: 48, fontWeight: 700 }}>כָּל הַכָּבוֹד!</div>
      <motion.button initial={{ scale: 0 }} animate={{ scale: [1, 1.08, 1] }} transition={{ delay: 1.6, scale: { delay: 1.6, repeat: Infinity, duration: 1.4 } }} className="btn3d green nq pulse-glow" style={{ position: 'absolute', bottom: 60, left: '50%', translate: '-50% 0', fontSize: 40 }} onClick={() => { narrator.stop(); onDone(); }}>מַמְשִׁיכִים בַּשְּׁבִיל!</motion.button>
      <div style={{ position: 'absolute', left: 40, bottom: -10 }}><Otti size={300} mood="dance" /></div>
    </motion.div>
  );
}

// ------------------------------------------------------------------ teacher area
function Teacher() {
  const [ok, setOk] = useState(false);
  return ok ? <TeacherPanel /> : <TeacherGate onPass={() => setOk(true)} />;
}
function TeacherGate({ onPass }: { onPass: () => void }) {
  const q = useMemo(() => { const a = randInt(4, 9), b = randInt(4, 9); const ans = a * b; return { a, b, ans, opts: [...new Set([ans, ans + randInt(1, 4), ans - randInt(1, 4), ans + 10])].sort(() => Math.random() - 0.5) }; }, []);
  const [err, setErr] = useState(false);
  return (
    <div className="layer parents" style={{ background: 'linear-gradient(160deg,#2a1752,#4b2a8a)', display: 'grid', placeItems: 'center', color: '#fff' }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: 48, margin: 0 }}>אזור המבוגרים</h1>
        <p style={{ fontSize: 26, opacity: 0.9 }}>כדי להיכנס, פתרו את התרגיל:</p>
        <div style={{ fontSize: 80, fontWeight: 700, direction: 'ltr', margin: 20 }}>{q.a} × {q.b} = ?</div>
        <div style={{ display: 'flex', gap: 20, justifyContent: 'center' }}>
          {q.opts.map((o) => <button key={o} className="btn3d white" style={{ fontSize: 40, minWidth: 140 }} onClick={() => (o === q.ans ? onPass() : setErr(true))}>{o}</button>)}
        </div>
        {err && <p style={{ fontSize: 24, color: '#ffc7c7' }}>לא נכון. נסו שוב.</p>}
        <button className="btn3d orange" style={{ marginTop: 40, fontSize: 28 }} onClick={() => ganGo({ s: 'home' })}>חזרה לגן</button>
      </div>
    </div>
  );
}
function TeacherPanel() {
  const d = useGan();
  const profile = useProfile();
  const [sure, setSure] = useState(false);
  const section = (title: string, items: { key: string; label: string; name: string }[], wide = false) => {
    const keys = items.map((i) => i.key);
    const allOpen = keys.every((k) => isOpen(d, k));
    return (
      <section style={{ background: '#fff', borderRadius: 24, padding: '16px 22px', boxShadow: '0 4px 0 rgba(91,31,176,.15)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
          <h2 style={{ margin: 0, fontSize: 28, color: '#3a2363' }}>{title}</h2>
          <span style={{ fontSize: 18, color: '#6b5a8a' }}>{keys.filter((k) => isOpen(d, k)).length} פתוחים · {keys.filter((k) => isFinished(d, k)).length} הושלמו</span>
          <div style={{ flex: 1 }} />
          <button onClick={() => setOpen(keys, !allOpen)} style={{ fontSize: 18, padding: '8px 16px', borderRadius: 12, border: '2px solid #8a3ffc', background: allOpen ? '#fff' : '#8a3ffc', color: allOpen ? '#8a3ffc' : '#fff', fontWeight: 700, cursor: 'pointer' }}>{allOpen ? 'סגירת הכל' : 'פתיחת הכל'}</button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {items.map((it) => {
            const open = isOpen(d, it.key), fin = isFinished(d, it.key);
            return (
              <button key={it.key} aria-pressed={open} aria-label={`${it.name}: ${open ? 'פתוח' : 'סגור'}`} onClick={() => setOpen([it.key], !open)}
                style={{ position: 'relative', minWidth: wide ? 220 : 72, height: 72, padding: '0 14px', borderRadius: 18, border: `4px solid ${open ? '#2ea52a' : '#cfc6dd'}`, background: open ? '#eaffe6' : '#f3f0f7', color: open ? '#1b5e1c' : '#8a8099', fontSize: wide ? 22 : 36, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                {it.label}
                {fin && <span style={{ position: 'absolute', top: -10, left: -10, width: 28, height: 28, borderRadius: '50%', background: '#ffd23f', border: '2px solid #fff', fontSize: 16, display: 'grid', placeItems: 'center' }}>★</span>}
              </button>
            );
          })}
        </div>
      </section>
    );
  };
  return (
    <div className="layer parents" style={{ background: '#f6f3fb', display: 'flex', flexDirection: 'column' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '14px 30px', background: 'linear-gradient(90deg,#5b1fb0,#8a3ffc)', color: '#fff' }}>
        <h1 style={{ margin: 0, fontSize: 36 }}>אזור המבוגרים</h1>
        <span style={{ fontSize: 20, opacity: 0.9 }}>לחיצה על אות או מספר פותחת או סוגרת אותם לילדים. ירוק = פתוח, ★ = הושלם.</span>
        <div style={{ flex: 1 }} />
        <button className="btn3d orange" style={{ fontSize: 24, padding: '8px 24px' }} onClick={() => ganGo({ s: 'home' })}>חזרה לגן</button>
      </header>
      <main className="scroll-y" style={{ flex: 1, padding: '16px 30px 40px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {section('גן האותיות: א–ת', LETTER_LESSONS.map((l) => ({ key: 'L:' + l.letter, label: l.char, name: l.name })))}
        {section('אותיות סופיות', FINAL_LESSONS.map((l) => ({ key: 'F:' + l.letter, label: l.char, name: l.name })))}
        {section('תחנת סיום: בית האותיות הקסום (העולם הראשון של "מסע הקריאה שלי")', [{ key: 'X:world1', label: 'בית האותיות הקסום', name: 'בית האותיות הקסום' }], true)}
        {section('גן המספרים: 1–20', Array.from({ length: 20 }, (_, i) => ({ key: 'N:' + (i + 1), label: String(i + 1), name: String(i + 1) })))}
        {section('תחנת סיום: חיבור וחיסור עד 10', [{ key: 'X:math', label: 'חיבור וחיסור', name: 'חיבור וחיסור' }], true)}
        <section style={{ background: '#fff', borderRadius: 24, padding: '16px 22px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, fontSize: 26, color: '#3a2363' }}>אותי פונה לילד בלשון</h2>
          {(['m', 'f'] as const).map((g) => (
            <button key={g} onClick={() => updateProfile((p) => { p.gender = g; })} style={{ fontSize: 22, padding: '8px 22px', borderRadius: 14, border: '3px solid #8a3ffc', background: profile?.gender === g ? '#8a3ffc' : '#fff', color: profile?.gender === g ? '#fff' : '#8a3ffc', fontWeight: 700, cursor: 'pointer' }}>{g === 'm' ? 'זכר' : 'נקבה'}</button>
          ))}
          <div style={{ flex: 1 }} />
          {!sure ? <button onClick={() => setSure(true)} style={{ fontSize: 20, padding: '8px 18px', borderRadius: 12, border: '2px solid #c0392b', background: '#fff', color: '#c0392b', fontWeight: 700, cursor: 'pointer' }}>איפוס ההתקדמות במכשיר הזה</button>
            : <span style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 20 }}>בטוח? הכוכבים וההשלמות יימחקו (האותיות הפתוחות יישארו).
              <button onClick={() => { resetProgress(); setSure(false); }} style={{ fontSize: 20, padding: '8px 16px', borderRadius: 12, border: 'none', background: '#c0392b', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>כן, לאפס</button>
              <button onClick={() => setSure(false)} style={{ fontSize: 20, padding: '8px 16px', borderRadius: 12, border: '2px solid #999', background: '#fff', cursor: 'pointer' }}>ביטול</button></span>}
        </section>
      </main>
    </div>
  );
}

void U; void getState;

// Dev-only hook for automated UI tests.
if ((import.meta as any).env?.DEV && typeof window !== 'undefined') {
  import('./ganStore').then((g) => { (window as any).__gan = { go: ganGo, ...g, stations: GAN_STATIONS }; });
}
