/**
 * The Nativity façade of the Sagrada Família: three porches that hang like wet
 * sand, with stalactites along their gables, carved flowers, palm columns on
 * tortoises, trumpeting angels, the Holy Family, the star of Bethlehem, stained
 * glass and the coronation of Mary under the cypress with its white doves. The
 * foot stands on y = 0 with its wall on z = 0, centred on the Charity door.
 * Uses the carving tools of ./sculpt.js.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { mix } from '../shared/shapes.js';
import { FINE, TAU, ease, flat, gem, noise, relief, saint, solid } from './sculpt.js';

const DEEP = '#7d5a38',
  SAND = '#c9a068',
  LIGHT = '#f6deb0',
  GOLD = '#e8b23c';

// A parabolic porch: `W` by `H` outside, `w` by `h` for the door. `niche` is
// the height of a second opening with figures, under a canopy of stalactites.
function porch(b, x, { W, H, w, h, niche, nh, nw, bulge, nx, ny, rand, door }) {
  const half = (y, a, c) => a * Math.sqrt(Math.max(0, 1 - y / c)),
    edge = (y) => (W / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, y) / H, 1.5)), 0.8);
  const drip = (u, k, s) => {
    const v = u * k + s;
    return Math.pow(Math.abs(Math.sin(v * 3.1) * 0.7 + 0.3 * Math.sin(v * 7.3 + 1)), 0.7);
  };
  const inDoor = (u, v) => Math.abs(u) < half(v, w / 2, h),
    inNiche = (u, v) => v > niche && Math.abs(u) < half(v - niche, nw / 2, nh);
  const canopy = (u) => niche + nh * (0.98 - 0.3 * drip(u, 9, x)),
    hood = (u) => h * (1.06 + 0.1 * drip(u, 8, x + 2));
  const depth = (u, v) => {
    const e = Math.max(1e-3, edge(v)),
      k = Math.abs(u) / e;
    let d = bulge * (1 - Math.pow(Math.min(1, k), 5)) + 0.02;
    if (inDoor(u, v)) return -0.02;
    if (inNiche(u, v) && v < canopy(u)) return d - 0.11;
    // rings of carving round the door
    const ring = Math.abs(u) / Math.max(0.02, half(v, w / 2 + 0.16, h * 1.22));
    if (ring < 1) d += 0.022 * Math.cos(ring * 26) - 0.055 * ease(1, 0.72, ring);
    // the canopies hang forward, and drip
    d += 0.075 * ease(canopy(u) - 0.012, canopy(u) + 0.03, v) * ease(e, e * 0.6, Math.abs(u));
    if (v > hood(u)) d += 0.05 * ease(hood(u), hood(u) + 0.03, v) * ease(niche + 0.02, niche - 0.1, v);
    // flowers, birds and foliage
    const lush = v < niche ? 1 : 0.45;
    return d + lush * 0.05 * (noise(u * 26, v * 26, 3) - 0.5) + 0.04 * (noise(u * 11, v * 9, 7) - 0.5) * lush;
  };
  const tone = (u, v, z) => {
    if (inDoor(u, v)) return '#2a1c12';
    const e = Math.max(1e-3, edge(v)),
      smooth = bulge * (1 - Math.pow(Math.min(1, Math.abs(u) / e), 5)) + 0.02,
      lift = (z - smooth) * 9;
    const base = mix(SAND, LIGHT, 0.25 + 0.55 * (v / H) + lift);
    if (inNiche(u, v) && v < canopy(u)) return mix('#4a3220', SAND, ease(niche + nh, niche, v) * 0.3);
    return lift < 0 ? mix(base, DEEP, -lift * 1.5) : base;
  };
  b.sub({ at: [x, 0, 0] }, (p) => {
    relief(p, { w: W, h: H, nx, ny, depth, tone, keep: (u, v) => Math.abs(u) < edge(v) + (W / nx) * 0.5, mat: 'fine' });
    // the solid behind it, for shadow and for the flanks
    const pts = [];
    for (let i = 0; i <= 10; i++) pts.push([edge((i / 10) * H * 0.995), (i / 10) * H * 0.995]);
    p.add(G.extrude([...pts, ...pts.slice().reverse().map(([u, v]) => [-u, v])], 0.1), DEEP, { at: [0, 0, -0.085], to: SAND });
    // stalactites along the gable
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const v = H * (0.34 + i * 0.066),
          l = 0.07 + 0.07 * rand();
        p.add(G.cone(0.026 + rand() * 0.012, l, 5), LIGHT, { at: [s * (edge(v) + 0.004), v - l * 0.32, 0.04 + bulge * 0.35], rot: [Math.PI, 0, s * 0.12], to: SAND, ...FINE });
      }
    flat(p, G.plane(w * 1.04, h * 1.06), '#6a4428', [0, h * 0.53, -0.012], '#2a1a10');
    // the double doors, bronze under a veil of ivy
    for (const s of [-1, 1]) {
      const dw = w * 0.29,
        dh = h * 0.56;
      flat(p, G.plane(dw, dh), door, [s * dw * 0.54, dh / 2, 0.0], mix(door, '#d8c890', 0.3));
      for (let i = 0; i < 16; i++) flat(p, G.plane(0.022, 0.018), ['#5f9a4c', '#86b85c', '#c85a48', '#e0c050'][Math.floor(rand() * 4)], [s * dw * 0.54 + (rand() - 0.5) * dw * 0.86, rand() * dh, 0.004], undefined, [0, 0, rand() * 3]);
    }
    p.add(G.lathe([[0.02, 0], [0.014, 0.06], [0.014, h * 0.5], [0.028, h * 0.6]], 6), LIGHT, { at: [0, 0, 0.012], ...FINE });
  });
}

const VOICES = ['pray', 'wide', 'up', 'book'];
function company(b, rand) {
  // the Holy Family over the middle door, with angels and musicians round them
  const crib = [[0, 0.98, 0.21, 0.27, { arms: 'wide', turn: 0.2 }], [-0.1, 0.96, 0.23, 0.22, { kneel: true, turn: 0.7 }], [0.11, 0.96, 0.23, 0.24, { turn: -0.6 }]];
  for (const [x, y, z, s, o] of crib) saint(b, x, y, z, s, { tone: '#e4cba0', light: '#fff6e2', ...o });
  flat(b, G.box(0.1, 0.035, 0.05), SAND, [0.02, 0.965, 0.27], LIGHT);
  for (const [x, y] of [[-0.27, 1.12], [0.27, 1.14], [-0.2, 1.36], [0.2, 1.38]]) saint(b, x, y, 0.15, 0.2, { arms: VOICES[Math.floor(rand() * 3)], turn: -x * 2, wings: true });
  // the coronation of Mary, high under the canopy
  saint(b, -0.06, 1.66, 0.13, 0.24, { turn: 0.5, arms: 'up' });
  saint(b, 0.07, 1.66, 0.13, 0.2, { kneel: true, turn: -0.7 });
  // Hope on the left, Faith on the right
  for (const s of [-1, 1]) {
    for (const [u, v, k, o] of [[-0.06, 0.98, 0.22, { turn: 0.4 }], [0.07, 0.98, 0.2, { turn: -0.5, arms: 'wide' }], [0, 0.985, 0.25, { arms: 'book' }]]) saint(b, s * 0.83 + u, v, 0.13, k, o);
    for (const [u, v] of [[-0.24, 0.5], [0.25, 0.52]]) {
      flat(b, G.lathe([[0.01, -0.09], [0.035, -0.02], [0.05, 0]], 6), SAND, [s * 0.83 + u, v, 0.17], LIGHT);
      saint(b, s * 0.83 + u, v, 0.17, 0.26, { turn: u, arms: 'wide' });
    }
  }
}

function palms(b) {
  for (const s of [-1, 1])
    b.sub({ at: [s * 0.485, 0, 0.17] }, (p) => {
      // the column rests on a tortoise and ends in palm leaves
      p.add(G.sphere(0.075, 8, 5), DEEP, { at: [0, 0.035, 0.01], scale: [1.15, 0.6, 1], to: SAND });
      for (const e of [-1, 1]) flat(p, gem(0.024), SAND, [e * 0.085, 0.02, 0.04]);
      flat(p, gem(0.028), LIGHT, [s * 0.09, 0.045, 0.03]);
      p.add(G.cyl(0.036, 0.046, 0.72, 9), SAND, { at: [0, 0.43, 0], to: LIGHT });
      for (let i = 0; i < 7; i++) flat(p, G.torus(0.043, 0.006, 3, 9), LIGHT, [0, 0.13 + i * 0.1, 0], undefined, [Math.PI / 2 + 0.35, 0, 0]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        p.add(G.cone(0.03, 0.2, 4), LIGHT, { at: [0.06 * Math.sin(a), 0.86, 0.06 * Math.cos(a)], rot: [Math.cos(a) * 0.85, 0, -Math.sin(a) * 0.85], to: SAND, ...FINE });
      }
      // two angels blow the last trump
      for (const e of [-1, 1]) {
        saint(p, e * 0.045, 0.93, 0.02, 0.27, { turn: e * 0.8, arms: 'up' });
        flat(p, G.cone(0.02, 0.2, 5), GOLD, [e * 0.12, 1.24, 0.09], '#fff0a8', [0.5, 0, e * 1.9]);
      }
    });
}

function glass(b) {
  // the star of Bethlehem and its tail
  for (let i = 0; i < 8; i++) flat(b, G.cone(0.014, i % 2 ? 0.09 : 0.14, 3), GOLD, [0.05 * Math.cos((i / 8) * TAU), 1.28 + 0.05 * Math.sin((i / 8) * TAU), 0.3], '#fff3b8', [0, 0, (i / 8) * TAU - Math.PI / 2]);
  flat(b, gem(0.03), '#fff6cc', [0, 1.28, 0.31]);
  // the rose window, eight jewels round a golden eye
  const y = 1.5,
    z = 0.265;
  b.add(G.torus(0.118, 0.024, 5, 18), LIGHT, { at: [0, y, z], ...FINE });
  flat(b, new THREE.CircleGeometry(0.115, 18), '#2f5fae', [0, y, z]);
  for (let i = 0; i < 8; i++) flat(b, new THREE.CircleGeometry(0.03, 8), ['#d8452f', '#f2c230', '#3fa0c9', '#e8762c'][i % 4], [0.072 * Math.cos((i / 8) * TAU), y + 0.072 * Math.sin((i / 8) * TAU), z + 0.004]);
  flat(b, new THREE.CircleGeometry(0.028, 10), '#ffe27a', [0, y, z + 0.006]);
}

function cypress(b, rand) {
  const y = 2.32;
  // a bridge between the inner towers, a pelican at the foot of the tree
  solid(b, 0, y - 0.06, -0.16, 0.6, 0.07, 0.2, SAND, LIGHT);
  for (let i = 0; i < 6; i++) flat(b, G.cone(0.02, 0.09, 4), LIGHT, [-0.25 + i * 0.1, y + 0.01, -0.07]);
  flat(b, G.ico(0.05, 1), '#fffaf0', [0, y + 0.03, -0.06]);
  const tree = G.lathe([[0.02, 0], [0.1, 0.05], [0.115, 0.16], [0.085, 0.36], [0.04, 0.52], [0, 0.6]], 9);
  clad(b, 'leaf', tree, '#245c34', { at: [0, y, -0.12], to: '#6cae54' });
  for (let i = 0; i < 11; i++) {
    const t = 0.1 + (i / 11) * 0.75,
      a = -1.2 + ((i * 1.7) % 2.4),
      r = 0.112 * (1 - t * 0.86);
    b.sub({ at: [r * Math.sin(a), y + 0.04 + t * 0.52, -0.12 + r * Math.cos(a)], rot: [0, rand() * 6, 0] }, (p) => {
      flat(p, gem(0.016), '#ffffff', [0, 0, 0]);
      for (const s of [-1, 1]) flat(p, G.box(0.03, 0.005, 0.014), '#ffffff', [s * 0.018, 0.008, 0], undefined, [0, 0, s * 0.5]);
    });
  }
  // the red tau with a yellow cross and a last dove
  b.add(G.box(0.03, 0.17, 0.03), '#c8322c', { at: [0, y + 0.66, -0.12] });
  b.add(G.box(0.15, 0.03, 0.03), '#c8322c', { at: [0, y + 0.74, -0.12] });
  for (const s of [-1, 1]) flat(b, G.box(0.014, 0.1, 0.034), GOLD, [0, y + 0.68, -0.12], undefined, [0, 0, s * 0.7]);
  flat(b, gem(0.024), '#ffffff', [0, y + 0.79, -0.12]);
}

export function nativity(b, rand) {
  // rough walls between the towers
  clad(b, 'stone', G.box(2.86, 1.62, 0.3), '#b48c58', { at: [0, 0.81, -0.17], to: '#e8cc98' });
  b.add(G.box(2.8, 1.6, 0.26), SAND, { at: [0, 0.8, -0.19] });
  for (const y of [1.62, 1.56]) solid(b, 0, y, -0.15, 2.92, 0.035, 0.36, SAND, LIGHT);
  for (let i = 0; i < 26; i++) flat(b, G.cone(0.018, 0.08, 4), LIGHT, [-1.4 + i * 0.112, 1.68, 0.0]);
  clad(b, 'stone', G.box(0.5, 0.8, 0.2), '#c09862', { at: [0, 1.95, -0.16], to: '#ecd2a0' });
  porch(b, 0, { W: 1.02, H: 2.36, w: 0.5, h: 0.9, niche: 1.62, nh: 0.42, nw: 0.32, bulge: 0.17, nx: 40, ny: 68, rand, door: '#4a6a4c' });
  for (const s of [-1, 1]) porch(b, s * 0.83, { W: 0.76, H: 1.72, w: 0.38, h: 0.7, niche: 0.95, nh: 0.44, nw: 0.3, bulge: 0.13, nx: 30, ny: 50, rand, door: s > 0 ? '#5a6a3c' : '#4c6458' });
  // pillars with narrow lights at the outer corners
  for (const s of [-1, 1]) {
    clad(b, 'stone', G.box(0.3, 1.5, 0.3), '#ba9260', { at: [s * 1.36, 0.75, -0.02], to: '#ecd2a0' });
    b.add(G.box(0.27, 1.48, 0.27), SAND, { at: [s * 1.36, 0.74, -0.03] });
    for (const y of [0.36, 0.8, 1.2]) {
      flat(b, G.plane(0.07, 0.2), LIGHT, [s * 1.36, y, 0.133]);
      flat(b, G.plane(0.045, 0.17), '#33241a', [s * 1.36, y, 0.137]);
    }
    b.add(G.cone(0.13, 0.34, 6, { base: true }), SAND, { at: [s * 1.36, 1.6, -0.02], to: LIGHT });
  }
  company(b, rand);
  palms(b);
  glass(b);
  cypress(b, rand);
}
