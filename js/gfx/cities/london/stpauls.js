/**
 * St Paul's Cathedral in its own frame: base on y = 0, west front on z = 0. The
 * portico in two storeys of paired columns with its carved pediment and
 * apostles, the two bell towers with the clock and gilded pineapples, and the
 * body of the church running back under ./dome.js. Uses kit.js, ./forms.js,
 * ./classic.js, ./statues.js and ./signs.js.
 */
import { G } from '../../kit.js';
import { C, frustum, pane, post, roundHead, sides, slab } from './forms.js';
import { PORTLAND as S, ashlar, balusters, column, cornice, pediment, relief, sash, urn } from './classic.js';
import { MARBLE, figure } from './statues.js';
import { stamp } from './signs.js';

const LOW = 0.98, // the lower order
  HIGH = 0.74; // the upper one

// A west tower from the ground to its pineapple.
function belltower(b, side) {
  const w = 0.62;
  ashlar(b, 0, 0, -w / 2, w, 1.96, w);
  sides(b, 0, -w / 2, w, w, side < 0 ? [0, 3] : [0], (p) => {
    for (const u of [-0.25, 0.25]) {
      slab(p, S.hi, u, 0.16, 0.016, 0.08, LOW - 0.12, 0.034);
      slab(p, S.hi, u, LOW + 0.24, 0.016, 0.07, HIGH - 0.12, 0.034);
    }
    sash(p, 0, 0.3, 0.0, 0.17, 0.4, { arch: true, hat: 'flat', lit: side < 0, bars: 2 });
    sash(p, 0, 0.84, 0.0, 0.1, 0.1, { pick: 1 });
    sash(p, 0, LOW + 0.3, 0.0, 0.16, 0.34, { arch: true, hat: 'gable', bars: 2, pick: 1 });
  });
  cornice(b, 0, LOW + 0.13, -w / 2, w, w, 0.07);
  cornice(b, 0, 1.92, -w / 2, w, w, 0.07);
  slab(b, S.mid, 0, 1.98, -w / 2, 0.56, 0.38, 0.56, S.hi);
  if (side > 0) stamp(b, 'paul', 0, 2.17, -w / 2 + 0.287, 0.28, 0.28, { round: true });
  else {
    b.add(roundHead(0.2, 0.28, 6), S.shade, { at: [0, 2.03, -w / 2 + 0.284], to: S.line, mat: 'fine' });
    pane(b, S.hi, 0, 2.03, -w / 2 + 0.29, 0.26, 0.02);
  }
  cornice(b, 0, 2.36, -w / 2, 0.56, 0.56, 0.05, 9);
  for (const u of [-1, 1]) for (const v of [-1, 1]) urn(b, u * 0.25, 2.4, -w / 2 + v * 0.25, 0.75);
  // an open round stage with pairs of columns at the corners
  const y = 2.42,
    z = -w / 2;
  post(b, S.shade, 0, y, z, 0.13, 0.42, { n: 12, to: '#77736a' });
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2,
      r = i % 3 === 1 ? 0.18 : 0.215;
    if (Math.cos(a) > -0.3) post(b, S.mid, Math.sin(a) * r, y, z + Math.cos(a) * r, 0.022, 0.42, { n: 6, to: S.hi });
  }
  post(b, S.hi, 0, y + 0.42, z, 0.25, 0.05, { n: 12 });
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    if (Math.cos(a) > -0.1) urn(b, Math.sin(a) * 0.21, y + 0.47, z + Math.cos(a) * 0.21, 0.42);
  }
  b.add(G.lathe([[0.17, 0], [0.165, 0.1], [0.1, 0.15], [0.09, 0.24], [0.115, 0.27], [0.07, 0.36], [0.028, 0.44], [0.02, 0.5]], 12), S.mid, { at: [0, y + 0.47, z], to: S.hi });
  b.add(G.sphere(0.042, 8, 7), C.gold, { at: [0, y + 1.0, z], scale: [1, 1.35, 1], mat: 'metal' });
  b.add(G.cone(0.022, 0.06, 6, { base: true }), C.gold, { at: [0, y + 1.05, z], mat: 'metal' });
}

function portico(b) {
  const w = 1.56,
    d = 0.42;
  // the broad steps
  for (let i = 0; i < 6; i++) slab(b, S.lo, 0, 0, 0.18, 2.0 - i * 0.05, 0.025 * (i + 1), 0.86 - i * 0.09, S.mid);
  pane(b, '#6b655a', 0, LOW * 0.6, 0.006, w, LOW, '#8f887a');
  for (const [u, s] of [[-0.5, 0.75], [0, 1], [0.5, 0.75]]) {
    b.add(roundHead(0.27 * s, 0.66 * s), S.hi, { at: [u, 0.15, 0.012], mat: 'fine' });
    b.add(roundHead(0.21 * s, 0.6 * s), u ? '#5a3f2a' : '#ffc062', { at: [u, 0.15, 0.018], to: u ? '#80603f' : '#ffe8ae', mat: u ? 'fine' : 'glow' });
  }
  for (let i = 0; i < 6; i++) for (const e of [-0.045, 0.045]) column(b, (i - 2.5) * 0.282 + e, 0.15, d - 0.06, 0.036, LOW - 0.08, { flutes: 6 });
  slab(b, S.hi, 0, LOW + 0.05, d / 2, w + 0.02, 0.09, d + 0.06);
  cornice(b, 0, LOW + 0.15, d / 2, w, d + 0.06, 0.05);
  balusters(b, -w / 2, w / 2, LOW + 0.2, d - 0.01, 0.09, 0.28);
  // the upper loggia, four pairs before three tall windows
  const y = LOW + 0.2;
  pane(b, '#625c52', 0, y + HIGH * 0.5, 0.006, w * 0.8, HIGH, '#8c8577');
  for (const u of [-0.36, 0, 0.36]) sash(b, u, y + 0.08, 0.008, 0.17, 0.42, { arch: true, lit: u === 0, bars: 2, hat: 'flat', pick: 1 });
  for (let i = 0; i < 4; i++) for (const e of [-0.042, 0.042]) column(b, (i - 1.5) * 0.36 + e, y, d - 0.1, 0.031, HIGH, { flutes: 6 });
  slab(b, S.hi, 0, y + HIGH, d / 2 - 0.03, 1.28, 0.08, d);
  cornice(b, 0, y + HIGH + 0.08, d / 2 - 0.03, 1.28, d, 0.05);
  const top = y + HIGH + 0.13;
  pediment(b, 0, top, d - 0.01, 1.42, 0.34, d + 0.2);
  relief(b, 0, top + 0.03, d + 0.004, 0.86, 0.25, 9);
  figure(b, 0, top + 0.34, d - 0.1, 0.36, MARBLE, { robe: true, arm: 1 });
  for (const e of [-1, 1]) figure(b, e * 0.64, top + 0.06, d - 0.1, 0.34, MARBLE, { robe: true, arm: 0.6, turn: e * 0.3 });
}

/** The front, the towers and the body; the dome is a model of its own. */
export function stPauls(b) {
  ashlar(b, 0, 0, -1.7, 1.7, 1.95, 3.4);
  cornice(b, 0, 1.92, -1.7, 1.7, 3.4, 0.07);
  b.add(G.prism(0.9, 0.24, 2.0), '#8794a0', { at: [0, 1.98, -0.9], to: '#b6c1c9' });
  for (const e of [-1, 1]) b.sub({ at: [e * 1.11, 0, 0.1] }, (p) => belltower(p, e));
  // the north side: windows in two storeys between paired pilasters
  b.sub({ at: [-0.86, 0, -1.9], rot: [0, -Math.PI / 2, 0] }, (p) => {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.5;
      for (const e of [-0.05, 0.05]) slab(p, S.hi, x - 0.25 + e, 0.1, 0.01, 0.05, 1.7, 0.03);
      sash(p, x, 0.28, 0, 0.18, 0.44, { arch: true, lit: i % 2 === 0, bars: 2, pick: i });
      sash(p, x, LOW + 0.3, 0, 0.17, 0.36, { hat: 'gable', bars: 2, pick: i + 1 });
    }
    slab(p, S.hi, 0, LOW + 0.1, 0.02, 2.6, 0.07, 0.05);
    balusters(p, -1.3, 1.3, 1.98, 0.02, 0.12, 0.4);
  });
  portico(b);
  // the north transept with its half-round porch
  ashlar(b, -1.05, 0, -2.3, 0.6, 1.95, 0.9);
  cornice(b, -1.05, 1.92, -2.3, 0.6, 0.9, 0.07);
  b.add(frustum(0.5, 0.62, 0.05, 1.4), '#9aa5ae', { at: [-1.05, 1.99, -2.3] });
}
