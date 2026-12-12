// Hover highlight for anything interactable: a crisp yellow outline (pickupable items add their
// soft halo on top, in items.js). It's an extra back-face mesh that share the object's geometry (built the
// first time it's looked at), so no material is touched — Kenney models share theirs.
import * as THREE from 'three';

const OUTLINE_WIDTH = .035;   // wider than the dark ink line (.018) so the yellow rims outside it
function shellMat(width, o) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffd84a, side: THREE.BackSide, fog: false, ...o });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 hlScale = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
    vec3 transformed = position + normalize(normal) * ${width.toFixed(4)} / hlScale;`); };
  m.customProgramCacheKey = () => 'hl' + width;
  return m;
}
const outlineMat = shellMat(OUTLINE_WIDTH);

const built = new WeakMap();   // root -> [shell meshes]
function build(root) {
  const meshes = [];
  (function walk(o) {
    if (o !== root && o.userData.interact) return;   // a nested interactable highlights on its own
    if (o.isMesh && !o.userData.ink && !o.userData.hl && o.geometry?.attributes.normal && !(o.material?.transparent && o.material.opacity < .3)) meshes.push(o);
    o.children.forEach(walk);
  })(root);
  if (!meshes.length) return null;   // model still loading: try again next frame
  const shells = [];
  meshes.forEach(m => { const s = new THREE.Mesh(m.geometry, outlineMat); s.raycast = () => {}; s.userData.hl = true; s.visible = false; m.add(s); shells.push(s); });
  built.set(root, shells);
  return shells;
}

let current = null;
const show = (root, on) => (built.get(root) || (on ? build(root) : null))?.forEach(s => { s.visible = on; });
// called once per frame with the object under the crosshair (or null)
export function updateHighlight(root, dt, t) {
  if (root !== current) { if (current) show(current, false); current = root; }
  if (current) show(current, true);
}
