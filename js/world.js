// Game rules and simulation. No DOM access here, so the same code runs in the
// browser and in the Node level verifier (tools/verify.mjs).

export const COLS = 13;
export const ROWS = 12;
export const START_ROW = ROWS - 1;
export const START_COL = 6;
export const HOP_TIME = 0.11;
export const PLAYER_HALF = 0.27;
const VEHICLE_INSET = 0.07;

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

// A lane is a fixed pattern of vehicles that loops forever. Every vehicle in a
// lane shares one offset function of time, so vehicles never bunch up and the
// whole road is a deterministic function of the clock.
export function buildLane(spec, row, rng) {
  const lane = {
    row,
    dir: spec.dir,
    speed: spec.speed,
    surface: spec.surface || 'road',
    express: !!spec.express,
    wave: null,
    vehicles: [],
    L: 0,
    M: 0,
    phase0: 0,
  };
  if (spec.wave) {
    const P = spec.wave.period;
    lane.wave = {
      amp: (spec.wave.depth * spec.speed * P) / (2 * Math.PI),
      period: P,
      phase: rng() * P,
    };
  }
  if (spec.express) {
    const len = VTYPES.express.len;
    lane.vehicles.push({ type: 'express', len, x0: 0, variant: rng() });
    lane.M = len;
    lane.L = Math.max(spec.speed * spec.express.every, COLS + len + 1);
  } else {
    let maxLen = 0;
    for (const name of Object.keys(spec.types)) maxLen = Math.max(maxLen, VTYPES[name].len);
    const minL = COLS + maxLen + 1;
    let x = 0;
    while (x < minL) {
      const type = pickWeighted(spec.types, rng);
      const len = VTYPES[type].len;
      const gap = spec.gap[0] + rng() * (spec.gap[1] - spec.gap[0]);
      lane.vehicles.push({ type, len, x0: x, variant: rng() });
      x += len + gap;
    }
    lane.M = maxLen;
    lane.L = x;
  }
  lane.phase0 = rng() * lane.L;
  return lane;
}

export function laneOffset(lane, t) {
  let off = lane.phase0 + lane.speed * t;
  if (lane.wave) off += lane.wave.amp * Math.sin((2 * Math.PI * (t + lane.wave.phase)) / lane.wave.period);
  return off;
}

// Left edge of a vehicle in cells at time t.
export function vehicleX(lane, v, off) {
  const x = mod(v.x0 + off, lane.L) - lane.M;
  return lane.dir > 0 ? x : COLS - x - v.len;
}

export function laneHit(lane, t, px, half) {
  const off = laneOffset(lane, t);
  for (const v of lane.vehicles) {
    const x = vehicleX(lane, v, off);
    if (px + half > x + VEHICLE_INSET && px - half < x + v.len - VEHICLE_INSET) return v;
  }
  return null;
}

// Distance in cells from the player to the front bumper of the nearest vehicle
// that is still heading towards them in this lane.
export function laneThreat(lane, t, px) {
  const off = laneOffset(lane, t);
  let best = Infinity;
  for (const v of lane.vehicles) {
    const x = vehicleX(lane, v, off);
    const d = lane.dir > 0 ? px - (x + v.len) : x - px;
    if (d >= 0 && d < best) best = d;
  }
  return best;
}

// 0..1 warning strength for an express lane: rises as the vehicle nears the
// edge of the screen it will enter from, and stays at 1 while it is on screen.
export function expressWarning(lane, t, lead = 1.3) {
  if (!lane.express) return 0;
  const v = lane.vehicles[0];
  const raw = mod(v.x0 + laneOffset(lane, t), lane.L) - lane.M;
  if (raw < COLS) return 1; // on screen
  const untilEntry = (lane.L - lane.M - raw) / lane.speed;
  return untilEntry < lead ? 1 - untilEntry / lead : 0;
}

const SPOT_COLS = { 3: [2, 6, 10], 4: [1, 4, 8, 11], 5: [0, 3, 6, 9, 12] };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export class Game {
  constructor(city, opts = {}) {
    this.city = city;
    this.seed = opts.seed ?? city.seed;
    this.demo = !!opts.demo;
    const rng = mulberry32(this.seed);
    this.rand = mulberry32((this.seed ^ 0x9e3779b9) + ((Math.random() * 1e9) | 0));
    this.t = 0;
    this.rows = new Array(ROWS).fill(null);
    this.lanes = [];
    this.rows[0] = { kind: 'goal' };
    this.rows[START_ROW] = { kind: 'start' };
    city.rows.forEach((spec, i) => {
      const row = i + 1;
      if (spec.kind === 'lane') {
        const lane = buildLane(spec, row, rng);
        this.rows[row] = { kind: 'lane', lane };
        this.lanes.push(lane);
      } else {
        this.rows[row] = { kind: 'safe', style: spec.style || 'pave' };
      }
    });
    this.spots = SPOT_COLS[city.spots].map((col) => ({ col, taken: false }));
    this.lives = opts.lives ?? 3;
    this.maxLives = 3;
    this.score = opts.score ?? 0;
    this.timeLeft = city.time;
    this.items = [];
    this.events = [];
    this.done = null;
    this.crossing = 0;
    this.deaths = 0;
    this.player = {
      col: START_COL, row: START_ROW, fc: START_COL, fr: START_ROW,
      hop: 0, face: 'up', state: 'idle', stateT: 0, cause: null, knock: 0,
    };
    this.buffer = null;
    this.minRow = START_ROW;
    this.heartGiven = false;
    if (!this.demo) this.spawnItems();
  }

  emit(type, data = {}) {
    this.events.push({ type, ...data });
  }

  laneAt(row) {
    const r = this.rows[row];
    return r && r.kind === 'lane' ? r.lane : null;
  }

  spawnItems() {
    this.items = [];
    const laneRows = this.lanes.filter((l) => !l.express).map((l) => l.row);
    const used = new Set();
    const place = (kind) => {
      for (let tries = 0; tries < 20; tries++) {
        const row = laneRows[(this.rand() * laneRows.length) | 0];
        const col = 1 + ((this.rand() * (COLS - 2)) | 0);
        const key = row * 100 + col;
        if (used.has(key)) continue;
        used.add(key);
        this.items.push({ kind, col, row, born: this.t });
        return;
      }
    };
    for (let i = 0; i < 3; i++) place('souvenir');
    if (!this.heartGiven && this.lives < this.maxLives && this.crossing > 0) {
      this.heartGiven = true;
      place('heart');
    }
  }

  // Visual centre of the player in cells (x) and rows (y), mid-hop included.
  playerPos() {
    const p = this.player;
    const k = p.hop > 0 ? 1 - p.hop / HOP_TIME : 1;
    return {
      x: p.fc + (p.col - p.fc) * k + 0.5,
      y: p.fr + (p.row - p.fr) * k + 0.5,
      k,
    };
  }

  input(dir) {
    const p = this.player;
    if (this.done || (p.state !== 'idle' && p.state !== 'hop')) return;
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
    if (nc < 0 || nc >= COLS || nr >= ROWS || nr < 0) {
      this.emit('bump');
      return;
    }
    if (nr === 0 && !this.spots.some((s) => s.col === nc && !s.taken)) {
      this.emit('bump');
      return;
    }
    // Stepping out of a lane with a bumper right behind you earns a bonus.
    const leaving = this.laneAt(p.row);
    if (leaving && dr !== 0) {
      const gap = laneThreat(leaving, this.t, p.col + 0.5);
      if (gap < 0.8) {
        this.score += 50;
        this.emit('close', { col: p.col, row: p.row });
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
    if (p.row === 0) {
      const spot = this.spots.find((s) => s.col === p.col);
      spot.taken = true;
      const bonus = 200 + Math.ceil(this.timeLeft) * 5;
      this.score += bonus;
      p.state = 'photo';
      p.stateT = 1.0;
      this.buffer = null;
      this.emit('photo', { col: p.col, bonus, last: this.spots.every((s) => s.taken) });
      return;
    }
    const idx = this.items.findIndex((it) => it.col === p.col && it.row === p.row);
    if (idx >= 0) {
      const it = this.items[idx];
      this.items.splice(idx, 1);
      if (it.kind === 'heart') {
        this.lives = Math.min(this.maxLives, this.lives + 1);
        this.emit('heart', { col: it.col, row: it.row });
      } else {
        this.score += 100;
        this.emit('souvenir', { col: it.col, row: it.row });
      }
    }
    if (this.buffer) {
      const dir = this.buffer;
      this.buffer = null;
      this.tryMove(dir);
    }
  }

  die(cause, lane) {
    const p = this.player;
    const pos = this.playerPos();
    p.state = 'dead';
    p.stateT = 1.15;
    p.cause = cause;
    p.knock = lane ? lane.dir : 0;
    p.deadX = pos.x;
    p.deadY = pos.y;
    p.hop = 0;
    this.buffer = null;
    this.lives -= 1;
    this.deaths += 1;
    this.emit('die', { cause, x: pos.x, y: pos.y, dir: p.knock });
  }

  respawn(newCrossing) {
    const p = this.player;
    p.col = p.fc = START_COL;
    p.row = p.fr = START_ROW;
    p.hop = 0;
    p.face = 'up';
    p.state = 'idle';
    this.timeLeft = this.city.time;
    this.minRow = START_ROW;
    if (newCrossing) {
      this.crossing += 1;
      this.spawnItems();
    }
    this.emit('spawn');
  }

  update(dt) {
    this.t += dt;
    if (this.demo || this.done) return;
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
        if (this.spots.every((s) => s.taken)) {
          this.clearBonus = 500 + this.lives * 200;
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
      if (p.state !== 'idle' && p.state !== 'hop') return;
    }
    const lane = this.laneAt(p.row);
    if (lane) {
      const pos = this.playerPos();
      if (laneHit(lane, this.t, pos.x, PLAYER_HALF)) this.die('hit', lane);
    }
  }
}
