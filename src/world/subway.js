// Floor -1: every job is its own subway station (a room!), joined by dark
// tunnels. Ride the train between them, or walk back to the elevator.
import * as THREE from 'three';
import { sleep, ease, anim, FONT } from '../core/dom.js';
import { box, mat, label, canvasTex, wrap } from '../core/graphics.js';
import { glow, PAL, bench, BENCH_TOP, balloon, plant, lantern, ceilingStars, bookshelf, puffyStarGeometry, fairy, chonkyCat } from '../core/decor.js';
import { model, modelSize } from '../core/models.js';
import { MODELS, FURNITURE_SCALE } from '../core/assets.js';
import { tone, ding } from '../audio/tone.js';
import { showModal, toast } from '../ui/ui.js';
import { openDesktop, storyText } from '../ui/desktop.js';
import { openMetro } from '../ui/metro.js';
import { openCorkboard } from '../ui/corkboard.js';
import { quotaBoardTex, openQuota, makeCaller, tickBookings } from './stations/quota.js';
import { arrivalChime, doorsChime, ring, flaps } from '../audio/sfx.js';
import { buildRedesign, RD, crtTop } from './stations/redesign.js';
import * as avision from './stations/avision.js';
import * as ittia from './stations/ittia.js';
import * as antalmanac from './stations/antalmanac.js';
import * as archwest from './stations/archwest.js';
import { player, setShake, ui } from '../player/player.js';
import { CONTENT } from '../content/content.js';
import { rebuildStatics } from '../core/physics.js';
import { allColliders } from './elevator.js';
import { spawnItem, burst, pickUp } from '../player/items.js';

const STATION_LOOKS = [
  { wall: 0xfff0dc, dado: 0x7fd1c1, floor: 0xf3dcb8, accent: '#4aa3a2', soft: '#d9f3ec' },
  { wall: 0xffe6ea, dado: 0xff8fab, floor: 0xf6dcd2, accent: '#e0607e', soft: '#ffe0e8' },
  { wall: 0xe8f0ff, dado: 0x8fb4ff, floor: 0xe6dcc8, accent: '#4f7fe0', soft: '#dfe9ff' },
  { wall: 0xfff4cf, dado: 0xffc857, floor: 0xf0d8aa, accent: '#e8a317', soft: '#fff0c4' },
];
function fitText(c, text, maxW, px, weight = 700) {
  c.font = `${weight} ${px}px ${FONT}`;
  const w = c.measureText(text).width; if (w > maxW) { px *= maxW / w; c.font = `${weight} ${px}px ${FONT}`; } return px;
}
function billboardTex(j, i, look) {
  return canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = look.accent; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.14)'; for (let k = 0; k < 9; k++) { c.beginPath(); c.arc(60 + k * 125, k % 2 ? 60 : 450, 46 + (k % 3) * 18, 0, 7); c.fill(); }
    c.fillStyle = '#fff6e4'; c.fillRect(34, 34, w - 68, h - 68);
    c.strokeStyle = look.accent; c.lineWidth = 6; c.setLineDash([22, 14]); c.strokeRect(52, 52, w - 104, h - 104); c.setLineDash([]);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = look.accent; fitText(c, `STOP ${i + 1}`, 400, 44); c.fillText(`STOP ${i + 1}`, w / 2, 112);
    c.fillStyle = '#2b2118'; const px = fitText(c, j.station, 820, 150); c.fillText(j.station, w / 2, 232);
    c.fillStyle = '#6b4a2e'; fitText(c, j.role, 820, 58); c.fillText(j.role, w / 2, 336);
    c.fillStyle = '#ff7a45'; fitText(c, j.dates, 600, 46); c.fillText(j.dates, w / 2, 396);
    c.fillStyle = look.accent; fitText(c, '▶ look closer', 600, 34, 600); c.fillText('▶ look closer', w / 2, 448);
  });
}
function posterTex(text, bg, fg, star) {
  return canvasTex(256, 360, (c, w, h) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.strokeStyle = fg; c.lineWidth = 5; c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `700 22px ${FONT}`; c.fillText('★  ★  ★', w / 2, 52);
    c.font = `700 44px ${FONT}`;
    const lines = wrap(c, text, w - 60), lh = 50, y0 = h / 2 - ((lines.length - 1) * lh) / 2 + 6;
    lines.forEach((l, k) => c.fillText(l, w / 2, y0 + k * lh));
    c.font = `600 20px ${FONT}`; c.fillText(star || 'ask me about it', w / 2, h - 44);
  });
}
// the highlights board, X-Y-Z style: a big number chip (Y), the result in bold (X), and how I got there underneath (Z)
// "toolbox": the tools used at this job and what each was for (so it says something the highlights board doesn't)
function toolboxTex(j, look) {
  return canvasTex(900, 640, (c, w, h) => {
    c.fillStyle = '#fffdf8'; c.fillRect(0, 0, w, h);
    c.fillStyle = look.accent; c.fillRect(0, 0, w, 96);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 46px ${FONT}`; c.fillText('THE TOOLBOX', w / 2, 50);
    const tools = (j.toolbox || []).slice(0, 4), rowH = (h - 116) / Math.max(1, tools.length);
    c.textAlign = 'left';
    tools.forEach((t, k) => {
      const y = 106 + rowH * k + rowH / 2;
      c.fillStyle = PAL_CSS[(k * 2 + 1) % 6]; c.beginPath(); c.roundRect(48, y - 46, 20, 92, 10); c.fill();   // a colour tab per tool
      c.fillStyle = '#2b2118'; fitText(c, t.name, w - 130, 64, 800); c.fillText(t.name, 92, y - 22);
      c.fillStyle = '#6e675c'; fitText(c, t.use, w - 130, 34, 600); c.fillText(t.use, 92, y + 30);
    });
  });
}
function boardTex(j, look) {
  return canvasTex(1152, 660, (c, w, h) => {
    c.fillStyle = '#fffdf8'; c.fillRect(0, 0, w, h);
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillStyle = look.accent; c.font = `800 64px ${FONT}`; c.fillText('HIGHLIGHTS', 56, 74);
    c.fillRect(56, 118, 380, 7);
    (j.highlights || []).slice(0, 3).forEach((hl, k) => {
      const y = 158 + k * 156, chip = PAL_CSS[(k * 2 + 1) % 6];
      // the number chip
      c.fillStyle = chip; c.beginPath(); c.roundRect(50, y, 250, 132, 22); c.fill();
      c.fillStyle = '#2b2118'; c.textAlign = 'center';
      fitText(c, hl.metric || '★', 220, 58, 900); c.fillText(hl.metric || '★', 175, y + 56);
      fitText(c, hl.unit || '', 220, 24, 700); c.fillText(hl.unit || '', 175, y + 104);
      // the result, and how
      c.textAlign = 'left';
      c.fillStyle = '#2b2118'; fitText(c, hl.title, w - 390, 40, 800); c.fillText(hl.title, 330, y + 46);
      c.fillStyle = '#6b5a4a'; fitText(c, hl.how || '', w - 390, 28, 600); c.fillText(hl.how || '', 330, y + 96);
    });
    c.fillStyle = look.accent; c.textAlign = 'right'; c.font = `700 30px ${FONT}`; c.fillText('▶ read more', w - 50, h - 30);
  });
}
// a little drawn train (in place of an emoji): body, windows, wheels
function drawTrain(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#2b2118'; c.beginPath(); c.roundRect(-38, -26, 76, 44, 12); c.fill();
  c.fillStyle = '#ff7a6b'; c.beginPath(); c.roundRect(-34, -22, 68, 36, 9); c.fill();
  c.fillStyle = '#fff4dc'; for (const wx of [-24, -4, 16]) { c.beginPath(); c.roundRect(wx, -16, 14, 13, 3); c.fill(); }
  c.fillStyle = '#2b2118'; for (const wx of [-20, 20]) { c.beginPath(); c.arc(wx, 20, 7, 0, 7); c.fill(); }
  c.restore();
}
// platform map: a wiggly line with puffy stops and a little train where you are
function mapTex(info, here, looks) {
  return canvasTex(1024, 650, (c, w, h) => {
    c.fillStyle = '#fff6e4'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(43,33,24,.09)'; for (let y = 14; y < h; y += 28) for (let x = 14; x < w; x += 28) { c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const n = info.length, pts = info.map((_, k) => [n > 1 ? 120 + (w - 240) * k / (n - 1) : w / 2, k % 2 ? 380 : 260]);
    const path = () => { c.beginPath(); c.moveTo(...pts[0]); for (let k = 0; k < n - 1; k++) { const a = pts[k - 1] || pts[k], b = pts[k], d = pts[k + 1], e = pts[k + 2] || d; c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); } };
    c.lineCap = 'round'; path(); c.lineWidth = 34; c.strokeStyle = '#2b2118'; c.stroke(); path(); c.lineWidth = 22; c.strokeStyle = '#ffc857'; c.stroke();
    path(); c.setLineDash([5, 18]); c.strokeStyle = '#e0a73a'; c.stroke(); c.setLineDash([]);
    pts.forEach(([x, y], k) => {
      c.fillStyle = '#2b2118'; c.beginPath(); c.arc(x, y + 8, 50, 0, 7); c.fill();
      c.beginPath(); c.arc(x, y, 50, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 44, 0, 7); c.fill();
      c.fillStyle = looks[k]?.accent || '#ff7a45'; c.beginPath(); c.arc(x, y, 36, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.font = `700 40px ${FONT}`; c.fillText(String(k + 1), x, y + 3);
      const up = k % 2 === 0, ly = up ? y - 92 : y + 92, txt = info[k].station;
      c.font = `700 30px ${FONT}`; const tw = Math.min(c.measureText(txt).width, (w - 120) / n), pw = tw + 30;
      c.fillStyle = '#2b2118'; c.beginPath(); c.roundRect(x - pw / 2 - 4, ly - 26, pw + 8, 52, 26); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - pw / 2, ly - 22, pw, 44, 22); c.fill();
      c.fillStyle = '#2b2118'; fitText(c, txt, tw, 30); c.fillText(txt, x, ly + 2);
      if (k === here) drawTrain(c, x, up ? y + 92 : y - 96);
    });
    c.fillStyle = '#2b2118'; c.beginPath(); c.roundRect(w / 2 - 200, 34, 400, 84, 20); c.fill();
    c.fillStyle = '#ffc857'; c.beginPath(); c.roundRect(w / 2 - 194, 34, 388, 76, 18); c.fill();
    c.fillStyle = '#2b2118'; c.font = `700 46px ${FONT}`; c.fillText('SUBWAY MAP', w / 2, 74);
    c.fillStyle = '#ff7a45'; c.font = `700 32px ${FONT}`; c.fillText('▶ click to pick a stop', w / 2, h - 50);
  });
}
// team polaroid: the photo with a handwritten-ish caption underneath
const POLAROID = { land: [1000, 880, 1640 / 1258], tall: [800, 1100, 3 / 4] };   // canvas w, h and the photo window's aspect
function polaroidTex(team) {
  let img = null;
  const [CW, CH, aspect] = POLAROID[team.portrait ? 'tall' : 'land'];
  const draw = (c, w, h) => {
    c.fillStyle = '#fffdf7'; c.fillRect(0, 0, w, h);
    const pw = w - 60, ph = pw / aspect;
    if (img) { const r = Math.max(pw / img.width, ph / img.height), iw = img.width * r, ih = img.height * r; c.save(); c.beginPath(); c.rect(30, 30, pw, ph); c.clip(); c.drawImage(img, 30 + (pw - iw) / 2, 30 + (ph - ih) / 2, iw, ih); c.restore(); }
    else { c.fillStyle = '#d9cfc0'; c.fillRect(30, 30, pw, ph); }
    c.fillStyle = '#2b2118'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, team.caption || 'the team', w - 80, 52); c.fillText(team.caption || 'the team', w / 2, 30 + ph + (h - 30 - ph) / 2);
  };
  const tex = canvasTex(CW, CH, draw);
  if (team.img) { const im = new Image(); im.onload = () => { img = im; draw(tex.image.getContext('2d'), CW, CH); tex.needsUpdate = true; }; im.src = team.img; }
  return tex;
}
// one sprint card: date, title, PR number (gold with a ribbon for the starred one)
function sprintTex(m, col) {
  return canvasTex(560, 304, (c, w, h) => {
    c.fillStyle = m.star ? '#fff1c4' : '#fffaf0'; c.fillRect(0, 0, w, h);
    c.fillStyle = col; c.fillRect(0, 0, w, 46);
    c.textBaseline = 'middle'; c.fillStyle = '#2b2118'; c.font = `700 28px ${FONT}`; c.textAlign = 'left'; c.fillText(m.when, 20, 25);
    if (m.star) { c.textAlign = 'right'; c.font = `700 24px ${FONT}`; c.fillText('★ TECH LEAD SHADOW', w - 20, 25); }
    c.textAlign = 'left'; c.font = `700 50px ${FONT}`;
    const lines = wrap(c, m.title, w - 44).slice(0, 2); lines.forEach((l, k) => c.fillText(l, 22, 110 + k * 58));
    if (m.pr) { c.fillStyle = col === '#f2b84b' ? '#b07a10' : '#6b4a2e'; c.font = `600 26px ${FONT}`; c.fillText(`PR #${m.pr}  ↗`, 22, h - 32); }
  });
}
// two chonky cats per station, in station order. pose: sit | walk | stand · coat: cream | calico | black
// tint: any hex colour over the coat (use it with the cream coat) · spot: bench | benchL | patrol (wanders the platform) | stand | map | crt | desk
// lay: flopped belly-up, paws in the air; happy: rocks and puffs out hearts
// keyed by station name (some spots only exist in one station, like Avision's computers); others get DEFAULT_CATS
const STATION_CATS = {
  'Archwest Capital': [{ pose: 'sit', coat: 'black', spot: 'bench', name: 'the black cat' },
                       { pose: 'stand', coat: 'cream', tint: 0xffa04d, spot: 'map', name: 'the orange cat' }],
  'ITTIA': [{ pose: 'walk', coat: 'calico', spot: 'patrol', name: 'the calico' },
            { pose: 'sit', coat: 'cream', tint: 0xa9b6cc, spot: 'benchL', name: 'the grey cat' }],
  'Avision': [{ pose: 'sit', coat: 'cream', spot: 'crt', name: 'the cream cat' },
              { pose: 'sit', coat: 'calico', spot: 'bench', name: 'the calico' },
              { pose: 'stand', coat: 'cream', tint: 0xffa04d, spot: 'desk', lay: true, happy: true, name: 'the happy cat' }],
  'Commit the Change': [{ pose: 'sit', coat: 'cream', tint: 0xc7bde6, spot: 'bench', name: 'the lavender cat' },
                        { pose: 'walk', coat: 'black', spot: 'patrol', name: 'the black cat' }],
  'AntAlmanac': [{ pose: 'sit', coat: 'cream', tint: 0xa9b6cc, spot: 'benchL', name: 'the grey cat' }],
};
const DEFAULT_CATS = [{ pose: 'sit', coat: 'black', spot: 'benchL', name: 'the black cat' }];
function modelCat(S, cfg, anims) {
  // [x, y, z, facing] in the station; a cat model faces +z, so Math.PI faces the main wall
  const spot = {
    bench: [5.2 + .4, BENCH_TOP, -4.4, -Math.PI / 2 + .5],      // on the right bench
    benchL: [-5.2 - .4, BENCH_TOP, -4.4, Math.PI / 2 - .5],     // on the left bench
    patrol: [0, 0, -8.2, Math.PI / 2],                         // strolls along the platform edge
    stand: [-6.2, 0, -3.4, .4],                                // in front of the billboard
    map: [-2.1, 0, -8.5, -.7],                                 // beside the route map, watching the trains
    crt: [RD.CX - .6, crtTop(), -1.76 - RD.back - .05, Math.PI + .5], // on top of the old computer (Avision)
    desk: [RD.NX + .5, 0, -1.76 - RD.back - .2, 0],            // sprawled on the floor under the new computer's desk (Avision)
  }[cfg.spot] || [0, 0, -4, 0];
  const C = chonkyCat(S, spot[0], spot[1], spot[2], spot[3], cfg), patrol = cfg.spot === 'patrol';
  let happy = 0, paused = 0, dir = 1, turn = 0, glee = 1.5;
  // lay: flopped belly-up with its paws in the air, side-on to the platform (the standing model, turned and rolled over)
  if (cfg.lay) C.userData.ready.then(m => {
    m.rotation.set(Math.PI + .55, Math.PI / 2, 0); m.updateMatrixWorld(true);   // tipped a little toward you, to show the belly
    const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), at = C.getWorldPosition(new THREE.Vector3());
    m.position.x -= c.x - at.x; m.position.z -= c.z - at.z; m.position.y -= b.min.y - at.y;
  });
  let gone = false;   // scooped up: it lives in your hotbar as an item now
  anims.push((dt, t) => {
    if (gone) return;
    happy = Math.max(0, happy - dt); paused = Math.max(0, paused - dt);
    C.scale.y = 1 + Math.sin(t * 2.2 + spot[0]) * .015;                                    // breathing
    C.position.y = spot[1] + (happy ? Math.abs(Math.sin(t * 12)) * .08 * Math.min(1, happy) : 0);   // happy hop
    // happy: rocks contentedly and puffs out hearts while you're around
    if (cfg.happy) {
      C.rotation.z = Math.sin(t * 1.6) * .06;
      if (Math.hypot(player.pos.x - (S.position.x + C.position.x), player.pos.z - C.position.z) < 9 && (glee -= dt) < 0) {
        glee = 2.2 + Math.random() * 1.5; burst(S, new THREE.Vector3(C.position.x, C.position.y - .1, C.position.z), 2);
      }
    }
    if (!patrol || paused) return;
    // stroll back and forth along the platform, turning around at each end
    const want = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    if (Math.abs(C.rotation.y - want) > .02) { C.rotation.y += Math.sign(want - C.rotation.y) * Math.min(Math.abs(want - C.rotation.y), dt * 2.5); return; }
    C.position.x += dir * dt * .55; C.position.y = Math.abs(Math.sin(t * 7)) * .025;
    if (Math.abs(C.position.x) > 8) { C.position.x = Math.sign(C.position.x) * 8; dir = -dir; paused = 1.5 + Math.random() * 2; }
  });
  // pet it; while it's still purring, E again scoops it up
  const itemName = cfg.name.replace(/^the /, '').replace(/^./, ch => ch.toUpperCase());
  const scoop = () => {
    gone = true; C.parent?.remove(C);
    const p = new THREE.Vector3(); C.getWorldPosition(p);
    const it = spawnItem(S, { id: `cat-${itemName}-${Math.random().toString(36).slice(2, 6)}`, name: itemName, shape: 'chonky',
      pose: cfg.pose, coat: cfg.coat, tint: cfg.tint ?? null, height: .62, radius: .31, girth: .24, upright: true, ry: C.rotation.y,
      holdScale: .5, holdY: -.1, catLikes: false, catLine: 'The two cats touch noses.', pickupLine: `${itemName} purrs in your arms`,
      desc: `${itemName}, a very good cat.` }, C.position.x, 0, C.position.z);
    pickUp(it); tone(660, .4, .08); setTimeout(() => tone(880, .5, .07), 160);
  };
  C.userData.interact = { get label() { return happy > 0 ? `Pick up ${cfg.name}` : `Pet ${cfg.name}`; }, fn: () => {
    if (happy > 0) return scoop();
    happy = 2.4; paused = Math.max(paused, 3); tone(520, .5, .1); setTimeout(() => tone(440, .8, .08), 220);
    burst(S, new THREE.Vector3(C.position.x, C.position.y + .2, C.position.z), 4);
    const lines = cfg.happy ? [`${cfg.name} rolls over for belly rubs`, 'PRRRRRRRRR', `${cfg.name} is having the best day`, `${cfg.name} kneads the desk happily`]
      : [`${cfg.name} purrs`, `${cfg.name} slow-blinks at you`, `${cfg.name} leans into the pets`, 'prrrrrr…', 'mrrp?'];
    toast(`${lines[Math.floor(Math.random() * lines.length)]}  (E again to pick me up)`);
  } };
  return C;
}
// stat mural: big painted numbers with a label under each (transparent, so the wall shows through)
function muralTex(stats, look, aspect) {
  const H = 256, W = Math.round(H * aspect);
  return canvasTex(W, H, (c, w, h) => {
    const n = stats.length, cw = w / n; c.textAlign = 'center'; c.textBaseline = 'middle';
    stats.forEach((st, k) => {
      const cx = cw * (k + .5);
      let px = 150; c.font = `700 ${px}px ${FONT}`; const mw = c.measureText(st.value).width; if (mw > cw * .88) { px *= cw * .88 / mw; c.font = `700 ${px}px ${FONT}`; }
      c.fillStyle = look.accent; c.fillText(st.value, cx + 7, 100 + 7);
      c.fillStyle = '#fff4dc'; c.fillText(st.value, cx, 100);
      c.font = `600 40px ${FONT}`; c.fillStyle = '#fff4dc'; fitText(c, st.label, cw * .88, 40, 600); c.fillText(st.label, cx, 214);
    });
  });
}
// "the old way": a cluttered corkboard of sticky notes, dog-eared lists and red string — the mess the dashboard replaced
function beforeTex(b, look) {
  return canvasTex(1000, 760, (c, w, h) => {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.fillStyle = '#c99b66'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 900; k++) { c.fillStyle = rnd() < .5 ? 'rgba(90,55,25,.22)' : 'rgba(255,230,190,.2)'; c.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 4, 3 + rnd() * 4); }
    const pin = (x, y, col) => { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(x + 3, y + 4, 11, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(x - 3, y - 3, 4, 0, 7); c.fill(); };
    const card = (x, y, cw, ch, rot, bg, draw) => { c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(-cw / 2 + 6, -ch / 2 + 8, cw, ch); c.fillStyle = bg; c.fillRect(-cw / 2, -ch / 2, cw, ch); draw(cw, ch); c.restore(); };
    const pins = [];
    // printed lists, half crossed out
    (b.lists || []).map(l => l.text || l).forEach((t, k) => {
      const x = 190 + k * 520, y = 330 + k * 40, rot = k ? .05 : -.07;
      card(x, y, 300, 380, rot, '#fbf8f1', (cw, ch) => {
        c.fillStyle = '#2b2118'; c.textAlign = 'left'; c.textBaseline = 'middle'; fitText(c, t, cw - 40, 26); c.fillText(t, -cw / 2 + 20, -ch / 2 + 32);
        for (let r = 0; r < 9; r++) {
          const ly = -ch / 2 + 78 + r * 32, lw = 120 + rnd() * 120; c.fillStyle = '#b9b3a8'; c.fillRect(-cw / 2 + 22, ly, lw, 7);
          if (rnd() < .4) { c.strokeStyle = '#d64545'; c.lineWidth = 4; c.beginPath(); c.moveTo(-cw / 2 + 16, ly + 4); c.lineTo(-cw / 2 + 30 + lw, ly + 2); c.stroke(); c.fillStyle = '#d64545'; c.font = `700 22px ${FONT}`; c.fillText(rnd() < .5 ? '?' : '13', -cw / 2 + 40 + lw, ly + 3); }
        }
      });
      pins.push([x, y - 175, '#e05a5a']);
    });
    // sticky notes scattered over everything
    const NOTE = ['#ffe27a', '#ffb3c7', '#a8e6cf', '#ffd2a1', '#c3b8ff', '#9fd8ff'];
    const spots = [[130, 175], [460, 170], [800, 180], [520, 360], [860, 440], [150, 590], [470, 590], [770, 620]];
    (b.notes || []).map(n => n.text || n).forEach((t, k) => {
      const [x, y] = spots[k % spots.length], rot = (rnd() - .5) * .35;
      card(x, y, 210, 170, rot, NOTE[k % NOTE.length], (cw, ch) => {
        c.fillStyle = 'rgba(0,0,0,.07)'; c.fillRect(-cw / 2, -ch / 2, cw, 24);
        c.fillStyle = '#3a2a1c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 30px ${FONT}`;
        const L = wrap(c, t, cw - 34).slice(0, 3); L.forEach((l, i) => c.fillText(l, 0, 10 + (i - (L.length - 1) / 2) * 36));
      });
      pins.push([x, y - 70, ['#4a7bd6', '#e05a5a', '#f2b84b', '#5fa04e'][k % 4]]);
    });
    // red string tying it all together (and making it worse)
    c.strokeStyle = '#c62f2f'; c.lineWidth = 4; c.beginPath(); pins.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
    pins.forEach(p => pin(...p));
    // tape label up top, and the caption along the bottom
    c.save(); c.translate(w / 2, 46); c.rotate(-.02); c.fillStyle = 'rgba(255,250,235,.92)'; c.fillRect(-250, -34, 500, 68);
    c.fillStyle = '#c62f2f'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, 'BEFORE', 460, 44); c.fillText('BEFORE', 0, 2); c.restore();
    c.fillStyle = '#2b2118'; c.fillRect(0, h - 64, w, 64);
    c.fillStyle = '#fff4dc'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, b.tag || 'the old way', w - 360, 30); c.fillText(b.tag || 'the old way', w / 2 - 90, h - 32);
    c.fillStyle = look.accent; c.fillRect(w - 230, h - 64, 230, 64); c.fillStyle = '#fff'; fitText(c, 'so we built this ▶', 210, 28); c.fillText('so we built this ▶', w - 115, h - 32);
  });
}
// a logo painted on the platform floor: the image's white background is knocked out and the rest tinted one colour
function decalTex(src, tint) {
  const W = 1024, H = 576, tex = canvasTex(W, H, c => c.clearRect(0, 0, W, H));
  const im = new Image(); im.onload = () => {
    const c = tex.image.getContext('2d'), r = Math.min(W / im.width, H / im.height) * .96, iw = im.width * r, ih = im.height * r;
    c.clearRect(0, 0, W, H); c.drawImage(im, (W - iw) / 2, (H - ih) / 2, iw, ih);
    const d = c.getImageData(0, 0, W, H), px = d.data, col = new THREE.Color(tint);
    for (let i = 0; i < px.length; i += 4) {
      const lum = (px[i] + px[i + 1] + px[i + 2]) / 765, a = px[i + 3] / 255 * Math.min(1, (1 - lum) * 2.4);
      px[i] = col.r * 255; px[i + 1] = col.g * 255; px[i + 2] = col.b * 255; px[i + 3] = a * 255;
    }
    c.putImageData(d, 0, 0); tex.needsUpdate = true;
  };
  im.src = src;
  return tex;
}
// LED ticker: one long strip of orange text, scrolled by sliding the texture
function tickerTex(text) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = `700 60px ${FONT}`;
  x.font = font; c.width = Math.min(8192, Math.ceil(x.measureText(text).width) + 40); c.height = 96;
  x.fillStyle = '#120d09'; x.fillRect(0, 0, c.width, 96);
  x.font = font; x.fillStyle = '#ff9a3c'; x.textBaseline = 'middle'; x.fillText(text, 20, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
// TV screen: the video's poster frame with a big play button (plain "DEMO" card until the image loads)
function tvTex(demo, look) {
  let img = null;
  const draw = (c, w, h) => {
    if (img && demo.logo) {
      // a logo: the whole thing on a cream screen with the title under it, and the play button tucked in the corner
      c.fillStyle = '#fff6e4'; c.fillRect(0, 0, w, h);
      const r = Math.min(w * .62 / img.width, h * .6 / img.height), iw = img.width * r, ih = img.height * r; c.drawImage(img, (w - iw) / 2, h * .1, iw, ih);
      c.fillStyle = '#2b2118'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, demo.title || 'DEMO', w * .7, 54); c.fillText(demo.title || 'DEMO', w / 2, h * .84);
      c.save(); c.translate(w - 110, h - 100); c.scale(.62, .62); c.translate(-w / 2, -h / 2); playBtn(c, w, h); c.restore();
      return;
    }
    if (img) { const r = Math.max(w / img.width, h / img.height), iw = img.width * r, ih = img.height * r; c.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih); c.fillStyle = 'rgba(20,14,10,.28)'; c.fillRect(0, 0, w, h); }
    else { c.fillStyle = '#1c1530'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff6e4'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, demo.title || 'DEMO', w * .8, 64); c.fillText(demo.title || 'DEMO', w / 2, h * .78); }
    playBtn(c, w, h);
  };
  const playBtn = (c, w, h) => {
    c.fillStyle = look.accent; c.beginPath(); c.arc(w / 2, h / 2, 74, 0, 7); c.fill();
    c.strokeStyle = '#fff6e4'; c.lineWidth = 8; c.stroke();
    c.fillStyle = '#fff6e4'; c.beginPath(); c.moveTo(w / 2 - 22, h / 2 - 38); c.lineTo(w / 2 + 40, h / 2); c.lineTo(w / 2 - 22, h / 2 + 38); c.closePath(); c.fill();
  };
  const tex = canvasTex(1024, 576, draw);
  const src = demo.poster || (demo.youtube && `https://i.ytimg.com/vi/${demo.youtube}/hqdefault.jpg`);
  if (src) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { img = im; draw(tex.image.getContext('2d'), 1024, 576); tex.needsUpdate = true; }; im.src = src; }
  return tex;
}
// a job can set accent/wall/dado/floor directly on itself (or inside look: {…}); any CSS colour or 0x hex works
const pickLook = j => Object.fromEntries(['accent', 'wall', 'dado', 'floor', 'soft'].filter(k => j[k] != null).map(k => [k, j[k]]));
const PAL_CSS = ['#ff8fab', '#ffc857', '#7fd1c1', '#a5a1f2', '#ff9e6d', '#8fd3ff'];

export function buildSubway() {
  // (loose items live in the world group `g`, not a station: physics positions are world coordinates)
  const g = new THREE.Group(), anims = [], extra = [], walls = [], exhibits = [], looks = [];
  // DZ: how much deeper the platform is than the original 5.2 (the track and train sit DZ further back)
  const N = CONTENT.jobs.length, SP = 46, HW = 15, H = 6.4, TH = 4.3, DZ = 3, FAR = -10.6 - DZ, ZE = -6.9 - DZ, TZ = -8.6 - DZ;
  const stops = CONTENT.jobs.map((_, i) => i * SP);
  const xa = -HW, xb = stops[N - 1] + HW, xm = (xa + xb) / 2, xl = xb - xa;
  const wallCol = (x0, x1, z0, z1) => walls.push({ minx: x0, maxx: x1, minz: Math.min(z0, z1), maxz: Math.max(z0, z1) });
  const info = CONTENT.jobs;

  // ---- shared track bed + tunnel back wall
  box(g, xl, .2, 3.7, xm, -1.4, -8.75 - DZ, 0x2b2540);                                  // pit floor
  for (const z of [-8.2 - DZ, -9.4 - DZ]) box(g, xl, .12, .12, xm, -1.28, z, 0x9aa3b5);      // rails
  for (let x = xa + 1; x < xb; x += 1.1) box(g, .18, .1, 2.0, x, -1.3, -8.8 - DZ, 0x6b4a2e);   // sleepers
  box(g, xl + .4, H, .2, xm, H / 2, FAR - .1, 0x514a8a);                           // track-side wall
  wallCol(xa - .2, xb + .2, FAR - .2, FAR);
  for (let i = 0, x = xa + 1.5; x < xb; x += 2.4, i++) {                           // wall bulbs (they stream past the train windows)
    const b = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), glow(PAL[i % PAL.length], 1.2)); b.position.set(x, 1.9 + Math.sin(i * 1.3) * .35, FAR + .12); g.add(b);
  }

  // ---- tunnels between stations
  for (let i = 0; i < N - 1; i++) {
    const x0 = stops[i] + HW, x1 = stops[i + 1] - HW, cx = (x0 + x1) / 2, len = x1 - x0;
    box(g, len, .2, 3.8, cx, TH + .1, -8.75 - DZ, 0x3a3260);                              // low tunnel ceiling
    box(g, len, TH + 1.3, .06, cx, (TH - 1.3) / 2, ZE + .02, 0x4a4280);              // wall on the platform side of the track
    for (let x = x0 + 1.2; x < x1; x += 2.6) box(g, .3, .3, 3.8, x, TH - .15, -8.75 - DZ, 0x4f4170);    // ribs
    for (let k = 0, x = x0 + .8; x < x1; x += 1.9, k++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), glow(PAL[(k + i) % 6], 1.3)); b.position.set(x, 2.1 + Math.sin(k * 1.7) * .4, ZE - .0); g.add(b);
    }
    const pl = label('~  tunnel  ~', 3, .35, { bg: null, fg: '#e8d9ff', size: .6 }); pl.position.set(cx, 3.2, FAR + .04); g.add(pl);
  }

  // ---- stations
  const ctl = [];                                                                    // per-station data for the train
  stops.forEach((sx, i) => {
    const j = info[i], look = { ...STATION_LOOKS[i % STATION_LOOKS.length], ...pickLook(j), ...(j.look || {}) };
    looks[i] = look;
    const S = new THREE.Group(); S.position.x = sx; g.add(S);
    const solid = (x, z, w, d, ry = 0, top = null) => { const sw = Math.abs(Math.sin(ry)) > .5, W = sw ? d : w, D = sw ? w : d, b = { minx: sx + x - W / 2, maxx: sx + x + W / 2, minz: z - D / 2, maxz: z + D / 2 }; if (top != null) b.top = top; extra.push(b); };
    const hasL = i > 0, hasR = i < N - 1;

    // platform, ceiling, side walls
    box(S, 2 * HW, 1.4, 5.3 + DZ, 0, -.7, -4.35 - DZ / 2, look.floor);
    box(S, 2 * HW, .06, .25, 0, .01, -6.7 - DZ, 0xffc857);                                // safety line
    box(S, 2 * HW, .2, 8.9 + DZ, 0, H + .1, -6.15 - DZ / 2, 0x9a8ac0);
    for (let x = -HW + 3; x < HW; x += 6) box(S, .35, .35, 8.9 + DZ, x, H - .17, -6.15 - DZ / 2, 0x4f4170);
    for (const [side, open] of [[-1, hasL], [1, hasR]]) {
      const wx = side * (HW + .1);
      box(S, .2, H, 5.2 + DZ, wx, H / 2, -4.3 - DZ / 2, look.wall);
      wallCol(sx + (side < 0 ? -HW - .2 : HW), sx + (side < 0 ? -HW : HW + .2), ZE, -1.7);
      if (open) { box(S, .2, H - 3.95, 3.7, wx, (3.95 + H) / 2, -8.75 - DZ, 0x4a4280); }
      else { box(S, .2, H, 3.7, wx, H / 2, -8.75 - DZ, 0x4a4280); wallCol(sx + (side < 0 ? -HW - .2 : HW), sx + (side < 0 ? -HW : HW + .2), FAR, ZE); }
      box(S, .08, 1.0, 5.1 + DZ, side * (HW - .04), .5, -4.3 - DZ / 2, look.dado); box(S, .12, .08, 5.1 + DZ, side * (HW - .06), 1.0, -4.3 - DZ / 2, 0xfffaf4);
    }
    // near wall dressing (over the shared cream wall); station 1 leaves the elevator door clear
    const nz = -1.76;
    if (i === 0) {
      box(S, HW - 1, H, .04, -(HW + 1) / 2, H / 2, nz, look.wall); box(S, HW - 1, H, .04, (HW + 1) / 2, H / 2, nz, look.wall);
      box(S, 2, H - 2.8, .04, 0, (2.8 + H) / 2, nz, look.wall);
      box(S, HW - 1, 1.0, .06, -(HW + 1) / 2, .5, nz - .01, look.dado); box(S, HW - 1, 1.0, .06, (HW + 1) / 2, .5, nz - .01, look.dado);
    } else {
      box(S, 2 * HW, H, .04, 0, H / 2, nz, look.wall); box(S, 2 * HW, 1.0, .06, 0, .5, nz - .01, look.dado);
      wallCol(sx - HW - .2, sx + HW + .2, -1.7, -1.5);
      // a little door back to the elevator
      const D = new THREE.Group(); D.position.set(0, 0, nz - .04); D.rotation.y = Math.PI; S.add(D);
      box(D, 1.9, 2.7, .1, 0, 1.35, 0, 0xf2b84b); box(D, 1.6, 2.4, .1, 0, 1.2, .06, 0xc9ccd1); box(D, .04, 2.4, .12, 0, 1.2, .08, 0x8a8d94);
      const ds = label('↩ ELEVATOR', 1.9, .32, { bg: '#2b2118', fg: '#f2b84b', size: .55 }); ds.position.set(0, 2.95, .02); D.add(ds);
      D.userData.interact = { label: 'Back to the elevator', fn: () => backToElevator() };
    }
    if (!j.before) {   // a story-wall station's billboard already names it, so skip the header over the door
      const sign = label(j.station.toUpperCase(), 4.4, .9, { bg: '#' + new THREE.Color(look.dado).getHexString(), fg: '#fff', size: .55 }); sign.position.set(0, 4.6, nz - .04); sign.rotation.y = Math.PI; S.add(sign);
      const badge = label(String(i + 1), .8, .8, { bg: '#ffc857', fg: '#2b2118', size: .7 }); badge.position.set(-2.85, 4.6, nz - .04); badge.rotation.y = Math.PI; S.add(badge);
    }

    // the big billboard: tap to read the story of this job
    // stations with a "before" board tell their story along the main wall, left to right as you face it:
    // story billboard → the old way → (elevator door) → the demo TV → the team; the screenshots move to the side wall
    const storyWall = !!j.before, BBX = j.billboardX ?? (storyWall || j.redesign ? 8.6 : -8.2), TEAMX = j.teamX ?? (storyWall ? -9.5 : -(HW - 2));
    const bb = new THREE.Group(); bb.position.set(BBX, 3.2, nz - .02); bb.rotation.y = Math.PI; S.add(bb);
    box(bb, 4.9, 2.5, .12, 0, 0, .04, 0x2b2118);
    const bpl = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 2.35), new THREE.MeshBasicMaterial({ map: billboardTex(j, i, look) })); bpl.position.z = .11; bb.add(bpl);
    for (const bx of [-2.2, 2.2]) { const lamp = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), glow(0xfff1a8, 1.4)); lamp.position.set(bx, 1.42, .12); bb.add(lamp); }
    bb.userData.interact = { label: `Read about ${j.station}`, fn: () => showModal({ sub: `Stop ${i + 1}, ${j.dates}`, title: `${j.role} @ ${j.station}`, body: storyText(j), accent: j.accent }) };

    const exhibit = (x, z, r, o) => exhibits.push({ x: sx + x, z, r, accent: look.accent, ...o });
    exhibit(BBX, nz - 1.6, 1.9, { sub: `Stop ${i + 1}, ${j.dates}`, title: `${j.role} @ ${j.station}`, body: j.blurb, hint: 'Click the billboard to open it' });
    const shots = j.screens || [];
    if (!shots.length) {
    // highlights whiteboard (not when the redesign screen needs the wall; the billboard still shows the highlights)
    const wbG = new THREE.Group(); const showBoard = !j.wip && (!j.redesign || j.boardX != null); wbG.visible = showBoard; wbG.position.set(j.boardX ?? 8.2, j.boardY ?? 2.6, nz - .02); wbG.rotation.y = Math.PI; wbG.scale.setScalar(j.boardScale ?? 1); S.add(wbG);
    box(wbG, 4.0, 2.4, .1, 0, 0, .04, 0xc9ccd1);
    const wbp = new THREE.Mesh(new THREE.PlaneGeometry(3.85, 2.2), new THREE.MeshBasicMaterial({ map: boardTex(j, look) })); wbp.position.z = .1; wbG.add(wbp);
    box(wbG, 3.6, .08, .16, 0, -1.22, .1, 0x9aa3b5);
    if (showBoard) wbG.userData.interact = { label: 'Read the highlights', fn: () => showModal({ sub: `${j.station} highlights`, title: j.role, body: (j.highlights || []).map(h => `★ ${h.title}\n${h.body}`).join('\n\n'), accent: j.accent }) };

    // "toolbox" panel, where the station gives it a spot (toolboxX) on the main wall
    if (j.toolboxX != null && j.toolbox?.length) {
      const sp = new THREE.Group(); sp.position.set(j.toolboxX, 3.2, nz - .02); sp.rotation.y = Math.PI; S.add(sp);
      box(sp, 3.7, 2.66, .12, 0, 0, .04, 0x2b2118);
      const spl = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.49), new THREE.MeshBasicMaterial({ map: toolboxTex(j, look) })); spl.position.z = .11; sp.add(spl);
      for (const bx of [-1.5, 1.5]) { const lamp = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), glow(0xfff1a8, 1.4)); lamp.position.set(bx, 1.5, .12); sp.add(lamp); }
      sp.userData.interact = { label: 'Open the toolbox', fn: () => showModal({ sub: `${j.station} toolbox`, title: 'What I worked with', body: j.toolbox.map(t => `★ ${t.name}\n${t.use}`).join('\n\n'), accent: j.accent }) };
    }

    // decorative posters (side walls and beside the door)
    const ptxt = j.posters || ['Ask me about it', 'Coffee first', 'Ship it!'];
    if (j.posters !== false) [[-13.2, 2.6, nz - .03, Math.PI], [13.2, 2.6, nz - .03, Math.PI]].forEach(([x, y, z, ry], k) => {
      const P = new THREE.Group(); P.position.set(x, y, z); P.rotation.y = ry; S.add(P);
      box(P, 1.4, 2.0, .06, 0, 0, 0, 0xfffaf0);
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.78), new THREE.MeshBasicMaterial({ map: posterTex(ptxt[k % ptxt.length], PAL_CSS[(i + k * 2) % 6], '#2b2118', k ? 'a tiny joy' : 'ask me about it') })); pm.position.z = .04; P.add(pm);
    });
    if (j.posters !== false) [-1, 1].forEach((side, k) => {
      if (side < 0 && j.demo) return;                                              // the demo TV hangs here instead
      const P = new THREE.Group(); P.position.set(side * (HW - .08), 2.7, -4.3 - DZ / 2); P.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; S.add(P);
      box(P, 1.4, 2.0, .06, 0, 0, 0, 0xfffaf0);
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.78), new THREE.MeshBasicMaterial({ map: posterTex(ptxt[(k + 2) % ptxt.length], PAL_CSS[(i + k * 2 + 3) % 6], '#2b2118') })); pm.position.z = .04; P.add(pm);
    });
    }

    // framed screenshots: right of the door first, then the right side wall, then the left (unless the demo TV is there)
    const FRAMES = [[3.1, nz - .02, Math.PI], [7.1, nz - .02, Math.PI], [11.1, nz - .02, Math.PI], [HW - .08, -3.7, -Math.PI / 2], [HW - .08, -7.6, -Math.PI / 2]];
    if (!j.demo) FRAMES.push([-(HW - .08), -3.7, Math.PI / 2], [-(HW - .08), -7.6, Math.PI / 2]);
    // a small gallery on the side wall: three up top, the rest staggered underneath
    if (storyWall) FRAMES.splice(0, FRAMES.length, ...[[-3.15, 4.35], [-5.8, 4.35], [-8.45, 4.35], [-4.45, 2.4], [-7.15, 2.4]].map(([z, y]) => [-(HW - .08), z, Math.PI / 2, .78, y]));
    shots.slice(0, FRAMES.length).forEach((sh, k) => {
      const [x, z, ry, sc = 1, fy = 2.95] = FRAMES[k], F = new THREE.Group(); F.position.set(x, fy, z); F.rotation.y = ry; F.scale.setScalar(sc); S.add(F);
      box(F, 3.2, 1.88, .08, 0, 0, 0, 0x2b2118);
      const tex = new THREE.TextureLoader().load(sh.img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(3.04, 1.71), new THREE.MeshBasicMaterial({ map: tex })); pic.position.z = .05; F.add(pic);
      const pl = label(sh.title, 2.0, .3, { bg: look.accent, fg: '#fff', size: .6 }); pl.position.set(0, -1.18, .03); F.add(pl);
      F.userData.interact = { label: `Look at ${sh.title}`, fn: () => showModal({ sub: `${j.station} screenshot`, title: sh.title, body: sh.body || '', image: sh.img, wide: true, accent: j.accent }) };
      exhibit(x + Math.sin(ry) * 1.8, z + Math.cos(ry) * 1.8, 1.8, { sub: `${j.station} screenshot`, title: sh.title, body: sh.body || '', hint: 'Click the frame to see it big' });
    });

    // team corner: a corkboard with the team photo (and any extra ones in team.more) as big polaroids
    if (j.team) {
      // the main photo, with any extras in team.more around it (first: true puts one before it), oldest on the left
      const more = j.team.more || [], pics = [...more.filter(p => p.first), j.team, ...more.filter(p => !p.first)].slice(0, 3), two = pics.length > 1;
      const sc = two ? .88 : 1, gap = .22, ws = pics.map(p => (p.portrait ? 1.6 : 2.5) * sc);
      const bw = two ? ws.reduce((a, b) => a + b, 0) + gap * (pics.length + 1) : 3.5, tx = two && storyWall && j.teamX == null ? -(HW - bw / 2 - .6) : TEAMX;
      const B = new THREE.Group(); B.position.set(tx, 3.0, nz - .02); B.rotation.y = Math.PI; S.add(B);
      box(B, bw, 2.6, .08, 0, 0, 0, 0x6b4a2e); box(B, bw - .2, 2.4, .06, 0, 0, .03, 0xc99560);          // frame + cork
      let cx = -bw / 2 + gap;
      pics.forEach((ph, k) => {
        const px = two ? cx + ws[k] / 2 : 0; cx += ws[k] + gap;
        const pol = new THREE.Group(); pol.position.set(px, two ? [.04, -.04, .02][k % 3] : 0, .08); pol.rotation.z = [-.035, .045, -.02][k % 3]; pol.scale.setScalar(sc); B.add(pol);
        const pp = new THREE.Mesh(new THREE.PlaneGeometry(ph.portrait ? 1.6 : 2.5, 2.2), new THREE.MeshBasicMaterial({ map: polaroidTex(ph) })); pol.add(pp);
        const pin = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), mat([0xff6f6f, 0x6fb3ff, 0xffc857][k % 3])); pin.position.set(0, 1.0, .05); pol.add(pin);
        pol.userData.interact = { label: 'Look at the team photo', fn: () => showModal({ sub: `The ${j.station} team`, title: ph.caption || 'The team', body: ph.body || j.team.body || '', image: ph.img, accent: j.accent, wide: true }) };
      });
      fairy(B, [-bw / 2, 1.32, .1], [bw / 2, 1.32, .1], .3, Math.round(bw * 4.4));
      exhibit(tx, nz - 1.8, 1.9, { sub: `The ${j.station} team`, title: j.team.caption || 'The team', body: j.team.body || '', hint: 'Click a photo to see it big' });
    }

    // sprint line on the right wall: a little metro line of the PRs I shipped, oldest on the left
    if (j.timeline?.length) {
      const T = new THREE.Group(); T.position.set(HW - .08, 0, (nz + ZE) / 2); T.rotation.y = -Math.PI / 2; S.add(T);
      const n = j.timeline.length, span = Math.min(7.4, (nz - ZE) - 2.1), xs = k => n > 1 ? -span / 2 + span * k / (n - 1) : 0;
      const hdr = label('MY SPRINT LINE', 2.6, .36, { bg: '#2b2118', fg: '#ffc857', size: .6 }); hdr.position.set(0, 4.75, .04); T.add(hdr);
      box(T, span + .5, .2, .06, 0, 3.0, .03, 0x2b2118); box(T, span + .4, .12, .07, 0, 3.0, .05, 0xffc857);
      j.timeline.forEach((m, k) => {
        const x = xs(k), up = k % 2 === 0, col = m.star ? '#f2b84b' : PAL_CSS[k % 6];
        const dot = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .06, 20), mat(0x2b2118)); dot.rotation.x = Math.PI / 2; dot.position.set(x, 3.0, .08); T.add(dot);
        const din = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .07, 20), mat(new THREE.Color(col))); din.rotation.x = Math.PI / 2; din.position.set(x, 3.0, .1); T.add(din);
        box(T, .05, .3, .03, x, up ? 3.3 : 2.7, .05, 0x2b2118);
        const C = new THREE.Group(); C.position.set(x, up ? 3.92 : 2.08, .06); C.rotation.z = (k % 3 - 1) * .025; T.add(C);
        box(C, 1.78, 1.0, .04, 0, 0, 0, 0x2b2118);
        const cm = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .92), new THREE.MeshBasicMaterial({ map: sprintTex(m, col) })); cm.position.z = .025; C.add(cm);
        if (m.star) { const st = new THREE.Mesh(puffyStarGeometry(), mat(0xffd166, { emissive: 0xffd166, emissiveIntensity: .5 })); st.scale.setScalar(.16); st.position.set(.82, .45, .06); C.add(st); anims.push((dt) => { st.rotation.z += dt * .8; }); }
        const link = j.repo && m.pr ? `${j.repo}/pull/${m.pr}` : '';
        C.userData.interact = { label: `${m.title} (${m.when})`, fn: () => showModal({ sub: `Sprint line, ${m.when}${m.pr ? ` (PR #${m.pr})` : ''}`, title: m.title, body: m.body || '', link, linkLabel: 'See the pull request ↗', accent: j.accent }) };
        exhibit(HW - 1.7, T.position.z + x, 1.2, { sub: `${m.star ? '★ ' : ''}Sprint line, ${m.when}`, title: m.title, body: m.body || '', hint: m.pr ? `PR #${m.pr}: click the card to open it` : '' });
      });
    }

    // a subway cat, asleep on one of the benches
    for (const cfg of STATION_CATS[j.station] || DEFAULT_CATS) modelCat(S, cfg, anims);

    // stat mural painted across the track
    if (j.stats?.length) {
      const mw = 2 * HW - 4, mh = 2.6, mm = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), new THREE.MeshBasicMaterial({ map: muralTex(j.stats, look, mw / mh), transparent: true }));
      mm.position.set(sx, 4.1, FAR + .03); g.add(mm);
    }

    // arrival ticker scrolling along the top of the near wall
    {
      const tw = 2 * HW - .6, th = .42, msg = j.ticker || `NOW ARRIVING:  ${j.station.toUpperCase()}   ✦   ${j.role}   ✦   ${j.dates}   ✦   `;
      box(S, tw + .12, th + .1, .06, 0, 5.72, nz - .02, 0x1c1713);
      const tt = tickerTex(msg), tm = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), new THREE.MeshBasicMaterial({ map: tt }));
      tt.repeat.x = (tw / th * 96) / tt.image.width; tm.position.set(0, 5.72, nz - .06); tm.rotation.y = Math.PI; S.add(tm);
      anims.push(dt => { tt.offset.x = (tt.offset.x + dt * 150 / tt.image.width) % 1; });
    }

    // tech stack: toy blocks on a little table, each one a pick-up-able item
    if (j.tech?.length) {
      // tx/tz: table centre; rot turns it so the label side faces the room
      const wall = !!j.timeline?.length, tx = wall ? HW - .75 : 0, tz = wall ? (nz + ZE) / 2 : -5.4, rot = wall ? -Math.PI / 2 : 0;
      const T = new THREE.Group(); T.position.set(tx, 0, tz); T.rotation.y = rot; S.add(T);
      box(T, 2.7, .08, .8, 0, .74, 0, 0xd9a066); box(T, 2.74, .04, .84, 0, .79, 0, 0xfff2dc);
      for (const [lx, lz] of [[-1.25, -.32], [1.25, -.32], [-1.25, .32], [1.25, .32]]) box(T, .08, .72, .08, lx, .36, lz, 0xb07a44);
      const tl = label('TECH STACK: take one!', 1.6, .2, { bg: look.accent, fg: '#fff', size: .6 }); tl.position.set(0, .6, .42); T.add(tl);
      solid(tx, tz, 2.7, .8, rot, .82);
      const n = Math.min(j.tech.length, 14), perRow = Math.min(7, n), cs = Math.cos(rot), sn = Math.sin(rot);
      j.tech.slice(0, n).forEach((t, k) => {
        const row = Math.floor(k / 7), col = k % 7, cnt = row ? n - 7 : perRow;
        const a = (col - (cnt - 1) / 2) * .37, d = row ? .2 : (n > 7 ? -.2 : 0);   // along the table, across it
        spawnItem(g, {
          id: `tech-${i}-${k}`, name: t.name, shape: 'tech', plush: t.plush, color: t.color, radius: .17, upright: true,
          ry: rot + (col - 3) * .1, holdScale: 1.1, holdY: -.14, sub: `${j.station} tech stack`, desc: t.use,
          pickupLine: `${t.name}: ${t.use}  (F for more)`, catLikes: false, catLine: 'The cat bats the block across the floor.',
        }, sx + tx + a * cs + d * sn, .82, tz - a * sn + d * cs);
      });
      // under the sprint line the cards already have walk-up text, so only the middle table gets its own
      if (!wall) exhibit(0, -4.4, 1.1, { sub: `${j.station} tech stack`, title: 'Pick one up!', body: 'Each plushie is a tool I used here. Grab one (E), then press F to see what it did.' });
    }

    // route map stand by the platform edge: pick any stop, the train takes you straight there
    {
      const K = new THREE.Group(); K.position.set(-3.2, 0, ZE + .9); S.add(K);
      box(K, .12, 1.25, .12, 0, .62, -.02, 0x2b2118); box(K, .7, .06, .4, 0, .03, -.02, 0x2b2118);
      box(K, 1.5, .98, .08, 0, 1.68, 0, 0x2b2118);
      const mp = new THREE.Mesh(new THREE.PlaneGeometry(1.42, .9), new THREE.MeshBasicMaterial({ map: mapTex(info, i, looks) })); mp.position.set(0, 1.68, .045); K.add(mp);
      const tab = label('MAP', .62, .2, { bg: '#ffc857', fg: '#2b2118', size: .62 }); tab.position.set(0, 2.24, .05); K.add(tab);
      solid(-3.2, ZE + .9, .7, .4);
      K.userData.interact = { label: 'Open the subway map', fn: () => openRouteMap() };
    }

    // demo TV on the left wall: tap to watch the walkthrough video
    if (j.demo) {
      const T = new THREE.Group(); if (storyWall) { T.position.set(-4.2, 2.85, nz - .08); T.rotation.y = Math.PI; } else { T.position.set(-(HW - .1), 3.3, -5.6); T.rotation.y = Math.PI / 2; } T.scale.setScalar(1.3); S.add(T);
      box(T, 3.2, 1.9, .12, 0, 0, 0, 0x1c1713);                                     // bezel
      if (!storyWall) box(T, .5, .06, .3, 0, -1.0, .1, 0x1c1713);                     // little shelf under it
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.69), new THREE.MeshBasicMaterial({ map: tvTex(j.demo, look) })); scr.position.z = .07; T.add(scr);
      const led = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), glow(0xff5a5a, 1.6)); led.position.set(1.48, -.86, .08); T.add(led);
      anims.push((dt, t) => { led.visible = Math.sin(t * 3) > -.3; });
      const tl = label('▶ WATCH THE DEMO', 2.2, .3, { bg: look.accent, fg: '#fff', size: .6 }); tl.position.set(0, storyWall ? -1.2 : 1.18, .02); T.add(tl);   // under it on the main wall, clear of the station sign
      T.userData.interact = { label: `Watch the ${j.station} demo`, fn: () => showModal({
        sub: `${j.station} demo`, title: j.demo.title || `${j.station} demo`, body: j.demo.blurb || '', youtube: j.demo.youtube,
        link: `https://www.youtube.com/watch?v=${j.demo.youtube}`, linkLabel: 'Open on YouTube', accent: j.accent }) };
      if (storyWall) exhibit(-4.2, nz - 1.9, 1.7, { sub: `${j.station} demo`, title: j.demo.title || 'The demo', body: (j.story?.built || j.demo.blurb || ''), hint: 'Click the TV to watch the walkthrough' });
    }

    // "the old way" corkboard in the back-left corner, right beside the demo TV: before, then after
    if (j.before) {
      const B = new THREE.Group(); B.position.set(4.0, 2.85, nz - .06); B.rotation.y = Math.PI; B.scale.setScalar(1.15); S.add(B);
      box(B, 2.62, 2.02, .1, 0, 0, 0, 0x6b4a2e);                                  // wooden frame
      const bp = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.9), new THREE.MeshBasicMaterial({ map: beforeTex(j.before, look) })); bp.position.z = .06; B.add(bp);
      // a couple of loose notes that have peeled off and flutter
      [[.95, -.55, 0xffe27a, .3], [-1.08, .02, 0xffb3c7, -.25]].forEach(([x, y, col, r], k) => {
        const n = new THREE.Mesh(new THREE.PlaneGeometry(.3, .26), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); n.position.set(x, y, .12); n.rotation.z = r; B.add(n);
        anims.push((dt, t) => { n.rotation.x = -.35 - Math.sin(t * 1.7 + k * 2) * .18; });
      });
      const st = j.story || {}, problem = st.problem || j.blurb || '';
      B.userData.interact = { label: 'Look at the old way', fn: () => openCorkboard(j, look.accent) };
      exhibit(4.0, nz - 1.7, 1.6, { sub: `Before the dashboard`, title: 'The old way', body: problem, hint: 'Click the corkboard to look closer' });
    }

    // the website redesign on the main wall, left of the door (which version: see redesign.js)
    if (j.redesign) buildRedesign(j.redesign, { S, sx, nz, accent: look.accent, anims, exhibit, solid, station: j.station });
    // the one-off station pieces (world/stations/): Avision's robot, catalog, paper pile, scanner; ITTIA's toys; AntAlmanac's construction site
    {
      const here = () => Math.abs(player.pos.x - sx) < HW + 1 && player.pos.z > ZE - .5;
      const ao = { sx, nz, HW, accent: look.accent, anims, exhibit, solid, player, here };
      if (j.scraper) avision.scraper(S, ao);
      if (j.catalog) avision.catalog(S, ao, j.catalog);
      if (j.paperPile) avision.paperPile(S, ao);
      if (j.scanner) avision.scanner(S, ao);
      if (j.testWall) ittia.testWall(S, ao);
      if (j.designWall) ittia.designWall(S, ao, j.designWall);
      if (j.queryPlayground) ittia.queryPlayground(S, ao, j.queryPlayground === true ? {} : j.queryPlayground);
      if (j.firstPR) antalmanac.firstPR(S, ao, j.firstPR);
      if (j.wip) antalmanac.construction(S, ao, j.wip);
      if (j.picklistMachine) archwest.picklistMachine(S, ao);
      if (j.reportMailer) archwest.reportMailer(S, ao);
      if (j.house) archwest.house(S, ao);
    }

    // the station's logo painted in the middle of the platform floor
    if (j.floorDecal) {
      const dm = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.96), new THREE.MeshBasicMaterial({ map: decalTex(j.floorDecal, 0xc4b0ff), transparent: true, opacity: .5, depthWrite: false }));
      dm.rotation.x = -Math.PI / 2; dm.position.set(0, .015, -5.9); S.add(dm);
    }

    // the call-center corner (back left): a split-flap board of today's quotas, and a desk phone that rings
    // with callers to book on it. Pretend coworkers keep booking in the background, so the board stays alive.
    if (j.callCenter) {
      const near = (x, z, r) => Math.max(0, 1 - Math.hypot(player.pos.x - (sx + x), player.pos.z - z) / r);   // 1 right here, 0 at r away
      const here = () => Math.abs(player.pos.x - sx) < HW + 1 && player.pos.z > ZE - .5;
      const BX = -11.3, BZ = -8.55, BRY = .45;
      const Q = new THREE.Group(); Q.position.set(BX, 0, BZ); Q.rotation.y = BRY; S.add(Q);
      for (const px of [-1.6, 1.6]) { box(Q, .1, 3.7, .1, px, 1.85, -.05, 0x2b2118); solid(BX + Math.cos(BRY) * px, BZ - Math.sin(BRY) * px, .35, .35); }
      box(Q, 3.62, 1.94, .16, 0, 2.72, 0, 0x2b2118);                                    // the board's housing
      const qt = quotaBoardTex(() => here() && flaps(.05 * near(BX, BZ, 14) + .005));
      const qp = new THREE.Mesh(new THREE.PlaneGeometry(3.46, 1.73), new THREE.MeshBasicMaterial({ map: qt })); qp.position.set(0, 2.72, .085); Q.add(qp);
      const qback = qp.clone(); qback.rotation.y = Math.PI; qback.position.z = -.085; Q.add(qback);   // readable from the train side too
      Q.userData.interact = { label: "Look at today's quotas", fn: () => openQuota({ accent: look.accent }) };
      let tick = 4;
      anims.push(dt => { qt.userData.update(dt); if ((tick -= dt) <= 0) { tick = 5 + Math.random() * 6; tickBookings(); } });

      // the phone, on a little round table in front of the board
      const PX = -9.6, PZ = -7.3, P = new THREE.Group(); P.position.set(PX, 0, PZ); P.rotation.y = .7; S.add(P);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .86, 10), mat(0x2b2118)); leg.position.y = .43; P.add(leg);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(.28, .32, .05, 20), mat(0x2b2118)); foot.position.y = .03; P.add(foot);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .06, 24), mat(0xd9b48a)); top.position.y = .89; P.add(top);
      const ph = new THREE.Group(); ph.position.y = .92; P.add(ph);
      box(ph, .4, .14, .3, 0, .07, 0, 0xe0525a);                                           // body
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .02, 20), mat(0xfff4dc)); dial.rotation.x = -.5; dial.position.set(0, .13, .09); ph.add(dial);
      const hs = new THREE.Group(); hs.position.set(0, .2, -.04); ph.add(hs);              // the handset, resting on its cradle
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .42, 10), mat(0xe0525a)); grip.rotation.z = Math.PI / 2; hs.add(grip);
      for (const ex of [-.19, .19]) box(hs, .1, .07, .12, ex, -.02, 0, 0xc4404a);
      const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 22 }, (_, i) => new THREE.Vector3(-.2 - Math.sin(i * 1.4) * .035, .06 - i * .01, -.12 + Math.cos(i * 1.4) * .035 - i * .006))), 80, .009, 5), mat(0xe0525a));
      ph.add(cord);
      solid(PX, PZ, .85, .85);
      const bell = label('RING RING!', 1.0, .28, { bg: look.accent, fg: '#fff', size: .6 }); bell.position.set(PX, 1.75, PZ); bell.visible = false; S.add(bell);
      let ringing = 0, nextRing = 8, ringT = 0;
      anims.push((dt, t) => {
        if (!ringing) { if (here() && !ui.modal) nextRing -= dt; if (nextRing <= 0) { ringing = 9; ringT = 0; } }
        else {
          ringing = Math.max(0, ringing - dt); ringT -= dt;
          if (ringT <= 0) { ringT = 1.7; if (here()) ring(.13 * near(PX, PZ, 22) + .006); }
          if (!ringing) nextRing = 28 + Math.random() * 22;
        }
        const buzz = ringing && ringT > 1.0;   // rattling while the bell sounds
        hs.position.y = .2 + (buzz ? Math.abs(Math.sin(t * 46)) * .03 : 0); hs.rotation.z = buzz ? Math.sin(t * 52) * .06 : 0;
        bell.visible = !!ringing; bell.position.y = 1.75 + Math.sin(t * 6) * .05;
        bell.rotation.y = Math.atan2(player.pos.x - (sx + PX), player.pos.z - PZ);
        P.userData.interact.label = ringing ? 'Answer the phone' : 'Pick up the phone';
      });
      P.userData.interact = { label: 'Pick up the phone', fn: () => {
        ringing = 0; nextRing = 30 + Math.random() * 20; tone(380, .12, .08);
        openQuota({ call: makeCaller(), accent: look.accent, done: p => { ding(); toast(`Booked with ${p.name} ✓`); } });
      } };
      exhibit(-9.4, -6.2, 2.3, { sub: `The ${j.station} call center`, title: "A day at CLCHC's call center", body: "Callers ask for appointments, and staff book them against each provider's daily quota. That's the job this dashboard was built for. Answer the phone to take a call, or look at the board.", hint: 'The phone rings every so often' });
    }

    // floor props from the job's list (side-wall slots) + shared comfort
    const SLOTS = [[-(HW - .7), -5.6, Math.PI / 2], [HW - .7, -5.6, -Math.PI / 2], [-(HW - .7), -8.4, Math.PI / 2], [HW - .7, -8.4, -Math.PI / 2]];  // backs to the side walls, clear of the platform's safety line
    (j.props || ['desk', 'plant']).slice(0, 4).forEach((p, k) => {
      const s = SLOTS[k], f = STATION_PROPS[p]; if (!f) return;
      f(S, s[0], s[1], s[2], { anims, solid, look, i, j });
    });
    bench(S, -5.2, -4.4, 2.4, 0, PAL[(i + 3) % 6]); solid(-5.2, -4.4, 2.4, .7, 0, BENCH_TOP);
    bench(S, 5.2, -4.4, 2.4, 0, PAL[(i + 5) % 6]); solid(5.2, -4.4, 2.4, .7, 0, BENCH_TOP);
    balloon(S, j.callCenter ? -6.4 : -9.2, j.callCenter ? -4.0 : -7.2, PAL[i % 6], .6, 1.5, anims);   // clear of the quota board balloon(S, 9.2, -7.2, PAL[(i + 2) % 6], .6, 1.9, anims);
    plant(S, -1.9, -2.4, 1.0); plant(S, 1.9, -2.4, 1.0); solid(-1.9, -2.4, .7, .7); solid(1.9, -2.4, .7, .7);
    lantern(S, -5, -6, 4.7, H, PAL[(i * 2) % 6], 0, anims); lantern(S, 5, -6, 4.7, H, PAL[(i * 2 + 1) % 6], 0, anims); lantern(S, 0, -3.6, 5, H, PAL[(i * 2 + 3) % 6], 0, anims);
    ceilingStars(S, -HW, HW, -10.4 - DZ, -1.9, H, 70, 3 + i);
    const L = new THREE.PointLight(0xffe0b0, 30, 0, 2); L.position.set(0, 5.4, -5.6 - DZ / 2); S.add(L);
    const L2 = new THREE.PointLight(0xffe0b0, 10, 0, 2); L2.position.set(0, 3.4, TZ); S.add(L2);
  });

  // ---- the train (two coupled Kenney passenger cars with an open vestibule between
  // them — that gap, not the solid car bodies, is where the player actually rides)
  const train = new THREE.Group(); g.add(train);
  const carBase = modelSize(MODELS.trainCar) || new THREE.Vector3(1.19, 1.65, 2.6);
  const carScale = 2.3 / carBase.y, carLen = carBase.z * carScale, carGap = 1.6, centerDist = carLen + carGap;
  const carW = carBase.x * carScale, carH = carBase.y * carScale, halfW = carW / 2;
  const BACK_Z = TZ - halfW - .08;   // tunnel side, flush with the cars' real width
  box(train, carLen * 2 + carGap, .16, carW * .9, 0, .02, TZ, 0x5a5a76);  // chassis/undercarriage strip, continuous through the vestibule
  train.add(model(MODELS.trainCar, { x: -centerDist / 2, z: TZ, ry: Math.PI / 2, scale: carScale }));
  train.add(model(MODELS.trainCar, { x: centerDist / 2, z: TZ, ry: -Math.PI / 2, scale: carScale }));
  // vestibule railings (so it reads as "stand here", not "void")
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, carH * .62, 6), mat(0xfff3c8)); post.position.set(side * (carGap / 2 - .14), carH * .31, TZ); train.add(post);
    box(train, carGap - .3, .06, .06, 0, carH * .58, TZ + side * (halfW - .08), 0xf2b84b);
  }
  const tl = new THREE.PointLight(0xffe6c0, 14, 0, 2); tl.position.set(0, carH * .8, TZ); train.add(tl);
  const dest = document.createElement('canvas'); dest.width = 640; dest.height = 140;
  const destTex = new THREE.CanvasTexture(dest); destTex.colorSpace = THREE.SRGBColorSpace;
  const destMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .31), new THREE.MeshBasicMaterial({ map: destTex }));
  destMesh.position.set(0, carH * .82, BACK_Z + .03); train.add(destMesh);
  function drawDest(txt) {
    const c = dest.getContext('2d'); c.fillStyle = '#120d09'; c.fillRect(0, 0, 640, 140);
    c.fillStyle = '#ff9a3c'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let fs = 54; c.font = `700 ${fs}px ${FONT}`; while (c.measureText(txt).width > 600) { fs -= 2; c.font = `700 ${fs}px ${FONT}`; }
    c.fillText(txt, 320, 74); destTex.needsUpdate = true;
  }
  const mkBtn = (x, txt, bg) => {
    const b = new THREE.Group(); b.position.set(x, carH * .45, BACK_Z + .03); train.add(b);
    box(b, .5, .5, .08, 0, 0, 0, 0x1c1713);
    const f = label(txt, .36, .36, { bg, fg: '#fff', size: .55 }); f.position.z = .05; b.add(f); return b;
  };
  const btnNext = mkBtn(.42, '▶', '#ff7a45'), btnPrev = mkBtn(-.42, '◀', '#4aa3a2');
  const mapBtn = label('  SUBWAY MAP', 1.1, .32, { bg: '#ffc857', fg: '#2b2118', size: .5 }); mapBtn.position.set(0, carH * .45 + .46, BACK_Z + .04); train.add(mapBtn);
  mapBtn.userData.interact = { label: 'Open the subway map', fn: () => openRouteMap() };

  let idx = 0, moving = false, busy = false;
  train.position.x = stops[0];
  const refresh = () => {
    const nx = info[idx + 1], pv = info[idx - 1];
    drawDest(nx ? `NEXT: ${nx.station}` : 'END OF THE LINE');
    btnNext.userData.interact = nx ? { label: `Ride to ${nx.station}  ▶`, fn: () => trainTo(idx + 1) } : { label: 'End of the line', fn: () => toast("That's the last stop. Try ◀ to head back.") };
    btnPrev.userData.interact = pv ? { label: `◀  Ride back to ${pv.station}`, fn: () => trainTo(idx - 1) } : { label: 'First stop', fn: () => toast('This is the first stop. Try ▶ to go on.') };
  };
  refresh();
  function openRouteMap() {
    const here = Math.max(0, Math.min(N - 1, Math.round(player.pos.x / SP)));
    openMetro(info.map((j, k) => ({ station: j.station, role: j.role, dates: j.dates, accent: looks[k].accent })), here, k => trainTo(k, true));
  }
  // ride to any stop. board: hop the player into the vestibule first (picked from a platform map)
  async function trainTo(next, board = false) {
    if (busy) return;
    const here = Math.max(0, Math.min(N - 1, Math.round(player.pos.x / SP)));
    if (board && here !== idx) { train.position.x = stops[here]; idx = here; refresh(); rebuildStatics(allColliders()); }   // the train should be wherever you're standing
    if (next === idx || next < 0 || next >= N) return; busy = true;
    if (board) {
      const px = player.pos.x - train.position.x;
      if (!(Math.abs(px) < 3.9 && player.pos.z < ZE - .1)) { player.pos.set(train.position.x, 0, TZ); player.vy = 0; player.yaw = 0; player.pitch = 0; toast('All aboard!'); await sleep(350); }
    }
    const px = player.pos.x - train.position.x, inside = Math.abs(px) < 3.9 && player.pos.z < ZE - .1;
    moving = true; rebuildStatics(allColliders()); doorsChime();
    drawDest('DEPARTING…');
    await sleep(400);
    const x0 = train.position.x, x1 = stops[next], dur = 2200 + Math.sqrt(Math.abs(x1 - x0)) * 260;   // long trips don't take much longer
    setShake(.6); tone(90, dur / 1000, .08);
    await anim(dur, t => {
      const nx = x0 + (x1 - x0) * ease(t), dx = nx - train.position.x;
      train.position.x = nx; if (inside) player.pos.x += dx;
    });
    setShake(0); idx = next; refresh(); arrivalChime();
    drawDest(`NOW ARRIVING: ${info[idx].station}`);
    await sleep(500); moving = false; busy = false; rebuildStatics(allColliders());
    toast(`Stop ${idx + 1}: ${info[idx].station}, ${info[idx].role}`);
  }
  async function backToElevator() {
    if (busy) return; busy = true; tone(330, .5, .08);
    train.position.x = stops[0]; idx = 0; moving = false; refresh();
    player.pos.x = 0; player.pos.y = 0; player.pos.z = -2.6; player.yaw = 0; player.vy = 0;
    await sleep(300); busy = false; rebuildStatics(allColliders()); toast('Back at the first stop. The elevator is right there.');
  }
  const edge = (x0, x1) => ({ minx: x0, maxx: x1, minz: ZE - .22, maxz: ZE });
  const built = {
    group: g, exhibits, update: (dt, t) => anims.forEach(f => f(dt, t)),
    colliders() {
      const tx = train.position.x, c = walls.concat(extra); c.push({ roof: H - .2 });
      c.push(edge(xa, tx - 1.5), edge(tx + 1.5, xb));
      if (moving) c.push(edge(tx - 1.5, tx + 1.5));  // no doors on the open vestibule, but nobody steps off (or on) mid-ride
      c.push({ minx: tx - 4.1, maxx: tx - 3.85, minz: -10.3 - DZ, maxz: -7 - DZ }, { minx: tx + 3.85, maxx: tx + 4.1, minz: -10.3 - DZ, maxz: -7 - DZ });
      c.push({ minx: tx - 4, maxx: tx + 4, minz: -10.4 - DZ, maxz: -10.1 - DZ });
      // the two car bodies are solid — block them so the player rides in the open vestibule, not inside the mesh
      c.push({ minx: tx - centerDist / 2 - carLen / 2, maxx: tx - centerDist / 2 + carLen / 2, minz: TZ - halfW, maxz: TZ + halfW });
      c.push({ minx: tx + centerDist / 2 - carLen / 2, maxx: tx + centerDist / 2 + carLen / 2, minz: TZ - halfW, maxz: TZ + halfW });
      return c;
    },
  };
  return built;
}

/* station props: (parent, x, z, ry, ctx). Each is built facing +z and rotated to face the room. */
const STATION_PROPS = {
  desk(S, x, z, ry, { solid, j, look }) {
    const dScale = FURNITURE_SCALE, topY = (modelSize(MODELS.desk)?.y || .384) * dScale;
    const D = model(MODELS.desk, { x, z, ry, scale: dScale }); S.add(D);
    D.add(model(MODELS.laptop, { x: -.15, y: topY, z: -.08, ry: 0, scale: 2.2 }));   // screen toward the chair
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .12, 10), mat(0xff8fab)); mug.position.set(.55, topY + .06, -.08); D.add(mug);
    D.add(model(MODELS.deskChair, { x: 0, z: .95, ry: Math.PI, scale: FURNITURE_SCALE }));
    D.userData.interact = { label: 'Use the computer', fn: () => openDesktop(j, look.accent) };
    solid(x, z, 2.2, 2.6, ry);
  },
  whiteboard() {},
  crates(S, x, z, ry, { solid, i }) {
    const C = new THREE.Group(); C.position.set(x, 0, z); C.rotation.y = ry; S.add(C);
    [[-.55, .4, 0], [.5, .4, 0], [0, 1.2, 0]].forEach(([cx, cy, cz], k) => {
      box(C, 1.0, .8, .9, cx, cy, cz, [0xd9a066, 0xe8b87c, 0xc98f55][k]); box(C, 1.02, .12, .92, cx, cy, cz, 0xfff2dc);
      box(C, .3, .3, .02, cx - .2, cy, cz + .46, PAL[(i + k) % 6]);
    });
    solid(x, z, 2.2, 1.2, ry);
  },
  kiosk(S, x, z, ry, { solid, look }) {
    const K = new THREE.Group(); K.position.set(x, 0, z); K.rotation.y = ry; S.add(K);
    box(K, 2.0, 1.0, .8, 0, .5, 0, 0xff8fab); box(K, 2.1, .08, .9, 0, 1.02, 0, 0xfff2dc);
    for (let s = 0; s < 6; s++) box(K, .36, .12, 1.1, -.9 + s * .36, 2.2, .1, s % 2 ? 0xfff2dc : 0xff8fab);
    box(K, .06, 1.2, .06, -1.0, 1.6, .55, 0x6b4a2e); box(K, .06, 1.2, .06, 1.0, 1.6, .55, 0x6b4a2e);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(.09, .07, .16, 10), mat(0xfff2dc)); cup.position.set(.4, 1.15, .15); K.add(cup);
    const sn = label('CAFÉ', 1.2, .3, { bg: '#2b2118', fg: '#ffc857', size: .6 }); sn.position.set(0, 1.4, .42); K.add(sn);
    solid(x, z, 2.2, 1.2, ry);
  },
  rocket(S, x, z, ry, { solid, anims }) {
    const R = new THREE.Group(); R.position.set(x, 0, z); R.rotation.y = ry; S.add(R);
    box(R, 1.2, .3, 1.2, 0, .15, 0, 0xffc857);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.34, .4, 1.7, 12), mat(0xfff6e8)); body.position.y = 1.2; R.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(.34, .6, 12), mat(0xff6f6f)); nose.position.y = 2.35; R.add(nose);
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; const f = box(R, .08, .6, .4, Math.sin(a) * .42, .7, Math.cos(a) * .42, 0xff6f6f); f.rotation.y = a; }
    const win = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), glow(0x8fd3ff, .8)); win.position.set(0, 1.55, .34); R.add(win);
    anims.push((dt, t) => { R.position.y = Math.sin(t * 1.4 + x) * .03; });
    solid(x, z, 1.3, 1.3, ry);
  },
  trophy(S, x, z, ry, { solid, anims }) {
    const T = new THREE.Group(); T.position.set(x, 0, z); T.rotation.y = ry; S.add(T);
    box(T, .9, .9, .9, 0, .45, 0, 0xfff2dc); box(T, .96, .08, .96, 0, .92, 0, 0xc9ccd1);
    const gold = mat(0xf2b84b, { emissive: 0xf2b84b, emissiveIntensity: .25 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(.3, .12, .42, 12), gold); cup.position.y = 1.3; T.add(cup);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .22, 8), gold); stem.position.y = 1.05; T.add(stem);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.13, .025, 6, 12), gold); h.position.set(s * .32, 1.32, 0); T.add(h); }
    const st = new THREE.Mesh(puffyStarGeometry(), mat(0xffe27a, { emissive: 0xffe27a, emissiveIntensity: .4 }));
    st.scale.setScalar(.22); st.position.set(0, 1.85, 0); T.add(st);
    anims.push((dt, t) => { st.rotation.y += dt * 1.2; });
    solid(x, z, 1.1, 1.1, ry);
  },
  shelf(S, x, z, ry, { solid }) { bookshelf(S, x, z, ry, 2.2, 2.3); solid(x, z, 2.2, .75, ry); },
  plant(S, x, z, ry, { solid }) { plant(S, x, z, 1.5); solid(x, z, .8, .8); },
};
