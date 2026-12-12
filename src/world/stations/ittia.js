// The ITTIA station's hands-on pieces, each turned on from content.js:
//  - testWall:   a Cypress test runner on the left wall. Press BEFORE to watch the old suite fail (stale selectors,
//                clicks that raced the data), AFTER to watch the fixed one pass.
//  - designWall: a design board on the right wall. Click it to step through six weeks of the dashboard home redesign,
//                and on the last week a rubber stamp approves it for production.
// The test names and wireframes are generic stand-ins, not ITTIA's real code or designs.
// Every function takes the station group S and o: { sx, nz, HW, accent, anims, exhibit, solid, player, here }.
import * as THREE from 'three';
import { box, canvasTex, mat, plaque } from '../../core/graphics.js';
import { tone } from '../../audio/tone.js';

const FONT = 'system-ui, sans-serif';
const plane = (w, h, tex, o = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, ...o }));
const smooth = t => t * t * (3 - 2 * t);

// ======== the Cypress test wall (left side wall) ========
const TESTS = [
  'loads the dashboard', 'opens the navigation menu', 'shows the summary cards', 'filters the list by status',
  'searches by name', 'opens the detail panel', 'edits a name and saves', 'sorts by last updated',
  'paginates the table', 'shows an error toast', 'remembers the sidebar state', 'exports to CSV', 'signs out',
];
const BEFORE_PASS = new Set([0, 12]);     // 2 of 13
const AFTER_FAIL = new Set([10]);         // 12 of 13
// why each one failed before: the element had been renamed (stale selector), or the test clicked before the data arrived
const WHY = i => i % 2 ? ['timed out: clicked before the data loaded', 'waits for the request first']
                       : [`can't find [data-cy=${['nav', 'cards', 'search', 'save', 'table', 'export'][i % 6]}]`, 'updated to the new selector'];

export function testWall(S, o) {
  const { HW, accent, anims, exhibit, solid, here } = o;
  const Z = -5.83, W = 5.6, H = W * .625, Y = 3.3;   // centred on the side wall
  const T = new THREE.Group(); T.position.set(-(HW - .08), 0, Z); T.rotation.y = Math.PI / 2; S.add(T);   // faces +x, into the station
  box(T, W + .18, H + .18, .1, 0, Y, 0, 0x1c1c22);
  const CW = 1280, CH = 800, tex = canvasTex(CW, CH, () => {});
  const scr = plane(W, H, tex); scr.position.set(0, Y, .056); T.add(scr);

  // the button console under it: BEFORE (red) and AFTER (green)
  box(T, 1.9, .5, .55, 0, 1.0, .2, 0xfdf6ec); solid(-(HW - .35), Z, .6, 2.0);
  const btn = (x, col, txt, mode) => {
    const g = new THREE.Group(); g.position.set(x, 1.27, .2); T.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.24, .26, .06, 24), mat(0x2b2118)); g.add(base);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.19, .21, .14, 24), mat(col)); cap.position.y = .08; cap.userData.inkable = true; g.add(cap);
    const p = plaque(txt, .62, .17, { bg: '#2b2118', slab: 0x2b2118, d: .02, size: .62 }); p.position.set(x, 1.0, .48); T.add(p);
    g.userData.interact = { get label() { return state === 'run' ? 'Tests are running…' : `Run the tests ${mode === 'before' ? 'before' : 'after'} my fix`; }, fn: () => run(mode, cap) };
    return cap;
  };


  let mode = 'before', state = 'idle', k = 0, t = 0, results = TESTS.map(() => null), dirty = true, acc = 0, press = null, pressT = 0;
  const pass = i => mode === 'before' ? BEFORE_PASS.has(i) : !AFTER_FAIL.has(i);
  const run = (m, cap) => {
    if (state === 'run') return;
    mode = m; state = 'run'; k = 0; t = 0; results = TESTS.map(() => null);
    press = cap; pressT = .25; dirty = true; tone(m === 'before' ? 520 : 700, .08, .04);
  };
  const capB = btn(-.45, 0xff6b6b, 'BEFORE', 'before'), capA = btn(.45, 0x5fd38d, 'AFTER', 'after');
  T.userData.interact = { get label() { return state === 'run' ? 'Tests are running…' : 'Run the fixed tests'; }, fn: () => run('after', capA) };

  const draw = time => {
    const c = tex.image.getContext('2d');
    c.fillStyle = '#1b1e28'; c.fillRect(0, 0, CW, CH);
    // top bar: the spec, which version, and the tally
    c.fillStyle = '#2a2e3b'; c.fillRect(0, 0, CW, 70);
    c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = `800 30px ${FONT}`; c.fillText('Cypress  ·  dashboard.cy.js', 30, 36);
    const mc = mode === 'before' ? '#ff6b6b' : '#5fd38d';
    c.fillStyle = mc; c.beginPath(); c.roundRect(470, 16, 220, 40, 20); c.fill();
    c.fillStyle = '#1b1e28'; c.font = `800 22px ${FONT}`; c.textAlign = 'center'; c.fillText(mode === 'before' ? 'BEFORE my fix' : 'AFTER my fix', 580, 37);
    const ok = results.filter(r => r === true).length, bad = results.filter(r => r === false).length;
    c.textAlign = 'right'; c.font = `800 30px ${FONT}`;
    c.fillStyle = '#5fd38d'; c.fillText(`✓ ${ok}`, CW - 130, 36); c.fillStyle = '#ff6b6b'; c.fillText(`✗ ${bad}`, CW - 30, 36);
    // the tests
    TESTS.forEach((name, i) => {
      const y = 104 + i * 52, r = results[i], running = state === 'run' && i === k;
      if (running) { c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(0, y - 24, CW, 48); }
      c.textAlign = 'center'; c.font = `800 28px ${FONT}`;
      if (running) { c.strokeStyle = '#8fb8ff'; c.lineWidth = 5; c.beginPath(); c.arc(50, y, 12, time * 8, time * 8 + 4.4); c.stroke(); }
      else { c.fillStyle = r === true ? '#5fd38d' : r === false ? '#ff6b6b' : '#5b6170'; c.fillText(r === true ? '✓' : r === false ? '✗' : '○', 50, y + 1); }
      c.textAlign = 'left'; c.fillStyle = r === null && !running ? '#8a90a0' : '#e8ebf2'; c.font = `600 26px ${FONT}`; c.fillText(name, 90, y + 1);
      if (r === null) return;
      const changed = !BEFORE_PASS.has(i) && !AFTER_FAIL.has(i);
      c.textAlign = 'right'; c.font = `600 22px ${FONT}`;
      if (r === false) { c.fillStyle = '#ff8f8f'; c.fillText(mode === 'before' ? WHY(i)[0] : 'still failing', CW - 30, y + 1); }
      else if (mode === 'after' && changed) { c.fillStyle = '#8fd9a8'; c.fillText(`fixed: ${WHY(i)[1]}`, CW - 30, y + 1); }
    });
    if (state === 'idle' && results.every(r => r === null)) {
      c.fillStyle = 'rgba(27,30,40,.85)'; c.fillRect(0, 70, CW, CH - 70);
      c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = `800 44px ${FONT}`; c.fillText('Press BEFORE or AFTER to run the suite', CW / 2, CH / 2 - 10);
      c.fillStyle = '#a8aebb'; c.font = `600 28px ${FONT}`; c.fillText('(the buttons are on the console below)', CW / 2, CH / 2 + 44);
    }
    tex.needsUpdate = true;
  };
  anims.push((dt, time) => {
    if (press) { pressT -= dt; press.position.y = .08 - (pressT > 0 ? .05 : 0); if (pressT <= 0) press = null; }
    if (state === 'run') {
      t += dt; dirty = true;
      if (t > .32) {
        t = 0; const ok = pass(k); results[k] = ok;
        if (here()) tone(ok ? 880 : 220, .06, .025);
        if (++k >= TESTS.length) { state = 'idle'; if (here()) { const good = mode === 'after'; [0, 110].forEach((d, n) => setTimeout(() => tone(good ? [988, 1319][n] : [330, 262][n], .14, .04), d)); } }
      }
    }
    if (dirty && (acc += dt) > 1 / 20) { acc = 0; dirty = state === 'run'; draw(time); }
  });
  draw(0);
  exhibit(-(HW - 2.4), Z, 2.3, { sub: 'ITTIA · Cypress tests', title: '2 of 13 → 12 of 13 passing', body: "The end-to-end tests had fallen behind the frontend: some looked for elements that had since been renamed, and others clicked before the data had loaded. I updated the selectors and made the tests wait for the data, and the suite went from 2 to 12 of 13 passing.", hint: 'Press BEFORE, then AFTER' });
}

// ======== the design board (right side wall) ========
const WEEKS = ['wireframes', 'benchmark 2 competitors', 'layout + cards', 'charts', 'polish + components', 'approved for production'];
export function designWall(S, o, cfg = {}) {
  const { HW, accent, anims, exhibit, solid, here } = o;
  const Z = -5.83, W = 7.0, H = W * 8 / 15, Y = 3.3;   // centred on the side wall
  const D = new THREE.Group(); D.position.set(HW - .08, 0, Z); D.rotation.y = -Math.PI / 2; S.add(D);   // faces -x, into the station
  box(D, W + .18, H + .18, .1, 0, Y, 0, 0xfdf6ec);
  const CW = 1500, CH = 800, tex = canvasTex(CW, CH, () => {});
  const scr = plane(W, H, tex); scr.position.set(0, Y, .056); D.add(scr);
  const PX = (x, y) => [(x / W + .5) * CW, (.5 - (y - Y) / H) * CH];   // board-local (x, y) → canvas pixels

  // the rubber stamp, resting on a little shelf under the board's right end
  const SX = 2.2, SY = 1.12, SZ = .3;
  box(D, 1.0, .08, .6, SX, SY - .04, .3, 0xfdf6ec);
  for (const dx of [-.3, .3]) box(D, .06, .3, .5, SX + dx, SY - .2, .27, 0xfdf6ec);
  const st = new THREE.Group(); st.position.set(SX, SY, SZ); D.add(st);
  const sbase = box(st, .42, .1, .3, 0, .05, 0, 0xff6b6b);
  const sneck = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, .22, 12), mat(0xc98f55)); sneck.position.y = .21; st.add(sneck);
  const sknob = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), mat(0xc98f55)); sknob.position.y = .38; st.add(sknob);
  const MARK = [(790 / 1500 - .5) * W, Y + (.5 - 282 / 800) * H];   // where the stamp lands: the middle of the home frame

  // cfg.before: a picture of the home page as it was, shown as "week 0" before the redesign starts
  const START = cfg.before ? 0 : 1;
  let week = START, stampT = -1, stamped = false, dirty = true;
  const beforeImg = cfg.before ? Object.assign(new Image(), { onload: () => { dirty = true; }, src: cfg.before }) : null;
  const wireframe = (c, x, y, w, h, wk, col) => {   // a dashboard home that gets more finished week by week
    const g = '#d5d8df', r = wk >= 5 ? 14 : 4;
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
    c.fillStyle = wk >= 3 ? col : g; c.beginPath(); c.roundRect(x, y, w, h * .1, [r, r, 0, 0]); c.fill();          // top bar
    c.fillStyle = wk >= 3 ? '#eef1f6' : '#eceef2'; c.fillRect(x, y + h * .1, w * .16, h * .9);                    // side nav
    const cx = x + w * .2, cw = w * .76, n = wk >= 2 ? 4 : 3, gap = w * .02, cdw = (cw - gap * (n - 1)) / n;
    for (let i = 0; i < n; i++) {   // summary cards
      const px = cx + i * (cdw + gap), py = y + h * .15;
      c.fillStyle = wk >= 3 ? ['#ffe3ea', '#fff1c9', '#d8f5e6', '#e3e0ff'][i] : g; c.beginPath(); c.roundRect(px, py, cdw, h * .18, r); c.fill();
      if (wk >= 3) { c.fillStyle = '#2b2118'; c.font = `800 ${h * .07}px ${FONT}`; c.textAlign = 'left'; c.fillText(String([12, 87, 4, 230][i]), px + 10, py + h * .1); }
    }
    const chY = y + h * .38, chH = h * .3;   // chart
    c.fillStyle = wk >= 4 ? '#f6f8fb' : '#eceef2'; c.beginPath(); c.roundRect(cx, chY, cw * .62, chH, r); c.fill();
    if (wk >= 2) {
      c.strokeStyle = wk >= 4 ? col : '#c3c7cf'; c.lineWidth = wk >= 4 ? 4 : 3; c.beginPath();
      for (let i = 0; i <= 8; i++) { const px = cx + 12 + i * (cw * .62 - 24) / 8, py = chY + chH * (.75 - .5 * Math.abs(Math.sin(i * .9 + 1))); i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke();
    }
    c.fillStyle = wk >= 4 ? '#f6f8fb' : '#eceef2'; c.beginPath(); c.roundRect(cx + cw * .64, chY, cw * .36, chH, r); c.fill();   // side panel
    for (let i = 0; i < 4; i++) {   // table rows, with status pills from week 5
      const ry = y + h * .72 + i * h * .065;
      c.fillStyle = '#eceef2'; c.fillRect(cx, ry, cw * .7, h * .035);
      if (wk >= 5) { c.fillStyle = ['#5fd38d', '#ffc857', '#5fd38d', '#ff8f8f'][i]; c.beginPath(); c.roundRect(cx + cw * .8, ry - 2, cw * .14, h * .04, 8); c.fill(); }
    }
  };
  const draw = () => {
    const c = tex.image.getContext('2d');
    c.fillStyle = '#e9e9ee'; c.fillRect(0, 0, CW, CH);
    c.fillStyle = '#d3d3da'; for (let x = 230; x < CW; x += 28) for (let y = 70; y < CH; y += 28) c.fillRect(x, y, 3, 3);   // canvas dots
    // toolbar
    c.fillStyle = '#2c2c34'; c.fillRect(0, 0, CW, 50);
    c.fillStyle = '#fff'; c.font = `700 24px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Dashboard home redesign', 24, 26);
    c.textAlign = 'right'; c.fillStyle = '#b9bccb'; c.fillText(week ? `week ${week} of 6` : 'where it started', CW - 24, 26);
    if (week === 0) {   // the home page as it was, big, before any redesign
      c.fillStyle = '#6b6f7c'; c.font = `700 24px ${FONT}`; c.textAlign = 'left'; c.fillText('BEFORE: the current home page', 60, 88);
      if (beforeImg?.complete && beforeImg.naturalWidth) {
        const mw = CW - 120, mh = CH - 210, sc = Math.min(mw / beforeImg.naturalWidth, mh / beforeImg.naturalHeight), w = beforeImg.naturalWidth * sc, h = beforeImg.naturalHeight * sc;
        c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect((CW - w) / 2 + 8, 112 + 8, w, h);
        c.drawImage(beforeImg, (CW - w) / 2, 112, w, h);
      }
      c.fillStyle = accent; c.font = `800 26px ${FONT}`; c.textAlign = 'center'; c.fillText('Click to start the redesign →', CW / 2, CH - 50);
      tex.needsUpdate = true; return;
    }
    // left panel: layers + components
    c.fillStyle = '#fff'; c.fillRect(0, 50, 210, CH - 50);
    c.textAlign = 'left'; c.fillStyle = '#2b2118'; c.font = `800 20px ${FONT}`; c.fillText('Layers', 18, 82);
    c.font = `500 18px ${FONT}`; c.fillStyle = '#6b6f7c';
    ['Benchmark', 'Home', 'Screens', 'Components'].forEach((l, i) => c.fillText(`▸ ${l}`, 18, 116 + i * 30));
    const shown = Math.round(29 * week / 6), comps = Math.round(58 * week / 6);
    c.fillStyle = '#2b2118'; c.font = `800 20px ${FONT}`; c.fillText('Components', 18, CH - 170);
    c.fillStyle = accent; c.font = `800 64px ${FONT}`; c.fillText(String(comps), 18, CH - 110);
    c.fillStyle = '#6b6f7c'; c.font = `500 18px ${FONT}`; c.fillText(`${shown} screens`, 18, CH - 60);
    // benchmark: two competitors' dashboards, from week 2
    c.fillStyle = '#6b6f7c'; c.font = `700 18px ${FONT}`; c.fillText('Benchmark', 240, 78);
    [0, 1].forEach(i => {
      const x = 240, y = 92 + i * 180;
      if (week < 2) { c.strokeStyle = '#c3c7cf'; c.setLineDash([8, 6]); c.lineWidth = 2; c.strokeRect(x, y, 230, 150); c.setLineDash([]); return; }
      c.fillStyle = '#fff'; c.fillRect(x, y, 230, 150); c.fillStyle = '#c9ccd6'; c.fillRect(x, y, 230, 18);
      for (let r = 0; r < 4; r++) { c.fillStyle = '#e3e5ea'; c.fillRect(x + 12, y + 32 + r * 28, 206 - (r % 2) * 50, 14); }
      c.fillStyle = '#6b6f7c'; c.font = `700 16px ${FONT}`; c.fillText(`Competitor ${'AB'[i]}`, x, y + 166);
    });
    // the home frame
    c.fillStyle = '#6b6f7c'; c.font = `700 18px ${FONT}`; c.fillText(`Home · v${week}`, 510, 78);
    wireframe(c, 510, 92, 560, 380, week, accent);
    // feedback note for this week
    c.fillStyle = '#ffe27a'; c.beginPath(); c.roundRect(560, 500, 380, 74, 12); c.fill();
    c.fillStyle = '#2b2118'; c.font = `700 20px ${FONT}`; c.fillText('review with leadership', 578, 524);
    c.font = `600 18px ${FONT}`; c.fillText(`week ${week}: ${WEEKS[week - 1]}`, 578, 554);
    // all the screens, filling in over the weeks
    c.fillStyle = '#6b6f7c'; c.font = `700 18px ${FONT}`; c.fillText('Screens', 1100, 78);
    for (let i = 0; i < 29; i++) {
      const x = 1100 + (i % 5) * 76, y = 92 + Math.floor(i / 5) * 62;
      if (i < shown) { c.fillStyle = '#fff'; c.fillRect(x, y, 66, 48); c.fillStyle = i % 3 ? '#dfe3ea' : accent; c.fillRect(x, y, 66, 8); c.fillStyle = '#eceef2'; c.fillRect(x + 6, y + 16, 40, 6); c.fillRect(x + 6, y + 28, 54, 6); }
      else { c.strokeStyle = '#cfd2da'; c.lineWidth = 1.5; c.strokeRect(x, y, 66, 48); }
    }
    // the week timeline along the bottom
    WEEKS.forEach((_, i) => {
      const x = 240 + i * 150, y = CH - 50, on = i < week;
      c.fillStyle = on ? accent : '#cfd2da'; c.beginPath(); c.roundRect(x, y - 18, 136, 36, 18); c.fill();
      c.fillStyle = on ? '#fff' : '#6b6f7c'; c.font = `700 18px ${FONT}`; c.textAlign = 'center'; c.fillText(`week ${i + 1}`, x + 68, y + 1); c.textAlign = 'left';
    });
    if (stamped) {   // the approval stamp mark
      const [mx, my] = PX(...MARK);
      c.save(); c.translate(mx, my); c.rotate(-.12);
      c.strokeStyle = '#e04848'; c.lineWidth = 8; c.beginPath(); c.roundRect(-210, -62, 420, 124, 16); c.stroke();
      c.fillStyle = '#e04848'; c.textAlign = 'center'; c.font = `900 46px ${FONT}`; c.fillText('APPROVED', 0, -14);
      c.font = `800 26px ${FONT}`; c.fillText('FOR PRODUCTION ✓', 0, 32); c.restore();
    }
    tex.needsUpdate = true;
  };
  D.userData.interact = {
    get label() { return stampT >= 0 ? 'Stamping…' : week === 0 ? 'Start the redesign (week 1 of 6)' : week < 6 ? `Next week (week ${week + 1} of 6)` : stamped ? 'Start over' : 'Approve it'; },
    fn: () => {
      if (stampT >= 0) return;
      if (week === 6 && stamped) { week = START; stamped = false; tone(520, .08, .04); }
      else if (week < 6) { week++; tone(600 + week * 60, .07, .04); if (week === 6) stampT = 0; }
      dirty = true;
    },
  };
  anims.push(dt => {
    if (stampT >= 0) {   // lift off the shelf, swing to the board, thunk, and back
      stampT += dt; const t = stampT;
      const home = new THREE.Vector3(SX, SY, SZ), over = new THREE.Vector3(MARK[0], MARK[1], .55), hit = new THREE.Vector3(MARK[0], MARK[1], .1);
      if (t < .7) { st.position.lerpVectors(home, over, smooth(t / .7)); st.rotation.x = Math.PI / 2 * smooth(t / .7); }
      else if (t < .85) st.position.lerpVectors(over, hit, (t - .7) / .15);
      else if (t < 1.0) { if (!stamped) { stamped = true; dirty = true; if (here()) { tone(140, .18, .09); setTimeout(() => tone(1319, .2, .04), 160); } } st.position.lerpVectors(hit, over, (t - .85) / .15); }
      else if (t < 1.7) { const k = smooth((t - 1.0) / .7); st.position.lerpVectors(over, home, k); st.rotation.x = Math.PI / 2 * (1 - k); }
      else { st.position.copy(home); st.rotation.x = 0; stampT = -1; }
    }
    if (dirty) { dirty = false; draw(); }
  });
  exhibit(HW - 2.6, Z, 2.4, { sub: 'ITTIA · dashboard redesign', title: '29 screens, approved for production', body: 'I redesigned the dashboard home page: 29 screens and 58 components, benchmarked against two competitors, and iterated with leadership over six weeks until it was approved for production. (These wireframes are stand-ins, not the real designs.)', hint: cfg.before ? 'Click the board: the old home page, then six weeks of redesign' : 'Click the board to step through the weeks' });
}

// ======== the query playground (main wall, right of the door): a made-up re-creation of the error-reporting work ========
// The same broken query runs twice, side by side. BEFORE: one vague toast, whatever went wrong.
// AFTER: the toast names the error and where it is, and the editor underlines the spot (the whole query when there's no position).
// The tables, queries and messages are all invented; nothing here is ITTIA's product.
const QUERIES = [
  { q: 'SELEC name FROM cats', bad: 'SELEC', kind: 'Syntax error', msg: "didn't expect 'SELEC'", hint: 'did you mean SELECT?' },
  { q: 'SELECT name FROM cts', bad: 'cts', kind: 'Table not found', msg: "there's no table 'cts'", hint: 'did you mean cats?' },
  { q: 'SELECT nmae FROM cats', bad: 'nmae', kind: 'Column not found', msg: "cats has no column 'nmae'", hint: 'did you mean name?' },
  { q: "INSERT INTO cats VALUES (1, 'Mochi')", bad: null, kind: 'Wrong number of values', msg: 'cats has 3 columns, got 2', hint: 'no position sent, so the whole query is underlined' },
];
export function queryPlayground(S, o, cfg = {}) {   // cfg.x: where on the main wall it hangs
  const { nz, accent, anims, exhibit, solid, here } = o;
  const X = cfg.x ?? 6.1, Y = 3.2, W = 4.9, H = 2.5;
  const M = new THREE.Group(); M.position.set(X, 0, nz - .06); M.rotation.y = Math.PI; S.add(M);   // faces into the station
  box(M, W + .16, H + .16, .1, 0, Y, 0, 0x1c1c22);
  const CW = 1600, CH = Math.round(CW * H / W), tex = canvasTex(CW, CH, () => {});
  const scr = plane(W, H, tex); scr.position.set(0, Y, .056); M.add(scr);
  // a chunky keyboard on a little shelf under the screen; its keys bounce while the query types
  const SHY = 1.12;
  box(M, 1.7, .08, .55, 0, SHY, .3, 0xfdf6ec);
  for (const dx of [-.6, .6]) box(M, .06, .28, .45, dx, SHY - .17, .26, 0xfdf6ec);
  box(M, 1.3, .08, .46, 0, SHY + .08, .3, 0xff8fab);
  const keys = [];
  const KC = [0xfdf6ec, 0xfdf6ec, 0xfdf6ec, 0xffc857];
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) {
    const key = box(M, .1, .05, .1, -.54 + k * .12, SHY + .145, .17 + r * .125, KC[(r * 10 + k) % 7 === 3 ? 3 : 0]);
    key.userData.base = key.position.y; keys.push(key);
  }
  const space = box(M, .62, .05, .09, 0, SHY + .145, .54, 0xfdf6ec); space.userData.base = space.position.y; keys.push(space);
  solid(X, nz - .35, 1.8, .7);

  let qi = -1, typed = 0, state = 'idle', t = 0, dirty = true, acc = 0, auto = 2;
  const MONO = 'ui-monospace, Menlo, monospace';
  const panel = (c, px, after, time) => {
    const Q = QUERIES[qi] || QUERIES[0], txt = qi < 0 ? '' : Q.q.slice(0, typed), pw = 740, top = 120;
    // header pill
    c.fillStyle = after ? '#3aa864' : '#e04848'; c.beginPath(); c.roundRect(px, top, 170, 48, 24); c.fill();
    c.fillStyle = '#fff'; c.font = `800 26px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(after ? 'AFTER' : 'BEFORE', px + 85, top + 25);
    c.textAlign = 'left'; c.fillStyle = '#a8aebb'; c.font = `600 22px ${FONT}`; c.fillText(after ? 'what I built' : 'how it used to be', px + 190, top + 25);
    // the editor
    const ey = top + 70, eh = 300;
    c.fillStyle = '#20232c'; c.beginPath(); c.roundRect(px, ey, pw, eh, 18); c.fill();
    const errOn = after && state === 'result';
    if (errOn) { c.strokeStyle = '#ff6b6b'; c.lineWidth = 4; c.beginPath(); c.roundRect(px + 2, ey + 2, pw - 4, eh - 4, 16); c.stroke(); }
    c.fillStyle = '#5b6170'; c.font = `600 28px ${MONO}`; c.fillText('1', px + 24, ey + 50);
    c.font = `600 30px ${MONO}`;
    let x = px + 70;
    const kw = /^(SELECT|FROM|INSERT|INTO|VALUES)$/;
    txt.split(/(\s+)/).forEach(tok => { c.fillStyle = kw.test(tok) ? '#8fb8ff' : '#e8ebf2'; c.fillText(tok, x, ey + 50); x += c.measureText(tok).width; });
    if (state === 'typing' && Math.floor(time * 3) % 2) { c.fillStyle = '#e8ebf2'; c.fillRect(x + 2, ey + 32, 3, 36); }
    // the squiggle under the mistake (or the whole query), and the hover tooltip
    if (errOn) {
      let a0 = px + 70, a1 = px + 70 + c.measureText(Q.q).width;
      if (Q.bad) { const i = Q.q.indexOf(Q.bad); a0 = px + 70 + c.measureText(Q.q.slice(0, i)).width; a1 = a0 + c.measureText(Q.bad).width; }
      c.strokeStyle = '#ff6b6b'; c.lineWidth = 3; c.beginPath();
      for (let sx = a0; sx <= a1; sx += 4) c.lineTo(sx, ey + 72 + (Math.floor((sx - a0) / 4) % 2 ? 4 : 0));
      c.stroke();
      const col = Q.bad ? Q.q.indexOf(Q.bad) + 1 : null;
      const tip = `${Q.kind}: ${Q.msg}`, tw = Math.min(pw - 40, c.measureText(tip).width * .78 + 40);
      const tx = Math.min(Math.max(px + 20, a0 - 10), px + pw - tw - 20), ty = ey + 96;
      c.fillStyle = '#2f3442'; c.beginPath(); c.roundRect(tx, ty, tw, 92, 12); c.fill();
      c.fillStyle = '#ffb3b3'; c.font = `700 22px ${FONT}`; c.fillText(tip, tx + 18, ty + 30);
      c.fillStyle = '#c8ccd6'; c.font = `500 20px ${FONT}`; c.fillText(Q.hint, tx + 18, ty + 64);
      c.font = `600 30px ${MONO}`;
      Q._pos = col ? ` (line 1, col ${col})` : '';
    }
    // the run button
    const by = ey + eh + 24, pressed = state === 'run';
    c.fillStyle = pressed ? '#c02f2f' : accent; c.beginPath(); c.roundRect(px, by + (pressed ? 3 : 0), 160, 52, 12); c.fill();
    c.fillStyle = '#fff'; c.font = `800 24px ${FONT}`; c.textAlign = 'center'; c.fillText('▷ RUN', px + 80, by + 27 + (pressed ? 3 : 0)); c.textAlign = 'left';
    // the toast
    if (state === 'result') {
      const ty2 = by + 82, slide = Math.min(1, t / .3);
      const msg = after ? `${Q.kind}: ${Q.msg}${Q._pos || ''}` : 'Query executed with errors';
      let fs = 24; c.font = `700 ${fs}px ${FONT}`; if (c.measureText(msg).width + 90 > pw) { fs *= (pw - 90) / c.measureText(msg).width; c.font = `700 ${fs}px ${FONT}`; }
      const mw = Math.min(pw, c.measureText(msg).width + 90);
      c.globalAlpha = slide; c.fillStyle = '#e04848'; c.beginPath(); c.roundRect(px, ty2 + (1 - slide) * 30, mw, 60, 14); c.fill();
      c.fillStyle = '#fff'; c.fillText(msg, px + 22, ty2 + 31 + (1 - slide) * 30); c.fillText('✕', px + mw - 40, ty2 + 31 + (1 - slide) * 30); c.globalAlpha = 1;
      if (!after) { c.fillStyle = '#8a90a0'; c.font = `600 22px ${FONT}`; c.fillText('…but what went wrong? where?', px, ty2 + 100); }
    }
  };
  const draw = time => {
    const c = tex.image.getContext('2d');
    c.fillStyle = '#16171c'; c.fillRect(0, 0, CW, CH);
    c.fillStyle = '#fff'; c.font = `800 40px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Query playground', 50, 56);
    c.fillStyle = '#a8aebb'; c.font = `600 26px ${FONT}`; c.fillText('the same broken query, two ways', 410, 58);
    c.fillStyle = '#6b7080'; c.textAlign = 'right'; c.font = `600 22px ${FONT}`; c.fillText(qi < 0 ? 'click to run a broken query' : `example ${qi + 1} of ${QUERIES.length}`, CW - 50, 58); c.textAlign = 'left';
    panel(c, 50, false, time); panel(c, 810, true, time);
    tex.needsUpdate = true;
  };
  const next = () => { qi = (qi + 1) % QUERIES.length; typed = 0; state = 'typing'; t = 0; dirty = true; };
  const it = { get label() { return state === 'typing' || state === 'run' ? 'Running…' : 'Run another broken query'; }, fn: () => { if (state === 'typing' || state === 'run') return; auto = 14; next(); } };
  M.userData.interact = it;
  anims.push((dt, time) => {
    t += dt;
    if (state === 'idle' || state === 'result') { if (here() && (auto -= dt) < 0) { auto = 9; next(); } }
    if (state === 'typing') {
      const n = Math.min(QUERIES[qi].q.length, Math.floor(t * 16));
      if (n > typed) {
        typed = n; dirty = true;
        const key = keys[Math.floor(Math.random() * keys.length)]; key.position.y = key.userData.base - .025; key.userData.up = .08;
        if (here()) tone(1100 + Math.random() * 300, .025, .012);
      }
      if (typed >= QUERIES[qi].q.length && t > QUERIES[qi].q.length / 16 + .35) { state = 'run'; t = 0; dirty = true; if (here()) tone(660, .06, .03); }
    } else if (state === 'run' && t > .35) { state = 'result'; t = 0; dirty = true; if (here()) { tone(330, .12, .04); setTimeout(() => tone(880, .1, .03), 140); } }
    for (const k of keys) if (k.userData.up > 0 && (k.userData.up -= dt) <= 0) k.position.y = k.userData.base;
    if (state === 'result' && t < .35) dirty = true;           // the toasts slide in
    if (state === 'typing' && Math.floor(time * 3) !== Math.floor((time - dt) * 3)) dirty = true;   // the blinking cursor
    if (dirty && (acc += dt) > 1 / 20) { acc = 0; dirty = false; draw(time); }
  });
  draw(0);
  exhibit(X, nz - 1.8, 1.9, { sub: 'ITTIA · query errors', title: 'Errors that say what went wrong', body: "Every failed query used to show the same toast, whatever the problem was. I reworked the frontend error handling so the toast names the error and where it is, and the query editor underlines the exact spot (the whole query if the backend sends no position). This playground is a made-up re-creation, not ITTIA's product.", hint: 'Click the screen to run another broken query' });
}
