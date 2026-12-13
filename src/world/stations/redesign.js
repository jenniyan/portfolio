// The Avision website redesign: an old beige CRT on a cart showing the old site (after its HTTPS warning),
// beside a big modern monitor showing the new one. Aim at the monitor and scroll to read down the page;
// click either computer for the next page. Pages the old site never had come up as a 404 on the CRT.
import * as THREE from 'three';
import { player } from '../../player/player.js';
import { canvasTex, box, label, mat } from '../../core/graphics.js';
import { tone } from '../../audio/tone.js';
import { TOUCH } from '../../core/dom.js';

const imgs = new Map();
// load (once), calling back when ready so a screen can redraw when its picture arrives
const img = (src, cb) => {
  if (!src) return null;
  let im = imgs.get(src);
  if (!im) { im = new Image(); im.src = src; im.cbs = []; im.onload = () => im.cbs.splice(0).forEach(f => f()); imgs.set(src, im); }
  if (cb) ready(im) ? cb() : im.cbs.push(cb);
  return im;
};
const ready = im => im && im.complete && im.naturalWidth > 0;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const slug = n => n.toLowerCase().replace(/\s+/g, '-');
const path = p => p.name === 'Home' ? '' : slug(p.name);
const FONT = 'system-ui, sans-serif';
const screenMat = tex => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });

// the size and spot of everything, in the station's coordinates (shared with the cat that naps on the CRT)
export const RD = { K: 1.45, CX: -9.7, NX: -5.5, back: .85 };
export const crtTop = () => 1.9 * RD.K;

// o: { S, sx, nz, accent, anims, exhibit, solid, station }
export function buildRedesign(r, o) {
  const { S, sx, nz, accent, solid, exhibit } = o, { K, CX, NX } = RD, Z = nz - RD.back;
  const pages = r.pages.filter(p => p.new);
  let k = 0, booted = !r.warning;

  // ---- the old computer: a beige CRT on a little cart, a tower underneath
  const C = new THREE.Group(); C.position.set(CX, 0, Z); C.rotation.y = Math.PI; C.scale.setScalar(K); S.add(C);
  for (const y of [.12, .78]) box(C, 1.5, .06, 1.1, 0, y, 0, 0x8c8478);
  for (const [lx, lz] of [[-.7, -.5], [.7, -.5], [-.7, .5], [.7, .5]]) box(C, .06, .78, .06, lx, .45, lz, 0x6b665e);
  box(C, .45, .55, .9, -.38, .43, 0, 0xd9cfb4); box(C, .3, .03, .02, -.38, .55, .46, 0x8c8478);        // tower and its floppy slot
  box(C, 1.36, 1.08, .78, 0, 1.36, -.06, 0xd9cfb4); box(C, 1.0, .86, .5, 0, 1.36, -.6, 0xcfc4a6);       // the tube's box, and its back
  box(C, 1.14, .88, .04, 0, 1.38, .34, 0x2b2620);                                                      // dark glass surround
  const led = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5fd38d })); led.position.set(.55, .9, .34); C.add(led);
  box(C, 1.1, .05, .36, 0, .83, .42, 0xe3dac2);                                                         // keyboard on the cart's lip
  const OW = 800, OH = 600, oldTex = canvasTex(OW, OH, () => {});
  const os = new THREE.Mesh(new THREE.PlaneGeometry(1.06, .8), screenMat(oldTex)); os.position.set(0, 1.38, .365); C.add(os);
  const drawOld = () => {
    const c = oldTex.image.getContext('2d'), p = pages[k];
    c.fillStyle = '#5a5a5a'; c.fillRect(0, 0, OW, OH); c.textAlign = 'left'; c.textBaseline = 'middle';
    if (!booted) {
      const im = img(r.warning); if (ready(im)) { const w = OW * .86, h = im.naturalHeight * w / im.naturalWidth; c.drawImage(im, (OW - w) / 2, (OH - h) / 2 - 20, w, h); }
      c.fillStyle = '#fff'; c.font = `700 24px ${FONT}`; c.textAlign = 'center'; c.fillText('click to continue to the old site', OW / 2, OH - 50);
    } else {
      c.fillStyle = '#c3c3c3'; c.fillRect(0, 0, OW, 44); c.fillStyle = '#000080'; c.fillRect(4, 4, OW - 8, 36);       // a chunky old title bar
      c.fillStyle = '#fff'; c.font = `700 20px ${FONT}`; c.fillText(`Avision - ${p.old ? p.name : '404 Not Found'}`, 16, 22);
      c.fillStyle = '#fff'; c.fillRect(4, 48, OW - 8, 30); c.fillStyle = '#d64545'; c.font = `600 17px ${FONT}`; c.fillText(`Not secure   http://${r.domain}/${path(p)}`, 12, 64);
      const y0 = 82, h = OH - y0 - 34;
      c.fillStyle = '#fff'; c.fillRect(4, y0, OW - 8, h);
      const im = img(p.old);
      if (p.old && ready(im)) c.drawImage(im, 4, y0, OW - 8, im.naturalHeight * (OW - 8) / im.naturalWidth);
      else if (!p.old) {   // the old site never had this page
        c.fillStyle = '#000'; c.font = `700 38px Times, serif`; c.fillText('Not Found', 30, y0 + 50);
        c.font = `20px Times, serif`; c.fillText(`The requested URL /${path(p)} was not found on this server.`, 30, y0 + 105);
        c.fillStyle = '#888'; c.fillRect(30, y0 + 140, OW - 68, 1);
      }
      c.fillStyle = '#c3c3c3'; c.fillRect(0, OH - 34, OW, 34); c.fillStyle = '#2b2118'; c.font = `600 16px ${FONT}`; c.fillText('Done', 12, OH - 17);
    }
    // the tube: scanlines and darker corners
    c.fillStyle = 'rgba(0,0,0,.13)'; for (let y = 0; y < OH; y += 4) c.fillRect(0, y, OW, 2);
    const v = c.createRadialGradient(OW / 2, OH / 2, OH * .35, OW / 2, OH / 2, OH * .85); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
    c.fillStyle = v; c.fillRect(0, 0, OW, OH);
    oldTex.needsUpdate = true;
  };

  // ---- the new computer: a big slim monitor on a white desk
  const N = new THREE.Group(); N.position.set(NX, 0, Z); N.rotation.y = Math.PI; N.scale.setScalar(K); S.add(N);
  box(N, 2.5, .07, 1.0, 0, .78, 0, 0xfaf7f2);
  for (const lx of [-1.15, 1.15]) box(N, .07, .76, .9, lx, .39, 0, 0xd8d2c8);
  box(N, .5, .03, .32, 0, .83, -.05, 0xc9ccd1); box(N, .08, .45, .06, 0, 1.05, -.12, 0xc9ccd1);          // stand
  box(N, 2.02, 1.18, .05, 0, 1.72, -.08, 0x1c1c22);
  box(N, 1.1, .03, .3, -.1, .81, .3, 0xeeeeee); box(N, .12, .04, .18, .75, .82, .3, 0xeeeeee);           // keyboard and mouse
  const NW = 1600, NH = 900, BAR = 64, VH = NH - BAR, newTex = canvasTex(NW, NH, () => {});
  const ns = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 1.09), screenMat(newTex)); ns.position.set(0, 1.72, -.02); N.add(ns);
  let y = 0, ty = 0, scrolled = false, dirty = true;          // how far down the page, in screen pixels (and where it's easing to)
  const maxY = () => { const im = img(pages[k].new); return ready(im) ? Math.max(0, im.naturalHeight * NW / im.naturalWidth - VH) : 0; };
  const drawNew = () => {
    const c = newTex.image.getContext('2d'), p = pages[k], im = img(p.new);
    c.fillStyle = '#fff'; c.fillRect(0, BAR, NW, VH);
    if (ready(im)) c.drawImage(im, 0, BAR - y, NW, im.naturalHeight * NW / im.naturalWidth);
    // browser chrome with the secure address
    c.fillStyle = '#e8e5ee'; c.fillRect(0, 0, NW, BAR);
    ['#ff6b6b', '#ffc857', '#5fd38d'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(30 + i * 30, BAR / 2, 9, 0, 7); c.fill(); });
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(130, 11, 240, 42, 12); c.fill();
    c.fillStyle = '#2b2118'; c.font = `700 22px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(p.name, 150, BAR / 2 + 1);
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(390, 11, NW - 420, 42, 21); c.fill();
    c.font = `600 21px ${FONT}`; c.fillStyle = '#3c9a5a'; c.fillText('https://', 412, BAR / 2 + 1);
    c.fillStyle = '#2b2118'; c.fillText(`${r.domain}/${path(p)}`, 412 + c.measureText('https://').width, BAR / 2 + 1);
    // a sticky note on the pages I built
    if (p.mine) {
      c.save(); c.translate(NW - 330, BAR + 40); c.rotate(.05);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(8, 10, 280, 170); c.fillStyle = '#ffe27a'; c.fillRect(0, 0, 280, 170);
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(90, -14, 100, 28);
      c.fillStyle = '#2b2118'; c.font = `800 30px ${FONT}`; c.textAlign = 'center';
      const words = (p.mine + '').split(' '), lines = [''];
      words.forEach(w => { const l = lines[lines.length - 1]; if (c.measureText(l + ' ' + w).width > 240 && l) lines.push(w); else lines[lines.length - 1] = (l + ' ' + w).trim(); });
      lines.forEach((l, i) => c.fillText(l, 140, 85 - (lines.length - 1) * 19 + i * 38));
      c.restore(); c.textAlign = 'left';
    }
    // a scrollbar, and a nudge to scroll until someone does
    const m = maxY();
    if (m > 0) {
      const th = Math.max(60, VH * VH / (VH + m)), tY = BAR + (VH - th) * (y / m);
      c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(NW - 16, BAR, 16, VH);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(NW - 14, tY + 2, 12, th - 4, 6); c.fill();
      if (!scrolled) {
        c.font = `800 30px ${FONT}`; const t = TOUCH ? 'drag to explore ⇅' : 'scroll to explore ⇅', w = c.measureText(t).width + 44;
        c.fillStyle = accent; c.beginPath(); c.roundRect(NW - w - 40, NH - 80, w, 54, 27); c.fill();
        c.fillStyle = '#fff'; c.fillText(t, NW - w - 18, NH - 52);
      }
    }
    newTex.needsUpdate = true;
  };
  N.userData.onWheel = dy => { scrolled = true; ty = clamp(ty + dy * 1.6, 0, maxY()); dirty = true; };

  // signs on the wall above each
  const sOld = label('THE OLD SITE', 1.9, .38, { bg: '#2b2118', fg: '#f2b84b', size: .6 }); sOld.position.set(CX + .25, 4.15, nz - .04); sOld.rotation.y = Math.PI; S.add(sOld);
  const sNew = label('THE NEW SITE', 2.2, .38, { bg: accent, fg: '#fff', size: .6 }); sNew.position.set(NX, 3.85, nz - .04); sNew.rotation.y = Math.PI; S.add(sNew);
  solid(CX, Z, 1.6 * K, 1.2 * K); solid(NX, Z, 2.6 * K, 1.1 * K);

  pages.forEach(p => { img(p.old, drawOld); img(p.new, () => { dirty = true; }); }); img(r.warning, drawOld);
  drawOld(); drawNew();
  const next = () => { k = (k + 1) % pages.length; y = ty = 0; dirty = true; drawOld(); tone(660, .08, .05); };
  C.userData.interact = { label: booted ? 'Next page' : 'Continue to the old site', fn: () => {
    if (booted) return next();
    booted = true; C.userData.interact.label = 'Next page'; tone(220, .2, .06); drawOld();
  } };
  N.userData.interact = { label: 'Next page (scroll to explore)', fn: next };
  o.anims.push(dt => {
    if (Math.abs(y - ty) > .5) { y += (ty - y) * Math.min(1, dt * 12); dirty = true; }
    if (dirty && Math.abs(player.pos.x - (sx + NX)) < 20) { dirty = false; drawNew(); }
  });
  exhibit((CX + NX) / 2, nz - 2.6, 2.2, { sub: `${o.station} redesign`, title: 'The old site, and the new one',
    body: 'The old Avision site on an old computer, and the new site on a new one. Aim at the new monitor and scroll to read down the page.',
    hint: 'Click either computer for the next page' });
}
