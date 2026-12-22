/**
 * The Thames in the playing field: river buses, launches, tugs with their
 * lighters, rafts moored in mid-stream and HMS Belfast above Tower Bridge.
 * river() places them between the bridges and returns the animation of the two
 * lanes under way. Uses kit.js, the levels in ground.js and ./forms.js.
 */
import { Bake, G } from '../../kit.js';
import { WATER_H as WY } from '../../ground.js';
import { C } from './forms.js';

// ---- boats, each built in its own frame: bow towards +x, keel on the water ----

function wake(p, x, w) {
  for (const s of [-1, 1]) p.add(G.box(0.5, 0.004, 0.03), '#c9dad6', { at: [x - 0.22, 0.004, s * (w / 2 + 0.05)], rot: [0, s * 0.2, 0], mat: 'paint' });
  p.add(G.box(0.3, 0.004, w * 0.7), '#b3c8c5', { at: [x - 0.14, 0.003, 0], mat: 'paint' });
}

// a Thames river bus
function clipper(p, v) {
  const hull = v % 2 ? '#17335f' : '#1c4d7a';
  const white = '#f1f3f2';
  for (const s of [-1, 1]) p.add(G.extrude([[-0.72, 0], [0.5, 0], [0.8, 0.09], [0.52, 0.1], [-0.72, 0.1]], 0.09), hull, { at: [0, -0.01, s * 0.11], mat: 'paint' });
  p.add(G.box(1.36, 0.03, 0.32), white, { at: [-0.06, 0.1, 0], mat: 'paint' });
  p.add(G.box(0.96, 0.1, 0.28, { base: true }), white, { at: [0, 0.11, 0], mat: 'paint' });
  for (const s of [-1, 1]) p.add(G.box(0.88, 0.05, 0.004), C.warm, { at: [0, 0.165, s * 0.142], mat: 'glow' });
  p.add(G.box(0.004, 0.05, 0.22), '#263445', { at: [0.482, 0.165, 0], mat: 'paint' });
  p.add(G.box(0.98, 0.014, 0.3, { base: true }), hull, { at: [-0.02, 0.21, 0], mat: 'paint' });
  p.add(G.box(0.2, 0.05, 0.2, { base: true }), white, { at: [0.3, 0.222, 0], mat: 'paint' });
  p.add(G.box(0.24, 0.012, 0.26, { base: true }), '#d7261e', { at: [-0.6, 0.115, 0], mat: 'paint' });
  wake(p, -0.75, 0.3);
}

function tug(p) {
  p.add(G.extrude([[-0.26, 0], [0.2, 0], [0.3, 0.1], [0.2, 0.11], [-0.26, 0.11]], 0.2, { bevel: 0.02 }), '#23262b', { at: [0, -0.01, 0], mat: 'paint' });
  p.add(G.box(0.5, 0.02, 0.2), '#a8322a', { at: [-0.02, 0.1, 0], mat: 'paint' });
  p.add(G.box(0.17, 0.1, 0.14, { base: true }), '#e9e2cf', { at: [0.02, 0.11, 0], mat: 'paint' });
  p.add(G.box(0.175, 0.035, 0.145), C.warm, { at: [0.02, 0.175, 0], mat: 'glow' });
  p.add(G.box(0.2, 0.012, 0.16, { base: true }), '#3a3f46', { at: [0.02, 0.21, 0], mat: 'paint' });
  p.add(G.cyl(0.03, 0.035, 0.1, 8, { base: true }), '#a8322a', { at: [-0.1, 0.11, 0], mat: 'paint' });
  p.add(G.cyl(0.032, 0.032, 0.02, 8, { base: true }), '#1b1d21', { at: [-0.1, 0.21, 0], mat: 'paint' });
  wake(p, -0.28, 0.2);
}

// a lighter: the flat Thames barge, laden with containers or gravel
function lighter(p, cargo) {
  p.add(G.extrude([[-0.4, 0], [0.34, 0], [0.42, 0.09], [-0.44, 0.09]], 0.3, { bevel: 0.015 }), '#5d4335', { at: [0, -0.01, 0], mat: 'paint' });
  p.add(G.box(0.74, 0.012, 0.24), '#3b2c25', { at: [0, 0.085, 0], mat: 'paint' });
  if (cargo) {
    for (let i = 0; i < 3; i++) p.add(G.box(0.2, 0.09, 0.2, { base: true }), ['#e2b53a', '#d9a02e', '#2f6f9a'][(i + cargo) % 3], { at: [-0.24 + i * 0.235, 0.085, 0], mat: 'paint' });
  } else {
    p.add(G.box(0.62, 0.05, 0.2, { base: true }), '#9a8f7c', { at: [0, 0.085, 0], mat: 'paint' });
    p.add(G.box(0.4, 0.03, 0.14, { base: true }), '#aba08c', { at: [0.02, 0.135, 0], mat: 'paint' });
  }
}

function launch(p, v) {
  const paint = v % 2 ? '#f1f3f2' : '#e9e2cf';
  p.add(G.extrude([[-0.24, 0], [0.16, 0], [0.3, 0.09], [0.16, 0.1], [-0.24, 0.1]], 0.16, { bevel: 0.02 }), paint, { at: [0, -0.01, 0], mat: 'paint' });
  p.add(G.box(0.48, 0.016, 0.165), v % 2 ? '#1d3f94' : '#7a1f24', { at: [-0.02, 0.085, 0], mat: 'paint' });
  p.add(G.box(0.18, 0.07, 0.12, { base: true }), paint, { at: [-0.02, 0.1, 0], mat: 'paint' });
  p.add(G.box(0.185, 0.03, 0.125), '#2b3a4a', { at: [-0.02, 0.145, 0], mat: 'paint' });
  wake(p, -0.26, 0.16);
}

// HMS Belfast, the museum cruiser moored above Tower Bridge
function belfast(p) {
  const g1 = '#86929a';
  const g2 = '#bcc6cb';
  const dk = '#56616a';
  p.add(G.extrude([[-1.1, 0], [0.9, 0], [1.18, 0.15], [0.92, 0.16], [-1.12, 0.16], [-1.16, 0.1]], 0.26, { bevel: 0.03 }), g1, { at: [0, -0.01, 0], to: g2, mat: 'paint' });
  for (const [x, wd] of [[-0.7, 0.3], [-0.1, 0.24], [0.5, 0.3]]) p.add(G.box(wd, 0.07, 0.004), dk, { at: [x, 0.09, 0.133], rot: [0, 0, 0.3], mat: 'paint' });
  p.add(G.box(2.0, 0.012, 0.22), '#8a7a62', { at: [-0.05, 0.158, 0] });
  p.add(G.box(0.7, 0.1, 0.19, { base: true }), g2, { at: [-0.05, 0.16, 0], mat: 'paint' });
  p.add(G.box(0.26, 0.1, 0.16, { base: true }), g2, { at: [0.22, 0.26, 0], mat: 'paint' });
  p.add(G.box(0.2, 0.06, 0.15, { base: true }), g1, { at: [-0.3, 0.26, 0], mat: 'paint' });
  p.add(G.box(0.27, 0.025, 0.004), C.warm, { at: [0.22, 0.32, 0.082], mat: 'glow' });
  for (const x of [0.0, -0.18]) {
    p.add(G.cyl(0.04, 0.045, 0.16, 8, { base: true }), g1, { at: [x, 0.26, 0], scale: [1.3, 1, 1], mat: 'paint' });
    p.add(G.cyl(0.042, 0.042, 0.02, 8, { base: true }), '#2c3136', { at: [x, 0.42, 0], scale: [1.3, 1, 1] });
  }
  for (const [x, dir, hi] of [[0.64, 1, 0], [0.46, 1, 1], [-0.6, -1, 1], [-0.78, -1, 0]]) {
    const y = hi ? 0.215 : 0.165;
    if (hi) p.add(G.box(0.14, 0.05, 0.16, { base: true }), g1, { at: [x, 0.165, 0], mat: 'paint' });
    p.add(G.box(0.13, 0.055, 0.13, { base: true }), g2, { at: [x, y, 0], mat: 'paint' });
    for (const dz of [-0.035, 0, 0.035]) p.add(G.cyl(0.007, 0.007, 0.13, 4), dk, { at: [x + dir * 0.12, y + 0.035, dz], rot: [0, 0, Math.PI / 2] });
  }
  for (const x of [0.12, -0.34]) {
    p.add(G.cyl(0.006, 0.01, 0.42, 5, { base: true }), dk, { at: [x, 0.3, 0] });
    p.add(G.box(0.012, 0.008, 0.16), dk, { at: [x, 0.6, 0] });
  }
  p.add(G.cyl(0.004, 0.004, 0.14, 4, { base: true }), dk, { at: [-1.12, 0.16, 0] });
  p.add(G.box(0.07, 0.045, 0.004), '#f1f1ee', { at: [-1.08, 0.275, 0] });
  p.add(G.box(0.07, 0.008, 0.006), '#c8102e', { at: [-1.08, 0.275, 0] });
}

// a raft of lighters moored to a buoy in mid-stream
function mooring(p, k) {
  p.sub({ at: [0, 0, -0.17] }, (q) => lighter(q, 1 + (k % 3)));
  p.sub({ at: [0.06, 0, 0.17], rot: [0, Math.PI, 0] }, (q) => lighter(q, k % 2 ? 0 : 2));
  p.add(G.sphere(0.045, 8, 6), '#e8b62c', { at: [0.72, 0.02, 0], mat: 'paint' });
  p.add(G.cyl(0.02, 0.02, 0.03, 6, { base: true }), '#2b2f33', { at: [0.72, 0.05, 0] });
}

// Boats between the scene's x limits xL and xR; the river covers rows w0 to w1.
export function river(ctx, bridges, [w0, w1], [xL, xR], object) {
  const b = ctx.bake;
  const d = ctx.field.d;
  const zA = w0 * d;
  const zB = (w1 + 1) * d;
  const len = zB - zA;
  const zc = (zA + zB) / 2;
  const sb = 1 + (0.25 * (d - 1)) / 0.7;
  // stretches of open water between the bridges
  const spans = bridges.map((f) => {
    const bx = ctx.box(f);
    const m = f.id === 'tower' ? 0.8 : 0.6; // Tower Bridge's piers reach out into the stream
    return [bx.x0 - m, bx.x1 + m, f.id];
  }).sort((p, q) => p[0] - q[0]);
  const open = [];
  let x = xL;
  for (const [a, e, id] of spans) {
    if (a > x) open.push([x, a, id]);
    x = Math.max(x, e);
  }
  if (xR > x) open.push([x, xR, null]);
  let k = 0;
  for (const [a, e, next] of open) {
    // lion-head mooring rings along the Embankment wall
    for (let rx = a + 0.5; rx < e - 0.3; rx += 1.5) {
      b.add(G.cyl(0.05, 0.05, 0.02, 8), '#55584e', { at: [rx, WY + 0.27, zA + 0.012], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
      b.add(G.torus(0.032, 0.007, 4, 8), '#2b2f33', { at: [rx, WY + 0.215, zA + 0.026] });
    }
    // moored in mid-stream: HMS Belfast above Tower Bridge, rafts of lighters elsewhere
    let room0 = a + 0.2;
    const room1 = e - 0.2;
    if (next === 'tower' && room1 - room0 >= 2.5) {
      b.sub({ at: [room1 - 1.25, WY, zc], scale: 1 }, belfast);
      continue;
    }
    if (room1 - room0 < 2) continue;
    if (room1 - room0 < 5) {
      b.sub({ at: [(room0 + room1) / 2 - 0.1, WY, zc] }, (p) => mooring(p, k++));
      continue;
    }
    for (room0 += 1.6; room0 < room1 - 1.2; room0 += 5.5) {
      const mx = room0;
      b.sub({ at: [mx, WY, zc] }, (p) => mooring(p, k++));
    }
  }
  // boats under way: downstream on the far side, upstream on the near side.
  // Each lane is one baked group that slides and wraps by its own period.
  const period = 16;
  const n = Math.ceil((xR - xL) / period) + 1;
  const laneA = new Bake();
  const laneB = new Bake();
  const zLA = zA + len * 0.16;
  const zLB = zA + len * 0.84;
  for (let i = 0; i < n; i++) {
    const x0 = xL + i * period;
    laneA.sub({ at: [x0 + 1.5, WY, zLA], scale: sb }, (p) => clipper(p, i));
    laneA.sub({ at: [x0 + 9.5, WY, zLA], scale: sb }, (p) => launch(p, i));
    laneB.sub({ at: [x0 + 3, WY, zLB], rot: [0, Math.PI, 0], scale: sb }, (p) => {
      tug(p);
      p.sub({ at: [-0.85, 0, 0] }, (q) => lighter(q, 1 + (i % 3)));
      p.sub({ at: [-1.75, 0, 0] }, (q) => lighter(q, 0));
      p.add(G.box(1.5, 0.006, 0.006), '#2b2f33', { at: [-1.0, 0.09, 0], mat: 'paint' });
    });
    laneB.sub({ at: [x0 + 11.5, WY, zLB], rot: [0, Math.PI, 0], scale: sb }, (p) => clipper(p, i + 1));
  }
  const gA = laneA.build();
  const gB = laneB.build();
  gA.name = 'london-boats-a';
  gB.name = 'london-boats-b';
  object.add(gA, gB);
  return (t) => {
    gA.position.x = ((t * 0.2) % period) - period;
    gB.position.x = -((t * 0.14) % period);
  };
}
