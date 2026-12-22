/**
 * Santiago's towers of glass: the Gran Torre Costanera with its four creased
 * faces and open lattice crown above the shopping centre, Titanium La Portada
 * with its swelling front and braced blades, and the varied towers of Sanhattan
 * round them. Glass goes to the glass atlas `q`, which casts the shadows, frames and
 * crowns to the Bake `b`. Fronts stand on y = 0. Uses ./atlas.js, ./glass.js and ../shared/.
 */
import { G } from '../../kit.js';
import { box } from '../shared/streets.js';
import { curtain, lobby } from './glass.js';
import { lerp, rod } from './parts.js';

const WHITE = '#eef4f9',
  STEEL = '#bdd0e0',
  STONE = '#c6ccd2';

// ---------- Gran Torre Costanera ----------
const TOP = 5.42, // the rim of the crown
  ROOF = 4.78,
  SPIN = 0.42; // two faces show, with the recessed corner between them
const wide = (y) => {
  const t = y / TOP;
  return 0.94 - 0.1 * t - 0.27 * t * t;
};

export function costanera(b, q, cx, cz) {
  const face = (seed, sky) => q.cell(0.72, 3.4, curtain({ floors: 62, bays: 12, style: 'fine', horizon: 0.27, seed, sky, plant: [0.36, 0.72, 0.955], shift: 0.7 })),
    sunny = face(4, ['#4d95d8', '#9fd2f6', '#eefaff']),
    cool = face(9, ['#22609f', '#5a9bd0', '#b4daf0']);
  // a point on face k: u from -0.5 to 0.5 across it, y up; the middle is creased
  const at = (k, u, y, out = 0) => {
    const a = SPIN + (k * Math.PI) / 2,
      w = wide(y),
      x = u * w * 0.76,
      z = w / 2 + out + 0.034 * (1 - Math.abs(u) * 2) * Math.min(1, y / 1.6);
    return [cx + x * Math.cos(a) + z * Math.sin(a), y, cz - x * Math.sin(a) + z * Math.cos(a)];
  };
  const cuts = [0.02, 0.9, 1.8, 2.6, 3.3, 3.9, 4.4, ROOF];
  for (const k of [-1, 0, 1, 2]) {
    const cell = k === -1 ? sunny : cool;
    for (let i = 1; i < cuts.length; i++) {
      const [y0, y1] = [cuts[i - 1], cuts[i]];
      for (const [u0, u1] of [[-0.5, 0], [0, 0.5]]) {
        const tone = u0 ? '#ffffff' : '#c9dcee';
        q.quad(cell, at(k, u0, y0), at(k, u1, y0), at(k, u1, y1), at(k, u0, y1), { lo: tone, part: [u0 + 0.5, y0 / ROOF, u1 + 0.5, y1 / ROOF] });
      }
      // the recessed corner: dark glass between two bright returns
      const a = at(k, 0.5, y0),
        c = at(k, 0.5, y1),
        d = at(k + 1, -0.5, y0),
        e = at(k + 1, -0.5, y1),
        inner = (p, r) => [cx + (p[0] + r[0] - 2 * cx) * 0.455, p[1], cz + (p[2] + r[2] - 2 * cz) * 0.455],
        lo = inner(a, d),
        hi = inner(c, e);
      q.quad(cool, a, lo, hi, c, { lo: '#f4fbff', part: [0.02, y0 / ROOF, 0.2, y1 / ROOF] });
      q.quad(cool, lo, d, e, hi, { lo: '#5f7d9c', part: [0.7, y0 / ROOF, 0.95, y1 / ROOF] });
    }
    for (const s of [-0.5, 0.5]) for (let i = 1; i < cuts.length; i++) rod(b, at(k, s, cuts[i - 1], 0.004), at(k, s, cuts[i], 0.004), 0.011, WHITE);
    // above the roof the faces run on as open steelwork, glazed halfway up
    const n = 6;
    for (let i = 0; i <= n; i++) rod(b, at(k, i / n - 0.5, ROOF), at(k, i / n - 0.5, TOP), i % n ? 0.008 : 0.014, i % n ? STEEL : WHITE);
    for (let j = 0; j <= 4; j++) {
      const y = lerp(ROOF, TOP, j / 4);
      for (const [u0, u1] of [[-0.5, 0], [0, 0.5]]) rod(b, at(k, u0, y), at(k, u1, y), j === 4 ? 0.015 : 0.008, j === 4 ? WHITE : STEEL);
      if (j < 4) for (let i = 0; i < n; i++) {
        const flip = (i + j) % 2;
        rod(b, at(k, (i + flip) / n - 0.5, y), at(k, (i + 1 - flip) / n - 0.5, lerp(ROOF, TOP, (j + 1) / 4)), 0.005, STEEL);
      }
    }
    for (const [u0, u1] of [[-0.5, 0], [0, 0.5]]) {
      const y = lerp(ROOF, TOP, 0.55);
      q.quad(cell, at(k, u0, ROOF, -0.02), at(k, u1, ROOF, -0.02), at(k, u1, y, -0.02), at(k, u0, y, -0.02), { lo: u0 ? '#ffffff' : '#d4e6f4', part: [u0 + 0.5, 0.86, u1 + 0.5, 1] });
    }
  }
  // roof plant seen through the lattice, and the mast
  box(b, '#8aa2b8', cx, ROOF + 0.12, cz, 0.3, 0.24, 0.3, '#b8cad8');
  box(b, '#dfe7ee', cx, ROOF, cz, 0.5, 0.03, 0.5);
  b.add(G.cyl(0.008, 0.016, 0.62, 6, { base: true }), WHITE, { at: [cx + 0.05, ROOF + 0.2, cz] });
  return [cx + 0.05, ROOF + 0.86, cz];
}

// The shopping centre at its foot: glazed galleries between white slabs, a
// planted roof with skylights, the entrance canopy and banners without a name.
export function mall(b, q, x, z) {
  const W = 3.0,
    D = 1.7,
    hall = q.cell(W / 2, 0.24, lobby(5)),
    upper = q.cell(W / 2, 0.24, lobby(12));
  box(b, STONE, x, 0.025, z - D / 2 + 0.06, W + 0.16, 0.05, D + 0.2, '#e4e9ee');
  [[hall, 0.05, 0.3], [upper, 0.39, 0.22], [hall, 0.65, 0.2]].forEach(([cell, y, h], i) => {
    const w = W - i * 0.07,
      d = D - i * 0.07,
      f = z - i * 0.05;
    for (const s of [-1, 1]) q.quad(cell, [x + (s < 0 ? -w / 2 : 0), y, f], [x + (s < 0 ? 0 : w / 2), y, f], [x + (s < 0 ? 0 : w / 2), y + h, f], [x + (s < 0 ? -w / 2 : 0), y + h, f], { lo: '#ffffff' });
    q.quad(cell, [x + w / 2, y, f], [x + w / 2, y, f - d], [x + w / 2, y + h, f - d], [x + w / 2, y + h, f], { lo: '#aebccc' });
    q.quad(cell, [x - w / 2, y, f - d], [x - w / 2, y, f], [x - w / 2, y + h, f], [x - w / 2, y + h, f - d], { lo: '#dfe8f0' });
    // floor plate, with a glass rail and hanging plants on the galleries
    box(b, '#dbe3ea', x, y + h + 0.018, f - d / 2 + 0.05, w + 0.1, 0.04, d + 0.16, WHITE);
    if (i < 2) {
      for (let k = 0; k <= 24; k++) box(b, '#a9bccb', x + (k / 24 - 0.5) * w, y + h + 0.075, f + 0.1, 0.008, 0.075, 0.008);
      box(b, WHITE, x, y + h + 0.115, f + 0.1, w + 0.02, 0.012, 0.016);
      for (let k = 0; k < 26; k++) if ((k * 7) % 11 > 3) b.add(G.ico(0.03, 0), k % 3 ? '#5c8f45' : '#82ad52', { at: [x + ((k + 0.5) / 26 - 0.5) * w, y + h + 0.03 + (k % 2) * 0.012, f + 0.13], scale: [1.5, 1, 0.6] });
    }
  });
  for (let k = 0; k <= 12; k++) b.add(G.cyl(0.013, 0.013, 0.36, 6, { base: true, open: true }), WHITE, { at: [x + (k / 12 - 0.5) * (W + 0.02), 0.04, z + 0.09] });
  // entrance: a canopy on raking struts over revolving doors
  box(b, '#cfd8e0', x - 0.52, 0.32, z + 0.17, 0.96, 0.05, 0.3, WHITE);
  for (const s of [-0.42, 0, 0.42]) rod(b, [x - 0.52 + s, 0.02, z + 0.29], [x - 0.52 + s, 0.3, z + 0.24], 0.011, WHITE);
  for (const s of [-0.2, 0.2]) {
    b.add(G.cyl(0.13, 0.13, 0.25, 12, { base: true }), '#3f5a70', { at: [x - 0.52 + s, 0.04, z + 0.02], to: '#9fc0d4' });
    for (const e of [-0.09, 0, 0.09]) box(b, WHITE, x - 0.52 + s + e, 0.16, z + 0.15 - Math.abs(e) * 0.4, 0.01, 0.25, 0.01);
  }
  box(b, '#d8402f', x + 0.78, 0.52, z + 0.03, 0.84, 0.13, 0.03, '#e85a44');
  for (let k = 0; k < 3; k++) box(b, WHITE, x + 0.56 + k * 0.22, 0.52, z + 0.05, 0.13, 0.03 + (k === 1) * 0.03, 0.012);
  [['#f2c230', -1.24], ['#2f7fc0', 0.12], ['#e2574a', 1.32]].forEach(([c, u]) => {
    box(b, c, x + u, 0.52, z + 0.11, 0.09, 0.26, 0.012);
    box(b, WHITE, x + u, 0.5, z + 0.118, 0.04, 0.1, 0.004);
  });
  // roof: skylight ridges, plant, a terrace with trees
  for (let i = 0; i < 4; i++) {
    b.add(G.prism(0.21, 0.13, 0.9), '#4f94c8', { at: [x + 0.52 + i * 0.24, 0.89, z - 0.62], to: '#d5efff' });
    for (const s of [-1, 1]) rod(b, [x + 0.52 + i * 0.24, 1.025, z - 0.17], [x + 0.52 + i * 0.24 + s * 0.11, 0.89, z - 0.17], 0.007, WHITE);
  }
  box(b, '#b4bfc8', x - 1.05, 0.98, z - 1.0, 0.5, 0.18, 0.3, '#dfe5ea');
  for (let k = 0; k < 4; k++) b.add(G.cyl(0.035, 0.035, 0.02, 9), '#7d8a95', { at: [x - 1.24 + k * 0.12, 1.08, z - 1.0] });
  for (let k = 0; k < 7; k++) {
    const u = x - 1.36 + k * 0.17;
    if (Math.abs(u - (x - 0.42)) < 0.42) continue;
    b.add(G.cyl(0.008, 0.01, 0.09, 4, { base: true, open: true }), '#7a5a40', { at: [u, 0.89, z - 0.2] });
    b.add(G.ico(0.068, 0), k % 2 ? '#6a9a44' : '#b08f38', { at: [u, 1.02, z - 0.2], to: k % 2 ? '#a3c462' : '#dcbf62' });
  }
  // the two low towers that stand on the podium
  const small = curtain({ floors: 20, bays: 14, style: 'fins', seed: 21, horizon: 0.4 });
  glassTower(b, q, x + 1.02, z - 1.05, { w: 0.62, d: 0.5, h: 1.62, base: 0.87, paint: small, crown: 'frame' });
  glassTower(b, q, x - 1.3, z - 1.3, { w: 0.46, d: 0.44, h: 1.12, base: 0.87, paint: small, crown: 'frame' });
}

// ---------- Titanium La Portada ----------
export function titanium(b, q, x, z) {
  const HALF = 0.53,
    FOOT = 0.42,
    TALL = 3.4,
    DEEP = 0.5,
    top = FOOT + TALL,
    out = (u) => 0.2 * (1 - u * u),
    skin = q.cell(1.06, 3.4, curtain({ floors: 52, bays: 18, style: 'fine', horizon: 0.32, seed: 17, sky: ['#2f86c4', '#86c8ea', '#e6f7ff'], frame: '#d9ebf6' })),
    side = q.cell(0.4, 1.7, curtain({ floors: 26, bays: 6, style: 'fine', seed: 18 }));
  // every floor is level and bows the same way, from the canopy to the roof
  q.sheet(skin, (s, v) => [x + (s * 2 - 1) * HALF, FOOT + TALL * v, z + out(s * 2 - 1)], 14, 1, { lo: '#e4f0f8', hi: '#ffffff' });
  // a slab with the plan of the tower, `grow` wider all round
  const slab = (y, t, grow, tone, to) => {
    const plan = [[-HALF - grow, DEEP + grow]];
    for (let i = 0; i <= 14; i++) plan.push([(i / 7 - 1) * (HALF + grow), -out(i / 7 - 1) - grow]);
    plan.push([HALF + grow, DEEP + grow]);
    b.add(G.extrude(plan, t), tone, { at: [x, y + t, z], rot: [Math.PI / 2, 0, 0], to });
  };
  // white edges pick out the three shallow bays
  for (const u of [-0.72, -0.38, 0.38, 0.72]) rod(b, [x + u * HALF, FOOT, z + out(u) + 0.006], [x + u * HALF, top, z + out(u) + 0.006], 0.011, WHITE);
  for (const s of [-1, 1]) {
    const e = x + s * HALF;
    q.quad(side, [e, FOOT, s > 0 ? z : z - DEEP], [e, FOOT, s > 0 ? z - DEEP : z], [e, top, s > 0 ? z - DEEP : z], [e, top, s > 0 ? z : z - DEEP], { lo: '#c9d8e6' });
    // titanium blades, with the seismic braces between them
    for (const d of [0.02, -DEEP]) box(b, '#d5dfe8', e + s * 0.02, FOOT + TALL / 2 + 0.05, z + d, 0.04, TALL + 0.1, 0.05, '#f6fafc');
    for (let i = 0; i < 9; i++) {
      const y = FOOT + 0.06 + i * 0.37;
      for (const f of [0, 1]) rod(b, [e + s * 0.03, y + f * 0.34, z], [e + s * 0.03, y + (1 - f) * 0.34, z - 0.48], 0.012, '#f2f6f9');
    }
  }
  // stepped plinth, a tall lobby and the canopy that follows the front
  box(b, STONE, x, 0.04, z - 0.1, 1.5, 0.08, 1.0, '#e2e6ea');
  q.sheet(q.cell(0.62, 0.3, lobby(31)), (s, v) => [x + (s * 2 - 1) * HALF, 0.08 + 0.3 * v, z + out(s * 2 - 1) - 0.03], 10, 1);
  for (const s of [-1, 1]) box(b, '#c3d0dc', x + s * (HALF - 0.02), 0.23, z - DEEP / 2 - 0.02, 0.04, 0.3, DEEP - 0.04, WHITE);
  slab(0.37, 0.05, 0.09, '#dfe7ee', WHITE);
  // a flat roof with its parapet, and the round helipad carried above it
  slab(top, 0.05, 0.025, '#dfe7ee', WHITE);
  const pad = z - 0.17,
    drum = (y, t, r, r2, tone, to) => b.add(G.cyl(r, r2, t, 24), tone, { at: [x, y + t / 2, pad], to });
  drum(top + 0.05, 0.09, 0.27, 0.27, '#5d82a4', '#a4c4dc');
  drum(top + 0.14, 0.045, 0.37, 0.33, '#52657a', '#8ea2b4');
  drum(top + 0.185, 0.012, 0.345, 0.345, '#b9c6d0', '#cfd9e0');
  b.add(G.cyl(0.007, 0.014, 0.36, 6, { base: true }), WHITE, { at: [x + 0.24, top + 0.18, pad - 0.12] });
  return [x + 0.24, top + 0.56, pad - 0.12];
}

// ---------- the towers round them ----------
/**
 * `paint` covers the shaft, `crown` is 'step', 'slant' or 'frame', `chamfer`
 * cuts the corners, `base` lifts the tower on to a podium.
 */
export function glassTower(b, q, x, z, { w, d, h, base = 0, paint, cell = q.cell(w, h, paint), crown = 'frame', chamfer = 0, fin = WHITE, tint = '#ffffff', turn = 0 }) {
  const foot = base + 0.36,
    top = foot + h;
  if (!base) {
    box(b, STONE, x, 0.04, z - d / 2, w + 0.18, 0.08, d + 0.16, '#e2e6ea');
    for (let i = 0; i <= 5; i++) box(b, fin, x + (i / 5 - 0.5) * (w - 0.02), 0.2, z + 0.01, 0.022, 0.26, 0.022);
  }
  q.box(lobbyCell(q), x, base + 0.07, z - 0.05, w - 0.06, 0.25, d - 0.1, { lo: tint });
  box(b, fin, x, foot - 0.02, z - d / 2, w + 0.06, 0.05, d + 0.06);
  if (chamfer) {
    // a front, two canted faces and two flanks
    const k = chamfer,
      p = [[-w / 2, -d], [-w / 2, -k], [-w / 2 + k, 0], [w / 2 - k, 0], [w / 2, -k], [w / 2, -d]].map(([u, v]) => [x + u, z + v]),
      cut = [0, 0.16, 0.3, 0.7, 0.84, 1],
      tones = ['#c6d4e4', '#f4faff', tint, '#a8bace', '#93a8c0'];
    for (let i = 0; i < 5; i++) q.quad(cell, [p[i][0], foot, p[i][1]], [p[i + 1][0], foot, p[i + 1][1]], [p[i + 1][0], top, p[i + 1][1]], [p[i][0], top, p[i][1]], { lo: tones[i], part: [cut[i], 0, cut[i + 1], 1] });
    for (const [u, v] of p.slice(1, 5)) rod(b, [u, foot, v], [u, top, v], 0.012, fin);
  } else {
    q.box(cell, x, foot, z, w, h, d, { lo: tint, turn });
    for (const s of [-1, 1]) box(b, fin, x + (s * w) / 2, foot + h / 2, z, 0.03, h, 0.03);
  }
  box(b, fin, x, top + 0.02, z - d / 2, w + 0.06, 0.05, d + 0.06);
  if (crown === 'step') {
    for (const [k, y, t] of [[0.72, 0.045, 0.34], [0.42, 0.425, 0.24]]) {
      q.box(cell, x, top + y, z - d * (1 - k) * 0.5, w * k, t, d * k, { part: [0.1, 0.8, 0.8, 0.95] });
      box(b, fin, x, top + y + t, z - d / 2, w * k + 0.05, 0.035, d * k + 0.05);
    }
    b.add(G.cyl(0.008, 0.016, 0.38, 6, { base: true }), WHITE, { at: [x, top + 0.68, z - d / 2] });
    return [x, top + 1.08, z - d / 2];
  }
  if (crown === 'slant') {
    // a glazed wedge between two white blades
    const g = [[-w / 2, 0], [w / 2, 0], [w / 2, 0.16], [-w / 2, 0.52]];
    q.quad(cell, ...g.map(([u, v]) => [x + u, top + 0.04 + v, z + 0.004]), { part: [0.05, 0.78, 0.95, 0.97] });
    for (const e of [0.012, -d]) {
      rod(b, [x - w / 2, top + 0.56, z + e], [x + w / 2, top + 0.2, z + e], 0.022, fin);
      rod(b, [x - w / 2, top, z + e], [x - w / 2, top + 0.56, z + e], 0.018, fin);
      rod(b, [x + w / 2, top, z + e], [x + w / 2, top + 0.2, z + e], 0.018, fin);
    }
    q.quad(cell, [x + w / 2, top + 0.2, z], [x + w / 2, top + 0.2, z - d], [x - w / 2, top + 0.56, z - d], [x - w / 2, top + 0.56, z], { lo: '#d8ecfa', part: [0, 0.7, 1, 0.9] });
    return [x - w / 2, top + 0.6, z];
  }
  // a white portal frame round the plant deck
  box(b, '#54708a', x, top + 0.13, z - d / 2, w * 0.82, 0.18, d * 0.82, '#8ba6bc');
  for (let i = 0; i < 5; i++) box(b, '#a9bccb', x, top + 0.07 + i * 0.035, z - d * 0.085, w * 0.82, 0.01, 0.012);
  for (const s of [-1, 1]) box(b, fin, x + (s * w) / 2, top + 0.15, z - d / 2, 0.035, 0.26, d + 0.04);
  box(b, fin, x, top + 0.29, z - d / 2, w + 0.06, 0.04, d + 0.05);
  return [x, top + 0.34, z - d / 2];
}
const lobbies = new WeakMap();
function lobbyCell(q) {
  if (!lobbies.has(q)) lobbies.set(q, q.cell(0.8, 0.26, lobby(44)));
  return lobbies.get(q);
}

// A round tower with a ring crown and a helipad on top.
export function roundTower(b, q, x, z, r, h, paint) {
  const skin = q.cell(r * 2.6, h, paint),
    ring = (y, t, out, c = WHITE) => b.add(G.cyl(r + out, r + out, t, 24), c, { at: [x, y + t / 2, z] }),
    wrap = (cell, y, H, R, tone) => q.sheet(cell, (u, v) => [x + R * Math.sin((u - 0.5) * 3.4), y + v * H, z + R * Math.cos((u - 0.5) * 3.4)], 14, 1, { lo: tone });
  ring(0, 0.08, 0.12, STONE);
  wrap(lobbyCell(q), 0.08, 0.24, r * 0.93, '#ffffff');
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * 2.8;
    b.add(G.cyl(0.014, 0.014, 0.25, 5, { open: true }), WHITE, { at: [x + r * Math.sin(a), 0.2, z + r * Math.cos(a)] });
  }
  ring(0.32, 0.05, 0.05);
  wrap(skin, 0.37, h, r, '#ffffff');
  const top = 0.37 + h;
  ring(top, 0.055, 0.04);
  b.add(G.cyl(r * 0.72, r * 0.76, 0.17, 20), '#5d82a4', { at: [x, top + 0.14, z], to: '#a4c4dc' });
  for (let i = 0; i < 13; i++) {
    const a = (i / 12 - 0.5) * 3.4;
    b.add(G.box(0.016, 0.17, 0.016), WHITE, { at: [x + Math.sin(a) * r * 0.79, top + 0.14, z + Math.cos(a) * r * 0.79] });
  }
  ring(top + 0.225, 0.035, -r * 0.08, '#e4e8ea');
  b.add(G.torus(r * 0.62, 0.014, 4, 24), '#d9483a', { at: [x, top + 0.268, z], rot: [Math.PI / 2, 0, 0] });
  for (const u of [-0.06, 0.06]) box(b, '#ffffff', x + u, top + 0.262, z, 0.02, 0.006, 0.16);
  box(b, '#ffffff', x, top + 0.262, z, 0.12, 0.006, 0.025);
  // a windsock beside the pad
  rod(b, [x + r * 0.7, top + 0.25, z], [x + r * 0.7, top + 0.48, z], 0.006, '#e8edf0');
  b.add(G.cone(0.028, 0.14, 6), '#f08a2c', { at: [x + r * 0.7 + 0.07, top + 0.45, z], rot: [0, 0, -1.75] });
}
