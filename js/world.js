import { Team, teamLayout } from './team.js';
// Game rules and simulation. No DOM access here, so the same code runs in the
// browser and in the Node tools (tools/verify.mjs, tools/playthrough.mjs).
//
// The field is a grid of cells. Columns are numbered across a wide strip with
// CENTER in the middle; how many of them are playable in each row depends on
// the screen and is passed in as a "view" (the walker can go wherever the
// player can see). Rows run from 0 (the far pavement) to the last row (the
// near pavement, where the walker starts).
//
// Positions are in cell units: the centre of cell (col, row) is at
// x = col + 0.5, z = row + 0.5.

export const GRID_W = 61;
export const CENTER = 30;
export const HOP_TIME = 0.11;
export const PLAYER_HALF = 0.27;
export const MIN_HALF = 4; // the narrowest field is 9 columns
const VEHICLE_INSET = 0.07;
const LANE_HALF = 0.5; // a walker within this distance of a road's centre line is on that road

export const VTYPES = {
  bike: { len: 0.8, h: 0.4 },
  cargo: { len: 1.15, h: 0.5 },
  moto: { len: 0.85, h: 0.4 },
  mototaxi: { len: 1.1, h: 0.62 },
  car: { len: 1.5, h: 0.64 },
  taxi: { len: 1.5, h: 0.64 },
  beetle: { len: 1.3, h: 0.64 },
  van: { len: 1.9, h: 0.68 },
  bus: { len: 3.0, h: 0.76 },
  tram: { len: 4.4, h: 0.75 },
  longTram: { len: 7.6, h: 1.02 },
  artic: { len: 4.4, h: 0.76 },
  truck: { len: 2.7, h: 0.74 },
  express: { len: 1.7, h: 0.66 },
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mod(a, n) {
  return ((a % n) + n) % n;
}

function pickWeighted(types, rng) {
  const entries = Object.entries(types);
  let total = 0;
  for (const [, w] of entries) total += w;
  let r = rng() * total;
  for (const [name, w] of entries) {
    r -= w;
    if (r <= 0) return name;
  }
  return entries[entries.length - 1][0];
}

// ---------- paths ----------
// Traffic runs along paths. A path maps a distance s to a point, and a point
// back to (s, distance from the centre line). Three kinds:
//   row   a straight road along a row, s = x
//   col   a straight road along a column, s = z
//   poly  a road through a list of points; its first and last legs run on for ever

export function rowPath(row) {
  return { kind: 'row', z: row + 0.5 };
}

export function colPath(col) {
  return { kind: 'col', x: col + 0.5 };
}

export function polyPath(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  return { kind: 'poly', pts, cum, len: cum[cum.length - 1] };
}

// Nearest point of the path to (x, z): its distance along the path and how far off the centre line.
export function pathProject(path, x, z) {
  if (path.kind === 'row') return { s: x, d: Math.abs(z - path.z) };
  if (path.kind === 'col') return { s: z, d: Math.abs(x - path.x) };
  const { pts, cum } = path;
  let best = { s: 0, d: Infinity };
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const dx = pts[i + 1][0] - ax;
    const dz = pts[i + 1][1] - az;
    const len = cum[i + 1] - cum[i];
    let u = ((x - ax) * dx + (z - az) * dz) / (len * len);
    if (i > 0) u = Math.max(0, u); // only the outer legs run on
    if (i < pts.length - 2) u = Math.min(1, u);
    const d = Math.hypot(x - (ax + dx * u), z - (az + dz * u));
    if (d < best.d) best = { s: cum[i] + u * len, d };
  }
  return best;
}

// Point and heading (unit tangent) at distance s along the path. Pass `out`
// to fill an existing object instead of making a new one.
export function pathPoint(path, s, out = {}) {
  if (path.kind === 'row') return setPoint(out, s, path.z, 1, 0);
  if (path.kind === 'col') return setPoint(out, path.x, s, 0, 1);
  const { pts, cum } = path;
  let i = 0;
  if (s >= path.len) i = pts.length - 2;
  else if (s > 0) while (i < pts.length - 2 && cum[i + 1] < s) i++;
  const len = cum[i + 1] - cum[i];
  const tx = (pts[i + 1][0] - pts[i][0]) / len;
  const tz = (pts[i + 1][1] - pts[i][1]) / len;
  const u = s - cum[i];
  return setPoint(out, pts[i][0] + tx * u, pts[i][1] + tz * u, tx, tz);
}

function setPoint(out, x, z, tx, tz) {
  out.x = x;
  out.z = z;
  out.tx = tx;
  out.tz = tz;
  return out;
}

// ---------- streams ----------
// A stream is a fixed pattern of vehicles that loops for ever along a path.
// Every vehicle in a stream shares one offset function of time, so vehicles
// never bunch up and the road is a deterministic function of the clock.

export function buildStream(spec, path, rng) {
  const st = {
    path,
    dir: spec.dir,
    speed: spec.speed,
    surface: spec.surface || 'road',
    express: !!spec.express,
    wave: null,
    vehicles: [],
    L: 0,
    phase0: 0,
    lat: spec.lat || 0, // how far the vehicles keep to the right of their direction of travel (negative: to the left), for two streams sharing one road
    deck: spec.deck || null, // { a, b }: between these z the stream runs on a raised deck
    zebra: null, // set when the stream gives way at a crossing
    delay: 0, // seconds this stream has spent standing at a crossing
    row: path.kind === 'row' ? path.z - 0.5 : -1,
  };
  if (spec.wave) {
    const P = spec.wave.period;
    st.wave = { amp: (spec.wave.depth * spec.speed * P) / (2 * Math.PI), period: P, phase: rng() * P };
  }
  if (spec.express) {
    const len = VTYPES.express.len;
    st.vehicles.push({ type: 'express', len, x0: 0, variant: rng() });
    st.L = Math.max(spec.speed * spec.express.every, 30);
  } else {
    const minL = spec.minPeriod || 18;
    let x = 0;
    while (x < minL) {
      const type = pickWeighted(spec.types, rng);
      const len = VTYPES[type].len;
      const gap = spec.gap[0] + rng() * (spec.gap[1] - spec.gap[0]);
      st.vehicles.push({ type, len, x0: x, variant: rng() });
      x += len + gap;
    }
    st.L = x;
  }
  st.phase0 = rng() * st.L;
  return st;
}

export function streamOffset(st, t) {
  const tau = t - st.delay;
  let off = st.phase0 + st.speed * tau;
  if (st.wave) off += st.wave.amp * Math.sin((2 * Math.PI * (tau + st.wave.phase)) / st.wave.period);
  return off;
}

// Along its own direction of travel a vehicle covers [pos, pos + len], where
// pos = x0 + offset, repeated every L. u is the walker's distance in that same
// direction: s for dir > 0, -s for dir < 0.
const along = (st, s) => (st.dir > 0 ? s : -s);

// Sample both axles so the model and its hitbox turn together at bends.
// mid is measured in the direction of travel. Only row spacing stretches.
// Pass `out` to fill an existing object (the stage does, for every vehicle every frame).
const axleA = {};
const axleB = {};
export function vehiclePose(st, mid, len, d, out = {}) {
  const a = pathPoint(st.path, along(st, mid - len * 0.3), axleA);
  const b = pathPoint(st.path, along(st, mid + len * 0.3), axleB);
  const dx = b.x - a.x;
  const dz = (b.z - a.z) * d;
  const norm = Math.hypot(dx, dz) || 1;
  return setPoint(out, (a.x + b.x) / 2, (a.z + b.z) / 2, dx / norm, dz / norm);
}

const hitPose = {};
function stretchedHit(st, t, s, x, z, half, d) {
  const off = streamOffset(st, t);
  const u = along(st, s);
  for (const v of st.vehicles) {
    const mid = v.x0 + off + v.len / 2;
    const nearest = mid + Math.round((u - mid) / st.L) * st.L;
    const pose = vehiclePose(st, nearest, v.len, d, hitPose);
    const dx = x - pose.x;
    const dz = (z - pose.z) * d;
    if (Math.abs(dx * pose.tz - dz * pose.tx + st.lat) >= LANE_HALF) continue;
    if (Math.abs(dx * pose.tx + dz * pose.tz) < v.len / 2 - VEHICLE_INSET + half) return v;
  }
  return null;
}

export function streamHit(st, t, s, half) {
  const off = streamOffset(st, t);
  const u = along(st, s);
  for (const v of st.vehicles) {
    const start = v.x0 + off + VEHICLE_INSET - half;
    if (mod(u - start, st.L) < v.len - 2 * VEHICLE_INSET + 2 * half) return v;
  }
  return null;
}

// Distance from the walker to the front bumper of the nearest vehicle still heading towards them.
export function streamThreat(st, t, s) {
  const off = streamOffset(st, t);
  const u = along(st, s);
  let best = Infinity;
  for (const v of st.vehicles) {
    const d = mod(u - (v.x0 + off + v.len), st.L);
    if (d < best) best = d;
  }
  return best;
}

// 0..1 warning for an express stream: 1 while its vehicle is between s0 and s1
// (the visible stretch), rising from 0 as it approaches the edge it enters by.
export function expressWarning(st, t, s0, s1, lead = 1.3) {
  if (!st.express) return 0;
  const v = st.vehicles[0];
  const off = streamOffset(st, t);
  const u0 = st.dir > 0 ? s0 : -s1;
  const u1 = st.dir > 0 ? s1 : -s0;
  const pos = v.x0 + off;
  const rear = u1 - mod(u1 - pos, st.L); // the copy at or just before the far edge
  if (rear + v.len >= u0) return 1;
  const wait = (u0 - (rear + v.len)) / st.speed;
  return wait < lead ? 1 - wait / lead : 0;
}

// ---------- layout ----------

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SPOT_AT = { 3: [-0.62, 0, 0.62], 4: [-0.78, -0.26, 0.26, 0.78], 5: [-0.84, -0.42, 0, 0.42, 0.84] };

// The view tells the game how many columns either side of the centre are
// playable in each row. Without one (tools, tests) the field is 13 columns wide.
export function defaultView(rows, half = 6) {
  return { half: new Array(rows).fill(half) };
}

function makeCell(k, style, extra) {
  return { k, style, ...extra };
}

// Turns a city definition into cells, streams and photo spots for a given view.
function buildLayout(game, city, view) {
  const rng = mulberry32(game.seed);
  const R = city.rows.length + 2;
  const last = R - 1;
  const near = Math.max(MIN_HALF, Math.min(...view.half));
  const cells = [];
  const rows = []; // one summary per row, for drawing and for city art
  const streams = [];
  const specs = [{ kind: 'goal' }, ...city.rows, { kind: 'start' }];

  for (let r = 0; r < R; r++) {
    const spec = specs[r];
    const line = new Array(GRID_W);
    let k = 'walk';
    let style = spec.style || 'pave';
    const info = { kind: spec.kind, style: spec.style, row: r };
    if (spec.kind === 'goal') {
      k = 'block';
      style = 'hedge';
    } else if (spec.kind === 'lane') {
      k = 'road';
      style = spec.surface || 'road';
      const st = buildStream(spec, rowPath(r), rng);
      streams.push(st);
      info.lane = st;
      info.streams = [st];
      if (spec.twoWay) {
        // a second stream the other way on the same strip, each keeping to its own side
        st.lat = city.leftHand ? -0.2 : 0.2;
        const back = buildStream({ ...spec, dir: -spec.dir, lat: st.lat }, rowPath(r), rng);
        streams.push(back);
        info.streams.push(back);
        info.twoWay = true;
      }
    } else if (spec.kind === 'water' || spec.kind === 'barrier') {
      k = 'block';
      style = spec.style || spec.kind;
    }
    for (let c = 0; c < GRID_W; c++) line[c] = makeCell(k, style);
    cells.push(line);
    rows.push(info);
  }

  // where a feature sits across the field: `at` is a fraction of the narrowest half-width
  const colAt = (at, width = 1) => CENTER + Math.round(at * (near - (width - 1) / 2) - (width - 1) / 2);
  const features = [];
  for (const f of city.features || []) {
    const width = (near < 6 && f.narrowWidth) || f.width || 1; // some features shrink on a narrow field
    const c0 = colAt(f.at || 0, width);
    // feature rows are given as indices into city.rows, so add one for the far pavement
    const r0 = (f.rows ? f.rows[0] : f.row) + 1;
    const r1 = (f.rows ? f.rows[1] : f.row) + 1;
    const out = { ...f, c0, c1: c0 + width - 1, r0, r1, width };
    features.push(out);
    if (f.type === 'bridge') {
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= out.c1; c++) cells[r][c] = makeCell('walk', 'bridge', { feature: out });
      }
    } else if (f.type === 'island') {
      // a refuge in a barrier: walkable either side of the monument in the middle
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= out.c1; c++) {
          const monument = width >= 3 && c === c0 + ((width - 1) >> 1);
          cells[r][c] = makeCell(monument ? 'block' : 'walk', monument ? 'monument' : 'island', { feature: out });
        }
      }
    } else if (f.type === 'zebra') {
      const group = streams.filter((st) => st.row >= r0 && st.row <= r1);
      out.streams = group;
      for (const st of group) st.zebra = out;
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= out.c1; c++) cells[r][c].zebra = out;
      }
      // waiting at either kerb is enough to make the traffic give way
      for (const r of [r0 - 1, r1 + 1]) {
        for (let c = c0; c <= out.c1; c++) cells[r][c].zebraKerb = out;
      }
    } else if (f.type === 'deck') {
      // a raised bridge along the walker's way, over the lanes of rows r0..r1,
      // with cyclists riding along it in both directions
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= out.c1; c++) cells[r][c] = makeCell('walk', 'deck', { feature: out, deck: out });
      }
      out.streams = [];
      for (let c = c0; c <= out.c1; c++) {
        const dir = c === c0 ? 1 : -1; // keep to the right: the right-hand column rides away from the camera
        const st = buildStream(
          { dir, speed: f.bikes.speed, types: f.bikes.types || { bike: 1 }, gap: f.bikes.gap, surface: 'bike', deck: { a: r0, b: r1 + 1 }, minPeriod: 12 },
          colPath(c),
          rng,
        );
        streams.push(st);
        out.streams.push(st);
      }
      // the cycle path carries on across both pavements
      for (const r of [r0 - 1, r1 + 1]) {
        for (let c = c0; c <= out.c1; c++) {
          if (cells[r] && cells[r][c].k !== 'block') cells[r][c] = makeCell('road', 'bike', { feature: out, ramp: out });
        }
      }
    }
  }

  // photo spots on the far pavement
  const spots = [];
  for (const at of SPOT_AT[city.spots]) spots.push({ col: CENTER + Math.round(at * near), row: 0, taken: false });
  for (const s of spots) cells[s.row][s.col] = makeCell('walk', 'spot', { spot: s });

  if (city.build) city.build({ cells, rows, streams, features, spots, near, last, half: view.half, rng, seed: game.seed, CENTER, makeCell, buildStream, rowPath, colPath, polyPath, mulberry32 });

  // Scale motion after building every stream, keeping seeded vehicle patterns and
  // distances between vehicles (including express vehicles) unchanged.
  const factor = city.trafficSpeed ?? 1;
  for (const stream of streams) {
    stream.speed *= factor;
    if (stream.wave) stream.wave.amp *= factor;
  }
  return { R, last, near, cells, rows, streams, features, spots };
}

// ---------- the game ----------

export const SOUVENIR_COST = 3;

export class Game {
  constructor(city, opts = {}) {
    if (opts.team) city = teamLayout(city);
    this.city = city;
    this.seed = opts.seed ?? city.seed;
    this.demo = !!opts.demo;
    this.rand = mulberry32((this.seed ^ 0x9e3779b9) + ((Math.random() * 1e9) | 0));
    this.t = 0;
    const R = city.rows.length + 2;
    this.view = opts.view || defaultView(R);
    this.half = this.view.half;
    const L = buildLayout(this, city, this.view);
    this.R = L.R;
    this.last = L.last;
    this.near = L.near;
    this.cells = L.cells;
    this.rows = L.rows;
    this.streams = L.streams;
    this.features = L.features;
    this.spots = L.spots;
    this.lives = opts.lives ?? 3;
    this.maxLives = 3;
    this.score = opts.score ?? 0;
    this.timeLeft = city.time;
    this.items = [];
    this.events = [];
    this.done = null;
    this.coins = 0;
    this.crossing = 0;
    this.deaths = 0;
    this.heartGiven = false;
    this.buffer = null;
    this.minRow = this.last;
    this.player = {
      col: CENTER, row: this.last, fc: CENTER, fr: this.last,
      hop: 0, face: 'up', state: 'idle', stateT: 0, cause: null, knock: 0,
    };
    this.team = opts.team ? new Team(this, opts.team) : null;
    if (opts.carry) this.carryOver(opts.carry);
    if (opts.carry?.items) this.carryItems(opts.carry.items);
    else if (!this.demo) this.spawnItems();
  }

  // Progress to keep when the field is rebuilt for a new screen shape.
  snapshot() {
    return {
      taken: this.spots.map((s) => s.taken), lives: this.lives, score: this.score,
      coins: this.coins, crossing: this.crossing, deaths: this.deaths, heartGiven: this.heartGiven, t: this.t,
      delays: this.streams.map((st) => st.delay), items: this.items.map((it) => ({ ...it })),
    };
  }

  carryOver(c) {
    this.spots.forEach((s, i) => (s.taken = !!c.taken[i]));
    this.lives = c.lives;
    this.score = c.score;
    this.coins = c.coins;
    this.crossing = c.crossing;
    this.deaths = c.deaths;
    this.heartGiven = c.heartGiven;
    this.t = c.t;
    // Zebra waits shift each stream's clock; keep them so traffic does not jump.
    // The streams are rebuilt from the same seed, so they line up one to one.
    if (c.delays && c.delays.length === this.streams.length) this.streams.forEach((st, i) => (st.delay = c.delays[i]));
  }

  // Pick-ups still on the road when the field is rebuilt stay where they are.
  // Any that now fall outside the field are placed again elsewhere.
  carryItems(items) {
    const kept = items.filter((it) => {
      const cell = this.inView(it.col, it.row) && this.cells[it.row][it.col];
      return cell && cell.k === 'road' && !cell.zebra && !cell.deck && !cell.ramp;
    });
    const lost = items.filter((it) => !kept.includes(it)).map((it) => it.kind);
    this.items = kept;
    if (!lost.length) return;
    const places = this.itemPlaces().filter(([c, r]) => !kept.some((it) => it.col === c && it.row === r));
    for (const kind of lost) this.placeItem(places, kind);
  }

  emit(type, data = {}) {
    this.events.push({ type, ...data });
  }

  inView(col, row) {
    return row >= 0 && row < this.R && Math.abs(col - CENTER) <= this.half[row];
  }

  cellAt(col, row) {
    return row >= 0 && row < this.R && col >= 0 && col < GRID_W ? this.cells[row][col] : null;
  }

  // Is this cell up on a raised deck?
  onDeck(col, row) {
    const c = this.cellAt(col, row);
    return !!(c && c.deck);
  }

  // Can the walker step from one cell to a neighbour?
  canMove(fc, fr, tc, tr) {
    if (!this.inView(tc, tr)) return false;
    const to = this.cells[tr][tc];
    if (to.k === 'block') return false;
    if (to.spot && (to.spot.taken || this.team?.leg === 1)) return false;
    const from = this.cells[fr][fc];
    // a raised deck can only be joined or left at its ends
    if (to.deck !== from.deck) return tc === fc;
    return true;
  }

  // Would a walker centred on (x, z) be hit at time t? `deck` says whether they are up on a deck.
  hazard(t, x, z, deck, half = PLAYER_HALF) {
    for (const st of this.streams) {
      if (st.path.kind === 'row' && Math.abs(z - st.path.z) >= LANE_HALF) continue;
      const p = pathProject(st.path, x, z);
      if (p.d >= LANE_HALF) continue;
      if (st.deck) {
        const up = p.s >= st.deck.a && p.s <= st.deck.b;
        if (up !== !!deck) continue;
      } else if (deck) {
        continue;
      }
      const v = this.view.d > 1 && st.path.kind !== 'row'
        ? stretchedHit(st, t, p.s, x, z, half, this.view.d)
        : streamHit(st, t, p.s, half);
      if (v) return { stream: st, vehicle: v };
    }
    return null;
  }

  // Cells a pick-up may sit on: an ordinary road inside the narrowest part of the field.
  itemPlaces() {
    const places = [];
    for (let r = 1; r < this.last; r++) {
      const info = this.rows[r];
      if (info.lane && info.lane.express) continue;
      const span = Math.max(1, Math.min(this.near, this.half[r]) - 1);
      for (let c = CENTER - span; c <= CENTER + span; c++) {
        const cell = this.cells[r][c];
        if (cell.k === 'road' && !cell.zebra && !cell.deck && !cell.ramp) places.push([c, r]);
      }
    }
    return places;
  }

  placeItem(places, kind) {
    if (!places.length) return;
    const i = (this.rand() * places.length) | 0;
    const [col, row] = places.splice(i, 1)[0];
    this.items.push({ kind, col, row, born: this.t });
  }

  spawnItems() {
    this.items = [];
    const places = this.itemPlaces();
    for (let i = 0; i < 3; i++) this.placeItem(places, 'souvenir');
    if (!this.team && !this.heartGiven && this.lives < this.maxLives && this.crossing > 0) {
      this.heartGiven = true;
      this.placeItem(places, 'heart');
    }
  }

  // Visual centre of the player in cells, mid-hop included.
  playerPos() {
    const p = this.player;
    const k = p.hop > 0 ? 1 - p.hop / HOP_TIME : 1;
    return { x: p.fc + (p.col - p.fc) * k + 0.5, y: p.fr + (p.row - p.fr) * k + 0.5, k };
  }

  input(dir) {
    const p = this.player;
    if (this.team?.ready || this.done || (p.state !== 'idle' && p.state !== 'hop')) return;
    if (p.hop > 0) {
      this.buffer = dir;
      return;
    }
    this.tryMove(dir);
  }

  tryMove(dir) {
    const p = this.player;
    const [dc, dr] = DIRS[dir];
    const nc = p.col + dc;
    const nr = p.row + dr;
    p.face = dir;
    if (!this.canMove(p.col, p.row, nc, nr)) {
      this.emit('bump');
      return;
    }
    // Stepping off a road with a bumper right behind you earns a bonus.
    if (dr !== 0) {
      const row = this.rows[p.row];
      if (row.kind === 'lane' && !this.cells[p.row][p.col].deck) {
        let gap = Infinity;
        for (const st of row.streams) gap = Math.min(gap, streamThreat(st, this.t, p.col + 0.5));
        if (gap < 0.8) {
          this.score += 50;
          this.emit('close', { col: p.col, row: p.row });
        }
      }
    }
    p.fc = p.col;
    p.fr = p.row;
    p.col = nc;
    p.row = nr;
    p.hop = HOP_TIME;
    p.state = 'hop';
    this.emit('hop');
    if (nr < this.minRow) {
      this.minRow = nr;
      this.score += 10;
    }
  }

  land() {
    const p = this.player;
    p.state = 'idle';
    const cell = this.cells[p.row][p.col];
    if (cell.spot) {
      cell.spot.taken = !this.team;
      const bonus = 200 + Math.ceil(this.timeLeft) * 5;
      this.score += bonus;
      p.state = 'photo';
      p.stateT = 1.0;
      this.buffer = null;
      this.emit('photo', { col: p.col, row: p.row, bonus, last: this.team ? this.team.turn === 3 : this.spots.every((s) => s.taken) });
      return;
    }
    const idx = this.items.findIndex((it) => it.col === p.col && it.row === p.row);
    if (idx >= 0 && !cell.deck) {
      const it = this.items[idx];
      this.items.splice(idx, 1);
      if (it.kind === 'heart') {
        this.lives = Math.min(this.maxLives, this.lives + 1);
        this.emit('heart', { col: it.col, row: it.row });
      } else {
        this.score += 100;
        this.coins += 1;
        this.emit('souvenir', { coins: this.coins, col: it.col, row: it.row });
      }
    }
    if (this.team?.leg === 1 && this.team.atStop(p)) {
      this.team.pass(this);
      return;
    }
    if (this.buffer) {
      const dir = this.buffer;
      this.buffer = null;
      this.tryMove(dir);
    }
  }

  die(cause, stream) {
    const p = this.player;
    const pos = this.playerPos();
    p.state = 'dead';
    p.stateT = 1.15;
    p.cause = cause;
    // which way the vehicle was heading across the screen
    p.knock = stream && stream.path.kind !== 'col' ? stream.dir : 0;
    p.deadX = pos.x;
    p.deadY = pos.y;
    p.deadDeck = this.onDeck(p.col, p.row);
    p.hop = 0;
    this.buffer = null;
    this.lives -= 1;
    this.deaths += 1;
    this.emit('die', { cause, x: pos.x, y: pos.y, dir: p.knock });
  }

  respawn(newCrossing) {
    const p = this.player;
    p.col = p.fc = CENTER;
    p.row = p.fr = this.last;
    p.hop = 0;
    p.face = 'up';
    p.state = 'idle';
    this.timeLeft = this.city.time;
    this.minRow = this.last;
    if (newCrossing) {
      this.crossing += 1;
      this.spawnItems();
    }
    this.emit('spawn');
  }

  // Traffic at a zebra crossing gives way: once the walker is at the kerb or on
  // the stripes, each lane rolls on until a gap sits over the crossing, then waits.
  updateZebras(dt) {
    const p = this.player;
    const here = this.cells[p.row][p.col];
    const want = p.state === 'idle' || p.state === 'hop' ? here.zebra || here.zebraKerb : null;
    for (const f of this.features) {
      if (f.type !== 'zebra') continue;
      for (const st of f.streams) {
        if (want !== f) continue;
        let clear = true;
        for (let c = f.c0; c <= f.c1 && clear; c++) {
          if (streamHit(st, this.t, c + 0.5, 0.75)) clear = false;
        }
        if (clear) st.delay += dt;
      }
    }
  }

  update(dt) {
    if (this.team?.ready) return;
    this.t += dt;
    if (this.demo || this.done) return;
    this.updateZebras(dt);
    const p = this.player;
    if (p.state === 'dead') {
      p.stateT -= dt;
      if (p.stateT <= 0) {
        if (this.lives <= 0) {
          this.done = 'over';
          this.emit('over');
        } else {
          this.respawn(false);
        }
      }
      return;
    }
    if (p.state === 'photo') {
      p.stateT -= dt;
      if (p.stateT <= 0) {
        if (this.team?.turn === 2) {
          this.team.pass(this);
        } else if (this.team || this.spots.every((s) => s.taken)) {
          this.clearBonus = 500 + (this.lives + (this.team?.waiting.lives ?? 0)) * 200;
          this.score += this.clearBonus;
          this.done = 'clear';
          this.emit('clear');
        } else {
          this.respawn(true);
        }
      }
      return;
    }
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.die('time', null);
      return;
    }
    if (p.hop > 0) {
      p.hop = Math.max(0, p.hop - dt);
      if (p.hop === 0) this.land();
      if (this.team?.ready || (p.state !== 'idle' && p.state !== 'hop')) return;
    }
    const pos = this.playerPos();
    // up on a deck for the whole hop if either end of it is on the deck
    const deck = this.onDeck(p.col, p.row) || this.onDeck(p.fc, p.fr);
    const hit = this.hazard(this.t, pos.x, pos.y, deck);
    if (hit) this.die('hit', hit.stream);
  }
}
