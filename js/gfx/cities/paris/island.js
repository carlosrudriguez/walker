/**
 * The Île de la Cité: the thin arm of the Seine before Notre-Dame, its quay
 * walls with ivy, rings, steps and booksellers' boxes, a small stone bridge, a
 * moored boat and the willow at the tip. The water lies in a shallow bed on the
 * band's own ground, so nothing of the playing field changes.
 * Uses kit.js, ./forms.js, ./materials.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { mix } from '../shared/shapes.js';
import { ivy } from '../shared/plants.js';
import { box } from '../shared/streets.js';
import { bar } from './forms.js';
import { iron, poster, thin } from './materials.js';

export const DECK = 0.4; // the island stands this high above the promenade
const STONE = ['#c4b498', '#f0e4cc'];

// The shore of the island, seen from above, from the west tip round to the east.
const FRONT = -2.32,
  SHORE = [[8.02, -5.2], [7.98, -3.3], [8.2, -2.6], [8.7, FRONT], [12.8, FRONT], [13.08, -2.7], [13.3, -3.4], [13.3, -6.6]];

function ground(b) {
  const pts = SHORE.map(([x, z]) => [x, -z]);
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)).concat(new THREE.Vector2(8.02, 6.6))), { depth: DECK, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  clad(b, 'parisStone', g, STONE[0], { to: STONE[1] });
}

function quayWall(b, rand) {
  for (let i = 0; i < SHORE.length - 1; i++) {
    const [[x0, z0], [x1, z1]] = [SHORE[i], SHORE[i + 1]],
      l = Math.hypot(x1 - x0, z1 - z0),
      a = Math.atan2(-(z1 - z0), x1 - x0);
    b.sub({ at: [(x0 + x1) / 2, 0, (z0 + z1) / 2], rot: [0, a, 0] }, (p) => {
      // coping, a green tide line, rings, and the parapet
      box(p, '#e8dcc4', 0, DECK, 0.0, l + 0.03, 0.04, 0.09, '#fff6e6');
      thin(p, G.plane(l, 0.07), '#5c7050', { at: [0, 0.05, 0.004], to: '#a09a78' });
      clad(p, 'parisStone', G.box(l, 0.1, 0.05, { base: true }), STONE[0], { at: [0, DECK + 0.02, -0.015], to: STONE[1] });
      box(p, '#f0e6d2', 0, DECK + 0.13, -0.015, l + 0.02, 0.022, 0.075, '#fff8ea');
      if (l < 1) return;
      for (let u = -l / 2 + 0.4; u < l / 2 - 0.2; u += 0.95) p.add(G.torus(0.032, 0.008, 4, 10), '#3a3c40', { at: [u, 0.22, 0.012] });
      for (let u = -l / 2 + 0.7; u < l / 2 - 0.4; u += 1.5) ivy(p, u, 0.14, 0.01, 0.3 + rand() * 0.24, 0.32, rand);
    });
  }
}

// Steps going down to a small landing.
function landing(b, x, z) {
  box(b, STONE[0], x, 0.045, z + 0.13, 0.7, 0.07, 0.2, STONE[1]);
  for (let i = 0; i < 7; i++) box(b, STONE[0], x + 0.4 + i * 0.062, 0.06 + i * 0.026, z + 0.1, 0.064, 0.09 + i * 0.05, 0.14, STONE[1]);
}

/** Bouquinistes: green boxes on the parapet, lids open over books and prints. */
function bookStall(b, x, y, z, rand, turn = 0) {
  const [low, high] = ['#245040', '#3f7c62'];
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    box(p, low, 0, 0.055, 0, 0.44, 0.11, 0.15, high);
    p.add(G.box(0.46, 0.014, 0.17), high, { at: [0, 0.2, -0.085], rot: [1.15, 0, 0], to: '#5c9c7e' });
    for (const s of [-1, 1]) thin(p, bar([s * 0.2, 0.11, 0.05], [s * 0.2, 0.2, -0.03], 0.005, 4), '#20382e');
    for (let i = 0; i < 13; i++) {
      const tone = ['#a83c2c', '#e8d8b0', '#2f5a84', '#d8a844', '#f4ecdc', '#5c7c4c', '#7a3c4c'][Math.floor(rand() * 7)];
      thin(p, G.box(0.025, 0.05 + rand() * 0.025, 0.06), tone, { at: [-0.19 + i * 0.0318, 0.13, 0.015], rot: [-0.2, 0, 0], to: mix(tone, '#ffffff', 0.25) });
    }
    for (let i = 0; i < 4; i++) poster(p, Math.floor(rand() * 16), 0.062, 0.088, [-0.15 + i * 0.1, 0.06, 0.082]);
  });
}

function bridge(b, x0, x1, z) {
  // a flat stone arch from the promenade to the island
  const w = x1 - x0,
    span = 1.41,
    pts = [[0, 0], [0.09, 0]];
  for (let k = 0; k <= 10; k++) {
    const a = Math.PI - (k / 10) * Math.PI;
    pts.push([span / 2 + (span / 2 - 0.09) * Math.cos(a), 0.02 + 0.24 * Math.sin(a)]);
  }
  pts.push([span, 0], [span, DECK + 0.02], [span * 0.5, DECK - 0.03], [0, 0.1]);
  // profile runs along z, extruded over the width
  clad(b, 'parisStone', G.extrude(pts, w), STONE[0], { at: [(x0 + x1) / 2, 0, z], rot: [0, Math.PI / 2, 0], to: STONE[1] });
  for (let i = 1; i < 11; i++) {
    const k = i / 11;
    thin(b, G.box(w - 0.08, 0.006, 0.012), '#8c7c64', { at: [(x0 + x1) / 2, k < 0.5 ? 0.1 + (DECK - 0.13) * k * 2 : DECK - 0.03 + 0.05 * (k * 2 - 1), z - span * k] });
  }
  for (const s of [-1, 1]) {
    const x = (x0 + x1) / 2 + s * (w / 2 - 0.02),
      line = [[z + 0.02, 0.2], [z - span * 0.5, DECK + 0.08], [z - span, DECK + 0.13]];
    for (let i = 0; i < 2; i++) {
      b.add(bar([x, line[i][1], line[i][0]], [x, line[i + 1][1], line[i + 1][0]], 0.02, 4), '#e8dcc4', { to: '#fff8ea' });
      for (let k = 0; k < 6; k++) {
        const u = (k + 0.5) / 6,
          h = line[i][1] + (line[i + 1][1] - line[i][1]) * u;
        thin(b, G.box(0.03, 0.12, 0.04), '#f4ead6', { at: [x, h - 0.06, line[i][0] + (line[i + 1][0] - line[i][0]) * u] });
      }
    }
  }
}

function rowingBoat(b, x, z, turn, tone) {
  b.sub({ at: [x, 0.03, z], rot: [0, turn, 0] }, (p) => {
    const hull = [[-0.3, 0], [0.18, 0], [0.33, 0.1], [-0.34, 0.1]];
    p.add(G.extrude(hull, 0.17), tone, { to: mix(tone, '#ffffff', 0.35) });
    p.add(G.extrude([[-0.28, 0.02], [0.17, 0.02], [0.28, 0.104], [-0.3, 0.104]], 0.12), '#7a5434', { to: '#b88850' });
    for (const u of [-0.16, 0.06]) thin(p, G.box(0.05, 0.012, 0.15), '#e8c890', { at: [u, 0.106, 0] });
    thin(p, bar([-0.12, 0.115, 0.02], [0.24, 0.13, 0.12], 0.006, 4), '#f0d8a8');
  });
}

/** The arm of the river: a sheet of water that catches the low sun. */
function water(b) {
  const g = G.plane(5.45, 1.5).toNonIndexed();
  g.rotateX(-Math.PI / 2);
  b.add(g, '#3c6c74', { at: [10.3, 0.014, -1.67] });
  b.add(G.box(0.9, 0.004, 4.2), '#3c6c74', { at: [7.95, 0.012, -3.4] });
  for (let i = 0; i < 84; i++) {
    const k = (i * 0.618) % 1,
      v = (i * 0.383) % 1,
      east = i % 7 !== 0;
    thin(b, G.box(0.1 + ((i * 7) % 5) * 0.04, 0.002, 0.012), ['#6fa0a4', '#ffd9a0', '#588c94', '#8cb8b8'][i % 4], { at: [east ? 7.7 + k * 5.2 : 7.6 + k * 0.36, 0.018, east ? -1.02 - v * 1.25 : -2.4 - v * 3] });
  }
}

export function island(b, rand) {
  water(b);
  ground(b);
  quayWall(b, rand);
  landing(b, 10.15, FRONT);
  bridge(b, 9.05, 9.6, -0.93);
  rowingBoat(b, 11.35, -1.95, 0.12, '#a8382c');
  rowingBoat(b, 12.1, -1.42, -0.2, '#2f6a7c');
  // the near kerb with its railing, open at the bridge
  for (const [x0, x1] of [[7.5, 9.03], [9.62, 13.0]]) {
    const w = x1 - x0,
      x = (x0 + x1) / 2;
    box(b, '#d8ccb4', x, 0.04, -0.93, w, 0.08, 0.09, '#fff4e0');
    iron(b, G.plane(w, 0.12), w / 1.4, [x, 0.14, -0.93], { kind: 1, tone: '#2c4a3e' });
    for (let u = x0 + 0.02; u <= x1; u += 0.62) box(b, '#2c4a3e', u, 0.14, -0.93, 0.022, 0.15, 0.022, '#4c7462');
  }
  for (const [x, z] of [[10.98, FRONT - 0.03], [11.44, FRONT - 0.03], [8.9, FRONT - 0.03]]) bookStall(b, x, DECK + 0.14, z, rand);
}
