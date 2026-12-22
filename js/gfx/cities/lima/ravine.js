/**
 * The Quebrada de Armendariz, the green ravine that comes down from Miraflores to
 * the avenue: planted terraces with dry stone walls that climb from the pavement to
 * the cliff tops, as in the Parque Bicentenario, with the cycle path bending in behind
 * the lowest of them and the sea wall on either side. The bridge stands elsewhere on every
 * screen, so ravine() is called with its place, by ./cycleway.js. Levels come from
 * ./land.js, plants from ./flora.js.
 */
import { G, PROPS, mulberry } from '../../kit.js';
import { citizen, person } from '../shared/people.js';
import { palm } from '../shared/palms.js';
import { mix } from '../shared/shapes.js';
import { CREAM, IRON, SHADE, lerp, pick } from './forms.js';
import { CLOTHES, lamp } from './street.js';
import { TOP, cliffTop, edgeZ } from './land.js';
import { DRIFTS, agave, blooms, boulder, cactus, molle, mound, pricklyPear, trail, tuft } from './flora.js';
import { fine } from './skim.js';
import { groyne, surfer } from './sea.js';

const WALL = 2.35, // the end of the sea wall
  BANK = 0.72,
  LIMIT = 2.52, // Barranco begins
  WAY = [-0.8, 0.82], // the opening the cycle path runs in by
  INNER = -1.5, // the terraces behind the path begin here
  STONE = ['#a08c74', '#b49e80', '#c4ae90', '#d0bc9c', '#ac967a'],
  EARTH = ['#6c6a34', '#7c8240', '#86904a'];

// A terrace: its wall from y0 to y1 stands at `front`, sweeping back by `sweep` at a
// free end, and its ground reaches `back`.
function terraces(cx) {
  const rim = edgeZ(cx),
    list = [];
  const add = (l, r, front, sweep, back, y0, y1) => {
    const x1 = Math.min(cx + r, LIMIT);
    if (x1 - (cx + l) < 0.3) return;
    list.push({ x0: cx + l, x1, front, back, y0, y1, bend: [l < WAY[0] ? sweep : 0, r > WAY[1] && x1 < LIMIT ? sweep : 0] });
  };
  // the bank that hides the path on the left, and the terraces on the right
  add(-4.3, WAY[0], -0.34, 0.2, -0.88, 0, 0.26);
  add(-3.5, WAY[0], -0.55, 0.12, -0.88, 0.2, BANK);
  add(WAY[1], 4.0, -0.46, 0.2, -1.6, 0, 0.27);
  add(WAY[1] + 0.12, 3.2, -0.9, 0.3, -2.0, 0.2, 0.58);
  const n = Math.min(5, Math.max(3, Math.round((INNER - rim) / 0.7))),
    step = (INNER - rim) / n;
  for (let i = 0; i < n; i++) {
    const half = [2.9, 2.2, 1.75, 1.45, 1.2][i],
      y = (k) => lerp(TOP, cliffTop(rim), Math.max(0, k) / n);
    add(-half, half - 0.15, INNER - i * step, 0.45, INNER - (i + 1) * step - 0.75, i ? y(i - 1) - 0.05 : 0, y(i));
  }
  return list;
}

const frontAt = (t, x) => {
  const k = ((x - t.x0) / (t.x1 - t.x0)) * 2 - 1;
  return t.front - t.bend[k < 0 ? 0 : 1] * Math.abs(k) ** 3;
};

/** Dry stone in uneven courses, a pale coping and the earth behind it. */
function build(p, t, rand) {
  const n = Math.max(3, Math.round((t.x1 - t.x0) / 0.3)),
    line = [[t.x0, t.back]];
  for (let i = 0; i <= n; i++) {
    const x = lerp(t.x0, t.x1, i / n);
    line.push([x, frontAt(t, x)]);
  }
  line.push([t.x1, t.back]);
  const courses = Math.max(2, Math.round((t.y1 - t.y0) / 0.1)),
    dark = mix('#8a7660', '#5a4a3c', 0.25),
    lip = [mix(SHADE, CREAM, 0.2), mix(SHADE, CREAM, 0.8)],
    tall = (t.y1 - t.y0) / courses,
    heart = [(t.x0 + t.x1) / 2, t.y0 - 3, t.front - 40];
  for (let i = 1; i < line.length; i++) {
    const [a, c] = [line[i - 1], line[i]],
      long = Math.hypot(c[0] - a[0], c[1] - a[1]),
      out = [-(c[1] - a[1]) / long, (c[0] - a[0]) / long].map((q) => q * 0.022),
      inside = [(a[0] + c[0]) / 2 - out[0] * 50, t.y0, (a[1] + c[1]) / 2 - out[1] * 50],
      at = (k, y, o) => [lerp(a[0], c[0], k) + out[0] * o, y, lerp(a[1], c[1], k) + out[1] * o];
    p.quad(at(0, t.y0, 0), at(1, t.y0, 0), at(1, t.y1, 0), at(0, t.y1, 0), dark, dark, inside);
    for (let j = 0; j < courses; j++) {
      const stones = Math.max(1, Math.round(long / (0.13 + rand() * 0.09))),
        y = t.y0 + j * tall,
        off = () => (rand() - 0.5) * 0.03;
      let k0 = 0,
        lean = 0;
      for (let s = 1; s <= stones; s++) {
        const tone = mix(pick(STONE, rand), '#ecdcbc', rand() * 0.4),
          foot = mix(tone, '#5c4a3c', 0.32),
          k1 = s === stones ? 1 : (s + (rand() - 0.5) * 0.5) / stones,
          next = s === stones ? 0 : ((rand() - 0.5) * 0.045) / long,
          gap = 0.006 / long;
        p.quad(at(k0 - lean + gap, y + 0.006 + off() * 0.4, 1), at(k1 - next - gap, y + 0.006 + off() * 0.4, 1), at(k1 + next - gap, y + tall - 0.004 + off() * 0.4, 1), at(k0 + lean + gap, y + tall - 0.004 + off() * 0.4, 1), foot, tone, inside);
        [k0, lean] = [k1, next];
      }
    }
    p.quad(at(0, t.y1 - 0.02, 1.8), at(1, t.y1 - 0.02, 1.8), at(1, t.y1 + 0.025, 1.8), at(0, t.y1 + 0.025, 1.8), lip[0], lip[1], inside);
    p.quad(at(0, t.y1 + 0.025, 1.8), at(1, t.y1 + 0.025, 1.8), at(1, t.y1 + 0.025, -2), at(0, t.y1 + 0.025, -2), lip[1], lip[1], heart);
    if (i === 1 || i === line.length - 1) continue;
    const [low, high] = [mix(pick(EARTH, rand), '#6c5a3c', rand() * 0.5), mix(pick(EARTH, rand), '#8c9c50', 0.3)];
    p.quad([a[0], t.y1 + 0.012, a[1]], [c[0], t.y1 + 0.012, c[1]], [c[0], t.y1 + 0.012, t.back], [a[0], t.y1 + 0.012, t.back], low, high, heart);
  }
}

// What grows on terrace `t`, up to the wall of `next`, the one above; `keep(x)` leaves room for paths.
function plant(b, p, t, next, rand, keep) {
  const y = t.y1 + 0.015,
    behind = (x) => (next && x > next.x0 && x < next.x1 ? Math.max(frontAt(next, x) + 0.05, t.back + 0.08) : t.back + (next === undefined ? 0.5 : 0.08)),
    spot = (x, k) => lerp(frontAt(t, x) - 0.07, behind(x), k),
    drift = Math.floor(rand() * DRIFTS.length);
  for (let x = t.x0 + 0.12, i = 0; x < t.x1 - 0.08; x += 0.17 + rand() * 0.05, i++) {
    if (!keep(x)) continue;
    const kind = rand();
    mound(p, x, y - 0.01, spot(x, 0.62 + rand() * 0.3), 0.17 + rand() * 0.07, 0.12 + rand() * 0.09, rand);
    if (i % 3 === 0) agave(p, x, y, spot(x, 0.22 + rand() * 0.15), 0.13 + rand() * 0.07, rand);
    else if (kind < 0.5) mound(p, x, y - 0.01, spot(x, 0.2), 0.11 + rand() * 0.04, 0.06 + rand() * 0.04, rand);
    else tuft(p, x, y, spot(x, 0.3), 0.18 + rand() * 0.1, rand);
    if (i % 4 === 1) tuft(p, x + 0.06, y, spot(x, 0.75), 0.27 + rand() * 0.08, rand, 11);
    if (kind > 0.35) blooms(p, 12, 0.021, DRIFTS[(drift + Math.floor(i / 5)) % DRIFTS.length], rand, () => [x + (rand() - 0.5) * 0.26, y + 0.06 + rand() * 0.1, spot(x, 0.15 + rand() * 0.75)]);
    if (i % 4 === 2) trail(p, x, t.y1 + 0.03, frontAt(t, x) + 0.02, 0.35 + rand() * 0.3, Math.min(0.24, (t.y1 - t.y0) * 0.6), rand);
  }
  // shrubs where the wall runs out into the slope
  for (const [x, free] of [[t.x0, t.bend[0]], [t.x1, t.bend[1]]])
    for (let i = 0; free && i < 5; i++) mound(p, x + (rand() - 0.5) * 0.3, lerp(t.y0, y, rand() * 0.8), frontAt(t, x) + 0.05 - i * 0.13, 0.17 + rand() * 0.08, 0.16 + rand() * 0.12, rand);
}

// ---------- the sea wall ----------
function seaWall(b, p, x0, x1, rand) {
  if (x1 - x0 < 0.4) return;
  const long = x1 - x0,
    mid = (x0 + x1) / 2;
  b.add(G.box(long, 0.2, 0.12, { base: true }), '#a89880', { at: [mid, 0, -0.62], to: '#e0d2b8' });
  b.add(G.box(long + 0.04, 0.035, 0.18), CREAM, { at: [mid, 0.215, -0.62] });
  for (let x = x1 - 0.1, i = 0; x > x0; x -= 1.3, i++) {
    b.add(G.box(0.17, 0.3, 0.17, { base: true }), SHADE, { at: [x, 0, -0.62], to: CREAM });
    b.add(G.box(0.21, 0.03, 0.21), CREAM, { at: [x, 0.31, -0.62] });
    if (i % 2) b.add(G.sphere(0.065, 9, 7), CREAM, { at: [x, 0.38, -0.62] });
    else if (x > -19) lamp(b, x, 0.32, -0.62, { h: 0.82, pool: 0 });
  }
  // a trough of the same plants along its foot
  b.add(G.box(long, 0.07, 0.15, { base: true }), '#94806a', { at: [mid, 0, -0.485], to: '#c8b494' });
  for (let x = x1 - 0.12, i = 0; x > Math.max(x0, -17); x -= 0.2 + rand() * 0.06, i++) {
    mound(p, x, 0.06, -0.49, 0.12 + rand() * 0.04, 0.06 + rand() * 0.05, rand);
    if (i % 4 === 0) agave(p, x, 0.07, -0.46, 0.13, rand, 9);
    if (i % 4 === 2) tuft(p, x, 0.07, -0.48, 0.2 + rand() * 0.07, rand);
    if (i % 3) blooms(p, 6, 0.019, DRIFTS[Math.floor(i / 6) % DRIFTS.length], rand, () => [x + (rand() - 0.5) * 0.2, 0.1 + rand() * 0.07, -0.45 + rand() * 0.05]);
  }
}

// Steps from the pavement up terraces `levels` of `list`.
function stair(b, list, x, levels) {
  let base = 0;
  for (const t of levels.map((i) => list[i])) {
    for (let k = 0; k < 4; k++) {
      const h = ((k + 1) / 4) * (t.y1 - base) + 0.02;
      b.add(G.box(0.4, h, 0.075, { base: true }), '#a8967c', { at: [x, base, frontAt(t, x) + 0.27 - k * 0.075], to: CREAM });
    }
    base = t.y1;
  }
}

/**
 * Everything left of Barranco that has to fit the bridge, whose middle is at `cx`.
 * Walls and small plants go into the Growth `p`, the rest into the Bake `b`.
 */
export function ravine(b, p, cx) {
  const rand = mulberry(1921),
    list = terraces(cx),
    upper = list.findIndex((t) => t.x0 < cx && t.x1 > cx),
    deck = list[upper],
    way = cx + 1.75, // the steps, where there is room for them
    steps = way + 0.4 < LIMIT,
    aside = (x, r) => (Math.abs(x - cx) < r ? x + (x < cx ? -r : r) : x);
  b.add(G.box(WALL + 46, 0.01, 0.62), '#cbbba2', { at: [(WALL - 46) / 2, 0.005, -0.3] });
  for (const [x, w] of [[cx - 1, 5], [2.8, 0.96]]) b.add(G.box(w, 0.03, 1), '#cbbba2', { at: [x, 0.012, -1.05] });
  seaWall(b, p, -46, cx - 4.25, rand);
  fine(b, (f) => seaWall(f, p, cx + 3.95, WALL, rand));
  for (const [i, t] of list.entries()) {
    build(p, t, rand);
    const next = i < upper ? list.find((o, j) => j > i && o.y0 > t.y0 && o.x0 < t.x1 && o.x1 > t.x0) || (t.x1 < cx ? null : deck) : list[i + 1];
    plant(b, p, t, next, rand, (x) => !(steps && i > 1 && i <= upper && Math.abs(x - way) < 0.27) && !(t === deck && Math.abs(x - cx) < 1.05));
  }
  // creepers over the wall behind the path, and grasses at its foot
  for (let x = Math.max(deck.x0 + 0.4, cx - 1.3); x < Math.min(deck.x1 - 0.1, cx + 1.4); x += 0.28) {
    trail(p, x, TOP + 0.03, frontAt(deck, x) + 0.02, 0.42, 0.3 + rand() * 0.45, rand);
    mound(p, x, 0.02, frontAt(deck, x) + 0.06, 0.14, 0.08 + rand() * 0.1, rand);
    if (rand() < 0.6) tuft(p, x + 0.1, 0.02, frontAt(deck, x) + 0.07, 0.26, rand);
  }
  if (steps) stair(b, list, way, [2, 3, upper]);

  // the lookout over the path, with its rail, a bench and people
  const y = deck.y1 + 0.02,
    end = Math.min(cx + 1.05, LIMIT);
  b.add(G.box(end - cx + 1.05, 0.012, 0.5), '#dccaa8', { at: [(cx - 1.05 + end) / 2, y, -1.78] });
  for (const h of [0.1, 0.19]) b.add(G.box(end - cx + 1.05, 0.012, 0.012), IRON, { at: [(cx - 1.05 + end) / 2, y + h, -1.56] });
  for (let x = cx - 1.05; x <= end; x += 0.21) b.add(G.box(0.014, 0.19, 0.014, { base: true }), IRON, { at: [x, y, -1.56] });
  const small = (f, x, h, z) => f.sub({ at: [x, h, z], scale: 1.25 }, (q) => person(q, 0, 0, 0, rand, CLOTHES));
  fine(b, (f) => {
    for (const [x, z] of [[-0.62, -1.67], [-0.5, -1.65], [0.28, -1.7]]) small(f, cx + x, y, z);
    if (steps) small(f, way, list[2].y1 + 0.02, -0.7);
  });
  b.sub({ at: [cx - 0.05, y, -1.92], scale: 0.55 }, (q) => PROPS.bench(q, 0, 0, { color: '#2f7a5c' }));
  fine(b, (f) => {
    lamp(f, cx, y, -1.62, { h: 0.6, arms: 0, slim: 0.8, pool: 0.5 });
    lamp(f, cx - 2.6, BANK, -0.74, { h: 0.6, arms: 1, slim: 0.8, pool: 0.5 });
    lamp(f, cx - 3.6, 0.27, -0.62, { h: 0.7, arms: 1, slim: 0.8, pool: 0.5 });
    if (steps) lamp(f, cx + 1.3, 0.6, -1.0, { h: 0.66, arms: 1, slim: 0.8, pool: 0.5 });
  });

  // trees and tall cacti stand where they hide nothing but the terrace behind
  const on = (i, dx, k = 0.6) => {
    const t = list[Math.min(i, list.length - 1)],
      x = cx + dx;
    return x < t.x1 - 0.1 && x > t.x0 ? [x, t.y1, frontAt(t, x) - 0.35 * k] : null;
  };
  for (const [i, dx, s] of [[upper, -1.6, 0.62], [upper, 1.55, 0.56], [upper + 1, -0.7, 0.56], [upper + 1, 1.2, 0.5], [upper + 2, 0.3, 0.52], [1, -3.0, 0.48], [1, -1.75, 0.42]]) {
    const at = on(i, dx);
    if (at) molle(b, p, ...at, s, rand);
  }
  for (const [i, dx, s] of [[1, -1.2, 0.36], [upper + 1, -1.5, 0.46], [upper + 2, -0.9, 0.44], [upper + 2, 1.1, 0.4]]) {
    const at = on(i, dx, 0.4);
    if (at) cactus(b, ...at, s, rand);
  }
  for (const [i, dx, s] of [[1, -2.2, 0.3], [2, 2.5, 0.32], [upper, -2.05, 0.3], [upper + 1, 0.35, 0.3]]) {
    const at = on(i, dx, 0.3);
    if (at) pricklyPear(b, p, ...at, s, rand);
  }
  for (const [i, dx, r] of [[1, -2.05, 0.07], [2, 1.0, 0.09], [upper, 1.2, 0.08], [upper + 1, -0.2, 0.09], [upper + 2, -0.35, 0.08]]) {
    const at = on(i, dx, 0.2);
    if (at) boulder(b, ...at, r, rand);
  }
  palm(b, cx - 3.95, 0.24, -0.74, 0.72, -0.06, rand, 1.2, { trunk: 0.72, lush: true });

  // people along the sea wall, and on the water
  fine(b, (f) => {
    for (const [x, turn] of [[-7.4, 2.9], [-7.12, -2.8], [-4.6, 1.4], [-1.9, 0.3], [0.75, -1.3], [-10.4, 0.4]]) if (aside(x, 1.35) < 2.9) citizen(f, aside(x, 1.35), -0.22, rand, CLOTHES, turn);
    f.sub({ at: [-13.6, 0, -0.3], scale: 1.9 }, (q) => person(q, 0, 0, 0, rand, CLOTHES));
  });
  const drift = Math.min(0, cx + 1) * 0.9;
  for (const [x, z, tone, turn] of [[-3.95, -2.35, '#e8503a', 0.5], [-4.5, -2.6, '#2f8fd0', 0.2], [-5.9, -2.9, '#f4b42c', 0.7], [-7.4, -3.2, '#38b088', -0.4]]) surfer(b, x + drift, Math.min(z, edgeZ(x + drift) + 2.4), tone, turn);
  for (const [x, long] of [[-5.2, 1.3], [-10.4, 1.6]]) groyne(b, x + drift, edgeZ(x + drift) + 1.9, long, rand);
}
