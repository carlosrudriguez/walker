/**
 * Notre-Dame behind its towers: the tall nave and its aisles with stained
 * glass, flying buttresses with pinnacles and gargoyles, the south transept
 * with its great rose, the lead roofs, the spire among copper apostles, the
 * round east end, and the square in front. Same frame as ./notredame.js, whose
 * windows it uses; the south side (+x) is the one the picture shows.
 */
import { G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { saint } from './figures.js';
import { bud, flat, pointed } from './forms.js';
import { thin } from './materials.js';
import { DARK, D, HI, LEAD, LEAD_HI, LO, ST, lancet, rose } from './notredame.js';

const Z0 = -D - 0.065, // where the nave leaves the towers
  Z1 = -3.05, // the middle of the apse
  TZ = -2.02, // the transept
  HALF = 0.41, // nave walls
  SIDE = 1.02, // aisle walls
  WALL = 1.74,
  AISLE = 0.88,
  RIDGE = 0.62;
const LONG = Z0 - Z1,
  MID = (Z0 + Z1) / 2;

// The curved arm that carries the vault's thrust over the aisle.
function flyer() {
  const pts = [];
  for (let k = 0; k <= 7; k++) {
    const a = (k / 7) * (Math.PI / 2);
    pts.push([HALF + 0.63 * Math.cos(a), 0.98 + 0.56 * Math.sin(a)]);
  }
  pts.push([HALF, 1.68], [SIDE + 0.08, 1.24]);
  return G.extrude(pts, 0.055);
}

function pinnacle(b, x, y, z, h) {
  b.add(G.box(0.085, h * 0.45, 0.085, { base: true }), ST, { at: [x, y, z], to: HI });
  for (const a of [0, Math.PI / 2]) thin(b, G.extrude([[-0.055, 0], [0.055, 0], [0, 0.1]], 0.1), HI, { at: [x, y + h * 0.4, z], rot: [0, a, 0] });
  b.add(G.cone(0.05, h * 0.6, 4, { base: true }), HI, { at: [x, y + h * 0.45, z], rot: [0, Math.PI / 4, 0] });
  for (const k of [0.6, 0.78]) thin(b, bud(0.02), HI, { at: [x, y + h * k, z + 0.03] });
  thin(b, bud(0.022), HI, { at: [x, y + h * 1.05, z] });
}

function pier(b) {
  clad(b, 'parisStone', G.box(0.17, 1.16, 0.09, { base: true }), ST, { at: [SIDE + 0.07, 0, 0], to: HI });
  b.add(G.box(0.2, 0.03, 0.12), HI, { at: [SIDE + 0.07, 0.88, 0] });
  thin(b, G.extrude(pointed(0.05, 0.3), 0.01), LO, { at: [SIDE + 0.162, 0.46, 0], rot: [0, Math.PI / 2, 0] });
  pinnacle(b, SIDE + 0.07, 1.16, 0, 0.4);
  b.add(flyer(), ST, { to: HI });
  b.add(G.cone(0.02, 0.16, 5), LO, { at: [SIDE + 0.21, 1.1, 0], rot: [0, 0, -1.4], to: ST });
}

function south(b, bays) {
  const step = LONG / bays,
    quarter = [0, Math.PI / 2, 0];
  for (let i = 0; i <= bays; i++) {
    const z = Z0 - 0.04 - i * step;
    if (i < bays && Math.abs(z - step / 2 - TZ) > 0.42) {
      lancet(b, HALF + 0.004, 1.04, z - step / 2, step * 0.6, 0.58, { rot: quarter });
      lancet(b, SIDE + 0.004, 0.17, z - step / 2, step * 0.62, 0.56, { rot: quarter });
      // a steep little gable over every chapel
      thin(b, G.extrude([[-step * 0.36, 0], [step * 0.36, 0], [0, 0.26]], 0.03), HI, { at: [SIDE + 0.01, 0.7, z - step / 2], rot: quarter });
      thin(b, G.torus(0.035, 0.01, 4, 10), LO, { at: [SIDE + 0.03, 0.79, z - step / 2], rot: quarter });
    }
    if (Math.abs(z - TZ) > 0.36) b.sub({ at: [0, 0, z] }, pier);
  }
  // parapets along the aisle and the nave
  for (const [x, y] of [[SIDE + 0.02, AISLE + 0.06], [HALF + 0.03, WALL + 0.05]]) {
    thin(b, G.box(0.02, 0.014, LONG), HI, { at: [x, y + 0.05, MID] });
    for (let i = 0; i <= 34; i++) thin(b, G.plane(0.02, 0.06), HI, { at: [x, y + 0.02, Z0 - (i / 34) * LONG], rot: [0, Math.PI / 2, 0] });
  }
}

function transept(b) {
  const w = 0.66,
    x = SIDE + 0.1;
  clad(b, 'parisStone', G.box(x * 2, WALL, w, { base: true }), LO, { at: [0, 0, TZ], to: HI });
  b.sub({ at: [x, 0, TZ], rot: [0, Math.PI / 2, 0] }, (p) => {
    // portal under its gable, a row of prophets, the great rose, the top gable
    for (const [k, tone] of [[0.12, HI], [0.05, LO]]) thin(p, G.extrude(pointed(0.24 + k, 0.44 + k * 0.8), 0.04), tone, { at: [0, 0, 0.012 - k * 0.1] });
    thin(p, G.extrude(pointed(0.24, 0.44), 0.012), DARK, { at: [0, 0, 0.032] });
    for (const s of [-1, 1]) thin(p, G.plane(0.095, 0.25), '#8a4028', { at: [s * 0.052, 0.13, 0.042], to: '#b0623c' });
    saint(p, 0, 0.27, 0.04, 0.12);
    thin(p, G.extrude([[-0.25, 0], [0.25, 0], [0, 0.32]], 0.025), HI, { at: [0, 0.46, 0.012] });
    for (let i = 0; i < 9; i++) {
      saint(p, (i - 4) * 0.062, 0.78, 0.02, 0.12);
      thin(p, G.box(0.008, 0.14, 0.02), HI, { at: [(i - 4.5) * 0.062, 0.85, 0.03] });
    }
    box(p, HI, 0, 0.775, 0.02, w, 0.022, 0.06);
    box(p, HI, 0, 0.93, 0.02, w, 0.022, 0.06);
    rose(p, 0, 1.24, 0.008, 0.255);
    box(p, HI, 0, WALL - 0.12, 0.02, w, 0.03, 0.07);
    clad(p, 'parisStone', G.extrude([[-0.36, 0], [0.36, 0], [0, 0.66]], 0.06), ST, { at: [0, WALL - 0.02, -0.02], to: HI });
    for (const s of [-1, 1]) {
      const l = Math.hypot(0.36, 0.66);
      p.add(G.box(0.03, l, 0.08), HI, { at: [s * 0.185, WALL + 0.32, -0.02], rot: [0, 0, s * Math.atan2(0.36, 0.66)] });
      p.add(G.box(0.12, WALL + 0.1, 0.12, { base: true }), ST, { at: [s * w * 0.5, 0, -0.02], to: HI });
      pinnacle(p, s * w * 0.5, WALL + 0.1, -0.02, 0.46);
    }
    rose(p, 0, WALL + 0.2, 0.014, 0.095);
    saint(p, 0, WALL + 0.62, -0.02, 0.14);
  });
  clad(b, 'parisZinc', G.prism(w + 0.08, RIDGE, x * 2), LEAD, { at: [0, WALL, TZ], rot: [0, Math.PI / 2, 0], to: LEAD_HI });
}

function spire(b) {
  const y = WALL + RIDGE - 0.12;
  b.add(G.cyl(0.115, 0.15, 0.24, 8, { base: true }), LEAD, { at: [0, y, TZ], to: LEAD_HI });
  // two open stages, then the needle with its crockets
  for (const [v, r, h] of [[0.24, 0.105, 0.2], [0.47, 0.085, 0.17]]) {
    b.add(G.cyl(r + 0.02, r + 0.02, 0.025, 8), LEAD_HI, { at: [0, y + v, TZ] });
    b.add(G.cyl(r * 0.6, r * 0.6, h, 8, { base: true }), '#3c4658', { at: [0, y + v, TZ] });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39;
      thin(b, G.box(0.018, h, 0.018, { base: true }), LEAD_HI, { at: [Math.sin(a) * r, y + v, TZ + Math.cos(a) * r] });
      if (i % 2) thin(b, G.cone(0.014, 0.12, 4, { base: true }), LEAD_HI, { at: [Math.sin(a) * (r + 0.02), y + v + h, TZ + Math.cos(a) * (r + 0.02)] });
    }
  }
  b.add(G.cone(0.095, 1.16, 8, { base: true }), LEAD, { at: [0, y + 0.64, TZ], to: '#c0cce0' });
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) thin(b, bud(0.015), LEAD_HI, { at: [s * 0.088 * (1 - k / 9.6), y + 0.7 + k * 0.118, TZ + 0.02] });
  b.add(G.sphere(0.026, 7, 5), '#e8c258', { at: [0, y + 1.82, TZ] });
  thin(b, G.box(0.012, 0.16, 0.012, { base: true }), '#e8c258', { at: [0, y + 1.83, TZ] });
  thin(b, G.box(0.075, 0.012, 0.012), '#e8c258', { at: [0, y + 1.93, TZ] });
  // the twelve apostles in green copper step down the four valleys
  for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
    for (let k = 0; k < 3; k++) saint(b, u * (0.15 + k * 0.075), WALL + RIDGE - 0.1 - k * 0.115, TZ + v * (0.16 + k * 0.075), 0.17, { tone: '#4f8c7c', to: '#9cd0b8' });
}

function chevet(b) {
  clad(b, 'parisStone', G.cyl(HALF, HALF, WALL, 14, { base: true, open: true }), LO, { at: [0, 0, Z1], to: HI });
  clad(b, 'parisStone', G.cyl(SIDE, SIDE, AISLE, 18, { base: true, open: true }), LO, { at: [0, 0, Z1], to: HI });
  clad(b, 'parisZinc', G.cone(HALF + 0.05, RIDGE, 14, { base: true }), LEAD, { at: [0, WALL, Z1], to: LEAD_HI });
  b.add(G.lathe([[SIDE + 0.03, AISLE], [HALF, AISLE + 0.2]], 18), LEAD, { at: [0, 0, Z1], to: LEAD_HI });
  for (let k = 0; k < 4; k++) {
    const a = 0.12 + k * 0.5;
    b.sub({ at: [0, 0, Z1], rot: [0, a, 0] }, pier);
    b.sub({ at: [0, 0, Z1], rot: [0, a + 0.25 + Math.PI / 2, 0] }, (p) => {
      lancet(p, 0, 0.17, SIDE + 0.004, 0.2, 0.54);
      lancet(p, 0, 1.04, HALF + 0.004, 0.13, 0.56);
    });
  }
}

export function nave(b) {
  clad(b, 'parisStone', G.box(HALF * 2, WALL, LONG, { base: true }), LO, { at: [0, 0, MID], to: HI });
  clad(b, 'parisStone', G.box(SIDE * 2, AISLE, LONG, { base: true }), LO, { at: [0, 0, MID], to: HI });
  clad(b, 'parisZinc', G.prism(HALF * 2 + 0.1, RIDGE, LONG + 0.04), LEAD, { at: [0, WALL, MID], to: LEAD_HI });
  thin(b, G.box(0.03, 0.035, LONG), LEAD_HI, { at: [0, WALL + RIDGE, MID] });
  for (let i = 0; i < 16; i++) thin(b, G.cone(0.016, 0.06, 4), LEAD_HI, { at: [0, WALL + RIDGE + 0.04, Z0 - 0.1 - i * (LONG / 16)] });
  // lean-to roof over the aisle
  clad(b, 'parisZinc', G.extrude([[0, 0], [SIDE - HALF + 0.03, 0], [0, 0.2]], LONG), LEAD, { at: [HALF, AISLE, MID], to: LEAD_HI });
  box(b, HI, SIDE, AISLE + 0.01, MID, 0.07, 0.035, LONG);
  box(b, HI, HALF, WALL, MID, 0.09, 0.04, LONG);
  south(b, 6);
  transept(b);
  spire(b);
  chevet(b);
}

/** The square before the church: slabs, a border and the bronze star of kilometre zero. */
export function parvis(b) {
  clad(b, 'parisStone', G.box(2.2, 0.03, 0.5), '#d8ccb6', { at: [0, 0.005, 0.4] });
  for (const z of [0.4, 0.6]) thin(b, flat([[-1.08, z], [1.08, z], [1.08, z + 0.02], [-1.08, z + 0.02]]), '#a89880', { at: [0, 0.023, 0] });
  thin(b, G.cyl(0.055, 0.055, 0.006, 8), '#c89a48', { at: [0.2, 0.024, 0.5] });
}
