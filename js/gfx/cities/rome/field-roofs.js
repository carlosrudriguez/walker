/**
 * Walls and roofs of the houses in the labyrinth of Rome, seen from above: tiled
 * hips and gables, and the roof terraces with their pots, washing lines, pergolas
 * and parasols. Uses the mesh builders in ./field-mesh.js.
 */
import { THREE } from '../../kit.js';
import { rgb, shadeC } from './field-mesh.js';

export const F_WALLS = ['#e3aa5c', '#cf7f4f', '#dea18c', '#efd9ae', '#e8bc78', '#d4906a', '#ebc9a2', '#d69a86', '#f1e2c4', '#c98a58', '#e6b07c'];
export const F_ROOFS = ['#d27a4c', '#c26a42', '#dc8a5a', '#b9603e', '#cc8460', '#d6956e', '#ad5c3c', '#c87252', '#c49a7a', '#b8866a', '#9f5f44', '#d9a37c'];
export const F_AWNING = ['#b9443a', '#3d7a58', '#efe4c8', '#c98a3c', '#9c3b46'];
export const WHITE = new THREE.Color(1, 1, 1);
const TK = 3.8; // rows of tiles per unit

// three (or four) walls of a house, with windows
export function wallsOf(K, x0, x1, z0, z1, y0, y1, tint, row, rng, bay = 0.3) {
  const lo = { r: tint.r * 0.8, g: tint.g * 0.73, b: tint.b * 0.68 };
  const hi = shadeC(tint, 1.1);
  const v0 = row * 0.5 + 0.008;
  const v1 = row * 0.5 + 0.492;
  const face = (a, b, len) => {
    const nb = Math.max(1, Math.round(len / bay));
    const u0 = Math.floor(rng() * 8) / 8;
    K.walls.quad(a, b, [b[0], y1, b[2]], [a[0], y1, a[2]], u0, v0, u0 + nb / 8, v1, lo, hi);
  };
  face([x0, y0, z1], [x1, y0, z1], x1 - x0);
  face([x1, y0, z1], [x1, y0, z0], z1 - z0);
  face([x0, y0, z0], [x0, y0, z1], z1 - z0);
  face([x1, y0, z0], [x0, y0, z0], x1 - x0); // never seen, but it casts the shadow
}

// One slope of tiles. A and B run along the eaves (left to right seen from
// outside), C is above B and D above A; leave D out for a triangular hip.
export function tiles(K, A, B, C, D, lo, hi) {
  const ex = B[0] - A[0];
  const ez = B[2] - A[2];
  const L = Math.hypot(ex, ez) || 1;
  const ux = ex / L;
  const uz = ez / L;
  const off = A[0] * 0.37 + A[2] * 0.61;
  const uv = (P) => {
    const dx = P[0] - A[0];
    const dz = P[2] - A[2];
    const u = dx * ux + dz * uz;
    return [(u + off) * TK, Math.hypot(dx - u * ux, P[1] - A[1], dz - u * uz) * TK];
  };
  const ua = uv(A);
  const ub = uv(B);
  const uc = uv(C);
  K.roofs.tri(A, B, C, ua, ub, uc, lo, lo, hi);
  if (D) K.roofs.tri(A, C, D, ua, uc, uv(D), lo, hi, hi);
}

// A tiled roof over a rectangle: hipped (hip 0..1) or, with hip 0, gabled.
export function roofOn(K, x0, x1, z0, z1, ye, rise, rt, hip, wall) {
  const ov = 0.02;
  const X0 = x0 - ov;
  const X1 = x1 + ov;
  const Z0 = z0 - ov;
  const Z1 = z1 + ov;
  const lo = shadeC(rt, 0.9);
  const hi = shadeC(rt, 1.22);
  const yr = ye + rise;
  const cap = shadeC(rt, 0.78);
  const S = K.solid;
  if (X1 - X0 >= Z1 - Z0) {
    const zc = (Z0 + Z1) / 2;
    const inset = ((Z1 - Z0) / 2) * hip;
    const R0 = [X0 + inset, yr, zc];
    const R1 = [X1 - inset, yr, zc];
    tiles(K, [X0, ye, Z1], [X1, ye, Z1], R1, R0, lo, hi);
    tiles(K, [X1, ye, Z0], [X0, ye, Z0], R0, R1, lo, hi);
    if (hip > 0.05) {
      tiles(K, [X1, ye, Z1], [X1, ye, Z0], R1, null, lo, hi);
      tiles(K, [X0, ye, Z0], [X0, ye, Z1], R0, null, lo, hi);
    } else {
      S.tri([x1, ye, z1], [x1, ye, z0], [x1, yr - 0.004, zc], wall);
      S.tri([x0, ye, z0], [x0, ye, z1], [x0, yr - 0.004, zc], wall);
    }
    if (R1[0] - R0[0] > 0.04) S.box(R0[0] - 0.01, R1[0] + 0.01, yr - 0.006, yr + 0.011, zc - 0.014, zc + 0.014, cap, cap, cap, true);
    return { axis: 'x', a: R0[0], b: R1[0], c: zc, ye, yr };
  }
  const xc = (X0 + X1) / 2;
  const inset = ((X1 - X0) / 2) * hip;
  const R0 = [xc, yr, Z0 + inset];
  const R1 = [xc, yr, Z1 - inset];
  tiles(K, [X0, ye, Z0], [X0, ye, Z1], R1, R0, lo, hi);
  tiles(K, [X1, ye, Z1], [X1, ye, Z0], R0, R1, lo, hi);
  if (hip > 0.05) {
    tiles(K, [X0, ye, Z1], [X1, ye, Z1], R1, null, lo, hi);
    tiles(K, [X1, ye, Z0], [X0, ye, Z0], R0, null, lo, hi);
  } else {
    S.tri([x0, ye, z1], [x1, ye, z1], [xc, yr - 0.004, z1], wall);
  }
  if (R1[2] - R0[2] > 0.04) S.box(xc - 0.014, xc + 0.014, yr - 0.006, yr + 0.011, R0[2] - 0.01, R1[2] + 0.01, cap, cap, cap, true);
  return { axis: 'z', a: R0[2], b: R1[2], c: xc, ye, yr };
}

const POT = ['#b5603f', '#c57a50', '#a85a40'];
export const LEAF = [['#3f6a38', '#7fae58'], ['#4a7a3c', '#9cc266'], ['#2f5a34', '#6a9a50'], ['#58803a', '#a9c46a']];
export const BLOOM = [['#b8408a', '#e27ab8'], ['#c8473a', '#f08a6a'], ['#e9e2d2', '#ffffff'], ['#8a5fb0', '#c09ae0'], ['#d9a23a', '#f6d67a']];
const CLOTH = ['#f4f1ea', '#e9eef4', '#b9d0e6', '#e8c35a', '#cf5a4a', '#f4f1ea', '#9cc0a8'];

export function potPlant(S, x, y, z, rng, s = 1) {
  const pot = rgb(POT[(rng() * POT.length) | 0]);
  S.box(x - 0.02 * s, x + 0.02 * s, y, y + 0.032 * s, z - 0.02 * s, z + 0.02 * s, shadeC(pot, 0.8), pot, shadeC(pot, 0.7));
  const lf = rng() < 0.3 ? BLOOM[(rng() * BLOOM.length) | 0] : LEAF[(rng() * LEAF.length) | 0];
  S.blob(x, y + 0.055 * s, z, 0.036 * s, 0.036 * s, 0.036 * s, rgb(lf[0]), rgb(lf[1]), rng() * 3);
}

// What people keep on a Roman roof terrace.
function roofLife(K, x0, x1, z0, z1, y, rng) {
  const S = K.solid;
  const W = x1 - x0;
  const D = z1 - z0;
  if (W < 0.16 || D < 0.16) return;
  const n = 2 + ((rng() * 4) | 0);
  for (let i = 0; i < n; i++) {
    const e = (rng() * 4) | 0;
    const t = 0.1 + rng() * 0.8;
    const px = e === 0 ? x0 + 0.03 : e === 1 ? x1 - 0.03 : x0 + W * t;
    const pz = e === 2 ? z0 + 0.03 : e === 3 ? z1 - 0.03 : z0 + D * t;
    potPlant(S, px, y, pz, rng);
  }
  if (rng() < 0.5 && W > 0.3) {
    // a long planter against the back parapet
    const pw = W * (0.5 + rng() * 0.4);
    const px = x0 + rng() * (W - pw);
    const pot = rgb(POT[(rng() * POT.length) | 0]);
    S.box(px, px + pw, y, y + 0.03, z0, z0 + 0.045, shadeC(pot, 0.8), pot, rgb('#5a4636'));
    const lf = LEAF[(rng() * LEAF.length) | 0];
    const m = Math.max(1, Math.round(pw / 0.14));
    for (let i = 0; i < m; i++) {
      const bl = rng() < 0.25 ? BLOOM[(rng() * BLOOM.length) | 0] : lf;
      S.blob(px + (pw * (i + 0.5)) / m, y + 0.05, z0 + 0.024, (pw / m) * 0.6, 0.035 + rng() * 0.02, 0.034, rgb(bl[0]), rgb(bl[1]), rng() * 3);
    }
  }
  const iron = rgb('#4a4640');
  const what = rng();
  const mx = x0 + W * (0.3 + rng() * 0.4);
  const mz = z0 + D * (0.35 + rng() * 0.3);
  if (what < 0.3 && W > 0.4 && D > 0.34) {
    // a pergola under a vine
    const pw = Math.min(W - 0.12, 0.5);
    const pd = Math.min(D - 0.12, 0.34);
    const wood = rgb('#8a6a4a');
    const top = y + 0.085;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) S.box(mx + (sx * pw) / 2 - 0.007, mx + (sx * pw) / 2 + 0.007, y, top, mz + (sz * pd) / 2 - 0.007, mz + (sz * pd) / 2 + 0.007, wood);
      S.box(mx - pw / 2 - 0.02, mx + pw / 2 + 0.02, top, top + 0.012, mz + (sx * pd) / 2 - 0.008, mz + (sx * pd) / 2 + 0.008, wood);
    }
    const lf = LEAF[(rng() * LEAF.length) | 0];
    const m = Math.max(2, Math.round(pw / 0.17));
    for (let i = 0; i < m; i++) {
      S.blob(mx - pw / 2 + (pw * (i + 0.5)) / m, top + 0.02, mz + (rng() - 0.5) * 0.04, (pw / m) * 0.66, 0.026, pd * 0.56, rgb(lf[0]), rgb(lf[1]), rng() * 3);
    }
    if (rng() < 0.5) {
      const bl = BLOOM[(rng() * 2) | 0];
      S.blob(mx + (rng() - 0.5) * pw * 0.6, top + 0.035, mz + pd * 0.3, 0.07, 0.022, 0.05, rgb(bl[0]), rgb(bl[1]), rng() * 3);
    }
  } else if (what < 0.58 && W > 0.34) {
    // the washing
    const lw = Math.min(W - 0.1, 0.6);
    const top = y + 0.1;
    for (const sx of [-1, 1]) S.box(mx + (sx * lw) / 2 - 0.006, mx + (sx * lw) / 2 + 0.006, y, top + 0.006, mz - 0.006, mz + 0.006, iron);
    S.box(mx - lw / 2, mx + lw / 2, top - 0.003, top + 0.002, mz - 0.003, mz + 0.003, rgb('#d8d4c8'));
    let px = mx - lw / 2 + 0.03;
    while (px < mx + lw / 2 - 0.06) {
      const cw = 0.04 + rng() * 0.05;
      const ch = 0.04 + rng() * 0.035;
      const cc = rgb(CLOTH[(rng() * CLOTH.length) | 0]);
      S.box(px, px + cw, top - ch, top, mz - 0.004, mz + 0.004, shadeC(cc, 0.85), cc, cc, true);
      px += cw + 0.012 + rng() * 0.02;
    }
  } else if (what < 0.8) {
    // a table under a parasol
    const cc = rgb(F_AWNING[(rng() * F_AWNING.length) | 0]);
    S.box(mx - 0.004, mx + 0.004, y, y + 0.1, mz - 0.004, mz + 0.004, rgb('#e8e4da'));
    S.rev(mx, y + 0.085, mz, [[0.085, 0], [0.001, 0.035]], 8, shadeC(cc, 0.85), shadeC(cc, 1.1));
    S.box(mx - 0.035, mx + 0.035, y + 0.03, y + 0.04, mz - 0.03, mz + 0.03, rgb('#7a5a40'), rgb('#9a7a58'), rgb('#b08c66'));
  } else if (W > 0.36 && D > 0.3) {
    // a water tank and the aerial
    S.rev(mx, y, mz, [[0.045, 0], [0.045, 0.06], [0.001, 0.075]], 8, rgb('#8f979c'), rgb('#c6ccd0'));
    S.box(mx + 0.09, mx + 0.096, y, y + 0.12, mz - 0.003, mz + 0.003, iron);
    S.box(mx + 0.06, mx + 0.126, y + 0.1, y + 0.105, mz - 0.003, mz + 0.003, iron);
    S.box(mx + 0.07, mx + 0.116, y + 0.115, y + 0.12, mz - 0.003, mz + 0.003, iron);
  }
}

// A flat roof behind a parapet.
export function terrace(K, x0, x1, z0, z1, ye, tint, rng) {
  const S = K.solid;
  const lo = shadeC(tint, 0.9);
  const hi = shadeC(tint, 1.12);
  const ph = 0.04;
  const pt = 0.026;
  const floor = rgb(['#cdb898', '#bfae94', '#c9a07e', '#d8c8aa', '#b8a48c'][(rng() * 5) | 0]);
  S.flat(x0, x1, z0, z1, ye, floor);
  // paving joints
  const jc = shadeC(floor, 0.84);
  for (let x = x0 + pt + 0.12; x < x1 - pt - 0.04; x += 0.12) S.flat(x - 0.004, x + 0.004, z0 + pt, z1 - pt, ye + 0.0015, jc);
  S.box(x0, x1, ye, ye + ph, z1 - pt, z1, lo, hi, hi);
  S.box(x0, x1, ye, ye + ph, z0, z0 + pt, lo, hi, hi);
  S.box(x0, x0 + pt, ye, ye + ph, z0 + pt, z1 - pt, lo, hi, hi);
  S.box(x1 - pt, x1, ye, ye + ph, z0 + pt, z1 - pt, lo, hi, hi);
  roofLife(K, x0 + pt + 0.01, x1 - pt - 0.01, z0 + pt + 0.01, z1 - pt - 0.01, ye, rng);
}

// One house on a rectangular plot.
//   o.eaves  height of the walls      o.kind  hip | gable | pyr | terrace | split
