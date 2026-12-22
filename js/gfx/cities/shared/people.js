/**
 * Passers-by for the pavements of the 3D skylines: person() is a small figure for
 * the middle distance, citizen() a larger one with a face, clothes, a hat, a bag
 * or flowers for streets close to the viewer. Uses kit.js, ./shapes.js and
 * ./streets.js; everything is added to a Bake.
 */
import { G } from '../../kit.js';
import { mix } from './shapes.js';
import { box } from './streets.js';

// A stroller about a quarter of a unit tall, for the pavements of 3D skylines.
const COATS = ['#d5322c', '#2c5aa0', '#e8862e', '#2f3c55', '#c9a13a', '#8d2f3f'];
export function person(b, x, y, z, rand, coats = COATS) {
  const coat = coats[Math.floor(rand() * coats.length)],
    s = 0.92 + rand() * 0.16;
  for (const e of [-1, 1]) b.add(G.box(0.022, 0.1, 0.028, { base: true }), '#27324a', { at: [x + e * 0.016, y, z + e * 0.012] });
  b.add(G.cyl(0.026, 0.038, 0.105 * s, 7, { base: true }), coat, { at: [x, y + 0.095, z] });
  for (const e of [-1, 1]) b.add(G.box(0.014, 0.085, 0.018), coat, { at: [x + e * 0.042, y + 0.15, z], rot: [0, 0, e * 0.18] });
  b.add(G.sphere(0.026, 7, 6), '#e9b48c', { at: [x, y + 0.226 * s, z] });
  b.add(G.sphere(0.028, 7, 4), ['#3a2a20', '#7a4c28', '#1f1d22'][Math.floor(rand() * 3)], { at: [x, y + 0.236 * s, z - 0.006] });
}

const HAIR = ['#e0b45c', '#7a4a28', '#2c2220', '#c8843c', '#b8b0a8', '#4c3020'],
  SKIN = ['#f2c4a0', '#e0a47c', '#a86c48', '#f6d0b0'],
  LEGS = ['#2c3a58', '#3c3a40', '#5a4a40', '#26302e'];

/** Somebody out for a walk, a little over half a unit tall, turned by `turn`. */
export function citizen(b, x, z, rand, coats, turn = 0) {
  const pick = (list) => list[Math.floor(rand() * list.length)],
    coat = pick(coats),
    light = mix(coat, '#ffffff', 0.22),
    legs = pick(LEGS),
    skin = pick(SKIN),
    hair = pick(HAIR),
    long = rand() < 0.45,
    s = 0.94 + rand() * 0.12;
  b.sub({ at: [x, 0, z], rot: [0, turn, 0], scale: s }, (p) => {
    for (const e of [-1, 1]) {
      p.add(G.cyl(0.023, 0.018, 0.2, 5, { base: true }), legs, { at: [e * 0.03, 0.02, e * 0.022], rot: [e * -0.09, 0, 0], to: mix(legs, '#ffffff', 0.12) });
      p.add(G.box(0.036, 0.024, 0.07, { base: true }), '#2a2224', { at: [e * 0.03, 0, e * 0.024 + 0.012] });
    }
    // coat, flared when it is long, with a collar and buttons
    p.add(G.lathe(long ? [[0.078, 0.12], [0.07, 0.2], [0.052, 0.29], [0.062, 0.38], [0.05, 0.415], [0.018, 0.43]] : [[0.056, 0.2], [0.058, 0.25], [0.054, 0.3], [0.064, 0.38], [0.05, 0.415], [0.018, 0.43]], 8), coat, { scale: [1, 1, 0.72], to: light });
    p.add(G.torus(0.027, 0.012, 4, 7), rand() < 0.5 ? pick(coats) : light, { at: [0, 0.428, 0], rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 3; i++) p.add(G.box(0.008, 0.008, 0.006), '#f4e4c4', { at: [0, 0.27 + i * 0.045, 0.044 + i * 0.001] });
    for (const e of [-1, 1]) {
      const swing = e * 0.045;
      p.add(G.tube([[e * 0.058, 0.392, 0], [e * 0.08, 0.31, swing * 0.4], [e * 0.076, 0.235, swing + 0.012]], 0.0185, 2, 5), coat, { to: light });
      p.add(G.ico(0.018, 0), skin, { at: [e * 0.076, 0.222, swing + 0.014] });
    }
    p.add(G.cyl(0.016, 0.018, 0.04, 6), skin, { at: [0, 0.44, 0] });
    p.add(G.sphere(1, 8, 6), skin, { at: [0, 0.492, 0.003], scale: [0.038, 0.045, 0.04] });
    p.add(G.box(0.009, 0.012, 0.012), skin, { at: [0, 0.488, 0.044] });
    for (const e of [-1, 1]) p.add(G.box(0.007, 0.01, 0.004), '#2a2020', { at: [e * 0.015, 0.499, 0.041] });
    p.add(G.dome(0.043, 8, 4), hair, { at: [0, 0.497, -0.004], rot: [-0.25, 0, 0], to: mix(hair, '#ffffff', 0.2) });
    const style = rand();
    if (style < 0.35) p.add(G.sphere(1, 8, 6), hair, { at: [0, 0.468, -0.024], scale: [0.042, 0.05, 0.024] });
    else if (style < 0.55) {
      p.add(G.dome(0.046, 8, 3), light, { at: [0, 0.506, -0.002] });
      p.add(G.cyl(0.062, 0.062, 0.006, 11), coat, { at: [0, 0.508, 0.002] });
    }
    const load = rand();
    if (load < 0.3) {
      // a bunch of tulips
      p.add(G.cone(0.034, 0.09, 7), '#fff4e4', { at: [0.088, 0.25, 0.04], rot: [Math.PI, 0, 0] });
      for (let i = 0; i < 5; i++) p.add(G.ico(0.015, 0), ['#e0402c', '#f4b02c', '#f08ca4'][i % 3], { at: [0.088 + 0.022 * Math.cos(i * 1.26), 0.305 + (i % 2) * 0.012, 0.04 + 0.022 * Math.sin(i * 1.26)] });
    } else if (load < 0.6) {
      box(p, '#8a5030', -0.088, 0.165, 0, 0.026, 0.085, 0.09, '#c08050');
      p.add(G.torus(0.026, 0.004, 3, 8, Math.PI), '#5a3420', { at: [-0.088, 0.207, 0], rot: [0, Math.PI / 2, 0] });
    }
  });
}
