import { motion, AnimatePresence } from 'framer-motion';
import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { narrator } from '../audio/narrator';
import { sfx } from '../audio/sfx';
import { starTarget } from '../animations/fx';
import { elementCenter } from '../game/Stage';
import { Profile, useProfile, getState, useSave, updateSettings } from '../progress/store';
import { refreshMusic } from '../audio/music';
import { fillName, Line, pickLine, audioText } from '../content/phrases';
import { pick } from '../utils/rng';

// ---------------- icons ----------------
export const Icon = {
  home: <svg viewBox="0 0 24 24" fill="#fff"><path d="M12 3 2 11.5h3V21h5.5v-6h3v6H19v-9.5h3z" /></svg>,
  speaker: <svg viewBox="0 0 24 24" fill="#fff"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" /></svg>,
  pause: <svg viewBox="0 0 24 24" fill="#fff"><rect x="6" y="5" width="4.5" height="14" rx="1.5" /><rect x="13.5" y="5" width="4.5" height="14" rx="1.5" /></svg>,
  play: <svg viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z" /></svg>,
  back: <svg viewBox="0 0 24 24" fill="#fff"><path d="M9 5l7 7-7 7" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  next: <svg viewBox="0 0 24 24" fill="#fff"><path d="M15 5l-7 7 7 7" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  gear: <svg viewBox="0 0 24 24" fill="#fff"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm9 4.6v-2.2l-2.4-.5a7 7 0 0 0-.7-1.7l1.3-2-1.6-1.6-2 1.3a7 7 0 0 0-1.7-.7L13.4 3h-2.2l-.5 2.4a7 7 0 0 0-1.7.7l-2-1.3-1.6 1.6 1.3 2a7 7 0 0 0-.7 1.7L3 10.9v2.2l2.4.5c.2.6.4 1.2.7 1.7l-1.3 2 1.6 1.6 2-1.3c.5.3 1.1.5 1.7.7l.5 2.4h2.2l.5-2.4a7 7 0 0 0 1.7-.7l2 1.3 1.6-1.6-1.3-2c.3-.5.5-1.1.7-1.7z" /></svg>,
  check: <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  lock: <svg viewBox="0 0 24 24" fill="#fff"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="#fff" strokeWidth="2.6" fill="none" /></svg>,
  mic: <svg viewBox="0 0 24 24" fill="#fff"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M6 11a6 6 0 0 0 12 0M12 17v4" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" /></svg>,
  plus: <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></svg>,
  star: <svg viewBox="0 0 24 24"><defs><radialGradient id="stg" cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#fff7b0" /><stop offset=".55" stopColor="#ffd23f" /><stop offset="1" stopColor="#ff9f1c" /></radialGradient></defs><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="url(#stg)" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" /></svg>,
  house: <svg viewBox="0 0 24 24" fill="#fff"><path d="M12 3 3 10v11h6v-6h6v6h6V10z" /></svg>,
  game: <svg viewBox="0 0 24 24" fill="#fff"><path d="M7 8h10a5 5 0 0 1 4.6 7l-.8 2a2.3 2.3 0 0 1-3.8.6L15 15.5H9l-2 2.1a2.3 2.3 0 0 1-3.8-.6l-.8-2A5 5 0 0 1 7 8z" /><path d="M7 10.5v4M5 12.5h4" stroke="#7b3fe4" strokeWidth="1.8" /><circle cx="16" cy="11.5" r="1.2" fill="#7b3fe4" /><circle cx="18" cy="13.5" r="1.2" fill="#7b3fe4" /></svg>,
  music: <svg viewBox="0 0 24 24" fill="#fff"><path d="M9 17.5V6.5l10-2.5v11" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinejoin="round" /><ellipse cx="6.8" cy="17.6" rx="2.8" ry="2.2" /><ellipse cx="16.8" cy="15.1" rx="2.8" ry="2.2" /></svg>,
  musicOff: <svg viewBox="0 0 24 24" fill="#fff"><path d="M9 17.5V6.5l10-2.5v11" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinejoin="round" opacity=".55" /><ellipse cx="6.8" cy="17.6" rx="2.8" ry="2.2" opacity=".55" /><ellipse cx="16.8" cy="15.1" rx="2.8" ry="2.2" opacity=".55" /><path d="M3.5 3.5l17 17" stroke="#ff4d6d" strokeWidth="3" strokeLinecap="round" /></svg>,
  print: <svg viewBox="0 0 24 24" fill="#fff"><path d="M7 3h10v5H7zM5 9h14a2 2 0 0 1 2 2v6h-4v4H7v-4H3v-6a2 2 0 0 1 2-2zm4 7v3h6v-3z" /></svg>,
};

export function RoundButton({ icon, onClick, color = '', label, small, style, className = '' }: { icon: ReactNode; onClick: () => void; color?: string; label: string; small?: boolean; style?: React.CSSProperties; className?: string }) {
  return (
    <motion.button whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.9 }} className={`round-btn ${color} ${small ? 'small' : ''} ${className}`} style={style} aria-label={label} title={label}
      onClick={(e) => { e.stopPropagation(); sfx('tap'); onClick(); }}>
      {icon}
    </motion.button>
  );
}

// ---------------- avatars ----------------
export const AVATARS = ['cust1', 'cust2', 'cust3', 'cust4', 'villager1', 'villager2', 'villager3', 'villager4'];
export const avatarImg = (a: string) => `assets/props/${a}.webp`;
export const COLORS = ['#8a3ffc', '#2ccfc4', '#ff5d9e', '#ff9f1c', '#5ccf4a', '#3d8bff'];

/** Avatar + name + star counter (registers the fly-to target for stars). */
export function ProfileChip({ profile, onClick }: { profile: Profile; onClick?: () => void }) {
  const starRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(profile.stars);
  const [bump, setBump] = useState(0);
  useLayoutEffect(() => {
    const upd = () => { const c = elementCenter(starRef.current); starTarget.x = c.x; starTarget.y = c.y; };
    upd(); const t = setTimeout(upd, 400); return () => clearTimeout(t);
  });
  useEffect(() => {
    if (profile.stars > shown) { const t = setTimeout(() => { setShown(profile.stars); setBump((b) => b + 1); }, 900); return () => clearTimeout(t); }
    setShown(profile.stars);
  }, [profile.stars]);
  return (
    <div onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'linear-gradient(180deg,#ffffff,#efe6ff)', borderRadius: 999, padding: '6px 22px 6px 8px', border: '5px solid #fff', boxShadow: '0 6px 0 rgba(91,31,176,.35), 0 12px 20px rgba(0,0,0,.25)', cursor: onClick ? 'pointer' : 'default' }}>
      <div style={{ width: 74, height: 74, borderRadius: '50%', background: `radial-gradient(circle at 40% 35%, #fff, ${profile.color})`, display: 'grid', placeItems: 'center', border: '4px solid #fff', boxShadow: '0 0 0 3px ' + profile.color, overflow: 'hidden' }}>
        <img src={avatarImg(profile.avatar)} style={{ width: '92%', height: '92%', objectFit: 'contain', marginTop: 8 }} alt="" />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.1 }}>
        <div style={{ fontWeight: 700, fontSize: 28, color: 'var(--ink)' }}>{profile.name}</div>
        <motion.div key={bump} initial={{ scale: 1.4 }} animate={{ scale: 1 }} style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 28, color: '#7b3fe4' }}>
          <div ref={starRef} style={{ width: 34, height: 34 }}>{Icon.star}</div>
          <span style={{ direction: 'ltr' }}>{shown}</span>
        </motion.div>
      </div>
    </div>
  );
}

// ---------------- speech ----------------
/** Speak a line (masc./fem. aware, {name} filled in the caption, omitted in audio). */
export function speakLine(line: Line | Line[], opts: { extra?: string[] } = {}) {
  const p = getState().profiles.find((x) => x.id === getState().activeId);
  const l = Array.isArray(line) ? pick(line) : line;
  const text = pickLine(l, p?.gender ?? 'm');
  const caption = fillName(text, p?.name ?? '');
  return narrator.say([audioText(text), ...(opts.extra ?? [])], { caption: opts.extra?.length ? caption + ' ' + opts.extra.join(' ') : caption });
}
export const say = (parts: string | string[], caption?: string) => narrator.say(parts, { caption });

export function useCaption() {
  const [s, setS] = useState(narrator.status);
  useEffect(() => narrator.subscribe(setS), []);
  return s;
}

/** Speech bubble that follows the narrator. */
export function SpeechBubble({ x, y, side = 'left', maxWidth = 620, fontSize = 30, hideWhenIdle = true }: { x: number; y: number; side?: 'left' | 'right'; maxWidth?: number; fontSize?: number; hideWhenIdle?: boolean }) {
  const s = useCaption();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (s.speaking) { setVisible(true); return; }
    if (!hideWhenIdle) return;
    const t = setTimeout(() => setVisible(false), 2200);
    return () => clearTimeout(t);
  }, [s.speaking, s.caption]);
  const settings = getState().settings;
  if (!settings.captions) return null;
  return (
    <AnimatePresence>
      {visible && s.caption && (
        <motion.div key={s.caption} initial={{ scale: 0.6, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.8, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          className="speech-bubble nq" style={{ left: side === 'left' ? x : undefined, right: side === 'right' ? 1600 - x : undefined, bottom: 900 - y, maxWidth, fontSize, transformOrigin: side === 'left' ? '0% 100%' : '100% 100%', zIndex: 30, pointerEvents: 'none' }}>
          {s.caption}
          <svg width="40" height="30" style={{ position: 'absolute', bottom: -26, [side === 'left' ? 'left' : 'right']: 30 }}><path d="M0 0 L40 0 L8 28 Z" fill="#fff" /></svg>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function useActiveProfile() { return useProfile(); }

/** Simple pausable overlay. */
export function PauseOverlay({ onResume, onHome }: { onResume: () => void; onHome: () => void }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'absolute', inset: 0, background: 'rgba(30,10,60,.6)', display: 'grid', placeItems: 'center', zIndex: 60 }}>
      <motion.div initial={{ scale: 0.7 }} animate={{ scale: 1 }} className="glass" style={{ padding: '40px 70px', textAlign: 'center' }}>
        <div className="outline-text" style={{ fontSize: 56, fontWeight: 700, marginBottom: 24 }}>הפסקה</div>
        <div style={{ display: 'flex', gap: 30, justifyContent: 'center' }}>
          <button className="btn3d green" onClick={onResume}>המשך</button>
          <button className="btn3d orange" onClick={onHome}>למפה</button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function Img({ src, style, className, alt = '' }: { src: string; style?: React.CSSProperties; className?: string; alt?: string }) {
  return <img src={src} alt={alt} draggable={false} className={className} style={{ pointerEvents: 'none', ...style }} />;
}

/** Always-visible switch for the background music only (Otti's voice and sound effects stay on). */
export function MusicToggle() {
  const on = useSave((d) => d.settings.music);
  return (
    <RoundButton icon={on ? Icon.music : Icon.musicOff} small color={on ? 'teal' : ''} label={on ? 'השתקת המוזיקה' : 'הפעלת המוזיקה'}
      style={{ position: 'absolute', left: 30, top: 112, zIndex: 90, width: 58, height: 58, opacity: 0.9 }}
      onClick={() => { updateSettings((x) => { x.music = !x.music; }); refreshMusic(); }} />
  );
}
