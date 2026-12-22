/**
 * Trafalgar Square in its own frame: the column on x = 0, z = 0, ground on
 * y = 0. Nelson on his Corinthian column, with bronze reliefs and four lions
 * round the pedestal, the two fountains with their jets, the equestrian statues
 * on corner plinths and the north terrace with its steps and balustrade.
 * ./gallery.js stands behind it. Uses kit.js, ./forms.js, ./classic.js and
 * ./statues.js.
 */
import { G } from '../../kit.js';
import { shaft } from '../shared/shapes.js';
import { disc, pane, post, slab } from './forms.js';
import { PORTLAND as S, ashlar, balusters } from './classic.js';
import { figure, lion, plinth, rider } from './statues.js';

const GRANITE = ['#8f8d88', '#cbc7bd'];

function nelson(b) {
  for (const [w, y, h] of [[1.5, 0, 0.05], [1.36, 0.05, 0.05], [1.22, 0.1, 0.05]]) slab(b, GRANITE[0], 0, y, 0, w, h, w, GRANITE[1]);
  slab(b, GRANITE[0], 0, 0.15, 0, 0.62, 0.1, 0.62, GRANITE[1]);
  slab(b, GRANITE[0], 0, 0.25, 0, 0.5, 0.52, 0.5, GRANITE[1]);
  slab(b, GRANITE[1], 0, 0.77, 0, 0.6, 0.06, 0.6);
  // bronze reliefs cast from captured guns: a deck crowded with figures
  for (const a of [0, Math.PI / 2])
    b.sub({ rot: [0, a, 0] }, (p) => {
      pane(p, '#5a4a34', 0, 0.51, 0.254, 0.4, 0.36, '#8a7450');
      for (let i = 0; i < 9; i++) {
        const u = (i - 4) * 0.04,
          h = 0.13 + ((i * 7) % 4) * 0.018;
        slab(p, '#3f3526', u, 0.37, 0.26, 0.026, h, 0.016, '#a38a5e', 'fine');
        p.add(G.ico(0.016, 0), '#b39a6c', { at: [u, 0.38 + h, 0.264], mat: 'fine' });
      }
      p.add(G.plane(0.3, 0.012), '#3f3526', { at: [0, 0.62, 0.258], rot: [0, 0, 0.35], mat: 'fine' });
    });
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2,
      [x, z] = [Math.sin(a) * 0.74, Math.cos(a) * 0.74];
    b.sub({ at: [x, 0, z], rot: [0, a - Math.PI / 2, 0] }, (p) => {
      slab(p, GRANITE[0], 0, 0, 0, 0.7, 0.2, 0.34, GRANITE[1]);
      slab(p, GRANITE[1], 0, 0.2, 0, 0.74, 0.03, 0.38);
      lion(p, 0, 0.23, 0, 0.68, 0);
    });
  }
  // the column: base, fluted shaft, bronze capital, Nelson
  slab(b, GRANITE[1], 0, 0.83, 0, 0.36, 0.05, 0.36);
  post(b, GRANITE[0], 0, 0.88, 0, 0.17, 0.05, { n: 16, to: GRANITE[1] });
  const h = 2.9;
  b.add(shaft(0.135, 0.11, h, 14), '#a8a498', { at: [0, 0.93, 0], to: '#e4dfd2' });
  let y = 0.93 + h;
  b.add(G.cyl(0.2, 0.112, 0.2, 10, { base: true }), '#4e4636', { at: [0, y, 0], to: '#8a7d60', mat: 'flat' });
  for (const [r, v] of [[0.15, 0.06], [0.185, 0.13]]) for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * Math.PI;
    b.add(G.cone(0.03, 0.09, 4), '#665a42', { at: [Math.sin(a) * r, y + v, Math.cos(a) * r], to: '#ac9c78', mat: 'fine' });
  }
  y += 0.2;
  slab(b, GRANITE[1], 0, y, 0, 0.42, 0.045, 0.42);
  post(b, GRANITE[0], 0, y + 0.045, 0, 0.1, 0.1, { n: 12, to: GRANITE[1] });
  figure(b, 0, y + 0.145, 0, 0.6, ['#8f8a7c', '#d6d0c0'], { hat: true, stick: true });
}

function fountain(b, x, z) {
  b.sub({ at: [x, 0, z] }, (p) => {
    // a basin with four lobes, blue mosaic under the water
    for (const [r, h, c, to] of [[0.72, 0.1, S.lo, S.hi]]) post(p, c, 0, 0, 0, r, h, { n: 24, to });
    for (let i = 0; i < 4; i++) post(p, S.lo, Math.sin((i * Math.PI) / 2) * 0.46, 0, Math.cos((i * Math.PI) / 2) * 0.46, 0.38, 0.1, { n: 16, to: S.hi });
    p.add(disc(0.65, 24), '#5f8f9a', { at: [0, 0.104, 0], rot: [-Math.PI / 2, 0, 0], mat: 'fine' });
    for (let i = 0; i < 4; i++) p.add(disc(0.32, 16), '#6b9ba5', { at: [Math.sin((i * Math.PI) / 2) * 0.46, 0.105, Math.cos((i * Math.PI) / 2) * 0.46], rot: [-Math.PI / 2, 0, 0], mat: 'fine' });
    // rings spreading from the falling water
    for (const r of [0.2, 0.36, 0.52]) p.add(G.torus(r, 0.007, 3, 24), '#c9ecf0', { at: [0, 0.108, 0], rot: [Math.PI / 2, 0, 0], mat: 'fine' });
    p.add(G.lathe([[0.13, 0], [0.09, 0.06], [0.055, 0.18], [0.07, 0.28], [0.2, 0.33], [0.24, 0.38], [0.21, 0.37], [0.05, 0.36]], 14), S.mid, { at: [0, 0.1, 0], to: S.hi });
    p.add(G.lathe([[0.05, 0], [0.035, 0.1], [0.1, 0.15], [0.12, 0.18], [0.03, 0.17]], 12), S.mid, { at: [0, 0.46, 0], to: S.hi });
    // bronze dolphins and the jets
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2,
        [s, c] = [Math.sin(a), Math.cos(a)];
      p.add(G.tube([[s * 0.5, 0.11, c * 0.5], [s * 0.45, 0.24, c * 0.45], [s * 0.38, 0.2, c * 0.38]], 0.03, 4, 5), '#3f5a50', { to: '#7fa292' });
      p.add(G.tube([[s * 0.4, 0.24, c * 0.4], [s * 0.3, 0.46, c * 0.3], [s * 0.14, 0.4, c * 0.14]], 0.009, 6, 4), '#f2fbff', { mat: 'fine' });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      p.add(G.tube([[0, 0.64, 0], [Math.sin(a) * 0.08, 0.98, Math.cos(a) * 0.08], [Math.sin(a) * 0.2, 0.5, Math.cos(a) * 0.2]], 0.009, 7, 3), '#f4fcff', { mat: 'fine' });
      p.add(G.tube([[Math.sin(a) * 0.23, 0.47, Math.cos(a) * 0.23], [Math.sin(a) * 0.29, 0.38, Math.cos(a) * 0.29], [Math.sin(a) * 0.31, 0.12, Math.cos(a) * 0.31]], 0.011, 4, 3), '#dff4fa', { mat: 'fine' });
    }
    p.add(G.cone(0.028, 0.42, 6, { base: true }), '#ffffff', { at: [0, 0.62, 0], mat: 'fine' });
  });
}

/** The square's paving is ./street.js's; this is everything that stands on it. */
export function trafalgar(b, w) {
  nelson(b);
  for (const e of [-1, 1]) fountain(b, e * 1.36, -0.62);
  // the north terrace, with a flight of steps in the middle
  const z = -1.65;
  ashlar(b, 0, 0, z - 0.25, w, 0.2, 0.5, S.lo, S.mid);
  for (const e of [-1, 1]) balusters(b, e < 0 ? -w / 2 : 0.62, e < 0 ? -0.62 : w / 2, 0.2, z - 0.03, 0.13, 0.4);
  for (let i = 0; i < 5; i++) slab(b, S.mid, 0, 0, z + 0.2 - i * 0.05, 1.14, 0.04 * (i + 1), 0.05 + i * 0.05, S.hi);
  for (const e of [-1, 1]) {
    slab(b, S.mid, e * 0.62, 0, z + 0.1, 0.1, 0.26, 0.3, S.hi);
    const top = plinth(b, e * (w / 2 - 0.24), 0, 0.62, 0.5, 0.24, 0.46);
    rider(b, e * (w / 2 - 0.24), top, 0.62, 0.56, undefined, { turn: e < 0 ? 0.25 : Math.PI - 0.25, arm: e < 0 ? 0.2 : 0.7 });
  }
}
