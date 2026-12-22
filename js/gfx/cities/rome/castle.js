/**
 * Castel Sant'Angelo: the square curtain wall with its four bastions, Hadrian's
 * great drum of tufa and brick under corbelled battlements, the papal rooms with
 * their loggia, the bronze archangel, and the bridge of Bernini's angels that
 * leads to the gate. The drum stands on the origin, the bridge runs towards +z.
 * Uses kit.js, ./stonework.js, ./bronzes.js, ./surfaces.js and ../shared/.
 */
import { G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { ivy } from '../shared/plants.js';
import { box } from '../shared/streets.js';
import { archangel } from './bronzes.js';
import { DARK, PALE, STONE, TAU, TRIM, balustrade, column, cornice, opening, pierced, statue } from './stonework.js';
import { barrel, laid } from './surfaces.js';

const BRICK = '#96684c',
  LIGHT = '#dcb08c',
  TUFA = '#a88e6c',
  R = 1.0,
  WALL = 1.3, // from the middle to the curtain wall
  TOP = 1.72; // the walk round the drum

const ring = (n, from, fn) => {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    if (Math.cos(a) > from) fn([Math.sin(a), Math.cos(a)], a, i);
  }
};

// Merlons on small arches that lean out over the wall.
function battlements(b, r, y, n, size = 1) {
  barrel(b, 'opus', r + 0.075 * size, r + 0.075 * size, 0.09 * size, BRICK, { at: [0, y, 0], to: LIGHT });
  b.add(G.cyl(r + 0.095 * size, r + 0.095 * size, 0.018 * size, 40, { base: true, open: true }), STONE, { at: [0, y - 0.002, 0], to: TRIM });
  ring(n, -0.3, ([s, c], a, i) => {
    b.add(pane(0.036 * size, 0.1 * size), STONE, { at: [(r + 0.07 * size) * s, y - 0.05 * size, (r + 0.07 * size) * c], rot: [0, a, 0], to: TRIM });
    if (i % 2) return;
    b.sub({ at: [(r + 0.05 * size) * s, y + 0.09 * size, (r + 0.05 * size) * c], rot: [0, a, 0], scale: size }, (p) => {
      box(p, BRICK, 0, 0.05, 0, 0.11, 0.1, 0.055, LIGHT);
      box(p, STONE, 0, 0.107, 0, 0.13, 0.016, 0.075, TRIM);
    });
  });
}

function drumOf(b) {
  // the base of large travertine blocks and the rough tufa core
  barrel(b, 'travertine', R, R + 0.05, 0.5, STONE, { to: PALE });
  b.add(G.lathe([[R, 0.5], [R + 0.045, 0.51], [R + 0.045, 0.55], [R - 0.01, 0.57]], 40), STONE, { to: TRIM });
  barrel(b, 'opus', R - 0.02, R - 0.01, 0.62, TUFA, { at: [0, 0.55, 0], to: '#d2ae82' });
  barrel(b, 'opus', R - 0.02, R - 0.02, 0.5, BRICK, { at: [0, 1.15, 0], to: LIGHT });
  b.add(G.torus(R - 0.012, 0.018, 5, 44), STONE, { at: [0, 1.16, 0], rot: [Math.PI / 2, 0, 0], to: TRIM });
  // stumps of the lost marble facing, slits with stone frames, a papal shield
  ring(20, 0, ([s, c], a, i) => {
    const h = 0.05 + ((i * 7) % 5) * 0.028;
    b.add(G.box(0.12, h, 0.05, { base: true }), TUFA, { at: [(R - 0.005) * s, 0.56, (R - 0.005) * c], rot: [0, a, 0], to: '#dcbe94' });
    if (i % 3 === 0)
      b.sub({ at: [(R - 0.022) * s, 0.86 + (i % 2) * 0.42, (R - 0.022) * c], rot: [0, a, 0] }, (p) => {
        p.add(pane(0.085, 0.17), TRIM, { at: [0, 0, 0.012] });
        p.add(pane(0.042, 0.125), DARK, { at: [0, 0, 0.016] });
      });
    if (i % 2) b.add(pane(0.02, 0.02), '#5a3c2c', { at: [(R - 0.006) * s, 1.02 + ((i * 5) % 7) * 0.07, (R - 0.006) * c], rot: [0, a, 0] });
  });
  shield(b, 0, 1.36, R, 1);
  battlements(b, R - 0.02, TOP - 0.09, 52);
  b.add(G.cyl(R, R, 0.02, 40, { base: true }), '#a88c68', { at: [0, TOP - 0.02, 0], to: '#cfb48c' });
}

// The arms of a pope under tiara and keys.
function shield(b, x, y, z, s) {
  b.sub({ at: [x, y, z], scale: s }, (p) => {
    p.add(G.extrude([[-0.075, 0.07], [0.075, 0.07], [0.08, -0.02], [0.05, -0.08], [0, -0.115], [-0.05, -0.08], [-0.08, -0.02]], 0.03), STONE, { to: '#fff8ea' });
    p.add(G.extrude([[-0.05, 0.045], [0.05, 0.045], [0.052, -0.02], [0, -0.08], [-0.052, -0.02]], 0.01), '#9c4a3c', { at: [0, 0, 0.018], to: '#d88468' });
    p.add(G.lathe([[0.04, 0], [0.045, 0.03], [0.03, 0.07], [0, 0.085]], 8), '#dc9f2c', { at: [0, 0.075, 0], to: '#ffe48c' });
    for (const e of [-1, 1]) box(p, '#dc9f2c', e * 0.09, 0.03, 0, 0.014, 0.17, 0.012, '#ffe48c');
  });
}

function apartments(b) {
  const block = (x, y, z, w, h, d, shift) => laid(b, 'opus', G.box(w, h, d, { base: true }), '#a07052', { at: [x, y, z], to: '#e8c09c', shift });
  // the lower storey with the marble loggia over the gate
  block(0, TOP, -0.1, 1.24, 0.42, 1.0, 1);
  cornice(b, 0, TOP + 0.46, -0.1, 1.24, { d: 1.0, dentils: 24 });
  for (const x of [-0.5, -0.34, 0.34, 0.5]) opening(b, x, TOP + 0.13, 0.4, 0.075, 0.15, { hood: 1, lit: x === 0.34 });
  box(b, DARK, 0, TOP + 0.17, 0.36, 0.42, 0.28, 0.1, '#6a4c3a');
  for (const x of [-0.2, -0.067, 0.067, 0.2]) column(b, x, TOP + 0.02, 0.45, 0.014, 0.28, { seg: 7 });
  box(b, STONE, 0, TOP + 0.325, 0.44, 0.48, 0.05, 0.12, TRIM);
  b.add(G.prism(0.5, 0.09, 0.12), STONE, { at: [0, TOP + 0.35, 0.44], to: '#fff8ea' });
  balustrade(b, -0.22, 0.22, TOP, 0.52, 0.07, 9);
  // towers of the inner keep, each with its own battlements
  for (const x of [-0.42, 0.42]) {
    block(x, TOP + 0.46, -0.24, 0.3, 0.26, 0.6, x);
    cornice(b, x, TOP + 0.75, -0.24, 0.3, { d: 0.6, s: 0.8 });
    opening(b, x, TOP + 0.52, 0.06, 0.07, 0.12, { hood: 1 });
    for (const u of [-0.12, -0.04, 0.04, 0.12]) box(b, BRICK, x + u, TOP + 0.785, 0.05, 0.045, 0.06, 0.04, LIGHT);
  }
  block(0, TOP + 0.46, -0.14, 0.56, 0.42, 0.62, 3);
  cornice(b, 0, TOP + 0.92, -0.14, 0.56, { d: 0.62, dentils: 12 });
  for (const x of [-0.17, 0, 0.17]) opening(b, x, TOP + 0.6, 0.17, 0.08, 0.17, { hood: x ? 1 : 2, round: !x, lit: x < 0 });
  shield(b, 0, TOP + 0.84, 0.18, 0.5);
  for (let i = 0; i < 6; i++) box(b, BRICK, (i - 2.5) * 0.105, TOP + 0.955, 0.15, 0.055, 0.07, 0.045, LIGHT);
  // the bell of the condemned and the archangel on his pedestal
  for (const e of [-0.055, 0.055]) box(b, STONE, 0.2 + e, TOP + 1.0, -0.05, 0.022, 0.17, 0.03, TRIM);
  box(b, TRIM, 0.2, TOP + 1.09, -0.05, 0.15, 0.022, 0.04);
  b.add(G.lathe([[0.04, 0], [0.028, 0.025], [0.022, 0.06], [0, 0.07]], 8), '#5a4a2c', { at: [0.2, TOP + 1.005, -0.05], to: '#c8a050' });
  box(b, STONE, -0.02, TOP + 1.0, -0.14, 0.24, 0.17, 0.24, TRIM);
  box(b, STONE, -0.02, TOP + 1.09, -0.14, 0.28, 0.025, 0.28, '#fff8ea');
  b.sub({ at: [-0.02, TOP + 1.1, -0.14], scale: 0.66 }, archangel);
}

function bastions(b, rand) {
  for (const [x, z, turn] of [[0, WALL, 0], [-WALL, 0, Math.PI / 2], [WALL, 0, Math.PI / 2]]) {
    laid(b, 'opus', G.box(2.5, 0.5, 0.18, { base: true }), BRICK, { at: [x, 0, z], rot: [0, turn, 0], to: LIGHT, shift: x + z });
    b.sub({ at: [x, 0, z], rot: [0, turn, 0] }, (p) => {
      box(p, STONE, 0, 0.05, 0, 2.5, 0.1, 0.23, PALE);
      box(p, STONE, 0, 0.49, 0, 2.5, 0.03, 0.24, TRIM);
      for (let i = 0; i < 12; i++) {
        if (!turn && Math.abs(i - 5.5) < 1.6) continue;
        box(p, BRICK, ((i + 0.5) / 12 - 0.5) * 2.2, 0.55, 0.03, 0.1, 0.1, 0.09, '#f0cfa4');
      }
    });
  }
  for (const s of [-1, 1])
    for (const e of [-1, 1])
      b.sub({ at: [s * WALL, 0, e * WALL] }, (p) => {
        barrel(p, 'opus', 0.31, 0.38, 0.58, BRICK, { to: LIGHT, seg: 18 });
        p.add(G.torus(0.322, 0.022, 5, 20), STONE, { at: [0, 0.46, 0], rot: [Math.PI / 2, 0, 0], to: TRIM });
        p.add(G.cyl(0.4, 0.42, 0.07, 18, { base: true, open: true }), STONE, { to: PALE });
        battlements(p, 0.31, 0.6, 20, 0.9);
        p.add(G.cyl(0.33, 0.33, 0.012, 16, { base: true }), '#a88c68', { at: [0, 0.66, 0] });
        if (e < 0) return;
        p.add(pane(0.05, 0.13), DARK, { at: [0, 0.3, 0.345], rot: [-0.12, 0, 0] });
        shield(p, 0, 0.29, 0.372, 0.55);
      });
  b.sub({ at: [-0.78, 0.02, WALL + 0.12], scale: 1.6 }, (p) => ivy(p, 0, 0, 0, 0.2, 0.26, rand));
  // the gate
  box(b, STONE, 0, 0.35, WALL + 0.03, 0.56, 0.7, 0.24, PALE);
  b.add(archPane(0.36, 0.46), TRIM, { at: [0, 0, WALL + 0.154] });
  b.add(archPane(0.27, 0.41), DARK, { at: [0, 0, WALL + 0.158], to: '#5c4030' });
  for (const e of [-1, 1]) box(b, STONE, e * 0.23, 0.31, WALL + 0.165, 0.055, 0.62, 0.05, TRIM);
  cornice(b, 0, 0.7, WALL + 0.06, 0.56, { d: 0.26, dentils: 11 });
  shield(b, 0, 0.55, WALL + 0.17, 0.6);
}

// The bridge widens towards the viewer, so that every angel can be seen: they
// carry the instruments of the Passion, Peter and Paul stand at the far end.
function bridge(b) {
  const from = WALL + 0.16,
    long = 1.0,
    near = 1.0,
    far = 0.4;
  const deck = G.extrude([[-far, 0], [far, 0], [near, -long], [-near, -long]], 0.03);
  deck.rotateX(-Math.PI / 2);
  clad(b, 'travertine', deck, '#c4b294', { at: [0, 0.015, from], to: '#e8dac0' });
  const turn = Math.atan2(near - far, long),
    l = Math.hypot(near - far, long);
  for (const s of [-1, 1]) {
    b.sub({ at: [(s * (near + far)) / 2 + s * 0.04, 0, from + long / 2], rot: [0, s * turn, 0] }, (p) => {
      box(p, STONE, 0, 0.035, 0, 0.07, 0.07, l, PALE);
      box(p, STONE, 0, 0.16, 0, 0.08, 0.025, l, TRIM);
      for (let i = 0; i < 11; i++) p.add(G.box(0.012, 0.08, 0.012), '#4a4440', { at: [0, 0.11, (i / 10 - 0.5) * (l - 0.1)] });
    });
    for (let i = 0; i < 3; i++) {
      const k = 0.06 + i * 0.42,
        x = s * (far + (near - far) * k + 0.04),
        z = from + long * k;
      box(b, STONE, x, 0.13, z, 0.15, 0.26, 0.15, PALE);
      box(b, STONE, x, 0.27, z, 0.18, 0.025, 0.18, TRIM);
      statue(b, x, 0.283, z, 0.38, { arm: i % 2 ? s : -s, wings: i > 0, staff: i === 1, turn: -s * 0.4, seg: 8 });
    }
  }
}

export function castle(b, rand) {
  clad(b, 'setts', G.box(2.6, 0.02, 2.6, { base: true }), '#a89880');
  bastions(b, rand);
  drumOf(b);
  apartments(b);
  bridge(b);
}

/** The covered wall that runs from the castle towards the Vatican. */
export function passage(b, w) {
  clad(b, 'opus', pierced(w, 0.62, 0.2, Array.from({ length: Math.round(w / 0.42) }, (_, i, n = Math.round(w / 0.42)) => [((i + 0.5) / n - 0.5) * w, 0.24, 0.4])), BRICK, { to: LIGHT });
  box(b, DARK, 0, 0.2, -0.09, w, 0.4, 0.01, '#7a5640');
  box(b, STONE, 0, 0.63, 0, w, 0.03, 0.26, TRIM);
  const n = Math.round(w / 0.16);
  for (let i = 0; i < n; i++) box(b, BRICK, ((i + 0.5) / n - 0.5) * w, 0.69, 0.07, 0.09, 0.09, 0.06, LIGHT);
}
