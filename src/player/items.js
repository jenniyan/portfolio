// Inventory & world items: everything you can pick up, carry, inspect,
// throw, and (sometimes) give to the cat.
import * as THREE from 'three';
import { $, anim, FONT } from '../core/dom.js';
import { CONTENT } from '../content/content.js';
import { scene, camera } from '../core/scene.js';
import { mat, box, canvasTex, inkOutlines, setHeldInk, plushMat } from '../core/graphics.js';
import { puffyStarGeometry, rng, chonkyCat } from '../core/decor.js';
import { tone } from '../audio/tone.js';
import { showModal, toast } from '../ui/ui.js';
import { hands } from './hands.js';
import { blocked, postOn, aimed } from './player.js';
import { pw, makeBody, dyn, rebuildStatics } from '../core/physics.js';
import { elevator, worlds, active, activeN, buildingFloor, allColliders, RESUME_STAND } from '../world/elevator.js';
import { model, modelSize, modelReady } from '../core/models.js';
import { MODELS, CUSTOM_MODELS, FOOD_SCATTER } from '../core/assets.js';

const SAVE_KEY = 'portfolio-save-v1';
const save = (() => { try { return Object.assign({ gifted: [] }, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { return { gifted: [] }; } })();
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };
export const items = [], inv = [null, null, null, null, null], fx = [];
let sel = -1, hintShown = false, nameT;

const sparkTex = canvasTex(64, 64, (c) => {
  const g = c.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,245,190,1)'); g.addColorStop(.4, 'rgba(255,220,120,.35)'); g.addColorStop(1, 'rgba(255,200,100,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
});
const heartTex = canvasTex(64, 64, (c) => { c.fillStyle = '#ff6f9c'; c.beginPath(); c.moveTo(32, 56); c.bezierCurveTo(4, 36, 8, 8, 32, 22); c.bezierCurveTo(56, 8, 60, 36, 32, 56); c.fill(); });

const resumeCoverTex = canvasTex(300, 320, (c, w, h) => {
  c.fillStyle = '#e8c27a'; c.fillRect(0, 0, w, h);                                  // manila
  c.fillStyle = '#d9a85b'; c.fillRect(0, 0, w, 10);                                 // fold line
  c.fillStyle = '#fffaf0'; c.fillRect(40, 92, w - 80, 120);                         // label
  c.strokeStyle = '#2b2118'; c.lineWidth = 4; c.strokeRect(40, 92, w - 80, 120);
  c.fillStyle = '#2b2118'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `700 46px ${FONT}`; c.fillText('RÉSUMÉ', w / 2, 136);
  c.font = `500 26px ${FONT}`; c.fillText('Jennifer Yan', w / 2, 180);
  c.fillStyle = '#ff8fab'; c.beginPath(); c.arc(w - 52, h - 52, 22, 0, Math.PI * 2); c.fill();   // sticker
  c.fillStyle = '#fff'; c.font = `700 26px ${FONT}`; c.fillText('★', w - 52, h - 50);
});

// ---- procedural artifact models (origin at the bottom centre, ~0.4 tall)
const sph = (g, r, sx, sy, sz, x, y, z, col, o = {}) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat(col, o)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); g.add(m); return m; };
export const ITEM_SHAPES = {
  plush(d) {
    const g = new THREE.Group(), c = d.color ?? 0xc89b7b;
    sph(g, .15, 1, 1.05, .9, 0, .17, 0, c); sph(g, .115, 1, 1, 1, 0, .37, .01, c);
    sph(g, .045, 1, 1, .7, -.09, .46, 0, c); sph(g, .045, 1, 1, .7, .09, .46, 0, c);
    sph(g, .05, 1, .8, .8, 0, .35, .1, 0xf3dcc2); sph(g, .013, 1, 1, 1, -.04, .4, .1, 0x2b2118); sph(g, .013, 1, 1, 1, .04, .4, .1, 0x2b2118); sph(g, .016, 1, .8, .8, 0, .365, .148, 0xd9577a);
    sph(g, .05, 1, 1.3, 1, -.16, .2, .03, c); sph(g, .05, 1, 1.3, 1, .16, .2, .03, c); sph(g, .055, 1, 1, 1.2, -.08, .03, .06, c); sph(g, .055, 1, 1, 1.2, .08, .03, .06, c);
    return g;
  },
  ramen(d) {
    const sz = modelSize(MODELS.ramen);
    return model(MODELS.ramen, { scale: .6 / Math.max(sz ? sz.x : .45, sz ? sz.z : .56) });
  },
  // generic: any Kenney GLB, picked by d.model (a key into MODELS) — used for food clutter.
  kenney(d) {
    return model(MODELS[d.model], { scale: d.scale || 1 });
  },
  // a station cat you've scooped up (same pose, coat and tint as it had); the look-at ray tests a box
  chonky(d) {
    const g = new THREE.Group(), C = chonkyCat(g, 0, 0, 0, 0, { pose: d.pose, coat: d.coat, tint: d.tint, height: d.height });
    C.userData.ready.then(m => m.traverse(o => { if (o.isMesh) { o.raycast = () => {}; o.userData.thinInk = true; } }));
    const hit = new THREE.Mesh(new THREE.BoxGeometry(.5, d.height, .5), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hit.position.y = d.height / 2; g.add(hit);
    return g;
  },
  // one of the custom plushies. The look-at ray tests a simple box, not up to 50k triangles.
  plushie(d) {
    const g = new THREE.Group(), M = model(CUSTOM_MODELS[d.model], { ry: d.face, fit: { y: d.height, x: 3, z: 3 } }), sz = M.userData.size;
    M.traverse(o => { if (o.isMesh) { o.raycast = () => {}; o.userData.thinInk = true; } }); g.add(M);
    if (sz) {
      const w = Math.max(sz.x, sz.z), hit = new THREE.Mesh(new THREE.BoxGeometry(w, sz.y, w), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hit.position.y = sz.y / 2; g.add(hit);
    }
    return g;
  },
  fish(d) {
    const g = new THREE.Group(), c = d.color ?? 0x4aa3a2;
    sph(g, .09, 1.9, .9, .6, 0, .12, 0, c); sph(g, .07, 1.7, .5, .5, 0, .1, 0, 0xe8f7f2);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(.08, .14, 3), mat(c, { flatShading: true })); tail.position.set(-.22, .12, 0); tail.rotation.z = -Math.PI / 2; tail.scale.z = .4; g.add(tail);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(.04, .08, 3), mat(0xff8fab, { flatShading: true })); fin.position.set(0, .2, 0); fin.scale.z = .4; g.add(fin);
    sph(g, .015, 1, 1, 1, .13, .14, .045, 0x2b2118); sph(g, .015, 1, 1, 1, .13, .14, -.045, 0x2b2118);
    return g;
  },
  yarn(d) {
    const g = new THREE.Group(), c = d.color ?? 0xff8fab; sph(g, .13, 1, 1, 1, 0, .13, 0, c);
    [[0, 0], [1.1, 0], [0, 1.1]].forEach(([rx, ry], i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(.132, .012, 6, 24), mat(0xd9577a)); t.position.y = .13; t.rotation.set(rx + .3 * i, ry, i); g.add(t); });
    const s = new THREE.Mesh(new THREE.TorusGeometry(.08, .01, 6, 14, Math.PI * 1.3), mat(c)); s.rotation.x = Math.PI / 2; s.position.set(.1, .012, .1); g.add(s);
    return g;
  },
  star(d) {
    const g = new THREE.Group(), c = d.color ?? 0xffd166;
    const m = new THREE.Mesh(puffyStarGeometry(), mat(c)); m.scale.setScalar(.24); m.position.y = .25; g.add(m); return g;
  },
  book(d) {
    const g = new THREE.Group(), c = d.color ?? 0xd1475a;
    box(g, .26, .016, .2, 0, .008, 0, c); box(g, .24, .032, .19, .005, .032, 0, 0xfff6e0); box(g, .26, .016, .2, 0, .056, 0, c); box(g, .02, .06, .2, -.12, .032, 0, c);
    return g;
  },
  mug(d) {
    const g = new THREE.Group(), c = d.color ?? 0x8fd3ff;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.075, .065, .12, 12), mat(c)); b.position.y = .06; g.add(b);
    const h = new THREE.Mesh(new THREE.TorusGeometry(.04, .012, 6, 12, Math.PI), mat(c)); h.position.set(.08, .06, 0); h.rotation.z = -Math.PI / 2; g.add(h);
    const co = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, .01, 12), mat(0x5a3b22)); co.position.y = .115; g.add(co); return g;
  },
  // a manila folder lying flat, résumé peeking out the top. Its cover reads toward -z.
  resume(d) {
    const g = new THREE.Group();
    box(g, .3, .012, .36, 0, .006, 0, 0xd9a85b);                // back of the folder
    box(g, .27, .01, .34, 0, .017, -.03, 0xfffaf0);             // the page, sticking out
    const cover = new THREE.Mesh(new THREE.PlaneGeometry(.3, .32), mat(0xffffff, { map: resumeCoverTex }));
    cover.rotation.x = -Math.PI / 2; cover.position.set(0, .025, .02); g.add(cover);
    return g;
  },
  // a little plushie for one piece of a job's tech stack, shaped like its icon (d.plush picks which)
  tech(d) {
    const g = new THREE.Group(), c = d.color ?? 0x7fd1c1, make = TECH_PLUSH[d.plush] || TECH_PLUSH.blob;
    make(g, c); return g;
  },
  mini(d) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.13, .14, .05, 14), mat(0xfff6e8)); b.position.y = .025; g.add(b);
    const geo = ({ knot: () => new THREE.TorusKnotGeometry(.1, .035, 60, 8), ico: () => new THREE.IcosahedronGeometry(.13, 0), octa: () => new THREE.OctahedronGeometry(.14, 0), dodeca: () => new THREE.DodecahedronGeometry(.12, 0), torus: () => new THREE.TorusGeometry(.1, .045, 8, 16), cone: () => new THREE.ConeGeometry(.11, .24, 6) })[d.mshape]?.() || new THREE.IcosahedronGeometry(.13, 0);
    const m = new THREE.Mesh(geo, mat(d.color, { flatShading: true })); m.position.y = .2; g.add(m); return g;
  },
};

// ---- tech-stack plushies: soft felt shapes with little faces. Origin at the bottom centre, ~.34 tall, front is +z.
const PM = c => plushMat(c, 70);
const pm = (geo, c, x, y, z, sx = 1, sy = 1, sz = 1, p) => { const m = new THREE.Mesh(geo, PM(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); (p || pm.g).add(m); return m; };
const ball = r => new THREE.SphereGeometry(r, 20, 14);
function cuteFace(g, y, z, s = 1, x = 0) {
  const ink = mat(0x2b2118), blush = mat(0xff8fab);
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(ball(.014 * s), ink); e.position.set(x + sx * .032 * s, y, z); g.add(e);
    const b = new THREE.Mesh(ball(.016 * s), blush); b.scale.set(1, .6, .4); b.position.set(x + sx * .06 * s, y - .022 * s, z - .006); g.add(b);
  }
  const sm = new THREE.Mesh(new THREE.TorusGeometry(.014 * s, .0045 * s, 6, 12, Math.PI), ink); sm.rotation.z = Math.PI; sm.position.set(x, y - .016 * s, z + .002); g.add(sm);
}
const TECH_PLUSH = {
  // React: a puffy nucleus with three squishy orbits
  atom(g, c) {
    pm.g = g; pm(ball(.085), c, 0, .19, 0);
    [0, Math.PI / 3, -Math.PI / 3].forEach(a => { const o = new THREE.Group(); o.position.y = .19; o.rotation.z = a; g.add(o); pm(new THREE.TorusGeometry(.16, .024, 10, 36), 0xbdf2ff, 0, 0, 0, 1, .4, 1, o); });
    cuteFace(g, .2, .083);
  },
  // Chakra UI: a painter's palette with paint dots
  palette(g, c) {
    pm.g = g; pm(ball(.16), c, 0, .17, 0, 1.05, .95, .34);
    pm(ball(.03), 0x1f5f5b, .08, .1, .045, 1, 1, .4);   // thumb hole
    [[-.08, .25, 0xff8fab], [0, .28, 0xffc857], [.08, .24, 0xa5a1f2], [.11, .17, 0x8fd3ff]].forEach(([x, y, col]) => pm(ball(.03), col, x, y, .045, 1, 1, .5));
    cuteFace(g, .15, .055, 1, -.04);
  },
  // TanStack: a soft spiral with a round middle
  swirl(g, c) {
    pm.g = g; const pts = [];
    for (let k = 0; k <= 60; k++) { const t = k / 60, a = t * Math.PI * 3.4, r = .045 + t * .1; pts.push(new THREE.Vector3(Math.cos(a) * r, .17 + Math.sin(a) * r, -.01)); }
    pm(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, .026, 10), c, 0, 0, 0);
    pm(ball(.055), 0xff8fa0, 0, .17, .01);
    cuteFace(g, .175, .062, .8);
  },
  // Node.js: a chubby green hexagon
  hexagon(g, c) {
    pm.g = g; const h = pm(new THREE.CylinderGeometry(.15, .15, .1, 6, 1), c, 0, .16, 0); h.rotation.x = Math.PI / 2;
    const i = pm(new THREE.CylinderGeometry(.1, .1, .02, 6, 1), 0x8fd17a, 0, .16, .05); i.rotation.x = Math.PI / 2;
    cuteFace(g, .165, .063);
  },
  // Express: a little steam engine
  train(g, c) {
    pm.g = g;
    const boiler = pm(new THREE.CylinderGeometry(.075, .075, .2, 16), c, 0, .12, .03); boiler.rotation.x = Math.PI / 2;
    pm(new THREE.BoxGeometry(.16, .16, .11), c, 0, .15, -.1);
    pm(new THREE.BoxGeometry(.19, .03, .14), 0xffc857, 0, .245, -.1);   // cab roof
    pm(new THREE.CylinderGeometry(.03, .022, .08, 12), 0x2b2118, 0, .22, .08);   // chimney
    for (const [x, z] of [[-.08, -.09], [.08, -.09], [-.08, .06], [.08, .06]]) { const w = pm(new THREE.CylinderGeometry(.042, .042, .03, 14), 0xff6f6f, x, .045, z); w.rotation.z = Math.PI / 2; }
    cuteFace(g, .125, .135, .85);
  },
  // PostgreSQL: a blue elephant
  elephant(g, c) {
    pm.g = g; pm(ball(.12), c, 0, .14, -.03, 1, .9, 1.05);
    pm(ball(.09), c, 0, .22, .07);
    for (const sx of [-1, 1]) { pm(ball(.075), 0x4f86b8, sx * .1, .23, .04, .25, 1, 1); pm(new THREE.CylinderGeometry(.034, .034, .07, 12), c, sx * .065, .035, .04); pm(new THREE.CylinderGeometry(.034, .034, .07, 12), c, sx * .065, .035, -.09); }
    const trunk = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .2, .14), new THREE.Vector3(0, .15, .19), new THREE.Vector3(0, .1, .2), new THREE.Vector3(0, .085, .23)]);
    pm(new THREE.TubeGeometry(trunk, 16, .022, 10), c, 0, 0, 0);
    cuteFace(g, .25, .148, .85);
  },
  // Firebase: a round flame
  flame(g, c) {
    pm.g = g; const prof = [];
    for (let k = 0; k <= 24; k++) { const t = k / 24; prof.push(new THREE.Vector2(.14 * Math.sqrt(t) * Math.pow(1 - t, .8) * 2, t * .36)); }
    pm(new THREE.LatheGeometry(prof, 24), 0xff8a1f, 0, 0, 0);
    pm(ball(.075), c, 0, .1, .06, 1, 1.1, .6);   // yellow belly
    cuteFace(g, .16, .112);
  },
  blob(g, c) { pm.g = g; pm(ball(.14), c, 0, .14, 0, 1, .95, 1); cuteFace(g, .16, .135); },
};

// ---- items in the world
export function enablePhysics(it, parent, x, yc, z, vel) {
  const rad = it.def.radius || .16;
  const piv = new THREE.Group(); parent.add(piv); piv.position.set(x, pw ? yc : rad, z); piv.rotation.y = it.def.ry ?? (x * 3 + z) % 6;
  piv.add(it.group); it.group.position.set(0, -rad, 0); it.group.rotation.set(0, 0, 0); it.group.scale.setScalar(1); it.group.visible = true; setHeldInk(it.group, false);
  parent.add(it.sparkle); it.pivot = piv; it.state = 'rest';
  if (pw) {
    const q = piv.quaternion; it.body = makeBody(x, yc, z, rad, it.def.upright ? { rest: .35, ld: .7, ad: 1.1, upright: true, capsuleR: it.def.girth } : { rest: .55, ld: .35, ad: 3.5 });
    it.body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    if (vel) { it.body.setLinvel(vel, true); it.body.setAngvel({ x: (Math.random() - .5) * 8, y: (Math.random() - .5) * 8, z: (Math.random() - .5) * 8 }, true); }
    it.entry = { body: it.body, owner: parent === elevator ? 'elev' : it.floor }; dyn.add(it.entry);
  }
}
export function disablePhysics(it) {
  if (it.body) { dyn.delete(it.entry); pw.removeRigidBody(it.body); it.body = null; }
  if (it.pivot) { it.pivot.parent?.remove(it.pivot); it.pivot = null; }
  it.sparkle.parent?.remove(it.sparkle);
}
export function spawnItem(g, def, x, y, z) {
  const grp = new THREE.Group(); grp.add((ITEM_SHAPES[def.shape] || ITEM_SHAPES.book)(def));
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); sp.scale.setScalar(.6); sp.renderOrder = -1;
  const yc = y + (def.radius || .16) + .01;
  const it = { def, group: grp, sparkle: sp, glow: 0, state: 'rest', body: null, pivot: null, entry: null, floor: def.floor ?? buildingFloor, home: [x, yc, z] };
  const interact = {
    get label() { return it.tumbled && it.state === 'rest' ? `Stand ${def.name} back up` : it.state === 'rest' ? `Pick up ${def.name}` : it.state === 'gift' ? `${def.name} (a gift for the cat)` : ''; },
    fn: () => { if (it.tumbled && it.state === 'rest') standUp(it); else if (it.state === 'rest') pickUp(it); else if (it.state === 'gift') inspect(it); },
  };
  interact.item = it;
  // the hover prompt shows the name as a header with the action underneath
  Object.defineProperty(interact, 'hint', { get() { return it.tumbled && it.state === 'rest' ? 'E to stand it back up' : it.state === 'rest' ? 'E to pick up' : it.state === 'gift' ? 'a gift for the cat (E to look)' : ''; } });
  interact.title = def.name;
  grp.userData.interact = interact; sp.userData.interact = interact;
  items.push(it); enablePhysics(it, g, x, yc, z); return it;
}
export function spawnArtifactsFor(n, g) {
  (CONTENT.artifacts || []).filter(a => a.floor === n && !save.gifted.includes(a.id)).forEach(a => spawnItem(g, a, a.at[0], a.y || 0, a.at[1]));
  if (n === 3) save.gifted.forEach((id, k) => { const def = (CONTENT.artifacts || []).find(a => a.id === id); if (def) toGift(spawnItem(g, def, 0, 0, 0), k); });
}
export function toGift(it, k) {
  disablePhysics(it); it.state = 'gift'; worlds[3].group.add(it.group); it.group.position.set(3.9 + (k % 3) * .5, 0, -6.4 - Math.floor(k / 3) * .55);
  it.group.rotation.set(0, k * 1.3, 0); it.group.scale.setScalar(.85); it.group.visible = true; setHeldInk(it.group, false);
}
// Jennifer's favorite things, as plushies. height: standing height. r: radius of the physics
// body. face: turn that points the model's front along +z (the files don't agree on forward).
const PLUSHIES = {
  wooloo: { height: 1.26, r: .66, face: .6 },
  bennett: { height: 1.92, r: .66, face: 0 },
  furina: { height: 1.86, r: .68, face: 0 },
  bingbong: { height: 1.08, r: .66, face: .8 },
  wingman: { height: 1.28, r: .46, face: -Math.PI / 2 },
  lunarpiper: { height: 1.56, r: .6, face: 0 },
  absol: { height: 1.5, r: .5, face: 0 },
  navia: { height: 1.86, r: .38, face: 0 },
  minipekka: { height: 1.1, r: .45, face: Math.PI },
  sylveon: { height: 1.4, r: .45, face: 0 },
  giratina: { height: 1.5, r: .55, face: 0 },
  peakChef: { height: 1.3, r: .32, face: 0 },
  peakCrab: { height: 1.3, r: .34, face: 0 },
  peakOrange: { height: 1.3, r: .32, face: 0 },
};
const HELD_HEIGHT = 1.1;  // how tall a plushie looks in your arms
// ry is the way it faces, once `face` is accounted for; overrides change any table value for this spot.
export function spawnPlushie(parent, key, x, z, ry, { floor, y = 0, ...over } = {}) {
  if (!modelReady(CUSTOM_MODELS[key])) return null;  // file failed to load
  const f = { ...PLUSHIES[key], ...over }, info = CONTENT.favorites[key];
  const it = spawnItem(parent, {
    id: 'plushie-' + key, name: `${info.name} Plushie`, shape: 'plushie', model: key, floor, height: f.height, face: f.face, radius: f.height / 2, girth: Math.min(f.r, f.height / 2 - .01),
    upright: true, ry, holdScale: HELD_HEIGHT / f.height, holdY: -.72,
    desc: info.line, catLikes: false, catLine: 'The cat eyes the plushie, then goes back to sleep.',
  }, x, y, z);
  inkOutlines(it.group, postOn);
  return it;
}

// The résumé rides in the elevator on its stand, so every visitor passes it.
// Called from main.js once every module has loaded (items.js and elevator.js import each other).
// upright + flat: rotations stay locked, so a thrown folder slides instead of tumbling.
export function spawnResume() {
  const r = CONTENT.resume; if (!r) return null;
  rebuildStatics(allColliders());   // the stand's top must exist before the folder lands on it
  return spawnItem(elevator, {
    id: 'resume', shape: 'resume', radius: .06, girth: .06, upright: true, flat: true, ry: Math.PI / 2,
    holdScale: .95, holdRx: .9, holdY: -.05, catLikes: false, ...r,
  }, RESUME_STAND.x, RESUME_STAND.top, RESUME_STAND.z);
}

// A thrown plushie comes to rest however it landed; this sets it back on its feet, facing you.
const uprightQ = new THREE.Quaternion(), upY = new THREE.Vector3(0, 1, 0);
export function standUp(it) {
  const b = it.body; if (!b) return;
  it.tumbled = false; tone(520, .18, .08);
  b.lockRotations(true, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
  const r = b.rotation(), from = new THREE.Quaternion(r.x, r.y, r.z, r.w), to = uprightQ.clone().setFromAxisAngle(upY, camera.rotation.y), q = new THREE.Quaternion();
  const p = b.translation(), y0 = p.y, y1 = it.def.radius + .01;
  anim(320, t => {
    if (it.body !== b) return;  // picked up mid-animation
    q.slerpQuaternions(from, to, t); b.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    b.setTranslation({ x: p.x, y: y0 + (y1 - y0) * t, z: p.z }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true);
  });
}

// Scattered food clutter: real pickups (collision, pickup, throw) built from the Food Kit,
// not part of CONTENT.artifacts — so they're not cat-giftable or save-persisted, just fun.
let clutterN = 0;
export function spawnFoodScatter(g, cx, cz, n, seed, spread = 1) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = r() * spread, key = FOOD_SCATTER[Math.floor(r() * FOOD_SCATTER.length)];
    // sized by its longest side (the raw models vary a lot), with a collision ball to match.
    const sz = modelSize(MODELS[key]), size = .5 + r() * .22;
    const def = { id: `clutter-${clutterN++}`, name: key[0].toUpperCase() + key.slice(1), shape: 'kenney', model: key, scale: size / Math.max(sz ? Math.max(sz.x, sz.y, sz.z) : .4, .01), radius: size * .4, catLikes: false, catLine: 'The cat sniffs it, unimpressed.', desc: 'Just something lying around.' };
    spawnItem(g, def, cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d);
  }
}

// ---- inventory
export const heldItem = () => inv[sel] ?? null;  // sel is -1 when nothing is equipped
// an item's hotbar picture: its own 3D model, rendered once into a small image (cached per item).
// Falls back to a dot in its colour with its initials if the snapshot can't be made.
let thumbR = null, thumbScene = null, thumbCam = null;
const thumbs = new Map();
function thumbFor(it) {
  const key = (it.def.id || '') + '|' + (it.def.name || '');
  if (thumbs.has(key)) return thumbs.get(key);
  let url = null;
  try {
    if (!thumbR) {
      thumbR = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      thumbR.setPixelRatio(1); thumbR.setSize(128, 128); thumbR.setClearColor(0x000000, 0);
      thumbScene = new THREE.Scene();
      thumbScene.add(new THREE.HemisphereLight(0xfff0dc, 0xb59a80, 1.5));
      const dl = new THREE.DirectionalLight(0xffffff, 1.1); dl.position.set(-1, 2, 2); thumbScene.add(dl);
      thumbCam = new THREE.PerspectiveCamera(28, 1, .01, 100);
    }
    // userData holds interact handlers that point back at the item (circular), which clone() can't copy, so set it aside
    const kept = []; it.group.traverse(o => { kept.push([o, o.userData]); o.userData = {}; });
    let obj; try { obj = it.group.clone(true); } finally { for (const [o, u] of kept) o.userData = u; }
    obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.scale.set(1, 1, 1); obj.visible = true;
    // plain toon colours for the picture: no plush halo or rim light, which read as a glow against the dark hotbar
    obj.traverse(o => { if (!o.isMesh || o.userData.ink) return; const m = o.material; if (!m || Array.isArray(m)) return;
      o.material = new THREE.MeshToonMaterial({ color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, gradientMap: m.gradientMap || null, transparent: m.transparent, opacity: m.opacity ?? 1, side: m.side, vertexColors: m.vertexColors }); });
    const turn = new THREE.Group(); turn.rotation.set(.32, -.55, 0); turn.add(obj); thumbScene.add(turn);   // a friendly three-quarter view
    turn.updateMatrixWorld(true);
    // frame only what's actually drawn (visible meshes), sized by the bigger of its width and height on screen
    const bx = new THREE.Box3(); turn.traverse(o => { if (o.isMesh && o.visible && !o.userData.ink) bx.expandByObject(o); });
    if (bx.isEmpty()) bx.setFromObject(turn);
    const c = bx.getCenter(new THREE.Vector3()), sz = bx.getSize(new THREE.Vector3()), r = Math.max(sz.x, sz.y) / 2 * 1.12 || .2;
    thumbCam.position.set(c.x, c.y, bx.max.z + r / Math.tan(THREE.MathUtils.degToRad(14))); thumbCam.lookAt(c);
    thumbR.render(thumbScene, thumbCam); url = thumbR.domElement.toDataURL('image/png');
    thumbScene.remove(turn);
  } catch { url = null; }
  thumbs.set(key, url); return url;
}
const badge = it => {
  const url = thumbFor(it), d = it.def;
  if (url) return `<img class="thumb" src="${url}" alt="">`;
  const col = typeof d.color === 'number' ? '#' + d.color.toString(16).padStart(6, '0') : (d.color || '#ffc857');
  const ini = (d.name || '?').replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
  return `<b class="badge" style="background:${col}">${ini}</b>`;
};
export function renderHotbar() {
  if (sel >= 0 && !inv[sel]) sel = -1;  // a slot only stays selected while it holds something
  const hb = $('#hotbar'); hb.innerHTML = '';
  inv.forEach((it, i) => { const s = document.createElement('div'); s.className = 'slot' + (i === sel ? ' sel' : ''); s.innerHTML = `<i>${i + 1}</i>${it ? badge(it) : ''}`; hb.appendChild(s); });
  const n = $('#itemname'), h = heldItem();
  n.textContent = h ? h.def.name : ''; n.classList.toggle('on', !!h); clearTimeout(nameT); nameT = setTimeout(() => n.classList.remove('on'), 2200);
  inv.forEach((it, i) => { if (it) it.group.visible = i === sel; });
}
// Pressing the equipped slot's key again (or an empty slot's) puts everything away.
export function select(i) { sel = i === sel || !inv[i] ? -1 : i; renderHotbar(); }
// The wheel steps through the filled slots, with empty hands as one stop along the way.
export function scrollSelect(dir) {
  const n = inv.length + 1; let i = sel;
  do { i = (i + 1 + dir + n) % n - 1; } while (i >= 0 && !inv[i]);
  sel = i; renderHotbar();
}
export function pickUp(it) {
  const free = inv.findIndex(v => !v);
  if (free < 0) { toast('Your hands are full! Drop something with Q.'); return; }
  disablePhysics(it); it.tumbled = false;
  inv[free] = it; it.state = 'held'; hands.reach = 0; tone(880, .25, .1);
  hands.holdRoot.add(it.group); it.group.position.set(0, it.def.holdY ?? -.12, 0); it.group.rotation.set(it.def.holdRx ?? 0, 0, 0); it.group.scale.setScalar(it.def.holdScale ?? .5); it.group.visible = true; setHeldInk(it.group, true);
  select(free);
  if (it.def.pickupLine) toast(it.def.pickupLine);
  else if (!hintShown) { hintShown = true; toast(`Got the ${it.def.name}! F to inspect, tap Q to drop, hold Q to throw, or give it to the cat.`); } else toast(`Picked up ${it.def.name}`);
}
export function release(power) {
  const it = heldItem(); if (!it) return;
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const cols = allColliders(), start = camera.position.clone().addScaledVector(dir, .6); start.y -= .3;
  if (blocked(start.x, start.z, cols, .14)) { start.copy(camera.position); start.y -= .3; }
  const parent = start.z > -1.5 ? elevator : (active ? active.group : scene);
  it.floor = activeN;
  if (it.def.upright) it.def.ry = camera.rotation.y;  // set down facing you
  enablePhysics(it, parent, start.x, Math.max((it.def.radius || .16) + .09, start.y + .06), start.z, { x: dir.x * power, y: dir.y * power + (power > 3 ? 2.6 : .6), z: dir.z * power });
  if (it.def.upright && !it.def.flat && it.body && power > 3) {   // thrown, not set down: let it tumble
    it.tumbled = true; it.body.lockRotations(false, true);
    const spin = () => (Math.random() - .5) * 14; it.body.setAngvel({ x: spin(), y: spin(), z: spin() }, true);
  }
  it.state = 'flying'; inv[sel] = null; (power > 3 ? (hands.swing = 0) : (hands.reach = 0)); tone(power > 3 ? 300 : 420, .2, .06); renderHotbar();
}
export function inspect(it) {
  const d = it.def;
  if (d.pdf) return showModal({ sub: 'Résumé', title: 'Jennifer Yan', body: d.desc || '', pdf: d.pdf, link: d.pdf, linkLabel: 'Open in new tab ↗', download: d.downloadName || 'resume.pdf' });
  showModal({ sub: d.sub || (d.shape === 'mini' ? 'A tiny project' : 'An artifact'), title: d.name, body: d.desc || '', link: d.link || '', linkLabel: 'Open ↗' });
}
export function giveToCat(it, C) {
  const d = it.def, g3 = worlds[3].group;
  if (d.catLikes) {
    inv[inv.indexOf(it)] = null; const k = save.gifted.length; save.gifted.push(d.id); persist();
    toGift(it, k); renderHotbar(); C.userData.happy = 1.2; burst(g3, C.position, 7);
    tone(660, .3, .12); setTimeout(() => tone(990, .6, .1), 160);
    toast(`${d.catLine || 'The cat loves it!'}  (${save.gifted.length} gift${save.gifted.length > 1 ? 's' : ''} so far)`);
  } else { hands.reach = 0; tone(300, .3, .06); toast(d.catLine || 'The cat sniffs it and goes back to sleep.'); }
}
export function burst(parent, pos, n = 5) {
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false }));
    s.scale.setScalar(.22 + Math.random() * .1); s.position.set(pos.x + (Math.random() - .5) * .5, pos.y + .6 + Math.random() * .3, pos.z + (Math.random() - .5) * .5);
    parent.add(s); fx.push({ s, parent, life: 1.6 + Math.random() * .6, vx: (Math.random() - .5) * .3 });
  }
}
export function updateFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.life -= dt; f.s.position.y += dt * .7; f.s.position.x += f.vx * dt; f.s.material.opacity = Math.min(1, f.life * 1.5); if (f.life <= 0) { f.parent.remove(f.s); fx.splice(i, 1); } }
}
const _cam = new THREE.Vector3(), _away = new THREE.Vector3();
// The yellow outline comes from core/highlight.js (same as every interactable); items add their halo on top.
export function updateItems(dt, t) {
  const hov = aimed()?.item;
  items.forEach((it, i) => {
    const hovered = hov === it && it.state !== 'held' && !!aimed()?.label;
    it.glow += ((hovered ? 1 : 0) - it.glow) * Math.min(1, dt * 12);
    it.sparkle.material.opacity = it.glow * .75;
    if (!it.body) { it.sparkle.visible = false; return; }
    const p = it.body.translation(), q = it.body.rotation(), v = it.body.linvel();
    if (p.y < -2 || p.y > 8 || Math.abs(p.x) > 400 || p.z > 20 || p.z < -70) {   // escaped the map: send it home
      it.body.setTranslation({ x: it.home[0], y: it.home[1], z: it.home[2] }, true); it.body.setLinvel({ x: 0, y: 0, z: 0 }, true); return;
    }
    it.pivot.position.set(p.x, p.y, p.z); it.pivot.quaternion.set(q.x, q.y, q.z, q.w);
    it.state = Math.hypot(v.x, v.y, v.z) < .5 ? 'rest' : 'flying';
    const want = p.z > -1.5 ? elevator : worlds[it.floor]?.group;   // items thrown into the elevator ride along
    if (want && it.pivot.parent !== want) { want.add(it.pivot); want.add(it.sparkle); it.entry.owner = want === elevator ? 'elev' : it.floor; }
    it.sparkle.visible = it.state === 'rest';
    // soft halo behind the item: centered on it, sized to it, nudged away from the camera so the item sits in front
    const rad = it.def.radius || .16, size = (it.def.height ? it.def.height * 1.5 : rad * 5) * (1 + Math.sin(t * 3 + i) * .08);
    it.sparkle.scale.setScalar(size);
    camera.getWorldPosition(_cam); it.pivot.getWorldPosition(_away); _away.sub(_cam).normalize().multiplyScalar(rad * 1.1);
    it.sparkle.position.set(p.x + _away.x, p.y + _away.y, p.z + _away.z);
  });
}
