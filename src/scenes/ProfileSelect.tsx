import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { go } from '../game/nav';
import { selectProfile, useSave } from '../progress/store';
import { Ambient } from '../animations/Ambient';
import { Otti } from '../characters/Otti';
import { avatarImg, Icon, Img, RoundButton, say, SpeechBubble } from '../components/ui';
import { UI } from '../content/uiLines';
import { sfx } from '../audio/sfx';
import { requestMusic } from '../audio/music';

export function ProfileSelect() {
  const profiles = useSave((d) => d.profiles);
  useEffect(() => { requestMusic('intro'); const t = setTimeout(() => say(UI.chooseProfile), 500); return () => clearTimeout(t); }, []);
  return (
    <div className="layer">
      <Img src="assets/bg/intro.webp" className="bg-img" />
      <Ambient kind="fireflies" count={20} />
      <div className="layer" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 60 }}>
        <div className="wood title-plaque" style={{ padding: '12px 50px', fontSize: 52 }}>מי משחק היום?</div>
        <div style={{ display: 'flex', gap: 40, marginTop: 70, flexWrap: 'wrap', justifyContent: 'center', maxWidth: 1300 }}>
          {profiles.map((p, i) => (
            <motion.button key={p.id} initial={{ scale: 0, y: 80 }} animate={{ scale: 1, y: 0 }} transition={{ delay: 0.1 * i, type: 'spring' }} whileHover={{ scale: 1.06, y: -8 }} whileTap={{ scale: 0.94 }}
              onClick={() => { sfx('magic'); selectProfile(p.id); go('map'); }}
              style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 210, height: 210, borderRadius: '50%', background: `radial-gradient(circle at 40% 30%, #fff, ${p.color})`, border: '8px solid #fff', boxShadow: `0 10px 0 ${p.color}, 0 20px 30px rgba(0,0,0,.35)`, display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
                <Img src={avatarImg(p.avatar)} style={{ width: '88%', marginTop: 24 }} />
              </div>
              <div className="outline-text" style={{ fontSize: 44, fontWeight: 700 }}>{p.name}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 28, fontWeight: 700, color: '#ffe680' }}>
                <span style={{ width: 32, height: 32, display: 'inline-block' }}>{Icon.star}</span>{p.totalStars}
              </div>
            </motion.button>
          ))}
          <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.1 * profiles.length + 0.1, type: 'spring' }} whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}
            onClick={() => { sfx('tap'); go('create'); }} aria-label="שחקן חדש"
            style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 210, height: 210, borderRadius: '50%', background: 'rgba(255,255,255,.18)', border: '8px dashed #fff', display: 'grid', placeItems: 'center' }}>
              <div style={{ width: 110, height: 110 }}>{Icon.plus}</div>
            </div>
            <div className="outline-text" style={{ fontSize: 40, fontWeight: 700 }}>שחקן חדש</div>
          </motion.button>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 40, bottom: 20 }}><Otti size={230} mood="wave" /></div>
      <SpeechBubble x={240} y={640} />
      <div style={{ position: 'absolute', right: 30, bottom: 30 }}>
        <RoundButton icon={Icon.gear} label="אזור הורים" color="teal" small onClick={() => go('parents')} />
      </div>
    </div>
  );
}
