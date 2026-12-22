/**
 * Buckingham Palace across its park, in its own frame: base on y = 0, front on
 * z = 0. The east front with its pilasters, the balcony with its red drape, the
 * pediment and the two end pavilions; the forecourt railings with gilded gates,
 * sentries in their boxes, and the marble Victoria Memorial under a gilded
 * Victory. The Royal Standard moves, so ./skyline.js flies it.
 * Uses kit.js, ./forms.js, ./classic.js and ./statues.js.
 */
import { G } from '../../kit.js';
import { C, pane, post, slab } from './forms.js';
import { PORTLAND as S, ashlar, balusters, cornice, pediment, relief, sash } from './classic.js';
import { MARBLE, figure, victory } from './statues.js';

export function palace(b) {
  const w = 3.3,
    h = 0.98,
    d = 0.6;
  ashlar(b, 0, 0, -d / 2, w, h, d);
  // rustication on the ground floor
  slab(b, S.lo, 0, 0, -d / 2 + 0.01, w + 0.01, 0.27, d + 0.01, S.mid);
  for (let i = 1; i < 5; i++) pane(b, S.line, 0, i * 0.054, 0.012, w, 0.006);
  slab(b, S.hi, 0, 0.27, -d / 2 + 0.02, w + 0.03, 0.03, d + 0.03);
  const blocks = [[0, 0.72, 5, 0.08], [-1.4, 0.5, 3, 0.07], [1.4, 0.5, 3, 0.07], [-0.755, 0.79, 6, 0], [0.755, 0.79, 6, 0]];
  blocks.forEach(([x, bw, n, out], k) => {
    if (out) ashlar(b, x, 0, -d / 2 + out / 2, bw, h + 0.05, d + out);
    const dx = (bw - 0.03) / n;
    for (let i = 0; i < n; i++) {
      const u = x + (i - (n - 1) / 2) * dx,
        lit = (i * 3 + k * 2) % 7 < 3;
      sash(b, u, 0.07, out + 0.002, 0.058, 0.13, { lit: (i + k) % 5 === 0, pick: i });
      sash(b, u, 0.36, out, 0.062, 0.23, { lit, hat: out ? 'gable' : 'flat', pick: i + k });
      sash(b, u, 0.71, out, 0.058, 0.13, { lit: (i + k * 3) % 6 === 1, pick: i + 1 });
    }
    for (let i = 0; i <= n; i++) {
      const u = x + (i - n / 2) * dx;
      slab(b, S.hi, u, 0.3, out + 0.008, 0.028, h - 0.38, 0.026);
      slab(b, S.hi, u, h - 0.1, out + 0.012, 0.042, 0.03, 0.036, undefined, 'fine');
    }
    cornice(b, x, h - 0.04 + (out ? 0.05 : 0), -d / 2 + out / 2, bw, d + out, 0.05);
    if (k) balusters(b, x - bw / 2 + 0.02, x + bw / 2 - 0.02, h + (out ? 0.06 : 0.01), out - 0.03, 0.08, 0.26);
  });
  pediment(b, 0, h + 0.06, 0.11, 0.8, 0.18, 0.3);
  relief(b, 0, h + 0.075, 0.125, 0.5, 0.13, 7);
  for (const e of [-1, 1]) {
    pediment(b, e * 1.4, h + 0.06, 0.1, 0.54, 0.12, 0.2);
    slab(b, S.mid, e * 0.75, h, -0.35, 0.14, 0.2, 0.1, S.hi);
  }
  // the balcony, dressed for an appearance
  slab(b, S.hi, 0, 0.29, 0.15, 0.62, 0.03, 0.14);
  balusters(b, -0.3, 0.3, 0.32, 0.21, 0.06, 0.3);
  pane(b, '#a81f2a', 0, 0.335, 0.246, 0.46, 0.07, '#d43a40');
  pane(b, C.gold, 0, 0.305, 0.248, 0.46, 0.012);
  for (let i = 0; i < 5; i++) {
    const c = ['#7fa9c8', '#c23a3a', '#e8d9a0', '#2f3d5e', '#7fb08a'][i];
    slab(b, c, (i - 2) * 0.07, 0.32, 0.17, 0.03, 0.1, 0.03);
    b.add(G.ico(0.015, 0), '#edc6a4', { at: [(i - 2) * 0.07, 0.44, 0.17], mat: 'fine' });
  }
  slab(b, '#e8ebec', 0, h, -0.3, 0.02, 0.52, 0.02);
  slab(b, '#8f979c', 0, h - 0.02, -d / 2, w - 0.1, 0.05, d - 0.1);
}

/** Railings, gates, sentries and the Memorial before the palace. */
export function forecourt(b) {
  const z = 0.62;
  slab(b, '#b58f82', 0, 0, 0.32, 3.7, 0.012, 0.66, undefined, 'fine');
  for (let i = 0; i < 74; i++) {
    const x = (i - 36.5) * 0.05;
    if (Math.abs(x) < 0.2) continue;
    pane(b, '#1f2428', x, 0.09, z, 0.009, 0.18);
    b.add(G.cone(0.01, 0.03, 3, { base: true }), C.gold, { at: [x, 0.18, z], mat: 'fine' });
  }
  for (const y of [0.04, 0.15]) for (const e of [-1, 1]) pane(b, '#1f2428', e * 1.02, y, z + 0.002, 1.66, 0.01);
  for (const x of [-1.85, -1.0, -0.2, 0.2, 1.0, 1.85]) {
    slab(b, S.mid, x, 0, z, 0.09, 0.25, 0.09, S.hi);
    slab(b, S.hi, x, 0.25, z, 0.115, 0.022, 0.115);
    b.add(G.sphere(0.032, 7, 6), C.lamp, { at: [x, 0.31, z], mat: 'glow' });
  }
  // the gilded arms over the great gate
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) pane(b, '#1f2428', e * (0.03 + i * 0.03), 0.12, z, 0.007, 0.24);
  b.add(G.torus(0.05, 0.012, 4, 12), C.gold, { at: [0, 0.22, z + 0.01], mat: 'metal' });
  b.add(G.cone(0.03, 0.07, 5, { base: true }), C.gold, { at: [0, 0.27, z + 0.01], mat: 'metal' });
  for (const x of [-0.62, 0.62]) {
    slab(b, '#2c3138', x, 0, 0.22, 0.1, 0.2, 0.09, '#4a525c');
    b.add(G.prism(0.12, 0.05, 0.11), '#2c3138', { at: [x, 0.2, 0.22] });
    sentry(b, x + (x < 0 ? 0.1 : -0.1), 0, 0.3, 1);
  }
  // the Memorial: steps, basins, marble groups, the Queen, Victory
  b.sub({ at: [0, 0, 1.25] }, (p) => {
    p.add(G.cyl(0.7, 0.7, 0.012, 28, { base: true }), '#a65d52', {});
    for (const [r, y, h] of [[0.46, 0, 0.05], [0.38, 0.05, 0.04], [0.26, 0.09, 0.07]]) post(p, MARBLE[0], 0, y, 0, r, h, { n: 24, to: MARBLE[1] });
    slab(p, MARBLE[0], 0, 0.16, 0, 0.17, 0.44, 0.17, MARBLE[1]);
    slab(p, MARBLE[1], 0, 0.6, 0, 0.23, 0.03, 0.23);
    for (const [x, z2, t] of [[-0.17, 0.07, -0.5], [0.17, 0.07, 0.5], [0, 0.17, 0]]) figure(p, x, 0.16, z2, 0.3, MARBLE, { robe: true, turn: t, arm: 0.4 });
    victory(p, 0, 0.63, 0, 0.42);
    for (const e of [-1, 1]) figure(p, e * 0.36, 0.08, 0.2, 0.26, ['#41504a', '#86988c'], { robe: true, turn: e * 0.4, arm: 0.8 });
  });
}

/** A guardsman at attention: scarlet tunic, bearskin, rifle. */
function sentry(b, x, y, z, s) {
  slab(b, '#20242c', x, y, z, 0.04 * s, 0.085 * s, 0.03 * s);
  slab(b, '#b81d24', x, y + 0.085 * s, z, 0.055 * s, 0.09 * s, 0.036 * s, '#dc3a38');
  pane(b, '#f4efe4', x, y + 0.105 * s, z + 0.019 * s, 0.055 * s, 0.01 * s);
  b.add(G.ico(0.017 * s, 1), '#edc6a4', { at: [x, y + 0.19 * s, z] });
  b.add(G.sphere(0.024 * s, 7, 6), '#181a1e', { at: [x, y + 0.222 * s, z], scale: [1, 1.35, 1] });
  slab(b, '#3a2a20', x + 0.034 * s, y + 0.05 * s, z + 0.02 * s, 0.008 * s, 0.17 * s, 0.008 * s, undefined, 'fine');
}
