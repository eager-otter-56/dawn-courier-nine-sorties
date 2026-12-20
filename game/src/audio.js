// WebAudio sound, all synthesised: rotary engine tied to RPM, wind
// tied to airspeed, ring chime, mail-drop whistle, touchdown thud,
// delivery fanfare. Created lazily on first key/click (autoplay rules).

let ctx = null, engineOsc = null, engineGain = null, windGain = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator(); engineOsc.type = "sawtooth";
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(lp).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 900;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(bp).connect(windGain).connect(ctx.destination);
    noise.start();
  } catch { ctx = null; }
}

export function setMuted(m) {
  muted = m;
  if (ctx && muted) { engineGain.gain.value = 0; windGain.gain.value = 0; }
}

export function updateAudio(rpm, speedKmh, flying) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(38 + rpm * 0.055, t, 0.08);
  engineGain.gain.setTargetAtTime(flying ? 0.035 + rpm / 1400 * 0.05 : 0, t, 0.1);
  windGain.gain.setTargetAtTime(flying ? Math.min(0.09, speedKmh / 1600) : 0, t, 0.15);
}

function tone(freq, dur, type = "sine", vol = 0.12, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  ring: () => { tone(880, 0.35, "sine", 0.14); tone(1318, 0.5, "sine", 0.1, 0.07); },
  drop: () => tone(1400, 0.7, "sine", 0.06, 0, 500),
  thud: () => tone(70, 0.35, "sine", 0.3, 0, 40),
  crash: () => { tone(55, 0.8, "sawtooth", 0.22, 0, 30); tone(220, 0.4, "square", 0.06, 0, 60); },
  fanfare: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.45, "triangle", 0.14, i * 0.13)),
  click: () => tone(660, 0.08, "triangle", 0.08),
  warn: () => tone(440, 0.18, "square", 0.05),
};
