// Generic screen/overlay UI: the info modal, the toast bubble, and the
// "press E" interact prompt. (The guestbook drawing screen has its own
// feature module — see guestbook.js — since it owns a fair bit of state.)
import { $, TOUCH } from '../core/dom.js';
import { ui, lock } from '../player/player.js';

// pdf: embeds the file in a wider card. download: adds a Download button (its value is the saved filename).
// youtube: a video id, played in a wider card (stopped again when the modal closes).
{ const ol = $('#oldLink'); if (ol && location.host) ol.textContent = `${location.host}/old ↗`; }   // show whatever domain the site is on
const escH = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// accent: a CSS colour (or 0xRRGGBB number) that tints the headings, chips and highlights, e.g. the station's colour.
// plain: show body exactly as typed, no formatting (used for visitors' guestbook notes).
export function showModal({ sub = '', title = '', body = '', link = '', linkLabel = 'Open', image = '', pdf = '', download = '', youtube = '', wide = false, accent = '', plain = false }) {
  $('#modalSub').textContent = sub; $('#modalTitle').textContent = title;
  const mb = $('#modalBody'); mb.innerHTML = plain ? `<p>${escH(body)}</p>` : formatBody(body, link); mb.style.display = body ? '' : 'none';
  mb.classList.toggle('long', body.length > 160);   // anything longer than a line or two reads better left-aligned
  const card = $('#modal .card'); card.style.setProperty('--acc', typeof accent === 'number' ? '#' + accent.toString(16).padStart(6, '0') : accent || 'var(--accent)'); card.scrollTop = 0;
  card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');   // replay the little pop-in
  const a = $('#modalLink'); if (link) { a.href = link; a.textContent = linkLabel; a.style.display = ''; } else a.style.display = 'none';
  const im = $('#modalImg'); if (image) { im.src = image; im.style.display = 'block'; } else im.style.display = 'none';
  const fr = $('#modalPdf'), want = pdf ? pdf + '#view=FitH' : '';
  if (pdf) { if (fr.dataset.src !== want) { fr.src = want; fr.dataset.src = want; } fr.style.display = 'block'; } else fr.style.display = 'none';
  const dl = $('#modalDownload'); if (download && link) { dl.href = link; dl.download = download; dl.style.display = ''; } else dl.style.display = 'none';
  const vid = $('#modalVideo'), vf = vid.querySelector('iframe');
  if (youtube) { vf.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtube)}?autoplay=1&rel=0&playsinline=1`; vid.style.display = 'block'; } else stopVideo();
  $('#modal .card').classList.toggle('wide', !!(pdf || youtube || wide));
  ui.modal = 'modal'; $('#modal').classList.add('on'); document.exitPointerLock();
}
// Turns the plain-text bodies used across the site into readable pieces. Blocks are separated by a blank line:
//   "THE PROBLEM\n..."         an all-caps first line becomes a small coloured heading
//   "★ Title\nbody"            a highlight card
//   "Built with A, B, C."      tech chips
//   "Demo: https://..."        link buttons (one per line; the one already used for the main button is skipped)
//   "Jan 2026 – Jun 2026"      a short date line becomes a small date tag
// Numbers worth noticing (150+, ~95%, 2 → 12, 12 of 13) get a highlighter stroke.
const marks = s => s.replace(/(~?\d[\d,.]*\s?→\s?\d[\d,.]*|\d+ of \d+|~?\d[\d,.]*(?:\+|%))/g, '<mark>$1</mark>');
export function formatBody(text, mainLink = '') {
  return String(text).trim().split(/\n\s*\n/).map(block => {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return '';
    const linkRe = /^([^:]{1,24}):\s*(https?:\/\/\S+)$/;
    if (lines.every(l => linkRe.test(l))) {
      const a = lines.map(l => l.match(linkRe)).filter(m => m[2] !== mainLink);
      return a.length ? `<div class="mlinks">${a.map(m => `<a href="${escH(m[2])}" target="_blank" rel="noopener">${escH(m[1])} ↗</a>`).join('')}</div>` : '';
    }
    const built = lines.length === 1 && lines[0].match(/^Built with (.+?)\.?$/);
    if (built) return `<div class="mchips">${built[1].split(/,\s*/).map(t => `<span>${escH(t)}</span>`).join('')}</div>`;
    if (lines.length === 1 && lines[0].length < 40 && /^(?:[A-Z][a-z]{2,8}\.? )?\d{4}\b/.test(lines[0]) && !/[.!?]$/.test(lines[0])) return `<div class="mdate">${escH(lines[0])}</div>`;
    const para = ls => ls.map(l => marks(escH(l))).join('<br>');
    if (lines[0].startsWith('★')) return `<div class="mhl"><b>${escH(lines[0].replace(/^★\s*/, ''))}</b>${lines.length > 1 ? `<p>${para(lines.slice(1))}</p>` : ''}</div>`;
    if (lines.length > 1 && /^[A-Z][A-Z &'’,]+$/.test(lines[0])) return `<h4>${escH(lines[0])}</h4><p>${para(lines.slice(1))}</p>`;
    return `<p>${para(lines)}</p>`;
  }).join('');
}
function stopVideo() { const vid = $('#modalVideo'); vid.style.display = 'none'; vid.querySelector('iframe').removeAttribute('src'); }
export function closeModals() {
  stopVideo(); ui.modal = null; $('#modal').classList.remove('on'); $('#desk').classList.remove('on'); $('#metro').classList.remove('on'); $('#cork').classList.remove('on'); $('#quota').classList.remove('on');
  $('#deskWin').innerHTML = '';   // also stops a playing demo video
  $('#paint').classList.remove('on'); $('#start').classList.add('on');
  $('#go').textContent = TOUCH ? 'Tap to continue' : 'Click to continue';
  // a clicked demo video (iframe) keeps focus after closing, which blocks the mouse capture: hand it back
  if (document.activeElement?.tagName === 'IFRAME') document.activeElement.blur();
  window.focus();
}
$('#modalClose').onclick = () => { closeModals(); lock(); };

let toastT;
// on touch screens there are no keys: "then E" reads as tap, "Press F" points at the 🔍 button
const keyWord = s => TOUCH ? String(s).replace(/\b[Pp]ress F\b/g, 'Tap 🔍').replace(/\bE\b/g, 'tap') : s;
export function toast(msg) { const t = $('#toast'); t.textContent = keyWord(msg); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }

const promptEl = $('#prompt');
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
// items pass { title, hint } (name as a header, action underneath); everything else is a one-line action
export function showPrompt(label, { title, hint } = {}) {
  const K = TOUCH ? 'Tap' : 'E';
  const html = title ? `<div class="pt">${esc(title)}</div><div class="ph">${esc(hint || '').replace(/^E\b/, `<b>${K}</b>`)}</div>` : `<div class="ph"><b>${K}</b> &nbsp;${esc(label)}</div>`;
  if (promptEl.innerHTML !== html) promptEl.innerHTML = html;
  promptEl.classList.add('on');
}
export function hidePrompt() { promptEl.classList.remove('on'); }
