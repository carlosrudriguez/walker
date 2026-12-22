/**
 * The Belle Époque blocks of Buenos Aires: shops with awnings, a first floor
 * with a stone balcony, French windows with iron railings and hoods, corner
 * towers under slate, copper or tiled cupolas, mansards with dormers and
 * chimneys, or a flat roof with balustrade and water tanks. A block runs from
 * x = 0 to its width with its front on z = 0. Uses kit.js, ./parts.js and
 * ../shared/; the list of blocks is in ./skyline.js.
 */
import { G } from '../../kit.js';
import { archPane, mix, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { GLASS, IRON, SKY, balusters, chimney, cornice, joints, pilaster, railing, win } from './parts.js';
import { bud, section } from './rods.js';

export const SLATE = ['#46526a', '#a0aec4'],
  COPPER = ['#3c7c70', '#a4d4c0'],
  TILE = ['#8c2c2c', '#dc6c54'];
const GROUND = 0.66,
  FLOOR = 0.46,
  BAY = 0.42;

// A pane bent round a tower of radius r, at angle a.
const round = (b, g, c, a, r, y, o = {}) => b.add(g, c, { at: [r * Math.sin(a), y, r * Math.cos(a)], rot: [0, a, 0], ...o });

/** A cupola on its drum, standing on y = 0. */
function cupola(b, r, tint, trim, [low, high], kind) {
  b.add(G.cyl(r * 1.12, r * 1.06, 0.07, 14), trim, { at: [0, 0.035, 0] });
  b.add(G.cyl(r * 0.92, r * 0.92, 0.34, 14), tint, { at: [0, 0.24, 0], to: trim });
  for (let i = 0; i < 5; i++) {
    const a = -1.2 + i * 0.6;
    round(b, archPane(0.13, 0.25), trim, a, r * 0.925, 0.1);
    round(b, archPane(0.09, 0.21), GLASS[i % 3], a, r * 0.93, 0.11, { to: SKY[i % 3] });
    round(b, G.cyl(0.013, 0.016, 0.28, 4, { base: true, open: true }), trim, a + 0.3, r * 0.97, 0.08);
  }
  b.add(G.cyl(r * 1.1, r * 1.02, 0.06, 14), trim, { at: [0, 0.43, 0] });
  const profile = kind === 'bell' ? [[1.0, 0], [0.98, 0.3], [0.82, 0.68], [0.5, 1.02], [0.3, 1.36], [0.2, 1.72], [0.15, 1.8]] : kind === 'spire' ? [[1.0, 0], [0.86, 0.35], [0.62, 0.9], [0.34, 1.6], [0.14, 2.2]] : [[0.98, 0], [1.0, 0.26], [0.92, 0.66], [0.7, 1.05], [0.44, 1.32], [0.22, 1.48]];
  const high1 = profile[profile.length - 1];
  clad(b, 'copper', G.lathe(profile.map(([u, v]) => [u * r, v * r]), 14), low, { at: [0, 0.46, 0], to: high });
  for (let i = 0; i < 7; i++) {
    const a = -1.5 + i * 0.5;
    b.add(G.tube(profile.map(([u, v]) => [(u * r + 0.006) * Math.sin(a), 0.46 + v * r, (u * r + 0.006) * Math.cos(a)]), 0.009, 5, 3), low, { to: high });
  }
  for (const a of [-0.8, 0, 0.8]) {
    round(b, G.torus(0.05, 0.014, 3, 9), trim, a, r * 0.96, 0.46 + r * 0.52);
    round(b, G.cyl(0.048, 0.048, 0.02, 10).rotateX(Math.PI / 2), '#33425a', a, r * 0.95, 0.46 + r * 0.52, { to: '#94b0cc' });
  }
  // lantern, finial and vane
  const y = 0.46 + high1[1] * r;
  b.add(G.cyl(r * 0.27, r * 0.3, 0.035, 10), trim, { at: [0, y, 0] });
  for (let i = 0; i < 6; i++) b.add(G.cyl(0.01, 0.01, 0.15, 4), trim, { at: [r * 0.2 * Math.cos(i * 1.047), y + 0.085, r * 0.2 * Math.sin(i * 1.047)] });
  b.add(G.cyl(r * 0.12, r * 0.12, 0.14, 7), '#3c4a5c', { at: [0, y + 0.085, 0] });
  b.add(G.lathe([[r * 0.3, 0], [r * 0.2, 0.06], [0.02, 0.14], [0.012, 0.16], [0.026, 0.2], [0.006, 0.24], [0.005, 0.4], [0, 0.41]], 9), low, { at: [0, y + 0.16, 0], to: '#ecc25c' });
}

// The round corner tower that carries the cupola.
function turret(b, r, floors, o, rand) {
  const { tint, trim } = o,
    top = GROUND + floors * FLOOR;
  clad(b, 'plaster', G.cyl(r, r, top, 14), mix(tint, '#8c6c50', 0.3), { at: [0, top / 2, 0], to: tint });
  for (let i = 1; i < 6; i++) b.add(G.cyl(r + 0.004, r + 0.004, 0.008, 14), mix(tint, '#6c5444', 0.45), { at: [0, (i / 6) * GROUND, 0] });
  for (let f = 0; f <= floors; f++) {
    const y = f ? GROUND + (f - 1) * FLOOR + 0.06 : 0.08,
      h = f ? 0.32 : 0.46;
    b.add(G.cyl(r + 0.03, r + 0.02, 0.03, 14), trim, { at: [0, GROUND + f * FLOOR - 0.01, 0] });
    for (const a of [-0.95, -0.32, 0.32, 0.95]) {
      const shape = f === 0 || f === floors ? archPane : (w, v) => pane(w, v).translate(0, v / 2, 0),
        i = Math.floor(rand() * 3);
      round(b, shape(0.19, h + 0.03), trim, a, r + 0.006, y);
      round(b, shape(0.13, h), GLASS[i], a, r + 0.012, y, { to: SKY[i] });
      round(b, pane(0.01, h * 0.96), '#fff8ec', a, r + 0.017, y + h * 0.48);
      if (f) round(b, G.box(0.22, 0.022, 0.05), trim, a, r + 0.02, y + h + 0.045);
    }
    if (f && f < floors) {
      b.add(G.cyl(r + 0.1, r + 0.05, 0.03, 14), trim, { at: [0, y - 0.03, 0] });
      b.add(G.torus(r + 0.09, 0.008, 3, 14), IRON, { at: [0, y + 0.1, 0], rot: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 15; i++) round(b, pane(0.008, 0.11), IRON, -1.5 + (i / 14) * 3, r + 0.09, y + 0.045);
    }
  }
}

function dormer(b, x, y, z, { tint, trim, roof }, tall) {
  const h = tall ? 0.3 : 0.22;
  b.add(G.box(0.2, h, 0.22), tint, { at: [x, y + h / 2, z - 0.1], to: trim });
  b.add(archPane(0.115, h - 0.05), GLASS[1], { at: [x, y + 0.03, z + 0.012], to: SKY[1] });
  b.add(pane(0.009, h - 0.06), '#fff8ec', { at: [x, y + h / 2, z + 0.015] });
  b.add(G.extrude([[-0.135, 0], [0.135, 0], [0.08, 0.055], [0, 0.085], [-0.08, 0.055]], 0.27), roof[0], { at: [x, y + h, z - 0.08], to: roof[1] });
  b.add(G.sphere(0.014, 5, 4), trim, { at: [x, y + h + 0.09, z + 0.03] });
}

function shop(b, x, w, c, trim, rand, i) {
  b.add(pane(w - 0.05, 0.5), trim, { at: [x, 0.29, 0.006] });
  b.add(pane(w - 0.09, 0.45), '#2c3440', { at: [x, 0.27, 0.01], to: rand() < 0.4 ? '#f0c078' : '#7c98ac' });
  b.add(pane(w - 0.09, 0.08), mix(c, '#20242c', 0.35), { at: [x, 0.09, 0.014] });
  for (const u of [-0.17, 0.17]) b.add(pane(0.012, 0.44), '#3c3430', { at: [x + u * w, 0.27, 0.014] });
  // goods in the window: bread, books, flowers
  for (let k = 0; k < 3; k++) b.add(bud(0.026), [['#e8a850', '#c87c38'], ['#c84440', '#3c70a8'], ['#f07ca0', '#fff0dc']][i % 3][k % 2], { at: [x + (k / 2 - 0.5) * w * 0.5, 0.15, 0.02] });
  b.add(section([[0.2, 0], [0, 0.09], [0, 0.11], [0.2, 0.016]], w - 0.03), c, { at: [x, 0.44, 0.01], to: mix(c, '#ffffff', 0.25) });
  const n = 5;
  for (let k = 0; k < n; k++) b.add(pane((w - 0.03) / n, 0.045), k % 2 ? '#fff6e6' : c, { at: [x + ((k + 0.5) / n - 0.5) * (w - 0.03), 0.43, 0.212] });
}

/** `o`: w, floors, tint, trim, roof, flat, cupola (-1 left, 1 right), kind, pediment, awning, full. */
export function belle(b, o, rand) {
  const { w, floors = 4, flat, cupola: side = 0, kind, pediment, awning = '#8c3430', full = true } = o,
    { tint, trim = '#fff6e4', roof = SLATE } = o,
    d = 1.5,
    r = 0.38,
    top = GROUND + floors * FLOOR,
    n = Math.max(3, Math.round((w - (side ? r * 1.5 : 0)) / BAY)),
    x0 = side < 0 ? r * 1.6 : 0.04,
    x1 = side > 0 ? w - r * 1.6 : w - 0.04,
    dx = (x1 - x0) / n,
    c = { tint, trim, roof };
  clad(b, 'plaster', G.box(w, top, d), mix(tint, '#8c6c50', 0.3), { at: [w / 2, top / 2, -d / 2], to: tint });
  if (full) {
    box(b, '#8c8078', w / 2, 0.04, 0.01, w + 0.02, 0.08, 0.05, '#b8aca0');
    joints(b, 0, w, 0.08, GROUND, 6, 0.003, mix(tint, '#6c5444', 0.45));
  }
  cornice(b, 0, w, GROUND - 0.05, 0, trim, { dentils: false, out: 0.05 });
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * dx;
    if (full) {
      if (i === Math.floor(n / 2)) {
        // the street door
        b.add(archPane(0.28, 0.54), trim, { at: [x, 0.02, 0.006] });
        b.add(archPane(0.2, 0.48), '#4c3024', { at: [x, 0.02, 0.012], to: '#94603c' });
        b.add(pane(0.01, 0.38), '#2c1c18', { at: [x, 0.21, 0.016] });
        for (const e of [-1, 1]) for (const v of [0.12, 0.28]) b.add(pane(0.06, 0.11), '#b47c50', { at: [x + e * 0.045, v, 0.015] });
      } else shop(b, x, dx, [awning, '#2f6a50', '#c88c2c'][(i + n) % 3 === 0 ? 1 : 0], trim, rand, i);
    }
    for (let f = full ? 0 : 2; f < floors; f++) {
      const y = GROUND + f * FLOOR + 0.05,
        last = f === floors - 1;
      win(b, x, y, 0.15, last ? 0.27 : 0.32, rand, { arch: last, trim, hood: last || !full ? 0 : [2, 3, 1][f % 3], rows: full ? 3 : 2, sill: last, edge: 0.03 });
      if (!full || last) continue;
      if (f && f % 2 === 0) railing(b, x - 0.13, x + 0.13, y - 0.015, 0.07, 0.11, IRON, 0.037);
      if (f && f % 2 === 0) box(b, trim, x, y - 0.024, 0.04, 0.3, 0.024, 0.09);
      if (rand() < 0.16) for (let k = 0; k < 3; k++) b.add(bud(0.026), k === 1 ? '#f0506c' : '#4c9444', { at: [x - 0.05 + k * 0.05, y + 0.025, 0.055] });
    }
  }
  if (full) {
    // the stone balcony of the first floor, iron ones along the next
    box(b, trim, (x0 + x1) / 2, GROUND + 0.028, 0.07, x1 - x0, 0.03, 0.15);
    balusters(b, x0, x1, GROUND + 0.04, 0.13, 0.1, trim, { step: 0.07, posts: 4 });
    if (floors > 2) {
      box(b, trim, (x0 + x1) / 2, GROUND + FLOOR + 0.024, 0.055, x1 - x0, 0.026, 0.12);
      railing(b, x0, x1, GROUND + FLOOR + 0.035, 0.108, 0.11, IRON, 0.07);
    }
    for (let i = 0; i <= n; i += Math.max(1, Math.round(n / 3))) pilaster(b, Math.min(w - 0.05, Math.max(0.05, x0 + i * dx)), GROUND + FLOOR + 0.06, 0.06, (floors - 2) * FLOOR + 0.26, 0, tint, { to: trim });
  }
  for (let f = 1; f < floors; f++) box(b, trim, w / 2, GROUND + f * FLOOR - 0.01, 0.012, w + 0.01, 0.02, 0.03);
  cornice(b, 0, w, top - 0.04, 0, trim, { out: 0.1, dentils: full });

  if (flat) {
    const y = top + 0.04;
    balusters(b, 0.02, w - 0.02, y, 0.0, 0.13, trim, { step: full ? 0.062 : 0.09, posts: n });
    box(b, tint, w * 0.68, y + 0.15, -0.7, 0.6, 0.32, 0.5, trim);
    box(b, trim, w * 0.68, y + 0.32, -0.7, 0.68, 0.03, 0.58);
    b.add(pane(0.13, 0.22), '#5c7c90', { at: [w * 0.62, y + 0.12, -0.445] });
    // water tanks on legs and a line of washing
    for (const [u, s] of [[0.24, 1], [0.35, 0.8]]) {
      for (const e of [-1, 1]) box(b, IRON, w * u + e * 0.09 * s, y + 0.09, -0.55, 0.014, 0.2, 0.014);
      b.add(G.cyl(0.14 * s, 0.14 * s, 0.24 * s, 12, { base: true }), '#8894a0', { at: [w * u, y + 0.18, -0.6], to: '#ccd4d8' });
      b.add(G.cone(0.155 * s, 0.07, 12, { base: true }), '#6c7884', { at: [w * u, y + 0.18 + 0.24 * s, -0.6], to: '#b4bec4' });
    }
    chimney(b, w * 0.9, y, -0.5, 0.36, '#b4704c', { to: '#dca078' });
  } else {
    clad(b, 'slate', section([[0.03, 0], [-d, 0], [-d + 0.2, 0.44], [-0.26, 0.44], [-0.1, 0.27]], w), roof[0], { at: [w / 2, top + 0.045, 0], to: roof[1] });
    box(b, mix(...roof, 0.7), w / 2, top + 0.49, -0.72, w - 0.04, 0.03, 0.96, '#c4ccd4');
    if (full) for (let i = 0; i < Math.round(w / 0.12); i++) b.add(G.cone(0.01, i % 2 ? 0.05 : 0.08, 3), IRON, { at: [0.05 + i * 0.12, top + 0.53, -0.26] });
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * dx;
      if (pediment && Math.abs(x - w / 2) < 0.6) continue;
      if (i % 2 === 0 || full) dormer(b, x, top + 0.06, 0.02, c, i % 2 === 0);
    }
    for (const [u, z, pots] of [[0.2, -0.62, 3], [0.5, -0.8, 2], [0.8, -0.55, 3]]) chimney(b, w * u, top + 0.34, z, 0.42, '#b4704c', { pots, to: '#dca078' });
  }
  if (pediment) {
    const x = w / 2;
    b.add(G.box(1.04, 0.3, 0.16), tint, { at: [x, top + 0.2, -0.04], to: trim });
    b.add(G.extrude([[-0.6, 0], [0.6, 0], [0.34, 0.16], [0, 0.25], [-0.34, 0.16]], 0.2), trim, { at: [x, top + 0.35, -0.03] });
    b.add(G.torus(0.1, 0.024, 5, 16), trim, { at: [x, top + 0.2, 0.05] });
    b.add(G.cyl(0.095, 0.095, 0.01, 16), '#fffaf0', { at: [x, top + 0.2, 0.046], rot: [Math.PI / 2, 0, 0] });
    b.add(pane(0.012, 0.075), '#2c2a30', { at: [x, top + 0.225, 0.056] });
    b.add(pane(0.055, 0.012), '#2c2a30', { at: [x + 0.024, top + 0.2, 0.056] });
    for (const e of [-1, 1]) {
      pilaster(b, x + e * 0.42, top + 0.05, 0.08, 0.29, 0.04, tint, { to: trim });
      b.add(G.lathe([[0.035, 0], [0.014, 0.02], [0.042, 0.06], [0.03, 0.09], [0, 0.14]], 7), trim, { at: [x + e * 0.54, top + 0.36, 0] });
      b.add(G.torus(0.06, 0.018, 4, 10, 4.4), trim, { at: [x + e * 0.22, top + 0.18, 0.05] });
    }
  }
  if (side) b.sub({ at: [side < 0 ? r * 0.72 : w - r * 0.72, 0, -r * 0.5] }, (p) => {
      if (full) turret(p, r, floors, c, rand);
      else p.add(G.cyl(r, r, top, 16, { base: true }), tint, { to: trim });
      p.sub({ at: [0, top + 0.03, 0] }, (q) => cupola(q, r, tint, trim, roof, kind));
    });
}
