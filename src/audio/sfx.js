// Little station sounds: the arrival chime, the desk phone's ring, and the clatter of a split-flap board.
// vol is already scaled for distance by the caller where that matters.
import { getCtx } from './context.js';
import { tone } from './tone.js';

// the three-note "now arriving" chime, and a falling two-note one as the doors close
export function arrivalChime() { tone(659, .9, .12); setTimeout(() => tone(523, .9, .12), 330); setTimeout(() => tone(784, 1.5, .12), 660); }
export function doorsChime() { tone(784, .45, .08); setTimeout(() => tone(587, .7, .08), 220); }

// an old desk phone: two quick bursts of a warbling bell
export function ring(vol = .1) {
  if (vol < .004) return;
  try {
    const ctx = getCtx(), t0 = ctx.currentTime;
    for (const start of [0, .42]) {
      const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = 1250; lfo.type = 'square'; lfo.frequency.value = 22; lg.gain.value = 120;   // the bell's rattle
      lfo.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(.0001, t0 + start); g.gain.exponentialRampToValueAtTime(vol, t0 + start + .02);
      g.gain.setValueAtTime(vol, t0 + start + .3); g.gain.exponentialRampToValueAtTime(.0001, t0 + start + .36);
      o.connect(g).connect(ctx.destination); o.start(t0 + start); lfo.start(t0 + start); o.stop(t0 + start + .4); lfo.stop(t0 + start + .4);
    }
  } catch {}
}

// split-flap clatter: a handful of tiny filtered noise clicks
let noise = null;
export function flaps(vol = .06, count = 6) {
  if (vol < .004) return;
  try {
    const ctx = getCtx();
    if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * .03, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
    for (let k = 0; k < count; k++) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), at = ctx.currentTime + k * .045 + Math.random() * .02;
      s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 1500; f.Q.value = 1.2; g.gain.value = vol * (.6 + Math.random() * .5);
      s.connect(f).connect(g).connect(ctx.destination); s.start(at);
    }
  } catch {}
}
