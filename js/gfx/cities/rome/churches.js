/**
 * The parish churches of the skyline: a baroque travertine front in two storeys
 * with scrolls, saints and an oval window, a tiled nave with a dome behind it,
 * and a Romanesque bell tower of brick with marble colonnettes and coloured
 * plates. Fronts stand on z = 0. Uses kit.js, ./stonework.js, ./surfaces.js and
 * ../shared/.
 */
import { G } from '../../kit.js';
import { archPane, mix, pane } from '../shared/shapes.js';
import { slope } from '../shared/roofs.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { DARK, GOLD, GOLD_LIGHT, PALE, STONE, TRIM, column, cornice, cross, cupola, pediment, statue } from './stonework.js';
import { laid } from './surfaces.js';

const BRICK = '#9c5636',
  LIGHT = '#dc986c';

/** { w, wall, dome: options for cupola() } */
export function church(b, { w = 1.9, wall = '#e4b07c', dome }) {
  const W = w * 0.5,
    LOW = 1.12,
    TOP = 1.92,
    v = 0.56 * w; // the width of the upper storey
  // nave, transept and roofs
  laid(b, 'plaster', G.box(w * 0.92, 1.0, 2.6, { base: true }), mix(wall, '#6a3c28', 0.12), { at: [0, 0, -1.42], to: wall, shift: 3 });
  laid(b, 'plaster', G.box(w * 0.56, 1.75, 2.6, { base: true }), wall, { at: [0, 0, -1.42], to: mix(wall, '#fff0d0', 0.2), shift: 5 });
  clad(b, 'coppi', G.prism(w * 0.64, 0.26, 2.6), '#a84e32', { at: [0, 1.75, -1.42], to: '#dc8c60' });
  laid(b, 'plaster', G.box(w * 1.06, 1.5, 0.9, { base: true }), wall, { at: [0, 0, -1.6], to: mix(wall, '#fff0d0', 0.2), shift: 2 });
  clad(b, 'coppi', slope(w * 1.14, 1.0, 0.24, 0.42), '#a84e32', { at: [0, 1.5, -1.6], to: '#dc8c60' });
  // the lower storey
  clad(b, 'travertine', G.box(w, LOW, 0.2, { base: true }), STONE, { at: [0, 0, -0.1], to: PALE });
  clad(b, 'travertine', G.box(v, LOW, 0.1, { base: true }), STONE, { at: [0, 0, 0.03], to: PALE });
  box(b, STONE, 0, 0.05, 0.0, w + 0.05, 0.1, 0.24, TRIM);
  for (const s of [-1, 1]) {
    for (const [x, z] of [[W - 0.07, 0.01], [W - 0.2, 0.01], [v / 2 - 0.06, 0.09]]) {
      box(b, STONE, s * x, 0.55, z, 0.085, 0.88, 0.04, TRIM);
      box(b, TRIM, s * x, 0.96, z + 0.004, 0.115, 0.07, 0.055);
    }
    column(b, s * 0.2, 0.1, 0.13, 0.034, 0.74, { seg: 10 });
    // a saint in his niche
    b.add(archPane(0.15, 0.36), '#8c7660', { at: [s * (W - 0.135) * 0.93, 0.34, 0.014], to: '#c4ac8c' });
    statue(b, s * (W - 0.135) * 0.93, 0.36, 0.03, 0.26, { arm: s, seg: 6 });
  }
  b.add(pane(0.34, 0.62), TRIM, { at: [0, 0.4, 0.086] });
  b.add(pane(0.25, 0.54), '#4a2e20', { at: [0, 0.37, 0.092], to: '#8c5c3a' });
  b.add(pane(0.012, 0.5), '#2c1c14', { at: [0, 0.36, 0.095] });
  for (const u of [-0.06, 0.06]) for (const y of [0.2, 0.42]) b.add(pane(0.08, 0.15), '#74482e', { at: [u, y, 0.095], to: '#a87048' });
  box(b, STONE, 0, 0.865, 0.13, 0.56, 0.05, 0.11, TRIM);
  b.add(G.extrude([[-0.29, 0], [0.29, 0], [0.21, 0.09], [0, 0.14], [-0.21, 0.09]], 0.1), STONE, { at: [0, 0.89, 0.13], to: '#fff8ea' });
  b.add(G.ico(0.035, 0), GOLD, { at: [0, 0.94, 0.19], to: GOLD_LIGHT });
  cornice(b, 0, LOW + 0.05, -0.08, w, { d: 0.24, dentils: 22 });
  cornice(b, 0, LOW + 0.05, 0.03, v, { d: 0.14 });
  // the upper storey between two scrolls
  clad(b, 'travertine', G.box(v, TOP - LOW, 0.2, { base: true }), '#d8c4a6', { at: [0, LOW, -0.08], to: PALE });
  for (const s of [-1, 1]) {
    const pts = [[0, 0], [0.4, 0], [0.42, 0.09], [0.34, 0.15], [0.22, 0.14], [0.1, 0.24], [0.05, 0.42], [0, 0.46]].map(([x, y]) => [s * x * (w / 1.9), y]);
    b.add(G.extrude(pts, 0.14), STONE, { at: [(s * v) / 2, LOW + 0.05, -0.08], to: TRIM });
    b.add(G.torus(0.055, 0.02, 5, 12), TRIM, { at: [s * (v / 2 + 0.33 * (w / 1.9)), LOW + 0.13, 0.0] });
    for (const x of [v / 2 - 0.05, v / 2 - 0.18]) {
      box(b, STONE, s * x, 1.5, 0.03, 0.07, 0.62, 0.035, TRIM);
      box(b, TRIM, s * x, 1.8, 0.034, 0.095, 0.06, 0.05);
    }
    statue(b, s * (W - 0.09), LOW + 0.06, -0.04, 0.3, { arm: s, staff: s > 0, seg: 7 });
  }
  b.add(G.cyl(0.17, 0.17, 0.03, 20), TRIM, { at: [0, 1.5, 0.026], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.2] });
  b.add(G.cyl(0.125, 0.125, 0.01, 18), '#54424a', { at: [0, 1.5, 0.045], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.2], to: '#d8a470' });
  for (let i = 0; i < 4; i++) b.add(G.box(0.012, 0.28, 0.008), TRIM, { at: [0, 1.5, 0.052], rot: [0, 0, (i * Math.PI) / 4] });
  cornice(b, 0, TOP, -0.06, v, { d: 0.24, dentils: 14 });
  pediment(b, 0, TOP, 0.05, v + 0.08, 0.22, 0.24);
  b.add(G.cyl(0.045, 0.045, 0.015, 12), GOLD, { at: [0, TOP + 0.085, 0.065], rot: [Math.PI / 2, 0, 0], to: GOLD_LIGHT });
  for (const s of [-1, 1]) b.add(G.lathe([[0.03, 0], [0.014, 0.03], [0.036, 0.08], [0.02, 0.13], [0, 0.17]], 8), STONE, { at: [(s * v) / 2, TOP + 0.02, -0.04], to: TRIM });
  cross(b, 0, TOP + 0.2, -0.04, 0.32);
  // steps to the door
  for (let i = 0; i < 3; i++) box(b, STONE, 0, 0.018 + i * 0.03, 0.34 - i * 0.07, 0.9 - i * 0.1, 0.035, 0.26, TRIM);
  b.sub({ at: [0, 1.66, -1.6] }, (p) => cupola(p, { r: 0.52, drum: 0.42, sides: 8, ...dome }));
}

/** A bell tower `tiers` storeys high above its plain foot. */
export function campanile(b, { w = 0.62, foot = 1.35, tiers = 4, tall = 0.46 } = {}) {
  const top = foot + tiers * tall;
  clad(b, 'opus', G.box(w, foot, w, { base: true }), BRICK, { to: '#c8805a' });
  box(b, STONE, 0, 0.05, 0, w + 0.08, 0.1, w + 0.08, PALE);
  for (const y of [0.45, 0.85]) b.add(pane(0.06, 0.18), DARK, { at: [0, y, w / 2 + 0.004] });
  for (let t = 0; t < tiers; t++) {
    const y = foot + t * tall,
      n = t < 1 ? 2 : 3,
      span = (w - 0.12) / n;
    b.add(G.box(w - 0.13, tall, w - 0.13, { base: true }), '#4c3026', { at: [0, y, 0], to: '#7a5040' });
    for (const turn of [0, Math.PI / 2, -Math.PI / 2])
      b.sub({ rot: [0, turn, 0] }, (p) => {
        const arches = Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * span, span * 0.74, tall * 0.7]);
        // the piers fall away: only the arches and the corners are brick
        clad(p, 'opus', G.extrude([[-w / 2, 0], [-w / 2 + 0.075, 0], ...arches.flatMap(([x, aw, ah], i) => {
          const r = aw / 2,
            pts = [];
          pts.push([x - r - (i ? 0.004 : 0), i ? ah - r : ah - r]);
          for (let k = 1; k < 6; k++) pts.push([x - r * Math.cos((k * Math.PI) / 6), ah - r + r * Math.sin((k * Math.PI) / 6)]);
          pts.push([x + r, ah - r]);
          return pts;
        }), [w / 2 - 0.075, 0], [w / 2, 0], [w / 2, tall], [-w / 2, tall]], 0.07), mix(BRICK, LIGHT, t / tiers), { at: [0, y, w / 2 - 0.035], to: mix(BRICK, LIGHT, (t + 1) / tiers) });
        for (let i = 1; i < n; i++) {
          const x = (i - n / 2) * span;
          p.add(G.cyl(0.013, 0.015, tall * 0.44, 5, { base: true, open: true }), STONE, { at: [x, y + 0.02, w / 2 - 0.035], to: '#fffaf0' });
          box(p, TRIM, x, y + tall * 0.47, w / 2 - 0.035, 0.05, 0.03, 0.075);
        }
        for (const s of [-1, 1]) p.add(G.cyl(0.026, 0.026, 0.012, 7), s * (t % 2 ? 1 : -1) > 0 ? '#2f7a86' : '#4c8c4c', { at: [s * (w / 2 - 0.04), y + tall * 0.8, w / 2 + 0.004], rot: [Math.PI / 2, 0, 0], to: '#e8f0d8' });
        p.add(pane(0.034, 0.034), '#fff4e0', { at: [0, y + tall * 0.86, w / 2 + 0.003] });
      });
    // marble courses and saw-tooth brick
    box(b, STONE, 0, y, 0, w + 0.075, 0.03, w + 0.075, '#fff8ea');
    for (let i = 0; i < 9; i++) b.add(pane(0.034, 0.026), TRIM, { at: [((i + 0.5) / 9 - 0.5) * w, y - 0.028, w / 2 + 0.006] });
    if (t === tiers - 1) b.add(G.lathe([[0.1, 0], [0.075, 0.03], [0.06, 0.13], [0, 0.16]], 10), '#6a5428', { at: [0, y + 0.12, 0], to: '#e0b45c' });
  }
  box(b, STONE, 0, top + 0.01, 0, w + 0.1, 0.045, w + 0.1, '#fff8ea');
  clad(b, 'coppi', G.pyramid(w + 0.16, 0.32), '#a84e32', { at: [0, top + 0.03, 0], to: '#e09468' });
  cross(b, 0, top + 0.33, 0, 0.3);
  // the hours
  b.add(G.cyl(0.13, 0.13, 0.014, 16), TRIM, { at: [0, 1.12, w / 2 + 0.004], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.105, 0.105, 0.016, 16), '#2f4c74', { at: [0, 1.12, w / 2 + 0.008], rot: [Math.PI / 2, 0, 0] });
  b.add(G.box(0.01, 0.08, 0.006), GOLD_LIGHT, { at: [0, 1.15, w / 2 + 0.02] });
  b.add(G.box(0.06, 0.01, 0.006), GOLD_LIGHT, { at: [0.024, 1.125, w / 2 + 0.02] });
}

/** A plain dome on a drum among the roofs, for the streets behind. */
export function farDome(b, r, skin = 'copper', haze = 0.2) {
  const f = (c) => mix(c, '#e8b8a0', haze);
  cupola(b, { r, drum: r * 0.9, sides: 8, far: true, skin, low: f(skin === 'coppi' ? '#a8522e' : '#5f7890'), high: f(skin === 'coppi' ? '#e09468' : '#b4c6d4'), wall: f(STONE), pale: f(PALE), rib: f(skin === 'coppi' ? '#eab088' : '#cddae2') });
}
