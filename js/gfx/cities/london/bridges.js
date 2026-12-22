/**
 * The two low bridges over the Thames in the playing field: Westminster Bridge
 * with its green iron arches, granite piers and triple-globe lamps, and the
 * steel blade of the Millennium Bridge. bridge() is the city's `feature` and
 * hands the third one to ./towerbridge.js. Uses kit.js, the levels in
 * ground.js and ./forms.js; it draws into the field's shared Bake.
 */
import { G } from '../../kit.js';
import { PAVE_H as P, WATER_H as WY } from '../../ground.js';
import { C, strut } from './forms.js';
import { towerBridge } from './towerbridge.js';

// the free water either side of a bridge, as far as the next bridge
function bridgeGaps(ctx, f, box) {
  let left = 99;
  let right = 99;
  for (const o of ctx.game.features) {
    if (o === f || o.type !== 'bridge') continue;
    const ob = ctx.box(o);
    if (ob.x1 <= box.x0) left = Math.min(left, box.x0 - ob.x1);
    if (ob.x0 >= box.x1) right = Math.min(right, ob.x0 - box.x1);
  }
  return [left, right];
}
// a slender Gothic lamp standard with three globes
function bridgeLamp(b, x, y, z) {
  b.add(G.cyl(0.012, 0.02, 0.34, 6, { base: true }), '#2c4a33', { at: [x, y, z], mat: 'paint' });
  b.add(G.box(0.15, 0.012, 0.012), '#2c4a33', { at: [x, y + 0.3, z], mat: 'paint' });
  for (const [dx, dy] of [[-0.075, 0.34], [0.075, 0.34], [0, 0.4]]) b.add(G.sphere(0.03, 6, 5), C.lamp, { at: [x + dx, y + dy, z], mat: 'glow' });
}

// Westminster Bridge: low elliptical arches of green-painted iron on granite piers
function westminsterBridge(b, box) {
  const { x0, x1, z0, z1 } = box;
  const cx = (x0 + x1) / 2;
  const zc = (z0 + z1) / 2;
  const len = z1 - z0;
  const w = x1 - x0;
  const G1 = '#3f6e4a';
  const G2 = '#76a876';
  const ST = '#aeaca3';
  const STH = '#d6d3c8';
  b.add(G.box(w + 0.12, 0.05, len + 0.02), '#62666c', { at: [cx, P - 0.027, zc] });
  for (const s of [-1, 1]) {
    b.add(G.box(0.3, 0.006, len), '#c2beb3', { at: [cx + s * (w / 2 - 0.15), P + 0.003, zc] });
    b.add(G.box(0.014, 0.007, len), '#e9e6da', { at: [cx + s * (w / 2 - 0.31), P + 0.0035, zc] });
  }
  for (let z = z0 + 0.25; z < z1 - 0.2; z += 0.5) b.add(G.box(0.04, 0.004, 0.24), '#e9e6da', { at: [cx, P + 0.002, z] });
  const arches = 3;
  const span = len / arches;
  const yS = WY + 0.03 - (P - 0.05); // springing of the arches, below the top of the spandrel
  for (const s of [-1, 1]) {
    const xe = cx + s * (w / 2 + 0.06);
    // open iron parapet
    b.add(G.box(0.11, 0.014, len), G1, { at: [xe - s * 0.045, P + 0.007, zc], mat: 'paint' });
    b.add(G.box(0.05, 0.05, len), G1, { at: [xe - s * 0.03, P + 0.025, zc], mat: 'paint' });
    b.add(G.box(0.055, 0.022, len), G2, { at: [xe - s * 0.03, P + 0.13, zc], mat: 'paint' });
    const n = Math.round(len / 0.2);
    for (let i = 0; i <= n; i++) b.add(G.box(0.022, 0.09, 0.022), G1, { at: [xe - s * 0.03, P + 0.085, z0 + (len * i) / n], mat: 'paint' });
    // the arch ribs and their spandrels
    for (let i = 0; i < arches; i++) {
      const zm = z0 + (i + 0.5) * span;
      const a = span / 2 - 0.09;
      const pts = [[-span / 2 + 0.02, 0], [span / 2 - 0.02, 0], [span / 2 - 0.02, yS], [a, yS]];
      for (let k = 1; k < 10; k++) {
        const t = (k / 10) * Math.PI;
        pts.push([a * Math.cos(t), yS + (-yS - 0.07) * Math.sin(t)]);
      }
      pts.push([-a, yS], [-span / 2 + 0.02, yS]);
      // the plates lean outwards, so that the arches can be seen from above
      const plate = G.extrude(pts, 0.04);
      plate.rotateX(s * 0.62);
      b.add(plate, G1, { at: [xe, P - 0.05, zm], rot: [0, -Math.PI / 2, 0], to: G2, mat: 'paint' });
      for (const e of [-1, 1]) b.add(G.box(0.03, 0.012, 0.06), C.gold, { at: [xe + s * 0.07, P - 0.1, zm + e * (span / 2 - 0.1)], rot: [0, 0, -s * 0.95], mat: 'paint' });
    }
    bridgeLamp(b, xe + s * 0.05, P - 0.02, z0 + 0.06);
    bridgeLamp(b, xe + s * 0.05, P - 0.02, z1 - 0.06);
  }
  // granite piers with pointed cutwaters, each carrying a lamp
  for (let i = 1; i < arches; i++) {
    const z = z0 + i * span;
    const top = P - 0.08;
    const bot = WY - 0.04;
    b.add(G.box(w + 0.2, top - bot, 0.17), ST, { at: [cx, (top + bot) / 2, z], to: STH });
    for (const s of [-1, 1]) {
      const xc = cx + s * (w / 2 + 0.1);
      const hgt = P - 0.02 - bot;
      const tri = s > 0 ? [[0, -0.085], [0.34, 0], [0, 0.085]] : [[0, 0.085], [-0.34, 0], [0, -0.085]];
      b.add(G.extrude(tri, hgt), ST, { at: [xc, bot + hgt / 2, z], rot: [-Math.PI / 2, 0, 0], to: STH });
      b.add(G.cyl(0.07, 0.085, 0.05, 8, { base: true }), STH, { at: [xc + s * 0.08, P - 0.02, z] });
      bridgeLamp(b, xc + s * 0.08, P + 0.03, z);
    }
  }
}

// The Millennium Bridge: a slim blade of steel and aluminium, its cables held
// low beside the deck on two Y-shaped piers. `reach` (0.5 to 1) draws the cable
// wings in when another bridge stands close by.
function millenniumBridge(b, box, reach = 1) {
  const { x0, x1, z0, z1 } = box;
  const cx = (x0 + x1) / 2;
  const zc = (z0 + z1) / 2;
  const len = z1 - z0;
  const w = x1 - x0;
  const AL = '#c9d0d4';
  const ST = '#e6ebee';
  const DK = '#8a949a';
  b.add(G.box(w - 0.04, 0.03, len + 0.02), AL, { at: [cx, P - 0.017, zc], mat: 'paint' });
  for (const s of [-1, 1]) b.add(G.box(0.05, 0.014, len + 0.02), ST, { at: [cx + s * (w / 2 - 0.01), P - 0.012, zc], mat: 'paint' });
  const nl = Math.round(len / 0.125);
  for (let i = 1; i < nl; i++) b.add(G.box(w - 0.16, 0.003, 0.012), DK, { at: [cx, P + 0.0015, z0 + (len * i) / nl] });
  for (const s of [-1, 1]) {
    const x = cx + s * (w / 2 - 0.05);
    b.add(G.box(0.012, 0.012, len), ST, { at: [x, P + 0.11, zc], mat: 'paint' });
    const n = Math.round(len / 0.25);
    for (let i = 0; i <= n; i++) b.add(G.box(0.01, 0.11, 0.01, { base: true }), DK, { at: [x, P, z0 + (len * i) / n] });
  }
  // how high the cables ride above the deck, and how far out they stand, along the bridge
  const A = 0.3;
  const rise = (t) => {
    if (t < A) return 0.02 + 0.2 * (t / A) ** 1.4;
    if (t > 1 - A) return 0.02 + 0.2 * ((1 - t) / A) ** 1.4;
    const m = (t - 0.5) / (0.5 - A);
    return 0.22 - 0.26 * (1 - m * m);
  };
  const out = (t) => (0.1 + 0.22 * ((rise(t) + 0.04) / 0.26)) * reach;
  for (const t of [A, 1 - A]) {
    const z = z0 + len * t;
    const top = P - 0.14;
    b.add(G.cyl(0.07, 0.1, top - WY + 0.04, 10, { base: true }), '#b9bcba', { at: [cx, WY - 0.04, z], scale: [2, 1, 1], to: '#dcdfdd' });
    for (const s of [-1, 1]) strut(b, [cx + s * 0.1, top - 0.02, z], [cx + s * (w / 2 + 0.44 * reach), P + 0.2, z], 0.034, ST, { mat: 'paint', seg: 6, r1: 0.016 });
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const pts = [];
      for (let k = 0; k <= 20; k++) {
        const t = k / 20;
        pts.push([cx + s * (w / 2 + out(t) + i * 0.035 * reach), P + rise(t) - i * 0.012, z0 + len * t]);
      }
      b.add(G.tube(pts, 0.007, 40, 3), ST, { mat: 'paint' });
    }
  }
  const na = Math.round(len / 0.25);
  for (let i = 1; i < na; i++) {
    const t = i / na;
    const z = z0 + len * t;
    for (const s of [-1, 1]) strut(b, [cx + s * (w / 2 - 0.02), P - 0.02, z], [cx + s * (w / 2 + out(t) + 0.11 * reach), P + rise(t) - 0.03, z], 0.006, DK, { mat: 'paint', seg: 4 });
  }
}

export function bridge(f, box, ctx) {
  if (f.type !== 'bridge') return undefined;
  if (f.id === 'tower') return towerBridge(ctx.bake, box, f, ctx.game);
  if (f.id === 'westminster') {
    westminsterBridge(ctx.bake, box);
    return true;
  }
  if (f.id === 'millennium') {
    const [gl, gr] = bridgeGaps(ctx, f, box);
    millenniumBridge(ctx.bake, box, Math.max(0.55, Math.min(1, (Math.min(gl, gr) - 0.62) / 0.5)));
    return true;
  }
  return undefined;
}
