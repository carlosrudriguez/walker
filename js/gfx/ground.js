// Builds the ground of the playing field from the game's cells: asphalt,
// pavements, kerbs, lane markings, water, plain bridges, hedges, crossings.
//
// These are deliberately plain versions of every feature. A city's art module
// may replace any named feature (a bridge, a roundabout island) with its own
// model: see documentation/art-guide.md.

import { THREE, Bake, G, canvasTex, mulberry } from './kit.js';
import { GRID_W, CENTER } from '../world.js';

export const PAVE_H = 0.12; // pavements sit this far above the asphalt
export const WATER_H = -0.28; // water surface
export const DECK_H = 1.12; // a raised bridge over traffic
export const FAR_Z = -7.5; // where the painted sky wall stands
export const X_SHIFT = 6 - CENTER; // game x (in cells) + X_SHIFT = scene x; the centre column spans x 6..7

// Game cell coordinates to scene coordinates. `d` is the depth of one row in
// scene units: 1 on wide screens, more on tall ones so the field fills them.
export const sceneX = (x) => x + X_SHIFT;
export const sceneZ = (z, d) => z * d;

// Surface material and height for each kind of cell.
function surfaceOf(cell) {
  const s = cell.style;
  if (cell.k === 'road') return { mat: s === 'bike' ? 'bike' : s === 'bus' ? 'bus' : s === 'cobble' ? 'cobble' : 'road', y: 0 };
  if (s === 'river' || s === 'dock') return { mat: 'water', y: WATER_H };
  if (s === 'grass') return { mat: 'grass', y: PAVE_H };
  if (s === 'rambla') return { mat: 'rambla', y: PAVE_H };
  if (s === 'alley') return { mat: 'alley', y: 0.03 };
  if (s === 'piazza' || s === 'fountain') return { mat: 'piazza', y: 0.06 };
  if (s === 'palazzo') return { mat: 'alley', y: 0.03 };
  if (s === 'hedge' || s === 'plaza') return { mat: 'plaza', y: PAVE_H };
  if (s === 'spot') return cell.feature ? { mat: 'piazza', y: 0.06 } : { mat: 'plaza', y: PAVE_H };
  if (s === 'bridge') return { mat: 'bridge', y: PAVE_H };
  return { mat: 'pave', y: PAVE_H };
}

// Height of the surface the walker stands on in a cell.
export function cellTop(game, col, row) {
  const c = game.cellAt(col, row);
  if (!c) return PAVE_H;
  if (c.deck) return DECK_H;
  if (c.ramp) return (PAVE_H + DECK_H) / 2;
  return surfaceOf(c).y;
}

// Height of a raised deck's surface at game z: level over the road, sloping
// down to the pavement across the row at either end.
export function deckY(f, z) {
  if (z < f.r0) return PAVE_H + (DECK_H - PAVE_H) * Math.max(0, z - (f.r0 - 1));
  if (z > f.r1 + 1) return PAVE_H + (DECK_H - PAVE_H) * Math.max(0, f.r1 + 2 - z);
  return DECK_H;
}

// Kept for older art modules: height of a whole row.
export function rowHeight(game, row) {
  const r = game.rows[row];
  return r && r.kind === 'lane' ? 0 : PAVE_H;
}

// ---------- geometry helpers ----------

function quad(x0, x1, z0, z1, y, uv = 0.5) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0]), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([x0 * uv, z0 * uv, x0 * uv, z1 * uv, x1 * uv, z1 * uv, x0 * uv, z0 * uv, x1 * uv, z1 * uv, x1 * uv, z0 * uv]), 2));
  return g;
}

function mergeQuads(list) {
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const size = name === 'uv' ? 2 : 3;
    const out = new Float32Array(list.length * 6 * size);
    list.forEach((q, i) => out.set(q.attributes[name].array, i * 6 * size));
    g.setAttribute(name, new THREE.BufferAttribute(out, size));
  }
  return g;
}

function shade(hex, k) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
}

// ---------- textures ----------

function asphaltTex(color) {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    const rng = mulberry(5);
    for (let i = 0; i < 2600; i++) {
      const v = rng();
      c.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.02 + rng() * 0.05})` : `rgba(0,0,0,${0.04 + rng() * 0.1})`;
      c.fillRect(rng() * w, rng() * h, 1 + rng() * 2, 1 + rng() * 2);
    }
    for (let i = 0; i < 5; i++) {
      c.fillStyle = `rgba(0,0,0,${0.03 + rng() * 0.04})`;
      c.fillRect(rng() * w, rng() * h, 30 + rng() * 60, 14 + rng() * 26);
    }
    c.strokeStyle = 'rgba(0,0,0,0.12)';
    c.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      let x = rng() * w;
      let y = rng() * h;
      c.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (rng() - 0.5) * 50;
        y += (rng() - 0.5) * 50;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  }, { repeat: [1, 1] });
}

function paveTex(color, line, n = 4) {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    const rng = mulberry(9);
    const s = w / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const off = j % 2 ? s / 2 : 0;
        const v = (rng() - 0.5) * 0.08;
        c.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
        c.fillRect(i * s + off, j * s, s, s);
        if (off) c.fillRect(i * s + off - w, j * s, s, s);
      }
    }
    c.strokeStyle = line;
    c.lineWidth = 2;
    for (let j = 0; j <= n; j++) {
      c.beginPath();
      c.moveTo(0, j * s);
      c.lineTo(w, j * s);
      c.stroke();
      const off = j % 2 ? s / 2 : 0;
      for (let i = 0; i <= n; i++) {
        c.beginPath();
        c.moveTo(i * s + off, j * s);
        c.lineTo(i * s + off, (j + 1) * s);
        c.stroke();
      }
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = `rgba(0,0,0,${rng() * 0.05})`;
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, { repeat: [1, 1] });
}

function grassTex(color) {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    const rng = mulberry(13);
    for (let i = 0; i < 1800; i++) {
      const v = rng();
      c.strokeStyle = v > 0.5 ? `rgba(255,255,200,${0.05 + rng() * 0.1})` : `rgba(0,50,0,${0.06 + rng() * 0.14})`;
      c.lineWidth = 1.5;
      const x = rng() * w;
      const y = rng() * h;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (rng() - 0.5) * 4, y - 3 - rng() * 5);
      c.stroke();
    }
  }, { repeat: [1, 1] });
}

function waterTex(color) {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    const rng = mulberry(21);
    c.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = rng() > 0.5 ? `rgba(255,255,255,${0.05 + rng() * 0.12})` : `rgba(0,20,50,${0.05 + rng() * 0.1})`;
      c.lineWidth = 1.5 + rng() * 1.5;
      const x = rng() * w;
      const y = rng() * h;
      const l = 10 + rng() * 26;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + l / 2, y - 3, x + l, y);
      c.stroke();
    }
  }, { repeat: [1, 1] });
}

function decalTex(kind) {
  return canvasTex(256, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = 'rgba(255,255,255,0.9)';
    if (kind === 'bus') {
      c.font = '900 92px system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('BUS', w / 2, h / 2 + 6);
      return;
    }
    c.lineWidth = 9;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.arc(74, 84, 28, 0, Math.PI * 2);
    c.moveTo(210, 84);
    c.arc(182, 84, 28, 0, Math.PI * 2);
    c.moveTo(74, 84);
    c.lineTo(108, 36);
    c.lineTo(160, 36);
    c.lineTo(182, 84);
    c.moveTo(108, 36);
    c.lineTo(128, 84);
    c.lineTo(74, 84);
    c.moveTo(152, 22);
    c.lineTo(170, 22);
    c.stroke();
  });
}

function arrowGeo(x, z, dir, y) {
  const s = new THREE.Shape();
  const pts = [[-0.32, -0.045], [0.08, -0.045], [0.08, -0.14], [0.34, 0], [0.08, 0.14], [0.08, 0.045], [-0.32, 0.045]];
  pts.forEach(([px, pz], i) => (i ? s.lineTo(px * dir, pz) : s.moveTo(px * dir, pz)));
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  g.translate(x, y, z);
  return g;
}

// ---------- the ground ----------

// `skip` is a set of feature ids whose plain version should not be drawn,
// because the city's art supplies its own. `plain` can switch off the plain
// version of a whole kind of thing: { hedge: false, planter: false,
// palazzo: false, fountain: false, monument: false }.
export function buildGround(game, env, view, skip = new Set(), plain = {}) {
  const city = game.city;
  const th = city.theme;
  const d = view.d || 1;
  const group = new THREE.Group();
  const wet = env.wet || 0;
  const surfaces = {};
  const add = (mat, q) => (surfaces[mat] || (surfaces[mat] = [])).push(q);
  const b = new Bake();
  const decals = { bike: [], bus: [] };
  const kerb = '#e9e3d6';
  const kerbSide = '#bdb6a6';
  const line = '#f2f0e8';
  const yLine = 0.006;
  const R = game.R;
  const X0 = sceneX(0);
  const X1 = sceneX(GRID_W);
  const drawn = (cell) => !(cell.feature && skip.has(cell.feature.id));

  for (let r = 0; r < R; r++) {
    const z0 = r * d;
    const z1 = (r + 1) * d;
    const row = game.cells[r];
    // surfaces, merged along runs of the same kind
    let start = 0;
    for (let c = 1; c <= GRID_W; c++) {
      const a = surfaceOf(row[start]);
      const same = c < GRID_W && surfaceOf(row[c]).mat === a.mat && surfaceOf(row[c]).y === a.y && !!row[c].deck === !!row[start].deck;
      if (same) continue;
      // the outermost runs carry on well past the grid, so the ground never ends on screen
      const x0 = start === 0 ? X0 - 40 : sceneX(start);
      const x1 = c === GRID_W ? X1 + 40 : sceneX(c);
      const cell = row[start];
      if (cell.deck) {
        // the road runs on underneath a raised deck
        const info = game.rows[r];
        add(info.lane && info.lane.surface === 'bike' ? 'bike' : info.lane && info.lane.surface === 'bus' ? 'bus' : 'road', quad(x0, x1, z0, z1, 0));
      } else if (r === R - 1 && a.mat !== 'bike') {
        add(a.mat, quad(x0, x1, z0, z1 + 60, a.y)); // the near pavement runs off the bottom of the screen
      } else {
        add(a.mat, quad(x0, x1, z0, z1, a.y));
      }
      start = c;
    }
    // kerb faces and kerb stones where a row meets a lower one
    for (const [nr, zEdge, dz] of [[r - 1, z0, 1], [r + 1, z1, -1]]) {
      if (nr < 0 || nr >= R) continue;
      let s0 = 0;
      const key = (c) => {
        const here = surfaceOf(row[c]);
        const there = surfaceOf(game.cells[nr][c]);
        return here.y > there.y + 0.01 && !row[c].deck ? `${here.y}|${there.y}|${here.mat}` : '';
      };
      for (let c = 1; c <= GRID_W; c++) {
        if (c < GRID_W && key(c) === key(s0)) continue;
        const k = key(s0);
        if (k) {
          const [hy, ty, mat] = k.split('|');
          const top = +hy;
          const bot = +ty;
          const x0 = s0 === 0 ? X0 - 40 : sceneX(s0);
          const x1 = c === GRID_W ? X1 + 40 : sceneX(c);
          b.add(G.box(x1 - x0, top - bot, 0.02), bot < 0 ? '#9a958a' : kerbSide, { at: [(x0 + x1) / 2, (top + bot) / 2, zEdge + dz * 0.01] });
          if (mat !== 'grass') b.add(quad(x0, x1, dz > 0 ? zEdge : zEdge - 0.09, dz > 0 ? zEdge + 0.09 : zEdge, top + 0.001), kerb);
        }
        s0 = c;
      }
    }
    // kerb faces between neighbouring cells of different height in the same row (bridges, islands)
    for (let c = 1; c < GRID_W; c++) {
      const a = surfaceOf(row[c - 1]);
      const e = surfaceOf(row[c]);
      if (Math.abs(a.y - e.y) < 0.01) continue;
      const top = Math.max(a.y, e.y);
      const bot = Math.min(a.y, e.y);
      b.add(G.box(0.02, top - bot, d), bot < 0 ? '#9a958a' : kerbSide, { at: [sceneX(c), (top + bot) / 2, (z0 + z1) / 2] });
    }

    const info = game.rows[r];
    if (info.kind === 'lane') {
      const lane = info.lane;
      const above = r > 0 ? game.rows[r - 1] : null;
      if (above && above.kind === 'lane') {
        if (above.lane.dir === lane.dir && !above.twoWay && !info.twoWay) {
          for (let x = X0 - 40; x < X1 + 40; x += 0.74) b.add(quad(x, x + 0.4, z0 - 0.025, z0 + 0.025, yLine), line);
        } else {
          b.add(quad(X0 - 40, X1 + 40, z0 - 0.065, z0 - 0.025, yLine), '#e8c94f');
          b.add(quad(X0 - 40, X1 + 40, z0 + 0.025, z0 + 0.065, yLine), '#e8c94f');
        }
      }
      const zc = (z0 + z1) / 2;
      if (info.twoWay) {
        for (let x = X0 - 40; x < X1 + 40; x += 0.5) b.add(quad(x, x + 0.25, zc - 0.02, zc + 0.02, yLine), line);
      }
      if (lane.surface === 'bike' || lane.surface === 'bus') {
        for (let x = 6.5 - 40; x < 6.5 + 41; x += 5) decals[lane.surface].push(quad(x - 0.42, x + 0.42, zc - 0.21 + (info.twoWay ? 0.22 : 0), zc + 0.21 + (info.twoWay ? 0.22 : 0), yLine + 0.002));
      } else if (lane.express) {
        for (let x = X0 - 40; x < X1 + 40; x += 1) {
          b.add(quad(x, x + 0.5, z0 + 0.05, z0 + 0.13, yLine), '#f2c230');
          b.add(quad(x + 0.5, x + 1, z1 - 0.13, z1 - 0.05, yLine), '#f2c230');
        }
      } else {
        for (let x = 6.5 - 39; x < 6.5 + 40; x += 6) b.add(arrowGeo(x, zc, lane.dir, yLine), '#c9c7c0');
      }
    }

    // things standing on the ground in this row
    let run = null;
    const flush = (c) => {
      if (!run) return;
      if (plain[run.style] === false) {
        run = null;
        return;
      }
      const x0 = sceneX(run.c);
      const x1 = sceneX(c);
      const w = x1 - x0 - 0.16;
      const cx = (x0 + x1) / 2;
      const zc = (z0 + z1) / 2;
      if (run.style === 'hedge') {
        const rng = mulberry(city.seed + run.c);
        b.add(G.rbox(w, 0.46, Math.min(0.62, d * 0.62), 0.16, { base: true }), '#2f6a36', { at: [cx, PAVE_H, zc], to: '#5fa850' });
        for (let i = 0; i < w * 5; i++) {
          const fc = rng() > 0.6 ? city.stamp : rng() > 0.5 ? '#fff6c8' : '#ffffff';
          b.add(G.ico(0.035, 0), fc, { at: [cx - w / 2 + 0.15 + rng() * (w - 0.3), PAVE_H + 0.44 + rng() * 0.03, zc - 0.24 + rng() * 0.48], mat: 'flat' });
        }
      } else if (run.style === 'palazzo') {
        // a low block of houses: plain walls under a tiled roof
        const rng = mulberry(city.seed + run.c * 7 + r * 131);
        const hgt = 0.3 + rng() * 0.12;
        const wall = ['#e6b98a', '#edc9a0', '#d99f78', '#f0d5a8'][(rng() * 4) | 0];
        b.add(G.box(x1 - x0 - 0.04, hgt, d - 0.04, { base: true }), wall, { at: [cx, 0.03, zc], to: shade(wall, 1.08) });
        b.add(G.box(x1 - x0 - 0.12, 0.05, d - 0.12, { base: true }), '#b5603f', { at: [cx, 0.03 + hgt, zc], to: '#c9734d' });
      } else if (run.style === 'planter') {
        b.add(G.rbox(w, 0.2, d * 0.5, 0.06, { base: true }), '#b9b1a1', { at: [cx, PAVE_H, zc] });
        b.add(G.rbox(w - 0.1, 0.22, d * 0.36, 0.1, { base: true }), '#2f6a36', { at: [cx, PAVE_H + 0.18, zc], to: '#5fa850' });
      }
      run = null;
    };
    for (let c = 0; c <= GRID_W; c++) {
      const cell = c < GRID_W ? row[c] : null;
      const style = cell && (cell.style === 'hedge' || cell.style === 'planter' || cell.style === 'palazzo') ? cell.style : null;
      // hedges and blocks are cut into lengths so that they look built, not extruded
      if (run && (style !== run.style || c - run.c >= (style === 'palazzo' ? 3 : 6))) flush(c);
      if (style && !run) run = { c, style };
    }
    flush(GRID_W);

    for (let c = 0; c < GRID_W; c++) {
      const cell = row[c];
      if (cell.style === 'fountain' && drawn(cell) && plain.fountain !== false) {
        const fx = sceneX(c) + 0.5;
        const fz = (z0 + z1) / 2;
        b.add(G.cyl(0.4, 0.42, 0.14, 16, { base: true }), '#e2d6bc', { at: [fx, 0.06, fz] });
        b.add(G.cyl(0.33, 0.33, 0.02, 16, { base: true }), '#5fb0d6', { at: [fx, 0.19, fz], mat: 'glass' });
        b.add(G.cyl(0.05, 0.08, 0.34, 8, { base: true }), '#e2d6bc', { at: [fx, 0.2, fz] });
      }
      if (cell.style === 'monument' && drawn(cell) && plain.monument !== false) {
        b.add(G.cyl(0.3, 0.36, 0.3, 12, { base: true }), '#d9cdb3', { at: [sceneX(c) + 0.5, PAVE_H, (z0 + z1) / 2] });
        b.add(G.cyl(0.07, 0.09, 1.2, 8, { base: true }), '#e6dbc2', { at: [sceneX(c) + 0.5, PAVE_H + 0.3, (z0 + z1) / 2] });
      }
      if (cell.zebra) {
        for (let k = 0; k < 4; k++) b.add(quad(sceneX(c) + 0.06 + k * 0.25, sceneX(c) + 0.19 + k * 0.25, z0 + 0.04, z1 - 0.04, yLine + 0.001), '#f4f2ea');
      }
    }
  }

  // plain versions of the named features
  for (const f of game.features) {
    if (skip.has(f.id)) continue;
    const x0 = sceneX(f.c0);
    const x1 = sceneX(f.c1 + 1);
    const z0 = f.r0 * d;
    const z1 = (f.r1 + 1) * d;
    if (f.type === 'bridge') {
      // low parapets either side of the walkway
      for (const x of [x0 + 0.04, x1 - 0.04]) b.add(G.box(0.07, 0.16, z1 - z0 + 0.3, { base: true }), '#cfc6b2', { at: [x, PAVE_H, (z0 + z1) / 2] });
      b.add(G.box(x1 - x0, 0.3, z1 - z0), '#b9b0a0', { at: [(x0 + x1) / 2, PAVE_H - 0.16, (z0 + z1) / 2] });
    } else if (f.type === 'zebra') {
      // flashing beacons at the four corners
      for (const x of [x0 - 0.12, x1 + 0.12]) {
        for (const z of [z0 - 0.2, z1 + 0.2]) {
          for (let k = 0; k < 5; k++) b.add(G.cyl(0.022, 0.022, 0.16, 6, { base: true }), k % 2 ? '#f4f2ea' : '#1c1f23', { at: [x, PAVE_H + k * 0.16, z] });
          b.add(G.sphere(0.07, 10, 8), '#ffb52e', { at: [x, PAVE_H + 0.86, z], mat: 'glow' });
        }
      }
    } else if (f.type === 'deck') {
      const slab = '#a9c9e0';
      b.add(G.box(x1 - x0, 0.1, z1 - z0), slab, { at: [(x0 + x1) / 2, DECK_H - 0.05, (z0 + z1) / 2] });
      // ramps down to the pavement at each end
      const rise = DECK_H - PAVE_H;
      const len = Math.hypot(d, rise);
      const ang = Math.atan2(rise, d);
      b.add(G.box(x1 - x0, 0.1, len), slab, { at: [(x0 + x1) / 2, (DECK_H + PAVE_H) / 2 - 0.05, z0 - d / 2], rot: [-ang, 0, 0] });
      b.add(G.box(x1 - x0, 0.1, len), slab, { at: [(x0 + x1) / 2, (DECK_H + PAVE_H) / 2 - 0.05, z1 + d / 2], rot: [ang, 0, 0] });
      for (const x of [x0 + 0.03, x1 - 0.03]) b.add(G.box(0.05, 0.2, z1 - z0, { base: true }), '#7fb6dc', { at: [x, DECK_H, (z0 + z1) / 2] });
      for (let z = z0 + 0.5; z < z1; z += 3) {
        for (const x of [x0 + 0.1, x1 - 0.1]) b.add(G.cyl(0.07, 0.09, DECK_H - 0.1, 8, { base: true }), '#8f9aa3', { at: [x, 0, z] });
      }
      // centre line of the cycle track
      for (let z = z0; z < z1; z += 0.5) b.add(quad((x0 + x1) / 2 - 0.02, (x0 + x1) / 2 + 0.02, z, z + 0.25, DECK_H + 0.002), '#f4f2ea');
    }
  }

  // ground beyond the far pavement, up to the sky wall
  const far = new THREE.Mesh(
    quad(X0 - 60, X1 + 60, FAR_Z - 2, 0, PAVE_H - 0.002),
    new THREE.MeshStandardMaterial({ color: env.ground || th.plaza, roughness: 0.95 }),
  );
  far.receiveShadow = true;
  group.add(far);

  const road = (color) => new THREE.MeshStandardMaterial({ map: asphaltTex(color), roughness: 0.92 - wet * 0.72, metalness: wet * 0.25 });
  const paving = (color, n) => new THREE.MeshStandardMaterial({ map: paveTex(color, shade(color, 0.85), n), roughness: 0.95 - wet * 0.5 });
  const makers = {
    road: () => road(th.road),
    bike: () => road('#3f6c9c'),
    bus: () => road('#8a4d46'),
    pave: () => paving(th.pave, 4),
    plaza: () => paving(th.plaza, 4),
    rambla: () => paving(shade(th.plaza, 1.04), 8),
    bridge: () => paving(shade(th.pave, 0.94), 6),
    grass: () => new THREE.MeshStandardMaterial({ map: grassTex(th.grass), roughness: 1 }),
    cobble: () => paving('#5d5a5c', 10),
    alley: () => paving('#8f877e', 9),
    piazza: () => paving('#dccfb6', 5),
    water: () => new THREE.MeshStandardMaterial({ map: waterTex(env.water || '#3f7fa8'), roughness: 0.18, metalness: 0.35 }),
  };
  for (const [name, list] of Object.entries(surfaces)) {
    const mesh = new THREE.Mesh(mergeQuads(list), makers[name]());
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  for (const [name, list] of Object.entries(decals)) {
    if (!list.length) continue;
    const g = mergeQuads(list);
    const uv = g.attributes.uv;
    for (let i = 0; i < list.length; i++) {
      [[0, 1], [0, 0], [1, 0], [0, 1], [1, 0], [1, 1]].forEach(([u, v], k) => uv.setXY(i * 6 + k, u, v));
    }
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: decalTex(name), transparent: true, opacity: 0.55, roughness: 0.9, depthWrite: false }));
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.add(b.build({ castShadow: true }));
  return group;
}
