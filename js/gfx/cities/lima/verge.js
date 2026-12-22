/**
 * Planting along the edges of Lima's avenue, as in the Quebrada de Armendariz: beds
 * of agaves, grasses and flowers behind a dry stone kerb on the far pavement, in two
 * steps left of the bridge and in one towards Barranco, open where the cyclists ride
 * and at the photo spots, and a low strip along the outer edge of the near pavement. Plants come from
 * ./flora.js; the cells from ctx.field, because the field changes with the window.
 */
import { Bake, G, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { CENTER, GRID_W } from '../../../world.js';
import { mix } from '../shared/shapes.js';
import { DRIFTS, Growth, agave, blooms, boulder, mound, pricklyPear, tuft } from './flora.js';
import { pick } from './forms.js';

const LANE = 0.34, // room for a cyclist either side of the middle of a lane
  STONE = ['#a08c74', '#b49e80', '#c4ae90', '#d0bc9c', '#ac967a'];

// A kerb of rough stones round a bed, `h` high, with soil inside.
function bed(b, p, x0, x1, z0, z1, y, h, rand, wide) {
  const w = x1 - x0,
    cx = (x0 + x1) / 2;
  b.add(G.box(w, h - 0.02, z1 - z0, { base: true }), '#5c4c3e', { at: [cx, y, (z0 + z1) / 2], to: '#7a6a44' });
  const inside = [cx, y - 20, z0 - 20];
  for (let x = x0; x < x1 - 0.02; ) {
    const long = Math.min(x1 - x, (0.16 + rand() * 0.14) * wide),
      end = x1 - x - long < 0.08 ? x1 : x + long,
      tone = mix(pick(STONE, rand), '#e8d8b8', rand() * 0.45),
      foot = mix(tone, '#4c3c34', 0.35),
      [a, c, top] = [x + 0.008, end - 0.008, y + h + rand() * 0.014];
    p.quad([a, y, z1 + 0.014], [c, y, z1 + 0.014], [c, top, z1 + 0.008], [a, top, z1 + 0.008], foot, tone, inside);
    p.quad([a, top, z1 + 0.008], [c, top, z1 + 0.008], [c, top, z1 - 0.07], [a, top, z1 - 0.07], tone, mix(tone, '#fff0d8', 0.3), inside);
    x = end;
  }
}

// `wide` spaces them out on the widest fields, where they are smallest.
function plants(b, p, x0, x1, z0, z1, y, tall, rand, wide) {
  const deep = z1 - z0 - 0.1,
    at = (k) => z0 + 0.03 + k * deep;
  let drift = Math.floor(rand() * DRIFTS.length);
  for (let x = x0 + 0.13, i = 0; x < x1 - 0.09; x += (0.2 + rand() * 0.05) * wide, i++) {
    mound(p, x, y - 0.01, at(0.25 + rand() * 0.2), (0.13 + rand() * 0.06) * wide + 0.04, tall * (0.3 + rand() * 0.22), rand);
    if (i % 3 === 0) agave(p, x, y, at(0.7), tall * (0.5 + rand() * 0.15), rand, 10);
    else mound(p, x, y - 0.01, at(0.72 + rand() * 0.2), (0.1 + rand() * 0.04) * wide + 0.03, tall * (0.18 + rand() * 0.14), rand);
    tuft(p, x + 0.05, y, at(0.15 + rand() * 0.6), tall * (0.75 + rand() * 0.2), rand);
    if (i % 5 === 0) drift = (drift + 1) % DRIFTS.length;
    if (rand() < 0.7) blooms(p, 9, 0.026, DRIFTS[drift], rand, () => {
      const k = rand();
      return [x + (rand() - 0.5) * 0.3, y + tall * (0.46 - 0.22 * k + rand() * 0.14), at(0.15 + 0.8 * k)];
    });
    if (i % 7 === 5) boulder(b, x, y, at(0.85), 0.07, rand);
    if (i % 11 === 8) pricklyPear(b, p, x, y, at(0.35), tall * 0.95, rand);
  }
}

/** `lanes` are the x of the cyclists' lanes over the bridge. Returns the plants. */
export function verge(ctx, lanes) {
  const { game, field: F, bake: b } = ctx,
    row = game.cells[0],
    rand = mulberry(1822),
    p = new Growth(),
    middle = lanes.length ? (lanes[0] + lanes.at(-1)) / 2 : -Infinity,
    back = 0.05 * F.d,
    front = F.z(0) + Math.min(0.33, 0.33 * F.d),
    half = F.half[0] + 1,
    wide = F.half[0] > 16 ? (game.view.dist > 35 ? 1.65 : 1.25) : 1;
  // free lengths of the far pavement
  const runs = [];
  let start = null;
  for (let c = Math.max(0, CENTER - half); c <= Math.min(GRID_W - 1, CENTER + half) + 1; c++) {
    const free = c <= Math.min(GRID_W - 1, CENTER + half) && row[c]?.style === 'hedge';
    if (free && start === null) start = F.x(c) - 0.5;
    if (free || start === null) continue;
    let pieces = [[start + 0.06, F.x(c) - 0.56]];
    for (const x of lanes) pieces = pieces.flatMap(([a, e]) => (x + LANE <= a || x - LANE >= e ? [[a, e]] : [[a, x - LANE], [x + LANE, e]]));
    runs.push(...pieces.filter(([a, e]) => e - a > 0.16));
    start = null;
  }
  for (const [x0, x1] of runs) {
    const terraced = x1 < middle,
      step = back + (front - back) * 0.5;
    bed(b, p, x0, x1, back, front, PAVE_H, 0.08, rand, wide);
    if (terraced) {
      bed(b, p, x0, x1, back, step, PAVE_H + 0.05, 0.15, rand, wide);
      plants(b, p, x0, x1, back, step, PAVE_H + 0.2, 0.27, rand, wide);
      plants(b, p, x0, x1, step, front, PAVE_H + 0.08, 0.2, rand, wide);
    } else plants(b, p, x0, x1, back, front, PAVE_H + 0.08, 0.25, rand, wide);
  }
  // along the outer edge of the near pavement, lower than the walker's knees
  const end = F.half[F.rows - 1] + 1.5,
    z = F.z1 - 0.2;
  const open = lanes.length ? [lanes[0] - 0.75, lanes.at(-1) + 0.75] : [F.x(CENTER + end), Infinity],
    strips = [[F.x(CENTER - end), open[0]], [open[1], F.x(CENTER + end)]].filter(([x0, x1]) => x1 - x0 > 0.4);
  for (const [x0, x1] of strips) {
    bed(b, p, x0, x1, z - 0.02, z + 0.16, PAVE_H, 0.035, rand, wide);
    for (let x = x0 + 0.12, i = 0; x < x1 - 0.1; x += (0.16 + rand() * 0.05) * wide, i++) {
      mound(p, x, PAVE_H + 0.02, z + 0.06, (0.1 + rand() * 0.05) * wide + 0.03, 0.035 + rand() * 0.035, rand);
      if (i % 4 === 0) agave(p, x, PAVE_H + 0.03, z + 0.06, 0.13, rand, 8);
      else if (i % 4 === 1 || (i % 4 === 2 && wide === 1)) tuft(p, x, PAVE_H + 0.03, z + 0.03, 0.15 + rand() * 0.05, rand);
      if (rand() < 0.5) blooms(p, 6, 0.024, DRIFTS[Math.floor(i / 9) % DRIFTS.length], rand, () => [x + (rand() - 0.5) * 0.24, PAVE_H + 0.07 + rand() * 0.06, z + rand() * 0.14]);
    }
  }
  // the red track of the cyclists between the ramp and the ravine
  for (const x of lanes) {
    b.add(G.box(0.46, 0.006, 1.25 * F.d), '#a8362c', { at: [x, PAVE_H + 0.001, 0.625 * F.d] });
    for (const s of [-1, 1]) b.add(G.box(0.02, 0.007, 1.25 * F.d), '#fbf2e2', { at: [x + s * 0.24, PAVE_H + 0.001, 0.625 * F.d] });
  }
  // small plants cast no shadow: it would cost more than it shows
  const low = new Bake();
  p.into(low, 1.45);
  return low.build({ castShadow: false });
}
