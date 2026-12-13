// The "old way" corkboard up close: the sticky notes and dog-eared lists the dashboard replaced.
// Click one to flip it over and see what fixed it; drag them around and the red string follows.
import { $, TOUCH } from '../core/dom.js';
import { ui, lock } from '../player/player.js';
import { closeModals, showModal } from './ui.js';

const el = $('#cork'), board = $('#corkBoard'), svg = $('#corkString'), hint = $('#corkHint'), demoBtn = $('#corkDemo');
const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const NOTE = ['#ffe27a', '#ffb3c7', '#a8e6cf', '#ffd2a1', '#c3b8ff', '#9fd8ff'], PIN = ['#4a7bd6', '#e05a5a', '#f2b84b', '#5fa04e'];
// where things start (centre, in % of the board) and how much they lean
const NOTE_AT = [[13, 22, -6], [86, 21, 5], [36, 66, 4], [60, 73, -5], [14, 83, 3], [86, 82, -4]];
const LIST_AT = [[18, 51, -4], [82, 51, 3]];
let items = [], flipped = 0;

export function openCorkboard(j, accent) {
  const b = j.before || {}, problem = j.story?.problem || j.blurb || '';
  board.querySelectorAll('.citem').forEach(n => n.remove());
  board.style.setProperty('--cork-accent', accent);
  items = []; flipped = 0; demoBtn.classList.remove('on'); demoBtn.onclick = null;
  const add = (cls, [x, y, r], front, back, pin) => {
    const n = document.createElement('div'); n.className = `citem ${cls}`;
    n.style.cssText = `left:${x}%;top:${y}%;--r:${r}deg`;
    n.innerHTML = `<div class="in"><div class="f">${front}</div>${back ? `<div class="b">${back}</div>` : ''}</div><span class="cpin" style="--p:${pin}"></span>`;
    board.appendChild(n); items.push(n); drag(n, !!back); return n;
  };
  // the problem, typed up on an index card in the middle
  if (problem) add('ccard', [50, 31, -1.5], `<div><b>the problem</b><br>${esc(problem)}</div>`, null, '#e05a5a');
  (b.lists || []).forEach((l, k) => {
    const t = l.text || l, lines = Array.from({ length: 7 }, (_, i) => `<i class="${(i * 5 + k) % 3 === 0 ? 'x' : ''}" style="width:${55 + ((i * 37 + k * 11) % 40)}%"></i>`).join('');
    add('clist', LIST_AT[k % LIST_AT.length], `<div style="width:100%">${esc(t)}${lines}</div>`, l.fix && `<b>✓ FIXED</b>${esc(l.fix)}`, '#e05a5a');
  });
  (b.notes || []).forEach((nt, k) => {
    const n = add('cnote', NOTE_AT[k % NOTE_AT.length], esc(nt.text || nt), nt.fix && `<b>✓ FIXED</b>${esc(nt.fix)}`, PIN[k % PIN.length]);
    n.style.setProperty('--c', NOTE[k % NOTE.length]);
  });
  const total = items.filter(n => n.querySelector('.b')).length;
  hint.textContent = total ? `${TOUCH ? 'Tap' : 'Click'} a note to see what replaced it, or drag notes around. 0 / ${total} fixed` : 'drag notes around';
  board.dataset.total = total;
  // put the corkboard away first: it sits above the video pop-up, which would otherwise open hidden behind it
  if (j.demo?.youtube) demoBtn.onclick = () => (el.classList.remove('on'), showModal({ sub: `${j.station} demo`, title: j.demo.title || 'The demo', body: j.demo.blurb || '', youtube: j.demo.youtube, accent, link: `https://www.youtube.com/watch?v=${j.demo.youtube}`, linkLabel: 'Open on YouTube' }));
  ui.modal = 'cork'; el.classList.add('on'); document.exitPointerLock();
  requestAnimationFrame(string);
}
$('#corkClose').onclick = () => { closeModals(); lock(); };
addEventListener('resize', () => el.classList.contains('on') && string());

// a click flips it; a drag moves it (and doesn't flip)
function drag(n, flips) {
  n.onpointerdown = e => {
    const r = board.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, l0 = parseFloat(n.style.left), t0 = parseFloat(n.style.top);
    let moved = false; n.setPointerCapture(e.pointerId);
    n.onpointermove = m => {
      const dx = m.clientX - x0, dy = m.clientY - y0;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true; n.classList.add('drag');
      n.style.left = `${Math.min(96, Math.max(4, l0 + dx / r.width * 100))}%`; n.style.top = `${Math.min(94, Math.max(6, t0 + dy / r.height * 100))}%`;
      string();
    };
    n.onpointerup = () => {
      n.onpointermove = n.onpointerup = null; n.classList.remove('drag');
      board.appendChild(n);   // whatever you touched last sits on top
      if (!moved && flips) flip(n);
      string();
    };
  };
}
function flip(n) {
  const was = n.classList.contains('flip'); n.classList.toggle('flip');
  if (!was && !n.dataset.seen) { n.dataset.seen = 1; flipped++; }
  const total = +board.dataset.total;
  hint.textContent = flipped >= total ? 'every note has a fix: that’s the dashboard 💜' : `${TOUCH ? 'Tap' : 'Click'} a note to see what replaced it, or drag notes around. ${flipped} / ${total} fixed`;
  if (flipped >= total && demoBtn.onclick) demoBtn.classList.add('on');
}
// red string through every pin, in board order
function string() {
  const r = board.getBoundingClientRect(); svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
  const pts = items.map(n => { const p = n.querySelector('.cpin').getBoundingClientRect(); return [p.left + p.width / 2 - r.left, p.top + p.height / 2 - r.top]; });
  // the string sags a little between pins
  svg.innerHTML = pts.length > 1 ? `<path d="${pts.map(([x, y], k) => k ? `Q${(x + pts[k - 1][0]) / 2},${Math.max(y, pts[k - 1][1]) + 18} ${x},${y}` : `M${x},${y}`).join(' ')}"/>` : '';
}
