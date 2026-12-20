// Focus sounds made by Swan itself (Web Audio): no files, no account, no internet, never cut off.
// Each sound is built from generated noise, shaped with filters and gentle movement.
// One shared engine for the whole app, so sounds keep playing on every page and with the panel closed.

export const SOUNDS = [
  { id: 'rain', name: 'Rain' },
  { id: 'ocean', name: 'Ocean waves' },
  { id: 'brown', name: 'Brown noise' },
  { id: 'fire', name: 'Fireplace' },
];

let ctx = null;
let master = null;
const voices = {}; // id -> { gain, stop() }
const listeners = new Set();

function notify() { listeners.forEach(fn => fn()); }
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export const isPlaying = (id) => !!voices[id];
export const anyPlaying = () => Object.keys(voices).length > 0;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// A few seconds of noise, looped. type: 'white' | 'pink' | 'brown'
const buffers = {};
function noiseBuffer(type) {
  if (buffers[type]) return buffers[type];
  const c = audio();
  const len = c.sampleRate * 6;
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let last = 0;
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === 'white') d[i] = w * 0.5;
      else if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
      else { // pink (Paul Kellet)
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      }
    }
    // soften the loop seam
    const fade = Math.floor(c.sampleRate * 0.05);
    for (let i = 0; i < fade; i++) { const k = i / fade; d[i] *= k; d[len - 1 - i] *= k; }
  }
  buffers[type] = buf;
  return buf;
}

function loop(type) {
  const src = audio().createBufferSource();
  src.buffer = noiseBuffer(type);
  src.loop = true;
  src.loopStart = 0.05;
  src.loopEnd = src.buffer.duration - 0.05;
  return src;
}
const filter = (type, freq, q = 0.7) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; return f; };

// little random sounds on top (rain drops, fire crackles)
function sparkles(out, { every, jitter, make }) {
  let timer = null;
  const next = () => { timer = setTimeout(() => { make(out); next(); }, every + Math.random() * jitter); };
  next();
  return () => clearTimeout(timer);
}
function burst(out, { freq, q, dur, level }) {
  const c = ctx;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer('white');
  const bp = filter('bandpass', freq, q);
  const g = c.createGain();
  const t = c.currentTime;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(out);
  src.start(t, Math.random() * 4);
  src.stop(t + dur + 0.05);
}

const BUILD = {
  rain(out) {
    const a = loop('pink'); const hp = filter('highpass', 500); const lp = filter('lowpass', 7000);
    const g = ctx.createGain(); g.gain.value = 0.9;
    a.connect(hp).connect(lp).connect(g).connect(out); a.start();
    const b = loop('brown'); const g2 = ctx.createGain(); g2.gain.value = 0.25; // soft rumble
    b.connect(filter('lowpass', 300)).connect(g2).connect(out); b.start();
    const stopDrops = sparkles(out, { every: 25, jitter: 120, make: (o) => burst(o, { freq: 2500 + Math.random() * 3500, q: 6, dur: 0.05 + Math.random() * 0.05, level: 0.08 + Math.random() * 0.12 }) });
    return () => { a.stop(); b.stop(); stopDrops(); };
  },
  ocean(out) {
    const a = loop('brown'); const lp = filter('lowpass', 900);
    const g = ctx.createGain(); g.gain.value = 0.45;
    // slow swell: a wave every ~8 seconds
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.12;
    const depth = ctx.createGain(); depth.gain.value = 0.35;
    lfo.connect(depth).connect(g.gain);
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.12;
    const fdepth = ctx.createGain(); fdepth.gain.value = 500;
    lfo2.connect(fdepth).connect(lp.frequency);
    a.connect(lp).connect(g).connect(out);
    const foam = loop('white'); const fg = ctx.createGain(); fg.gain.value = 0.04;
    foam.connect(filter('highpass', 3000)).connect(fg).connect(out);
    const lfo3 = ctx.createOscillator(); lfo3.frequency.value = 0.12; const d3 = ctx.createGain(); d3.gain.value = 0.035; lfo3.connect(d3).connect(fg.gain);
    [a, lfo, lfo2, foam, lfo3].forEach(n => n.start());
    return () => [a, lfo, lfo2, foam, lfo3].forEach(n => n.stop());
  },
  brown(out) {
    const a = loop('brown'); const g = ctx.createGain(); g.gain.value = 0.7;
    a.connect(filter('lowpass', 1200)).connect(g).connect(out); a.start();
    return () => a.stop();
  },
  fire(out) {
    const a = loop('brown'); const g = ctx.createGain(); g.gain.value = 0.5;
    a.connect(filter('lowpass', 600)).connect(g).connect(out); a.start();
    const stopCrackle = sparkles(out, { every: 60, jitter: 420, make: (o) => burst(o, { freq: 1800 + Math.random() * 4000, q: 1.5, dur: 0.01 + Math.random() * 0.03, level: 0.15 + Math.random() * 0.3 }) });
    const stopPops = sparkles(out, { every: 900, jitter: 2500, make: (o) => burst(o, { freq: 700 + Math.random() * 500, q: 2, dur: 0.06, level: 0.35 }) });
    return () => { a.stop(); stopCrackle(); stopPops(); };
  },
};

export function start(id, volume = 0.6) {
  if (voices[id] || !BUILD[id]) return;
  const c = audio();
  const gain = c.createGain();
  gain.gain.setValueAtTime(0, c.currentTime);
  gain.gain.linearRampToValueAtTime(volume, c.currentTime + 1.2); // gentle fade-in
  gain.connect(master);
  const stopNodes = BUILD[id](gain);
  voices[id] = { gain, stop: stopNodes };
  notify();
}

export function stop(id) {
  const v = voices[id];
  if (!v) return;
  delete voices[id];
  const t = ctx.currentTime;
  v.gain.gain.cancelScheduledValues(t);
  v.gain.gain.setValueAtTime(v.gain.gain.value, t);
  v.gain.gain.linearRampToValueAtTime(0, t + 0.8); // gentle fade-out
  setTimeout(() => { try { v.stop(); } catch { /* already stopped */ } v.gain.disconnect(); }, 900);
  notify();
}

export function setVolume(id, volume) {
  const v = voices[id];
  if (v) v.gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.1);
}

export function stopAll() { Object.keys(voices).forEach(stop); }
