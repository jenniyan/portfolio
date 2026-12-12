// Storybook look: toon bands + soft rim light, rounded geometry, ink outlines.
// Pure THREE.js object/material factories — no scene, no game state.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FONT } from './dom.js';

export const GRAD = (() => {
  const t = new THREE.DataTexture(new Uint8Array([85, 150, 205, 255]), 4, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
export function rimify(m) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
      `float rim = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 3.0);
       outgoingLight += vec3(1.0, .82, .62) * rim * .16;
       #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'toonrim'; return m;
}
export const mat = (color, o = {}) => { const { roughness, metalness, flatShading, ...rest } = o; return rimify(new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...rest })); };
// Soft toy look: gentler shading bands, a fuzzy halo at the edges, and fine felt grain.
// grainPerUnit is cells per model unit, since raw model sizes vary wildly.
const PLUSH_GRAD = (() => {
  const t = new THREE.DataTexture(new Uint8Array([150, 185, 220, 255]), 4, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
// boost: optional { sat, bright, white } to liven up a dull model (works on textured and flat-coloured parts alike).
// white lifts only pale, colourless parts (fur baked as light grey) by that factor, leaving coloured parts alone.
export function plushMat(color, grainPerUnit, o = {}, boost = null) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: PLUSH_GRAD, ...o }), grain = grainPerUnit.toFixed(3);
  const sat = (boost?.sat ?? 1).toFixed(3), bright = (boost?.bright ?? 1).toFixed(3), white = (boost?.white ?? 1).toFixed(3);
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vPlushP;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vPlushP = position * ${grain};`);
    s.fragmentShader = 'varying vec3 vPlushP;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(.299, .587, .114)), chroma = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
          float pale = (1.0 - smoothstep(.06, .18, chroma)) * smoothstep(.4, .65, lum);
          c = mix(c, c * ${white}, pale);
          diffuseColor.rgb = min(mix(vec3(lum), c, ${sat}) * ${bright}, vec3(1.0)); }
        diffuseColor.rgb *= .93 + .12 * fract(sin(dot(floor(vPlushP), vec3(12.9898, 78.233, 37.719))) * 43758.5453);`)
      .replace('#include <opaque_fragment>', `float rim = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 2.2);
        outgoingLight += vec3(1.0, .93, .84) * rim * .3;
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `plush${grain}|${sat}|${bright}|${white}`;
  return m;
}
const boxGeoCache = new Map();
export function box(parent, w, h, d, x, y, z, color, o = {}) {
  const r = Math.min(.06, Math.min(w, h, d) / 2.2), key = `${w}|${h}|${d}`;
  let geo = boxGeoCache.get(key);
  if (!geo) { geo = r > .004 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d); boxGeoCache.set(key, geo); }
  const m = new THREE.Mesh(geo, o.material || mat(color, o));
  m.position.set(x, y, z); parent.add(m); return m;
}
// Ink outline thickness, in world units. Divided by each mesh's world scale in the shader
// below so an enlarged model gets the same line as everything else. Small things (food,
// bricks, books) get the thinner line, or the outline swallows them.
const INK_WIDTH = 0.018, INK_WIDTH_SMALL = 0.009, INK_WIDTH_HELD = 0.0025, INK_SMALL_RADIUS = .5;
function makeInk(width) {
  const m = new THREE.MeshBasicMaterial({ color: 0x3a2418, side: THREE.BackSide, fog: false });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 inkScale = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
     vec3 transformed = position + normalize(normal) * ${width.toFixed(4)} / inkScale;`); };
  m.customProgramCacheKey = () => 'ink' + width;
  return m;
}
const inkMat = makeInk(INK_WIDTH), inkMatSmall = makeInk(INK_WIDTH_SMALL), inkMatHeld = makeInk(INK_WIDTH_HELD), inkScaleV = new THREE.Vector3();
// Things in your hands are right in front of the camera, so they need a much finer line.
export function setHeldInk(root, held) {
  root.traverse(o => { if (o.userData.ink) o.material = held ? inkMatHeld : o.userData.inkBase; });
}
export const inks = [];
const INKABLE = new Set(['SphereGeometry', 'TorusGeometry', 'TorusKnotGeometry']);
// `visible` is passed in (rather than read from shared state) so this module
// has no dependency on whoever owns the fast-graphics (Q key) toggle.
export function inkOutlines(root, visible = true) {
  const todo = [];
  root.traverse(m => {
    if (!m.isMesh || m.userData.ink || !m.material.isMeshToonMaterial || m.material.transparent) return;
    const gt = m.geometry, p = gt.parameters || {};
    const ok = gt instanceof RoundedBoxGeometry ? Math.min(p.width, p.height, p.depth) >= .14 : (INKABLE.has(gt.type) && (p.radius || .3) >= .12) || m.userData.inkable;
    if (ok) todo.push(m);
  });
  todo.forEach(m => {
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    m.getWorldScale(inkScaleV);
    const small = m.userData.thinInk || m.geometry.boundingSphere.radius * Math.max(inkScaleV.x, inkScaleV.y, inkScaleV.z) < INK_SMALL_RADIUS;
    const o = new THREE.Mesh(m.geometry, small ? inkMatSmall : inkMat); o.userData.ink = true; o.userData.inkBase = o.material; o.raycast = () => {}; o.visible = visible; m.add(o); inks.push(o); });
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function label(text, w, h, { bg = '#2b2118', fg = '#fff4dc', size = 0.55, weight = 700, ppu = 256, align = 'center' } = {}) {
  const cw = Math.min(2048, Math.round(w * ppu)), ch = Math.round(cw * h / w);
  const tex = canvasTex(cw, ch, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, cw, ch); }
    let fs = ch * size;
    g.font = `${weight} ${fs}px ${FONT}`;
    const maxW = cw * 0.92;
    const mw = g.measureText(text).width;
    if (mw > maxW) { fs *= maxW / mw; g.font = `${weight} ${fs}px ${FONT}`; }
    g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = align;
    g.fillText(text, align === 'center' ? cw / 2 : cw * 0.04, ch / 2 + fs * 0.04);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
}
// a chunky little sign: a rounded slab with its text on the front (built facing +z). lines: one string or several
export function plaque(lines, w, h, { bg = '#1d3a8f', fg = '#fff', slab = 0x1d3a8f, d = .07, size = .5 } = {}) {
  const g = new THREE.Group(); box(g, w, h, d, 0, 0, 0, slab);
  lines = [].concat(lines);
  const tex = canvasTex(Math.round(w * 300), Math.round(h * 300), (c, cw, ch) => {
    cw = c.canvas.width; ch = c.canvas.height;
    c.fillStyle = bg; c.beginPath(); c.roundRect(0, 0, cw, ch, Math.min(cw, ch) * .22); c.fill();
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    const lh = ch / lines.length;
    lines.forEach((t, i) => {
      let fs = lh * size * (i ? .78 : 1); c.font = `800 ${fs}px ${FONT}`;
      const mw = c.measureText(t).width; if (mw > cw * .88) { fs *= cw * .88 / mw; c.font = `800 ${fs}px ${FONT}`; }
      c.globalAlpha = i ? .85 : 1; c.fillText(t, cw / 2, lh * (i + .5) + fs * .05);
    });
    c.globalAlpha = 1;
  });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w - .05, h - .05), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); f.position.z = d / 2 + .004; g.add(f);
  return g;
}
export function wrap(g, text, maxW) {
  const words = text.split(/\s+/), lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur); return lines;
}
