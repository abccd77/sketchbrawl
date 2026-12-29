/** Optional Web Audio SFX. Safe when muted, missing, or headless. */

let ctx = null;
let muted = false;

function audio() {
  if (muted) return null;
  try {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

function envGain(ac, duration, peak = 0.08) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(peak, ac.currentTime + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
  g.connect(ac.destination);
  return g;
}

export function setMuted(value) {
  muted = Boolean(value);
}

export function isMuted() {
  return muted;
}

export function playScratch() {
  const ac = audio();
  if (!ac) return;
  const buffer = ac.createBuffer(1, ac.sampleRate * 0.08, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800;
  src.connect(filter);
  filter.connect(envGain(ac, 0.08, 0.05));
  src.start();
}

export function playClick() {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  osc.type = "square";
  osc.frequency.setValueAtTime(420, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(180, ac.currentTime + 0.05);
  osc.connect(envGain(ac, 0.06, 0.04));
  osc.start();
  osc.stop(ac.currentTime + 0.06);
}

export function playBonk(crit = false) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(crit ? 180 : 140, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(60, ac.currentTime + 0.16);
  osc.connect(envGain(ac, 0.18, crit ? 0.1 : 0.07));
  osc.start();
  osc.stop(ac.currentTime + 0.18);
}

export function playShoot() {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(640, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(220, ac.currentTime + 0.1);
  osc.connect(envGain(ac, 0.1, 0.035));
  osc.start();
  osc.stop(ac.currentTime + 0.1);
}
