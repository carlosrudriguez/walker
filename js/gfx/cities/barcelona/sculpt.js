/**
 * Carving tools for Barcelona: sheets of stone pushed in and out by a function
 * (Gaudí's façades have hardly a flat surface), robed figures, iron strands and
 * the quiet detail that casts no shadow. Parts marked `fine` are collected in the
 * Bake under that name and leave it through fineMesh() before build().
 * Uses kit.js, its vendored geometry merger and ../shared/shapes.js.
 */
import { THREE, G, MAT, col } from '../../kit.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';
import { SKINS } from '../shared/skins.js';
import { addRaw, mix } from '../shared/shapes.js';

export const TAU = Math.PI * 2;
export const FINE = { mat: 'fine' };

// ---------- detail without a shadow ----------
export function fineMesh(b) {
  const list = b.parts.fine;
  delete b.parts.fine;
  const mesh = new THREE.Mesh(mergeGeometries(list, false), MAT.matte);
  for (const g of list) g.dispose();
  mesh.receiveShadow = true;
  return mesh;
}
// Draw something far off without its shadow: draw(b, ...) with its parts renamed.
export function faded(draw, b, ...rest) {
  b.sub({}, (p) => {
    draw(p, ...rest);
    for (const [from, to] of [['leaf', 'bcnLeaf'], ['matte', 'fine']]) {
      if (!p.parts[from]) continue;
      p.parts[to] = [...(p.parts[to] || []), ...p.parts[from]];
      delete p.parts[from];
    }
  });
}
export const flat = (b, geometry, colour, at, to, rot) => b.add(geometry, colour, { at, to, rot, mat: 'fine' });
// A cut stone of eight faces, for fruit, flowers, beads and heads.
export const gem = (r) => new THREE.OctahedronGeometry(r);
export const pane = (b, x, y, z, w, h, colour, to) => flat(b, G.plane(w, h), colour, [x, y, z], to);
export const bar = (b, x, y, z, w, h, d, colour, to) => flat(b, G.box(w, h, d), colour, [x, y, z], to);
export const solid = (b, x, y, z, w, h, d, colour, to) => b.add(G.box(w, h, d), colour, { at: [x, y, z], to });

// ---------- noise ----------
const hash = (i, j, s) => {
  const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
export function noise(x, y, s = 0) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    p = u * u * (3 - 2 * u),
    q = v * v * (3 - 2 * v);
  return (hash(i, j, s) * (1 - p) + hash(i + 1, j, s) * p) * (1 - q) + (hash(i, j + 1, s) * (1 - p) + hash(i + 1, j + 1, s) * p) * q;
}
export const ease = (a, b, x) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

// ---------- carved sheets ----------
const WARMTH = [0.97, 0.89, 0.81]; // as grade() in ../shared/front.js, which leaves textured parts alone
const deepen = (c) => WARMTH.map((k, i) => k * Math.pow([c.r, c.g, c.b][i], 1.32));

/**
 * A sheet `w` by `h` standing on y = 0. `at(x, y)` gives each point as [x, y, z]
 * and defaults to a flat wall pushed out by `depth(x, y)`; `tone(x, y, z)` its
 * colour; cells where `keep(x, y)` is false are left open. With a `skin` the
 * stone pattern of that name follows the sheet, `size` units to a tile.
 */
export function relief(b, { w, h, nx, ny, depth = () => 0, at, tone, keep, skin, mat = 'matte', y0 = 0 }) {
  const P = [],
    N = [],
    C = [],
    U = [],
    size = skin && SKINS[skin][2];
  const spot = at || ((x, y) => [x, y, depth(x, y)]),
    grid = [];
  const e = 0.35 * Math.min(w / nx, h / ny),
    a = new THREE.Vector3(),
    c = new THREE.Vector3();
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const x = (i / nx - 0.5) * w,
        y = y0 + (j / ny) * h,
        p = spot(x, y),
        l = spot(x - e, y),
        r = spot(x + e, y),
        d = spot(x, y - e),
        t = spot(x, y + e);
      a.set(r[0] - l[0], r[1] - l[1], r[2] - l[2]);
      c.set(t[0] - d[0], t[1] - d[1], t[2] - d[2]);
      a.cross(c).normalize();
      const k = tone(x, y, p[2]),
        colour = skin ? deepen(col(k)) : col(k).toArray();
      grid.push([p, a.toArray(), colour, x, y]);
    }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const n = j * (nx + 1) + i,
        q = [grid[n], grid[n + 1], grid[n + nx + 2], grid[n + nx + 1]];
      if (keep && !keep((q[0][3] + q[1][3]) / 2, (q[0][4] + q[3][4]) / 2)) continue;
      for (const k of (i + j) % 2 ? [0, 1, 2, 0, 2, 3] : [0, 1, 3, 1, 2, 3]) {
        P.push(...q[k][0]);
        N.push(...q[k][1]);
        C.push(...q[k][2]);
        if (skin) U.push(q[k][3] / size, q[k][4] / size);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  if (skin) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  addRaw(b, g, skin || mat);
}

// ---------- figures ----------
/** A robed figure `s` tall. `arms`: 'pray', 'up', 'wide', 'book' or none. */
export function saint(b, x, y, z, s, { tone = '#d8b98c', light = '#fbeccd', turn = 0, arms = 'pray', kneel = false, wings = false } = {}) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: s }, (p) => {
    const k = kneel ? 0.68 : 1;
    const robe = G.lathe([[0.17, 0], [0.15, 0.2 * k], [0.12, 0.45 * k], [0.15, 0.66 * k], [0.13, 0.76 * k], [0.05, 0.82 * k]], 7);
    p.add(robe, tone, { scale: [1, 1, 0.8], to: light, ...FINE });
    p.add(G.ico(0.092, 0), light, { at: [0, 0.91 * k, 0.02], scale: [0.9, 1.1, 1], ...FINE });
    // a fold falling across the robe
    p.add(G.tube([[-0.12, 0.72 * k, 0.07], [0, 0.45 * k, 0.12], [0.09, 0.08, 0.13]], 0.018, 4, 3), tone, FINE);
    for (const e of [-1, 1]) {
      const hand = { pray: [e * 0.03, 0.6 * k, 0.16], up: [e * 0.2, 1.0 * k, 0.1], wide: [e * 0.3, 0.7 * k, 0.08], book: [e * 0.06, 0.52 * k, 0.16] }[arms];
      if (hand) p.add(G.tube([[e * 0.13, 0.73 * k, 0], [e * 0.18, (0.56 * k + hand[1]) / 2, 0.08], hand], 0.035, 3, 4), light, FINE);
      if (wings) p.add(G.extrude([[0, 0], [0.34 * e, 0.26], [0.38 * e, 0.02], [0.26 * e, -0.28], [0.05 * e, -0.2]].slice(0, 5), 0.03), light, { at: [e * 0.06, 0.66 * k, -0.09], ...FINE });
    }
    if (arms === 'book') p.add(G.box(0.14, 0.1, 0.05), light, { at: [0, 0.54 * k, 0.17], ...FINE });
  });
}

/** Tangled ironwork across a balcony `w` wide: strands, leaves and curls. */
export function seaweed(b, x, y, z, w, h, rand, bulge = 0.05) {
  const tones = ['#2f363c', '#444d54', '#5d676e', '#262b30'],
    out = (u) => bulge * (1 - Math.pow((2 * u) / w, 2));
  for (let i = 0; i < 2; i++) {
    const v = y + h * (0.2 + i * 0.5);
    flat(b, G.tube([-0.5, -0.25, 0, 0.25, 0.5].map((k) => [x + k * w, v + (rand() - 0.5) * h * 0.4, z + out(k * w) + 0.006]), 0.0075, 6, 3), tones[i]);
  }
  const n = Math.round(w / 0.0125),
    pos = [],
    colours = [];
  for (let i = 0; i < n; i++) {
    const u = ((i + rand()) / n - 0.5) * w,
      v = y + rand() * h,
      a = rand() * TAU,
      r = h * (0.13 + rand() * 0.2),
      c = mix(tones[i % 4], '#93a0a8', rand() * 0.55);
    for (const [k, l] of [[0, 1], [2.0, 0.5], [3.7, 0.55]]) {
      pos.push(x + u + r * l * Math.cos(a + k), v + r * l * Math.sin(a + k) * 0.85, z + out(u) + 0.014 + 0.02 * rand());
      colours.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => [0.1, 0.35, 0.93][i % 3]), 3));
  addRaw(b, g, 'fine');
}
