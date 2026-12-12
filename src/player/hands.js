// Hands + feet rig, rendered in their own pass (handScene) so they never clip
// into walls. `held`/`dropDown` are passed into updateHands() by main.js's frame
// loop rather than imported, so this module doesn't need to know about the
// inventory (items.js) or key-timing (player.js) — just the player's pose.
import * as THREE from 'three';
import { $ } from '../core/dom.js';
import { handScene } from '../core/scene.js';
import { mat } from '../core/graphics.js';
import { player } from './player.js';

const inkThin = new THREE.MeshBasicMaterial({ color: 0x3a2418, side: THREE.BackSide, fog: false });
inkThin.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.007;'); };
inkThin.customProgramCacheKey = () => 'inkthin';

function makeHand(side) {
  const H = new THREE.Group();
  // simple mitten: one smooth rounded paw + a thumb nub, thin ink outline
  const SK = 0xffd2b3;
  const paw = new THREE.Mesh(new THREE.CapsuleGeometry(.062, .1, 6, 14), mat(SK)); paw.rotation.x = Math.PI / 2; paw.scale.set(1, 1, .8); paw.position.z = -.02; H.add(paw);
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(.026, .04, 4, 10), mat(SK)); thumb.position.set(-side * .068, .008, -.05); thumb.rotation.set(Math.PI / 2, 0, -side * .5); H.add(thumb);
  [paw, thumb].forEach(m => { const o = new THREE.Mesh(m.geometry, inkThin); o.raycast = () => {}; m.add(o); });
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(.055, .078, .2, 12), mat(0xff8fab)); sleeve.rotation.x = Math.PI / 2; sleeve.position.z = .16; H.add(sleeve);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.072, .072, .05, 12), mat(0xfff6e8)); cuff.rotation.x = Math.PI / 2; cuff.position.z = .08; H.add(cuff);
  H.scale.set(1.3, 1.3, 1);   // tubby
  return H;
}
export const hands = { reach: 1, swing: 1, R: makeHand(1), L: makeHand(-1), holdRoot: new THREE.Group() };
hands.R.position.set(.3, -.3, -.55); hands.L.position.set(-.3, -.32, -.55); hands.holdRoot.position.set(0, -.26, -.6);
hands.root = new THREE.Group(); hands.root.add(hands.R, hands.L); hands.up = 0; handScene.add(hands.root, hands.holdRoot);
Object.assign(hands, { py: 0, pp: 0, sx: 0, sy: 0, ppx: 0, ppz: 0, mv: 0 });   // look-sway + walking state (arms are loose, not glued to the camera)

// ---- feet & legs: visible when you look down; they step as you walk and tuck when you jump
function makeFoot() {
  // tiny rounded bean sneaker: one smooth shape + a thin cream sole + a stubby leg
  const F = new THREE.Group(); F.scale.setScalar(.9);
  const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .1, 6, 14), mat(0xff8fab)); shoe.rotation.x = Math.PI / 2; shoe.scale.set(1, 1, .8); shoe.position.set(0, .065, -.02); F.add(shoe);
  const sole = new THREE.Mesh(new THREE.CapsuleGeometry(.076, .1, 6, 14), mat(0xfff6e8)); sole.rotation.x = Math.PI / 2; sole.scale.set(1, 1, .3); sole.position.set(0, .02, -.02); F.add(sole);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(.078, .088, .15, 12), mat(0x4aa3a2)); leg.position.set(0, .2, .09); leg.rotation.x = .3; F.add(leg);
  [shoe, leg].forEach(m => { const o = new THREE.Mesh(m.geometry, inkThin); o.raycast = () => {}; m.add(o); });
  return F;
}
const feet = { root: new THREE.Group(), L: makeFoot(), R: makeFoot() };
feet.L.position.set(-.12, -.95, .06); feet.R.position.set(.12, -.95, .06);
feet.root.add(feet.L, feet.R); handScene.add(feet.root);
function updateFeet(k) {
  feet.root.rotation.x = -player.pitch; feet.root.position.y = player.crouch * .55;  // the floor is closer when you duck
  const ph = player.bob, air = player.vy !== 0, mv = hands.mv;
  [[feet.L, -1, 1], [feet.R, 1, -1]].forEach(([F, sx, ph0]) => {
    let tz = .06 + Math.sin(ph) * ph0 * .12 * mv + (sx > 0 ? -.03 : .03), ty = -.95 + Math.max(0, Math.cos(ph) * ph0) * .09 * mv, rx = 0;
    if (air) { const rising = player.vy > 0; ty += rising ? .38 : .08; tz += sx > 0 ? -.2 : .15; rx = rising ? .5 : -.1; }
    F.position.x += (sx * .12 - F.position.x) * k; F.position.y += (ty - F.position.y) * k; F.position.z += (tz - F.position.z) * k;
    F.rotation.x += (rx - F.rotation.x) * k;
  });
}
export function updateHands(dt, t, held, dropDown) {
  const k = 1 - Math.exp(-dt * 16);
  const ch = dropDown && held ? Math.min(1, Math.max(0, (performance.now() - dropDown) / 1000 - .2)) : 0;   // throw charge 0..1
  const bar = $('#charge'); bar.classList.toggle('on', ch > 0); bar.firstElementChild.style.width = (ch * 100) + '%';
  hands.reach = Math.min(1, hands.reach + dt / .3); hands.swing = Math.min(1, hands.swing + dt / .35);
  // loose arms: they lag behind when you turn, and swing opposite your steps
  const idt = Math.max(dt, .001), ks = 1 - Math.exp(-dt * 9);
  hands.sx += (Math.max(-.08, Math.min(.08, (player.yaw - hands.py) / idt * .012)) - hands.sx) * ks;
  hands.sy += (Math.max(-.06, Math.min(.06, -(player.pitch - hands.pp) / idt * .01)) - hands.sy) * ks;
  hands.py = player.yaw; hands.pp = player.pitch;
  hands.mv += (Math.min(1, Math.hypot(player.pos.x - hands.ppx, player.pos.z - hands.ppz) / idt / 3.5) - hands.mv) * ks; hands.ppx = player.pos.x; hands.ppz = player.pos.z;
  const sw = Math.sin(player.bob) * hands.mv;
  const rp = Math.sin(hands.reach * Math.PI), sp = Math.sin(hands.swing * Math.PI);
  const bx = Math.sin(player.bob * .5) * .012, by = -Math.abs(Math.sin(player.bob)) * .014 - Math.max(-.05, Math.min(.05, player.vy * .004));
  // Arms rest down by your sides (like the feet: look down to see them). They rise into view when holding, reaching, throwing.
  const upT = Math.max(held ? 1 : 0, rp, sp, ch > 0 ? 1 : 0); hands.up += (upT - hands.up) * (1 - Math.exp(-dt * 9));
  const u = hands.up, lo = 1 - u, mix = (a, b) => a * lo + b * u;
  hands.root.rotation.x = -player.pitch * lo;       // resting arms hang in the world; raised arms follow the camera
  [[hands.R, held ? [.19, -.27, -.5] : [.3, -.3, -.55], 1], [hands.L, held ? [-.19, -.27, -.5] : [-.3, -.32, -.55], -1]].forEach(([H, hi, side]) => {
    const tx = mix(side * .4, hi[0]), ty = mix(-.72, hi[1]), tz = mix(-.46, hi[2]);
    const walkZ = -sw * side * (.13 * lo + .05 * u * (held ? .3 : 1));     // opposite arms swing fore/aft with your steps
    const walkY = Math.max(0, sw * side) * .03 * lo;                       // the forward hand lifts a touch
    const walkX = Math.sin(player.bob * .5) * .02 * lo * hands.mv - side * hands.mv * .015 * lo;
    H.position.x += (tx + bx * side + walkX + hands.sx - H.position.x) * k;
    H.position.y += (ty + by + walkY + hands.sy + sp * .08 + ch * .07 - H.position.y) * k;
    H.position.z += (tz - rp * .14 - sp * .18 + ch * .1 + walkZ - H.position.z) * k;
    H.rotation.x += (mix(-.7, .35) + sp * .25 + sw * side * .3 * lo - H.rotation.x) * k; H.rotation.y += (-side * (held ? .55 : mix(0, .22)) - H.rotation.y) * k;
  });
  const hr = hands.holdRoot; hr.position.y += (-.2 + by + ch * .07 - hr.position.y) * k; hr.position.z += (-.62 - rp * .1 - sp * .2 + ch * .1 - hr.position.z) * k;
  hr.rotation.y = Math.sin(t * 1.2) * .3; hr.position.x += (hands.sx * .6 - hr.position.x) * k;
  updateFeet(k);
}
