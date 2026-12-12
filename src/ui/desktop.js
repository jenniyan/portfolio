// The desk computer in a station: a little pretend desktop with files to open
// (README, screenshots, the demo video, the tech stack, the repo).
import { $ } from '../core/dom.js';
import { ui, lock } from '../player/player.js';
import { closeModals } from './ui.js';

const el = $('#desk'), icons = $('#deskIcons'), win = $('#deskWin'), title = $('#deskTitle');
const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// the job's story plus its highlights, for the billboard and this computer's README
export const storyText = j => {
  const st = j.story, arc = st ? [st.problem && `THE PROBLEM\n${st.problem}`, st.built && `WHAT WE BUILT\n${st.built}`, st.impact && `WHY IT MATTERS\n${st.impact}`] : [j.blurb];
  return [...arc, ...(j.highlights || []).map(h => `★ ${h.title}\n${h.body}`)].filter(Boolean).join('\n\n');
};

export function openDesktop(j, accent) {
  const files = [{ icon: 'TXT', name: 'README.txt', open: () => text(storyText(j)) }];
  if (j.screens?.length) files.push({ icon: 'IMG', name: 'screenshots', open: () => shots(j.screens) });
  if (j.demo?.youtube) files.push({ icon: 'MP4', name: 'demo.mp4', open: () => video(j.demo) });
  if (j.tech?.length) files.push({ icon: 'TXT', name: 'stack.txt', open: () => stack(j.tech) });
  if (j.repo) files.push({ icon: 'URL', name: 'repo.url', open: () => link(j.repo) });

  el.style.setProperty('--desk-accent', accent);
  title.textContent = `${j.station.toLowerCase().replace(/\s+/g, '-')} — desktop`;
  icons.innerHTML = '';
  files.forEach((f, k) => {
    const b = document.createElement('button'); b.className = 'dicon';
    b.innerHTML = `<span class="ftag">${f.icon}</span><b>${esc(f.name)}</b>`;
    b.onclick = () => { icons.querySelectorAll('.dicon').forEach(x => x.classList.toggle('sel', x === b)); show(f.name, f.open()); };
    icons.appendChild(b);
    if (k === 0) b.click();
  });
  ui.modal = 'desk'; el.classList.add('on'); document.exitPointerLock();
}
$('#deskClose').onclick = () => { closeModals(); lock(); };

function show(name, html) { win.innerHTML = `<div class="wbar"><i></i><i></i><i></i><span>${esc(name)}</span></div><div class="wbody">${html}</div>`; wire(); }
const text = t => `<pre>${esc(t)}</pre>`;
const shots = list => `<div class="shots">${list.map((s, k) => `<figure data-k="${k}"><img src="${esc(s.img)}" alt="${esc(s.title)}" loading="lazy"><figcaption>${esc(s.title)}</figcaption></figure>`).join('')}</div><div class="shot-big"></div>`;
const video = d => `<div class="dvid"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(d.youtube)}?autoplay=1&rel=0&playsinline=1" title="Demo video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
const stack = list => `<ul class="dstack">${list.map(t => `<li><span>${esc(t.icon || '▪')}</span><div><b>${esc(t.name)}</b><br>${esc(t.use)}</div></li>`).join('')}</ul>`;
const link = url => `<p class="dlink">Source code:</p><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${esc(url.replace(/^https?:\/\//, ''))} ↗</a>`;

// screenshots folder: click a thumbnail to see it big (with its caption); click the big one to go back
function wire() {
  const big = win.querySelector('.shot-big'); if (!big) return;
  win.querySelectorAll('.shots figure').forEach(f => f.onclick = () => {
    const img = f.querySelector('img');
    big.innerHTML = `<img src="${img.src}" alt=""><p>${esc(img.alt)} (click to go back)</p>`; big.classList.add('on');
  });
  big.onclick = () => big.classList.remove('on');
}
