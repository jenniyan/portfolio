// The guest room's "leave your mark" feature: the guestbook API client (notes
// wait for approval at /admin), the note-on-canvas texture used for the wall of
// notes, and the paint-canvas drawing screen itself.
import * as THREE from 'three';
import { $, FONT } from '../core/dom.js';
import { wrap } from '../core/graphics.js';
import { ui, lock } from '../player/player.js';
import { closeModals, toast } from './ui.js';

export const store = {
  // Approved notes from the API; the wall is just empty if it's unreachable.
  async load() {
    try {
      const res = await fetch('/api/notes');
      if (res.ok) return await res.json();
    } catch {}
    return [];
  },
  async submit(note) {
    const res = await fetch('/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(note) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Couldn't send that. Try again?");
  },
};
const PASTELS = ['#fff8e1', '#ffe0e6', '#e0f4ff', '#e6ffe0', '#f0e6ff', '#ffe9cc'];
export function noteTexture(n) {
  const c = document.createElement('canvas'); c.width = 300; c.height = 330; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  g.fillStyle = PASTELS[Math.abs(n.ts | 0) % PASTELS.length]; g.fillRect(0, 0, 300, 330);
  g.fillStyle = '#3b2f2f'; g.font = `600 21px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'top';
  const msg = n.message || '';
  if (n.drawing) {
    const im = new Image(); im.onload = () => { g.drawImage(im, 10, 10, 280, 224); tex.needsUpdate = true; }; im.src = n.drawing;
    wrap(g, msg, 270).slice(0, 2).forEach((l, i) => g.fillText(l, 15, 242 + i * 26));
  } else wrap(g, msg, 270).slice(0, 8).forEach((l, i) => g.fillText(l, 15, 20 + i * 28));
  g.font = `700 19px ${FONT}`; g.fillStyle = '#8a5a3a'; g.textAlign = 'right'; g.fillText('— ' + (n.name || 'anonymous'), 288, 300);
  return tex;
}

/* ---- guestbook drawing UI ---- */
const pc = $('#paintCanvas'), pg = pc.getContext('2d');
const COLORS = ['#2b2118', '#ff7a45', '#f2b84b', '#4aa3a2', '#6c63c9', '#d4333a', '#ffffff'];
let brush = COLORS[0], drawing = false, dirty = false, lastPt = null;
COLORS.forEach((c, i) => { const b = document.createElement('button'); b.className = 'sw' + (i ? '' : ' sel'); b.style.background = c; if (c === '#ffffff') b.style.border = '3px solid #ccc';
  b.onclick = () => { brush = c; document.querySelectorAll('.sw').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); }; $('#swatches').appendChild(b); });
function clearPaint() { pg.fillStyle = '#fff'; pg.fillRect(0, 0, 300, 240); dirty = false; }
function pt(e) { const r = pc.getBoundingClientRect(); return [(e.clientX - r.left) * 300 / r.width, (e.clientY - r.top) * 240 / r.height]; }
pc.addEventListener('pointerdown', e => { drawing = true; lastPt = pt(e); pc.setPointerCapture(e.pointerId); dot(lastPt); });
pc.addEventListener('pointermove', e => { if (!drawing) return; const p = pt(e); pg.strokeStyle = brush; pg.lineWidth = brush === '#ffffff' ? 16 : 5; pg.lineCap = 'round'; pg.beginPath(); pg.moveTo(...lastPt); pg.lineTo(...p); pg.stroke(); lastPt = p; dirty = true; });
pc.addEventListener('pointerup', () => drawing = false);
function dot(p) { pg.fillStyle = brush; pg.beginPath(); pg.arc(p[0], p[1], brush === '#ffffff' ? 8 : 2.5, 0, 7); pg.fill(); dirty = true; }
export function openPaint() { clearPaint(); $('#gMsg').value = ''; ui.modal = 'paint'; $('#paint').classList.add('on'); document.exitPointerLock(); }
$('#gClear').onclick = clearPaint;
$('#gCancel').onclick = () => { closeModals(); lock(); };
$('#gPost').onclick = async () => {
  const name = $('#gName').value.trim().slice(0, 24) || 'anonymous', message = $('#gMsg').value.trim().slice(0, 140);
  if (!dirty && !message) { toast('Draw or write something first!'); return; }
  const post = $('#gPost'); post.disabled = true;
  try {
    await store.submit({ name, message, drawing: dirty ? pc.toDataURL('image/jpeg', .7) : '' });
    closeModals(); lock(); toast("Sent! It'll appear on the wall once approved.");
  } catch (e) { toast(e.message); } // keep the modal open so the drawing isn't lost
  post.disabled = false;
};
$('#gName').addEventListener('keydown', e => e.stopPropagation()); $('#gMsg').addEventListener('keydown', e => e.stopPropagation());
