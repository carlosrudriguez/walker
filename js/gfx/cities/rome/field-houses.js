/**
 * Whole plots of the labyrinth of Rome: single houses, rows of them along a street,
 * palazzi round a courtyard, and walled gardens. Uses the walls and roofs in
 * ./field-roofs.js and the mesh builders in ./field-mesh.js.
 */
import { TAU, FY, rgb, shadeC } from './field-mesh.js';
import { F_WALLS, F_ROOFS, F_AWNING, wallsOf, tiles, roofOn, LEAF, BLOOM, potPlant, terrace } from './field-roofs.js';

// One house on a rectangular plot.
//   o.eaves  height of the walls      o.kind  hip | gable | pyr | terrace | split
//   o.row    0 house front, 1 palazzo front      o.tint  wall colour
export function house(K, x0, x1, z0, z1, o) {
  const rng = o.rng;
  const S = K.solid;
  const W = x1 - x0;
  const D = z1 - z0;
  let kind = o.kind;
  if (!kind) {
    const k = rng();
    kind = k < 0.36 ? 'hip' : k < 0.56 ? 'gable' : k < 0.78 ? 'terrace' : k < 0.93 ? 'split' : 'pyr';
  }
  if (kind === 'split') {
    if (D < 0.7 || W < 0.3) kind = 'hip';
    else {
      // a tiled house at the back, its terrace a floor lower in front
      const zm = z0 + D * (0.45 + rng() * 0.2);
      const tint = o.tint || F_WALLS[(rng() * F_WALLS.length) | 0];
      house(K, x0, x1, z0, zm, { ...o, tint, kind: rng() < 0.6 ? 'hip' : 'gable' });
      house(K, x0, x1, zm, z1, { ...o, tint, kind: 'terrace', eaves: Math.max(0.18, o.eaves - 0.07 - rng() * 0.05) });
      return null;
    }
  }
  if (kind === 'pyr' && Math.abs(W - D) > 0.3) kind = 'hip';
  const tint = rgb(o.tint || F_WALLS[(rng() * F_WALLS.length) | 0]);
  const ye = FY + o.eaves;
  wallsOf(K, x0, x1, z0, z1, FY, ye, tint, o.row || 0, rng, o.row ? 0.26 : 0.3);
  // an awning or a flower box on the street front
  if (rng() < 0.34 && W > 0.4) {
    const aw = 0.14 + rng() * 0.12;
    const ax = x0 + 0.05 + rng() * (W - aw - 0.1);
    const ac = rgb(F_AWNING[(rng() * F_AWNING.length) | 0]);
    const ay = FY + o.eaves * 0.36;
    S.quad([ax, ay, z1 + 0.032], [ax + aw, ay, z1 + 0.032], [ax + aw, ay + 0.028, z1 + 0.002], [ax, ay + 0.028, z1 + 0.002], shadeC(ac, 0.9), ac);
    S.quad([ax, ay - 0.012, z1 + 0.032], [ax + aw, ay - 0.012, z1 + 0.032], [ax + aw, ay, z1 + 0.032], [ax, ay, z1 + 0.032], shadeC(ac, 0.75));
  }
  if (kind === 'terrace') {
    terrace(K, x0, x1, z0, z1, ye, tint, rng);
    return { ye, yr: ye + 0.04, flat: true };
  }
  const rise = Math.min(0.115, 0.045 + Math.min(W, D) * 0.1) * (0.85 + rng() * 0.3);
  const rt = shadeC(rgb(o.roof || F_ROOFS[(rng() * F_ROOFS.length) | 0]), 0.9 + rng() * 0.2);
  const hip = kind === 'gable' ? 0 : kind === 'pyr' ? 1 : 0.55 + rng() * 0.45;
  const ridge = roofOn(K, x0, x1, z0, z1, ye, rise, rt, hip, shadeC(tint, 1.02));
  // chimneys
  const wallC = shadeC(tint, 0.98);
  const nCh = rng() < 0.75 ? 1 + ((rng() * 2) | 0) : 0;
  for (let i = 0; i < nCh; i++) {
    const cx = x0 + W * (0.2 + rng() * 0.6);
    const cz = z0 + D * (0.2 + rng() * 0.6);
    const top = ye + rise + 0.03;
    S.box(cx - 0.024, cx + 0.024, ye, top, cz - 0.022, cz + 0.022, shadeC(wallC, 0.82), wallC, wallC, true);
    S.box(cx - 0.032, cx + 0.032, top, top + 0.012, cz - 0.03, cz + 0.03, rgb('#8a4a34'), rgb('#a85c40'), rgb('#b0623f'), true);
  }
  // a dormer on the slope that faces the camera
  if (ridge.axis === 'x' && D > 0.55 && rng() < 0.4) {
    const dx = ridge.a + (ridge.b - ridge.a) * rng();
    const dz = z1 - D * 0.2;
    const dy = ye + rise * 0.3;
    S.box(dx - 0.035, dx + 0.035, dy - 0.02, dy + 0.05, dz - 0.07, dz, wallC, wallC, shadeC(rt, 0.95));
    S.quad([dx - 0.02, dy, dz + 0.001], [dx + 0.02, dy, dz + 0.001], [dx + 0.02, dy + 0.036, dz + 0.001], [dx - 0.02, dy + 0.036, dz + 0.001], rgb('#3a3f48'));
  }
  // a television aerial
  if (rng() < 0.22) {
    const ax = x0 + W * (0.25 + rng() * 0.5);
    const az = z0 + D * (0.3 + rng() * 0.4);
    const iron = rgb('#4a4640');
    const top = ye + rise + 0.1;
    S.box(ax - 0.003, ax + 0.003, ye + rise * 0.5, top, az - 0.003, az + 0.003, iron);
    S.box(ax - 0.035, ax + 0.035, top - 0.012, top - 0.007, az - 0.003, az + 0.003, iron);
    S.box(ax - 0.025, ax + 0.025, top - 0.03, top - 0.025, az - 0.003, az + 0.003, iron);
  }
  return ridge;
}

// Cuts a plot into houses of uneven size.
export function lots(K, x0, x1, z0, z1, P, depth = 0) {
  const W = x1 - x0;
  const D = z1 - z0;
  const rng = P.rng;
  const long = Math.max(W, D);
  if (long > 1.25 || (long > 0.84 && depth < 2 && rng() < 0.2)) {
    const k = 0.36 + rng() * 0.28;
    if (W >= D) {
      const xm = x0 + W * k;
      lots(K, x0, xm, z0, z1, P, depth + 1);
      lots(K, xm, x1, z0, z1, P, depth + 1);
    } else {
      const zm = z0 + D * k;
      lots(K, x0, x1, z0, zm, P, depth + 1);
      lots(K, x0, x1, zm, z1, P, depth + 1);
    }
    return;
  }
  // a house with a street or an alley behind it keeps its head down
  const low = P.low && z0 < P.z0 + 0.01;
  const eaves = low ? P.e0 + rng() * (P.eLow - P.e0) : P.e0 + 0.03 + rng() * (P.e1 - P.e0 - 0.03);
  house(K, x0, x1, z0, z1, { rng, eaves, row: P.row || 0 });
}

// A palazzo round a courtyard.
export function cortile(K, x0, x1, z0, z1, P) {
  const rng = P.rng;
  const S = K.solid;
  const W = x1 - x0;
  const D = z1 - z0;
  const wd = Math.min(W, D) * (0.27 + rng() * 0.05);
  const tint = rgb(F_WALLS[(rng() * F_WALLS.length) | 0]);
  const eaves = P.low ? 0.3 + rng() * 0.04 : 0.34 + rng() * 0.06;
  const ye = FY + eaves;
  const yr = ye + 0.085;
  wallsOf(K, x0, x1, z0, z1, FY, ye, tint, 1, rng, 0.26);
  const cx0 = x0 + wd;
  const cx1 = x1 - wd;
  const cz0 = z0 + wd;
  const cz1 = z1 - wd;
  // the walls of the court that the camera can see
  const lo = { r: tint.r * 0.62, g: tint.g * 0.56, b: tint.b * 0.54 };
  const hi = shadeC(tint, 0.95);
  const u0 = ((rng() * 8) | 0) / 8;
  const nb = Math.max(1, Math.round((cx1 - cx0) / 0.26));
  K.walls.quad([cx0, FY, cz0], [cx1, FY, cz0], [cx1, ye, cz0], [cx0, ye, cz0], u0, 0.508, u0 + nb / 8, 0.992, lo, hi);
  const nd = Math.max(1, Math.round((cz1 - cz0) / 0.26));
  K.walls.quad([cx0, FY, cz1], [cx0, FY, cz0], [cx0, ye, cz0], [cx0, ye, cz1], u0, 0.508, u0 + nd / 8, 0.992, lo, hi);
  K.walls.quad([cx1, FY, cz0], [cx1, FY, cz1], [cx1, ye, cz1], [cx1, ye, cz0], u0, 0.508, u0 + nd / 8, 0.992, lo, hi);
  // the roof: out to the eaves, in to the court
  const rt = rgb(F_ROOFS[(rng() * F_ROOFS.length) | 0]);
  const rlo = shadeC(rt, 0.9);
  const rhi = shadeC(rt, 1.22);
  const ov = 0.02;
  const O = [[x0 - ov, z1 + ov], [x1 + ov, z1 + ov], [x1 + ov, z0 - ov], [x0 - ov, z0 - ov]];
  const m = wd / 2;
  const M = [[x0 + m, z1 - m], [x1 - m, z1 - m], [x1 - m, z0 + m], [x0 + m, z0 + m]];
  const I = [[cx0 + ov, cz1 - ov], [cx1 - ov, cz1 - ov], [cx1 - ov, cz0 + ov], [cx0 + ov, cz0 + ov]];
  const cap = shadeC(rt, 0.78);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    tiles(K, [O[i][0], ye, O[i][1]], [O[j][0], ye, O[j][1]], [M[j][0], yr, M[j][1]], [M[i][0], yr, M[i][1]], rlo, rhi);
    tiles(K, [I[j][0], ye, I[j][1]], [I[i][0], ye, I[i][1]], [M[i][0], yr, M[i][1]], [M[j][0], yr, M[j][1]], rlo, rhi);
  }
  S.box(M[0][0], M[1][0], yr - 0.006, yr + 0.01, M[0][1] - 0.013, M[0][1] + 0.013, cap, cap, cap, true);
  S.box(M[3][0], M[2][0], yr - 0.006, yr + 0.01, M[3][1] - 0.013, M[3][1] + 0.013, cap, cap, cap, true);
  S.box(M[0][0] - 0.013, M[0][0] + 0.013, yr - 0.006, yr + 0.01, M[3][1], M[0][1], cap, cap, cap, true);
  S.box(M[1][0] - 0.013, M[1][0] + 0.013, yr - 0.006, yr + 0.01, M[2][1], M[1][1], cap, cap, cap, true);
  // the court itself: a garden, or paving round a well
  const mx = (cx0 + cx1) / 2;
  const mz = (cz0 + cz1) / 2;
  if (rng() < 0.6) {
    S.flat(cx0, cx1, cz0, cz1, FY + 0.004, rgb('#b9a482'));
    S.flat(cx0 + 0.05, cx1 - 0.05, cz0 + 0.05, cz1 - 0.05, FY + 0.006, rgb('#6f914c'));
    const lf = LEAF[(rng() * LEAF.length) | 0];
    const tr = Math.min(cx1 - cx0, cz1 - cz0) * 0.3;
    S.blob(mx - tr * 0.3, FY + 0.2, mz + tr * 0.2, tr, 0.11, tr, rgb(lf[0]), rgb(lf[1]), rng() * 3);
    S.blob(mx + tr * 0.7, FY + 0.15, mz - tr * 0.5, tr * 0.7, 0.09, tr * 0.7, rgb(lf[0]), rgb(lf[1]), rng() * 3);
    S.blob(mx + tr * 0.5, FY + 0.05, mz + tr * 1.1, 0.05, 0.04, 0.05, rgb(BLOOM[1][0]), rgb(BLOOM[1][1]), 1);
    S.rev(mx - tr * 1.1, FY, mz - tr * 0.9, [[0.015, 0.02], [0.045, 0.1], [0.04, 0.26], [0.001, 0.4]], 6, rgb('#24402c'), rgb('#577a48'));
  } else {
    S.flat(cx0, cx1, cz0, cz1, FY + 0.004, rgb('#cdbb9a'));
    S.flat(cx0 + 0.06, cx1 - 0.06, cz0 + 0.06, cz1 - 0.06, FY + 0.006, rgb('#dccdb0'));
    S.rev(mx, FY, mz, [[0.1, 0], [0.105, 0.05], [0.085, 0.05], [0.08, 0.03]], 8, rgb('#cfc2a6'), rgb('#efe6d0'));
    S.rev(mx, FY + 0.03, mz, [[0.082, 0], [0.001, 0.001]], 8, rgb('#4fb0bd'), rgb('#63c0c8'));
    for (const [px, pz] of [[cx0 + 0.07, cz0 + 0.08], [cx1 - 0.07, cz0 + 0.08], [cx0 + 0.07, cz1 - 0.08], [cx1 - 0.07, cz1 - 0.08]]) potPlant(S, px, FY, pz, rng, 1.3);
  }
  // chimneys along the ridges
  for (let i = 0; i < 4; i++) {
    const cxp = i < 2 ? x0 + m + rng() * (W - wd) : i === 2 ? x0 + m : x1 - m;
    const czp = i === 0 ? z0 + m : i === 1 ? z1 - m : z0 + m + rng() * (D - wd);
    const wc = shadeC(tint, 0.98);
    S.box(cxp - 0.024, cxp + 0.024, yr - 0.03, yr + 0.035, czp - 0.022, czp + 0.022, shadeC(wc, 0.82), wc, wc, true);
    S.box(cxp - 0.032, cxp + 0.032, yr + 0.035, yr + 0.047, czp - 0.03, czp + 0.03, rgb('#8a4a34'), rgb('#a85c40'), rgb('#b0623f'), true);
  }
}

// A walled garden: gravel paths, orange trees, a cypress; an umbrella pine
// where there is a block behind to stand in front of.
export function giardino(K, x0, x1, z0, z1, P, tall) {
  const rng = P.rng;
  const S = K.solid;
  const tint = rgb(F_WALLS[(rng() * F_WALLS.length) | 0]);
  const lo = shadeC(tint, 0.78);
  const hi = shadeC(tint, 1.05);
  const cope = rgb('#b9623f');
  const h = 0.17;
  const t = 0.04;
  const y1 = FY + h;
  S.box(x0, x1, FY, y1, z1 - t, z1, lo, hi, cope);
  S.box(x0, x1, FY, y1, z0, z0 + t, lo, hi, cope, true);
  S.box(x0, x0 + t, FY, y1, z0 + t, z1 - t, lo, hi, cope);
  S.box(x1 - t, x1, FY, y1, z0 + t, z1 - t, lo, hi, cope);
  const mx = (x0 + x1) / 2;
  const mz = (z0 + z1) / 2;
  // the gate
  S.quad([mx - 0.05, FY, z1 + 0.002], [mx + 0.05, FY, z1 + 0.002], [mx + 0.05, FY + 0.12, z1 + 0.002], [mx - 0.05, FY + 0.12, z1 + 0.002], rgb('#3f5a48'));
  S.flat(x0 + t, x1 - t, z0 + t, z1 - t, FY + 0.005, rgb('#6f914c'));
  // a clipped hedge inside the wall
  const hg0 = rgb('#3f6a38');
  const hg1 = rgb('#6f9a4c');
  S.box(x0 + t, x1 - t, FY, FY + 0.1, z1 - t - 0.05, z1 - t, hg0, hg1, hg1);
  S.box(x0 + t, x1 - t, FY, FY + 0.1, z0 + t, z0 + t + 0.05, hg0, hg1, hg1);
  S.box(x0 + t, x0 + t + 0.05, FY, FY + 0.1, z0 + t + 0.05, z1 - t - 0.05, hg0, hg1, hg1);
  S.box(x1 - t - 0.05, x1 - t, FY, FY + 0.1, z0 + t + 0.05, z1 - t - 0.05, hg0, hg1, hg1);
  const gravel = rgb('#d9c9a6');
  S.flat(mx - 0.14, mx + 0.14, mz - 0.14, mz + 0.14, FY + 0.007, gravel);
  S.rev(mx, FY, mz, [[0.085, 0], [0.09, 0.04], [0.07, 0.04], [0.065, 0.02]], 8, rgb('#cfc2a6'), rgb('#efe6d0'));
  S.rev(mx, FY + 0.025, mz, [[0.068, 0], [0.001, 0.001]], 8, rgb('#4fb0bd'), rgb('#63c0c8'));
  const trunk = rgb('#6e4a34');
  const W = x1 - x0 - t * 2;
  const D = z1 - z0 - t * 2;
  for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.15], [0, 1.15], [-1.15, 0], [1.15, 0]]) {
    const px = mx + ex * W * (0.27 + rng() * 0.06);
    const pz = mz + ez * D * (0.27 + rng() * 0.06);
    if (ez < 0 && ex < 0 && tall) {
      // the umbrella pine
      const ph = 0.62 + rng() * 0.14;
      S.box(px - 0.014, px + 0.014, FY, FY + ph, pz - 0.014, pz + 0.014, trunk, rgb('#8f6648'));
      S.blob(px, FY + ph + 0.03, pz, 0.26, 0.075, 0.24, rgb('#2f5230'), rgb('#86a352'), rng() * 3);
      S.blob(px + 0.12, FY + ph + 0.06, pz + 0.05, 0.15, 0.06, 0.15, rgb('#2f5230'), rgb('#86a352'), rng() * 3);
    } else if (rng() < 0.3) {
      S.rev(px, FY, pz, [[0.015, 0.02], [0.045, 0.1], [0.04, 0.28], [0.001, 0.44]], 6, rgb('#24402c'), rgb('#577a48'));
    } else {
      const lf = LEAF[(rng() * LEAF.length) | 0];
      S.box(px - 0.01, px + 0.01, FY, FY + 0.12, pz - 0.01, pz + 0.01, trunk);
      S.blob(px, FY + 0.19, pz, 0.1, 0.085, 0.1, rgb(lf[0]), rgb(lf[1]), rng() * 3);
      // oranges
      for (let i = 0; i < 3; i++) {
        const a = rng() * TAU;
        const ox = px + Math.cos(a) * 0.07;
        const oz = pz + Math.sin(a) * 0.07;
        S.box(ox - 0.009, ox + 0.009, FY + 0.2, FY + 0.218, oz - 0.009, oz + 0.009, rgb('#f09a2c'));
      }
    }
  }
  // roses along the back wall
  for (let i = 0; i < 4; i++) {
    const bl = BLOOM[(rng() * BLOOM.length) | 0];
    S.blob(x0 + t + W * (0.12 + i * 0.25), FY + 0.05, z0 + t + 0.04, 0.05, 0.04, 0.035, rgb(bl[0]), rgb(bl[1]), rng() * 3);
  }
}
