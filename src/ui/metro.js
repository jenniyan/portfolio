// The route map: every station along one wiggly line. Hover a stop to peek at it,
// click it and the little train scoots along the map, then the real one takes you there.
import { $ } from '../core/dom.js';
import { ui, lock } from '../player/player.js';
import { closeModals } from './ui.js';

const el = $('#metro'), svg = $('#metroSvg'), stopsEl = $('#metroStops'), bubble = $('#metroBubble');
const NS = 'http://www.w3.org/2000/svg', W = 800, H = 280;
const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
let busy = false;

// a smooth curve through the points (Catmull-Rom turned into cubic Béziers)
function curve(p) {
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += ` C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c[0]},${c[1]}`;
  }
  return d;
}
const mk = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); svg.appendChild(n); return n; };

// stops: [{ station, role, dates, accent }], here: index you're at, pick(i): called once the map closes
export function openMetro(stops, here, pick) {
  busy = false; svg.innerHTML = ''; stopsEl.innerHTML = ''; bubble.classList.remove('on');
  const n = stops.length, pts = stops.map((_, i) => [n > 1 ? 90 + (W - 180) * i / (n - 1) : W / 2, i % 2 ? 175 : 105]);
  const d = curve(pts);
  mk('path', { d, class: 'trk-ink' }); mk('path', { d, class: 'trk-bed' }); mk('path', { d, class: 'trk-ties' });
  const path = mk('path', { d, class: 'trk-hit' });
  // how far along the path each stop sits (so the little train can follow the curve)
  const total = path.getTotalLength(), at = pts.map(([x, y]) => { let best = 0, bd = Infinity; for (let s = 0; s <= 240; s++) { const L = total * s / 240, q = path.getPointAtLength(L), dd = (q.x - x) ** 2 + (q.y - y) ** 2; if (dd < bd) { bd = dd; best = L; } } return best; });

  const pct = ([x, y]) => `left:${x / W * 100}%;top:${y / H * 100}%`;
  const train = document.createElement('div'); train.className = 'mtrain'; train.innerHTML = '<svg width="46" height="34" viewBox="0 0 46 34"><rect x="2" y="2" width="42" height="24" rx="7" fill="#2b2118"/><rect x="4" y="4" width="38" height="20" rx="5" fill="#ff7a6b"/><rect x="9" y="8" width="7" height="7" rx="2" fill="#fff4dc"/><rect x="19.5" y="8" width="7" height="7" rx="2" fill="#fff4dc"/><rect x="30" y="8" width="7" height="7" rx="2" fill="#fff4dc"/><circle cx="13" cy="28" r="4" fill="#2b2118"/><circle cx="33" cy="28" r="4" fill="#2b2118"/></svg>'; train.style.cssText = pct(pts[here]); stopsEl.appendChild(train);
  stops.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'mstop' + (i % 2 ? '' : ' up') + (i === here ? ' here' : ''); b.style.cssText = pct(pts[i]) + `;--stop:${s.accent}`;
    b.innerHTML = `<span class="dot">${i + 1}</span><span class="name">${esc(s.station)}</span>`;
    b.onmouseenter = b.onfocus = () => {
      bubble.innerHTML = `<b>${esc(s.station)}</b><span>${esc(s.role)}</span><span>${esc(s.dates)}</span><em>${i === here ? 'you are here ✦' : 'click to ride here ▶'}</em>`;
      bubble.style.cssText = pct(pts[i]) + `;--stop:${s.accent}`; bubble.classList.toggle('below', pts[i][1] < H / 2); bubble.classList.add('on');
    };
    b.onmouseleave = b.onblur = () => bubble.classList.remove('on');
    b.onclick = () => {
      if (busy) return;
      if (i === here) { closeModals(); lock(); return; }
      busy = true; bubble.classList.remove('on'); b.classList.add('picked');
      const L0 = at[here], L1 = at[i], t0 = performance.now(), dur = 380 + Math.abs(i - here) * 160;
      train.classList.toggle('flip', i < here);
      (function step(now) {
        const t = Math.min(1, (now - t0) / dur), e = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2, q = path.getPointAtLength(L0 + (L1 - L0) * e);
        train.style.left = `${q.x / W * 100}%`; train.style.top = `${q.y / H * 100}%`;
        if (t < 1) requestAnimationFrame(step); else setTimeout(() => { closeModals(); lock(); pick(i); }, 120);
      })(t0);
    };
    stopsEl.appendChild(b);
  });
  ui.modal = 'metro'; el.classList.add('on'); document.exitPointerLock();
}
$('#metroClose').onclick = () => { closeModals(); lock(); };
