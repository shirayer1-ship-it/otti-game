import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { Stage } from './game/Stage';
import { useNav, getNav } from './game/nav';
import { FxCanvas } from './animations/fx';
import { installUnlock } from './audio/engine';
import { loadManifest } from './audio/narrator';
import { getState, tickPlayTime, useProfile } from './progress/store';
import { Splash } from './scenes/Splash';
import { ProfileSelect } from './scenes/ProfileSelect';
import { ProfileCreate } from './scenes/ProfileCreate';
import { MapScene } from './scenes/MapScene';
import { StationScene } from './scenes/StationScene';
import { HouseScene } from './scenes/HouseScene';
import { ArcadeScene } from './scenes/ArcadeScene';
import { ParentsArea } from './parents/ParentsArea';
import { CertificateScene } from './scenes/CertificateScene';
import { stationByN } from './stations/stations';
import { MusicToggle, speakLine } from './components/ui';
import { PHRASES } from './content/phrases';

export function App() {
  const nav = useNav();
  const profile = useProfile();
  const reminded = useRef(false);

  useEffect(() => { installUnlock(); loadManifest(); }, []);
  // play-time tracking + gentle break reminder
  useEffect(() => {
    const iv = setInterval(() => {
      const n = getNav();
      if (document.hidden || !getState().activeId || ['splash', 'profiles', 'create', 'parents'].includes(n.screen)) return;
      tickPlayTime(10000);
      const p = getState().profiles.find((x) => x.id === getState().activeId);
      const s = p?.sessions[p.sessions.length - 1];
      const limit = getState().settings.sessionMinutes;
      if (limit && s && s.ms > limit * 60000 && !reminded.current && n.screen === 'map') { reminded.current = true; speakLine(PHRASES.breakTime); }
    }, 10000);
    return () => clearInterval(iv);
  }, []);

  const backdrop = nav.screen === 'station' && nav.station != null ? stationByN(nav.station).bg : nav.screen === 'house' ? 'assets/bg/house.webp' : nav.screen === 'map' ? 'assets/bg/map.webp' : 'assets/bg/intro.webp';
  const key = nav.screen + (nav.station ?? '') + (nav.activity ?? '') + (nav.arcadeGame ?? '');
  const from = nav.from ?? { x: 800, y: 450 };
  const irisIn = nav.screen === 'station' || nav.screen === 'house' || nav.screen === 'arcade';

  return (
    <Stage backdrop={backdrop}>
      <AnimatePresence mode="wait">
        <motion.div key={key} className="layer"
          initial={irisIn ? { clipPath: `circle(0px at ${from.x}px ${from.y}px)` } : { opacity: 0, scale: 1.04 }}
          animate={irisIn ? { clipPath: `circle(1900px at ${from.x}px ${from.y}px)` } : { opacity: 1, scale: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          transition={{ duration: irisIn ? 0.9 : 0.45, ease: [0.6, 0, 0.3, 1] }}>
          {nav.screen === 'splash' && <Splash />}
          {nav.screen === 'profiles' && <ProfileSelect />}
          {nav.screen === 'create' && <ProfileCreate />}
          {nav.screen === 'map' && profile && <MapScene />}
          {nav.screen === 'station' && profile && nav.station != null && <StationScene />}
          {nav.screen === 'house' && profile && <HouseScene />}
          {nav.screen === 'arcade' && profile && <ArcadeScene />}
          {nav.screen === 'parents' && <ParentsArea />}
          {nav.screen === 'certificate' && profile && <CertificateScene />}
          {!profile && ['map', 'station', 'house', 'arcade', 'certificate'].includes(nav.screen) && <ProfileSelect />}
        </motion.div>
      </AnimatePresence>
      {!['splash', 'parents', 'certificate'].includes(nav.screen) && <MusicToggle />}
      <FxCanvas />
    </Stage>
  );
}
