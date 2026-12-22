/**
 * Street furniture of Paris: the Guimard Métro entrance, newspaper kiosk,
 * Morris column, Wallace fountain, lamps, benches, plane trees in their iron
 * grates and small cars for the avenues. Everything stands on `y` or on the
 * ground at y = 0 and faces +z. Uses kit.js, ./forms.js, ./materials.js and
 * ../shared/.
 */
import { G } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { bough, clump, loose } from '../shared/plants.js';
import { box } from '../shared/streets.js';
import { TAU, bar, frustum, ovoid } from './forms.js';
import { iron, poster, sign, thin } from './materials.js';

const [GREEN, GREEN_HI] = ['#1f4436', '#4a8468'],
  GOLD = '#e0b860',
  LAMP = '#ffdf9c';

/** A car seen from the pavement, heading along angle `a`, tipped by `slope`. */
export function car(b, x, y, z, a, tone, slope = 0) {
  b.sub({ at: [x, y, z], rot: [slope * Math.sin(a), a, 0] }, (p) => {
    p.add(G.extrude([[-0.17, 0.035], [0.17, 0.035], [0.17, 0.08], [0.1, 0.095], [-0.13, 0.1], [-0.17, 0.085]], 0.13), tone, { to: mix(tone, '#ffffff', 0.25) });
    p.add(G.extrude([[-0.12, 0.095], [0.085, 0.09], [0.035, 0.148], [-0.085, 0.148]], 0.112), '#2c3848', { to: '#8ca0b8' });
    p.add(G.box(0.11, 0.012, 0.114), tone, { at: [-0.026, 0.15, 0], to: mix(tone, '#ffffff', 0.35) });
    for (const u of [-0.1, 0.1]) for (const s of [-1, 1]) thin(p, G.cyl(0.034, 0.034, 0.02, 9), '#23242a', { at: [u, 0.034, s * 0.06], rot: [Math.PI / 2, 0, 0], to: '#5a5c64' });
    for (const s of [-1, 1]) {
      thin(p, G.box(0.01, 0.02, 0.028), '#fff2c4', { at: [0.17, 0.07, s * 0.045] });
      thin(p, G.box(0.01, 0.018, 0.028), '#d83a2c', { at: [-0.171, 0.072, s * 0.045] });
    }
  });
}

export function lamp(b, x, z, { y = 0, h = 0.95, twin = false } = {}) {
  const [c, to] = ['#24342e', '#54705f'];
  b.sub({ at: [x, y, z] }, (p) => {
    p.add(G.lathe([[0.05, 0], [0.05, 0.03], [0.034, 0.05], [0.036, 0.13], [0.022, 0.16], [0.026, 0.19], [0.014, 0.22], [0.011, h * 0.92], [0.02, h * 0.94], [0.022, h]], 6), c, { to });
    if (twin) {
      for (const s of [-1, 1]) p.add(G.tube([[0, h * 0.8, 0], [s * 0.07, h * 0.76, 0], [s * 0.13, h * 0.82, 0], [s * 0.13, h * 0.88, 0]], 0.008, 7, 4), c, { to });
    } else p.add(G.box(0.12, 0.01, 0.01), c, { at: [0, h * 0.86, 0], to });
    for (const [u, v] of twin ? [[-0.13, h * 0.88], [0.13, h * 0.88], [0, h]] : [[0, h]]) {
      p.add(G.cyl(0.046, 0.026, 0.085, 6, { base: true }), LAMP, { at: [u, v, 0], mat: 'glow' });
      for (const e of [-1, 1]) thin(p, bar([u + e * 0.022, v, 0.02], [u + e * 0.04, v + 0.085, 0.034], 0.004, 3), c);
      p.add(G.lathe([[0.058, 0], [0.04, 0.025], [0.02, 0.04], [0.008, 0.075], [0, 0.08]], 6), c, { at: [u, v + 0.085, 0], to });
    }
  });
}

export function metro(b, x, z) {
  const [c, to] = ['#28543f', '#6aa584'];
  b.sub({ at: [x, 0, z] }, (p) => {
    // the stairwell: a dark opening with its steps
    box(p, '#d8ccb6', 0, 0.02, 0, 0.72, 0.04, 0.94, '#f6ecd8');
    thin(p, G.box(0.5, 0.005, 0.76), '#2c2a30', { at: [0, 0.042, 0.03] });
    for (let i = 0; i < 6; i++) thin(p, G.box(0.48, 0.006, 0.055), mix('#b8ae9e', '#2c2a30', i * 0.17), { at: [0, 0.045, 0.36 - i * 0.105] });
    // cast-iron rails with plant-like shields on three sides
    for (const s of [-1, 1]) iron(p, G.plane(0.86, 0.23), 1.1, [s * 0.32, 0.17, -0.02], { kind: 0, rot: [0, Math.PI / 2, 0], tone: c });
    iron(p, G.plane(0.64, 0.23), 0.8, [0, 0.17, -0.44], { kind: 0, tone: c });
    for (const [u, v] of [[-0.32, -0.44], [0, -0.44], [0.32, -0.44], [-0.32, 0], [0.32, 0]]) {
      p.add(G.lathe([[0.025, 0], [0.014, 0.05], [0.012, 0.2], [0.024, 0.26], [0.01, 0.3]], 6), c, { at: [u, 0.04, v], to });
    }
    for (const s of [-1, 1]) {
      thin(p, bar([s * 0.32, 0.29, -0.44], [s * 0.32, 0.29, 0.4], 0.012, 4), to);
      for (const v of [-0.22, 0.2]) thin(p, G.cyl(0.055, 0.04, 0.012, 7), to, { at: [s * 0.332, 0.18, v], rot: [0, 0, Math.PI / 2] });
      // the two lily stalks with their amber buds
      p.add(G.tube([[s * 0.32, 0.03, 0.42], [s * 0.335, 0.35, 0.42], [s * 0.3, 0.66, 0.42], [s * 0.33, 0.84, 0.43], [s * 0.255, 0.93, 0.45], [s * 0.2, 0.86, 0.47]], 0.017, 16, 5), c, { to });
      p.add(G.tube([[s * 0.33, 0.5, 0.42], [s * 0.4, 0.6, 0.42], [s * 0.36, 0.7, 0.42]], 0.009, 6, 4), c, { to });
      p.add(G.sphere(0.036, 8, 6), '#ff9a3c', { at: [s * 0.198, 0.83, 0.474], scale: [1, 1.35, 1], mat: 'glow' });
      p.add(G.cone(0.036, 0.04, 6), c, { at: [s * 0.2, 0.885, 0.47], to });
    }
    p.add(G.box(0.58, 0.115, 0.025), c, { at: [0, 0.68, 0.42], to });
    sign(p, 'METROPOLITAIN', 0.54, 0.0675 * 1.25, [0, 0.68, 0.435]);
    for (const s of [-1, 1]) thin(p, G.sphere(0.03, 7, 5), to, { at: [s * 0.3, 0.68, 0.43] });
    box(p, '#f4ecd8', 0, 0.35, -0.42, 0.26, 0.2, 0.02);
    thin(p, G.plane(0.22, 0.16), '#8cb4a0', { at: [0, 0.35, -0.408], to: '#e8e0b8' });
  });
}

export function morris(b, x, z, s = 1, turn = 0) {
  b.sub({ at: [x, 0, z], rot: [0, turn, 0], scale: s }, (p) => {
    p.add(G.lathe([[0.15, 0], [0.15, 0.05], [0.13, 0.07], [0.13, 0.12], [0.12, 0.13]], 14), GREEN, { to: GREEN_HI });
    p.add(G.cyl(0.115, 0.115, 0.5, 14, { base: true, open: true }), '#d8ccb0', { at: [0, 0.13, 0], to: '#f4ecd8' });
    for (let i = 0; i < 6; i++) {
      const a = -1.4 + i * 0.56;
      poster(p, (i * 5 + 2) % 16, 0.115, 0.175, [Math.sin(a) * 0.119, 0.5, Math.cos(a) * 0.119], [0, a, 0]);
      poster(p, (i * 3 + 7) % 16, 0.115, 0.175, [Math.sin(a) * 0.119, 0.27, Math.cos(a) * 0.119], [0, a, 0]);
    }
    p.add(G.lathe([[0.12, 0.63], [0.15, 0.65], [0.15, 0.69], [0.175, 0.705], [0.165, 0.73], [0.13, 0.75], [0.12, 0.81], [0.085, 0.88], [0.035, 0.925], [0.014, 0.94], [0.01, 1.02], [0, 1.03]], 14), GREEN, { to: GREEN_HI });
    for (let i = 0; i < 10; i++) {
      const a = -1.5 + i * 0.333;
      thin(p, G.cone(0.02, 0.045, 5, { base: true }), GREEN_HI, { at: [Math.sin(a) * 0.16, 0.71, Math.cos(a) * 0.16] });
      thin(p, G.box(0.014, 0.014, 0.01), GOLD, { at: [Math.sin(a) * 0.152, 0.67, Math.cos(a) * 0.152] });
    }
    p.add(G.sphere(0.022, 7, 5), GOLD, { at: [0, 1.035, 0] });
  });
}

export function kiosk(b, x, z, turn, rand) {
  b.sub({ at: [x, 0, z], rot: [0, turn, 0] }, (p) => {
    box(p, '#16302a', 0, 0.035, 0, 0.78, 0.07, 0.56, '#2c5446');
    box(p, GREEN, 0, 0.38, -0.08, 0.7, 0.64, 0.36, '#34644e');
    thin(p, G.plane(0.56, 0.34), '#4c3420', { at: [0, 0.5, 0.102], to: '#f0b45c' });
    p.add(G.box(0.62, 0.03, 0.2), GREEN_HI, { at: [0, 0.3, 0.17] });
    // the seller among the papers
    p.add(G.cone(0.055, 0.15, 7, { base: true }), '#2f4a78', { at: [0.05, 0.32, 0.08] });
    p.add(G.sphere(0.033, 7, 6), '#eab890', { at: [0.05, 0.485, 0.085] });
    thin(p, G.dome(0.037, 7, 3), '#5a3c28', { at: [0.05, 0.492, 0.08] });
    for (let i = 0; i < 9; i++) {
      poster(p, Math.floor(rand() * 16), 0.056, 0.084, [-0.255 + i * 0.064, 0.355, 0.19 + (i % 2) * 0.012], [-0.5, 0, 0]);
      poster(p, Math.floor(rand() * 16), 0.06, 0.09, [-0.27 + i * 0.0675, 0.235, 0.276], [-0.16, 0, 0]);
      if (i < 8) poster(p, Math.floor(rand() * 16), 0.06, 0.09, [-0.24 + i * 0.0685, 0.13, 0.29], [-0.16, 0, 0]);
    }
    box(p, GREEN, 0, 0.16, 0.2, 0.66, 0.2, 0.12, GREEN_HI);
    for (const s of [-1, 1]) {
      // open shutters hung with magazines
      p.add(G.box(0.2, 0.42, 0.018), GREEN, { at: [s * 0.44, 0.46, 0.13], rot: [0, -s * 0.5, 0], to: GREEN_HI });
      for (let i = 0; i < 6; i++) p.sub({ at: [s * 0.44, 0.46, 0.13], rot: [0, -s * 0.5, 0] }, (q) => poster(q, (i * 7 + (s > 0 ? 3 : 0)) % 16, 0.07, 0.105, [-0.045 + (i % 2) * 0.09, -0.13 + Math.floor(i / 2) * 0.13, 0.012]));
    }
    // canopy with a scalloped edge, frieze, sign and dome
    p.add(frustum(0.96, 0.82, 0.8, 0.6, 0.05), GREEN, { at: [0, 0.71, 0.04], to: GREEN_HI });
    for (let i = 0; i < 12; i++) thin(p, G.cyl(0.04, 0.04, 0.01, 8), i % 2 ? '#f0e6cc' : GREEN_HI, { at: [-0.44 + i * 0.08, 0.705, 0.452], rot: [Math.PI / 2, 0, 0] });
    box(p, GREEN, 0, 0.8, 0.02, 0.68, 0.1, 0.5, GREEN_HI);
    sign(p, 'PRESSE', 0.56, 0.075, [0, 0.8, 0.276]);
    p.add(frustum(0.72, 0.54, 0.34, 0.26, 0.1), GREEN, { at: [0, 0.85, 0.02], to: GREEN_HI });
    p.add(ovoid(0.16, 0.17, 12, 5), GREEN, { at: [0, 0.94, 0.02], to: GREEN_HI });
    for (let i = 0; i < 9; i++) thin(p, G.cone(0.016, 0.05, 4, { base: true }), GREEN_HI, { at: [-0.32 + i * 0.08, 0.85, 0.28] });
    p.add(G.lathe([[0.03, 0], [0.012, 0.03], [0.008, 0.13]], 6), GREEN, { at: [0, 1.1, 0.02], to: GREEN_HI });
    p.add(G.sphere(0.024, 7, 5), GOLD, { at: [0, 1.24, 0.02] });
    p.add(G.box(0.5, 0.014, 0.014), LAMP, { at: [0, 0.692, 0.13], mat: 'glow' });
  });
}

/** Four caryatids carry the dome of a Wallace fountain. */
export function wallace(b, x, z, y = 0) {
  b.sub({ at: [x, y, z], scale: 1.15 }, (p) => {
    p.add(G.lathe([[0.1, 0], [0.1, 0.04], [0.07, 0.06], [0.062, 0.22], [0.095, 0.25], [0.095, 0.28], [0.04, 0.285]], 8), GREEN, { to: GREEN_HI });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.6,
        [u, v] = [Math.cos(a) * 0.058, Math.sin(a) * 0.058];
      p.add(G.lathe([[0.02, 0], [0.014, 0.06], [0.017, 0.12], [0.006, 0.145]], 6), GREEN, { at: [u, 0.28, v], to: GREEN_HI });
      p.add(G.sphere(0.012, 6, 4), GREEN_HI, { at: [u, 0.435, v] });
    }
    thin(p, G.cyl(0.004, 0.004, 0.15, 4, { base: true }), '#d8f0f4', { at: [0, 0.28, 0] });
    p.add(G.lathe([[0.1, 0.445], [0.1, 0.47], [0.08, 0.49], [0.075, 0.52], [0.04, 0.565], [0.012, 0.585], [0.008, 0.64], [0, 0.65]], 10), GREEN, { to: GREEN_HI });
  });
}

export function bench(b, x, z, turn = 0) {
  b.sub({ at: [x, 0, z], rot: [0, turn, 0] }, (p) => {
    for (const v of [-0.05, 0, 0.05]) box(p, '#2f6a50', 0, 0.19, v, 0.66, 0.018, 0.04, '#5c9c7a');
    for (const v of [0.25, 0.31]) p.add(G.box(0.66, 0.045, 0.016), '#2f6a50', { at: [0, v, -0.085 - (v - 0.25) * 0.25], rot: [-0.2, 0, 0], to: '#5c9c7a' });
    for (const s of [-1, 1]) p.add(G.tube([[s * 0.27, 0, 0.07], [s * 0.27, 0.18, 0.06], [s * 0.27, 0.19, -0.06], [s * 0.27, 0.34, -0.11]], 0.012, 8, 4), '#20362e', { to: '#54705f' });
    for (const s of [-1, 1]) p.add(bar([s * 0.27, 0, -0.09], [s * 0.27, 0.19, -0.05], 0.012, 4), '#20362e');
  });
}

/** A pollarded plane: mottled trunk, knuckled limbs and a clipped crown. */
const LEAF = [['#4c7c34', '#a8c058'], ['#588a38', '#b6c862'], ['#447236', '#98b454']];
export function plane(b, x, z, s, rand, { y = 0, grate = true, tones = LEAF } = {}) {
  const lean = (rand() - 0.5) * 0.08,
    h = 0.62 * s;
  bough(b, [x, y, z], [x + lean, y + h, z], 0.05 * s, 0.036 * s, 7, ['#9a8a70', '#d0c4a8']);
  for (let i = 0; i < 5; i++) thin(b, G.ico(0.018 * s, 0), i % 2 ? '#e4dcc0' : '#7c7058', { at: [x + lean * 0.5 + (rand() - 0.5) * 0.04 * s, y + h * (0.15 + i * 0.17), z + 0.036 * s], scale: [1, 1.7, 0.5] });
  const spots = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + rand() * 0.8 + 0.4,
      [u, v] = [Math.cos(a) * 0.2 * s, Math.sin(a) * 0.15 * s],
      top = 0.84 + rand() * 0.14;
    bough(b, [x + lean, y + h - 0.03, z], [x + lean + u, y + top * s, z + v], 0.024 * s, 0.013 * s, 4, ['#9a8a70', '#d0c4a8']);
    spots.push([x + lean + u * 1.12, y + (top + 0.12) * s, z + v, (0.21 + rand() * 0.04) * s, 0.94]);
  }
  spots.push([x + lean, y + 1.22 * s, z, 0.24 * s, 0.9]);
  for (const [u, v, w, r, tall] of spots) clump(b, u, v, w, r, tones, rand, tall);
  loose(b, spots, 32, 0.022 * s + 0.004, tones, rand);
  if (!grate) return;
  thin(b, G.cyl(0.17, 0.17, 0.008, 12), '#5a5048', { at: [x, y + 0.012, z] });
  thin(b, G.torus(0.17, 0.012, 3, 14), '#3c4440', { at: [x, y + 0.016, z], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 6; i++) thin(b, G.box(0.09, 0.006, 0.008), '#8c9088', { at: [x + Math.cos((i * TAU) / 6) * 0.115, y + 0.018, z + Math.sin((i * TAU) / 6) * 0.115], rot: [0, (-i * TAU) / 6, 0] });
}
