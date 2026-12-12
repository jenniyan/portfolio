// Floor 2: the museum — a quiet white-walled gallery, projects on plinths under spotlights.
import * as THREE from 'three';
import { box, label, mat } from '../core/graphics.js';
import { room, blob, plant, bench, BENCH_TOP } from '../core/decor.js';
import { showModal } from '../ui/ui.js';
import { CONTENT } from '../content/content.js';
import { spawnItem } from '../player/items.js';

const WALL = 0xf3f0e9, PLINTH = 0xf8f6f1, CAP = 0xe4dfd4, WOOD = 0xb08a5e, DARK = 0x3a3530;

export function buildMuseum() {
  const g = new THREE.Group(), anims = [], extra = [];
  const X0 = -9, X1 = 9, ZF = -18, H = 5.2;
  const colliders = room(g, { x0: X0, x1: X1, zF: ZF, h: H, floor: 0xd2bb98, wall: WALL, ceil: 0xfbfaf6, dado: { h: .18, c: 0xdcd6ca }, trim: 0xf8f6f1 });
  // wall title, in plain lettering
  const title = label('Things I have made', 7, .8, { bg: null, fg: '#3a3530', size: .62, weight: 500 }); title.position.set(0, 3.2, ZF + .02); g.add(title);
  const sub = label('please touch everything (with your eyes)', 5, .36, { bg: null, fg: '#8a8275', size: .55, weight: 500 }); sub.position.set(0, 2.6, ZF + .02); g.add(sub);
  // ceiling track lights
  for (const x of [-6.6, 6.6]) box(g, .12, .06, 13, x, H - .03, -11, DARK);
  // lights, seating
  [-5, -11, -16].forEach(z => { const p = new THREE.PointLight(0xfff2e0, 7, 0, 2); p.position.set(0, 3.2, z); g.add(p); });
  plant(g, X0 + .5, -2.2, 1.3, extra); plant(g, X1 - .5, -2.2, 1.3, extra);   // tucked into the front corners, clear of the first plinths
  for (const z of [-7.5, -13.5]) { bench(g, 0, z, 3, Math.PI / 2, WOOD); extra.push({ minx: -.3, maxx: .3, minz: z - 1.5, maxz: z + 1.5, top: BENCH_TOP }); }

  const geoms = {
    knot: () => new THREE.TorusKnotGeometry(.38, .13, 90, 10), ico: () => new THREE.IcosahedronGeometry(.5, 0),
    octa: () => new THREE.OctahedronGeometry(.55, 0), dodeca: () => new THREE.DodecahedronGeometry(.5, 0),
    torus: () => new THREE.TorusGeometry(.4, .16, 8, 20), cone: () => new THREE.ConeGeometry(.45, .95, 6),
  };
  // slots = where each painting hangs (wall side, z); its small plinth stands beside it, toward the entrance, out of the way
  const slots = [[-1, -6.5], [1, -6.5], [-1, -11.5], [1, -11.5], [-1, -16.3], [1, -16.3]], PH = [1.1, .8, 1.4, 1.0, .85, 1.25], spinners = [];
  const K = .62, PX = 7.55, PDZ = 2.15;   // plinth scale, its distance from the room's centre line, and how far it sits beside the painting
  CONTENT.projects.slice(0, slots.length).forEach((p, i) => {
    const [side, fz] = slots[i], x = side * PX, z = fz + PDZ, ph = PH[i], p0 = new THREE.Group(); p0.position.set(x, 0, z); p0.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; p0.scale.setScalar(K); g.add(p0);
    box(p0, 1.6, ph, 1.6, 0, ph / 2, 0, PLINTH); box(p0, 1.7, .06, 1.7, 0, ph + .03, 0, CAP);
    box(p0, 1.4, 1.5, 1.4, 0, ph + .81, 0, 0xdff4ff, { transparent: true, opacity: .12, roughness: .1 });
    const item = new THREE.Mesh(geoms[p.shape]?.() || geoms.ico(), mat(p.color, { emissive: p.color, emissiveIntensity: .2, flatShading: true })); item.position.set(0, ph + .84, 0); p0.add(item);
    spinners.push({ m: item, y: ph + .84, ph: i });
    const pl = label(p.short || p.title, 1.4, .3, { bg: '#3a3530', fg: '#f8f6f1', size: .55, ppu: 400, weight: 500 }); pl.position.set(0, ph * .62, .805); p0.add(pl);
    const tg = label(p.tag.toUpperCase(), 1.0, .18, { bg: null, fg: '#6e675c', size: .6, ppu: 400, weight: 500 }); tg.position.set(0, ph * .62 - .27, .805); p0.add(tg);
        blob(g, x, z, 1.2 * K, .14);
    spawnItem(g, { id: 'mini-' + i, name: `Mini ${p.short || p.title}`, shape: 'mini', color: p.color, mshape: p.shape, desc: p.blurb, link: p.link, catLikes: false, catLine: 'The cat bats it once, then loses interest.' }, x < 0 ? x + 1.3 : x - 1.3, 0, z + .5);
    p0.userData.interact = { label: p.youtube ? `Watch the “${p.title}” demo` : `Examine “${p.title}”`, fn: () => showModal({ sub: p.tag, title: p.title, body: p.blurb, image: p.youtube ? '' : p.cover, youtube: p.youtube, accent: p.color, link: p.link, linkLabel: p.linkLabel || 'Open project ↗' }) };
    const r = .95 * K; extra.push({ minx: x - r, maxx: x + r, minz: z - r, maxz: z + r });

    // the project's cover art, framed on the wall behind its plinth (frame resizes to the image's proportions)
    if (p.cover) {
      const MW = 2.7, MH = 1.75, f = new THREE.Group(); f.position.set(x < 0 ? X0 + .02 : X1 - .02, 2.4, fz); f.rotation.y = p0.rotation.y; g.add(f);
      const outer = box(f, MW + .24, MH + .24, .08, 0, 0, .04, DARK), inner = box(f, MW + .1, MH + .1, .09, 0, 0, .045, PLINTH);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshBasicMaterial({ color: 0xe9e4da })); art.position.z = .095; f.add(art);
      const cap = label(`${p.short || p.title}  ·  ${p.tag}${p.youtube ? '  ·  ▶ demo' : ''}`, 2.2, .22, { bg: null, fg: '#6e675c', size: .55, ppu: 400, weight: 500 }); cap.position.set(0, -MH / 2 - .32, .01); f.add(cap);
      box(f, .9, .06, .14, 0, MH / 2 + .28, .1, DARK);   // picture light
      const glow = new THREE.SpotLight(0xfff2e0, 6, 4, .7, .6); glow.position.set(0, MH / 2 + .3, .5); glow.target.position.set(0, 0, 0); f.add(glow, glow.target);
      new THREE.TextureLoader().load(p.cover, tx => {
        tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; art.material.map = tx; art.material.color.set(0xffffff); art.material.needsUpdate = true;
        const a = tx.image.width / tx.image.height, W = Math.min(MW, MH * a), Hh = W / a;
        art.scale.set(W / MW, Hh / MH, 1);
        outer.scale.set((W + .24) / (MW + .24), (Hh + .24) / (MH + .24), 1);
        inner.scale.set((W + .1) / (MW + .1), (Hh + .1) / (MH + .1), 1);
        cap.position.y = -Hh / 2 - .32;
      });
      f.userData.interact = p0.userData.interact;
    }
  });
  const cols = colliders.concat(extra);
  anims.push((dt, t) => spinners.forEach(s => { s.m.rotation.y += dt * .6; s.m.rotation.x += dt * .2; s.m.position.y = s.y + Math.sin(t * 1.4 + s.ph) * .05; }));
  return { group: g, colliders: () => cols, update: (dt, t) => anims.forEach(f => f(dt, t)) };
}
