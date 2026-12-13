// On-screen controls for phones and tablets (only built when dom.js's TOUCH is set;
// desktop never runs any of this). They feed the same state the keyboard and mouse do:
//   left half of the screen  a floating joystick, written into `stick` (analog walk, rim = run)
//   right half               drag to look; a quick tap uses whatever the crosshair is on (like E);
//                            on a scrollable screen, up/down drags scroll it instead (like the wheel)
//   buttons                  jump, crouch, drop/throw (tap/hold, like Q), inspect (F), pause (Esc)
//   hotbar slots             tap to equip, tap again to put away (like 1-5)
import { $, TOUCH } from '../core/dom.js';
import { player, keys, stick, ui, interact, startDrop, endDrop, pause, aimedObject } from './player.js';
import { select, heldItem, inspect } from './items.js';

const LOOK = 0.0048;        // radians per pixel dragged
const STICK_R = 56;         // px from the joystick's centre to its rim
const TAP_MS = 260, TAP_PX = 12;
const SCROLL = 2.2;        // wheel units per pixel dragged on a scrollable screen

let pad = null, knob = null, btns = {};

if (TOUCH) {
  document.body.classList.add('touch');
  $('#go').textContent = 'Tap to step inside';

  const hud = document.createElement('div'); hud.id = 'touch';
  hud.innerHTML = `
    <div id="tStick"><i></i></div>
    <button id="tPause" aria-label="Pause">❚❚</button>
    <div id="tBtns">
      <button id="tInspect" aria-label="Inspect item">🔍</button>
      <button id="tDrop" aria-label="Drop, hold to throw">⤵</button>
      <button id="tCrouch" aria-label="Crouch">⇩</button>
      <button id="tJump" aria-label="Jump">⇧</button>
    </div>`;
  document.body.appendChild(hud);
  pad = $('#tStick'); knob = pad.firstElementChild;
  for (const id of ['tInspect', 'tDrop', 'tCrouch', 'tJump']) btns[id] = $('#' + id);

  // ---- joystick + look, both on the canvas so two thumbs work at once ----
  const c = $('#c');
  let stickId = null, stickO = null, lookId = null, lookLast = null, lookStart = null;
  c.addEventListener('pointerdown', e => {
    e.preventDefault();   // no emulated mouse events afterwards
    if (!ui.locked || ui.modal) return;
    if (e.clientX < innerWidth * .45 && stickId == null) {
      stickId = e.pointerId; stickO = { x: e.clientX, y: e.clientY };
      pad.style.left = e.clientX + 'px'; pad.style.top = e.clientY + 'px'; pad.classList.add('on');
    } else if (lookId == null) {
      lookId = e.pointerId; lookLast = lookStart = { x: e.clientX, y: e.clientY, t: performance.now() };
    } else return;
    c.setPointerCapture(e.pointerId);
  });
  c.addEventListener('pointermove', e => {
    if (e.pointerId === stickId) {
      let dx = e.clientX - stickO.x, dy = e.clientY - stickO.y; const d = Math.hypot(dx, dy);
      if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      // small dead zone so a resting thumb doesn't creep
      const m = Math.hypot(dx, dy) / STICK_R, k = m < .12 ? 0 : (m - .12) / .88 / (m || 1);
      stick.x = dx / STICK_R * k; stick.y = dy / STICK_R * k;
    } else if (e.pointerId === lookId) {
      if (!ui.locked || ui.modal) return;
      const dx = e.clientX - lookLast.x, dy = e.clientY - lookLast.y, scroller = aimedObject()?.userData.onWheel;
      player.yaw -= dx * LOOK;
      // on something scrollable (the redesign monitor), up/down drags scroll it, like the mouse wheel; left/right still turns
      if (scroller) scroller(-dy * SCROLL);
      else player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - dy * LOOK));
      lookLast = { x: e.clientX, y: e.clientY };
    }
  });
  const end = e => {
    if (e.pointerId === stickId) {
      stickId = null; stick.x = stick.y = 0; knob.style.transform = ''; pad.classList.remove('on');
    } else if (e.pointerId === lookId) {
      lookId = null;
      const quick = performance.now() - lookStart.t < TAP_MS && Math.hypot(e.clientX - lookStart.x, e.clientY - lookStart.y) < TAP_PX;
      if (quick && e.type === 'pointerup' && ui.locked) interact();
    }
  };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);

  // ---- buttons ----
  const hold = (el, down, up) => {
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); el.classList.add('down'); down(); });
    const off = () => { if (!el.classList.contains('down')) return; el.classList.remove('down'); up?.(); };
    el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off);
  };
  hold(btns.tJump, () => keys.Space = true, () => keys.Space = false);
  hold(btns.tCrouch, () => { keys.KeyC = !keys.KeyC; btns.tCrouch.classList.toggle('lit', keys.KeyC); });
  hold(btns.tDrop, startDrop, endDrop);
  hold(btns.tInspect, () => { if (heldItem()) inspect(heldItem()); });
  // on click, not pointerdown: otherwise the tap's trailing click lands on the start screen it just opened and resumes
  $('#tPause').addEventListener('click', e => { e.stopPropagation(); pause(); });

  // hotbar: tap a slot (it's re-rendered often, so listen on the bar itself)
  $('#hotbar').addEventListener('pointerdown', e => {
    const slot = e.target.closest('.slot'); if (!slot || !ui.locked || ui.modal) return;
    e.preventDefault(); select([...slot.parentNode.children].indexOf(slot));
  });

  // the browser shouldn't pinch-zoom or pull-to-refresh mid-game
  document.addEventListener('gesturestart', e => e.preventDefault());
}

// once a frame from main.js: only show the controls while playing, and the item buttons while holding something
export function updateTouch() {
  if (!TOUCH) return;
  const playing = ui.locked && !ui.modal, held = !!heldItem();
  document.body.classList.toggle('playing', playing);
  btns.tInspect.classList.toggle('off', !held); btns.tDrop.classList.toggle('off', !held);
  if (!playing) { stick.x = stick.y = 0; knob.style.transform = ''; pad.classList.remove('on'); }
  btns.tCrouch.classList.toggle('lit', !!keys.KeyC);
}
