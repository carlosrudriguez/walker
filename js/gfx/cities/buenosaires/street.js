/**
 * Life in the streets of the skyline: porteño lamp posts with three lanterns,
 * black and yellow taxis and other cars, benches, a green flower stall, a
 * newspaper kiosk, and a dog walker with his pack. Uses kit.js, ./rods.js,
 * ../shared/; everything is added to a Bake and stands on y = 0.
 */
import { G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { bud, rod } from './rods.js';

const IRON = '#26302e',
  GREEN = '#2c5c48';

export function lamp(b, x, z, s = 1) {
  b.sub({ at: [x, 0, z], scale: s }, (p) => {
    p.add(G.lathe([[0.08, 0], [0.075, 0.05], [0.04, 0.09], [0.05, 0.16], [0.026, 0.24], [0.018, 1.0], [0.034, 1.02], [0.012, 1.06]], 6), IRON, { to: GREEN });
    const globe = (u, y) => {
      p.add(G.cyl(0.03, 0.02, 0.03, 7), IRON, { at: [u, y - 0.055, 0] });
      p.add(G.cyl(0.05, 0.034, 0.1, 7), '#fff0c4', { at: [u, y, 0], to: '#ffffff' });
      for (let i = 0; i < 3; i++) p.add(G.box(0.006, 0.1, 0.006), IRON, { at: [u + 0.043 * Math.cos(i * 1.047), y, 0.043 * Math.sin(0.5 + i * 0.8)] });
      p.add(G.lathe([[0.062, 0], [0.03, 0.04], [0.008, 0.055], [0, 0.085]], 6), IRON, { at: [u, y + 0.05, 0], to: GREEN });
    };
    globe(0, 1.14);
    for (const e of [-1, 1]) {
      p.add(G.tube([[0, 0.86, 0], [e * 0.09, 0.84, 0], [e * 0.18, 0.88, 0], [e * 0.21, 0.95, 0]], 0.011, 5, 3), IRON);
      globe(e * 0.21, 1.02);
    }
  });
}

/** A car seen from its side, about 0.62 long, driving towards `dir` along x. */
export function car(b, x, z, colour, { taxi = false, dir = 1, turn = 0, s = 1 } = {}) {
  const body = taxi ? '#22252c' : colour,
    roof = taxi ? '#ffc81c' : colour,
    light = mix(body, '#ffffff', 0.22);
  b.sub({ at: [x, 0, z], rot: [0, turn, 0], scale: [dir * s, s, s] }, (p) => {
    p.add(G.extrude([[-0.31, 0.05], [0.31, 0.05], [0.32, 0.11], [0.29, 0.145], [0.16, 0.16], [-0.28, 0.165], [-0.32, 0.13]], 0.25, { bevel: 0.012, bevelSegments: 1 }), body, { to: light });
    p.add(G.extrude([[-0.25, 0.155], [0.16, 0.155], [0.075, 0.255], [-0.17, 0.258]], 0.216), '#26343f', { to: '#8cb0c4' });
    p.add(G.extrude([[-0.185, 0.248], [0.085, 0.248], [0.055, 0.272], [-0.16, 0.274]], 0.226), roof, { to: mix(roof, '#ffffff', 0.2) });
    for (const e of [-1, 1]) {
      for (const u of [-0.2, -0.045, 0.1]) box(p, roof, u, 0.2, e * 0.106, 0.016, 0.1, 0.01);
      p.add(pane(0.5, 0.012), taxi ? '#ffc81c' : light, { at: [0, 0.115, e * 0.127], rot: [0, e > 0 ? 0 : Math.PI, 0] });
      for (const u of [-0.19, 0.19]) {
        p.add(G.cyl(0.052, 0.052, 0.045, 10), '#16181c', { at: [u, 0.052, e * 0.108], rot: [Math.PI / 2, 0, 0] });
        p.add(G.cyl(0.026, 0.026, 0.05, 8), '#c4ccd0', { at: [u, 0.052, e * 0.109], rot: [Math.PI / 2, 0, 0] });
      }
      box(p, '#fff4c4', 0.315, 0.115, e * 0.085, 0.012, 0.03, 0.05);
      box(p, '#e0302c', -0.318, 0.125, e * 0.09, 0.01, 0.028, 0.04);
    }
    if (taxi) box(p, '#fff4d8', 0, 0.29, 0, 0.05, 0.03, 0.1);
  });
}

export function bench(b, x, z, turn = 0) {
  b.sub({ at: [x, 0, z], rot: [0, turn, 0] }, (p) => {
    for (let i = 0; i < 3; i++) box(p, GREEN, 0, 0.13, -0.05 + i * 0.045, 0.46, 0.014, 0.036, '#64a07c');
    for (let i = 0; i < 3; i++) box(p, GREEN, 0, 0.175 + i * 0.042, -0.085 - i * 0.008, 0.46, 0.032, 0.012, '#64a07c');
    for (const e of [-1, 1]) {
      box(p, IRON, e * 0.19, 0.065, 0.035, 0.018, 0.13, 0.018);
      rod(p, [e * 0.19, 0, -0.07], [e * 0.19, 0.3, -0.115], 0.009, 0.009, IRON, 'matte', 4);
      box(p, IRON, e * 0.215, 0.19, -0.01, 0.014, 0.012, 0.15);
    }
  });
}

/** One of the green flower stalls that stand on every other corner. */
export function flowerStall(b, x, z, rand) {
  b.sub({ at: [x, 0, z] }, (p) => {
    p.add(G.box(0.74, 0.6, 0.3), '#1f4a38', { at: [0, 0.3, -0.12], to: '#3c7c5c' });
    p.add(pane(0.66, 0.36), '#20302c', { at: [0, 0.38, 0.032], to: '#5c7060' });
    p.add(G.extrude([[-0.44, 0], [0.44, 0], [0.34, 0.12], [-0.34, 0.12]], 0.46), '#2c6c50', { at: [0, 0.6, -0.08], to: '#7cb494' });
    for (let i = 0; i < 9; i++) p.add(G.box(0.092, 0.05, 0.008), i % 2 ? '#fff4e0' : '#2c6c50', { at: [-0.37 + i * 0.0925, 0.585, 0.15] });
    // three steps of buckets in full flower
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 6; i++) {
        const [u, y, w] = [-0.29 + i * 0.116, 0.02 + r * 0.13, 0.24 - r * 0.085],
          c = ['#f0384c', '#ffcc30', '#ffffff', '#ec6ca4', '#8c60d0', '#ff8c34'][(i + r * 2) % 6];
        p.add(G.cyl(0.04, 0.03, 0.08, 7, { base: true }), '#7c8c94', { at: [u, y, w], to: '#c4d0d4' });
        p.add(bud(0.045), '#3c8840', { at: [u, y + 0.1, w], to: '#7cb84c' });
        for (let k = 0; k < 4; k++) p.add(bud(0.024), c, { at: [u + 0.036 * Math.cos(k * 1.6), y + 0.13 + rand() * 0.03, w + 0.032 * Math.sin(k * 1.6)] });
      }
  });
}

export function kiosk(b, x, z) {
  b.sub({ at: [x, 0, z] }, (p) => {
    p.add(G.box(0.62, 0.62, 0.32), '#8c2c30', { at: [0, 0.31, -0.1], to: '#c84c44' });
    p.add(pane(0.5, 0.42), '#2c2428', { at: [0, 0.34, 0.063] });
    for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) p.add(pane(0.07, 0.1), ['#ffd040', '#4c94d4', '#fff4e4', '#ec5c74', '#5cb07c'][(i * 2 + k) % 5], { at: [-0.205 + i * 0.082, 0.19 + k * 0.125, 0.067] });
    box(p, '#fff0d8', 0, 0.65, -0.05, 0.72, 0.05, 0.46);
    box(p, '#c84c44', 0, 0.71, -0.05, 0.6, 0.07, 0.34, '#f08060');
    for (const e of [-1, 1]) p.add(G.box(0.012, 0.6, 0.22), '#a43c38', { at: [e * 0.33, 0.31, 0.11], rot: [0, e * 0.5, 0], to: '#d86454' });
  });
}

/** A paseaperros: six dogs in as many colours on leads that meet in one hand. */
export function dogWalker(b, x, z, person) {
  person(x, z);
  const hand = [x + 0.09, 0.24, z + 0.02];
  [[0.24, 0.08, '#c88c50', 1], [0.33, -0.04, '#f4ece0', 0.85], [0.42, 0.09, '#3c3230', 1.1], [0.5, -0.03, '#a05c34', 0.9], [0.36, 0.17, '#e8d8bc', 0.75], [0.56, 0.12, '#7c7470', 1]].forEach(([u, w, c, s], i) => {
    const [px, pz] = [x + u, z + w],
      light = mix(c, '#ffffff', 0.25);
    b.sub({ at: [px, 0, pz], scale: s, rot: [0, 0.2 * Math.sin(i * 2), 0] }, (p) => {
      p.add(G.sphere(1, 8, 6), c, { at: [0, 0.075, 0], scale: [0.058, 0.03, 0.027], to: light });
      for (const e of [-1, 1]) for (const v of [-1, 1]) p.add(G.box(0.012, 0.06, 0.012), c, { at: [e * 0.036 + (i % 2) * 0.006 * v, 0.03, v * 0.013] });
      p.add(G.sphere(0.026, 7, 5), c, { at: [0.064, 0.112, 0], to: light });
      p.add(G.box(0.03, 0.017, 0.018), light, { at: [0.09, 0.106, 0] });
      for (const e of [-1, 1]) p.add(G.box(0.012, 0.026, 0.007), mix(c, '#141418', 0.4), { at: [0.054, 0.125, e * 0.02] });
      rod(p, [-0.055, 0.085, 0], [-0.085, 0.13, 0], 0.007, 0.004, c, 'matte', 4);
    });
    rod(b, hand, [px + 0.03 * s, 0.1 * s, pz], 0.003, 0.003, ['#d83838', '#2c70b8', '#e8b030'][i % 3], 'matte', 3);
  });
}

const SKIN = ['#f2c4a0', '#e0a47c', '#a86c48', '#f6d0b0'],
  HAIR = ['#2c2220', '#4c3020', '#7a4a28', '#d8a850', '#b8b0a8'],
  LEGS = ['#2c3a58', '#3c3a40', '#c8b48c', '#5a4a40'];

/**
 * Somebody a little farther off than the citizens of ../shared/people.js and
 * half as heavy: in trousers or a summer dress, some with a hat or a bag.
 */
export function passer(b, x, y, z, rand, shirts, s = 1) {
  const pick = (list) => list[Math.floor(rand() * list.length)],
    shirt = pick(shirts),
    skin = pick(SKIN),
    hair = pick(HAIR),
    dress = rand() < 0.45,
    legs = dress ? skin : pick(LEGS);
  b.sub({ at: [x, y, z], rot: [0, (rand() - 0.5) * 1.8, 0], scale: s * (0.94 + rand() * 0.12) }, (p) => {
    for (const e of [-1, 1]) {
      p.add(G.cyl(0.021, 0.016, 0.2, 5, { base: true, open: true }), legs, { at: [e * 0.028, 0.015, e * 0.02], rot: [e * -0.08, 0, 0] });
      p.add(G.box(0.032, 0.024, 0.062), '#2a2224', { at: [e * 0.028, 0.012, e * 0.022 + 0.01] });
      p.add(G.tube([[e * 0.05, 0.38, 0], [e * 0.076, 0.3, e * 0.014], [e * 0.07, 0.235, e * 0.04]], 0.014, 2, 4), dress ? skin : shirt);
    }
    p.add(G.lathe(dress ? [[0.082, 0.14], [0.05, 0.27], [0.056, 0.36], [0.018, 0.42]] : [[0.05, 0.2], [0.05, 0.28], [0.06, 0.37], [0.018, 0.42]], 7), shirt, { scale: [1, 1, 0.72], to: mix(shirt, '#ffffff', 0.25) });
    p.add(G.sphere(1, 7, 5), skin, { at: [0, 0.475, 0.003], scale: [0.036, 0.046, 0.038] });
    for (const e of [-1, 1]) p.add(pane(0.008, 0.011), '#2a2020', { at: [e * 0.014, 0.482, 0.041] });
    p.add(G.dome(0.041, 7, 3), hair, { at: [0, 0.482, -0.004], rot: [-0.25, 0, 0] });
    if (dress) p.add(G.sphere(1, 6, 4), hair, { at: [0, 0.455, -0.022], scale: [0.04, 0.05, 0.02] });
    if (rand() < 0.3) p.add(G.lathe([[0.066, 0], [0.036, 0.006], [0.032, 0.034], [0, 0.04]], 9), '#e4c48c', { at: [0, 0.5, -0.002], to: '#fff0cc' });
    if (rand() < 0.4) box(p, pick(['#8a5030', '#c03c38', '#2c5c84']), 0.085, 0.2, 0.02, 0.022, 0.075, 0.08);
  });
}
