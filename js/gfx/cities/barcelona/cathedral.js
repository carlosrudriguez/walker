/**
 * Barcelona Cathedral: the great door under its rings of arches and pierced
 * gable, traceried windows, two front spires, the octagonal bell towers behind,
 * and the lantern whose openwork spire carries Saint Helena and her cross.
 * Stands on y = 0 with the wall on z = 0, centred on the door.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { mix } from '../shared/shapes.js';
import { face, outline, pointed } from './faces.js';
import { FINE, bar, flat, gem, pane, saint, solid } from './sculpt.js';

const STONE = '#a08c66',
  PALE = '#e2d0ac',
  DARK = '#6c5c44',
  EIGHTH = Math.PI / 4;
const HIGH = 1.3; // the parapet of the front

const arch = (b, x, y, z, w, h, tone, to) => flat(b, outline(pointed(w, h)), tone, [x, y, z], to);
const block = (b, x, y, z, w, h, d) => {
  clad(b, 'stone', G.box(w, h, d), STONE, { at: [x, y + h / 2, z], to: PALE });
  b.add(G.box(w - 0.02, h - 0.02, d - 0.02), STONE, { at: [x, y + h / 2, z] });
};
function octagon(b, x, y, z, r0, r1, h, skin = true) {
  const g = G.cyl(r1, r0, h, 8, { base: true });
  g.rotateY(EIGHTH / 2);
  if (skin) clad(b, 'stone', g, STONE, { at: [x, y, z], to: PALE });
  b.add(g.clone().scale(0.97, 1, 0.97), STONE, { at: [x, y, z], to: PALE });
}

// A tapering pinnacle with leaves curling off its edges.
function pinnacle(b, x, y, z, w, h) {
  bar(b, x, y + h * 0.18, z, w, h * 0.36, w, STONE, PALE);
  b.add(G.pyramid(w * 1.5, h * 0.12), PALE, { at: [x, y + h * 0.34, z], ...FINE });
  b.add(G.pyramid(w * 0.92, h * 0.62), STONE, { at: [x, y + h * 0.38, z], to: PALE, ...FINE });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) flat(b, G.box(0.012, 0.012, 0.012), PALE, [x + s * w * 0.44 * (1 - (i + 0.5) / 3.6), y + h * (0.46 + i * 0.15), z + 0.006], undefined, [0, 0, 0.78]);
  flat(b, gem(0.012), PALE, [x, y + h, z]);
}

// A pierced parapet of quatrefoils between `x0` and `x1`.
function parapet(b, x0, x1, y, z) {
  const w = x1 - x0,
    x = (x0 + x1) / 2,
    n = Math.max(2, Math.round(w / 0.06));
  bar(b, x, y, z, w, 0.018, 0.05, PALE);
  pane(b, x, y + 0.045, z + 0.012, w, 0.078, STONE, PALE);
  bar(b, x, y + 0.09, z + 0.004, w, 0.014, 0.03, PALE);
  for (let i = 0; i < n; i++) flat(b, new THREE.CircleGeometry(0.02, 4), DARK, [x0 + ((i + 0.5) * w) / n, y + 0.045, z + 0.0145]);
}

// Openwork spire: painted ribs on eight faces, crockets on the edges.
function spire(b, x, y, z, r, h, tip = 0.02) {
  const cone = G.cyl(tip * 0.9, r * 0.92, h, 8, { base: true });
  cone.rotateY(EIGHTH / 2);
  b.add(cone, STONE, { at: [x, y, z] });
  const at = (k, v) => {
    const q = r + (tip - r) * v,
      a = (k + 0.5) * EIGHTH;
    return [q * Math.sin(a), v * h, q * Math.cos(a)];
  };
  for (let k = -3; k <= 1; k++) {
    const g = new THREE.BufferGeometry(),
      [p, q, s, t] = [at(k, 0), at(k + 1, 0), at(k + 1, 1), at(k, 1)];
    const rows = 6,
      P = [],
      U = [];
    for (let i = 0; i < rows; i++) {
      const [v0, v1] = [i / rows, (i + 1) / rows],
        lerp = (m, n, v) => m.map((c, j) => c + (n[j] - c) * v);
      const [a, c, d, e] = [lerp(p, t, v0), lerp(q, s, v0), lerp(q, s, v1), lerp(p, t, v1)];
      P.push(...a, ...c, ...d, ...a, ...d, ...e);
      U.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    face(b, 'spire', g, { at: [x, y, z] });
  }
  const n = Math.round(h / 0.085);
  for (let k = -3; k <= 2; k++)
    for (let i = 0; i < n; i++) {
      const [u, v, w] = at(k, (i + 0.4) / n),
        a = (k + 0.5) * EIGHTH;
      flat(b, G.cone(0.013, 0.036, 3), PALE, [x + u * 1.05, y + v, z + w * 1.05], undefined, [Math.cos(a) * 1.1, 0, -Math.sin(a) * 1.1]);
    }
}

function portal(b) {
  const z = 0.09;
  block(b, 0, 0.1, z - 0.1, 0.72, HIGH - 0.1, 0.2);
  // panelled wall over the arch
  for (let i = 0; i < 9; i++) bar(b, (i - 4) * 0.078, 1.07, z + 0.006, 0.013, 0.36, 0.014, PALE);
  // rings of arches, each one nearer than the last, with rows of small figures
  const rings = 6;
  arch(b, 0, 0.1, z + 0.008, 0.65, 0.7, '#5c4c36', '#a08c68');
  for (let i = 0; i < rings; i++) {
    const k = i / (rings - 1),
      w = 0.66 - 0.3 * k,
      h = 0.71 - 0.13 * k,
      d = z + 0.075 - 0.06 * k;
    b.add(G.extrude(pointed(w, h), 0.012, { holes: [pointed(w - 0.034, h - 0.022).map(([x, y]) => [x, y + 0.001])] }), i % 2 ? STONE : PALE, { at: [0, 0.1, d], ...FINE });
  }
  arch(b, 0, 0.1, z + 0.012, 0.34, 0.56, DARK, STONE);
  face(b, 'window', outline(pointed(0.26, 0.2)), { at: [0, 0.42, z + 0.016] });
  for (const s of [-1, 1]) {
    pane(b, s * 0.066, 0.25, z + 0.018, 0.115, 0.3, '#3c2414', '#8a5a34');
    for (let i = 0; i < 4; i++) for (const u of [-0.026, 0.026]) pane(b, s * 0.066 + u, 0.145 + i * 0.07, z + 0.021, 0.036, 0.052, '#a87444', '#c89058');
  }
  saint(b, 0, 0.24, z + 0.03, 0.19, { tone: STONE, light: PALE });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) saint(b, s * (0.2 + i * 0.048), 0.24, z + 0.045 + i * 0.016, 0.15, { tone: STONE, light: PALE, turn: -s * 0.4, arms: i % 2 ? 'book' : 'pray' });
  // the pierced gable
  b.add(G.extrude([[-0.36, 0], [-0.315, 0], [0, 0.6], [0.315, 0], [0.36, 0], [0, 0.69]], 0.03), PALE, { at: [0, 0.58, z + 0.085], ...FINE });
  flat(b, outline([[-0.2, 0.22], [0.2, 0.22], [0, 0.6]]), STONE, [0, 0.58, z + 0.078], PALE);
  const eye = (x, y, r) => {
    flat(b, new THREE.CircleGeometry(r, 9), PALE, [x, y, z + 0.081]);
    for (let k = 0; k < 6; k++) flat(b, new THREE.CircleGeometry(r * 0.27, 6), DARK, [x + r * 0.58 * Math.cos(k * 1.047), y + r * 0.58 * Math.sin(k * 1.047), z + 0.084]);
    flat(b, new THREE.CircleGeometry(r * 0.24, 6), DARK, [x, y, z + 0.084]);
  };
  eye(0, 0.9, 0.082);
  eye(0, 1.045, 0.04);
  eye(0, 1.12, 0.022);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) flat(b, G.cone(0.014, 0.035, 4), PALE, [s * (0.35 - i * 0.05), 0.6 + i * 0.095, z + 0.09], undefined, [0, 0, -s * 0.9]);
  bar(b, 0, 1.33, z + 0.085, 0.012, 0.13, 0.012, PALE);
  bar(b, 0, 1.35, z + 0.085, 0.06, 0.012, 0.012, PALE);
}

function sides(b, s) {
  block(b, s * 0.655, 0.1, -0.12, 0.65, HIGH - 0.1, 0.24);
  // blind arcade along the foot
  for (let i = 0; i < 9; i++) arch(b, s * (0.4 + i * 0.066), 0.16, 0.004, 0.044, 0.17, '#8c7a5c', STONE);
  for (const [x, w] of [[0.53, 0.2], [0.85, 0.15]]) {
    arch(b, s * x, 0.7, 0.004, w + 0.06, 0.5, PALE);
    face(b, 'window', outline(pointed(w, 0.44)), { at: [s * x, 0.72, 0.008] });
    arch(b, s * x, 0.38, 0.004, w * 0.62 + 0.03, 0.27, PALE);
    face(b, 'window', outline(pointed(w * 0.62, 0.24)), { at: [s * x, 0.39, 0.008] });
    bar(b, s * x, 0.69, 0.014, w + 0.08, 0.016, 0.03, PALE);
  }
  // the little gable over the inner window breaks the parapet
  b.add(G.extrude([[-0.15, 0], [-0.12, 0], [0, 0.26], [0.12, 0], [0.15, 0], [0, 0.32]], 0.03), PALE, { at: [s * 0.53, 1.15, 0.02], ...FINE });
  flat(b, new THREE.CircleGeometry(0.035, 6), DARK, [s * 0.53, 1.25, 0.012]);
  parapet(b, s > 0 ? 0.34 : -0.98, s > 0 ? 0.98 : -0.34, HIGH, 0.0);
  // buttresses run up into pinnacles
  for (const x of [0.365, 0.69, 0.985]) {
    const near = x < 0.5 ? 0.1 : 0.05;
    solid(b, s * x, 0.7, near / 2, 0.075, 1.2, near + 0.06, STONE, PALE);
    for (const y of [0.42, 0.78, 1.1]) b.add(G.prism(0.1, 0.06, 0.05), PALE, { at: [s * x, y, near + 0.02], ...FINE });
    for (const y of [0.5, 0.84]) saint(b, s * x, y, near + 0.045, 0.13, { tone: STONE, light: PALE });
    pinnacle(b, s * x, 1.3, near * 0.5, 0.055, x < 0.5 ? 0.42 : 0.3);
  }
  // front spire on its octagonal drum
  const [x, z] = [s * 0.84, -0.15];
  octagon(b, x, HIGH, z, 0.15, 0.145, 0.44);
  for (const a of [-1, 0, 1]) b.sub({ at: [x + 0.139 * Math.sin(a * EIGHTH), HIGH + 0.09, z + 0.139 * Math.cos(a * EIGHTH)], rot: [0, a * EIGHTH, 0] }, (p) => {
    face(p, 'window', outline(pointed(0.062, 0.26)), { at: [0, 0, 0.003] });
    p.add(G.prism(0.1, 0.12, 0.012), PALE, { at: [0, 0.29, 0.0], ...FINE });
  });
  for (let k = -2; k <= 1; k++) pinnacle(b, x + 0.155 * Math.sin((k + 0.5) * EIGHTH), HIGH + 0.36, z + 0.155 * Math.cos((k + 0.5) * EIGHTH), 0.026, 0.26);
  spire(b, x, HIGH + 0.44, z, 0.125, 0.66);
  bar(b, x, HIGH + 1.17, z, 0.011, 0.14, 0.011, PALE);
  bar(b, x, HIGH + 1.19, z, 0.06, 0.011, 0.011, PALE);
}

function lanternTower(b) {
  const z = -0.72,
    y = HIGH - 0.1;
  octagon(b, 0, y, z, 0.4, 0.37, 0.22);
  octagon(b, 0, y + 0.22, z, 0.335, 0.325, 0.68);
  for (const a of [-1, 0, 1])
    b.sub({ at: [0.312 * Math.sin(a * EIGHTH), y + 0.3, z + 0.312 * Math.cos(a * EIGHTH)], rot: [0, a * EIGHTH, 0] }, (p) => {
      flat(p, outline(pointed(0.17, 0.53)), PALE, [0, -0.02, 0.0]);
      face(p, 'window', outline(pointed(0.13, 0.48)), { at: [0, 0, 0.005] });
      p.add(G.extrude([[-0.12, 0], [-0.09, 0], [0, 0.2], [0.09, 0], [0.12, 0], [0, 0.27]], 0.02), PALE, { at: [0, 0.43, 0.012], ...FINE });
      flat(p, new THREE.CircleGeometry(0.03, 6), DARK, [0, 0.5, 0.012]);
    });
  for (let k = -3; k <= 2; k++) {
    const a = (k + 0.5) * EIGHTH;
    solid(b, 0.35 * Math.sin(a), y + 0.45, z + 0.35 * Math.cos(a), 0.05, 0.86, 0.05, STONE, PALE);
    pinnacle(b, 0.35 * Math.sin(a), y + 0.86, z + 0.35 * Math.cos(a), 0.044, 0.5);
    pinnacle(b, 0.24 * Math.sin(a), y + 0.92, z + 0.24 * Math.cos(a), 0.036, 0.6);
  }
  spire(b, 0, y + 0.9, z, 0.22, 1.42, 0.034);
  const top = y + 2.32;
  b.add(G.lathe([[0.034, 0], [0.06, 0.035], [0.05, 0.07], [0.03, 0.09]], 8), STONE, { at: [0, top, z], to: PALE });
  // Saint Helena holds up the cross
  saint(b, 0, top + 0.09, z, 0.26, { tone: '#5c7468', light: '#a8c4b0', arms: 'up' });
  bar(b, 0, top + 0.42, z + 0.02, 0.011, 0.2, 0.011, '#d8a840');
  bar(b, 0, top + 0.45, z + 0.02, 0.085, 0.011, 0.011, '#d8a840');
}

function bellTowers(b) {
  for (const s of [-1, 1]) {
    const [x, z] = [s * 0.51, -0.62];
    octagon(b, x, 1.0, z, 0.165, 0.16, 0.86);
    for (const a of [-1, 0, 1]) b.sub({ at: [x + 0.151 * Math.sin(a * EIGHTH), 1.5, z + 0.151 * Math.cos(a * EIGHTH)], rot: [0, a * EIGHTH, 0] }, (p) => {
      arch(p, 0, 0, 0.004, 0.07, 0.24, PALE);
      arch(p, 0, 0, 0.007, 0.05, 0.22, '#2c2620', DARK);
      flat(p, G.cone(0.02, 0.035, 6), '#b88a3c', [0, 0.1, 0.01]);
    });
    const rim = G.cyl(0.18, 0.17, 0.05, 8);
    rim.rotateY(EIGHTH / 2);
    b.add(rim, PALE, { at: [x, 1.86, z] });
    for (let k = -3; k <= 3; k++) flat(b, G.box(0.02, 0.055, 0.02), PALE, [x + 0.16 * Math.sin((k * EIGHTH) / 1.4), 1.91, z + 0.16 * Math.cos((k * EIGHTH) / 1.4)]);
    if (s < 0) {
      // the iron frame of the clock bell
      for (const u of [-0.09, 0.09]) flat(b, G.tube([[x + u, 1.88, z], [x + u * 0.8, 2.02, z], [x, 2.14, z]], 0.007, 5, 3), '#3c4046', [0, 0, 0]);
      flat(b, G.cone(0.045, 0.08, 8), '#a87c38', [x, 2.0, z]);
      flat(b, G.cyl(0.004, 0.004, 0.2, 3), '#3c4046', [x, 2.23, z]);
    }
  }
}

export function cathedral(b) {
  // the nave and its flat roof, seen between the towers
  block(b, 0, 0, -1.0, 1.86, 1.16, 1.7);
  for (let i = 0; i < 4; i++) solid(b, 0, 0.0125 + i * 0.025, 0.42 - i * 0.055, 2.1 - i * 0.1, 0.025, 0.7, mix(STONE, PALE, 0.35 + i * 0.15), PALE);
  portal(b);
  parapet(b, -0.34, 0.34, HIGH, 0.09);
  for (const x of [-0.17, 0.17]) pinnacle(b, x, HIGH + 0.05, 0.09, 0.03, 0.2);
  for (const s of [-1, 1]) sides(b, s);
  bellTowers(b);
  lanternTower(b);
}
