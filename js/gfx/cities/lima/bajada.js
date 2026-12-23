/**
 * The ground Barranco stands on: the terrace above the promenade with its painted
 * and flowering wall, the double stair up to the park, and the cleft where the
 * Bajada de los Banos runs down between house walls from the square of La Ermita.
 * Levels come from ./land.js; uses kit.js, the shared plants and stone skin and
 * the plaster of ./forms.js.
 */
import { THREE, G } from '../../kit.js';
import { addRaw, mix } from '../shared/shapes.js';
import { ivy, shrub, MID } from '../shared/plants.js';
import { clad } from '../shared/skins.js';
import { CREAM, IRON, SHADE, archPts, balustrade, halo, lerp, pick, plaster, pool, rod, wash } from './forms.js';
import { print } from './prints.js';
import { door, wallLamp, window } from './openings.js';
import { lamp } from './street.js';
import { CLEFT, END, FRONT, HEAD, START, STEPS, TOP, ground } from './land.js';

const MAGENTA = ['#d42a86', '#ee5aa8', '#c01c74', '#f58ac4', '#e0409a'],
  CORAL = ['#f0603c', '#ff8a4c', '#e8483c', '#ffa868'];

const BRACT = new THREE.TetrahedronGeometry(1);

/** Bougainvillea tumbling down a wall: `n` papery bracts over leaves. */
export function bougainvillea(b, x0, x1, y0, y1, z, rand, n, tones = MAGENTA) {
  const wave = (x) => 0.5 + 0.32 * Math.sin(x * 2.3 + x0) + 0.18 * Math.sin(x * 5.9);
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, rand()),
      drop = rand() * rand() * wave(x),
      y = lerp(y1, y0, drop),
      r = 0.042 + rand() * 0.044,
      c = pick(tones, rand);
    if (i % 3 === 0) b.add(BRACT, '#2f6a34', { at: [x, y - 0.02, z], rot: [rand() * 3, rand() * 3, 0], scale: r * 1.5, to: '#7cb04c', mat: 'flat' });
    b.add(BRACT, mix(c, '#7a1450', 0.25), { at: [x, y, z + 0.02 + rand() * 0.045], rot: [rand() * 3, rand() * 3, 0], scale: [r * 1.25, r, r * 0.8], to: mix(c, '#ffffff', 0.18), mat: 'flat' });
  }
}

// ---------- the ground ----------
function lie(b) {
  const quads = [],
    xs = [2.2, 4.4, 7, 10, 14, 20, 30, END],
    zs = [-4.4, -5.2, -6, -7, -8.2, -11, -13.2];
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < zs.length - 1; j++) {
      const p = (x, z) => [x, ground(z), z];
      quads.push([p(xs[i], zs[j]), p(xs[i + 1], zs[j]), p(xs[i + 1], zs[j + 1]), p(xs[i], zs[j + 1])]);
    }
  const pos = quads.flatMap(([a, c, d, e]) => [a, c, d, a, d, e].flat()),
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  b.add(g, '#a4937f', { to: '#a09086' });
  const slab = (x0, x1, z0, z1) => clad(b, 'stone', G.box(x1 - x0, 0.05, z0 - z1), '#c4b49c', { at: [(x0 + x1) / 2, TOP - 0.025, (z0 + z1) / 2] });
  slab(START, HEAD[0], FRONT, STEPS[1]);
  slab(HEAD[1], END, FRONT, STEPS[1]);
  slab(START, END, STEPS[1], -4.5);
  // lines of paving on the square of La Ermita
  for (let i = 0; i < 6; i++) b.add(G.box(1.9, 0.004, 0.02), '#e8dcc4', { at: [5.1, TOP + 0.002, -3.85 - i * 0.14] });
}

function retainingWall(b, rand) {
  for (const [x0, x1] of [[START, CLEFT[0]], [CLEFT[1], END]]) {
    clad(b, 'stone', G.box(x1 - x0, TOP - 0.02, 0.4), '#a08a74', { at: [(x0 + x1) / 2, (TOP - 0.02) / 2, FRONT - 0.2], to: '#cdb698' });
    b.add(G.box(x1 - x0 + 0.05, 0.05, 0.14), CREAM, { at: [(x0 + x1) / 2, TOP + 0.01, FRONT - 0.03] });
    b.add(G.box(x1 - x0, 0.07, 0.05), '#8c7c6c', { at: [(x0 + x1) / 2, 0.035, FRONT + 0.02], to: '#b4a48e' });
  }
  clad(b, 'stone', G.box(0.4, TOP - 0.02, 1.4), '#a08a74', { at: [START + 0.2, (TOP - 0.02) / 2, FRONT - 0.7], to: '#cdb698' });
  // murals either side of the Bajada, in plaster frames
  for (const [name, x, w, tint] of [['waves', 3.43, 1.56, '#ffffff'], ['birds', 7.13, 2.1, '#ffffff'], ['waves', 26.1, 2.4, '#ffe6d8']]) {
    print(b, name, x, 0.12, FRONT + 0.012, w, 0.72, { tint });
    for (const v of [0.11, 0.85]) b.add(G.box(w + 0.06, 0.025, 0.03), CREAM, { at: [x, v, FRONT + 0.01] });
    for (const s of [-1, 1]) b.add(G.box(0.03, 0.75, 0.03), CREAM, { at: [x + s * (w / 2 + 0.015), 0.48, FRONT + 0.01] });
    wash(b, x, 0.55, FRONT + 0.02, w * 0.9, 1.0, '#ffb552', 0.2);
  }
  bougainvillea(b, START, START + 0.3, 0.2, TOP + 0.08, FRONT + 0.02, rand, 60);
  bougainvillea(b, 8.35, 9.1, 0.2, TOP + 0.1, FRONT + 0.02, rand, 170);
  bougainvillea(b, 11.95, 12.95, 0.15, TOP + 0.1, FRONT + 0.02, rand, 230, CORAL);
  bougainvillea(b, 13.6, 15.2, 0.3, TOP + 0.1, FRONT + 0.02, rand, 150);
  bougainvillea(b, 15.8, 21.9, 0.12, TOP + 0.1, FRONT + 0.02, rand, 760);
  bougainvillea(b, 22, 24.7, 0.2, TOP + 0.1, FRONT + 0.02, rand, 240, CORAL);
  bougainvillea(b, 27.5, 31, 0.15, TOP + 0.1, FRONT + 0.02, rand, 260);
  bougainvillea(b, 31, 38, 0.15, TOP + 0.1, FRONT + 0.02, rand, 200, CORAL);
  for (const x of [9.1, 12.4, 24.4]) ivy(b, x, 0.02, FRONT + 0.012, 0.8, 0.8, rand);
  // a slim iron rail along the edge of the terrace
  for (const [x0, x1] of [[START + 0.05, CLEFT[0] - 0.4], [CLEFT[1] + 0.4, 9.0], [12.2, 44]]) {
    for (const v of [0.09, 0.17]) b.add(G.box(x1 - x0, 0.01, 0.01), IRON, { at: [(x0 + x1) / 2, TOP + 0.03 + v, FRONT - 0.03] });
    const n = Math.round((x1 - x0) / 0.24);
    for (let i = 0; i <= n; i++) b.add(G.box(0.012, 0.18, 0.012, { base: true }), IRON, { at: [lerp(x0, x1, i / n), TOP + 0.03, FRONT - 0.03] });
  }
}

/** Two flights against the wall, meeting at a landing over a lion's spout. */
export function doubleStair(b, x) {
  const n = 10,
    run = 1.02,
    deep = 0.3,
    half = 0.32,
    z = FRONT + deep / 2;
  clad(b, 'stone', G.box(half * 2, TOP, deep, { base: true }), '#e6d2b0', { at: [x, 0, z], to: '#fffaec' });
  b.add(G.box(half * 2 + 0.06, 0.04, deep + 0.05), CREAM, { at: [x, TOP + 0.005, z] });
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const u = x + s * (half + run * (1 - (i + 0.5) / n)),
        h = (TOP * (i + 1)) / (n + 1);
      clad(b, 'stone', G.box(run / n, h, deep, { base: true }).translate(u - x, 0, 0), '#e6d2b0', { at: [x, 0, z], to: mix('#e6d2b0', '#fffaec', (i + 1) / n) }); // courses that run on from step to step
      b.add(G.box(run / n + 0.012, 0.016, deep + 0.03), '#fff8e8', { at: [u, h, z] });
      // sloping balustrade
      b.add(G.box(0.026, 0.17, 0.026, { base: true }), SHADE, { at: [u, h, z + deep / 2 - 0.02], to: CREAM });
    }
  for (const s of [-1, 1]) {
    rod(b, [x + s * (half + run), 0.2, z + deep / 2 - 0.02], [x + s * half, TOP + 0.13, z + deep / 2 - 0.02], 0.022, CREAM, { seg: 4 });
    b.add(G.box(0.1, 0.3, 0.1, { base: true }), SHADE, { at: [x + s * (half + run + 0.03), 0, z + deep / 2 - 0.03], to: CREAM });
    b.add(G.sphere(0.055, 8, 6), CREAM, { at: [x + s * (half + run + 0.03), 0.35, z + deep / 2 - 0.03] });
  }
  balustrade(b, x, TOP + 0.02, z + deep / 2 - 0.02, half * 2, 0.17, { piers: 1, step: 0.07 });
  // the niche, its shell, the spout and a basin
  const f = FRONT + deep;
  b.add(G.extrude(archPts(0, 0, 0.36, 0.42, 9), 0.03), CREAM, { at: [x, 0.1, f] });
  b.add(G.extrude(archPts(0, 0, 0.28, 0.42, 9), 0.02), '#4a7078', { at: [x, 0.1, f + 0.01], to: '#a8c4b8' });
  for (let i = -3; i <= 3; i++) rod(b, [x, 0.52, f + 0.025], [x + 0.12 * Math.sin(i * 0.45), 0.52 + 0.12 * Math.cos(i * 0.45), f + 0.025], 0.01, '#fff4dc', { seg: 4 });
  b.add(G.sphere(1, 9, 7), '#c89a4c', { at: [x, 0.42, f + 0.03], scale: [0.055, 0.06, 0.04], to: '#f0cc80' });
  b.add(G.torus(0.05, 0.02, 4, 9), '#a87838', { at: [x, 0.42, f + 0.022], to: '#e0b060' });
  b.add(G.tube([[x, 0.4, f + 0.06], [x, 0.36, f + 0.1], [x, 0.2, f + 0.11]], 0.009, 5, 4), '#e8f8fa');
  b.add(G.lathe([[0.05, 0], [0.09, 0.05], [0.17, 0.1], [0.18, 0.13], [0.15, 0.13], [0, 0.1]], 12), '#c8b494', { at: [x, 0.05, f + 0.1], scale: [1.2, 1, 0.75], to: '#fff4dc' });
  b.add(G.cyl(0.16, 0.16, 0.01, 12), '#8cc0c8', { at: [x, 0.172, f + 0.1], scale: [1.2, 1, 0.75] });
  halo(b, x, 0.5, f + 0.08, 0.4, '#ffc870', 0.4);
}

// ---------- the Bajada ----------
const LEAN = Math.atan2(CLEFT[0] - HEAD[0], FRONT - STEPS[0]); // how far its walls splay

function sideWall(b, side, rand) {
  const [front, back] = side < 0 ? [CLEFT[0], HEAD[0]] : [CLEFT[1], HEAD[1]],
    long = Math.hypot(front - back, FRONT - STEPS[0]),
    wall = side < 0 ? '#e0903c' : '#c8584a';
  b.sub({ at: [(front + back) / 2, 0, (FRONT + STEPS[0]) / 2], rot: [0, -side * (Math.PI / 2 + LEAN), 0] }, (p) => {
    const at = (u) => -side * u * -1; // u runs from the mouth (-) to the steps (+)
    plaster(p, G.box(long, TOP, 0.12, { base: true }), mix(wall, '#54303c', 0.35), { at: [0, 0, -0.06], to: wall });
    p.add(G.box(long, 0.16, 0.03, { base: true }), '#8c7666', { at: [0, 0, 0.005], to: '#b8a48c' });
    p.add(G.box(long + 0.04, 0.045, 0.16), CREAM, { at: [0, TOP + 0.01, -0.04] });
    door(p, at(-0.22), 0.012, 0.2, 0.52, { tone: side < 0 ? '#2f7a70' : '#3c5a9c', step: false });
    window(p, at(0.2), 0.32, 0.004, 0.13, 0.26, { on: true, shutters: side < 0 ? '#2f7a70' : '#e8c04c' });
    wallLamp(p, at(-0.02), 0.62, 0.01);
    pool(p, at(-0.1), 0.02, 0.3, 0.5, '#ffb552', 0.42, 0.32);
    bougainvillea(p, -long / 2, long / 2, 0.45, TOP + 0.09, 0.02, rand, 100, side < 0 ? MAGENTA : CORAL);
  });
}

function descent(b, rand) {
  const [x0, x1] = HEAD,
    mid = (x0 + x1) / 2,
    n = 10,
    run = (STEPS[0] - STEPS[1]) / n;
  clad(b, 'setts', G.box(CLEFT[1] - CLEFT[0], 0.014, FRONT - STEPS[0] + 0.05), '#8e8078', { at: [(CLEFT[0] + CLEFT[1]) / 2, 0.007, (FRONT + STEPS[0]) / 2] });
  b.add(G.box(0.07, 0.02, FRONT - STEPS[0]), '#c4b6a0', { at: [mid, 0.01, (FRONT + STEPS[0]) / 2] });
  for (let i = 0; i < n; i++) {
    const h = ((i + 1) * TOP) / n,
      z = STEPS[0] - (i + 0.5) * run;
    clad(b, 'stone', G.box(x1 - x0, h, run, { base: true }), '#9c8a78', { at: [mid, 0, z], to: mix('#c4ae94', '#ecd8b6', i / n) });
    b.add(G.box(x1 - x0, 0.016, 0.03), '#f0e4cc', { at: [mid, h, z + run / 2 - 0.01] });
  }
  for (const s of [-1, 1]) {
    const x = mid + (s * (x1 - x0)) / 2;
    plaster(b, G.box(0.1, TOP, STEPS[0] - STEPS[1], { base: true }), s < 0 ? '#a86434' : '#98443c', { at: [x + s * 0.05, 0, (STEPS[0] + STEPS[1]) / 2], to: s < 0 ? '#e0903c' : '#c8584a' });
    b.add(G.box(0.14, 0.04, STEPS[0] - STEPS[1]), CREAM, { at: [x + s * 0.05, TOP + 0.01, (STEPS[0] + STEPS[1]) / 2] });
    // handrails
    const u = x - s * 0.1;
    rod(b, [u, 0.2, STEPS[0] + 0.04], [u, TOP + 0.2, STEPS[1]], 0.009, IRON);
    for (let i = 0; i <= 4; i++) b.add(G.box(0.012, 0.2, 0.012, { base: true }), IRON, { at: [u, (TOP * i) / 4, lerp(STEPS[0] + 0.04, STEPS[1], i / 4)] });
    lamp(b, x + s * 0.02, TOP, STEPS[1] - 0.12, { h: 0.55, arms: 0, slim: 0.8, pool: 0.45 });
    // flowerpots down the steps
    for (let i = 0; i < n; i += 3) {
      const y = ((i + 1) * TOP) / n,
        z = STEPS[0] - (i + 0.5) * run;
      b.add(G.cyl(0.036, 0.026, 0.055, 7, { base: true }), '#c86840', { at: [x - s * 0.04, y, z] });
      shrub(b, x - s * 0.04, y + 0.045, z, 0.045, rand, MID);
      b.add(G.ico(0.02, 0), pick(CORAL, rand), { at: [x - s * 0.04, y + 0.1, z + 0.03], mat: 'flat' });
    }
  }
  pool(b, mid, 0.015, FRONT - 0.25, 0.9, '#ffb552', 0.4, 0.6);
}

export function terrace(b, rand) {
  lie(b);
  retainingWall(b, rand);
  descent(b, rand);
  sideWall(b, -1, rand);
  sideWall(b, 1, rand);
}

// The slope between the cliff top and the first houses, thick with planting,
// with a path of steps down through it.
export function shoulder(b, rand) {
  const pos = [],
    colours = [],
    top = [[2.05, 2.05, -3.0], [2.3, 2.06, -3.7], [2.4, 2.06, -4.6], [2.45, 2.06, -5.8]],
    low = [[2.62, 0.95, -2.2], [2.75, 0.95, -3.1], [2.85, 1.0, -4.5], [2.9, 1.35, -6]];
  for (let i = 0; i < 3; i++) for (const t of [[top[i], low[i], low[i + 1]], [top[i], low[i + 1], top[i + 1]]]) {
    pos.push(...t.flat());
    const c = mix('#4c7a34', '#8ca84c', rand());
    for (let k = 0; k < 3; k++) colours.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(b, g);
  for (let i = 0; i < 46; i++) {
    const k = rand(),
      v = rand(),
      x = lerp(1.95, 2.68, k),
      y = lerp(2.08, 0.6, Math.pow(k, 0.8)) * (0.5 + 0.5 * v) + 0.02;
    shrub(b, x, y, -1.75 - (1 - k) * 1.2 - (1 - v) * 0.2, 0.09 + rand() * 0.09, rand);
  }
  bougainvillea(b, 2.1, 2.6, 0.7, 2.0, -1.72, rand, 90);
  for (let i = 0; i < 24; i++) b.add(G.ico(0.05 + rand() * 0.06, 0), mix('#6c5a4c', '#a88e70', rand()), { at: [1.95 + rand() * 0.62, 0.04 + rand() * 0.3, -1.45 - rand() * 0.5], rot: [rand() * 3, rand() * 3, 0], mat: 'flat' });
}
