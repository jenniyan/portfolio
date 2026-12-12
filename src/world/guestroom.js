// Floor 3: the guest room — leave a drawing, pet the cat, give it gifts.
import * as THREE from 'three';
import { box, label, mat, canvasTex } from '../core/graphics.js';
import { room, rug, lantern, floorLamp, fairy, bunting, ceilingStars, confetti, plant, blob, cat, bookshelf, mushroom, mushroomTop, balloon, legoScatter, boing, beanBag } from '../core/decor.js';
import { model, modelSize } from '../core/models.js';
import { MODELS, FURNITURE_SCALE } from '../core/assets.js';
import { hemi, HEMI_DEFAULT, scene } from '../core/scene.js';
import { player, R } from '../player/player.js';
import { tone } from '../audio/tone.js';
import { showModal, toast } from '../ui/ui.js';
import { heldItem, giveToCat, burst } from '../player/items.js';
import { openPaint, store, noteTexture } from '../ui/guestbook.js';
import { pw, makeBody, dyn } from '../core/physics.js';

export function buildGuestRoom() {
  const g = new THREE.Group(), anims = [];
  const X0 = -7, X1 = 7, ZF = -13, H = 4.3;
  const colliders = room(g, { x0: X0, x1: X1, zF: ZF, h: H, floor: 0xdba878, wall: 0xffeeb8, ceil: 0xfff8ec, dado: { h: .6, c: 0xff9e8a } });
  rug(g, 0, -7.6, 2.9, [0x4aa3a2, 0xffc857, 0xff8fab, 0xfff3e4]);
  const sign = label('GUEST ROOM', 3.4, .65, { bg: '#ff8fab', fg: '#fffaf0' }); sign.position.set(-4.2, 3.45, -1.78); sign.rotation.y = Math.PI; g.add(sign);
  const sign2 = label('draw, doodle, say hi', 3.4, .42, { bg: null, fg: '#a0522d', size: .6 }); sign2.position.set(-4.2, 2.85, -1.78); sign2.rotation.y = Math.PI; g.add(sign2);

  // light switch by the door — flips the room into a cozy dark/ambient mode
  let lightsOn = true;
  const sw = new THREE.Group(); sw.position.set(1.3, 1.25, -1.78); sw.rotation.y = Math.PI; g.add(sw);
  box(sw, .22, .32, .05, 0, 0, 0, 0xfff8ec);
  const nub = box(sw, .09, .14, .06, 0, .05, .03, 0xff8fab);
  const lan1 = lantern(g, -2.6, -4.6, 2.9, H, 0xffb86b, 9, anims), lan2 = lantern(g, 2.2, -9.6, 2.9, H, 0xff8fab, 9, anims);
  const extra = [];
  const lamp1 = floorLamp(g, 5.25, -12.5, 0xffd9a0, 8, extra);
  const roomLights = [lan1, lan2, lamp1].filter(Boolean), baseIntensity = roomLights.map(l => l.intensity);
  function toggleLights() {
    lightsOn = !lightsOn;
    roomLights.forEach((l, i) => { l.intensity = lightsOn ? baseIntensity[i] : 0; });
    hemi.intensity = lightsOn ? HEMI_DEFAULT : .12;
    scene.background.setHex(lightsOn ? 0x2a2018 : 0x0a0a12);
    nub.position.x = lightsOn ? .055 : -.055; nub.material.color.setHex(lightsOn ? 0xff8fab : 0x4a4a5a);
    tone(lightsOn ? 560 : 300, .22, .08);
    toast(lightsOn ? 'Lights on.' : 'Lights off — the fairy lights and stars still glow.');
  }
  sw.userData.interact = { get label() { return lightsOn ? 'Turn off the lights' : 'Turn on the lights'; }, fn: toggleLights };
  fairy(g, [X0 + .3, 4.1, ZF + .15], [X1 - .3, 4.1, ZF + .15], .22, 30);
  bunting(g, [X0 + .2, 4.05, -3.4], [X0 + .2, 4.05, -12.4], .22, 12);
  ceilingStars(g, X0, X1, -12.5, -2.2, H, 30, 12);
  confetti(g, { x0: -6, x1: 6, z0: -12, z1: -3, y0: .3, y1: 4, n: 36, seed: 3 }, anims);
  plant(g, -6.2, -2.7, 1.2, extra); plant(g, 6.4, -12.4, 1.2, extra);
  // couch + cat + cushions
  const sofaScale = FURNITURE_SCALE, sofaSize = modelSize(MODELS.sofa) || new THREE.Vector3(.98, .46, .82);
  const SOFA_X = 5.75, SEAT_Y = .69;  // back of the sofa against the wall; SEAT_Y = top of its cushions (.23 × FURNITURE_SCALE)
  const couch = model(MODELS.sofa, { x: SOFA_X, z: -7.6, ry: -Math.PI / 2, scale: sofaScale, color: { carpet: 0x7fd1c1 } }); g.add(couch);
  [[-1.1, 0xff8fab], [-.55, 0xffc857]].forEach(([cz, c]) => { const p = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), mat(c)); p.scale.set(1, .6, 1); p.position.set(SOFA_X + .6, SEAT_Y + .1, -7.6 + cz); p.rotation.y = .3; g.add(p); p.userData.interact = { label: 'Fluff the cushion', fn: () => { tone(260, .12, .05); boing(p, .35); } }; });
  // the sofa's real L shape, measured from the model: solid back, seat + chaise you can stand on, arms a bit higher
  const sx0 = SOFA_X - .15, sx1 = SOFA_X + .9, sz0 = -9.07, sz1 = -6.13;
  extra.push(
    { minx: sx1, maxx: SOFA_X + 1.23, minz: sz0, maxz: sz1 },
    { minx: sx0, maxx: sx1, minz: sz0, maxz: -8.75, top: 1.11 }, { minx: sx0, maxx: sx1, minz: -6.35, maxz: sz1, top: 1.11 },
    { minx: sx0, maxx: sx1, minz: -8.75, maxz: -6.35, top: SEAT_Y },
    { minx: SOFA_X - 1.23, maxx: sx0, minz: -7.55, maxz: -6.2, top: SEAT_Y },
  );
  couch.userData.interact = { label: 'Sit on the sofa', fn: () => { player.pos.set(SOFA_X + .4, SEAT_Y, -8.35); player.vy = 0; player.yaw = Math.PI / 2; player.pitch = 0; tone(220, .15, .05); } };
  blob(g, SOFA_X, -7.6, 1.7, .16);
  const catObj = cat(g, SOFA_X + .3, SEAT_Y, -7.5, Math.PI, anims);
  extra.push({ minx: SOFA_X - .25, maxx: SOFA_X + .85, minz: -7.85, maxz: -7.15 });  // the cat won't budge
  catObj.userData.interact = {
    get label() { const h = heldItem(); return h ? `Give ${h.def.name} to the cat` : 'Pet the cat'; },
    fn() { const h = heldItem(); if (h) giveToCat(h, catObj); else { tone(520, .5, .1); setTimeout(() => tone(440, .8, .08), 220); burst(g, catObj.position, 2); toast('prrrrrr…'); } },
  };
  // bean bags
  [[2.9, -10.2, 0xff8fab, .72, .5], [4.35, -11.35, 0xffc857, .62, -.2]].forEach(([x, z, c, r, ry]) => {
    const b = beanBag(g, x, z, r, c, ry);
    b.userData.interact = { label: 'Flop on the bean bag', fn: () => { tone(180, .2, .07); boing(b, .3); } };
    extra.push({ minx: x - r, maxx: x + r, minz: z - r, maxz: z + r, top: b.userData.top });
  });
  bookshelf(g, 6.6, -3.9, -Math.PI / 2); extra.push({ minx: 6.1, maxx: 7, minz: -5, maxz: -2.8 });
  mushroom(g, -1.9, -5.6, .7, 0xa5a1f2); extra.push({ minx: -2.3, maxx: -1.5, minz: -6, maxz: -5.2, top: mushroomTop(.7) });
  // tucked in the corner, so they drift in smaller loops (clear of the walls)
  balloon(g, 6.0, -12.0, 0xff8fab, .1, 2.3, anims, .3); balloon(g, 5.5, -12.1, 0xffc857, .1, 2.0, anims, .3); balloon(g, 6.3, -11.6, 0x8fd3ff, .1, 2.5, anims, .3);

  // retro arcade corner — Kenney Mini Arcade, spread across both side walls so it
  // doesn't read as one tight cluster
  const pick = a => a[Math.floor(Math.random() * a.length)];
  [
    // each play gives a different result, like a real cabinet
    { key: 'arcadeMachine', x: 6.2, z: -9.7, ry: -Math.PI / 2, h: 1.7, msg: () => { const lv = 1 + Math.floor(Math.random() * 6); return `Game over on level ${lv}. Score: ${((lv * 9 + Math.floor(Math.random() * 12)) * 250).toLocaleString()}${lv > 4 ? '. New high score!' : ', not bad.'}`; } },
    { key: 'pinball', x: 6.2, z: -11.1, ry: -Math.PI / 2, h: 1.4, msg: () => `${pick(['Ball drained after a long rally.', 'Multiball! Then all three drained.', 'Tilt! The machine locks up for a second.'])} ${((Math.floor(Math.random() * 900) + 40) * 100).toLocaleString()} points.` },
    { key: 'clawMachine', x: -6.25, z: -4.3, ry: Math.PI / 2, h: 1.75, msg: () => Math.random() < .15 ? 'The claw holds on! You won a plushie (it lives in the machine, though).' : pick(['The claw grabs a plushie… and lets go at the last second.', 'The claw closes on absolutely nothing. Classic.', 'So close: the prize drops right at the edge of the chute.']) },
    { key: 'danceMachine', x: -6, z: -10.5, ry: Math.PI / 2, h: 1.75, msg: () => pick(['Song cleared with an A. Clean run!', 'Song cleared with a B. Solid footwork.', 'Song cleared with a C. A few arrows got away.', 'Song failed. The arrows won this round.']) },
  ].forEach(a => {
    const base = modelSize(MODELS[a.key]), s = a.h / (base ? base.y : 1);
    const am = model(MODELS[a.key], { x: a.x, z: a.z, ry: a.ry, scale: s }); g.add(am);
    const hx = (base ? base.z : .6) * s / 2 + .1, hz = (base ? base.x : .6) * s / 2 + .1;  // every cabinet is turned 90° to face the room
    extra.push({ minx: a.x - hx, maxx: a.x + hx, minz: a.z - hz, maxz: a.z + hz });
    am.userData.interact = { label: 'Play', fn: () => { tone(660, .12, .1); setTimeout(() => tone(880, .18, .1), 110); toast(a.msg()); } };
  });

  // a little pile of lego bricks someone left mid-build
  legoScatter(g, -4.4, -8.5, 14, 42); extra.push({ minx: -5.1, maxx: -3.7, minz: -9.2, maxz: -7.8 });
  // snacks scattered around the room — real pickups now (collision, pickup, throw)
  // easel
  const easel = new THREE.Group(); easel.position.set(-3.3, 0, -4.6); easel.rotation.y = .35; g.add(easel);
  [[-.6, .3], [.6, .3], [0, -.45]].forEach(([x, z]) => { const l = box(easel, .07, 2.3, .07, x, 1.15, z, 0x8a5a3a); l.rotation.x = z > 0 ? -.12 : .22; });
  box(easel, 1.5, 1.2, .06, 0, 1.55, .05, 0xfdf7e8);
  const scribble = canvasTex(300, 240, (c) => {
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 300, 240);
    ['#ff7a45', '#4aa3a2', '#f2b84b', '#a5a1f2'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(30 + i * 20, 200); c.bezierCurveTo(80, 20 + i * 30, 180, 220, 270 - i * 10, 40 + i * 25); c.stroke(); });
  });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), new THREE.MeshBasicMaterial({ map: scribble })); board.position.set(0, 1.55, .09); easel.add(board);
  box(easel, 1.5, .08, .25, 0, .85, .2, 0x8a5a3a);
  const hint = label('CLICK ME', 1.0, .26, { bg: '#ff7a45', fg: '#fff', size: .6, ppu: 400 }); hint.position.set(0, 2.45, .1); easel.add(hint);
  easel.userData.interact = { label: 'Draw something for the wall', fn: openPaint };
  extra.push({ minx: -4, maxx: -2.6, minz: -5.4, maxz: -3.9 });
  blob(g, -3.3, -4.6, 1, .16);

  // wall of notes: far wall + left wall
  const slots = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 11; c++) slots.push({ x: -5.5 + c * 1.1, y: 1.15 + r * 1.08, z: ZF + .12, ry: 0 });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) slots.push({ x: X0 + .12, y: 1.15 + r * 1.08, z: -3.7 - c * 1.2, ry: Math.PI / 2 });
  const notesRoot = new THREE.Group(); g.add(notesRoot);
  let count = 0;
  function addNote(n) {
    const si = count % slots.length, s = slots[si];
    const old = notesRoot.children.find(c => c.userData.slot === si); if (old) notesRoot.remove(old);
    const grp = new THREE.Group(); grp.position.set(s.x, s.y, s.z); grp.rotation.y = s.ry; grp.userData.slot = si; notesRoot.add(grp);
    const tilt = new THREE.Group(); tilt.rotation.z = ((count * 37) % 9 - 4) * .012; grp.add(tilt);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.98, 1.04), new THREE.MeshBasicMaterial({ map: noteTexture(n) })); m.position.z = .01; tilt.add(m);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), mat(0xd4333a)); pin.position.set(0, .47, .05); tilt.add(pin);
    grp.userData.interact = { label: `Read note from ${n.name || 'anonymous'}`, fn: () => showModal({ sub: 'A note on the wall', title: n.name || 'anonymous', body: n.message || '', plain: true, image: n.drawing || '' }) };
    count++;
  }
  store.load().then(list => list.forEach(addNote));

  // bouncy balls (tiny bit of physics)
  const balls = [0xff7a45, 0x4aa3a2, 0xf2b84b].map((col, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.34, 14, 10), mat(col)); g.add(m);
    const b = { m, x: -1 + i * 1.6, z: -8 - i * .6, y: .34, vx: 0, vz: 0, vy: 0 }; m.position.set(b.x, b.y, b.z); return b;
  });
  balls.forEach(b => { b.m.userData.interact = { label: 'Bounce the ball', fn: () => {
    const dx = b.m.position.x - player.pos.x, dz = b.m.position.z - player.pos.z, d = Math.hypot(dx, dz) || 1;
    tone(500, .1, .07);
    if (b.body) b.body.applyImpulse({ x: dx / d * .55, y: .5, z: dz / d * .55 }, true); else { b.vx = dx / d * 5; b.vz = dz / d * 5; b.vy = 4; }
  } }; });
  if (pw) balls.forEach(b => { b.body = makeBody(b.x, b.y, b.z, .34, { rest: .9, ld: .12, ad: .7, dens: .5 }); dyn.add({ body: b.body, owner: 3 }); });
  const cols = colliders.concat(extra);
  return {
    group: g, colliders: () => cols, addNote,
    update(dt, t) {
      anims.forEach(f => f(dt, t));
      if (pw) { for (const b of balls) { const p = b.body.translation(), q = b.body.rotation(); b.m.position.set(p.x, p.y, p.z); b.m.quaternion.set(q.x, q.y, q.z, q.w); } return; }
      for (const b of balls) {
        const dx = b.x - player.pos.x, dz = b.z - player.pos.z, d = Math.hypot(dx, dz);
        if (d < R + .38 && player.pos.y < .6) { const k = 5.5 / (d || 1); b.vx = dx * k; b.vz = dz * k; if (b.y < .4) b.vy = 2.6; }
        b.x += b.vx * dt; b.z += b.vz * dt; b.vy -= 14 * dt; b.y += b.vy * dt;
        if (b.y < .34) { b.y = .34; if (b.vy < -.6) b.vy *= -.55; else b.vy = 0; }
        const damp = Math.pow(.35, dt); b.vx *= damp; b.vz *= damp;
        if (b.x < X0 + .4) { b.x = X0 + .4; b.vx = Math.abs(b.vx) * .7; } if (b.x > X1 - .4) { b.x = X1 - .4; b.vx = -Math.abs(b.vx) * .7; }
        if (b.z > -2.1) { b.z = -2.1; b.vz = -Math.abs(b.vz) * .7; } if (b.z < ZF + .4) { b.z = ZF + .4; b.vz = Math.abs(b.vz) * .7; }
        b.m.position.set(b.x, b.y, b.z); b.m.rotation.x += b.vz * dt * 3; b.m.rotation.z -= b.vx * dt * 3;
      }
    },
  };
}
