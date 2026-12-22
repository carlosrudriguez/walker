/**
 * Streets and squares between the landmarks: plane trees with dappled trunks,
 * orange trees, the white mosaic bench lamps of Passeig de Gràcia, black and
 * yellow taxis, scooters, the pond and lawn of Plaça de Gaudí, and a ring of
 * sardana dancers before the cathedral. All of it stands on y = 0.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { mix } from '../shared/shapes.js';
import { FRESH, bough, clump, flowers, loose } from '../shared/plants.js';
import { crowd, stroller } from './folk.js';
import { FINE, TAU, bar, flat, gem, pane } from './sculpt.js';

/** A plane tree about `s` units tall, its bark in patches of cream and grey. */
export function plane(b, x, z, s, rand, y = 0) {
  bough(b, [x, y, z], [x + 0.01, y + 0.42 * s, z], 0.042 * s, 0.03 * s, 7, ['#8c7c5c', '#d8cca4']);
  for (const [u, v, w] of [[-0.18, 0.66, 0.03], [0.18, 0.68, 0.03], [0.02, 0.76, -0.03]]) bough(b, [x + 0.01, y + 0.38 * s, z], [x + u * s, y + v * s, z + w * s], 0.024 * s, 0.01 * s, 5, ['#a09070', '#dcd0ac']);
  for (let i = 0; i < 5; i++) flat(b, G.plane(0.024 * s, 0.04 * s), i % 2 ? '#f0e8c8' : '#6c6048', [x + (rand() - 0.5) * 0.04 * s, y + (0.06 + i * 0.075) * s, z + 0.043 * s]);
  const spots = [[0, 0.82, 0, 0.24], [-0.2, 0.7, 0.04, 0.19], [0.21, 0.71, 0.03, 0.19], [0.03, 0.68, 0.15, 0.17]].map(([u, v, w, r]) => [x + u * s, y + v * s, z + w * s, r * s, 0.95]);
  for (const [u, v, w, r, tall] of spots) clump(b, u, v, w, r, FRESH, rand, tall);
  loose(b, spots, 44, 0.018 * s + 0.004, FRESH, rand);
}

export function orangeTree(b, x, z, s, rand) {
  b.add(G.cyl(0.11 * s, 0.085 * s, 0.13 * s, 9, { base: true }), '#b8623c', { at: [x, 0, z], to: '#e09468' });
  bough(b, [x, 0.12 * s, z], [x, 0.36 * s, z], 0.022 * s, 0.018 * s, 5);
  clump(b, x, 0.52 * s, z, 0.19 * s, [['#2f7a34', '#8cc850'], ['#2a7030', '#7cba48']], rand);
  for (let i = 0; i < 11; i++) {
    const a = -1.4 + rand() * 2.8,
      e = (rand() - 0.4) * 1.6;
    flat(b, gem(0.024 * s), i % 5 ? '#f48a1c' : '#fff8ec', [x + 0.185 * s * Math.sin(a) * Math.cos(e), (0.52 + 0.18 * Math.sin(e)) * s, z + 0.185 * s * Math.cos(a) * Math.cos(e)]);
  }
}

/** Falqués's lamp: an iron whip rising from a curved bench of white mosaic. */
export function benchLamp(b, x, z, rand, s = 1) {
  b.sub({ at: [x, 0, z], scale: s }, (p) => {
    clad(p, 'bcnTrencadis', G.lathe([[0.26, 0], [0.28, 0.05], [0.25, 0.09], [0.16, 0.1], [0.12, 0.2], [0.07, 0.3], [0.05, 0.34]], 14), '#e8e4d8', { scale: [1.25, 1, 0.7], to: '#ffffff' });
    for (let i = 0; i < 7; i++) flat(p, G.plane(0.034, 0.03), ['#2f6fc4', '#e9b83c', '#4c9a5a', '#c9452f'][i % 4], [-0.2 + i * 0.067, 0.05, 0.19 * Math.sqrt(1 - Math.pow((i - 3) / 5.6, 2)) + 0.004], undefined, [0, (i - 3) * 0.2, i]);
    const iron = '#23262e';
    p.add(G.tube([[0, 0.3, 0], [-0.05, 0.7, 0], [0.0, 1.05, 0], [0.16, 1.22, 0], [0.32, 1.15, 0], [0.34, 1.02, 0]], 0.0155, 18, 5), iron);
    flat(p, G.tube([[-0.04, 0.62, 0], [-0.2, 0.78, 0], [-0.15, 0.95, 0], [-0.03, 0.9, 0]], 0.009, 10, 4), iron, [0, 0, 0]);
    flat(p, G.tube([[0.0, 1.02, 0], [0.14, 0.96, 0], [0.18, 1.08, 0], [0.09, 1.12, 0]], 0.008, 9, 4), iron, [0, 0, 0]);
    flat(p, G.tube([[0.12, 1.2, 0], [0.18, 1.32, 0], [0.27, 1.3, 0], [0.24, 1.22, 0]], 0.007, 8, 4), iron, [0, 0, 0]);
    flat(p, G.cone(0.05, 0.06, 8), iron, [0.34, 1.0, 0]);
    flat(p, G.sphere(0.042, 8, 6), '#fff2c4', [0.34, 0.955, 0], '#fffdf0');
  });
  stroller(b, x - 0.16 * s, 0.03 * s, z + 0.17 * s, rand, { s: 0.23 });
}

/** A small car; `taxi` paints it in the city's black with yellow doors. */
export function car(b, x, z, { taxi = false, c = '#c8d0d4', turn = 0, y = 0, s = 1 } = {}) {
  const body = taxi ? '#22242a' : c;
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: s }, (p) => {
    const low = [[-0.25, 0.05], [0.25, 0.05], [0.25, 0.1], [0.22, 0.13], [0.12, 0.145], [-0.23, 0.145], [-0.25, 0.12]],
      high = [[-0.18, 0.14], [0.14, 0.14], [0.07, 0.225], [0.05, 0.232], [-0.12, 0.232], [-0.14, 0.225]];
    p.add(G.extrude(low, 0.22), body, { to: taxi ? '#3c4048' : mix(c, '#ffffff', 0.5), ...FINE });
    p.add(G.extrude(high, 0.19), body, FINE);
    for (const v of [-1, 1]) {
      bar(p, -0.03, 0.18, v * 0.0955, 0.21, 0.056, 0.004, '#38506a', '#a8c8dc');
      bar(p, -0.02, 0.18, v * 0.097, 0.012, 0.09, 0.004, body);
      if (taxi) bar(p, -0.02, 0.1, v * 0.1115, 0.24, 0.085, 0.004, '#f8c81c');
      for (const u of [-0.15, 0.15]) flat(p, G.cyl(0.044, 0.044, 0.03, 9), '#1c1e22', [u, 0.044, v * 0.1], undefined, [Math.PI / 2, 0, 0]);
    }
    for (const u of [-1, 1]) {
      flat(p, G.plane(0.16, u > 0 ? 0.095 : 0.08).rotateX(u > 0 ? -0.69 : -0.43).rotateY((u * Math.PI) / 2), '#38506a', [u > 0 ? 0.109 : -0.164, 0.186, 0], '#a8c8dc');
      for (const v of [-0.075, 0.075]) bar(p, u * 0.25, 0.1, v, 0.006, 0.024, 0.035, u > 0 ? '#fff4c8' : '#e0402f');
    }
    if (taxi) bar(p, -0.02, 0.242, 0, 0.05, 0.022, 0.07, '#7cd86c');
    flat(p, G.plane(0.56, 0.3).rotateX(-Math.PI / 2), '#6c6864', [0, 0.004, 0]);
  });
}

/** Lawn, pond and trees before the Nativity façade, `w` wide with its middle at x, z. */
export function placaDeGaudi(b, x, z, w, rand) {
  const oval = (r, d) => new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(r, 1, d);
  flat(b, oval(w / 2 + 0.06, 0.46), '#fff4dc', [x, 0.012, z]);
  flat(b, oval(w / 2, 0.42), '#79b63c', [x, 0.016, z]);
  flat(b, oval(w * 0.37 + 0.045, 0.235), '#fff4dc', [x, 0.02, z + 0.04]);
  flat(b, oval(w * 0.37, 0.2), '#2c9cc8', [x, 0.024, z + 0.04]);
  // the towers glimmer in the water
  for (let i = 0; i < 26; i++) flat(b, G.plane(0.1 + rand() * 0.2, 0.012).rotateX(-Math.PI / 2), ['#f4e0b4', '#bfeaf4', '#ffffff', '#7ccce4'][i % 4], [x + (rand() - 0.5) * w * 0.56, 0.027, z + 0.04 + (rand() - 0.5) * 0.22]);
  for (const s of [-1, 1]) {
    plane(b, x + s * w * 0.44, z - 0.1, 0.92, rand);
    flowers(b, x + s * w * 0.3, 0.015, z - 0.24, 0.5, 0.1, rand);
    for (const u of [0.07, 0.17]) b.add(G.ico(0.03, 1), '#ffffff', { at: [x + s * u * w, 0.05, z + 0.05], scale: [1.4, 0.8, 1], ...FINE }); // ducks
  }
  crowd(b, 11, [x - w * 0.46, x + w * 0.46], [z + 0.33, z + 0.5], rand, { s: 0.24 });
}

/** The sardana: a ring of dancers with joined hands raised. */
export function sardana(b, x, z, n, r, rand) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      c = ((i + 1) / n) * TAU,
      at = (q, k) => [x + k * Math.sin(q), z + k * 0.75 * Math.cos(q)];
    const [u, v] = at(a, r),
      [p, q] = at(c, r),
      m = at((a + c) / 2, r);
    stroller(b, u, 0, v, rand, { s: 0.23, turn: a + Math.PI, coats: ['#d0202c', '#ffffff', '#f4c42c', '#ffffff'], hat: false });
    flat(b, G.tube([[u, 0.165, v], [m[0], 0.235, m[1]], [p, 0.165, q]], 0.007, 4, 3), '#ecc09c', [0, 0, 0]);
  }
}

/** A drinking fountain, the Font de Canaletes, with its four lamps. */
export function canaletes(b, x, z) {
  const iron = '#33443e';
  b.add(G.lathe([[0.12, 0], [0.1, 0.05], [0.055, 0.09], [0.06, 0.26], [0.1, 0.31], [0.04, 0.36], [0.024, 0.6], [0.04, 0.64], [0, 0.7]], 9), iron, { at: [x, 0, z], to: '#7c9488' });
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.6;
    flat(b, G.tube([[x, 0.56, z], [x + 0.09 * Math.sin(a), 0.6, z + 0.09 * Math.cos(a)]], 0.008, 2, 3), iron, [0, 0, 0]);
    flat(b, G.ico(0.036, 1), '#fff4cc', [x + 0.1 * Math.sin(a), 0.64, z + 0.1 * Math.cos(a)]);
  }
  pane(b, x, 0.2, z + 0.063, 0.05, 0.07, '#f4c42c');
  for (const u of [-0.012, 0.012]) pane(b, x + u, 0.2, z + 0.065, 0.01, 0.07, '#d0202c');
}
