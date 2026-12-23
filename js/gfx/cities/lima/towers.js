/**
 * The apartment towers of Miraflores along the cliff. Six manners, from slabs with
 * a balcony to every flat to curtain walls, white piers, brick and stepped terraces,
 * built floor by floor with some of the lamps lit, and with gardens, glass storeys,
 * pergolas, tanks and masts on top. Each stands on y = 0 and faces +z; `from` skips
 * floors that a tower in front hides. Uses kit.js; ./skyline.js places them.
 */
import { G } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { DUSK, LIT, pick, plaster } from './forms.js';

const KINDS = {
  slab: { wall: '#f6ecda', trim: '#fffdf4', glass: 0.68, front: 'balconies' },
  glass: { wall: '#8ea8b8', trim: '#e6eef0', glass: 0.9, front: 'curtain' },
  piers: { wall: '#e8d0a8', trim: '#fff6e0', glass: 0.7, front: 'piers' },
  brick: { wall: '#c47a54', trim: '#f6e2c0', glass: 0.56, front: 'boxes' },
  steps: { wall: '#fbf4e6', trim: '#fffdf6', glass: 0.7, front: 'balconies', stepped: true },
  stone: { wall: '#c9bfb4', trim: '#f4ece0', glass: 0.62, front: 'boxes' },
};
const LAMPS = ['#ff9a3a', '#ffb45c', '#f0a860'],
  LEAF = '#5c9440';

// One storey of windows, w wide, on the front at depth z.
function storey(p, { w, z, v, f, bays, k, glass }, rand) {
  for (let i = 0; i < bays; i++) {
    const on = rand() < 0.32;
    p.add(G.plane((w * k) / bays, f * glass), on ? pick(LAMPS, rand) : DUSK[0], { at: [((i + 0.5) / bays - 0.5) * w * 0.96, v + f * 0.52, z + 0.006], to: on ? LIT[1] : DUSK[1], mat: on ? 'glow' : 'matte' });
  }
}

const FRONTS = {
  balconies(p, o, rand) {
    const { w, z, v, f, trim } = o;
    p.add(G.box(w * 0.94, 0.022, 0.08), trim, { at: [0, v, z + 0.04] });
    p.add(G.plane(w * 0.94, f * 0.28), mix('#b8d0d8', trim, 0.4), { at: [0, v + f * 0.15, z + 0.08] });
    storey(p, { ...o, k: 0.74 }, rand);
    if (rand() < 0.45) p.add(G.ico(0.034, 0), LEAF, { at: [(rand() - 0.5) * w * 0.8, v + f * 0.3, z + 0.07], mat: 'flat' });
  },
  curtain(p, o, rand) {
    p.add(G.plane(o.w, 0.02), o.trim, { at: [0, o.v, o.z + 0.004] });
    storey(p, { ...o, k: 0.9 }, rand);
  },
  piers(p, o, rand) {
    p.add(G.plane(o.w, 0.05), mix(o.wall, '#8a6c5c', 0.25), { at: [0, o.v, o.z + 0.004] });
    storey(p, { ...o, k: 0.6 }, rand);
  },
  // a box of a balcony to every other window, changing sides from floor to floor
  boxes(p, o, rand) {
    const { w, z, v, f, bays, trim, i } = o;
    p.add(G.plane(w, 0.018), trim, { at: [0, v, z + 0.004] });
    storey(p, { ...o, k: 0.62 }, rand);
    for (let n = i % 2; n < bays; n += 2) {
      const u = ((n + 0.5) / bays - 0.5) * w * 0.96;
      p.add(G.box((w * 0.86) / bays, f * 0.34, 0.08), trim, { at: [u, v + f * 0.14, z + 0.04] });
      if (rand() < 0.4) p.add(G.ico(0.03, 0), LEAF, { at: [u, v + f * 0.36, z + 0.05], mat: 'flat' });
    }
  },
};

// What stands on the roof slab, from a garden to a glass storey.
const ROOFS = [
  (p, { w, d, wall, trim }) => {
    p.add(G.box(w * 0.5, 0.15, d * 0.5, { base: true }), wall, { at: [-w * 0.12, 0, -0.05] });
    p.add(G.plane(w * 0.38, 0.08), LIT[0], { at: [-w * 0.12, 0.09, d * 0.25 - 0.046], to: LIT[1], mat: 'glow' });
    p.add(G.box(w * 0.56, 0.02, d * 0.56), trim, { at: [-w * 0.12, 0.16, -0.05] });
    p.add(G.cyl(0.05, 0.05, 0.11, 8, { base: true }), '#50607a', { at: [w * 0.32, 0, 0.05], to: '#8a9cb4' });
  },
  // glass from side to side under a thin roof
  (p, { w, d, trim }) => {
    p.add(G.box(w * 0.8, 0.17, d * 0.7, { base: true }), '#6a6c8a', { at: [0, 0, -0.06] });
    for (let i = 0; i < 4; i++) p.add(G.plane(w * 0.17, 0.12), i === 2 ? DUSK[1] : LIT[0], { at: [((i + 0.5) / 4 - 0.5) * w * 0.78, 0.08, d * 0.35 - 0.054], to: i === 2 ? '#a8a8c4' : LIT[1], mat: i === 2 ? 'matte' : 'glow' });
    p.add(G.box(w * 0.94, 0.022, d * 0.86), trim, { at: [0, 0.18, -0.02] });
  },
  // a garden under a pergola
  (p, { w, d, trim }, rand) => {
    for (const s of [-1, 1]) for (const z of [-0.1, d * 0.34]) p.add(G.box(0.018, 0.16, 0.018, { base: true }), trim, { at: [s * w * 0.3, 0, z] });
    for (let i = 0; i < 6; i++) p.add(G.box(0.014, 0.014, d * 0.6), trim, { at: [(i / 5 - 0.5) * w * 0.64, 0.17, d * 0.1] });
    for (let i = 0; i < 6; i++) p.add(G.ico(0.045 + rand() * 0.025, 0), i % 2 ? LEAF : '#7cae4c', { at: [((i + 0.5) / 6 - 0.5) * w * 0.86, 0.04, d / 2 - 0.07], mat: 'flat' });
    p.add(G.box(w * 0.3, 0.13, d * 0.3, { base: true }), trim, { at: [0, 0, -d * 0.3] });
  },
  // the lift house, two tanks and a dish
  (p, { w, d, wall, trim }) => {
    p.add(G.box(w * 0.32, 0.24, d * 0.4, { base: true }), wall, { at: [w * 0.12, 0, -0.08] });
    p.add(G.box(w * 0.36, 0.02, d * 0.44), trim, { at: [w * 0.12, 0.25, -0.08] });
    for (const u of [-0.3, -0.14]) p.add(G.cyl(0.05, 0.05, 0.12, 8, { base: true }), '#3f5674', { at: [w * u, 0, 0], to: '#7c94b4' });
    p.add(G.cyl(0.05, 0.02, 0.02, 9), '#f0ece6', { at: [w * 0.38, 0.09, 0.1], rot: [1.1, 0, -0.4] });
  },
];

export function tower(b, { x, y, z, w, d = 0.8, h, kind = 'slab', side = 1, top = 0, from = 1, roof = 0 }, rand) {
  const { wall, trim, glass, front, stepped } = KINDS[kind],
    floors = Math.max(4, Math.round(h / 0.205)),
    f = h / floors,
    bays = Math.max(2, Math.round(w / 0.2)),
    deep = Math.max(2, Math.round(d / 0.26)),
    dark = mix(wall, '#5c4a5c', 0.24);
  b.sub({ at: [x, y, z] }, (p) => {
    // stepped blocks draw in by a bay or so on each of the last floors
    const at = (i) => {
      const n = stepped ? Math.max(0, i - (floors - 4)) : 0;
      return { w: w * (1 - 0.13 * n), z: d / 2 - 0.1 * n, u: -w * 0.065 * n };
    };
    const full = stepped ? floors - 3 : floors;
    plaster(p, G.box(w, full * f, d, { base: true }), dark, { to: wall, seed: x * 1.7 });
    if (stepped) for (let i = full; i < floors; i++) {
      const s = at(i);
      plaster(p, G.box(s.w, f, d / 2 + s.z, { base: true }), mix(wall, dark, 0.3), { at: [s.u, i * f, (s.z - d / 2) / 2], to: wall });
      for (let k = 0; k < 2; k++) p.add(G.ico(0.04, 0), LEAF, { at: [s.u + s.w / 2 + 0.02 - k * 0.3, i * f + 0.03, s.z + 0.05], mat: 'flat' });
    }
    if (from < 2) {
      // the lobby under its canopy
      p.add(G.box(w + 0.03, f * 0.75, d + 0.03, { base: true }), mix(wall, '#3c3850', 0.4));
      p.add(G.plane(w * 0.7, f * 0.5), LIT[0], { at: [0, f * 0.36, d / 2 + 0.018], to: LIT[1], mat: 'glow' });
      for (let k = 1; k < 4; k++) p.add(G.plane(0.012, f * 0.5), '#6a5046', { at: [(k / 4 - 0.5) * w * 0.7, f * 0.36, d / 2 + 0.021] });
      p.add(G.box(w * 0.42, 0.02, 0.18), trim, { at: [0, f * 0.7, d / 2 + 0.09] });
    }
    for (let i = from; i < floors; i++) {
      const s = at(i);
      p.sub({ at: [s.u, 0, 0] }, (q) => FRONTS[front](q, { ...s, v: i * f, f, bays: Math.max(2, Math.round((bays * s.w) / w)), glass, wall, trim, i }, rand));
      for (let k = 0; k < deep; k++) {
        const on = rand() < 0.22;
        p.add(G.plane((d * 0.6) / deep, f * 0.5), on ? '#f09a4a' : DUSK[0], { at: [s.u + side * (s.w / 2 + 0.004), i * f + f * 0.52, ((k + 0.5) / deep - 0.5) * d + (s.z - d / 2) / 2], rot: [0, (side * Math.PI) / 2, 0], to: on ? '#ffd890' : DUSK[1], mat: on ? 'glow' : 'matte' });
      }
    }
    if (front === 'piers') for (let k = 0; k <= bays; k++) p.add(G.box(0.03, h - from * f, 0.05, { base: true }), trim, { at: [(k / bays - 0.5) * w * 0.96, from * f, d / 2 + 0.02] });
    if (front === 'curtain') p.add(G.box(0.05, h + 0.1 - from * f, 0.06, { base: true }), trim, { at: [-w * 0.24, from * f, d / 2 + 0.02] });
    const s = at(floors - 1);
    p.add(G.box(s.w + 0.04, 0.05, d / 2 + s.z + 0.04), trim, { at: [s.u, h, (s.z - d / 2) / 2] });
    p.sub({ at: [s.u, h + 0.02, 0] }, (q) => ROOFS[roof % ROOFS.length](q, { w: s.w, d: d / 2 + s.z, wall, trim }, rand));
    if (top) {
      p.add(G.cyl(0.005, 0.01, top, 4, { base: true }), '#e4dce0', { at: [s.u - s.w * 0.1, h + 0.16, 0] });
      p.add(G.sphere(0.018, 5, 4), '#ff4a3a', { at: [s.u - s.w * 0.1, h + 0.17 + top, 0], mat: 'glow' });
    }
  });
}
