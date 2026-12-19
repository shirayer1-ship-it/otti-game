import { motion } from 'framer-motion';
import React, { useState } from 'react';
import { tryCode } from './access';
import { sfx } from '../audio/sfx';
import { fx } from '../animations/fx';

/** WhatsApp number for buying a code, international format without + (e.g. 972501234567). Empty = no button. */
export const BUY_WHATSAPP = '';
export const PRICE_TEXT = '';

/** `title`/`text`/`product` let the kindergarten app ("הגן של אותי") reuse the same lock with its own wording. */
export function AccessCodeModal({ onClose, onUnlocked, title = '🔒 המשך המסע', text, product = 'אותי – מסע הקריאה שלי' }: { onClose: () => void; onUnlocked: () => void; title?: string; text?: React.ReactNode; product?: string }) {
  const [code, setCode] = useState('');
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await tryCode(code);
    setBusy(false);
    if (ok) { sfx('chest'); fx.burst(800, 400, 'success'); fx.confettiRain(1.5); onUnlocked(); }
    else { sfx('oops'); setErr(true); }
  };
  const buyMsg = encodeURIComponent(`היי, אשמח לקנות קוד גישה למשחק "${product}"`);
  return (
    <motion.div className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
      style={{ background: 'rgba(30,10,60,.65)', display: 'grid', placeItems: 'center', zIndex: 60 }}>
      <motion.div initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring' }} onClick={(e) => e.stopPropagation()}
        dir="rtl" style={{ background: '#fff8ec', borderRadius: 36, border: '6px solid #fff', boxShadow: '0 16px 40px rgba(0,0,0,.35)', padding: '36px 56px', width: 820, textAlign: 'center', color: '#3a2466' }}>
        <div style={{ fontSize: 52, fontWeight: 700 }}>{title}</div>
        <p style={{ fontSize: 28, margin: '14px 0 22px', lineHeight: 1.4 }}>
          {text ?? <>השלב הראשון פתוח לניסיון בחינם.<br />כדי לפתוח את כל 10 השלבים, מקלידים כאן את קוד הגישה.</>}
        </p>
        <input value={code} inputMode="numeric" autoComplete="off" placeholder="••••-••••" aria-label="קוד גישה"
          onChange={(e) => { setCode(e.target.value); setErr(false); }} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
          style={{ fontSize: 44, width: 460, textAlign: 'center', direction: 'ltr', letterSpacing: 6, padding: '10px 16px', borderRadius: 20, border: `4px solid ${err ? '#e5484d' : '#c79bff'}`, outline: 'none' }} />
        <div style={{ minHeight: 40, fontSize: 24, color: '#e5484d', marginTop: 8 }}>{err ? 'הקוד לא נכון. בדקו את הספרות ונסו שוב.' : ''}</div>
        <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginTop: 6 }}>
          <button className="btn3d green" style={{ fontSize: 34 }} onClick={submit}>{busy ? '...' : 'פתיחה'}</button>
          <button className="btn3d white" style={{ fontSize: 30 }} onClick={onClose}>אחר כך</button>
        </div>
        {(BUY_WHATSAPP || PRICE_TEXT) && (
          <div style={{ marginTop: 24, fontSize: 24 }}>
            אין לכם קוד? {PRICE_TEXT}
            {BUY_WHATSAPP && <a href={`https://wa.me/${BUY_WHATSAPP}?text=${buyMsg}`} target="_blank" rel="noopener" style={{ color: '#1f9d55', fontWeight: 700, marginInlineStart: 10 }}>לרכישה בוואטסאפ</a>}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
