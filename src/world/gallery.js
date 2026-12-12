// Floor 1: the gallery — a short "about me" photo walk.
import * as THREE from 'three';
import { FONT } from '../core/dom.js';
import { box, label, canvasTex } from '../core/graphics.js';
import { hemi, HEMI_DEFAULT } from '../core/scene.js';
import { room, lantern, rug, mushroom, mushroomTop, balloon, plant, floorLamp, ceilingStars, confetti, prop, browseShelf, boing, PAL } from '../core/decor.js';
import { model, preload } from '../core/models.js';
import { MODELS, CUSTOM_MODELS, FURNITURE_SCALE } from '../core/assets.js';
import { syncWorldBodies } from '../core/physics.js';
import { activeN } from './elevator.js';
import { tone } from '../audio/tone.js';
import { music } from '../audio/music.js';
import { showModal, toast } from '../ui/ui.js';
import { CONTENT } from '../content/content.js';
import { spawnPlushie } from '../player/items.js';

// Favorite plushies stand wherever they like: random spots on the open floor, at least GAP apart,
// clear of furniture (+ CLEAR) and of the walkway out of the elevator. New layout every visit.
const OPEN = { x0: -7.4, x1: 7.4, z0: -15, z1: -3.4 }, GAP = 1.6, CLEAR = .75;
function scatterSpots(n, furniture, keepOut) {
  const out = [];
  for (let tries = 0; out.length < n && tries < 5000; tries++) {
    const x = OPEN.x0 + Math.random() * (OPEN.x1 - OPEN.x0), z = OPEN.z0 + Math.random() * (OPEN.z1 - OPEN.z0);
    const gap = tries < 3500 ? GAP : GAP * .7;   // crowded? let them squeeze in a little closer
    if (Math.abs(x) < 1.5 && z > -5.4) continue;
    if (furniture.some(c => x > c.minx - CLEAR && x < c.maxx + CLEAR && z > c.minz - CLEAR && z < c.maxz + CLEAR)) continue;
    if (keepOut.some(([kx, kz, r]) => Math.hypot(kx - x, kz - z) < r)) continue;
    if (out.some(([px, pz]) => Math.hypot(px - x, pz - z) < gap)) continue;
    out.push([x, z]);
  }
  // (practically never) still short: fall back to the hand-picked spots that aren't taken
  for (const s of FAVORITE_SPOTS) if (out.length < n && !out.some(([px, pz]) => Math.hypot(px - s[0], pz - s[1]) < 1)) out.push(s);
  return out;
}
const FAVORITE_SPOTS = [[-7.2, -4.8], [7, -7.2], [-1.9, -13.6], [2.2, -13.4], [-7.2, -10.2], [7.2, -12.9], [4.6, -5.6], [-1.8, -5], [0.1, -15], [-5, -11.2], [-5.2, -15.2], [5.4, -15.2], [4.9, -7.8], [-4.7, -4.2], [1.9, -5]];

function contactPosterTex(it) {
  return canvasTex(360, 504, (c, w, h) => {
    c.fillStyle = it.color; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.18)'; [[40, 60, 50], [320, 120, 38], [60, 440, 44], [310, 470, 56]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
    c.fillStyle = '#fff6e4'; c.beginPath(); c.roundRect(30, 30, w - 60, h - 60, 26); c.fill();
    c.strokeStyle = it.color; c.lineWidth = 5; c.setLineDash([16, 10]); c.beginPath(); c.roundRect(44, 44, w - 88, h - 88, 18); c.stroke(); c.setLineDash([]);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = it.color; c.beginPath(); c.arc(w / 2, 170, 78, 0, 7); c.fill();
    c.fillStyle = '#fffaf0'; fit(c, it.glyph, 120, 84); c.fillText(it.glyph, w / 2, 174);
    c.fillStyle = '#2b2118'; fit(c, it.title, w - 110, 52); c.fillText(it.title, w / 2, 302);
    c.fillStyle = '#6b4a2e'; fit(c, it.handle, w - 110, 26, 600); c.fillText(it.handle, w / 2, 352);
    c.fillStyle = it.color; c.fillRect(w / 2 - 50, 386, 100, 5);
    c.fillStyle = '#6b4a2e'; fit(c, it.note || '', w - 110, 22, 600); c.fillText(it.note || '', w / 2, 420);
  });
}
function fit(c, text, maxW, px, weight = 700) {
  c.font = `${weight} ${px}px ${FONT}`;
  const w = c.measureText(text).width; if (w > maxW) c.font = `${weight} ${px * maxW / w}px ${FONT}`;
}

// Two stories: a double-height living room up front, a loft across the back (reached by the
// staircase along the left wall), and under the loft a cozy nook with the contact corner.
//   H: roof.  LY: loft floor (what you stand on up there).  LU: underside of the loft.  LZ: loft's front edge.
const H = 6.6, LY = 3, LU = 2.6, LZ = -11;
// stairs: along the left wall, from the living room (SZ0) up to the loft's edge
const SX1 = -7, SZ0 = -4, STEPS = 15, RISE = LY / STEPS, RUN = (SZ0 - LZ) / STEPS;
const stairY = z => Math.max(0, Math.min(LY, (SZ0 - z) / (SZ0 - LZ) * LY));
const WOOD = 0xc98e5a, WOOD_DARK = 0x8a5a36, CREAM = 0xfff3e4;

export function buildGallery() {
  const g = new THREE.Group(), anims = [], extra = [], up = [];
  const X0 = -9, X1 = 9, ZF = -16;
  const colliders = room(g, { x0: X0, x1: X1, zF: ZF, h: H, floor: 0xd7a470, wall: 0xffe3d0, ceil: 0xfff3e4, dado: { h: 1.1, c: 0x6cc4b3 } });
  // Upstairs things are built at floor level inside U (lifted to the loft), and their colliders
  // are lifted to match: they float at LY so you can still walk around underneath.
  const U = new THREE.Group(); U.position.y = LY; g.add(U);
  const lift = () => { up.forEach(c => { c.bottom = LY; c.top = LY + (c.top ?? H - LY); c.step ??= .12; }); extra.push(...up); up.length = 0; };

  /* ---- the loft: floor slab with a beam along its front, railing, posts holding it up ---- */
  box(g, X1 - X0, LY - LU, LZ - ZF, 0, (LY + LU) / 2, (LZ + ZF) / 2, WOOD);
  box(g, X1 - X0, .06, LZ - ZF, 0, LY + .03, (LZ + ZF) / 2, 0xe0b07a);              // floorboards on top
  extra.push({ minx: X0, maxx: X1, minz: ZF, maxz: LZ, bottom: LU, top: LY, step: .25 });
  [-3.2, 3.2].forEach(x => { box(g, .22, LU, .22, x, LU / 2, LZ + .2, WOOD_DARK); extra.push({ minx: x - .14, maxx: x + .14, minz: LZ + .06, maxz: LZ + .34 }); });
  const railY = LY + .95;
  box(g, X1 - SX1, .09, .09, (X1 + SX1) / 2, railY, LZ + .05, WOOD_DARK);
  for (let x = SX1; x <= X1 - .2; x += .55) box(g, .05, railY - LY, .05, x, (LY + railY) / 2, LZ + .05, CREAM);
  extra.push({ minx: SX1 - .06, maxx: X1, minz: LZ - .02, maxz: LZ + .12, bottom: LY, top: LY + 1 });
  const sign = label('SAY HI: CONTACT', 2.6, .3, { bg: '#ff8fab', fg: '#fffaf0', size: .6 }); sign.position.set(6.2, (LY + LU) / 2, LZ + .01); g.add(sign);

  /* ---- staircase along the left wall ---- */
  for (let k = 1; k <= STEPS; k++) {
    const top = k * RISE, z1 = SZ0 - (k - 1) * RUN, z0 = SZ0 - k * RUN, zc = (z0 + z1) / 2, w = SX1 - X0;
    box(g, w, top - .05, RUN, (X0 + SX1) / 2, (top - .05) / 2, zc, CREAM);
    box(g, w + .04, .06, RUN + .03, (X0 + SX1) / 2, top - .03, zc + .015, WOOD);
    extra.push({ minx: X0, maxx: SX1, minz: z0, maxz: z1, top, step: .25 });
    // handrail side: keeps you on the stairs (and off them from the side, past the first step)
    extra.push({ minx: SX1 - .06, maxx: SX1 + .06, minz: z0, maxz: z1, bottom: top + .05, top: top + 1 });
    if (k % 3 === 0 || k === 1) box(g, .06, .95, .06, SX1 + .02, top + .47, zc, CREAM);
  }
  const railLen = Math.hypot(SZ0 - LZ, LY), railA = Math.atan2(LY, SZ0 - LZ);
  const rail = box(g, .08, .08, railLen, SX1 + .02, LY / 2 + .95, (SZ0 + LZ) / 2, WOOD_DARK); rail.rotation.x = railA;

  /* ---- lights: tall lanterns in the open room, short ones under the loft, more upstairs ---- */
  const roomLights = [];
  [[-3.5, -5.5, 9], [3.5, -5.5, 0], [0, -8.6, 9]].forEach(([x, z, l], i) => roomLights.push(lantern(g, x, z, 3.7, H, PAL[i], l, anims)));
  // under the loft there's no room for a hanging lantern: just a warm glow from the ceiling
  [[-4.5, -13.6], [4.5, -13.4]].forEach(([x, z]) => { const p = new THREE.PointLight(0xffd9a0, 2.2, 0, 2); p.position.set(x, LU - .45, z); g.add(p); roomLights.push(p); });
  [[-6.6, -12.6, 7], [6.6, -12.6, 7]].forEach(([x, z, l], i) => roomLights.push(lantern(g, x, z, LY + 2.4, H, PAL[(i + 4) % 6], l, anims)));   // off to the sides, not in front of the photos

  /* ---- ground floor: the living room ---- */
  rug(g, 0, -7, 3.3, [0xff8fab, 0xffc857, 0x7fd1c1, 0xfff3e4]);
  [[-2.1, -7.9, 1.1, 0xff8fab], [2.3, -6.3, 1.3, 0x8fd3ff], [.2, -9.3, .9, 0xffc857]].forEach(([x, z, s, c]) => {
    mushroom(g, x, z, s, c); extra.push({ minx: x - .5 * s, maxx: x + .5 * s, minz: z - .5 * s, maxz: z + .5 * s, top: mushroomTop(s) });
  });
  balloon(g, 2.3, -6.3, 0xff8fab, .85, 1.5, anims); balloon(g, 2.5, -6.1, 0xffc857, .85, 1.9, anims); balloon(g, -2.1, -7.9, 0x7fd1c1, .75, 1.7, anims);
  [[8.2, -2.8], [-8.2, -15.2]].forEach(([x, z]) => plant(g, x, z, 1.2, extra));
  roomLights.push(floorLamp(g, 8.3, -6.5, 0xffd9a0, 8, extra));
  const FS = FURNITURE_SCALE, tableTop = .23 * FS;
  prop(g, extra, 'tableCoffee', 0, -7, 0, { top: tableTop });
  g.add(model(MODELS.books, { x: -.45, y: tableTop, z: -6.95, ry: .5, scale: 2, color: { carpetDarker: PAL[0], carpetWhite: PAL[3] } }));
  g.add(model(MODELS.plantSmall, { x: .45, y: tableTop, z: -7.05, scale: 2.6 }));
  prop(g, extra, 'loungeChair', -5, -6.4, Math.PI / 2 + .25, { top: .66, color: { carpet: 0xff9e6d } });
  prop(g, extra, 'ottoman', -3.7, -5.2, .3, { top: .23 * FS, color: { carpet: 0xff9e6d } });
  prop(g, extra, 'loungeChair', 5.2, -8.4, -Math.PI / 2 - .25, { top: .66, color: { carpet: 0x7fd1c1 } });
  prop(g, extra, 'bookcaseWide', -4.6, -2.15, Math.PI).userData.interact = { label: 'Browse the shelf', fn: browseShelf };
  const cabTop = .31 * FS;
  prop(g, extra, 'tvCabinet', 2.9, -2.15, Math.PI);
  const CHANNELS = ['Static, with a jazz station faintly underneath.', 'A documentary about elevators. Weirdly gripping.', 'Cat videos. You could watch these all day.', 'The weather: sunny and 72°, as usual in Irvine.'];
  let ch = 0;
  const tv = model(MODELS.tvVintage, { x: 2.9, y: cabTop, z: -2.15, ry: Math.PI, scale: FS }); g.add(tv);
  tv.userData.interact = { label: 'Change the channel', fn: () => { tone(300, .08, .05); toast(CHANNELS[ch++ % CHANNELS.length]); } };

  /* ---- under the loft: a reading nook (left) and the contact corner (right) ---- */
  const stTop = .384 * FS;
  prop(g, extra, 'sideTable', -2.75, -15.6);
  const lampMesh = model(MODELS.tableLamp, { x: -2.75, y: stTop, z: -15.6, scale: 2.4 }); g.add(lampMesh);
  const tableLight = new THREE.PointLight(0xffd9a0, 3, 0, 2); tableLight.position.set(-2.75, stTop + .6, -15.3); g.add(tableLight);
  let tableLampOn = true;
  lampMesh.userData.interact = { get label() { return tableLampOn ? 'Turn off the lamp' : 'Turn on the lamp'; }, fn: () => { tableLampOn = !tableLampOn; tableLight.intensity = tableLampOn ? 3 : 0; tone(tableLampOn ? 560 : 300, .12, .06); } };
  prop(g, extra, 'loungeChair', -5.4, -13.4, Math.PI * .8, { top: .66, color: { carpet: 0xa5a1f2 } });
  prop(g, extra, 'sideTable', 2.75, -15.6);
  const radio = model(MODELS.radio, { x: 2.75, y: stTop, z: -15.6, scale: 2.4 }); g.add(radio);
  radio.userData.interact = { label: 'Tune the radio (music on/off)', fn: () => { music.toggle(); boing(radio, .1); } };
  rug(g, 6.4, -13.8, 1.7, [0x7fd1c1, 0xfff3e4, 0xff8fab]);
  prop(g, extra, 'benchCushion', 5.9, -12.3, Math.PI * .75, { top: .2 * FS, color: { carpet: 0xffc857 } });
  roomLights.push(floorLamp(g, 8.3, -15.5, 0xffd9a0, 5, extra));

  /* ---- upstairs: a quiet gallery with a bench, plants and a rug ---- */
  rug(U, 0, -13.6, 2.2, [0xa5a1f2, 0xfff3e4, 0xffc857]);
  prop(U, up, 'benchCushion', 0, -12.4, 0, { top: .2 * FS, color: { carpet: 0xff8fab } });
  [[-8.2, -15.3], [8.2, -15.3], [8.3, -11.6]].forEach(([x, z]) => plant(U, x, z, 1.1, up));
  lift();

  ceilingStars(g, X0, X1, -15.5, -2.2, H, 46, 9);
  confetti(g, { x0: -7, x1: 8, z0: -10.4, z1: -2.6, y0: .3, y1: 6, n: 40, seed: 2 }, anims);

  // favorite plushies: big files, so they appear once they've loaded (and stay asleep if you've left the floor)
  // (Bing Bong rides the elevator instead.) Each loads on its own, so a big file can't hold up the rest.
  // The three Peak characters take turns: one of them, picked at random, shows up each visit.
  // A few of them (picked fresh each visit) hang out upstairs.
  const PEAK = ['peakChef', 'peakCrab', 'peakOrange'];
  const KEYS = ['wooloo', 'bennett', 'furina', 'wingman', 'lunarpiper', 'absol', 'navia', 'minipekka', 'sylveon', 'giratina', PEAK[Math.floor(Math.random() * PEAK.length)]]
    .sort(() => Math.random() - .5);
  const UP_SPOTS = [[-5.6, -14.4], [5.6, -14.6], [-3, -12.2], [3.4, -12.3]].sort(() => Math.random() - .5).slice(0, 3);
  const groundKeys = KEYS.slice(UP_SPOTS.length);
  const floorCols = extra.filter(c => c.bottom == null);   // the loft overhead doesn't take up floor space
  const spots = scatterSpots(groundKeys.length, floorCols, [[-7.2, -12.6, 1.3], [6, -4.0, 1.3], [6.4, -13.8, 2]]);   // food piles, contact corner
  const place = (key, x, z, y) => preload([CUSTOM_MODELS[key]]).then(() => { spawnPlushie(g, key, x, z, Math.random() * Math.PI * 2, { floor: 1, y }); syncWorldBodies(activeN); });
  groundKeys.forEach((key, i) => place(key, spots[i][0], spots[i][1], 0));
  UP_SPOTS.forEach(([x, z], i) => place(KEYS[i], x, z, LY));

  // other floors can dim the shared hemisphere light; keep this one at full brightness
  const applyDark = () => { if (hemi.intensity !== HEMI_DEFAULT) hemi.intensity = HEMI_DEFAULT; };

  const title = label('GALLERY: ABOUT ME', 4, .45, { bg: '#6cc4b3', fg: '#fffaf0', size: .62 }); title.position.set(0, 6.28, ZF + .1); g.add(title);

  // Photo slots, filled in order from CONTENT.gallery. The first eight are the showcase spots;
  // the rest are waiting for more photos (just add them to content.js).
  const S = [
    // climbing the stairs: frames step up with you
    ...[-4.9, -7.5, -10.1].map(z => ({ x: X0 + .12, y: stairY(z) + 2.3, z, ry: Math.PI / 2, w: 1.5, h: 1.9 })),   // spread along the whole flight
    // upstairs, along the back wall
    { x: -3.5, y: LY + 1.85, z: ZF + .12, ry: 0, w: 3.0, h: 1.9 }, { x: 0, y: LY + 1.85, z: ZF + .12, ry: 0, w: 3.0, h: 1.9 }, { x: 3.5, y: LY + 1.85, z: ZF + .12, ry: 0, w: 3.0, h: 1.9 },
    // the tall right wall of the living room
    { x: X1 - .12, y: 2.6, z: -4.6, ry: -Math.PI / 2, w: 2.2, h: 2.8 }, { x: X1 - .12, y: 2.6, z: -8.4, ry: -Math.PI / 2, w: 2.2, h: 2.8 },
    // room to grow: upstairs side walls, high on the living-room walls, the reading nook, the front wall
    { x: X0 + .12, y: LY + 1.8, z: -13.6, ry: Math.PI / 2, w: 2.4, h: 2.0 }, { x: X1 - .12, y: LY + 1.8, z: -13.6, ry: -Math.PI / 2, w: 2.4, h: 2.0 },
    { x: X1 - .12, y: 5.2, z: -6.5, ry: -Math.PI / 2, w: 2.0, h: 1.5 },
    { x: -5.6, y: 1.7, z: ZF + .12, ry: 0, w: 2.4, h: 1.3 }, { x: 0, y: 1.7, z: ZF + .12, ry: 0, w: 2.4, h: 1.3 },
    { x: 6, y: 2.45, z: -1.86, ry: Math.PI, w: 2.2, h: 2.8 },
  ];
  CONTENT.gallery.slice(0, S.length).forEach((it, i) => {
    const s = S[i], f = new THREE.Group(); f.position.set(s.x, s.y, s.z); f.rotation.y = s.ry; g.add(f);
    const t = new THREE.Group(); t.rotation.z = ((i * 7) % 5 - 2) * .014; f.add(t);
    const outer = box(t, s.w + .4, s.h + .4, .14, 0, 0, 0, PAL[i % 6]), inner = box(t, s.w + .12, s.h + .12, .16, 0, 0, 0, 0xfff7e8);
    const tex = canvasTex(512, Math.round(512 * s.h / s.w), (c, cw, ch) => {
      const gr = c.createLinearGradient(0, 0, cw, ch); gr.addColorStop(0, it.c1); gr.addColorStop(1, it.c2);
      c.fillStyle = gr; c.fillRect(0, 0, cw, ch);
      c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(cw / 2, ch * .4, ch * .17, 0, 7); c.fill();
      c.beginPath(); c.ellipse(cw / 2, ch * 1.02, cw * .26, ch * .34, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(0,0,0,.35)'; c.font = `600 22px ${FONT}`; c.textAlign = 'center'; c.fillText('your photo goes here', cw / 2, ch * .93);
    });
    const art = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshBasicMaterial({ map: tex })); art.position.z = .09; t.add(art);
    const plate = label(it.title, 2.2, .32, { bg: '#2b2118', fg: '#fff4dc', size: .6, ppu: 400 }); plate.position.set(0, -s.h / 2 - .45, .05); t.add(plate);
    // reshape the frame to the photo's proportions, as big as fits in this slot (scaled, not rebuilt, so ink outlines stay)
    if (it.img) new THREE.TextureLoader().load(it.img, tx => {
      tx.colorSpace = THREE.SRGBColorSpace; art.material.map = tx; art.material.needsUpdate = true;
      const a = tx.image.width / tx.image.height, W = Math.min(s.w, s.h * a), Hh = W / a;
      art.scale.set(W / s.w, Hh / s.h, 1);
      outer.scale.set((W + .4) / (s.w + .4), (Hh + .4) / (s.h + .4), 1);
      inner.scale.set((W + .12) / (s.w + .12), (Hh + .12) / (s.h + .12), 1);
      plate.position.y = -Hh / 2 - .45;
    });
    f.userData.interact = { label: `Look at “${it.title}”`, fn: () => showModal({ sub: it.caption, title: it.title, body: it.body, image: it.img || '' }) };
  });

  // the contact corner: under the loft, back right — two posters on the back wall, two on the side
  const P = [
    { x: 4.5, z: ZF + .1, ry: 0 }, { x: 6.6, z: ZF + .1, ry: 0 },
    { x: X1 - .1, z: -14.6, ry: -Math.PI / 2 }, { x: X1 - .1, z: -12.5, ry: -Math.PI / 2 },
  ];
  (CONTENT.contacts || []).slice(0, P.length).forEach((it, i) => {
    const s = P[i], f = new THREE.Group(); f.position.set(s.x, 1.7, s.z); f.rotation.y = s.ry; f.rotation.z = (i % 2 ? 1 : -1) * .035; g.add(f);
    box(f, 1.12, 1.52, .06, 0, 0, 0, 0xfff7e8);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.4), new THREE.MeshBasicMaterial({ map: contactPosterTex(it) })); art.position.z = .035; f.add(art);
    box(f, .34, .1, .02, 0, .72, .05, 0xfff3c4);   // washi tape
    f.userData.interact = it.resume && CONTENT.resume
      ? { label: 'Read the résumé', fn: () => { const r = CONTENT.resume; showModal({ sub: 'Résumé', title: 'Jennifer Yan', body: r.desc || '', pdf: r.pdf, link: r.pdf, linkLabel: 'Open in new tab ↗', download: r.downloadName || 'resume.pdf' }); } }
      : { label: `${it.title}: ${it.handle}`, fn: () => {
          if (it.link?.startsWith('mailto:')) navigator.clipboard?.writeText(it.handle).then(() => toast('Email copied!'), () => {});
          showModal({ sub: it.note || '', title: it.title, body: it.handle, link: it.link, linkLabel: it.linkLabel || 'Open ↗' });
        } };
  });

  const cols = colliders.concat(extra, [{ roof: H }]);
  return { group: g, colliders: () => cols, update: (dt, t) => { applyDark(); anims.forEach(f => f(dt, t)); } };
}
