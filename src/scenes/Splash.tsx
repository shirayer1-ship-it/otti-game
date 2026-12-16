import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { go } from '../game/nav';
import { getState } from '../progress/store';
import { Ambient } from '../animations/Ambient';
import { sfx } from '../audio/sfx';
import { requestMusic } from '../audio/music';
import { fx } from '../animations/fx';
import { Img } from '../components/ui';

export function Logo({ size = 1 }: { size?: number }) {
  const letters = ['א', 'ו', 'ת', 'י'];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 * size, direction: 'rtl' }}>
      {letters.map((l, i) => (
        <motion.span key={i} initial={{ y: -200, opacity: 0, rotate: -20 }} animate={{ y: 0, opacity: 1, rotate: 0 }}
          transition={{ delay: 0.5 + i * 0.12, type: 'spring', stiffness: 260, damping: 12 }}
          style={{ display: 'inline-block', fontSize: 150 * size, fontWeight: 700, lineHeight: 1, color: i % 2 ? '#2ccfc4' : '#8a3ffc',
            textShadow: `0 ${6 * size}px 0 ${i % 2 ? '#0d7c7c' : '#4d1d9e'}, 0 0 0 #fff, 0 ${12 * size}px ${24 * size}px rgba(0,0,0,.35)`,
            WebkitTextStroke: `${5 * size}px #fff`, paintOrder: 'stroke fill' }}>
          <motion.span style={{ display: 'inline-block' }} animate={{ y: [0, -10, 0] }} transition={{ duration: 2, repeat: Infinity, delay: i * 0.2 }}>{l}</motion.span>
        </motion.span>
      ))}
    </div>
  );
}

export function Splash() {
  useEffect(() => { fx.burst(800, 300, 'sparkle', 30); }, []);
  const start = () => {
    sfx('magic');
    requestMusic('intro');
    fx.burst(800, 640, 'success');
    setTimeout(() => go(getState().profiles.length ? 'profiles' : 'create'), 350);
  };
  return (
    <div className="layer" onClick={start} style={{ cursor: 'pointer' }}>
      <Img src="assets/bg/intro.webp" className="bg-img" />
      <Ambient kind="fireflies" count={26} />
      <motion.div className="layer" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 50 }}>
        <Logo />
        <motion.div initial={{ scale: 0, rotate: -6 }} animate={{ scale: 1, rotate: -2 }} transition={{ delay: 1.1, type: 'spring' }} className="wood title-plaque" style={{ padding: '10px 46px', fontSize: 46, marginTop: 6 }}>
          מסע הקריאה שלי
        </motion.div>
      </motion.div>
      <motion.div initial={{ y: 500 }} animate={{ y: 0 }} transition={{ delay: 0.2, type: 'spring', stiffness: 80, damping: 11 }} style={{ position: 'absolute', left: 560, top: 380 }}>
        <motion.div animate={{ y: [0, -24, 0], rotate: [-2, 3, -2] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}>
          <Img src="assets/otti.webp" style={{ width: 380 }} />
        </motion.div>
      </motion.div>
      <motion.button className="btn3d green" initial={{ scale: 0 }} animate={{ scale: [1, 1.08, 1] }} transition={{ delay: 1.6, scale: { repeat: Infinity, duration: 1.4, delay: 1.6 } }}
        style={{ position: 'absolute', left: 1040, top: 660, fontSize: 56, padding: '22px 70px' }} onClick={(e) => { e.stopPropagation(); start(); }}>
        יוצאים לדרך!
      </motion.button>
    </div>
  );
}
