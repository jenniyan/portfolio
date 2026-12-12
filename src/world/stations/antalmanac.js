// The AntAlmanac station: half finished, half under construction (I just joined the team).
//  - firstPR:      on the left wall, a framed card for my first merged PR (click it to open the PR)
//  - construction: the right half is a building site: bare drywall and studs, caution tape, scaffolding, cones,
//                  a sawhorse barricade, a WIP sandwich board, and a little anteater in a hard hat, all for the
//                  feature I'm building now
// Every function takes the station group S, o: { sx, nz, HW, accent, anims, exhibit, solid, player, here }, and its config.
import * as THREE from 'three';
import { box, canvasTex, mat, plaque } from '../../core/graphics.js';
import { tone } from '../../audio/tone.js';
import { toast } from '../../ui/ui.js';

const FONT = 'system-ui, sans-serif';
const plane = (w, h, tex, o = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, ...o }));
const cyl = (r0, r1, h, col, seg = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat(col)); return m; };

// striped textures: caution tape, and the barricade's orange and white
const tapeTex = () => canvasTex(512, 64, c => {
  c.fillStyle = '#ffd23d'; c.fillRect(0, 0, 512, 64);
  c.fillStyle = '#2b2118'; c.font = `900 38px ${FONT}`; c.textBaseline = 'middle';
  for (let x = 10; x < 512; x += 170) c.fillText('CAUTION', x, 34);
});
const stripeTex = (a, b, n = 8) => canvasTex(256, 64, c => {
  c.fillStyle = a; c.fillRect(0, 0, 256, 64); c.fillStyle = b;
  for (let i = -2; i < n + 2; i++) { c.beginPath(); c.moveTo(i * 32, 64); c.lineTo(i * 32 + 16, 64); c.lineTo(i * 32 + 48, 0); c.lineTo(i * 32 + 32, 0); c.fill(); }
});

// ======== my first PR (left wall, the finished half) ========
export function firstPR(S, o, pr) {
  const { HW, accent, exhibit } = o;
  const Z = -7.9;
  const G = new THREE.Group(); G.position.set(-(HW - .08), 0, Z); G.rotation.y = Math.PI / 2; S.add(G);   // faces +x, into the station
  // the framed PR card
  const CW = 900, CH = 600, ct = canvasTex(CW, CH, c => {
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, CW, CH);
    c.fillStyle = '#8250df'; c.beginPath(); c.roundRect(40, 40, 170, 54, 27); c.fill();
    c.fillStyle = '#fff'; c.font = `800 28px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⮑ Merged', 125, 68);
    c.textAlign = 'left'; c.fillStyle = '#6b6f7c'; c.font = `700 30px ${FONT}`; c.fillText(`#${pr.num} · ${pr.merged}`, 230, 68);
    c.fillStyle = '#2b2118'; c.font = `800 44px ui-monospace, Menlo, monospace`; c.fillText(pr.title, 40, 160);
    c.font = `600 30px ${FONT}`; c.fillStyle = '#4a4f5c';
    (pr.lines || []).forEach((l, i) => c.fillText(l, 40, 240 + i * 50));
    c.font = `800 34px ui-monospace, Menlo, monospace`; c.fillStyle = '#2da44e'; c.fillText(`+${pr.adds}`, 40, CH - 60);
    c.fillStyle = '#cf222e'; c.fillText(`−${pr.dels}`, 170, CH - 60);
    c.fillStyle = '#6b6f7c'; c.font = `600 26px ${FONT}`; c.textAlign = 'right'; c.fillText('my first PR, before I even joined', CW - 40, CH - 60);
  });
  const F = new THREE.Group(); F.position.set(0, 2.75, 0); G.add(F);
  box(F, 2.1, 1.45, .08, 0, 0, 0, 0x2b2118);
  const card = plane(1.95, 1.3, ct); card.position.z = .045; F.add(card);
  const ribbon = plaque('FIRST PR', .9, .22, { bg: accent, slab: 0x2b2118, d: .03, size: .6 }); ribbon.position.set(0, .86, .06); ribbon.rotation.z = .04; F.add(ribbon);
  F.userData.interact = { label: `Open PR #${pr.num} on GitHub`, fn: () => window.open(pr.url, '_blank', 'noopener') };

  exhibit(-(HW - 2.2), Z, 2.0, { sub: 'AntAlmanac · my first PR', title: 'My first PR', body: pr.body || '', hint: 'Click the card to open the PR' });
}

// ======== the construction half (right side of the station) ========
export function construction(S, o, wip) {
  const { HW, nz, anims, exhibit, solid, player, here } = o;
  const near = (x, z, r) => Math.hypot(player.pos.x - (o.sx + x), player.pos.z - z) < r;

  // ---- the main wall, right of the door: bare drywall with taped seams, then open studs with pink insulation
  const D0 = 2.5, D1 = 11.4, S1 = 14.7, WH = 5.3;
  box(S, D1 - D0, WH, .05, (D0 + D1) / 2, WH / 2, nz - .04, 0xeee6d6);
  for (let x = D0 + 2.2; x < D1 - .2; x += 2.2) box(S, .14, WH, .06, x, WH / 2, nz - .045, 0xf8f3ea);   // tape over the seams
  for (let k = 0; k < 14; k++) { const sx = D0 + .4 + (k * 1.37) % (D1 - D0 - .8), sy = .5 + (k * 2.31) % 4.4; const s = new THREE.Mesh(new THREE.CircleGeometry(.025, 8), new THREE.MeshBasicMaterial({ color: 0x9a9286 })); s.position.set(sx, sy, nz - .072); s.rotation.y = Math.PI; S.add(s); }   // screws
  box(S, S1 - D1, WH, .04, (D1 + S1) / 2, WH / 2, nz - .03, 0xffb3c7);    // fluffy pink insulation
  for (let x = D1; x <= S1 + .01; x += .55) box(S, .1, WH, .16, x, WH / 2, nz - .1, 0xd9b07a);   // studs
  for (const y of [.05, WH - .05]) box(S, S1 - D1 + .1, .1, .16, (D1 + S1) / 2, y, nz - .1, 0xd9b07a);   // top and bottom plates
  // caution tape, crossed over the open studs
  const tt = tapeTex(); tt.wrapS = THREE.RepeatWrapping; tt.repeat.x = 2;
  [[.32, 3.4], [-.32, 3.4], [0, 1.6]].forEach(([r, y]) => {
    const tp = plane(S1 - D1 + .8, .2, tt, { side: THREE.DoubleSide }); tp.position.set((D1 + S1) / 2, y, nz - .2); tp.rotation.set(0, Math.PI, r); S.add(tp);
  });
  // the big sign on the drywall
  const big = plaque(['UNDER CONSTRUCTION', `coming soon: the ${wip.feature}`], 4.6, 1.1, { bg: '#ffc83d', fg: '#2b2118', slab: 0x2b2118, d: .08, size: .46 });
  big.position.set((D0 + D1) / 2, 3.55, nz - .1); big.rotation.y = Math.PI; S.add(big);
  // a progress bar under it: how much of this station is built
  const PW = 900, PH = 140, pt = canvasTex(PW, PH, c => {
    const pct = wip.percent ?? 20;
    c.fillStyle = '#2b2118'; c.fillRect(0, 0, PW, PH);
    c.fillStyle = '#fff4dc'; c.font = `800 40px ${FONT}`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('STATION BUILT', 30, 44);
    c.textAlign = 'right'; c.fillStyle = '#ffc83d'; c.fillText(`${pct}%`, PW - 30, 44);
    c.fillStyle = '#4a3a2c'; c.beginPath(); c.roundRect(30, 82, PW - 60, 36, 18); c.fill();
    c.save(); c.beginPath(); c.roundRect(30, 82, (PW - 60) * pct / 100, 36, 18); c.clip();
    c.fillStyle = '#ffc83d'; c.fillRect(30, 82, PW - 60, 36); c.fillStyle = '#2b2118';
    for (let x = 0; x < PW; x += 36) { c.beginPath(); c.moveTo(x, 118); c.lineTo(x + 18, 118); c.lineTo(x + 36, 82); c.lineTo(x + 18, 82); c.fill(); }
    c.restore();
  });
  box(S, 3.0, .5, .05, (D0 + D1) / 2, 2.55, nz - .08, 0x2b2118);
  const pb = plane(2.9, .45, pt); pb.position.set((D0 + D1) / 2, 2.55, nz - .11); pb.rotation.y = Math.PI; S.add(pb);

  // ---- a ladder leaning on the drywall, with a paint tray at its foot
  const L = new THREE.Group(); L.position.set(D1 - 1.0, 0, nz - .55); L.rotation.x = -.18; S.add(L);
  for (const dx of [-.28, .28]) box(L, .07, 3.4, .07, dx, 1.7, 0, 0xc98f55);
  for (let y = .35; y < 3.3; y += .42) box(L, .56, .05, .05, 0, y, 0, 0xc98f55);
  box(S, .55, .06, .4, D1 - 1.9, .03, nz - .5, 0x8f96a3);
  const paint = box(S, .45, .02, .3, D1 - 1.9, .07, nz - .5, 0xff8fab);
  void paint;

  // ---- scaffolding against the right wall, with planks, a paint bucket and a toolbox up top
  const SC = new THREE.Group(); SC.position.set(HW - .75, 0, -4.4); S.add(SC);
  const pipe = 0x9aa3b5;
  for (const dx of [-.55, .55]) for (const dz of [-1.4, 1.4]) { const p = cyl(.04, .04, 3.6, pipe, 8); p.position.set(dx, 1.8, dz); SC.add(p); }
  for (const y of [1.7, 3.3]) {
    for (const dx of [-.55, .55]) { const p = cyl(.03, .03, 2.8, pipe, 8); p.rotation.x = Math.PI / 2; p.position.set(dx, y, 0); SC.add(p); }
    box(SC, 1.2, .07, 2.9, 0, y + .06, 0, 0xd9a066);   // plank
  }
  for (const dz of [-1.4, 1.4]) { const br = cyl(.025, .025, 1.9, pipe, 6); br.position.set(-.55, .85, dz); br.rotation.x = 0; br.rotation.z = .5; SC.add(br); }
  const bucket = cyl(.17, .14, .3, 0xffffff); bucket.position.set(0, 3.52, .7); bucket.userData.inkable = true; SC.add(bucket);
  const drip = cyl(.172, .172, .06, 0xff8fab); drip.position.set(0, 3.64, .7); SC.add(drip);
  box(SC, .5, .22, .26, .1, 3.48, -.6, 0xe04848); box(SC, .3, .05, .05, .1, 3.64, -.6, 0x2b2118);   // toolbox
  solid(HW - .75, -4.4, 1.3, 3.0);

  // ---- traffic cones, with blinking lights on two of them
  const blinkers = [];
  [[3.0, -2.9], [3.4, -7.2], [7.4, -7.8], [10.6, -6.6], [12.6, -7.6]].forEach(([x, z], k) => {
    const C = new THREE.Group(); C.position.set(x, 0, z); C.rotation.y = k; S.add(C);
    box(C, .5, .05, .5, 0, .025, 0, 0x2b2118);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.2, .6, 18), mat(0xff7a2f)); cone.position.y = .35; cone.userData.inkable = true; C.add(cone);
    const band = cyl(.125, .145, .1, 0xfffaf0, 18); band.position.y = .36; C.add(band);
    if (k % 2 === 0) { const b = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb020 })); b.position.y = .7; C.add(b); blinkers.push(b); }
    solid(x, z, .45, .45);
  });

  // ---- a sawhorse barricade across the far side, with a flashing lamp
  const B = new THREE.Group(); B.position.set(9.0, 0, -6.0); S.add(B);
  const bt = stripeTex('#ff7a2f', '#fffaf0'); bt.wrapS = THREE.RepeatWrapping; bt.repeat.x = 3;
  for (const y of [.95, .6]) { const bd = new THREE.Mesh(new THREE.BoxGeometry(2.4, .24, .06), [mat(0xffffff), mat(0xffffff), mat(0xffffff), mat(0xffffff), mat(0xffffff, { map: bt }), mat(0xffffff, { map: bt })]); bd.position.y = y; B.add(bd); }
  for (const dx of [-1.0, 1.0]) for (const s of [-1, 1]) { const leg = box(B, .07, 1.15, .07, dx, .55, s * .17, 0x2b2118); leg.rotation.x = -s * .25; }
  const blamp = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffb020 })); blamp.position.set(-1.0, 1.2, 0); B.add(blamp); blinkers.push(blamp);
  solid(9.0, -6.0, 2.4, .5);

  // ---- the WIP sandwich board, out where you step off the train (but off to the side)
  const A = new THREE.Group(); A.position.set(3.2, 0, -5.6); A.rotation.y = -.35; S.add(A);
  const AW = 512, AH = 640, at = canvasTex(AW, AH, c => {
    c.fillStyle = '#ffc83d'; c.beginPath(); c.roundRect(0, 0, AW, AH, 36); c.fill();
    c.strokeStyle = '#2b2118'; c.lineWidth = 14; c.beginPath(); c.roundRect(14, 14, AW - 28, AH - 28, 28); c.stroke();
    c.fillStyle = '#2b2118'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.save(); c.beginPath(); c.roundRect(70, 70, AW - 140, 90, 14); c.clip(); c.fillStyle = '#2b2118'; c.fillRect(70, 70, AW - 140, 90); c.fillStyle = '#ffc83d';
    for (let x = 30; x < AW; x += 64) { c.beginPath(); c.moveTo(x, 160); c.lineTo(x + 32, 160); c.lineTo(x + 72, 70); c.lineTo(x + 40, 70); c.fill(); } c.restore();
    c.font = `900 84px ${FONT}`; c.fillText('WORK IN', AW / 2, 260); c.fillText('PROGRESS', AW / 2, 350);
    c.font = `700 36px ${FONT}`; c.fillText(wip.feature, AW / 2, 450);
    c.font = `600 30px ${FONT}`; c.fillText('more of this station', AW / 2, 520); c.fillText('as I ship PRs', AW / 2, 560);
  });
  for (const s of [-1, 1]) {
    const P = new THREE.Group(); P.position.set(0, 1.27, 0); P.rotation.x = -s * .2; A.add(P);   // hinged at the top so it stands as an A
    box(P, .95, 1.25, .05, 0, -.62, s * .03, 0x2b2118);
    const f = plane(.88, 1.1, at); f.position.set(0, -.62, s * .058); if (s < 0) f.rotation.y = Math.PI; P.add(f);
  }
  solid(3.2, -5.6, 1.0, .7);
  let wob = 0;
  A.userData.interact = { label: 'Read the sign', fn: () => { wob = 1; tone(520, .08, .04); toast(`Still building the ${wip.feature}. More of this station appears with each PR I ship!`); } };

  // ---- a little anteater in a hard hat, hammering away by the scaffolding
  const T = new THREE.Group(); T.position.set(HW - 2.0, 0, -6.6); T.rotation.y = -Math.PI / 2 - .5; S.add(T);
  const fur = 0x9c8f86, dark = 0x4a3f3a;
  const body = new THREE.Mesh(new THREE.SphereGeometry(.34, 22, 16), mat(fur)); body.scale.set(.9, .85, 1.35); body.position.y = .52; T.add(body);
  const stripe = new THREE.Mesh(new THREE.SphereGeometry(.345, 22, 16, 0, Math.PI * 2, 0, .9), mat(dark)); stripe.scale.set(.9, .85, 1.35); stripe.rotation.x = -.5; stripe.position.y = .52; T.add(stripe);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.2, 18, 14), mat(fur)); head.position.set(0, .7, .45); T.add(head);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(.035, .1, .5, 14), mat(fur)); snout.rotation.x = Math.PI / 2 + .35; snout.position.set(0, .6, .78); T.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), mat(0x2b2118)); nose.position.set(0, .51, 1.02); T.add(nose);
  for (const sd of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), mat(0x1b1b1b)); eye.position.set(sd * .1, .78, .58); T.add(eye);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), mat(fur)); ear.scale.set(1, 1.2, .5); ear.position.set(sd * .13, .88, .38); T.add(ear);
    const blush = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff9fb5 })); blush.scale.set(1.3, .7, .5); blush.position.set(sd * .14, .68, .6); T.add(blush);
    for (const dz of [-.25, .25]) { const leg = cyl(.06, .05, .3, dark, 10); leg.position.set(sd * .18, .15, dz); T.add(leg); }
  }
  const tail = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), mat(dark)); tail.scale.set(.7, 1.4, .8); tail.position.set(0, .7, -.5); tail.rotation.x = -.6; T.add(tail);
  // the hard hat
  const hat = new THREE.Mesh(new THREE.SphereGeometry(.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffc83d)); hat.position.set(0, .86, .43); T.add(hat);
  const brim = cyl(.26, .26, .025, 0xffc83d, 20); brim.position.set(0, .86, .47); T.add(brim);
  // a hammer in one front paw
  const H = new THREE.Group(); H.position.set(.24, .45, .4); T.add(H);
  box(H, .04, .32, .04, 0, .16, 0, 0xc98f55); box(H, .16, .07, .07, 0, .32, 0, 0x8f96a3);
  solid(HW - 2.0, -6.6, .8, .8);
  let tap = 0, cheer = 0;
  T.userData.interact = { label: 'Say hi to the anteater', fn: () => { cheer = 1.2; tone(880, .07, .04); setTimeout(() => tone(1175, .09, .04), 90); toast(`The anteater waves its hammer. The ${wip.feature} is coming along!`); } };

  anims.push((dt, time) => {
    blinkers.forEach((b, k) => { b.visible = Math.sin(time * 5 + k * 1.3) > 0; });
    if (wob > 0) { wob -= dt * 1.5; A.rotation.z = Math.sin(time * 20) * .05 * Math.max(0, wob); } else A.rotation.z = 0;
    // hammering: swing down, tap, swing up (and hop when you say hi)
    const sw = (time * 2.2) % 1;
    H.rotation.x = sw < .5 ? -1.2 + sw * 2 * 1.6 : .4 - (sw - .5) * 2 * 1.6;
    if (sw < .5 !== (((time - dt) * 2.2) % 1) < .5 && sw >= .5) { tap++; if (here() && near(HW - 2.0, -6.6, 6)) tone(1400, .03, .015); }
    if (cheer > 0) { cheer -= dt; T.position.y = Math.abs(Math.sin(cheer * 10)) * .12; hat.rotation.z = Math.sin(cheer * 14) * .2; } else { T.position.y = 0; hat.rotation.z = 0; }
    head.rotation.y = Math.sin(time * .8) * .2;
  });
  exhibit(6.0, -4.9, 2.3, { sub: 'AntAlmanac · under construction', title: `Coming soon: the ${wip.feature}`, body: wip.body || '', hint: 'Say hi to the anteater · read the sign' });
}
