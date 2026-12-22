/**
 * The three glorietas of Paseo de la Reforma, where the walker may cross the
 * middle of the avenue: the Ángel de la Independencia, the Diana Cazadora in her
 * fountain and the original Palma, each on its paved island. glorieta() is the
 * city's `feature`. Uses kit.js, ground.js and ./bits.js.
 */
import { G, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { FLOWERS, OCT, aim, capsule, slab } from './bits.js';

const TAU = Math.PI * 2;
const PH = PAVE_H;
const BRONZE = '#4f4636';
const GOLD = '#e8a624';
const GOLD_HI = '#ffe58c';

function victory(b, x, y, z, s) {
  const A = (g, at, o = {}) => {
    const sc = o.scale ? o.scale.map((v) => v * s) : s;
    b.add(g, o.c || GOLD, { at: [x + at[0] * s, y + at[1] * s, z + at[2] * s], rot: o.rot, scale: sc, mat: 'metal', to: o.to || GOLD_HI });
  };
  // robed figure
  A(G.lathe([[0.001, 0], [0.1, 0], [0.108, 0.03], [0.088, 0.12], [0.078, 0.24], [0.072, 0.32], [0.056, 0.39], [0.068, 0.46], [0.07, 0.51], [0.05, 0.555], [0.026, 0.57], [0.022, 0.61]], 12), [0, 0, 0], { scale: [1, 1, 0.78] });
  A(G.cone(0.085, 0.34, 8), [0, 0.17, -0.09], { rot: [-0.85, 0, 0], scale: [1, 1, 0.45] }); // drapery streaming behind
  A(G.sphere(0.048, 10, 8), [0, 0.65, 0.006]);
  A(G.sphere(0.03, 8, 6), [0, 0.665, -0.04]);
  // wings
  const wing = [[0, 0.02], [0.07, 0.17], [0.2, 0.3], [0.36, 0.36], [0.5, 0.31], [0.47, 0.2], [0.4, 0.11], [0.35, 0.0], [0.29, 0.03], [0.26, -0.09], [0.2, -0.05], [0.16, -0.18], [0.1, -0.13], [0.06, -0.25], [0, -0.2]];
  const wg = G.extrude(wing, 0.03, { bevel: 0.008, bevelSegments: 1 });
  A(wg, [0.02, 0.47, -0.05], { rot: [0, 0.42, 0.3] });
  A(wg, [-0.02, 0.47, -0.05], { rot: [0, Math.PI - 0.42, 0.3] });
  // raised arm with the laurel wreath
  A(G.tube([[-0.06, 0.51, 0], [-0.12, 0.61, 0.05], [-0.15, 0.76, 0.1]], 0.017, 8, 5), [0, 0, 0]);
  A(G.torus(0.055, 0.016, 6, 14), [-0.155, 0.83, 0.11], { rot: [0.25, 0.5, 0] });
  // lowered arm with the broken chain
  A(G.tube([[0.06, 0.51, 0], [0.12, 0.41, 0.03], [0.14, 0.31, 0.07]], 0.017, 8, 5), [0, 0, 0]);
  A(G.tube([[0.14, 0.31, 0.07], [0.15, 0.24, 0.08], [0.13, 0.18, 0.07]], 0.008, 6, 4), [0, 0, 0]);
}

// ---------------------------------------------------------------- Bellas Artes
function roundBed(b, x, z, r, rng, n = 20) {
  b.add(G.cyl(r + 0.035, r + 0.045, 0.06, 20, { base: true }), '#d9cdb4', { at: [x, PH, z], to: '#efe4cc' });
  b.add(G.cyl(r, r, 0.065, 20, { base: true }), '#4a8640', { at: [x, PH, z], to: '#5f9c48' });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rng() * 0.1;
    const rr = r - 0.06 - (i % 2) * 0.05;
    b.add(OCT(0.032), FLOWERS[(i >> 1) % 3], { at: [x + Math.cos(a) * rr, PH + 0.085, z + Math.sin(a) * rr], mat: 'flat' });
  }
}

function angelMonument(b, x, z, rng) {
  const st = '#cdbb96';
  const hi = '#f1e3c3';
  roundBed(b, x, z, 0.42, rng, 24);
  let y = PH + 0.065;
  for (const r of [0.32, 0.28, 0.24]) {
    b.add(G.cyl(r, r + 0.01, 0.035, 20, { base: true }), st, { at: [x, y, z], to: hi });
    y += 0.035;
  }
  b.add(G.box(0.34, 0.035, 0.34, { base: true }), hi, { at: [x, y, z] });
  y += 0.035;
  // the pedestal with its plaques, and the four seated bronzes at the corners
  b.add(G.box(0.24, 0.17, 0.24, { base: true }), '#bfad8a', { at: [x, y, z], to: hi });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    b.add(G.box(0.13, 0.09, 0.006), BRONZE, { at: [x + Math.sin(a) * 0.122, y + 0.09, z + Math.cos(a) * 0.122], rot: [0, a, 0], mat: 'metal', to: '#7b6b4b' });
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const dx = Math.sin(a) * 0.205;
    const dz = Math.cos(a) * 0.205;
    b.add(G.box(0.08, 0.08, 0.08, { base: true }), '#bfad8a', { at: [x + dx, y - 0.035, z + dz], to: hi });
    // a seated bronze: body, lap, head
    b.add(G.box(0.045, 0.06, 0.04, { base: true }), BRONZE, { at: [x + dx, y + 0.07, z + dz], rot: [0, a, 0], mat: 'metal', to: '#8a7a58' });
    b.add(G.box(0.045, 0.025, 0.06, { base: true }), BRONZE, { at: [x + dx + Math.sin(a) * 0.012, y + 0.045, z + dz + Math.cos(a) * 0.012], rot: [0, a, 0], mat: 'metal' });
    b.add(OCT(0.02), '#6a5c42', { at: [x + dx, y + 0.15, z + dz], mat: 'metal' });
  }
  // the bronze lion led by a child, in front
  b.add(G.box(0.05, 0.05, 0.11, { base: true }), BRONZE, { at: [x, y - 0.035, z + 0.2], mat: 'metal', to: '#8a7a58' });
  b.add(G.sphere(0.03, 6, 4), '#6a5c42', { at: [x, y + 0.03, z + 0.255], mat: 'metal' });
  y += 0.17;
  b.add(G.box(0.29, 0.025, 0.29, { base: true }), hi, { at: [x, y, z] });
  b.add(G.box(0.2, 0.06, 0.2, { base: true }), st, { at: [x, y + 0.025, z], to: hi });
  y += 0.085;
  // the column with its garlands
  b.add(G.lathe([[0.001, 0], [0.085, 0], [0.085, 0.02], [0.07, 0.035], [0.075, 0.05], [0.06, 0.07]], 12), '#d9c8a4', { at: [x, y, z], to: hi });
  y += 0.07;
  const sh = 1.38;
  b.add(G.lathe([[0.058, 0], [0.054, sh * 0.5], [0.046, sh]], 12), '#c8b48c', { at: [x, y, z], to: '#f6e8c8' });
  for (const t of [0.22, 0.5, 0.78]) {
    const r = 0.058 - 0.012 * t + 0.004;
    b.add(G.cyl(r + 0.004, r + 0.004, 0.035, 12), hi, { at: [x, y + t * sh, z] });
    b.add(G.torus(r + 0.006, 0.005, 4, 12), GOLD, { at: [x, y + t * sh, z], rot: [Math.PI / 2, 0, 0], mat: 'metal', to: GOLD_HI });
  }
  y += sh;
  b.add(G.lathe([[0.046, 0], [0.052, 0.01], [0.05, 0.025], [0.07, 0.06], [0.085, 0.075]], 12), '#e0cfa9', { at: [x, y, z], to: '#fbf1d6' });
  b.add(G.box(0.17, 0.025, 0.17, { base: true }), '#f6ead0', { at: [x, y + 0.075, z] });
  b.add(G.cyl(0.05, 0.06, 0.035, 10, { base: true }), '#e3d3ae', { at: [x, y + 0.1, z] });
  // the gilded Victory
  victory(b, x, y + 0.135, z, 0.4);
}

// The Diana Cazadora: the huntress drawing her bow above a round fountain.
function dianaMonument(b, x, z, rng) {
  const st = '#d8cdb6';
  const hi = '#f1e8d6';
  // basin, water and rim
  b.add(G.lathe([[0.001, 0], [0.43, 0], [0.43, 0.08], [0.4, 0.1], [0.38, 0.1], [0.38, 0.03], [0.001, 0.03]], 20), st, { at: [x, PH, z], to: hi });
  b.add(G.cyl(0.38, 0.38, 0.01, 20, { base: true }), '#4f9fc0', { at: [x, PH + 0.075, z], mat: 'paint', to: '#7cc3dc' });
  // the stepped octagonal pedestal
  b.add(G.lathe([[0.18, 0], [0.18, 0.05], [0.15, 0.07], [0.12, 0.08], [0.11, 0.24], [0.14, 0.27], [0.14, 0.3], [0.09, 0.32], [0.08, 0.36], [0.001, 0.36]], 8), st, { at: [x, PH + 0.06, z], to: hi, mat: 'flat' });
  // spouts and arcs of water falling into the basin
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    b.add(G.sphere(0.025, 6, 4), BRONZE, { at: [x + c * 0.12, PH + 0.26, z + s * 0.12], mat: 'metal' });
    b.add(G.tube([[x + c * 0.14, PH + 0.26, z + s * 0.14], [x + c * 0.25, PH + 0.27, z + s * 0.25], [x + c * 0.32, PH + 0.09, z + s * 0.32]], 0.008, 6, 3), '#e3f4fb', { mat: 'glow' });
    b.add(G.cyl(0.04, 0.04, 0.004, 8, { base: true }), '#e3f4fb', { at: [x + c * 0.32, PH + 0.086, z + s * 0.32], mat: 'glow' });
  }
  // the huntress, in profile, facing west along the avenue, the bow just loosed
  const DB = '#4a3d2a';
  const DH = '#b09460';
  const k = 1.85;
  const y0 = PH + 0.42;
  const P = (px, py, pz) => [x + px * k, y0 + py * k, z + pz * k];
  const limb = (pts, r) => b.add(G.tube(pts.map((p) => P(...p)), r * k, 8, 6), DB, { mat: 'metal', to: DH });
  const blob = (at, r, sc = [1, 1, 1]) => b.add(G.sphere(r * k, 10, 8), DB, { at: P(...at), scale: sc, mat: 'metal', to: DH });
  b.add(G.ico(0.045, 0), '#5a4c36', { at: [x + 0.01, y0 + 0.01, z], scale: [1.3, 0.6, 1], mat: 'metal' });
  limb([[0, 0.01, 0.012], [0.0, 0.1, 0.014], [0.022, 0.2, 0.014]], 0.019); // the leg she stands on
  limb([[0.03, 0.2, -0.014], [0.1, 0.135, -0.016], [0.19, 0.17, -0.016]], 0.018); // the leg kicked up behind
  blob([0.026, 0.205, 0], 0.036, [1.15, 0.9, 0.95]);
  blob([0.014, 0.252, 0], 0.03, [0.9, 1.1, 0.85]);
  blob([0.0, 0.3, 0], 0.037, [0.95, 1.05, 1.0]);
  blob([-0.006, 0.34, 0], 0.016);
  blob([-0.014, 0.37, 0], 0.026);
  blob([0.01, 0.378, 0], 0.015);
  limb([[-0.004, 0.325, 0.026], [-0.075, 0.37, 0.03], [-0.145, 0.415, 0.03]], 0.0125); // the bow arm, outstretched
  limb([[0.0, 0.325, -0.026], [0.06, 0.345, -0.03], [0.115, 0.395, -0.03]], 0.0125); // the drawing arm, flung back
  // the bow and its string
  const bowR = 0.13;
  const arc = 1.75;
  b.add(G.torus(bowR * k, 0.0065 * k, 4, 14, arc), '#3c3222', { at: P(-0.145 + bowR, 0.415, 0.03), rot: [0, 0, Math.PI - arc / 2], mat: 'metal' });
  const ex = -0.145 + bowR - Math.cos(arc / 2) * bowR;
  const ey = Math.sin(arc / 2) * bowR;
  b.add(G.cyl(0.002, 0.002, 2 * ey * k, 3), '#e8e0c8', { at: P(ex, 0.415, 0.03) });
}

// The original Palma: a tall Canary palm in a round planted bed.
function palmaMonument(b, x, z, rng) {
  roundBed(b, x, z, 0.42, rng, 26);
  // a ring of low agaves and box round the trunk
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    b.add(G.ico(0.07, 0), '#3f7a3a', { at: [x + Math.cos(a) * 0.22, PH + 0.1, z + Math.sin(a) * 0.22], scale: [1.2, 0.7, 1.2], to: '#7fb85e', mat: 'flat' });
  }
  const H = 1.5;
  b.add(G.lathe([[0.062, 0], [0.05, 0.12], [0.045, 0.6], [0.049, 1.1], [0.056, H - 0.05], [0.04, H]], 9), '#6f5640', { at: [x, PH + 0.06, z], to: '#a58260', mat: 'flat' });
  for (let i = 1; i < 12; i++) b.add(G.torus(0.05, 0.006, 3, 9), '#5b4634', { at: [x, PH + 0.06 + i * 0.12, z], rot: [Math.PI / 2, 0, i * 0.4] });
  const ty = PH + 0.06 + H;
  b.add(G.ico(0.085, 1), '#8a6a3a', { at: [x, ty, z], scale: [1, 0.9, 1], to: '#b08a4a', mat: 'flat' });
  // the crown of fronds: rising, spreading and drooping
  const tiers = [[9, 0.45, 0.36, 0.5], [10, 1.05, 0.42, 0.7], [8, 1.6, 0.36, 0.6]];
  tiers.forEach(([n, pitch, len, droop], ti) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ti * 0.35 + rng() * 0.2;
      b.sub({ at: [x, ty + 0.03, z], rot: [0, -a, 0] }, (p) => {
        const p1 = pitch + (rng() - 0.5) * 0.15;
        const l1 = len * 0.55;
        const l2 = len * 0.5;
        const m = [Math.sin(p1) * l1, Math.cos(p1) * l1, 0];
        const t = [m[0] + Math.sin(p1 + droop) * l2, m[1] + Math.cos(p1 + droop) * l2, 0];
        const leaf = ti === 2 ? '#5e7a36' : '#3d7a36';
        const leafHi = ti === 2 ? '#a7b25a' : '#8cc05a';
        aim(p, G.cyl(0.055, 0.02, 1, 4), [0, 0, 0], m, leaf, { w: [0.25, 1], to: leafHi, mat: 'flat' });
        aim(p, G.cone(0.055, 1, 4), m, t, leaf, { w: [0.25, 1], to: leafHi, mat: 'flat' });
      });
    }
  });
}

const MONUMENTS = { angel: angelMonument, diana: dianaMonument, palma: palmaMonument };

// Columns of the barrier taken by an island. On a narrow field the island is a
// single walkable cell, so the glorieta takes the barrier cell beside it too
// and the monument stands there, on a cell the walker cannot use.
function monumentCol(f) {
  if (f.width >= 3) return f.c0 + ((f.width - 1) >> 1);
  return f.c0 + ((f.at || 0) > 0 ? 1 : -1);
}
export function islandSpan(f) {
  if (f.width >= 3) return [f.c0, f.c1];
  const m = monumentCol(f);
  return [Math.min(m, f.c0), Math.max(m, f.c1)];
}

export function glorieta(f, box, ctx) {
  const b = ctx.bake;
  const F = ctx.field;
  const rng = mulberry(606 + f.c0 * 13);
  const [s0, s1] = islandSpan(f);
  const x0 = F.x(s0) - 0.5;
  const x1 = F.x(s1) + 0.5;
  const cx = (x0 + x1) / 2;
  const cz = (box.z0 + box.z1) / 2;
  const hx = (x1 - x0) / 2 - 0.03;
  const hz = (box.z1 - box.z0) / 2 - 0.05;
  // lawn in the corners outside the ring, then the kerb ring, then a band of darker setts
  const rect = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
  const ring = capsule(hx, hz, 12);
  slab(b, rect, PH + 0.018, 0.018, '#5f9a48', { x: cx, z: cz, holes: [ring] });
  slab(b, ring, PH + 0.04, 0.04, '#e9e1cf', { x: cx, z: cz, holes: [capsule(hx - 0.06, hz - 0.06, 12)] });
  slab(b, capsule(hx - 0.07, hz - 0.07, 12), PH + 0.008, 0.008, '#b3a68f', { x: cx, z: cz, holes: [capsule(hx - 0.16, hz - 0.16, 12)] });
  const mx = F.x(monumentCol(f));
  (MONUMENTS[f.id] || angelMonument)(b, mx, cz, rng);
  return true;
}
