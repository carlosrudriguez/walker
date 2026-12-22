/**
 * Børsen, the old stock exchange: a long hall of brick and sandstone under a
 * copper roof, gabled dormers in a row, a rich Dutch Renaissance end, and the
 * spire of four dragons whose tails twist together to three gold crowns. The
 * hall runs along x, centred, on y = 0; its show gable faces +x.
 * Uses kit.js, ./parts.js and the shapes, skins and streets of ../shared/.
 */
import { G } from '../../kit.js';
import { archPane, sweep } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, TAU, block, cornice, crown, figure, gable, rod, sash } from './parts.js';

const L = 3.5,
  D = 0.95,
  H = 0.8,
  STONE = PAL.sand,
  PALE = PAL.sandLight,
  LEAD = '#3c5a50',
  LEAD_LIGHT = '#a9c8b8';

function side(b) {
  const n = 16;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * L * 0.98;
    sash(b, x, 0.2, 0.11, 0.2, { frame: PALE });
    sash(b, x, 0.57, 0.12, 0.28, { frame: PALE, head: 0.025 });
    const u = x + (L * 0.49) / n;
    if (i < n - 1) {
      // carved herms between the windows
      box(b, STONE, u, 0.56, 0.018, 0.034, 0.36, 0.036, PALE);
      b.add(G.sphere(0.022, 6, 5), PALE, { at: [u, 0.74, 0.04] });
    }
  }
  for (const y of [0.05, 0.36, 0.79]) box(b, STONE, 0, y, 0.012, L + 0.04, y < 0.1 ? 0.1 : 0.032, 0.05, PALE);
}

function dormer(b, x) {
  b.sub({ at: [x, H, 0] }, (p) => {
    clad(p, 'copper', G.prism(0.27, 0.26, 0.5), PAL.copper, { at: [0, 0.13, -0.24], to: PAL.copperLight });
    box(p, PAL.brick, 0, 0.08, -0.12, 0.26, 0.16, 0.24, PAL.brickLight);
    p.sub({ at: [0, 0, 0.012] }, (q) => {
      gable(q, 0.33, 0.52, { depth: 0.05, size: 0.018 });
      sash(q, 0, 0.17, 0.09, 0.15, { z: 0.026, frame: PALE, rows: 2 });
      q.add(archPane(0.05, 0.08), '#2c3440', { at: [0, 0.31, 0.028], ...FINE });
      for (const e of [-1, 1]) rod(q, [e * 0.14, 0.16, 0.01], [e * 0.14, 0.27, 0.01], 0.014, STONE, { r2: 0.003, to: PALE, seg: 4 });
    });
  });
}

/** The east front: portal, tall windows and a gable crowned with statues. */
function front(b) {
  const w = D + 0.1;
  for (const x of [-0.36, 0.36]) {
    sash(b, x, 0.22, 0.17, 0.24, { frame: PALE });
    sash(b, x, 0.58, 0.17, 0.3, { frame: PALE, head: 0.03 });
  }
  b.add(archPane(0.3, 0.44), STONE, { at: [0, 0.05, 0.006], to: PALE, ...FINE });
  b.add(archPane(0.2, 0.36), '#2a1c18', { at: [0, 0.05, 0.012], to: '#6c4a34', ...FINE });
  for (const e of [-1, 1]) {
    rod(b, [e * 0.17, 0.05, 0.05], [e * 0.17, 0.44, 0.05], 0.022, STONE, { to: PALE, seg: 7 });
    figure(b, e * 0.17, 0.5, 0.05, 0.62, STONE, PALE);
    box(b, STONE, e * (w / 2 - 0.05), 0.42, 0.012, 0.07, 0.8, 0.05, PALE);
  }
  box(b, STONE, 0, 0.475, 0.045, 0.46, 0.045, 0.12, PALE);
  sash(b, 0, 0.65, 0.14, 0.2, { frame: PALE });
  for (const y of [0.04, 0.38, 0.79]) box(b, STONE, 0, y, 0.014, w + 0.02, 0.034, 0.05, PALE);
  b.sub({ at: [0, H, -0.02] }, (p) => {
    gable(p, w, 0.98, { depth: 0.07, size: 0.034 });
    for (const y of [0.18, 0.46]) box(p, STONE, 0, y, 0.036, y < 0.3 ? 0.86 : 0.56, 0.026, 0.04, PALE);
    for (const x of [-0.22, 0, 0.22]) sash(p, x, 0.32, 0.1, 0.17, { z: 0.036, frame: PALE, rows: 2 });
    sash(p, 0, 0.6, 0.12, 0.17, { z: 0.036, frame: PALE, rows: 2 });
    b.add(G.cyl(0.05, 0.05, 0.02, 12), PAL.gold, { at: [0, H + 0.79, 0.03], rot: [Math.PI / 2, 0, 0], to: PAL.goldLight });
    for (const e of [-1, 1]) {
      figure(p, e * 0.44, 0.24, 0, 0.72, STONE, PALE, { staff: true });
      figure(p, e * 0.27, 0.6, 0, 0.55, STONE, PALE);
    }
  });
}

/** Four dragons lie with their heads at the corners; their tails make the spire. */
function dragonSpire(b) {
  const low = 0.86,
    tall = 1.86;
  block(b, 'brick', 0, 0, 0, 0.46, 0.5, 0.46, PAL.brick, PAL.brickLight);
  for (const a of [0, -Math.PI / 2, Math.PI / 2]) b.sub({ rot: [0, a, 0] }, (p) => {
    sash(p, 0, 0.32, 0.13, 0.2, { z: 0.232, frame: PALE });
    for (const e of [-1, 1]) box(p, STONE, e * 0.21, 0.25, 0.232, 0.045, 0.5, 0.03, PALE);
  });
  cornice(b, 0.56, 0.46, 0.46, { h: 0.08, low: STONE, high: PALE });
  // the open lantern with arches
  b.add(G.cyl(0.15, 0.15, 0.24, 8, { base: true }), '#1d3a34', { at: [0, 0.56, 0], to: '#4a7a6c' });
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU;
    if (Math.cos(a) > -0.3) b.add(G.box(0.03, 0.24, 0.03, { base: true }), LEAD, { at: [Math.sin(a) * 0.2, 0.56, Math.cos(a) * 0.2], rot: [0, a, 0], to: LEAD_LIGHT });
  }
  clad(b, 'copper', G.lathe([[0.31, 0], [0.3, 0.03], [0.2, 0.08], [0.15, 0.1]], 8), PAL.copper, { at: [0, 0.79, 0], to: PAL.copperLight });
  for (let k = 0; k < 4; k++) {
    const a0 = (k * Math.PI) / 2 + Math.PI / 4,
      pts = [],
      N = 40;
    // from the head at the eave, up over the shoulder, then round and round
    pts.push([Math.sin(a0 - 0.55) * 0.3, low + 0.02, Math.cos(a0 - 0.55) * 0.3, 0.03, 0.026], [Math.sin(a0 - 0.3) * 0.235, low + 0.06, Math.cos(a0 - 0.3) * 0.235, 0.05, 0.045]);
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        a = a0 + u * 3.3 * TAU,
        r = 0.14 * Math.pow(1 - u, 1.45) + 0.008,
        t = 0.062 * Math.pow(1 - u, 1.05) + 0.01;
      pts.push([Math.sin(a) * r, low + 0.08 + u * (tall - 0.08), Math.cos(a) * r, t, t]);
    }
    b.add(sweep(pts, 6), LEAD, { to: LEAD_LIGHT });
    // jaws, crest and wings
    b.sub({ at: [Math.sin(a0 - 0.62) * 0.33, low + 0.025, Math.cos(a0 - 0.62) * 0.33], rot: [0, a0 - 0.75, 0] }, (p) => {
      p.add(G.cone(0.032, 0.12, 6), LEAD, { at: [0, 0.014, 0.05], rot: [1.45, 0, 0], to: LEAD_LIGHT });
      p.add(G.cone(0.022, 0.09, 5), LEAD, { at: [0, -0.018, 0.04], rot: [1.8, 0, 0], to: LEAD_LIGHT });
      p.add(G.cone(0.01, 0.05, 4), PAL.gold, { at: [0, -0.002, 0.1], rot: [1.57, 0, 0], to: PAL.goldLight });
      for (const e of [-1, 1]) p.add(G.cone(0.012, 0.06, 4), LEAD_LIGHT, { at: [e * 0.02, 0.045, -0.01], rot: [-0.7, 0, 0] });
      for (const e of [-1, 1]) p.add(G.extrude([[0, 0], [0.12, 0.07], [0.1, 0], [0.12, -0.03], [0.04, -0.03]].map(([u, v]) => [e * u, v]), 0.012), LEAD, { at: [0, 0.03, -0.08], to: LEAD_LIGHT });
    });
  }
  const top = low + tall;
  crown(b, 0, top - 0.1, 0, 0.07);
  crown(b, 0, top + 0.0, 0, 0.058);
  crown(b, 0, top + 0.09, 0, 0.046);
  rod(b, [0, top - 0.1, 0], [0, top + 0.36, 0], 0.011, PAL.gold, { r2: 0.003, to: PAL.goldLight, seg: 4 });
  b.add(G.sphere(0.026, 8, 6), PAL.gold, { at: [0, top + 0.21, 0], to: PAL.goldLight });
}

export function borsen(b) {
  block(b, 'brick', 0, 0, 0, L, H, D, PAL.brick, PAL.brickLight);
  b.sub({ at: [0, 0, D / 2] }, (p) => {
    side(p);
    for (let i = 0; i < 9; i++) if (i !== 4) dormer(p, (i / 8 - 0.5) * (L - 0.5));
    // the double ramp up to the door in the long side
    box(p, STONE, 0, 0.09, 0.1, 0.62, 0.06, 0.16, PALE);
  });
  clad(b, 'copper', G.prism(D + 0.1, 0.56, L - 0.06), PAL.copper, { at: [0, H, 0], rot: [0, Math.PI / 2, 0], to: PAL.copperLight });
  b.sub({ at: [L / 2 + 0.01, 0, 0], rot: [0, Math.PI / 2, 0] }, front);
  b.sub({ at: [-L / 2 + 0.03, H, 0], rot: [0, Math.PI / 2, 0] }, (p) => gable(p, D + 0.1, 0.9, { size: 0.03 }));
  b.sub({ at: [0, H + 0.2, 0] }, dragonSpire);
}
