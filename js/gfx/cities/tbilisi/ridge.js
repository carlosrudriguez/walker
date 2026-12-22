/**
 * The lie of the land: the terraces of the old town climbing to the Sololaki
 * ridge on the left bank, the river with its two quays, the cliff of Metekhi and
 * the hill of the cathedral on the right bank. ground(x, z) gives the height of
 * the land and level(z) that of the water, so that everything else can stand on
 * them. Uses kit.js and the shapes of ../shared/.
 */
import { THREE, G, col, mulberry } from '../../kit.js';
import { addRaw } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';

const ss = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bell = (d, w) => Math.exp(-((d / w) ** 2));

// ---------- the river ----------
export const NEAR = -1.15,
  FAR = -16.4;
export const river = (z) => {
  const k = Math.max(0, Math.min(1, (NEAR - z) / (NEAR - FAR)));
  return { x: 12.95 - 1.1 * Math.sin(k * 2.2) + 1.9 * k * k, half: 2.35 - 1.15 * Math.sqrt(k) + 0.1 * k };
};
export const level = (z) => 0.02 + 1.55 * Math.pow(Math.max(0, (NEAR - z) / (NEAR - FAR)), 0.9);

// ---------- the land ----------
export const METEKHI = [16.0, -5.25],
  HILL = [19.6, -7.7];

function left(x, z) {
  const back = -z;
  // two terraces of the old town, held by walls
  const first = 0.85 * ss(3.95, 4.1, back),
    second = 0.72 * ss(5.5, 5.65, back) * (1 - ss(3.4, 4.4, x) * (1 - ss(10.6, 11.2, x)) * 0.75);
  const crest = 2.78 + 0.12 * Math.sin(x * 0.7 + 1) + 0.16 * Math.sin(x * 0.31) + 0.35 * ss(-6, -13, x);
  const slope = ss(6.1, 8.1, back) * (1 - 0.5 * ss(10.2, 13.5, back));
  // the rock stands proud below the fortress
  const rock = 0.1 * Math.sin(x * 3.1 + z * 2.3) * Math.sin(z * 3.3 - x * 1.7) * ss(6, 6.6, back) * (1 - ss(7.7, 8.2, back));
  // the knoll that carries the back wall of the fortress
  const knoll = 3.25 * ss(3.4, 1.9, Math.hypot((x - 6.6) * 0.72, (z + 9.8) * 1.5));
  return Math.max(first + second, crest * slope + rock, knoll);
}

function right(x, z) {
  const back = -z;
  const town = ss(20.2, 21.4, x) * (0.8 * ss(3.95, 4.1, back) + 0.75 * ss(5.5, 5.65, back) + 0.9 * ss(6.6, 8.6, back));
  const cliff = 1.62 * ss(1.55, 1.05, Math.hypot((x - METEKHI[0]) * 0.86, (z - METEKHI[1]) * 0.95));
  const d = Math.hypot((x - HILL[0]) * 0.72, z - HILL[1]);
  const mount = 1.72 * ss(3.6, 1.75, d) + 0.1 * Math.sin(x * 2.7 + z) * bell(d - 2.6, 0.7);
  const rear = 1.5 * ss(6.5, 9.5, back);
  return Math.max(town, cliff, mount, rear);
}

export function ground(x, z) {
  const { x: mid, half } = river(z),
    side = x - mid,
    over = Math.abs(side) - half,
    quay = level(z) + 0.2;
  const h = side < 0 ? left(x, z) : right(x, z);
  const steep = side < 0 ? 1.2 : 0.42;
  return z > -1.6 ? h * ss(0, steep, over) : Math.max(quay * ss(-1.6, -3, z), h * ss(0, steep, over));
}

const TONES = {
  street: ['#a89cb0', '#b8accc'],
  wall: ['#8c7c90', '#c4b0bc'],
  rock: ['#5c5262', '#a08c8c'],
  scrub: ['#3c5a46', '#6e8a5a'],
  lawn: ['#3a6e44', '#6c9c56'],
};
const tint = Object.fromEntries(Object.entries(TONES).map(([k, v]) => [k, v.map((c) => col(c))]));

function kind(x, z, steep, y) {
  const left = x < river(z).x;
  if (left) {
    if (z > -6.05 && y < 1.65) return steep > 0.45 ? 'wall' : 'street';
    return steep > 0.3 && z > -8.6 ? 'rock' : 'scrub';
  }
  const cliff = Math.hypot((x - METEKHI[0]) * 0.86, (z - METEKHI[1]) * 0.95);
  if (cliff < 1.75) return steep > 0.25 ? 'rock' : 'street';
  if (x < 22.1 && z > -3.6) return 'lawn';
  if (x > 20.8 && z > -6.6) return steep > 0.45 ? 'wall' : 'street';
  return steep > 0.55 ? 'rock' : 'scrub';
}

// One bank as a mesh of facets, `n` cells across and `m` deep.
function bank(b, xs, zs, rand) {
  const pos = [],
    colours = [],
    paved = { street: [], wall: [] },
    c = new THREE.Color(),
    u = new THREE.Vector3(),
    v = new THREE.Vector3();
  const face = (p, q, r) => {
    u.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    v.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]);
    const steep = 1 - u.cross(v).normalize().y,
      [x, y, z] = [0, 1, 2].map((i) => (p[i] + q[i] + r[i]) / 3),
      what = kind(x, z, steep, y),
      [low, high] = tint[what];
    if (paved[what]) return void paved[what].push(...p, ...q, ...r);
    c.copy(low).lerp(high, 0.25 + 0.3 * Math.sin(x * 2.3 + z * 3.1) * Math.sin(z * 1.7 - x) + rand() * 0.45);
    pos.push(...p, ...q, ...r);
    for (let i = 0; i < 3; i++) colours.push(c.r, c.g, c.b);
  };
  const grid = zs.map((z, j) =>
    xs(z).map((x, i, all) => {
      const loose = i && i < all.length - 1 && j && j < zs.length - 1 && ['rock', 'scrub'].includes(kind(x, z, 0.4, ground(x, z)));
      const [px, pz] = loose ? [x + (rand() - 0.5) * 0.16, z + (rand() - 0.5) * 0.14] : [x, z];
      return [px, ground(px, pz), pz];
    })
  );
  for (let j = 1; j < zs.length; j++)
    for (let i = 1; i < grid[0].length; i++) {
      const [p, q, r, s] = [grid[j - 1][i - 1], grid[j - 1][i], grid[j][i], grid[j][i - 1]];
      if ((i + j) % 2) face(p, q, r), face(p, r, s);
      else face(p, q, s), face(q, r, s);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(b, g);
  for (const [what, skin] of [['street', 'setts'], ['wall', 'stone']]) {
    if (!paved[what].length) continue;
    const f = new THREE.BufferGeometry();
    f.setAttribute('position', new THREE.Float32BufferAttribute(paved[what], 3));
    f.computeVertexNormals();
    clad(b, skin, f, TONES[what][0], { to: TONES[what][1] });
  }
}

const steps = (from, to, by) => Array.from({ length: Math.round(Math.abs(to - from) / by) + 1 }, (_, i, a = Math.round(Math.abs(to - from) / by)) => from + ((to - from) * i) / a);

export function land(b) {
  const rand = mulberry(8081);
  // rows close together where the terraces and cliffs step up
  const zs = [-0.3, -1.15, -2.2, -3.2, -3.94, -4.12, -4.8, -5.48, -5.67, ...steps(-5.95, -8.4, 0.27), -9.1, -10, -11, -12.2, -13.6, -15, -16.4];
  const cut = (z) => [river(z).x - river(z).half - 0.02, river(z).x + river(z).half + 0.02];
  bank(b, (z) => [...steps(-30, -13, 1.5), ...steps(-12.4, 3.6, 0.55), ...steps(4, 9.6, 0.3)].map((x) => Math.min(x, cut(z)[0] - 1)).concat(steps(0, 1, 0.2).map((k) => cut(z)[0] - 1 + Math.max(0.0, k))), zs, rand);
  const zr = [-0.3, -1.15, -2.2, -3.0, ...steps(-3.25, -6.4, 0.24), ...steps(-6.8, -10, 0.45), -11, -12.2, -13.6, -15, -16.4];
  bank(b, (z) => steps(0, 1, 0.1).map((k) => cut(z)[1] + k * 0.9).concat(steps(1.2, 5.6, 0.28).map((k) => cut(z)[1] + k), steps(6.2, 11, 0.6).map((k) => cut(z)[1] + k), steps(12, 28, 1.4).map((k) => cut(z)[1] + k)), zr, rand);
}

// Stone quays with a coping, and the balustrade of the near embankment with its globes.
export function quays(b, night) {
  const zs = steps(NEAR, FAR, 0.95);
  for (const s of [-1, 1])
    for (let i = 1; i < zs.length; i++) {
      const [p, q] = [zs[i - 1], zs[i]].map((z) => [river(z).x + s * (river(z).half + 0.02), ground(river(z).x + s * (river(z).half + 0.05), z), z]);
      const l = Math.hypot(q[0] - p[0], q[2] - p[2]),
        top = Math.max(p[1], q[1], 0.02) + 0.07,
        turn = Math.atan2(p[2] - q[2], q[0] - p[0]);
      const at = [(p[0] + q[0]) / 2, 0, (p[2] + q[2]) / 2];
      b.add(G.box(l + 0.04, top, 0.12, { base: true }), '#6c6480', { at, rot: [0, turn, 0], to: '#b4a8bc' });
      b.add(G.box(l + 0.05, 0.035, 0.17), '#d0c4cc', { at: [at[0], top, at[2]], rot: [0, turn, 0] });
      if (i % 2 === 0) {
        const x = at[0] + s * 0.16,
          k = 1 - i * 0.02;
        b.add(G.cyl(0.014, 0.022, 0.55 * k, 6, { base: true }), '#2a2c3c', { at: [x, top, at[2]] });
        b.add(G.sphere(0.055 * k, 8, 6), '#ffe6b0', { at: [x, top + 0.6 * k, at[2]], mat: 'glow' });
        night.halo(x, top + 0.6 * k, at[2] + 0.04, 0.75, '#ffb050', 0.55);
        night.lamp(x, top + 0.6 * k, at[2], 1.9, 1.5);
      }
    }
  const { x, half } = river(NEAR),
    [x0, x1] = [x - half - 0.12, x + half + 0.12],
    n = 34;
  b.add(G.box(x1 - x0, 0.1, 0.22, { base: true }), '#8c849c', { at: [x, 0, -0.98], to: '#c4bac8' });
  b.add(G.box(x1 - x0, 0.035, 0.16), '#ddd2d6', { at: [x, 0.33, -0.98] });
  for (let i = 0; i <= n; i++) b.add(G.lathe([[0.028, 0], [0.016, 0.05], [0.032, 0.11], [0.014, 0.19], [0.026, 0.22]], 6), '#a89eb4', { at: [x0 + ((x1 - x0) * i) / n, 0.1, -0.98], to: '#e4d8da' });
  for (let i = 0; i <= 4; i++) {
    const u = x0 + ((x1 - x0) * i) / 4;
    b.add(G.box(0.17, 0.4, 0.2, { base: true }), '#8c849c', { at: [u, 0, -0.98], to: '#d4c8d0' });
    b.add(G.box(0.21, 0.035, 0.24), '#e8dcdc', { at: [u, 0.41, -0.98] });
    b.add(G.sphere(0.06, 9, 7), '#ffe6b0', { at: [u, 0.49, -0.98], mat: 'glow' });
    night.halo(u, 0.49, -0.92, 0.7, '#ffb050', 0.6);
    night.lamp(u, 0.55, -0.85, 1.5, 1.2);
  }
}
