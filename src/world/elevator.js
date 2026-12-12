// The elevator cab (doors, button panel, floor display) and the "world
// manager": which floor is currently built/visible, and riding between them.
import * as THREE from 'three';
import { $, sleep, ease, anim, FONT } from '../core/dom.js';
import { scene, hemi, HEMI_DEFAULT } from '../core/scene.js';
import { box, mat, label, inkOutlines } from '../core/graphics.js';
import { plant } from '../core/decor.js';
import { tone, ding } from '../audio/tone.js';
import { music } from '../audio/music.js';
import { rebuildStatics, syncWorldBodies } from '../core/physics.js';
import { toast, hidePrompt } from '../ui/ui.js';
import { postOn, setShake } from '../player/player.js';
import { spawnArtifactsFor, spawnPlushie } from '../player/items.js';
import { preload } from '../core/models.js';
import { CUSTOM_MODELS } from '../core/assets.js';
import { buildSubway } from './subway.js';
import { buildGallery } from './gallery.js';
import { buildMuseum } from './museum.js';
import { buildGuestRoom } from './guestroom.js';

export const elevator = new THREE.Group(); scene.add(elevator);
const WOOD = 0xb5703f, CREAM = 0xf2e3c6, GOLD = 0xf2b84b;
box(elevator, 3.2, .1, 3.4, 0, -.05, 0, 0x5b3f33);
box(elevator, 3.2, .1, 3.4, 0, 3.15, 0, CREAM);
box(elevator, .1, 3.2, 3.4, -1.55, 1.55, 0, WOOD);
box(elevator, .1, 3.2, 3.4, 1.55, 1.55, 0, WOOD);
box(elevator, 3.2, 3.2, .1, 0, 1.55, 1.55, WOOD);
box(elevator, .04, .08, 2.8, -1.47, 1.0, 0, GOLD);          // handrails
box(elevator, 2.8, .08, .04, 0, 1.0, 1.47, GOLD);
box(elevator, 1.0, .06, 1.0, 0, 3.08, 0, 0xfff2c4, { emissive: 0xffe9a8, emissiveIntensity: 1 });
const eLight = new THREE.PointLight(0xffe2b0, 4, 0, 2); eLight.position.set(0, 2.7, 0); elevator.add(eLight);
// shared front wall (the "back wall" of every floor)
box(elevator, 31.2, 8, .2, -16.4, 4, -1.6, CREAM);
box(elevator, 31.2, 8, .2, 16.4, 4, -1.6, CREAM);
box(elevator, 1.6, 5.6, .2, 0, 5.2, -1.6, CREAM);
box(elevator, .12, 2.5, .26, -.86, 1.25, -1.6, GOLD); box(elevator, .12, 2.5, .26, .86, 1.25, -1.6, GOLD); box(elevator, 1.84, .12, .26, 0, 2.5, -1.6, GOLD);
const doorL = box(elevator, .8, 2.4, .08, -.4, 1.2, -1.6, 0xc9ccd1);
const doorR = box(elevator, .8, 2.4, .08, .4, 1.2, -1.6, 0xc9ccd1);
let doorOpen = 0;
function applyDoors() { doorL.position.x = -.4 - .8 * doorOpen; doorR.position.x = .4 + .8 * doorOpen; }
function setDoors(open) { const a = doorOpen, b = open ? 1 : 0; return anim(900, t => { doorOpen = a + (b - a) * ease(t); applyDoors(); }).then(() => rebuildStatics(allColliders())); }

// floor display
const dispCanvas = document.createElement('canvas'); dispCanvas.width = 320; dispCanvas.height = 128;
const dispTex = new THREE.CanvasTexture(dispCanvas); dispTex.colorSpace = THREE.SRGBColorSpace;
function drawDisplay(text, arrow = '') {
  const g = dispCanvas.getContext('2d');
  g.fillStyle = '#120d09'; g.fillRect(0, 0, 320, 128);
  g.fillStyle = '#ff9a3c'; g.font = `700 84px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 160 + (arrow ? 18 : 0), 70); if (arrow) { g.font = `700 52px ${FONT}`; g.fillText(arrow, 50, 70); }
  dispTex.needsUpdate = true;
}
drawDisplay('—');
const disp = new THREE.Mesh(new THREE.PlaneGeometry(.9, .36), new THREE.MeshBasicMaterial({ map: dispTex }));
disp.position.set(0, 2.75, -1.49); elevator.add(disp);

// button panel on the right wall
const FLOORS = [{ n: 3, name: 'GUEST ROOM' }, { n: 2, name: 'MUSEUM' }, { n: 1, name: 'GALLERY' }, { n: -1, name: 'SUBWAY' }];
box(elevator, .05, 1.5, 1.0, 1.475, 1.45, -.2, 0x1c1713);
const btnDraw = {};
FLOORS.forEach((f, i) => {
  const y = 2.0 - i * .32, z = -.45;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  btnDraw[f.n] = (active) => {
    g.fillStyle = active ? '#ffcf5a' : '#e8dcc0'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#2b2118'; g.font = `700 80px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(f.n), 64, 70);
    tex.needsUpdate = true;
  };
  btnDraw[f.n](false);
  const gold = mat(GOLD);
  const b = new THREE.Mesh(new THREE.BoxGeometry(.06, .22, .22), [gold, new THREE.MeshBasicMaterial({ map: tex }), gold, gold, gold, gold]);
  b.position.set(1.42, y, z); elevator.add(b);
  b.userData.interact = { label: `Floor ${f.n} — ${f.name}`, fn: () => ride(f.n) };
  const nm = label(f.name, .5, .2, { bg: null, fg: '#f2b84b', size: .5, ppu: 700 });
  nm.position.set(1.447, y, z + .47); nm.rotation.y = -Math.PI / 2; elevator.add(nm);
});
export function elevatorColliders() {
  const c = [
    { minx: -1.65, maxx: -1.5, minz: -1.7, maxz: 1.65 }, { minx: 1.5, maxx: 1.65, minz: -1.7, maxz: 1.65 },
    { minx: -1.65, maxx: 1.65, minz: 1.5, maxz: 1.65 },
    { minx: -32, maxx: -.8, minz: -1.7, maxz: -1.5 }, { minx: .8, maxx: 32, minz: -1.7, maxz: -1.5 },
  ];
  if (doorOpen < .6) c.push({ minx: -.8, maxx: .8, minz: -1.7, maxz: -1.5 });
  const S = RESUME_STAND; c.push({ minx: S.x - .18, maxx: S.x + .18, minz: S.z - .22, maxz: S.z + .22, top: S.top });
  return c;
}

// the résumé stand: a little wooden lectern by the doors, left wall. items.js puts the folder on top.
export const RESUME_STAND = { x: -1.22, z: -.75, top: .8 };
box(elevator, .36, .76, .44, RESUME_STAND.x, .38, RESUME_STAND.z, 0x8a5530);
box(elevator, .4, .04, .48, RESUME_STAND.x, .78, RESUME_STAND.z, GOLD);

plant(elevator, -1.05, 1.05, .75);
inkOutlines(elevator);
{ const s = label('RÉSUMÉ: take one!', .9, .2, { bg: '#2b2118', fg: '#f2b84b', size: .55, ppu: 500 }); s.position.set(-1.49, 1.45, RESUME_STAND.z); s.rotation.y = Math.PI / 2; elevator.add(s); }
{ const pl = label('please mind the whimsy', 1.4, .26, { bg: '#2b2118', fg: '#f2b84b', size: .6, ppu: 400 }); pl.position.set(0, 1.9, 1.49); pl.rotation.y = Math.PI; elevator.add(pl); }

// Bing Bong rides along, arms spread along the back wall, looking toward the doors.
// (A tighter physics body than usual: it's a small cab and you start right in front of him.)
preload([CUSTOM_MODELS.bingbong]).then(() => { if (spawnPlushie(elevator, 'bingbong', 0, .98, Math.PI, { face: 0, r: .4 })) rebuildStatics(allColliders()); });

/* ============================== worlds ================================= */
export const worlds = {};      // floor -> {group, colliders(), update(), bg, fog}
export let active = null, current = null, riding = false, activeN = null, buildingFloor = null;
function worldBuilder(n) { return { '-1': buildSubway, 1: buildGallery, 2: buildMuseum, 3: buildGuestRoom }[n]; }
export function setWorld(n) {
  if (active) active.group.visible = false;
  active = null;
  hemi.intensity = HEMI_DEFAULT;   // in case the floor we're leaving (e.g. the guest room) dimmed it
  if (n == null) { scene.background = new THREE.Color(0x1a1410); scene.fog = null; activeN = null; music.floor(null); rebuildStatics(allColliders()); syncWorldBodies(activeN); return; }
  if (!worlds[n]) { buildingFloor = n; worlds[n] = worldBuilder(n)(); worlds[n].group.userData.root = true; scene.add(worlds[n].group); spawnArtifactsFor(n, worlds[n].group); }
  active = worlds[n]; active.group.visible = true;
  if (!active.inked) { inkOutlines(active.group, postOn); active.inked = true; }
  scene.background = new THREE.Color(0x2a2018); scene.fog = null;
  activeN = n; music.floor(n); rebuildStatics(allColliders()); syncWorldBodies(activeN);
}
export const allColliders = () => active ? elevatorColliders().concat(active.colliders()) : elevatorColliders();

/* ---- ride the elevator ---- */
const ORDER = [-1, 1, 2, 3];
export async function ride(n) {
  if (riding) return;
  if (n === current && doorOpen > .9) { toast("You're already on this floor."); return; }
  riding = true; hidePrompt();
  FLOORS.forEach(f => btnDraw[f.n](f.n === n));
  await setDoors(false);
  setWorld(null);
  const from = current ?? 1, i0 = ORDER.indexOf(from), i1 = ORDER.indexOf(n);
  const path = []; const step = i1 >= i0 ? 1 : -1;
  for (let i = i0; i !== i1 + step; i += step) path.push(ORDER[i]);
  if (path.length === 1) path.push(n);
  const arrow = i1 >= i0 ? '▲' : '▼';
  setShake(1); tone(110, 3, .09);
  for (let k = 0; k < path.length; k++) { drawDisplay(String(path[k]), arrow); await sleep(900); }
  setShake(0); current = n; drawDisplay(String(n));
  setWorld(n); ding();
  await sleep(250);
  await setDoors(true);
  riding = false;
  if (n === 3) toast('Tip: use the easel to leave your own message.');
}
