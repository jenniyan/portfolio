// The live quota board: a little working model of the dashboard built for CLCHC's call center.
// One shared "today": the split-flap sign in the station and the board you open up close both read it,
// pretend staff keep booking in the background, and the desk phone sends you callers to book.
// Every provider here is made up. No real clinic data.
import * as THREE from 'three';
import { $ } from '../../core/dom.js';
import { ui, lock } from '../../player/player.js';
import { closeModals } from '../../ui/ui.js';
import { canvasTex } from '../../core/graphics.js';

const START = [
  { name: 'Dr. Plum',       clinic: 'North', type: 'In-person', goal: 12, booked: 8 },
  { name: 'Dr. Basil',      clinic: 'South', type: 'Telehealth', goal: 10, booked: 6 },
  { name: 'Dr. Clementine', clinic: 'North', type: 'In-person', goal: 14, booked: 13 },
  { name: 'Dr. Juniper',    clinic: 'East',  type: 'Telehealth', goal: 9,  booked: 4 },
  { name: 'Dr. Maple',      clinic: 'South', type: 'In-person', goal: 11, booked: 11 },
  { name: 'Dr. Sage',       clinic: 'East',  type: 'In-person', goal: 8,  booked: 5 },
];
const STAFF = ['Kim', 'Ari', 'Jo', 'Sam'];   // the pretend coworkers booking alongside you
export const quota = { providers: START.map(p => ({ ...p })), log: [], role: 'staff' };
const listeners = new Set();
export const onQuota = f => (listeners.add(f), () => listeners.delete(f));
const changed = (k, who) => listeners.forEach(f => f(k, who));
const clock = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const open = p => p.booked < p.goal;

// +1 / −1 on a provider. Returns an error message, or '' if it went through.
function adjust(k, d, who) {
  const p = quota.providers[k];
  if (d > 0 && !open(p) && who === 'you' && quota.role !== 'manager') return 'Only managers can book past a quota.';
  if (d < 0 && p.booked <= 0) return '';
  p.booked += d;
  quota.log.unshift({ at: clock(), who: who === 'you' ? `you (${quota.role})` : `${who} (staff)`, d, name: p.name });
  quota.log.length = Math.min(quota.log.length, 30);
  changed(k, who); return '';
}

// the pretend coworkers: someone books something every so often; when the day fills up, a fresh one starts
export function tickBookings() {
  const free = quota.providers.map((p, k) => open(p) ? k : -1).filter(k => k >= 0);
  if (free.length <= 1) {
    quota.providers.forEach((p, k) => { p.booked = Math.floor(p.goal * (.2 + Math.random() * .35)); changed(k, 'reset'); });
    quota.log.unshift({ at: clock(), who: '— a new day —', d: 0, name: '' }); return;
  }
  adjust(free[Math.floor(Math.random() * free.length)], 1, STAFF[Math.floor(Math.random() * STAFF.length)]);
}

// ---- the split-flap sign: rows scramble through letters for a moment whenever their numbers change
const COLS = [['PROVIDER', 14], ['CLINIC', 6], ['BOOKED', 6], ['STATUS', 7]];
const FLAP = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789./';
const rowText = p => {
  const left = p.goal - p.booked, status = left <= 0 ? (left < 0 ? 'OVER' : 'FULL') : left <= 2 ? `${left} LEFT` : 'OPEN';
  return [p.name.toUpperCase(), p.clinic.toUpperCase(), `${String(p.booked).padStart(2, '0')}/${p.goal}`, status];
};
export function quotaBoardTex(onFlap) {
  const W = 1024, H = 512, scr = new Map();   // row -> time its scramble ends
  let now = 0, last = quota.providers.map(rowText);
  const draw = (c, w, h) => {
    c.fillStyle = '#16131c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f2b84b'; c.font = `800 34px ui-monospace, Menlo, monospace`; c.textBaseline = 'middle';
    c.fillText("TODAY'S QUOTAS", 28, 38);
    c.fillStyle = '#8f86a8'; c.font = `700 22px ui-monospace, Menlo, monospace`; c.textAlign = 'right'; c.fillText(`● LIVE  ${clock()}`, w - 28, 38); c.textAlign = 'left';
    const cw = 25.5, ch = 46, x0 = 28, rowH = 66, y0 = 120;
    let cx = x0; COLS.forEach(([name, n]) => { c.fillStyle = '#8f86a8'; c.font = `700 19px ui-monospace, Menlo, monospace`; c.fillText(name, cx, 88); cx += (n + 1) * cw; });
    quota.providers.forEach((p, r) => {
      const cols = rowText(p), scrambling = (scr.get(r) || 0) > now, y = y0 + r * rowH;
      let x = x0;
      cols.forEach((txt, ci) => {
        const n = COLS[ci][1];
        for (let i = 0; i < n; i++) {
          let chr = (txt[i] || ' ').toUpperCase();
          if (scrambling && ci >= 2 && Math.random() < .8) chr = FLAP[1 + Math.floor(Math.random() * (FLAP.length - 1))];
          c.fillStyle = '#25212e'; c.fillRect(x + i * cw, y, cw - 3, ch);                    // the flap tile
          c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x + i * cw, y + ch / 2 - 1, cw - 3, 2);   // its hinge
          const full = ci === 3 && (txt === 'FULL' || txt === 'OVER');
          c.fillStyle = full ? '#ff7a6b' : ci === 3 && txt !== 'OPEN' ? '#ffd166' : '#fff4dc';
          c.font = `800 30px ui-monospace, Menlo, monospace`; c.textAlign = 'center'; c.fillText(chr, x + i * cw + (cw - 3) / 2, y + ch / 2 + 1); c.textAlign = 'left';
        }
        x += (n + 1) * cw;
      });
    });
  };
  const tex = canvasTex(W, H, draw);
  const redraw = () => { draw(tex.image.getContext('2d'), W, H); tex.needsUpdate = true; };
  onQuota(k => {
    const t = quota.providers.map(rowText); if (k != null && t[k].join() !== last[k]?.join()) { scr.set(k, now + .55); onFlap?.(); }
    else if (k == null) quota.providers.forEach((_, r) => scr.set(r, now + .55));
    last = t;
  });
  let acc = 0, mins = '';
  // call every frame: redraws only while a row is flipping (and once a minute for the clock)
  tex.userData.update = (dt) => {
    now += dt; acc += dt;
    const flipping = [...scr.values()].some(e => e > now - .05);
    if (flipping && acc > 1 / 20) { acc = 0; redraw(); }
    else if (mins !== clock()) { mins = clock(); redraw(); }
  };
  return tex;
}

// ---- the board up close: book, unbook, switch roles, and watch the version log
const el = $('#quota'), rows = $('#qRows'), logEl = $('#qLog'), callEl = $('#qCall'), roleEl = $('#qRoles');
let caller = null, onDone = null, off = null;
export function openQuota({ call = null, accent, done } = {}) {
  caller = call; onDone = done;
  el.style.setProperty('--q-accent', accent || '#8864be');
  render(); off?.(); off = onQuota(() => render());
  ui.modal = 'quota'; el.classList.add('on'); document.exitPointerLock();
}
$('#qClose').onclick = () => { closeModals(); lock(); };
roleEl.querySelectorAll('button').forEach(b => b.onclick = () => { quota.role = b.dataset.role; render(); });
export function closeQuota() { off?.(); off = null; caller = null; }

function render() {
  roleEl.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.role === quota.role));
  $('#qRoleNote').textContent = { viewer: 'Viewers can look, not touch.', staff: 'Staff tick progress up or down as they book.', manager: 'Managers can also book past a quota.' }[quota.role];
  if (caller) { callEl.className = 'qcall ' + (caller.state || ''); callEl.innerHTML = `<span class="who"> ${caller.who}</span><span class="say">${caller.state === 'ok' ? caller.thanks : caller.state === 'wrong' ? caller.wrongLine : caller.line}</span>`; }
  else callEl.className = 'qcall off';
  rows.innerHTML = '';
  quota.providers.forEach((p, k) => {
    const r = document.createElement('div'), pct = Math.min(100, p.booked / p.goal * 100), left = p.goal - p.booked;
    r.className = 'qrow' + (left <= 0 ? ' full' : '');
    r.innerHTML = `<div class="qn"><b>${p.name}</b><small>${p.clinic} clinic, <i class="${p.type === 'Telehealth' ? 'tele' : ''}">${p.type}</i></small></div>
      <div class="qbar"><span style="width:${pct}%"></span></div><div class="qc">${p.booked} / ${p.goal}${left < 0 ? ` <em>+${-left}</em>` : ''}</div>
      <button class="qb minus" ${quota.role === 'viewer' ? 'disabled' : ''}>−</button><button class="qb plus" ${quota.role === 'viewer' ? 'disabled' : ''}>+1</button>`;
    r.querySelector('.minus').onclick = () => press(k, -1, r);
    r.querySelector('.plus').onclick = () => press(k, 1, r);
    rows.appendChild(r);
  });
  logEl.innerHTML = quota.log.slice(0, 7).map(l => l.d ? `<li><time>${l.at}</time> ${l.who} <b class="${l.d > 0 ? 'up' : 'down'}">${l.d > 0 ? '+1' : '−1'}</b> ${l.name}</li>` : `<li class="day">${l.who}</li>`).join('') || '<li class="day">nothing yet today</li>';
}
function press(k, d, r) {
  const err = adjust(k, d, 'you');
  if (err) { $('#qRoleNote').textContent = err; r.classList.remove('nope'); void r.offsetWidth; r.classList.add('nope'); return; }
  if (caller && caller.state !== 'ok' && d > 0) {
    caller.state = caller.accept(quota.providers[k]) ? 'ok' : 'wrong';
    if (caller.state === 'ok') onDone?.(quota.providers[k]);
  }
  render();
}

// a caller asking for an appointment: sometimes easy, sometimes their first choice is full
export function makeCaller() {
  const ps = quota.providers, openOnes = ps.filter(open), pick = a => a[Math.floor(Math.random() * a.length)];
  const who = pick(['A patient', 'A mom booking for her son', 'A returning patient', 'A new patient', 'A caregiver']);
  const full = ps.filter(p => !open(p)), tele = openOnes.filter(p => p.type === 'Telehealth');
  const r = Math.random();
  if (full.length && r < .4) {
    const want = pick(full), alt = openOnes.filter(p => p.clinic === want.clinic);
    if (alt.length) return { who, line: `“Hi! Could I see ${want.name} today? If they're booked up, anyone at the ${want.clinic} clinic is fine.”`,
      accept: p => p.name === want.name || p.clinic === want.clinic, thanks: '“Perfect, thank you so much! 💜”', wrongLine: `“Hmm, that's not the ${want.clinic} clinic… could you undo that?”` };
  }
  if (tele.length && r < .7) return { who, line: '“Hi! Is anyone free for a telehealth visit today? I can\'t make it in.”',
    accept: p => p.type === 'Telehealth', thanks: '“Oh, that works great. Thank you!”', wrongLine: '“That one\'s in person though… I really need telehealth.”' };
  const want = pick(openOnes.length ? openOnes : ps);
  return { who, line: `“Hi, I'd like to book with ${want.name} today, please.”`, accept: p => p.name === want.name,
    thanks: '“Booked! Thank you, see you then.”', wrongLine: `“Sorry, I asked for ${want.name}…”` };
}
