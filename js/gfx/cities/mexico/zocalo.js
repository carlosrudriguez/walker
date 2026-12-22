/**
 * The Zócalo, México City's great square: grey paving laid in a grid with worn
 * and lighter slabs, the octagonal base and tall pole of the monumental flag,
 * and the people who cross it, some with balloons or a cart. Uses kit.js,
 * ./parts.js and the figures of ./people.js.
 */
import { THREE, G } from '../../kit.js';
import { box } from '../shared/streets.js';
import { flat, slabOn } from './parts.js';
import { COATS, person } from './people.js';

const PLAZA = { x0: 8.2, x1: 15.5, z0: -3.75, z1: -0.7 };
export const POLE = [12.75, 5.25, -2.9]; // the foot in x and z, the height in y

export function zocalo(b, rand) {
  const { x0, x1, z0, z1 } = PLAZA,
    [w, d] = [x1 - x0, z1 - z0],
    [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  box(b, '#fff0d0', x, 0.004, z, w + 0.12, 0.022, d + 0.12);
  box(b, '#c4b088', x, 0.009, z, w, 0.024, d);
  const step = 0.366,
    across = Math.round(w / step),
    down = Math.round(d / 0.38);
  for (let i = 0; i < across; i++) for (let j = 0; j < down; j++) if (rand() < 0.55) flat(b, ['#d0bc94', '#b8a47e', '#dccaa2'][Math.floor(rand() * 3)], x0 + (i + 0.5) * step, 0.0225, z0 + ((j + 0.5) / down) * d, step - 0.012, d / down - 0.012);
  for (let i = 1; i < across; i += 2) flat(b, '#f0e0ba', x0 + i * step, 0.0245, z, 0.016, d);
  for (let j = 1; j < down; j += 2) flat(b, '#f0e0ba', x, 0.0245, z0 + (j / down) * d, w, 0.016);
  // the base of the flag: eight-sided steps with chains, then the pole
  const [px, h, pz] = POLE;
  [[0.44, 0.05], [0.35, 0.05], [0.26, 0.06], [0.14, 0.16]].reduce((y, [r, t]) => {
    b.add(G.cyl(r * 0.96, r, t, 8, { base: true }), '#a4968a', { at: [px, y, pz], rot: [0, Math.PI / 8, 0], to: '#efe2ce' });
    return y + t;
  }, 0.02);
  b.add(G.cyl(0.018, 0.042, h - 0.3, 8, { base: true }), '#d0ccc8', { at: [px, 0.3, pz], to: '#ffffff' });
  b.add(G.sphere(0.045, 9, 7), '#f0c040', { at: [px, h + 0.03, pz], mat: 'paint' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2,
      [u, v] = [px + 0.56 * Math.sin(a), pz + 0.5 * Math.cos(a)];
    b.add(G.cyl(0.013, 0.02, 0.12, 6, { base: true }), '#3a3f48', { at: [u, 0.02, v] });
    const n = ((i + 1) / 8) * Math.PI * 2,
      [u1, v1] = [px + 0.56 * Math.sin(n), pz + 0.5 * Math.cos(n)];
    b.add(G.tube([[u, 0.12, v], [(u + u1) / 2, 0.075, (v + v1) / 2], [u1, 0.12, v1]], 0.006, 3, 3), '#5a606a');
  }
  // people on their way across, a few in pairs
  for (let i = 0; i < 26; i++) {
    const u = x0 + 0.25 + rand() * (w - 1.6),
      v = z0 + 0.35 + rand() * (d - 0.5);
    if (Math.hypot(u - px, v - pz) < 0.7) continue;
    person(b, u, 0.02, v, rand, COATS);
    if (i % 5 === 0) person(b, u + 0.12, 0.02, v + 0.03, rand, COATS);
  }
  balloons(b, 10.15, -1.55, rand);
  cart(b, 13.55, -1.45);
}

// A balloon seller, all but hidden by the bunch.
function balloons(b, x, z, rand) {
  person(b, x, 0.02, z, rand, ['#fff4e4']);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      r = 0.03 + 0.012 * i,
      [u, v, w] = [x + 0.08 + r * Math.cos(a), 0.56 + 0.075 * Math.sin(i * 1.9) + 0.008 * i, z + r * 0.6 * Math.sin(a)];
    b.add(G.sphere(0.047, 7, 5), COATS[i % 7], { at: [u, v, w], scale: [1, 1.18, 1], mat: 'paint' });
    if (i % 2) b.add(G.tube([[x + 0.05, 0.2, z], [(u + x) / 2 + 0.03, 0.38, (w + z) / 2], [u, v - 0.05, w]], 0.0025, 3, 3), '#efe6d8');
  }
}

// A tricycle that sells tamales, with its steaming tin and a parasol.
function cart(b, x, z) {
  slabOn(b, '#f2c43c', x, 0.09, z, 0.3, 0.13, 0.17, '#ffe07a');
  for (const [u, r] of [[-0.09, 0.055], [0.09, 0.055], [0.29, 0.055]]) {
    b.add(G.torus(r, 0.009, 4, 12), '#2a2c32', { at: [x + u, 0.075, z + 0.09] });
    for (const t of [0, 1.05, 2.1]) b.add(G.box(r * 1.9, 0.005, 0.004), '#c8ccd0', { at: [x + u, 0.075, z + 0.09], rot: [0, 0, t] });
  }
  b.add(G.tube([[x + 0.13, 0.13, z], [x + 0.23, 0.15, z], [x + 0.29, 0.08, z]], 0.008, 4, 4), '#3a6ea0');
  box(b, '#2a2c32', x + 0.225, 0.2, z, 0.06, 0.018, 0.04);
  for (const u of [-0.07, 0.05]) b.add(G.cyl(0.05, 0.05, 0.11, 10, { base: true }), '#98a4ac', { at: [x + u, 0.22, z], to: '#f0f4f4', mat: 'paint' });
  b.add(G.cyl(0.006, 0.006, 0.42, 4, { base: true }), '#e8e4dc', { at: [x - 0.01, 0.2, z - 0.07] });
  for (let i = 0; i < 8; i++) b.add(new THREE.ConeGeometry(0.27, 0.12, 1, 1, true, (i * Math.PI) / 4, Math.PI / 4), i % 2 ? '#fff4e4' : '#d8362f', { at: [x - 0.01, 0.61, z - 0.05] });
}
