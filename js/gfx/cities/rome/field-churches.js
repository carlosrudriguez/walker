/**
 * What rises above the roofs of the labyrinth of Rome: domed churches, bell towers
 * and medieval tower houses. They stand only where the cell behind is a block, so
 * that they hide no street. Uses ./field-roofs.js, ./field-houses.js and
 * ./field-mesh.js.
 */
import { TAU, FY, rgb, shadeC } from './field-mesh.js';
import { F_WALLS, F_ROOFS, wallsOf, tiles } from './field-roofs.js';
import { house } from './field-houses.js';

const LEADS = [['#7f95a6', '#c2d0d8'], ['#8a9a8e', '#c6d2c0'], ['#b8643f', '#e09a6c'], ['#7f95a6', '#c2d0d8']];

// A dome on its drum, with a lantern.
function cupola(K, x, y, z, r, rng) {
  const S = K.solid;
  const st0 = rgb('#d6c7a6');
  const st1 = rgb('#f3e9d2');
  const ld = LEADS[(rng() * LEADS.length) | 0];
  const l0 = rgb(ld[0]);
  const l1 = rgb(ld[1]);
  const dh = r * 0.5;
  S.rev(x, y, z, [[r * 1.02, 0], [r, dh], [r * 1.1, dh], [r * 1.1, dh + 0.018]], 8, st0, st1, 1, 1, Math.PI / 8);
  const dark = rgb('#4f4238');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    if (Math.sin(a) < -0.3) continue;
    const wx = x + Math.cos(a) * r * 0.955;
    const wz = z + Math.sin(a) * r * 0.955;
    const tx = -Math.sin(a) * r * 0.16;
    const tz = Math.cos(a) * r * 0.16;
    S.quad([wx + tx, y + dh * 0.25, wz + tz], [wx - tx, y + dh * 0.25, wz - tz], [wx - tx, y + dh * 0.8, wz - tz], [wx + tx, y + dh * 0.8, wz + tz], dark);
  }
  const prof = [];
  for (let i = 0; i <= 5; i++) {
    const ph = (i / 5) * 1.36;
    prof.push([r * 1.02 * Math.cos(ph), r * 1.12 * Math.sin(ph)]);
  }
  const yd = y + dh + 0.018;
  S.rev(x, yd, z, prof, 12, l0, l1);
  const yt = yd + r * 1.12 * Math.sin(1.36);
  S.rev(x, yt - 0.01, z, [[r * 0.24, 0], [r * 0.22, r * 0.34], [r * 0.3, r * 0.34], [0.001, r * 0.62]], 6, st1, l0);
  const gold = rgb('#e2b84a');
  S.box(x - 0.005, x + 0.005, yt + r * 0.6, yt + r * 0.6 + 0.06, z - 0.005, z + 0.005, gold);
  S.box(x - 0.02, x + 0.02, yt + r * 0.6 + 0.035, yt + r * 0.6 + 0.045, z - 0.005, z + 0.005, gold);
  return yt + r * 0.6 + 0.06;
}

// A Romanesque brick bell tower: storeys of paired openings under a tiled cap.
export function bellTower(K, x, z, w, h, rng) {
  const S = K.solid;
  const k0 = rgb('#a56a4a');
  const k1 = rgb('#dca47c');
  const pale = rgb('#f0dcc0');
  const dark = rgb('#3a2c24');
  const y0 = FY;
  const y1 = FY + h;
  const hw = w / 2;
  S.box(x - hw, x + hw, y0, y1, z - hw, z + hw, k0, k1, k1, true);
  const tiers = Math.max(2, Math.round((h * 0.6) / 0.15));
  const th = (h * 0.62) / tiers;
  for (let t = 0; t <= tiers; t++) {
    const y = y1 - t * th;
    S.box(x - hw - 0.012, x + hw + 0.012, y - 0.008, y + 0.008, z - hw - 0.012, z + hw + 0.012, shadeC(pale, 0.85), pale, pale, true);
    if (t === tiers) break;
    const oy0 = y - th + 0.03;
    const oy1 = y - 0.03;
    for (const e of [-0.42, 0.42]) {
      S.quad([x + e * hw - hw * 0.26, oy0, z + hw + 0.002], [x + e * hw + hw * 0.26, oy0, z + hw + 0.002], [x + e * hw + hw * 0.26, oy1, z + hw + 0.002], [x + e * hw - hw * 0.26, oy1, z + hw + 0.002], dark);
      S.quad([x + hw + 0.002, oy0, z - e * hw + hw * 0.26], [x + hw + 0.002, oy0, z - e * hw - hw * 0.26], [x + hw + 0.002, oy1, z - e * hw - hw * 0.26], [x + hw + 0.002, oy1, z - e * hw + hw * 0.26], dark);
      S.quad([x - hw - 0.002, oy0, z + e * hw - hw * 0.26], [x - hw - 0.002, oy0, z + e * hw + hw * 0.26], [x - hw - 0.002, oy1, z + e * hw + hw * 0.26], [x - hw - 0.002, oy1, z + e * hw - hw * 0.26], dark);
    }
  }
  const rt = rgb('#c26a42');
  const e = hw + 0.02;
  const top = [x, y1 + w * 0.55, z];
  tiles(K, [x - e, y1, z + e], [x + e, y1, z + e], top, null, shadeC(rt, 0.9), shadeC(rt, 1.2));
  tiles(K, [x + e, y1, z + e], [x + e, y1, z - e], top, null, shadeC(rt, 0.9), shadeC(rt, 1.2));
  tiles(K, [x + e, y1, z - e], [x - e, y1, z - e], top, null, shadeC(rt, 0.9), shadeC(rt, 1.2));
  tiles(K, [x - e, y1, z - e], [x - e, y1, z + e], top, null, shadeC(rt, 0.9), shadeC(rt, 1.2));
  const gold = rgb('#e2b84a');
  S.box(x - 0.005, x + 0.005, top[1] - 0.01, top[1] + 0.07, z - 0.005, z + 0.005, gold);
  S.box(x - 0.022, x + 0.022, top[1] + 0.04, top[1] + 0.05, z - 0.005, z + 0.005, gold);
}

// A medieval tower house with battlements.
export function towerHouse(K, x, z, w, h, rng) {
  const S = K.solid;
  const k0 = rgb('#9c6c4c');
  const k1 = rgb('#d2a07a');
  const hw = w / 2;
  const y1 = FY + h;
  S.box(x - hw, x + hw, FY, y1, z - hw, z + hw, k0, k1, rgb('#b08c6c'), true);
  S.box(x - hw - 0.012, x + hw + 0.012, y1 - 0.06, y1 - 0.045, z - hw - 0.012, z + hw + 0.012, k1, k1, k1, true);
  const m = w / 5;
  for (let i = 0; i < 3; i++) {
    const o = -hw + m * (i * 2);
    S.box(x + o, x + o + m, y1, y1 + 0.035, z + hw - 0.025, z + hw, k1);
    S.box(x + o, x + o + m, y1, y1 + 0.035, z - hw, z - hw + 0.025, k1);
    if (i === 1) {
      S.box(x - hw, x - hw + 0.025, y1, y1 + 0.035, z + o, z + o + m, k1);
      S.box(x + hw - 0.025, x + hw, y1, y1 + 0.035, z + o, z + o + m, k1);
    }
  }
  const dark = rgb('#3a2c24');
  for (const [dy, dx] of [[0.55, 0], [0.75, -0.05], [0.75, 0.05]]) {
    S.quad([x + dx - 0.014, FY + h * dy, z + hw + 0.002], [x + dx + 0.014, FY + h * dy, z + hw + 0.002], [x + dx + 0.014, FY + h * dy + 0.05, z + hw + 0.002], [x + dx - 0.014, FY + h * dy + 0.05, z + hw + 0.002], dark);
  }
}

// A church: tiled nave, travertine front, and a dome where it may rise.
export function chiesa(K, x0, x1, z0, z1, P, dome) {
  const rng = P.rng;
  const S = K.solid;
  const W = x1 - x0;
  const D = z1 - z0;
  const xc = (x0 + x1) / 2;
  const eaves = P.low ? 0.3 : 0.34;
  const ye = FY + eaves;
  const tint = F_WALLS[[3, 6, 8, 0][(rng() * 4) | 0]];
  // nave and aisles
  const nw = Math.min(W, W > 1.5 ? 0.95 : 0.62);
  if (W - nw > 0.25) {
    house(K, x0, xc - nw / 2, z0, z1, { rng, eaves: eaves - 0.08, kind: 'hip', tint });
    house(K, xc + nw / 2, x1, z0, z1, { rng, eaves: eaves - 0.08, kind: 'hip', tint });
  }
  const nx0 = W - nw > 0.25 ? xc - nw / 2 : x0;
  const nx1 = W - nw > 0.25 ? xc + nw / 2 : x1;
  wallsOf(K, nx0, nx1, z0, z1, FY, ye, rgb(tint), 0, rng);
  const rt = rgb(F_ROOFS[(rng() * F_ROOFS.length) | 0]);
  const rise = 0.09;
  const lo = shadeC(rt, 0.9);
  const hi = shadeC(rt, 1.22);
  const X0 = nx0 - 0.02;
  const X1 = nx1 + 0.02;
  tiles(K, [X0, ye, z0], [X0, ye, z1], [xc, ye + rise, z1], [xc, ye + rise, z0], lo, hi);
  tiles(K, [X1, ye, z1], [X1, ye, z0], [xc, ye + rise, z0], [xc, ye + rise, z1], lo, hi);
  S.tri([nx1, ye, z0], [nx0, ye, z0], [xc, ye + rise, z0], rgb(tint));
  // the front
  const s0 = rgb('#d8cba9');
  const s1 = rgb('#f6eedb');
  const fw = (nx1 - nx0) + 0.02;
  const fh = eaves + 0.07;
  const zf = z1 + 0.022;
  const fx0 = xc - fw / 2;
  const fx1 = xc + fw / 2;
  const fy = FY + fh;
  S.box(fx0, fx1, FY, fy, z1 - 0.03, zf, s0, s1, s1);
  S.box(fx0 - 0.012, fx1 + 0.012, fy - 0.012, fy + 0.008, z1 - 0.03, zf + 0.01, s1);
  S.box(fx0 - 0.008, fx1 + 0.008, FY + fh * 0.52, FY + fh * 0.52 + 0.014, z1 - 0.03, zf + 0.008, s1);
  const py = fy + fw * 0.2;
  S.tri([fx0 - 0.012, fy + 0.008, zf + 0.004], [fx1 + 0.012, fy + 0.008, zf + 0.004], [xc, py, zf + 0.004], s1);
  S.quad([fx0 - 0.012, fy + 0.008, zf + 0.004], [xc, py, zf + 0.004], [xc, py, z1 - 0.05], [fx0 - 0.012, fy + 0.008, z1 - 0.05], s0, s1);
  S.quad([xc, py, zf + 0.004], [fx1 + 0.012, fy + 0.008, zf + 0.004], [fx1 + 0.012, fy + 0.008, z1 - 0.05], [xc, py, z1 - 0.05], s0, s1);
  const dark = rgb('#4a382c');
  const q = (ax, ay, bx, by, c, dz = 0.002) => S.quad([ax, ay, zf + dz], [bx, ay, zf + dz], [bx, by, zf + dz], [ax, by, zf + dz], c);
  q(xc - fw * 0.11, FY, xc + fw * 0.11, FY + fh * 0.4, dark);
  q(xc - fw * 0.09, FY + fh * 0.62, xc + fw * 0.09, FY + fh * 0.86, rgb('#3f4650'));
  for (const e of [-0.42, -0.22, 0.22, 0.42]) q(xc + e * fw - 0.012, FY, xc + e * fw + 0.012, fy - 0.012, shadeC(s1, 1.04), 0.006);
  const gold = rgb('#e2b84a');
  S.box(xc - 0.005, xc + 0.005, py - 0.005, py + 0.07, z1 - 0.005, z1 + 0.005, gold);
  S.box(xc - 0.022, xc + 0.022, py + 0.04, py + 0.05, z1 - 0.005, z1 + 0.005, gold);
  if (dome) {
    const r = Math.min(0.3, (nx1 - nx0) * 0.34);
    const zd = z0 + Math.min(D * 0.42, 0.52);
    S.box(xc - r * 1.15, xc + r * 1.15, ye, ye + rise + 0.02, zd - r * 1.15, zd + r * 1.15, s0, s1, s1, true);
    cupola(K, xc, ye + rise + 0.02, zd, r, rng);
  } else {
    // no room for a dome: a bell gable over the front
    const by = py + 0.02;
    S.box(xc - 0.07, xc - 0.03, py - 0.06, by + 0.07, z1 - 0.05, z1 - 0.02, s0, s1, s1);
    S.box(xc + 0.03, xc + 0.07, py - 0.06, by + 0.07, z1 - 0.05, z1 - 0.02, s0, s1, s1);
    S.box(xc - 0.08, xc + 0.08, by + 0.07, by + 0.09, z1 - 0.055, z1 - 0.015, s1);
    S.box(xc - 0.012, xc + 0.012, by + 0.02, by + 0.05, z1 - 0.042, z1 - 0.028, rgb('#8a6a3a'));
  }
}
