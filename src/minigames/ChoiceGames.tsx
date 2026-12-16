/**
 * "Pick the right one" engines, each with its own world and physics:
 * Choice (skins), Pop (balloons / bubbles / leaves / shells), Catch, Fishing, Fly (spaceship), Race, Jump, Maze.
 */
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Token, Round } from '../game/types';
import type { Skin } from '../stations/stations';
import { activeProfile } from '../progress/store';
import { useEngine, useRounds, TokenFace, PromptBar, Progress, skinColor, elPt, Pt, hear, sleep, TokenContent, fitFont } from './core';
import { Stimulus, PictureFrame, Plaque } from './Stimulus';
import { Otti, OttiMood } from '../characters/Otti';
import { sfx } from '../audio/sfx';
import { fx } from '../animations/fx';
import { narrator } from '../audio/narrator';
import { UI } from '../content/uiLines';
import { rand, randInt } from '../utils/rng';

export function useActRounds(): Round[] {
  const { act } = useEngine();
  return useMemo(() => act.rounds?.(activeProfile()) ?? [], []);
}

const tapOf = (api: ReturnType<typeof useRounds>, t: Token, extra?: () => void) => (e: React.PointerEvent | React.MouseEvent) => {
  if (!api || api.locked) return;
  if (api.hint === 2 && !api.isTarget(t)) return;
  sfx('tap');
  extra?.();
  api.answer(api.isTarget(t), elPt(e.currentTarget as Element), { token: t });
};

// ================================================================ CHOICE
export function ChoiceGame() {
  const { act } = useEngine();
  const rounds = useActRounds();
  const [alive, setAlive] = useState<string | null>(null);
  const api = useRounds(rounds, { successMs: act.props?.alive ? 2300 : 1500 });
  if (!api) return null;
  const skin: Skin = act.skin ?? 'card';
  const opts = api.round.options;
  const n = opts.length;
  const pics = opts.some((o) => o.kind === 'picture');
  const isSentence = opts[0]?.kind === 'sentence';
  const w = isSentence ? 520 : n <= 3 ? 270 : n === 4 ? 240 : 210;
  const h = isSentence ? 150 : skin === 'sign' ? 220 : skin === 'bed' ? 230 : w;
  const customer = skin === 'customer';
  return (
    <div className="layer">
      <PromptBar api={api} />
      <AnimatePresence mode="wait">
        <motion.div key={api.key} className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
          <div style={{ position: 'absolute', top: 130, left: 0, right: 0, height: 330, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 30 }}>
            {customer ? (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
                <motion.img src={`assets/props/cust${(api.index % 4) + 1}.webp`} initial={{ x: 400 }} animate={{ x: 0 }} transition={{ type: 'spring', stiffness: 80 }} style={{ height: 320 }} alt="" />
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5 }} style={{ marginBottom: 180 }}>
                  <Stimulus api={api} size={260} />
                </motion.div>
              </div>
            ) : <Stimulus api={api} size={300} />}
          </div>
          <div style={{ position: 'absolute', top: isSentence ? 470 : 500, left: 230, right: 60, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: isSentence ? 18 : 34 }}>
            {opts.map((t, i) => (
              <motion.div key={t.id} initial={{ y: 200, opacity: 0, rotate: rand(-10, 10) }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ delay: 0.1 + i * 0.08, type: 'spring', stiffness: 220, damping: 16 }}>
                <motion.div whileHover={{ y: -8 }} className={skin === 'balloon' || skin === 'scoop' ? 'float-y' : ''} style={{ animationDelay: `${i * 0.4}s` }}>
                  <TokenFace t={t} skin={pics ? 'card' : skin} w={w} h={h} color={skinColor(i + api.index)} hint={api.isTarget(t) ? api.hint : 0} dim={api.hint === 2 && !api.isTarget(t)}
                    onTap={tapOf(api, t, () => { if (act.props?.alive && api.isTarget(t) && t.image) setAlive(t.image); })} pad={pics ? 0.82 : 0.66}>
                    {t.meta?.sample && <div className="nq" style={{ position: 'absolute', bottom: 10, fontSize: 44, color: '#8a3ffc' }}>{t.meta.sample}</div>}
                  </TokenFace>
                </motion.div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
      <AnimatePresence>
        {alive && (
          <motion.div key="alive" className="layer" style={{ display: 'grid', placeItems: 'center', pointerEvents: 'none', zIndex: 25 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onAnimationComplete={() => setTimeout(() => setAlive(null), 1500)}>
            <motion.img src={alive} alt="" initial={{ scale: 0.3, y: 200 }} animate={{ scale: [0.3, 1.4, 1.2], y: [200, -40, 0], rotate: [0, -12, 12, -8, 8, 0] }} transition={{ duration: 1.3 }}
              style={{ width: 420, filter: 'drop-shadow(0 0 40px rgba(255,240,150,.9))' }} />
          </motion.div>
        )}
      </AnimatePresence>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ POP (balloons / bubbles / leaves / shells)
export function PopGame() {
  const { act } = useEngine();
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 1300 });
  const [popped, setPopped] = useState<string[]>([]);
  useEffect(() => setPopped([]), [api?.key]);
  if (!api) return null;
  const skin: Skin = act.skin ?? 'balloon';
  const opts = api.round.options;
  const falling = skin === 'leaf';
  const sand = skin === 'shell';
  const size = skin === 'shell' ? 210 : skin === 'leaf' ? 200 : 200;
  return (
    <div className="layer">
      <PromptBar api={api} extra={api.round.data?.mark ? <MiniMark api={api} /> : undefined} />
      {sand && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 380, background: 'linear-gradient(180deg, rgba(255,230,170,0), rgba(255,226,160,.5))' }} />}
      <div className="layer" key={api.key}>
        {opts.map((t, i) => {
          const lane = (i + 0.5) / opts.length;
          const x = 260 + lane * 1180 - size / 2;
          if (popped.includes(t.id)) return null;
          const dur = 7 + (i % 3) * 1.3;
          const anim = sand
            ? { initial: { y: 140, opacity: 0 }, animate: { y: [140, 0, 0], opacity: 1, rotate: [0, -3, 3, 0] }, transition: { duration: 1.2 + i * 0.2, rotate: { repeat: Infinity, duration: 3 } } }
            : falling
              ? { initial: { y: -260 }, animate: { y: [-260, 860], x: [0, 60, -40, 30, 0], rotate: [0, 20, -20, 10, 0] }, transition: { duration: dur * 1.2, repeat: Infinity, ease: 'linear' as const, delay: -((i + 0.6) / opts.length) * dur } }
              : { initial: { y: 960 }, animate: { y: [960, -300], x: [0, 30, -30, 20, 0] }, transition: { duration: dur, repeat: Infinity, ease: 'linear' as const, delay: -((i + 0.5) / opts.length) * dur * 0.8 } };
          return (
            <motion.div key={t.id} {...anim} style={{ position: 'absolute', left: x, top: sand ? 520 + (i % 2) * 120 : 0, zIndex: 5 }}>
              <TokenFace t={t} skin={skin} w={size} h={skin === 'balloon' ? size * 1.15 : size} color={skinColor(i + api.index * 2)} hint={api.isTarget(t) ? api.hint : 0} dim={api.hint === 2 && !api.isTarget(t)}
                onTap={(e) => {
                  if (api.locked) return;
                  const ok = api.isTarget(t);
                  const p = elPt(e.currentTarget);
                  if (ok) { setPopped((pp) => [...pp, t.id]); sfx(skin === 'bubble' ? 'bubble' : skin === 'shell' ? 'sparkle' : 'pop'); fx.burst(p.x, p.y, skin === 'bubble' ? 'bubble' : 'confetti', 30); }
                  else sfx('boing');
                  api.answer(ok, p, { token: t });
                }} />
            </motion.div>
          );
        })}
      </div>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

function MiniMark({ api }: { api: NonNullable<ReturnType<typeof useRounds>> }) {
  const v = api.round.data!.mark as Token;
  return <div className="nq" style={{ width: 84, height: 84, borderRadius: 20, background: '#fff', border: '5px solid #8a3ffc', display: 'grid', placeItems: 'center', fontSize: 96, lineHeight: 1, color: '#8a3ffc', fontWeight: 700 }}>{v.text}</div>;
}

// ================================================================ CATCH
export function CatchGame() {
  const { act } = useEngine();
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 1100 });
  const [bx, setBx] = useState(800);
  const bxRef = useRef(800);
  const [items, setItems] = useState<{ t: Token; x: number; y: number; v: number; caught?: boolean }[]>([]);
  const area = useRef<HTMLDivElement>(null);
  const starSkin = act.skin === 'star';

  // spawn items for each round
  useEffect(() => {
    if (!api) return;
    const opts = api.round.options;
    setItems(opts.map((t, i) => ({ t, x: 260 + ((i + 0.5) / opts.length) * 1140 + rand(-40, 40), y: 60 - i * 150 - rand(0, 60), v: rand(105, 135) })));
  }, [api?.key]);

  // physics (items live in a ref; React state is only a render snapshot)
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const apiRef = useRef(api);
  apiRef.current = api;
  useEffect(() => {
    let raf = 0, last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const a = apiRef.current;
      const next = itemsRef.current.map((it) => {
        if (it.caught) return it;
        let y = it.y + it.v * dt * (a?.hint === 2 && !a.isTarget(it.t) ? 1.5 : 1);
        if (y > 960) y = -200 - rand(0, 200);
        if (y > 690 && y < 760 && Math.abs(it.x - bxRef.current) < 110 && a && !a.locked) {
          if (a.isTarget(it.t)) { a.answer(true, { x: it.x, y: 700 }, { token: it.t }); sfx('pick'); return { ...it, y: 720, caught: true }; }
          a.answer(false, { x: it.x, y: 700 });
          return { ...it, y: -260 };
        }
        return { ...it, y };
      });
      itemsRef.current = next;
      setItems(next);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { bxRef.current = Math.max(200, bxRef.current - 70); setBx(bxRef.current); }
      if (e.key === 'ArrowRight') { bxRef.current = Math.min(1500, bxRef.current + 70); setBx(bxRef.current); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  if (!api) return null;
  const moveTo = (x: number) => { bxRef.current = Math.max(200, Math.min(1500, x)); setBx(bxRef.current); };
  return (
    <div ref={area} className="layer" onPointerMove={(e) => { if (e.buttons || e.pointerType === 'mouse') moveTo(toStageX(e)); }}
      onPointerDown={(e) => moveTo(toStageX(e))}>
      <PromptBar api={api} />
      {items.map((it, i) => (
        <div key={it.t.id} style={{ position: 'absolute', left: it.x - 90, top: it.y - 90, zIndex: 4 }}
          onPointerDown={(e) => { e.stopPropagation(); moveTo(it.x); }}>
          <TokenFace t={it.t} skin={starSkin ? 'star' : 'leaf'} w={180} h={180} color={skinColor(i + 2)} hint={api.isTarget(it.t) ? api.hint : 0} dim={api.hint === 2 && !api.isTarget(it.t)} />
        </div>
      ))}
      <motion.div animate={{ left: bx - 130 }} transition={{ type: 'spring', stiffness: 500, damping: 35 }} style={{ position: 'absolute', top: 680, width: 260, zIndex: 6, pointerEvents: 'none' }}>
        <img src="assets/props/bucket.webp" alt="" style={{ width: 260, filter: 'drop-shadow(0 10px 8px rgba(0,0,0,.3))' }} />
      </motion.div>
      <div className="outline-text" style={{ position: 'absolute', bottom: 70, right: 40, fontSize: 24, opacity: 0.9 }}>הזיזו את הסל עם האצבע או עם החצים</div>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}
import { clientToStage } from '../game/Stage';
const toStageX = (e: React.PointerEvent) => clientToStage(e.clientX, e.clientY).x;

// ================================================================ FISHING
export function FishingGame() {
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 1800 });
  const [hook, setHook] = useState<{ x: number; y: number; id?: string; up?: boolean } | null>(null);
  const [caught, setCaught] = useState<string | null>(null);
  useEffect(() => { setHook(null); setCaught(null); }, [api?.key]);
  if (!api) return null;
  const opts = api.round.options;
  const fishColors = ['#ff9f1c', '#ff5d9e', '#2ccfc4', '#8a3ffc', '#5ccf4a'];
  return (
    <div className="layer">
      <PromptBar api={api} />
      <motion.img src="assets/words/w_sailing_boat.webp" alt="" animate={{ rotate: [-3, 3, -3], y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 3 }} style={{ position: "absolute", left: 640, top: 60, width: 320, zIndex: 3 }} />
      {hook && (
        <svg className="layer" viewBox="0 0 1600 900" style={{ pointerEvents: 'none', zIndex: 4 }}>
          <motion.line x1={800} y1={200} initial={{ x2: 800, y2: 200 }} animate={{ x2: hook.x, y2: hook.up ? 200 : hook.y }} transition={{ duration: 0.6 }} stroke="#fff" strokeWidth="4" />
        </svg>
      )}
      <div className="layer" key={api.key}>
        {opts.map((t, i) => {
          const row = 430 + (i % 3) * 140;
          const dir = i % 2 ? 1 : -1;
          const isCaught = caught === t.id;
          return (
            <motion.div key={t.id}
              initial={{ x: dir > 0 ? -300 : 1700 }}
              animate={isCaught ? { y: -320, x: 640, rotate: -30 } : { x: dir > 0 ? [-300, 1700] : [1700, -300] }}
              transition={isCaught ? { duration: 0.7 } : { duration: 16 + i * 2, repeat: Infinity, ease: 'linear', delay: -i * 4 }}
              style={{ position: 'absolute', top: row, left: 0, zIndex: 5 }}>
              <div style={{ transform: `scaleX(${dir > 0 ? -1 : 1})` }}
                onPointerDown={(e) => {
                  if (api.locked || hook) return;
                  if (api.hint === 2 && !api.isTarget(t)) return;
                  const p = elPt(e.currentTarget);
                  sfx('whoosh');
                  setHook({ x: p.x, y: p.y, id: t.id });
                  setTimeout(() => {
                    const ok = api.isTarget(t);
                    if (ok) { setCaught(t.id); sfx('splash'); fx.bubbles(p.x, p.y, 16); narrator.say(UI.fishCatch); }
                    else fx.bubbles(p.x, p.y, 8);
                    setHook((h) => h && { ...h, up: true });
                    setTimeout(() => setHook(null), 650);
                    api.answer(ok, p, { token: t, silent: ok });
                  }, 600);
                }}>
                <Fish color={fishColors[i % fishColors.length]} hint={api.isTarget(t) ? api.hint : 0}>
                  <div style={{ transform: `scaleX(${dir > 0 ? -1 : 1})` }}><TokenContent t={t} size={110} /></div>
                </Fish>
              </div>
            </motion.div>
          );
        })}
      </div>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

function Fish({ color, children, hint }: { color: string; children: React.ReactNode; hint?: number }) {
  return (
    <div style={{ position: 'relative', width: 300, height: 160, cursor: 'pointer', filter: hint ? 'drop-shadow(0 0 20px #fff59a)' : 'drop-shadow(0 8px 6px rgba(0,0,0,.25))' }}>
      <svg viewBox="0 0 300 160" width="300" height="160" style={{ position: 'absolute', inset: 0 }}>
        <motion.path d="M240 80 L298 30 L290 80 L298 130 Z" fill={color} animate={{ rotate: [-10, 10, -10] }} style={{ originX: '240px', originY: '80px' }} transition={{ repeat: Infinity, duration: 0.6 }} />
        <ellipse cx="135" cy="80" rx="118" ry="70" fill={color} />
        <ellipse cx="135" cy="84" rx="96" ry="52" fill="#fff" opacity=".9" />
        <circle cx="40" cy="62" r="13" fill="#fff" /><circle cx="36" cy="62" r="7" fill="#2b1a4a" />
        <path d="M120 12 Q 150 -6 180 14" fill={color} />
      </svg>
      <div style={{ position: 'absolute', left: 50, top: 30, width: 190, height: 110, display: 'grid', placeItems: 'center' }}>{children}</div>
    </div>
  );
}

// ================================================================ FLY (spaceship)
export function FlyGame() {
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 1600 });
  const ship = useAnimationControls();
  const busy = useRef(false);
  useEffect(() => { ship.start({ x: 0, y: 0, rotate: 0, transition: { duration: 0.6 } }); busy.current = false; }, [api?.key]);
  if (!api) return null;
  const opts = api.round.options;
  const pos = (i: number): Pt => {
    const a = Math.PI * (0.15 + (0.7 * (i + 0.5)) / opts.length);
    return { x: 800 - Math.cos(a) * 560, y: 640 - Math.sin(a) * 420 };
  };
  return (
    <div className="layer">
      <PromptBar api={api} />
      <div className="layer" key={api.key}>
        {opts.map((t, i) => {
          const p = pos(i);
          return (
            <motion.div key={t.id} initial={{ scale: 0 }} animate={{ scale: 1, y: [0, -10, 0] }} transition={{ scale: { delay: i * 0.1 }, y: { repeat: Infinity, duration: 3 + i * 0.4 } }}
              style={{ position: 'absolute', left: p.x - 110, top: p.y - 110 }}>
              <TokenFace t={t} skin="planet" w={220} h={220} color={skinColor(i + 3)} hint={api.isTarget(t) ? api.hint : 0} dim={api.hint === 2 && !api.isTarget(t)}
                onTap={async () => {
                  if (api.locked || busy.current) return;
                  if (api.hint === 2 && !api.isTarget(t)) return;
                  busy.current = true;
                  const ok = api.isTarget(t);
                  const dx = p.x - 800, dy = p.y - 780;
                  sfx('launch');
                  fx.flame(800, 820, 6);
                  await ship.start({ x: dx * (ok ? 0.92 : 0.55), y: dy * (ok ? 0.92 : 0.55), rotate: (Math.atan2(dy, dx) * 180) / Math.PI + 90, transition: { duration: 0.8, ease: 'easeInOut' } });
                  if (ok) { narrator.say(UI.flyLand); api.answer(true, p, { token: t, silent: true }); }
                  else { sfx('boing'); await ship.start({ x: 0, y: 0, rotate: 0, transition: { type: 'spring', stiffness: 120 } }); api.answer(false, p); busy.current = false; }
                }} />
            </motion.div>
          );
        })}
      </div>
      <motion.div animate={ship} style={{ position: 'absolute', left: 720, top: 700, width: 160, zIndex: 8, pointerEvents: 'none' }}>
        <img src="assets/props/rocket.webp" alt="" style={{ width: 160 }} />
      </motion.div>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ RACE
export function RaceGame() {
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 1300 });
  const [boost, setBoost] = useState(0);
  if (!api) return null;
  const progress = (api.index + (api.locked ? 1 : 0)) / api.total;
  return (
    <div className="layer">
      <PromptBar api={api} />
      {/* road */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 560, height: 220, background: 'linear-gradient(180deg,#6b6b7d,#4d4d5c)', borderTop: '10px solid #fff', borderBottom: '10px solid #fff' }}>
        <motion.div animate={{ backgroundPositionX: ['0px', '-200px'] }} transition={{ repeat: Infinity, duration: boost ? 0.25 : 1.2, ease: 'linear' }}
          style={{ position: 'absolute', left: 0, right: 0, top: 100, height: 14, backgroundImage: 'repeating-linear-gradient(90deg,#ffd23f 0 100px, transparent 100px 200px)' }} />
      </div>
      <div style={{ position: 'absolute', right: 70, top: 520, fontSize: 90 }}>
        <svg width="90" height="160" viewBox="0 0 90 160"><rect x="8" y="10" width="6" height="150" fill="#fff" />{Array.from({ length: 16 }, (_, k) => <rect key={k} x={14 + (k % 4) * 18} y={10 + Math.floor(k / 4) * 18} width="18" height="18" fill={(k + Math.floor(k / 4)) % 2 ? '#222' : '#fff'} />)}</svg>
      </div>
      <motion.div animate={{ left: 80 + progress * 1240, y: boost ? [0, -14, 0] : 0 }} transition={{ type: 'spring', stiffness: 60 }} style={{ position: 'absolute', top: 520, width: 260, zIndex: 5 }}>
        <img src="assets/props/car.webp" alt="" style={{ width: 260, filter: 'drop-shadow(0 10px 6px rgba(0,0,0,.35))' }} />
        {boost > 0 && <motion.div key={boost} initial={{ opacity: 1, x: 0 }} animate={{ opacity: 0, x: -120 }} transition={{ duration: 0.8 }} style={{ position: 'absolute', left: -60, top: 80, width: 100, height: 40, borderRadius: 20, background: 'radial-gradient(#fff, rgba(255,255,255,0))' }} />}
      </motion.div>
      <div style={{ position: 'absolute', top: 150, left: 200, right: 120, display: 'flex', justifyContent: 'center', gap: 40 }} key={api.key}>
        {api.round.options.map((t, i) => (
          <motion.div key={t.id} initial={{ y: -300 }} animate={{ y: 0 }} transition={{ delay: i * 0.1, type: 'spring' }}>
            <TokenFace t={t} skin="sign" w={280} h={300} color="#ff9f1c" hint={api.isTarget(t) ? api.hint : 0} dim={api.hint === 2 && !api.isTarget(t)}
              onTap={(e) => {
                if (api.locked) return;
                const ok = api.isTarget(t);
                if (ok) { setBoost((b) => b + 1); sfx('engine'); }
                tapOf(api, t)(e);
              }} />
          </motion.div>
        ))}
      </div>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ JUMP (stones in the river)
export function JumpGame() {
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 1500 });
  const [otti, setOtti] = useState<{ x: number; y: number; mood: OttiMood }>({ x: 130, y: 650, mood: 'idle' });
  const busy = useRef(false);
  useEffect(() => { busy.current = false; setOtti({ x: 130, y: 650, mood: 'idle' }); }, [api?.key]);
  if (!api) return null;
  const opts = api.round.options;
  return (
    <div className="layer">
      <PromptBar api={api} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 520, height: 300, background: 'linear-gradient(180deg, rgba(80,190,255,.75), rgba(40,120,220,.85))', borderRadius: '40% 40% 0 0 / 30px 30px 0 0' }}>
        <motion.div animate={{ backgroundPositionX: ['0px', '300px'] }} transition={{ repeat: Infinity, duration: 6, ease: 'linear' }} className="layer"
          style={{ backgroundImage: 'radial-gradient(ellipse 60px 8px at 50% 50%, rgba(255,255,255,.55), transparent)', backgroundSize: '300px 70px', opacity: 0.8 }} />
      </div>
      <div style={{ position: 'absolute', left: -60, top: 590, width: 330, height: 400, borderRadius: '0 60% 0 0', background: 'radial-gradient(circle at 30% 20%, #8fe07f, #4fae3e)', border: '6px solid #b8f0a8', zIndex: 2 }} />
      <div className="layer" key={api.key}>
        {opts.map((t, i) => {
          const xx = opts.length > 1 ? 420 + (i * 980) / (opts.length - 1) : 800;
          return (
            <motion.div key={t.id} animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 2 + i * 0.3 }} style={{ position: 'absolute', left: xx - 120, top: 600 }}>
              <TokenFace t={t} skin="stone" w={240} h={170} color="#b9c7d6" hint={api.isTarget(t) ? api.hint : 0} dim={api.hint === 2 && !api.isTarget(t)}
                onTap={async () => {
                  if (api.locked || busy.current) return;
                  if (api.hint === 2 && !api.isTarget(t)) return;
                  busy.current = true;
                  const ok = api.isTarget(t);
                  sfx('jump');
                  setOtti({ x: xx, y: 470, mood: 'jump' });
                  await sleep(550);
                  if (ok) { sfx('land'); fx.burst(xx, 640, 'sparkle', 20); setOtti({ x: xx, y: 470, mood: 'excited' }); narrator.say(UI.jumpGood); api.answer(true, { x: xx, y: 620 }, { token: t, silent: true }); }
                  else { sfx('splash'); fx.bubbles(xx, 680, 14); setOtti({ x: xx, y: 520, mood: 'surprised' }); await sleep(600); setOtti({ x: 130, y: 650, mood: 'encourage' }); api.answer(false, { x: xx, y: 620 }); busy.current = false; }
                }} />
            </motion.div>
          );
        })}
      </div>
      <motion.div animate={{ left: otti.x - 110, top: otti.y - 230 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }} style={{ position: 'absolute', zIndex: 9, pointerEvents: 'none' }}>
        <Otti size={220} mood={otti.mood} />
      </motion.div>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ MAZE (gates that open with reading)
export function MazeGame() {
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 1800 });
  const [open, setOpen] = useState(0);
  if (!api) return null;
  const n = api.total;
  const gateX = (i: number) => 330 + (i * 1100) / n;
  const ottiX = open === 0 ? 120 : gateX(open - 1) + 60;
  const d = api.round.data ?? {};
  return (
    <div className="layer">
      <PromptBar api={api} />
      {/* path */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 590, height: 90, background: 'linear-gradient(180deg,#f3e5c8,#d9c09a)', borderTop: '6px solid #fff8ea' }} />
      {Array.from({ length: n }, (_, i) => (
        <motion.div key={i} style={{ position: 'absolute', left: gateX(i) - 70, top: 420, width: 140, height: 260, zIndex: 3 }}>
          <img src="assets/props/gate.webp" alt="" style={{ width: 140, height: 260, objectFit: 'contain', opacity: i < open ? 0.35 : 1, transform: i < open ? 'scaleX(.25) translateX(-160px)' : undefined, transition: 'all .8s' }} />
        </motion.div>
      ))}
      <motion.div animate={{ left: ottiX - 90 }} transition={{ duration: 1, ease: 'easeInOut' }} style={{ position: 'absolute', top: 440, zIndex: 6, pointerEvents: 'none' }}>
        <Otti size={180} mood={api.locked ? 'run' : 'idle'} />
      </motion.div>
      <div style={{ position: 'absolute', top: 120, left: 250, right: 60, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 40 }} key={api.key}>
        {d.picture?.image && <PictureFrame src={d.picture.image} size={250} />}
        <div style={{ display: 'flex', gap: 24 }}>
          {api.round.options.map((t, i) => (
            <motion.div key={t.id} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 + i * 0.1 }}>
              <TokenFace t={t} skin="sign" w={230} h={230} color="#8c5427" hint={api.isTarget(t) ? api.hint : 0} dim={api.hint === 2 && !api.isTarget(t)}
                onTap={(e) => { if (api.locked) return; const ok = api.isTarget(t); if (ok) { setTimeout(() => { setOpen((o) => o + 1); sfx('magic'); narrator.say(UI.mazeOpen); }, 400); } tapOf(api, t)(e); }} />
            </motion.div>
          ))}
        </div>
      </div>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

export { Plaque, hear, randInt, fitFont };
