// The player: avatar state (position/look), keyboard & mouse input, pointer
// lock, and "what am I looking at" raycasting / interaction.
import * as THREE from 'three';
import { $, TOUCH } from '../core/dom.js';
import { camera } from '../core/scene.js';
import { inks } from '../core/graphics.js';
import { music } from '../audio/music.js';
import { toast, closeModals } from '../ui/ui.js';
import { select, heldItem, inspect, release } from './items.js';
import { hands } from './hands.js';
import { active, elevator, riding } from '../world/elevator.js';

export const R = 0.32;
export const player = { pos: new THREE.Vector3(0, 0, 0.1), vy: 0, yaw: 0, pitch: 0, bob: 0, crouch: 0 };  // crouch: 0 standing .. 1 fully down
export const keys = {};
export const ui = { locked: false, modal: null };
export const stick = { x: 0, y: 0 };   // touch joystick, -1..1 each way (y < 0 = forward)

// camera shake: owned here (reads happen in main.js's render step), but it's
// driven from the elevator and the subway train, so writes go through the
// setter rather than a bare cross-module assignment.
export let shake = 0;
export function setShake(v) { shake = v; }

// press-V fast-graphics toggle: owned here since the keydown handler lives
// here; graphics.js and main.js only ever read it.
export let postOn = !TOUCH;   // phones start on the fast path

addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyM' && !e.repeat) music.toggle();
  if (e.code === 'Space') e.preventDefault();
  if (e.code === 'KeyE' && ui.locked) interact();
  if (ui.locked && !ui.modal) {
    if (/^Digit[1-5]$/.test(e.code)) select(+e.code.slice(5) - 1);
    if (e.code === 'KeyQ' && !e.repeat) startDrop();
    if (e.code === 'KeyF' && heldItem()) inspect(heldItem());
  }
  if (e.code === 'KeyV') { postOn = !postOn; inks.forEach(o => o.visible = postOn); toast(postOn ? 'Fancy graphics on' : 'Fast graphics (V to switch back)'); }
  if (e.code === 'Escape' && ui.modal) closeModals();
});
export let dropDown = 0;   // when Q was pressed: tap = drop, hold = charge a throw
addEventListener('keyup', e => {
  keys[e.code] = false;
  if (e.code === 'KeyQ') endDrop();
});
// Q (or the touch drop button): tap = drop, hold = charge a throw
export function startDrop() { if (heldItem()) dropDown = performance.now(); }
export function endDrop() {
  if (!dropDown) return;
  const dur = (performance.now() - dropDown) / 1000; dropDown = 0; $('#charge').classList.remove('on');
  if (!heldItem()) return;
  if (dur < .2) release(1.4); else release(4.5 + Math.min(1, (dur - .2) / 1) * 12);
}
addEventListener('mousemove', e => {
  if (!ui.locked) return;
  player.yaw -= e.movementX * 0.0022;
  player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - e.movementY * 0.0022));
});
$('#c').addEventListener('mousedown', e => { if (TOUCH) return; if (!ui.locked) { if (!ui.modal) lock(); return; } if (e.button === 2) release(8); else interact(); });
// no pointer lock on touch screens: "locked" there just means playing (not paused on the start screen)
export function lock() {
  music.start();
  if (TOUCH) { if (ui.modal) return; ui.locked = true; $('#start').classList.remove('on'); return; }
  try { const p = $('#c').requestPointerLock(); p?.catch?.(() => {}); } catch {}
}
$('#go').onclick = lock;
$('#start').addEventListener('click', e => { if (e.target.id === 'start') lock(); });
function setLocked(on) {
  ui.locked = on;
  $('#start').classList.toggle('on', !ui.locked && !ui.modal);
  if (!ui.locked) { for (const k in keys) keys[k] = false; stick.x = stick.y = 0; dropDown = 0; $('#charge').classList.remove('on'); }
}
document.addEventListener('pointerlockchange', () => setLocked(document.pointerLockElement === $('#c')));
export const pause = () => setLocked(false);   // the touch pause button (Esc does this on desktop)

/* ---- what am I looking at? ---- */
const ray = new THREE.Raycaster(); ray.far = 4;
let target = null, targetObj = null;
function visibleChain(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
function aim() {
  if (riding || ui.modal) return null;
  ray.setFromCamera({ x: 0, y: 0 }, camera);
  const roots = active ? [elevator, active.group] : [elevator];
  const hits = ray.intersectObjects(roots, true);
  for (const h of hits) {
    if (!visibleChain(h.object)) continue;
    if (h.object.material && h.object.material.transparent && h.object.material.opacity < .3 && !h.object.userData.interact) {
      // glass: look through, unless it belongs to an interactable
      let o = h.object, ok = false; for (; o; o = o.parent) if (o.userData.interact) ok = true; if (!ok) continue; }
    for (let o = h.object; o; o = o.parent) if (o.userData.interact) { targetObj = o; return o.userData.interact; }
    return null;      // first solid surface blocks the ray
  }
  return null;
}
// called once per frame by main.js; caches the result in `target` so the
// E/click handlers below act on exactly what was shown in the prompt.
export function updateAim() { targetObj = null; target = aim(); return target; }
export const aimed = () => target;   // what the crosshair was on last frame (items.js uses it for the hover glow)
export const aimedObject = () => targetObj;   // the object that owns it (for the hover outline)
export function interact() { if (target && target.label && !ui.modal) { hands.reach = 0; target.fn(); } }

// A collider with a `top` is furniture you can stand on: it only blocks you while you're
// below that height. STEP_UP is the leeway that makes landing a jump on its edge forgiving
// (a collider's own `step` overrides it — stairs use that so you can walk straight up them).
// A collider with a `bottom` floats (a loft floor, a railing up there): you can walk under it
// as long as your head stays below it.
const STEP_UP = .12;
export const HEAD = 1.8;
const hits = (b, x, z, r) => x > b.minx - r && x < b.maxx + r && z > b.minz - r && z < b.maxz + r;
export function blocked(x, z, cols, r = R, y = 0) {
  for (const b of cols) if (hits(b, x, z, r) && !(b.top != null && y >= b.top - (b.step ?? STEP_UP)) && !(b.bottom != null && y + HEAD <= b.bottom)) return true; return false;
}
// Height of whatever the player is standing over (0 = the floor).
export function groundAt(x, z, y, cols, r = R) {
  let g = 0;
  for (const b of cols) if (b.top != null && b.top > g && y >= b.top - (b.step ?? STEP_UP) && hits(b, x, z, r)) g = b.top;
  return g;
}
// Lowest floating thing overhead (Infinity = open sky): a jump under the loft bumps your head on it.
export function ceilingAt(x, z, y, cols, r = R) {
  let c = Infinity;
  for (const b of cols) if (b.bottom != null && b.bottom < c && y < b.bottom && hits(b, x, z, r)) c = b.bottom;   // feet below it = it's overhead
  return c;
}
