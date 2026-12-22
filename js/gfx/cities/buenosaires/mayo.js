/**
 * The Plaza de Mayo before the Casa Rosada: the Pirámide on its steps, lawns
 * with flower beds, date palms, the iron fence between stone posts, grenadiers
 * on guard at the gate, and General Belgrano on horseback with the flag he
 * designed. x = 0 is the middle of the palace and z = 0 its front. Uses kit.js,
 * ./parts.js, ./rods.js, ../shared/ and the arch position of ./rosada.js.
 */
import { G } from '../../kit.js';
import { palm } from '../shared/palms.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { bud, rod, taper } from './rods.js';

const WHITE = '#fffaf0',
  STONE = '#dcd2c2',
  BRONZE = ['#3c5c50', '#94bca4'];

function lawn(b, x, z, w, d, rand, tones) {
  b.add(G.box(w, 0.05, d), '#d4c8b8', { at: [x, 0.02, z], to: '#f4ecdc' });
  b.add(G.box(w - 0.06, 0.05, d - 0.06), '#4c8c34', { at: [x, 0.034, z], to: '#84bc4c' });
  for (let i = 0; i < Math.round(w * 34); i++) {
    const [u, v] = [rand() - 0.5, rand() - 0.5];
    b.add(bud(0.024 + rand() * 0.014), i % 5 ? tones[i % tones.length] : '#3c8038', { at: [x + u * w * 0.78, 0.075 + rand() * 0.02, z + v * d * 0.42], rot: [i, i, 0] });
  }
}

/** The Pirámide de Mayo with Liberty on top, 1.25 units tall. */
export function piramide(b) {
  for (const [s, y] of [[0.78, 0.03], [0.62, 0.09]]) clad(b, 'marble', G.box(s, 0.06, s), STONE, { at: [0, y, 0], to: WHITE });
  for (const [x, z] of [[-0.36, 0.36], [0.36, 0.36]]) box(b, WHITE, x, 0.12, z, 0.05, 0.2, 0.05);
  box(b, '#2c3436', 0, 0.16, 0.36, 0.7, 0.01, 0.01);
  for (let i = 0; i < 13; i++) box(b, '#2c3436', -0.3 + i * 0.05, 0.12, 0.36, 0.007, 0.13, 0.007);
  box(b, STONE, 0, 0.23, 0, 0.36, 0.22, 0.36, WHITE);
  box(b, WHITE, 0, 0.35, 0, 0.42, 0.03, 0.42);
  b.add(pane(0.24, 0.12), '#cfc2ae', { at: [0, 0.23, 0.182] });
  b.add(taper(0.24, 0.52, 0.24, 0.13), STONE, { at: [0, 0.365, 0], to: WHITE });
  b.add(G.sphere(0.034, 10, 6), '#eab848', { at: [0, 0.5, 0.108], scale: [1, 1, 0.4], to: '#ffe490' });
  for (let i = 0; i < 10; i++) b.add(pane(0.008, 0.03), '#eab848', { at: [0.052 * Math.cos(i * 0.628), 0.5 + 0.052 * Math.sin(i * 0.628), 0.112], rot: [0, 0, i * 0.628 - Math.PI / 2] });
  box(b, WHITE, 0, 0.9, 0, 0.18, 0.03, 0.18);
  // Liberty with her cap, spear and shield
  b.add(G.lathe([[0.055, 0], [0.045, 0.07], [0.028, 0.14], [0.038, 0.19], [0.012, 0.22]], 9), STONE, { at: [0, 0.915, 0], to: WHITE });
  b.add(G.sphere(0.024, 8, 6), WHITE, { at: [0, 1.155, 0] });
  b.add(G.cone(0.02, 0.04, 6), WHITE, { at: [0, 1.185, -0.004] });
  rod(b, [0.03, 1.1, 0], [0.075, 1.06, 0.03], 0.01, 0.008, WHITE);
  rod(b, [0.08, 0.92, 0.03], [0.08, 1.24, 0.03], 0.005, 0.005, WHITE, 'matte', 4);
  b.add(G.sphere(0.04, 9, 5), STONE, { at: [-0.05, 1.03, 0.02], scale: [0.35, 1, 0.8], to: WHITE });
}

/** Belgrano and his horse in bronze on a granite block; the flag flies apart. */
export function belgrano(b) {
  const [c, to] = BRONZE;
  clad(b, 'marble', G.box(0.86, 0.07, 0.56), '#8c7c74', { at: [0, 0.035, 0], to: '#c4b4a8' });
  clad(b, 'marble', taper(0.6, 0.46, 0.34, 0.52, 0.28), '#a87468', { at: [0, 0.07, 0], to: '#d0a494' });
  box(b, '#a87c70', 0, 0.54, 0, 0.6, 0.035, 0.34, '#dcb8a8');
  b.add(pane(0.22, 0.12), BRONZE[0], { at: [0, 0.3, 0.166], to: BRONZE[1] });
  const p = (x, y, z) => [x, y + 0.56, z];
  // horse: barrel, neck, head, four legs in a trot, tail
  b.add(G.sphere(1, 12, 8), c, { at: p(0, 0.24, 0), scale: [0.17, 0.08, 0.066], to });
  rod(b, p(0.12, 0.26, 0), p(0.205, 0.4, 0), 0.062, 0.038, c);
  rod(b, p(0.195, 0.415, 0), p(0.27, 0.35, 0), 0.036, 0.022, to);
  for (const e of [-1, 1]) b.add(G.cone(0.01, 0.03, 4), to, { at: p(0.195, 0.45, e * 0.015) });
  b.add(G.tube([p(0.1, 0.33, 0), p(0.15, 0.4, 0), p(0.18, 0.44, 0)], 0.02, 4, 4), c);
  for (const [x, z, knee, foot] of [[0.12, 0.035, 0.2, 0.17], [0.12, -0.035, 0.13, 0.12], [-0.12, 0.035, -0.17, -0.12], [-0.12, -0.035, -0.12, -0.17]]) {
    const y = knee === 0.2 ? 0.13 : 0.1;
    rod(b, p(x, 0.22, z), p(knee, y, z), 0.03, 0.017, c);
    rod(b, p(knee, y, z), p(foot, knee === 0.2 ? 0.05 : 0, z), 0.016, 0.014, c);
  }
  b.add(G.tube([p(-0.16, 0.27, 0), p(-0.23, 0.24, 0), p(-0.24, 0.1, 0)], 0.018, 6, 5), c);
  // rider with bicorne, one arm holding up the staff
  for (const e of [-1, 1]) rod(b, p(-0.01, 0.31, e * 0.05), p(0.04, 0.17, e * 0.08), 0.026, 0.018, c);
  b.add(G.lathe([[0.045, 0], [0.04, 0.07], [0.052, 0.14], [0.018, 0.17]], 9), c, { at: p(-0.02, 0.31, 0), to });
  b.add(G.sphere(0.028, 8, 6), to, { at: p(-0.018, 0.51, 0) });
  b.add(G.extrude([[-0.06, 0], [0.06, 0], [0.03, 0.03], [0, 0.036], [-0.03, 0.03]], 0.026), c, { at: p(-0.018, 0.528, 0), to });
  rod(b, p(0.01, 0.45, 0.04), p(0.1, 0.42, 0.06), 0.017, 0.013, to);
  return [0.105, 0.86, 0.06]; // where the flagstaff stands
}

// A grenadier in blue with his shako and sabre.
function grenadier(b, x, z) {
  b.add(G.cyl(0.03, 0.026, 0.2, 7, { base: true }), '#1c2c58', { at: [x, 0.02, z] });
  for (const e of [-1, 1]) box(b, '#141820', x + e * 0.014, 0.035, z + 0.004, 0.024, 0.07, 0.04);
  b.add(G.lathe([[0.032, 0], [0.034, 0.05], [0.042, 0.11], [0.014, 0.135]], 8), '#1c3470', { at: [x, 0.2, z], to: '#3458a4' });
  for (const e of [-1, 1]) {
    b.add(G.sphere(0.016, 6, 4), '#e8bc48', { at: [x + e * 0.042, 0.31, z] });
    rod(b, [x + e * 0.044, 0.3, z], [x + e * 0.05, 0.2, z + 0.02], 0.013, 0.01, '#1c3470');
    rod(b, [x + e * 0.03, 0.31, z + 0.036], [x - e * 0.025, 0.22, z + 0.036], 0.005, 0.005, WHITE, 'matte', 4);
  }
  b.add(G.sphere(0.026, 8, 6), '#eebc94', { at: [x, 0.36, z] });
  b.add(G.cyl(0.03, 0.026, 0.06, 9), '#181a22', { at: [x, 0.402, z] });
  b.add(G.cyl(0.033, 0.033, 0.01, 9), '#c42c34', { at: [x, 0.428, z] });
  b.add(G.cone(0.009, 0.05, 5), '#d8343c', { at: [x, 0.455, z + 0.012] });
  rod(b, [x + 0.055, 0.2, z + 0.03], [x + 0.055, 0.44, z + 0.03], 0.004, 0.003, '#e4ecf0', 'matte', 3);
}

/** `gate` is the x of the arch; the square reaches from x0 to x1. */
export function plaza(b, x0, x1, gate, rand) {
  // steps, carpet of paving and guards
  for (let i = 0; i < 2; i++) box(b, '#e8d4c8', gate, 0.03 + i * 0.03, 0.3 - i * 0.1, 0.96 - i * 0.14, 0.03, 0.16, WHITE);
  for (const e of [-1, 1]) grenadier(b, gate + e * 0.44, 0.34);
  // the fence, open at the gate
  const z = 0.52;
  for (const [from, to] of [[x0, gate - 0.62], [gate + 0.62, x1]]) {
    const n = Math.round((to - from) / 0.62),
      dx = (to - from) / n;
    for (let i = 0; i <= n; i++) {
      const x = from + i * dx;
      box(b, '#e4c4b8', x, 0.16, z, 0.085, 0.32, 0.085, '#fff0e4');
      box(b, WHITE, x, 0.33, z, 0.12, 0.03, 0.12);
      b.add(G.sphere(0.032, 7, 5), WHITE, { at: [x, 0.37, z] });
      if (i === n) continue;
      for (const y of [0.05, 0.24]) box(b, '#20282c', x + dx / 2, y, z, dx, 0.012, 0.012);
      for (let k = 1; k < 9; k++) b.add(pane(0.009, 0.27), '#20282c', { at: [x + (k / 9) * dx, 0.155, z] });
    }
  }
  const beds = [['#f03848', '#ffffff', '#ffd040'], ['#f07cac', '#ffffff', '#f03848'], ['#ffd040', '#ff8c34', '#ffffff']];
  const spots = [[x0 + 0.72, 1.3], [x0 + 2.1, 1.1], [gate + 1.55, 1.5]];
  spots.forEach(([x, w], i) => lawn(b, x, 0.86, w, 0.44, rand, beds[i]));
}

/** Date palms with leaning crowns, given as [x, z, size, lean]. */
export function palms(b, list, rand) {
  for (const [x, y, z, s, lean] of list) palm(b, x, y, z, s, lean, rand, 1.5, { lush: true });
}
