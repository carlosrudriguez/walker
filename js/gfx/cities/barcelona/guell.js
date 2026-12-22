/**
 * Park Güell: the wall with its mosaic medallions, two gingerbread gatehouses,
 * the double stair with the mosaic dragon and its fountain, the hall of a
 * hundred columns, the serpentine bench on its terrace, and pines and carobs up
 * the hill behind. Stands on y = 0 with the wall on z = 0, centred on the stair.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { mix } from '../shared/shapes.js';
import { DEEP, MID, clump, farTree, loose, shrub } from '../shared/plants.js';
import { crowd, stroller } from './folk.js';
import { FINE, bar, faded, flat, gem, pane, solid } from './sculpt.js';

const STONE = '#a8784c',
  WARM = '#d8a874',
  CREAM = '#fff6e2',
  TILES = ['#2f6fc4', '#f4efe2', '#e9b83c', '#4c9a5a', '#d8683c', '#5aa7d6', '#c9452f', '#8a5a9c'];

function wall(b) {
  for (const [x0, x1] of [[-2.55, -1.72], [1.72, 2.55]]) {
    const w = x1 - x0,
      x = (x0 + x1) / 2;
    clad(b, 'stone', G.box(w, 0.3, 0.12, { base: true }), STONE, { at: [x, 0, 0], to: WARM });
    clad(b, 'bcnTrencadis', G.cyl(0.075, 0.075, w, 8).rotateZ(Math.PI / 2), '#e8dcc4', { at: [x, 0.31, 0], to: '#ffffff' });
    for (let i = 0; i < 2; i++) {
      const u = x0 + (i + 0.5) * (w / 2),
        tone = TILES[(i * 3 + (x > 0 ? 2 : 0)) % 7];
      flat(b, new THREE.CircleGeometry(0.105, 16), CREAM, [u, 0.17, 0.063]);
      flat(b, new THREE.CircleGeometry(0.088, 16), tone, [u, 0.17, 0.066]);
      for (let k = 0; k < 8; k++) flat(b, G.plane(0.022, 0.022), k % 2 ? CREAM : '#f0c040', [u + 0.058 * Math.cos(k * 0.785), 0.17 + 0.058 * Math.sin(k * 0.785), 0.069], undefined, [0, 0, k * 0.785]);
      flat(b, new THREE.CircleGeometry(0.026, 8), CREAM, [u, 0.17, 0.069]);
    }
  }
}

function gatehouse(b, x, z, tall) {
  // walls of rough brown stone under a rolled roof of white and coloured tile
  clad(b, 'stone', G.cyl(0.41, 0.44, 0.62, 12, { base: true }).scale(1, 1, 0.82), STONE, { at: [x, 0, z], to: WARM });
  b.add(G.cyl(0.4, 0.43, 0.61, 12, { base: true }).scale(1, 1, 0.82), STONE, { at: [x, 0, z] });
  for (const [a, y, w, h] of [[-0.62, 0.16, 0.1, 0.16], [0.62, 0.16, 0.1, 0.16], [-0.38, 0.43, 0.075, 0.1], [0.38, 0.43, 0.075, 0.1], [0, 0.43, 0.075, 0.1]])
    b.sub({ at: [x + 0.425 * Math.sin(a), y, z + 0.35 * Math.cos(a)], rot: [0, a * 1.1, 0] }, (p) => {
      flat(p, new THREE.CircleGeometry(1, 12).scale(w * 0.82, h * 0.78, 1), CREAM, [0, h / 2, 0.004]);
      flat(p, new THREE.CircleGeometry(1, 12).scale(w * 0.54, h * 0.54, 1), '#2c3c4c', [0, h / 2, 0.008], '#7c98ac');
      bar(p, 0, h / 2, 0.012, 0.008, h, 0.004, CREAM);
    });
  flat(b, new THREE.CircleGeometry(1, 12).scale(0.09, 0.17, 1), CREAM, [x, 0.16, z + 0.362]);
  flat(b, new THREE.CircleGeometry(1, 12).scale(0.066, 0.145, 1), '#5a3420', [x, 0.15, z + 0.366], '#a06c3c');
  // a chequered band, then the roof like icing
  for (let i = 0; i < 22; i++) {
    const a = -1.5 + (i / 21) * 3;
    for (const k of [0, 1]) flat(b, G.plane(0.058, 0.03), (i + k) % 2 ? '#2f6fc4' : CREAM, [x + 0.425 * Math.sin(a), 0.585 + k * 0.03, z + 0.352 * Math.cos(a)], undefined, [0, a, 0]);
  }
  const wavy = (r, y) => Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return [x + r * (1 + 0.05 * Math.cos(a * 6)) * Math.sin(a), y + 0.022 * Math.cos(a * 6), z + r * 0.84 * (1 + 0.05 * Math.cos(a * 6)) * Math.cos(a)];
  });
  clad(b, 'bcnTrencadis', G.lathe([[0.45, 0], [0.47, 0.03], [0.43, 0.09], [0.33, 0.2], [0.2, 0.29], [0.1, 0.33], [0.0, 0.34]], 18).scale(1, 1, 0.84), '#c89c6c', { at: [x, 0.63, z], to: '#fff8ea' });
  b.add(G.tube(wavy(0.45, 0.645), 0.03, 48, 5), CREAM, { ...FINE });
  for (let i = 0; i < 9; i++) {
    const a = -1.4 + i * 0.35;
    flat(b, G.ico(0.034, 1), i % 2 ? CREAM : TILES[(i * 2) % 7], [x + 0.36 * Math.sin(a), 0.8, z + 0.3 * Math.cos(a)]);
  }
  if (!tall) {
    // the toadstool
    b.add(G.lathe([[0.075, 0], [0.05, 0.08], [0.055, 0.2]], 9), CREAM, { at: [x, 0.94, z] });
    b.add(G.lathe([[0.05, 0], [0.155, 0.012], [0.165, 0.045], [0.125, 0.115], [0.05, 0.155], [0, 0.16]], 14), '#c03024', { at: [x, 1.13, z], to: '#f0604a' });
    for (let i = 0; i < 10; i++) {
      const a = -1.6 + i * 0.36,
        k = i % 2;
      flat(b, gem(0.017), '#ffffff', [x + (k ? 0.158 : 0.105) * Math.sin(a), k ? 1.185 : 1.262, z + (k ? 0.158 : 0.105) * Math.cos(a)]);
    }
    return;
  }
  // the slender tower in blue and white checks, with the four-armed cross
  const u = x - 0.14,
    v = z + 0.1;
  const radius = (k) => 0.1 - 0.032 * k + 0.01 * Math.sin(k * 9);
  b.add(G.lathe(Array.from({ length: 9 }, (_, i) => [radius(i / 8), 0.76 + i * 0.11]), 12), CREAM, { at: [u, 0, v] });
  for (let j = 0; j < 14; j++)
    for (let i = 0; i < 7; i++) {
      if ((i + j) % 2) continue;
      const a = -1.35 + i * 0.45,
        r = radius(j / 14) + 0.003;
      flat(b, G.plane(0.044, 0.06), '#2f6fc4', [u + r * Math.sin(a), 0.82 + j * 0.06, v + r * Math.cos(a)], undefined, [0, a, 0]);
    }
  b.add(G.lathe([[0.07, 0], [0.095, 0.03], [0.08, 0.08], [0.03, 0.12]], 10), CREAM, { at: [u, 1.64, v] });
  for (const [dx, dy, dz] of [[0, 0.1, 0], [-0.055, 0.045, 0], [0.055, 0.045, 0], [0, 0.045, 0.055]]) b.add(G.ico(0.028, 1), '#f4dca0', { at: [u + dx, 1.77 + dy, v + dz], to: '#ffffff', ...FINE });
  flat(b, G.cyl(0.012, 0.014, 0.12, 5), CREAM, [u, 1.8, v]);
}

// The dragon of the stair, sprawled over its fountain and looking at the viewer.
function dragon(b, x, y, z) {
  const spots = [[0, 0.05, 0.2, 0.05, 0], [0, 0.075, 0.12, 0.068, 5], [0, 0.085, 0.03, 0.078, 2], [0, 0.075, -0.06, 0.07, 3], [0.025, 0.06, -0.14, 0.05, 4], [0.06, 0.05, -0.2, 0.034, 0], [0.1, 0.045, -0.23, 0.022, 5]];
  for (const [u, v, w, r, t] of spots) b.add(G.ico(r, 1), TILES[t], { at: [x + u, y + v, z + w], scale: [1.15, 0.8, 1.1], to: mix(TILES[t], '#ffffff', 0.35), ...FINE });
  b.add(G.ico(0.052, 1), '#3f9a6c', { at: [x, y + 0.075, z + 0.27], scale: [1, 0.72, 1.25], to: '#b4e0a0', ...FINE });
  for (const s of [-1, 1]) {
    flat(b, gem(0.014), '#fff4d0', [x + s * 0.03, y + 0.108, z + 0.29]);
    flat(b, gem(0.007), '#20242c', [x + s * 0.032, y + 0.111, z + 0.3]);
    for (const w of [0.14, -0.05]) flat(b, G.tube([[x + s * 0.05, y + 0.075, z + w], [x + s * 0.13, y + 0.085, z + w + 0.02], [x + s * 0.15, y + 0.01, z + w + 0.055]], 0.019, 4, 5), '#e9b83c', [0, 0, 0]);
  }
  for (let i = 0; i < 9; i++) flat(b, G.cone(0.014, 0.034, 4), i % 2 ? '#e8562c' : '#f4efe2', [x, y + 0.15 - Math.abs(i - 4) * 0.006, z + 0.18 - i * 0.036]);
  for (let i = 0; i < 16; i++) flat(b, G.plane(0.018, 0.018), TILES[i % 8], [x + 0.055 * Math.sin(i * 2.4), y + 0.142, z + 0.16 - i * 0.018], undefined, [-1.2, 0, i]);
  // water runs from its mouth into the basin
  flat(b, G.tube([[x, y + 0.055, z + 0.33], [x, y + 0.02, z + 0.37], [x, y - 0.07, z + 0.385]], 0.009, 5, 4), '#dff4fa', [0, 0, 0]);
}

const STEPS = 11,
  RISE = 0.055,
  TREAD = 0.1,
  FOOT = -0.42;
function stair(b) {
  for (let i = 0; i < STEPS; i++) {
    const z = FOOT - i * TREAD;
    for (const s of [-1, 1]) solid(b, s * 0.4, ((i + 1) * RISE) / 2, z - TREAD / 2, 0.44, (i + 1) * RISE, TREAD, '#dcc8a0', CREAM);
    // stepped walls of mosaic squares, white and coloured in turn
    for (const x of [-0.67, 0.67]) {
      const y = (i + 1) * RISE + 0.09;
      solid(b, x, y / 2, z - TREAD / 2, 0.1, y, TREAD, i % 2 ? CREAM : TILES[(i + (x > 0 ? 3 : 0)) % 7], i % 2 ? '#ffffff' : TILES[(i + (x > 0 ? 3 : 0)) % 7]);
      for (const k of [-1, 1]) flat(b, G.plane(0.03, 0.03), i % 2 ? TILES[(i * 2 + (k > 0 ? 1 : 0)) % 7] : CREAM, [x + k * 0.022, y - 0.022, z + 0.002]);
    }
    solid(b, 0, ((i + 1) * RISE + 0.03) / 2, z - TREAD / 2, 0.34, (i + 1) * RISE + 0.03, TREAD, '#c8a070', WARM);
  }
  // planted islands, the serpent's medallion with the four bars, and the dragon
  const seat = (i) => (i + 1) * RISE + 0.03;
  b.add(G.cyl(0.15, 0.16, 0.11, 14, { base: true }), CREAM, { at: [0, 0, FOOT + 0.08] });
  flat(b, new THREE.CircleGeometry(0.13, 14).rotateX(-Math.PI / 2), '#48b4d0', [0, 0.112, FOOT + 0.08]);
  flat(b, new THREE.CircleGeometry(0.07, 14), '#f4c42c', [0, 0.19, FOOT + 0.004]);
  for (let i = 0; i < 4; i++) pane(b, -0.036 + i * 0.024, 0.19, FOOT + 0.007, 0.011, 0.1, '#d0202c');
  flat(b, G.torus(0.076, 0.012, 5, 16), '#3f9a5c', [0, 0.19, FOOT + 0.006]);
  dragon(b, 0, seat(5) + 0.02, FOOT - 0.6);
  for (const [x, i] of [[-0.12, 2], [0.12, 2], [-0.1, 9], [0.1, 9]]) flat(b, G.ico(0.06, 0), '#4c9a3c', [x, seat(i) + 0.03, FOOT - i * TREAD - 0.05], '#b4d868');
}

function hall(b, rand) {
  const y = STEPS * RISE,
    z = FOOT - STEPS * TREAD - 0.06,
    [w, d] = [2.5, 0.95],
    h = 0.52;
  solid(b, 0, y / 2, z - d / 2, w + 0.1, y, d, '#c8a070', '#e8d0a4');
  pane(b, 0, y + h / 2, z - 0.55, w, h, '#4c3c30', '#8c7458');
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.335 + (r % 2) * 0.1;
      if (Math.abs(x) > w / 2 - 0.03) continue;
      const lean = i === 0 || i === 7 ? (i ? -1 : 1) * 0.07 : 0;
      b.add(G.cyl(0.041, 0.053, h, 9, { base: true }), '#e8dcc0', { at: [x - lean * 0.6, y, z - 0.09 - r * 0.2], rot: [0, 0, -lean], to: '#ffffff' });
      if (r) continue;
      // white tile below, fluted stone above, a broad Doric head
      b.add(G.cyl(0.055, 0.056, h * 0.36, 9, { base: true }), '#ffffff', { at: [x - lean * 0.6, y, z - 0.09], ...FINE });
      b.add(G.cyl(0.1, 0.045, 0.06, 9), CREAM, { at: [x, y + h - 0.03, z - 0.09], ...FINE });
      bar(b, x, y + h + 0.008, z - 0.09, 0.2, 0.022, 0.18, CREAM);
    }
  // mosaic roundels glint in the ceiling; the architrave has its triglyphs
  for (let i = 0; i < 5; i++) flat(b, new THREE.CircleGeometry(0.055, 9), TILES[(i * 3) % 7], [(i - 2) * 0.42, y + h - 0.1, z - 0.54]);
  solid(b, 0, y + h + 0.055, z - d / 2 + 0.03, w + 0.06, 0.075, d + 0.05, '#e4d0a8', CREAM);
  for (let i = 0; i < 26; i++) bar(b, (i - 12.5) * 0.098, y + h + 0.05, z + 0.058, 0.03, 0.05, 0.008, '#c8a878');
  solid(b, 0, y + h + 0.105, z - d / 2 + 0.04, w + 0.14, 0.03, d + 0.12, CREAM);
  for (let i = 0; i < 13; i++) flat(b, gem(0.017), '#e8d8b8', [(i - 6) * 0.2, y + h + 0.085, z + 0.105]);
  // the bench winds along the edge like a sea serpent
  const deck = y + h + 0.12,
    n = 52,
    line = Array.from({ length: n + 1 }, (_, i) => [((i / n) - 0.5) * (w + 0.06), z + 0.02 - 0.075 * (1 - Math.cos((i / n) * Math.PI * 10))]);
  for (let i = 0; i < n; i++) {
    const [p, q] = [line[i], line[i + 1]],
      a = -Math.atan2(q[1] - p[1], q[0] - p[0]),
      l = Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.006,
      tone = TILES[(i * 5 + Math.floor(i / 7)) % 8],
      at = [(p[0] + q[0]) / 2, deck + 0.06, (p[1] + q[1]) / 2];
    clad(b, 'bcnTrencadis', G.box(l, 0.12, 0.036), mix(tone, '#ffffff', 0.12), { at, rot: [0, a, 0] });
    flat(b, G.box(l, 0.024, 0.05), i % 3 ? CREAM : TILES[(i + 3) % 8], [at[0], deck + 0.128, at[2]], undefined, [0, a, 0]);
  }
  clad(b, 'plaster', G.box(w, 0.01, d - 0.1), '#e8cc98', { at: [0, deck, z - d / 2] });
  crowd(b, 9, [-1.1, 1.1], [z - 0.7, z - 0.25], rand, { y: deck, s: 0.23 });
  for (const x of [-0.42, 0.36]) stroller(b, x, STEPS * RISE * 0.45, FOOT - 0.42, rand, { s: 0.22, turn: 0.5 });
}

// Umbrella pine: a leaning trunk with forked boughs under flat clouds of leaf.
function pine(b, x, y, z, s, rand) {
  const lean = (rand() - 0.5) * 0.14 * s;
  b.add(G.tube([[x, y, z], [x + lean * 0.3, y + 0.6 * s, z], [x + lean, y + 1.12 * s, z]], 0.036 * s, 6, 6), '#7a4a30', { to: '#b47c50' });
  const spots = [[0, 1.24, 0, 0.3], [-0.3, 1.13, 0.06, 0.22], [0.3, 1.15, 0.03, 0.23], [0.06, 1.13, 0.19, 0.2], [0.05, 1.33, -0.06, 0.2]].map(([u, v, w, r]) => [x + lean + u * s, y + v * s, z + w * s, r * s, 0.5]);
  for (const s2 of [-1, 1]) b.add(G.tube([[x + lean * 0.6, y + 0.82 * s, z], [x + lean + s2 * 0.24 * s, y + 1.08 * s, z + 0.03]], 0.016 * s, 2, 4), '#8a5636', FINE);
  for (const [u, v, w, r, tall] of spots) clump(b, u, v, w, r, DEEP, rand, tall);
  loose(b, spots, 26, 0.02 * s, MID, rand);
}

export function parkGuell(b, rand) {
  clad(b, 'plaster', G.box(5.2, 0.012, 1.7), '#e0c08c', { at: [0, 0.008, -0.8] });
  wall(b);
  gatehouse(b, -1.24, -0.42, true);
  gatehouse(b, 1.24, -0.42, false);
  // the iron gate stands open, with its fan-palm leaves
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = s * (0.88 - (i % 2) * 0.0),
      z = -0.02 - i * 0.075;
    bar(b, x, 0.15, z, 0.008, 0.3, 0.008, '#2c3430');
    flat(b, G.cone(0.034, 0.05, 5), '#3c5048', [x, 0.27, z], undefined, [Math.PI, 0, 0]);
  }
  stair(b);
  hall(b, rand);
  // the hill: rough stone terraces, shrubs, agaves, carobs and pines
  for (const [x, w, h, z] of [[-1.95, 1.25, 0.42, -1.55], [1.95, 1.25, 0.42, -1.55], [-1.9, 1.3, 0.85, -2.1], [1.9, 1.3, 0.85, -2.1]]) {
    clad(b, 'stone', G.box(w, h, 0.5, { base: true }), '#a07c54', { at: [x, 0, z], to: '#d8b484' });
    for (let i = 0; i < 5; i++) faded(shrub, b, x + (i - 2) * w * 0.22, h, z + 0.12, 0.13 + rand() * 0.06, rand);
  }
  for (const [x, z] of [[-2.3, -0.9], [-1.95, -1.05], [2.3, -0.95], [1.9, -1.05], [-0.98, -0.95], [0.98, -0.95]]) {
    for (let i = 0; i < 7; i++) flat(b, G.cone(0.02, 0.2, 4), '#5c9a7c', [x + (i - 3) * 0.024, 0.09, z], '#b8dcb4', [0, 0, (3 - i) * 0.32]);
  }
  for (const [x, z, s] of [[-2.25, -1.3, 1.2], [2.3, -1.3, 1.25], [-1.55, -2.0, 1.35], [1.6, -2.05, 1.4], [0.2, -2.5, 1.45], [-0.75, -2.6, 1.3]]) faded(pine, b, x, 0, z, s, rand);
  for (const [x, z, s] of [[-2.6, -2.4, 1.2], [2.65, -2.4, 1.15], [0.9, -2.7, 1.3]]) faded(farTree, b, x, 0.2, z, s, rand, MID);
  crowd(b, 9, [-0.75, 0.75], [-0.34, 0.02], rand, { s: 0.24 });
}
