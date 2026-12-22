/**
 * The tower of the Westerkerk: brick below, sandstone above, each stage
 * narrower than the last, with pilasters, louvred windows, black and gold
 * clocks, balustrades with urns and, at the top, the blue imperial crown under
 * a golden orb and cross. Stands on y = 0 around the origin with its door
 * towards +z. The church behind it is in ./nave.js. Uses kit.js, clad() and
 * the helpers of ../rio/shapes.js and ../streets.js.
 */
import { G } from '../../kit.js';
import { clad } from '../belgrade/skins.js';
import { archPane, pane } from '../rio/shapes.js';
import { box } from '../streets.js';
import { IRON, coping } from './gables.js';

export const BRICK = '#7c6048',
  BRICK_LIGHT = '#b89a7a',
  // the tower is paler than the nave
  BUFF = '#93785a',
  BUFF_LIGHT = '#d0b490',
  SAND = '#cbb090',
  SAND_LIGHT = '#f4e4ca';
const DARK = '#2b2d38',
  GOLD = '#e0a228',
  GOLD_LIGHT = '#ffe48a';

// The three sides that can be seen, each drawn as if it faced +z.
const sides = (b, half, fn) => [0, -1, 1].forEach((s) => b.sub({ rot: [0, (s * Math.PI) / 2, 0] }, (p) => p.sub({ at: [0, 0, half] }, (q) => fn(q, s))));

// A round-headed window in a stone frame, with louvres or leaded panes.
function lancet(b, x, y, w, h, { louvres = false, z = 0, tone = SAND_LIGHT } = {}) {
  b.add(archPane(w + 0.07, h + 0.05), SAND, { at: [x, y - 0.015, z + 0.006], to: tone });
  b.add(archPane(w, h), DARK, { at: [x, y, z + 0.011], to: louvres ? '#4a4c58' : '#8294ac' });
  const n = Math.round(h / (louvres ? 0.045 : 0.085));
  for (let k = 1; k < n; k++) {
    const v = (k / n) * h;
    if (v > h - w * 0.35) continue;
    b.add(pane(w * 0.96, louvres ? 0.014 : 0.009), louvres ? '#8c8478' : '#e8e2d6', { at: [x, y + v, z + 0.016] });
  }
  if (!louvres) b.add(pane(0.012, h - w * 0.2), '#e8e2d6', { at: [x, y + h / 2 - w * 0.1, z + 0.017] });
  box(b, SAND, x, y - 0.03, z + 0.02, w + 0.11, 0.03, 0.055, SAND_LIGHT);
  b.add(G.box(0.04, 0.06, 0.03), SAND, { at: [x, y + h + 0.02, z + 0.015], to: SAND_LIGHT });
}

function ledge(b, y, half, out = 0.09) {
  const w = half * 2;
  box(b, SAND, 0, y - 0.075, 0, w + out * 0.7, 0.03, w + out * 0.7, SAND_LIGHT);
  box(b, SAND, 0, y - 0.035, 0, w + out * 1.4, 0.05, w + out * 1.4, SAND_LIGHT);
  box(b, SAND_LIGHT, 0, y, 0, w + out * 2, 0.035, w + out * 2, '#fff6e4');
}

export function urn(b, x, y, z, s = 1, tone = SAND_LIGHT) {
  b.add(G.lathe([[0.04, 0], [0.042, 0.03], [0.018, 0.05], [0.048, 0.1], [0.05, 0.13], [0.026, 0.15], [0.03, 0.165], [0.01, 0.2], [0, 0.22]].map(([r, v]) => [r * s, v * s]), 9), SAND, { at: [x, y, z], to: tone });
}

function balustrade(b, y, half, n) {
  sides(b, half - 0.02, (p) => {
    for (let i = 0; i < n; i++) p.add(G.lathe([[0.014, 0], [0.02, 0.04], [0.01, 0.07], [0.014, 0.1]], 6), SAND, { at: [((i + 0.5) / n - 0.5) * (half * 2 - 0.16), y, 0], to: SAND_LIGHT });
    box(p, SAND, 0, y + 0.115, 0, half * 2 - 0.06, 0.03, 0.05, '#fff6e4');
  });
  for (const e of [-1, 1])
    for (const f of [-1, 1]) {
      box(b, SAND, e * (half - 0.03), y + 0.07, f * (half - 0.03), 0.09, 0.14, 0.09, SAND_LIGHT);
      urn(b, e * (half - 0.03), y + 0.14, f * (half - 0.03), 0.85);
    }
}

function clock(b, y, r) {
  b.add(pane(r * 2.3, r * 2.5), SAND_LIGHT, { at: [0, y, 0.004] });
  b.add(pane(r * 2.12, r * 2.32), '#16161c', { at: [0, y, 0.008] });
  for (const [R, t] of [[r * 0.92, 0.012], [r * 0.6, 0.006]]) b.add(G.torus(R, t, 4, 28), GOLD, { at: [0, y, 0.014], to: GOLD_LIGHT });
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    b.add(G.box(i % 3 ? 0.012 : 0.024, r * 0.22, 0.008), GOLD_LIGHT, { at: [r * 0.76 * Math.sin(a), y + r * 0.76 * Math.cos(a), 0.016], rot: [0, 0, -a] });
  }
  // ten past ten
  for (const [a, l, t] of [[-0.95, 0.5, 0.026], [1.05, 0.78, 0.018]]) b.add(G.extrude([[-t, 0], [0, -r * 0.14], [t, 0], [0, r * l]], 0.008), GOLD_LIGHT, { at: [0, y, 0.022], rot: [0, 0, -a] });
  b.add(G.sphere(0.022, 7, 5), GOLD, { at: [0, y, 0.026] });
  // gilded corners
  for (const u of [-1, 1]) for (const v of [-1, 1]) b.add(G.box(0.05, 0.05, 0.006), GOLD, { at: [u * r * 0.88, y + v * r * 0.98, 0.012], rot: [0, 0, Math.PI / 4] });
}

function crown(b, y) {
  // drum, then the blue bulb with its golden hoops and pearls
  b.add(G.cyl(0.15, 0.17, 0.08, 14, { base: true }), SAND, { at: [0, y, 0], to: '#fff6e4' });
  b.add(G.lathe([[0.16, 0.07], [0.185, 0.11], [0.19, 0.15], [0.15, 0.17]], 18), GOLD, { at: [0, y, 0], to: GOLD_LIGHT });
  const bulb = [[0.15, 0.16], [0.205, 0.21], [0.225, 0.28], [0.205, 0.36], [0.14, 0.42], [0.06, 0.445], [0.04, 0.47]];
  b.add(G.lathe(bulb, 20), '#1c4f9c', { at: [0, y, 0], to: '#5c9ce0', mat: 'paint' });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.2;
    b.add(G.tube(bulb.map(([r, v]) => [(r + 0.006) * Math.sin(a), y + v, (r + 0.006) * Math.cos(a)]), 0.011, 12, 4), GOLD, { to: GOLD_LIGHT });
    b.add(G.extrude([[-0.03, 0], [0.03, 0], [0.022, 0.05], [0, 0.085], [-0.022, 0.05]], 0.012), GOLD, { at: [0.19 * Math.sin(a), y + 0.13, 0.19 * Math.cos(a)], rot: [0, a, 0], to: GOLD_LIGHT });
    for (const k of [2, 3, 4]) b.add(G.sphere(0.014, 6, 4), '#fff8ea', { at: [(bulb[k][0] + 0.016) * Math.sin(a), y + bulb[k][1], (bulb[k][0] + 0.016) * Math.cos(a)] });
  }
  b.add(G.sphere(0.062, 12, 9), GOLD, { at: [0, y + 0.52, 0], to: GOLD_LIGHT });
  b.add(G.torus(0.064, 0.008, 4, 16), '#fff0b0', { at: [0, y + 0.52, 0], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.012, 0.016, 0.34, 6, { base: true }), GOLD, { at: [0, y + 0.57, 0], to: GOLD_LIGHT });
  for (const [v, w] of [[0.7, 0.2], [0.79, 0.12]]) box(b, GOLD_LIGHT, 0, y + v, 0, w, 0.022, 0.022);
  // the weathercock
  b.add(G.extrude([[-0.075, 0], [-0.02, -0.012], [0.03, 0], [0.05, 0.05], [0.066, 0.045], [0.05, 0.072], [0.025, 0.06], [0.0, 0.028], [-0.045, 0.04], [-0.085, 0.066]], 0.014), GOLD, { at: [0, y + 0.92, 0], to: '#fff0a0' });
}

export function tower(b) {
  const a = 0.53;
  // --- brick shaft: portal, tall windows, belfry louvres
  clad(b, 'brick', G.box(a * 2, 3.12, a * 2), BUFF, { at: [0, 1.56, 0], to: BUFF_LIGHT });
  box(b, SAND, 0, 0.07, 0, a * 2 + 0.12, 0.14, a * 2 + 0.12, SAND_LIGHT);
  for (const [y, o] of [[0.86, 0.045], [1.98, 0.06]]) ledge(b, y, a, o);
  for (const e of [-1, 1])
    for (const f of [-1, 1]) {
      // corner piers with quoins
      clad(b, 'brick', G.box(0.2, 3.0, 0.2), BUFF, { at: [e * (a - 0.05), 1.5, f * (a - 0.05)], to: BUFF_LIGHT });
      for (let k = 0; k < 13; k++) box(b, SAND, e * (a - 0.045), 0.24 + k * 0.225, f * (a - 0.045), k % 2 ? 0.17 : 0.225, 0.095, k % 2 ? 0.225 : 0.17, SAND_LIGHT);
    }
  sides(b, a, (p, s) => {
    if (s) lancet(p, 0, 0.26, 0.2, 0.44);
    else {
      box(p, SAND, 0, 0.36, 0.03, 0.44, 0.72, 0.1, SAND_LIGHT);
      p.add(archPane(0.26, 0.55), '#4a2f24', { at: [0, 0, 0.085], to: '#8a5a3e' });
      for (const u of [-0.075, -0.025, 0.025, 0.075]) p.add(pane(0.006, 0.44), '#33201a', { at: [u, 0.22, 0.089] });
      for (const v of [0.12, 0.36]) p.add(pane(0.24, 0.018), IRON, { at: [0, v, 0.091] });
      p.add(G.sphere(0.014, 6, 4), GOLD, { at: [0.07, 0.24, 0.096] });
      for (const e of [-1, 1]) p.add(G.cyl(0.03, 0.035, 0.56, 8, { base: true }), SAND, { at: [e * 0.185, 0, 0.1], to: '#fff6e4' });
      box(p, SAND_LIGHT, 0, 0.6, 0.06, 0.52, 0.05, 0.16, '#fff6e4');
      p.add(G.extrude([[-0.27, 0], [0.27, 0], [0, 0.17]], 0.12), SAND, { at: [0, 0.625, 0.06], to: '#fff6e4' });
      coping(p, [[-0.27, 0.625], [0, 0.795], [0.27, 0.625]], { size: 0.02, z: 0.12 });
      for (let i = 0; i < 2; i++) box(p, '#b8b0a6', 0, 0.02 + i * 0.03, 0.16 - i * 0.04, 0.5 - i * 0.08, 0.04, 0.2, '#ddd6cc');
    }
    for (const u of [-0.12, 0.12]) {
      lancet(p, u, 1.0, 0.145, 0.76);
      lancet(p, u, 2.16, 0.12, 0.2);
      lancet(p, u, 2.46, 0.13, 0.5, { louvres: true });
    }
    for (const u of [-0.3, 0.3]) p.add(G.box(0.012, 0.13, 0.012), IRON, { at: [u, 2.06, 0.006] });
  });
  ledge(b, 3.12, a, 0.1);
  balustrade(b, 3.14, a + 0.07, 8);
  // --- clock stage
  const c = 0.43;
  clad(b, 'plaster', G.box(c * 2, 0.9, c * 2), SAND, { at: [0, 3.57, 0], to: SAND_LIGHT });
  sides(b, c, (p) => {
    clock(p, 3.63, 0.28);
    for (const e of [-1, 1]) {
      box(p, SAND, e * (c - 0.06), 3.6, 0.015, 0.1, 0.84, 0.05, '#fff6e4');
      box(p, SAND_LIGHT, e * (c - 0.06), 3.98, 0.02, 0.13, 0.04, 0.07);
    }
    p.add(G.extrude([[-0.2, 0], [0.2, 0], [0, 0.09]], 0.05), SAND, { at: [0, 3.99, 0.02], to: '#fff6e4' });
  });
  ledge(b, 4.06, c, 0.09);
  balustrade(b, 4.08, c + 0.05, 7);
  // --- open belfry with coupled columns
  const d = 0.31;
  box(b, '#5c4c42', 0, 4.45, 0, d * 1.5, 0.74, d * 1.5);
  sides(b, d, (p) => {
    for (const u of [-0.115, 0.115]) lancet(p, u, 4.16, 0.13, 0.54, { louvres: true, z: -0.03 });
    for (const u of [-0.285, -0.225, 0, 0.225, 0.285]) {
      p.add(G.cyl(0.024, 0.028, 0.6, 8, { base: true }), SAND, { at: [u, 4.12, 0.02], to: '#fff6e4' });
      box(p, SAND_LIGHT, u, 4.735, 0.02, 0.07, 0.035, 0.07);
      box(p, SAND_LIGHT, u, 4.12, 0.02, 0.07, 0.04, 0.07);
    }
    box(p, SAND, 0, 4.79, -0.02, d * 2 + 0.05, 0.09, 0.09, SAND_LIGHT);
    // a carillon bell glints between the columns
    p.add(G.lathe([[0.05, 0], [0.034, 0.03], [0.026, 0.07], [0, 0.085]], 9), GOLD, { at: [0, 4.2, 0.05], to: GOLD_LIGHT });
  });
  ledge(b, 4.88, d, 0.08);
  for (const e of [-1, 1]) for (const f of [-1, 1]) urn(b, e * (d + 0.02), 4.9, f * (d + 0.02), 0.8);
  // --- lantern
  const l = 0.2;
  clad(b, 'plaster', G.box(l * 2, 0.52, l * 2), SAND, { at: [0, 5.16, 0], to: SAND_LIGHT });
  sides(b, l, (p) => {
    lancet(p, 0, 4.98, 0.15, 0.33);
    for (const e of [-1, 1]) {
      box(p, SAND, e * (l - 0.03), 5.15, 0.012, 0.05, 0.5, 0.04, '#fff6e4');
      p.add(G.tube([[e * (l + 0.1), 4.92, -0.02], [e * (l + 0.05), 5.0, -0.02], [e * (l + 0.005), 5.18, -0.02]], 0.02, 5, 5), SAND_LIGHT);
    }
  });
  ledge(b, 5.44, l, 0.06);
  crown(b, 5.45);
}
