// Tiny WebAudio synth: every sound is made here, no files, no network.
// The context is created on the first user gesture, as browsers require.

let ctx = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.12, slide = 0, delay = 0 } = {}) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.1, freq = 900, delay = 0 } = {}) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

const SOUNDS = {
  cast: () => noise(0.35, { gain: 0.07, freq: 1400 }),
  splash: () => { noise(0.28, { gain: 0.14, freq: 700 }); tone(320, 0.18, { slide: -180, gain: 0.05 }); },
  nibble: () => tone(880, 0.07, { type: 'triangle', gain: 0.05 }),
  bite: () => { tone(1320, 0.12, { type: 'triangle', gain: 0.12 }); tone(1760, 0.16, { type: 'triangle', gain: 0.1, delay: 0.08 }); },
  hook: () => { noise(0.15, { gain: 0.1, freq: 2000 }); tone(520, 0.14, { slide: 260, gain: 0.08 }); },
  reel: () => tone(2100, 0.03, { type: 'square', gain: 0.015 }),
  surge: () => noise(0.4, { gain: 0.09, freq: 480 }),
  snap: () => { tone(2400, 0.09, { type: 'square', gain: 0.1, slide: -1900 }); noise(0.2, { gain: 0.08, freq: 2600 }); },
  catch: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.1, delay: i * 0.09 })),
  coin: () => { tone(1568, 0.1, { type: 'square', gain: 0.045 }); tone(2093, 0.18, { type: 'square', gain: 0.04, delay: 0.07 }); },
  buy: () => { tone(784, 0.12, { type: 'triangle', gain: 0.09 }); tone(1175, 0.2, { type: 'triangle', gain: 0.09, delay: 0.09 }); },
  miss: () => tone(392, 0.25, { slide: -140, gain: 0.07 }),
  dusk: () => [392, 330, 262].forEach((f, i) => tone(f, 0.4, { type: 'triangle', gain: 0.08, delay: i * 0.22 })),
};

export function playSound(g, name) {
  if (g.muted || !SOUNDS[name]) return;
  try { SOUNDS[name](); } catch { /* audio is decoration, never fatal */ }
}
