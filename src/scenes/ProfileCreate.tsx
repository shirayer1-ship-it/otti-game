import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { go } from '../game/nav';
import { createProfile, getState, unlockUpTo } from '../progress/store';
import { Ambient } from '../animations/Ambient';
import { Otti, OttiMood } from '../characters/Otti';
import { AVATARS, avatarImg, COLORS, Img, RoundButton, Icon, SpeechBubble } from '../components/ui';
import { narrator } from '../audio/narrator';
import { PHRASES, Gender, pickLine, audioText, fillName } from '../content/phrases';
import { UI } from '../content/uiLines';
import { sfx } from '../audio/sfx';
import { fx } from '../animations/fx';
import { requestMusic } from '../audio/music';

type Step = 'intro' | 'name' | 'gender' | 'avatar' | 'color' | 'level' | 'ready';

/** "Where should the journey start?" (asked to the parent) -> station to start from. Earlier stations open too. */
const LEVELS: [string, number][] = [
  ['מההתחלה: האותיות', 1],
  ['קָמַץ ופַּתַח', 2],
  ['שְׁוָא', 3],
  ['חִירִיק', 4],
  ['חוֹלָם', 5],
  ['שׁוּרוּק וקֻבּוּץ', 6],
  ['סֶגּוֹל וצֵירֵה', 7],
  ['מילים ראשונות', 8],
  ['משפטים', 9],
  ['סיפורים', 10],
];

export function ProfileCreate() {
  const [step, setStep] = useState<Step>('intro');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('m');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [color, setColor] = useState(COLORS[0]);
  const [mood, setMood] = useState<OttiMood>('jump');
  const [level, setLevel] = useState(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasProfiles = getState().profiles.length > 0;
  const skipped = useRef(false); // "skip" must also stop the intro sequence, or it later jumps back to the name step

  useEffect(() => {
    requestMusic('intro');
    let cancelled = false;
    (async () => {
      await new Promise((r) => setTimeout(r, 900));
      setMood('wave');
      for (const l of PHRASES.introFirst.slice(0, 3)) { if (cancelled || skipped.current) return; await narrator.say(pickLine(l, 'm')); }
      if (cancelled || skipped.current) return;
      setStep('name'); setMood('happy');
      narrator.say(pickLine(PHRASES.introFirst[3], 'm'));
    })();
    return () => { cancelled = true; narrator.stop(); };
  }, []);
  useEffect(() => {
    if (step === 'name') setTimeout(() => inputRef.current?.focus(), 400);
    if (step === 'gender') narrator.say(PHRASES.askGender);
    if (step === 'avatar') narrator.say(pickLine(PHRASES.askAvatar, gender));
    if (step === 'color') narrator.say(pickLine(PHRASES.askColor, gender));
    if (step === 'level') narrator.say(PHRASES.askLevel);
    if (step === 'ready') { setMood('excited'); fx.confettiRain(2); sfx('bigSuccess'); const t = pickLine(PHRASES.readyToGo, gender); narrator.say(audioText(t), { caption: fillName(t, name) }); }
  }, [step]);

  const finish = () => { sfx('magic'); const p = createProfile(name.trim() || 'חבר', gender, avatar, color); if (level > 1) unlockUpTo(p.id, level); go('map', { from: { x: 800, y: 450 } }); };
  const next = (s: Step) => { sfx('pop'); setMood('jump'); setTimeout(() => setMood('happy'), 900); setStep(s); };

  return (
    <div className="layer">
      <Img src="assets/bg/intro.webp" className="bg-img" />
      <Ambient kind="fireflies" count={22} />
      <motion.div initial={{ y: 600, rotate: -30 }} animate={{ y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 70, damping: 10 }} style={{ position: 'absolute', left: 90, top: 330 }}>
        <Otti size={380} mood={mood} />
      </motion.div>
      <SpeechBubble x={360} y={340} maxWidth={step === 'level' ? 380 : 700} fontSize={34} />

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ x: 300, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -300, opacity: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 20 }}
          style={{ position: 'absolute', right: 70, top: 300, width: 760 }}>
          {step === 'name' && (
            <div className="glass" style={{ padding: 40, textAlign: 'center' }}>
              <div style={{ fontSize: 42, fontWeight: 700, color: '#5b1fb0', marginBottom: 20 }}>איך קוראים לך?</div>
              <input ref={inputRef} value={name} maxLength={14} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && name.trim() && next('gender')}
                aria-label="השם שלי" placeholder="השם שלי"
                style={{ width: '100%', fontSize: 60, fontFamily: 'inherit', fontWeight: 700, textAlign: 'center', borderRadius: 30, border: '5px solid #c9a8ff', padding: '14px 20px', color: '#3a2363', outline: 'none', background: '#fff' }} />
              <div style={{ fontSize: 22, color: '#7a6a99', margin: '12px 0 20px' }}>אפשר לבקש עזרה מאבא, מאמא או ממישהו גדול</div>
              <button className="btn3d green" disabled={!name.trim()} onClick={() => next('gender')}>המשך</button>
            </div>
          )}
          {step === 'gender' && (
            <div className="glass" style={{ padding: 40, textAlign: 'center' }}>
              <div style={{ fontSize: 40, fontWeight: 700, color: '#5b1fb0', marginBottom: 24 }}>אני...</div>
              <div style={{ display: 'flex', gap: 40, justifyContent: 'center' }}>
                {([['m', UI.boy, 'assets/words/w_boy.webp'], ['f', UI.girl, 'assets/words/w_girl.webp']] as const).map(([g, label, img]) => (
                  <motion.button key={g} whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }} onClick={() => { setGender(g); next('avatar'); }}
                    style={{ width: 240, background: '#fff', borderRadius: 34, border: '6px solid ' + (g === 'm' ? '#3d8bff' : '#ff5d9e'), padding: 16, boxShadow: '0 8px 0 rgba(0,0,0,.15)' }}>
                    <Img src={img} style={{ width: 170, height: 170, objectFit: 'contain' }} />
                    <div style={{ fontSize: 44, fontWeight: 700, color: '#3a2363' }}>{label}</div>
                  </motion.button>
                ))}
              </div>
            </div>
          )}
          {step === 'avatar' && (
            <div className="glass" style={{ padding: 30, textAlign: 'center' }}>
              <div style={{ fontSize: 40, fontWeight: 700, color: '#5b1fb0', marginBottom: 16 }}>בחרו חבר למסע</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 18 }}>
                {AVATARS.map((a) => (
                  <motion.button key={a} whileHover={{ scale: 1.08, rotate: -3 }} whileTap={{ scale: 0.92 }} onClick={() => { setAvatar(a); next('color'); }}
                    style={{ height: 160, borderRadius: 30, border: '5px solid ' + (a === avatar ? '#ffd23f' : '#fff'), background: 'radial-gradient(circle at 50% 35%, #fff, #e8dcff)', boxShadow: '0 6px 0 rgba(91,31,176,.25)' }} aria-label={a}>
                    <Img src={avatarImg(a)} style={{ height: 140, objectFit: 'contain' }} />
                  </motion.button>
                ))}
              </div>
            </div>
          )}
          {step === 'color' && (
            <div className="glass" style={{ padding: 40, textAlign: 'center' }}>
              <div style={{ fontSize: 40, fontWeight: 700, color: '#5b1fb0', marginBottom: 24 }}>הצבע האהוב שלי</div>
              <div style={{ display: 'flex', gap: 22, justifyContent: 'center' }}>
                {COLORS.map((c) => (
                  <motion.button key={c} whileHover={{ scale: 1.15, y: -8 }} whileTap={{ scale: 0.9 }} onClick={() => { setColor(c); fx.burst(1200, 450, 'confetti', 20, [c, '#fff']); next('level'); }} aria-label={c}
                    style={{ width: 96, height: 96, borderRadius: '50%', border: '6px solid #fff', background: `radial-gradient(circle at 35% 30%, #fff 0 8%, ${c} 40%)`, boxShadow: `0 8px 0 rgba(0,0,0,.2)` }} />
                ))}
              </div>
            </div>
          )}
          {step === 'level' && (
            <div className="glass" style={{ padding: '26px 30px', textAlign: 'center', marginTop: -170 }}>
              <div style={{ fontSize: 36, fontWeight: 700, color: '#5b1fb0' }}>מאיפה להתחיל את המסע?</div>
              <div style={{ fontSize: 21, color: '#7a6a99', margin: '4px 0 16px' }}>שאלה להורים. התחנה שתבחרו וכל התחנות שלפניה ייפתחו, כדי שאפשר יהיה לחזור ולתרגל.</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, direction: 'rtl' }}>
                {LEVELS.map(([label, n]) => (
                  <motion.button key={n} className="nq" whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }} onClick={() => { setLevel(n); next('ready'); }}
                    style={{ fontFamily: 'inherit', fontSize: 25, fontWeight: 700, color: '#3a2363', background: n === 1 ? '#fff7d6' : '#fff', borderRadius: 22, border: '4px solid ' + (n === 1 ? '#ffd23f' : '#c9a8ff'), padding: '10px 12px', boxShadow: '0 5px 0 rgba(91,31,176,.2)' }}>
                    {label}
                  </motion.button>
                ))}
              </div>
            </div>
          )}
          {step === 'ready' && (
            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
              <div style={{ width: 230, height: 230, borderRadius: '50%', background: `radial-gradient(circle at 40% 30%, #fff, ${color})`, border: '9px solid #fff', display: 'grid', placeItems: 'center', boxShadow: `0 12px 0 ${color}` }}>
                <Img src={avatarImg(avatar)} style={{ width: '88%', marginTop: 24 }} />
              </div>
              <div className="outline-text" style={{ fontSize: 70, fontWeight: 700 }}>{name}</div>
              <motion.button className="btn3d green" animate={{ scale: [1, 1.07, 1] }} transition={{ repeat: Infinity, duration: 1.3 }} style={{ fontSize: 52, padding: '20px 70px' }} onClick={finish}>יוצאים להרפתקה!</motion.button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      {step === 'intro' && (
        <button className="btn3d white" style={{ position: 'absolute', right: 40, bottom: 40, fontSize: 26 }} onClick={() => { skipped.current = true; narrator.stop(); setStep('name'); setMood('happy'); narrator.say(pickLine(PHRASES.introFirst[3], 'm')); }}>דלג</button>
      )}
      {hasProfiles && (
        <div style={{ position: 'absolute', right: 30, top: 30 }}><RoundButton icon={Icon.back} label="חזרה" onClick={() => go('profiles')} small /></div>
      )}
    </div>
  );
}
