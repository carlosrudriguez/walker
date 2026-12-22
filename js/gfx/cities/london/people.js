/**
 * Londoners in the drizzle, about 0.36 tall: coats, scarves, bags and mostly
 * umbrellas, whose ribbed canopies are the brightest things on a grey day. Also
 * the city's pigeons. Uses kit.js and ./forms.js.
 */
import { G } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { C, pane, slab } from './forms.js';

const COATS = ['#33425e', '#5a4a40', '#a8322e', '#3d5a48', '#c49a3c', '#4a4c54', '#7a3c58', '#2c5a78', '#d8cfc0'],
  BROLLY = ['#d8262c', '#1f2c4e', '#22262c', '#e8c23c', '#2f7a58', '#d8262c', '#e8e6e0', '#3f7fb8', '#7c3c7c'],
  SKIN = ['#f2c4a0', '#d89c74', '#9c6444', '#f6d0b0'],
  HAIR = ['#3a2a20', '#8a5a30', '#1f1d22', '#c89a50', '#b4b0a8'];

export function londoner(b, x, y, z, rand, { brolly = rand() < 0.72, turn = (rand() - 0.5) * 2.4 } = {}) {
  const any = (list) => list[Math.floor(rand() * list.length)],
    coat = any(COATS),
    s = 0.92 + rand() * 0.16,
    long = rand() < 0.5;
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: s }, (p) => {
    const legs = any(['#262c38', '#3a3430', '#4a5468']);
    for (const e of [-1, 1]) slab(p, legs, e * 0.02, 0, e * 0.014, 0.026, 0.14, 0.03);
    p.add(G.cyl(0.036, long ? 0.056 : 0.044, long ? 0.18 : 0.13, 7, { base: true }), coat, { at: [0, long ? 0.09 : 0.14, 0], scale: [1, 1, 0.76], to: mix(coat, '#ffffff', 0.25) });
    p.add(G.box(0.02, 0.11, 0.024), coat, { at: [-0.05, 0.2, 0.004], rot: [0, 0, -0.16] });
    p.add(G.cyl(0.024, 0.03, 0.022, 5), any(BROLLY), { at: [0, 0.272, 0], mat: 'fine' });
    p.add(G.sphere(0.027, 6, 4), any(SKIN), { at: [0, 0.308, 0.003] });
    p.add(G.dome(0.031, 6, 2), any(HAIR), { at: [0, 0.31, -0.003], rot: [-0.25, 0, 0] });
    if (rand() < 0.4) slab(p, any(['#8a5030', '#2c3038', '#c43c34']), -0.062, 0.1, 0.004, 0.02, 0.06, 0.05);
    if (!brolly) {
      p.add(G.box(0.02, 0.11, 0.024), coat, { at: [0.05, 0.2, 0.004], rot: [0, 0, 0.16] });
      return;
    }
    // one arm up; the canopy leans into the rain
    const c = any(BROLLY);
    p.add(G.box(0.02, 0.08, 0.022), coat, { at: [0.046, 0.24, 0.02], rot: [-0.7, 0, 0.1] });
    p.sub({ at: [0.03, 0.27, 0.03], rot: [0.12, rand() * 3, -0.12] }, (q) => {
      pane(q, '#2a2c30', 0, 0.07, 0, 0.006, 0.17);
      q.add(G.cone(0.135, 0.07, 8, { base: true }), c, { at: [0, 0.115, 0], to: mix(c, '#ffffff', 0.3), mat: 'flat' });
      q.add(G.cone(0.006, 0.03, 4, { base: true }), '#2a2c30', { at: [0, 0.18, 0], mat: 'fine' });
    });
  });
}

export function pigeon(b, x, y, z, rand) {
  const grey = ['#7c8794', '#9aa3ac', '#5e6872'][Math.floor(rand() * 3)];
  b.sub({ at: [x, y, z], rot: [0, rand() * 6, 0] }, (p) => {
    p.add(G.sphere(0.019, 6, 4), grey, { at: [0, 0.022, 0], scale: [1.6, 0.9, 0.9], to: '#c4cbd0', mat: 'fine' });
    p.add(G.ico(0.011, 0), '#4c6a66', { at: [0.028, 0.041, 0], mat: 'fine' });
    p.add(G.box(0.03, 0.005, 0.016), '#4a525a', { at: [-0.036, 0.02, 0], mat: 'fine' });
  });
}

/** Someone selling papers from a stand, under a big umbrella. */
export function newsStand(b, x, y, z, rand) {
  slab(b, '#2f5c3e', x, y, z, 0.42, 0.22, 0.2, '#4a7a58');
  slab(b, '#7a5a3c', x, y + 0.22, z, 0.46, 0.018, 0.24, '#a8825c');
  for (let i = 0; i < 5; i++) {
    slab(b, '#f2efe6', x + (i - 2) * 0.085, y + 0.238, z + 0.02, 0.07, 0.022 + (i % 2) * 0.014, 0.1, '#ffffff');
    pane(b, ['#b8322e', '#2c4a80', '#33363b'][i % 3], x + (i - 2) * 0.085, y + 0.12, z + 0.103, 0.06, 0.1);
    pane(b, '#f4f1e8', x + (i - 2) * 0.085, y + 0.12, z + 0.105, 0.046, 0.05);
  }
  londoner(b, x, y + 0.02, z - 0.16, rand, { brolly: false, turn: 0 });
  pane(b, C.iron, x + 0.16, y + 0.4, z - 0.1, 0.014, 0.6);
  b.add(G.cone(0.42, 0.16, 8, { base: true }), '#b8232a', { at: [x + 0.06, y + 0.62, z - 0.02], to: '#e8584c', mat: 'flat' });
}
