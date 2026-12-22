/**
 * The gables of Amsterdam's canal houses: bell, neck, step, spout, Dutch
 * Renaissance and curved step. outline() draws the top edge of a front,
 * coping() runs a carved white moulding along any such edge, and gable() adds
 * the scrolls, pediments, hoist beams and finials that belong to each style.
 * Fronts stand on z = 0 facing +z. Uses kit.js, clad() of
 * ../belgrade/skins.js, ../rio/shapes.js and ../streets.js.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../belgrade/skins.js';
import { addRaw, archPane, mix, pane } from '../rio/shapes.js';
import { box } from '../streets.js';

export const CREAM = '#fbf0de',
  SHADE = '#e4d3ba',
  IRON = '#2c2a2e';

const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const swoop = (x0, y0, x1, y1, n = 8) => arc(n, (t) => [x0 + (x1 - x0) * Math.sin((t * Math.PI) / 2), y0 + (y1 - y0) * (1 - Math.cos((t * Math.PI) / 2))]);
// Left halves, from the eaves to the middle: x runs from -1 to 0, y from 0 to 1.
const HALF = {
  bell: [[-1, 0], [-1, 0.07], ...swoop(-0.88, 0.1, -0.4, 0.68), [-0.4, 0.74], ...arc(7, (t) => [-0.4 * Math.cos((t * Math.PI) / 2), 0.76 + 0.24 * Math.sin((t * Math.PI) / 2)])],
  neck: [[-1, 0], [-1, 0.05], ...swoop(-0.86, 0.08, -0.45, 0.5), [-0.45, 0.76], [0, 0.76]],
  step: [[-1, 0], [-1, 0.2], [-0.8, 0.2], [-0.8, 0.38], [-0.6, 0.38], [-0.6, 0.56], [-0.4, 0.56], [-0.4, 0.74], [-0.2, 0.74], [-0.2, 0.97], [0, 0.97]],
  spout: [[-1, 0], [-0.17, 0.84], [-0.17, 1], [0, 1]],
  renaissance: [[-1, 0], [-1, 0.09], [-0.84, 0.09], ...swoop(-0.84, 0.09, -0.68, 0.3, 3), [-0.6, 0.3], ...swoop(-0.6, 0.3, -0.47, 0.5, 3), [-0.4, 0.5], ...swoop(-0.4, 0.5, -0.27, 0.7, 3), [-0.2, 0.7], ...swoop(-0.2, 0.7, -0.12, 0.88, 3), [-0.12, 0.98], [0, 0.98]],
  curved: [[-1, 0], [-1, 0.14], [-0.88, 0.14], ...swoop(-0.88, 0.14, -0.62, 0.36, 4), [-0.62, 0.44], [-0.5, 0.44], ...swoop(-0.5, 0.44, -0.3, 0.64, 4), [-0.3, 0.74], [-0.16, 0.74], [-0.16, 0.95], [0, 0.95]],
};

/** Points along the top of a front `w` wide, from the left eaves to the right. */
export function outline(style, w, h, rise) {
  const half = HALF[style].map(([x, y]) => [(x * w) / 2, h + y * rise]);
  const right = half
    .slice()
    .reverse()
    .filter(([x]) => x < 0)
    .map(([x, y]) => [-x, y]);
  return [...half, ...right];
}

/** Flat front from the ground to the outline, for clad(). */
export function face(points, foot = 0) {
  const last = points[points.length - 1][0];
  const shape = new THREE.Shape([new THREE.Vector2(points[0][0], foot), new THREE.Vector2(last, foot), ...points.slice().reverse().map(([x, y]) => new THREE.Vector2(x, y))]);
  return new THREE.ShapeGeometry(shape);
}

/**
 * Sweep a moulding along points that run from left to right. `section` lists
 * [out, forward] from the inner back edge to the outer back edge.
 */
export function coping(b, points, { size = 0.045, z = 0, low = SHADE, high = CREAM, section } = {}) {
  const s = section || [[-1, 0], [-1, 0.9], [-0.15, 0.9], [0, 1.5], [1, 1.5], [1, -2.4]],
    clean = points.filter(([x, y], i) => !i || Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) > 1e-4);
  const normal = (i) => {
    const [a, c] = [clean[i], clean[i + 1]],
      l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
  };
  const mitre = clean.map((_, i) => {
    const p = normal(Math.max(0, i - 1)),
      q = normal(Math.min(clean.length - 2, i)),
      k = 1 / Math.max(0.55, 1 + p[0] * q[0] + p[1] * q[1]);
    return [(p[0] + q[0]) * k, (p[1] + q[1]) * k];
  });
  const at = (i, [n, f]) => [clean[i][0] + mitre[i][0] * n * size, clean[i][1] + mitre[i][1] * n * size, z + f * size];
  const pos = [],
    colours = [],
    y0 = Math.min(...clean.map((p) => p[1])),
    span = Math.max(0.01, Math.max(...clean.map((p) => p[1])) - y0);
  for (let i = 0; i < clean.length - 1; i++)
    for (let k = 0; k < s.length - 1; k++) {
      const [a, c, d, e] = [at(i, s[k]), at(i + 1, s[k]), at(i + 1, s[k + 1]), at(i, s[k + 1])];
      for (const p of [a, c, d, a, d, e]) {
        pos.push(...p);
        const t = mix(low, high, 0.6 + (0.4 * (p[1] - y0)) / span);
        colours.push(t.r, t.g, t.b);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(b, g);
}

// A carved volute; `s` is the side it curls towards.
function scroll(b, x, y, z, r, s) {
  b.add(G.cyl(r, r, 0.06, 14), SHADE, { at: [x, y, z], rot: [Math.PI / 2, 0, 0], to: CREAM });
  const turns = arc(15, (t) => {
    const a = t * 9.2,
      k = r * (0.9 - 0.7 * t);
    return [x + s * k * Math.cos(a), y - k * Math.sin(a), z + 0.034];
  });
  b.add(G.tube(turns, r * 0.13, 22, 4), CREAM, { to: '#fffaf0' });
  b.add(G.sphere(r * 0.2, 6, 5), CREAM, { at: [x, y, z + 0.034] });
}

function pediment(b, y, w, h, round) {
  const edge = round ? arc(9, (t) => [-(w / 2) * Math.cos(t * Math.PI), y + h * Math.sin(t * Math.PI)]) : [[-w / 2, y], [0, y + h], [w / 2, y]];
  b.add(G.extrude([...edge, [w / 2, y - 0.01], [-w / 2, y - 0.01]], 0.09), '#eadbc4', { at: [0, 0, 0.0], to: CREAM });
  coping(b, edge, { size: 0.026, z: 0.045 });
  box(b, CREAM, 0, y - 0.012, 0.03, w + 0.07, 0.035, 0.15);
  // a shell in the middle
  for (let i = -2; i <= 2; i++) b.add(G.sphere(1, 6, 4), SHADE, { at: [i * h * 0.12, y + h * (0.4 - Math.abs(i) * 0.05), 0.05], rot: [0, 0, -i * 0.4], scale: [h * 0.06, h * 0.2, 0.015], to: '#fffaf0' });
}

function finial(b, x, y, s = 1, tone = CREAM) {
  b.add(G.lathe([[0.03, 0], [0.036, 0.016], [0.014, 0.035], [0.034, 0.075], [0.026, 0.1], [0.008, 0.115], [0, 0.14]].map(([r, v]) => [r * s, v * s]), 8), SHADE, { at: [x, y, 0], to: tone });
}

// The beam that hauls furniture up to the attic, with its pulley and rope.
export function hoist(b, y, rope = 0.3) {
  box(b, '#e6d6bf', 0, y, 0.13, 0.062, 0.075, 0.34, '#fff8ea');
  b.add(G.prism(0.09, 0.04, 0.36), '#c9b69c', { at: [0, y + 0.037, 0.13], to: CREAM });
  b.add(G.torus(0.026, 0.009, 4, 9), IRON, { at: [0, y - 0.062, 0.26] });
  b.add(G.cyl(0.004, 0.004, rope, 4, { base: true }), '#b9a184', { at: [0, y - 0.09 - rope, 0.26] });
  b.add(G.torus(0.014, 0.005, 4, 8), IRON, { at: [0, y - 0.1 - rope, 0.26] });
}

/** Everything above the eaves that is white, carved or iron. */
export function gable(b, style, { w, h, rise, points, tone }) {
  const x = w / 2,
    Y = (v) => h + v * rise;
  coping(b, points, { size: style === 'bell' ? 0.05 : style === 'neck' ? 0.055 : style === 'spout' ? 0.03 : 0.036 });
  if (style === 'bell' || style === 'neck') {
    const r = style === 'neck' ? 0.115 : 0.085;
    for (const s of [-1, 1]) {
      scroll(b, s * (x - r * 0.9), Y(0.05) + r * 0.6, 0.04, r, -s);
      box(b, CREAM, s * (x - r), h - 0.02, 0.03, r * 2.1, 0.05, 0.12);
      if (style === 'neck') scroll(b, s * x * 0.53, Y(0.66), 0.035, 0.055, s);
    }
  }
  if (style === 'bell') {
    box(b, CREAM, 0, Y(0.75), 0.03, w * 0.46, 0.04, 0.11);
    for (let i = -2; i <= 2; i++) b.add(G.sphere(1, 6, 4), SHADE, { at: [i * w * 0.045, Y(0.86) - Math.abs(i) * 0.012, 0.02], rot: [0, 0, -i * 0.35], scale: [w * 0.024, rise * 0.06, 0.03], to: '#fffaf0' });
    finial(b, 0, Y(1.02), 0.8);
  }
  if (style === 'neck') {
    const wide = w * 0.56;
    box(b, '#eadbc4', 0, Y(0.8), 0.01, w * 0.47, rise * 0.06, 0.1, CREAM);
    pediment(b, Y(0.85), wide, rise * 0.16, w < 1.8);
    for (const s of [-1, 1]) box(b, CREAM, s * w * 0.225, Y(0.5), 0.02, 0.05, rise * 0.5, 0.07);
    if (w > 1.8) {
      box(b, SHADE, 0, Y(1.0), -0.03, w * 0.2, 0.09, 0.1, CREAM);
      box(b, CREAM, 0, Y(1.0) + 0.06, -0.03, w * 0.26, 0.035, 0.16);
    }
    finial(b, 0, Y(1) + (w > 1.8 ? 0.07 : 0.03), 0.85, '#e0a070');
  }
  if (style === 'step') {
    // slabs that overhang each step, as weather stones
    for (const [u, v] of [[0.9, 0.2], [0.7, 0.38], [0.5, 0.56], [0.3, 0.74]]) for (const s of [-1, 1]) box(b, CREAM, s * u * x, Y(v) + 0.026, 0.0, w * 0.125, 0.045, 0.17, '#fffaf0');
    box(b, CREAM, 0, Y(0.97) + 0.035, 0, w * 0.26, 0.05, 0.18, '#fffaf0');
    finial(b, 0, Y(0.97) + 0.06, 0.7);
  }
  if (style === 'spout') {
    box(b, CREAM, 0, Y(1) + 0.02, 0, w * 0.24, 0.045, 0.14);
    finial(b, 0, Y(1) + 0.04, 0.9);
    for (const s of [-1, 1]) box(b, CREAM, s * (x - 0.05), h + 0.03, 0.02, 0.13, 0.06, 0.12);
  }
  if (style === 'renaissance') {
    // sandstone bands with diamond bosses, and obelisks on the steps
    for (const [v, half] of [[0.0, 1], [0.3, 0.68], [0.5, 0.47], [0.7, 0.27], [0.88, 0.14]]) box(b, SHADE, 0, Y(v) + 0.012, 0.012, w * half + 0.05, 0.05, 0.07, CREAM);
    for (const [u, v] of [[0.92, 0.09], [0.64, 0.3], [0.43, 0.5], [0.235, 0.7]])
      for (const s of [-1, 1]) {
        b.add(G.box(0.055, 0.05, 0.055, { base: true }), CREAM, { at: [s * u * x, Y(v) + 0.03, 0] });
        b.add(G.cyl(0.004, 0.022, 0.13, 4, { base: true }), SHADE, { at: [s * u * x, Y(v) + 0.08, 0], to: CREAM });
        b.add(G.sphere(0.014, 6, 4), '#e0b050', { at: [s * u * x, Y(v) + 0.215, 0] });
      }
    for (const u of [-0.3, 0.3]) b.add(G.ico(0.035, 0), '#c0563c', { at: [u * x, Y(0.4), 0.006], scale: [1, 1, 0.5], to: '#e8906c' });
    b.add(archPane(0.13, 0.17), CREAM, { at: [0, Y(0.545), 0.012] });
    b.add(archPane(0.09, 0.14), '#4a3a38', { at: [0, Y(0.555), 0.016] });
    clad(b, 'brick', G.box(w * 0.17, rise * 0.13, 0.17), '#7c4634', { at: [0, Y(1.06), 0], to: '#b0725a' });
    box(b, CREAM, 0, Y(1.12), 0, w * 0.22, 0.035, 0.22);
    for (const s of [-1, 1]) b.add(G.cyl(0.022, 0.028, 0.09, 7, { base: true }), '#a8664c', { at: [s * 0.055, Y(1.12) + 0.015, 0], to: '#dca888' });
  }
  if (style === 'curved') {
    for (const [u, v] of [[0.94, 0.14], [0.56, 0.44], [0.23, 0.74]]) for (const s of [-1, 1]) box(b, CREAM, s * u * x, Y(v) + 0.03, 0, w * 0.085, 0.05, 0.16, '#fffaf0');
    box(b, CREAM, 0, Y(0.95) + 0.03, 0, w * 0.2, 0.05, 0.16, '#fffaf0');
    finial(b, 0, Y(0.95) + 0.05);
    for (const s of [-1, 1]) scroll(b, s * x * 0.86, Y(0.03), 0.02, 0.05, -s);
    // relieving arch over the attic window
    coping(b, arc(10, (t) => [-0.36 * w * Math.cos(t * Math.PI), h + 0.02 + rise * 0.42 * Math.sin(t * Math.PI)]), { size: 0.014, z: 0.004, low: tone, high: mix(tone, '#d08468', 0.45) });
  }
}

// A carved and painted stone that names the house.
export function gableStone(b, x, y, i) {
  const [ground, figure] = [['#3f6ea0', '#f0c860'], ['#4c7a4e', '#fff0dc'], ['#9c3a34', '#f4d890'], ['#d8b45c', '#5a3c34']][i % 4];
  b.add(pane(0.2, 0.15), CREAM, { at: [x, y, 0.008] });
  b.add(pane(0.165, 0.115), ground, { at: [x, y, 0.012] });
  if (i % 4 === 0) {
    // a ship
    b.add(G.extrude([[-0.05, 0], [0.05, 0], [0.032, -0.024], [-0.032, -0.024]], 0.012), figure, { at: [x, y - 0.02, 0.016] });
    for (const u of [-0.018, 0.02]) b.add(G.extrude([[-0.014, 0], [0.018, 0], [0, 0.05]], 0.01), '#fff6e6', { at: [x + u, y - 0.016, 0.016] });
  } else if (i % 4 === 1) for (let k = 0; k < 6; k++) b.add(G.sphere(0.014, 6, 4), figure, { at: [x + 0.024 * Math.cos(k * 1.05), y + 0.024 * Math.sin(k * 1.05), 0.014], scale: [1, 1, 0.5] });
  else if (i % 4 === 2) b.add(G.cyl(0.04, 0.026, 0.01, 5), figure, { at: [x, y, 0.016], rot: [Math.PI / 2, 0, 0] });
  else for (const s of [-1, 1]) b.add(G.box(0.012, 0.09, 0.01), figure, { at: [x, y, 0.016], rot: [0, 0, s * 0.7] });
}
