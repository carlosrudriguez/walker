/**
 * The belvedere the skyline stands on, and life along it: the travertine wall
 * with its balustrade, piers, urns and climbing flowers that meets the rooftops
 * of the playing field, cast-iron lamps, scooters, cafe tables under parasols,
 * benches, orange trees in clay pots and the little street fountains. Uses
 * kit.js, ./stonework.js, ./surfaces.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { mix, pane, sweep } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { clump } from '../shared/plants.js';
import { box } from '../shared/streets.js';
import { PALE, STONE, TRIM, cutout } from './stonework.js';

const IRON = '#26322e',
  IRON_LIGHT = '#54645a',
  CLAY = '#a8522e',
  CLAY_LIGHT = '#e2966a';
export const LIFT = 0.17; // the terrace above the far pavement
const EDGE = -0.08;

// Flowers that hang over the wall: bougainvillea, geraniums, jasmine or wisteria.
const BLOOMS = [['#c02c7c', '#ff78b4'], ['#d83a2c', '#ff8a68'], ['#e8e0cc', '#fffdf4'], ['#7a5cb8', '#c0a4ec']];
function cascade(b, x, w, drop, kind, rand) {
  const [low, high] = BLOOMS[kind];
  for (let i = 0; i < Math.round(w * 8); i++) {
    const k = rand(),
      u = x + (k - 0.5) * w,
      v = LIFT + 0.1 - rand() * drop * (0.4 + Math.sin(k * 3.14) * 0.9);
    b.add(G.ico(0.034 + rand() * 0.022, 0), '#3f7434', { at: [u, v, EDGE + 0.05 + rand() * 0.02], scale: [1.2, 0.8, 0.5], to: '#8cb04c' });
    if (rand() < 0.85) b.add(G.ico(0.02 + rand() * 0.012, 0), low, { at: [u + 0.02, v + 0.014, EDGE + 0.08 + rand() * 0.02], to: high });
  }
}

function urn(b, x, z, y, rand, kind) {
  b.add(G.lathe([[0.03, 0], [0.036, 0.012], [0.016, 0.03], [0.05, 0.06], [0.062, 0.1], [0.066, 0.14]], 7), CLAY, { at: [x, y, z], to: CLAY_LIGHT });
  const [low, high] = BLOOMS[kind];
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4,
      r = i ? 0.05 : 0;
    b.add(G.ico(0.03, 0), i % 2 ? '#47803a' : low, { at: [x + r * Math.cos(a), y + 0.16 + rand() * 0.04, z + r * Math.sin(a)], to: i % 2 ? '#94b850' : high });
  }
}

/** The retaining wall and its balustrade from x0 to x1, a pier every `step`. */
export function belvedere(b, x0, x1, rand, step = 1.9) {
  const w = x1 - x0,
    x = (x0 + x1) / 2,
    H = 0.15;
  clad(b, 'travertine', G.box(w, LIFT, 0.12, { base: true }), '#c0ab8c', { at: [x, 0, EDGE - 0.04], to: PALE });
  box(b, STONE, x, LIFT + 0.004, EDGE - 0.03, w, 0.03, 0.17, '#fff6e4');
  box(b, TRIM, x, LIFT + H, EDGE - 0.04, w, 0.028, 0.075, '#fffaf0');
  const baluster = cutout([[0.012, 0], [0.029, 0.045], [0.013, H - 0.03]]); // only ever seen from the front
  for (let u = x0 + 0.04; u < x1; u += 0.104) b.add(baluster, STONE, { at: [u, LIFT + 0.018, EDGE - 0.04], to: TRIM });
  const n = Math.round(w / step);
  for (let i = 0; i <= n; i++) {
    const u = x0 + (i * w) / n;
    box(b, STONE, u, LIFT / 2 + 0.09, EDGE - 0.035, 0.15, LIFT + 0.18, 0.15, PALE);
    box(b, TRIM, u, LIFT + 0.19, EDGE - 0.035, 0.185, 0.025, 0.185, '#fffaf0');
    if (i % 2) urn(b, u, EDGE - 0.035, LIFT + 0.2, rand, (i >> 1) % 4);
    else b.add(G.sphere(0.052, 7, 5), STONE, { at: [u, LIFT + 0.25, EDGE - 0.035], to: '#fffaf0' });
    if (i % 3 === 1) cascade(b, u + step * 0.45, step * 0.6, 0.2, i % 4, rand);
  }
}

/** The Roman lamp: a fluted post, a crown of leaves and a six-sided lantern. */
export function lamp(b, x, z, h = 1.1) {
  b.add(G.lathe([[0.064, 0], [0.064, 0.03], [0.044, 0.055], [0.05, 0.11], [0.02, 0.2], [0.015, h * 0.55], [0.026, h * 0.57], [0.013, h * 0.6], [0.013, h - 0.05], [0.032, h - 0.02]], 6), IRON, { at: [x, 0, z], to: IRON_LIGHT });
  for (const s of [-1, 1]) b.add(G.tube([[x, h - 0.16, z], [x + s * 0.06, h - 0.2, z], [x + s * 0.075, h - 0.13, z], [x + s * 0.04, h - 0.11, z]], 0.007, 5, 3), IRON);
  b.add(G.cyl(0.075, 0.045, 0.15, 6, { base: true }), '#ffcf80', { at: [x, h, z], to: '#fff2c8', mat: 'glow' });
  for (const a of [-1.05, -0.35, 0.35, 1.05]) b.add(G.tube([[x + 0.047 * Math.sin(a), h, z + 0.047 * Math.cos(a)], [x + 0.078 * Math.sin(a), h + 0.15, z + 0.078 * Math.cos(a)]], 0.005, 1, 3), IRON);
  b.add(G.lathe([[0.096, 0], [0.085, 0.018], [0.04, 0.06], [0.022, 0.085], [0.016, 0.1], [0, 0.125]], 6), IRON, { at: [x, h + 0.148, z], to: IRON_LIGHT });
}

/** A parked motor scooter seen from the side, 0.4 long, leaning on its stand. */
export function scooter(b, x, z, tone, turn = 0) {
  const pale = mix(tone, '#ffffff', 0.4),
    paint = (p, g, o) => p.add(g, tone, { to: pale, mat: 'paint', ...o });
  b.sub({ at: [x, 0, z], rot: [0.06, turn, 0], scale: 0.92 }, (p) => {
    for (const u of [-0.145, 0.155]) {
      p.add(G.torus(0.04, 0.016, 3, 9), '#22262a', { at: [u, 0.055, 0] });
      p.add(G.cyl(0.026, 0.026, 0.034, 7), '#c8ccc8', { at: [u, 0.055, 0], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    }
    // round tail, floor, leg shield, front mudguard
    paint(p, sweep([[-0.225, 0.13, 0, 0.012], [-0.2, 0.15, 0, 0.052, 0.045], [-0.13, 0.16, 0, 0.07, 0.056], [-0.055, 0.14, 0, 0.055, 0.045], [-0.03, 0.1, 0, 0.03, 0.036]], 6));
    paint(p, G.box(0.18, 0.018, 0.085), { at: [0.02, 0.085, 0] });
    paint(p, sweep([[0.075, 0.085, 0, 0.012, 0.045], [0.105, 0.17, 0, 0.014, 0.062], [0.125, 0.27, 0, 0.014, 0.05], [0.13, 0.3, 0, 0.012, 0.025]], 6));
    paint(p, G.dome(0.058, 7, 3), { at: [0.158, 0.058, 0], scale: [1.1, 0.95, 0.6] });
    p.add(G.tube([[0.158, 0.09, 0], [0.13, 0.31, 0]], 0.011, 1, 5), '#c8ccc8', { mat: 'paint' });
    // handlebar, lamp, mirror, saddle, stand, exhaust
    p.add(G.tube([[0.115, 0.335, 0.085], [0.13, 0.318, 0], [0.115, 0.335, -0.085]], 0.009, 4, 5), '#2a2c30');
    paint(p, G.ico(0.028, 0), { at: [0.14, 0.318, 0] });
    p.add(G.ico(0.018, 0), '#fff0c0', { at: [0.158, 0.318, 0.004], mat: 'glow' });
    p.add(G.cyl(0.018, 0.018, 0.006, 8), '#dfe6ea', { at: [0.11, 0.385, 0.07], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    p.add(G.tube([[0.115, 0.335, 0.07], [0.11, 0.37, 0.07]], 0.004, 1, 3), '#c8ccc8');
    p.add(sweep([[-0.19, 0.212, 0, 0.012, 0.03], [-0.12, 0.222, 0, 0.018, 0.042], [-0.03, 0.212, 0, 0.012, 0.03]], 5), '#4a2e22', { to: '#94603c' });
    p.add(G.box(0.008, 0.075, 0.008), '#8a8c8c', { at: [-0.02, 0.04, 0.04], rot: [0.3, 0, 0] });
    p.add(pane(0.036, 0.02), '#f4d8b0', { at: [-0.13, 0.168, 0.058] });
    p.add(G.box(0.008, 0.024, 0.03), '#d03028', { at: [-0.226, 0.155, 0] });
  });
}

function chair(b, x, z, turn) {
  b.sub({ at: [x, 0, z], rot: [0, turn, 0] }, (p) => {
    box(p, '#b8783c', 0, 0.115, 0, 0.09, 0.014, 0.085, '#e0a868');
    for (const s of [-1, 1]) for (const e of [-1, 1]) box(p, '#6a4028', s * 0.038, 0.057, e * 0.035, 0.01, 0.115, 0.01);
    for (const s of [-1, 1]) box(p, '#6a4028', s * 0.038, 0.17, -0.038, 0.01, 0.11, 0.01);
    for (const y of [0.17, 0.205]) box(p, '#b8783c', 0, y, -0.038, 0.085, 0.018, 0.01, '#e0a868');
  });
}

const HAIR = ['#3a2a20', '#7a4c28', '#1f1d22', '#c89850'],
  SKIN = ['#eab890', '#d8a078', '#b07c58', '#f2ccaa'];
/** Somebody about a quarter of a unit tall, sometimes under a straw hat. */
export function folk(b, x, y, z, rand, coats) {
  const pick = (list) => list[Math.floor(rand() * list.length)],
    coat = pick(coats),
    s = 0.92 + rand() * 0.18,
    hat = rand() < 0.3;
  b.sub({ at: [x, y, z], rot: [0, (rand() - 0.5) * 1.6, 0], scale: s }, (p) => {
    for (const e of [-1, 1]) p.add(G.box(0.022, 0.1, 0.028, { base: true }), '#2c3448', { at: [e * 0.016, 0, e * 0.012] });
    p.add(G.cyl(0.03, 0.04, 0.112, 6, { base: true, open: true }), coat, { at: [0, 0.088, 0], to: mix(coat, '#ffffff', 0.2) });
    for (const e of [-1, 1]) p.add(G.box(0.016, 0.088, 0.02), coat, { at: [e * 0.043, 0.15, e * 0.006], rot: [0, 0, e * 0.2] });
    p.add(G.ico(0.03, 0), pick(SKIN), { at: [0, 0.226, 0.003] });
    p.add(G.ico(0.031, 0), hat ? '#f0d8a0' : pick(HAIR), { at: [0, 0.24, -0.006] });
    if (hat) p.add(G.cyl(0.052, 0.052, 0.008, 8), '#f4e0b0', { at: [0, 0.241, 0] });
    if (rand() < 0.3) box(p, '#8a5030', 0.055, 0.1, 0.005, 0.018, 0.045, 0.05, '#c08050');
  });
}

/** A cafe table with a cloth, cups, two chairs and a striped parasol. */
export function table(b, x, z, tone, rand, coats) {
  b.add(G.cyl(0.012, 0.012, 0.52, 6, { base: true }), '#8a5c3c', { at: [x, 0, z - 0.02], to: '#c89058' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283,
      e = ((i + 1) / 8) * 6.283,
      r = 0.27;
    if (Math.cos((a + e) / 2) < -0.75) continue;
    const c = i % 2 ? '#fff0d4' : tone;
    const p = [[0, 0.56, 0], [r * Math.sin(a), 0.45, r * Math.cos(a)], [r * Math.sin(e), 0.45, r * Math.cos(e)]];
    b.add(tri(p), c, { at: [x, 0, z - 0.02], to: mix(c, '#ffffff', 0.25) });
    b.add(tri([p[1], [p[1][0], 0.41, p[1][2]], p[2]]), c, { at: [x, 0, z - 0.02] });
    b.add(tri([p[2], [p[1][0], 0.41, p[1][2]], [p[2][0], 0.41, p[2][2]]]), c, { at: [x, 0, z - 0.02] });
  }
  b.add(G.ico(0.016, 0), tone, { at: [x, 0.57, z - 0.02] });
  b.add(G.cyl(0.1, 0.1, 0.012, 9), '#fffaf0', { at: [x, 0.19, z] });
  b.add(G.cyl(0.1, 0.108, 0.05, 9, { open: true }), tone, { at: [x, 0.163, z], to: '#fff0dc' });
  b.add(G.cyl(0.011, 0.008, 0.02, 6), '#ffffff', { at: [x + 0.04, 0.205, z + 0.03] });
  b.add(G.cyl(0.009, 0.009, 0.05, 6), '#5a8a4c', { at: [x - 0.04, 0.22, z], to: '#a8c878' });
  chair(b, x - 0.17, z, Math.PI / 2);
  chair(b, x + 0.17, z, -Math.PI / 2);
  for (const s of [-1, 1]) if (rand() < 0.62) folk(b, x + s * 0.165, 0.045, z, rand, coats);
}
const tri = (p) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3));
  g.computeVertexNormals();
  return g;
};

export function bench(b, x, z) {
  for (let i = 0; i < 3; i++) box(b, '#7a4e30', x, 0.15, z - 0.04 + i * 0.045, 0.7, 0.016, 0.036, '#b88050');
  for (let i = 0; i < 2; i++) b.add(G.box(0.7, 0.036, 0.014), '#7a4e30', { at: [x, 0.205 + i * 0.05, z - 0.075 - i * 0.008], rot: [-0.16, 0, 0], to: '#b88050' });
  for (const s of [-1, 1]) {
    b.add(G.tube([[x + s * 0.3, 0, z + 0.05], [x + s * 0.3, 0.14, z + 0.05], [x + s * 0.3, 0.14, z - 0.07], [x + s * 0.3, 0.28, z - 0.095]], 0.011, 8, 4), IRON, { to: IRON_LIGHT });
    box(b, IRON, x + s * 0.3, 0.07, z - 0.06, 0.018, 0.14, 0.018);
  }
}

/** An orange tree in a garlanded clay pot. */
export function orange(b, x, z, rand, s = 1) {
  b.sub({ at: [x, 0, z], scale: s }, (p) => {
    p.add(G.lathe([[0.09, 0], [0.1, 0.02], [0.13, 0.16], [0.15, 0.17], [0.15, 0.2], [0.12, 0.2]], 9), CLAY, { to: CLAY_LIGHT });
    p.add(G.cyl(0.016, 0.022, 0.3, 6, { base: true }), '#6a4830', { at: [0, 0.18, 0], to: '#a07850' });
    const crown = [['#3c7034', '#8cb44c'], ['#346a36', '#7ca848']];
    for (const [u, v, w, r] of [[0, 0.6, 0, 0.18], [-0.1, 0.53, 0.06, 0.12], [0.1, 0.54, 0.05, 0.13]]) clump(p, u, v, w, r, crown, rand, 0.95);
    for (let i = 0; i < 7; i++) {
      const a = (rand() - 0.5) * 2.4,
        e = rand() * 1.3 - 0.4;
      p.add(G.ico(0.025, 0), '#e87818', { at: [0.2 * Math.sin(a) * Math.cos(e), 0.57 + 0.18 * Math.sin(e), 0.05 + 0.17 * Math.cos(a) * Math.cos(e)], to: '#ffc04c' });
    }
  });
}

/** One of the cats that live among the ruins, sitting. */
export function cat(b, x, y, z, tone, turn = 0) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    p.add(G.lathe([[0.03, 0], [0.036, 0.022], [0.018, 0.075], [0, 0.08]], 6), tone, { to: mix(tone, '#ffffff', 0.25), scale: [0.8, 1, 1.1] });
    p.add(G.ico(0.02, 0), tone, { at: [0, 0.092, 0.012] });
    for (const s of [-1, 1]) p.add(G.cone(0.008, 0.018, 3), tone, { at: [s * 0.011, 0.114, 0.01] });
    p.add(G.tube([[0.02, 0.01, -0.02], [0.05, 0.012, 0.0], [0.045, 0.012, 0.03]], 0.006, 4, 3), tone);
  });
}

/** Pigeons pecking about in a loose flock. */
export function pigeons(b, x, y, z, n, rand) {
  for (let i = 0; i < n; i++)
    b.sub({ at: [x + (rand() - 0.5) * 0.7, y, z + (rand() - 0.5) * 0.26], rot: [0, rand() * 6.3, 0] }, (p) => {
      p.add(G.ico(0.02, 0), '#6c7484', { at: [0, 0.024, 0], scale: [1.5, 0.9, 0.8], to: '#b4bccc' });
      p.add(G.ico(0.009, 0), '#4c5c6c', { at: [0.028, 0.042, 0], to: '#88a89c' });
    });
}

/** The cast-iron drinking fountain with its curved nose, always running. */
export function nasone(b, x, z) {
  b.add(G.lathe([[0.062, 0], [0.066, 0.03], [0.052, 0.05], [0.05, 0.27], [0.06, 0.285], [0.05, 0.31], [0.03, 0.345], [0, 0.36]], 10), '#4c5c58', { at: [x, 0, z], to: '#9cb0a8' });
  b.add(G.tube([[x, 0.21, z + 0.045], [x, 0.225, z + 0.1], [x, 0.18, z + 0.12]], 0.011, 5, 5), '#4c5c58', { to: '#9cb0a8' });
  b.add(G.cyl(0.005, 0.007, 0.16, 5, { base: true }), '#c8ecf4', { at: [x, 0.02, z + 0.122], to: '#ffffff' });
  b.add(G.cyl(0.075, 0.08, 0.025, 12, { base: true }), '#8c8478', { at: [x, 0, z + 0.12], to: '#d0c4b0' });
  b.add(G.cyl(0.055, 0.055, 0.006, 10), '#6cb8cc', { at: [x, 0.026, z + 0.12] });
}
