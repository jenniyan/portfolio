// Walk-up info cards: a world registers "exhibits" (a spot on the floor + some text),
// and when you stand near one a card slides in at the side of the screen.
// No aiming or clicking needed. A world lists them as `exhibits` on what its builder returns.
import { $ } from '../core/dom.js';
import { ui } from '../player/player.js';
import { formatBody } from './ui.js';

const card = $('#exhibit');
let cur = null;

// exhibit: { x, z, r, sub, title, body, hint }  (world coordinates; r = how close counts as "near")
export function updateExhibits(list, pos) {
  let best = null, bd = Infinity;
  if (list && ui.locked && !ui.modal) for (const e of list) {
    const d = Math.hypot(pos.x - e.x, pos.z - e.z);
    if (d < e.r && d < bd) { bd = d; best = e; }
  }
  if (best === cur) return;
  cur = best;
  if (!best) { card.classList.remove('on'); return; }
  card.querySelector('.es').textContent = best.sub || '';
  card.querySelector('h3').textContent = best.title || '';
  card.querySelector('.eb').innerHTML = formatBody(best.body || '');   // same formatting as the popups (highlighted numbers etc.)
  card.querySelector('.eh').textContent = best.hint || '';
  card.style.setProperty('--ex-accent', best.accent || '#ff7a45');
  card.classList.remove('on'); void card.offsetWidth; card.classList.add('on');   // replay the slide-in
}
