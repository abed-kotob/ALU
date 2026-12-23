// Tiny synthesised sound effects, so no audio files are needed.

let ctx;
let muted = false;
try {
  muted = localStorage.getItem('arcade.muted') === '1';
} catch {
  // Storage can be unavailable in private windows.
}

const TONES = {
  move: [[330, 0.04]],
  pop: [[520, 0.05]],
  hit: [[180, 0.1]],
  jump: [[440, 0.07]],
  score: [[660, 0.06], [880, 0.08]],
  win: [[523, 0.1], [659, 0.1], [784, 0.18]],
  lose: [[220, 0.12], [160, 0.25]],
};

export const isMuted = () => muted;

export function toggleMuted() {
  muted = !muted;
  try {
    localStorage.setItem('arcade.muted', muted ? '1' : '0');
  } catch {
    // ignore
  }
  return muted;
}

export function sfx(name) {
  if (muted || !window.AudioContext) return;
  try {
    ctx ||= new AudioContext();
    let at = ctx.currentTime;
    for (const [freq, len] of TONES[name] || TONES.move) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + len);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + len);
      at += len * 0.8;
    }
  } catch {
    // Audio is optional.
  }
}
