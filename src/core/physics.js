// Rapier physics: bouncy loose objects (balls, thrown items, gifts).
// Walls and furniture stay as simple boxes for the player; they are mirrored
// here as static colliders.
//
// This module takes everything it needs as function arguments (the list of
// wall colliders, the player's position, the active floor number) instead of
// reaching into world/item state itself — that keeps it a leaf module with
// no dependency on the rest of the game, and means the Rapier CDN fetch below
// can resolve independently of (in parallel with) everything else loading.
let RAPIER = null, pw = null;
try {
  const m = await import('https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.12.0/rapier.es.js');
  RAPIER = m.default; await RAPIER.init(); pw = new RAPIER.World({ x: 0, y: -16, z: 0 }); pw.timestep = 1 / 60;
} catch (e) { console.warn('Rapier unavailable; objects will not be physical', e); pw = null; }
export { RAPIER, pw };

const statics = [];
export const dyn = new Set();
let accum = 0, playerBody = null;

export function rebuildStatics(colliders) {
  if (!pw) return;
  statics.forEach(b => pw.removeRigidBody(b)); statics.length = 0;
  const add = (hx, hy, hz, x, y, z, rest) => { const b = pw.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z)); pw.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setRestitution(rest).setFriction(.6), b); statics.push(b); };
  add(400, .5, 400, 0, -.5, 0, .8);    // floor (wide: the subway line runs 100+ units along x)
  const roof = colliders.reduce((m, c) => Math.max(m, c.roof ?? 0), 0) || 4.6;   // a floor can raise it (the two-story gallery)
  add(400, .5, 400, 0, roof + .5, 0, .5);  // ceiling (just under the room's roof)
  for (const c of colliders) {   // things with a `top` can be landed on; a `bottom` lifts the box off the floor (a loft)
    if (c.minx == null) continue;   // a bare { roof } marker, not a box
    const y0 = c.bottom ?? 0, y1 = c.top ?? Math.max(y0 + 1, 6), hy = (y1 - y0) / 2;
    add((c.maxx - c.minx) / 2, hy, (c.maxz - c.minz) / 2, (c.minx + c.maxx) / 2, y0 + hy, (c.minz + c.maxz) / 2, .6);
  }
}
export function makeBody(x, y, z, r, o = {}) {
  const desc = RAPIER.RigidBodyDesc.dynamic(); if (o.upright) desc.lockRotations();
  const b = pw.createRigidBody(desc.setTranslation(x, y, z).setLinearDamping(o.ld ?? .15).setAngularDamping(o.ad ?? .6).setCcdEnabled(true));
  // a capsule for tall things (r = half their height, o.capsuleR = their girth), so they can lie on their side
  pw.createCollider((o.capsuleR ? RAPIER.ColliderDesc.capsule(Math.max(.01, r - o.capsuleR), o.capsuleR) : RAPIER.ColliderDesc.ball(r)).setRestitution(o.rest ?? .6).setFriction(o.fr ?? .7).setDensity(o.dens ?? 1), b);
  return b;
}
export function stepPhysics(dt, playerPos) {
  if (!pw) return;
  if (!playerBody) { playerBody = pw.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, .9, 0)); pw.createCollider(RAPIER.ColliderDesc.capsule(.55, .3), playerBody); }
  playerBody.setNextKinematicTranslation({ x: playerPos.x, y: playerPos.y + .85, z: playerPos.z });
  accum += Math.min(dt, .05); let n = 0;
  while (accum >= 1 / 60 && n++ < 4) { pw.step(); accum -= 1 / 60; }
  if (accum > 1 / 60) accum = 0;
}
export function syncWorldBodies(activeN) {   // only simulate loose objects on the floor you're on (+ the elevator)
  dyn.forEach(d => { const on = d.owner === 'elev' || d.owner === activeN; if (d.body.isEnabled() !== on) d.body.setEnabled(on); });
}
