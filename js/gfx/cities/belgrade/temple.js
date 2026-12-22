/**
 * The Temple of Saint Sava: white marble under patinated copper domes. A Greek
 * cross with the great dome on its ring of windows, a half-dome over the
 * entrance, four bell towers and stepped roofs at the sides, all with carved
 * friezes, twin windows and rose marble bands. The portals are
 * in ./portal.js. The front stands on z = 0, centred on the middle door.
 * Uses kit.js and the shapes, skins and streets of ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { clad } from '../shared/skins.js';
import { portal } from './portal.js';

const MARBLE = '#dccfc6',
  WHITE = '#fff6ea',
  TRIM = '#fffaf2',
  JOINT = '#c4b2a5',
  ROSE = '#dcb8a6',
  COPPER = '#4b9b97',
  COPPER_LIGHT = '#98d2ca',
  EDGE = '#357878',
  GLASS = '#453d4a',
  GLASS_LIGHT = '#8a7f8c',
  GOLD = '#e8a21c',
  GOLD_LIGHT = '#ffe27a';

// A block of coursed marble, x, y and z at its middle.
const wall = (b, x, y, z, w, h, d) => clad(b, 'marble', G.box(w, h, d), MARBLE, { at: [x, y, z], to: WHITE });

function cross(b, x, y, z, s) {
  b.sub({ at: [x, y, z], scale: s }, (p) => {
    p.add(G.sphere(0.12, 12, 9), GOLD, { at: [0, 0.08, 0], to: GOLD_LIGHT });
    p.add(G.lathe([[0.075, 0], [0.04, 0.03], [0.055, 0.06], [0.03, 0.1]], 8), GOLD, { at: [0, 0.18, 0], to: GOLD_LIGHT });
    p.add(G.box(0.07, 0.72, 0.05), GOLD, { at: [0, 0.6, 0], to: GOLD_LIGHT });
    p.add(G.box(0.42, 0.07, 0.05), GOLD_LIGHT, { at: [0, 0.68, 0] });
    for (const [u, v] of [[-0.21, 0.68], [0.21, 0.68], [0, 0.96]]) p.add(G.ico(0.055, 0), GOLD_LIGHT, { at: [u, v, 0] });
    p.add(G.torus(0.11, 0.013, 4, 14), GOLD, { at: [0, 0.68, 0] });
  });
}

// A copper dome on y = 0. `ribs` counts the standing seams all round.
function copper(b, r, rise, ribs, { segments = 32, raised = false } = {}) {
  const shape = (k) => [r * Math.cos((k * Math.PI) / 2), rise * Math.sin((k * Math.PI) / 2)];
  const g = G.lathe([[r * 1.03, -0.02], ...Array.from({ length: 9 }, (_, i) => shape(i / 8))], segments);
  g.rotateY(Math.PI);
  clad(b, 'copper', g, COPPER, { to: COPPER_LIGHT, wrap: [ribs / 4, Math.max(1, rise * 1.8)] });
  if (raised)
    for (let i = 0; i < ribs; i++) {
      const a = (i / ribs) * Math.PI * 2;
      if (Math.cos(a) < 0) continue;
      b.add(G.tube(Array.from({ length: 6 }, (_, k) => {
        const [u, v] = shape((k / 5) * 0.96);
        return [(u + 0.004) * Math.sin(a), v, (u + 0.004) * Math.cos(a)];
      }), 0.009, 6, 3), i % 2 ? '#a9dcd4' : COPPER);
    }
  b.add(G.lathe([[r * 0.13, 0], [r * 0.12, 0.03], [r * 0.07, 0.05], [0, 0.05]], 12), EDGE, { at: [0, rise * 0.985, 0], to: COPPER_LIGHT });
}

// A round-headed window with a carved surround, standing on y.
function light(b, x, y, z, w, h) {
  b.add(archPane(w + 0.075, h + 0.05), JOINT, { at: [x, y - 0.012, z + 0.003] });
  b.add(archPane(w + 0.055, h + 0.038), TRIM, { at: [x, y - 0.008, z + 0.006] });
  b.add(archPane(w, h), GLASS, { at: [x, y, z + 0.01], to: GLASS_LIGHT });
  b.add(pane(w * 0.08, h * 0.95), '#6d6068', { at: [x, y + h * 0.48, z + 0.013] });
  for (const k of [0.3, 0.55]) b.add(pane(w, 0.006), '#6d6068', { at: [x, y + h * k, z + 0.013] });
  box(b, TRIM, x, y - 0.018, z + 0.014, w + 0.1, 0.022, 0.04);
}

// Little blind arches under a cornice: `n` of them across w, hanging from y.
function frieze(b, y, z, w, n, h = 0.085) {
  b.add(pane(w, h), JOINT, { at: [0, y - h / 2, z + 0.004], to: '#b7a497' });
  for (let i = 0; i < n; i++) b.add(archPane((w / n) * 0.7, h * 0.86), TRIM, { at: [((i + 0.5) / n - 0.5) * w, y - h, z + 0.008], to: WHITE });
}

// The ring of windows under a dome: columns, arches and scalloped copper eaves.
function drum(b, r, h, n) {
  clad(b, 'marble', G.cyl(r, r, h, n * 2, { base: true, open: true }), MARBLE, { to: WHITE });
  const half = Math.sin(Math.PI / n) * r;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (Math.cos(a) < 0.08) continue;
    b.sub({ rot: [0, a, 0] }, (p) => p.sub({ at: [0, 0, r + 0.004] }, (q) => {
      q.add(archPane(half * 1.1, h * 0.88), JOINT, { at: [0, h * 0.05, 0.002] });
      q.add(archPane(half * 1.0, h * 0.85), TRIM, { at: [0, h * 0.06, 0.005] });
      q.add(archPane(half * 0.66, h * 0.72), GLASS, { at: [0, h * 0.1, 0.01], to: GLASS_LIGHT });
      q.add(pane(half * 0.05, h * 0.66), '#6d6068', { at: [0, h * 0.44, 0.013] });
      q.add(new THREE.TorusGeometry(half * 0.98, 0.028, 4, 8, Math.PI), EDGE, { at: [0, h * 0.86, 0.01], to: COPPER_LIGHT });
      q.add(G.cyl(0.016, 0.018, h * 0.72, 5, { base: true, open: true }), WHITE, { at: [half, h * 0.04, 0.004] });
      q.add(G.box(0.052, 0.034, 0.05), TRIM, { at: [half, h * 0.8, 0.004] });
    }));
  }
  b.add(G.torus(r + 0.03, 0.03, 4, 36), TRIM, { at: [0, 0.01, 0], rot: [Math.PI / 2, 0, 0] });
}

// A square bell tower: twin windows, a frieze, bands and an eight-sided cap.
function belfry(b, { w, h, window = 0.42, crown = 0.36, s = 0.42 }) {
  wall(b, 0, h / 2, 0, w, h, w);
  for (const e of [-1, 1]) box(b, MARBLE, e * (w / 2 - 0.04), h / 2, w / 2 + 0.006, 0.08, h, 0.026, WHITE);
  const foot = h - window - 0.34;
  for (const a of [0, -Math.PI / 2, Math.PI / 2]) {
    b.sub({ rot: [0, a, 0] }, (p) => p.sub({ at: [0, 0, w / 2] }, (q) => {
      const u = w * 0.13,
        t = w * 0.17;
      for (const e of [-1, 1]) light(q, e * u, foot + 0.03, 0.004, t, window);
      q.add(G.cyl(0.014, 0.016, window * 0.8, 6, { base: true }), WHITE, { at: [0, foot + 0.03, 0.02] });
      q.add(G.box(0.05, 0.03, 0.045), TRIM, { at: [0, foot + 0.03 + window * 0.82, 0.02] });
      frieze(q, h - 0.05, 0.004, w - 0.14, Math.round(w / 0.085));
      for (const y of [foot - 0.1, foot - 0.17]) box(q, ROSE, 0, y, 0.004, w - 0.12, 0.022, 0.014, '#efd2c0');
      box(q, TRIM, 0, foot - 0.135, 0.008, w + 0.03, 0.02, 0.034);
    }));
  }
  box(b, TRIM, 0, h - 0.025, 0, w + 0.07, 0.03, w + 0.07);
  box(b, WHITE, 0, h + 0.004, 0, w + 0.11, 0.028, w + 0.11);
  for (const a of [0, -Math.PI / 2, Math.PI / 2])
    b.sub({ rot: [0, a, 0] }, (p) => p.add(new THREE.TorusGeometry(w * 0.42, 0.026, 4, 10, Math.PI), EDGE, { at: [0, h - 0.0, w / 2 + 0.02], scale: [1, 0.42, 1], to: COPPER_LIGHT }));
  b.sub({ at: [0, h + 0.03, 0], rot: [0, Math.PI / 8, 0] }, (p) => copper(p, w * 0.64, crown, 16, { segments: 8 }));
  cross(b, 0, h + crown + 0.03, 0, s);
}

function side(b, s) {
  const x = s * 2.32;
  wall(b, x, 0.86, -3.0, 1.3, 1.72, 2.7);
  box(b, TRIM, x, 1.7, -3.0, 1.36, 0.03, 2.76);
  box(b, WHITE, x, 1.73, -3.0, 1.4, 0.03, 2.8);
  b.sub({ at: [x, 0, -1.65] }, (p) => frieze(p, 1.67, 0.004, 1.24, 14));
  b.sub({ at: [x + s * 0.65, 0, -3.0], rot: [0, (s * Math.PI) / 2, 0] }, (p) => frieze(p, 1.67, 0.004, 2.64, 28));
  // two steps of copper roof, the upper one on a low ring of windows
  b.sub({ at: [x, 1.86, -3.0], scale: [1, 1, 1.98] }, (p) => clad(p, 'copper', G.cyl(0.62, 1.01, 0.24, 4), COPPER, { rot: [0, Math.PI / 4, 0], to: COPPER_LIGHT }));
  b.sub({ at: [s * 2.22, 1.86, -2.85] }, (p) => {
    drum(p, 0.52, 0.32, 12);
    p.sub({ at: [0, 0.33, 0] }, (q) => copper(q, 0.6, 0.24, 20, { segments: 20 }));
  });
  b.sub({ at: [s * 2.24, 0, -1.45] }, (p) => {
    wall(p, 0, 0.66, 0, 0.66, 1.32, 0.8);
    for (const e of [-0.12, 0.12]) light(p, e, 0.72, 0.4, 0.09, 0.34);
    p.add(G.cyl(0.012, 0.014, 0.28, 6, { base: true }), WHITE, { at: [0, 0.72, 0.41] });
    p.sub({ at: [0, 0, 0.4] }, (q) => {
      frieze(q, 1.27, 0.004, 0.6, 8, 0.075);
      for (const y of [0.6, 0.53]) box(q, ROSE, 0, y, 0.004, 0.6, 0.02, 0.012, '#efd2c0');
      light(q, 0, 0.16, 0.004, 0.13, 0.26);
    });
    box(p, TRIM, 0, 1.31, 0, 0.74, 0.03, 0.88);
    clad(p, 'copper', G.pyramid(0.78, 0.34, 0.92), COPPER, { at: [0, 1.325, 0], to: COPPER_LIGHT });
    p.add(G.ico(0.03, 0), GOLD, { at: [0, 1.67, 0], to: GOLD_LIGHT });
  });
  b.sub({ at: [s * 2.975, 0, -3.0], rot: [0, (s * Math.PI) / 2, 0] }, (p) => {
    for (const z of [-1.0, -0.5, 0, 0.5, 1.0]) light(p, z, 0.72, 0.004, 0.14, 0.5);
    box(p, ROSE, 0, 0.6, 0.004, 2.68, 0.024, 0.012, '#efd2c0');
  });
  light(b, s * 2.77, 0.36, -1.645, 0.12, 0.4);
  box(b, MARBLE, s * 2.32, 0.07, -3.0, 1.38, 0.14, 2.78, TRIM);
}

export function temple(b) {
  portal(b);
  for (const s of [-1, 1]) {
    b.sub({ at: [s * 1.21, 0, -0.38] }, (p) => belfry(p, { w: 0.56, h: 1.44, window: 0.2, crown: 0.26, s: 0.34 }));
    b.sub({ at: [s * 1.5, 0, -1.4] }, (p) => belfry(p, { w: 0.92, h: 2.46, crown: 0.4, s: 0.46 }));
    b.sub({ at: [s * 2.12, 0, -4.1] }, (p) => belfry(p, { w: 0.76, h: 2.78, crown: 0.36, s: 0.46 }));
    side(b, s);
  }
  // the half-dome over the entrance, set into the great arch
  wall(b, 0, 0.8, -1.7, 2.1, 1.6, 1.4);
  b.sub({ at: [0, 1.55, -1.62] }, (p) => {
    drum(p, 0.98, 0.42, 20);
    p.sub({ at: [0, 0.42, 0] }, (q) => copper(q, 1.06, 0.86, 24, { raised: true }));
  });
  const arch = [[-1.2, 0]];
  for (let i = 0; i <= 18; i++) arch.push([-1.2 * Math.cos((i / 18) * Math.PI), 1.5 + 1.42 * Math.sin((i / 18) * Math.PI)]);
  arch.push([1.2, 0]);
  clad(b, 'marble', G.extrude(arch, 2.6), MARBLE, { at: [0, 0, -3.1], to: WHITE });
  b.add(new THREE.TorusGeometry(1.2, 0.045, 5, 26, Math.PI), EDGE, { at: [0, 1.5, -1.8], scale: [1.02, 1.21, 1.6], to: COPPER_LIGHT });
  b.add(new THREE.TorusGeometry(1.12, 0.024, 4, 26, Math.PI), TRIM, { at: [0, 1.5, -1.79], scale: [1.02, 1.21, 1] });
  for (let i = 1; i < 26; i++) {
    // voussoirs in the great arch
    const a = (i / 26) * Math.PI;
    if (a > 0.35 && a < Math.PI - 0.35) b.add(pane(0.012, 0.1), JOINT, { at: [1.06 * Math.cos(a) * 1.02, 1.5 + 1.06 * 1.21 * Math.sin(a), -1.794], rot: [0, 0, a - Math.PI / 2] });
  }
  // crossing, copper skirt, great drum and dome
  wall(b, 0, 1.36, -3.25, 2.9, 2.72, 2.7);
  b.sub({ at: [0, 0, -1.9] }, (p) => frieze(p, 2.68, 0.004, 2.84, 30, 0.1));
  box(b, TRIM, 0, 2.7, -3.25, 2.98, 0.03, 2.78);
  box(b, WHITE, 0, 2.73, -3.25, 3.02, 0.03, 2.82);
  clad(b, 'copper', G.cyl(1.36, 1.98, 0.13, 4), COPPER, { at: [0, 2.81, -3.25], rot: [0, Math.PI / 4, 0], to: COPPER_LIGHT });
  b.sub({ at: [0, 2.84, -3.25] }, (p) => {
    drum(p, 1.24, 0.62, 24);
    p.sub({ at: [0, 0.62, 0] }, (q) => copper(q, 1.34, 1.24, 32, { segments: 44, raised: true }));
  });
  cross(b, 0, 4.64, -3.25, 0.92);
}
