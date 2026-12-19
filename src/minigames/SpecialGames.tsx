/**
 * Special engines: letter-house exploration, vowel teaching, hidden letters / digging, tracing,
 * memory, alphabet train, animated sentence scenes, "read & do" commands and the story reader.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Round, Token } from '../game/types';
import { useEngine, useRounds, TokenFace, PromptBar, Progress, skinColor, elPt, Pt, hear, TokenContent, sleep, fitFont } from './core';
import { useActRounds } from './ChoiceGames';
import { PictureFrame, Plaque, MarkBadge } from './Stimulus';
import { BASE_LETTERS, Letter, letterById } from '../content/letters';
import { SYLLABLES } from '../content/syllables';
import { VOWELS, VowelId, SAME_SOUND } from '../content/niqqud';
import { wordByText, wordById } from '../content/words';
import { STORIES } from '../content/stories';
import type { SceneVerb, OttiCommand } from '../content/sentences';
import * as G from '../learning/generators';
import { activeProfile } from '../progress/store';
import { Otti, OttiMood } from '../characters/Otti';
import { sfx } from '../audio/sfx';
import { fx } from '../animations/fx';
import { narrator } from '../audio/narrator';
import { UI } from '../content/uiLines';
import { shuffle, sample, pick, rand } from '../utils/rng';
import { clientToStage } from '../game/Stage';
import { MicButton } from '../components/MicButton';

// ================================================================ EXPLORE LETTERS (station 1 intro)
export function ExploreLetters() {
  const env = useEngine();
  const [awake, setAwake] = useState<string[]>([]);
  const [shown, setShown] = useState<Letter | null>(null);
  useEffect(() => { const t = setTimeout(() => narrator.say(UI.exploreTap), 400); return () => clearTimeout(t); }, []);
  const wake = (l: Letter, at: Pt) => {
    sfx('magic'); fx.burst(at.x, at.y, 'sparkle', 18);
    setShown(l);
    const ex = l.example ? wordByText(l.example) : undefined;
    narrator.say([l.name, ...(ex ? [ex.text] : [])], { caption: `${l.name}${ex ? ' – ' + ex.text : ''}` });
    if (!awake.includes(l.id)) {
      const na = [...awake, l.id];
      setAwake(na);
      if (na.length % 6 === 0 && na.length < 22) setTimeout(() => narrator.say(UI.exploreMore), 1800);
      if (na.length === 22) setTimeout(() => { env.otti('dance', 2500); env.finish({ rounds: 1, firstTry: 1 }); }, 2600);
    }
  };
  const ex = shown?.example ? wordByText(shown.example) : undefined;
  return (
    <div className="layer">
      <div className="glass nq" style={{ position: 'absolute', top: 18, left: '50%', translate: '-50% 0', padding: '10px 30px', fontSize: 34, fontWeight: 700, color: 'var(--ink)', zIndex: 5 }}>
        {UI.exploreTap} <span style={{ color: '#8a3ffc' }}>{awake.length}/22</span>
      </div>
      <div style={{ position: 'absolute', top: 110, left: 290, width: 900, display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 14, direction: 'rtl' }}>
        {BASE_LETTERS.map((l, i) => {
          const on = awake.includes(l.id);
          return (
            <motion.button key={l.id} aria-label={l.name} onPointerDown={(e) => wake(l, elPt(e.currentTarget))}
              initial={{ scale: 0 }} animate={on ? { scale: 1, y: [0, -14, 0] } : { scale: 1, rotate: [-2, 2, -2] }}
              transition={on ? { y: { duration: 0.5 } } : { delay: i * 0.03, rotate: { repeat: Infinity, duration: 2 + (i % 3) * 0.4 } }}
              style={{ height: 112, borderRadius: 24, border: '5px solid #fff', cursor: 'pointer', position: 'relative',
                background: on ? `radial-gradient(circle at 35% 30%, #fff, ${skinColor(i)} 70%)` : 'linear-gradient(180deg,#c9bfdc,#9b8fb6)',
                boxShadow: on ? '0 8px 0 rgba(0,0,0,.18), 0 0 24px rgba(255,240,150,.8)' : '0 8px 0 rgba(0,0,0,.18)' }}>
              <span className="nq" style={{ fontSize: 74, fontWeight: 700, color: on ? '#3a2363' : '#6d6287', lineHeight: 1 }}>{l.char}</span>
              {!on && <span style={{ position: 'absolute', top: 2, left: 10, fontSize: 22, color: '#fff', fontWeight: 700 }}>z<sup>z</sup></span>}
            </motion.button>
          );
        })}
      </div>
      <AnimatePresence>
        {shown && (
          <motion.div key={shown.id} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }}
            style={{ position: 'absolute', right: 50, top: 150, width: 330, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div className="nq outline-text" style={{ fontSize: 170, fontWeight: 700, lineHeight: 1 }}>{shown.char}</div>
            <Plaque text={shown.name} size={60} />
            {ex?.image && <PictureFrame src={ex.image} size={220} />}
            {ex && <div className="nq outline-text" style={{ fontSize: 44, fontWeight: 700 }}>{ex.text}</div>}
          </motion.div>
        )}
      </AnimatePresence>
      {awake.length >= 10 && awake.length < 22 && (
        <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} className="btn3d green" style={{ position: 'absolute', bottom: 40, right: 60 }} onClick={() => env.finish({ rounds: 1, firstTry: 1 })}>סיימתי!</motion.button>
      )}
    </div>
  );
}

// ================================================================ TEACH VOWEL (guided teaching)
export function TeachVowel() {
  const env = useEngine();
  const vowels: VowelId[] = env.act.props?.vowels ?? [];
  const words: string[] = useMemo(() => env.act.props?.words ?? G.stationWords(env.station.n, { withImage: true, focus: vowels, max: 3 }).slice(0, 4).map((w) => w.text), []);
  const hasSyllables = !vowels.includes('shva');
  const [step, setStep] = useState(0);
  const [heard, setHeard] = useState<Set<string>>(new Set());
  const cons = ['בּ', 'ל', 'מ', 'שׁ', 'דּ', 'נ'];
  const same = SAME_SOUND.some((g) => vowels.length > 1 && vowels.every((v) => g.includes(v)));
  const steps = hasSyllables ? ['marks', 'syllables', 'words'] : ['marks', 'words'];
  const cur = steps[step];
  useEffect(() => {
    if (cur === 'syllables') narrator.say(UI.teachTapLetters);
    if (cur === 'words') narrator.say(UI.teachWords);
    if (cur === 'marks' && same) setTimeout(() => narrator.say(G.INSTR.sameSoundNote), 600);
  }, [step]);
  const mark = (id: string) => setHeard((h) => new Set(h).add(id));
  const next = () => {
    sfx('whoosh');
    if (step + 1 < steps.length) setStep(step + 1);
    else { narrator.say(UI.teachDone); env.otti('dance', 2000); updateExposure(vowels); setTimeout(() => env.finish({ rounds: 1, firstTry: 1 }), 1500); }
  };
  return (
    <div className="layer">
      <AnimatePresence mode="wait">
        <motion.div key={cur} className="layer" initial={{ x: -200, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 200, opacity: 0 }}>
          {cur === 'marks' && (
            <div style={{ position: 'absolute', top: 120, left: 300, right: 80, display: 'flex', justifyContent: 'center', gap: 80, alignItems: 'center' }}>
              {vowels.map((v) => (
                <motion.div key={v} whileTap={{ scale: 0.9 }} onClick={() => { hear(VOWELS[v].name); mark(v); }} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
                  <MarkBadge v={v} size={200} />
                  {v !== 'shva' && <div className="nq glass" style={{ padding: '6px 26px', fontSize: 60, fontWeight: 700, color: VOWELS[v].color }}>{v === 'shuruk' ? 'בּוּ' : v === 'holam' ? 'בֹּ / בּוֹ' : 'בּ' + VOWELS[v].mark}</div>}
                </motion.div>
              ))}
            </div>
          )}
          {cur === 'syllables' && (
            <div style={{ position: 'absolute', top: 110, left: 300, right: 80, display: 'flex', justifyContent: 'center', gap: 50, direction: 'rtl' }}>
              {vowels.map((v) => (
                <div key={v} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, padding: 18, borderRadius: 30, background: 'rgba(255,255,255,.35)', border: `5px solid ${VOWELS[v].color}` }}>
                  <div className="outline-text nq" style={{ gridColumn: '1 / -1', textAlign: 'center', fontSize: 38, fontWeight: 700 }}>{VOWELS[v].name}</div>
                  {cons.map((c, i) => {
                    const s = SYLLABLES.find((x) => x.consonant === c && x.vowel === v && (v === 'shuruk' ? true : !x.male))!;
                    if (!s) return null;
                    return (
                      <motion.div key={s.id} whileTap={{ scale: 0.88 }} onClick={() => { hear(s.text); mark(s.id); sfx('pop'); }}
                        style={{ width: 130, height: 120, borderRadius: 24, background: heard.has(s.id) ? '#fff' : '#fff8e6', border: `5px solid ${heard.has(s.id) ? VOWELS[v].color : '#fff'}`, display: 'grid', placeItems: 'center', cursor: 'pointer', boxShadow: '0 6px 0 rgba(0,0,0,.15)' }}>
                        <span className="nq" style={{ fontSize: 70, fontWeight: 700, color: 'var(--ink)' }}>{s.text}</span>
                      </motion.div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
          {cur === 'words' && <MicButton size={110} style={{ position: 'absolute', left: 760, top: 560, zIndex: 5 }} />}
          {cur === 'words' && (
            <div style={{ position: 'absolute', top: 120, left: 290, right: 60, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 30, direction: 'rtl' }}>
              {words.map((t, i) => {
                const w = wordByText(t);
                const syl = w?.syllables ?? [t];
                return (
                  <motion.div key={t} initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.12 }}
                    style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 14, borderRadius: 30, background: 'rgba(255,255,255,.85)', border: '5px solid #fff', boxShadow: '0 8px 0 rgba(0,0,0,.15)' }}>
                    {w?.image && <img src={w.image} alt="" style={{ width: 130, height: 130, objectFit: 'contain' }} />}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {syl.map((s, k) => (
                          <motion.div key={k} whileTap={{ scale: 0.88 }} onClick={() => { hear(s); sfx('pop'); }} className="nq"
                            style={{ padding: '2px 16px', borderRadius: 18, background: skinColor(k + 1), color: '#fff', fontSize: 50, fontWeight: 700, cursor: 'pointer', boxShadow: '0 5px 0 rgba(0,0,0,.2)' }}>{s}</motion.div>
                        ))}
                      </div>
                      <motion.div whileTap={{ scale: 0.95 }} onClick={() => { hear(t); mark(t); }} className="nq" style={{ fontSize: 58, fontWeight: 700, color: 'var(--ink)', cursor: 'pointer' }}>{t} <svg width="36" height="36" viewBox="0 0 24 24" style={{ verticalAlign: 'middle' }}><path d="M4 9v6h4l5 4V5L8 9H4z" fill="#2ccfc4" /><path d="M16 8.5a5 5 0 0 1 0 7" stroke="#2ccfc4" strokeWidth="2.2" fill="none" strokeLinecap="round" /></svg></motion.div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.2 }} className="btn3d green" onClick={next} style={{ position: 'absolute', bottom: 40, right: 60, zIndex: 5 }}>
        {step + 1 < steps.length ? 'הלאה' : 'הבנתי!'}
      </motion.button>
      <div style={{ position: 'absolute', bottom: 56, left: '50%', translate: '-50% 0', display: 'flex', gap: 10 }}>
        {steps.map((_, i) => <div key={i} style={{ width: 22, height: 22, borderRadius: '50%', border: '3px solid #fff', background: i <= step ? '#ffd23f' : 'rgba(255,255,255,.3)' }} />)}
      </div>
    </div>
  );
}
function updateExposure(vowels: VowelId[]) { void vowels; /* teaching is exposure only – mastery is measured in practice games */ }

// ================================================================ HIDDEN (letters behind furniture) / DIG (words in sand mounds)
const HIDE_SPOTS = ['d_plant', 'd_toybox', 'd_lamp', 'd_beanbag', 'd_picture', 'd_clock', 'd_globe', 'd_teddy'];
export function HiddenGame() {
  const { act } = useEngine();
  const dig = act.props?.mode === 'dig';
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 1700 });
  const [open, setOpen] = useState<string[]>([]);
  useEffect(() => setOpen([]), [api?.key]);
  const spots = useMemo(() => shuffle(HIDE_SPOTS), [api?.key]);
  if (!api) return null;
  const opts = api.round.options;
  const positions: Pt[] = [[380, 560], [640, 380], [880, 600], [1120, 360], [1380, 580], [560, 700]].map(([x, y]) => ({ x, y }));
  const pic = api.round.data?.picture?.image;
  return (
    <div className="layer">
      <PromptBar api={api} />
      {dig && pic && <div style={{ position: 'absolute', top: 120, left: 690 }}><PictureFrame src={pic} size={220} /></div>}
      <div className="layer" key={api.key}>
        {opts.map((t, i) => {
          const p = dig ? { x: 360 + (i * 1000) / Math.max(1, opts.length - 1), y: 640 } : positions[i % positions.length];
          const isOpen = open.includes(t.id);
          const target = api.isTarget(t);
          return (
            <div key={t.id} style={{ position: 'absolute', left: p.x - 130, top: p.y - 150, width: 260, height: 260 }}
              onPointerDown={(e) => {
                if (api.locked || isOpen) return;
                if (api.hint === 2 && !target) return;
                const at = elPt(e.currentTarget);
                setOpen((o) => [...o, t.id]);
                sfx(dig ? 'crunch' : 'whoosh');
                if (dig) fx.burst(at.x, at.y + 60, 'dust', 26);
                setTimeout(() => {
                  if (!target) { sfx('giggle'); setTimeout(() => setOpen((o) => o.filter((x) => x !== t.id)), 900); }
                  api.answer(target, at, { token: target ? (dig ? t : t) : undefined });
                }, 450);
              }}>
              {/* the hidden thing */}
              <motion.div animate={isOpen ? { y: dig ? -120 : -110, scale: 1, opacity: 1 } : { y: 20, scale: 0.6, opacity: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }}
                style={{ position: 'absolute', left: 30, top: 20, width: 200, height: 200, display: 'grid', placeItems: 'center' }}>
                {dig ? <img src={wordById(t.meta?.word)?.image} alt="" style={{ width: 170, height: 170, objectFit: 'contain' }} />
                  : <TokenFace t={t} skin="bubble" w={170} h={170} color="#fff" />}
              </motion.div>
              {/* the cover */}
              {dig ? (
                <motion.div animate={isOpen ? { scaleY: 0.5, y: 40 } : { scaleY: 1, y: 0 }} style={{ position: 'absolute', left: 0, top: 70, originY: 1 }}>
                  <TokenFace t={t} skin="mound" w={260} h={190} color="#f2cf8a" hint={target ? api.hint : 0} />
                </motion.div>
              ) : (
                <motion.img src={`assets/decor/${spots[i % spots.length]}.webp`} alt="" draggable={false}
                  animate={isOpen ? { rotate: [0, -14, 10, 0], x: [0, 50, 50, 0] } : target && api.hint ? { scale: [1, 1.08, 1] } : {}}
                  transition={target && api.hint && !isOpen ? { repeat: Infinity, duration: 0.9 } : { duration: 1.2 }}
                  style={{ position: 'absolute', left: 10, top: 10, width: 240, height: 240, objectFit: 'contain', cursor: 'pointer', filter: target && api.hint ? 'drop-shadow(0 0 22px #fff59a)' : 'drop-shadow(0 10px 8px rgba(0,0,0,.25))' }} />
              )}
            </div>
          );
        })}
      </div>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ TRACE
function densify(stroke: number[][], step = 5) {
  const out: Pt[] = [];
  for (let i = 0; i < stroke.length - 1; i++) {
    const [x1, y1] = stroke[i], [x2, y2] = stroke[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let k = 0; k < n; k++) out.push({ x: x1 + ((x2 - x1) * k) / n, y: y1 + ((y2 - y1) * k) / n });
  }
  const last = stroke[stroke.length - 1];
  out.push({ x: last[0], y: last[1] });
  return out;
}
export function TraceGame() {
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 2000 });
  const BOX = { x: 560, y: 150, s: 560 };
  // a round may carry its own stroke guide (digits in the kindergarten numbers world)
  const meta = api?.round.target.meta;
  const letter = api ? (meta?.strokes ? { id: api.round.target.id, char: api.round.target.text, name: api.round.target.say ?? api.round.target.text, strokes: meta.strokes as number[][][] } : letterById(meta!.letter)) : null;
  const strokes = useMemo(() => (letter ? letter.strokes.map((s) => densify(s)) : []), [letter?.id]);
  const [si, setSi] = useState(0);
  const [hit, setHit] = useState<number>(0);
  const [ink, setInk] = useState<Pt[][]>([]);
  const [demo, setDemo] = useState(false);
  const down = useRef(false);
  useEffect(() => { setSi(0); setHit(0); setInk([]); setDemo(false); }, [api?.key]);
  if (!api || !letter) return null;
  const toBox = (p: Pt) => ({ x: (p.x - BOX.x) / BOX.s * 100, y: (p.y - BOX.y) / BOX.s * 100 });
  const pts = strokes[si] ?? [];
  const onMove = (e: React.PointerEvent) => {
    if (!down.current || api.locked || demo) return;
    const sp = clientToStage(e.clientX, e.clientY);
    setInk((k) => { const c = [...k]; c[c.length - 1] = [...(c[c.length - 1] ?? []), sp]; return c; });
    const b = toBox(sp);
    // advance along the stroke while the finger is near the next points
    let h = hit;
    for (let k = h; k < Math.min(pts.length, h + 8); k++) if (Math.hypot(pts[k].x - b.x, pts[k].y - b.y) < 9) h = k + 1;
    if (h !== hit) { setHit(h); if (h % 4 === 0) sfx('tick'); }
    if (h >= pts.length - 1) strokeDone();
  };
  const strokeDone = () => {
    down.current = false;
    sfx('sparkle');
    if (si + 1 < strokes.length) { setSi(si + 1); setHit(0); }
    else { setSi(strokes.length); narrator.say(UI.traceGood); const c = { x: BOX.x + BOX.s / 2, y: BOX.y + BOX.s / 2 }; api.answer(true, c, { token: api.round.target, silent: true }); }
  };
  const runDemo = async () => {
    if (demo || api.locked) return;
    setDemo(true);
    for (let s = si; s < strokes.length; s++) {
      setSi(s);
      for (let k = 0; k <= strokes[s].length; k += 2) { setHit(k); await sleep(30); }
    }
    setDemo(false); setSi(0); setHit(0); setInk([]);
    narrator.say(G.INSTR.traceLetter);
  };
  const P = (p: Pt) => `${BOX.x + (p.x / 100) * BOX.s},${BOX.y + (p.y / 100) * BOX.s}`;
  return (
    <div className="layer" onPointerDown={(e) => { down.current = true; setInk((k) => [...k, [clientToStage(e.clientX, e.clientY)]]); }} onPointerMove={onMove} onPointerUp={() => { down.current = false; }} style={{ touchAction: 'none' }}>
      <PromptBar api={api} />
      <div style={{ position: 'absolute', left: BOX.x - 30, top: BOX.y - 30, width: BOX.s + 60, height: BOX.s + 60, borderRadius: 50, background: 'rgba(255,255,255,.88)', border: '8px solid #fff', boxShadow: '0 16px 30px rgba(0,0,0,.25)' }} />
      <div className="nq" style={{ position: 'absolute', left: BOX.x + BOX.s + 50, top: BOX.y, width: 200, height: 200, borderRadius: 30, background: '#fff', border: '6px solid #8a3ffc', display: 'grid', placeItems: 'center', fontSize: 150, lineHeight: 1, color: '#8a3ffc', fontWeight: 700, pointerEvents: 'none' }}>{letter.char}</div>
      <svg className="layer" viewBox="0 0 1600 900" style={{ pointerEvents: 'none' }}>
        {strokes.map((s, k) => (
          <g key={k}>
            <polyline points={s.map(P).join(' ')} fill="none" stroke={k < si ? '#8a3ffc' : k === si ? '#d9c8ff' : '#eee6ff'} strokeWidth="46" strokeLinecap="round" strokeLinejoin="round" />
            {k === si && <polyline points={s.slice(0, hit + 1).map(P).join(' ')} fill="none" stroke="#8a3ffc" strokeWidth="46" strokeLinecap="round" strokeLinejoin="round" />}
            {k === si && <polyline points={s.map(P).join(' ')} fill="none" stroke="#fff" strokeWidth="6" strokeDasharray="4 16" strokeLinecap="round" />}
          </g>
        ))}
        {pts[0] && si < strokes.length && <>
          <circle cx={BOX.x + (pts[Math.min(hit, pts.length - 1)].x / 100) * BOX.s} cy={BOX.y + (pts[Math.min(hit, pts.length - 1)].y / 100) * BOX.s} r="30" fill="#5ccf4a" stroke="#fff" strokeWidth="6">
            <animate attributeName="r" values="26;34;26" dur="1s" repeatCount="indefinite" />
          </circle>
          <circle cx={BOX.x + (pts[pts.length - 1].x / 100) * BOX.s} cy={BOX.y + (pts[pts.length - 1].y / 100) * BOX.s} r="18" fill="#ffd23f" stroke="#fff" strokeWidth="5" />
        </>}
        {ink.map((s, k) => <polyline key={k} points={s.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="rgba(255,93,158,.45)" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />)}
      </svg>
      <button className="btn3d teal" style={{ position: 'absolute', right: 60, bottom: 60, fontSize: 30 }} onPointerDown={(e) => e.stopPropagation()} onClick={runDemo}>אותי מראה לי</button>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ MEMORY
export function MemoryGame() {
  const env = useEngine();
  const pairs = useMemo<[Token, Token][]>(() => {
    const kind = env.act.props?.pairs;
    if (kind === 'letters') return [...G.memoryPairsLetters(4), ...G.finalsMemoryPairs().slice(0, 2)];
    if (kind === 'syllables') return G.memoryPairsSyllables(env.station.focus, 6);
    return G.memoryPairsWords(env.act.props?.station ?? env.station.n, 6, env.act.props?.focus);
  }, []);
  const round = useMemo<Round>(() => ({ id: 'mem', prompt: [G.INSTR.memory], target: pairs[0][0], options: [], skills: pairs.flatMap(([a]) => (a.skill ? [a.skill] : [])).slice(0, 6) }), []);
  const api = useRounds([round], { successMs: 2200 });
  const cards = useMemo(() => shuffle(pairs.flatMap(([a, b], i) => [{ key: 'a' + i, pair: i, t: a }, { key: 'b' + i, pair: i, t: b }])), []);
  const [up, setUp] = useState<string[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const busy = useRef(false);
  if (!api) return null;
  const flip = async (c: typeof cards[number], at: Pt) => {
    if (busy.current || up.includes(c.key) || matched.includes(c.pair)) return;
    sfx('swoosh');
    hear(c.t);
    const nu = [...up, c.key];
    setUp(nu);
    if (nu.length === 2) {
      busy.current = true;
      const [a, b] = nu.map((k) => cards.find((x) => x.key === k)!);
      await sleep(900);
      if (a.pair === b.pair) {
        sfx('success'); fx.burst(at.x, at.y, 'star', 16); narrator.say(UI.memoryMatch);
        const nm = [...matched, a.pair]; setMatched(nm);
        if (nm.length === pairs.length) api.answer(true, { x: 800, y: 450 }, { silent: true });
      } else sfx('swoosh');
      setUp([]); busy.current = false;
    }
  };
  const cols = cards.length > 10 ? 6 : 4;
  return (
    <div className="layer">
      <PromptBar api={api} />
      <div style={{ position: 'absolute', top: 120, left: 300, right: 80, display: 'grid', gridTemplateColumns: `repeat(${cols}, 170px)`, justifyContent: 'center', gap: 22 }}>
        {cards.map((c, i) => {
          const open = up.includes(c.key) || matched.includes(c.pair);
          return (
            <motion.div key={c.key} initial={{ scale: 0, rotate: 20 }} animate={{ scale: matched.includes(c.pair) ? 0.92 : 1, rotate: 0 }} transition={{ delay: i * 0.04 }}
              onPointerDown={(e) => flip(c, elPt(e.currentTarget))} style={{ width: 170, height: 200, perspective: 800, cursor: 'pointer' }}>
              <motion.div animate={{ rotateY: open ? 180 : 0 }} transition={{ duration: 0.45 }} style={{ position: 'relative', width: '100%', height: '100%', transformStyle: 'preserve-3d' }}>
                <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', borderRadius: 24, border: '6px solid #fff', background: 'radial-gradient(circle at 35% 30%, #c79bff, #7b3fe4)', boxShadow: '0 8px 0 rgba(0,0,0,.2)', display: 'grid', placeItems: 'center' }}>
                  <img src="assets/otti.webp" alt="" style={{ width: '62%', opacity: 0.9 }} />
                </div>
                <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', borderRadius: 24, border: `6px solid ${matched.includes(c.pair) ? '#5ccf4a' : '#fff'}`, background: '#fffaf0', boxShadow: '0 8px 0 rgba(0,0,0,.2)', display: 'grid', placeItems: 'center' }}>
                  <TokenContent t={c.t} size={130} />
                </div>
              </motion.div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ================================================================ ALPHABET TRAIN
export function TrainGame() {
  const rounds = useMemo<Round[]>(() => {
    const p = activeProfile();
    return G.letterRounds(p, 6).map((r, i) => {
      const idx = BASE_LETTERS.findIndex((l) => 'L' + l.id === r.target.id);
      const start = Math.max(0, Math.min(BASE_LETTERS.length - 5, idx - 2));
      const seq = BASE_LETTERS.slice(start, start + 5);
      const near = BASE_LETTERS.filter((l) => !seq.includes(l));
      const opts = shuffle([r.target, ...sample(near, 2).map(G.letterToken)]);
      return { ...r, id: 'tr' + i, prompt: [G.INSTR.trainMissing], promptText: G.INSTR.trainMissing, options: opts, data: { seq: seq.map(G.letterToken) } };
    });
  }, []);
  const api = useRounds(rounds, { successMs: 2300 });
  const [go, setGo] = useState(false);
  useEffect(() => setGo(false), [api?.key]);
  if (!api) return null;
  const seq: Token[] = api.round.data!.seq;
  return (
    <div className="layer">
      <PromptBar api={api} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 470, height: 30, background: 'repeating-linear-gradient(90deg,#7a4a24 0 30px, transparent 30px 60px)', opacity: 0.9 }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 488, height: 10, background: '#666' }} />
      <motion.div key={api.key} initial={{ x: -1600 }} animate={go ? { x: 1800 } : { x: 0 }} transition={go ? { duration: 1.8, ease: 'easeIn' } : { duration: 1.2, ease: 'easeOut' }}
        style={{ position: 'absolute', top: 230, left: 150, display: 'flex', alignItems: 'flex-end', gap: 6, direction: 'rtl' }}>
        <img src="assets/props/train.webp" alt="" style={{ height: 260 }} />
        {seq.map((t, i) => {
          const missing = t.id === api.round.target.id;
          return (
            <div key={t.id} style={{ position: 'relative' }}>
              {missing && !api.locked
                ? <div style={{ width: 190, height: 190, position: 'relative' }}><div style={{ position: 'absolute', inset: 10, borderRadius: 20, border: '6px dashed #fff', background: 'rgba(255,255,255,.3)', display: 'grid', placeItems: 'center' }}><span className="outline-text" style={{ fontSize: 90, fontWeight: 700 }}>?</span></div></div>
                : <TokenFace t={t} skin="wagon" w={190} h={190} color={skinColor(i)} />}
            </div>
          );
        })}
      </motion.div>
      <div style={{ position: 'absolute', top: 600, left: 260, right: 60, display: 'flex', justifyContent: 'center', gap: 50 }}>
        {api.round.options.map((t, i) => (
          <motion.div key={t.id + api.key} initial={{ y: 200 }} animate={{ y: 0 }} transition={{ delay: 0.8 + i * 0.1 }}>
            <TokenFace t={t} skin="bubble" w={190} h={190} color="#fff" hint={api.isTarget(t) ? api.hint : 0} dim={api.hint === 2 && !api.isTarget(t)}
              onTap={(e) => {
                if (api.locked) return;
                const ok = api.isTarget(t);
                api.answer(ok, elPt(e.currentTarget), { token: t, silent: ok });
                if (ok) { sfx('choo'); narrator.say([t.say ?? t.text, UI.trainGo]); setTimeout(() => setGo(true), 700); }
              }} />
          </motion.div>
        ))}
      </div>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ SCENE ANIMATION (sentence meaning)
export function SceneAnimation({ scene, size = 300 }: { scene: { subj: string; verb: SceneVerb; obj?: string }; size?: number }) {
  const subj = wordById(scene.subj)?.image, obj = scene.obj ? wordById(scene.obj)?.image : undefined;
  const S = size, o = size * 0.5;
  const loop = { repeat: Infinity, duration: 1.6, ease: 'easeInOut' as const };
  const subjAnim: Record<SceneVerb, any> = {
    eat: { scale: [1, 1.06, 0.96, 1] }, ride: { y: [0, -10, 0] }, read: { rotate: [-3, 3, -3] }, play: { x: [-20, 20, -20] },
    sleep: { rotate: 80, y: 60 }, jump: { y: [0, -140, 0] }, dance: { rotate: [-18, 18, -18], x: [-20, 20, -20] },
    drink: { rotate: [0, -6, 0] }, wear: { y: [0, -6, 0] }, fly: { y: [0, -90, 0], x: [-120, 120, -120] },
    swim: { y: [0, 14, 0], x: [-80, 80, -80], rotate: [-6, 6, -6] }, run: { x: [-200, 200, -200], scaleX: [1, 1, -1, -1, 1] }, sing: { rotate: [-5, 5, -5] },
  };
  const objPos: Record<string, any> = {
    eat: { initial: { x: S * 0.9, y: 0 }, animate: { x: [S * 0.9, S * 0.25], scale: [1, 0.2], opacity: [1, 0] }, transition: { repeat: Infinity, duration: 2.2 } },
    ride: { initial: {}, animate: { y: [0, -6, 0] }, transition: loop, style: { left: (S - o * 1.5) / 2, top: S * 0.72, width: o * 1.5 } },
    read: { initial: {}, animate: { rotate: [-4, 4, -4] }, transition: loop, style: { left: S * 0.55, top: S * 0.45 } },
    play: { initial: {}, animate: { y: [0, -160, 0], x: [S * 0.8, S * 0.9, S * 0.8] }, transition: { repeat: Infinity, duration: 1 } },
    drink: { initial: {}, animate: { rotate: [0, -40, 0] }, transition: loop, style: { left: S * 0.6, top: S * 0.35 } },
    wear: { initial: {}, animate: {}, transition: loop, style: { left: S * 0.25, top: -o * 0.55 } },
  };
  return (
    <div style={{ position: 'relative', width: S * 1.6, height: S * 1.2, display: 'flex', justifyContent: 'center', alignItems: 'flex-end' }}>
      {scene.verb === 'swim' && <div style={{ position: 'absolute', left: -60, right: -60, bottom: 0, height: S * 0.5, borderRadius: 40, background: 'linear-gradient(180deg, rgba(110,200,255,.7), rgba(30,110,220,.8))' }} />}
      <motion.div animate={subjAnim[scene.verb]} transition={scene.verb === 'sleep' ? { duration: 0.8 } : scene.verb === 'run' ? { repeat: Infinity, duration: 2.4 } : loop}
        style={{ position: 'relative', width: S, height: S, zIndex: scene.verb === 'ride' ? 2 : 1, marginBottom: scene.verb === 'ride' ? S * 0.35 : 0 }}>
        {subj && <img src={subj} alt="" style={{ width: S, height: S, objectFit: 'contain' }} />}
        {scene.verb === 'sleep' && <motion.div animate={{ y: [-10, -60], opacity: [1, 0] }} transition={{ repeat: Infinity, duration: 1.6 }} className="outline-text" style={{ position: 'absolute', top: -30, right: 0, fontSize: 60, fontWeight: 700 }}>Z z</motion.div>}
        {scene.verb === 'sing' && <motion.div animate={{ y: [0, -80], opacity: [1, 0], x: [0, 30] }} transition={{ repeat: Infinity, duration: 1.4 }} style={{ position: 'absolute', top: 0, right: -20, fontSize: 70, color: '#ff5d9e' }}>♪</motion.div>}
        {obj && objPos[scene.verb] && scene.verb !== 'ride' && (
          <motion.img src={obj} alt="" initial={objPos[scene.verb].initial} animate={objPos[scene.verb].animate} transition={objPos[scene.verb].transition}
            style={{ position: 'absolute', width: o, height: o, objectFit: 'contain', left: 0, top: S * 0.3, ...(objPos[scene.verb].style ?? {}) }} />
        )}
      </motion.div>
      {obj && scene.verb === 'ride' && <motion.img src={obj} alt="" animate={{ y: [0, -6, 0] }} transition={loop} style={{ position: 'absolute', bottom: 0, width: S * 1.1, height: S * 0.8, objectFit: 'contain' }} />}
      {scene.verb === 'run' && <motion.div animate={{ opacity: [0.2, 0.7, 0.2] }} transition={{ repeat: Infinity, duration: 0.5 }} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 30, borderRadius: '50%', background: 'radial-gradient(rgba(200,170,120,.7), transparent 70%)' }} />}
    </div>
  );
}

export function SceneGame() {
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 1800 });
  if (!api) return null;
  return (
    <div className="layer">
      <PromptBar api={api} />
      <div key={api.key} style={{ position: 'absolute', top: 120, left: 280, right: 60, height: 390, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ padding: 20, borderRadius: 40, background: 'radial-gradient(circle, rgba(255,255,255,.85), rgba(255,255,255,.35))', border: '8px solid #fff' }}>
          <SceneAnimation scene={api.round.data!.scene} size={260} />
        </div>
      </div>
      <div style={{ position: 'absolute', top: 545, left: 280, right: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        {api.round.options.map((t, i) => (
          <motion.div key={t.id + api.key} initial={{ x: 400, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 + i * 0.12 }}>
            <SentenceOption t={t} api={api} i={i} />
          </motion.div>
        ))}
      </div>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

function SentenceOption({ t, api, i, onPick }: { t: Token; api: NonNullable<ReturnType<typeof useRounds>>; i: number; onPick?: (ok: boolean) => void }) {
  const target = api.isTarget(t);
  return (
    <motion.div role="button" tabIndex={0} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
      animate={target && api.hint ? { scale: [1, 1.06, 1] } : {}} transition={target && api.hint ? { repeat: Infinity, duration: 0.9 } : {}}
      onClick={(e) => {
        if (api.locked) return;
        if (api.hint === 2 && !target) return;
        sfx('tap'); onPick?.(target);
        api.answer(target, elPt(e.currentTarget), { token: t });
      }}
      className="nq" style={{ minWidth: 620, padding: '8px 34px', borderRadius: 30, background: '#fff', border: `6px solid ${skinColor(i)}`, boxShadow: target && api.hint ? '0 0 30px #fff59a, 0 8px 0 rgba(0,0,0,.15)' : '0 8px 0 rgba(0,0,0,.15)', fontSize: fitFont(t.text, 90) > 40 ? 48 : 40, fontWeight: 700, color: 'var(--ink)', cursor: 'pointer', textAlign: 'center', opacity: api.hint === 2 && !target ? 0.45 : 1 }}>
      {t.text}
    </motion.div>
  );
}

// ================================================================ COMMAND ("read & do")
const CMD_MOOD: Record<OttiCommand, OttiMood> = { jump: 'jump', dance: 'dance', sleep: 'sleep', laugh: 'laugh', wave: 'wave', spin: 'spin', think: 'think', sing: 'sing' };
export function CommandGame() {
  const rounds = useActRounds();
  const api = useRounds(rounds, { successMs: 2600 });
  const [mood, setMood] = useState<OttiMood>('idle');
  useEffect(() => setMood('idle'), [api?.key]);
  if (!api) return null;
  const want: OttiCommand = api.round.data!.command;
  const all: { id: string; command: OttiCommand }[] = api.round.data!.all;
  return (
    <div className="layer">
      <PromptBar api={api} />
      <div style={{ position: 'absolute', left: 280, top: 150 }}>
        <Otti size={360} mood={mood} />
      </div>
      {/* thought bubble: what Otti wants to do */}
      <motion.div key={api.key} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.3 }} style={{ position: 'absolute', left: 580, top: 110, width: 300, height: 260 }}>
        <svg width="300" height="260" viewBox="0 0 300 260" style={{ position: 'absolute' }}>
          <ellipse cx="160" cy="110" rx="140" ry="105" fill="#fff" stroke="#c7b3ff" strokeWidth="5" />
          <circle cx="40" cy="220" r="18" fill="#fff" stroke="#c7b3ff" strokeWidth="4" /><circle cx="14" cy="250" r="9" fill="#fff" stroke="#c7b3ff" strokeWidth="3" />
        </svg>
        <div style={{ position: 'absolute', left: 90, top: 16 }}><Otti size={150} mood={CMD_MOOD[want]} autoTalk={false} /></div>
      </motion.div>
      <div style={{ position: 'absolute', top: 160, right: 70, display: 'flex', flexDirection: 'column', gap: 22 }}>
        {api.round.options.map((t, i) => (
          <motion.div key={t.id + api.key} initial={{ x: 400 }} animate={{ x: 0 }} transition={{ delay: 0.4 + i * 0.1 }}>
            <SentenceOption t={t} api={api} i={i} onPick={() => {
              const c = all.find((x) => x.id === t.id)?.command;
              if (c) { setMood(CMD_MOOD[c]); sfx(c === 'jump' ? 'jump' : c === 'sleep' ? 'snore' : c === 'laugh' ? 'giggle' : 'magic'); setTimeout(() => setMood('idle'), 2200); }
            }} />
          </motion.div>
        ))}
      </div>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

// ================================================================ STORY READER + comprehension
export function StoryGame() {
  const env = useEngine();
  const story = STORIES.find((s) => s.id === env.act.props?.story) ?? STORIES[0];
  const [page, setPage] = useState(0);
  const [quiz, setQuiz] = useState(false);
  const [reading, setReading] = useState(false);
  const p = story.pages[page];
  useEffect(() => {
    if (quiz) return;
    let alive = true;
    setReading(true);
    const t = setTimeout(async () => {
      if (page === 0) await narrator.say(story.title);
      if (!alive) return;
      await narrator.say(p.text);
      if (alive) setReading(false);
    }, 600);
    return () => { alive = false; clearTimeout(t); };
  }, [page, quiz]);
  if (quiz) return <StoryQuiz storyId={story.id} />;
  const words = p.text.split(/\s+/);
  const side = p.otti === 'left' ? { left: 120 } : p.otti === 'center' ? { left: 660 } : { right: 120 };
  return (
    <div className="layer">
      <AnimatePresence mode="wait">
        <motion.div key={page} className="layer" initial={{ rotateY: -70, opacity: 0, originX: 1 }} animate={{ rotateY: 0, opacity: 1 }} exit={{ rotateY: 70, opacity: 0 }} transition={{ duration: 0.6 }} style={{ perspective: 1200 }}>
          <div style={{ position: 'absolute', left: 230, top: 30, width: 1140, height: 640, borderRadius: 34, overflow: 'hidden', border: '10px solid #fff', boxShadow: '0 20px 40px rgba(0,0,0,.35)', background: '#fff' }}>
            <motion.img src={p.image} alt="" animate={{ scale: [1, 1.06] }} transition={{ duration: 12, ease: 'linear' }} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            {p.otti !== 'none' && (
              <motion.div initial={{ y: 300 }} animate={{ y: 0 }} transition={{ delay: 0.4, type: 'spring' }} style={{ position: 'absolute', bottom: -20, ...side }}>
                <Otti size={250} mood={(p.ottiMood ?? 'happy') as OttiMood} />
              </motion.div>
            )}
            <div className="outline-text nq" style={{ position: 'absolute', top: 14, right: 26, fontSize: 30, fontWeight: 700 }}>{story.title} · {page + 1}/{story.pages.length}</div>
          </div>
          <div style={{ position: 'absolute', left: 230, right: 230, top: 690, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '4px 16px', direction: 'rtl', padding: '12px 30px', borderRadius: 30, background: 'linear-gradient(180deg,#fffef8,#f6e7c8)', border: '6px solid #fff', boxShadow: '0 10px 0 #d2b98a' }}>
            {words.map((w, i) => (
              <motion.span key={i} className="nq" whileTap={{ scale: 0.9 }} onClick={() => hear(w.replace(/[.,!?״"]/g, ''))}
                style={{ fontSize: 56, fontWeight: 700, color: reading ? '#8a3ffc' : 'var(--ink)', cursor: 'pointer', transition: 'color .4s' }}>{w}</motion.span>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
      <div style={{ position: 'absolute', bottom: 22, left: 40, display: 'flex', gap: 16 }}>
        <button className="round-btn teal" aria-label="הקראה" onClick={() => { narrator.say(p.text); }} style={{ width: 90, height: 90 }}>
          <svg viewBox="0 0 24 24" fill="#fff"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16 8.5a5 5 0 0 1 0 7" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" /></svg>
        </button>
        <MicButton size={90} />
      </div>
      <div style={{ position: 'absolute', bottom: 30, right: 40, display: 'flex', gap: 16 }}>
        {page > 0 && <button className="btn3d white" onClick={() => { sfx('page'); setPage(page - 1); }}>הקודם</button>}
        <motion.button animate={reading ? {} : { scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 1.2 }} className="btn3d green"
          onClick={() => { sfx('page'); narrator.stop(); if (page + 1 < story.pages.length) setPage(page + 1); else { setQuiz(true); narrator.say(UI.storyQuestions); } }}>
          {page + 1 < story.pages.length ? 'הדף הבא' : 'לשאלות!'}
        </motion.button>
      </div>
    </div>
  );
}

function StoryQuiz({ storyId }: { storyId: string }) {
  const story = STORIES.find((s) => s.id === storyId)!;
  const rounds = useMemo<Round[]>(() => story.questions.map((q, i) => {
    const opts = q.options.map((o, k): Token => ({ id: `q${i}o${k}`, kind: 'text', text: o, say: o }));
    return { id: `sq${i}`, prompt: [q.q], target: opts[0], options: shuffle(opts), skills: ['skill:comprehension', 'skill:comp-' + q.kind, 'story:' + story.id] };
  }), []);
  const api = useRounds(rounds, { successMs: 1600, promptDelay: 1800 });
  if (!api) return null;
  return (
    <div className="layer">
      <div style={{ position: 'absolute', top: 40, left: 300, right: 80, display: 'flex', justifyContent: 'center' }}>
        <motion.div key={api.key} initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="round-btn teal" aria-label="השמעה" onClick={api.replay} style={{ width: 84, height: 84 }}><svg viewBox="0 0 24 24" fill="#fff"><path d="M4 9v6h4l5 4V5L8 9H4z" /></svg></button>
          <Plaque text={api.round.prompt[0]} size={60} wide />
        </motion.div>
      </div>
      <div style={{ position: 'absolute', top: 260, left: 300, right: 80, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
        {api.round.options.map((t, i) => (
          <motion.div key={t.id} initial={{ x: 300, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 + i * 0.1 }}>
            <SentenceOption t={t} api={api} i={i} />
          </motion.div>
        ))}
      </div>
      <Progress index={api.index} total={api.total} />
    </div>
  );
}

export { pick, rand };
