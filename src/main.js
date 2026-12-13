// Entry point: wires every module together and runs the frame loop.
// (CONTENT's title/tagline injection already happened as soon as content.js
// loaded — see that file — so it isn't repeated here.)
import * as THREE from 'three';
import './content/content.js';
import { renderer, scene, camera, handScene, handCam, composer } from './core/scene.js';
import { player, keys, stick, ui, shake, postOn, dropDown, blocked, groundAt, ceilingAt, HEAD, R, updateAim, aimedObject } from './player/player.js';
import { updateHighlight } from './core/highlight.js';
import { showPrompt, hidePrompt, toast } from './ui/ui.js';
import { music } from './audio/music.js';
import { active, setWorld, ride, allColliders } from './world/elevator.js';
import { items, inv, renderHotbar, scrollSelect, heldItem, pickUp, release, giveToCat, updateFx, updateItems, spawnResume } from './player/items.js';
import { hands, updateHands } from './player/hands.js';
import { stepPhysics } from './core/physics.js';
import { updateExhibits } from './ui/exhibits.js';
import { preload } from './core/models.js';
import { updateTouch } from './player/touch.js';
import { MODELS, CUSTOM_MODELS } from './core/assets.js';

// the wheel scrolls whatever the crosshair is on if it scrolls (like the Avision monitor), otherwise the hotbar
addEventListener('wheel', e => { if (!ui.locked || ui.modal) return; const o = aimedObject(); if (o?.userData.onWheel) o.userData.onWheel(e.deltaY); else scrollSelect(e.deltaY > 0 ? 1 : -1); }, { passive: true });
addEventListener('contextmenu', e => e.preventDefault());
renderHotbar();
spawnResume();

// Every floor is built lazily on first visit, so the Kenney props it needs
// (train, arcade cabinets, food, lego bricks, furniture) must already be in
// the cache by then — load them all now, during the "click to step inside" screen.
const goBtn = document.getElementById('go'), goLabel = goBtn.textContent;
goBtn.disabled = true; goBtn.style.opacity = '.6'; goBtn.textContent = 'Setting up the building…';
preload(Object.values(MODELS)).then(() => {
  goBtn.disabled = false; goBtn.style.opacity = ''; goBtn.textContent = goLabel;
  setTimeout(() => toast('Press a floor button in the elevator (look at it, then E)'), 800);
  preload(Object.values(CUSTOM_MODELS));
});

function update(dt, t) {
  const cols = allColliders(), crouching = ui.locked && !ui.modal && keys.KeyC;
  player.crouch += ((crouching ? 1 : 0) - player.crouch) * (1 - Math.exp(-dt * 12));
  if (ui.locked && !ui.modal) {
    // keys are all-or-nothing; the touch stick is analog (a small push walks slowly, pushed to the rim runs)
    const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
    const s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
    const run = keys.ShiftLeft || keys.ShiftRight || Math.hypot(stick.x, stick.y) > .95;
    const sp = crouching ? 1.8 : run ? 6.2 : 3.6, len = Math.hypot(f, s) || 1, amt = Math.min(1, len);
    const dx = (-Math.sin(player.yaw) * f + Math.cos(player.yaw) * s) / len * amt * sp * dt;
    const dz = (-Math.cos(player.yaw) * f - Math.sin(player.yaw) * s) / len * amt * sp * dt;
    if (!blocked(player.pos.x + dx, player.pos.z, cols, R, player.pos.y)) player.pos.x += dx;
    if (!blocked(player.pos.x, player.pos.z + dz, cols, R, player.pos.y)) player.pos.z += dz;
    if (f || s) player.bob += dt * sp * amt * 2.2;
  }
  const ground = groundAt(player.pos.x, player.pos.z, player.pos.y, cols);
  if (ui.locked && !ui.modal && keys.Space && player.pos.y <= ground + .001) player.vy = 6.2;  // ~1.3 high: clears every bench and mushroom
  player.vy -= 15 * dt; player.pos.y += player.vy * dt; if (player.pos.y < ground && player.vy <= 0) { player.pos.y = ground; player.vy = 0; }
  const ceil = ceilingAt(player.pos.x, player.pos.z, player.pos.y, cols);
  if (player.pos.y + HEAD > ceil && ceil - HEAD >= ground) { player.pos.y = ceil - HEAD; player.vy = Math.min(player.vy, 0); }
  active?.update?.(dt, t); stepPhysics(dt, player.pos); updateItems(dt, t); updateHands(dt, t, heldItem(), dropDown); updateFx(dt);
  const bob = Math.sin(player.bob) * .035;
  camera.position.set(player.pos.x, player.pos.y + 1.65 - player.crouch * .7 + bob, player.pos.z);
  if (shake > 0) { camera.position.x += (Math.random() - .5) * .03 * shake; camera.position.y += (Math.random() - .5) * .03 * shake; }
  camera.rotation.set(player.pitch, player.yaw, 0);
  const target = updateAim();
  if (target && target.label) showPrompt(target.label, target); else hidePrompt();
  updateHighlight(target && target.label ? (target.item?.group || aimedObject()) : null, dt, t);
  updateExhibits(active?.exhibits, player.pos);
  updateTouch();
}
let last = performance.now(), clock = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
  try { update(dt, clock); } catch (e) { if (!frame.warned) { console.error('update error', e); frame.warned = true; } }
  if (postOn) composer.render(); else { renderer.autoClear = false; renderer.clear(); renderer.render(scene, camera); renderer.clearDepth(); renderer.render(handScene, handCam); renderer.autoClear = true; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__dbg = { music, ui, ride, setWorld, items, pickUp, release, giveToCat, inv, player, THREE, scene, camera, get active() { return active; } };
