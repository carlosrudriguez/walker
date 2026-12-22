/**
 * Rosenborg Castle: brick and sandstone under tall Dutch gables, a square stair
 * tower and two round-the-corner towers with green copper spires, and the King's
 * Garden in front with its walks, box hedges and roses. The front stands on
 * z = 0, centred, on y = 0. Uses kit.js, ./parts.js and ../shared/.
 */
import { G } from '../../kit.js';
import { archPane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { flowers } from '../shared/plants.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, arched, block, cornice, gable, rod, sash, spire } from './parts.js';

const STONE = PAL.sand,
  PALE = PAL.sandLight,
  H = 1.34,
  D = 0.95;

/** Bands of sandstone and rows of tall framed windows. */
function wall(b, x0, x1, n, z, floors = 3) {
  const w = (x1 - x0) / n;
  for (let f = 0; f < floors; f++) {
    const y = 0.26 + f * 0.43;
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * w;
      sash(b, x, y, 0.11, 0.24, { z, frame: PALE, rows: 3, head: 0.03 });
      b.add(G.prism(0.17, 0.045, 0.03), STONE, { at: [x, y + 0.172, z + 0.012], to: PALE, ...FINE });
    }
    if (f) box(b, STONE, (x0 + x1) / 2, y - 0.215, z + 0.006, x1 - x0, 0.022, 0.03, PALE);
  }
  for (let k = 0; k < 5; k++) for (const x of [x0 + 0.02, x1 - 0.02]) box(b, STONE, x, 0.12 + k * 0.27, z + 0.004, 0.045, 0.06, 0.016, PALE);
}

function tower(b, x, z, w, h, s, face = true) {
  b.sub({ at: [x, 0, z] }, (p) => {
    block(p, 'brick', 0, 0, 0, w, h, w, PAL.brick, PAL.brickLight);
    if (face) p.sub({ at: [0, 0, w / 2 + 0.002] }, (q) => {
      const n = Math.round((h - 0.3) / 0.36);
      for (let i = 0; i < n; i++) {
        const y = 0.44 + (i * (h - 0.6)) / Math.max(1, n - 1);
        sash(q, 0, y, w * 0.28, 0.2, { frame: PALE, rows: 2, head: 0.024 });
        box(q, STONE, 0, y + 0.18, 0.004, w + 0.02, 0.022, 0.024, PALE);
      }
      for (const e of [-1, 1]) for (let k = 0; k < Math.round(h / 0.17); k++) box(q, STONE, e * (w / 2 - 0.024), 0.08 + k * 0.17, 0.003, k % 2 ? 0.05 : 0.075, 0.07, 0.014, PALE);
    });
    cornice(p, h + 0.07, w, w, { h: 0.08, out: 0.05, low: STONE, high: PALE });
    p.sub({ at: [0, h + 0.07, 0] }, (q) => spire(q, w / 2, s, { sides: 4 }));
  });
}

export function rosenborg(b) {
  // the rear towers rise over the roof
  tower(b, -0.72, -D - 0.12, 0.44, 1.98, 1.32);
  tower(b, 0.72, -D - 0.12, 0.44, 1.98, 1.32);
  block(b, 'brick', 0, 0, -D / 2, 2.3, H, D, PAL.brick, PAL.brickLight);
  box(b, '#8c8474', 0, 0.045, 0.01, 2.36, 0.09, 0.05, '#c4bba9');
  wall(b, -1.12, -0.28, 3, 0.002);
  wall(b, 0.28, 1.12, 3, 0.002);
  cornice(b, H + 0.05, 2.3, D, { z: -D / 2, h: 0.07, low: STONE, high: PALE });
  clad(b, 'copper', G.prism(D + 0.08, 0.7, 2.24), PAL.copperDark, { at: [0, H + 0.05, -D / 2], rot: [0, Math.PI / 2, 0], to: PAL.copperLight });
  for (const e of [-1, 1]) {
    // a gable over each half of the front, and one at each end
    b.sub({ at: [e * 0.7, H + 0.04, 0.0] }, (p) => {
      clad(p, 'copper', G.prism(0.62, 0.62, 0.55), PAL.copperDark, { at: [0, 0, -0.3], to: PAL.copperLight });
      gable(p, 0.8, 1.0, { size: 0.03, depth: 0.07 });
      sash(p, 0, 0.27, 0.12, 0.22, { z: 0.037, frame: PALE, head: 0.024 });
      for (const u of [-0.2, 0.2]) sash(p, u, 0.24, 0.08, 0.17, { z: 0.037, frame: PALE, rows: 2 });
      sash(p, 0, 0.6, 0.09, 0.15, { z: 0.037, frame: PALE, rows: 2 });
      box(p, STONE, 0, 0.45, 0.034, 0.66, 0.026, 0.03, PALE);
      for (const u of [-0.36, 0.36]) rod(p, [u, 0.24, 0], [u, 0.4, 0], 0.02, STONE, { r2: 0.004, to: PALE, seg: 4 });
    });
    b.sub({ at: [e * 1.14, H + 0.02, -D / 2], rot: [0, (e * Math.PI) / 2, 0] }, (p) => gable(p, D + 0.06, 0.95, { size: 0.03 }));
  }
  tower(b, 0, 0.14, 0.52, 2.42, 1.6);
  b.sub({ at: [0, 0, 0.42] }, (p) => {
    p.add(archPane(0.26, 0.36), STONE, { at: [0, 0, 0.004], to: PALE, ...FINE });
    arched(p, 0, 0.01, 0.17, 0.3, { z: 0.006, frame: PALE, bars: 0, low: '#2a1a14', high: '#6c4a34', sill: false });
    for (let k = 0; k < 3; k++) box(p, PAL.granite, 0, 0.012 + k * 0.02, 0.13 - k * 0.04, 0.42 - k * 0.05, 0.022, 0.12, PAL.graniteLight);
  });
}

/** The King's Garden: `w` wide and `d` deep in front of the castle, from z = 0. */
export function garden(b, w, d, rand) {
  box(b, '#6f9f44', 0, 0.012, d / 2, w, 0.024, d, '#8cb858');
  const path = '#e8dcc0';
  box(b, path, 0, 0.02, d / 2, 0.22, 0.026, d);
  box(b, path, 0, 0.02, d * 0.52, w, 0.026, 0.13);
  b.add(G.cyl(0.24, 0.24, 0.04, 18, { base: true }), path, { at: [0, 0, d * 0.52] });
  b.add(G.cyl(0.13, 0.15, 0.05, 14, { base: true }), PAL.granite, { at: [0, 0.03, d * 0.52], to: PAL.graniteLight });
  b.add(G.lathe([[0.05, 0], [0.02, 0.05], [0.07, 0.12], [0.075, 0.13]], 10), PAL.copperDark, { at: [0, 0.07, d * 0.52], to: PAL.copperLight });
  for (const e of [-1, 1]) {
    const x = e * (w / 4 + 0.05),
      span = w / 2 - 0.26;
    for (const z of [0.14, d - 0.1]) {
      flowers(b, x, 0.024, z, span, 0.12, rand, z > d / 2 ? ['#f6d94a', '#d6453f', '#fff4e4'] : ['#d6453f', '#f6b4c4', '#d6453f', '#fff4e4']);
      for (const s of [-1, 1]) clad(b, 'leaf', G.box(span, 0.055, 0.03, { base: true }), '#3f6f34', { at: [x, 0.02, z + s * 0.08], to: '#7ca04c' });
    }
    for (const u of [-1, 1]) clad(b, 'leaf', G.cone(0.065, 0.24, 8, { base: true }), '#2f5f38', { at: [x + (u * span) / 2.1, 0.02, d * 0.52 + 0.16], to: '#6c9850' });
  }
}
