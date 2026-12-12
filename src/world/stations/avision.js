// The Avision station's hands-on pieces, each turned on from content.js:
//  - scraper:   a little robot rides a cable from the "global site" to the database, carrying product boxes,
//               and a printer prints the weekly sync report when it's done (the Cheerio + GitHub Actions + Resend job)
//  - catalog:   a warehouse rack of products and a search terminal that shows debouncing: it waits for you to stop
//               typing before sending one request (and counts the requests it saved)
//  - paperPile: a teetering stack of manual data entry; click it and 95% of it flutters away
//  - scanner:   a flatbed scanner on a stand that scans whatever you're holding into a product card
// Every function takes the station group S and o: { sx, nz, HW, accent, anims, exhibit, solid, player, here }.
import * as THREE from 'three';
import { box, label, canvasTex, mat, plaque } from '../../core/graphics.js';
import { tone } from '../../audio/tone.js';
import { flaps } from '../../audio/sfx.js';
import { heldItem } from '../../player/items.js';
import { toast } from '../../ui/ui.js';

const FONT = 'system-ui, sans-serif';
const rand = (a, b) => a + Math.random() * (b - a);
const plane = (w, h, tex, o = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, ...o }));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
// a strip that wraps around a barrel of radius r, centred on the side facing -x (where the room is)
const wrapBand = (r, arc, h, tex) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24, 1, true, Math.PI * 1.5 - arc / 2, arc), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  return m;
};

// ======== the scraping robot (right side wall) ========
// A round little robot rides a cable strung with fairy lights: it fetches a box from a spinning globe (the global site),
// carries it to a PostgreSQL barrel that gulps it down, and after three trips the printer prints the sync report.
// Between runs it dozes ("zzz"); click it (or the printer) to wake it up early.
export function scraper(S, o) {
  const { HW, accent, anims, exhibit, solid, here } = o;
  const K = 1.6, WX = HW - .95, CY = 4.35, Z0 = -3.55, Z1 = -8.0, CABLE = CY + .62 * K;
  const DBX = WX, DBZ = Z1, PX = HW - 1.0, PZ = -6.5;
  const faceRoom = g => { g.rotation.y = -Math.PI / 2; return g; };   // builds face +z; this turns them to face into the station (-x)

  // ---- the global site: a spinning globe on a wall bracket, where the cable starts
  const gtex = canvasTex(512, 256, c => {
    c.fillStyle = '#5fb4ff'; c.fillRect(0, 0, 512, 256);
    const r = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    c.fillStyle = '#7fd18b';
    for (let k = 0; k < 9; k++) { const x = r() * 512, y = 50 + r() * 156; for (let n = 0; n < 7; n++) { c.beginPath(); c.ellipse(x + (r() - .5) * 70, y + (r() - .5) * 40, 18 + r() * 26, 12 + r() * 18, r() * 3, 0, 7); c.fill(); } }
    c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 16); c.fillRect(0, 240, 512, 16);
  });
  const GX = HW - .7, GZ = Z0 + 1.25, GY = CY - .05, SHY = GY - .95;   // globe centre, and the shelf it stands on
  const globe = new THREE.Mesh(new THREE.SphereGeometry(.5, 32, 20), mat(0xffffff, { map: gtex })); globe.position.set(GX, GY, GZ); globe.rotation.z = .4; S.add(globe);
  const meridian = new THREE.Mesh(new THREE.TorusGeometry(.6, .035, 10, 40, Math.PI * 1.25), mat(0xffc857)); meridian.position.set(GX, GY, GZ); meridian.rotation.set(0, Math.PI / 2, -Math.PI * .62 + .4); S.add(meridian);   // the brass meridian
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .36, 10), mat(0xffc857)); stem.position.set(GX, SHY + .22, GZ); S.add(stem);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(.22, .28, .1, 24), mat(0xff8fab)); foot.position.set(GX, SHY + .09, GZ); foot.userData.inkable = true; S.add(foot);
  box(S, 1.0, .08, 1.0, HW - .5, SHY, GZ, 0xfdf6ec);                                     // the shelf
  for (const dz of [-.3, .3]) box(S, .5, .3, .06, HW - .25, SHY - .17, GZ + dz, 0xfdf6ec);    // its brackets
  const gl = faceRoom(plaque('GLOBAL SITE', 1.0, .26)); gl.position.set(HW - 1.04, SHY - .06, GZ); S.add(gl);

  // ---- the cable, with fairy lights hanging off it
  for (const z of [Z0 + .4, Z1 - .45]) {   // a round wall peg at each end
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1.0, 12), mat(0xfdf6ec)); peg.rotation.z = Math.PI / 2; peg.position.set(HW - .5, CABLE, z); S.add(peg);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), mat(0xff8fab)); cap.position.set(WX - .04, CABLE, z); S.add(cap);
  }
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, Z0 - Z1 + .85, 8), mat(0x2b2118)); cab.rotation.x = Math.PI / 2; cab.position.set(WX, CABLE, (Z0 + Z1) / 2); S.add(cab);
  const bulbs = [], BULB = [0xff8fab, 0xffc857, 0x7fd1c1, 0xb79cff, 0x9fe7ff];
  for (let z = Z0 + .1, k = 0; z > Z1 - .2; z -= .55, k++) {   // evenly spaced, each on a little socket
    const b = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 10), new THREE.MeshBasicMaterial({ color: BULB[k % BULB.length] })); b.scale.y = 1.3;
    b.position.set(WX, CABLE - .12, z); S.add(b); bulbs.push(b);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .06, 8), mat(0x2b2118)); sock.position.set(WX, CABLE - .045, z); S.add(sock);
  }

  // ---- the database: a PostgreSQL barrel with a face, and a lid that hops when a box goes in
  const DB = new THREE.Group(); DB.position.set(DBX, 0, DBZ); S.add(DB);
  const db = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, 1.3, 28), mat(0x336791)); db.position.y = .65; DB.add(db);
  for (const y of [.25, 1.05]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.635, .635, y < .5 ? .2 : .08, 28), mat(0xe8eef7)); r.position.y = y; DB.add(r); }
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(.64, .64, .1, 28), mat(0x274f73)); lid.position.y = 1.35; DB.add(lid);
  const dbFace = canvasTex(256, 160, () => {});
  const drawDb = gulp => {
    const c = dbFace.image.getContext('2d'); c.clearRect(0, 0, 256, 160); c.fillStyle = '#fff';
    for (const x of [86, 170]) { c.beginPath(); c.arc(x, 56, 18, 0, 7); c.fill(); }
    c.fillStyle = '#1b2550'; for (const x of [86, 170]) { c.beginPath(); c.arc(x + 3, 60, 9, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(255,143,171,.7)'; for (const x of [52, 204]) { c.beginPath(); c.ellipse(x, 92, 16, 9, 0, 0, 7); c.fill(); }
    c.fillStyle = '#1b2550'; c.beginPath(); gulp ? c.ellipse(128, 112, 22, 26, 0, 0, 7) : c.arc(128, 96, 20, .15, Math.PI - .15); gulp ? c.fill() : (c.lineWidth = 7, c.strokeStyle = '#1b2550', c.stroke());
    dbFace.needsUpdate = true;
  };
  drawDb(false);
  const dbf = wrapBand(.625, 1.4, .5, dbFace); dbf.position.y = .68; DB.add(dbf);
  const dlt = canvasTex(512, 80, c => {
    c.fillStyle = '#1d3a8f'; c.font = `800 52px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PostgreSQL', 256, 43);
  });
  const dl = wrapBand(.645, 1.5, .16, dlt); dl.position.y = .25; DB.add(dl);   // printed on the lower ring
  solid(DBX, DBZ, 1.35, 1.35);

  // ---- the robot: R rides the cable; B is the robot itself (built facing +z, turned to face the room)
  const R = new THREE.Group(); R.position.set(WX, CY, Z0); S.add(R);
  const B = faceRoom(new THREE.Group()); B.scale.setScalar(K); R.add(B);
  for (const x of [-.16, .16]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .07, 14), mat(0x2b2118)); w.rotation.x = Math.PI / 2; w.position.set(x, .58, 0); B.add(w); }
  box(B, .44, .06, .08, 0, .52, 0, 0x9aa3b5); box(B, .05, .2, .05, 0, .4, 0, 0x9aa3b5);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.3, 28, 20), mat(0xfdf6ec)); head.scale.set(1.15, .92, .85); head.position.y = .08; B.add(head);   // warm white to stand out on the blue wall; a flatter front so the face screen sits on it
  const belly = new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 14), mat(0xffd6e0)); belly.scale.set(1.1, .7, .6); belly.position.set(0, -.19, .13); B.add(belly);   // below the face
  for (const x of [-.35, .35]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .06, 14), mat(0xff8fab)); e.rotation.z = Math.PI / 2; e.position.set(x, .1, 0); B.add(e); }
  const ant = new THREE.Group(); ant.position.set(.12, .32, .08); B.add(ant);
  box(ant, .025, .16, .025, 0, .08, 0, 0x2b2118);
  const antBall = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff8fab })); antBall.position.y = .18; ant.add(antBall);
  const FW = 256, FH = 176, faceTex = canvasTex(FW, FH, () => {});
  let mood = '';
  const drawFace = m => {
    if (m === mood) return; mood = m;
    const c = faceTex.image.getContext('2d'); c.clearRect(0, 0, FW, FH);
    c.fillStyle = '#1b2550'; c.beginPath(); c.roundRect(4, 4, FW - 8, FH - 8, 40); c.fill();
    c.strokeStyle = c.fillStyle = '#8ff0ff'; c.lineWidth = 12; c.lineCap = 'round';
    const eye = x => {
      if (m === 'sleep' || m === 'blink') { c.beginPath(); c.moveTo(x - 20, 74); c.lineTo(x + 20, 74); c.stroke(); }
      else if (m === 'happy') { c.beginPath(); c.arc(x, 82, 20, Math.PI + .3, -.3); c.stroke(); }
      else if (m === 'wow') { c.beginPath(); c.arc(x, 72, 22, 0, 7); c.stroke(); }
      else { c.beginPath(); c.ellipse(x, 72, 15, 21, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 5, 64, 5, 0, 7); c.fill(); c.fillStyle = '#8ff0ff'; }
    };
    eye(82); eye(174);
    c.fillStyle = 'rgba(255,143,171,.75)'; for (const x of [46, 210]) { c.beginPath(); c.ellipse(x, 110, 18, 10, 0, 0, 7); c.fill(); }
    c.strokeStyle = '#8ff0ff'; c.lineWidth = 9;
    if (m === 'wow') { c.fillStyle = '#8ff0ff'; c.beginPath(); c.arc(128, 128, 12, 0, 7); c.fill(); }
    else if (m === 'sleep') { c.beginPath(); c.moveTo(114, 128); c.lineTo(142, 128); c.stroke(); }
    else { c.beginPath(); c.arc(128, 112, 22, .25, Math.PI - .25); c.stroke(); }
    faceTex.needsUpdate = true;
  };
  drawFace('sleep');
  const face = plane(.42, .29, faceTex, { transparent: true }); face.position.set(0, .1, .275); B.add(face);
  const arms = [-.22, .22].map(x => { const a = new THREE.Group(); a.position.set(x, -.05, .05); B.add(a); box(a, .07, .3, .07, 0, -.15, 0, 0xffc857); return a; });
  const cargo = new THREE.Group(); cargo.position.y = -.42; B.add(cargo); cargo.visible = false;
  const crate = (g, sz) => { box(g, sz, sz * .8, sz, 0, 0, 0, 0xd9a066); box(g, sz * 1.01, sz * .12, sz * .25, 0, sz * .4, 0, 0xf2d7a8); };
  crate(cargo, .36);
  const drop = new THREE.Group(); drop.scale.setScalar(K); S.add(drop); crate(drop, .36); drop.visible = false;
  // a speech bubble over its head
  const SAY = { grab: 'scraping…', go: 'got one!', done: 'all synced ✓', sleep: 'zzz' };
  const bubbles = Object.fromEntries(Object.entries(SAY).map(([k, t]) => {
    const b = label(t, t.length > 6 ? 1.05 : .5, .24, { bg: '#fff', fg: '#2b2118', size: .62 }); b.position.set(0, .82, .05); b.scale.setScalar(1 / K * 1.1); B.add(b); b.visible = false; return [k, b];
  }));
  const say = k => Object.entries(bubbles).forEach(([n, b]) => b.visible = n === k);
  say('sleep');

  // ---- the printer, and the receipt it prints
  const P = faceRoom(new THREE.Group()); P.position.set(PX, 0, PZ); S.add(P);
  box(P, .9, .8, .7, 0, .4, 0, 0xe3e6ec); box(P, .8, .2, .62, 0, .9, 0, 0xf4f5f8); box(P, .5, .03, .05, 0, .82, .35, 0x2b2118);
  const led = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5fd38d })); led.position.set(.34, .72, .36); P.add(led);
  solid(PX, PZ, .9, .8);
  // a little alarm clock on the printer: the sync runs every Monday morning
  const AC = new THREE.Group(); AC.position.set(-.26, 1.0, -.12); AC.rotation.y = .25; P.add(AC);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .13, 28), mat(0xff8fab)); body.rotation.x = Math.PI / 2; body.position.y = .24; body.userData.inkable = true; AC.add(body);
  const bez = new THREE.Mesh(new THREE.TorusGeometry(.19, .025, 8, 28), mat(0xffc857)); bez.position.set(0, .24, .066); AC.add(bez);
  const ctex = canvasTex(256, 256, c => {
    c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(128, 128, 128, 0, 7); c.fill();
    c.fillStyle = '#2b2118'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = i % 3 ? 8 : 13; c.beginPath(); c.arc(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100, r, 0, 7); c.fill(); }
    c.fillStyle = accent; c.beginPath(); c.roundRect(88, 160, 80, 38, 19); c.fill();
    c.fillStyle = '#fff'; c.font = `800 26px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MON', 128, 180);
  });
  const cf = new THREE.Mesh(new THREE.CircleGeometry(.17, 28), new THREE.MeshBasicMaterial({ map: ctex })); cf.position.set(0, .24, .067); AC.add(cf);
  const hand = (len, w) => { const h = new THREE.Group(); h.position.set(0, .24, .075); AC.add(h); const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, .01), mat(0x2b2118)); m.position.y = len / 2 - .015; h.add(m); return h; };
  const hrH = hand(.09, .022), minH = hand(.13, .016);
  const bells = [-1, 1].map(sd => {
    const g = new THREE.Group(); g.position.set(sd * .12, .42, -.01); g.rotation.z = -sd * .5; AC.add(g);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(.075, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffc857, { side: THREE.DoubleSide })); g.add(bl);
    return g;
  });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 8), mat(0xffc857)); knob.position.set(0, .45, 0); AC.add(knob);
  for (const sd of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), mat(0x2b2118)); f.position.set(sd * .11, .06, 0); AC.add(f); }
  let ring = 0, clockMin = 9 * 60;   // starts at 9:00 Monday
  const RW = 480, RH = 640;
  const rt = canvasTex(RW, RH, () => {});
  const receipt = plane(.42, .56, rt); receipt.material.side = THREE.DoubleSide; receipt.position.set(0, .84, .38); receipt.rotation.x = -.25; P.add(receipt); receipt.scale.y = .001;
  const printReceipt = () => {
    const c = rt.image.getContext('2d'), n = 150 + Math.floor(rand(0, 6)), up = Math.floor(rand(1, 7));
    c.fillStyle = '#fffdf7'; c.fillRect(0, 0, RW, RH); c.fillStyle = '#2b2118'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `800 40px ui-monospace, Menlo, monospace`; c.fillText('WEEKLY SYNC ✓', RW / 2, 60);
    c.font = `600 24px ui-monospace, Menlo, monospace`; c.fillText('Monday, 9:00 AM', RW / 2, 110);
    c.fillRect(30, 140, RW - 60, 3);
    const rows = [['products checked', n], ['updated', up], ['added', Math.floor(rand(0, 3))], ['errors', 0]];
    c.textAlign = 'left'; c.font = `600 28px ui-monospace, Menlo, monospace`;
    rows.forEach(([k, v], i) => { c.fillText(k, 40, 200 + i * 56); c.textAlign = 'right'; c.fillText(String(v), RW - 40, 200 + i * 56); c.textAlign = 'left'; });
    c.fillRect(30, 420, RW - 60, 3);
    c.textAlign = 'center'; c.font = `600 24px ui-monospace, Menlo, monospace`; c.fillText('emailed to the team', RW / 2, 470); c.fillText('with Resend', RW / 2, 510);
    c.font = `700 22px ui-monospace, Menlo, monospace`; c.fillText('no copy-pasting required', RW / 2, 580);
    rt.needsUpdate = true;
  };

  // ---- the run: TRIPS boxes from the globe to the database, then the receipt
  const TRIPS = 3;
  let state = 'idle', t = 0, trip = 0, idle = 6, pr = 1, blink = 2, gulp = 0, lidV = 0, doneT = 0, spin = .15;
  const run = () => { if (state !== 'idle') return; state = 'grab'; t = 0; trip = 0; pr = 1; receipt.scale.y = .001; tone(880, .08, .04); setTimeout(() => tone(1175, .1, .04), 90); };
  const it = { get label() { return state === 'idle' ? 'Wake the robot up' : 'The robot is busy syncing'; }, fn: run };
  for (const g of [R, P]) g.userData.interact = it;   // the robot and its printer start a run (the database is just scenery)
  anims.push((dt, time) => {
    t += dt;
    globe.rotation.y += dt * spin; spin += ((state === 'grab' ? 2.5 : .15) - spin) * Math.min(1, dt * 2);
    bulbs.forEach((b, k) => { b.visible = Math.sin(time * 2 + k * 1.7) > -.8; });   // a gentle twinkle
    ant.rotation.z = Math.sin(time * (state === 'idle' ? 1.5 : 6)) * .25;
    clockMin += dt * (state === 'idle' ? 1 : 40);
    minH.rotation.z = -(clockMin % 60) / 60 * Math.PI * 2; hrH.rotation.z = -(clockMin % 720) / 720 * Math.PI * 2;
    if (ring > 0) { ring -= dt; const w = Math.sin(time * 60) * .25 * Math.min(1, ring); bells.forEach((b, k) => b.rotation.z = (k ? -.5 : .5) + w); AC.position.x = -.26 + Math.sin(time * 70) * .008 * Math.min(1, ring); }
    if (pr < 1) { pr = Math.min(1, pr + dt / 2.2); receipt.scale.y = Math.max(.001, pr); receipt.position.y = .84 + .28 * pr; led.visible = Math.sin(time * 20) > 0; } else led.visible = true;
    if (drop.visible) {
      drop.position.y -= dt * 4.5; drop.rotation.y += dt * 3;
      if (drop.position.y < 1.5) { drop.visible = false; gulp = .5; lidV = 2.2; drawDb(true); if (here()) { tone(330, .1, .05); setTimeout(() => tone(250, .15, .05), 90); } }
    }
    if (gulp > 0 && (gulp -= dt) <= 0) drawDb(false);
    lidV -= dt * 12; lid.position.y = Math.max(1.35, lid.position.y + lidV * dt); if (lid.position.y <= 1.35) lidV = Math.max(lidV, 0);
    // face: asleep when idle (with the odd snore wobble), blinking otherwise, delighted while carrying
    if (state === 'idle') { B.rotation.z = Math.sin(time * 1.3) * .03; if (doneT > 0 && (doneT -= dt) <= 0) say('sleep'); drawFace(doneT > 0 ? 'happy' : 'sleep'); }
    else if (state === 'go') drawFace('happy');
    else if (state === 'grab' && t < .3) drawFace('wow');
    else { blink -= dt; drawFace(blink < .12 ? 'blink' : 'open'); if (blink < 0) blink = 2 + Math.random() * 2; }
    if (state === 'idle') { if (here() && (idle -= dt) < 0) { idle = 30; run(); } return; }
    if (state === 'grab') { say('grab'); arms.forEach((a, k) => a.rotation.x = -Math.sin(Math.min(1, t / .8) * Math.PI) * .9);
      if (t > .8) { cargo.visible = true; state = 'go'; t = 0; if (here()) tone(660, .06, .03); } }
    else if (state === 'go') {
      say('go'); const k = Math.min(1, t / 2.6); R.position.z = lerp(Z0, Z1, smooth(k)); B.rotation.z = Math.sin(t * 8) * .06; R.position.y = CY - Math.sin(k * Math.PI) * .12;
      if (k >= 1) { cargo.visible = false; drop.visible = true; drop.position.set(R.position.x, CY - .42 * K, R.position.z); state = 'back'; t = 0; }
    } else if (state === 'back') {
      say(null); const k = Math.min(1, t / 1.7); R.position.z = lerp(Z1, Z0, smooth(k)); B.rotation.z = Math.sin(t * 8) * .04; R.position.y = CY - Math.sin(k * Math.PI) * .12;
      if (k >= 1) { trip++; state = trip < TRIPS ? 'grab' : 'print'; t = 0; }
    } else if (state === 'print') { printReceipt(); pr = 0; ring = 1.4; clockMin = 9 * 60; if (here()) [0, 120, 240].forEach(d => setTimeout(() => tone(1568, .06, .03), d)); if (here()) flaps(.05, 8); state = 'idle'; idle = 30; doneT = 4; say('done'); }
  });
  exhibit(HW - 2.6, -5.6, 2.4, { sub: 'Avision scraper', title: 'The weekly product sync', body: "A Cheerio scraper copies product data from Avision's global site into PostgreSQL every week through GitHub Actions, then emails a report with Resend. It cut about 95% of the manual data entry.", hint: 'Click the robot to wake it up' });
}

// ======== the catalog shelf and its search terminal (left side wall) ========
const TYPE_COL = { Scanner: 0x5f97f0, Printer: 0xf2b84b, MFP: 0x7fd1c1 };
export function catalog(S, o, items) {
  const { HW, accent, anims, exhibit, solid, here } = o;
  const RX = -(HW - .5), Z0 = -3.6, LEN = 5.2, PER = 5;
  const RK = new THREE.Group(); RK.position.set(RX, 0, Z0 - LEN / 2); RK.rotation.y = Math.PI / 2; S.add(RK);   // faces +x, into the station
  for (const y of [.08, 1.0, 1.92, 2.84]) box(RK, LEN, .07, .75, 0, y, 0, 0x8c8478);
  for (const x of [-LEN / 2, LEN / 2]) box(RK, .08, 2.9, .75, x, 1.45, 0, 0x6b665e);
  solid(RX, Z0 - LEN / 2, .85, LEN + .2);
  const sign = label('THE CATALOG', 2.2, .38, { bg: '#1d3a8f', fg: '#fff', size: .6 }); sign.position.set(0, 3.25, .1); RK.add(sign);
  const boxes = items.slice(0, PER * 3).map((p, i) => {
    const row = Math.floor(i / PER), col = i % PER, x = -LEN / 2 + LEN / PER * (col + .5), y = .44 + row * .92;
    const B = new THREE.Group(); B.position.set(x, y, 0); RK.add(B);
    const m = box(B, .82, .64, .6, 0, 0, 0, 0xd9b48a);
    const lt = canvasTex(256, 160, c => {
      c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 256, 160);
      c.fillStyle = '#' + TYPE_COL[p.type].toString(16).padStart(6, '0'); c.fillRect(0, 0, 256, 40);
      c.fillStyle = '#2b2118'; c.font = `800 24px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.type.toUpperCase(), 128, 21);
      c.font = `800 46px ${FONT}`; c.fillText(p.sku, 128, 100);
    });
    const lab = plane(.6, .375, lt); lab.position.z = .305; B.add(lab);
    return { p, B, m, base: m.material.color.clone(), on: 1, out: 0 };
  });
  // the terminal: a little standing screen at the platform end, with three filter buttons
  const T = new THREE.Group(); T.position.set(-(HW - 1.9), 0, -9.15); T.rotation.y = Math.PI / 2 - .55; S.add(T);
  box(T, .14, 1.0, .14, 0, .5, 0, 0x2b2118); box(T, .7, .05, .5, 0, .03, 0, 0x2b2118);
  box(T, 1.08, .84, .1, 0, 1.45, 0, 0x1c1c22);
  solid(-(HW - 1.9), -9.15, .8, .8);
  const SW = 800, SH = 600, st = canvasTex(SW, SH, () => {});
  const scr = plane(1.0, .75, st); scr.position.set(0, 1.47, .06); T.add(scr);
  let filter = null, query = '', target = '', keys = 0, reqs = 0, wait = 0, typeT = 0, shown = items.length, qi = 0, autoT = 3, dirty = true;
  const QUERIES = ['AV', 'AD2', 'AM', 'FB'];
  const buttons = ['Scanner', 'Printer', 'MFP'].map((ty, i) => {
    const b = box(T, .26, .12, .1, -.33 + i * .33, .9, .12, TYPE_COL[ty]);
    b.userData.interact = { get label() { return filter === ty ? `Clear the ${ty} filter` : `Show only ${ty}s`; }, fn: () => { filter = filter === ty ? null : ty; query = target = ''; wait = 0; autoT = 8; reqs++; apply(); tone(520 + i * 80, .08, .05); } };
    return b;
  });
  const apply = () => {
    shown = 0;
    for (const b of boxes) { const hit = b.p.sku.toLowerCase().includes(query.toLowerCase()) && (!filter || b.p.type === filter); b.target = hit ? 1 : 0; shown += hit; }
    dirty = true;
  };
  const next = () => { target = QUERIES[qi++ % QUERIES.length]; query = ''; keys = 0; reqs = 0; typeT = 0; apply(); };
  T.userData.interact = { label: 'Type a search', fn: () => { autoT = 12; next(); } };
  const draw = () => {
    const c = st.image.getContext('2d');
    c.fillStyle = '#f4f6fb'; c.fillRect(0, 0, SW, SH); c.textBaseline = 'middle'; c.textAlign = 'left';
    c.fillStyle = '#1d3a8f'; c.font = `800 40px ${FONT}`; c.fillText('Product search', 36, 52);
    c.fillStyle = '#fff'; c.strokeStyle = accent; c.lineWidth = 4; c.beginPath(); c.roundRect(36, 96, SW - 72, 80, 16); c.fill(); c.stroke();
    c.fillStyle = '#2b2118'; c.font = `700 44px ${FONT}`; c.fillText(` ${query}${Math.floor(performance.now() / 450) % 2 ? '|' : ''}`, 56, 138);
    // the debounce timer: it restarts on every keystroke, and only a full bar sends a request
    c.fillStyle = '#6b5a4a'; c.font = `600 26px ${FONT}`; c.fillText(wait > 0 ? 'waiting for you to stop typing…' : 'request sent ✓', 36, 216);
    c.fillStyle = '#dfe5f2'; c.beginPath(); c.roundRect(36, 238, SW - 72, 16, 8); c.fill();
    c.fillStyle = accent; c.beginPath(); c.roundRect(36, 238, (SW - 72) * (wait > 0 ? 1 - wait / .3 : 1), 16, 8); c.fill();
    c.fillStyle = '#2b2118'; c.font = `800 34px ${FONT}`; c.fillText(`${shown} product${shown === 1 ? '' : 's'}${filter ? ` (${filter}s)` : ''}`, 36, 304);
    // the point of it: keystrokes vs requests
    [['keystrokes', keys, '#6b5a4a'], ['requests sent', reqs, accent]].forEach(([k, v, col], i) => {
      const x = 36 + i * 370; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, 350, 350, 140, 18); c.fill();
      c.fillStyle = col; c.font = `800 72px ${FONT}`; c.fillText(String(v), x + 24, 410); c.fillStyle = '#6b5a4a'; c.font = `600 26px ${FONT}`; c.fillText(k, x + 24, 465);
    });
    c.fillStyle = '#6b5a4a'; c.font = `600 24px ${FONT}`; c.fillText('debounced search: one request when you pause, not one per key', 36, 540);
    st.needsUpdate = true;
  };
  apply(); draw();
  let acc = 0;
  anims.push(dt => {
    // ghost typing: a key every so often; each key restarts the 300 ms wait
    if (query.length < target.length && (typeT += dt) > .22) { typeT = 0; query += target[query.length]; keys++; wait = .3; dirty = true; if (here()) tone(1200, .03, .02); }
    if (wait > 0) { wait -= dt; dirty = true; if (wait <= 0) { wait = 0; reqs++; apply(); if (here()) tone(780, .08, .04); } }
    if (here() && query === target && wait <= 0 && (autoT -= dt) < 0) { autoT = 7; next(); }
    for (const b of boxes) {
      const tg = b.target ?? 1; if (Math.abs(b.on - tg) < .001) continue;
      b.on += (tg - b.on) * Math.min(1, dt * 8); b.m.material.color.copy(b.base).multiplyScalar(.35 + .65 * b.on);
      b.B.position.z = (filter || query) ? .14 * b.on : 0;
    }
    if (dirty && (acc += dt) > 1 / 20) { acc = 0; dirty = false; draw(); }
  });
  exhibit(-(HW - 2.6), -5.0, 2.4, { sub: 'Avision catalog', title: 'Debounced search', body: "The new catalog's search waits until you stop typing before it asks the server, so a six-letter search sends one request instead of six. Try the filter buttons too.", hint: 'Click the terminal to type a search' });
}

// ======== the paper pile (right side wall, under the scraper's cable: the work the robot took over) ========
export function paperPile(S, o) {
  const { HW, anims, exhibit, solid, here } = o;
  const X = HW - .6, Z = -4.4, TOP = .78, N = 44, KEEP = 2;
  const D = new THREE.Group(); D.position.set(X, 0, Z); D.rotation.y = -Math.PI / 2; S.add(D);   // its front faces into the station
  box(D, 2.0, .07, .85, 0, TOP - .035, 0, 0xc98f55);
  for (const lx of [-.9, .9]) box(D, .07, TOP - .07, .75, lx, (TOP - .07) / 2, 0, 0x8a5a32);
  solid(X, Z, .9, 2.0);
  const pm = mat(0xfffdf7), sheets = [];
  for (let i = 0; i < N; i++) {
    const s = box(D, .62, .03, .82, -.42 + rand(-.04, .04), TOP + .02 + i * .034, rand(-.03, .03), 0, { material: pm });
    s.rotation.y = rand(-.12, .12); s.rotation.z = rand(-.03, .03);
    sheets.push({ s, home: s.position.clone(), rot: s.rotation.clone(), v: null });
  }
  for (let i = 0; i < KEEP; i++) box(D, .62, .03, .82, .5, TOP + .02 + i * .034, 0, 0, { material: pm });
  // signs on the wall behind it (the wall is .54 behind the desk's middle)
  const big = plaque(['MANUAL DATA ENTRY', 'now the robot’s job ↑'], 1.6, .5, { bg: '#fdf6ec', fg: '#1d3a8f', slab: 0xfdf6ec, size: .48 }); big.position.set(-.3, 2.75, -.54); D.add(big);
  // a toothpick flag stuck in what's left
  const pick = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .42, 6), mat(0xc98f55)); pick.position.set(.62, TOP + .27, .1); D.add(pick);
  const flag = plaque('5%', .26, .17, { bg: '#ff8fab', fg: '#fff', slab: 0xff8fab, d: .02, size: .7 }); flag.position.set(.76, TOP + .4, .1); D.add(flag);
  let gone = false, back = 0;
  D.userData.interact = { get label() { return gone ? 'Just the 5% left' : 'Automate it away'; }, fn: () => {
    if (gone) return; gone = true; back = 9; if (here()) flaps(.06, 10);
    // flung out into the station
    sheets.forEach(sh => { sh.v = new THREE.Vector3(rand(-1.2, 1.2), rand(1.5, 3.2), rand(.6, 2.2)); sh.spin = new THREE.Vector3(rand(-4, 4), rand(-3, 3), rand(-4, 4)); sh.life = 0; });
  } };
  anims.push(dt => {
    if (!gone) return;
    let flying = false;
    for (const sh of sheets) {
      if (!sh.v) continue;
      sh.life += dt; flying = true;
      // flutter: rise, drift, and fade out of the station
      sh.v.y -= dt * 1.4; sh.v.multiplyScalar(1 - dt * .6);
      sh.s.position.addScaledVector(sh.v, dt); sh.s.position.x += Math.sin(sh.life * 5 + sh.home.y * 9) * dt * .6;
      sh.s.rotation.x += sh.spin.x * dt; sh.s.rotation.y += sh.spin.y * dt; sh.s.rotation.z += sh.spin.z * dt;
      if (sh.life > 2.6) { sh.s.visible = false; sh.v = null; }
    }
    if (!flying && (back -= dt) < 0) {   // the pile quietly builds back up (someone's always got more paperwork)
      gone = false;
      sheets.forEach((sh, i) => { sh.s.position.copy(sh.home); sh.s.rotation.copy(sh.rot); setTimeout(() => { sh.s.visible = true; }, i * 40); });
    }
  });
  exhibit(X - 1.9, Z + .3, 1.5, { sub: 'Avision data entry', title: 'About 95% of it, gone', body: 'Before the scraper, product details were typed in by hand. Now the robot above does it every week, and people only fix the odd one.', hint: 'Click the pile to automate it away' });
}

// ======== the scanner on a stand (main wall, far left, beside the catalog) ========
export function scanner(S, o) {
  const { nz, HW, accent, anims, exhibit, solid } = o;
  const X = -(HW - 1.9), Z = nz - .75;
  const SC = new THREE.Group(); SC.position.set(X, 0, Z); SC.rotation.y = Math.PI + .35; S.add(SC);
  box(SC, .7, .95, .6, 0, .475, 0, 0x2b2118);
  box(SC, 1.05, .16, .75, 0, 1.03, 0, 0xe8eaef);                                   // the flatbed
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(.86, .56), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: .7 }));
  glass.rotation.x = -Math.PI / 2; glass.position.set(0, 1.115, .02); SC.add(glass);
  const lid = new THREE.Group(); lid.position.set(0, 1.12, -.37); lid.rotation.x = -1.1; SC.add(lid);
  box(lid, 1.05, .06, .75, 0, .03, .37, 0xd8dbe2);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(.86, .02, .05), new THREE.MeshBasicMaterial({ color: 0xbff4ff })); bar.position.set(0, 1.12, -.25); bar.visible = false; SC.add(bar);
  const brand = label('AVISION', .5, .12, { bg: null, fg: '#1d3a8f', size: .8 }); brand.position.set(0, 1.03, .38); SC.add(brand);
  solid(X, Z, 1.1, 1.0);
  // the product card it hands you
  const CW = 512, CH = 640, ct = canvasTex(CW, CH, () => {});
  const card = plane(.5, .62, ct, { transparent: true }); card.material.side = THREE.DoubleSide; card.position.set(0, 1.4, -.2); card.visible = false; SC.add(card);
  const makeCard = def => {
    const c = ct.image.getContext('2d'), sku = 'AV-' + Math.floor(rand(100, 999)) + (Math.random() < .5 ? 'U' : '');
    c.clearRect(0, 0, CW, CH); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(0, 0, CW, CH, 30); c.fill();
    c.fillStyle = '#1d3a8f'; c.beginPath(); c.roundRect(0, 0, CW, 90, [30, 30, 0, 0]); c.fill();
    c.fillStyle = '#fff'; c.font = `800 36px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NEW PRODUCT', CW / 2, 47);
    const col = typeof def.color === 'number' ? '#' + def.color.toString(16).padStart(6, '0') : '#ffc857';
    c.fillStyle = col; c.beginPath(); c.arc(CW / 2, 220, 90, 0, 7); c.fill();
    c.fillStyle = '#2b2118'; c.font = `900 72px ${FONT}`; c.fillText((def.name || '?').split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join(''), CW / 2, 226);
    c.fillStyle = '#2b2118'; c.font = `800 44px ${FONT}`; c.fillText(def.name, CW / 2, 360);
    c.fillStyle = accent; c.font = `700 32px ${FONT}`; c.fillText(sku, CW / 2, 412);
    c.fillStyle = '#6b5a4a'; c.font = `600 26px ${FONT}`;
    ['scanned at 600 dpi', `type: ${['Scanner', 'Printer', 'MFP', 'Snack'][Math.floor(rand(0, 4))]}`, 'in stock ✓'].forEach((t, i) => c.fillText(t, CW / 2, 480 + i * 44));
    ct.needsUpdate = true; return sku;
  };
  let t = -1, cardT = 0;
  SC.userData.interact = {
    get label() { const h = heldItem(); return h ? `Scan the ${h.def.name}` : 'Scan something (hold an item first)'; },
    fn: () => {
      const h = heldItem();
      if (!h) { toast('Pick something up first, then scan it!'); return; }
      if (t >= 0) return;
      t = 0; bar.visible = true; card.visible = false; tone(440, .9, .03);
      const sku = makeCard(h.def);
      setTimeout(() => { card.visible = true; cardT = 6; tone(880, .12, .05); toast(`${h.def.name} added to the catalog as ${sku}`); }, 1300);
    },
  };
  anims.push(dt => {
    if (t >= 0) { t += dt; lid.rotation.x = -1.1 + Math.min(1, t * 3) * .9 * (t < 1.2 ? 1 : Math.max(0, 1 - (t - 1.2) * 3)); bar.position.z = -.25 + ((t * 1.6) % 1) * .5; if (t > 1.4) { t = -1; bar.visible = false; lid.rotation.x = -1.1; } }
    if (cardT > 0) { cardT -= dt; card.position.y = 1.4 + Math.min(1, (6 - cardT) * 2) * .45 + Math.sin(cardT * 2) * .03; card.rotation.y = Math.sin(cardT) * .3; if (cardT <= 0) card.visible = false; }
  });
  exhibit(X + .6, nz - 2.2, 1.8, { sub: 'Avision scanner', title: 'Scan anything', body: 'Avision makes scanners, so here is one. Hold any item and scan it to add it to the catalog.', hint: 'Hold an item, then click the scanner' });
}
