// Synthesised WebAudio sounds only — no audio files, no network.
// Each effect is a short oscillator/envelope blip. Audio starts lazily on
// the first user gesture (browsers block sound before one); in screenshot
// mode the context is never created.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.08, delay = 0, lowpass = 1200) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

/** Play a named effect. Unknown names are silent. */
export function playSound(name) {
  if (!ctx || muted) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  switch (name) {
    case 'dig': noise(0.14, 0.14, 0, 500); tone(120, 0.12, 'triangle', 0.1, 60); break;
    case 'plant': tone(520, 0.1, 'sine', 0.1, 780); tone(780, 0.12, 'sine', 0.08, 1040, 0.07); break;
    case 'water': noise(0.35, 0.1, 0, 2400); tone(900, 0.3, 'sine', 0.03, 500); break;
    case 'feed': noise(0.12, 0.09, 0, 800); tone(740, 0.1, 'sine', 0.09, 1180); tone(1180, 0.14, 'sine', 0.07, 1560, 0.08); break;
    case 'sparkle': [1047, 1319, 1568].forEach((f, i) => tone(f, 0.12, 'sine', 0.08, null, i * 0.07)); break;
    case 'harvest': tone(660, 0.09, 'triangle', 0.12); tone(880, 0.12, 'triangle', 0.12, null, 0.08); tone(1320, 0.16, 'sine', 0.08, null, 0.16); break;
    case 'coin': tone(988, 0.08, 'square', 0.05); tone(1319, 0.18, 'square', 0.05, null, 0.07); break;
    case 'order': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.1, null, i * 0.09)); break;
    case 'weed': noise(0.18, 0.12, 0, 900); tone(300, 0.12, 'sawtooth', 0.05, 140); break;
    case 'error': tone(180, 0.16, 'square', 0.06, 120); break;
    case 'click': tone(700, 0.05, 'sine', 0.07); break;
    case 'chime': [392, 523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.09, null, i * 0.11)); break;
    case 'season': [262, 330, 392, 523, 659].forEach((f, i) => tone(f, 0.25, 'triangle', 0.09, null, i * 0.1)); break;
    default: break;
  }
}
