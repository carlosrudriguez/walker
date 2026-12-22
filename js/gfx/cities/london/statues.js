/**
 * London's bronze and marble: standing statesmen in frock coats, riders on
 * walking horses, Landseer's lions, Queen Anne before St Paul's and the winged
 * Victory of the palace memorial. Each stands on y at its own plinth and is
 * modelled facing +z, or +x for horses. Uses kit.js, ../shared/shapes.js and
 * ./forms.js.
 */
import { G } from '../../kit.js';
import { sweep } from '../shared/shapes.js';
import { C, pane, post, slab } from './forms.js';

const BRONZE = ['#3c4a44', '#7f9488'],
  DARK = ['#2f3331', '#6e756f'],
  GRANITE = ['#8d8a86', '#c4c0b8'];
export const MARBLE = ['#cfccc4', '#f8f6f0'],
  GILT = ['#c8952c', '#ffe08a'];

/** A stepped granite plinth `h` tall with a bronze plate; returns its top. */
export function plinth(b, x, y, z, w, d, h, [lo, hi] = GRANITE) {
  slab(b, lo, x, y, z, w * 1.4, h * 0.12, d * 1.4, hi);
  slab(b, lo, x, y + h * 0.12, z, w * 1.2, h * 0.1, d * 1.2, hi);
  slab(b, lo, x, y + h * 0.22, z, w, h * 0.68, d, hi);
  slab(b, hi, x, y + h * 0.9, z, w * 1.14, h * 0.1, d * 1.14);
  pane(b, '#4c453a', x, y + h * 0.56, z + d / 2 + 0.004, w * 0.6, h * 0.3, '#7a6d58');
  return y + h;
}

/** A standing figure `s` tall. `robe` is a gown, `stick` a cane, `arm` a gesture. */
export function figure(b, x, y, z, s, [lo, hi] = BRONZE, { robe = false, stick = false, arm = 0, hat = false, turn = 0 } = {}) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: s }, (p) => {
    if (robe) p.add(G.lathe([[0.2, 0], [0.17, 0.2], [0.12, 0.46], [0.1, 0.56], [0.13, 0.7], [0.12, 0.78], [0.04, 0.83]], 10), lo, { scale: [1, 1, 0.8], to: hi });
    else {
      for (const e of [-1, 1]) {
        p.add(G.cyl(0.045, 0.036, 0.42, 6, { base: true }), lo, { at: [e * 0.06, 0.02, e * 0.03], to: hi });
        slab(p, lo, e * 0.065, 0, 0.03 + e * 0.03, 0.07, 0.035, 0.14);
      }
      // the coat, open at the front
      p.add(G.lathe([[0.15, 0.27], [0.13, 0.42], [0.1, 0.56], [0.13, 0.7], [0.12, 0.78], [0.04, 0.83]], 10), lo, { scale: [1, 1, 0.74], to: hi });
      pane(p, hi, 0, 0.6, 0.09, 0.045, 0.32, lo, 'fine');
    }
    for (const e of [-1, 1]) {
      const up = e > 0 ? arm : 0;
      p.add(sweep([[e * 0.115, 0.76, 0, 0.042], [e * (0.17 + up * 0.04), 0.6 + up * 0.1, 0.02, 0.036], [e * (0.13 + up * 0.13), 0.46 + up * 0.34, 0.1, 0.026]], 6), lo, { to: hi });
      p.add(G.ico(0.03, 0), hi, { at: [e * (0.13 + up * 0.13), 0.45 + up * 0.35, 0.11] });
    }
    p.add(G.cyl(0.034, 0.04, 0.07, 6), lo, { at: [0, 0.85, 0] });
    p.add(G.sphere(0.066, 8, 7), lo, { at: [0, 0.925, 0.008], scale: [0.9, 1.1, 1], to: hi });
    slab(p, hi, 0, 0.9, 0.07, 0.018, 0.035, 0.018);
    if (hat) p.add(G.extrude([[-0.15, 0], [0.15, 0], [0.07, 0.075], [-0.07, 0.075]], 0.07), lo, { at: [0, 0.965, 0], to: hi });
    if (stick) p.add(G.cyl(0.01, 0.01, 0.46, 4, { base: true }), lo, { at: [0.15, 0, 0.13] });
  });
}

/** A rider on a walking horse facing +x, `s` tall to the crown. */
export function rider(b, x, y, z, s, [lo, hi] = BRONZE, { turn = 0, arm = 0.5 } = {}) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: s }, (p) => {
    const o = { to: hi };
    p.add(sweep([[-0.34, 0.5, 0, 0.09, 0.08], [-0.24, 0.53, 0, 0.125, 0.12], [0.02, 0.51, 0, 0.115, 0.115], [0.22, 0.54, 0, 0.115, 0.13], [0.31, 0.58, 0, 0.08, 0.1]], 9), lo, o);
    p.add(sweep([[0.23, 0.57, 0, 0.075, 0.12], [0.35, 0.72, 0, 0.055, 0.085], [0.43, 0.86, 0, 0.045, 0.06]], 7), lo, o);
    p.add(sweep([[0.38, 0.88, 0, 0.045, 0.05], [0.48, 0.84, 0, 0.038, 0.05], [0.58, 0.74, 0, 0.028, 0.034]], 7), lo, o);
    for (const e of [-1, 1]) p.add(G.cone(0.018, 0.06, 4), lo, { at: [0.4, 0.95, e * 0.025], to: hi });
    p.add(sweep([[0.2, 0.68, 0, 0.022, 0.05], [0.31, 0.84, 0, 0.018, 0.045], [0.39, 0.94, 0, 0.012, 0.02]], 5), DARK[0], { to: lo });
    const legs = [[0.24, 0.05, [[0.02, 0.24], [0.13, 0.17]]], [0.24, -0.05, [[0.02, 0.24], [0.0, 0.0]]], [-0.27, 0.05, [[-0.33, 0.25], [-0.24, 0.0]]], [-0.27, -0.05, [[-0.38, 0.26], [-0.42, 0.0]]]];
    for (const [u, w, [k, f]] of legs) {
      const front = u > 0;
      const knee = front ? [u + k[0], k[1]] : k,
        foot = front ? [u + f[0], f[1]] : f;
      p.add(sweep([[u, 0.48, w, 0.05, 0.062], [knee[0], knee[1], w, 0.028], [foot[0], foot[1] + 0.03, w, 0.02], [foot[0] + 0.02, foot[1], w, 0.03]], 6), lo, o);
    }
    p.add(sweep([[-0.35, 0.55, 0, 0.03], [-0.45, 0.45, 0, 0.042], [-0.46, 0.22, 0, 0.012]], 6), DARK[0], { to: lo });
    // saddle cloth, the rider, a cloak and a raised arm
    p.add(G.box(0.2, 0.13, 0.25), hi, { at: [0, 0.57, 0], to: lo });
    for (const e of [-1, 1]) p.add(sweep([[0.02, 0.66, e * 0.1, 0.045], [0.1, 0.54, e * 0.14, 0.036], [0.06, 0.36, e * 0.14, 0.026], [0.12, 0.33, e * 0.14, 0.022]], 6), lo, o);
    p.add(G.lathe([[0.075, 0.62], [0.065, 0.74], [0.085, 0.88], [0.075, 0.95], [0.025, 0.99]], 9), lo, o);
    p.add(sweep([[-0.02, 0.94, 0, 0.09, 0.03], [-0.12, 0.78, 0, 0.11, 0.03], [-0.19, 0.6, 0, 0.13, 0.02]], 7), lo, o);
    p.add(sweep([[0.02, 0.92, 0.08, 0.032], [0.12, 0.88 + arm * 0.06, 0.11, 0.026], [0.24, 0.84 + arm * 0.32, 0.1, 0.018]], 5), lo, o);
    p.add(sweep([[0.02, 0.92, -0.08, 0.032], [0.1, 0.78, -0.09, 0.026], [0.2, 0.76, -0.03, 0.018]], 5), lo, o);
    p.add(G.sphere(0.052, 8, 6), lo, { at: [0.01, 1.05, 0], to: hi });
    p.add(G.extrude([[-0.1, 0], [0.12, 0], [0.04, 0.07], [-0.04, 0.07]], 0.06), lo, { at: [0.01, 1.075, 0], to: hi });
  });
}

/** One of Landseer's lions, couchant and facing +x, about `s` long. */
export function lion(b, x, y, z, s, turn) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: s }, (p) => {
    const [lo, hi] = DARK,
      o = { to: hi };
    p.add(sweep([[-0.44, 0.15, 0, 0.11, 0.1], [-0.3, 0.19, 0, 0.15, 0.15], [-0.05, 0.19, 0, 0.12, 0.13], [0.14, 0.25, 0, 0.14, 0.17]], 9), lo, o);
    for (const e of [-1, 1]) {
      p.add(G.sphere(0.13, 8, 6), lo, { at: [-0.3, 0.13, e * 0.12], scale: [1.2, 1, 0.55], to: hi });
      p.add(sweep([[0.08, 0.1, e * 0.11, 0.055], [0.3, 0.05, e * 0.11, 0.045], [0.46, 0.045, e * 0.11, 0.05]], 6), lo, o);
      p.add(sweep([[-0.28, 0.05, e * 0.16, 0.045], [-0.1, 0.045, e * 0.18, 0.045]], 6), lo, o);
    }
    // the mane in two rough collars, then the head and muzzle
    for (const [u, v, r] of [[0.13, 0.36, 0.2], [0.2, 0.42, 0.175]]) p.add(G.ico(r, 1), lo, { at: [u, v, 0], scale: [0.72, 1.06, 0.92], to: hi, mat: 'flat' });
    p.add(G.sphere(0.115, 9, 7), hi, { at: [0.29, 0.45, 0], scale: [1, 1, 0.9] });
    p.add(G.rbox(0.13, 0.1, 0.12, 0.03), hi, { at: [0.385, 0.41, 0] });
    p.add(G.box(0.02, 0.03, 0.05), lo, { at: [0.455, 0.445, 0], mat: 'fine' });
    for (const e of [-1, 1]) {
      p.add(G.ico(0.03, 0), lo, { at: [0.24, 0.56, e * 0.08] });
      p.add(G.ico(0.014, 0), '#161a18', { at: [0.385, 0.48, e * 0.05], mat: 'fine' });
    }
    p.add(sweep([[-0.44, 0.12, 0.05, 0.025], [-0.5, 0.05, 0.16, 0.022], [-0.34, 0.03, 0.24, 0.022], [-0.24, 0.03, 0.25, 0.034]], 5), lo, o);
  });
}

/** Queen Anne in marble, with four seated figures round her pedestal. */
export function queenAnne(b, x, y, z, s) {
  b.sub({ at: [x, y, z], scale: s }, (p) => {
    for (let i = 0; i < 3; i++) post(p, '#b9b5ab', 0, i * 0.05, 0, 0.46 - i * 0.07, 0.05, { n: 16, to: '#dedad0' });
    slab(p, MARBLE[0], 0, 0.15, 0, 0.3, 0.42, 0.3, MARBLE[1]);
    slab(p, MARBLE[1], 0, 0.57, 0, 0.38, 0.05, 0.38);
    for (const [u, v, t] of [[-0.25, 0.12, -0.6], [0.25, 0.12, 0.6], [-0.2, -0.2, -2.4], [0.2, -0.2, 2.4]]) figure(p, u, 0.12, v, 0.4, MARBLE, { robe: true, turn: t, arm: 0.6 });
    figure(p, 0, 0.62, 0, 0.62, MARBLE, { robe: true, arm: 0.35 });
    p.add(G.cyl(0.035, 0.03, 0.03, 6, { base: true }), C.gold, { at: [0, 1.24, 0], mat: 'metal' });
    p.add(G.cyl(0.006, 0.006, 0.3, 4), C.gold, { at: [0.16, 1.02, 0.08], rot: [0, 0, -0.2], mat: 'metal' });
  });
}

/** The gilded Victory: outspread wings, a palm and a wreath. */
export function victory(b, x, y, z, s) {
  b.sub({ at: [x, y, z], scale: s }, (p) => {
    p.add(G.sphere(0.12, 10, 7), GILT[0], { at: [0, 0.1, 0], to: GILT[1] });
    figure(p, 0, 0.2, 0, 0.85, GILT, { robe: true, arm: 1.1 });
    for (const e of [-1, 1])
      for (let i = 0; i < 5; i++) p.add(G.box(0.34 - i * 0.045, 0.055, 0.018), GILT[0], { at: [e * (0.22 - i * 0.018), 0.95 - i * 0.055, -0.07], rot: [0, 0, e * (0.95 - i * 0.24)], to: GILT[1] });
  });
}
