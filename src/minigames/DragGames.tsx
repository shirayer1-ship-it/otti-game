/**
 * Drag & build engines (every drag also works by tapping):
 *  Drag (token→picture, heal a letter with a vowel mark, feed a monster, word→planet),
 *  Build (syllables / letters / sentence words into slots; lab tubes, wagons, drums, meteors, scoops, books),
 *  Sort (two cones / baskets), StoryOrder (story pictures in order).
 */
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Token, Round } from '../game/types';
import type { Skin } from '../stations/stations';
import { useEngine, useRounds, TokenFace, PromptBar, Progress, skinColor, elPt, Pt, hear, near, useDrag, TokenContent, sleep, fitFont } from './core';
import { useActRounds } from './ChoiceGames';
import { PictureFrame, Plaque } from './Stimulus';
import { soundGroup, VowelId } from '../content/niqqud';
import { sfx } from '../audio/sfx';
import { fx } from '../animations/fx';
import { narrator } from '../audio/narrator';
import { UI } from '../content/uiLines';
import { shuffle } from '../utils/rng';
import { STORIES } from '../content/stories';

// ================================================================ DRAG
export function DragGame() {
  const { act } = useEngine();
  const mode: string = act.props?.mode ?? 'token-to-target';
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 1800 });
  const [healed, setHealed] = useState<Token | null>(null);
  const [chew, setChew] = useState(0);
  const [reject, setReject] = useState(0);
  const targetRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const receiverRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setHealed(null); }, [api?.key]);

  const singleReceiver = mode === 'heal' || mode === 'feed';
  const judge = (tok: Token, targetId: string | null, at: Pt) => {
    if (!api || api.locked) return;
    let ok: boolean;
    if (singleReceiver) {
      if (mode === 'heal') {
        // vowels that sound the same are both accepted – the child can't tell them apart by ear
        ok = soundGroup(api.round.target.meta!.vowel as VowelId).includes(tok.meta?.vowel);
      } else ok = api.isTarget(tok);
      if (ok) {
        if (mode === 'heal') {
          const cons: string = api.round.data!.consonant;
          const v = tok.meta!.vowel as VowelId;
          const sylText = v === 'shuruk' ? cons + 'וּ' : cons + tok.text.replace('◌', '');
          setHealed({ ...api.round.data!.syllable, text: sylText });
          fx.hearts(at.x, at.y - 60, 10);
        } else { setChew((c) => c + 1); sfx('crunch'); }
      } else if (mode === 'feed') { setReject((r) => r + 1); }
    } else ok = targetId === api.round.target.id;
    const say = mode === 'heal' ? api.round.data!.syllable : mode === 'feed' ? tok : api.round.data?.word ?? api.round.data?.drag;
    api.answer(ok, at, { token: ok ? say : undefined });
  };

  const { drag, start } = useDrag((id, at) => {
    if (!api) return;
    const tok = singleReceiver ? api.round.options.find((o) => o.id === id)! : (api.round.data?.drag ?? api.round.data?.word);
    if (singleReceiver) {
      const c = elPt(receiverRef.current);
      if (near(at, c, 200)) judge(tok, null, c); else sfx('drop');
    } else {
      const hit = Object.entries(targetRefs.current).find(([, el]) => el && near(at, elPt(el), 150));
      if (hit) judge(tok, hit[0], elPt(hit[1])); else sfx('drop');
    }
  });

  if (!api) return null;
  const r = api.round;
  const planet = act.props?.skin === 'planet';
  const mirror = act.props?.skin === 'mirror';
  const monsterIdx = (api.index % 3) + 1;
  return (
    <div className="layer">
      <PromptBar api={api} />
      <AnimatePresence mode="wait">
        <motion.div key={api.key} className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          {singleReceiver ? (
            <>
              {/* receiver */}
              <div ref={receiverRef} style={{ position: 'absolute', left: 560, top: 130, width: 480, height: 420, display: 'grid', placeItems: 'center' }}>
                {mode === 'heal' ? (
                  <motion.div animate={healed ? { rotate: [0, -6, 6, 0], scale: [1, 1.1, 1] } : { rotate: [-1.5, 1.5, -1.5] }} transition={healed ? { duration: 0.8 } : { repeat: Infinity, duration: 2 }}
                    style={{ position: 'relative', width: 420, height: 380, display: 'grid', placeItems: 'center' }}>
                    <svg viewBox="0 0 420 380" width="420" height="380" style={{ position: 'absolute', inset: 0 }}>
                      {mirror ? <>
                        <ellipse cx="210" cy="190" rx="170" ry="185" fill="#f7c948" stroke="#b9851c" strokeWidth="6" />
                        <ellipse cx="210" cy="190" rx="145" ry="160" fill={healed ? '#e9fbff' : '#cfe2ea'} />
                      </> : <>
                        <rect x="10" y="60" width="44" height="300" rx="14" fill="#f5a3c7" stroke="#fff" strokeWidth="4" />
                        <rect x="366" y="170" width="44" height="190" rx="14" fill="#f5a3c7" stroke="#fff" strokeWidth="4" />
                        <ellipse cx="120" cy="150" rx="70" ry="36" fill="#fff" />
                      </>}
                    </svg>
                    <motion.div className="nq" key={healed ? 'h' : 's'} initial={{ scale: 0.6 }} animate={healed ? { scale: 1, y: [0, -30, 0] } : { scale: 1, rotate: [-3, 3, -3] }} transition={healed ? {} : { repeat: Infinity, duration: 1.6 }}
                      style={{ position: 'absolute', left: 0, right: 0, top: mirror ? 10 : -10, textAlign: 'center', fontSize: 270, lineHeight: 1.2, fontWeight: 700, color: healed ? '#8a3ffc' : '#8f86a3', textShadow: healed ? '0 0 30px #fff59a' : 'none' }}>
                      {healed ? healed.text : r.data!.consonant}
                    </motion.div>
                    {!mirror && <svg viewBox="0 0 420 380" width="420" height="380" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                      <path d="M40 250 Q 210 200 390 250 L 390 330 Q 210 350 40 330 Z" fill="#8ad8ff" stroke="#fff" strokeWidth="6" />
                      <path d="M70 262 Q 210 228 360 262" stroke="#fff" strokeWidth="5" fill="none" strokeDasharray="10 12" />
                      <rect x="40" y="330" width="350" height="26" rx="10" fill="#f5a3c7" />
                    </svg>}
                    {!healed && !mirror && <div style={{ position: 'absolute', right: 70, top: 60, fontSize: 40, color: '#5ccf4a', fontWeight: 700 }}>
                      <svg width="70" height="70" viewBox="0 0 24 24"><rect x="10" y="2" width="4" height="15" rx="2" fill="#fff" stroke="#ff5d7a" strokeWidth="1.5" /><circle cx="12" cy="19" r="3.5" fill="#ff5d7a" /></svg>
                    </div>}
                  </motion.div>
                ) : (
                  <motion.div key={reject} animate={reject ? { rotate: [0, -10, 10, -6, 0] } : chew ? { scaleY: [1, 0.85, 1.1, 1] } : { y: [0, -10, 0] }} transition={reject || chew ? { duration: 0.6 } : { repeat: Infinity, duration: 1.6 }}>
                    <img src={`assets/props/monster${monsterIdx}.webp`} alt="" style={{ width: 380, filter: 'drop-shadow(0 16px 12px rgba(0,0,0,.3))' }} />
                  </motion.div>
                )}
              </div>
              {/* draggable options */}
              <div style={{ position: 'absolute', top: 600, left: 220, right: 60, display: 'flex', justifyContent: 'center', gap: 40 }}>
                {r.options.map((t, i) => (
                  <motion.div key={t.id} initial={{ y: 200 }} animate={{ y: 0, opacity: drag?.id === t.id ? 0.25 : 1 }} transition={{ delay: i * 0.08 }}>
                    <TokenFace t={t} skin={mode === 'heal' ? 'tube' : 'scoop'} w={200} h={mode === 'heal' ? 230 : 190} color={skinColor(i + 1)}
                      hint={(mode === 'heal' ? soundGroup(r.target.meta!.vowel).includes(t.meta?.vowel) : api.isTarget(t)) ? api.hint : 0}
                      onTap={(e) => { if (api.locked) return; start(t.id, e); }} />
                  </motion.div>
                ))}
              </div>
            </>
          ) : (
            <>
              {/* drop targets (pictures) */}
              <div style={{ position: 'absolute', top: 140, left: 220, right: 60, display: 'flex', justifyContent: 'center', gap: 60 }}>
                {r.options.map((t, i) => (
                  <motion.div key={t.id} ref={(el) => { targetRefs.current[t.id] = el; }} initial={{ scale: 0 }} animate={{ scale: 1, y: planet ? [0, -10, 0] : 0 }} transition={{ delay: i * 0.1, y: { repeat: Infinity, duration: 3 } }}
                    onClick={() => { if (!api.locked) judge(r.data?.drag ?? r.data?.word, t.id, elPt(targetRefs.current[t.id])); }}>
                    <TokenFace t={t} skin={planet ? 'planet' : 'card'} w={290} h={290} color={skinColor(i + 2)} pad={planet ? 0.6 : 0.85} hint={api.isTarget(t) ? api.hint : 0} dim={api.hint === 2 && !api.isTarget(t)} />
                  </motion.div>
                ))}
              </div>
              <div style={{ position: 'absolute', top: 560, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
                <motion.div animate={{ y: [0, -12, 0], opacity: drag ? 0.25 : 1 }} transition={{ repeat: Infinity, duration: 1.6 }}>
                  {(() => {
                    const d: Token = r.data?.drag ?? r.data?.word;
                    return <TokenFace t={d} skin={d.kind === 'letter' ? 'bubble' : 'sign'} w={d.kind === 'letter' ? 230 : 330} h={d.kind === 'letter' ? 230 : 250} color="#ffd23f" onTap={(e) => { if (!api.locked) start('drag', e); }} />;
                  })()}
                </motion.div>
              </div>
              <div className="outline-text" style={{ position: 'absolute', bottom: 70, left: 0, right: 0, textAlign: 'center', fontSize: 24 }}>גוררים – או לוחצים על התמונה הנכונה</div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
      {/* drag ghost */}
      {drag && (() => {
        const tok = singleReceiver ? r.options.find((o) => o.id === drag.id) : (r.data?.drag ?? r.data?.word);
        if (!tok) return null;
        return (
          <div style={{ position: 'absolute', left: drag.x - drag.ox - 100, top: drag.y - drag.oy - 100, zIndex: 40, pointerEvents: 'none', transform: 'scale(1.1) rotate(-4deg)' }}>
            <TokenFace t={tok} skin={singleReceiver ? (mode === 'heal' ? 'tube' : 'scoop') : tok.kind === 'letter' ? 'bubble' : 'sign'} w={200} h={200} color="#ffd23f" />
          </div>
        );
      })()}
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ BUILD
export function BuildGame() {
  const { act } = useEngine();
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 2400 });
  const [placed, setPlaced] = useState<Token[]>([]);
  const [shake, setShake] = useState<string | null>(null);
  const [complete, setComplete] = useState(false);
  const slotsRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setPlaced([]); setComplete(false); }, [api?.key]);
  const skin: Skin = act.props?.skinOverride === 'bucket' ? 'mound' : act.skin ?? 'tube';
  const sentence = !!act.props?.sentence;
  const tapOrder = !!act.props?.tapOrder;

  const tryPlace = (t: Token, at: Pt) => {
    if (!api || api.locked || complete) return;
    const need = api.round.targets![placed.length];
    if (!need) return;
    if (t.text === need.text) {
      const np = [...placed, t];
      setPlaced(np);
      sfx(skin === 'drum' ? 'drop' : skin === 'wagon' ? 'choo' : 'build');
      hear(t);
      fx.burst(at.x, at.y, 'sparkle', 14);
      if (np.length === api.round.targets!.length) {
        setComplete(true);
        setTimeout(() => {
          if (skin === 'wagon') sfx('choo');
          api.answer(true, elPt(slotsRef.current), { token: sentence ? api.round.target : api.round.target });
        }, 600);
      }
    } else {
      setShake(t.id); setTimeout(() => setShake(null), 500);
      api.answer(false, at);
    }
  };
  const { drag, start } = useDrag((id, at) => {
    const t = api?.round.options.find((o) => o.id === id);
    if (!t) return;
    if (at.y < 560) tryPlace(t, at); else sfx('drop');
  });

  if (!api) return null;
  const r = api.round;
  const targets = r.targets!;
  const n = targets.length;
  const slotW = sentence ? Math.min(250, 1100 / n) : Math.min(230, 1000 / n);
  const nextNeed = targets[placed.length];
  const pic: string | undefined = r.data?.picture?.image ?? r.data?.picture;
  const stack = skin === 'scoop';
  return (
    <div className="layer">
      <PromptBar api={api} extra={!sentence && api.hint >= 1 ? <Plaque text={r.target.text} size={50} /> : undefined} />
      <AnimatePresence mode="wait">
        <motion.div key={api.key} className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          {pic && <motion.div initial={{ scale: 0 }} animate={complete ? { scale: 1.25, rotate: [0, -8, 8, 0] } : { scale: 1 }} style={{ position: 'absolute', left: stack ? 1180 : 1240, top: stack ? 160 : 120 }}><PictureFrame src={pic} size={210} /></motion.div>}
          {/* slots */}
          <motion.div ref={slotsRef} animate={complete && skin === 'wagon' ? { x: [-0, -1800] } : complete ? { scale: [1, 1.06, 1] } : {}} transition={complete && skin === 'wagon' ? { delay: 0.8, duration: 1.6, ease: 'easeIn' } : { duration: 0.6 }}
            style={{ position: 'absolute', top: stack ? 330 - n * 80 : 200, left: stack ? 600 : 160, right: stack ? 600 : 160, display: 'flex', flexDirection: stack ? 'column-reverse' : 'row', justifyContent: 'center', alignItems: 'center', gap: stack ? 0 : 16, direction: 'rtl' }}>
            {skin === 'wagon' && <img src="assets/props/train.webp" alt="" style={{ height: 230, order: -1 }} />}
            {targets.map((t, i) => {
              const filled = placed[i];
              return (
                <div key={i} style={{ position: 'relative', width: stack ? 260 : slotW, height: stack ? 100 : sentence ? 150 : 230, marginTop: stack ? -20 : 0 }}>
                  {filled ? (
                    <motion.div initial={{ scale: 0.3, y: -60 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}
                      onPointerDown={() => hear(filled)} style={{ cursor: 'pointer' }}>
                      {sentence
                        ? <div className="nq" style={{ height: 130, display: 'grid', placeItems: 'center', background: '#fff', borderRadius: 26, border: '5px solid #8a3ffc', fontSize: fitFont(filled.text, 80), fontWeight: 700, color: 'var(--ink)', padding: '0 10px' }}>{filled.text}</div>
                        : <TokenFace t={filled} skin={stack ? 'scoop' : skin} w={stack ? 260 : slotW} h={stack ? 140 : 230} color={skinColor(i)} />}
                    </motion.div>
                  ) : (
                    <motion.div animate={i === placed.length ? { opacity: [0.5, 1, 0.5] } : {}} transition={{ repeat: Infinity, duration: 1.4 }}
                      style={{ position: 'absolute', inset: stack ? '10px 20px' : 8, borderRadius: 26, border: '6px dashed rgba(255,255,255,.95)', background: 'rgba(255,255,255,.22)' }} />
                  )}
                </div>
              );
            })}
          </motion.div>
          {stack && <svg style={{ position: 'absolute', left: 660, top: 330 }} width="280" height="260" viewBox="0 0 280 260"><path d="M10 10 L270 10 L140 250 Z" fill="#e8a65a" stroke="#fff" strokeWidth="6" />{[40, 80, 120, 160].map((y) => <path key={y} d={`M${10 + y * 0.54} ${y} L${270 - y * 0.54} ${y}`} stroke="#b97a35" strokeWidth="3" />)}</svg>}
          {/* pieces */}
          <div style={{ position: 'absolute', top: 600, left: 220, right: 60, display: 'flex', justifyContent: 'center', gap: 26, flexWrap: 'wrap' }}>
            {r.options.map((t, i) => {
              const used = placed.includes(t);
              if (used) return <div key={t.id} style={{ width: sentence ? 220 : 180 }} />;
              const isNext = nextNeed && t.text === nextNeed.text;
              return (
                <motion.div key={t.id} initial={{ y: 200, rotate: (i % 2 ? 1 : -1) * 6 }} animate={shake === t.id ? { x: [0, -16, 16, -10, 0], y: 0 } : { y: 0, opacity: drag?.id === t.id ? 0.25 : 1 }} transition={{ delay: shake ? 0 : i * 0.07 }}>
                  <TokenFace t={t} skin={sentence ? 'speech' : stack ? 'scoop' : skin === 'mound' ? 'shell' : skin} w={sentence ? 230 : 180} h={sentence ? 150 : skin === 'tube' ? 210 : 180} color={skinColor(i + 3)}
                    hint={isNext ? api.hint : 0}
                    onTap={(e) => {
                      if (tapOrder || !e.pointerType) { tryPlace(t, elPt(e.currentTarget)); return; }
                      // tap = place directly (accessible); press-and-move = drag
                      const sx = e.clientX, sy = e.clientY;
                      const el = e.currentTarget;
                      const upHandler = (ev: PointerEvent) => { window.removeEventListener('pointerup', upHandler); if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 12) tryPlace(t, elPt(el)); };
                      window.addEventListener('pointerup', upHandler);
                      start(t.id, e);
                    }} />
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>
      {drag && (() => {
        const t = r.options.find((o) => o.id === drag.id);
        if (!t) return null;
        return <div style={{ position: 'absolute', left: drag.x - drag.ox - 90, top: drag.y - drag.oy - 90, zIndex: 40, pointerEvents: 'none', transform: 'scale(1.1)' }}>
          <TokenFace t={t} skin={sentence ? 'speech' : stack ? 'scoop' : skin === 'mound' ? 'shell' : skin} w={sentence ? 230 : 180} h={sentence ? 150 : 180} color="#ffd23f" />
        </div>;
      })()}
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ SORT
export function SortGame() {
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 1800 });
  const [sorted, setSorted] = useState<Record<string, string>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  const binRefs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => { setSorted({}); setSel(null); }, [api?.key]);
  const place = (id: string, bin: number) => {
    if (!api || api.locked) return;
    const t = api.round.options.find((o) => o.id === id)!;
    const bins: Token[] = api.round.data!.bins;
    const at = elPt(binRefs.current[bin]);
    if (t.meta?.bin === bins[bin].meta!.vowel) {
      const ns = { ...sorted, [id]: bins[bin].meta!.vowel };
      setSorted(ns); setSel(null); sfx('drop'); fx.burst(at.x, at.y - 80, 'sparkle', 12);
      if (Object.keys(ns).length === api.round.options.length) { narrator.say(UI.sortDone); api.answer(true, at, { silent: true }); }
    } else { setWrong(id); setTimeout(() => setWrong(null), 500); setSel(null); api.answer(false, at); }
  };
  const { drag, start } = useDrag((id, at) => {
    const b = binRefs.current.findIndex((el) => el && near(at, elPt(el), 200));
    if (b >= 0) place(id, b); else setSel(id);
  });
  if (!api) return null;
  const bins: Token[] = api.round.data!.bins;
  const remaining = api.round.options.filter((o) => !sorted[o.id]);
  return (
    <div className="layer">
      <PromptBar api={api} />
      <div style={{ position: 'absolute', top: 140, left: 240, right: 80, display: 'flex', justifyContent: 'center', gap: 24, flexWrap: 'wrap' }} key={api.key}>
        {remaining.map((t, i) => (
          <motion.div key={t.id} layout initial={{ scale: 0 }} animate={wrong === t.id ? { x: [0, -14, 14, 0] } : { scale: sel === t.id ? 1.12 : 1, opacity: drag?.id === t.id ? 0.3 : 1 }}>
            <TokenFace t={t} skin="scoop" w={170} h={160} color={skinColor(i)} hint={sel === t.id ? 1 : 0} onTap={(e) => { hear(t); setSel(t.id); start(t.id, e); }} />
          </motion.div>
        ))}
      </div>
      <div style={{ position: 'absolute', top: 470, left: 240, right: 80, display: 'flex', justifyContent: 'center', gap: 220 }}>
        {bins.map((b, i) => (
          <div key={b.id} ref={(el) => { binRefs.current[i] = el; }} onClick={() => sel && place(sel, i)} style={{ position: 'relative', width: 300, height: 360, cursor: 'pointer' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, display: 'flex', flexWrap: 'wrap-reverse', justifyContent: 'center', gap: 4, height: 150, alignContent: 'flex-start' }}>
              {api.round.options.filter((o) => sorted[o.id] === b.meta!.vowel).map((o, k) => (
                <motion.div key={o.id} initial={{ y: -100, scale: 0.4 }} animate={{ y: 0, scale: 0.55 }} style={{ margin: -30 }}><TokenFace t={o} skin="scoop" w={170} h={150} color={skinColor(k + i)} /></motion.div>
              ))}
            </div>
            <svg width="300" height="230" viewBox="0 0 300 230" style={{ position: 'absolute', bottom: 0 }}><path d="M10 10 L290 10 L150 225 Z" fill="#e8a65a" stroke="#fff" strokeWidth="7" />{[40, 80, 120].map((y) => <path key={y} d={`M${10 + y * 0.65} ${y} L${290 - y * 0.65} ${y}`} stroke="#b97a35" strokeWidth="3" />)}</svg>
            <div className="nq" style={{ position: 'absolute', bottom: 120, left: 105, width: 90, height: 90, borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center', fontSize: 110, lineHeight: 1, color: '#8a3ffc', fontWeight: 700, border: '5px solid #ff5d9e', overflow: 'hidden' }}>{b.text}</div>
            <div className="outline-text nq" style={{ position: 'absolute', bottom: -50, left: 0, right: 0, textAlign: 'center', fontSize: 34, fontWeight: 700 }}>{b.say}</div>
          </div>
        ))}
      </div>
      {drag && (() => { const t = api.round.options.find((o) => o.id === drag.id); return t ? <div style={{ position: 'absolute', left: drag.x - 85, top: drag.y - 80, zIndex: 40, pointerEvents: 'none' }}><TokenFace t={t} skin="scoop" w={170} h={160} color="#ffd23f" /></div> : null; })()}
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ STORY ORDER
export function StoryOrderGame() {
  const { act } = useEngine();
  const story = STORIES.find((s) => s.id === act.props?.story) ?? STORIES[0];
  const rounds = useMemo<Round[]>(() => {
    const pages = story.pages.slice(0, 4).map((p, i): Token => ({ id: 'pg' + i, kind: 'picture', text: p.text, say: p.text, image: p.image, meta: { index: i } }));
    return [{ id: 'order', prompt: ['סדרו את התמונות לפי הסדר בסיפור'], target: { id: 'story', kind: 'text', text: story.title }, targets: pages, options: shuffle(pages), skills: ['skill:story-order', 'story:' + story.id] }];
  }, []);
  const api = useRounds(rounds, { successMs: 2200 });
  const [placed, setPlaced] = useState<Token[]>([]);
  const [shake, setShake] = useState<string | null>(null);
  if (!api) return null;
  const r = api.round;
  const tap = (t: Token, at: Pt) => {
    if (api.locked) return;
    const need = r.targets![placed.length];
    if (t.id === need.id) {
      const np = [...placed, t]; setPlaced(np); sfx('page'); hear(t);
      if (np.length === r.targets!.length) { narrator.say(UI.orderDone); api.answer(true, at, { silent: true }); }
    } else { setShake(t.id); setTimeout(() => setShake(null), 500); api.answer(false, at); }
  };
  const next = r.targets![placed.length];
  return (
    <div className="layer">
      <PromptBar api={api} />
      <div style={{ position: 'absolute', top: 130, left: 200, right: 60, display: 'flex', gap: 20, justifyContent: 'center', direction: 'rtl' }}>
        {r.targets!.map((_, i) => (
          <div key={i} style={{ width: 300, height: 220, borderRadius: 20, border: '6px dashed rgba(255,255,255,.9)', background: 'rgba(255,255,255,.2)', position: 'relative', overflow: 'hidden' }}>
            <div className="outline-text" style={{ position: 'absolute', top: 6, right: 12, fontSize: 40, fontWeight: 700, zIndex: 2 }}>{i + 1}</div>
            {placed[i] && <motion.img initial={{ scale: 0.4 }} animate={{ scale: 1 }} src={placed[i].image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', top: 400, left: 200, right: 40, display: 'flex', gap: 18, justifyContent: 'center' }}>
        {r.options.filter((o) => !placed.includes(o)).map((t) => (
          <motion.div key={t.id} layout animate={shake === t.id ? { x: [0, -14, 14, 0] } : {}} onPointerDown={(e) => tap(t, elPt(e.currentTarget))}
            style={{ width: 280, borderRadius: 22, overflow: 'hidden', background: '#fff', border: '6px solid #fff', boxShadow: next?.id === t.id && api.hint ? '0 0 0 8px #ffd23f, 0 10px 20px rgba(0,0,0,.3)' : '0 10px 20px rgba(0,0,0,.3)', cursor: 'pointer' }}>
            <img src={t.image} alt="" style={{ width: '100%', height: 160, objectFit: 'cover', display: 'block' }} />
            <div className="nq" style={{ fontSize: 22, padding: '4px 10px', color: 'var(--ink)', textAlign: 'center' }}>{t.text}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export { TokenContent, sleep };
