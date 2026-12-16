/** Final certificate with the child's name – printable (window.print with a print stylesheet). */
import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { go } from '../game/nav';
import { useProfile } from '../progress/store';
import { Otti } from '../characters/Otti';
import { Icon, RoundButton, speakLine, say, avatarImg } from '../components/ui';
import { PHRASES } from '../content/phrases';
import { UI } from '../content/uiLines';
import { fx } from '../animations/fx';
import { sfx } from '../audio/sfx';
import { requestMusic } from '../audio/music';
import { Logo } from './Splash';

export function CertificateScene() {
  const p = useProfile()!;
  useEffect(() => {
    requestMusic('finale');
    fx.fireworks(8); fx.confettiRain(3); sfx('bigSuccess');
    (async () => { await speakLine(PHRASES.certificate); say(UI.certificateReady); })();
  }, []);
  const date = new Date(p.certificate ?? Date.now()).toLocaleDateString('he-IL');
  const done = p.stations[10]?.completed;
  return (
    <div className="layer" style={{ background: 'radial-gradient(circle at 50% 30%, #fff6d8, #ffd98a 55%, #f0a94a)' }}>
      <style>{`@media print { body * { visibility: hidden !important; } #certificate, #certificate * { visibility: visible !important; } #certificate { position: fixed !important; inset: 0 !important; transform: none !important; } .stage { transform: none !important; left: 0 !important; top: 0 !important; } }`}</style>
      <motion.div id="certificate" initial={{ scale: 0.5, rotate: -6, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 90 }}
        style={{ position: 'absolute', left: 170, top: 40, width: 1260, height: 820, borderRadius: 30, background: 'linear-gradient(180deg,#fffef8,#fff4d9)', border: '14px double #c9962c', boxShadow: '0 30px 60px rgba(0,0,0,.3)', textAlign: 'center', overflow: 'hidden' }}>
        <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={(i * 97) % 1260} cy={i % 2 ? 20 : 800} r="8" fill={['#ff5d9e', '#2ccfc4', '#ffd23f', '#8a3ffc'][i % 4]} />)}
        </svg>
        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'center' }}><Logo size={0.55} /></div>
        <div style={{ fontSize: 76, fontWeight: 700, color: '#8a3ffc', marginTop: -10 }}>{p.gender === 'f' ? 'תעודת קוראת מצטיינת' : 'תעודת קורא מצטיין'}</div>
        <div style={{ fontSize: 34, color: '#5b3b1a', marginTop: 6 }}>מוענקת בזאת ל</div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 40, marginTop: 6 }}>
          <img src={avatarImg(p.avatar)} alt="" style={{ width: 110, height: 110, objectFit: 'contain' }} />
          <div style={{ fontSize: 110, fontWeight: 700, color: p.color, textShadow: '0 4px 0 rgba(0,0,0,.12)' }}>{p.name}</div>
        </div>
        <div style={{ fontSize: 34, color: '#5b3b1a', maxWidth: 900, margin: '8px auto 0', lineHeight: 1.5 }}>
          {done ? 'על השלמת כל עשר התחנות במסע הקריאה עם אותי: אותיות, ניקוד, מילים, משפטים וסיפורים!' : 'על ההתקדמות הנהדרת במסע הקריאה עם אותי!'}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 60, marginTop: 20, alignItems: 'flex-end' }}>
          <img src="assets/props/trophy.webp" alt="" style={{ width: 150 }} />
          <div style={{ fontSize: 26, color: '#5b3b1a' }}><div style={{ fontWeight: 700 }}>{p.totalStars} כוכבים</div><div>{date}</div></div>
          <img src="assets/props/medal.webp" alt="" style={{ width: 130 }} />
        </div>
        <div style={{ position: 'absolute', right: 30, bottom: 10 }}><Otti size={190} mood="excited" autoTalk={false} /></div>
      </motion.div>
      <div style={{ position: 'absolute', left: 20, top: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <RoundButton icon={Icon.home} label="למפה" color="orange" onClick={() => go('map')} />
        <RoundButton icon={Icon.print} label="הדפסה" color="teal" onClick={() => window.print()} />
      </div>
    </div>
  );
}
