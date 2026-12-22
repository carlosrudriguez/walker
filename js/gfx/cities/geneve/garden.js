/**
 * Geneva's planting: round lime trees with faceted crowns, and the flower clock
 * of the Jardin Anglais on its sloping lawn. The clock has a yellow and red dial
 * with cream markers and hands, flower ornaments, clipped shrubs, a white
 * balustrade behind and an iron fence in front. Uses kit.js and ../rio/shapes.js.
 * garden() draws in its own frame: x across, the fence on z = 0, -z uphill.
 */
import { Bake, G, mulberry } from '../../kit.js';
import { leaves } from '../rio/shapes.js';

const LAWN = '#4f9a30',
  LAWN_LIGHT = '#82c33f',
  WHITE = '#fffaf0',
  CREAM = '#fff0c4',
  IRON = '#21382f';
const TILT = 0.36, // slope of the lawn
  DEPTH = 2.75,
  DIAL = [0, 0, -1.28],
  R = 1.1;

// A round lime tree about `s` units tall: a clear trunk and a faceted crown.
const facets = [3, 8, 14].map((seed) => {
  const g = G.ico(1, 1).toNonIndexed(),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      k = 1 + 0.09 * Math.sin(x * 5 + seed) * Math.cos(y * 4 + z * 3 + seed);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
});
const CROWN = [['#4f8a1c', '#b2d63c'], ['#5b981f', '#c0de48'], ['#437f1c', '#9fca34']];
export function tree(b, x, y, z, s, rand, { crown = CROWN, bed = true } = {}) {
  if (bed) b.add(G.cyl(0.24 * s, 0.26 * s, 0.03, 14, { base: true }), '#4f9030', { at: [x, y, z], to: '#7fbb3c' });
  b.add(G.cyl(0.036 * s, 0.06 * s, 0.46 * s, 7, { base: true }), '#5d3a20', { at: [x, y, z], to: '#8d6038' });
  for (const e of [-1, 1]) b.add(G.cyl(0.02 * s, 0.032 * s, 0.26 * s, 5), '#6f4a2b', { at: [x + e * 0.09 * s, y + 0.46 * s, z], rot: [0, 0, -e * 0.75] });
  const turn = rand() * 6;
  const lump = (u, v, w, r) => {
    const [dark, light] = crown[Math.floor(rand() * 3)];
    b.add(facets[Math.floor(rand() * 3)], dark, { at: [x + u * s, y + v * s, z + w * s], rot: [0, rand() * 6, 0], scale: [r * s, r * s * 0.92, r * s], to: light });
  };
  lump(0, 0.86, 0, 0.27);
  for (let i = 0; i < 5; i++) {
    const a = turn + i * 1.257;
    lump(0.27 * Math.cos(a), 0.68 + 0.035 * Math.sin(i * 2.4), 0.22 * Math.sin(a), 0.225);
  }
}

function bloom(b, c, x, z, r = 0.034, y = 0.03) {
  b.add(G.ico(r, 0), c, { at: [x, y, z] });
}

function dial(b, rand) {
  b.sub({ at: DIAL }, (p) => {
    p.add(G.cyl(R + 0.03, R + 0.05, 0.06, 48, { base: true }), '#c98a12', { to: '#f2b81c' });
    p.add(G.cyl(R - 0.12, R - 0.12, 0.075, 48, { base: true }), '#c2301c');
    p.add(G.cyl(0.52, 0.52, 0.085, 36, { base: true }), LAWN, { to: '#69ab38' });
    for (let ring = 0; ring < 2; ring++)
      for (let i = 0; i < 66; i++) {
        const a = ((i + ring / 2) / 66) * Math.PI * 2,
          r = R - 0.005 - ring * 0.075;
        bloom(p, (i + ring) % 3 ? '#ffc91f' : '#ffe04a', r * Math.sin(a), r * Math.cos(a), 0.05, 0.075);
      }
    // rows of red begonias
    for (let ring = 0; ring < 5; ring++) {
      const r = 0.57 + ring * 0.085,
        n = Math.round(r * 62);
      for (let i = 0; i < n; i++) {
        const a = ((i + (ring % 2) / 2) / n) * Math.PI * 2;
        bloom(p, ['#e23d22', '#ee5230', '#d3301f'][Math.floor(rand() * 3)], r * Math.sin(a), r * Math.cos(a), 0.036, 0.08);
      }
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      p.sub({ rot: [0, -a, 0] }, (m) => {
        const long = i % 3 === 0;
        const leaf = (x, z, turn, l, w) => m.add(G.sphere(1, 8, 5), CREAM, { at: [x, 0.115, z], rot: [0, turn, 0], scale: [w, 0.022, l] });
        if (!long) {
          leaf(0, -0.75, 0, 0.13, 0.026);
          leaf(0, -0.81, 0, 0.06, 0.036);
          return;
        }
        // a flower bud with two rounded petals on the quarters
        leaf(0, -0.83, 0, 0.12, 0.036);
        for (const e of [-1, 1]) leaf(e * 0.05, -0.755, 0, 0.034, 0.036);
        leaf(0, -0.66, 0, 0.085, 0.027);
      });
    }
  });
}

// A hand of the clock, tapering from the centre; `turn` is clockwise from twelve.
function hand(b, turn, length, w, y, c) {
  b.sub({ at: DIAL, rot: [0, -turn, 0] }, (p) => p.add(G.extrude([[-w, -0.16], [w, -0.16], [w * 1.25, length * 0.5], [w * 0.35, length], [-w * 0.35, length], [-w * 1.25, length * 0.5]], 0.03), c, { at: [0, y, 0], rot: [-Math.PI / 2, 0, 0] }));
}

function ornaments(b, rand) {
  for (const s of [-1, 1]) {
    // white and lilac plume beside the dial
    for (let i = 0; i < 130; i++) {
      const t = rand(),
        spread = (rand() - 0.5) * (0.12 + 0.3 * Math.sin(Math.PI * t));
      bloom(b, t < 0.24 ? '#b79be0' : '#fffdf6', s * (1.27 + 0.42 * Math.sin(Math.PI * t) + spread), -0.35 - t * 1.75, 0.032);
    }
    for (let i = 0; i < 48; i++) {
      const t = rand();
      bloom(b, '#fffdf6', s * (1.62 + 0.42 * t), -1.02 - 0.2 * t + (rand() - 0.5) * 0.16 * (1 - t), 0.03);
    }
    // purple and yellow crescents in the lower corners
    for (let band = 0; band < 7; band++)
      for (let i = 0; i < 28; i++) {
        const t = i / 27,
          r = 1.12 - band * 0.075,
          a = 0.35 + t * 1.75;
        const c = band < 4 ? ['#b339b0', '#cc58c4', '#a02fa6'][(i + band) % 3] : i % 2 ? '#ffcb1c' : '#ffdf4a';
        bloom(b, t > 0.88 && band < 4 ? '#e2412c' : c, s * (2.02 - r * Math.cos(a) * 0.78), -0.14 - r * Math.sin(a) * 0.68, 0.04);
      }
  }
}

function balustrade(b) {
  const at = (k) => [2.52 * Math.sin(k), -0.42 - 2.18 * Math.cos(k)];
  const n = 46;
  let last;
  for (let i = 0; i <= n; i++) {
    const [x, z] = at(-1.5 + (3 * i) / n),
      post = i % 6 === 0;
    b.add(G.box(post ? 0.075 : 0.034, post ? 0.25 : 0.17, post ? 0.075 : 0.034, { base: true }), WHITE, { at: [x, 0, z] });
    if (last)
      for (const y of [0.03, 0.18]) b.add(G.tube([[last[0], y, last[1]], [x, y, z]], y > 0.1 ? 0.024 : 0.018, 1, 5), WHITE);
    last = [x, z];
  }
}

export function garden(b) {
  const rand = mulberry(310);
  b.sub({ rot: [TILT, 0, 0] }, (p) => {
    // the sloping lawn, thick enough to reach the ground
    p.add(G.extrude([[-3.3, 0], [3.3, 0], [2.95, 1.5], [2.25, DEPTH], [-2.25, DEPTH], [-2.95, 1.5]], 1.2), LAWN, { at: [0, -0.6, 0], rot: [-Math.PI / 2, 0, 0], to: LAWN_LIGHT });
    // tufts break up the lawn
    for (let i = 0; i < 260; i++) {
      const z = -0.05 - rand() * 2.6,
        x = (rand() - 0.5) * 2 * (3.2 + z * 0.35);
      p.add(G.cone(0.028, 0.045, 4, { base: true }), i % 2 ? '#3f8526' : '#6fb33a', { at: [x, 0, z] });
    }
    dial(p, rand);
    hand(p, (-60 * Math.PI) / 180, 0.72, 0.042, 0.15, WHITE);
    hand(p, (60 * Math.PI) / 180, 1.06, 0.036, 0.175, WHITE);
    p.add(G.cyl(0.085, 0.1, 0.08, 14), '#c96a24', { at: [0, 0.17, DIAL[2]], to: '#ffd894' });
    ornaments(p, rand);
    balustrade(p);
    for (let i = 0; i < 24; i++) {
      const k = -1.42 + (2.84 * (i + 0.5)) / 24;
      leaves(p, 2.38 * Math.sin(k), 0.06, -0.42 - 2.02 * Math.cos(k), 0.11 + rand() * 0.045, rand, i % 3 ? 'lime' : 'mid');
    }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) bloom(p, i % 2 ? '#ff8a2c' : '#ffd23c', s * (2.72 - i * 0.03), -0.25 - i * 0.12, 0.034);
  });
  // iron fence along the pavement and up both sides
  const rail = (x0, z0, x1, z1, y1) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.085);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        post = i % 10 === 0;
      b.add(G.box(post ? 0.032 : 0.013, post ? 0.27 : 0.2, post ? 0.032 : 0.013, { base: true }), IRON, { at: [x0 + (x1 - x0) * t, y1 * t, z0 + (z1 - z0) * t] });
    }
    for (const y of [0.05, 0.18]) b.add(G.tube([[x0, y, z0], [x1, y + y1, z1]], 0.011, 1, 4), IRON);
  };
  rail(-3.36, 0.05, 3.36, 0.05, 0);
  for (const s of [-1, 1]) rail(s * 3.36, 0.05, s * 2.98, -1.55, 0.52);
}

// The long orange second hand, which update() turns. Its frame is the garden's.
export function secondHand() {
  const b = new Bake();
  b.add(G.extrude([[-0.02, -0.34], [0.02, -0.34], [0.008, 0.98], [-0.008, 0.98]], 0.02), '#f08a2a', { rot: [-Math.PI / 2, 0, 0] });
  const object = b.build();
  object.position.set(0, 0.2, 0).add({ x: DIAL[0], y: 0, z: DIAL[2] });
  return object;
}
export const LAWN_TILT = TILT;
