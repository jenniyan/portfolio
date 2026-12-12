// A single short beep/chime — used for interaction feedback (pickup, elevator
// ding, cat purr, ...). Not the background music; see music.js for that.
import { getCtx } from './context.js';

export function tone(f, dur = 1.2, vol = .18) {
  try {
    const actx = getCtx();
    const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, actx.currentTime); g.gain.exponentialRampToValueAtTime(vol, actx.currentTime + .02);
    g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur + .1);
  } catch {}
}
export const ding = () => { tone(784); setTimeout(() => tone(1046, 1.4), 180); };
