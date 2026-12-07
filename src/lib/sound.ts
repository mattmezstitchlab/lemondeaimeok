let ctx: AudioContext | null = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
  return ctx;
}
function tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', delay = 0) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
}
export const tick = () => tone(1800, 0.03, 0.025, 'triangle');
export const chime = () => { tone(523.25, 1.4, 0.05); tone(783.99, 1.8, 0.035, 'sine', 0.18); tone(1046.5, 2.2, 0.025, 'sine', 0.4); };
export const soft = () => { tone(392, 1.2, 0.04); tone(587.33, 1.6, 0.03, 'sine', 0.25); };
export const wake = () => { ac(); };

/* Ambiance générée sur l'appareil (aucun fichier, aucun service) */
let pad: { oscs: OscillatorNode[]; gain: GainNode; filter: BiquadFilterNode } | null = null;
export function setPad(freqs: number[], vol = 0.045) {
  const c = ac(); if (!c) return;
  if (pad) { pad.oscs.forEach((o, i) => o.frequency.setTargetAtTime(freqs[i % freqs.length], c.currentTime, 1.4)); pad.gain.gain.setTargetAtTime(vol, c.currentTime, 0.8); return; }
  const gain = c.createGain(); gain.gain.value = 0.0001; const filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900; filter.Q.value = 0.4;
  const oscs = [0, 1, 2, 3, 4].map((i) => { const o = c.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = freqs[i % freqs.length] * (i === 4 ? 2 : 1); o.detune.value = (i - 2) * 6; o.connect(filter); o.start(); return o; });
  const lfo = c.createOscillator(); const lg = c.createGain(); lfo.frequency.value = 0.08; lg.gain.value = 260; lfo.connect(lg).connect(filter.frequency); lfo.start();
  filter.connect(gain).connect(c.destination); gain.gain.setTargetAtTime(vol, c.currentTime, 1.2); pad = { oscs, gain, filter };
}
export function stopPad() {
  const c = ctx; if (!pad || !c) { pad = null; return; } const p = pad; pad = null; p.gain.gain.setTargetAtTime(0.0001, c.currentTime, 0.4);
  setTimeout(() => { p.oscs.forEach((o) => { try { o.stop(); } catch { /* ignore */ } }); }, 1600);
}
