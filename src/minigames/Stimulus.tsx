/** What the child looks at / listens to in a round: a picture, a word, a sentence, a masked word, a vowel mark… */
import { motion } from 'framer-motion';
import type { RoundsApi } from './core';
import { fitFont, hear } from './core';
import { VOWELS, VowelId } from '../content/niqqud';
import { sfx } from '../audio/sfx';

export function Plaque({ text, size = 80, onTap, wide }: { text: string; size?: number; onTap?: () => void; wide?: boolean }) {
  return (
    <motion.div whileTap={onTap ? { scale: 0.95 } : undefined} onClick={onTap} className="nq"
      style={{ background: 'linear-gradient(180deg,#fffef8,#f6e7c8)', border: '6px solid #fff', borderRadius: 34, padding: wide ? '14px 46px' : '10px 40px', boxShadow: '0 10px 0 #d2b98a, 0 18px 26px rgba(0,0,0,.3)', color: 'var(--ink)', fontSize: Math.min(size, 1900 / Math.max(1, [...text.replace(/[\u0591-\u05C7]/g, '')].length)), fontWeight: 700, whiteSpace: 'nowrap', cursor: onTap ? 'pointer' : 'default', direction: 'rtl' }}>
      {text}
    </motion.div>
  );
}

export function PictureFrame({ src, size = 300 }: { src: string; size?: number }) {
  return (
    <motion.div initial={{ scale: 0.4, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }}
      style={{ width: size, height: size, borderRadius: '50%', background: 'radial-gradient(circle at 40% 35%, #ffffff, #fdf1d6 60%, #f1d9a6)', border: '8px solid #fff', boxShadow: '0 0 0 6px rgba(255,210,63,.8), 0 18px 30px rgba(0,0,0,.3)', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
      <img src={src} alt="" draggable={false} style={{ width: '82%', height: '82%', objectFit: 'contain' }} />
    </motion.div>
  );
}

export function ListenButton({ onTap, size = 200 }: { onTap: () => void; size?: number }) {
  return (
    <motion.button aria-label="הקשיבו" onClick={() => { sfx('tap'); onTap(); }} whileTap={{ scale: 0.9 }}
      animate={{ scale: [1, 1.06, 1] }} transition={{ repeat: Infinity, duration: 1.8 }}
      style={{ width: size, height: size, borderRadius: '50%', border: '8px solid #fff', background: 'radial-gradient(circle at 35% 30%, #a6fff6, #2ccfc4 55%, #0e8a86)', boxShadow: '0 10px 0 #0a6462, 0 20px 30px rgba(0,0,0,.3)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
      <svg viewBox="0 0 24 24" width="56%" fill="#fff"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" /></svg>
    </motion.button>
  );
}

export function MarkBadge({ v, size = 170 }: { v: VowelId; size?: number }) {
  const info = VOWELS[v];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <div className="nq" style={{ width: size, height: size, borderRadius: 30, background: info.color, border: '7px solid #fff', boxShadow: '0 10px 0 rgba(0,0,0,.18)', display: 'grid', placeItems: 'center', color: '#fff', fontSize: size * 0.62, fontWeight: 700, lineHeight: 1 }}>
        {v === 'shuruk' ? 'וּ' : '◌' + info.mark}
      </div>
      <div className="outline-text nq" style={{ fontSize: 34, fontWeight: 700 }}>{info.name}</div>
    </div>
  );
}

/**
 * Chooses the right stimulus for a round from its data:
 *  - masked word / sentence, sentence, holam word, vowel mark, picture, or a "listen" button.
 */
export function Stimulus({ api, size = 300, pictureOnTop }: { api: RoundsApi; size?: number; pictureOnTop?: boolean }) {
  const r = api.round, d = r.data ?? {}, t = r.target;
  const helpRead = api.hint >= 1;
  if (d.masked) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 30, flexDirection: pictureOnTop ? 'column' : 'row' }}>
        {d.picture?.image && <PictureFrame src={d.picture.image} size={size * 0.72} />}
        <Plaque text={d.masked} size={d.sentence ? 64 : 110} wide onTap={helpRead ? () => hear(d.word ?? d.sentence) : undefined} />
      </div>
    );
  }
  if (d.sentence) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 30, flexDirection: 'column' }}>
        {d.picture && typeof d.picture === 'string' && <PictureFrame src={d.picture} size={size * 0.6} />}
        <Plaque text={d.sentence.text} size={74} wide onTap={helpRead ? () => hear(d.sentence) : undefined} />
      </div>
    );
  }
  if (d.mark) return <MarkBadge v={d.mark.meta.vowel} size={size * 0.6} />;
  if (t.kind === 'picture' && d.word) return <Plaque text={d.word.text} size={120} onTap={helpRead ? () => hear(d.word) : undefined} />;
  if (d.word && (t.id === 'male' || t.id === 'haser')) return <Plaque text={d.word.text} size={130} />;
  if (d.picture?.image && t.kind !== 'picture') return <PictureFrame src={d.picture.image} size={size} />;
  return <ListenButton onTap={api.replay} size={size * 0.62} />;
}
