/**
 * Freedom Square: the ring road with its dashes, a wheel of red and white
 * flowers, the stepped granite base and the white column with gold rings that
 * lifts St George above the roofs. Six lamps stand round it. On y = 0, facing
 * +z, about 5.6 units tall. Uses kit.js, ./horsemen.js and ./shapes.js.
 */
import { THREE, G, mulberry } from '../../kit.js';
import { shaft } from '../shared/shapes.js';
import { stGeorge } from './horsemen.js';
import { cross, tuft } from './shapes.js';

export const TOP = 4.42; // where the horse stands
const GILT = ['#f0a01c', '#ffe88c'];
const SQUASH = 0.62; // the ring is an oval, so that it fits the street

export function square(b, night) {
  const rand = mulberry(26);
  const oval = (g, colour, y, o = {}) => b.add(g, colour, { at: [0, y, 0], scale: [1, 1, SQUASH], ...o });
  oval(G.cyl(1.42, 1.42, 0.014, 44, { base: true }), '#5c5668', 0.0);
  oval(G.cyl(1.46, 1.46, 0.008, 44, { base: true }), '#d8ccd4', 0.0);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    b.add(G.box(0.13, 0.004, 0.022), '#fff0d8', { at: [1.16 * Math.cos(a), 0.017, 1.16 * SQUASH * Math.sin(a)], rot: [0, -Math.atan2(Math.cos(a) * SQUASH, -Math.sin(a)), 0] });
  }
  // kerb, lawn and rings of flowers
  oval(G.cyl(0.93, 0.95, 0.06, 40, { base: true }), '#f0e4dc', 0);
  oval(G.cyl(0.89, 0.89, 0.075, 40, { base: true }), '#3f7a3c', 0, { to: '#6aa850' });
  for (const [r, n, tones] of [[0.82, 80, ['#f03a48', '#ff6070']], [0.72, 66, ['#fff4ea', '#ffe4e4']], [0.62, 54, ['#f03a48', '#e02a4c']]])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      b.add(tuft(0.024 + rand() * 0.01), tones[i % 2], { at: [r * Math.cos(a), 0.09 + rand() * 0.012, r * SQUASH * Math.sin(a)], rot: [0, rand() * 6, 0] });
    }
  for (const [w, y, h] of [[0.84, 0.05, 0.08], [0.7, 0.13, 0.08], [0.58, 0.21, 0.08]]) b.add(G.box(w, h, w * 0.86, { base: true }), '#b8a8b4', { at: [0, y, 0], to: '#efe2e4' });
  // granite pedestal with a cross on the front and gilded wreaths
  b.add(G.box(0.44, 0.52, 0.42, { base: true }), '#a45c58', { at: [0, 0.29, 0], to: '#dc948a' });
  for (const [y, w] of [[0.3, 0.52], [0.8, 0.52]]) b.add(G.box(w, 0.05, w * 0.95), '#f4e6e2', { at: [0, y, 0] });
  cross(b, 0, 0.42, 0.216, 0.26);
  b.add(G.torus(0.27, 0.035, 6, 24), GILT[0], { at: [0, 0.87, 0], rot: [Math.PI / 2, 0, 0], to: GILT[1], mat: 'paint' });

  b.add(shaft(0.17, 0.125, 2.98, 14), '#d4cce0', { at: [0, 0.88, 0], to: '#ffffff' });
  for (const [y, r] of [[1.7, 0.163], [2.55, 0.152], [3.35, 0.142]]) {
    b.add(G.cyl(r + 0.02, r + 0.02, 0.06, 18), GILT[0], { at: [0, y, 0], to: GILT[1], mat: 'paint' });
    for (const s of [-1, 1]) b.add(G.torus(r + 0.022, 0.01, 4, 18), '#ffe88c', { at: [0, y + s * 0.035, 0], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
  }
  // capital with leaves, abacus and the drum under the horse
  b.add(G.lathe([[0.13, 0], [0.15, 0.03], [0.14, 0.06], [0.2, 0.24], [0.25, 0.3]], 18), GILT[0], { at: [0, 3.84, 0], to: GILT[1], mat: 'paint' });
  for (let i = 0; i < 10; i++) b.add(G.cone(0.032, 0.16, 4), '#ffe88c', { at: [0.185 * Math.sin(i * 0.628), 4.0, 0.185 * Math.cos(i * 0.628)], rot: [0.3 * Math.cos(i * 0.628), 0, -0.3 * Math.sin(i * 0.628)], mat: 'paint' });
  b.add(G.box(0.5, 0.05, 0.44), '#fff4e8', { at: [0, 4.165, 0] });
  b.add(new THREE.CylinderGeometry(0.21, 0.23, 0.2, 18).scale(1.3, 1, 1), '#d8d0e0', { at: [0, 4.29, 0], to: '#ffffff' });
  b.add(G.box(0.74, 0.04, 0.34), GILT[0], { at: [0, 4.4, 0], to: GILT[1], mat: 'paint' });
  b.sub({ at: [0, TOP, 0], scale: 0.8 }, stGeorge);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2,
      [x, z] = [1.3 * Math.cos(a), 1.3 * SQUASH * Math.sin(a)];
    b.add(G.cyl(0.014, 0.024, 0.66, 6, { base: true }), '#2a2c3c', { at: [x, 0, z] });
    b.add(G.box(0.2, 0.014, 0.014), '#2a2c3c', { at: [x, 0.62, z] });
    for (const s of [-1, 1]) b.add(G.sphere(0.036, 8, 6), '#ffe6b0', { at: [x + s * 0.1, 0.66, z], mat: 'glow' });
    night.halo(x, 0.66, z + 0.05, 0.7, '#ffb050', 0.42);
    night.lamp(x, 0.7, z, 1.1, 0.9);
  }
  night.pool(0, 0.02, 0.1, 3.4, 1.9, '#ffa848', 0.4);
  // floodlights on the column and the rider
  for (const s of [-1, 1]) night.lamp(s * 0.5, 0.6, 0.9, 1.7, 1.3, '#fff0d8');
  night.lamp(0.1, 2.3, 1.2, 2.0, 1.1, '#fff0d8');
  for (const s of [-1, 1]) night.lamp(s * 0.6, 4.5, 1.0, 1.7, 1.3, '#ffe0a0');
  night.halo(0, 4.9, -0.3, 2.2, '#ffb040', 0.34);
}
