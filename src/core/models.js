// Kenney GLB props: load once, cache, hand out toon-shaded clones that match
// the rest of the scene's storybook look (and pick up ink outlines for free).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mat, plushMat } from './graphics.js';
import { RELAX_ARMS, PLUSH_BONES, PLUSH_PATHS, PLUSH_BOOST } from './assets.js';

const loader = new GLTFLoader();
const cache = new Map(); // path -> { tpl: Object3D (origin at bottom-center), size: Vector3 }
const loading = new Map(); // path -> Promise, so asking twice doesn't fetch twice
const files = new Map();   // file -> Promise<gltf | null>: several paths can share one file
function loadFile(file) {
  if (!files.has(file)) files.set(file, new Promise(resolve => loader.load(file, resolve, undefined, err => { console.error('model load failed:', file, err); resolve(null); })));  // one bad file shouldn't block the whole preload
  return files.get(file);
}

// Rigged models that never animate are cheaper and simpler as plain meshes: pose each vertex
// once, in the root's space, then drop the skeleton. (It also lets them clone and take ink
// outlines like everything else, since neither works on a skinned mesh out of the box.)
// Swing each upper arm down to the character's side, whatever axes its rig happens to use.
function relaxArms(root, pairs) {
  const byName = re => { let f = null; root.traverse(o => { if (!f && o.isBone && re.test(o.name)) f = o; }); return f; };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), turn = new THREE.Quaternion(), pq = new THREE.Quaternion(), bq = new THREE.Quaternion();
  for (const [armRe, elbowRe] of pairs) {
    const arm = byName(armRe), elbow = byName(elbowRe); if (!arm || !elbow) continue;
    root.updateMatrixWorld(true);
    arm.getWorldPosition(a); elbow.getWorldPosition(b);
    const dir = b.sub(a).normalize(), out = new THREE.Vector3(dir.x, 0, dir.z).normalize();
    turn.setFromUnitVectors(dir, out.multiplyScalar(.32).add(new THREE.Vector3(0, -1, 0)).normalize());
    arm.parent.getWorldQuaternion(pq); arm.getWorldQuaternion(bq);
    arm.quaternion.copy(pq.invert().multiply(turn).multiply(bq));
  }
}
function bakeSkinned(root, arms, bones) {
  if (arms) relaxArms(root, arms);
  if (bones) for (const [re, s] of bones) { let b = null; root.traverse(o => { if (!b && o.isBone && re.test(o.name)) b = o; }); b?.scale.multiplyScalar(s); }
  root.updateMatrixWorld(true);
  const skinned = []; root.traverse(o => { if (o.isSkinnedMesh) skinned.push(o); });
  if (!skinned.length) return;
  const p = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3();
  for (const m of skinned) {
    const geo = m.geometry.clone(), pos = geo.attributes.position, nor = geo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      if (nor) { n.fromBufferAttribute(nor, i); q.copy(p).addScaledVector(n, .001); m.applyBoneTransform(i, q).applyMatrix4(m.matrixWorld); }
      m.applyBoneTransform(i, p).applyMatrix4(m.matrixWorld);
      pos.setXYZ(i, p.x, p.y, p.z);
      if (nor) { q.sub(p).normalize(); nor.setXYZ(i, q.x, q.y, q.z); }
    }
    geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight');
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    const flat = new THREE.Mesh(geo, m.material); flat.name = m.name;
    m.parent.remove(m); root.add(flat);
  }
  const empty = o => { let has = false; o.traverse(c => { if (c.isMesh) has = true; }); return !has; };
  root.traverse(o => { if (o !== root) o.children.filter(empty).forEach(c => o.remove(c)); });
  root.children.filter(empty).forEach(c => root.remove(c));
}

// Plushies get felt grain (see plushMat), sized from the model's height: raw model sizes vary wildly.
function markPlush(root) {
  root.updateMatrixWorld(true);
  root.userData.plushHeight = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).y;
}

// Keep one column of a file that has several things standing side by side, judged by where each mesh's centre falls.
function keepColumn(root, column, columns) {
  root.updateMatrixWorld(true);
  const all = new THREE.Box3().setFromObject(root), box = new THREE.Box3(), c = new THREE.Vector3(), drop = [];
  root.traverse(o => { if (o.isMesh && Math.min(columns - 1, Math.floor((box.setFromObject(o).getCenter(c).x - all.min.x) / (all.max.x - all.min.x) * columns)) !== column) drop.push(o); });
  drop.forEach(o => o.parent.remove(o));
}

const MAX_INK_TRIS = 60000;  // an outline redraws its mesh, so very dense parts go without
function toonify(root) {
  root.traverse(o => {
    if (!o.isMesh) return;
    const src = o.material;
    const color = src.color ? src.color.getHex() : 0xffffff;
    const opts = { map: src.map || null, vertexColors: !!src.vertexColors, transparent: !!src.transparent, opacity: src.opacity ?? 1, side: src.side, alphaTest: src.alphaTest || 0 };
    // grain is per unit of this mesh's own (unscaled) vertices, so undo its node scale
    const grain = root.userData.plushHeight && 110 / root.userData.plushHeight * o.getWorldScale(new THREE.Vector3()).x;
    o.material = grain ? plushMat(color, grain, opts, root.userData.plushBoost) : mat(color, opts);
    o.material.name = src.name || '';
    o.geometry.computeBoundingSphere();
    const tris = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    if ((o.geometry.boundingSphere?.radius || 0) > 0.05 && tris < MAX_INK_TRIS) o.userData.inkable = true;  // skip tiny trim so outlines don't get noisy
    o.castShadow = o.receiveShadow = false;
  });
}

// Fetch + cache every path (safe to call more than once; already-cached paths resolve instantly).
export function preload(paths) {
  return Promise.all(paths.map(path => {
    if (loading.has(path)) return loading.get(path);
    const [file, part] = path.split('#');
    const job = loadFile(file).then(gltf => {
      if (!gltf) return;
      const root = part ? gltf.scene.clone(true) : gltf.scene;
      if (part) { const [column, columns] = part.split('/').map(Number); keepColumn(root, column, columns); }
      bakeSkinned(root, RELAX_ARMS[path], PLUSH_BONES[path]);
      if (PLUSH_PATHS.has(path)) { markPlush(root); root.userData.plushBoost = PLUSH_BOOST[path]; }
      toonify(root);
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3(); box.getSize(size);
      const center = new THREE.Vector3(); box.getCenter(center);
      root.position.x -= center.x; root.position.z -= center.z; root.position.y -= box.min.y;  // re-root: bottom-center, like the rest of decor.js
      cache.set(path, { tpl: root, size });
    });
    loading.set(path, job);
    return job;
  }));
}

export const modelSize = path => cache.get(path)?.size;
export const modelReady = path => cache.has(path);

// fit: a number (uniform scale so the largest horizontal footprint dimension matches it)
//   or { x?, y?, z? } target sizes — scale is the smallest ratio among the given axes (fits inside, keeps aspect).
// scaleXYZ: [sx, sy, sz] — explicit non-uniform scale, for things like coupling two vehicle cars to a target length
//   without also inflating their height. Takes priority over fit/scale.
// color: a hex number (recolors every mesh) or { materialName: hex } to recolor only matching sub-materials
//   (e.g. a lamp's shade without also tinting its metal pole) — see each GLB's material names via toonify's `.name`.
export function model(path, { x = 0, y = 0, z = 0, ry = 0, scale = 1, fit = null, scaleXYZ = null, color = null } = {}) {
  const holder = new THREE.Group(); holder.position.set(x, y, z); holder.rotation.y = ry;
  const entry = cache.get(path);
  if (!entry) return holder; // not preloaded — caller forgot to list it; fail soft with an empty slot
  const inst = entry.tpl.clone(true);
  if (scaleXYZ) {
    inst.scale.set(...scaleXYZ);
  } else {
    let s = scale;
    if (typeof fit === 'number') s = fit / Math.max(entry.size.x, entry.size.z);
    else if (fit) {
      const ratios = [];
      if (fit.x) ratios.push(fit.x / entry.size.x);
      if (fit.y) ratios.push(fit.y / entry.size.y);
      if (fit.z) ratios.push(fit.z / entry.size.z);
      s = Math.min(...ratios);
    }
    inst.scale.setScalar(s);
  }
  // The template's re-rooting offset (see preload) was measured at scale 1, and an object's
  // own scale doesn't apply to its own position — scale it too, or enlarged models drift off their spot.
  inst.position.multiply(inst.scale);
  if (color != null) {
    inst.traverse(o => {
      if (!o.isMesh) return;
      const hex = typeof color === 'number' ? color : color[o.material.name];
      if (hex != null) { o.material = o.material.clone(); o.material.color.setHex(hex); }
    });
  }
  holder.add(inst);
  holder.userData.size = new THREE.Vector3(entry.size.x * inst.scale.x, entry.size.y * inst.scale.y, entry.size.z * inst.scale.z);
  return holder;
}
