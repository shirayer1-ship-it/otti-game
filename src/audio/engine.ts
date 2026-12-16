/** Shared WebAudio context + master buses (music / sfx). Created lazily on first user gesture. */
let ctx: AudioContext | null = null;
let musicGain: GainNode, sfxGain: GainNode, duckGain: GainNode, master: GainNode;

export function audio() {
  if (!ctx) {
    const AC = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    duckGain = ctx.createGain(); duckGain.connect(master);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.35; musicGain.connect(duckGain);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.55; sfxGain.connect(master);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return { ctx, musicGain, sfxGain, duckGain, master };
}
export const hasAudio = () => !!ctx;

/** Lower the music while the narrator speaks. */
export function duck(on: boolean) {
  if (!ctx) return;
  const t = ctx.currentTime;
  duckGain.gain.cancelScheduledValues(t);
  duckGain.gain.setTargetAtTime(on ? 0.12 : 1, t, on ? 0.08 : 0.4);
}

/** Unlock audio on the first interaction (mobile browsers). */
export function installUnlock() {
  const unlock = () => { audio(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}
