// Whimsy props & cozy lighting: every reusable piece of furniture/decoration
// that a floor builder (src/world/*.js) can drop into its room.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { anim } from './dom.js';
import { GRAD, mat, box, canvasTex, inkOutlines } from './graphics.js';
import { model, modelSize, preload } from './models.js';
import { MODELS, BRICKS, FURNITURE_SCALE, CUSTOM_MODELS } from './assets.js';
import { postOn } from '../player/player.js';
import { tone } from '../audio/tone.js';
import { toast } from '../ui/ui.js';

// room shell. Near wall (z=-1.7) is the elevator's front wall. Returns colliders.
export function room(g, { x0, x1, zF, h, floor, wall, ceil, dado, trim = 0xfffaf4, noFloor = false }) {
  const zN = -1.7, cx = (x0 + x1) / 2, cz = (zN + zF) / 2, d = zN - zF;
  if (!noFloor) box(g, x1 - x0, .2, d, cx, -.1, cz, floor);
  box(g, x1 - x0, .2, d, cx, h + .1, cz, ceil);
  box(g, .2, h, d + .4, x0 - .1, h / 2, cz, wall);
  box(g, .2, h, d + .4, x1 + .1, h / 2, cz, wall);
  box(g, x1 - x0 + .4, h, .2, cx, h / 2, zF - .1, wall);
  if (dado) {
    const hh = dado.h;
    box(g, .08, hh, d, x0 + .04, hh / 2, cz, dado.c); box(g, .08, hh, d, x1 - .04, hh / 2, cz, dado.c); box(g, x1 - x0, hh, .08, cx, hh / 2, zF + .04, dado.c);
    box(g, -1.1 - x0, hh, .08, (x0 - 1.1) / 2, hh / 2, zN - .04, dado.c); box(g, x1 - 1.1, hh, .08, (x1 + 1.1) / 2, hh / 2, zN - .04, dado.c);
    box(g, .12, .08, d, x0 + .06, hh, cz, trim); box(g, .12, .08, d, x1 - .06, hh, cz, trim); box(g, x1 - x0, .08, .12, cx, hh, zF + .06, trim);
  }
  box(g, .14, .12, d, x0 + .07, h - .06, cz, trim); box(g, .14, .12, d, x1 - .07, h - .06, cz, trim); box(g, x1 - x0, .12, .14, cx, h - .06, zF + .07, trim);
  return [
    { minx: x0 - .2, maxx: x0, minz: zF - .2, maxz: zN },
    { minx: x1, maxx: x1 + .2, minz: zF - .2, maxz: zN },
    { minx: x0, maxx: x1, minz: zF - .2, maxz: zF },
  ];
}
// Little feedback animations for things you can poke.
export function wiggle(o, amt = .09) { const z0 = o.rotation.z; return anim(650, t => { o.rotation.z = z0 + Math.sin(t * Math.PI * 5) * amt * (1 - t); }); }
export function boing(o, amt = .22) { const s0 = o.scale.clone(); return anim(520, t => { const k = Math.sin(t * Math.PI * 3) * amt * (1 - t); o.scale.set(s0.x * (1 + k * .5), s0.y * (1 - k), s0.z * (1 + k * .5)); }); }

// A Kenney furniture piece plus its collider (from the model's real size, turned by ry).
// top: height you can stand on. Omit it for things you can only bump into.
export function prop(g, cols, key, x, z, ry = 0, { y = 0, scale = FURNITURE_SCALE, top = null, color = null, solid = true } = {}) {
  const m = model(MODELS[key], { x, y, z, ry, scale, color }); g.add(m);
  const sz = m.userData.size;
  if (solid && sz) {
    const c = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry)), hx = (sz.x * c + sz.z * sn) / 2, hz = (sz.x * sn + sz.z * c) / 2;
    const b = { minx: x - hx, maxx: x + hx, minz: z - hz, maxz: z + hz }; if (top != null) b.top = top; cols.push(b);
  }
  return m;
}
export function plant(g, x, z, s = 1, cols = null) {
  const P = model(MODELS.plant, { x, z, scale: FURNITURE_SCALE * s, ry: (x * 3 + z * 7) % 6 }); g.add(P);
  P.userData.interact = { label: 'Rustle the plant', fn: () => { tone(740, .12, .04); wiggle(P); } };
  if (cols) { const h = .28 * s; cols.push({ minx: x - h, maxx: x + h, minz: z - h, maxz: z + h }); }
  return P;
}
export const BENCH_TOP = .56;
export function bench(g, x, z, len = 2.4, ry = 0, color = 0x7a4b2a) {
  const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
  box(b, len, .12, .6, 0, .5, 0, color); box(b, .1, .5, .5, -len / 2 + .25, .25, 0, 0x3a2a1c); box(b, .1, .5, .5, len / 2 - .25, .25, 0, 0x3a2a1c);
}

export const PAL = [0xff8fab, 0xffc857, 0x7fd1c1, 0xa5a1f2, 0xff9e6d, 0x8fd3ff];
export const glow = (c, i = .9) => new THREE.MeshToonMaterial({ color: c, emissive: c, emissiveIntensity: i, gradientMap: GRAD, side: THREE.DoubleSide });
export function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export function blob(g, x, z, r, op = .22) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color: 0x3a2a20, transparent: true, opacity: op, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, .025, z); g.add(m);
}
export function rug(g, x, z, r, cols) {
  cols.forEach((c, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * (1 - i * .2), r * (1 - i * .2), .03, 30), mat(c)); m.position.set(x, .02 + i * .012, z); g.add(m); });
}
export function lantern(g, x, z, y, ceilY, color, light = 0, anims) {
  const L = new THREE.Group(), d = ceilY - y; L.position.set(x, ceilY, z); g.add(L);
  box(L, .02, d, .02, 0, -d / 2, 0, 0x6b4a2e);
  const b = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 10), glow(color, .85)); b.position.y = -d; b.scale.y = 1.2; L.add(b);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.1, .14, .08, 8), mat(0x5a3b22)); cap.position.y = -d + .38; L.add(cap);
  let p = null;
  if (light) { p = new THREE.PointLight(color, light, 0, 2); p.position.set(0, -d - .1, 0); L.add(p); }
  if (anims) { const ph = x * 1.7 + z; anims.push((dt, t) => { L.rotation.z = Math.sin(t * .8 + ph) * .035; }); }
  return p;
}
export function bunting(g, p0, p1, sag = .35, n = 10) {
  const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1), pts = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; pts.push(p); }
  const string = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x6b4a2e }));
  string.raycast = () => {}; g.add(string);  // lines hit-test with a 1-unit radius: this would block the look-at ray
  for (let i = 1; i < n; i++) {
    const t = i / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag + .17;
    const f = new THREE.Mesh(new THREE.ConeGeometry(.17, .34, 3), mat(PAL[i % PAL.length], { flatShading: true })); f.position.copy(p); f.rotation.z = Math.PI; g.add(f);
  }
}
export function fairy(g, p0, p1, sag = .2, n = 22) {
  const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1);
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag;
    const s = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 5), glow(i % 2 ? 0xfff1a8 : 0xffc2d6, 1.2)); s.position.copy(p); g.add(s);
  }
}
// No Kenney kit has one, so: a squashed sphere with a flat bottom, a back that slumps
// away from you, a dented seat, and alternating stitched panels. Unit size; scale by r.
let beanGeo = null;
function beanBagGeometry() {
  if (beanGeo) return beanGeo;
  let geo = new THREE.SphereGeometry(1, 72, 40);
  geo.deleteAttribute('uv'); geo.deleteAttribute('normal'); geo = mergeVertices(geo);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), PANELS = 8;
  for (let i = 0; i < p.count; i++) {
    const x0 = p.getX(i), u = p.getY(i), z0 = p.getZ(i), a = Math.atan2(z0, x0);
    const up = Math.max(0, u), bulge = 1.22 - .34 * Math.pow(up, 2) + .05 * Math.sin(a * 3 + u * 2.5);
    const x = x0 * bulge, z = z0 * bulge - .34 * up;                                   // narrower, and leaning back, toward the top
    let y = (u < -.5 ? -.5 + (u + .5) * .12 : u) * .72 + .16 * up * up;                     // sits flat on the floor
    y -= .42 * up * Math.exp(-(x * x + (z - .3) * (z - .3)) / .3);                  // where you'd sit
    p.setXYZ(i, x, y, z);
    const s = Math.floor(((a + Math.PI) / (Math.PI * 2)) * PANELS) % 2 ? 1 : .78; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = s;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeBoundingBox(); geo.translate(0, -geo.boundingBox.min.y, 0);
  geo.computeVertexNormals(); geo.computeBoundingBox();
  return beanGeo = geo;
}
export function beanBag(g, x, z, r, color, ry = 0) {
  const geo = beanBagGeometry(), b = new THREE.Mesh(geo, mat(color, { vertexColors: true }));
  b.scale.setScalar(r); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), mat(color)); knot.scale.y = 1.2; knot.position.set(0, geo.boundingBox.max.y - .01, -.34); b.add(knot);  // the gathered top
  blob(g, x, z, r * 1.25, .18);
  b.userData.top = geo.boundingBox.max.y * r * .7;   // standing height: about the dent
  return b;
}
export const mushroomTop = s => .9 * s;
export function mushroom(g, x, z, s, color) {
  const m = new THREE.Group(); m.position.set(x, 0, z); m.scale.setScalar(s); g.add(m);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.22, .3, .5, 8), mat(0xfff2dc)); stem.position.y = .25; m.add(stem);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.62, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(color, { side: THREE.DoubleSide })); cap.position.y = .46; cap.scale.y = .72; m.add(cap);
  [[.3, .8, .1], [-.25, .78, .22], [.05, .9, -.25], [-.1, .7, -.42], [.38, .68, -.28]].forEach(([dx, dy, dz]) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(.09, 6, 5), mat(0xffffff)); d.position.set(dx, dy - .05, dz); d.scale.y = .5; m.add(d);
  });
  blob(g, x, z, .75 * s);
  m.userData.interact = { label: 'Boop the mushroom', fn: () => { tone(420 + Math.random() * 200, .18, .08); boing(m); } };
  return m;
}
// Soft round glow texture (white center fading out), tinted per star and drawn additively.
let haloTex = null;
const haloMats = new Map();
function starHaloMat(color) {
  if (!haloTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.25, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    haloTex = new THREE.CanvasTexture(c); haloTex.colorSpace = THREE.SRGBColorSpace;
  }
  if (!haloMats.has(color)) haloMats.set(color, new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
  return haloMats.get(color);
}
export function balloon(g, x, z, color, y0, len, anims, drift = .55) {
  // (name kept from the old balloons) now a small star that drifts on the air in slow,
  // looping figure-eights around (x, z), banking into its turns. drift: how far it wanders.
  const warm = [0xffd166, 0xffc2d6, 0xfff1a8, 0xbfe9d6][Math.abs(Math.floor(x * 3 + z * 5)) % 4];
  const S = new THREE.Mesh(puffyStarGeometry(), mat(warm, { emissive: warm, emissiveIntensity: 1.1 }));
  S.scale.setScalar(.26);
  const halo = new THREE.Sprite(starHaloMat(warm)); halo.scale.setScalar(5.5); halo.raycast = () => {}; S.add(halo);   // soft glow around it S.rotation.order = 'XZY';   // spin about its own axis, lean in world x/z
  let spin = 0, rush = 0, clock = 0;
  S.userData.interact = { label: 'Poke the star', fn: () => { tone(980, .2, .05); spin = 9; rush = 1; } };
  const base = y0 + len + .35; S.position.set(x, base, z); g.add(S);
  const ph = x * 1.3 + z, sp = .32 + (Math.abs(ph * 7.3) % 1) * .14;   // each star keeps its own pace
  const at = (u) => [x + Math.sin(u) * drift, base + Math.sin(u * 1.7 + ph) * .16 + Math.sin(u * .6) * .08, z + Math.sin(u * 2 + ph) * drift * .55];
  anims.push((dt) => {
    spin = Math.max(0, spin - dt * 5); rush = Math.max(0, rush - dt * .8);
    clock += dt * sp * (1 + rush * 3);                       // a poke sends it swooping for a moment
    const u = clock + ph, [px, py, pz] = at(u), [nx, , nz] = at(u + .05);
    S.position.set(px, py, pz);
    S.rotation.y += dt * (.8 + spin);
    const lean = v => Math.max(-.4, Math.min(.4, v * 9));
    S.rotation.x = lean(nz - pz); S.rotation.z = lean(px - nx);   // lean into the direction it's flowing
  });
}
export function floorLamp(g, x, z, color, light, cols = null) {
  const base = modelSize(MODELS.floorLamp) || new THREE.Vector3(.15, .86, .18);
  const L = model(MODELS.floorLamp, { x, z, scale: FURNITURE_SCALE, color: { lamp: color } });
  g.add(L);
  let p = null;
  if (light) { p = new THREE.PointLight(color, light, 0, 2); p.position.set(x, base.y * FURNITURE_SCALE * .95, z); g.add(p); }
  blob(g, x, z, .5);
  if (p) { let on = true; const full = light; L.userData.interact = { get label() { return on ? 'Turn off the lamp' : 'Turn on the lamp'; }, fn: () => { on = !on; p.intensity = on ? full : 0; tone(on ? 560 : 300, .12, .06); } }; }
  if (cols) cols.push({ minx: x - .22, maxx: x + .22, minz: z - .22, maxz: z + .22 });
  return p;
}
// Kenney's open bookcase, stretched to the requested footprint, with a scatter of
// candy-colored books resting on its actual shelf boards (measured from the model's
// own geometry — its shelves aren't evenly spaced, so we can't just guess fractions).
const BOOKCASE_SHELF_Y = [0.117, 0.367, 0.601]; // raw (unscaled) y of each shelf surface
const SHELF_TITLES = ['Intro to Algorithms (very dog-eared)', 'A Field Guide to Houseplants', 'The Cat Knows', 'SQL in 10 Minutes (it took longer)', 'A History of Elevators', 'an old sketchbook full of doodles'];
export const browseShelf = () => { tone(520, .1, .05); toast(`You flip through “${SHELF_TITLES[Math.floor(Math.random() * SHELF_TITLES.length)]}”.`); };
export function bookshelf(g, x, z, ry, w = 2.2, h = 2.3) {
  const base = modelSize(MODELS.bookcase) || new THREE.Vector3(.4, .88, .25);
  const sy = h / base.y, depth = Math.max(.5, base.z * FURNITURE_SCALE);
  const S = model(MODELS.bookcase, { x, z, ry, scaleXYZ: [w / base.x, sy, depth / base.z] }); g.add(S);
  const r = rng(Math.floor(x * 7 + z * 13 + 99));
  BOOKCASE_SHELF_Y.forEach(rawY => {
    const y = rawY * sy;
    let bx = -w / 2 + .14;
    while (bx < w / 2 - .14) {
      if (r() < .6) S.add(model(MODELS.books, { x: bx, y, z: -depth * .15, ry: r() * 6.28, scale: .9 + r() * .6, color: { carpetDarker: PAL[Math.floor(r() * PAL.length)], carpetWhite: PAL[Math.floor(r() * PAL.length)] } }));
      bx += .14 + r() * .1;
    }
  });
  // the bookcase is open-backed, so aiming between its boards would hit the wall: give the look-at ray a body
  const hit = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.position.y = h / 2; hit.userData.interact = { label: 'Browse the shelf', fn: browseShelf }; S.add(hit);
  return S;
}
// Soft five-lobed star outline: radius (0..1) at angle a, with round tips and shallow dips.
const starR = a => .52 + .48 * Math.pow(.5 + .5 * Math.cos(5 * (a - Math.PI / 2)), 1.15);
export const starShape = (() => {
  const s = new THREE.Shape(), N = 80;
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, rr = .1 * starR(a); i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  s.closePath(); return s;
})();
// The same star, inflated like a pillow: radius 1, smooth all over. Size it with mesh.scale.
let puffyStar = null;
export function puffyStarGeometry() {
  if (puffyStar) return puffyStar;
  let geo = new THREE.SphereGeometry(1, 80, 28); geo.rotateX(Math.PI / 2);
  geo.deleteAttribute('uv'); geo.deleteAttribute('normal'); geo = mergeVertices(geo);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), f = starR(Math.atan2(y, x));
    p.setXYZ(i, x * f, y * f, p.getZ(i) * .42);
  }
  geo.computeVertexNormals();
  return puffyStar = geo;
}
export function ceilingStars(g, x0, x1, z0, z1, y, n, seed, color = 0xfff1a8) {
  const r = rng(seed), geo = new THREE.ShapeGeometry(starShape), m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(geo, m); s.position.set(x0 + r() * (x1 - x0), y - .02, z0 + r() * (z1 - z0));
    s.rotation.x = Math.PI / 2; s.rotation.z = r() * 6; s.scale.setScalar(.8 + r() * 1.4); g.add(s);
  }
}
export function confetti(g, { x0, x1, z0, z1, y0, y1, n = 60, seed = 5 }, anims) {
  const r = rng(seed), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), spd = [], c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    pos[i * 3] = x0 + r() * (x1 - x0); pos[i * 3 + 1] = y0 + r() * (y1 - y0); pos[i * 3 + 2] = z0 + r() * (z1 - z0);
    c.setHex(PAL[i % PAL.length]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; spd.push(.12 + r() * .2);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: .11, vertexColors: true })); pts.frustumCulled = false; g.add(pts);
  pts.raycast = () => {};  // points hit-test with a 1-unit radius: confetti would swallow every look-at ray
  anims.push((dt, t) => {
    for (let i = 0; i < n; i++) { pos[i * 3 + 1] -= spd[i] * dt; pos[i * 3] += Math.sin(t * .7 + i) * dt * .12; if (pos[i * 3 + 1] < y0) pos[i * 3 + 1] = y1; }
    geo.attributes.position.needsUpdate = true;
  });
}
// The chonky cats (split from the trio file). They're one model in three poses with shared UVs,
// so any coat works on any pose, and a tint over the near-white cream coat gives any colour.
const CAT_POSE = { stand: 'catCream', walk: 'catCalico', sit: 'catBlack' };
const CAT_COAT = { cream: 'catCream', calico: 'catCalico', black: 'catBlack' };
// opts: pose (stand | walk | sit), coat (cream | calico | black), tint (hex, multiplies the coat), height, face (turn so the cat's front points along +z of C).
// Returns its group right away; the model drops in once its file has loaded (C.userData.ready resolves with it).
export function chonkyCat(g, x, y, z, ry, { pose = 'sit', coat = 'cream', tint = null, height = .62, face = 0 } = {}) {
  const C = new THREE.Group(); C.position.set(x, y, z); C.rotation.y = ry; g.add(C);
  const posePath = CUSTOM_MODELS[CAT_POSE[pose] || 'catBlack'], coatPath = CUSTOM_MODELS[CAT_COAT[coat] || 'catCream'];
  C.userData.ready = preload([posePath, coatPath]).then(() => {
    let map = null;
    if (coatPath !== posePath) model(coatPath).traverse(o => { if (o.isMesh && !map) map = o.material.map; });
    const m = model(posePath, { fit: { y: height, x: 9, z: 9 }, ry: face });
    m.traverse(o => {
      if (!o.isMesh) return;
      const src = o.material, nm = src.clone();   // own copy, so tints don't leak to other cats
      nm.onBeforeCompile = src.onBeforeCompile; nm.customProgramCacheKey = src.customProgramCacheKey;   // keep the plush shader
      if (map) nm.map = map; if (tint != null) nm.color.setHex(tint);
      o.material = nm;
    });
    C.add(m); inkOutlines(m, postOn); return m;
  });
  return C;
}

// The guest room cat: an orange chonky cat sitting on the sofa (gifts and petting are wired up in guestroom.js).
export function cat(g, x, y, z, ry, anims) {
  const C = chonkyCat(g, x, y, z, ry, { pose: 'sit', coat: 'cream', tint: 0xffa04d, height: .7, face: Math.PI / 2 });   // face +x, like the old one
  anims.push((dt, t) => {
    C.scale.y = 1 + Math.sin(t * 2) * .015;
    const h = C.userData.happy || 0; C.position.y = y + (h > 0 ? Math.abs(Math.sin(t * 14)) * .14 * Math.min(1, h) : 0); if (h > 0) C.userData.happy = Math.max(0, h - dt * .9);
  });
  C.userData.interact = { label: 'Pet the cat', fn: () => { tone(520, .5, .1); setTimeout(() => tone(440, .8, .08), 220); toast('prrrrrr…'); } };
  return C;
}

// A handful of loose bricks + one small stacked tower — Kenney Brick Kit, recolored to the site's palette.
export function legoScatter(g0, cx, cz, n, seed, spread = .85) {
  const r = rng(seed), g = new THREE.Group(); g0.add(g);
  for (let i = 0; i < n; i++) {
    const key = BRICKS[Math.floor(r() * BRICKS.length)], a = r() * Math.PI * 2, d = r() * spread;
    g.add(model(MODELS[key], { x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, ry: r() * 6.28, scale: 2 + r() * .6, color: PAL[Math.floor(r() * PAL.length)] }));
  }
  // The tower: stack the spare bricks on it, knock it over when it's full, rebuild from the same bricks.
  const hOf = key => (modelSize(MODELS[key])?.y ?? .11) * 2.2;
  const brick = (key, i) => { const m = model(MODELS[key], { x: cx, z: cz, scale: 2.2, color: PAL[(seed + i) % PAL.length] }); m.userData.h = hOf(key); g.add(m); return m; };
  const tower = [], loose = [];
  let y = 0, busy = false;
  const place = m => { m.position.set(cx, y, cz); m.rotation.set(0, tower.length * .5, 0); m.visible = true; y += m.userData.h; tower.push(m); };
  ['brick2x4', 'brick2x2', 'brick1x2', 'brick1x1'].forEach((key, i) => place(brick(key, i)));
  for (let i = 0; i < 6; i++) { const m = brick('brick1x1', 4 + i); m.visible = false; loose.push(m); }  // spares, built now so they get inked with the floor
  async function knockOver() {
    busy = true; toast('Timber!');
    [330, 262, 196, 147].forEach((f, i) => setTimeout(() => tone(f, .16, .09), i * 110));
    const a0 = Math.random() * Math.PI * 2;
    const fall = tower.splice(0).map((m, i, all) => {   // the higher the brick, the further it lands and the later it starts
      const k = i / (all.length - 1), a = a0 + (Math.random() - .5) * 1.2, d = .2 + k * .45;
      return { m, x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, y0: m.position.y, delay: (1 - k) * .3, spin: k > .5 ? 2 : 1, ry: Math.random() * 6.28 };
    });
    await anim(800, t => fall.forEach(f => {
      const q = Math.min(1, Math.max(0, (t - f.delay) / (1 - f.delay)));
      f.m.position.set(cx + (f.x - cx) * q, f.y0 * (1 - q * q) + Math.sin(q * Math.PI) * .18, cz + (f.z - cz) * q);
      f.m.rotation.set(q * Math.PI * 2 * f.spin, f.ry * q, 0);
    }));
    fall.forEach(f => { f.m.position.y = 0; f.m.rotation.x = 0; loose.push(f.m); });
    y = 0; busy = false;
  }
  g.userData.interact = {
    get label() { return busy ? '' : loose.length ? 'Stack another brick' : 'Knock the tower over!'; },
    fn() {
      if (busy) return;
      if (!loose.length) { knockOver(); return; }
      place(loose.shift()); tone(640 + tower.length * 45, .1, .07);
    },
  };
}
