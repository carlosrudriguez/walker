/**
 * Saint Peter's Basilica: Maderno's front with its giant columns, portals,
 * loggias, carved dedication, clocks and the row of apostles; the nave and
 * transepts behind; and Michelangelo's dome on its ring of paired columns. The
 * square in front is in ./colonnade.js. The front stands on z = 0, centred on
 * the middle door. Uses kit.js, ./stonework.js, ./surfaces.js and ../shared/.
 */
import { G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { DARK, GOLD, GOLD_LIGHT, LEAD, LEAD_LIGHT, PALE, STONE, TRIM, balustrade, column, cornice, cross, cupola, opening, pediment, shell, statue, TAU } from './stonework.js';
import { PETER, signboard } from './surfaces.js';

const W = 4.0,
  BASE = 0.12, // top of the steps
  ORDER = 1.02, // height of the giant columns
  ATTIC = BASE + ORDER + 0.2,
  TOP = ATTIC + 0.32;
const FRONT = 0.06, // the middle stands forward of the wings
  DOME = -1.75;
const wall = (b, x, y, z, w, h, d) => clad(b, 'travertine', G.box(w, h, d), STONE, { at: [x, y, z], to: PALE });

function portal(b, x, z, w, h) {
  b.add(pane(w + 0.06, h + 0.04), TRIM, { at: [x, BASE + h / 2, z + 0.004] });
  b.add(pane(w, h), '#5a3a28', { at: [x, BASE + h / 2, z + 0.008], to: DARK });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(pane(w * 0.34, h * 0.24), '#8a5c3a', { at: [x + s * w * 0.23, BASE + h * (0.18 + i * 0.3), z + 0.011], to: '#a8764c' });
  cornice(b, x, BASE + h + 0.08, z + 0.02, w + 0.1, { d: 0.05, s: 0.6 });
}

// Loggia window with its balcony; the middle one carries the papal drape.
function loggia(b, x, z, blessing) {
  const y = BASE + 0.58;
  opening(b, x, y, z, 0.15, 0.27, { hood: blessing || Math.abs(x) > 0.6 ? 2 : 3, round: blessing, sill: false, e: 0.022 });
  balustrade(b, x - 0.13, x + 0.13, y - 0.02, z + 0.055, 0.08, 6);
  box(b, STONE, x, y - 0.035, z + 0.03, 0.32, 0.03, 0.09, TRIM);
  if (!blessing) return;
  b.add(pane(0.24, 0.17), '#7c1420', { at: [x, y - 0.045, z + 0.082], to: '#c43038' });
  b.add(pane(0.24, 0.016), GOLD_LIGHT, { at: [x, y - 0.12, z + 0.086] });
  b.add(pane(0.05, 0.07), GOLD, { at: [x, y - 0.04, z + 0.086], to: GOLD_LIGHT });
}

function clock(b, x) {
  const y = TOP + 0.2,
    z = -0.04;
  wall(b, x, TOP + 0.13, z - 0.06, 0.42, 0.24, 0.12);
  for (const s of [-1, 1]) b.add(G.tube([[x + s * 0.2, TOP + 0.02, z + 0.02], [x + s * 0.27, TOP + 0.09, z + 0.02], [x + s * 0.2, TOP + 0.22, z + 0.02]], 0.026, 6, 5), STONE, { to: TRIM });
  b.add(G.cyl(0.125, 0.125, 0.03, 20), TRIM, { at: [x, y, z + 0.01], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.098, 0.098, 0.034, 20), '#24406a', { at: [x, y, z + 0.012], rot: [Math.PI / 2, 0, 0] });
  b.add(G.torus(0.1, 0.012, 5, 20), GOLD, { at: [x, y, z + 0.028], to: GOLD_LIGHT });
  for (let i = 0; i < 12; i++) b.add(pane(0.008, 0.022), GOLD_LIGHT, { at: [x + 0.078 * Math.sin((i * TAU) / 12), y + 0.078 * Math.cos((i * TAU) / 12), z + 0.031], rot: [0, 0, (-i * TAU) / 12] });
  // ten to two
  for (const [a, l] of [[-1.04, 0.066], [0.95, 0.048]]) b.add(pane(0.01, l), '#fff4d8', { at: [x + (l / 2) * Math.sin(a), y + (l / 2) * Math.cos(a), z + 0.034], rot: [0, 0, -a] });
  // tiara and keys above, on a curved gable
  b.add(G.extrude([[-0.2, 0], [0.2, 0], [0.14, 0.06], [0, 0.09], [-0.14, 0.06]], 0.1), STONE, { at: [x, TOP + 0.34, z - 0.02], to: TRIM });
  b.add(G.lathe([[0.045, 0], [0.055, 0.03], [0.045, 0.08], [0.02, 0.12], [0, 0.13]], 8), GOLD, { at: [x, TOP + 0.42, z - 0.02], to: GOLD_LIGHT });
}

function front(b) {
  // the long flight of steps, with Peter and Paul at its ends
  for (let i = 0; i < 6; i++) box(b, '#b8a68c', 0, 0.01 + i * 0.02, 0.62 - i * 0.075, 3.5 - i * 0.05, 0.02, 0.9 - i * 0.05, i % 2 ? '#f4e8d2' : '#e0cfb4');
  for (const s of [-1, 1]) {
    wall(b, s * 1.86, 0.13, 0.62, 0.2, 0.26, 0.2);
    box(b, STONE, s * 1.86, 0.27, 0.62, 0.24, 0.03, 0.24, TRIM);
    statue(b, s * 1.86, 0.285, 0.62, 0.32, { arm: s, staff: s > 0, seg: 9 });
  }
  wall(b, 0, ATTIC / 2, -0.3, W, ATTIC, 0.6);
  wall(b, 0, ATTIC / 2, -0.12, 1.62, ATTIC, 0.36);
  box(b, STONE, 0, BASE + 0.03, -0.27, W + 0.06, 0.06, 0.64, TRIM);
  // giant order: four columns under the pediment, two either side, pilasters at the ends
  for (const x of [-1.3, -1.0, -0.62, -0.22, 0.22, 0.62, 1.0, 1.3]) column(b, x, BASE, (Math.abs(x) < 0.7 ? FRONT : 0) + 0.075, 0.052, ORDER, { seg: 12 });
  for (const x of [-1.95, -1.52, 1.52, 1.95]) {
    box(b, STONE, x, BASE + ORDER / 2, 0.01, 0.1, ORDER, 0.04, TRIM);
    box(b, STONE, x, BASE + ORDER - 0.06, 0.018, 0.13, 0.12, 0.05, TRIM);
    box(b, STONE, x, BASE + 0.03, 0.02, 0.13, 0.06, 0.06, TRIM);
  }
  // five portals and nine loggias; reliefs in between; the two great side arches
  portal(b, 0, FRONT, 0.2, 0.42);
  for (const x of [-0.42, 0.42]) portal(b, x, FRONT, 0.15, 0.36);
  for (const x of [-0.81, 0.81]) portal(b, x, 0, 0.18, 0.4);
  for (const x of [-1.15, 1.15]) opening(b, x, BASE + 0.12, 0, 0.12, 0.26, { hood: 1, round: true });
  for (const x of [0, -0.42, 0.42]) loggia(b, x, FRONT, !x);
  for (const x of [-1.735, -1.15, -0.81, 0.81, 1.15, 1.735]) loggia(b, x, 0);
  for (const x of [-1.735, 1.735]) {
    b.add(archPane(0.3, 0.5), TRIM, { at: [x, BASE, 0.005] });
    b.add(archPane(0.23, 0.46), '#8c6a4c', { at: [x, BASE, 0.009], to: '#4c3830' });
    b.add(archPane(0.1, 0.2), '#ffd890', { at: [x, BASE, 0.012], to: '#d88c48' });
  }
  for (const x of [-0.42, 0.42]) box(b, STONE, x, BASE + 0.48, FRONT + 0.004, 0.16, 0.05, 0.016, TRIM);

  // entablature with the dedication, pediment with the arms of Paul V
  const y = BASE + ORDER;
  wall(b, 0, y + 0.1, -0.24, W + 0.05, 0.2, 0.62);
  wall(b, 0, y + 0.1, 0.02, 1.66, 0.2, 0.26);
  signboard(b, PETER, 1.6, 0.085, [0, y + 0.095, 0.154], '#fff2de');
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.add(pane(0.05, 0.05), i % 2 ? '#d8c4a4' : '#bca688', { at: [s * (0.95 + i * 0.12), y + 0.095, 0.074] });
  for (const s of [-1, 1]) cornice(b, s * 1.43, y + 0.2, 0.05, 1.16, { d: 0.1, dentils: 22 });
  cornice(b, 0, y + 0.2, 0.12, 1.68, { d: 0.1, dentils: 32 });
  pediment(b, 0, y + 0.21, 0.13, 1.72, 0.29, 0.3, { size: 0.034 });
  b.add(G.sphere(1, 10, 7), STONE, { at: [0, y + 0.33, 0.135], scale: [0.07, 0.085, 0.03], to: TRIM });
  b.add(G.lathe([[0.03, 0], [0.036, 0.02], [0.012, 0.07], [0, 0.075]], 7), GOLD, { at: [0, y + 0.4, 0.14], to: GOLD_LIGHT });
  for (const s of [-1, 1]) {
    b.add(G.tube([[s * 0.09, y + 0.27, 0.14], [s * 0.2, y + 0.31, 0.14], [s * 0.28, y + 0.26, 0.14]], 0.02, 5, 5), STONE, { to: TRIM });
    statue(b, s * 0.36, y + 0.235, 0.14, 0.11, { arm: s });
  }

  // attic with its windows, then the balustrade
  wall(b, 0, ATTIC + 0.16, -0.3, W - 0.02, 0.32, 0.56);
  for (let i = -7; i <= 7; i++) if (Math.abs(i) > 2) opening(b, i * 0.255, ATTIC + 0.09, -0.02, 0.105, 0.13, { hood: i % 2 ? 2 : 3, e: 0.018 });
  for (const x of [-1.95, -1.52, -1.0, 1.0, 1.52, 1.95]) box(b, STONE, x, ATTIC + 0.15, -0.014, 0.09, 0.3, 0.024, TRIM);
  cornice(b, 0, TOP + 0.01, -0.04, W, { d: 0.08, s: 0.9 });
  balustrade(b, -1.5, 1.5, TOP + 0.02, -0.04, 0.1, 54);
  for (const x of [-1.75, 1.75]) clock(b, x);
  // Christ with the cross, the Baptist and eleven apostles
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.235;
    box(b, STONE, x, TOP + 0.075, -0.04, 0.075, 0.13, 0.07, TRIM);
    statue(b, x, TOP + 0.14, -0.04, i ? 0.24 : 0.28, { arm: i ? (i % 3 ? 0 : i % 2 ? 1 : -1) : 1, staff: i % 2 === 0, turn: -i * 0.07 });
  }
}

// Nave, transepts and the terrace of the roof.
function church(b) {
  wall(b, 0, 0.75, -1.9, 2.7, 1.5, 2.7);
  clad(b, 'coppi', G.prism(2.1, 0.22, 2.2), '#a86a4c', { at: [0, 1.6, -1.6], to: '#d89c78' });
  for (const s of [-1, 1]) {
    wall(b, s * 1.6, 0.7, DOME, 1.1, 1.4, 1.5);
    clad(b, 'travertine', G.cyl(0.62, 0.62, 1.4, 18, { base: true, open: true }), STONE, { at: [s * 2.05, 0, DOME], to: PALE });
    b.add(G.cyl(0.68, 0.66, 0.06, 18, { base: true }), STONE, { at: [s * 2.05, 1.4, DOME], to: TRIM });
    clad(b, 'copper', G.lathe(shell(0.63, 0.34, 6, 1.5), 18), LEAD, { at: [s * 2.05, 1.46, DOME], to: LEAD_LIGHT, wrap: [4, 0.8] });
    b.add(G.cyl(0.05, 0.06, 0.12, 8, { base: true }), STONE, { at: [s * 2.05, 1.78, DOME], to: TRIM });
    box(b, STONE, s * 1.6, 1.43, DOME, 1.14, 0.06, 1.56, TRIM);
    for (const a of [-0.5, 0.15, 0.8]) b.sub({ at: [s * 2.05, 0, DOME], rot: [0, s * a, 0] }, (p) => {
      opening(p, 0, 0.42, 0.62, 0.15, 0.34, { hood: 2 });
      opening(p, 0, 1.08, 0.62, 0.12, 0.13, { e: 0.018 });
      box(p, STONE, 0.17, 0.7, 0.615, 0.06, 1.36, 0.03, TRIM);
    });
    // the two smaller domes over the side aisles
    b.sub({ at: [s * 1.12, 1.62, -0.92] }, (p) => cupola(p, { r: 0.26, drum: 0.26, sides: 8, rise: 0.29 }));
  }
}

function dome(b) {
  b.sub({ at: [0, 1.6, DOME] }, (p) => {
    clad(p, 'travertine', G.cyl(1.12, 1.16, 0.16, 32, { base: true }), STONE, { to: PALE });
    p.add(G.cyl(1.15, 1.13, 0.03, 32, { base: true }), TRIM, { at: [0, 0.16, 0] });
    // drum: sixteen windows between buttresses of paired columns
    clad(p, 'travertine', G.cyl(0.88, 0.88, 0.66, 32, { base: true, open: true }), STONE, { at: [0, 0.18, 0], to: PALE });
    for (let i = 0; i < 16; i++) {
      const a = (i * TAU) / 16;
      if (Math.cos(a) < -0.2) continue;
      p.sub({ rot: [0, a, 0] }, (q) => opening(q, 0, 0.27, 0.872, 0.14, 0.34, { hood: i % 2 ? 3 : 2, e: 0.024 }));
      p.sub({ rot: [0, a + TAU / 32, 0] }, (q) => {
        box(q, STONE, 0, 0.5, 0.95, 0.13, 0.64, 0.17, PALE);
        for (const e of [-0.05, 0.05]) column(q, e, 0.18, 1.04, 0.026, 0.56, { seg: 8, leafy: false });
        box(q, STONE, 0, 0.785, 0.99, 0.21, 0.09, 0.22, TRIM);
        box(q, TRIM, 0, 0.84, 0.99, 0.25, 0.03, 0.26);
        // attic above, with a garland under a small ledge
        box(q, PALE, 0, 0.96, 0.885, 0.1, 0.2, 0.05, TRIM);
      });
      p.sub({ rot: [0, a, 0] }, (q) => {
        q.add(G.tube([[-0.1, 1.02, 0.9], [-0.05, 0.965, 0.905], [0, 0.945, 0.905], [0.05, 0.965, 0.905], [0.1, 1.02, 0.9]], 0.016, 4, 3), STONE, { to: TRIM });
        q.add(G.ico(0.02, 0), TRIM, { at: [0, 0.99, 0.9] });
      });
    }
    p.add(G.lathe([[0.88, 0.82], [0.95, 0.83], [0.95, 0.86], [0.885, 0.87], [0.885, 1.06], [0.93, 1.07], [0.93, 1.1], [0.88, 1.12]], 36), STONE, { to: '#fff6e6' });
    // the shell: sixteen ribs, three rows of dormers
    p.sub({ at: [0, 1.1, 0] }, (q) => {
      const R = 0.88,
        RISE = 1.2;
      const g = G.lathe(shell(R, RISE, 10, 1.31), 40);
      g.rotateY(Math.PI);
      clad(q, 'copper', g, LEAD, { to: LEAD_LIGHT, wrap: [8, 2.4] });
      for (let i = 0; i < 16; i++) {
        const a = ((i + 0.5) * TAU) / 16;
        if (Math.cos(a) < -0.1) continue;
        q.add(G.tube(shell(R * 1.01, RISE, 10, 1.31).map(([u, v]) => [u * Math.sin(a), v, u * Math.cos(a)]), 0.024, 9, 4), '#8ba0b2', { to: '#e4edf2' });
        const m = (i * TAU) / 16;
        for (const [k, s] of [[0.26, 1], [0.6, 0.86], [0.93, 0.66]]) {
          const u = R * Math.cos(k);
          q.sub({ at: [u * Math.sin(m), RISE * Math.sin(k), u * Math.cos(m)], rot: [0, m, 0], scale: s }, (d) => {
            box(d, STONE, 0, 0.03, -0.01, 0.085, 0.1, 0.09, TRIM);
            d.add(pane(0.045, 0.062), DARK, { at: [0, 0.028, 0.037] });
            d.add(G.prism(0.115, 0.05, 0.1), '#7f95a8', { at: [0, 0.08, -0.005], to: '#dfe9ef' });
          });
        }
      }
      lantern(q, RISE * Math.sin(1.31) - 0.02);
    });
  });
}

function lantern(b, y) {
  b.add(G.cyl(0.26, 0.28, 0.05, 20, { base: true }), STONE, { at: [0, y, 0], to: TRIM });
  for (let i = -3; i <= 3; i++) b.add(G.box(0.012, 0.045, 0.012), TRIM, { at: [0.255 * Math.sin(i * 0.45), y + 0.07, 0.255 * Math.cos(i * 0.45)] });
  b.add(G.torus(0.255, 0.008, 4, 24), TRIM, { at: [0, y + 0.095, 0], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.115, 0.115, 0.3, 10, { base: true, open: true }), '#7a5640', { at: [0, y + 0.05, 0], to: '#d49a5c' });
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * TAU) / 8;
    b.sub({ at: [0, y, 0], rot: [0, a, 0] }, (p) => {
      box(p, STONE, 0, 0.2, 0.14, 0.05, 0.3, 0.06, PALE);
      for (const e of [-0.021, 0.021]) p.add(G.cyl(0.011, 0.013, 0.28, 5, { base: true, open: true }), TRIM, { at: [e, 0.05, 0.185] });
      box(p, TRIM, 0, 0.35, 0.16, 0.08, 0.035, 0.1);
      p.add(G.lathe([[0.02, 0], [0.01, 0.03], [0.016, 0.05], [0.004, 0.1], [0, 0.11]], 6), STONE, { at: [0, 0.4, 0.19], to: TRIM });
    });
  }
  b.add(G.cyl(0.235, 0.215, 0.035, 18, { base: true }), TRIM, { at: [0, y + 0.365, 0] });
  b.add(G.lathe([[0.17, 0], [0.13, 0.05], [0.07, 0.14], [0.035, 0.24], [0.03, 0.27]], 14), LEAD, { at: [0, y + 0.4, 0], to: LEAD_LIGHT });
  cross(b, 0, y + 0.66, 0, 0.36);
}

export function saintPeters(b) {
  front(b);
  church(b);
  dome(b);
}
