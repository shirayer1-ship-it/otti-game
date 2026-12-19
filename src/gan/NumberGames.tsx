/**
 * Numbers engines for "הגן של אותי":
 *  - MeetNumber: the numeral, its name, and that many things appearing one by one (counted aloud)
 *  - CountGame:  how many are there? pick the number
 *  - MathGame:   addition / subtraction up to 10 with pictures (the closing station)
 * Pop (balloons) and Trace (digit stroke guides) reuse the shared engines.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Token } from '../game/types';
import { useEngine, useRounds, PromptBar, Progress, elPt, sleep, TokenFace, skinColor } from '../minigames/core';
import { useActRounds } from '../minigames/ChoiceGames';
import { narrator } from '../audio/narrator';
import { sfx } from '../audio/sfx';
import { fx } from '../animations/fx';
import { K } from '../kinder/lessons';
import { NUM_NAMES, countImg } from './content';

/** Things laid out in rows of five (easy to see at a glance; 10 = two full rows). */
function Things({ n, item, shown = n, size = 96, gone = 0, x, y, width }: { n: number; item: string; shown?: number; size?: number; gone?: number; x: number; y: number; width: number }) {
  return (
    <div style={{ position: 'absolute', left: x, top: y, width, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
      {Array.from({ length: Math.ceil(n / 5) }, (_, row) => (
        <div key={row} style={{ display: 'flex', gap: 10, direction: 'rtl' }}>
          {Array.from({ length: Math.min(5, n - row * 5) }, (_, k) => {
            const i = row * 5 + k;
            const isGone = i >= n - gone;
            return (
              <AnimatePresence key={i}>
                {i < shown && (
                  <motion.img src={countImg(item)} alt="" initial={{ scale: 0, y: -40 }} animate={isGone ? { scale: 0.9, opacity: 0.25, y: -30, rotate: -20 } : { scale: 1, y: 0, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 15 }} style={{ width: size, height: size, objectFit: 'contain', filter: 'drop-shadow(0 6px 6px rgba(0,0,0,.25))' }} />
                )}
              </AnimatePresence>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Numeral({ n, size = 300 }: { n: number | string; size?: number }) {
  return (
    <div className="nq" style={{ fontSize: size, fontWeight: 700, lineHeight: 1, color: '#2ccfc4', WebkitTextStroke: `${size / 30}px #fff`, paintOrder: 'stroke fill', textShadow: `0 ${size / 40}px 0 #0d7c7c, 0 ${size / 20}px ${size / 12}px rgba(0,0,0,.35)` } as any}>{n}</div>
  );
}

// ================================================================ MEET A NUMBER
export function MeetNumber() {
  const env = useEngine();
  const n: number = env.act.props?.n ?? 1;
  const item: string = env.act.props?.item ?? 'apple';
  const [shown, setShown] = useState(0);
  const [done, setDone] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    (async () => {
      await sleep(500);
      await narrator.say([K.thisNumber, NUM_NAMES[n]], { caption: `${K.thisNumber} ${n}` });
      if (!alive.current) return;
      await narrator.say(K.letsCount);
      for (let i = 1; i <= n && alive.current; i++) {
        setShown(i); sfx('pop');
        await narrator.say(NUM_NAMES[i], { caption: String(i) });
        await sleep(150);
      }
      if (!alive.current) return;
      fx.confettiRain(1); sfx('success');
      await narrator.say([NUM_NAMES[n]], { caption: String(n) });
      setDone(true);
    })();
    return () => { alive.current = false; };
  }, []);
  return (
    <div className="layer">
      <motion.div initial={{ scale: 0, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 12 }}
        onPointerDown={() => { sfx('magic'); narrator.say(NUM_NAMES[n], { caption: String(n) }); }} role="button" aria-label={NUM_NAMES[n]}
        style={{ position: 'absolute', left: 1080, top: 150, width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle at 40% 30%, #ffffff, #d6fbf7 60%, #8fe6dd)', border: '10px solid #fff', boxShadow: '0 16px 0 #1fa79d, 0 26px 40px rgba(0,0,0,.3)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
        <Numeral n={n} size={n > 9 ? 220 : 280} />
      </motion.div>
      <div className="outline-text nq" style={{ position: 'absolute', left: 1030, width: 500, top: 590, textAlign: 'center', fontSize: 58, fontWeight: 700 }}>{NUM_NAMES[n]}</div>
      <Things n={n} item={item} shown={shown} size={n > 10 ? 74 : 100} x={260} y={n > 10 ? 120 : 200} width={700} />
      <div className="outline-text nq" style={{ position: 'absolute', left: 260, width: 700, top: 40, textAlign: 'center', fontSize: 64, fontWeight: 700 }}>{shown || ''}</div>
      {done && (
        <motion.button initial={{ scale: 0 }} animate={{ scale: [1, 1.08, 1] }} transition={{ scale: { repeat: Infinity, duration: 1.4 } }}
          className="btn3d green nq" style={{ position: 'absolute', right: 60, bottom: 40, fontSize: 44, zIndex: 20 }} onClick={() => { narrator.stop(); env.finish({ rounds: 1, firstTry: 1 }); }}>
          {K.next}
        </motion.button>
      )}
    </div>
  );
}

function NumberChoices({ api, tap }: { api: NonNullable<ReturnType<typeof useRounds>>; tap: (t: Token) => (e: React.PointerEvent) => void }) {
  return (
    <div key={api.key} style={{ position: 'absolute', top: 620, left: 280, right: 60, display: 'flex', justifyContent: 'center', gap: 50 }}>
      {api.round.options.map((t, i) => (
        <motion.div key={t.id} initial={{ y: 160, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 + i * 0.1, type: 'spring', stiffness: 220, damping: 15 }}>
          <TokenFace t={t} skin="card" w={190} h={190} color={skinColor(i + api.index)} hint={api.isTarget(t) ? api.hint : 0} dim={api.hint === 2 && !api.isTarget(t)} onTap={tap(t)} />
        </motion.div>
      ))}
    </div>
  );
}

// ================================================================ HOW MANY?
export function CountGame() {
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 1800 });
  if (!api) return null;
  const d = api.round.data!;
  const tap = (t: Token) => (e: React.PointerEvent) => {
    if (api.locked || (api.hint === 2 && !api.isTarget(t))) return;
    sfx('tap'); api.answer(api.isTarget(t), elPt(e.currentTarget), { token: t });
  };
  return (
    <div className="layer">
      <PromptBar api={api} />
      <div key={api.key} className="glass" style={{ position: 'absolute', left: 330, top: 130, width: 1000, height: 450 }} />
      <Things key={api.key + 't'} n={d.count} item={d.item} size={d.count > 10 ? 70 : d.count > 5 ? 100 : 130} x={330} y={d.count > 10 ? 150 : d.count > 5 ? 220 : 280} width={1000} />
      <NumberChoices api={api} tap={tap} />
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ + / −
export function MathGame() {
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 2000 });
  const [solved, setSolved] = useState(false);
  useEffect(() => setSolved(false), [api?.key]);
  const d = api?.round.data;
  const groups = useMemo(() => d, [api?.key]);
  if (!api || !groups) return null;
  const { a, b, plus, item } = groups;
  const tap = (t: Token) => (e: React.PointerEvent) => {
    if (api.locked || (api.hint === 2 && !api.isTarget(t))) return;
    sfx('tap');
    const ok = api.isTarget(t);
    if (ok) setSolved(true);
    api.answer(ok, elPt(e.currentTarget), { token: t });
  };
  const sign = (s: string) => <div className="outline-text nq" style={{ fontSize: 120, fontWeight: 700, lineHeight: 1 }}>{s}</div>;
  return (
    <div className="layer">
      <PromptBar api={api} />
      <div key={api.key} className="glass" style={{ position: 'absolute', left: 250, top: 130, width: 1180, height: 450 }} />
      {plus ? (
        <div key={api.key + 'g'} style={{ position: 'absolute', left: 250, top: 150, width: 1180, height: 420, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 30, direction: 'ltr' }}>
          <GroupBox n={a} item={item} />
          {sign('+')}
          <GroupBox n={b} item={item} />
          {sign('=')}
          <div style={{ width: 170, height: 170, borderRadius: 30, background: solved ? '#e9fff0' : '#fff', border: '6px dashed #8a3ffc', display: 'grid', placeItems: 'center' }}>
            {solved ? <Numeral n={a + b} size={120} /> : <span className="nq" style={{ fontSize: 110, color: '#8a3ffc', fontWeight: 700 }}>?</span>}
          </div>
        </div>
      ) : (
        <div key={api.key + 'g'} style={{ position: 'absolute', left: 250, top: 150, width: 1180, height: 420, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 40, direction: 'ltr' }}>
          <div style={{ position: 'relative', width: 620, height: 400 }}>
            <Things n={a} item={item} gone={b} size={a > 5 ? 90 : 104} x={0} y={a > 5 ? 70 : 140} width={620} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <div className="nq" style={{ fontSize: 76, fontWeight: 700, color: '#3a2363', direction: 'ltr' }}>{a} − {b} =</div>
            <div style={{ width: 170, height: 170, borderRadius: 30, background: solved ? '#e9fff0' : '#fff', border: '6px dashed #8a3ffc', display: 'grid', placeItems: 'center' }}>
              {solved ? <Numeral n={a - b} size={120} /> : <span className="nq" style={{ fontSize: 110, color: '#8a3ffc', fontWeight: 700 }}>?</span>}
            </div>
          </div>
        </div>
      )}
      <NumberChoices api={api} tap={tap} />
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

function GroupBox({ n, item }: { n: number; item: string }) {
  const per = n > 4 ? 3 : n;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{ width: per * 78 + 30, minHeight: 200, borderRadius: 30, background: 'rgba(255,255,255,.7)', border: '5px solid #fff', display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', alignContent: 'center', padding: 12, boxSizing: 'border-box', direction: 'rtl' }}>
        {Array.from({ length: n }, (_, i) => (
          <motion.img key={i} src={countImg(item)} alt="" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.1 + i * 0.08, type: 'spring' }} style={{ width: 72, height: 72, objectFit: 'contain' }} />
        ))}
      </div>
      <div className="outline-text nq" style={{ fontSize: 56, fontWeight: 700 }}>{n}</div>
    </div>
  );
}
