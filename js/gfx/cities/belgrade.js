import { skyline } from './skyline.js';
import { Bake, G, PROPS } from '../kit.js';
import { arch, box, drum, beam, stone, ink, horizon, blocks, promenade, crossing, walkThrough, boats } from './streets.js';

function dome(b, x, y, z, r) {
  const copper = '#559687';
  drum(b, stone, x, y, z, r, r * 0.7, r, 20);
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    b.add(G.box(r * 0.15, r * 0.46, 0.04), ink, {
      at: [x + r * Math.sin(a), y + r * 0.33, z + r * Math.cos(a)],
      rot: [0, a, 0],
    });
  }
  b.add(G.dome(r * 1.08, 20, 8), copper, { at: [x, y + r * 0.7, z], scale: [1, 0.86, 1], to: '#96be97' });
  const top = y + 1.61 * r;
  drum(b, '#efb843', x, top, z, 0.024, 0.52 * r);
  box(b, '#efb843', x, top + 0.36 * r, z, r * 0.3, 0.044, 0.045);
}
function fortress(b) {
  const ochre = '#c59b74';
  box(b, ochre, 3.25, 0.67, -2.34, 3.9, 1.08, 1.35, '#f6d6a2');
  for (let i = 0; i < 17; i++) box(b, ochre, 1.39 + 0.23 * i, 1.32, -1.77, 0.16, 0.23, 0.21);
  for (const [x, z, h] of [
    [1.86, -1.91, 2.03],
    [3, -3.31, 2.45],
    [4.59, -1.94, 1.69],
  ]) {
    drum(b, ochre, x, 0.12, z, 0.55, h, 0.45, 10);
    drum(b, stone, x, h + 0.06, z, 0.5, 0.12, 0.51, 10);
    drum(b, '#ad4e32', x, h + 0.18, z, 0.62, 0.67, 0.04, 10);
    for (let i = -1; i <= 1; i++) box(b, ink, x + i * 0.24, h - 0.18, z + 0.46 - 0.073 * Math.abs(i), 0.089, 0.28, 0.04);
  }
  arch(b, 3.32, 0.12, -1.51, 0.91, 1, 0.24, stone);
  box(b, '#533a32', 3.32, 0.51, -1.644, 0.76, 0.81, 0.04);
  // Pobednik overlooking the river confluence.
  drum(b, stone, 2.32, 0.14, -1.09, 0.22, 2.32, 0.122);
  drum(b, stone, 2.32, 2.4, -1.09, 0.22, 0.15);
  const bronze = '#497968';
  drum(b, bronze, 2.32, 2.55, -1.09, 0.08, 0.6, 0.131);
  b.add(G.ico(0.105), bronze, { at: [2.32, 3.23, -1.09] });
  beam(b, bronze, [2.32, 3.05, -1.09], [2.63, 3.1, -1.09], 0.048);
  b.add(G.ico(0.08), bronze, { at: [2.63, 3.2, -1.09] });
}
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
  skyline: await skyline('belgrade', '#d57780', 1.42),
  env: {
    skyTop: '#f29781',
    skyBottom: '#ffe6b9',
    water: '#346e7c',
    sun: { color: '#ffddac', intensity: 3.05, dir: [0.82, 1, 0.5] },
  },
  backdrop: horizon(['#b79b97', '#9b8f87']),
  feature: savaBridge,
  field: boats,
  build() {
    const b = new Bake();
    blocks(b, ['#ecb48b', '#f0cd9a', '#cf9274'], '#b95839');
    fortress(b);
    // Saint Sava's Greek cross plan and clustered half-domes.
    box(b, stone, 6.9, 1.22, -2.93, 2.26, 2.18, 2.32);
    dome(b, 6.9, 2.27, -2.93, 1.04);
    for (const side of [-1, 1]) {
      const x = 6.9 + side * 1.12;
      box(b, stone, x, 0.94, -2.44, 0.83, 1.64, 1.66);
      dome(b, x, 1.73, -2.44, 0.47);
      dome(b, x, 1.67, -3.61, 0.39);
      for (let i = -1; i <= 1; i++) box(b, ink, x + 0.2 * i, 1.04, -1.59, 0.11, 0.62, 0.035);
    }
    box(b, stone, 6.9, 0.93, -1.66, 1.66, 1.63, 0.67);
    dome(b, 6.9, 1.72, -1.78, 0.75);
    for (const i of [-1, 0, 1]) {
      const x = 6.9 + 0.5 * i;
      box(b, ink, x, 0.59, -1.3, 0.45, 0.96, 0.07);
      arch(b, x, 0.12, -1.21, 0.51, 1.08, 0.16, '#d5b58b');
    }
    // Genex Tower, bridge and round rooftop restaurant.
    for (const [x, h] of [
      [9.68, 3.23],
      [11.07, 3.78],
    ]) {
      box(b, '#ac9581', x, h / 2, -3.32, 0.93, h, 1.13, '#f4d6b9');
      for (let i = 0; i < 10; i++) box(b, '#494854', x, h - 0.32 - i * 0.31, -2.74, 0.84, 0.16, 0.04);
      for (const side of [-1, 1]) drum(b, '#ceb899', x + 0.43 * side, 0.12, -2.77, 0.128, h);
    }
    box(b, '#dacbbc', 10.37, 2.94, -3.36, 1.04, 0.38, 0.75);
    drum(b, ink, 11.07, 3.78, -3.32, 0.68, 0.26, 0.72, 20);
    drum(b, stone, 11.07, 4.04, -3.32, 0.75, 0.12, 0.68, 20);
    drum(b, '#bc5134', 11.07, 4.16, -3.32, 0.038, 0.39);
    for (const x of [1, 4.28, 5.24, 8.6, 9.34, 11.14]) PROPS.tree(b, x, -0.88, { scale: 0.87, y: 0.12 });
    promenade(b);
    return { object: b.build() };
  },
};
