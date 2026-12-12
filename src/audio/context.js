// Shared AudioContext singleton. tone.js and music.js both lazily create
// sounds and must share one context (browsers are stingy about letting a
// page open more than a couple), so this one tiny accessor is the single
// place that owns it.
let actx = null;
export function getCtx() {
  actx ??= new AudioContext();
  return actx;
}
