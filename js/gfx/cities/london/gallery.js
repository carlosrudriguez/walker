/**
 * The National Gallery in its own frame: base on y = 0, front on z = 0. A long
 * low front of Portland stone with pilasters and tall windows, the portico of
 * eight columns up its steps, the dome behind it, two end pavilions with
 * pepper-pot cupolas, and the glass roofs that light the pictures. Beside it
 * the steeple of St Martin-in-the-Fields. Uses kit.js, ./forms.js, ./classic.js.
 */
import { G } from '../../kit.js';
import { C, frustum, pane, post, slab } from './forms.js';
import { PORTLAND as S, ashlar, balusters, column, cornice, pediment, relief, sash, smallDome } from './classic.js';

export function nationalGallery(b, w) {
  const h = 1.12,
    d = 0.9,
    half = w / 2;
  ashlar(b, 0, 0, -d / 2, w, h, d);
  slab(b, S.lo, 0, 0, -d / 2 + 0.02, w + 0.04, 0.2, d + 0.02, S.mid);
  cornice(b, 0, h - 0.02, -d / 2, w, d, 0.07);
  balusters(b, -half, half, h + 0.05, -0.05, 0.12, 0.42);
  // two wings between the portico and the pavilions
  const n = 5,
    x0 = 0.86,
    x1 = half - 0.62,
    dx = (x1 - x0) / n;
  for (const e of [-1, 1])
    for (let i = 0; i <= n; i++) {
      const x = e * (x0 + i * dx);
      slab(b, S.mid, x, 0.2, 0.016, 0.07, h - 0.24, 0.034, S.hi);
      slab(b, S.hi, x, h - 0.12, 0.024, 0.1, 0.05, 0.05);
      if (i === n) continue;
      const u = x + (e * dx) / 2;
      sash(b, u, 0.62, 0, dx * 0.44, 0.32, { lit: (i + (e > 0)) % 3 === 0, hat: i % 2 ? 'flat' : 'gable', pick: i, bars: 2 });
      sash(b, u, 0.27, 0, dx * 0.42, 0.22, { lit: (i * 2 + (e > 0)) % 5 === 1, pick: i + 1, bars: 2 });
    }
  // the portico
  const pw = 1.6,
    f = 0.42;
  for (let i = 0; i < 6; i++) slab(b, S.mid, 0, 0, f / 2 + 0.03, pw - 0.1 + (5 - i) * 0.05, 0.036 * (i + 1), f + 0.28 - i * 0.05, S.hi);
  pane(b, '#5a544a', 0, 0.62, 0.006, pw - 0.1, 0.8, '#8d8678');
  for (const u of [-0.42, 0, 0.42]) {
    slab(b, S.hi, u, 0.21, 0.012, 0.24, 0.52, 0.024);
    pane(b, u ? '#6d4a2e' : '#ffc56c', u, 0.45, 0.027, 0.16, 0.44, u ? '#8a6240' : '#ffe9b4', u ? 'fine' : 'glow');
  }
  for (let i = 0; i < 8; i++) column(b, (i - 3.5) * ((pw - 0.14) / 7), 0.216, f - 0.02, 0.05, 0.8);
  for (const e of [-1, 1]) column(b, e * (pw / 2 - 0.07), 0.216, 0.14, 0.05, 0.8, { flutes: 0, leaves: false });
  slab(b, S.hi, 0, 1.01, f / 2 - 0.02, pw + 0.02, 0.08, f + 0.1);
  cornice(b, 0, 1.12, f / 2 - 0.02, pw + 0.02, f + 0.1, 0.05);
  pediment(b, 0, 1.17, f + 0.05, pw + 0.1, 0.3, f + 0.3);
  relief(b, 0, 1.2, f + 0.065, 0.9, 0.2, 9);
  // banners for the exhibitions hang between the columns
  for (const [u, c, to] of [[-0.52, '#b3322c', '#d8564a'], [0.52, '#2c4f86', '#4f78b4']]) {
    pane(b, c, u, 0.66, f - 0.04, 0.12, 0.46, to);
    pane(b, '#f4e6c4', u, 0.74, f - 0.036, 0.07, 0.14);
    for (const v of [0.56, 0.52]) pane(b, '#f4e6c4', u, v, f - 0.036, 0.08, 0.014);
  }
  // roofs of glass over the galleries
  for (const e of [-1, 1]) {
    const x = e * (half * 0.52);
    b.add(G.prism(0.34, 0.16, half * 0.62), '#93a9b6', { at: [x, h + 0.08, -d * 0.55], rot: [0, Math.PI / 2, 0], to: '#dcecf2' });
    for (let i = 0; i < 12; i++) b.add(G.box(0.01, 0.235, 0.008), '#f2f6f6', { at: [x + (i - 5.5) * half * 0.052, h + 0.163, -d * 0.55 + 0.09], rot: [-0.82, 0, 0], mat: 'fine' });
  }
  slab(b, S.mid, 0, h + 0.05, -0.42, 0.98, 0.26, 0.7, S.hi);
  smallDome(b, 0, h + 0.3, -0.42, 0.36, { drum: 0.55 });
  for (const e of [-1, 1]) {
    const x = e * (half - 0.32);
    ashlar(b, x, 0, -d / 2 + 0.04, 0.64, h + 0.12, d + 0.06);
    for (const u of [-0.27, -0.13, 0.13, 0.27]) slab(b, S.hi, x + u, 0.2, 0.085, 0.055, h - 0.2, 0.034);
    sash(b, x, 0.3, 0.07, 0.17, 0.6, { lit: e > 0, arch: true, bars: 2 });
    cornice(b, x, h + 0.06, -d / 2 + 0.04, 0.64, d + 0.06, 0.06);
    balusters(b, x - 0.3, x + 0.3, h + 0.12, 0.05, 0.1, 0.3);
    smallDome(b, x, h + 0.14, -0.3, 0.15, { drum: 1.1, ribs: 5 });
  }
}

/** St Martin-in-the-Fields: tower, clock stage, belfry and spire on a church roof. */
export function stMartin(b) {
  ashlar(b, 0, 0, 0, 0.5, 1.5, 0.5);
  cornice(b, 0, 1.5, 0, 0.5, 0.5, 0.05);
  for (const x of [-0.15, 0.15]) slab(b, S.hi, x, 1.56, 0.21, 0.05, 0.42, 0.05);
  ashlar(b, 0, 1.55, 0, 0.42, 0.45, 0.42);
  sash(b, 0, 1.62, 0.21, 0.15, 0.3, { arch: true });
  cornice(b, 0, 2.0, 0, 0.42, 0.42, 0.05);
  post(b, S.mid, 0, 2.05, 0, 0.17, 0.3, { n: 8, to: S.hi, mat: 'flat' });
  b.add(G.cyl(0.085, 0.085, 0.012, 14), '#24406e', { at: [0, 2.2, 0.165], rot: [Math.PI / 2, 0, 0], mat: 'fine' });
  pane(b, C.gold, 0.012, 2.215, 0.174, 0.012, 0.06);
  pane(b, C.gold, 0.02, 2.2, 0.174, 0.05, 0.012);
  slab(b, S.hi, 0, 2.35, 0, 0.36, 0.03, 0.36);
  b.add(frustum(0.02, 0.24, 0.95), S.mid, { at: [0, 2.38, 0], to: S.hi, mat: 'flat' });
  for (const k of [0.16, 0.36, 0.55]) b.add(G.cyl(0.018, 0.018, 0.01, 8), '#454b52', { at: [0, 2.38 + 0.95 * k, 0.118 * (1 - k) + 0.008], rot: [Math.PI / 2, 0, 0], mat: 'fine' });
  b.add(G.ico(0.03, 1), C.gold, { at: [0, 3.35, 0], mat: 'metal' });
  post(b, C.gold, 0, 3.36, 0, 0.007, 0.16, { n: 4, mat: 'metal' });
}
