/**
 * The Louvre round its courtyard: two wings that open towards the viewer and
 * the cross wing with the Pavillon de l'Horloge. Every wall has its arcade,
 * pedimented windows between columns, carved attic, balustrade with statues and
 * slate roof with dormers and chimneys. The courtyard opens towards +z; the
 * origin is the middle of its mouth. The pyramid lives in ./pyramid.js.
 * Uses ./facade.js, ./figures.js, ./forms.js, ./materials.js and ../shared/.
 */
import { G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { archPane, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { GLASS, SKY } from './facade.js';
import { saint } from './figures.js';
import { frustum } from './forms.js';
import { thin } from './materials.js';
import { chimney, dormer } from './roofs.js';

const ST = '#dccfb6',
  HI = '#fdf5e4',
  WARM = '#c8b696',
  SLATE = ['#46587a', '#8fa2c0'];
const F1 = 0.6, // floor of the first storey
  F2 = 1.12, // the attic
  TOP = 1.42;

const column = (p, x, y, h, z, r = 0.022) => {
  p.add(G.cyl(r * 0.86, r, h, 7, { base: true, open: true }), ST, { at: [x, y, z], to: HI });
  thin(p, G.box(r * 2.9, 0.022, r * 2.4), HI, { at: [x, y + h, z] });
};
const pediment = (p, x, y, w, h, z, round = false) =>
  round
    ? thin(p, G.extrude([[-w / 2, 0], [w / 2, 0], ...[1, 2, 3, 4, 5].map((k) => [(w / 2) * Math.cos((k * Math.PI) / 6), h * Math.sin((k * Math.PI) / 6)])], 0.035), HI, { at: [x, y, z] })
    : thin(p, G.extrude([[-w / 2, 0], [w / 2, 0], [0, h]], 0.035), HI, { at: [x, y, z] });

// Glass with its glazing bars; now and then a lamp is lit inside.
function glazing(p, x, y, w, h, z, k, round) {
  const lit = k % 7 === 3;
  thin(p, round ? archPane(w, h) : pane(w, h), lit ? '#e09a48' : GLASS[k % 3], { at: [x, round ? y : y + h / 2, z], to: lit ? '#ffe0a0' : SKY[k % 3] });
  thin(p, pane(0.01, h * 0.94), HI, { at: [x, y + h * 0.47, z + 0.004] });
  for (const v of [0.34, 0.66]) thin(p, pane(w, 0.009), HI, { at: [x, y + h * v, z + 0.004] });
}

/** `n` bays of palace wall, `w` wide, facing +z on z = 0. */
function bays(p, w, n, seed) {
  const dx = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * dx - w / 2,
      k = i + seed;
    // ground floor: a round arch with keystone
    thin(p, archPane(dx * 0.66, 0.5), HI, { at: [x, 0.02, 0.004] });
    glazing(p, x, 0.03, dx * 0.5, 0.44, 0.01, k * 2 + 1, true);
    thin(p, G.box(0.03, 0.06, 0.03), HI, { at: [x, 0.52, 0.016] });
    // the piano nobile
    thin(p, pane(dx * 0.6, 0.42), HI, { at: [x, F1 + 0.24, 0.004] });
    glazing(p, x, F1 + 0.06, dx * 0.44, 0.34, 0.01, k, false);
    pediment(p, x, F1 + 0.43, dx * 0.68, 0.07, 0.02, k % 2 === 1);
    thin(p, G.box(dx * 0.56, 0.03, 0.03), WARM, { at: [x, F1 + 0.035, 0.014], to: HI });
    // attic: low windows between carved panels
    glazing(p, x, F2 + 0.05, dx * 0.34, 0.17, 0.01, k * 3 + 2, false);
    for (const s of [-1, 1]) thin(p, G.ico(0.03, 0), WARM, { at: [x + s * dx * 0.29, F2 + 0.14, 0.006], scale: [0.8, 2.1, 0.5], to: HI });
    thin(p, G.torus(dx * 0.16, 0.012, 3, 7, Math.PI), HI, { at: [x, F2 + 0.225, 0.01], scale: [1, 0.4, 1] });
  }
  for (let i = 0; i <= n; i++) {
    const x = i * dx - w / 2 + (i === 0 ? 0.03 : i === n ? -0.03 : 0);
    thin(p, G.box(0.05, F1 - 0.04, 0.03, { base: true }), ST, { at: [x, 0, 0.012], to: HI });
    column(p, x, F1 + 0.01, 0.46, 0.028);
    if (i % 2 === 0) saint(p, x, TOP + 0.11, 0.0, 0.19);
  }
  for (const [y, h, out] of [[F1 - 0.025, 0.045, 0.06], [F2 - 0.01, 0.05, 0.07], [TOP, 0.05, 0.1]]) box(p, ST, 0, y, out / 2, w, h, out, HI);
  // the balustrade before the roof
  thin(p, G.box(w, 0.016, 0.03), HI, { at: [0, TOP + 0.115, 0.02] });
  const m = Math.round(w / 0.06);
  for (let i = 0; i < m; i++) thin(p, pane(0.026, 0.085), HI, { at: [((i + 0.5) / m - 0.5) * w, TOP + 0.065, 0.026] });
}

/** A wing `l` long and `d` deep whose show front is z = 0. */
function wing(b, l, d, n, seed, rand) {
  clad(b, 'parisStone', G.box(l, TOP, d, { base: true }), ST, { at: [0, 0, -d / 2], to: HI });
  bays(b, l, n, seed);
  clad(b, 'slate', frustum(l, d, l, d - 0.5, 0.42), SLATE[0], { at: [0, TOP + 0.03, -d / 2], to: SLATE[1] });
  box(b, '#a8b4c8', 0, TOP + 0.46, -d / 2, l, 0.025, d - 0.48, '#d4dcea');
  for (let i = 0; i < n; i += 1) {
    const x = ((i + 0.5) / n - 0.5) * l;
    dormer(b, x, TOP + 0.09, 0.02, { w: 0.13, h: 0.2, kind: 'gable', lit: (i + seed) % 5 === 2 });
    if (n < 5 ? i === 1 : i === 5) chimney(b, x + l / n / 2, TOP + 0.24, -d / 2, 0.36, 0.46, rand);
  }
}

/** A square pavilion with corner columns, sculpted pediment and steep roof. */
function pavilion(b, w, h, rise, seed, rand, sides = [0]) {
  clad(b, 'parisStone', G.box(w, h, w, { base: true }), ST, { at: [0, 0, 0], to: HI });
  for (const turn of sides)
    b.sub({ rot: [0, turn, 0] }, (q) =>
      q.sub({ at: [0, 0, w / 2] }, (p) => {
        thin(p, archPane(0.36, 0.54), HI, { at: [0, 0, 0.004] });
        glazing(p, 0, 0, 0.27, 0.5, 0.01, seed + 2, true);
        thin(p, archPane(0.32, 0.5), HI, { at: [0, F1 + 0.02, 0.004] });
        glazing(p, 0, F1 + 0.04, 0.24, 0.44, 0.01, seed, true);
        glazing(p, 0, F2 + 0.1, 0.24, 0.2, 0.01, seed + 1, false);
        for (const s of [-1, 1]) {
          for (const u of [w / 2 - 0.045, w / 2 - 0.13]) {
            column(p, s * u, 0.02, F1 - 0.08, 0.04, 0.026);
            column(p, s * u, F1 + 0.02, 0.46, 0.04, 0.026);
            column(p, s * u, F2 + 0.03, h - F2 - 0.08, 0.034, 0.022);
          }
          // a niche figure on either side of the great window
          saint(p, s * 0.2, F1 + 0.05, 0.03, 0.26);
          saint(p, s * (w / 2 - 0.08), h + 0.04, 0.02, 0.26);
        }
        for (const [y, out] of [[F1 - 0.02, 0.09], [F2, 0.09], [h, 0.12]]) box(p, ST, 0, y, out / 2, w + 0.06, 0.05, out, HI);
        // a carved group fills the curved pediment
        pediment(p, 0, h + 0.025, w * 0.68, 0.2, 0.05, true);
        for (const [u, v] of [[0, 0.13], [-0.09, 0.09], [0.09, 0.09], [-0.16, 0.06], [0.16, 0.06]]) thin(p, G.ico(0.036, 0), WARM, { at: [u, h + v, 0.075], scale: [0.8, 1.2, 0.6], to: HI });
      })
    );
  if (!rise) return;
  clad(b, 'slate', frustum(w - 0.02, w - 0.02, w * 0.56, w * 0.56, rise), SLATE[0], { at: [0, h + 0.03, 0], to: SLATE[1] });
  box(b, '#a8b4c8', 0, h + rise + 0.04, 0, w * 0.6, 0.035, w * 0.6, '#dfe6f0');
  for (const s of [-1, 1]) thin(b, G.cone(0.02, 0.13, 5, { base: true }), '#d8b050', { at: [s * w * 0.27, h + rise + 0.05, w * 0.24], to: '#ffe09a' });
  dormer(b, 0, h + 0.2, w * 0.4, { w: 0.13, h: 0.18, kind: 'eye' });
  for (const s of [-1, 1]) chimney(b, s * w * 0.4, h, -w * 0.2, 0.26, rise + 0.16, rand, true);
}

/** The Pavillon de l'Horloge: clock, caryatids, square dome. Returns its top. */
function horloge(b, rand) {
  const w = 1.02,
    h = 1.98;
  pavilion(b, w, h, 0, 4, rand);
  b.sub({ at: [0, 0, w / 2] }, (p) => {
    // four pairs of caryatids carry the upper pediment
    for (const u of [-0.3, -0.17, 0.17, 0.3]) saint(p, u, h - 0.46, 0.05, 0.42);
    thin(p, G.cyl(0.13, 0.13, 0.03, 22), HI, { at: [0, h - 0.24, 0.035], rot: [Math.PI / 2, 0, 0] });
    thin(p, G.cyl(0.105, 0.105, 0.03, 22), '#26385c', { at: [0, h - 0.24, 0.045], rot: [Math.PI / 2, 0, 0], to: '#3c5488' });
    p.add(G.torus(0.108, 0.014, 5, 22), '#e0b048', { at: [0, h - 0.24, 0.06], to: '#ffe08c' });
    for (let i = 0; i < 12; i++) thin(p, G.box(0.007, i % 3 ? 0.014 : 0.026, 0.006), '#ffe08c', { at: [Math.sin(i * 0.5236) * 0.083, h - 0.24 + Math.cos(i * 0.5236) * 0.083, 0.063], rot: [0, 0, -i * 0.5236] });
    for (const [l, a] of [[0.055, -2.2], [0.078, -0.25]]) thin(p, G.box(0.01, l, 0.006, { base: true }), '#fff0c0', { at: [0, h - 0.24, 0.066], rot: [0, 0, a] });
  });
  // the four-sided dome with its curved ribs and lantern
  const line = [[0.735, 0], [0.72, 0.12], [0.66, 0.27], [0.55, 0.41], [0.4, 0.52], [0.24, 0.58]];
  clad(b, 'slate', G.lathe(line, 4), SLATE[0], { at: [0, h + 0.03, 0], rot: [0, Math.PI / 4, 0], to: SLATE[1] });
  for (const s of [-1, 1]) thin(b, G.tube(line.map(([r, v]) => [s * r * 0.71, h + 0.04 + v, r * 0.71]), 0.02, 8, 4), '#b8c4d8', { to: '#eef2f8' });
  dormer(b, 0, h + 0.14, 0.44, { w: 0.2, h: 0.26, kind: 'arch' });
  const y = h + 0.61;
  box(b, ST, 0, y + 0.02, 0, 0.42, 0.04, 0.42, HI);
  for (const u of [-0.13, 0.13]) for (const v of [-0.13, 0.13]) b.add(G.box(0.045, 0.17, 0.045, { base: true }), ST, { at: [u, y + 0.03, v], to: HI });
  box(b, HI, 0, y + 0.215, 0, 0.37, 0.03, 0.37);
  clad(b, 'slate', G.pyramid(0.36, 0.16), SLATE[0], { at: [0, y + 0.23, 0], to: SLATE[1] });
  return y + 0.38;
}

/** Everything but the pyramid. Returns the point the flag stands on. */
export function louvre(b, rand) {
  const BACK = -3.7,
    IN = 1.62, // half the back of the courtyard
    OUT = 2.52, // half its mouth
    D = 0.62,
    l = Math.hypot(OUT - IN, BACK),
    a = Math.atan2(OUT - IN, -BACK);
  b.sub({ at: [0, 0, BACK] }, (p) => {
    for (const s of [-1, 1]) p.sub({ at: [s * 1.12, 0, 0] }, (q) => wing(q, 1.24, D, 3, s + 2, rand));
    for (const s of [-1, 1]) p.sub({ at: [s * (IN + 0.2), 0, -0.2] }, (q) => pavilion(q, 0.72, 1.66, 0.46, s + 5, rand));
  });
  let top = 0;
  b.sub({ at: [0, 0, BACK - 0.36] }, (p) => (top = horloge(p, rand)));
  for (const s of [-1, 1]) {
    b.sub({ at: [(s * (IN + OUT)) / 2, 0, BACK / 2], rot: [0, -s * (Math.PI / 2 - a), 0] }, (p) => {
      wing(p, l, D, 8, s + 9, rand);
      p.sub({ at: [0, 0, -0.26] }, (q) => pavilion(q, 0.72, 1.62, 0.42, s + 3, rand));
    });
    // the end pavilions face the river
    b.sub({ at: [s * (OUT + 0.3), 0, 0.02], rot: [0, s * a * 0.5, 0] }, (p) => pavilion(p, 0.78, 1.66, 0.48, s + 6, rand, [0, (-s * Math.PI) / 2]));
  }
  const pale = '#c6b89e';
  thin(b, G.extrude([[-OUT, 0.3], [OUT, 0.3], [IN, -BACK - 0.02], [-IN, -BACK - 0.02]], 0.012), pale, { at: [0, 0.012, 0], rot: [-Math.PI / 2, 0, 0] });
  return [0, top, BACK - 0.36];
}
