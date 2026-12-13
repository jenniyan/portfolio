// Tiny, dependency-free helpers used everywhere.
export const $ = s => document.querySelector(s);
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export function anim(ms, fn) {
  return new Promise(res => {
    const t0 = performance.now();
    (function step() {
      const t = Math.min(1, (performance.now() - t0) / ms);
      fn(t);
      t < 1 ? requestAnimationFrame(step) : res();
    })();
  });
}
// phones/tablets: no pointer lock or keyboard, so touch.js adds on-screen controls
export const TOUCH = matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0;
export const FONT = 'Fredoka, "Trebuchet MS", sans-serif';

// Almost every module imports this file (for $, FONT, anim, ...), so parking
// the font-load wait here reproduces the original single-file behaviour:
// nothing that draws text-on-canvas textures runs before the font is ready
// (or a 1.5s timeout gives up and falls back to the system font).
await Promise.race([document.fonts.load('700 32px Fredoka').catch(() => {}), sleep(1500)]);
