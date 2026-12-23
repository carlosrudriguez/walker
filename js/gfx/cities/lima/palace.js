/**
 * The Archbishop's Palace beside the Cathedral: a painted stone front with a
 * raised portal, a crest and finials along the roof, and the two great balconies
 * of carved cedar with lamplight behind their lattices. Stands on y = 0 with its
 * front on z = 0, centred on x. Uses kit.js, ./forms.js and ./prints.js.
 */
import { G } from '../../kit.js';
import { halo, plaster, pool } from './forms.js';
import { print } from './prints.js';

export function palace(b) {
  const x0 = -1.375,
    x1 = 1.375,
    zf = 0;
  const w = x1 - x0, cx = (x0 + x1) / 2, h = 1.833, d = 2.3;
  const cream = '#f6ecd0', creamLo = '#d9cba6';
  const wood = '#3f2417';
  b.add(G.box(w + 0.08, 0.08, d + 0.08, { base: true }), '#c9bda2', { at: [cx, 0, zf - d / 2] });
  plaster(b, G.box(w, h + 0.02, d, { base: true }), '#f3b62a', { at: [cx, 0, zf - d / 2], to: '#c78c20' });
  print(b, 'palace', cx, 0.02, zf + 0.006, w, h);
  // raised stone portal
  b.add(G.box(0.66, h + 0.02, 0.07, { base: true }), '#d8c8a0', { at: [cx, 0, zf + 0.035] });
  print(b, 'palace', cx, 0.02, zf + 0.073, 0.6546, h, { crop: [256 / 672, 416 / 672] });
  for (const s of [-1, 1]) {
    b.add(G.box(0.1, 0.16, 0.1, { base: true }), '#e2d2aa', { at: [cx + s * 0.26, 0.02, zf + 0.12] });
    b.add(G.cyl(0.03, 0.036, 0.76, 8, { base: true }), '#efe2bf', { at: [cx + s * 0.26, 0.18, zf + 0.12], to: '#d8c8a0' });
    b.add(G.cyl(0.026, 0.03, 0.6, 8, { base: true }), '#e9dab6', { at: [cx + s * 0.26, 1.1, zf + 0.12] });
  }
  b.add(G.box(0.74, 0.06, 0.16, { base: true }), cream, { at: [cx, 0.96, zf + 0.09] });
  b.add(G.box(0.74, 0.05, 0.16, { base: true }), cream, { at: [cx, 1.72, zf + 0.09] });
  halo(b, cx, 1.36, zf + 0.12, 0.3, '#ffd27a', 0.28);

  // cornice, balustrade, finials, central crest
  b.add(G.box(w + 0.14, 0.07, d + 0.14, { base: true }), cream, { at: [cx, h + 0.02, zf - d / 2] });
  b.add(G.box(w + 0.04, 0.14, 0.04, { base: true }), creamLo, { at: [cx, h + 0.09, zf - 0.0] });
  b.add(G.box(w + 0.06, 0.025, 0.07, { base: true }), cream, { at: [cx, h + 0.23, zf - 0.0] });
  for (const s of [-1, 1]) b.add(G.box(0.04, 0.14, d, { base: true }), creamLo, { at: [cx + s * (w / 2), h + 0.09, zf - d / 2] });
  for (let i = 0; i <= 6; i++) {
    const x = x0 + (i * w) / 6;
    if (i === 3) continue;
    b.add(G.box(0.08, 0.24, 0.08, { base: true }), cream, { at: [x, h + 0.09, zf] });
    b.add(G.pyramid(0.09, 0.14), cream, { at: [x, h + 0.33, zf] });
    b.add(G.sphere(0.03, 6, 5), cream, { at: [x, h + 0.49, zf] });
  }
  const crest = [[-0.42, 0], [0.42, 0], [0.42, 0.12], [0.3, 0.16]];
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * Math.PI;
    crest.push([Math.cos(a) * 0.26, 0.2 + Math.sin(a) * 0.3]);
  }
  crest.push([-0.3, 0.16], [-0.42, 0.12]);
  plaster(b, G.extrude(crest, 0.1), '#e2d2aa', { at: [cx, h + 0.09, zf + 0.03], to: '#c9b790' });
  b.add(G.cyl(0.08, 0.08, 0.02, 12), '#ffd27a', { at: [cx, h + 0.31, zf + 0.085], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  b.add(G.torus(0.09, 0.02, 4, 12), cream, { at: [cx, h + 0.31, zf + 0.085] });
  // roof with a glazed patio
  b.add(G.box(w - 0.1, 0.03, d - 0.1, { base: true }), '#9a7f70', { at: [cx, h + 0.09, zf - d / 2] });
  b.add(G.box(1.2, 0.07, 0.9, { base: true }), cream, { at: [cx, h + 0.12, zf - 1.25] });
  b.add(G.pyramid(1.1, 0.22, 0.8), '#7c98a4', { at: [cx, h + 0.19, zf - 1.25], to: '#c4d8dc' });
  b.add(G.box(0.3, 0.16, 0.3, { base: true }), '#f3b62a', { at: [x0 + 0.4, h + 0.12, zf - 1.9] });
  b.add(G.pyramid(0.36, 0.12), '#a3604a', { at: [x0 + 0.4, h + 0.28, zf - 1.9] });

  // the carved wooden balconies
  const bw = 0.9, bh = 0.52, bd = 0.26;
  for (const s of [-1, 1]) {
    const bx = cx + s * 0.84, by = 1.1;
    b.add(G.box(bw + 0.05, 0.05, bd + 0.03, { base: true }), wood, { at: [bx, by - 0.05, zf + bd / 2] });
    for (let i = 0; i < 5; i++) {
      b.add(G.extrude([[0, 0], [0, 0.15], [0.2, 0.15]], 0.045), '#5a3521', { at: [bx - 0.4 + i * 0.2, by - 0.2, zf], rot: [0, -Math.PI / 2, 0] });
    }
    print(b, 'balcony', bx, by, zf + bd, bw, bh);
    print(b, 'balconySide', bx - bw / 2, by, zf + bd / 2, bd, bh, { turn: -Math.PI / 2 });
    print(b, 'balconySide', bx + bw / 2, by, zf + bd / 2, bd, bh, { turn: Math.PI / 2 });
    b.add(G.box(bw + 0.1, 0.035, bd + 0.07, { base: true }), '#5a3521', { at: [bx, by + bh, zf + bd / 2], rot: [0.1, 0, 0] });
    b.add(G.box(bw + 0.04, 0.03, 0.03, { base: true }), '#7b4b2d', { at: [bx, by + bh + 0.03, zf + 0.03] });
    halo(b, bx, by + 0.3, zf + bd + 0.05, 0.62, '#ffb052', 0.26);
    pool(b, bx, 0.012, zf + 0.5, 0.8, '#ffb052', 0.22, 0.5);
  }
}
