/**
 * The Eiffel Tower as open ironwork: four legs of lattice girders that curve
 * into one shaft, the great arches with their filigree, three platforms with
 * trusses, arcades and railings, the cupola and the aerial. Main members are
 * solid bars; the bracing is made of ribbons turned towards the viewer, two
 * triangles each, so that the sky shows through every panel. Stands on y = 0,
 * centred on the origin. Uses kit.js, ./forms.js and ../shared/shapes.js.
 */
import { THREE, G } from '../../kit.js';
import { addRaw, mix } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { bar, frustum, lerp, ovoid } from './forms.js';
import { thin } from './materials.js';

const P1 = 1.04,
  P2 = 2.1,
  MERGE = 3.2,
  P3 = 4.84;
const TIP = 5.78;
const LOW = '#604430',
  HIGH = '#a87e54',
  DECK = '#5a3f2c',
  DECK_HI = '#8c6846',
  GOLD = '#ffd896';
const tone = (y) => mix(LOW, HIGH, Math.min(1, y / 4.6));

// Half the width of the tower at a height, and the inner face of its legs.
const outer = (y) => (y <= P1 ? lerp(1.24, 0.65, Math.pow(y / P1, 0.92)) : y <= P2 ? lerp(0.65, 0.365, Math.pow((y - P1) / (P2 - P1), 0.94)) : 0.085 + 0.28 * Math.pow((P3 - y) / (P3 - P2), 1.75));
const inner = (y) => (y <= P1 ? lerp(0.76, 0.35, y / P1) : y <= P2 ? lerp(0.35, 0.165, (y - P1) / (P2 - P1)) : Math.max(0, 0.165 * (1 - (y - P2) / (MERGE - P2))));

// Ribbons gathered into one geometry.
class Lattice {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
  }

  line(a, e, w, shade = 1) {
    const d = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
    // across = direction x view, with the viewer a little above the horizon
    let u = [d[1] * 0.96 - d[2] * 0.27, -d[0] * 0.96, d[0] * 0.27];
    const l = Math.hypot(...u) || 1;
    u = u.map((v) => (v * w) / (2 * l));
    const at = (q, s) => [q[0] + s * u[0], q[1] + s * u[1], q[2] + s * u[2]],
      [q0, q1, q2, q3] = [at(a, -1), at(a, 1), at(e, 1), at(e, -1)];
    const facing = (q1[0] - q0[0]) * (q2[1] - q0[1]) - (q1[1] - q0[1]) * (q2[0] - q0[0]) > 0;
    for (const q of facing ? [q0, q1, q2, q0, q2, q3] : [q0, q2, q1, q0, q3, q2]) {
      this.p.push(...q);
      this.n.push(0.2, 0.25, 0.95);
      const c = tone(q[1]);
      this.c.push(c.r * shade, c.g * shade, c.b * shade);
    }
  }

  // A braced panel between two chords, each given by its lower and upper end.
  panel([a0, a1], [b0, b1], w, shade, fine = true) {
    this.line(a0, b1, w, shade);
    this.line(b0, a1, w, shade);
    this.line(a1, b1, w * 1.15, shade);
    if (!fine) return;
    const m = (p, q) => p.map((v, i) => (v + q[i]) / 2);
    const [l, r, t, f] = [m(a0, a1), m(b0, b1), m(a1, b1), m(a0, b0)];
    for (const [p, q] of [[l, t], [t, r], [r, f], [f, l]]) this.line(p, q, w * 0.55, shade);
  }

  add(b) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    addRaw(b, g);
  }
}

const rail = (b, p0, p1, r, c, to) => b.add(bar(p0, p1, r), c, { to });
const steps = (y0, y1, n) => Array.from({ length: n + 1 }, (_, i) => y0 + (y1 - y0) * (i / n));

function legs(b, L) {
  for (const levels of [steps(0.1, P1 - 0.12, 5), steps(P1 + 0.17, P2 - 0.1, 6), steps(P2 + 0.13, MERGE, 7)])
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        for (let i = 0; i < levels.length - 1; i++) {
          const [y0, y1] = [levels[i], levels[i + 1]],
            at = (kx, kz) => [y0, y1].map((y) => [sx * (kx ? outer(y) : inner(y)), y, sz * (kz ? outer(y) : inner(y))]),
            c = [[0, 1], [1, 1], [1, 0], [0, 0]].map(([kx, kz]) => at(kx, kz)),
            near = sz > 0 ? 1 : 0.72,
            r = 0.0225 - y0 * 0.0036;
          c.forEach(([p, q], k) => (k !== 3 || y0 < 1) && rail(b, p, q, k === 1 ? r * 1.1 : r * 0.86, tone(y0), tone(y1)));
          const w = 0.021 - y0 * 0.0025;
          L.panel(c[0], c[1], w, near, y0 < 2.2);
          L.panel(c[1], c[2], w, near * 0.82, false);
          L.panel(c[3], c[2], w * 0.9, near * 0.66, false);
          if (y0 < 1.9) L.panel(c[3], c[0], w * 0.9, near * 0.74, false);
        }
  // the single shaft above the point where the legs meet
  let y = MERGE;
  while (y < P3 - 0.02) {
    const y1 = Math.min(P3, y + outer(y) * 1.12 + 0.03),
      o0 = outer(y),
      o1 = outer(y1);
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) rail(b, [s * o0, y, e * o0], [s * o1, y1, e * o1], 0.0125, tone(y), tone(y1));
      const near = s > 0 ? 1 : 0.7;
      L.panel([[-o0, y, s * o0], [-o1, y1, s * o1]], [[o0, y, s * o0], [o1, y1, s * o1]], 0.0145, near, false);
      L.panel([[s * o0, y, -o0], [s * o1, y1, -o1]], [[s * o0, y, o0], [s * o1, y1, o1]], 0.0125, 0.78, false);
    }
    y = y1;
  }
  // the lift shaft in the middle
  for (const s of [-1, 1]) rail(b, [s * 0.035, P2 + 0.1, 0], [s * 0.03, P3, 0], 0.008, '#6a4c34', HIGH);
}

// One side's arch: two rims with filigree between them, and lattice above.
function arch(L, b, side) {
  const turn = (x, y, lift = 0) => {
    const z = outer(y) + lift;
    return side === 0 ? [x, y, z] : side === 1 ? [z, y, -x] : side === 2 ? [-x, y, -z] : [-z, y, x];
  };
  const shade = [1, 0.8, 0.66, 0.8][side],
    A = 0.69,
    FOOT = 0.3,
    RISE = 0.57,
    n = 22;
  const point = (k, inset) => [-(A - inset) * Math.cos((k / n) * Math.PI), FOOT + (RISE - inset) * Math.sin((k / n) * Math.PI)];
  for (let k = 0; k < n; k++) {
    const [p, q, u, v] = [point(k, 0), point(k + 1, 0), point(k, 0.085), point(k + 1, 0.085)];
    if (side % 2 === 0) {
      rail(b, turn(...p), turn(...q), 0.016, mix('#7a5a3c', '#000000', 1 - shade));
      rail(b, turn(...u), turn(...v), 0.019, mix('#8a6846', '#000000', 1 - shade));
    } else {
      L.line(turn(...p), turn(...q), 0.03, shade);
      L.line(turn(...u), turn(...v), 0.034, shade);
    }
    L.line(turn(...p), turn(...v), 0.012, shade);
    L.line(turn(...u), turn(...q), 0.012, shade);
    // spandrel: uprights and diagonals up to the first platform
    const top = P1 - 0.12,
      edge = (x) => Math.min(top, (P1 * (0.76 - Math.abs(x))) / 0.41);
    const [t0, t1] = [edge(p[0]), edge(q[0])];
    if (t0 > p[1] + 0.02) L.line(turn(...p), turn(p[0], t0), 0.011, shade);
    if (t0 > p[1] + 0.03 && t1 > q[1] + 0.03) {
      L.line(turn(...p), turn(q[0], t1), 0.011, shade);
      L.line(turn(p[0], t0), turn(...q), 0.011, shade);
    }
  }
}

// A platform on y: a truss, a floor, an arcade or a railing round the edge.
function platform(b, L, y, half, { truss, arcade = 0, lights = true }) {
  const o = half + 0.03;
  box(b, DECK, 0, y - truss, 0, half * 2, 0.022, half * 2, DECK_HI);
  box(b, DECK, 0, y, 0, o * 2, 0.03, o * 2, DECK_HI);
  box(b, DECK_HI, 0, y + 0.028, 0, o * 2 + 0.05, 0.018, o * 2 + 0.05, '#b08c62');
  const n = Math.round(half / 0.045);
  for (const s of [1, -1])
    for (let i = 0; i < n; i++) {
      const [u, v] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1].map((k) => k * half),
        shade = s > 0 ? 1.05 : 0.62;
      L.panel([[u, y - truss, s * half], [u, y, s * half]], [[v, y - truss, s * half], [v, y, s * half]], 0.012, shade, false);
      if (s > 0) for (const e of [-1, 1]) L.line([e * half, y - truss, u], [e * half, y, v], 0.012, 0.8);
      L.line([u, y - truss, s * half], [u, y, s * half], 0.012, shade);
    }
  // railing, or a gallery with little arches and a roof
  const h = arcade || 0.075,
    m = Math.round(half / (arcade ? 0.05 : 0.06)) * 2,
    top = y + 0.037 + h;
  for (const s of [1, -1])
    for (let i = 0; i <= m; i++) {
      const x = ((i / m) * 2 - 1) * o;
      L.line([x, y + 0.03, s * o], [x, top, s * o], arcade ? 0.012 : 0.008, s > 0 ? 1.15 : 0.7);
      L.line([s * o, y + 0.03, x], [s * o, top, x], 0.009, 0.85);
      if (arcade && i < m && s > 0) {
        const w = o / m;
        for (const e of [0, 1]) L.line([x + e * w * 2, top - 0.035, o], [x + w, top - 0.008, o], 0.012, 1.15);
      }
    }
  for (const s of [1, -1]) {
    rail(b, [-o, top, s * o], [o, top, s * o], arcade ? 0.015 : 0.008, DECK_HI, '#b08c62');
    rail(b, [s * o, top, -o], [s * o, top, o], arcade ? 0.015 : 0.008, DECK_HI, '#b08c62');
  }
  if (lights) b.add(G.box(o * 1.94, 0.013, 0.006), GOLD, { at: [0, y + 0.028, o + 0.028], mat: 'glow' });
  return top;
}

export function eiffel(b, rand) {
  const L = new Lattice();
  legs(b, L);
  for (let i = 0; i < 4; i++) arch(L, b, i);
  // first platform, with its pavilions behind the arcade
  const first = platform(b, L, P1, 0.665, { truss: 0.1, arcade: 0.095 });
  for (const s of [-1, 1]) {
    box(b, '#7c5236', s * 0.33, P1 + 0.085, 0.4, 0.36, 0.1, 0.2, '#a87a50');
    thin(b, G.plane(0.32, 0.06), '#e8963c', { at: [s * 0.33, P1 + 0.09, 0.502], to: '#ffe0a0' });
    b.add(frustum(0.4, 0.24, 0.3, 0.14, 0.035), DECK, { at: [s * 0.33, first, 0.4], to: DECK_HI });
  }
  platform(b, L, P2, 0.375, { truss: 0.075, arcade: 0.07 });
  box(b, '#6a4a32', 0, P2 + 0.07, 0, 0.34, 0.09, 0.34, '#9a744e');
  platform(b, L, 3.36, 0.2, { truss: 0.03, lights: false });
  // third platform, cupola, lantern and aerial
  b.add(frustum(0.18, 0.18, 0.31, 0.31, 0.07), DECK, { at: [0, P3 - 0.07, 0], to: DECK_HI });
  box(b, DECK_HI, 0, P3 + 0.065, 0, 0.3, 0.13, 0.3, '#b08a60');
  for (let i = 0; i < 5; i++) thin(b, G.plane(0.036, 0.06), i % 2 ? '#ffce7c' : '#3a3440', { at: [(i - 2) * 0.054, P3 + 0.075, 0.152], to: i % 2 ? '#fff0c0' : '#8a94ac' });
  box(b, DECK, 0, P3 + 0.14, 0, 0.35, 0.018, 0.35, DECK_HI);
  b.add(G.box(0.3, 0.012, 0.006), GOLD, { at: [0, P3 + 0.12, 0.156], mat: 'glow' });
  for (let i = 0; i <= 6; i++) L.line([(i / 3 - 1) * 0.165, P3 + 0.148, 0.165], [(i / 3 - 1) * 0.165, P3 + 0.21, 0.165], 0.008, 1);
  rail(b, [-0.165, P3 + 0.21, 0.165], [0.165, P3 + 0.21, 0.165], 0.006, DECK_HI);
  box(b, DECK_HI, 0, P3 + 0.2, 0, 0.17, 0.12, 0.17, '#a8825a');
  for (const s of [-1, 1]) for (const e of [-1, 1]) rail(b, [s * 0.1, P3 + 0.15, e * 0.1], [0, P3 + 0.42, 0], 0.01, DECK, DECK_HI);
  b.add(ovoid(0.095, 0.13, 10, 4), DECK, { at: [0, P3 + 0.26, 0], to: DECK_HI });
  b.add(G.lathe([[0.03, 0], [0.045, 0.02], [0.03, 0.06], [0.03, 0.12], [0.018, 0.14], [0.016, 0.34], [0.01, 0.36], [0.007, TIP - P3 - 0.4]], 7), DECK, { at: [0, P3 + 0.37, 0], to: '#c09a6c' });
  for (const v of [0.5, 0.58]) for (const s of [-1, 1]) L.line([0, P3 + v, 0], [s * 0.05, P3 + v + 0.02, 0], 0.01, 1);
  b.add(G.sphere(0.03, 8, 6), '#ffb07a', { at: [0, TIP - 0.01, 0], mat: 'glow' });
  L.add(b);
  feet(b);
  // lamps coming on along the front edges
  for (let i = 0; i < 46; i++) {
    const y = 0.2 + (i / 45) * 4.5 + rand() * 0.06,
      o = outer(y),
      x = y < MERGE && i % 3 === 2 ? inner(y) : o;
    b.add(G.box(0.02, 0.02, 0.012), '#fff0c0', { at: [(i % 2 ? 1 : -1) * x, y, o + 0.016], mat: 'glow' });
  }
}

// Masonry piers with bevelled caps and dark ventilation doors.
function feet(b) {
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const [x, z] = [sx * 1.0, sz * 1.0];
      b.add(G.box(0.72, 0.05, 0.72, { base: true }), '#b8a88c', { at: [x, 0, z], to: '#d8c8ac' });
      b.add(frustum(0.64, 0.64, 0.54, 0.54, 0.12), '#cbb996', { at: [x, 0.05, z], to: '#efe0c4' });
      if (sz > 0) thin(b, G.plane(0.12, 0.09), '#5a4a3c', { at: [x, 0.1, z + 0.3], rot: [-0.35, 0, 0] });
    }
}
