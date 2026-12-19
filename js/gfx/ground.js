// Builds the ground of the playing field from the game's cells: asphalt with
// its wear and paint, kerbs and gutters, paving of every style, water and quay
// walls, and plain versions of every feature (bridges, islands, crossings,
// decks, hedges, planters, Rome's blocks and fountains).
//
// The plain features are the fallback. A city's art module may replace any
// named feature with its own model, or switch off a whole kind of thing: see
// documentation/art-guide.md.
//
// How it stays cheap: every texture is painted once and kept (TEX); every
// surface style is one merged mesh; all flat detail (paint, covers, cracks,
// stains) is quads on one shared atlas, so it is a single draw call; solid
// things go through the baker. Everything is placed from the game's cells and
// hashed from the city's seed, so a city looks the same on every screen.

import { THREE, Bake, G, canvasTex, mulberry, col } from './kit.js';
import { GRID_W, CENTER } from '../world.js';
import { t } from '../i18n.js';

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
  if (s === 'hedge' || s === 'plaza' || s === 'island' || s === 'monument') return { mat: 'plaza', y: PAVE_H };
  if (s === 'spot') return cell.feature ? { mat: 'piazza', y: 0.06 } : { mat: 'plaza', y: PAVE_H };
  if (s === 'bridge') return { mat: 'bridge', y: PAVE_H };
  if (s === 'quay' || s === 'embankment') return { mat: 'quay', y: PAVE_H };
  if (s === 'malecon') return { mat: 'malecon', y: PAVE_H };
  return { mat: 'pave', y: PAVE_H };
}

// Height of the surface the walker stands on in a cell.
export function cellTop(game, col_, row) {
  const c = game.cellAt(col_, row);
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

// ---------- small helpers ----------

const UP = [0, 1, 0];
const WHITE = [1, 1, 1, 1];
const TAU = Math.PI * 2;

const grey = (k, a = 1) => [k, k, k, a];
// a colour as a linear tint for vertex colours
function lin(hex, a = 1) {
  const c = col(hex);
  return [c.r, c.g, c.b, a];
}
const fade = (t, k) => [t[0], t[1], t[2], t[3] * k];
const fade3 = (t, k) => [t[0] * k, t[1] * k, t[2] * k, t[3]];

function rgb(hex) {
  const n = parseInt(new THREE.Color(hex).getHexString(), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// a colour for the 2D canvas, brightened or darkened by k
function tone(hex, k = 1, a = 1) {
  const [r, g, b] = rgb(hex);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return a === 1 ? `rgb(${f(r)},${f(g)},${f(b)})` : `rgba(${f(r)},${f(g)},${f(b)},${a})`;
}
function shade(hex, k) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
}

// a level quad for the baker
function quad(x0, x1, z0, z1, y) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0]), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
  return g;
}
// an upright quad facing the camera (+z) for the baker
function vquad(x0, x1, y0, y1, z) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z]), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  return g;
}

// Collects textured, tinted quads and triangles into one mesh.
class Batch {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
  }

  // corners a, b, c, d go round anticlockwise as seen from the lit side
  quad(a, b, c, d, ua, ub, uc, ud, tint = WHITE, nrm) {
    this.tri(a, b, c, ua, ub, uc, tint, nrm);
    this.tri(a, c, d, ua, uc, ud, tint, nrm || this.last);
  }

  tri(a, b, c, ua, ub, uc, tint = WHITE, nrm) {
    let n = nrm;
    if (!n) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      n = [nx / l, ny / l, nz / l];
    }
    this.last = n;
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.n.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
    this.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    const t3 = tint[3] === undefined ? 1 : tint[3];
    for (let i = 0; i < 3; i++) this.c.push(tint[0], tint[1], tint[2], t3);
  }

  // a level rectangle with the texture laid in world units, `s` repeats per unit
  flat(x0, x1, z0, z1, y, s = 1, tint = WHITE, ou = 0, ov = 0) {
    this.quad(
      [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0],
      [x0 * s + ou, -z0 * s + ov], [x0 * s + ou, -z1 * s + ov], [x1 * s + ou, -z1 * s + ov], [x1 * s + ou, -z0 * s + ov],
      tint, UP,
    );
  }

  get triangles() {
    return this.p.length / 9;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 4));
    return g;
  }
}

// ---------- textures (painted once, kept for every rebuild) ----------

const TEX = new Map();
function cached(key, make) {
  let t = TEX.get(key);
  if (!t) {
    t = make();
    TEX.set(key, t);
  }
  return t;
}
const tiled = (w, h, draw) => canvasTex(w, h, draw, { repeat: [1, 1] });

// draw something that may cross the edge of a tiling texture
function wrapped(w, h, x, y, r, fn) {
  for (const dx of [-w, 0, w]) {
    for (const dy of [-h, 0, h]) {
      if (x + dx + r < 0 || x + dx - r > w || y + dy + r < 0 || y + dy - r > h) continue;
      fn(x + dx, y + dy);
    }
  }
}
// soft light and dark clouds, so that large areas are never one flat tone
function clouds(c, w, h, rng, n, rMin, rMax, darkA, lightA) {
  for (let i = 0; i < n; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = rMin + rng() * (rMax - rMin);
    const dark = rng() > 0.45;
    const a = (dark ? darkA : lightA) * (0.5 + rng() * 0.5);
    const v = dark ? '0,0,0' : '255,255,255';
    wrapped(w, h, x, y, r, (px, py) => {
      const g = c.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgba(${v},${a})`);
      g.addColorStop(1, `rgba(${v},0)`);
      c.fillStyle = g;
      c.fillRect(px - r, py - r, r * 2, r * 2);
    });
  }
}
function grit(c, w, h, rng, n, lightA, darkA, size = 2.2) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = rng() > 0.55 ? `rgba(255,255,255,${lightA * (0.3 + rng() * 0.7)})` : `rgba(0,0,0,${darkA * (0.3 + rng() * 0.7)})`;
    const s = 1 + rng() * size;
    c.fillRect(rng() * w, rng() * h, s, s);
  }
}
// one stone or slab with a slightly raised look
function stone(c, x, y, sw, sh, fill, gap = 2) {
  const g = gap / 2;
  c.fillStyle = fill;
  c.fillRect(x + g, y + g, sw - gap, sh - gap);
  c.fillStyle = 'rgba(255,255,255,0.13)';
  c.fillRect(x + g, y + g, sw - gap, 1.5);
  c.fillRect(x + g, y + g, 1.5, sh - gap);
  c.fillStyle = 'rgba(0,0,0,0.13)';
  c.fillRect(x + g, y + sh - g - 1.5, sw - gap, 1.5);
  c.fillRect(x + sw - g - 1.5, y + g, 1.5, sh - gap);
}
// courses of stones `ch` px deep with lengths between lMin and lMax; tiles in both directions
function courses(c, w, h, rng, color, ch, lMin, lMax, vary, gap, y0 = 0, y1 = h, bond = false) {
  for (let y = y0, j = 0; y < y1; y += ch, j++) {
    const lens = [];
    let sum = 0;
    while (sum < w - lMin * 1.5) {
      const l = Math.min(w - sum, lMin + rng() * (lMax - lMin));
      lens.push(l);
      sum += l;
    }
    if (w - sum > 0.5) lens.push(w - sum);
    let x = bond ? (j % 2) * (lMin / 2) : rng() * lMax;
    for (const l of lens) {
      const fill = tone(color, 1 - vary + rng() * vary * 2);
      stone(c, x, y, l, ch, fill, gap);
      if (x + l > w) stone(c, x - w, y, l, ch, fill, gap);
      x += l;
    }
  }
}

function asphaltTex(color) {
  return cached(`asphalt|${color}`, () => tiled(512, 512, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    const rng = mulberry(5);
    clouds(c, w, h, rng, 34, 40, 150, 0.1, 0.05);
    grit(c, w, h, rng, 11000, 0.1, 0.16);
    // the odd pale stone in the aggregate
    for (let i = 0; i < 220; i++) {
      c.fillStyle = `rgba(235,230,220,${0.07 + rng() * 0.12})`;
      c.beginPath();
      c.arc(rng() * w, rng() * h, 1 + rng() * 1.3, 0, TAU);
      c.fill();
    }
  }));
}

function paveTex(kind, color) {
  return cached(`pave|${kind}|${color}`, () => tiled(512, 512, (c, w, h) => {
    const rng = mulberry(9 + kind.length * 7 + kind.charCodeAt(0));
    c.fillStyle = tone(color, 0.7);
    c.fillRect(0, 0, w, h);
    if (kind === 'pave') {
      // concrete flags, two to one, in running bond
      courses(c, w, h, rng, color, 64, 128, 128, 0.055, 3, 0, h, true);
      clouds(c, w, h, rng, 14, 30, 90, 0.05, 0.03);
      grit(c, w, h, rng, 2600, 0.06, 0.07);
    } else if (kind === 'plaza') {
      // square flags, faintly chequered
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) stone(c, i * 128, j * 128, 128, 128, tone(color, ((i + j) % 2 ? 0.965 : 1.02) + (rng() - 0.5) * 0.04), 3);
      }
      clouds(c, w, h, rng, 12, 30, 90, 0.045, 0.03);
      grit(c, w, h, rng, 2400, 0.06, 0.06);
    } else if (kind === 'quay') {
      // big granite setts with iron cramps across the odd joint
      c.fillStyle = tone(color, 0.58);
      c.fillRect(0, 0, w, h);
      courses(c, w, h, rng, color, 64, 60, 150, 0.1, 4);
      grit(c, w, h, rng, 7000, 0.1, 0.12, 2.6);
      clouds(c, w, h, rng, 18, 30, 110, 0.07, 0.04);
      for (let i = 0; i < 9; i++) {
        c.fillStyle = 'rgba(40,36,34,0.7)';
        c.fillRect(rng() * w, ((rng() * 8) | 0) * 64 - 7, 5, 14);
      }
    } else if (kind === 'malecon') {
      // buff slabs framed by bands of brick
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) stone(c, i * 64, j * 64, 64, 64, tone(color, 0.97 + rng() * 0.07), 2);
      const brick = '#b2674c';
      for (let k = 0; k < 2; k++) {
        const o = k * 256;
        c.fillStyle = tone(brick, 0.62);
        c.fillRect(0, o, w, 32);
        c.fillRect(o, 0, 32, h);
        for (let i = 0; i < 16; i++) {
          for (let j = 0; j < 2; j++) {
            stone(c, i * 32, o + j * 16, 32, 16, tone(brick, 0.86 + rng() * 0.3), 2);
            stone(c, o + j * 16, i * 32, 16, 32, tone(brick, 0.86 + rng() * 0.3), 2);
          }
        }
      }
      grit(c, w, h, rng, 2600, 0.06, 0.07);
    } else if (kind === 'rambla') {
      // the promenade's wave: light and dark tiles in undulating bands
      const light = tone(color, 1.04);
      const dark = tone('#8f9299', 1);
      const bh = 32;
      const wave = (x) => 9 * Math.sin((x / 128) * TAU);
      for (let k = -1; k <= 16; k++) {
        c.fillStyle = (k & 1) ? dark : light;
        c.beginPath();
        for (let x = 0; x <= w; x += 8) c.lineTo(x, k * bh + wave(x));
        for (let x = w; x >= 0; x -= 8) c.lineTo(x, (k + 1) * bh + wave(x));
        c.fill();
      }
      c.strokeStyle = 'rgba(60,55,50,0.2)';
      c.lineWidth = 1.5;
      for (let i = 0; i <= 16; i++) {
        c.beginPath();
        c.moveTo(i * 32, 0);
        c.lineTo(i * 32, h);
        c.moveTo(0, i * 32);
        c.lineTo(w, i * 32);
        c.stroke();
      }
      clouds(c, w, h, rng, 12, 30, 90, 0.05, 0.035);
      grit(c, w, h, rng, 2600, 0.06, 0.07);
    } else if (kind === 'bridge') {
      // stone flags running the length of the bridge
      c.save();
      c.translate(0, h);
      c.rotate(-Math.PI / 2);
      courses(c, w, h, rng, color, 64, 128, 128, 0.07, 3, 0, h, true);
      c.restore();
      grit(c, w, h, rng, 3200, 0.07, 0.08);
    } else if (kind === 'alley') {
      // old stones of every length, worn smooth
      c.fillStyle = tone(color, 0.6);
      c.fillRect(0, 0, w, h);
      courses(c, w, h, rng, color, 32, 30, 76, 0.13, 3);
      clouds(c, w, h, rng, 16, 30, 100, 0.08, 0.04);
      grit(c, w, h, rng, 3000, 0.07, 0.09);
    } else if (kind === 'piazza') {
      // travertine squares with a dark cabochon at every corner
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) stone(c, i * 128, j * 128, 128, 128, tone(color, 0.97 + rng() * 0.06), 3);
      c.strokeStyle = 'rgba(150,125,90,0.16)';
      c.lineWidth = 1.5;
      for (let i = 0; i < 90; i++) {
        const x = rng() * w;
        const y = rng() * h;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 20 + rng() * 50, y + (rng() - 0.5) * 4);
        c.stroke();
      }
      for (let i = 0; i <= 4; i++) {
        for (let j = 0; j <= 4; j++) {
          c.save();
          c.translate(i * 128, j * 128);
          c.rotate(Math.PI / 4);
          c.fillStyle = '#9d8a6c';
          c.fillRect(-13, -13, 26, 26);
          c.fillStyle = 'rgba(255,255,255,0.14)';
          c.fillRect(-13, -13, 26, 2);
          c.restore();
        }
      }
      grit(c, w, h, rng, 2400, 0.05, 0.06);
    } else if (kind === 'cobble') {
      // sampietrini: small basalt setts laid in fans
      c.fillStyle = tone(color, 0.5);
      c.fillRect(0, 0, w, h);
      const FW = 128;
      const FH = 64;
      const s = 12.5;
      const a0 = Math.PI * 1.215;
      const sweep = Math.PI * 0.57;
      for (let j = -1; j <= 9; j++) {
        for (let i = -1; i <= 4; i++) {
          const fr = mulberry(1000 + ((i + 4) % 4) * 37 + ((j + 8) % 8) * 101);
          const cx = i * FW + ((j & 1) ? FW / 2 : 0) + FW / 2;
          const cy = j * FH + FH;
          const rad0 = FW * 0.74;
          c.fillStyle = tone(color, 0.5);
          c.beginPath();
          c.moveTo(cx, cy);
          c.arc(cx, cy, rad0, a0, a0 + sweep);
          c.closePath();
          c.fill();
          for (let rad = rad0 - s / 2; rad > s * 0.4; rad -= s) {
            const n = Math.max(1, Math.round((rad * sweep) / s));
            for (let q = 0; q < n; q++) {
              const a = a0 + ((q + 0.5) / n) * sweep;
              c.save();
              c.translate(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
              c.rotate(a + Math.PI / 2);
              c.fillStyle = tone(color, 0.82 + fr() * 0.46);
              c.fillRect(-s / 2 + 1.2, -s / 2 + 1.2, s - 2.4, s - 2.4);
              c.fillStyle = 'rgba(255,255,255,0.1)';
              c.fillRect(-s / 2 + 1.2, -s / 2 + 1.2, s - 2.4, 1.5);
              c.restore();
            }
          }
        }
      }
      clouds(c, w, h, rng, 14, 40, 120, 0.1, 0.05);
    }
  }));
}

function grassTex(color) {
  return cached(`grass|${color}`, () => tiled(512, 512, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    const rng = mulberry(13);
    // mown stripes
    for (let k = 0; k < 8; k++) {
      c.fillStyle = (k & 1) ? 'rgba(255,255,210,0.085)' : 'rgba(0,40,0,0.085)';
      c.fillRect(0, k * 64 + 3, w, 58);
    }
    clouds(c, w, h, rng, 18, 30, 100, 0.07, 0.05);
    c.lineWidth = 1.6;
    for (let i = 0; i < 6500; i++) {
      c.strokeStyle = rng() > 0.5 ? `rgba(240,255,170,${0.05 + rng() * 0.12})` : `rgba(0,50,0,${0.06 + rng() * 0.14})`;
      const x = rng() * w;
      const y = rng() * h;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (rng() - 0.5) * 4, y - 3 - rng() * 6);
      c.stroke();
    }
    for (let i = 0; i < 120; i++) {
      c.fillStyle = `rgba(40,90,30,${0.12 + rng() * 0.12})`;
      c.beginPath();
      c.arc(rng() * w, rng() * h, 2 + rng() * 3, 0, TAU);
      c.fill();
    }
  }));
}

function waterTex(color) {
  return cached(`water|${color}`, () => {
    const t = tiled(512, 512, (c, w, h) => {
      c.fillStyle = color;
      c.fillRect(0, 0, w, h);
      const rng = mulberry(21);
      clouds(c, w, h, rng, 26, 50, 170, 0.16, 0.07);
      c.lineCap = 'round';
      for (let i = 0; i < 300; i++) {
        const lightS = rng() > 0.5;
        c.strokeStyle = lightS ? `rgba(255,255,255,${0.05 + rng() * 0.1})` : `rgba(0,18,40,${0.06 + rng() * 0.12})`;
        c.lineWidth = 1.5 + rng() * 2;
        const x = rng() * w;
        const y = rng() * h;
        const l = 14 + rng() * 40;
        wrapped(w, h, x, y, l, (px, py) => {
          c.beginPath();
          c.moveTo(px, py);
          c.quadraticCurveTo(px + l / 2, py - 4, px + l, py);
          c.stroke();
        });
      }
    });
    t.repeat.set(0.25, 0.25);
    return t;
  });
}

// glints for the shimmer: bright strokes on nothing, and a cloud map to fade them in and out
function glintTex() {
  return cached('glint', () => {
    const t = tiled(256, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const rng = mulberry(31);
      for (let i = 0; i < 110; i++) {
        const x = rng() * w;
        const y = rng() * h;
        const l = 5 + rng() * 17;
        c.fillStyle = `rgba(255,255,255,${0.45 + rng() * 0.55})`;
        wrapped(w, h, x, y, l, (px, py) => {
          c.beginPath();
          c.ellipse(px, py, l, 1.2 + rng() * 1.6, 0, 0, TAU);
          c.fill();
        });
      }
    });
    t.repeat.set(0.4, 0.4);
    return t;
  });
}
function glintMaskTex() {
  return cached('glintMask', () => {
    const t = canvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, w, h);
      const rng = mulberry(33);
      for (let i = 0; i < 26; i++) {
        const x = rng() * w;
        const y = rng() * h;
        const r = 10 + rng() * 22;
        wrapped(w, h, x, y, r, (px, py) => {
          const g = c.createRadialGradient(px, py, 0, px, py, r);
          g.addColorStop(0, 'rgba(255,255,255,0.85)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g;
          c.fillRect(px - r, py - r, r * 2, r * 2);
        });
      }
    }, { repeat: [0.17, 0.17], data: true });
    return t;
  });
}

// Kerb stones, kerb faces, gutters and the setts behind the kerb share one strip texture.
const KERB_H = 128;
const band = (y0, y1) => ({ a: 1 - (y0 + 2.5) / KERB_H, b: 1 - (y1 - 2.5) / KERB_H });
const KB = { top: band(0, 32), sett: band(32, 64), face: band(64, 88), gut: band(88, 128) };
function kerbTex() {
  return cached('kerb', () => {
    const t = canvasTex(256, KERB_H, (c, w) => {
      const rng = mulberry(41);
      // kerb stones seen from above
      c.fillStyle = '#8f897c';
      c.fillRect(0, 0, w, 32);
      for (let i = 0; i < 4; i++) stone(c, i * 64, 0, 64, 32, tone('#e6e1d6', 0.94 + rng() * 0.1), 2.5);
      // small setts
      c.fillStyle = '#6f6b63';
      c.fillRect(0, 32, w, 32);
      for (let i = 0; i < 16; i++) stone(c, i * 16, 32, 16, 32, tone('#b3aea4', 0.86 + rng() * 0.28), 2);
      // kerb face, dirtier towards the road
      c.fillStyle = '#7d776b';
      c.fillRect(0, 64, w, 24);
      for (let i = 0; i < 4; i++) stone(c, i * 64, 64, 64, 24, tone('#bdb6a6', 0.92 + rng() * 0.12), 2.5);
      const g = c.createLinearGradient(0, 64, 0, 88);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.3)');
      c.fillStyle = g;
      c.fillRect(0, 64, w, 24);
      // gutter: cast channel blocks, grime gathering against the kerb (the kerb is at the top)
      c.fillStyle = '#4b4d51';
      c.fillRect(0, 88, w, 40);
      for (let i = 0; i < 8; i++) stone(c, i * 32, 88, 32, 40, tone('#74767a', 0.9 + rng() * 0.16), 2);
      const g2 = c.createLinearGradient(0, 88, 0, 128);
      g2.addColorStop(0, 'rgba(20,18,14,0.5)');
      g2.addColorStop(0.5, 'rgba(20,18,14,0.12)');
      g2.addColorStop(1, 'rgba(20,18,14,0)');
      c.fillStyle = g2;
      c.fillRect(0, 88, w, 40);
      for (let i = 0; i < 300; i++) {
        c.fillStyle = `rgba(0,0,0,${rng() * 0.2})`;
        c.fillRect(rng() * w, 88 + rng() * 40, 2, 2);
      }
    });
    t.wrapS = THREE.RepeatWrapping;
    return t;
  });
}

// The wall of a quay: coursed stone, damp and green towards the water, weep holes with their stains.
function wallTex() {
  return cached('wall', () => {
    const t = canvasTex(512, 128, (c, w, h) => {
      const rng = mulberry(43);
      c.fillStyle = '#5f5a50';
      c.fillRect(0, 0, w, h);
      courses(c, w, h, rng, '#b3ac9c', 32, 46, 112, 0.1, 3);
      grit(c, w, h, rng, 1800, 0.08, 0.1);
      c.fillStyle = 'rgba(0,0,0,0.3)';
      c.fillRect(0, 0, w, 5); // shadow under the coping
      const g = c.createLinearGradient(0, 56, 0, h);
      g.addColorStop(0, 'rgba(34,48,40,0)');
      g.addColorStop(0.55, 'rgba(34,48,40,0.42)');
      g.addColorStop(0.8, 'rgba(52,84,46,0.6)');
      g.addColorStop(1, 'rgba(18,30,26,0.85)');
      c.fillStyle = g;
      c.fillRect(0, 56, w, h - 56);
      for (const x of [58, 186, 314, 442]) {
        const sx = x + (rng() - 0.5) * 30;
        const st = c.createLinearGradient(0, 46, 0, 120);
        st.addColorStop(0, 'rgba(36,32,24,0.55)');
        st.addColorStop(1, 'rgba(36,32,24,0)');
        c.fillStyle = st;
        c.fillRect(sx + 1, 46, 11, 74);
        c.fillStyle = '#15140f';
        c.fillRect(sx, 37, 13, 10);
        c.fillStyle = 'rgba(255,255,255,0.18)';
        c.fillRect(sx, 47, 13, 2);
      }
      // an iron mooring ring
      c.strokeStyle = '#2a2b2e';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(250, 30, 9, 0, TAU);
      c.stroke();
      c.fillStyle = '#2a2b2e';
      c.fillRect(245, 14, 10, 8);
      c.fillStyle = 'rgba(120,66,34,0.35)';
      c.fillRect(247, 40, 6, 34);
    });
    t.wrapS = THREE.RepeatWrapping;
    return t;
  });
}

// Terracotta pantiles: courses run across, the slope runs up the texture.
function roofTex() {
  return cached('roof', () => tiled(256, 256, (c, w, h) => {
    const rng = mulberry(47);
    const base = '#c56a41';
    c.fillStyle = tone(base, 0.6);
    c.fillRect(0, 0, w, h);
    const tw = 16;
    const thh = 21.3333;
    for (let j = 0; j < 12; j++) {
      for (let i = -1; i < 16; i++) {
        const x = i * tw + (j & 1 ? tw / 2 : 0);
        const y = j * thh;
        const k = 0.92 + rng() * 0.16;
        const tint = rng();
        c.fillStyle = tint > 0.94 ? tone('#d3925f', k) : tint > 0.88 ? tone('#b05c3d', k) : tone(base, k);
        c.fillRect(x, y, tw - 1, thh - 2.5);
        c.fillStyle = 'rgba(255,225,190,0.13)';
        c.fillRect(x + 2, y, 5, thh - 2.5);
        c.fillStyle = 'rgba(60,20,10,0.16)';
        c.fillRect(x + tw - 5, y, 4, thh - 2.5);
      }
      c.fillStyle = 'rgba(50,18,8,0.32)';
      c.fillRect(0, j * thh + thh - 3.5, w, 3.5);
    }
    clouds(c, w, h, rng, 10, 30, 90, 0.07, 0.05);
    for (let i = 0; i < 24; i++) {
      c.fillStyle = `rgba(110,120,70,${0.08 + rng() * 0.1})`;
      c.beginPath();
      c.arc(rng() * w, rng() * h, 2 + rng() * 5, 0, TAU);
      c.fill();
    }
  }));
}

// ---------- the atlas of flat detail ----------

const AT = 1024;
const SPR = {};
const SHEET = [];
function sprite(name, x, y, w, h, paint) {
  const e = 2;
  SPR[name] = { u0: (x + e) / AT, u1: (x + w - e) / AT, v0: 1 - (y + e) / AT, v1: 1 - (y + h - e) / AT };
  SHEET.push([x, y, w, h, paint]);
}

function disc(c, x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function ringOf(c, x, y, r, lw, stroke) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.lineWidth = lw;
  c.strokeStyle = stroke;
  c.stroke();
}
function rrect(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r);
  else c.rect(x, y, w, h);
}
// paint that traffic has worn away in specks and scuffs
function wear(c, w, h, rng, n, max = 5) {
  c.save();
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(0,0,0,${0.2 + rng() * 0.6})`;
    const s = 1 + rng() * max;
    c.beginPath();
    c.ellipse(rng() * w, rng() * h, s * (1 + rng() * 2.5), s * (0.45 + rng() * 0.5), (rng() - 0.5) * 0.6, 0, TAU);
    c.fill();
  }
  c.restore();
}
function crackPaint(c, w, h, rng) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const todo = [[14, h * (0.3 + rng() * 0.4), 0, w - 30, 4.2, 0]];
  while (todo.length) {
    let [x, y, a, len, lw, depth] = todo.pop();
    c.beginPath();
    c.moveTo(x, y);
    const n = Math.ceil(len / 9);
    for (let i = 0; i < n; i++) {
      a = a * 0.72 + (rng() - 0.5) * 1.3 + (y < 22 ? 0.35 : y > h - 22 ? -0.35 : 0) * (Math.abs(a) < 1.2 ? 1 : 0);
      x += Math.cos(a) * 9;
      y += Math.sin(a) * 9;
      if (x < 8 || x > w - 8 || y < 8 || y > h - 8) break;
      c.lineTo(x, y);
      if (depth < 2 && rng() < 0.13) todo.push([x, y, a + (rng() > 0.5 ? 1 : -1) * (0.6 + rng() * 0.6), len * 0.3, lw * 0.65, depth + 1]);
    }
    c.lineWidth = lw;
    c.strokeStyle = 'rgba(8,8,10,0.92)';
    c.stroke();
  }
}

sprite('manhole', 0, 0, 128, 128, (c, w, h) => {
  const cx = w / 2, cy = h / 2, R = w / 2 - 6;
  disc(c, cx, cy, R, 'rgba(14,14,16,0.6)');
  disc(c, cx, cy, R - 6, '#575b60');
  ringOf(c, cx, cy, R - 10, 5, '#8d9399');
  disc(c, cx, cy, R - 17, '#3b3e42');
  c.fillStyle = '#7b8086';
  for (let i = -3; i <= 3; i++) {
    for (let j = -3; j <= 3; j++) if (Math.hypot(i * 11, j * 11) < R - 23) c.fillRect(cx + i * 11 - 3.5, cy + j * 11 - 3.5, 7, 7);
  }
  disc(c, cx - 25, cy, 3, '#161719');
  disc(c, cx + 25, cy, 3, '#161719');
});
sprite('manhole2', 128, 0, 128, 128, (c, w, h) => {
  rrect(c, 7, 7, w - 14, h - 14, 6);
  c.fillStyle = 'rgba(14,14,16,0.55)';
  c.fill();
  rrect(c, 13, 13, w - 26, h - 26, 3);
  c.fillStyle = '#a3a49f';
  c.fill();
  for (let k = 0; k < 2; k++) {
    const x = 20 + k * 45;
    c.fillStyle = '#4a4d52';
    c.fillRect(x, 20, 43, h - 40);
    c.fillStyle = '#747980';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) c.fillRect(x + 5 + i * 10 + (j & 1 ? 4 : 0), 26 + j * 10, 5, 3);
    c.fillStyle = '#17181a';
    c.fillRect(x + 17, 24, 9, 4);
  }
});
sprite('bike', 256, 0, 128, 128, (c, w, h, rng) => {
  c.strokeStyle = '#fff';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.arc(34, 80, 22, 0, TAU);
  c.moveTo(116, 80);
  c.arc(94, 80, 22, 0, TAU);
  c.moveTo(34, 80);
  c.lineTo(54, 44);
  c.lineTo(84, 44);
  c.lineTo(94, 80);
  c.moveTo(54, 44);
  c.lineTo(66, 80);
  c.lineTo(34, 80);
  c.moveTo(66, 80);
  c.lineTo(84, 44);
  c.moveTo(80, 30);
  c.lineTo(94, 30);
  c.moveTo(84, 44);
  c.lineTo(81, 30);
  c.moveTo(46, 36);
  c.lineTo(60, 36);
  c.moveTo(54, 44);
  c.lineTo(52, 36);
  c.stroke();
  wear(c, w, h, rng, 60, 3);
});
sprite('oil', 384, 0, 128, 128, (c, w, h, rng) => {
  for (let i = 0; i < 8; i++) {
    const x = 40 + rng() * 48;
    const y = 40 + rng() * 48;
    const r = 10 + rng() * 26;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(6,6,8,${0.5 + rng() * 0.4})`);
    g.addColorStop(0.6, 'rgba(6,6,8,0.3)');
    g.addColorStop(1, 'rgba(6,6,8,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
});
sprite('daisies', 512, 0, 128, 128, (c, w, h, rng) => {
  for (let i = 0; i < 13; i++) {
    const x = 16 + rng() * (w - 32);
    const y = 16 + rng() * (h - 32);
    if (rng() < 0.25) {
      disc(c, x, y, 3.4, '#f4d030');
      continue;
    }
    for (let k = 0; k < 5; k++) disc(c, x + Math.cos(k * 1.2566) * 4.2, y + Math.sin(k * 1.2566) * 4.2, 3.3, '#ffffff');
    disc(c, x, y, 2.7, '#f2c230');
  }
});
sprite('worn', 640, 0, 128, 128, (c, w, h, rng) => {
  for (let i = 0; i < 9; i++) {
    const x = 36 + rng() * 56;
    const y = 42 + rng() * 44;
    const r = 14 + rng() * 24;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(158,134,94,0.75)');
    g.addColorStop(0.6, 'rgba(150,130,88,0.4)');
    g.addColorStop(1, 'rgba(150,130,88,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 60; i++) {
    c.fillStyle = `rgba(96,84,60,${0.2 + rng() * 0.3})`;
    c.fillRect(34 + rng() * 60, 40 + rng() * 48, 2, 2);
  }
});
// an inlaid star in the manner of a Roman piazza: interlacing arcs inside an oval band
sprite('rose', 768, 0, 256, 256, (c, w, h) => {
  const cx = w / 2, cy = h / 2;
  disc(c, cx, cy, 116, 'rgba(255,250,236,0.22)');
  ringOf(c, cx, cy, 115, 9, '#a5906f');
  ringOf(c, cx, cy, 104, 2.5, '#bca985');
  c.lineWidth = 3.2;
  c.strokeStyle = '#a5906f';
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    const b = ((k + 5) / 12) * TAU;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * 100, cy + Math.sin(a) * 100);
    c.quadraticCurveTo(cx + Math.cos((a + b) / 2) * 14, cy + Math.sin((a + b) / 2) * 14, cx + Math.cos(b) * 100, cy + Math.sin(b) * 100);
    c.stroke();
  }
  for (let k = 0; k < 12; k++) {
    const a = ((k + 0.5) / 12) * TAU;
    c.save();
    c.translate(cx + Math.cos(a) * 86, cy + Math.sin(a) * 86);
    c.rotate(a + Math.PI / 4);
    c.fillStyle = k & 1 ? '#9d8a6c' : '#c9b48c';
    c.fillRect(-6, -6, 12, 12);
    c.restore();
  }
  disc(c, cx, cy, 20, '#b39f7c');
  ringOf(c, cx, cy, 20, 3, '#927e60');
  disc(c, cx, cy, 8, '#e9dcc0');
});
sprite('crack1', 0, 128, 256, 128, (c, w, h) => crackPaint(c, w, h, mulberry(71)));
sprite('crack2', 256, 128, 256, 128, (c, w, h) => crackPaint(c, w, h, mulberry(76)));
sprite('crack3', 0, 256, 256, 128, (c, w, h) => crackPaint(c, w, h, mulberry(83)));
sprite('patch1', 512, 128, 256, 128, (c, w, h, rng) => {
  // a fresh repair: dark tarmac sealed with tar round the edge
  rrect(c, 14, 16, w - 28, h - 32, 9);
  c.fillStyle = 'rgba(20,21,24,0.45)';
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 500; i++) {
    c.fillStyle = rng() > 0.5 ? `rgba(255,255,255,${rng() * 0.07})` : `rgba(0,0,0,${rng() * 0.2})`;
    c.fillRect(rng() * w, rng() * h, 2 + rng() * 2, 2 + rng() * 2);
  }
  c.restore();
  rrect(c, 14, 16, w - 28, h - 32, 9);
  c.lineWidth = 4;
  c.strokeStyle = 'rgba(6,6,8,0.6)';
  c.stroke();
});
sprite('patch2', 256, 256, 256, 128, (c, w, h, rng) => {
  // an old trench reinstatement, gone pale, with a saw cut down the middle
  rrect(c, 12, 30, w - 24, h - 60, 4);
  c.fillStyle = 'rgba(190,190,188,0.2)';
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = 'rgba(8,8,10,0.62)';
  c.stroke();
  c.beginPath();
  c.moveTo(18, h / 2 + 2);
  for (let x = 30; x < w - 14; x += 14) c.lineTo(x, h / 2 + (rng() - 0.5) * 6);
  c.lineWidth = 2.5;
  c.stroke();
});
sprite('arrow', 512, 256, 256, 128, (c, w, h, rng) => {
  c.fillStyle = '#fff';
  c.beginPath();
  c.moveTo(22, 52);
  c.lineTo(150, 52);
  c.lineTo(150, 22);
  c.lineTo(236, 64);
  c.lineTo(150, 106);
  c.lineTo(150, 76);
  c.lineTo(22, 76);
  c.closePath();
  c.fill();
  wear(c, w, h, rng, 220, 4);
});
sprite('bus', 768, 256, 256, 128, (c, w, h, rng) => {
  c.fillStyle = '#fff';
  c.font = '900 104px system-ui, "Helvetica Neue", Arial, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(t('busLane'), w / 2, h / 2 + 6, w - 16);
  wear(c, w, h, rng, 260, 4);
});
sprite('tyre', 0, 384, 256, 64, (c, w, h, rng) => {
  for (const y of [18, 46]) {
    const g = c.createLinearGradient(8, 0, w - 8, 0);
    g.addColorStop(0, 'rgba(6,6,8,0)');
    g.addColorStop(0.3, 'rgba(6,6,8,0.75)');
    g.addColorStop(0.75, 'rgba(6,6,8,0.5)');
    g.addColorStop(1, 'rgba(6,6,8,0)');
    c.fillStyle = g;
    c.fillRect(8, y - 4.5, w - 16, 9);
  }
  wear(c, w, h, rng, 90, 3);
});
sprite('seam', 0, 448, 256, 32, (c, w, h, rng) => {
  c.beginPath();
  c.moveTo(4, h / 2);
  for (let x = 16; x <= w - 4; x += 12) c.lineTo(x, h / 2 + (rng() - 0.5) * 5);
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(6,6,8,0.85)';
  c.stroke();
});
sprite('zig', 0, 480, 256, 32, (c, w, h, rng) => {
  c.beginPath();
  for (let i = 0; i <= 8; i++) c.lineTo(i * 32, h / 2 + (i & 1 ? 7 : -7));
  c.lineWidth = 5.5;
  c.strokeStyle = '#fff';
  c.stroke();
  wear(c, w, h, rng, 40, 3);
});
sprite('zbar', 256, 384, 256, 64, (c, w, h, rng) => {
  // mostly sound paint, scuffed where the wheels run
  c.fillStyle = '#fff';
  c.fillRect(0, 0, w, h);
  wear(c, w, h, rng, 22, 3);
  c.save();
  c.globalCompositeOperation = 'destination-out';
  for (const y of [17, 47]) {
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(0,0,0,${0.12 + rng() * 0.3})`;
      c.beginPath();
      c.ellipse(rng() * w, y + (rng() - 0.5) * 9, 3 + rng() * 9, 0.8 + rng() * 1.6, 0, 0, TAU);
      c.fill();
    }
  }
  c.restore();
});
sprite('foam', 256, 448, 256, 32, (c, w, h, rng) => {
  c.fillStyle = '#fff';
  for (let x = 0; x < w;) {
    const l = 8 + rng() * 26;
    rrect(c, x, h / 2 - 2 + (rng() - 0.5) * 6, l, 3 + rng() * 2.5, 2);
    c.fill();
    x += l + 4 + rng() * 14;
  }
});
sprite('grate', 512, 384, 128, 64, (c, w, h) => {
  rrect(c, 6, 7, w - 12, h - 14, 4);
  c.fillStyle = '#1b1c1e';
  c.fill();
  rrect(c, 10, 11, w - 20, h - 22, 2);
  c.fillStyle = '#4b4f54';
  c.fill();
  c.fillStyle = '#08080a';
  for (let x = 16; x < w - 18; x += 10) c.fillRect(x, 16, 5.5, h - 32);
  c.fillStyle = 'rgba(255,255,255,0.22)';
  c.fillRect(10, 11, w - 20, 2);
});
sprite('tactile', 512, 448, 128, 64, (c, w, h) => {
  c.fillStyle = '#e6e6e6';
  c.fillRect(3, 3, w - 6, h - 6);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  for (let x = 3; x <= w - 3; x += 30.5) c.fillRect(x - 1, 3, 2, h - 6);
  c.fillRect(3, h / 2 - 1, w - 6, 2);
  for (let x = 10; x < w - 6; x += 7.6) {
    for (let y = 9; y < h - 5; y += 7.6) {
      disc(c, x + 0.8, y + 0.8, 2.3, 'rgba(0,0,0,0.3)');
      disc(c, x, y, 2.1, '#ffffff');
    }
  }
});
sprite('chev', 640, 384, 128, 64, (c, w, h, rng) => {
  c.strokeStyle = '#fff';
  c.lineWidth = 12;
  c.lineJoin = 'miter';
  for (const x of [18, 66]) {
    c.beginPath();
    c.moveTo(x, 9);
    c.lineTo(x + 36, 32);
    c.lineTo(x, 55);
    c.stroke();
  }
  wear(c, w, h, rng, 70, 3);
});
sprite('ripple', 640, 448, 128, 64, (c, w, h) => {
  c.strokeStyle = 'rgba(255,255,255,0.85)';
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  [[16, 6, 0.3, 2.6], [34, 13, 3.6, 5.9], [52, 21, 0.5, 2.3], [52, 21, 3.9, 5.4]].forEach(([rx, ry, a, b]) => {
    c.beginPath();
    c.ellipse(w / 2, h / 2, rx, ry, 0, a, b);
    c.stroke();
  });
});
sprite('leaves', 768, 384, 128, 128, (c, w, h, rng) => {
  const cols = ['#b98a3a', '#8d6a2e', '#c9a24a', '#7d8c3a', '#a55d2a', '#d1b25a'];
  for (let i = 0; i < 17; i++) {
    c.save();
    c.translate(14 + rng() * (w - 28), 14 + rng() * (h - 28));
    c.rotate(rng() * TAU);
    c.fillStyle = cols[(rng() * cols.length) | 0];
    c.beginPath();
    c.ellipse(0, 0, 8, 3.8, 0, 0, TAU);
    c.fill();
    c.restore();
  }
});
sprite('puddle', 896, 384, 128, 128, (c, w, h, rng) => {
  const cx = w / 2, cy = h / 2;
  const ph = [rng() * 6, rng() * 6, rng() * 6];
  c.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * TAU;
    const r = 38 + Math.sin(a * 2 + ph[0]) * 9 + Math.sin(a * 3 + ph[1]) * 6 + Math.sin(a * 5 + ph[2]) * 3;
    c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8);
  }
  c.closePath();
  const g = c.createRadialGradient(cx, cy, 4, cx, cy, 52);
  g.addColorStop(0, 'rgba(206,220,236,0.6)');
  g.addColorStop(0.7, 'rgba(150,170,192,0.42)');
  g.addColorStop(1, 'rgba(30,36,46,0.5)');
  c.fillStyle = g;
  c.fill();
});
for (let i = 0; i < 4; i++) {
  sprite(`dash${i}`, (i & 1) * 128, 512 + (i >> 1) * 32, 128, 32, (c, w, h, rng) => {
    c.fillStyle = '#fff';
    rrect(c, 5, h / 2 - 7.5, w - 10, 15, 2.5);
    c.fill();
    wear(c, w, h, rng, 12 + i * 34, 3.5);
  });
}
for (let i = 0; i < 3; i++) {
  sprite(`line${i}`, i === 2 ? 256 : 0, i === 2 ? 512 : 576 + i * 32, 256, 32, (c, w, h, rng) => {
    c.fillStyle = '#fff';
    c.fillRect(0, h / 2 - 7.5, w, 15);
    wear(c, w, h, rng, 26 + i * 70, 3.5);
  });
}
sprite('ring', 256, 544, 64, 64, (c) => {
  const g = c.createLinearGradient(0, 30, 0, 60);
  g.addColorStop(0, 'rgba(126,70,36,0.45)');
  g.addColorStop(1, 'rgba(126,70,36,0)');
  c.fillStyle = g;
  c.fillRect(24, 30, 16, 30);
  rrect(c, 17, 8, 30, 24, 3);
  c.fillStyle = '#35373b';
  c.fill();
  disc(c, 22, 13, 2, '#8a8f96');
  disc(c, 42, 13, 2, '#8a8f96');
  ringOf(c, 32, 34, 11, 4.5, '#1c1d20');
  c.beginPath();
  c.arc(32, 34, 11, 3.6, 5.4);
  c.lineWidth = 1.6;
  c.strokeStyle = '#8a8f96';
  c.stroke();
});
sprite('bbase', 320, 544, 64, 64, (c) => {
  disc(c, 32, 32, 27, 'rgba(14,14,16,0.45)');
  disc(c, 32, 32, 23, '#4a4d52');
  ringOf(c, 32, 32, 19, 3, '#858a91');
  disc(c, 32, 32, 11, '#26282b');
  disc(c, 30, 30, 5, '#5c6066');
  for (let k = 0; k < 4; k++) disc(c, 32 + Math.cos(k * 1.5708 + 0.785) * 18.5, 32 + Math.sin(k * 1.5708 + 0.785) * 18.5, 2.3, '#17181a');
});
sprite('cover', 384, 544, 64, 64, (c) => {
  disc(c, 32, 32, 25, 'rgba(14,14,16,0.5)');
  disc(c, 32, 32, 21, '#565a5f');
  ringOf(c, 32, 32, 17, 3, '#8d9399');
  disc(c, 32, 32, 6, '#2a2c2f');
});
sprite('coverR', 448, 544, 64, 64, (c) => {
  rrect(c, 5, 10, 54, 44, 3);
  c.fillStyle = 'rgba(30,30,32,0.5)';
  c.fill();
  c.fillStyle = '#8f918d';
  c.fillRect(8, 13, 48, 38);
  c.fillStyle = '#62666b';
  c.fillRect(11, 16, 42, 32);
  c.fillStyle = '#7e8389';
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) c.fillRect(14 + i * 8 + (j & 1 ? 3 : 0), 19 + j * 7.5, 4, 2.5);
  c.fillStyle = '#1d1e20';
  c.fillRect(13, 30, 4, 4);
  c.fillRect(47, 30, 4, 4);
});
sprite('softband', 512, 512, 64, 64, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.04, 'rgba(0,0,0,0)');
  g.addColorStop(0.5, 'rgba(0,0,0,1)');
  g.addColorStop(0.96, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
});
sprite('grad', 576, 512, 64, 64, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.4)');
  g.addColorStop(0.95, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
});
sprite('dot', 640, 512, 64, 64, (c, w, h) => {
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2 - 3);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
});

let busLabel;
function atlasTex() {
  // Keep just one copy of the shared atlas, including its bus lane lettering.
  if (busLabel !== t('busLane')) {
    busLabel = t('busLane');
    TEX.delete('atlas');
  }
  return cached('atlas', () => canvasTex(AT, AT, (c) => {
    c.clearRect(0, 0, AT, AT);
    SHEET.forEach(([x, y, w, h, paint], i) => {
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.translate(x, y);
      paint(c, w, h, mulberry(500 + i * 13));
      c.restore();
    });
  }));
}

// ---------- the ground ----------

// `skip` is a set of feature ids whose plain version should not be drawn,
// because the city's art supplies its own. `plain` can switch off the plain
// version of a whole kind of thing: { hedge: false, planter: false,
// palazzo: false, fountain: false, monument: false }.
//
// The group that comes back carries `userData.update(t)`, which makes the
// water shimmer. If nobody calls it the water animates itself from the clock.
export function buildGround(game, env, view, skip = new Set(), plain = {}) {
  const city = game.city;
  const th = city.theme;
  const d = view.d || 1;
  const R = game.R;
  const seed = city.seed | 0 || 1;
  const wet = env.wet || 0;
  const night = env.night || 0;
  const group = new THREE.Group();
  const b = new Bake();

  const surf = {}; // one batch per surface style
  const S = (mat) => surf[mat] || (surf[mat] = new Batch());
  const kerbs = new Batch();
  const walls = new Batch();
  const roofs = new Batch();
  const layers = [new Batch(), new Batch(), new Batch()]; // flat detail: under the paint, the paint, over the paint

  const XL = sceneX(0) - 40; // the outermost runs carry on well past the grid, so the ground never ends on screen
  const XR = sceneX(GRID_W) + 40;
  // the columns that can be on screen: detail is only laid there
  const halves = game.half || view.half || [6];
  let reach = 4;
  for (const v of halves) if (v > reach) reach = v;
  const cA = Math.max(0, CENTER - reach - 3);
  const cB = Math.min(GRID_W - 1, CENTER + reach + 3);
  const xa = sceneX(cA);
  const xb = sceneX(cB + 1);

  const americas = ['buenosaires', 'mexico', 'santiago', 'lima'].includes(city.id);
  const british = !!city.leftHand;
  const PW = lin('#f3f1e8'); // road paint
  const YEL = lin('#e9bd3a');
  // roads are better kept in the first cities than in the last
  const worn = 0.6 + Math.min(9, city.index || 0) * 0.06;
  const SCALE = { road: 0.25, bike: 0.25, bus: 0.25, quay: 0.25, rambla: 0.25, water: 1 };

  // a stable random number for a place and a purpose, the same on every screen
  const hsh = (a, salt = 0) => {
    let t = (Math.imul(a | 0, 374761393) + Math.imul(salt | 0, 668265263) + Math.imul(seed, 1274126177)) | 0;
    t = Math.imul(t ^ (t >>> 13), 1274126177);
    t ^= t >>> 16;
    return (t >>> 0) / 4294967296;
  };
  const key = (r, c) => r * 127 + c;

  // what is drawn in each cell: the road carries on underneath a raised deck
  const sf = [];
  for (let r = 0; r < R; r++) {
    const line = new Array(GRID_W);
    const info = game.rows[r];
    for (let c = 0; c < GRID_W; c++) {
      const cell = game.cells[r][c];
      let s;
      if (cell.deck) s = { mat: info.lane && (info.lane.surface === 'bike' || info.lane.surface === 'bus') ? info.lane.surface : 'road', y: 0 };
      else s = surfaceOf(cell);
      s.k = cell.deck ? 'road' : cell.k;
      s.style = cell.style;
      // A bridge the city models itself: draw only the water under it, so the
      // model can have open arches. The model supplies the walkway.
      if (cell.feature && cell.feature.type === 'bridge' && skip.has(cell.feature.id)) {
        s = { mat: 'water', y: WATER_H, k: 'block', style: info.style || 'river' };
      }
      line[c] = s;
    }
    sf.push(line);
  }
  const drawn = (cell) => !(cell.feature && skip.has(cell.feature.id));

  // A sprite from the atlas laid flat. `h` is its extent in z before turning.
  const decal = (layer, name, cx, cz, w, h, o = {}) => {
    const s = SPR[name];
    const y = (o.y || 0) + 0.007 + layer * 0.003;
    const hw = w / 2;
    const hh = h / 2;
    let ca = 1;
    let sa = 0;
    if (o.rot) {
      ca = Math.cos(o.rot);
      sa = Math.sin(o.rot);
    }
    const P = (lx, lz) => [cx + lx * ca - lz * sa, y, cz + lx * sa + lz * ca];
    const u0 = o.flipU ? s.u1 : s.u0;
    const u1 = o.flipU ? s.u0 : s.u1;
    const v0 = o.flipV ? s.v1 : s.v0;
    const v1 = o.flipV ? s.v0 : s.v1;
    layers[layer].quad(P(-hw, -hh), P(-hw, hh), P(hw, hh), P(hw, -hh), [u0, v0], [u0, v1], [u1, v1], [u1, v0], o.tint || WHITE, UP);
  };

  // A painted line from xs to xe, laid in lengths so that its wear varies. `w` is the width of the paint.
  const solid = (xs, xe, z, w, tint, salt, y = 0) => {
    let c0 = Math.floor(xs);
    for (let x = xs; x < xe;) {
      c0 += 1 + ((hsh(c0, salt) * 3) | 0);
      const nx = Math.min(xe, Math.max(x + 0.5, c0));
      const k = hsh(c0, salt + 1);
      decal(1, `line${(k * 3) | 0}`, (x + nx) / 2, z, nx - x, w * 2, { tint: fade(tint, 0.68 + k * 0.32), flipU: k > 0.5, y });
      x = nx;
    }
  };
  // The same along z.
  const solidZ = (x, zs, ze, w, tint, y = 0) => {
    decal(1, 'line0', x, (zs + ze) / 2, ze - zs, w * 2, { tint, rot: Math.PI / 2, y });
  };
  // A broken line. Some stretches have lately been re-painted: crisp, with the ghost of the old line beside them.
  const dashes = (z, salt, pitch = 0.9, len = 0.42, w = 0.055, tint = PW) => {
    const i0 = Math.ceil(xa / pitch);
    const i1 = Math.floor(xb / pitch);
    for (let i = i0; i <= i1; i++) {
      const x = i * pitch;
      const fresh = hsh((i * pitch) / 9 | 0, salt + 7) < 0.4;
      const k = hsh(i, salt);
      if (fresh && k < 0.8) decal(1, `dash${3 - ((k * 2) | 0)}`, x + 0.16, z + 0.04, len, w * 2, { tint: fade(tint, 0.2) });
      decal(1, `dash${fresh ? (k * 2) | 0 : 1 + ((k * 3) | 0)}`, x, z, len, w * 2, { tint: fade(tint, fresh ? 0.95 : 0.5 + k * 0.4), flipU: k > 0.5 });
    }
  };

  // ---- surfaces, row by row, merged along runs of the same kind ----
  for (let r = 0; r < R; r++) {
    const z0 = r * d;
    const z1 = (r + 1) * d;
    const info = game.rows[r];
    const row = sf[r];
    let start = 0;
    for (let c = 1; c <= GRID_W; c++) {
      const a = row[start];
      if (c < GRID_W && row[c].mat === a.mat && row[c].y === a.y) continue;
      const x0 = start === 0 ? XL : sceneX(start);
      const x1 = c === GRID_W ? XR : sceneX(c);
      // the near pavement runs off the bottom of the screen
      const zEnd = r === R - 1 && a.mat !== 'bike' ? z1 + 60 : z1;
      const sc = SCALE[a.mat] || 0.5;
      const roadish = a.mat === 'road' || a.mat === 'bus' || a.mat === 'bike';
      if (roadish && info.kind === 'lane') {
        // a lane is resurfaced in lengths, each a shade of its own, and no two lanes line up
        const ou = hsh(r, 11);
        const ov = hsh(r, 12);
        let s0 = start;
        for (let cc = start + 1; cc <= c; cc++) {
          const cut = cc === c || (cc > cA && cc <= cB && hsh(key(r, cc), 13) < 0.24);
          if (!cut) continue;
          const k = 0.9 + hsh(key(r, s0), 14) * 0.17;
          S(a.mat).flat(s0 === 0 ? XL : sceneX(s0), cc === GRID_W ? XR : sceneX(cc), z0, zEnd, a.y, sc, grey(k), ou, ov);
          if (cc < c && hsh(key(r, cc), 15) < 0.6) {
            decal(0, 'seam', sceneX(cc), (z0 + z1) / 2, d * 0.98, 0.07, { rot: Math.PI / 2, tint: grey(1, 0.3 + hsh(key(r, cc), 16) * 0.4), flipU: hsh(key(r, cc), 17) > 0.5 });
          }
          s0 = cc;
        }
      } else if (a.mat === 'water') {
        S('water').flat(x0, x1, z0, zEnd, a.y, 1);
      } else {
        S(a.mat).flat(x0, x1, z0, zEnd, a.y, sc);
      }
      start = c;
    }
  }

  // ---- edges: kerbs, gutters and quay walls wherever a cell stands higher than its neighbour ----
  const KU = 0.5; // kerb stones are half a cell long
  // a strip running along x between two z; `zEdge` takes the first edge of the texture band
  const stripX = (batch, x0, x1, zEdge, zIn, y, bd, tint = WHITE) => {
    const lo = Math.min(zEdge, zIn);
    const hi = Math.max(zEdge, zIn);
    const vLo = lo === zEdge ? bd.a : bd.b;
    const vHi = lo === zEdge ? bd.b : bd.a;
    batch.quad([x0, y, lo], [x0, y, hi], [x1, y, hi], [x1, y, lo], [x0 * KU, vLo], [x0 * KU, vHi], [x1 * KU, vHi], [x1 * KU, vLo], tint, UP);
  };
  const stripZ = (batch, xEdge, xIn, z0, z1, y, bd, tint = WHITE) => {
    const lo = Math.min(xEdge, xIn);
    const hi = Math.max(xEdge, xIn);
    const vLo = lo === xEdge ? bd.a : bd.b;
    const vHi = lo === xEdge ? bd.b : bd.a;
    batch.quad([lo, y, z0], [lo, y, z1], [hi, y, z1], [hi, y, z0], [z0 * KU, vLo], [z1 * KU, vLo], [z1 * KU, vHi], [z0 * KU, vHi], tint, UP);
  };
  // upright faces: along x facing +z or -z, along z facing +x or -x
  const faceX = (batch, x0, x1, yb, yt, z, facing, us, vb, vt, tint = WHITE) => {
    if (facing > 0) batch.quad([x0, yb, z], [x1, yb, z], [x1, yt, z], [x0, yt, z], [x0 * us, vb], [x1 * us, vb], [x1 * us, vt], [x0 * us, vt], tint, [0, 0, 1]);
    else batch.quad([x1, yb, z], [x0, yb, z], [x0, yt, z], [x1, yt, z], [x1 * us, vb], [x0 * us, vb], [x0 * us, vt], [x1 * us, vt], tint, [0, 0, -1]);
  };
  const faceZ = (batch, x, z0, z1, yb, yt, facing, us, vb, vt, tint = WHITE) => {
    if (facing > 0) batch.quad([x, yb, z1], [x, yb, z0], [x, yt, z0], [x, yt, z1], [z1 * us, vb], [z0 * us, vb], [z0 * us, vt], [z1 * us, vt], tint, [1, 0, 0]);
    else batch.quad([x, yb, z0], [x, yb, z1], [x, yt, z1], [x, yt, z0], [z0 * us, vb], [z1 * us, vb], [z1 * us, vt], [z0 * us, vt], tint, [-1, 0, 0]);
  };
  const SHADOW = [0, 0, 0, 0.3];
  const DROP = [0.74, 0.73, 0.7, 1]; // the sloping stones of a dropped kerb
  const LOWK = [0.62, 0.56, 0.48, 1]; // the low edging of an alley or a piazza
  const DEEP = [0.01, 0.03, 0.055, 0.72]; // water darkens against a wall
  const paved = (m) => m === 'pave' || m === 'plaza' || m === 'quay' || m === 'malecon' || m === 'rambla';
  const tactileTint = british ? lin('#d9c9a0') : americas ? lin('#d9bf6a') : lin('#c9c4b8');

  for (let r = 0; r < R; r++) {
    const z0 = r * d;
    const z1 = (r + 1) * d;
    // against the row beyond and the row nearer: `lo` points from this row towards the lower one
    for (const [nr, zE, lo] of [[r - 1, z0, -1], [r + 1, z1, 1]]) {
      if (nr < 0 || nr >= R) continue;
      const kind = (c) => {
        const hi = sf[r][c];
        const low = sf[nr][c];
        if (!(hi.y > low.y + 0.01)) return '';
        return `${hi.y}|${low.y}|${low.mat === 'water' ? 'w' : low.k === 'road' ? 'r' : 'p'}|${hi.mat}`;
      };
      let s0 = 0;
      for (let c = 1; c <= GRID_W; c++) {
        if (c < GRID_W && kind(c) === kind(s0)) continue;
        const k = kind(s0);
        if (k) {
          const [hy, ly, what, hiMat] = k.split('|');
          const top = +hy;
          const bot = +ly;
          const step = top - bot;
          const x0 = s0 === 0 ? XL : sceneX(s0);
          const x1 = c === GRID_W ? XR : sceneX(c);
          const kw = what === 'w' ? 0.16 : step < 0.1 ? 0.05 : 0.1;
          stripX(kerbs, x0, x1, zE, zE - lo * kw, top + 0.002, KB.top, step < 0.1 ? LOWK : WHITE);
          if (paved(hiMat) && what !== 'w') stripX(kerbs, x0, x1, zE - lo * kw, zE - lo * (kw + 0.1), top + 0.002, KB.sett);
          if (what === 'w') faceX(walls, x0, x1, bot - 0.05, top, zE, lo, 0.25, -0.12, 1);
          else faceX(kerbs, x0, x1, bot, top, zE, lo, KU, KB.face.b, KB.face.a);
          if (what === 'r' && step >= 0.1) stripX(kerbs, x0, x1, zE, zE + lo * 0.1, bot + 0.003, KB.gut);
          // from here on, detail for the part that can be seen
          const v0 = Math.max(s0, cA);
          const v1 = Math.min(c - 1, cB);
          if (v1 >= v0) {
            const xv0 = sceneX(v0);
            const xv1 = sceneX(v1 + 1);
            if (what === 'w') {
              decal(0, 'grad', (xv0 + xv1) / 2, zE + lo * 0.27, xv1 - xv0, 0.54, { y: bot, tint: DEEP, flipV: lo < 0 });
              decal(1, 'foam', (xv0 + xv1) / 2, zE + lo * 0.035, xv1 - xv0, 0.07, { y: bot, tint: grey(1, 0.4) });
            } else if (step >= 0.1) {
              decal(0, 'softband', (xv0 + xv1) / 2, zE + lo * 0.075, xv1 - xv0, 0.26, { y: bot, tint: SHADOW });
            }
            if (what === 'r' && step >= 0.1) {
              const carLane = sf[nr][v0].mat === 'road';
              if (british && carLane) {
                solid(xv0, xv1, zE + lo * 0.15, 0.028, fade(YEL, 0.9), r * 31 + 3 + lo);
                solid(xv0, xv1, zE + lo * 0.21, 0.028, fade(YEL, 0.9), r * 31 + 5 + lo);
              } else if (!british && carLane) {
                solid(xv0, xv1, zE + lo * 0.17, 0.03, fade(PW, 0.55), r * 31 + 3 + lo);
              }
            }
            for (let cc = v0; cc <= v1; cc++) {
              const cx = sceneX(cc) + 0.5;
              const cell = game.cells[r][cc];
              const h1 = hsh(key(r, cc), 20 + lo);
              if (what === 'r' && step >= 0.1) {
                const crossing = cell.zebraKerb || cell.style === 'island';
                if (crossing || (plain.paving !== false && hiMat !== 'grass' && h1 < 0.045)) {
                  // a dropped kerb: the stones dip to the road, with blister paving behind
                  const wd = cell.zebraKerb ? 0.5 : 0.36;
                  const za = zE;
                  const zb = zE + lo * 0.12;
                  const yb = bot + 0.006;
                  const A = [cx - wd, top + 0.003, za];
                  const B = [cx + wd, top + 0.003, za];
                  const C = [cx + wd, yb, zb];
                  const D = [cx - wd, yb, zb];
                  const uv = [[A[0] * KU, KB.top.a], [B[0] * KU, KB.top.a], [B[0] * KU, KB.top.b], [A[0] * KU, KB.top.b]];
                  if (lo > 0) kerbs.quad(D, C, B, A, uv[3], uv[2], uv[1], uv[0], DROP);
                  else kerbs.quad(A, B, C, D, uv[0], uv[1], uv[2], uv[3], DROP);
                  decal(1, 'tactile', cx, zE - lo * (kw + 0.25), wd * 2, 0.28, { y: top, tint: tactileTint });
                } else if (h1 < 0.3) {
                  decal(2, 'grate', sceneX(cc) + 0.2 + hsh(key(r, cc), 22) * 0.6, zE + lo * 0.068, 0.27, 0.125, { y: bot });
                } else if (americas && hsh(key(r, cc >> 2), 23 + lo) < 0.3) {
                  // a stretch of kerb painted yellow
                  decal(1, 'line1', cx, zE - lo * kw * 0.5, 1, kw * 1.7, { y: top, tint: fade(YEL, 0.85) });
                }
                if (hiMat === 'grass' && h1 > 0.62) {
                  decal(0, 'leaves', cx + (h1 - 0.8) * 0.5, zE + lo * 0.14, 0.5, 0.3, { y: bot, tint: grey(1, 0.85), rot: h1 * 9 });
                }
                if (wet > 0.3 && hsh(key(r, cc), 24 + lo) < 0.2) {
                  decal(0, 'puddle', cx, zE + lo * 0.2, 0.55 + h1 * 0.4, 0.3, { y: bot, tint: grey(1, 0.5 * wet + 0.2), rot: (h1 - 0.5) * 0.3 });
                }
              } else if (what === 'w') {
                // mooring rings and the bases of old bollards along the water's edge
                if (h1 < 0.26) decal(2, 'ring', cx, zE - lo * 0.33, 0.2, 0.2, { y: top, flipV: lo > 0 });
                else if (h1 < 0.5) decal(2, 'bbase', cx + 0.2, zE - lo * 0.31, 0.2, 0.2, { y: top });
              }
            }
          }
        }
        s0 = c;
      }
    }
    // between neighbouring cells of different height in the same row (bridges, islands, alleys)
    for (let c = Math.max(1, cA - 1); c <= Math.min(GRID_W - 1, cB + 2); c++) {
      const a = sf[r][c - 1];
      const e = sf[r][c];
      if (Math.abs(a.y - e.y) < 0.01) continue;
      const hiLeft = a.y > e.y;
      const hi = hiLeft ? a : e;
      const low = hiLeft ? e : a;
      const lo = hiLeft ? 1 : -1; // points from the higher cell towards the lower
      const x = sceneX(c);
      const top = hi.y;
      const bot = low.y;
      const step = top - bot;
      const water = low.mat === 'water';
      const kw = water ? 0.14 : step < 0.1 ? 0.05 : 0.1;
      stripZ(kerbs, x, x - lo * kw, z0, z1, top + 0.0026, KB.top, step < 0.1 ? LOWK : WHITE);
      if (water) faceZ(walls, x, z0, z1, bot - 0.05, top, lo, 0.25, -0.12, 1);
      else faceZ(kerbs, x, z0, z1, bot, top, lo, KU, KB.face.b, KB.face.a);
      if (low.k === 'road' && step >= 0.1) stripZ(kerbs, x, x + lo * 0.1, z0, z1, bot + 0.003, KB.gut);
      if (water) {
        decal(0, 'grad', x + lo * 0.22, (z0 + z1) / 2, d, 0.44, { y: bot, tint: DEEP, rot: Math.PI / 2, flipV: lo > 0 });
        decal(1, 'foam', x + lo * 0.035, (z0 + z1) / 2, d, 0.07, { y: bot, tint: grey(1, 0.4), rot: Math.PI / 2 });
      } else if (step >= 0.1) {
        decal(0, 'softband', x + lo * 0.075, (z0 + z1) / 2, d, 0.26, { y: bot, tint: SHADOW, rot: Math.PI / 2 });
        if (low.k === 'road' && hsh(key(r, c), 26) < 0.3) decal(2, 'grate', x + lo * 0.068, z0 + d * (0.3 + hsh(key(r, c), 27) * 0.4), 0.27, 0.125, { y: bot, rot: Math.PI / 2 });
      }
    }
  }

  // ---- lanes: lines, symbols, wheel tracks ----
  for (let r = 0; r < R; r++) {
    const info = game.rows[r];
    if (info.kind !== 'lane' || !info.lane) continue;
    const lane = info.lane;
    const z0 = r * d;
    const z1 = z0 + d;
    const zc = z0 + d / 2;
    const bikeL = lane.surface === 'bike';
    const busL = lane.surface === 'bus';
    const above = r > 0 ? game.rows[r - 1] : null;
    if (above && above.kind === 'lane' && above.lane) {
      const A = above.lane;
      const aBike = A.surface === 'bike';
      const aBus = A.surface === 'bus';
      if (lane.express || A.express) {
        // an express lane carries its own yellow edges
      } else if (aBike && bikeL) {
        dashes(z0, r * 53, 0.5, 0.24, 0.04);
      } else if (aBike !== bikeL) {
        solid(xa, xb, z0, 0.07, fade(PW, 0.9), r * 53);
      } else if (aBus !== busL) {
        solid(xa, xb, z0, 0.08, fade(PW, 0.88), r * 53);
      } else if (A.dir === lane.dir && !above.twoWay && !info.twoWay) {
        dashes(z0, r * 53);
      } else {
        const cc = americas ? fade(YEL, 0.95) : fade(PW, 0.9);
        solid(xa, xb, z0 - 0.05, 0.036, cc, r * 53);
        solid(xa, xb, z0 + 0.05, 0.036, cc, r * 53 + 2);
      }
    }
    // tyres polish and darken two tracks; cycles a single one
    for (let c = cA; c <= cB; c += 4) {
      const xs = sceneX(c);
      const xe = Math.min(xb, xs + 4);
      const a = 0.1 + hsh(key(r, c), 30) * 0.14;
      if (bikeL) {
        if (!info.twoWay) decal(0, 'softband', (xs + xe) / 2, zc, xe - xs, 0.2, { tint: [0, 0, 0, a * 0.6] });
      } else {
        decal(0, 'softband', (xs + xe) / 2, zc - 0.19, xe - xs, 0.2, { tint: [0, 0, 0, a] });
        decal(0, 'softband', (xs + xe) / 2, zc + 0.19, xe - xs, 0.2, { tint: [0, 0, 0, a] });
      }
    }
    if (info.twoWay) {
      // a two-way cycle track: centre line, edge lines, and symbols facing each way
      dashes(zc, r * 53 + 9, 0.5, 0.24, 0.04);
      solid(xa, xb, z0 + 0.16, 0.035, fade(PW, 0.8), r * 53 + 11);
      solid(xa, xb, z1 - 0.16, 0.035, fade(PW, 0.8), r * 53 + 13);
    }
    if (lane.express) {
      solid(xa, xb, z0 + 0.075, 0.05, fade(YEL, 0.95), r * 53 + 15);
      solid(xa, xb, z1 - 0.075, 0.05, fade(YEL, 0.95), r * 53 + 17);
    }
    // symbols and arrows, one to a group of cells
    const every = lane.express ? 2 : bikeL ? 5 : busL ? 7 : 6;
    for (let g = Math.floor(cA / every); g * every <= cB; g++) {
      const c = g * every + ((hsh(g, r * 7 + 40) * (every - 1)) | 0);
      if (c < cA || c > cB) continue;
      const x = sceneX(c) + 0.5;
      const k = hsh(g, r * 7 + 41);
      if (lane.express) {
        decal(1, 'chev', x, zc, 0.5, Math.min(0.32, d * 0.3), { tint: fade(YEL, 0.5 + k * 0.3), flipU: lane.dir < 0 });
      } else if (bikeL && info.twoWay) {
        const off = Math.min(0.3, d * 0.26);
        for (const side of [-1, 1]) {
          const dir = side < 0 ? lane.dir : -lane.dir; // the half at -off * dir carries the lane's own direction
          const z = zc + side * off * lane.dir;
          const xs = x + side * 1.2;
          decal(1, 'bike', xs, z, 0.34, 0.34, { tint: fade(PW, 0.8), flipU: dir < 0 });
          decal(1, 'arrow', xs + dir * 0.46, z, 0.34, 0.17, { tint: fade(PW, 0.75), flipU: dir < 0 });
        }
      } else if (bikeL) {
        decal(1, 'bike', x, zc, 0.44, 0.44, { tint: fade(PW, 0.62 + k * 0.25), flipU: lane.dir < 0 });
        decal(1, 'arrow', x + lane.dir * 0.56, zc, 0.4, 0.2, { tint: fade(PW, 0.6 + k * 0.25), flipU: lane.dir < 0 });
      } else if (busL) {
        decal(1, 'bus', x, zc, 0.96, 0.44, { tint: fade(PW, 0.6 + k * 0.25) });
        decal(1, 'arrow', x + lane.dir * 1.15, zc, 0.6, 0.3, { tint: fade(PW, 0.5 + k * 0.25), flipU: lane.dir < 0 });
      } else {
        decal(1, 'arrow', x, zc, 0.72, 0.36, { tint: fade(PW, 0.32 + k * 0.38), flipU: lane.dir < 0 });
      }
    }
  }

  // ---- scattered detail, cell by cell ----
  const CRACKS = ['crack1', 'crack2', 'crack3'];
  for (let r = 0; r < R; r++) {
    const z0 = r * d;
    const zc = z0 + d / 2;
    const info = game.rows[r];
    for (let c = cA; c <= cB; c++) {
      const s = sf[r][c];
      const cell = game.cells[r][c];
      const kc = key(r, c);
      const p = hsh(kc, 50);
      const q = hsh(kc, 51);
      const q2 = hsh(kc, 52);
      const x = sceneX(c) + 0.18 + q * 0.64;
      const z = z0 + d * (0.2 + q2 * 0.6);
      const y = s.y;
      if (cell.zebra) {
        // the bars of a crossing lie along the traffic, two to a lane
        for (const f of [0.25, 0.75]) decal(1, 'zbar', sceneX(c) + 0.5, z0 + d * f, 1, d * 0.27, { tint: fade(PW, 0.92), flipU: q > 0.5, flipV: f > 0.5 });
        continue;
      }
      if (s.mat === 'road' || s.mat === 'bus' || s.mat === 'bike') {
        const small = s.mat === 'bike' ? 0.7 : 1;
        const t1 = 0.08 + 0.13 * worn;
        const t2 = t1 + 0.09 * worn;
        if (p < 0.08) decal(2, q > 0.4 ? 'manhole' : 'manhole2', x, z, 0.3 * small, 0.3 * small, { rot: q > 0.4 ? q * 6 : 0 });
        else if (p < t1) decal(2, CRACKS[(q * 3) | 0], x, z, (0.9 + q2 * 0.7) * small, (0.45 + q * 0.3) * small, { rot: (q2 - 0.5) * 1.4, tint: grey(1, 0.4 + q * 0.35), flipU: q2 > 0.5, flipV: q > 0.5 });
        else if (p < t2) decal(0, q > 0.5 ? 'patch1' : 'patch2', x, zc + (q2 - 0.5) * d * 0.3, (0.8 + q * 0.6) * small, (0.4 + q2 * 0.22) * small, { rot: (q - 0.5) * 0.1, tint: grey(1, 0.6 + q2 * 0.3), flipU: q2 > 0.5 });
        else if (p < t2 + 0.09 && s.mat !== 'bike') decal(0, 'oil', x, zc + (q2 - 0.5) * 0.1, 0.35 + q * 0.35, 0.3 + q2 * 0.25, { rot: q * 6, tint: grey(1, 0.3 + q2 * 0.35) });
        else if (p < t2 + 0.13 && s.mat !== 'bike' && info.lane) decal(0, 'tyre', x, zc, 1.3, 0.48, { tint: grey(1, 0.3 + q * 0.3), flipU: info.lane.dir < 0 });
        else if (p < t2 + 0.17) decal(2, 'cover', x, z, 0.15, 0.15);
      } else if (s.mat === 'cobble') {
        if (p < 0.08) decal(2, 'manhole', x, z, 0.32, 0.32, { rot: q * 6 });
        else if (p < 0.13) decal(0, 'patch1', x, z, 0.6 + q * 0.5, 0.36 + q2 * 0.2, { rot: (q - 0.5) * 0.3, tint: grey(1, 0.55) });
        else if (p < 0.3) decal(0, 'oil', x, z, 0.4 + q * 0.4, 0.35 + q2 * 0.3, { rot: q * 6, tint: grey(1, 0.3 + q2 * 0.3) });
        else if (p < 0.4) decal(2, 'cover', x, z, 0.16, 0.16);
        else if (p < 0.52) decal(0, 'dot', x, z, 0.9, 0.7, { tint: [1, 0.96, 0.9, 0.07] }); // a patch worn pale
      } else if (s.mat === 'grass') {
        if (p < 0.4) decal(1, 'daisies', x, z, 0.4 + q * 0.2, 0.4 + q * 0.2, { rot: q * 6 });
        else if (p < 0.56) decal(0, 'worn', x, z, 0.6 + q * 0.4, 0.4 + q2 * 0.2, { rot: (q - 0.5) * 0.5, tint: grey(1, 0.6 + q * 0.3) });
        else if (p < 0.7) decal(1, 'leaves', x, z, 0.45, 0.45, { rot: q * 6 });
        if (q2 < 0.3) decal(1, 'daisies', sceneX(c) + 0.5 + (p - 0.5) * 0.7, z0 + d * (0.25 + p * 0.5), 0.3, 0.3, { rot: p * 6, flipU: true });
      } else if (s.mat === 'water') {
        if (p < 0.55) decal(1, 'ripple', x, z, 0.45 + q * 0.3, 0.2 + q * 0.12, { y, tint: grey(1, 0.22 + q2 * 0.25), flipU: q > 0.5, flipV: q2 > 0.5 });
      } else if (s.mat === 'alley') {
        if (cell.k !== 'walk') continue;
        // a drain channel down the middle of the alley
        const up = r > 0 && game.cells[r - 1][c].style === 'alley';
        const dn = r < R - 1 && game.cells[r + 1][c].style === 'alley';
        if (up || dn) solidZ(sceneX(c) + 0.5, z0, z0 + d, 0.05, [0.12, 0.1, 0.08, 0.45], y);
        else solid(sceneX(c), sceneX(c) + 1, zc, 0.05, [0.12, 0.1, 0.08, 0.45], 61, y);
        if (p < 0.35) decal(2, 'grate', sceneX(c) + 0.5, z, 0.16, 0.09, { y, rot: up || dn ? 0 : Math.PI / 2 });
        else if (p < 0.6) decal(0, 'oil', x, z, 0.4, 0.35, { y, rot: q * 6, tint: grey(1, 0.22) });
      } else if (cell.k === 'walk') {
        if (plain.paving === false && s.mat === 'pave') continue;
        // pavements, quays, promenades, piazzas, bridges
        if (p < 0.07) decal(2, 'coverR', x, z, 0.2, 0.2, { y });
        else if (p < 0.12) decal(2, 'cover', x, z, 0.13, 0.13, { y });
        else if (p < 0.26) decal(0, 'oil', x, z, 0.4 + q * 0.4, 0.3 + q2 * 0.3, { y, rot: q * 6, tint: grey(1, 0.05 + q2 * 0.07) });
        else if (p < 0.34) decal(2, CRACKS[(q * 3) | 0], x, z, 0.7, 0.35, { y, rot: (q2 - 0.5) * 2, tint: grey(1, 0.22 + q * 0.16) });
        else if (p < 0.44) decal(1, 'leaves', x, z, 0.4, 0.4, { y, rot: q * 6, tint: grey(1, 0.8) });
        else if (wet > 0.3 && p < 0.56) decal(0, 'puddle', x, z, 0.5 + q * 0.3, 0.3 + q2 * 0.15, { y, tint: grey(1, 0.3 + 0.4 * wet), rot: (q - 0.5) * 0.4 });
      }
    }
  }

  // ---- solid things on cells the walker cannot use: hedges, planters ----
  const flowerCols = [city.stamp || '#d9534f', '#fff6c8', '#ffffff', '#f2a7c0'];
  for (let r = 0; r < R; r++) {
    const z0 = r * d;
    const z1 = z0 + d;
    const zc = (z0 + z1) / 2;
    const row = game.cells[r];
    let run = null;
    const flush = (c) => {
      if (!run) return;
      const style = run.style;
      const c0 = run.c;
      run = null;
      if (plain[style] === false) return;
      const x0 = sceneX(c0);
      const x1 = sceneX(c);
      const w = x1 - x0 - 0.16;
      const cx = (x0 + x1) / 2;
      const rng = mulberry(seed + c0 * 17 + r * 131);
      if (style === 'hedge') {
        // a clipped hedge in a stone-edged bed, with flowers along the top
        const dep = Math.min(0.62, d * 0.62);
        const hh = 0.36 + rng() * 0.07;
        b.add(G.box(w + 0.1, 0.03, dep + 0.1, { base: true }), '#d2cabb', { at: [cx, PAVE_H, zc] });
        b.add(G.box(w + 0.03, 0.02, dep + 0.03, { base: true }), '#5b4838', { at: [cx, PAVE_H + 0.03, zc] });
        b.add(G.rbox(w, hh, dep, 0.11, { base: true }), '#2a5e31', { at: [cx, PAVE_H + 0.03, zc], to: '#58a04b' });
        for (let i = 0; i < w * 2.6; i++) {
          b.add(G.ico(0.1 + rng() * 0.05, 0), '#4b9342', {
            at: [cx - w / 2 + 0.16 + rng() * (w - 0.32), PAVE_H + hh - 0.01, zc - dep * 0.26 + rng() * dep * 0.52],
            scale: [1.4, 0.45, 1.1], rot: [0, rng() * 3, 0], to: '#6fb558', mat: 'flat',
          });
        }
        for (let i = 0; i < w * 5; i++) {
          b.add(G.ico(0.032, 0), flowerCols[(rng() * 3) | 0], { at: [cx - w / 2 + 0.15 + rng() * (w - 0.3), PAVE_H + hh + 0.035 + rng() * 0.02, zc - dep * 0.36 + rng() * dep * 0.72], mat: 'flat' });
        }
      } else if (style === 'planter') {
        // a long concrete trough of shrubs, kept low so the lanes behind stay in view
        const dep = Math.min(0.56, d * 0.52);
        b.add(G.rbox(w, 0.13, dep, 0.035, { base: true }), '#a9a294', { at: [cx, PAVE_H, zc], to: '#c9c2b3' });
        b.add(G.box(w - 0.08, 0.012, dep - 0.08, { base: true }), '#4f3d2f', { at: [cx, PAVE_H + 0.13, zc] });
        for (let x = x0 + 1; x < x1 - 0.5; x += 1) b.add(G.box(0.012, 0.11, dep + 0.006, { base: true }), '#8e887b', { at: [x, PAVE_H + 0.005, zc] });
        b.add(G.rbox(w - 0.1, 0.075, dep - 0.1, 0.035, { base: true }), '#2c6233', { at: [cx, PAVE_H + 0.135, zc], to: '#4c9443' });
        for (let i = 0; i < w * 4.2; i++) {
          const rr = 0.09 + rng() * 0.04;
          b.add(G.ico(rr, 0), rng() > 0.5 ? '#2f6a36' : '#3f7d3c', {
            at: [cx - w / 2 + 0.16 + rng() * (w - 0.32), PAVE_H + 0.16 + rr * 0.2, zc + (rng() - 0.5) * (dep - 0.24)],
            scale: [1.35, 0.5, 1.1], rot: [0, rng() * 3, 0], to: '#6cb152', mat: 'flat',
          });
        }
        for (let i = 0; i < w * 2.5; i++) {
          b.add(G.ico(0.028, 0), flowerCols[(rng() * 4) | 0], { at: [cx - w / 2 + 0.16 + rng() * (w - 0.32), PAVE_H + 0.225 + rng() * 0.02, zc + (rng() - 0.5) * (dep - 0.2)], mat: 'flat' });
        }
      }
    };
    for (let c = Math.max(0, cA - 2); c <= Math.min(GRID_W, cB + 3); c++) {
      const cell = c < GRID_W ? row[c] : null;
      const style = cell && (cell.style === 'hedge' || cell.style === 'planter') ? cell.style : null;
      // hedges and troughs are cut into lengths so that they look built, not extruded
      if (run && (style !== run.style || c % 6 === 0)) flush(c);
      if (style && !run) run = { c, style };
    }
    flush(Math.min(GRID_W, cB + 3));

    for (let c = cA; c <= cB; c++) {
      const cell = row[c];
      const fx = sceneX(c) + 0.5;
      if (cell.style === 'fountain' && drawn(cell) && plain.fountain !== false) {
        // an eight-sided basin, a bowl on a baluster, a jet
        const y0 = 0.06;
        const stoneC = '#e4d8be';
        b.add(G.cyl(0.44, 0.46, 0.035, 8, { base: true }), '#cdbf9f', { at: [fx, y0, zc], rot: [0, Math.PI / 8, 0] });
        b.add(G.cyl(0.4, 0.42, 0.13, 8, { base: true }), stoneC, { at: [fx, y0 + 0.035, zc], rot: [0, Math.PI / 8, 0], to: '#f1e8d2' });
        b.add(G.cyl(0.34, 0.34, 0.02, 8, { base: true }), '#5fb0d6', { at: [fx, y0 + 0.155, zc], rot: [0, Math.PI / 8, 0], mat: 'glass' });
        b.add(G.torus(0.37, 0.028, 5, 8), '#f1e8d2', { at: [fx, y0 + 0.165, zc], rot: [Math.PI / 2, 0, Math.PI / 8] });
        b.add(G.lathe([[0.085, 0], [0.06, 0.03], [0.035, 0.1], [0.05, 0.15], [0.17, 0.2], [0.18, 0.225], [0.04, 0.225]], 10), stoneC, { at: [fx, y0 + 0.16, zc], to: '#f4ecd8' });
        b.add(G.cyl(0.15, 0.15, 0.008, 10, { base: true }), '#74c0e0', { at: [fx, y0 + 0.385, zc], mat: 'glass' });
        b.add(G.cone(0.022, 0.085, 6, { base: true }), '#e9f6fb', { at: [fx, y0 + 0.39, zc], mat: 'glow' });
      }
      if (cell.style === 'monument' && drawn(cell) && plain.monument !== false) {
        // stepped base, a slender column, something gilded on top
        b.add(G.cyl(0.4, 0.43, 0.06, 8, { base: true }), '#cfc3a8', { at: [fx, PAVE_H, zc], rot: [0, Math.PI / 8, 0] });
        b.add(G.cyl(0.3, 0.33, 0.07, 8, { base: true }), '#dbcfb5', { at: [fx, PAVE_H + 0.06, zc], rot: [0, Math.PI / 8, 0] });
        b.add(G.rbox(0.3, 0.2, 0.3, 0.02, { base: true }), '#e6dbc2', { at: [fx, PAVE_H + 0.13, zc], to: '#f0e7d2' });
        b.add(G.box(0.36, 0.03, 0.36, { base: true }), '#d4c8ad', { at: [fx, PAVE_H + 0.33, zc] });
        b.add(G.cyl(0.045, 0.058, 0.95, 10, { base: true }), '#e9dfc8', { at: [fx, PAVE_H + 0.36, zc], to: '#f6efdc' });
        b.add(G.box(0.15, 0.04, 0.15, { base: true }), '#d9cdb2', { at: [fx, PAVE_H + 1.31, zc] });
        b.add(G.sphere(0.055, 10, 8), '#e2b84a', { at: [fx, PAVE_H + 1.4, zc], mat: 'metal' });
        b.add(G.cone(0.03, 0.12, 8, { base: true }), '#e2b84a', { at: [fx, PAVE_H + 1.44, zc], mat: 'metal' });
      }
    }
  }

  // ---- Rome's blocks: low houses under tiled roofs, cut into buildings of differing size ----
  if (plain.palazzo !== false) {
    const used = new Set();
    const pA = Math.max(0, cA - 1);
    const pB = Math.min(GRID_W - 1, cB + 1);
    const free = (r, c) => r < R && c < GRID_W && game.cells[r][c].style === 'palazzo' && !used.has(key(r, c));
    const WALLS = ['#e6b98a', '#edc9a0', '#d99f78', '#f0d5a8', '#e3a983', '#d8b48c', '#efc2a0', '#e9d3b0'];
    const SHUT = ['#5d7a52', '#7a5a3c', '#4f6a78', '#8a4a3a'];
    for (let r = 0; r < R; r++) {
      // the whole grid is divided the same way on every screen; only what can be seen is built
      for (let c = 0; c < GRID_W; c++) {
        if (!free(r, c)) continue;
        const rng = mulberry(seed * 3 + r * 131 + c * 7);
        const want = 1 + ((rng() * 3) | 0);
        let cw = 1;
        while (cw < want && free(r, c + cw)) cw++;
        let ch = 1;
        if (rng() < 0.5) {
          let ok = true;
          for (let k = 0; k < cw && ok; k++) ok = free(r + 1, c + k);
          if (ok) ch = 2;
        }
        for (let dr = 0; dr < ch; dr++) for (let dc = 0; dc < cw; dc++) used.add(key(r + dr, c + dc));
        if (c + cw <= pA || c > pB) continue;

        const x0 = sceneX(c) + 0.025;
        const x1 = sceneX(c + cw) - 0.025;
        const z0 = r * d + 0.025;
        const z1 = (r + ch) * d - 0.025;
        const W = x1 - x0;
        const D = z1 - z0;
        const cx = (x0 + x1) / 2;
        const zc = (z0 + z1) / 2;
        const base = 0.03;
        const wallH = 0.17 + rng() * 0.08;
        const rise = 0.08 + rng() * 0.04;
        const wall = WALLS[(rng() * WALLS.length) | 0];
        const top = base + wallH;
        b.add(G.box(W, wallH, D, { base: true }), shade(wall, 0.86), { at: [cx, base, zc], to: wall });
        b.add(G.box(W + 0.03, 0.016, D + 0.03, { base: true }), '#f3e7d0', { at: [cx, top - 0.004, zc] });
        // windows with shutters, and a door, on the side the camera sees
        const shut = SHUT[(rng() * SHUT.length) | 0];
        const wy = base + wallH * 0.52;
        const wh = Math.min(0.1, wallH * 0.42);
        const n = Math.max(2, Math.round(W / 0.34));
        const door = (rng() * n) | 0;
        for (let i = 0; i < n; i++) {
          const wx = x0 + (W * (i + 0.5)) / n;
          if (i === door && wallH > 0.2) {
            b.add(vquad(wx - 0.045, wx + 0.045, base, base + wallH * 0.62, z1 + 0.004), '#5a4030');
            continue;
          }
          b.add(vquad(wx - 0.03, wx + 0.03, wy - wh / 2, wy + wh / 2, z1 + 0.004), '#3f3a3a');
          b.add(vquad(wx - 0.055, wx - 0.03, wy - wh / 2, wy + wh / 2, z1 + 0.005), shut);
          b.add(vquad(wx + 0.03, wx + 0.055, wy - wh / 2, wy + wh / 2, z1 + 0.005), shut);
        }
        const ey = top + 0.012; // eaves
        if (rng() < 0.2 && cw * ch <= 2) {
          // a roof terrace behind a parapet: pots, and a parasol
          const pc = shade(wall, 1.06);
          b.add(G.box(W, 0.045, 0.03, { base: true }), pc, { at: [cx, ey, z0 + 0.015] });
          b.add(G.box(W, 0.045, 0.03, { base: true }), pc, { at: [cx, ey, z1 - 0.015] });
          b.add(G.box(0.03, 0.045, D, { base: true }), pc, { at: [x0 + 0.015, ey, zc] });
          b.add(G.box(0.03, 0.045, D, { base: true }), pc, { at: [x1 - 0.015, ey, zc] });
          b.add(quad(x0 + 0.03, x1 - 0.03, z0 + 0.03, z1 - 0.03, ey + 0.004), '#c2ad8e');
          for (let tx = x0 + 0.03 + 0.14; tx < x1 - 0.06; tx += 0.14) b.add(quad(tx - 0.005, tx + 0.005, z0 + 0.03, z1 - 0.03, ey + 0.0055), '#a8957a');
          for (let i = 0; i < 3; i++) {
            const px = x0 + 0.09 + rng() * (W - 0.18);
            const pz = rng() > 0.5 ? z0 + 0.09 : z1 - 0.09;
            b.add(G.cyl(0.03, 0.022, 0.035, 6, { base: true }), '#b5603f', { at: [px, ey, pz] });
            b.add(G.ico(0.04, 0), '#4f8f4a', { at: [px, ey + 0.06, pz], mat: 'flat' });
          }
          const ux = cx + (rng() - 0.5) * (W - 0.3);
          b.add(G.cyl(0.006, 0.006, 0.09, 5, { base: true }), '#f2f2f2', { at: [ux, ey, zc] });
          b.add(G.cone(0.09, 0.035, 8, { base: true }), ['#f4efe2', '#c8473a', '#3f7d5c'][(rng() * 3) | 0], { at: [ux, ey + 0.085, zc] });
          continue;
        }
        const k = 0.86 + rng() * 0.28;
        const tint = [k, k * (0.94 + rng() * 0.1), k * (0.9 + rng() * 0.14), 1];
        const tB = fade3(tint, 0.74);
        const tL = fade3(tint, 0.84);
        const tR = fade3(tint, 0.92);
        const o = 0.02; // overhang
        const ex0 = x0 - o, ex1 = x1 + o, ez0 = z0 - o, ez1 = z1 + o;
        const EW = ex1 - ex0;
        const ED = ez1 - ez0;
        const ry = ey + rise;
        const ridgeC = '#a9573b';
        if (EW >= ED) {
          const inset = (ED / 2) * (0.5 + rng() * 0.5);
          const rx0 = ex0 + inset, rx1 = ex1 - inset;
          const L = Math.hypot(ED / 2, rise);
          const Ls = Math.hypot(inset, rise);
          roofs.quad([ex0, ey, ez1], [ex1, ey, ez1], [rx1, ry, zc], [rx0, ry, zc], [ex0, 0], [ex1, 0], [rx1, L], [rx0, L], tint);
          roofs.quad([ex1, ey, ez0], [ex0, ey, ez0], [rx0, ry, zc], [rx1, ry, zc], [-ex1, 0], [-ex0, 0], [-rx0, L], [-rx1, L], tB);
          roofs.tri([ex0, ey, ez0], [ex0, ey, ez1], [rx0, ry, zc], [ez0, 0], [ez1, 0], [zc, Ls], tL);
          roofs.tri([ex1, ey, ez1], [ex1, ey, ez0], [rx1, ry, zc], [-ez1, 0], [-ez0, 0], [-zc, Ls], tR);
          if (rx1 - rx0 > 0.05) b.add(G.box(rx1 - rx0 + 0.02, 0.014, 0.026), ridgeC, { at: [(rx0 + rx1) / 2, ry + 0.002, zc] });
          for (let i = 0, m = rng() < 0.7 ? 1 : 2; i < m; i++) {
            const qx = rx0 + (rx1 - rx0) * rng();
            const qz = zc + ED * (0.12 + rng() * 0.12);
            b.add(G.box(0.06, rise + 0.02, 0.05, { base: true }), shade(wall, 0.94), { at: [qx, ey, qz] });
            b.add(G.box(0.075, 0.012, 0.065, { base: true }), '#8a4a34', { at: [qx, ey + rise + 0.02, qz] });
          }
        } else {
          const inset = (EW / 2) * (0.5 + rng() * 0.5);
          const rz0 = ez0 + inset, rz1 = ez1 - inset;
          const L = Math.hypot(EW / 2, rise);
          const Ls = Math.hypot(inset, rise);
          roofs.quad([ex0, ey, ez0], [ex0, ey, ez1], [cx, ry, rz1], [cx, ry, rz0], [ez0, 0], [ez1, 0], [rz1, L], [rz0, L], tL);
          roofs.quad([ex1, ey, ez1], [ex1, ey, ez0], [cx, ry, rz0], [cx, ry, rz1], [-ez1, 0], [-ez0, 0], [-rz0, L], [-rz1, L], tR);
          roofs.tri([ex0, ey, ez1], [ex1, ey, ez1], [cx, ry, rz1], [ex0, 0], [ex1, 0], [cx, Ls], tint);
          roofs.tri([ex1, ey, ez0], [ex0, ey, ez0], [cx, ry, rz0], [-ex1, 0], [-ex0, 0], [-cx, Ls], tB);
          if (rz1 - rz0 > 0.05) b.add(G.box(0.026, 0.014, rz1 - rz0 + 0.02), ridgeC, { at: [cx, ry + 0.002, (rz0 + rz1) / 2] });
          const qz = rz0 + (rz1 - rz0) * rng();
          const qx = cx + EW * (0.14 + rng() * 0.1) * (rng() > 0.5 ? 1 : -1);
          b.add(G.box(0.05, rise + 0.02, 0.06, { base: true }), shade(wall, 0.94), { at: [qx, ey, qz] });
          b.add(G.box(0.065, 0.012, 0.075, { base: true }), '#8a4a34', { at: [qx, ey + rise + 0.02, qz] });
        }
      }
    }
  }

  // ---- plain versions of the named features ----
  for (const f of game.features) {
    if (skip.has(f.id)) continue;
    const x0 = sceneX(f.c0);
    const x1 = sceneX(f.c1 + 1);
    const z0 = f.r0 * d;
    const z1 = (f.r1 + 1) * d;
    const cx = (x0 + x1) / 2;
    const zc = (z0 + z1) / 2;
    if (f.type === 'bridge') {
      // a stone bridge: arches in its sides, cutwaters in the stream, low open parapets with posts
      const st = '#cfc6b2';
      const len = z1 - z0;
      const arches = Math.max(1, f.r1 - f.r0 + 1);
      const span = len / arches;
      for (const side of [-1, 1]) {
        const x = side < 0 ? x0 : x1;
        const px = x - side * 0.045;
        b.add(G.box(0.05, 0.1, len + 0.36, { base: true }), st, { at: [px, PAVE_H, zc], to: '#ddd5c2' });
        b.add(G.box(0.085, 0.028, len + 0.4, { base: true }), '#e6dfcf', { at: [px, PAVE_H + 0.1, zc] });
        for (let i = 0; i <= arches; i++) {
          const z = z0 + i * span;
          b.add(G.box(0.1, 0.17, 0.1, { base: true }), '#d9d1bd', { at: [px, PAVE_H, z + (i === 0 ? -0.15 : i === arches ? 0.15 : 0)] });
          b.add(G.pyramid(0.12, 0.035, 0.12), '#e9e2d2', { at: [px, PAVE_H + 0.17, z + (i === 0 ? -0.15 : i === arches ? 0.15 : 0)] });
        }
        for (let i = 0; i < arches; i++) {
          const z = z0 + (i + 0.5) * span;
          // the shadowed mouth of the arch
          const sh = new THREE.Shape();
          const aw = span * 0.38;
          sh.moveTo(-aw, -0.02);
          sh.lineTo(-aw, 0.1);
          sh.absarc(0, 0.1, aw, Math.PI, 0, true);
          sh.lineTo(aw, -0.02);
          const ag = new THREE.ShapeGeometry(sh, 8);
          ag.scale(1, Math.min(1, 0.2 / aw), 1);
          ag.rotateY(side * Math.PI / 2);
          b.add(ag, '#262a30', { at: [x + side * 0.006, WATER_H, z] });
          // a pointed cutwater between arches
          if (i > 0) {
            const zz = z0 + i * span;
            const cw = new THREE.Shape();
            cw.moveTo(0, -0.11);
            cw.lineTo(0.2, 0);
            cw.lineTo(0, 0.11);
            const cg = new THREE.ExtrudeGeometry(cw, { depth: 0.2, bevelEnabled: false });
            cg.rotateX(-Math.PI / 2);
            if (side < 0) cg.rotateY(Math.PI);
            b.add(cg, '#bdb5a3', { at: [x, WATER_H - 0.02, zz], to: '#d2cab8' });
          }
        }
      }
      // a band of darker stone down each side of the walkway
      for (const side of [-1, 1]) solidZ(side < 0 ? x0 + 0.2 : x1 - 0.2, z0, z1, 0.04, [0.2, 0.17, 0.13, 0.4], PAVE_H);
    } else if (f.type === 'zebra') {
      // Belisha beacons at the four corners
      for (const x of [x0 - 0.1, x1 + 0.1]) {
        for (const z of [z0 - 0.3, z1 + 0.3]) {
          b.add(G.cyl(0.05, 0.06, 0.02, 8, { base: true }), '#2a2d31', { at: [x, PAVE_H, z] });
          for (let k = 0; k < 6; k++) b.add(G.cyl(0.02, 0.02, 0.14, 6, { base: true }), k % 2 ? '#f4f2ea' : '#1c1f23', { at: [x, PAVE_H + 0.02 + k * 0.14, z] });
          b.add(G.cyl(0.03, 0.03, 0.02, 8, { base: true }), '#1c1f23', { at: [x, PAVE_H + 0.86, z] });
          b.add(G.sphere(0.075, 12, 8), '#ffb52e', { at: [x, PAVE_H + 0.94, z], mat: 'glow' });
        }
      }
      // give-way lines on the approach of each lane, zig-zags along the kerbs either side
      for (let r = f.r0; r <= f.r1; r++) {
        const ln = game.rows[r].lane;
        if (!ln) continue;
        const gx = ln.dir > 0 ? x0 - 0.3 : x1 + 0.3;
        for (const t of [0.2, 0.5, 0.8]) decal(1, 'dash0', gx, (r + t) * d, d * 0.2, 0.2, { rot: Math.PI / 2, tint: fade(PW, 0.95) });
      }
      for (const z of [z0 + 0.3, z1 - 0.3]) {
        for (const [xs, xe] of [[x0 - 2.6, x0 - 0.6], [x1 + 0.6, x1 + 2.6]]) decal(1, 'zig', (xs + xe) / 2, z, xe - xs, 0.14, { tint: fade(PW, 0.9) });
      }
    } else if (f.type === 'deck') {
      // a raised cycle bridge: slab, kerbs, open railings, slim piers between the lanes
      const slab = '#aeb6bd';
      const w = x1 - x0;
      const len = z1 - z0;
      const rise = DECK_H - PAVE_H;
      const rl = Math.hypot(d, rise);
      const ang = Math.atan2(rise, d);
      const bikeT = grey(0.98);
      b.add(G.box(w, 0.1, len), slab, { at: [cx, DECK_H - 0.052, zc] });
      b.add(G.box(w - 0.5, 0.1, len), '#8f979e', { at: [cx, DECK_H - 0.14, zc] });
      S('bike').flat(x0 + 0.06, x1 - 0.06, z0, z1, DECK_H + 0.001, 0.25, bikeT);
      for (const end of [-1, 1]) {
        const za = end < 0 ? z0 - d : z1 + d; // foot of the ramp
        const zb = end < 0 ? z0 : z1;
        b.add(G.box(w, 0.1, rl), slab, { at: [cx, (DECK_H + PAVE_H) / 2 - 0.056 / Math.cos(ang), (za + zb) / 2], rot: [end < 0 ? -ang : ang, 0, 0] });
        const A = [x0 + 0.06, PAVE_H + 0.002, za];
        const B = [x1 - 0.06, PAVE_H + 0.002, za];
        const C = [x1 - 0.06, DECK_H + 0.002, zb];
        const D = [x0 + 0.06, DECK_H + 0.002, zb];
        const uA = [A[0] * 0.25, 0], uB = [B[0] * 0.25, 0], uC = [B[0] * 0.25, rl * 0.25], uD = [A[0] * 0.25, rl * 0.25];
        if (end < 0) S('bike').quad(A, D, C, B, uA, uD, uC, uB, bikeT);
        else S('bike').quad(D, A, B, C, uD, uA, uB, uC, bikeT);
        // abutment under the top of the ramp
        b.add(G.box(w - 0.1, DECK_H - 0.15, 0.12, { base: true }), '#9aa2a9', { at: [cx, 0, zb + end * 0.02], to: '#b4bbc1' });
      }
      const rail = '#e8eef2';
      for (const x of [x0 + 0.03, x1 - 0.03]) {
        b.add(G.box(0.06, 0.05, len, { base: true }), '#c9d0d6', { at: [x, DECK_H, zc] });
        for (const hy of [0.12, 0.2]) b.add(G.box(0.016, 0.016, len), rail, { at: [x, DECK_H + hy, zc], mat: 'metal' });
        const posts = Math.max(2, Math.round(len / 0.5));
        for (let i = 0; i <= posts; i++) b.add(G.box(0.02, 0.2, 0.02, { base: true }), rail, { at: [x, DECK_H, z0 + (len * i) / posts], mat: 'metal' });
        for (const end of [-1, 1]) {
          const zm = end < 0 ? z0 - d / 2 : z1 + d / 2;
          const ym = (DECK_H + PAVE_H) / 2;
          for (const hy of [0.12, 0.2]) b.add(G.box(0.016, 0.016, rl), rail, { at: [x, ym + hy, zm], rot: [end < 0 ? -ang : ang, 0, 0], mat: 'metal' });
          for (let i = 0; i < 3; i++) {
            const t = (i + 0.5) / 3;
            const z = end < 0 ? z0 - d + d * t : z1 + d - d * t;
            b.add(G.box(0.02, 0.2, 0.02, { base: true }), rail, { at: [x, PAVE_H + rise * t, z], mat: 'metal' });
          }
        }
      }
      // piers stand on the lines between lanes, where nothing drives
      for (let r = f.r0 + 1; r <= f.r1; r += 2) {
        const z = r * d;
        for (const x of [x0 + 0.14, x1 - 0.14]) b.add(G.cyl(0.045, 0.055, DECK_H - 0.18, 8, { base: true }), '#97a0a8', { at: [x, 0, z], to: '#b7bec4' });
        b.add(G.box(w - 0.1, 0.07, 0.16), '#a3abb2', { at: [cx, DECK_H - 0.215, z] });
      }
      // the paint of a two-way cycle track
      const pitch = 0.5;
      for (let z = z0 + 0.1; z < z1 - 0.2; z += pitch) decal(1, 'dash1', cx, z + 0.12, 0.24, 0.08, { y: DECK_H, rot: Math.PI / 2, tint: fade(PW, 0.9) });
      for (const x of [x0 + 0.12, x1 - 0.12]) solidZ(x, z0, z1, 0.03, fade(PW, 0.8), DECK_H);
      const cols = f.c1 - f.c0 + 1;
      for (let i = 0; i < cols; i++) {
        const sx = x0 + i + 0.5;
        const away = i > 0; // the right-hand side rides away from the camera
        for (let z = z0 + d * (i ? 1.5 : 3); z < z1 - 0.6; z += d * 3) {
          decal(1, 'bike', sx, z, 0.36, 0.36, { y: DECK_H, rot: away ? -Math.PI / 2 : Math.PI / 2, tint: fade(PW, 0.8) });
          decal(1, 'arrow', sx, z + (away ? -0.5 : 0.5), 0.36, 0.18, { y: DECK_H, rot: away ? -Math.PI / 2 : Math.PI / 2, tint: fade(PW, 0.75) });
        }
      }
    } else if (f.type === 'piazza') {
      // an inlaid oval in the paving, and a band of darker stone round the square
      decal(1, 'rose', cx, zc, Math.min(x1 - x0 - 0.3, 2.6), z1 - z0 - 0.3, { y: 0.06, tint: grey(1, 0.9) });
      const bt = [0.3, 0.24, 0.16, 0.5];
      for (const z of [z0 + 0.1, z1 - 0.1]) solid(x0 + 0.08, x1 - 0.08, z, 0.035, bt, 71, 0.06);
      for (const x of [x0 + 0.1, x1 - 0.1]) solidZ(x, z0 + 0.08, z1 - 0.08, 0.035, bt, 0.06);
    } else if (f.type === 'island') {
      // a refuge: a band of setts round the paving
      const bt = [0.2, 0.18, 0.15, 0.35];
      for (const x of [x0 + 0.06, x1 - 0.06]) solidZ(x, z0 + 0.12, z1 - 0.12, 0.04, bt, PAVE_H);
    }
  }

  // ---- ground beyond the far pavement, up to the sky wall ----
  const far = new THREE.Mesh(
    quad(XL - 20, XR + 20, FAR_Z - 2, 0, PAVE_H - 0.002),
    new THREE.MeshStandardMaterial({ color: env.ground || th.plaza, roughness: 0.95 }),
  );
  far.receiveShadow = true;
  group.add(far);

  // ---- materials and meshes ----
  let calls = 1;
  let tris = 2;
  const put = (batch, material, o = {}) => {
    if (!batch.p.length) return null;
    const mesh = new THREE.Mesh(batch.geometry(), material);
    mesh.receiveShadow = o.receive !== false;
    mesh.castShadow = !!o.cast;
    if (o.order) mesh.renderOrder = o.order;
    group.add(mesh);
    calls++;
    tris += batch.triangles;
    return mesh;
  };
  const std = (map, roughness, extra = {}) => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness, ...extra });
  const roadM = (color) => std(asphaltTex(color), 0.92 - wet * 0.7, { metalness: wet * 0.25 });
  const paveM = (kind, color) => std(paveTex(kind, color), 0.95 - wet * 0.5);
  const makers = {
    road: () => roadM(th.road),
    bike: () => roadM(th.cycle || '#3f6c9c'),
    bus: () => roadM('#8a4d46'),
    pave: () => paveM('pave', th.pave),
    plaza: () => paveM('plaza', th.plaza),
    quay: () => paveM('quay', shade(th.pave, 0.9)),
    malecon: () => paveM('malecon', shade(th.plaza, 1.02)),
    rambla: () => paveM('rambla', shade(th.plaza, 1.04)),
    bridge: () => paveM('bridge', shade(th.pave, 0.94)),
    grass: () => std(grassTex(th.grass), 1),
    cobble: () => paveM('cobble', '#67636a'),
    alley: () => paveM('alley', '#9a9187'),
    piazza: () => paveM('piazza', '#e0d3ba'),
    water: () => std(waterTex(env.water || '#3f7fa8'), 0.14, { metalness: 0.4 }),
  };
  let waterMesh = null;
  for (const [name, batch] of Object.entries(surf)) {
    const mesh = put(batch, (makers[name] || makers.pave)());
    if (name === 'water') waterMesh = mesh;
  }
  const offset = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 };
  put(kerbs, std(kerbTex(), 0.92 - wet * 0.4, offset));
  put(walls, std(wallTex(), 0.9));
  put(roofs, std(roofTex(), 0.85), { cast: true });

  // all the flat detail in one mesh, drawn in order: under the paint, the paint, over it
  const flatDetail = new Batch();
  for (const l of layers) {
    for (const name of ['p', 'n', 'u', 'c']) for (let i = 0; i < l[name].length; i++) flatDetail[name].push(l[name][i]);
  }
  put(flatDetail, std(atlasTex(), 0.88 - wet * 0.5, { transparent: true, depthWrite: false, metalness: wet * 0.15, ...offset }), { order: -1 });

  // the shimmer on the water: glints that drift one way under a mask that drifts the other
  let animate = null;
  if (waterMesh) {
    const base = waterMesh.material.map;
    const glint = glintTex();
    const mask = glintMaskTex();
    const shimmer = new THREE.Mesh(
      waterMesh.geometry,
      new THREE.MeshBasicMaterial({ map: glint, alphaMap: mask, transparent: true, depthWrite: false, opacity: 0.6 * (1 - night * 0.55), color: night > 0.5 ? '#ffe9b8' : '#ffffff' }),
    );
    shimmer.position.y = 0.004;
    shimmer.renderOrder = -2;
    group.add(shimmer);
    calls++;
    animate = (t) => {
      base.offset.set(t * 0.012, Math.sin(t * 0.21) * 0.01);
      glint.offset.set(-t * 0.03, t * 0.008);
      mask.offset.set(t * 0.021, -t * 0.013);
    };
    let driven = false;
    shimmer.onBeforeRender = () => {
      if (!driven) animate(performance.now() / 1000);
    };
    group.userData.update = (t) => {
      driven = true;
      animate(t);
    };
    animate(0);
  } else {
    group.userData.update = () => {};
  }

  const solidParts = b.build({ castShadow: true });
  solidParts.traverse((o) => {
    if (o.isMesh) {
      calls++;
      tris += o.geometry.attributes.position.count / 3;
    }
  });
  group.add(solidParts);
  group.userData.stats = { calls, triangles: Math.round(tris) };
  return group;
}
