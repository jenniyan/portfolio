// The Archwest Capital station's hands-on pieces, each turned on from content.js:
//  - picklistMachine: (left wall) Retool, the API and SSMS each with their own messy dropdown; flip the switch and one
//                     reference table feeds all three through foreign keys
//  - reportMailer:    (right wall) a spreadsheet builds itself, 29 columns wide, then folds into an envelope and flies
//                     into a mailbox (the Retool Workflow + SQL Server + Azure Logic Apps report)
// Everything is a made-up stand-in: no real Archwest data, screens or code.
// Every function takes the station group S and o: { sx, nz, HW, accent, anims, exhibit, solid, player, here }.
import * as THREE from 'three';
import { box, canvasTex, mat, plaque } from '../../core/graphics.js';
import { tone } from '../../audio/tone.js';
import { toast } from '../../ui/ui.js';

const FONT = 'system-ui, sans-serif';
const plane = (w, h, tex, o = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, ...o }));
const cyl = (r0, r1, h, col, seg = 16) => new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat(col));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const clamp01 = t => Math.max(0, Math.min(1, t));

// ======== the picklist dropdowns (left wall) ========
// Before: Retool, the API and SSMS each kept their own list, so one value was spelled several ways.
// After: one reference table, wired to all three with foreign keys, so every dropdown offers the same clean options.
const MESSY = {
  Retool: [['Multifamily', 0], ['multi-family', 0], ['Single Family', 1], ['SFR', 1], ['Mixed-Use', 2]],
  API: [['MULTIFAMILY', 0], ['MF', 0], ['single family', 1], ['Mixed Use', 2], ['Retail ', 3]],
  SSMS: [['Multi Family', 0], ['multifam', 0], ['Single-Fam', 1], ['mixed use', 2], ['RETAIL', 3]],
};
const CLEAN = ['Multifamily', 'Single Family', 'Mixed Use', 'Retail', 'Industrial'];
const SAME = ['#ffd6e0', '#fff1c9', '#e3e0ff', '#d8f5e6'];   // highlight colour per real value, so you can see the duplicates
export function picklistMachine(S, o) {
  const { HW, accent, anims, exhibit, here } = o;
  const Z = -5.83, W = 5.6, H = 3.5, Y = 3.3;
  const G = new THREE.Group(); G.position.set(-(HW - .08), 0, Z); G.rotation.y = Math.PI / 2; S.add(G);   // faces +x, into the station
  box(G, W + .18, H + .18, .1, 0, Y, 0, 0x1c1c22);
  const CW = 1600, CH = 1000, tex = canvasTex(CW, CH, () => {});
  const scr = plane(W, H, tex); scr.position.set(0, Y, .056); G.add(scr);

  // the chunky toggle switch underneath
  const T = new THREE.Group(); T.position.set(0, .82, .3); G.add(T);
  box(T, 1.3, .32, .5, 0, 0, 0, 0xfdf6ec);
  const slot = box(T, .7, .06, .14, 0, .17, 0, 0x2b2118); void slot;
  const lever = new THREE.Group(); lever.position.set(0, .17, 0); T.add(lever);
  const stick = cyl(.035, .035, .45, 0x8f96a3, 10); stick.position.y = .22; lever.add(stick);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 12), mat(new THREE.Color(accent))); knob.position.y = .46; knob.userData.inkable = true; lever.add(knob);
  const lab = (t, x, bg) => { const p = plaque(t, .62, .16, { bg, fg: '#fff', slab: 0x2b2118, d: .02, size: .55 }); p.position.set(x, -.02, .27); T.add(p); };
  lab('BEFORE', -.36, '#e04848'); lab('AFTER', .36, '#3aa864');

  let target = 0, mix = 0, dirty = true, acc = 0, auto = 4;
  const rr = (c, x, y, w, h, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const draw = () => {
    const c = tex.image.getContext('2d'), a = clamp01(mix * 2 - 1), b = clamp01(1 - mix * 2);   // a: the clean world fading in, b: the messy one fading out
    c.fillStyle = '#f4f1ec'; c.fillRect(0, 0, CW, CH);
    c.textBaseline = 'middle'; c.textAlign = 'left';
    // header
    c.fillStyle = '#2b2118'; c.font = `800 46px ${FONT}`; c.fillText('The “property type” dropdown', 50, 58);
    const after = target === 1;
    rr(c, CW - 560, 30, 510, 56, 28, after ? '#3aa864' : '#e04848');
    c.fillStyle = '#fff'; c.font = `800 26px ${FONT}`; c.textAlign = 'center'; c.fillText(after ? 'AFTER: one source of truth' : 'BEFORE: every tool had its own list', CW - 305, 59); c.textAlign = 'left';
    // the reference table (after) or a shrug (before), up top in the middle
    const tx = CW / 2 - 300, ty = 120, tw = 600, th = 230;
    c.globalAlpha = b; c.strokeStyle = '#c9c2b8'; c.setLineDash([12, 10]); c.lineWidth = 4; c.strokeRect(tx, ty, tw, th); c.setLineDash([]);
    c.fillStyle = '#9a9286'; c.font = `700 30px ${FONT}`; c.textAlign = 'center'; c.fillText('no shared list', CW / 2, ty + th / 2); c.textAlign = 'left';
    c.globalAlpha = a;
    rr(c, tx, ty, tw, th, 18, '#ffffff'); rr(c, tx, ty, tw, 52, 18, accent); c.fillStyle = accent; c.fillRect(tx, ty + 30, tw, 22);
    c.fillStyle = '#fff'; c.font = `800 26px ui-monospace, Menlo, monospace`; c.fillText('property_types', tx + 20, ty + 27);
    c.font = `600 22px ui-monospace, Menlo, monospace`; c.fillStyle = '#2b2118';
    CLEAN.forEach((v, i) => { const col = i < 3 ? 0 : 1, row = i % 3; c.fillStyle = '#8a8378'; c.fillText(String(i + 1), tx + 26 + col * 300, ty + 86 + row * 46); c.fillStyle = '#2b2118'; c.fillText(v, tx + 60 + col * 300, ty + 86 + row * 46); });
    c.globalAlpha = 1;
    // the three tools, each with its dropdown open
    const names = ['Retool', 'API', 'SSMS'], ww = 460, wy = 430, wh = 530, gap = (CW - 3 * ww) / 4;
    names.forEach((n, k) => {
      const wx = gap + k * (ww + gap);
      // the foreign-key arrow from the table down to this tool
      const grow = clamp01((mix - .45) / .55);
      if (grow > 0) {
        const x0 = tx + tw / 2 + (k - 1) * 160, y0 = ty + th, x1 = wx + ww / 2, y1 = wy - 6;
        c.strokeStyle = accent; c.lineWidth = 6; c.beginPath(); c.moveTo(x0, y0);
        const xm = lerp(x0, x1, grow), ym = lerp(y0, y1, grow); c.bezierCurveTo(x0, y0 + 40, xm, ym - 40, xm, ym); c.stroke();
        if (grow > .95) { c.fillStyle = accent; c.beginPath(); c.moveTo(x1 - 14, y1 - 18); c.lineTo(x1 + 14, y1 - 18); c.lineTo(x1, y1); c.fill(); c.font = `800 20px ${FONT}`; c.fillText('FK', (x0 + x1) / 2 + 12, (y0 + y1) / 2); }
      }
      // the window
      rr(c, wx, wy, ww, wh, 20, '#ffffff');
      rr(c, wx, wy, ww, 54, 20, '#2b2f3a'); c.fillStyle = '#2b2f3a'; c.fillRect(wx, wy + 30, ww, 24);
      ['#ff6b6b', '#ffc857', '#5fd38d'].forEach((d, i) => { c.fillStyle = d; c.beginPath(); c.arc(wx + 26 + i * 24, wy + 27, 7, 0, 7); c.fill(); });
      c.fillStyle = '#fff'; c.font = `800 26px ${FONT}`; c.fillText(n, wx + 110, wy + 28);
      // the dropdown field and its open list
      const fx = wx + 24, fy = wy + 76, fw = ww - 48;
      c.strokeStyle = '#c9ced8'; c.lineWidth = 3; c.beginPath(); c.roundRect(fx, fy, fw, 56, 10); c.stroke();
      c.fillStyle = '#6b6f7c'; c.font = `600 24px ${FONT}`; c.fillText('Property type', fx + 16, fy + 29); c.textAlign = 'right'; c.fillText('▾', fx + fw - 16, fy + 29); c.textAlign = 'left';
      rr(c, fx, fy + 66, fw, 5 * 64 + 12, 12, '#fbfbfd');
      for (let i = 0; i < 5; i++) {
        const ry = fy + 74 + i * 64;
        if (b > 0) {   // the messy options, highlighted by what they really mean
          const [txt, same] = MESSY[n][i];
          c.globalAlpha = b; rr(c, fx + 8, ry, fw - 16, 56, 10, SAME[same]);
          c.fillStyle = '#2b2118'; c.font = `600 26px ${FONT}`; c.fillText(`“${txt}”`, fx + 24, ry + 29);
        }
        if (a > 0) {   // the clean ones, identical in every tool
          c.globalAlpha = a; rr(c, fx + 8, ry, fw - 16, 56, 10, i === 0 ? '#e6f4ec' : '#fbfbfd');
          c.fillStyle = '#2b2118'; c.font = `600 26px ${FONT}`; c.fillText(CLEAN[i], fx + 24, ry + 29);
          c.fillStyle = '#3aa864'; c.textAlign = 'right'; c.fillText('✓', fx + fw - 24, ry + 29); c.textAlign = 'left';
        }
        c.globalAlpha = 1;
      }
    });
    // footnote
    c.fillStyle = '#6b6f7c'; c.font = `600 24px ${FONT}`; c.textAlign = 'center';
    c.fillText(after ? 'every tool reads the same list, and a foreign key rejects anything that isn’t on it' : 'same colour = same thing, spelled differently in each tool', CW / 2, CH - 26);
    c.textAlign = 'left';
    tex.needsUpdate = true;
  };
  const flip = () => { target = target ? 0 : 1; dirty = true; if (here()) tone(target ? 880 : 520, .08, .04); if (target) toast('One reference table → every dropdown agrees'); };
  const it = { get label() { return target ? 'Flip back to the old dropdowns' : 'Flip to one source of truth'; }, fn: () => { auto = 14; flip(); } };
  G.userData.interact = it; T.userData.interact = it;
  anims.push(dt => {
    if (here() && (auto -= dt) < 0) { auto = 8; flip(); }
    const was = mix; mix += (target - mix) * Math.min(1, dt * 2.5); if (Math.abs(target - mix) < .002) mix = target;
    lever.rotation.z += ((target ? -.5 : .5) - lever.rotation.z) * Math.min(1, dt * 10);
    if (mix !== was) dirty = true;
    if (dirty && (acc += dt) > 1 / 24) { acc = 0; dirty = false; draw(); }
  });
  draw();
  exhibit(-(HW - 2.8), Z, 2.4, { sub: 'Archwest · picklist data', title: 'One source of truth', body: "Every tool kept its own dropdown values for a $2B loan portfolio, so the same thing was spelled several ways. I normalized them into a relational reference-data model and enforced the valid values with foreign keys, so Retool, the API and SSMS all read from one source of truth. (The values here are made-up examples.)", hint: 'Flip the switch' });
}

// ======== the report mailer (right wall) ========
export function reportMailer(S, o) {
  const { HW, accent, anims, exhibit, solid, here } = o;
  const Z = -5.83;
  const G = new THREE.Group(); G.position.set(HW - .08, 0, Z); G.rotation.y = -Math.PI / 2; S.add(G);   // faces -x, into the station; local +x is your right
  // the spreadsheet screen
  const SX = -.9, SY = 3.2, W = 5.0, H = 2.6;
  box(G, W + .16, H + .16, .1, SX, SY, 0, 0x1c1c22);
  const CW = 1500, CH = Math.round(CW * H / W), tex = canvasTex(CW, CH, () => {});
  const scr = plane(W, H, tex); scr.position.set(SX, SY, .056); G.add(scr);
  // the mailbox on its post: out in the little house's front yard
  const MXp = .9, MZ = 1.5;
  const M = new THREE.Group(); M.position.set(MXp, 0, MZ); M.rotation.y = Math.PI; G.add(M);   // its door faces the room
  box(M, .12, 1.05, .12, 0, .52, 0, 0x8a5a32);
  box(M, .55, .45, .8, 0, 1.25, 0, 0x6fa8ff);
  const roof = cyl(.275, .275, .8, 0x6fa8ff, 20); roof.rotation.x = Math.PI / 2; roof.position.y = 1.47; M.add(roof);   // the round top (its lower half hides in the box)
  const door = box(M, .5, .4, .03, 0, 1.25, -.41, 0x4f8be0);
  const flag = new THREE.Group(); flag.position.set(.3, 1.2, .1); M.add(flag);
  box(flag, .03, .4, .04, 0, .2, 0, 0xe04848); box(flag, .03, .14, .2, 0, .33, .1, 0xe04848); flag.rotation.z = -Math.PI / 2;   // down until there's mail
  solid(HW - .08 - MZ, Z + MXp, .7, .9);
  void door;
  // the envelope that flies from the screen to the mailbox
  const env = new THREE.Group(); env.visible = false; G.add(env);
  box(env, .5, .32, .03, 0, 0, 0, 0xfffaf0);
  const flap = new THREE.Mesh(new THREE.CircleGeometry(.25, 3), mat(0xff8fab)); flap.rotation.z = -Math.PI / 2; flap.scale.set(.7, 1, 1); flap.position.set(0, .05, .017); env.add(flap);
  const sticker = new THREE.Mesh(new THREE.CircleGeometry(.05, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(accent) })); sticker.position.set(0, -.05, .02); env.add(sticker);
  // the run
  const ROWS = 11, COLS = 29, colName = i => (i < 26 ? '' : 'A') + String.fromCharCode(65 + (i % 26));
  let state = 'idle', t = 0, rows = 0, cols = 0, idle = 8, dirty = true, acc = 0;
  const STEP = { idle: 'Run the Retool Workflow', query: 'querying SQL Server for each campaign’s loans…', build: 'building the report…', mail: 'emailing stakeholders (Azure Logic Apps)…', sent: 'sent ✓' };
  const draw = () => {
    const c = tex.image.getContext('2d');
    c.fillStyle = '#f7f8fa'; c.fillRect(0, 0, CW, CH);
    c.fillStyle = '#1f7a4d'; c.fillRect(0, 0, CW, 64);
    c.fillStyle = '#fff'; c.font = `800 30px ${FONT}`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('maturity_campaign_report.xlsx', 26, 33);
    c.textAlign = 'right'; c.font = `700 26px ${FONT}`; c.fillText(`${cols} / ${COLS} columns`, CW - 26, 33);
    const gx = 26, gy = 86, cw = (CW - 52 - 110) / COLS, rh = 52;
    c.font = `700 16px ${FONT}`; c.textAlign = 'center';
    for (let i = 0; i < COLS; i++) { c.fillStyle = i < cols ? '#dcefe4' : '#eceef2'; c.fillRect(gx + 110 + i * cw, gy, cw - 2, 30); c.fillStyle = '#4a4f5c'; c.fillText(colName(i), gx + 110 + i * cw + cw / 2, gy + 16); }
    for (let r = 0; r < ROWS; r++) {
      const y = gy + 36 + r * rh;
      if (r >= rows) { c.fillStyle = '#eef0f3'; c.fillRect(gx, y, CW - 52, rh - 6); continue; }
      c.fillStyle = r % 2 ? '#ffffff' : '#f2f5f8'; c.fillRect(gx, y, CW - 52, rh - 6);
      c.fillStyle = '#2b2118'; c.textAlign = 'left'; c.font = `700 20px ${FONT}`; c.fillText(`Loan ${101 + r * 7}`, gx + 8, y + rh / 2 - 2);
      for (let i = 0; i < cols; i++) { c.fillStyle = (i + r) % 5 === 0 ? '#9fd6b4' : '#cfd5de'; c.fillRect(gx + 110 + i * cw + 4, y + 16, (cw - 10) * (.4 + ((i * 7 + r * 3) % 6) / 10), 14); }
    }
    // status bar
    c.fillStyle = '#2b2118'; c.fillRect(0, CH - 70, CW, 70);
    c.fillStyle = state === 'sent' ? '#8fd9a8' : '#ffc857'; c.font = `800 28px ${FONT}`; c.textAlign = 'left'; c.fillText(state === 'idle' ? '▶ click to run the Retool Workflow' : `${STEP[state]}`, 26, CH - 35);
    c.fillStyle = '#a8aebb'; c.textAlign = 'right'; c.font = `600 22px ${FONT}`; c.fillText('made-up stand-in data', CW - 26, CH - 35);
    tex.needsUpdate = true;
  };
  const run = () => { if (state !== 'idle' && state !== 'sent') return; state = 'query'; t = 0; rows = 0; cols = 0; dirty = true; if (here()) tone(700, .06, .03); };
  G.userData.interact = { get label() { return state === 'idle' || state === 'sent' ? 'Run the report workflow' : 'Running…'; }, fn: run };
  const start = new THREE.Vector3(SX + 1.6, SY - H / 2 - .1, .35), end = new THREE.Vector3(MXp, 1.3, MZ + .45), ctrl = new THREE.Vector3((SX + MXp) / 2 + .8, SY + .4, 1.2);
  anims.push((dt, time) => {
    t += dt;
    if (state === 'idle' || state === 'sent') { if (here() && (idle -= dt) < 0) { idle = 35; run(); } }
    else if (state === 'query') { const r = Math.min(ROWS, Math.floor(t / .12)); if (r !== rows) { rows = r; dirty = true; if (here()) tone(900, .02, .01); } if (t > ROWS * .12 + .3) { state = 'build'; t = 0; } }
    else if (state === 'build') { const n = Math.min(COLS, Math.floor(t / .07)); if (n !== cols) { cols = n; dirty = true; } if (t > COLS * .07 + .4) { state = 'mail'; t = 0; dirty = true; env.visible = true; if (here()) tone(520, .08, .03); } }
    else if (state === 'mail') {   // fold up and fly over to the mailbox
      const k = smooth(clamp01(t / 1.6)), a = 1 - k;
      env.position.set(a * a * start.x + 2 * a * k * ctrl.x + k * k * end.x, a * a * start.y + 2 * a * k * ctrl.y + k * k * end.y, a * a * start.z + 2 * a * k * ctrl.z + k * k * end.z);
      env.rotation.set(0, Math.sin(k * Math.PI) * .6, Math.sin(time * 8) * .15);
      env.scale.setScalar(t < .3 ? t / .3 : 1);
      if (t > 1.6) { env.visible = false; state = 'sent'; t = 0; dirty = true; if (here()) { tone(988, .1, .04); setTimeout(() => tone(1319, .14, .04), 100); } toast('The 29-column report is in the stakeholders’ inboxes'); }
    }
    flag.rotation.z += ((state === 'sent' ? 0 : -Math.PI / 2) - flag.rotation.z) * Math.min(1, dt * 6);   // up when the report arrives
    if (dirty && (acc += dt) > 1 / 20) { acc = 0; dirty = false; draw(); }
  });
  draw();
  exhibit(HW - 3.0, Z - 1.0, 2.0, { sub: 'Archwest · campaign reports', title: 'A 29-column report, automated', body: "I built a Retool Workflow that pulls each loan maturity campaign's loans from SQL Server, builds a 29-column Excel report, and emails it to stakeholders through Azure Logic Apps. (The sheet here is a made-up stand-in.)", hint: 'Click the screen to run the workflow' });
}

// ======== a little house (front right corner): Archwest lends on real estate ========
// Big, cozy and a bit storybook: windows that glow, a chimney that puffs, a "FUNDED" sign in the yard.
// The report mailer's mailbox stands in its front yard.
export function house(S, o) {
  const { anims, exhibit, solid, here } = o;
  const X = 11.4, Z = -3.25, W = 2.8, D = 2.3, BH = 2.0;
  const G = new THREE.Group(); G.position.set(X, 0, Z); G.rotation.y = Math.PI; S.add(G);   // its front (+z) faces the platform
  // body, trim and a little stoop
  box(G, W, BH, D, 0, BH / 2, 0, 0xfff4dc);
  box(G, W + .1, .18, D + .1, 0, .09, 0, 0xc98f55);
  box(G, 1.0, .12, .45, 0, .06, D / 2 + .22, 0xd9c2a8);
  // the roof: a chunky triangular prism with an overhang, and a chimney
  const tri = new THREE.Shape(); tri.moveTo(-W / 2 - .3, 0); tri.lineTo(W / 2 + .3, 0); tri.lineTo(0, 1.35); tri.closePath();
  const rg = new THREE.ExtrudeGeometry(tri, { depth: D + .4, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }); rg.translate(0, 0, -(D + .4) / 2);
  const roof = new THREE.Mesh(rg, mat(0xf26d6d)); roof.position.y = BH; roof.userData.inkable = true; G.add(roof);
  const ch = box(G, .38, .9, .38, .75, BH + .95, -.35, 0xc98f55); void ch;
  box(G, .46, .1, .46, .75, BH + 1.42, -.35, 0x8a5a32);
  // the front door, with a round window and a brass knob
  box(G, .7, 1.25, .08, 0, .78, D / 2 + .03, 0x6fa8ff);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), mat(0xffc857)); knob.position.set(.22, .75, D / 2 + .09); G.add(knob);
  const glow = new THREE.MeshBasicMaterial({ color: 0xffe08a }), dark = new THREE.MeshBasicMaterial({ color: 0x51607a });
  const porthole = new THREE.Mesh(new THREE.CircleGeometry(.13, 20), glow); porthole.position.set(0, 1.2, D / 2 + .075); G.add(porthole);
  // two windows with crossbars and flower boxes, plus one under the roof peak
  const windows = [porthole];
  for (const sx of [-.88, .88]) {
    box(G, .78, .78, .06, sx, 1.15, D / 2 + .02, 0xffffff);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(.64, .64), glow); pane.position.set(sx, 1.15, D / 2 + .056); G.add(pane); windows.push(pane);
    box(G, .64, .04, .02, sx, 1.15, D / 2 + .065, 0xffffff); box(G, .04, .64, .02, sx, 1.15, D / 2 + .065, 0xffffff);
    box(G, .8, .16, .2, sx, .7, D / 2 + .12, 0xc98f55);
    for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), mat([0xff8fab, 0xffc857, 0xb79cff, 0xff8fab][k])); f.position.set(sx - .27 + k * .18, .82, D / 2 + .14); G.add(f); }
  }
  const attic = new THREE.Mesh(new THREE.CircleGeometry(.22, 24), glow); attic.position.set(0, BH + .5, D / 2 + .26); G.add(attic); windows.push(attic);
  // the yard sign
  const sg = new THREE.Group(); sg.position.set(1.75, 0, D / 2 + .55); sg.rotation.y = -.3; G.add(sg);   // the yard sign, on the far side from the mailbox
  box(sg, .06, .9, .06, 0, .45, 0, 0x8a5a32);
  const fs = plaque(['FUNDED ✓', 'home loan'], .7, .42, { bg: '#fffaf0', fg: '#2b2118', slab: 0x2f8f5b, d: .04, size: .5 }); fs.position.y = .95; sg.add(fs);
  solid(X, Z, W + .2, D + .3);
  // chimney smoke: soft puffs that rise and fade (hearts for a moment when you knock)
  const puffs = [0, 1, 2, 3, 4].map(k => { const p = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 })); G.add(p); return { p, t: k * .8 }; });
  let lit = true, knock = 0;
  G.userData.interact = { get label() { return lit ? 'Knock on the door' : 'Knock again'; }, fn: () => {
    knock = 1.5; lit = !lit; windows.forEach(w => w.material = lit ? glow : dark);
    if (here()) [0, 140, 280].forEach(d => setTimeout(() => tone(240, .05, .05), d));
    toast(lit ? 'Lights on. Every loan in the portfolio is a real home like this one.' : 'Lights off. Knock again to turn them back on.');
  } };
  anims.push(dt => {
    knock = Math.max(0, knock - dt);
    puffs.forEach(q => {
      q.t = (q.t + dt) % 4; const k = q.t / 4;
      q.p.position.set(.75 + Math.sin(q.t * 2) * .12, BH + 1.55 + k * 1.6, -.35);
      q.p.scale.setScalar(.6 + k * 1.2); q.p.material.opacity = .75 * (1 - k);
      q.p.material.color.setHex(knock > 0 ? 0xffb3c7 : 0xffffff);
    });
  });
  exhibit(X - 1.2, Z - 1.8, 1.2, { sub: 'Archwest Capital', title: 'A real estate lender', body: 'Archwest lends on real estate, and the internal tools I build help manage its $2B loan portfolio.', hint: 'Knock on the door' });
}
