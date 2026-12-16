/**
 * Optional "read aloud to Otti" button.
 *
 * Privacy by design:
 *  - shown only when a parent enabled the microphone in the parents' area (settings.micEnabled);
 *  - microphone permission is requested only when the child taps the button;
 *  - audio is analysed locally for LOUDNESS only (Web Audio AnalyserNode) — nothing is recorded,
 *    stored or sent anywhere, and the stream is closed as soon as listening ends;
 *  - Otti never judges correctness from the voice: he only encourages ("I heard you read!").
 */
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useSettings } from '../progress/store';
import { narrator } from '../audio/narrator';
import { sfx } from '../audio/sfx';
import { UI } from '../content/uiLines';

type MicState = 'idle' | 'listening' | 'heard' | 'denied';

export function MicButton({ size = 90, onHeard, style }: { size?: number; onHeard?: () => void; style?: React.CSSProperties }) {
  const settings = useSettings();
  const [state, setState] = useState<MicState>('idle');
  const [level, setLevel] = useState(0);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  if (!settings.micEnabled || state === 'denied') return null;

  async function listen() {
    if (state === 'listening') { stop.current(); return; }
    narrator.stop();
    sfx('tap');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setState('denied');
      narrator.say(UI.micDenied);
      return;
    }
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx: AudioContext = new Ctx();
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize);
    let raf = 0, voiced = 0, silentAfter = 0, last = performance.now(), done = false;
    const started = last;
    const finish = (heard: boolean) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((t) => t.stop());
      ctx.close().catch(() => {});
      setLevel(0);
      if (heard) { setState('heard'); sfx('success'); narrator.say(UI.micHeard); onHeard?.(); setTimeout(() => setState('idle'), 2500); }
      else { setState('idle'); narrator.say(UI.micNothing); }
    };
    stop.current = () => finish(voiced > 500);
    setState('listening');
    const tick = () => {
      const now = performance.now(), dt = now - last;
      last = now;
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      setLevel(Math.min(1, rms * 12));
      if (rms > 0.03) { voiced += dt; silentAfter = 0; } else if (voiced > 0) silentAfter += dt;
      // a short reading was heard and then the child stopped → done; or give up after 10 s
      if (voiced > 500 && silentAfter > 1300) return finish(true);
      if (now - started > 10000) return finish(voiced > 500);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  const listening = state === 'listening';
  return (
    <motion.button aria-label="קוראים בקול לאותי" onClick={listen} whileTap={{ scale: 0.9 }}
      animate={listening ? { scale: 1 + level * 0.25 } : state === 'heard' ? { scale: [1, 1.2, 1] } : { scale: [1, 1.05, 1] }}
      transition={listening ? { duration: 0.08 } : { repeat: state === 'heard' ? 0 : Infinity, duration: 1.6 }}
      style={{ position: 'relative', width: size, height: size, borderRadius: '50%', border: '6px solid #fff', cursor: 'pointer', display: 'grid', placeItems: 'center',
        background: listening ? 'radial-gradient(circle at 35% 30%, #ffb3c7, #ff4d7d 60%, #c21f50)' : 'radial-gradient(circle at 35% 30%, #ffd9a6, #ff9a3d 60%, #d9661a)',
        boxShadow: `0 8px 0 ${listening ? '#8f1438' : '#9c4710'}, 0 14px 24px rgba(0,0,0,.3)`, ...style }}>
      {listening && <motion.span animate={{ scale: [1, 1.6], opacity: [0.6, 0] }} transition={{ repeat: Infinity, duration: 1.1 }}
        style={{ position: 'absolute', inset: -6, borderRadius: '50%', border: '5px solid #ff4d7d' }} />}
      <svg viewBox="0 0 24 24" width="55%" fill="#fff">
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M6 11a6 6 0 0 0 12 0M12 17v4M8.5 21h7" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    </motion.button>
  );
}
