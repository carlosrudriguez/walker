/**
 * Classical parts shared by the monuments of Rome's skyline: columns with leafy
 * capitals, pediments, cornices with dentils, balustrades, framed windows, open
 * arcades, robed statues, gilded crosses and ribbed domes on their drums.
 * Everything faces +z and stands on the y it is given. Uses kit.js, ./surfaces.js
 * and the shapes, skins and streets of ../shared/.
 */
import { G, THREE } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';

export const TAU = Math.PI * 2;
export const STONE = '#c9b496', // travertine in shade and in the evening sun
  PALE = '#f2e4cc',
  TRIM = '#fbf0dc',
  JOINT = '#a48c72',
  DARK = '#3a2c28',
  GOLD = '#dc9f2c',
  GOLD_LIGHT = '#ffe48c',
  LEAD = '#5f7890',
  LEAD_LIGHT = '#b4c6d4';

// A wall w wide and h tall pierced by arches [[centre, width, height], ...] from the ground.
export function pierced(w, h, t, openings, seg = 7) {
  const pts = [[-w / 2, 0]];
  for (const [x, ow, oh] of openings) {
    pts.push([x - ow / 2, 0], [x - ow / 2, oh - ow / 2]);
    for (let i = 1; i < seg; i++) {
      const a = Math.PI * (1 - i / seg);
      pts.push([x + (Math.cos(a) * ow) / 2, oh - ow / 2 + (Math.sin(a) * ow) / 2]);
    }
    pts.push([x + ow / 2, oh - ow / 2], [x + ow / 2, 0]);
  }
  pts.push([w / 2, 0], [w / 2, h], [-w / 2, h]);
  return G.extrude(pts, t);
}

/** A column `h` tall in all, from its plinth to the top of its abacus. */
export function column(b, x, y, z, r, h, { low = STONE, high = TRIM, seg = 9, leafy = true } = {}) {
  const cap = r * (leafy ? 2.5 : 1.2);
  box(b, low, x, y + r * 0.35, z, r * 2.9, r * 0.7, r * 2.9, high);
  b.add(G.cyl(r * 1.05, r * 1.35, r * 0.7, seg, { base: true, open: true }), high, { at: [x, y + r * 0.7, z] });
  b.add(G.cyl(r * 0.86, r, h - cap - r * 1.4, seg, { base: true, open: true }), low, { at: [x, y + r * 1.4, z], to: high });
  b.add(G.cyl(r * 1.5, r * 0.88, cap * 0.78, seg, { base: true, open: true }), low, { at: [x, y + h - cap, z], to: high });
  if (leafy)
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * (Math.PI / 2);
      b.add(G.pyramid(r * 0.8, r * 1.1), low, { at: [x + r * 1.05 * Math.sin(a), y + h - cap * 0.98, z + r * 1.05 * Math.cos(a)], rot: [0, a, 0], to: high });
    }
  box(b, high, x, y + h - cap * 0.11, z, r * 3.1, cap * 0.22, r * 3.1);
}

/** Mouldings along the top of a wall w wide: y is the upper edge. */
export function cornice(b, x, y, z, w, { d = 0.1, s = 1, dentils = 0, low = STONE, high = TRIM } = {}) {
  box(b, low, x, y - 0.075 * s, z, w + 0.02 * s, 0.03 * s, d, high);
  box(b, high, x, y - 0.018 * s, z + 0.03 * s, w + 0.09 * s, 0.036 * s, d + 0.05 * s, '#fff8ea');
  box(b, low, x, y - 0.045 * s, z + 0.014 * s, w + 0.05 * s, 0.022 * s, d + 0.02 * s);
  for (let i = 0; i < dentils; i++) box(b, high, x + ((i + 0.5) / dentils - 0.5) * w, y - 0.05 * s, z + d / 2 + 0.018 * s, (w / dentils) * 0.5, 0.026 * s, 0.03 * s);
}

/** A triangular pediment standing on y, with a sunk field and raking mouldings. */
export function pediment(b, x, y, z, w, h, d, { low = STONE, high = TRIM, field = '#d9c4a6', size = 0.026 } = {}) {
  b.add(G.prism(w, h, d), low, { at: [x, y, z - d / 2], to: high });
  b.add(G.extrude([[-w * 0.4, 0], [w * 0.4, 0], [0, h * 0.78]], 0.004), field, { at: [x, y + size, z + 0.003], to: high });
  const l = Math.hypot(w / 2, h),
    a = Math.atan2(h, w / 2);
  for (const s of [-1, 1]) b.add(G.box(l + size, size, 0.06), low, { at: [x + (s * w) / 4, y + h / 2, z + 0.018], rot: [0, 0, -s * a], to: '#fff8ea' });
  box(b, high, x, y + size * 0.4, z + 0.02, w + 0.04, size, 0.066);
}

// The outline of a turned post, for one too small to show its roundness.
export const cutout = (half) => new THREE.ShapeGeometry(new THREE.Shape([...half, ...half.map(([u, v]) => [-u, v]).reverse()].map((p) => new THREE.Vector2(...p))));

// `n` balusters under a rail from x0 to x1, with a post at both ends.
export function balustrade(b, x0, x1, y, z, h, n, { low = STONE, high = TRIM, posts = true } = {}) {
  const w = x1 - x0,
    x = (x0 + x1) / 2,
    r = Math.min(h * 0.17, (w / n) * 0.36);
  const post = h < 0.12 ? cutout([[r * 0.7, 0], [r, h * 0.32], [r * 0.5, h * 0.86]]) : G.lathe([[r * 0.6, 0], [r, h * 0.3], [r * 0.45, h * 0.62], [r * 0.7, h * 0.86]], 5);
  for (let i = 0; i < n; i++) b.add(post, low, { at: [x0 + ((i + 0.5) / n) * w, y, z], to: high });
  box(b, high, x, y + h * 0.92, z, w, h * 0.16, h * 0.34, '#fff8ea');
  box(b, low, x, y + h * 0.04, z, w, h * 0.12, h * 0.3, high);
  if (posts) for (const u of [x0, x1]) box(b, low, u, y + h * 0.52, z, h * 0.4, h * 1.04, h * 0.42, high);
}

/**
 * A window centred on x, standing on y. `hood` crowns it: 1 a ledge, 2 a small
 * pediment, 3 a curved one. `lit` shows lamplight; `round` gives it an arch.
 */
export function opening(b, x, y, z, w, h, { hood = 0, sill = true, round = false, lit = false, frame = TRIM, glass = '#4a4650', shine = '#a49088', bars = true, e = w * 0.2 } = {}) {
  const face = round ? archPane : pane,
    at = (dy, dz) => [x, round ? y + dy : y + h / 2, z + dz];
  b.add(face(w + e * 2, h + e * (round ? 1 : 2)), frame, { at: at(0, 0.004), to: '#fff8ea' });
  b.add(face(w, h), lit ? '#d8843a' : glass, { at: at(0, 0.008), to: lit ? '#ffd888' : shine });
  if (bars) {
    b.add(pane(w * 0.08, h * 0.96), lit ? '#8a5230' : frame, { at: [x, y + h * 0.48, z + 0.011] });
    b.add(pane(w, w * 0.07), lit ? '#8a5230' : frame, { at: [x, y + h * 0.62, z + 0.011] });
  }
  if (sill) box(b, STONE, x, y - e * 0.8, z + 0.012, w + e * 3, e * 0.7, 0.034, TRIM);
  if (!hood) return;
  const v = y + h + e * 1.4,
    u = w / 2 + e * 1.7;
  box(b, frame, x, v, z + 0.018, u * 2, e * 0.8, 0.044);
  if (hood === 2) b.add(G.extrude([[-u, 0], [u, 0], [0, u * 0.5]], 0.036), STONE, { at: [x, v + e * 0.3, z + 0.018], to: '#fff8ea' });
  if (hood === 3) b.add(G.extrude([[-u, 0], [u, 0], [u * 0.72, u * 0.27], [0, u * 0.42], [-u * 0.72, u * 0.27]], 0.036), STONE, { at: [x, v + e * 0.3, z + 0.018], to: '#fff8ea' });
}

/**
 * A robed figure `h` tall. `arm` raises one hand (-1 left, 1 right), `staff`
 * gives it something to hold, `wings` make it an angel.
 */
export function statue(b, x, y, z, h, { low = '#cdbb9e', high = '#fff6e4', arm = 0, staff = false, wings = false, turn = 0, mat, seg = 7 } = {}) {
  if (h < 0.22) return figurine(b, x, y, z, h, { low, high, arm, wings, turn });
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: h }, (p) => {
    const o = { to: high, mat };
    // robe with folds, a cloak across it, shoulders, neck and head
    p.add(G.lathe([[0.17, 0], [0.15, 0.16], [0.11, 0.4], [0.125, 0.52], [0.15, 0.7], [0.09, 0.79], [0.035, 0.82]], seg), low, { ...o, scale: [1, 1, 0.74] });
    if (h > 0.3) for (const [u, t] of [[-0.09, 0.1], [0.0, -0.06], [0.08, 0.05]]) p.add(G.cyl(0.012, 0.03, 0.44, 4, { base: true, open: true }), high, { at: [u, 0, 0.09], rot: [-0.09, 0, t], mat });
    p.add(G.tube([[-0.15, 0.7, 0.02], [0.02, 0.54, 0.12], [0.14, 0.34, 0.05]], 0.04, 3, 3), low, o);
    p.add(G.ico(0.075, h > 0.3 ? 1 : 0), low, { at: [0, 0.895, 0.01], scale: [0.86, 1.12, 0.95], ...o });
    for (const s of [-1, 1]) {
      const up = arm === s,
        elbow = up ? [s * 0.25, 0.68, 0.04] : [s * 0.2, 0.52, 0.03],
        hand = up ? [s * 0.27, 0.92, 0.08] : [s * 0.08, 0.46, 0.14];
      p.add(G.tube([[s * 0.13, 0.72, 0], elbow, hand], 0.035, 2, 4), low, o);
      if (wings) p.add(G.extrude([[0, 0], [0.1, 0.16], [0.3, 0.3], [0.33, 0.12], [0.24, -0.12], [0.1, -0.3], [0.03, -0.14]].map(([u, v]) => [u * s, v]), 0.03), low, { at: [s * 0.03, 0.62, -0.1], rot: [0, s * 0.35, 0], ...o });
    }
    if (staff) {
      const s = arm || 1;
      p.add(G.cyl(0.014, 0.014, 1.12, 4, { base: true, open: true }), high, { at: [s * (arm ? 0.27 : 0.13), arm ? 0 : -0.02, arm ? 0.08 : 0.15], mat });
      if (arm) p.add(G.box(0.2, 0.03, 0.02), high, { at: [s * 0.27, 1.0, 0.08], mat });
    }
  });
}

// The same figure for a frieze or a skyline of saints, with only what shows.
function figurine(b, x, y, z, h, { low, high, arm, wings, turn }) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: h }, (p) => {
    p.add(G.lathe([[0.17, 0], [0.11, 0.38], [0.155, 0.7], [0.04, 0.82]], 5), low, { to: high, scale: [1, 1, 0.74] });
    p.add(G.ico(0.085, 0), low, { at: [0, 0.89, 0.01], to: high });
    for (const s of [-1, 1]) {
      if (arm === s) p.add(G.box(0.07, 0.34, 0.07), low, { at: [s * 0.2, 0.8, 0.05], rot: [0, 0, -s * 0.35], to: high });
      if (wings) p.add(G.extrude([[0, 0], [s * 0.3, 0.3], [s * 0.26, -0.1], [s * 0.04, -0.2]], 0.03), low, { at: [s * 0.03, 0.62, -0.1], rot: [0, s * 0.35, 0], to: high });
    }
  });
}

export function cross(b, x, y, z, s) {
  b.add(G.ico(0.17 * s, 1), GOLD, { at: [x, y + 0.14 * s, z], to: GOLD_LIGHT, mat: 'paint' });
  box(b, GOLD, x, y + 0.6 * s, z, 0.075 * s, 0.76 * s, 0.06 * s, GOLD_LIGHT);
  box(b, GOLD_LIGHT, x, y + 0.7 * s, z, 0.38 * s, 0.075 * s, 0.06 * s);
}

// Profile of a pointed dome: `rise` above its springing, cut off for a lantern.
export const shell = (r, rise, n = 10, end = 1.34) => Array.from({ length: n + 1 }, (_, i) => [r * Math.cos((i / n) * end), rise * Math.sin((i / n) * end)]);

/**
 * A dome on its drum, standing on y = 0. `sides` windows ring the drum, ribs run
 * up between them and a lantern with a cross stands on top.
 */
export function cupola(b, { r, drum, rise = r * 1.2, sides = 8, skin = 'copper', low = LEAD, high = LEAD_LIGHT, rib = '#cddae2', wall = STONE, pale = PALE, top = 1, far = false }) {
  const step = TAU / sides;
  clad(b, 'plaster', G.cyl(r * 0.94, r * 0.96, drum, sides * 2, { base: true, open: true }), wall, { rot: [0, step / 4, 0], to: pale });
  for (let i = 0; i < sides; i++) {
    const a = i * step + (sides % 4 ? 0 : step / 2);
    if (Math.cos(a) < -0.25) continue;
    b.sub({ rot: [0, a, 0] }, (p) => opening(p, 0, drum * 0.2, r * 0.945, r * 0.26, drum * 0.5, { hood: far ? 0 : (i % 2) + 2, e: r * 0.045, bars: r > 0.4 && !far, sill: !far }));
    b.sub({ rot: [0, a + step / 2, 0] }, (p) => {
      for (const e of far ? [0] : [-0.09, 0.09]) p.add(G.cyl(r * 0.042, r * 0.05, drum * 0.86, 6, { base: true, open: true }), wall, { at: [e * r, 0.02, r * 0.99], to: TRIM });
      box(p, pale, 0, drum * 0.93, r * 0.98, r * 0.3, drum * 0.1, r * 0.16, TRIM);
    });
  }
  b.add(G.lathe([[r * 0.98, drum], [r * 1.08, drum + 0.012], [r * 1.09, drum + r * 0.07], [r, drum + r * 0.1]], sides * (far ? 2 : 3)), wall, { to: '#fff8ea' });
  b.sub({ at: [0, drum + r * 0.08, 0] }, (p) => {
    const g = G.lathe(shell(r, rise, far ? 6 : 10), sides * (far ? 2 : 3));
    g.rotateY(Math.PI);
    clad(p, skin, g, low, { to: high, wrap: skin === 'copper' ? [sides / 2, rise * 1.6] : [sides, rise * 1.8] });
    for (let i = 0; i < sides; i++) {
      const a = (i + (sides % 4 ? 0.5 : 0)) * step;
      if (Math.cos(a) < -0.1) continue;
      p.add(G.tube(shell(r * 1.012, rise, 6).map(([u, v]) => [u * Math.sin(a), v, u * Math.cos(a)]), r * 0.028, far ? 5 : 8, far ? 3 : 4), low, { to: rib });
    }
    // lantern
    const y = rise * Math.sin(1.34) - 0.01,
      s = r * top;
    p.add(G.cyl(s * 0.27, s * 0.3, s * 0.09, 14, { base: true }), wall, { at: [0, y, 0], to: TRIM });
    p.add(G.cyl(s * 0.13, s * 0.13, s * 0.42, 8, { base: true, open: true }), '#6a5448', { at: [0, y + s * 0.09, 0], to: '#a48468' });
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * (TAU / 8);
      p.add(G.cyl(s * 0.026, s * 0.03, s * 0.42, 5, { base: true, open: true }), wall, { at: [s * 0.185 * Math.sin(a), y + s * 0.09, s * 0.185 * Math.cos(a)], to: TRIM });
    }
    p.add(G.cyl(s * 0.25, s * 0.23, s * 0.06, 14, { base: true }), TRIM, { at: [0, y + s * 0.5, 0] });
    p.add(G.lathe([[s * 0.21, 0], [s * 0.13, s * 0.09], [s * 0.05, s * 0.28], [0, s * 0.33]], 10), low, { at: [0, y + s * 0.56, 0], to: high });
    cross(p, 0, y + s * 0.86, 0, s * 0.42);
  });
}
