/**
 * Parts for the monuments in the four piazzas of Rome: slabs and basins cut from an
 * outline, sheets of moving water, obelisks and the sea horses of the Trevi. Uses
 * kit.js and the mesh builders in ./field-mesh.js.
 */
import { G } from '../../kit.js';
import { TAU, rz, figure } from './field-mesh.js';
import { WHITE } from './field-roofs.js';

// An outline [[x, z], ...] laid flat and raised to height h, with an optional hole.
export function slab(pts, h, hole) {
  const g = G.extrude(pts.map(([x, z]) => [x, -z]), h, hole ? { holes: [hole.map(([x, z]) => [x, -z])] } : {});
  g.rotateX(-Math.PI / 2);
  g.translate(0, h / 2, 0);
  return g;
}

// a basin with a straight back and rounded front corners
export function basinPts(hw, zA, zB, r, n = 5) {
  const pts = [[-hw, zA], [hw, zA]];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2);
    pts.push([hw - r + Math.cos(a) * r, zB - r + Math.sin(a) * r]);
  }
  for (let i = 0; i <= n; i++) {
    const a = Math.PI / 2 + (i / n) * (Math.PI / 2);
    pts.push([-(hw - r) + Math.cos(a) * r, zB - r + Math.sin(a) * r]);
  }
  return pts;
}

export function waterPoly(K, pts, y) {
  let mx = 0;
  let mz = 0;
  for (const p of pts) {
    mx += p[0] / pts.length;
    mz += p[1] / pts.length;
  }
  const k = 1.3;
  for (let i = 0; i < pts.length; i++) {
    let a = pts[i];
    let b = pts[(i + 1) % pts.length];
    if ((a[0] - mx) * (b[1] - mz) - (a[1] - mz) * (b[0] - mx) > 0) [a, b] = [b, a];
    K.water.tri([mx, y, mz], [a[0], y, a[1]], [b[0], y, b[1]], [mx * k, mz * k], [a[0] * k, a[1] * k], [b[0] * k, b[1] * k], WHITE, WHITE, WHITE);
  }
}

export function waterDisc(K, cx, y, cz, rx, rz, seg = 16) {
  const pts = [];
  for (let i = 0; i < seg; i++) pts.push([cx + Math.cos((i / seg) * TAU) * rx, cz + Math.sin((i / seg) * TAU) * rz]);
  waterPoly(K, pts, y);
}

export function obelisk(add, x, y, z, h, w, c0, c1) {
  const g = G.cyl(w * 0.36, w * 0.5, h, 4, { base: true });
  g.rotateY(Math.PI / 4);
  add(g, c0, { at: [x, y, z], to: c1 });
  const cap = G.cone(w * 0.37, w * 0.7, 4, { base: true });
  cap.rotateY(Math.PI / 4);
  add(cap, c1, { at: [x, y + h, z] });
}

// a winged sea horse rearing out of the rocks, and the triton who leads it
export function seaHorse(add, x, y, z, side) {
  const w = '#f6f1e4';
  add(G.sphere(0.045, 8, 5), w, { at: [x, y + 0.045, z], scale: [1.35, 0.85, 0.75] });
  add(rz(G.cyl(0.016, 0.026, 0.09, 6), -side * 0.7), w, { at: [x + side * 0.055, y + 0.09, z + 0.01] });
  add(G.sphere(0.022, 6, 4), w, { at: [x + side * 0.095, y + 0.13, z + 0.015], scale: [1.4, 0.9, 0.8] });
  add(rz(G.cone(0.022, 0.085, 4), side * 0.5), w, { at: [x - side * 0.02, y + 0.11, z - 0.02], scale: [1, 1, 0.4] });
  for (const e of [-0.014, 0.014]) add(rz(G.cyl(0.006, 0.006, 0.06, 4), -side * 1.1), w, { at: [x + side * 0.075, y + 0.05, z + e + 0.02] });
  figure(add, x - side * 0.085, y - 0.01, z + 0.035, 0.1, w);
}
