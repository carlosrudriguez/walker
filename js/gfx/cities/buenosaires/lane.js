/**
 * The lane of Caminito: strings of paper flags, the blue lamp with its curled
 * arms, painters' easels, tubs of geraniums and a mural; and the couple who
 * dance the tango in the middle, a model of its own because they turn. Uses
 * kit.js, ./caminito.js for the paints, ./madero.js for the parasols.
 */
import { THREE, Bake, G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { PAINT as P } from './caminito.js';
import { parasol } from './madero.js';
import { bud, rod } from './rods.js';

const flagGeometry = () => new THREE.ShapeGeometry(new THREE.Shape([[-0.042, 0], [0, -0.1], [0.042, 0]].map(([x, y]) => new THREE.Vector2(x, y))));

/** Paper flags on a cord that hangs `sag` deep between two points. */
function bunting(b, from, to, sag, n) {
  const at = (k) => from.map((v, i) => v + (to[i] - v) * k - (i === 1 ? Math.sin(k * Math.PI) * sag : 0));
  b.add(G.tube(Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.005, 16, 4), '#4a4038');
  const cols = [P.yellow, P.red, P.sky, P.green, P.cream, P.orange, P.rose];
  for (let i = 1; i < n; i++) {
    const [x, y, z] = at(i / n);
    b.add(flagGeometry(), cols[i % cols.length], { at: [x, y - 0.004, z] });
  }
}

// The lamp posts of La Boca: one lantern on top, two on curled arms.
function bocaLamp(b, x, z, c = '#2c6cb0') {
  const light = mix(c, '#ffffff', 0.35);
  b.sub({ at: [x, 0, z] }, (p) => {
    p.add(G.lathe([[0.075, 0], [0.07, 0.06], [0.035, 0.1], [0.045, 0.16], [0.024, 0.22], [0.018, 1.2], [0.03, 1.22], [0.012, 1.26]], 9), c, { to: light });
    const lantern = (u, y, s) => {
      p.add(G.cyl(0.05 * s, 0.032 * s, 0.11 * s, 6), '#ffeab8', { at: [u, y, 0] });
      for (let i = 0; i < 6; i++) p.add(G.box(0.007, 0.115 * s, 0.007), c, { at: [u + 0.042 * s * Math.cos(i * 1.047), y, 0.042 * s * Math.sin(i * 1.047)] });
      p.add(G.cone(0.066 * s, 0.06 * s, 6), c, { at: [u, y + 0.085 * s, 0], to: light });
      p.add(G.sphere(0.012, 5, 4), '#f0c860', { at: [u, y + 0.125 * s, 0] });
    };
    lantern(0, 1.32, 1.1);
    for (const e of [-1, 1]) {
      p.add(G.tube([[0, 0.92, 0], [e * 0.1, 1.08, 0], [e * 0.2, 1.17, 0], [e * 0.27, 1.12, 0], [e * 0.25, 1.05, 0]], 0.012, 12, 5), c, { to: light });
      p.add(G.torus(0.045, 0.008, 4, 10, 4.8), light, { at: [e * 0.1, 0.99, 0], rot: [0, e > 0 ? 0 : Math.PI, 1] });
      lantern(e * 0.25, 0.96, 0.95);
    }
  });
}

function easel(b, x, z, turn, scene) {
  b.sub({ at: [x, 0, z], rot: [0, turn, 0] }, (p) => {
    for (const e of [-1, 1]) rod(p, [e * 0.1, 0, 0.05], [e * 0.02, 0.5, 0], 0.008, 0.008, '#8c6440', 'matte', 4);
    rod(p, [0, 0, -0.12], [0, 0.46, 0], 0.008, 0.008, '#8c6440', 'matte', 4);
    box(p, '#fff8e8', 0, 0.31, 0.035, 0.26, 0.22, 0.016);
    // a little painting: sky, ground and houses or dancers
    p.add(pane(0.22, 0.18), P.sky, { at: [0, 0.31, 0.045], to: '#e8f4fc' });
    p.add(pane(0.22, 0.05), P.orange, { at: [0, 0.245, 0.047] });
    if (scene) for (let i = 0; i < 4; i++) p.add(pane(0.05, 0.07 + (i % 2) * 0.03), [P.red, P.yellow, P.green, P.blue][i], { at: [-0.08 + i * 0.053, 0.29, 0.048] });
    else {
      p.add(pane(0.028, 0.11), '#22262e', { at: [-0.02, 0.3, 0.048] });
      p.add(pane(0.045, 0.1), P.red, { at: [0.02, 0.29, 0.049], rot: [0, 0, 0.25] });
    }
  });
}

function tub(b, x, z, rand) {
  b.add(G.cyl(0.085, 0.066, 0.12, 9, { base: true }), '#a84c34', { at: [x, 0, z], to: '#e08c64' });
  b.add(G.torus(0.084, 0.01, 4, 12), '#e08c64', { at: [x, 0.115, z], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 0.03 + rand() * 0.05;
    b.add(bud(0.045), '#348a40', { at: [x + r * Math.cos(a), 0.16 + rand() * 0.06, z + r * Math.sin(a)], rot: [a, a, 0], to: '#84c454' });
    b.add(bud(0.024), i % 3 ? '#f4384c' : '#ff8cac', { at: [x + r * 1.2 * Math.cos(a + 1), 0.21 + rand() * 0.05, z + 0.02 + r * Math.sin(a + 1)] });
  }
}

/** Furnishes the lane before a row of houses `w` long whose fronts are on z = 0. */
export function lane(b, w, rand) {
  bunting(b, [-0.15, 1.62, 0.1], [1.72, 1.36, 0.78], 0.2, 15);
  bunting(b, [1.72, 1.36, 0.78], [3.5, 1.72, 0.1], 0.24, 15);
  bunting(b, [3.5, 1.66, 0.1], [w + 0.1, 1.5, 0.5], 0.18, 14);
  bocaLamp(b, 1.72, 0.76);
  bocaLamp(b, w + 0.12, 0.5, '#24845c');
  for (const [x, z, c, c2] of [[0.42, 0.62, P.red, P.cream], [3.25, 0.62, P.blue, P.yellow], [4.12, 0.42, P.green, P.cream]]) parasol(b, x, z, c, c2, 1.05);
  easel(b, 1.18, 0.44, 0.3, true);
  easel(b, 2.12, 0.4, -0.2, false);
  easel(b, 4.72, 0.55, 0.2, true);
  for (const [x, z] of [[0.04, 0.2], [1.04, 0.16], [2.36, 0.22], [3.42, 0.2], [4.6, 0.12]]) tub(b, x, z, rand);
}

/** The dancers: he in a dark suit and hat, she in red, one leg swept back. */
export function tango() {
  const b = new Bake(),
    skin = '#eebc94',
    suit = '#22262e';
  b.add(G.cyl(0.62 / 2, 0.62 / 2, 0.016, 26, { base: true }), '#a86c44', { to: '#d8a070' });
  b.add(G.torus(0.3, 0.01, 4, 26), '#e8c060', { at: [0, 0.018, 0], rot: [Math.PI / 2, 0, 0] });
  // him
  rod(b, [-0.09, 0.02, 0.03], [-0.07, 0.24, 0.01], 0.022, 0.03, suit);
  rod(b, [-0.05, 0.02, -0.05], [-0.06, 0.24, -0.01], 0.022, 0.03, suit);
  b.add(G.lathe([[0.042, 0.22], [0.04, 0.29], [0.055, 0.38], [0.04, 0.425], [0.014, 0.435]], 9), suit, { at: [-0.06, 0, 0], scale: [1, 1, 1], to: '#4c5464' });
  b.add(G.box(0.012, 0.09, 0.03), '#fffaf0', { at: [-0.012, 0.37, 0] });
  b.add(G.sphere(0.038, 10, 8), skin, { at: [-0.052, 0.478, 0] });
  b.add(G.cyl(0.066, 0.066, 0.009, 14), '#181a20', { at: [-0.052, 0.502, 0], rot: [0, 0, -0.12] });
  b.add(G.cyl(0.034, 0.04, 0.042, 10), '#181a20', { at: [-0.054, 0.526, 0], rot: [0, 0, -0.12], to: '#3c4050' });
  b.add(G.cyl(0.0405, 0.0405, 0.012, 10), '#c03038', { at: [-0.053, 0.512, 0], rot: [0, 0, -0.12] });
  // her: fitted dress, flared and split, hair in a bun with a flower
  b.add(G.lathe([[0.085, 0.1], [0.06, 0.19], [0.032, 0.27], [0.03, 0.31], [0.042, 0.37], [0.03, 0.41], [0.012, 0.425]], 10), '#c41c30', { at: [0.055, 0, 0], to: '#ff5c60' });
  rod(b, [0.05, 0.02, 0.01], [0.05, 0.14, 0], 0.012, 0.018, skin);
  rod(b, [0.075, 0.16, -0.01], [0.19, 0.09, -0.02], 0.018, 0.013, skin);
  rod(b, [0.19, 0.09, -0.02], [0.25, 0.14, -0.02], 0.013, 0.009, skin);
  b.add(G.cone(0.014, 0.035, 5), '#c41c30', { at: [0.258, 0.15, -0.02], rot: [0, 0, 0.8] });
  b.add(G.sphere(0.034, 10, 8), skin, { at: [0.05, 0.462, 0] });
  b.add(G.sphere(0.035, 9, 7), '#2c1814', { at: [0.062, 0.47, 0], scale: [0.9, 0.95, 1.05] });
  b.add(G.sphere(0.02, 7, 5), '#2c1814', { at: [0.098, 0.462, 0] });
  b.add(bud(0.013), '#ff7c94', { at: [0.075, 0.485, 0.032] });
  // arms: joined to one side, his hand on her back
  rod(b, [-0.05, 0.4, 0.05], [-0.01, 0.39, 0.15], 0.017, 0.013, suit);
  rod(b, [0.05, 0.39, 0.035], [-0.01, 0.4, 0.15], 0.012, 0.01, skin);
  b.add(G.sphere(0.014, 6, 5), skin, { at: [-0.01, 0.4, 0.155] });
  rod(b, [-0.05, 0.4, -0.05], [0.075, 0.34, -0.045], 0.017, 0.012, suit);
  rod(b, [0.05, 0.39, -0.035], [-0.04, 0.42, -0.06], 0.012, 0.01, skin);
  return b.build();
}
