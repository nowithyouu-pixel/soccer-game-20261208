// Lantern League — all sound is synthesized with WebAudio, no audio files.
// One job: kick thump, whistle blasts, and the crowd roar when a goal goes in.
let ctx = null;
let muted = false;
let cheerNodes = null;
let unlocked = false;

function audioCtx() {
  // No sound before the player's first gesture: browsers block the context
  // anyway, and creating it early only logs autoplay warnings.
  if (!unlocked) return null;
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

// Call from the first user gesture; browsers block audio before one.
export function unlockAudio() {
  unlocked = true;
  const ac = audioCtx();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

export function setMuted(m) {
  muted = m;
}

export function isMuted() {
  return muted;
}

export function playKick(power = 1) {
  const ac = audioCtx();
  if (!ac || muted) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150 + 60 * power, t);
  osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
  gain.gain.setValueAtTime(0.5 * power, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.15);
}

export function playPass() {
  const ac = audioCtx();
  if (!ac || muted) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(420, t);
  osc.frequency.exponentialRampToValueAtTime(240, t + 0.08);
  gain.gain.setValueAtTime(0.22, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.1);
}

export function playWhistle(blasts = 1) {
  const ac = audioCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime;
  for (let b = 0; b < blasts; b++) {
    const t = t0 + b * 0.45;
    const osc = ac.createOscillator();
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    const gain = ac.createGain();
    osc.type = 'square';
    osc.frequency.value = 2350;
    lfo.type = 'sine';
    lfo.frequency.value = 32;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain).connect(osc.frequency);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.03);
    gain.gain.setValueAtTime(0.12, t + 0.28);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.38);
    lfo.start(t);
    lfo.stop(t + 0.38);
  }
}

// A crowd roar: filtered noise swelling up, then fading over ~2.5 seconds.
export function playCheer() {
  const ac = audioCtx();
  if (!ac || muted) return;
  stopCheer();
  const t = ac.currentTime;
  const len = Math.floor(ac.sampleRate * 2.6);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.6;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.5, t + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
  cheerNodes = { src, gain };
}

export function stopCheer() {
  if (cheerNodes) {
    try {
      cheerNodes.src.stop();
    } catch { /* already stopped */ }
    cheerNodes = null;
  }
}
