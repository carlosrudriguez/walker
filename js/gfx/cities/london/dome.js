/**
 * The dome of St Paul's in its own frame: axis on x = 0, z = 0, springing from
 * y = 0. A drum ringed by thirty-two columns, every fourth bay a niche, then the
 * Stone Gallery, the attic with its square windows, the ribbed lead dome, the
 * Golden Gallery, and the lantern under its gilded ball and cross.
 * Uses kit.js, ./forms.js and ./classic.js.
 */
import { G } from '../../kit.js';
import { C, coat, pane, post, roundHead, slab } from './forms.js';
import { PORTLAND as S, column, urn } from './classic.js';

const round = (b, n, fn) => {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    if (Math.cos(a) > -0.12) fn(Math.sin(a), Math.cos(a), a, i);
  }
};

export function dome(b) {
  coat(b, 'portland', G.cyl(0.94, 0.98, 0.32, 32, { base: true }), S.mid, { to: S.hi });
  post(b, S.hi, 0, 0.32, 0, 0.99, 0.05, { n: 32 });
  // the peristyle
  const y = 0.37,
    h = 0.66;
  post(b, '#8b8579', 0, y, 0, 0.72, h, { n: 32, to: '#aaa497' });
  round(b, 32, (s, c, a, i) => {
    column(b, s * 0.89, y, c * 0.89, 0.031, h, { flutes: 0, leaves: false });
    const m = a + Math.PI / 32,
      [u, v] = [Math.sin(m), Math.cos(m)];
    if (i % 4 === 1)
      b.sub({ at: [u * 0.87, 0, v * 0.87], rot: [0, m, 0] }, (p) => {
        slab(p, S.mid, 0, y, -0.03, 0.13, h, 0.09, S.hi);
        p.add(roundHead(0.072, 0.36, 4), S.shade, { at: [0, y + 0.12, 0.018], to: S.line, mat: 'fine' });
      });
    else
      b.sub({ at: [u * 0.724, 0, v * 0.724], rot: [0, m, 0] }, (p) => {
        p.add(roundHead(0.085, 0.44, 4), i % 3 ? '#3a4450' : '#f4b45c', { at: [0, y + 0.1, 0.006], to: i % 3 ? '#8795a2' : '#ffe8b0', mat: i % 3 ? 'fine' : 'glow' });
      });
  });
  const g = y + h;
  post(b, S.hi, 0, g, 0, 0.94, 0.08, { n: 32 });
  post(b, S.mid, 0, g + 0.08, 0, 0.98, 0.04, { n: 32, to: S.hi });
  // the Stone Gallery
  post(b, S.hi, 0, g + 0.12, 0, 0.93, 0.025, { n: 32 });
  round(b, 64, (s, c) => post(b, S.hi, s * 0.915, g + 0.14, c * 0.915, 0.011, 0.08, { n: 4, mat: 'fine' }));
  b.add(G.torus(0.915, 0.018, 4, 36), S.hi, { at: [0, g + 0.23, 0], rot: [Math.PI / 2, 0, 0] });
  // the attic
  post(b, S.mid, 0, g + 0.12, 0, 0.77, 0.3, { n: 32, to: S.hi, top: 0.75 });
  round(b, 32, (s, c, a, i) =>
    b.sub({ at: [s * 0.765, 0, c * 0.765], rot: [0, a, 0] }, (p) => {
      if (i % 2) slab(p, S.hi, 0, g + 0.14, 0, 0.05, 0.26, 0.03);
      else {
        pane(p, S.hi, 0, g + 0.3, 0.006, 0.1, 0.13);
        pane(p, '#3a4450', 0, g + 0.3, 0.01, 0.07, 0.1, '#8795a2');
      }
    })
  );
  post(b, S.hi, 0, g + 0.42, 0, 0.81, 0.045, { n: 32 });
  // the lead dome
  const v = g + 0.465,
    R = 0.755,
    H = 0.86,
    at = (k) => [R * Math.cos((k * Math.PI) / 2) ** 0.94, H * Math.sin((k * Math.PI) / 2)];
  const curve = Array.from({ length: 13 }, (_, i) => at((i / 12) * 0.87));
  b.add(G.lathe(curve, 40), '#7d8c9b', { at: [0, v, 0], to: '#c4d0d8' });
  round(b, 32, (s, c) => b.add(G.tube(curve.filter((_, i) => i % 2 === 0).map(([r, u]) => [s * r * 1.004, v + u, c * r * 1.004]), 0.0115, 7, 4), '#93a1ae', { to: '#dbe3e8', mat: 'fine' }));
  for (const k of [0.3, 0.48, 0.63]) round(b, 8, (s, c, a) => {
    const [r, u] = at(k);
    b.add(G.sphere(0.022, 6, 4), '#4a5664', { at: [s * r, v + u, c * r], mat: 'fine' });
  });
  // the Golden Gallery and the lantern
  const [r1, h1] = at(0.87),
    t = v + h1;
  post(b, S.hi, 0, t - 0.02, 0, r1 + 0.09, 0.045, { n: 16 });
  b.add(G.torus(r1 + 0.075, 0.009, 4, 18), C.gold, { at: [0, t + 0.1, 0], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  round(b, 20, (s, c) => post(b, C.gold, s * (r1 + 0.075), t + 0.02, c * (r1 + 0.075), 0.005, 0.085, { n: 4, mat: 'fine' }));
  post(b, S.mid, 0, t + 0.02, 0, 0.125, 0.42, { n: 8, to: S.hi });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    for (const e of [-0.2, 0.2]) if (Math.cos(a) > 0) post(b, S.hi, Math.sin(a + e) * 0.165, t + 0.02, Math.cos(a + e) * 0.165, 0.016, 0.4, { n: 6 });
  }
  b.add(roundHead(0.09, 0.32, 4), '#ffbe60', { at: [0, t + 0.06, 0.13], to: '#ffeeb8', mat: 'glow' });
  post(b, S.hi, 0, t + 0.44, 0, 0.2, 0.04, { n: 12 });
  for (const a of [-1.2, -0.4, 0.4, 1.2]) urn(b, Math.sin(a) * 0.165, t + 0.47, Math.cos(a) * 0.165, 0.4);
  post(b, S.mid, 0, t + 0.48, 0, 0.1, 0.13, { n: 8, to: S.hi });
  b.add(G.dome(0.115, 12, 6), '#8b98a4', { at: [0, t + 0.61, 0], to: '#c8d2d8' });
  b.add(G.sphere(0.062, 12, 9), '#eec254', { at: [0, t + 0.78, 0], mat: 'metal' });
  slab(b, '#eec254', 0, t + 0.83, 0, 0.018, 0.2, 0.018, undefined, 'metal');
  slab(b, '#eec254', 0, t + 0.94, 0, 0.12, 0.018, 0.018, undefined, 'metal');
}
