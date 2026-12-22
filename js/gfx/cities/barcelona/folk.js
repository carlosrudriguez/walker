/**
 * People for the distance, cheap enough for a crowd: a coat, legs, arms, a head
 * with hair or a hat, and now and then a camera, a bag or a balloon. Uses the
 * shadowless detail of ./sculpt.js, with a small dark patch where they stand.
 */
import { THREE, G } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { flat } from './sculpt.js';

const COATS = ['#d8452f', '#2c6cb0', '#f0b92c', '#2f8a68', '#f4f0e4', '#e8762c', '#8a4a92', '#38445c', '#6cb4d0', '#e87a9c'],
  SKIN = ['#f2c4a0', '#e0a47c', '#a86c48', '#f6d0b0'],
  HAIR = ['#3a2a20', '#7a4c28', '#1f1d22', '#d8b060', '#b8b0a8'],
  LEGS = ['#2c3a58', '#4a4440', '#8a7454', '#26302e'];
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
const SPOT = new THREE.CircleGeometry(1, 8).rotateX(-Math.PI / 2);

/** Somebody about `s` units tall. `hat` gives a straw hat, `turn` faces them. */
export function stroller(b, x, y, z, rand, { s = 0.25, coats = COATS, turn = 0, hat = rand() < 0.2 } = {}) {
  const coat = pick(coats, rand),
    skin = pick(SKIN, rand),
    legs = pick(LEGS, rand),
    walk = rand() < 0.6 ? 0.16 : 0;
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: s * (0.92 + rand() * 0.16) }, (p) => {
    p.add(SPOT, '#8c8478', { at: [0.05, 0.008, -0.04], scale: [0.19, 1, 0.13], mat: 'fine' });
    for (const e of [-1, 1]) {
      flat(p, G.cyl(0.055, 0.045, 0.44, 4, { open: true }), legs, [e * 0.06, 0.22, e * walk * 0.35], undefined, [-e * walk, 0, 0]);
      flat(p, G.cyl(0.035, 0.03, 0.34, 3, { open: true }), rand() < 0.5 ? skin : coat, [e * 0.17, 0.6, -e * walk * 0.3], undefined, [e * walk * 1.5, 0, e * 0.2]);
    }
    flat(p, G.lathe([[0.15, 0.36], [0.115, 0.54], [0.15, 0.74], [0.05, 0.8]], 5), coat, [0, 0, 0], mix(coat, '#ffffff', 0.25));
    flat(p, G.ico(0.1, 0), skin, [0, 0.89, 0.01]);
    if (hat) {
      flat(p, G.cone(0.2, 0.1, 8), '#f4dfa8', [0, 0.99, 0]);
    } else flat(p, G.dome(0.118, 6, 2), pick(HAIR, rand), [0, 0.89, -0.015]);
    const load = rand();
    if (load < 0.16) flat(p, G.box(0.12, 0.09, 0.08), '#26262c', [0, 0.62, 0.17]);
    else if (load < 0.34) flat(p, G.box(0.08, 0.17, 0.2), pick(COATS, rand), [0.2, 0.42, 0]);
  });
}

/** `n` people scattered over a rectangle, seldom facing the same way. */
export function crowd(b, n, [x0, x1], [z0, z1], rand, o = {}) {
  for (let i = 0; i < n; i++) stroller(b, x0 + ((i + rand()) / n) * (x1 - x0), o.y || 0, z0 + rand() * (z1 - z0), rand, { ...o, turn: rand() * 6.28 });
}

/** A café table with a parasol, two chairs and somebody at it. */
export function cafe(b, x, z, rand, colour = '#f4ead4') {
  flat(b, G.cyl(0.055, 0.055, 0.012, 8), '#f8f4ea', [x, 0.12, z]);
  flat(b, G.cyl(0.007, 0.007, 0.36, 4), '#8c8478', [x, 0.18, z]);
  b.add(G.cone(0.17, 0.075, 8), colour, { at: [x, 0.38, z], to: mix(colour, '#ffffff', 0.5) });
  for (const s of [-1, 1]) {
    flat(b, G.box(0.05, 0.01, 0.05), '#7a5438', [x + s * 0.1, 0.07, z + 0.02]);
    flat(b, G.box(0.01, 0.13, 0.05), '#7a5438', [x + s * 0.125, 0.09, z + 0.02]);
  }
  stroller(b, x - 0.1, -0.03, z + 0.02, rand, { s: 0.2, turn: 1.2 });
}
