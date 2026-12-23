/**
 * Belgrade: its sunset light, the steel truss bridges over the Sava with their
 * boats in the field, and the skyline. The skyline behind the far pavement
 * lives in belgrade/skyline.js and the sunset in belgrade/danube.js.
 */
import { Bake } from '../kit.js';
import { box, drum, beam, stone, crossing, walkThrough, boats } from './shared/streets.js';
import { SHORE_Z } from './shared/front.js';
import { buildSkyline } from './belgrade/skyline.js';
import { paintDanube } from './belgrade/danube.js';

// Keep the deck and footings in view while a walker passes under the steelwork.
function savaBridge(f, bounds, ctx) {
  crossing(f, bounds, ctx);
  const { x0, x1, z0, z1 } = bounds;
  const b = new Bake(),
    steel = '#47765f',
    edge = '#9eaf80';
  const stations = [];
  for (let i = 0; i <= 4; i++) {
    const k = i / 4,
      z = z0 + (z1 - z0) * k;
    const y = 0.92 + 0.21 * Math.sin(Math.PI * k);
    const left = [x0 + 0.035, y, z],
      right = [x1 - 0.035, y, z];
    stations.push([left, right]);
    beam(b, steel, left, right, 0.033);
    for (const [x] of [left, right]) {
      box(b, steel, x, (y + 0.14) / 2, z, 0.074, y - 0.13, 0.079, edge);
      box(b, '#43654f', x, y, z, 0.111, 0.081, 0.108, edge);
      drum(b, '#ecd997', x, y + 0.042, z, 0.021, 0.019, 0.016, 6);
      if (i === 0 || i === 4) {
        const u = x + (x === left[0] ? -0.18 : 0.18);
        box(ctx.bake, '#b39571', u, 0.129, z, 0.229, 0.47, 0.238, stone);
        box(ctx.bake, stone, u, 0.38, z, 0.254, 0.083, 0.257);
        drum(ctx.bake, '#ce9142', u, 0.422, z, 0.073, 0.074, 0.054, 8);
      }
    }
    if (!i) continue;
    for (const side of [0, 1]) {
      const a = stations[i - 1][side],
        end = stations[i][side];
      const [x, h, v] = a;
      beam(b, steel, a, end, 0.063);
      beam(b, edge, [x, h + 0.04, v], [x, y + 0.04, z], 0.032);
      beam(b, steel, a, [x, 0.171, z], 0.035);
      beam(b, steel, [x, 0.171, v], end, 0.035);
      beam(b, '#779870', a, stations[i][1 - side], 0.036);
    }
  }
  return walkThrough(b, ctx, (x, z) => x > x0 - 0.43 && x < x1 + 0.43 && z > z0 - ctx.field.d && z < z1 + 0.27);
}

export default {
  wallZ: SHORE_Z,
  span: 32,
  upright: { x: 0, width: 11, rearranged: true },
  env: {
    skyTop: '#f29781',
    skyBottom: '#ffe6b9',
    water: '#346e7c',
    sun: { color: '#ffddac', intensity: 3.05, dir: [0.82, 1, 0.5] },
  },
  backdrop: paintDanube,
  feature: savaBridge,
  field: boats,
  build: buildSkyline,
};
