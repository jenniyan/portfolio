// Procedural "cute, jolly elevator music" (no audio files): jazzy chords, a
// bouncy melody, soft brushes. Every floor plays the same tune with its own
// key, tempo and instrument. Press M to mute.
import { getCtx } from './context.js';
import { toast } from '../ui/ui.js';

export const music = (() => {
  // 8 bars of 8 eighth-notes. Each bar has two chords (2 beats each) and a melody line (MIDI, 0 = rest).
  // Voicings are "rootless" jazz shapes (3rd, 5th/13th, 7th, 9th) that sit above the root.
  const VOI = { maj: [4, 7, 11, 14], min: [3, 7, 10, 14], dom: [4, 9, 10, 14], alt: [4, 9, 10, 13], m6: [3, 7, 9, 14] };
  const LOOP = [
    { h: [{ r: 48, v: 'maj' }, { r: 45, v: 'alt' }], mel: [76, 79, 0, 76, 72, 0, 73, 0] },    // Cmaj7  A7
    { h: [{ r: 50, v: 'min' }, { r: 43, v: 'dom' }], mel: [74, 0, 77, 74, 71, 74, 0, 0] },    // Dm7    G7
    { h: [{ r: 52, v: 'min' }, { r: 45, v: 'alt' }], mel: [76, 0, 79, 83, 81, 0, 76, 73] },   // Em7    A7
    { h: [{ r: 50, v: 'min' }, { r: 43, v: 'dom' }], mel: [74, 77, 0, 81, 79, 0, 77, 0] },    // Dm7    G7
    { h: [{ r: 48, v: 'maj' }, { r: 48, v: 'dom' }], mel: [84, 0, 79, 76, 79, 0, 82, 0] },    // Cmaj7  C7
    { h: [{ r: 53, v: 'maj' }, { r: 53, v: 'm6' }],  mel: [81, 0, 77, 81, 80, 0, 77, 0] },    // Fmaj7  Fm6
    { h: [{ r: 52, v: 'min' }, { r: 45, v: 'alt' }], mel: [79, 0, 76, 0, 81, 79, 76, 73] },   // Em7    A7
    { h: [{ r: 50, v: 'min' }, { r: 43, v: 'dom' }], mel: [74, 0, 77, 0, 79, 77, 76, 74] },   // Dm7    G7
  ];
  const THEMES = {   // swing = how late the off-beat eighths land (.33 is a classic triplet swing)
    elevator: { bpm: 116, tr: 0,  swing: .33, mel: 'vibe',    drums: true },
    '1':      { bpm: 100, tr: 2,  swing: .30, mel: 'bell',    drums: false },   // gallery: music-box
    '2':      { bpm: 124, tr: 5,  swing: .34, mel: 'marimba', drums: true },    // museum
    '3':      { bpm: 104, tr: 7,  swing: .36, mel: 'soft',    drums: true },    // guest room: cosy
    '-1':     { bpm: 130, tr: -2, swing: .31, mel: 'vibe',    drums: true },    // subway
  };
  let ctx, master, lp, bus, timer = null, nextT = 0, step = 0, name = 'elevator', theme = THEMES.elevator, volume = .5, muted = true, noise;   // off by default; press M to turn it on
  const mtof = m => 440 * 2 ** ((m - 69) / 12);
  function ensure() {
    if (ctx) return;
    ctx = getCtx();
    master = ctx.createGain(); master.gain.value = 0; lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000;
    master.connect(lp); lp.connect(ctx.destination);
    bus = ctx.createGain(); bus.connect(master);   // one bus per theme, so an old tune can be silenced instantly
    noise = ctx.createBuffer(1, ctx.sampleRate * .2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function voice(freq, t, dur, { type = 'sine', vol = .1, attack = .004, part = 0, pvol = .4, pdecay = .5 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + .05);
    if (part) {
      const o2 = ctx.createOscillator(), g2 = ctx.createGain(); o2.frequency.value = freq * part;
      g2.gain.setValueAtTime(.0001, t); g2.gain.linearRampToValueAtTime(vol * pvol, t + attack); g2.gain.exponentialRampToValueAtTime(.0001, t + dur * pdecay);
      o2.connect(g2); g2.connect(bus); o2.start(t); o2.stop(t + dur + .05);
    }
  }
  function melody(f, t, e) {
    switch (theme.mel) {
      case 'bell':    voice(f, t, e * 3.2, { vol: .07, part: 2.76, pvol: .35, pdecay: .6 }); break;
      case 'marimba': voice(f, t, e * 1.1, { vol: .1, attack: .002, part: 4, pvol: .5, pdecay: .35 }); break;
      case 'soft':    voice(f, t, e * 1.8, { type: 'triangle', vol: .08 }); break;
      default:        voice(f, t, e * 2.2, { vol: .085, part: 4, pvol: .3, pdecay: .3 });
    }
  }
  function hat(t, vol) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), hp = ctx.createBiquadFilter(); s.buffer = noise; hp.type = 'highpass'; hp.frequency.value = 7000;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .05); s.connect(hp); hp.connect(g); g.connect(bus); s.start(t); s.stop(t + .06);
  }
  function kick(t) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + .12);
    g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.0001, t + .16); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .2);
  }
  function band(t, hz, q, vol, dur) {   // short burst of filtered noise (cymbal / brush)
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + dur + .02);
  }
  function schedule(bar, next, s, t, e) {
    const tr = theme.tr, half = s < 4 ? 0 : 1, ch = bar.h[half];
    if (bar.mel[s]) melody(mtof(bar.mel[s] + tr), t, e);
    // walking bass: root on the chord's first beat, a chromatic approach into the next chord on its second
    if (s % 2 === 0) {
      let n = ch.r;
      if (s % 4 === 2) { const nr = half === 0 ? bar.h[1].r : next.h[0].r; n = nr + (nr >= ch.r ? -1 : 1); }
      voice(mtof(n + tr), t, e * 1.9, { type: 'triangle', vol: .17, attack: .005, part: 2, pvol: .25, pdecay: .4 });
    }
    // piano: syncopated stabs (beat 1, the "and" of 2, the "and" of 3)
    if (s === 0 || s === 3 || s === 5) VOI[ch.v].forEach(i => voice(mtof(ch.r + i + tr), t, e * 2.2, { vol: .026, part: 2, pvol: .3, pdecay: .45, attack: .003 }));
    if (theme.drums) {
      if (s === 0 || s === 2 || s === 3 || s === 4 || s === 6 || s === 7) band(t, 7800, .9, s === 0 || s === 4 ? .026 : .018, .2);   // ride: ding, ding-a, ding...
      if (s === 2 || s === 6) band(t, 9500, 1.2, .03, .04);                    // hi-hat "chick" on 2 and 4
      if (s % 2 === 0) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(48, t + .1); g.gain.setValueAtTime(.045, t); g.gain.exponentialRampToValueAtTime(.0001, t + .13); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .15); }   // feathered kick
      if (s === 3 && bar.mel[7] === 0) band(t, 2600, .8, .014, .09);           // brush ghost note
    }
  }
  function tick() {
    const e = 60 / theme.bpm / 2;
    while (nextT < ctx.currentTime + .5) {
      schedule(LOOP[(step >> 3) % LOOP.length], LOOP[((step >> 3) + 1) % LOOP.length], step & 7, nextT + ((step & 1) ? e * theme.swing : 0), e);
      nextT += e; step++;
    }
  }
  const level = () => muted ? 0 : volume;
  return {
    start() {
      try {
        ensure(); if (ctx.state === 'suspended') ctx.resume();
        if (!timer) { nextT = ctx.currentTime + .1; step = 0; timer = setInterval(tick, 90); }
        master.gain.setTargetAtTime(level(), ctx.currentTime, .4);
      } catch (e) { console.warn('music unavailable', e); }
    },
    // n = floor number, or null while the elevator is moving (muffled)
    floor(n) {
      const want = n == null ? 'elevator' : String(n);
      if (ctx) lp.frequency.setTargetAtTime(n == null ? 650 : 18000, ctx.currentTime, .15);
      if (want === name) return;
      name = want; if (!ctx) { theme = THEMES[want]; return; }
      const now = ctx.currentTime, old = bus;
      old.gain.setTargetAtTime(0, now, .05); setTimeout(() => old.disconnect(), 700);   // silence the old tune, including notes already queued
      bus = ctx.createGain(); bus.connect(master);
      theme = THEMES[want]; step = 0; nextT = now + .3;
    },
    toggle() { muted = !muted; if (ctx) master.gain.setTargetAtTime(level(), ctx.currentTime, .15); toast(muted ? 'Music off (M)' : 'Music on ♪'); },
    get state() { return ctx ? ctx.state : 'not started'; },
  };
})();
