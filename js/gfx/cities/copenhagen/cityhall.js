/**
 * Copenhagen City Hall: dark red brick with sandstone dressings, the arched
 * portal with its balcony and the gilded Absalon, copper oriels at the corners,
 * a battlemented screen with the night watchmen above a slate roof, and the
 * slim clock tower behind. The front stands on z = 0, centred, on y = 0.
 * Uses kit.js, ./parts.js and the shapes, skins, roofs and streets of ../shared/.
 */
import { G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { hipped } from '../shared/roofs.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, TAU, arched, block, cornice, figure, finial, gilt, rod, sash, spire } from './parts.js';

const W = 4.7,
  H = 1.92,
  D = 1.7,
  STONE = PAL.sand,
  PALE = PAL.sandLight,
  WATCH = '#3c6e60';

/** Small round arches on corbels under the eaves. */
function corbels(b, x0, x1, y, z, step = 0.105) {
  const n = Math.round((x1 - x0) / step),
    w = (x1 - x0) / n;
  b.add(pane(x1 - x0, 0.15), '#5c2a20', { at: [(x0 + x1) / 2, y - 0.075, z + 0.004], ...FINE });
  for (let i = 0; i < n; i++) b.add(archPane(w * 0.68, 0.12), PAL.brick, { at: [x0 + (i + 0.5) * w, y - 0.15, z + 0.008], to: '#d08060', ...FINE });
  box(b, STONE, (x0 + x1) / 2, y + 0.015, z + 0.02, x1 - x0 + 0.04, 0.035, 0.07, PALE);
}
function battlements(b, x0, x1, y, z, step = 0.15, d = 0.09) {
  const n = Math.round((x1 - x0) / step);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
    box(b, PAL.brick, x, y + 0.05, z, step * 0.56, 0.1, d, PAL.brickLight);
    box(b, STONE, x, y + 0.108, z, step * 0.66, 0.018, d + 0.02, PALE);
  }
}

/** A round corner turret with narrow windows under a copper cap. */
function oriel(b, x) {
  b.sub({ at: [x, 0, 0.02] }, (p) => {
    clad(p, 'brick', G.cyl(0.24, 0.24, 1.5, 12, { base: true, open: true }), PAL.brick, { at: [0, 0.62, 0], to: PAL.brickLight });
    p.add(G.lathe([[0.02, 0.3], [0.1, 0.42], [0.18, 0.5], [0.24, 0.62]], 12), STONE, { to: PALE });
    for (const y of [0.66, 1.2, 1.74, 2.12]) p.add(G.cyl(0.258, 0.258, 0.035, 12), STONE, { at: [0, y, 0], to: PALE });
    for (const a of [-0.9, 0, 0.9]) p.sub({ rot: [0, a, 0] }, (q) => {
      sash(q, 0, 0.94, 0.1, 0.32, { z: 0.236, cols: 1, sill: false, frame: PALE });
      sash(q, 0, 1.47, 0.1, 0.32, { z: 0.236, cols: 1, sill: false, frame: PALE });
      arched(q, 0, 1.8, 0.09, 0.24, { z: 0.236, frame: PALE, bars: 1, sill: false });
    });
    clad(p, 'copper', G.lathe([[0.29, 2.13], [0.25, 2.22], [0.13, 2.42], [0.07, 2.58], [0.02, 2.86]], 12), PAL.copper, { to: PAL.copperLight, wrap: [2, 1] });
    finial(p, 2.84, 0.032, 0.15);
  });
}

function wing(b, x0, x1) {
  const n = Math.round((x1 - x0) / 0.27),
    w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w;
    arched(b, x, 0.17, 0.12, 0.27, { frame: STONE, bars: 1 });
    sash(b, x, 0.73, 0.13, 0.3, { frame: PALE, head: 0.03 });
    sash(b, x, 1.22, 0.14, 0.34, { frame: '#4c5a44', edge: 0.018 });
    b.add(archPane(0.19, 0.12), STONE, { at: [x, 1.42, 0.005], to: PALE, ...FINE });
    sash(b, x, 1.62, 0.1, 0.16, { frame: PALE, rows: 2 });
    if (i && i % 3 === 0) rod(b, [x - w / 2, 0.08, 0.02], [x - w / 2, 1.75, 0.02], 0.014, PAL.copperDark, { to: PAL.copper, seg: 4 });
  }
  corbels(b, x0, x1, 1.9, 0);
}

/** The projecting middle: portal, balcony, Absalon and the crowned gable. */
function centre(b) {
  block(b, 'brick', 0, 0, -0.1, 1.5, 2.36, 0.4, PAL.brick, PAL.brickLight);
  b.sub({ at: [0, 0, 0.1] }, (p) => {
    // three receding arches round the door
    for (const [w, h, z, low, high] of [[0.52, 0.66, 0.006, STONE, PALE], [0.42, 0.6, 0.012, '#7a3224', PAL.brickLight], [0.34, 0.54, 0.018, STONE, PALE], [0.26, 0.48, 0.024, '#2c1c16', '#6c4630']]) p.add(archPane(w, h), low, { at: [0, 0.05, z], to: high, ...FINE });
    p.add(pane(0.012, 0.44), '#c89a50', { at: [0, 0.27, 0.03], ...FINE });
    for (const e of [-1, 1]) {
      p.add(G.sphere(0.01, 5, 4), PAL.goldLight, { at: [e * 0.03, 0.24, 0.034], mat: 'spark' });
      arched(p, e * 0.5, 0.2, 0.15, 0.34, { frame: STONE });
      rod(p, [e * 0.32, 0.06, 0.05], [e * 0.32, 0.6, 0.05], 0.025, STONE, { to: PALE, seg: 6 });
      p.add(G.sphere(0.045, 8, 6), '#fff0c0', { at: [e * 0.4, 0.5, 0.09], mat: 'glow' });
      rod(p, [e * 0.4, 0.56, 0.0], [e * 0.4, 0.56, 0.09], 0.007, PAL.iron);
    }
    for (let i = 0; i < 3; i++) box(p, PAL.granite, 0, 0.016 + i * 0.016, 0.12 - i * 0.03, 0.8 - i * 0.07, 0.03, 0.2, PAL.graniteLight);
    // balcony on corbels
    box(p, STONE, 0, 0.76, 0.09, 0.92, 0.05, 0.2, PALE);
    for (const x of [-0.38, -0.13, 0.13, 0.38]) p.add(G.box(0.05, 0.1, 0.12), STONE, { at: [x, 0.69, 0.05], to: PALE });
    for (let i = 0; i < 11; i++) box(p, STONE, -0.42 + i * 0.084, 0.84, 0.17, 0.028, 0.12, 0.028, PALE);
    box(p, PALE, 0, 0.91, 0.17, 0.94, 0.03, 0.05);
    for (const x of [-0.27, 0, 0.27]) arched(p, x, 0.88, 0.17, 0.36, { frame: STONE, bars: 1 });
    // Bishop Absalon in gold under his copper canopy
    p.add(archPane(0.34, 0.6), '#33241e', { at: [0, 1.34, 0.004], to: '#6c4030', ...FINE });
    p.add(G.box(0.24, 0.05, 0.14), STONE, { at: [0, 1.33, 0.06], to: PALE });
    p.sub({ at: [0, 1.355, 0.07], scale: 1.75 }, (q) => {
      q.add(G.lathe([[0.056, 0], [0.047, 0.09], [0.034, 0.16], [0.05, 0.215], [0.02, 0.24]], 8), PAL.gold, { scale: [1, 1, 0.7], to: PAL.goldLight, mat: 'spark' });
      q.add(G.sphere(0.022, 8, 6), PAL.goldLight, { at: [0, 0.262, 0], mat: 'spark' });
      q.add(G.cone(0.025, 0.055, 4), PAL.goldLight, { at: [0, 0.3, 0], mat: 'spark' });
      rod(q, [0.066, 0.0, 0.03], [0.066, 0.29, 0.03], 0.006, PAL.goldLight, { mat: 'spark' });
      q.add(G.torus(0.02, 0.006, 4, 8), PAL.goldLight, { at: [0.066, 0.305, 0.03], mat: 'spark' });
      for (const e of [-1, 1]) rod(q, [e * 0.04, 0.2, 0], [e * 0.062, 0.13, 0.03], 0.013, PAL.gold, { mat: 'spark' });
    });
    clad(p, 'copper', G.lathe([[0.25, 0], [0.2, 0.05], [0.07, 0.12], [0.015, 0.24]], 8), PAL.copper, { at: [0, 1.95, 0.03], scale: [1, 1, 0.6], to: PAL.copperLight });
    for (const e of [-1, 1]) {
      sash(p, e * 0.42, 1.47, 0.17, 0.36, { frame: PALE });
      sash(p, e * 0.42, 1.95, 0.13, 0.22, { frame: PALE, rows: 2 });
      sash(p, e * 0.63, 1.47, 0.09, 0.36, { frame: PALE, cols: 1 });
      box(p, STONE, e * 0.72, 1.18, 0.012, 0.055, 2.3, 0.05, PALE);
    }
    corbels(p, -0.75, 0.75, 2.36, 0);
  });
  battlements(b, -0.75, 0.75, 2.39, 0.06, 0.136);
}

/** The brick screen behind the roof ridge with six watchmen and a gold relief. */
function screen(b) {
  b.sub({ at: [0, 1.95, -0.72] }, (p) => {
    block(p, 'brick', 0, 0, 0, 2.3, 0.92, 0.16, PAL.brick, PAL.brickLight);
    p.sub({ at: [0, 0, 0.08] }, (q) => corbels(q, -1.15, 1.15, 0.92, 0));
    battlements(p, -1.15, 1.15, 0.95, 0, 0.115, 0.12);
    for (let i = 0; i < 6; i++) figure(p, -0.95 + i * 0.38, 1.06, 0.02, 1.0, WATCH, '#8fc4ae', { staff: true, arm: 0.4, turn: (i - 2.5) * -0.1 });
    for (const e of [-1, 1]) {
      clad(p, 'brick', G.cyl(0.11, 0.11, 1.05, 8, { base: true }), PAL.brick, { at: [e * 1.16, 0, 0.02], to: PAL.brickLight });
      clad(p, 'copper', G.lathe([[0.15, 0], [0.09, 0.1], [0.05, 0.22], [0.012, 0.46]], 8), PAL.copper, { at: [e * 1.16, 1.05, 0.02], to: PAL.copperLight });
      finial(p, 1.5, 0.022, 0.1, e * 1.16, 0.02);
    }
  });
}

function clock(b, y, z) {
  box(b, PAL.gold, 0, y, z + 0.012, 0.45, 0.45, 0.025, PAL.goldLight, 'spark');
  b.add(pane(0.4, 0.4), '#203a3c', { at: [0, y, z + 0.028], to: '#33585a', ...FINE });
  b.add(G.torus(0.165, 0.016, 4, 24), PAL.gold, { at: [0, y, z + 0.032], to: PAL.goldLight, mat: 'spark' });
  for (let i = 0; i < 12; i++) b.add(pane(0.012, i % 3 ? 0.03 : 0.05), PAL.goldLight, { at: [Math.sin((i / 12) * TAU) * 0.13, y + Math.cos((i / 12) * TAU) * 0.13, z + 0.032], rot: [0, 0, (-i / 12) * TAU], ...FINE });
  for (const [a, l, w] of [[0.95, 0.12, 0.018], [-0.4, 0.085, 0.024]]) b.add(pane(w, l), '#fff0b8', { at: [Math.sin(a) * l * 0.45, y + Math.cos(a) * l * 0.45, z + 0.036], rot: [0, 0, -a], ...FINE });
}

function tower(b) {
  const w = 0.8,
    up = 0.95, // how far the belfry stands above the first design
    h = 3.34 + up;
  block(b, 'brick', 0, 0, 0, w, h, w, '#7c3324', PAL.brickLight);
  for (const e of [-1, 1]) block(b, 'brick', e * (w / 2 - 0.05), 0, w / 2 - 0.03, 0.12, h, 0.1, PAL.brick, '#cd7c5a');
  for (const a of [0, -Math.PI / 2, Math.PI / 2]) b.sub({ at: [0, up, 0], rot: [0, a, 0] }, (p) => p.sub({ at: [0, 0, w / 2 + 0.002] }, (q) => {
    for (const x of [-0.12, 0.12]) {
      for (const y of [1.0, 1.35, 1.95, 2.3]) sash(q, x, y, 0.05, 0.2, { cols: 1, rows: 2, frame: STONE, sill: false });
      arched(q, x, 2.62, 0.1, 0.32, { frame: STONE, low: '#1e1614', high: '#5a4438', bars: 0 });
      for (let k = 0; k < 5; k++) q.add(pane(0.09, 0.014), '#a8896c', { at: [x, 2.66 + k * 0.05, 0.014], ...FINE });
    }
    corbels(q, -w / 2, w / 2, 3.12, 0.002, 0.1);
  }));
  b.sub({ at: [0, up, 0] }, belfry);
}

/** The gallery with its corner cones, the clocks and the spire. */
function belfry(b) {
  const w = 0.8;
  box(b, STONE, 0, 3.16, 0, w + 0.18, 0.06, w + 0.18, PALE);
  for (const a of [0, -Math.PI / 2, Math.PI / 2]) b.sub({ rot: [0, a, 0] }, (p) => battlements(p, -0.46, 0.46, 3.19, 0.46, 0.115, 0.05));
  block(b, 'brick', 0, 3.18, 0, 0.7, 0.62, 0.7, PAL.brick, PAL.brickLight);
  for (const a of [0, -Math.PI / 2, Math.PI / 2]) b.sub({ rot: [0, a, 0] }, (p) => clock(p, 3.53, 0.35));
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    clad(b, 'copper', G.lathe([[0.1, 0], [0.085, 0.24], [0.1, 0.26], [0.045, 0.36], [0.008, 0.56]], 8), PAL.copper, { at: [x * 0.42, 3.22, z * 0.42], to: PAL.copperLight });
    gilt(b, G.sphere(0.017, 6, 5), [x * 0.42, 3.79, z * 0.42]);
  }
  cornice(b, 3.86, 0.7, 0.7, { h: 0.08, out: 0.05, low: STONE, high: PALE });
  b.sub({ at: [0, 3.86, 0] }, (p) => spire(p, 0.36, 1.35, { sides: 4 }));
}

export function cityHall(b) {
  block(b, 'brick', 0, 0, -D / 2, W, H, D, PAL.brick, PAL.brickLight);
  box(b, STONE, 0, 0.05, 0.012, W + 0.05, 0.1, 0.05, PALE);
  for (const y of [0.52, 1.0]) box(b, STONE, 0, y, 0.008, W + 0.02, 0.03, 0.03, PALE);
  for (const e of [-1, 1]) wing(b, e < 0 ? -2.12 : 0.76, e < 0 ? -0.76 : 2.12);
  clad(b, 'slate', hipped(W + 0.12, D + 0.1, 0.92, 0.75), PAL.slate, { at: [0, H, -D / 2], to: PAL.slateLight });
  box(b, PAL.copper, 0, H + 0.925, -D / 2, W - 1.4, 0.03, 0.05, PAL.copperLight);
  // dormers with copper hoods, and chimneys
  for (const x of [-1.85, -1.4, -1.0, 1.0, 1.4, 1.85]) {
    box(b, STONE, x, H + 0.26, -0.17, 0.17, 0.24, 0.26, PALE);
    sash(b, x, H + 0.26, 0.1, 0.16, { z: -0.036, rows: 2, sill: false });
    clad(b, 'copper', G.prism(0.23, 0.13, 0.32), PAL.copper, { at: [x, H + 0.375, -0.17], to: PAL.copperLight });
  }
  for (const x of [-1.62, 1.62]) {
    block(b, 'brick', x, H + 0.45, -0.72, 0.17, 0.66, 0.2, PAL.brick, PAL.brickLight);
    box(b, STONE, x, H + 1.12, -0.72, 0.22, 0.035, 0.25, PALE);
  }
  for (const e of [-1, 1]) oriel(b, e * 2.36);
  centre(b);
  screen(b);
  // the copper fleche on the ridge
  b.sub({ at: [1.35, H + 0.86, -D / 2] }, (p) => spire(p, 0.12, 0.72));
  b.sub({ at: [-1.55, 0, -1.55] }, tower);
}
