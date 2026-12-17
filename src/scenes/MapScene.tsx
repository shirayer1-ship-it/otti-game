import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { go } from '../game/nav';
import { useProfile, updateProfile, getState } from '../progress/store';
import { STATIONS, stationByN } from '../stations/stations';
import { Ambient, Butterfly } from '../animations/Ambient';
import { Otti, useOttiMood } from '../characters/Otti';
import { avatarImg, Icon, Img, ProfileChip, RoundButton, speakLine, say, SpeechBubble } from '../components/ui';
import { PHRASES } from '../content/phrases';
import { UI, startHereLine } from '../content/uiLines';
import { sfx } from '../audio/sfx';
import { requestMusic } from '../audio/music';
import { narrator } from '../audio/narrator';
import { fx } from '../animations/fx';
import { chestsAvailable, openChest, ItemDef } from '../progress/rewards';
import { Logo } from './Splash';
import { stationNeedsCode } from '../access/access';
import { AccessCodeModal } from '../access/AccessCodeModal';

export const MAP_POS: [number, number][] = [
  [330, 318], [660, 296], [985, 316], [1318, 352], [1140, 530], [805, 528], [470, 524], [540, 745], [880, 758], [1190, 768],
];
let greetedThisSession = false;
export let justUnlocked: number | null = null;
export const setJustUnlocked = (n: number | null) => { justUnlocked = n; };

/** Smooth path through points (Catmull-Rom → cubic Bézier). */
function smoothPath(pts: [number, number][]) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

export function MapScene() {
  const profile = useProfile()!;
  const [mood, playMood] = useOttiMood('idle');
  const cam = useAnimationControls();
  const [walking, setWalking] = useState<number | null>(null);
  const [chestItem, setChestItem] = useState<ItemDef | null | undefined>(undefined);
  const [askCode, setAskCode] = useState<number | null>(null);
  const busy = useRef(false);

  const current = useMemo(() => {
    // the furthest open station (a parent may have opened several at once when creating the profile)
    const firstOpen = [...STATIONS].reverse().find((s) => profile.stations[s.n].unlocked && !profile.stations[s.n].completed);
    return firstOpen?.n ?? 10;
  }, [profile]);
  const [avatarAt, setAvatarAt] = useState<number>(profile.lastLocation?.station ?? current);
  const path = useMemo(() => smoothPath([[150, 330], ...MAP_POS]), []);
  const chests = chestsAvailable(profile);

  useEffect(() => {
    requestMusic('map');
    const t = setTimeout(async () => {
      if (justUnlocked) {
        const n = justUnlocked; justUnlocked = null;
        const [x, y] = MAP_POS[n - 1];
        fx.burst(x, y - 60, 'success'); sfx('chest'); playMood('excited', 2500);
        await speakLine(PHRASES.newStationOpen);
        return;
      }
      const noProgress = profile.totalStars === 0 && STATIONS.every((s) => profile.stations[s.n].done.length === 0);
      if (noProgress && current > 1) {
        // the parent chose a later starting station: point there, and mention the open earlier stations
        playMood('wave', 2500);
        await say(UI.welcomeMap); await say(startHereLine(stationByN(current).world)); await say(UI.earlierOpen);
      } else if (noProgress) {
        playMood('wave', 2500);
        await say(UI.welcomeMap); await say(UI.firstStation);
      } else if (!greetedThisSession) {
        greetedThisSession = true; playMood('wave', 2000);
        await speakLine(PHRASES.greetBack); speakLine(PHRASES.continueHint);
      }
    }, 700);
    return () => clearTimeout(t);
  }, []);

  const enter = async (n: number) => {
    if (busy.current) return;
    const sp = profile.stations[n];
    const [x, y] = MAP_POS[n - 1];
    if (!sp.unlocked) { sfx('oops'); playMood('think', 1500); narrator.say(UI.stationLocked); return; }
    if (stationNeedsCode(n)) { sfx('magic'); narrator.stop(); setAskCode(n); return; }
    busy.current = true;
    sfx('whoosh');
    setWalking(n);
    await new Promise((r) => setTimeout(r, 650));
    setAvatarAt(n);
    updateProfile((p) => { p.lastLocation = { screen: 'station', station: n }; });
    narrator.stop();
    sfx('magic');
    fx.burst(x, y - 40, 'sparkle', 20);
    await cam.start({ scale: 2.4, x: (800 - x) * 2.4, y: (450 - y + 60) * 2.4, transition: { duration: 0.85, ease: [0.6, 0, 0.3, 1] } });
    go('station', { station: n, from: { x: 800, y: 450 } });
  };

  return (
    <div className="layer" style={{ overflow: 'hidden' }}>
      <motion.div className="layer" animate={cam} style={{ originX: 0.5, originY: 0.5 }}>
        <Img src="assets/bg/map.webp" className="bg-img" />
        <Ambient kind="clouds" count={4} />
        <Waterfall />
        {/* path */}
        <svg className="layer" viewBox="0 0 1600 900" style={{ pointerEvents: 'none' }}>
          <defs>
            <filter id="pathShadow"><feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#3d5a10" floodOpacity=".35" /></filter>
          </defs>
          <path d={path} stroke="#c7a878" strokeWidth="66" fill="none" strokeLinecap="round" filter="url(#pathShadow)" />
          <path d={path} stroke="#f3e5c8" strokeWidth="54" fill="none" strokeLinecap="round" />
          <path d={path} stroke="#fff8ea" strokeWidth="30" fill="none" strokeLinecap="round" strokeDasharray="38 22" opacity=".85" />
          <motion.path d={path} stroke="#ffd23f" strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray="2 26"
            animate={{ strokeDashoffset: [0, -56] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }} opacity=".9" />
        </svg>
        {/* start sign */}
        <motion.div className="wood title-plaque sway" style={{ position: 'absolute', left: 40, top: 300, padding: '8px 22px', fontSize: 30, transform: 'rotate(-8deg)' }}>מתחילים!</motion.div>

        {STATIONS.map((s) => {
          const sp = profile.stations[s.n];
          const [x, y] = MAP_POS[s.n - 1];
          const isCurrent = s.n === current && !sp.completed;
          return (
            <motion.button key={s.n} aria-label={`תחנה ${s.n}: ${s.title}`} onClick={() => enter(s.n)}
              initial={{ scale: 0, y: 40 }} animate={{ scale: 1, y: 0 }} transition={{ delay: 0.15 + s.n * 0.06, type: 'spring', stiffness: 220, damping: 14 }}
              whileHover={{ scale: 1.07, y: -6 }} whileTap={{ scale: 0.95 }}
              style={{ position: 'absolute', left: x - 130, top: y - 170, width: 260, height: 250, background: 'none', border: 'none', padding: 0 }}>
              {/* landmark */}
              <motion.div className={isCurrent ? 'pulse-glow' : ''} animate={isCurrent ? { y: [0, -12, 0] } : { y: 0 }} transition={{ duration: 1.4, repeat: Infinity }}
                style={{ position: 'absolute', left: 30, top: 0, width: 200, height: 160, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', filter: sp.unlocked ? undefined : 'grayscale(.85) brightness(.85)' }}>
                <Img src={s.landmark} style={{ maxWidth: 190, maxHeight: 160, objectFit: 'contain', filter: 'drop-shadow(0 8px 6px rgba(0,0,0,.3))' }} />
              </motion.div>
              {/* plate */}
              <div className="stone-plate" style={{ position: 'absolute', left: 14, top: 150, width: 232, height: 92, display: 'grid', placeItems: 'center', padding: '0 20px 6px 34px', opacity: sp.unlocked ? 1 : 0.88 }}>
                <div className="nq" style={{ fontSize: s.title.length > 18 ? 20 : 24, fontWeight: 700, color: '#3a2363', lineHeight: 1.12, textAlign: 'center' }}>{s.title}</div>
              </div>
              <div style={{ position: 'absolute', left: 0, top: 136, width: 56, height: 56, borderRadius: '50%', background: sp.unlocked ? 'radial-gradient(circle at 35% 30%, #c79bff, #7b3fe4)' : 'radial-gradient(circle at 35% 30%, #ccc, #888)', border: '4px solid #fff', color: '#fff', fontWeight: 700, fontSize: 30, display: 'grid', placeItems: 'center', boxShadow: '0 4px 0 rgba(0,0,0,.25)' }}>{s.n}</div>
              {!sp.unlocked && <div style={{ position: 'absolute', right: 10, top: 130, width: 52, height: 52, borderRadius: '50%', background: '#6b5a8a', border: '4px solid #fff', display: 'grid', placeItems: 'center', padding: 10 }}>{Icon.lock}</div>}
              {sp.completed && (
                <div style={{ position: 'absolute', right: 6, top: 128, width: 56, height: 56, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #8ff07a, #2ea52a)', border: '4px solid #fff', display: 'grid', placeItems: 'center', padding: 8 }}>{Icon.check}</div>
              )}
              {sp.completed && (
                <div style={{ position: 'absolute', left: 80, top: 232, display: 'flex', gap: 2 }}>
                  {[0, 1, 2].map((i) => <div key={i} style={{ width: 32, height: 32 }}>{Icon.star}</div>)}
                </div>
              )}
            </motion.button>
          );
        })}

        {/* player token walking on the path */}
        <motion.div animate={{ left: MAP_POS[(walking ?? avatarAt) - 1][0] + 70, top: MAP_POS[(walking ?? avatarAt) - 1][1] - 10 }} transition={{ duration: 0.65, ease: 'easeInOut' }}
          style={{ position: 'absolute', width: 86, height: 86, pointerEvents: 'none' }}>
          <motion.div animate={walking ? { y: [0, -26, 0, -26, 0] } : { y: [0, -6, 0] }} transition={walking ? { duration: 0.65 } : { duration: 1.2, repeat: Infinity }}
            style={{ width: 86, height: 86, borderRadius: '50%', background: `radial-gradient(circle at 40% 30%, #fff, ${profile.color})`, border: '5px solid #fff', boxShadow: '0 6px 10px rgba(0,0,0,.35)', overflow: 'hidden', display: 'grid', placeItems: 'center' }}>
            <Img src={avatarImg(profile.avatar)} style={{ width: '90%', marginTop: 12 }} />
          </motion.div>
        </motion.div>

        <Ambient kind="butterflies" count={5} area={{ x: 100, y: 380, w: 1300, h: 420 }} />
        <ForegroundFlowers />
      </motion.div>

      {/* HUD */}
      <div style={{ position: 'absolute', left: 24, top: 20, display: 'flex', gap: 16, alignItems: 'center', zIndex: 10 }}>
        <RoundButton icon={Icon.home} label="החלפת שחקן" onClick={() => go('profiles')} />
        <ProfileChip profile={profile} />
      </div>
      <motion.div style={{ position: 'absolute', left: 640, top: 4, zIndex: 9 }} initial={{ y: -150 }} animate={{ y: 0 }} transition={{ type: 'spring', delay: 0.3 }}>
        <Logo size={0.62} />
      </motion.div>
      <motion.div className="wood title-plaque" initial={{ rotate: 8, y: -200 }} animate={{ rotate: 2, y: 0 }} transition={{ type: 'spring', delay: 0.4 }}
        style={{ position: 'absolute', right: 26, top: 22, padding: '10px 28px', fontSize: 36, lineHeight: 1.15, textAlign: 'center', zIndex: 9 }}>
        מסע הקריאה שלי<br />עם אותי
      </motion.div>

      {/* Otti */}
      <div style={{ position: 'absolute', left: -10, bottom: -14, zIndex: 12 }}>
        <Otti size={300} mood={mood} hat={profile.hat ? `assets/decor/${profile.hat}.webp` : undefined}
          onClick={() => { sfx('giggle'); const m = (['laugh', 'spin', 'jump', 'fall'] as const)[Math.floor(Math.random() * 4)]; playMood(m, 1500); speakLine(PHRASES.tickle); }} />
      </div>
      <SpeechBubble x={30} y={585} maxWidth={310} fontSize={26} />

      {/* side buttons */}
      <div style={{ position: 'absolute', right: 18, bottom: 14, display: 'flex', flexDirection: 'column', gap: 6, zIndex: 12, alignItems: 'center' }}>
        <RoundButton icon={Icon.gear} label="אזור הורים" small onClick={() => go('parents')} style={{ opacity: 0.85 }} />
        <MapButton label="הבית של אותי" img="assets/bg/house.webp" onClick={() => go('house', { from: { x: 1540, y: 700 } })} icon={Icon.house} color="orange" />
        <MapButton label="אולם המשחקים" onClick={() => go('arcade', { from: { x: 1540, y: 840 } })} icon={Icon.game} color="teal" />
      </div>

      {chests > 0 && (
        <motion.button aria-label="תיבת אוצר" onClick={() => { sfx('chest'); const it = openChest(); setChestItem(it ?? null); fx.burst(1310, 620, 'success'); fx.confettiRain(1.5); }}
          initial={{ scale: 0 }} animate={{ scale: 1, rotate: [-6, 6, -6] }} transition={{ rotate: { repeat: Infinity, duration: 0.6 } }}
          style={{ position: 'absolute', left: 1300, top: 610, background: 'none', border: 'none', zIndex: 11 }} className="pulse-glow">
          <Img src="assets/props/chest.webp" style={{ width: 130 }} />
        </motion.button>
      )}
      <AnimatePresence>
        {askCode !== null && <AccessCodeModal onClose={() => setAskCode(null)} onUnlocked={() => { const n = askCode; setAskCode(null); setTimeout(() => enter(n), 600); }} />}
      </AnimatePresence>
      <AnimatePresence>
        {chestItem !== undefined && (
          <motion.div className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setChestItem(undefined)}
            style={{ background: 'rgba(30,10,60,.6)', display: 'grid', placeItems: 'center', zIndex: 50 }}>
            <motion.div initial={{ scale: 0.3, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring' }} style={{ textAlign: 'center' }}>
              <div style={{ position: 'relative' }}>
                <motion.div className="spin-slow" style={{ position: 'absolute', inset: -120, background: 'conic-gradient(from 0deg, rgba(255,230,120,.0), rgba(255,230,120,.5), rgba(255,230,120,0), rgba(255,230,120,.5), rgba(255,230,120,0))', borderRadius: '50%' }} />
                <Img src={chestItem ? chestItem.img : 'assets/props/chest_open.webp'} style={{ width: 300, position: 'relative' }} />
              </div>
              <div className="outline-text" style={{ fontSize: 54, fontWeight: 700, marginTop: 20 }}>{chestItem ? chestItem.name + ' לבית של אותי!' : 'כל הפרסים כבר אצלכם!'}</div>
              <button className="btn3d green" style={{ marginTop: 20 }}>יש!</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MapButton({ label, onClick, icon, color }: { label: string; onClick: () => void; icon: JSX.Element; color: string; img?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <RoundButton icon={icon} label={label} onClick={onClick} color={color} />
      <div className="outline-text" style={{ fontSize: 20, fontWeight: 700 }}>{label}</div>
    </div>
  );
}

function Waterfall() {
  return (
    <div style={{ position: 'absolute', left: 1352, top: 548, width: 118, height: 130, pointerEvents: 'none', mixBlendMode: 'screen', opacity: 0.75,
      WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 20%, #000 80%, transparent)', maskImage: 'linear-gradient(90deg, transparent, #000 20%, #000 80%, transparent)' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(180deg, rgba(255,255,255,.0) 0 14px, rgba(255,255,255,.55) 14px 18px, rgba(255,255,255,0) 18px 34px)', animation: 'fall 0.7s linear infinite' }} />
      <style>{`@keyframes fall { from { background-position: 0 0 } to { background-position: 0 34px } }`}</style>
      <motion.div style={{ position: 'absolute', left: -10, bottom: -20, width: 140, height: 40, borderRadius: '50%', background: 'radial-gradient(rgba(255,255,255,.8), transparent 70%)' }} animate={{ scale: [1, 1.15, 1], opacity: [0.6, 1, 0.6] }} transition={{ duration: 0.8, repeat: Infinity }} />
    </div>
  );
}

function Flower({ c, s }: { c: string; s: number }) {
  return (
    <svg width={s} height={s * 1.8} viewBox="0 0 40 72" style={{ overflow: 'visible' }}>
      <path d="M20 70 C 18 50, 22 36, 20 22" stroke="#3f9a2f" strokeWidth="4" fill="none" />
      <path d="M20 52 C 8 46, 6 38, 4 36 C 14 36, 18 44, 20 50" fill="#58c13f" />
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="20" cy="12" rx="7" ry="12" fill={c} transform={`rotate(${a} 20 22)`} />)}
      <circle cx="20" cy="22" r="6" fill="#ffd23f" stroke="#fff" strokeWidth="1.5" />
    </svg>
  );
}
function ForegroundFlowers() {
  const fl = [[40, 790, '#c77dff', 44], [130, 820, '#ff8fc4', 36], [300, 830, '#ffd23f', 34], [1480, 800, '#ff8fc4', 40], [1550, 760, '#c77dff', 34], [700, 850, '#6fd3ff', 28], [1100, 845, '#ffd23f', 30]] as const;
  return (
    <div className="layer" style={{ pointerEvents: 'none' }}>
      {fl.map(([x, y, c, s], i) => (
        <motion.div key={i} style={{ position: 'absolute', left: x, top: y - s * 1.8 + 30, originX: 0.5, originY: 1 }} animate={{ rotate: [-6, 6, -6] }} transition={{ duration: 2.5 + i * 0.3, repeat: Infinity, ease: 'easeInOut' }}>
          <Flower c={c} s={s} />
        </motion.div>
      ))}
      <motion.div style={{ position: 'absolute', left: 1000, top: 420 }} animate={{ x: [0, 160, 40, 0], y: [0, -60, 30, 0] }} transition={{ duration: 14, repeat: Infinity }}><Butterfly color="#ffd23f" size={40} /></motion.div>
    </div>
  );
}
