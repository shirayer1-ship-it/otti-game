/** Otti's house: place, move, resize and flip reward items; dress Otti with hats; see medals and stickers. */
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { go } from '../game/nav';
import { useProfile, updateProfile, PlacedItem } from '../progress/store';
import { ITEMS, itemById, STICKERS, grantSticker } from '../progress/rewards';
import { Otti, useOttiMood } from '../characters/Otti';
import { Icon, Img, ProfileChip, RoundButton, SpeechBubble, speakLine, say } from '../components/ui';
import { PHRASES } from '../content/phrases';
import { UI } from '../content/uiLines';
import { sfx } from '../audio/sfx';
import { requestMusic } from '../audio/music';
import { fx } from '../animations/fx';
import { clientToStage } from '../game/Stage';
import { narrator } from '../audio/narrator';

const FLOOR_Y = 470;

export function HouseScene() {
  const profile = useProfile()!;
  const [mood, playMood] = useOttiMood('idle');
  const [ottiX, setOttiX] = useState(800);
  const [sel, setSel] = useState<number | null>(null);
  const [tab, setTab] = useState<'decor' | 'hats' | 'album'>('decor');
  const [drag, setDrag] = useState<{ kind: 'new' | 'move'; id: string; idx?: number; x: number; y: number; sx?: number; sy?: number } | null>(null);
  const dragRef = useRef(drag); dragRef.current = drag;

  useEffect(() => {
    requestMusic('house');
    const t = setTimeout(async () => { playMood('wave', 1800); await speakLine(PHRASES.houseWelcome); say(UI.houseDrag); }, 600);
    return () => clearTimeout(t);
  }, []);

  const placedIds = profile.house.map((h) => h.id);
  const decor = profile.inventory.map(itemById).filter((i) => i && i.kind === 'decor') as typeof ITEMS;
  const hats = profile.inventory.map(itemById).filter((i) => i && i.kind === 'hat') as typeof ITEMS;

  // global drag handling
  useEffect(() => {
    if (!drag) return;
    const mv = (e: PointerEvent) => { const p = clientToStage(e.clientX, e.clientY); setDrag((d) => d && { ...d, x: p.x, y: p.y }); };
    const up = (e: PointerEvent) => {
      const p = clientToStage(e.clientX, e.clientY);
      const d = dragRef.current; setDrag(null);
      if (!d) return;
      const tap = d.sx !== undefined && Math.hypot(p.x - d.sx, p.y - (d.sy ?? 0)) < 15;
      if (tap && d.kind === 'new') { // tap alternative to dragging: put it in a free spot on the floor
        const x = 300 + Math.random() * 1000, y = FLOOR_Y + Math.random() * 180;
        updateProfile((pr) => { pr.house.push({ id: d.id, x, y, scale: 1, z: pr.house.length + 1 }); if (pr.house.length >= 5) grantSticker('st-house'); });
        react(x, y); sfx('drop'); return;
      }
      if (tap) return;
      if (p.y > 730) { // dropped back into the box
        if (d.kind === 'move' && d.idx !== undefined) { updateProfile((pr) => { pr.house.splice(d.idx!, 1); }); setSel(null); sfx('whoosh'); }
        return;
      }
      sfx('drop');
      if (d.kind === 'new') {
        updateProfile((pr) => { pr.house.push({ id: d.id, x: p.x, y: p.y, scale: 1, z: pr.house.length + 1 }); if (pr.house.length >= 5) grantSticker('st-house'); });
        react(p.x, p.y);
      } else if (d.idx !== undefined) {
        updateProfile((pr) => { const it = pr.house[d.idx!]; it.x = p.x; it.y = p.y; it.z = Math.max(...pr.house.map((h) => h.z)) + 1; });
      }
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up, { once: true });
    return () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
  }, [!!drag]);

  const react = (x: number, y: number) => {
    setOttiX(Math.max(200, Math.min(1400, x + (x > 800 ? -180 : 180))));
    setTimeout(() => { playMood(Math.random() < 0.5 ? 'excited' : 'laugh', 1800); fx.hearts(x, y - 60, 8); sfx('sparkle'); speakLine(PHRASES.houseLove); }, 700);
  };
  const putOnHat = (id?: string) => {
    updateProfile((p) => { p.hat = id; });
    sfx('magic'); fx.burst(ottiX, 300, 'sparkle', 26); playMood('spin', 1400);
    if (id) speakLine(PHRASES.hatOn);
  };
  const tapPlaced = (i: number) => {
    setSel(sel === i ? null : i);
    const it = profile.house[i];
    setOttiX(Math.max(200, Math.min(1400, it.x + 180)));
    playMood('happy', 1200);
  };
  const adjust = (fn: (p: PlacedItem) => void) => { if (sel === null) return; sfx('tap'); updateProfile((pr) => fn(pr.house[sel])); };

  return (
    <div className="layer" style={{ overflow: 'hidden' }} onPointerDown={(e) => { if (e.target === e.currentTarget) setSel(null); }}>
      <Img src="assets/bg/house.webp" className="bg-img" />
      {/* placed items */}
      {[...profile.house].map((h, i) => ({ h, i })).sort((a, b) => a.h.z - b.h.z).map(({ h, i }) => {
        const it = itemById(h.id); if (!it) return null;
        const w = it.w * h.scale * 1.4;
        return (
          <motion.div key={h.id + i} initial={{ scale: 0 }} animate={{ scale: 1 }}
            onPointerDown={(e) => { e.stopPropagation(); tapPlaced(i); const p = clientToStage(e.clientX, e.clientY); setDrag({ kind: 'move', id: h.id, idx: i, x: p.x, y: p.y, sx: p.x, sy: p.y }); }}
            style={{ position: 'absolute', left: h.x - w / 2, top: h.y - w / 2, width: w, zIndex: 2 + h.z, cursor: 'grab', opacity: drag?.idx === i ? 0.3 : 1, filter: sel === i ? 'drop-shadow(0 0 16px #fff59a)' : 'drop-shadow(0 10px 8px rgba(0,0,0,.25))' }}>
            <img src={it.img} alt={it.name} draggable={false} style={{ width: '100%', transform: h.flip ? 'scaleX(-1)' : undefined, pointerEvents: 'none' }} />
          </motion.div>
        );
      })}
      {/* Otti lives here */}
      <motion.div animate={{ left: ottiX - 140 }} transition={{ duration: 0.9, ease: 'easeInOut' }} style={{ position: 'absolute', top: 360, zIndex: 50 }}>
        <Otti size={280} mood={mood} hat={profile.hat ? `assets/decor/${profile.hat}.webp` : undefined} onClick={() => { sfx('giggle'); playMood('laugh', 1400); speakLine(PHRASES.tickle); }} />
      </motion.div>
      <SpeechBubble x={Math.min(1000, ottiX + 100)} y={380} maxWidth={520} fontSize={28} />

      {/* selection tools */}
      <AnimatePresence>
        {sel !== null && profile.house[sel] && (
          <motion.div initial={{ y: -100 }} animate={{ y: 0 }} exit={{ y: -120 }} className="glass" style={{ position: 'absolute', top: 120, left: '50%', translate: '-50% 0', display: 'flex', gap: 14, padding: 12, zIndex: 70 }}>
            <button className="btn3d white" style={{ fontSize: 26 }} onClick={() => adjust((p) => { p.scale = Math.min(1.8, p.scale + 0.15); })}>גדול יותר</button>
            <button className="btn3d white" style={{ fontSize: 26 }} onClick={() => adjust((p) => { p.scale = Math.max(0.5, p.scale - 0.15); })}>קטן יותר</button>
            <button className="btn3d white" style={{ fontSize: 26 }} onClick={() => adjust((p) => { p.flip = !p.flip; })}>הפוך</button>
            <button className="btn3d orange" style={{ fontSize: 26 }} onClick={() => { updateProfile((pr) => { pr.house.splice(sel, 1); }); setSel(null); sfx('whoosh'); }}>לארגז</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* toy box drawer */}
      <div style={{ position: 'absolute', left: 140, right: 140, bottom: 0, height: 180, borderRadius: '40px 40px 0 0', background: 'linear-gradient(180deg,#c98a4b,#8c5427)', border: '6px solid #fff', borderBottom: 'none', zIndex: 60, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', gap: 10, position: 'absolute', top: -58, right: 40 }}>
          {(['decor', 'hats', 'album'] as const).map((t) => (
            <button key={t} onClick={() => { sfx('tap'); setTab(t); if (t === 'hats') say(UI.houseHats); }} className={'btn3d ' + (tab === t ? 'orange' : 'white')} style={{ fontSize: 24, padding: '8px 22px' }}>
              {t === 'decor' ? 'פריטים' : t === 'hats' ? 'כובעים' : 'מדליות ומדבקות'}
            </button>
          ))}
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 16, padding: '0 24px', overflowX: 'auto', direction: 'rtl' }}>
          {tab === 'decor' && (decor.length ? decor.map((it) => {
            const placed = placedIds.includes(it.id);
            return (
              <motion.div key={it.id} whileHover={{ y: -6 }} onPointerDown={(e) => { if (placed) return; const p = clientToStage(e.clientX, e.clientY); setDrag({ kind: 'new', id: it.id, x: p.x, y: p.y, sx: p.x, sy: p.y }); sfx('pick'); }}
                style={{ flex: '0 0 130px', height: 140, borderRadius: 24, background: placed ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.88)', display: 'grid', placeItems: 'center', cursor: placed ? 'default' : 'grab', position: 'relative' }}>
                <img src={it.img} alt={it.name} draggable={false} style={{ width: 100, height: 100, objectFit: 'contain', opacity: placed ? 0.35 : 1, pointerEvents: 'none' }} />
                <div style={{ position: 'absolute', bottom: 2, fontSize: 18, fontWeight: 700, color: 'var(--ink)' }}>{it.name}</div>
              </motion.div>
            );
          }) : <div className="outline-text" style={{ fontSize: 28 }}>עוד אין פריטים – אוספים אותם בתחנות ובתיבות האוצר!</div>)}
          {tab === 'hats' && (
            <>
              <motion.div whileTap={{ scale: 0.9 }} onClick={() => putOnHat(undefined)} style={{ flex: '0 0 130px', height: 140, borderRadius: 24, background: 'rgba(255,255,255,.88)', display: 'grid', placeItems: 'center', cursor: 'pointer', fontSize: 24, fontWeight: 700, color: 'var(--ink)' }}>בלי כובע</motion.div>
              {hats.map((it) => (
                <motion.div key={it.id} whileTap={{ scale: 0.9 }} onClick={() => putOnHat(it.id)} style={{ flex: '0 0 130px', height: 140, borderRadius: 24, background: profile.hat === it.id ? '#fff59a' : 'rgba(255,255,255,.88)', display: 'grid', placeItems: 'center', cursor: 'pointer', position: 'relative' }}>
                  <img src={it.img} alt={it.name} style={{ width: 100, height: 100, objectFit: 'contain' }} />
                  <div style={{ position: 'absolute', bottom: 2, fontSize: 18, fontWeight: 700, color: 'var(--ink)' }}>{it.name}</div>
                </motion.div>
              ))}
              {!hats.length && <div className="outline-text" style={{ fontSize: 28 }}>כובעים מקבלים בסוף תחנות!</div>}
            </>
          )}
          {tab === 'album' && (
            <>
              {profile.medals.filter((m) => m.startsWith('medal')).map((m) => (
                <div key={m} style={{ flex: '0 0 110px', textAlign: 'center' }}><img src="assets/props/medal.webp" alt="" style={{ width: 90 }} /><div style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>{m === 'medal-story' ? 'גביע' : 'מדליה'}</div></div>
              ))}
              {STICKERS.map((s) => {
                const has = profile.stickers.includes(s.id);
                return (
                  <div key={s.id} title={s.name} style={{ flex: '0 0 110px', height: 120, borderRadius: '50%', background: has ? 'radial-gradient(circle,#fff,#ffe9a8)' : 'rgba(255,255,255,.2)', border: has ? '4px dashed #ff5d9e' : '4px dashed rgba(255,255,255,.5)', display: 'grid', placeItems: 'center' }}>
                    {has ? <img src={s.img} alt={s.name} style={{ width: 80, height: 80, objectFit: 'contain' }} /> : <span style={{ color: '#fff', fontSize: 40, fontWeight: 700 }}>?</span>}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
      {/* drag ghost */}
      {drag && (() => { const it = itemById(drag.id); return it ? <img src={it.img} alt="" style={{ position: 'absolute', left: drag.x - 80, top: drag.y - 80, width: 160, zIndex: 90, pointerEvents: 'none', filter: 'drop-shadow(0 16px 12px rgba(0,0,0,.35))' }} /> : null; })()}

      <div style={{ position: 'absolute', left: 20, top: 18, display: 'flex', gap: 14, zIndex: 80 }}>
        <RoundButton icon={Icon.home} label="חזרה למפה" color="orange" onClick={() => { narrator.stop(); go('map'); }} />
        <ProfileChip profile={profile} />
      </div>
      <div className="wood title-plaque" style={{ position: 'absolute', right: 30, top: 20, padding: '8px 30px', fontSize: 40, zIndex: 80 }}>הבית של אותי</div>
    </div>
  );
}
