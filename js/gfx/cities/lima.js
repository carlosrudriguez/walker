// Lima: a misty evening under the garua. Plaza Mayor (the Cathedral and the
// Archbishop's Palace with its carved wooden balconies) in the centre, the
// Costa Verde cliffs with the La Marina lighthouse and paragliders on the left,
// Cerro San Cristobal with its glowing cross and hillside houses on the right.

import { THREE, Bake, G, MAT, PROPS, canvasTex, flag, mulberry } from '../kit.js';
import { PAVE_H, DECK_H, deckY } from '../ground.js';
import { CENTER } from '../../world.js';
import { language, t } from '../../i18n.js';

const Y0 = PAVE_H;
const PITCH = (47 * Math.PI) / 180; // the game camera looks down at this angle
const CU = Math.cos(PITCH);
const SU = Math.sin(PITCH);
const WARM = '#ffbe62'; // sodium street light
const FOG = '#b9afb8';

const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (v) => {
  const k = Math.min(1, Math.max(0, v));
  return k * k * (3 - 2 * k);
};
const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

// ---------- geometry helpers ----------

function triGeo(arr) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(arr), 3));
  g.computeVertexNormals();
  return g;
}

const _d = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _up = new THREE.Vector3(0, 1, 0);
// a thin rod between two points
function rod(b, p, q, r, color, o = {}) {
  _d.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  const len = _d.length();
  if (len < 1e-5) return;
  _q.setFromUnitVectors(_up, _d.normalize());
  _e.setFromQuaternion(_q);
  b.add(G.cyl(o.r2 === undefined ? r : o.r2, r, len, o.seg || 5), color, {
    at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2],
    rot: [_e.x, _e.y, _e.z],
    mat: o.mat,
    to: o.to,
  });
}

function archPts(cx, y0, w, hs, n = 8) {
  const pts = [[cx - w / 2, y0], [cx + w / 2, y0]];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    pts.push([cx + (Math.cos(a) * w) / 2, y0 + hs + (Math.sin(a) * w) / 2]);
  }
  return pts;
}

const xf = (T) => (p) => [T.x + T.s * p[0], T.y + T.s * p[1], T.z + T.s * p[2]];

// Textured quads that share one atlas material (one draw call).
const _tint = new THREE.Color();
class TexBake {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.T = null; // optional { x, y, z, s }: draw a scaled copy somewhere else
  }

  quad(a, b, c, d, uv, tint) {
    if (this.T) [a, b, c, d] = [a, b, c, d].map(xf(this.T));
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    _tint.set(tint || '#ffffff');
    const [u0, v0, u1, v1] = uv;
    const vs = [a, b, c, a, c, d];
    const ts = [u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1];
    for (let i = 0; i < 6; i++) {
      this.p.push(vs[i][0], vs[i][1], vs[i][2]);
      this.n.push(nx, ny, nz);
      this.u.push(ts[i * 2], ts[i * 2 + 1]);
      this.c.push(_tint.r, _tint.g, _tint.b);
    }
  }

  // wall facing +z
  wallZ(x0, x1, y0, y1, z, uv, tint, tiles = 1) {
    const w = (x1 - x0) / tiles;
    for (let i = 0; i < tiles; i++) {
      const xa = x0 + i * w, xb = xa + w;
      this.quad([xa, y0, z], [xb, y0, z], [xb, y1, z], [xa, y1, z], uv, tint);
    }
  }

  // wall facing +x (dir 1) or -x (dir -1), z0 < z1
  wallX(x, z0, z1, y0, y1, uv, tint, tiles = 1, dir = 1) {
    const w = (z1 - z0) / tiles;
    for (let i = 0; i < tiles; i++) {
      const za = z0 + i * w, zb = za + w;
      if (dir > 0) this.quad([x, y0, zb], [x, y0, za], [x, y1, za], [x, y1, zb], uv, tint);
      else this.quad([x, y0, za], [x, y0, zb], [x, y1, zb], [x, y1, za], uv, tint);
    }
  }

  // front and both side walls of a block
  block(x0, x1, y0, y1, z0, z1, uv, tint, tx = 1, tz = 1) {
    this.wallZ(x0, x1, y0, y1, z1, uv, tint, tx);
    this.wallX(x0, z0, z1, y0, y1, uv, tint, tz, -1);
    this.wallX(x1, z0, z1, y0, y1, uv, tint, tz, 1);
  }

  build(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// Soft sprites: lamp halos, pools of light on the ground and sheets of mist.
class Sprites {
  constructor() {
    this.p = [];
    this.u = [];
    this.c = [];
    this.T = null;
  }

  quad(a, b, c, d, color, k, alpha = 1, uv = [0, 0, 1, 1]) {
    if (this.T) [a, b, c, d] = [a, b, c, d].map(xf(this.T));
    _tint.set(color);
    const [u0, v0, u1, v1] = uv;
    const vs = [a, b, c, a, c, d];
    const ts = [u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1];
    for (let i = 0; i < 6; i++) {
      this.p.push(vs[i][0], vs[i][1], vs[i][2]);
      this.u.push(ts[i * 2], ts[i * 2 + 1]);
      this.c.push(_tint.r * k, _tint.g * k, _tint.b * k, alpha);
    }
  }

  // a sheet that faces the game camera
  sheet(x, y, z, rw, rh, color, k, alpha, uv) {
    this.quad(
      [x - rw, y - rh * CU, z + rh * SU], [x + rw, y - rh * CU, z + rh * SU],
      [x + rw, y + rh * CU, z - rh * SU], [x - rw, y + rh * CU, z - rh * SU], color, k, alpha, uv,
    );
  }

  halo(x, y, z, r, color = WARM, k = 0.5) {
    // nudged towards the camera so a wall behind the lamp does not cut it
    this.sheet(x, y + r * 0.55 * SU, z + r * 0.55 * CU, r, r, color, k);
  }

  pool(x, y, z, r, color = WARM, k = 0.3, rz = r) {
    this.quad([x - r, y, z + rz], [x + r, y, z + rz], [x + r, y, z - rz], [x - r, y, z - rz], color, k);
  }

  build(material, order) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 4));
    const mesh = new THREE.Mesh(g, material);
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    return mesh;
  }
}

// ---------- textures ----------

const AS = 1024;
const REG = {
  portal: [0, 0, 352, 704],
  palace: [352, 0, 672, 448],
  balcony: [352, 448, 256, 144],
  balcSide: [608, 448, 80, 144],
  door: [688, 448, 144, 256],
  colA: [0, 704, 192, 320],
  colB: [192, 704, 192, 320],
  modern: [384, 704, 192, 320],
  mural: [576, 704, 448, 192],
  mural2: [576, 896, 448, 128],
  casona: [832, 448, 192, 256],
  clock: [352, 596, 100, 100],
};
function uvOf([x, y, w, h], pad = 1) {
  return [(x + pad) / AS, 1 - (y + h - pad) / AS, (x + w - pad) / AS, 1 - (y + pad) / AS];
}

function archPath(k, cx, yBase, w, hSpring) {
  k.beginPath();
  k.moveTo(cx - w / 2, yBase);
  k.lineTo(cx - w / 2, yBase - hSpring);
  k.arc(cx, yBase - hSpring, w / 2, Math.PI, Math.PI * 2);
  k.lineTo(cx + w / 2, yBase);
  k.closePath();
}

function speckle(c, X, Y, W, H, seed, n, light, dark) {
  const rng = mulberry(seed);
  for (let i = 0; i < n; i++) {
    c.fillStyle = rng() > 0.5 ? light : dark;
    const s = 2 + rng() * 5;
    c.fillRect(X + rng() * (W - s), Y + rng() * (H - s), s, s * (0.5 + rng()));
  }
}

function lattice(k, em, x0, y0, w, h, step = 6.5) {
  const g = k.createLinearGradient(0, y0, 0, y0 + h);
  g.addColorStop(0, '#ffd27e');
  g.addColorStop(1, '#f39a3c');
  k.fillStyle = g;
  k.fillRect(x0, y0, w, h);
  k.save();
  k.beginPath();
  k.rect(x0, y0, w, h);
  k.clip();
  k.strokeStyle = em ? '#000' : '#3a2014';
  k.lineWidth = step * 0.36;
  for (let d = -h; d < w + h; d += step) {
    k.beginPath();
    k.moveTo(x0 + d, y0);
    k.lineTo(x0 + d + h, y0 + h);
    k.moveTo(x0 + d + h, y0);
    k.lineTo(x0 + d, y0 + h);
    k.stroke();
  }
  k.restore();
}

// The carved stone portal of the Cathedral: 1.4 x 2.8 units.
function paintPortal(P, X, Y, W, H) {
  const { c } = P;
  const U = W / 1.4, cx = X + W / 2, yb = Y + H;
  const px = (v) => cx + v * U;
  const py = (v) => yb - v * U;
  c.save();
  c.beginPath();
  c.moveTo(px(-0.7), yb);
  c.lineTo(px(-0.7), py(2.05));
  c.lineTo(px(-0.5), py(2.05));
  c.lineTo(px(-0.5), py(2.5));
  c.ellipse(cx, py(2.5), 0.5 * U, 0.26 * U, 0, Math.PI, Math.PI * 2);
  c.lineTo(px(0.5), py(2.05));
  c.lineTo(px(0.7), py(2.05));
  c.lineTo(px(0.7), yb);
  c.closePath();
  const g = c.createLinearGradient(0, Y, 0, yb);
  g.addColorStop(0, '#c4b28c');
  g.addColorStop(1, '#e4d4ac');
  c.fillStyle = g;
  c.fill();
  c.clip();
  speckle(c, X, Y, W, H, 77, 1100, 'rgba(255,246,220,0.17)', 'rgba(86,64,34,0.15)');
  // shadows behind the columns
  c.fillStyle = 'rgba(70,50,26,0.3)';
  for (const v of [-0.58, -0.36, 0.36, 0.58]) c.fillRect(px(v) - 0.07 * U, py(2.05), 0.14 * U, py(0) - py(2.05));
  // entablatures
  for (const [a, b2] of [[1.06, 1.22], [1.94, 2.08]]) {
    c.fillStyle = '#ecdeba';
    c.fillRect(X, py(b2), W, py(a) - py(b2));
    c.fillStyle = 'rgba(70,50,26,0.45)';
    c.fillRect(X, py(a), W, 6);
    c.fillStyle = 'rgba(255,250,235,0.6)';
    c.fillRect(X, py(b2), W, 3);
    c.fillStyle = 'rgba(86,64,34,0.35)';
    for (let x = X + 6; x < X + W; x += 12) c.fillRect(x, py(b2) + 8, 6, 6);
  }
  const niche = (vx, v0, v1, w) => {
    const h = (v1 - v0) * U;
    archPath(c, px(vx), py(v0), w * U, h - (w * U) / 2);
    c.fillStyle = '#574530';
    c.fill();
    c.strokeStyle = '#f2e5c2';
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = '#ecdfbc';
    const sx = px(vx), sb = py(v0) - 3, r = w * U;
    c.beginPath();
    c.moveTo(sx - r * 0.32, sb);
    c.lineTo(sx - r * 0.2, sb - h * 0.56);
    c.lineTo(sx + r * 0.2, sb - h * 0.56);
    c.lineTo(sx + r * 0.32, sb);
    c.fill();
    c.beginPath();
    c.arc(sx, sb - h * 0.66, r * 0.17, 0, Math.PI * 2);
    c.fill();
  };
  niche(-0.47, 0.34, 0.94, 0.13);
  niche(0.47, 0.34, 0.94, 0.13);
  niche(-0.47, 1.32, 1.84, 0.13);
  niche(0.47, 1.32, 1.84, 0.13);
  niche(0, 1.3, 1.9, 0.36);
  // the great door
  archPath(c, cx, yb, 0.52 * U, 0.6 * U);
  c.fillStyle = '#f2e5c2';
  c.fill();
  archPath(c, cx, yb, 0.43 * U, 0.6 * U);
  const dg = c.createLinearGradient(0, py(0.85), 0, yb);
  dg.addColorStop(0, '#372114');
  dg.addColorStop(1, '#6e4426');
  c.fillStyle = dg;
  c.fill();
  c.strokeStyle = 'rgba(20,10,4,0.7)';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(cx, yb);
  c.lineTo(cx, py(0.82));
  c.stroke();
  c.strokeStyle = 'rgba(170,116,70,0.55)';
  c.lineWidth = 2;
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) c.strokeRect(cx + s * 0.105 * U - 0.07 * U, py(0.2 + r * 0.2) - 0.07 * U, 0.14 * U, 0.14 * U);
  // top tier: a lit oval window between scrolls
  P.glow((k) => {
    k.fillStyle = '#ffd27a';
    k.beginPath();
    k.ellipse(cx, py(2.38), 0.11 * U, 0.15 * U, 0, 0, Math.PI * 2);
    k.fill();
  });
  c.strokeStyle = '#f2e5c2';
  c.lineWidth = 6;
  c.beginPath();
  c.ellipse(cx, py(2.38), 0.125 * U, 0.165 * U, 0, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = '#574530';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(cx, py(2.53));
  c.lineTo(cx, py(2.23));
  c.moveTo(cx - 0.11 * U, py(2.38));
  c.lineTo(cx + 0.11 * U, py(2.38));
  c.stroke();
  c.strokeStyle = 'rgba(86,64,34,0.5)';
  c.lineWidth = 5;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(px(s * 0.32), py(2.27), 0.085 * U, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
  P.flood(X, Y, W, H, '#6a5030', '#c09a5c');
}

// The front of the Archbishop's Palace: 2.75 x 1.833 units.
function paintPalace(P, X, Y, W, H) {
  const { c } = P;
  const U = W / 2.75, cx = X + W / 2, yb = Y + H;
  const px = (v) => cx + v * U;
  const py = (v) => yb - v * U;
  const cream = '#f8eed2';
  const g = c.createLinearGradient(0, Y, 0, yb);
  g.addColorStop(0, '#eaa91c');
  g.addColorStop(1, '#fbc93c');
  c.fillStyle = g;
  c.fillRect(X, Y, W, H);
  speckle(c, X, Y, W, H, 31, 500, 'rgba(255,236,150,0.12)', 'rgba(150,90,0,0.08)');
  const band = (a, b2, col = cream) => {
    c.fillStyle = col;
    c.fillRect(X, py(b2), W, py(a) - py(b2));
    c.fillStyle = 'rgba(110,60,0,0.4)';
    c.fillRect(X, py(a), W, 5);
  };
  band(0, 0.14, '#cfc09c');
  band(0.96, 1.04);
  band(1.72, 1.84);
  c.fillStyle = 'rgba(120,90,40,0.45)';
  for (let x = X + 4; x < X + W; x += 11) c.fillRect(x, py(1.75), 6, 7);
  // quoins
  for (const s of [-1, 1]) {
    c.fillStyle = cream;
    c.fillRect(px(s * 1.335) - 0.04 * U, Y, 0.08 * U, H - 0.14 * U);
    c.fillStyle = 'rgba(120,90,40,0.3)';
    for (let y = Y + 30; y < yb - 40; y += 20) c.fillRect(px(s * 1.335) - 0.04 * U, y, 0.08 * U, 2);
  }
  const win = (vx, v0, v1, w, on) => {
    const x0 = px(vx) - (w * U) / 2, y0 = py(v1), ww = w * U, hh = (v1 - v0) * U;
    c.fillStyle = cream;
    c.fillRect(x0 - 7, y0 - 7, ww + 14, hh + 14);
    c.beginPath();
    c.moveTo(x0 - 12, y0 - 7);
    c.lineTo(px(vx), y0 - 28);
    c.lineTo(x0 + ww + 12, y0 - 7);
    c.fill();
    c.fillRect(x0 - 12, y0 + hh + 7, ww + 24, 7);
    if (on) {
      P.glow((k) => {
        k.fillStyle = '#ffcd74';
        k.fillRect(x0, y0, ww, hh);
      });
    } else {
      c.fillStyle = '#3b3442';
      c.fillRect(x0, y0, ww, hh);
    }
    c.strokeStyle = 'rgba(24,18,14,0.85)';
    c.lineWidth = 2;
    c.beginPath();
    for (let x = x0 + 5; x < x0 + ww; x += 9) {
      c.moveTo(x, y0);
      c.lineTo(x, y0 + hh);
    }
    for (const f of [0.3, 0.7]) {
      c.moveTo(x0, y0 + hh * f);
      c.lineTo(x0 + ww, y0 + hh * f);
    }
    c.stroke();
  };
  win(-1.08, 0.3, 0.8, 0.24, true);
  win(-0.62, 0.3, 0.8, 0.24, false);
  win(0.62, 0.3, 0.8, 0.24, true);
  win(1.08, 0.3, 0.8, 0.24, true);
  // deep shadow behind the balconies, medallions above them
  for (const s of [-1, 1]) {
    c.fillStyle = 'rgba(80,44,6,0.45)';
    c.fillRect(px(s * 0.84) - 0.47 * U, py(1.62), 0.94 * U, 0.6 * U);
    c.strokeStyle = cream;
    c.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.arc(px(s * 0.84 + i * 0.19), py(1.675), 5, 0, Math.PI * 2);
      c.stroke();
    }
  }
  // the stone portal in the middle
  const sg = c.createLinearGradient(0, Y, 0, yb);
  sg.addColorStop(0, '#c9b790');
  sg.addColorStop(1, '#e6d6ae');
  c.fillStyle = sg;
  c.fillRect(px(-0.33), Y, 0.66 * U, H);
  speckle(c, px(-0.33), Y, 0.66 * U, H, 41, 260, 'rgba(255,246,220,0.2)', 'rgba(86,64,34,0.16)');
  c.fillStyle = 'rgba(70,50,26,0.28)';
  for (const v of [-0.26, 0.26]) c.fillRect(px(v) - 0.05 * U, Y + 24, 0.1 * U, H - 24);
  for (const [a, b2] of [[0.94, 1.06], [1.7, 1.84]]) {
    c.fillStyle = '#f2e5c2';
    c.fillRect(px(-0.33), py(b2), 0.66 * U, py(a) - py(b2));
    c.fillStyle = 'rgba(70,50,26,0.45)';
    c.fillRect(px(-0.33), py(a), 0.66 * U, 5);
  }
  archPath(c, cx, yb, 0.36 * U, 0.56 * U);
  c.fillStyle = '#f2e5c2';
  c.fill();
  archPath(c, cx, yb, 0.29 * U, 0.56 * U);
  const dg = c.createLinearGradient(0, py(0.7), 0, yb);
  dg.addColorStop(0, '#372114');
  dg.addColorStop(1, '#6e4426');
  c.fillStyle = dg;
  c.fill();
  c.strokeStyle = 'rgba(20,10,4,0.7)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx, yb);
  c.lineTo(cx, py(0.7));
  c.stroke();
  // upper window of the portal
  archPath(c, cx, py(1.14), 0.27 * U, 0.3 * U);
  c.fillStyle = '#f2e5c2';
  c.fill();
  P.glow((k) => {
    archPath(k, cx, py(1.16), 0.2 * U, 0.28 * U);
    k.fillStyle = '#ffd27a';
    k.fill();
  });
  c.strokeStyle = 'rgba(30,20,12,0.9)';
  c.lineWidth = 2;
  c.beginPath();
  for (let i = -3; i <= 3; i++) {
    c.moveTo(cx + i * 0.036 * U, py(1.14));
    c.lineTo(cx + i * 0.036 * U, py(1.27));
  }
  c.moveTo(px(-0.13), py(1.27));
  c.lineTo(px(0.13), py(1.27));
  c.stroke();
  P.flood(X, Y, W, H, '#7a5622', '#c89a44');
}

// An enclosed carved wooden balcony with warm light behind its lattices.
function paintBalcony(P, X, Y, W, H, bays) {
  const { c } = P;
  c.fillStyle = '#3f2417';
  c.fillRect(X, Y, W, H);
  c.fillStyle = '#7b4b2d';
  c.fillRect(X, Y, W, 5);
  c.fillRect(X, Y + 24, W, 4);
  c.fillRect(X, Y + 92, W, 5);
  c.fillRect(X, Y + H - 6, W, 6);
  c.fillStyle = '#93603a';
  for (let x = X + 4; x < X + W - 3; x += 7) c.fillRect(x, Y + 8, 3, 14);
  const bw = W / bays;
  for (let i = 0; i < bays; i++) {
    const x0 = X + i * bw + 5, w = bw - 10;
    P.both((k, em) => lattice(k, em, x0, Y + 33, w, 55));
    c.fillStyle = '#8a5935';
    c.fillRect(X + i * bw - 2, Y + 29, 5, 63);
    c.strokeStyle = '#7b4b2d';
    c.lineWidth = 2;
    c.strokeRect(x0, Y + 102, w, 30);
    c.beginPath();
    c.moveTo(x0 + w / 2, Y + 105);
    c.lineTo(x0 + w - 4, Y + 117);
    c.lineTo(x0 + w / 2, Y + 129);
    c.lineTo(x0 + 4, Y + 117);
    c.closePath();
    c.fillStyle = '#5d3822';
    c.fill();
    c.stroke();
  }
  c.fillStyle = '#8a5935';
  c.fillRect(X + W - 3, Y + 29, 3, 63);
}

// A side door of the Cathedral: 0.52 x 0.92 units.
function paintDoor(P, X, Y, W, H) {
  const { c } = P;
  const cx = X + W / 2, yb = Y + H;
  const g = c.createLinearGradient(0, Y, 0, yb);
  g.addColorStop(0, '#cdbb94');
  g.addColorStop(1, '#e4d4ac');
  c.fillStyle = g;
  c.fillRect(X, Y, W, H);
  speckle(c, X, Y, W, H, 53, 160, 'rgba(255,246,220,0.2)', 'rgba(86,64,34,0.16)');
  c.fillStyle = '#f2e5c2';
  c.fillRect(X, Y + 30, W, 16);
  c.fillStyle = 'rgba(70,50,26,0.45)';
  c.fillRect(X, Y + 46, W, 4);
  c.beginPath();
  c.moveTo(X + 8, Y + 30);
  c.lineTo(cx, Y + 4);
  c.lineTo(X + W - 8, Y + 30);
  c.fillStyle = '#ecdeba';
  c.fill();
  archPath(c, cx, yb, W * 0.66, H * 0.5);
  c.fillStyle = '#f2e5c2';
  c.fill();
  archPath(c, cx, yb, W * 0.52, H * 0.5);
  const dg = c.createLinearGradient(0, Y + 80, 0, yb);
  dg.addColorStop(0, '#372114');
  dg.addColorStop(1, '#6e4426');
  c.fillStyle = dg;
  c.fill();
  c.strokeStyle = 'rgba(20,10,4,0.7)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx, yb);
  c.lineTo(cx, Y + 74);
  c.stroke();
  P.flood(X, Y, W, H, '#6a5030', '#c09a5c');
}

// Two-storey colonial house front, painted pale so vertex colours can tint it.
// 0.75 x 1.25 units.
function paintColonial(P, X, Y, W, H, variant) {
  const { c } = P;
  const U = W / 0.75, cx = X + W / 2, yb = Y + H;
  const px = (v) => cx + v * U;
  const py = (v) => yb - v * U;
  const g = c.createLinearGradient(0, Y, 0, yb);
  g.addColorStop(0, '#e9e2d6');
  g.addColorStop(1, '#fdf9f0');
  c.fillStyle = g;
  c.fillRect(X, Y, W, H);
  speckle(c, X, Y, W, H, 60 + variant, 120, 'rgba(255,255,255,0.2)', 'rgba(60,40,30,0.07)');
  c.fillStyle = '#a79f94';
  c.fillRect(X, py(0.1), W, 0.1 * U);
  c.fillStyle = '#fffdf6';
  c.fillRect(X, py(0.64), W, 0.045 * U);
  c.fillRect(X, Y, W, 0.07 * U);
  c.fillStyle = 'rgba(40,24,16,0.3)';
  c.fillRect(X, py(0.595), W, 4);
  c.fillRect(X, Y + 0.07 * U, W, 5);
  const win = (vx, v0, v1, w, on, bars) => {
    const x0 = px(vx) - (w * U) / 2, y0 = py(v1), ww = w * U, hh = (v1 - v0) * U;
    c.fillStyle = '#fffdf6';
    c.fillRect(x0 - 5, y0 - 5, ww + 10, hh + 10);
    if (on) {
      P.glow((k) => {
        k.fillStyle = on;
        k.fillRect(x0, y0, ww, hh);
      });
    } else {
      c.fillStyle = '#39343f';
      c.fillRect(x0, y0, ww, hh);
    }
    c.strokeStyle = 'rgba(24,18,14,0.8)';
    c.lineWidth = 2;
    c.beginPath();
    if (bars) {
      for (let x = x0 + 5; x < x0 + ww; x += 8) {
        c.moveTo(x, y0);
        c.lineTo(x, y0 + hh);
      }
    } else {
      c.moveTo(x0 + ww / 2, y0);
      c.lineTo(x0 + ww / 2, y0 + hh);
    }
    c.moveTo(x0, y0 + hh * 0.4);
    c.lineTo(x0 + ww, y0 + hh * 0.4);
    c.stroke();
  };
  if (variant === 0) {
    // door with a lit fanlight, grille window, enclosed wooden balcony above
    archPath(c, px(-0.17), yb, 0.24 * U, 0.4 * U);
    c.fillStyle = '#fffdf6';
    c.fill();
    archPath(c, px(-0.17), yb, 0.19 * U, 0.4 * U);
    c.fillStyle = '#4a2f20';
    c.fill();
    P.glow((k) => {
      k.fillStyle = '#ffcf78';
      k.beginPath();
      k.arc(px(-0.17), py(0.4), 0.085 * U, Math.PI, Math.PI * 2);
      k.fill();
    });
    win(0.19, 0.2, 0.47, 0.17, false, true);
    c.fillStyle = 'rgba(40,24,16,0.35)';
    c.fillRect(px(-0.25), py(0.7), 0.5 * U, 12);
    const bx = px(-0.25), by = py(1.08), bw = 0.5 * U, bh = 0.38 * U;
    c.fillStyle = '#3f2417';
    c.fillRect(bx, by, bw, bh);
    c.fillStyle = '#7b4b2d';
    c.fillRect(bx, by, bw, 5);
    c.fillRect(bx, by + bh - 5, bw, 5);
    c.fillRect(bx, by + bh * 0.58, bw, 4);
    for (let i = 0; i < 3; i++) {
      const x0 = bx + 5 + (i * (bw - 6)) / 3, w = (bw - 6) / 3 - 4;
      P.both((k, em) => lattice(k, em, x0, by + 9, w, bh * 0.58 - 12, 6));
      c.strokeStyle = '#7b4b2d';
      c.lineWidth = 2;
      c.strokeRect(x0, by + bh * 0.58 + 8, w, bh * 0.42 - 16);
    }
  } else {
    // lit shop arch, window, two french windows behind an iron balcony
    archPath(c, px(-0.17), yb - 0.02 * U, 0.26 * U, 0.33 * U);
    c.fillStyle = '#fffdf6';
    c.fill();
    P.glow((k) => {
      archPath(k, px(-0.17), yb - 0.02 * U, 0.21 * U, 0.33 * U);
      k.fillStyle = '#ffc266';
      k.fill();
    });
    c.fillStyle = 'rgba(40,20,10,0.7)';
    c.fillRect(px(-0.27), py(0.14), 0.2 * U, 0.12 * U);
    win(0.2, 0.2, 0.47, 0.16, false, true);
    win(-0.18, 0.74, 1.08, 0.15, '#ffd68c', false);
    win(0.18, 0.74, 1.08, 0.15, false, false);
    c.fillStyle = 'rgba(40,24,16,0.4)';
    c.fillRect(px(-0.32), py(0.72), 0.64 * U, 6);
    c.strokeStyle = 'rgba(24,18,14,0.9)';
    c.lineWidth = 2;
    c.beginPath();
    for (let v = -0.32; v <= 0.321; v += 0.04) {
      c.moveTo(px(v), py(0.72));
      c.lineTo(px(v), py(0.86));
    }
    c.moveTo(px(-0.32), py(0.86));
    c.lineTo(px(0.32), py(0.86));
    c.stroke();
  }
}

// Modern Miraflores apartment block, five floors per tile: 0.6 x 1.0 units.
function paintModern(P, X, Y, W, H) {
  const { c } = P;
  const rng = mulberry(404);
  c.fillStyle = '#eceae4';
  c.fillRect(X, Y, W, H);
  const fh = H / 5;
  for (let f = 0; f < 5; f++) {
    const y0 = Y + f * fh;
    for (let i = 0; i < 3; i++) {
      const x0 = X + 7 + i * 61, r = rng();
      if (r < 0.5) {
        const col = r < 0.38 ? '#ffd88e' : '#d6e8ff';
        P.glow((k) => {
          k.fillStyle = col;
          k.fillRect(x0, y0 + 9, 54, 40);
        });
      } else {
        c.fillStyle = '#434d5e';
        c.fillRect(x0, y0 + 9, 54, 40);
        c.fillStyle = 'rgba(255,255,255,0.12)';
        c.fillRect(x0, y0 + 9, 54, 14);
      }
      c.fillStyle = 'rgba(30,34,44,0.8)';
      c.fillRect(x0 + 26, y0 + 9, 2, 40);
    }
    c.fillStyle = '#fbfaf6';
    c.fillRect(X, y0 + 49, W, fh - 49);
    c.fillStyle = 'rgba(190,214,226,0.55)';
    c.fillRect(X + 4, y0 + 34, 122, 15);
    c.fillStyle = 'rgba(0,0,0,0.22)';
    c.fillRect(X, y0, W, 4);
  }
  c.fillStyle = '#d2d0c8';
  c.fillRect(X, Y, 4, H);
  c.fillRect(X + W - 4, Y, 4, H);
}

// A Barranco street mural: big flat colour, a face in profile, a hummingbird,
// the sun and stepped Andean borders. `variant` 1 is a lower strip of waves and fish.
function paintMural(P, X, Y, W, H, variant) {
  const { c } = P;
  const rng = mulberry(900 + variant);
  c.save();
  c.beginPath();
  c.rect(X, Y, W, H);
  c.clip();
  if (variant === 0) {
    const bands = ['#1f8a8a', '#f2b33d', '#e0533d', '#7a3f8f', '#2f6db0'];
    bands.forEach((b, i) => {
      c.fillStyle = b;
      c.beginPath();
      c.moveTo(X + (i * W) / 5 - 40, Y + H);
      c.lineTo(X + ((i + 1) * W) / 5 + 30, Y + H);
      c.lineTo(X + ((i + 1) * W) / 5 - 10, Y);
      c.lineTo(X + (i * W) / 5 - 80, Y);
      c.fill();
    });
    // the sun
    c.fillStyle = '#ffd34a';
    c.beginPath();
    c.arc(X + W * 0.78, Y + H * 0.34, H * 0.22, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#ffd34a';
    c.lineWidth = 6;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.beginPath();
      c.moveTo(X + W * 0.78 + Math.cos(a) * H * 0.27, Y + H * 0.34 + Math.sin(a) * H * 0.27);
      c.lineTo(X + W * 0.78 + Math.cos(a) * H * 0.36, Y + H * 0.34 + Math.sin(a) * H * 0.36);
      c.stroke();
    }
    // a woman's face in profile with long black braids
    const fx = X + W * 0.3, fy = Y + H * 0.52;
    c.fillStyle = '#b5693f';
    c.beginPath();
    c.ellipse(fx, fy, H * 0.2, H * 0.3, -0.15, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(fx + H * 0.17, fy - H * 0.06);
    c.lineTo(fx + H * 0.28, fy + H * 0.04);
    c.lineTo(fx + H * 0.17, fy + H * 0.08);
    c.fill();
    c.fillStyle = '#1c1420';
    c.beginPath();
    c.ellipse(fx - H * 0.06, fy - H * 0.14, H * 0.2, H * 0.2, 0, Math.PI, Math.PI * 2.1);
    c.fill();
    c.fillRect(fx - H * 0.22, fy - H * 0.1, H * 0.1, H * 0.52);
    c.fillStyle = '#e0533d';
    c.fillRect(fx - H * 0.24, fy + H * 0.2, H * 0.14, H * 0.05);
    c.fillStyle = '#1c1420';
    c.beginPath();
    c.ellipse(fx + H * 0.09, fy - H * 0.04, H * 0.035, H * 0.018, 0, 0, Math.PI * 2);
    c.fill();
    // flowers in her hair
    for (const [dx, dy, col] of [[-0.12, -0.3, '#ff5e8a'], [-0.02, -0.33, '#ffd34a'], [-0.2, -0.22, '#ffffff']]) {
      c.fillStyle = col;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        c.beginPath();
        c.arc(fx + dx * H + Math.cos(a) * 7, fy + dy * H + Math.sin(a) * 7, 6, 0, Math.PI * 2);
        c.fill();
      }
    }
    // a hummingbird
    const hx = X + W * 0.58, hy = Y + H * 0.4;
    c.fillStyle = '#3ad08a';
    c.beginPath();
    c.ellipse(hx, hy, 26, 12, -0.4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#1f9fd6';
    c.beginPath();
    c.moveTo(hx - 5, hy - 4);
    c.lineTo(hx - 40, hy - 46);
    c.lineTo(hx + 12, hy - 10);
    c.fill();
    c.strokeStyle = '#1c1420';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(hx + 22, hy - 10);
    c.lineTo(hx + 52, hy - 24);
    c.stroke();
    c.fillStyle = '#e0533d';
    c.beginPath();
    c.ellipse(hx + 12, hy - 2, 8, 6, 0, 0, Math.PI * 2);
    c.fill();
    // stepped border along the bottom
    c.fillStyle = '#f6efe0';
    for (let x = X; x < X + W; x += 32) {
      c.fillRect(x, Y + H - 14, 16, 14);
      c.fillRect(x + 4, Y + H - 22, 8, 8);
    }
  } else {
    // waves, fish and a boat on deep blue, with chakana crosses
    c.fillStyle = '#1d3f7a';
    c.fillRect(X, Y, W, H);
    for (let k = 0; k < 4; k++) {
      c.strokeStyle = ['#38b6c9', '#7fd6d0', '#f2b33d', '#f6efe0'][k];
      c.lineWidth = 7;
      c.beginPath();
      for (let x = 0; x <= W; x += 6) {
        const y = Y + H * (0.35 + k * 0.17) + Math.sin(x / 22 + k) * 8;
        if (x === 0) c.moveTo(X + x, y);
        else c.lineTo(X + x, y);
      }
      c.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const x = X + 30 + rng() * (W - 60), y = Y + 20 + rng() * (H - 40);
      c.fillStyle = ['#e0533d', '#ffd34a', '#ff8fb0'][i % 3];
      c.beginPath();
      c.ellipse(x, y, 16, 7, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(x - 14, y);
      c.lineTo(x - 26, y - 8);
      c.lineTo(x - 26, y + 8);
      c.fill();
    }
    const chakana = (x, y, u, col) => {
      c.fillStyle = col;
      c.fillRect(x - u * 1.5, y - u * 0.5, u * 3, u);
      c.fillRect(x - u * 0.5, y - u * 1.5, u, u * 3);
      c.fillRect(x - u, y - u, u * 2, u * 2);
    };
    chakana(X + 40, Y + H / 2, 14, '#f2b33d');
    chakana(X + W - 40, Y + H / 2, 14, '#f2b33d');
  }
  // wear: plaster showing through
  for (let i = 0; i < 160; i++) {
    c.fillStyle = `rgba(240,232,214,${0.08 + rng() * 0.18})`;
    c.fillRect(X + rng() * W, Y + rng() * H, 2 + rng() * 6, 2 + rng() * 4);
  }
  c.restore();
  P.flood(X, Y, W, H, '#5a4a50', '#9a7a60');
}

// A republican-era casona of Barranco: tall shuttered french windows, an iron
// balcony, rusticated plinth and a deep cornice. Painted pale for tinting. 0.75 x 1.0 units.
function paintCasona(P, X, Y, W, H) {
  const { c } = P;
  const U = W / 0.75, cx = X + W / 2, yb = Y + H;
  const px = (v) => cx + v * U;
  const py = (v) => yb - v * U;
  const g = c.createLinearGradient(0, Y, 0, yb);
  g.addColorStop(0, '#ece6da');
  g.addColorStop(1, '#fbf7ee');
  c.fillStyle = g;
  c.fillRect(X, Y, W, H);
  speckle(c, X, Y, W, H, 71, 110, 'rgba(255,255,255,0.2)', 'rgba(60,40,30,0.08)');
  // rusticated plinth
  c.fillStyle = '#d9d0c2';
  c.fillRect(X, py(0.12), W, 0.12 * U);
  c.fillStyle = 'rgba(60,40,30,0.25)';
  for (let x = X; x < X + W; x += 22) c.fillRect(x, py(0.12), 2, 0.12 * U);
  // string course and cornice with dentils
  c.fillStyle = '#ffffff';
  c.fillRect(X, py(0.55), W, 8);
  c.fillRect(X, Y, W, 0.09 * U);
  c.fillStyle = 'rgba(40,24,16,0.35)';
  c.fillRect(X, py(0.55) + 8, W, 3);
  for (let x = X + 3; x < X + W; x += 10) c.fillRect(x, Y + 0.09 * U, 5, 6);
  // pilasters at the ends
  c.fillStyle = 'rgba(255,255,255,0.7)';
  c.fillRect(X, Y, 10, H);
  c.fillRect(X + W - 10, Y, 10, H);
  const win = (vx, v0, v1, lit) => {
    const ww = 0.16 * U, x0 = px(vx) - ww / 2, y0 = py(v1), hh = (v1 - v0) * U;
    c.fillStyle = '#ffffff';
    c.fillRect(x0 - 6, y0 - 12, ww + 12, hh + 12);
    c.fillStyle = 'rgba(40,24,16,0.3)';
    c.fillRect(x0 - 8, y0 - 16, ww + 16, 5);
    if (lit) {
      P.glow((k) => {
        k.fillStyle = lit;
        k.fillRect(x0, y0, ww, hh);
      });
    } else {
      c.fillStyle = '#33303a';
      c.fillRect(x0, y0, ww, hh);
    }
    // half-open green shutters
    c.fillStyle = '#2f6a5a';
    c.fillRect(x0 - 2, y0, ww * 0.28, hh);
    c.fillRect(x0 + ww * 0.74 + 2, y0, ww * 0.28, hh);
    c.strokeStyle = 'rgba(20,40,30,0.8)';
    c.lineWidth = 1.5;
    c.beginPath();
    for (let y = y0 + 4; y < y0 + hh; y += 5) {
      c.moveTo(x0 - 2, y);
      c.lineTo(x0 - 2 + ww * 0.28, y);
      c.moveTo(x0 + ww * 0.74 + 2, y);
      c.lineTo(x0 + ww + 2 + ww * 0.02, y);
    }
    c.stroke();
  };
  win(-0.2, 0.17, 0.48, false);
  win(0.2, 0.17, 0.48, '#ffc879');
  win(-0.2, 0.64, 0.86, '#ffd68c');
  win(0.2, 0.64, 0.86, false);
  // iron balcony across the upper floor
  c.fillStyle = 'rgba(30,26,30,0.9)';
  c.fillRect(px(-0.33), py(0.64), 0.66 * U, 4);
  c.fillRect(px(-0.33), py(0.76), 0.66 * U, 3);
  for (let v = -0.33; v <= 0.331; v += 0.03) c.fillRect(px(v), py(0.76), 2, 0.12 * U);
}

// The clock of the Biblioteca Municipal.
function paintClock(P, X, Y, W) {
  const { c } = P;
  const cx = X + W / 2, cy = Y + W / 2, r = W / 2 - 4;
  c.fillStyle = '#f4ecd6';
  c.fillRect(X, Y, W, W);
  P.glow((k) => {
    k.fillStyle = '#fff1cc';
    k.beginPath();
    k.arc(cx, cy, r, 0, Math.PI * 2);
    k.fill();
  });
  c.strokeStyle = '#3a2a1c';
  c.lineWidth = 4;
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
    c.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    c.stroke();
  }
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx + r * 0.45, cy - r * 0.2);
  c.moveTo(cx, cy);
  c.lineTo(cx - r * 0.1, cy - r * 0.7);
  c.stroke();
}

function makeAtlas() {
  let ev;
  const map = canvasTex(AS, AS, (c) => {
    ev = document.createElement('canvas');
    ev.width = ev.height = AS;
    const e = ev.getContext('2d');
    e.fillStyle = '#000';
    e.fillRect(0, 0, AS, AS);
    c.clearRect(0, 0, AS, AS);
    const later = [];
    const P = {
      c,
      // paint something that is lit: once on the colour sheet, once on the emissive sheet
      glow(fn) {
        fn(c);
        later.push(() => fn(e));
      },
      both(fn) {
        fn(c, false);
        later.push(() => fn(e, true));
      },
      // floodlight: the surface glows with its own colours, strongest near the ground
      flood(x, y, w, h, top, bottom) {
        e.save();
        e.beginPath();
        e.rect(x, y, w, h);
        e.clip();
        e.drawImage(c.canvas, x, y, w, h, x, y, w, h);
        const g = e.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, top);
        g.addColorStop(1, bottom);
        e.globalCompositeOperation = 'multiply';
        e.fillStyle = g;
        e.fillRect(x, y, w, h);
        e.restore();
      },
    };
    paintPortal(P, ...REG.portal);
    paintPalace(P, ...REG.palace);
    paintBalcony(P, ...REG.balcony, 6);
    paintBalcony(P, ...REG.balcSide, 2);
    paintDoor(P, ...REG.door);
    paintColonial(P, ...REG.colA, 0);
    paintColonial(P, ...REG.colB, 1);
    paintModern(P, ...REG.modern);
    paintMural(P, ...REG.mural, 0);
    paintMural(P, ...REG.mural2, 1);
    paintCasona(P, ...REG.casona);
    paintClock(P, REG.clock[0], REG.clock[1], REG.clock[2]);
    for (const fn of later) fn();
  });
  const emissiveMap = canvasTex(AS, AS, (c) => c.drawImage(ev, 0, 0));
  return { map, emissiveMap };
}

function glowTex() {
  return canvasTex(64, 64, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 64, 64);
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.12, 'rgba(255,255,255,0.6)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.2)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.04)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
}

function mistTex() {
  const t = canvasTex(256, 128, (c) => {
    c.clearRect(0, 0, 256, 128);
    const rng = mulberry(7);
    for (let i = 0; i < 46; i++) {
      const x = rng() * 256, y = 34 + rng() * 60, r = 16 + rng() * 26;
      for (const dx of [-256, 0, 256]) {
        const g = c.createRadialGradient(x + dx, y, 0, x + dx, y, r);
        g.addColorStop(0, 'rgba(255,255,255,0.2)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(x + dx - r, y - r, r * 2, r * 2);
      }
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function seaTex() {
  return canvasTex(256, 256, (c) => {
    c.fillStyle = '#6f8997';
    c.fillRect(0, 0, 256, 256);
    const rng = mulberry(21);
    for (let i = 0; i < 150; i++) {
      const x = rng() * 256, y = rng() * 256, w = 24 + rng() * 70;
      c.strokeStyle = rng() > 0.45 ? `rgba(214,228,232,${0.08 + rng() * 0.14})` : `rgba(40,62,78,${0.08 + rng() * 0.14})`;
      c.lineWidth = 1.5 + rng() * 2.5;
      for (const dx of [-256, 0, 256]) {
        c.beginPath();
        c.moveTo(x + dx, y);
        c.quadraticCurveTo(x + dx + w / 2, y - 3 - rng() * 3, x + dx + w, y);
        c.stroke();
      }
    }
  }, { repeat: [5, 2.2] });
}

function foamTex() {
  return canvasTex(256, 128, (c) => {
    c.clearRect(0, 0, 256, 128);
    const rng = mulberry(33);
    for (const y0 of [22, 64, 106]) {
      for (let pass = 0; pass < 2; pass++) {
        c.strokeStyle = pass ? 'rgba(255,255,255,0.95)' : 'rgba(235,244,246,0.4)';
        c.lineWidth = pass ? 5 : 13;
        c.lineCap = 'round';
        c.beginPath();
        for (let x = -8; x <= 264; x += 8) {
          const y = y0 + Math.sin((x / 256) * Math.PI * 4 + y0) * 5 + Math.sin((x / 256) * Math.PI * 10 + y0 * 2) * 2;
          if (x === -8) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.stroke();
      }
      for (let i = 0; i < 26; i++) {
        c.fillStyle = 'rgba(255,255,255,0.6)';
        c.fillRect(rng() * 256, y0 - 14 + rng() * 10, 3 + rng() * 6, 2);
      }
    }
  }, { repeat: [1, 1] });
}

function fadeTex() {
  return canvasTex(4, 64, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 64); // top of the canvas is the beach side
    g.addColorStop(0, '#999');
    g.addColorStop(0.12, '#fff');
    g.addColorStop(0.55, '#bbb');
    g.addColorStop(1, '#000');
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 64);
  }, { data: true });
}

// A material that glows with its own colours, as if floodlit.
function floodMat(src, rgb) {
  const m = src.clone();
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * vec3(${rgb});`,
    );
  };
  m.customProgramCacheKey = () => `lima-flood-${rgb}`;
  return m;
}

// ---------- props ----------

function lantern(b, gl, x, y, z, s, light) {
  b.add(G.cyl(0.036 * s, 0.022 * s, 0.075 * s, 6, { base: true }), light, { at: [x, y, z], mat: 'glow' });
  b.add(G.cone(0.05 * s, 0.045 * s, 6, { base: true }), '#25242a', { at: [x, y + 0.075 * s, z], mat: 'metal' });
  b.add(G.sphere(0.012 * s, 5, 4), '#25242a', { at: [x, y + 0.13 * s, z], mat: 'metal' });
  gl.halo(x, y + 0.04 * s, z, 0.24 * s, light, 0.42);
}

// An ornate colonial lamp post: a fluted post, scrolled arms and three lanterns.
function lamp(b, gl, x, z, o = {}) {
  const y = o.y === undefined ? Y0 : o.y;
  const h = o.h || 1.0;
  const c = '#25242a';
  const light = o.light || WARM;
  b.add(G.cyl(0.05, 0.068, 0.07, 8, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.028, 0.042, 0.1, 8, { base: true }), c, { at: [x, y + 0.07, z], mat: 'metal' });
  b.add(G.cyl(0.013, 0.02, h - 0.17, 6, { base: true }), c, { at: [x, y + 0.17, z], mat: 'metal' });
  b.add(G.sphere(0.028, 6, 5), c, { at: [x, y + h * 0.5, z], mat: 'metal' });
  if (o.arms !== 0) {
    b.add(G.box(0.36, 0.014, 0.014), c, { at: [x, y + h - 0.1, z], mat: 'metal' });
    for (const s of [-1, 1]) {
      b.add(G.torus(0.045, 0.007, 4, 8, Math.PI), c, { at: [x + s * 0.09, y + h - 0.1, z], mat: 'metal' });
      lantern(b, gl, x + s * 0.18, y + h - 0.09, z, 0.8, light);
    }
  }
  lantern(b, gl, x, y + h, z, 1, light);
  gl.pool(x, y + 0.012, z, o.pool || 0.95, light, o.poolK || 0.26, o.poolZ);
}

function palm(b, x, z, o = {}) {
  const s = o.scale || 1;
  const y = o.y === undefined ? Y0 : o.y;
  const h = 1.45 * s;
  const lean = (o.lean === undefined ? 0.1 : o.lean) * s;
  const top = [x + lean, y + h, z];
  b.add(G.tube([[x, y, z], [x + lean * 0.15, y + h * 0.4, z], [x + lean * 0.7, y + h * 0.82, z], top], 0.034 * s, 6, 5), '#77604a', { to: '#ac9372' });
  b.add(G.cyl(0.042 * s, 0.07 * s, 0.16 * s, 6, { base: true }), '#6b5642', { at: [x, y, z] });
  b.add(G.sphere(0.075 * s, 6, 5), '#56683a', { at: top, mat: 'flat' });
  const leaf = o.leaf || '#356d42';
  const leaf2 = o.leaf2 || '#86b25c';
  const n = 9;
  for (let i = 0; i < n; i++) {
    const az = (i / n) * Math.PI * 2 + (o.spin || 0);
    const tilt = 0.7 + (i % 3) * 0.24;
    const len = (0.46 + ((i * 7) % 3) * 0.06) * s;
    b.add(G.cyl(0.09 * s, 0.03 * s, len, 4, { base: true }), leaf, { at: top, rot: [0, az, -tilt], scale: [0.28, 1, 1], to: leaf2, mat: 'flat' });
    const tip = [top[0] + Math.sin(tilt) * Math.cos(az) * len, top[1] + Math.cos(tilt) * len, top[2] - Math.sin(tilt) * Math.sin(az) * len];
    b.add(G.cone(0.09 * s, len * 0.95, 4, { base: true }), leaf, { at: tip, rot: [0, az, -(tilt + 0.8)], scale: [0.28, 1, 1], to: leaf2, mat: 'flat' });
  }
}

// An anticucho cart in the colours of the flag, with glowing coals and a parasol.
function foodCart(b, gl, x, z, y = Y0) {
  for (const s of [-1, 1]) {
    b.add(G.cyl(0.09, 0.09, 0.03, 10), '#27272b', { at: [x - 0.14, y + 0.09, z + s * 0.18], rot: [Math.PI / 2, 0, 0] });
    b.add(G.cyl(0.035, 0.035, 0.036, 6), '#c9c9c9', { at: [x - 0.14, y + 0.09, z + s * 0.18], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  }
  b.add(G.box(0.03, 0.16, 0.03, { base: true }), '#3a3a3e', { at: [x + 0.22, y, z + 0.12] });
  b.add(G.box(0.03, 0.16, 0.03, { base: true }), '#3a3a3e', { at: [x + 0.22, y, z - 0.12] });
  b.add(G.rbox(0.58, 0.3, 0.34, 0.03, { base: true }), '#d91023', { at: [x, y + 0.14, z], mat: 'paint' });
  b.add(G.box(0.2, 0.26, 0.346, { base: true }), '#f4f1ea', { at: [x, y + 0.16, z], mat: 'paint' });
  b.add(G.box(0.64, 0.03, 0.4, { base: true }), '#c9ccd0', { at: [x, y + 0.44, z], mat: 'metal' });
  // grill
  b.add(G.box(0.22, 0.05, 0.24, { base: true }), '#2b2b2e', { at: [x - 0.17, y + 0.47, z] });
  b.add(G.box(0.18, 0.012, 0.2, { base: true }), '#ff7a2a', { at: [x - 0.17, y + 0.52, z], mat: 'glow' });
  for (let i = 0; i < 4; i++) b.add(G.box(0.2, 0.014, 0.022), '#7a3b22', { at: [x - 0.17, y + 0.54, z - 0.075 + i * 0.05] });
  gl.halo(x - 0.17, y + 0.55, z, 0.32, '#ff8a3a', 0.4);
  // glass case and a pot
  b.add(G.box(0.22, 0.13, 0.22, { base: true }), '#bfe0e6', { at: [x + 0.16, y + 0.47, z - 0.04], mat: 'glass' });
  b.add(G.cyl(0.05, 0.045, 0.08, 8, { base: true }), '#d8d8dc', { at: [x + 0.2, y + 0.47, z + 0.13], mat: 'metal' });
  // parasol
  b.add(G.cyl(0.011, 0.011, 0.78, 5, { base: true }), '#e8e8e8', { at: [x, y + 0.47, z - 0.08], mat: 'metal' });
  for (let i = 0; i < 8; i++) {
    b.add(new THREE.ConeGeometry(0.47, 0.17, 1, 1, true, (i * Math.PI) / 4, Math.PI / 4), i % 2 ? '#f4f1ea' : '#d91023', { at: [x, y + 1.22, z - 0.08] });
  }
  b.add(G.sphere(0.02, 6, 4), '#e2b84a', { at: [x, y + 1.31, z - 0.08], mat: 'metal' });
  b.add(G.sphere(0.035, 8, 6), '#ffe2a0', { at: [x + 0.12, y + 1.0, z - 0.08], mat: 'glow' });
  gl.halo(x + 0.12, y + 1.0, z - 0.08, 0.3, '#ffd28a', 0.45);
  gl.pool(x, y + 0.012, z + 0.1, 0.9, '#ffb060', 0.3);
  // stool
  b.add(G.cyl(0.07, 0.07, 0.025, 8, { base: true }), '#2f6fb0', { at: [x + 0.52, y + 0.18, z + 0.1], mat: 'paint' });
  b.add(G.cyl(0.012, 0.03, 0.18, 5, { base: true }), '#3a3a3e', { at: [x + 0.52, y, z + 0.1] });
}

function fountain(b, gl, x, z) {
  const y = Y0;
  const stone = '#d2c7b0';
  b.add(G.cyl(0.66, 0.7, 0.045, 24, { base: true }), '#bdb29c', { at: [x, y, z] });
  b.add(G.lathe([[0.56, 0], [0.585, 0.02], [0.58, 0.15], [0.55, 0.185], [0.5, 0.185], [0.485, 0.09], [0, 0.09]], 24), stone, { at: [x, y + 0.045, z], to: '#efe6d0' });
  b.add(G.cyl(0.49, 0.49, 0.02, 24, { base: true }), '#7fa7b2', { at: [x, y + 0.165, z], mat: 'paint' });
  const bronze = '#5f5a3c';
  b.add(G.lathe([[0.17, 0.1], [0.12, 0.17], [0.07, 0.26], [0.055, 0.46], [0.1, 0.52], [0.31, 0.6], [0.32, 0.64], [0.06, 0.63], [0.045, 0.82], [0.08, 0.86], [0.18, 0.91], [0.19, 0.94], [0.04, 0.93], [0.03, 1.0]], 16), bronze, { at: [x, y, z], to: '#b09a5c', mat: 'paint' });
  b.add(G.cyl(0.025, 0.035, 0.12, 6, { base: true }), '#9a8650', { at: [x, y + 1.0, z], mat: 'paint' });
  b.add(G.sphere(0.03, 6, 5), '#b09a5c', { at: [x, y + 1.14, z], mat: 'paint' });
  rod(b, [x, y + 1.1, z], [x + 0.09, y + 1.19, z], 0.008, '#b09a5c', { r2: 0.016, mat: 'paint' });
  // thin jets of water
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const ca = Math.cos(a), sa = Math.sin(a);
    b.add(G.tube([[x + ca * 0.18, y + 0.93, z + sa * 0.18], [x + ca * 0.25, y + 0.9, z + sa * 0.25], [x + ca * 0.28, y + 0.66, z + sa * 0.28]], 0.007, 5, 4), '#e4f4f8');
    b.add(G.tube([[x + ca * 0.31, y + 0.63, z + sa * 0.31], [x + ca * 0.4, y + 0.58, z + sa * 0.4], [x + ca * 0.44, y + 0.2, z + sa * 0.44]], 0.008, 5, 4), '#e4f4f8');
    b.add(G.sphere(0.022, 6, 4), '#ffdf9c', { at: [x + ca * 0.535, y + 0.245, z + sa * 0.535], mat: 'glow' });
  }
  gl.halo(x, y + 0.5, z, 0.8, '#ffc878', 0.28);
  gl.pool(x, y + 0.012, z, 1.5, '#ffc070', 0.34);
}

// ---------- Plaza Mayor ----------

function cathedral(hb, tb, gl, uv, cx, zf) {
  const y0 = Y0 + 0.15;
  const och = '#f5c85e', ochTop = '#c2913c';
  const cream = '#f6ecd0', creamLo = '#d9cba6';
  const stone = '#e2d2aa', stoneLo = '#bba982';
  // atrium steps
  for (let i = 0; i < 3; i++) {
    const d = 1.2 - i * 0.14;
    hb.add(G.box(4.84 - i * 0.14, 0.05, d, { base: true }), i === 2 ? '#d8ccb2' : '#c9bda2', { at: [cx, Y0 + i * 0.05, zf - 0.3 + d / 2] });
  }

  // the front block between the towers
  hb.add(G.box(2.64, 2.2, 0.5, { base: true }), och, { at: [cx, y0, zf - 0.25], to: ochTop });
  hb.add(G.box(2.64, 0.16, 0.52, { base: true }), stoneLo, { at: [cx, y0, zf - 0.25], to: stone });
  hb.add(G.box(2.72, 0.07, 0.6, { base: true }), cream, { at: [cx, y0 + 2.2, zf - 0.25] });
  hb.add(G.box(2.64, 0.13, 0.04, { base: true }), creamLo, { at: [cx, y0 + 2.27, zf - 0.02] });
  hb.add(G.box(2.66, 0.025, 0.07, { base: true }), cream, { at: [cx, y0 + 2.4, zf - 0.02] });
  for (let i = 0; i < 7; i++) {
    const x = cx - 1.26 + i * 0.42;
    if (Math.abs(x - cx) < 0.55) continue;
    hb.add(G.box(0.075, 0.22, 0.075, { base: true }), cream, { at: [x, y0 + 2.27, zf - 0.02] });
    hb.add(G.pyramid(0.09, 0.14), cream, { at: [x, y0 + 2.49, zf - 0.02] });
  }

  // the portal: stone slab, painted carving, real columns in front
  const outline = [[-0.7, 0], [0.7, 0], [0.7, 2.05], [0.5, 2.05], [0.5, 2.5]];
  for (let i = 1; i < 10; i++) {
    const a = (i / 10) * Math.PI;
    outline.push([Math.cos(a) * 0.5, 2.5 + Math.sin(a) * 0.26]);
  }
  outline.push([-0.5, 2.5], [-0.5, 2.05], [-0.7, 2.05]);
  hb.add(G.extrude(outline, 0.16), stoneLo, { at: [cx, y0, zf + 0.075], to: stone });
  tb.wallZ(cx - 0.7, cx + 0.7, y0, y0 + 2.8, zf + 0.16, uv.portal);
  for (const sx of [-0.58, -0.36, 0.36, 0.58]) {
    const x = cx + sx, z = zf + 0.215;
    hb.add(G.box(0.11, 0.2, 0.11, { base: true }), stone, { at: [x, y0, z] });
    hb.add(G.cyl(0.034, 0.04, 0.82, 8, { base: true }), '#efe2bf', { at: [x, y0 + 0.2, z], to: '#d8c8a0' });
    hb.add(G.box(0.1, 0.045, 0.1, { base: true }), cream, { at: [x, y0 + 1.02, z] });
    hb.add(G.cyl(0.029, 0.033, 0.66, 8, { base: true }), '#e9dab6', { at: [x, y0 + 1.24, z], to: '#cfbf98' });
    hb.add(G.box(0.09, 0.04, 0.09, { base: true }), cream, { at: [x, y0 + 1.9, z] });
  }
  hb.add(G.box(1.5, 0.07, 0.17, { base: true }), cream, { at: [cx, y0 + 1.065, zf + 0.2] });
  hb.add(G.box(1.56, 0.03, 0.2, { base: true }), '#fff6de', { at: [cx, y0 + 1.135, zf + 0.2] });
  hb.add(G.box(1.5, 0.06, 0.16, { base: true }), cream, { at: [cx, y0 + 1.94, zf + 0.2] });
  hb.add(G.box(1.54, 0.03, 0.19, { base: true }), '#fff6de', { at: [cx, y0 + 2.0, zf + 0.2] });
  for (const s of [-1, 1]) {
    hb.add(G.box(0.1, 0.1, 0.1, { base: true }), cream, { at: [cx + s * 0.6, y0 + 2.05, zf + 0.12] });
    hb.add(G.pyramid(0.09, 0.3), cream, { at: [cx + s * 0.6, y0 + 2.15, zf + 0.12] });
    hb.add(G.cyl(0.024, 0.028, 0.4, 6, { base: true }), '#e9dab6', { at: [cx + s * 0.42, y0 + 2.05, zf + 0.2] });
  }
  hb.add(G.sphere(0.05, 8, 6), cream, { at: [cx, y0 + 2.8, zf + 0.08] });
  hb.add(G.box(0.025, 0.2, 0.025, { base: true }), '#fff6de', { at: [cx, y0 + 2.83, zf + 0.08] });
  hb.add(G.box(0.11, 0.025, 0.025), '#fff6de', { at: [cx, y0 + 2.97, zf + 0.08] });
  gl.halo(cx, y0 + 2.38, zf + 0.2, 0.34, '#ffd27a', 0.3);

  // side doors with round windows above
  for (const s of [-1, 1]) {
    const x = cx + s * 1.01;
    tb.wallZ(x - 0.25, x + 0.25, y0, y0 + 0.89, zf + 0.012, uv.door);
    hb.add(G.box(0.58, 0.04, 0.07, { base: true }), cream, { at: [x, y0 + 0.89, zf + 0.03] });
    hb.add(G.cyl(0.115, 0.115, 0.02, 14), '#ffd27a', { at: [x, y0 + 1.55, zf + 0.008], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
    hb.add(G.torus(0.125, 0.024, 5, 14), cream, { at: [x, y0 + 1.55, zf + 0.015] });
    hb.add(G.box(0.012, 0.23, 0.012), '#5a452c', { at: [x, y0 + 1.55, zf + 0.02] });
    hb.add(G.box(0.23, 0.012, 0.012), '#5a452c', { at: [x, y0 + 1.55, zf + 0.02] });
    gl.halo(x, y0 + 1.55, zf + 0.05, 0.3, '#ffd27a', 0.28);
    hb.add(G.box(0.05, 2.2, 0.05, { base: true }), cream, { at: [cx + s * 0.76, y0, zf + 0.02] });
  }

  // twin bell towers
  const belfryWall = G.extrude([[-0.39, 0], [0.39, 0], [0.39, 0.76], [-0.39, 0.76]], 0.07, {
    holes: [archPts(-0.17, 0.16, 0.2, 0.3), archPts(0.17, 0.16, 0.2, 0.3)],
  });
  for (const s of [-1, 1]) {
    const tx = cx + s * 1.78, tz = zf - 0.36;
    hb.add(G.box(1.0, 0.32, 1.0, { base: true }), stoneLo, { at: [tx, Y0, tz], to: stone });
    hb.add(G.box(0.92, 2.32, 0.92, { base: true }), och, { at: [tx, Y0 + 0.3, tz], to: ochTop });
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) hb.add(G.box(0.11, 2.32, 0.11, { base: true }), cream, { at: [tx + dx * 0.425, Y0 + 0.3, tz + dz * 0.425], to: creamLo });
    hb.add(G.box(0.99, 0.06, 0.99, { base: true }), cream, { at: [tx, Y0 + 1.5, tz] });
    // windows
    for (const [wy, lit] of [[0.95, false], [1.95, true]]) {
      hb.add(G.box(0.24, 0.4, 0.02, { base: true }), cream, { at: [tx, Y0 + wy, tz + 0.462] });
      hb.add(G.extrude(archPts(0, 0, 0.16, 0.24, 6), 0.02), lit ? '#ffcf78' : '#3d3340', { at: [tx, Y0 + wy + 0.04, tz + 0.47], mat: lit ? 'glow' : 'matte' });
    }
    hb.add(G.box(1.04, 0.09, 1.04, { base: true }), cream, { at: [tx, Y0 + 2.62, tz] });
    hb.add(G.box(1.1, 0.035, 1.1, { base: true }), '#fff6de', { at: [tx, Y0 + 2.71, tz] });
    // belfry with open arches and a warm glow inside
    const by = Y0 + 2.745;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      hb.add(belfryWall, och, { at: [tx + Math.sin(a) * 0.355, by, tz + Math.cos(a) * 0.355], rot: [0, a, 0], to: ochTop });
    }
    hb.add(G.box(0.62, 0.7, 0.62, { base: true }), '#e8963a', { at: [tx, by + 0.02, tz], mat: 'glow', to: '#ffc468' });
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) hb.add(G.box(0.1, 0.76, 0.1, { base: true }), cream, { at: [tx + dx * 0.37, by, tz + dz * 0.37] });
    for (const dx of [-0.17, 0.17]) {
      hb.add(G.cyl(0.03, 0.06, 0.1, 6, { base: true }), '#4a3a22', { at: [tx + dx, by + 0.3, tz + 0.33] });
      hb.add(G.cyl(0.03, 0.06, 0.1, 6, { base: true }), '#4a3a22', { at: [tx + s * 0.33, by + 0.3, tz + dx] });
    }
    gl.halo(tx, by + 0.4, tz + 0.4, 0.75, '#ffb85a', 0.3);
    hb.add(G.box(0.94, 0.07, 0.94, { base: true }), cream, { at: [tx, by + 0.76, tz] });
    hb.add(G.box(1.0, 0.03, 1.0, { base: true }), '#fff6de', { at: [tx, by + 0.83, tz] });
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
      hb.add(G.box(0.085, 0.13, 0.085, { base: true }), cream, { at: [tx + dx * 0.41, by + 0.86, tz + dz * 0.41] });
      hb.add(G.pyramid(0.1, 0.17), cream, { at: [tx + dx * 0.41, by + 0.99, tz + dz * 0.41] });
    }
    // octagonal lantern stage and slate cupola
    const dy = by + 0.86;
    hb.add(G.cyl(0.3, 0.32, 0.32, 8, { base: true }), och, { at: [tx, dy, tz], to: ochTop, mat: 'flat' });
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 8;
      hb.add(G.box(0.07, 0.17, 0.02), '#ffcf78', { at: [tx + Math.sin(a) * 0.292, dy + 0.17, tz + Math.cos(a) * 0.292], rot: [0, a, 0], mat: 'glow' });
    }
    hb.add(G.cyl(0.36, 0.36, 0.045, 8, { base: true }), cream, { at: [tx, dy + 0.32, tz] });
    hb.add(G.lathe([[0.34, 0], [0.335, 0.09], [0.28, 0.23], [0.18, 0.37], [0.095, 0.46], [0.06, 0.52], [0, 0.53]], 8), '#4b5864', { at: [tx, dy + 0.365, tz], to: '#8e9ca8', mat: 'flat' });
    hb.add(G.cyl(0.05, 0.062, 0.1, 8, { base: true }), cream, { at: [tx, dy + 0.885, tz] });
    hb.add(G.sphere(0.048, 8, 6), '#e9d59a', { at: [tx, dy + 1.02, tz] });
    hb.add(G.box(0.024, 0.26, 0.024, { base: true }), '#fff3cf', { at: [tx, dy + 1.05, tz] });
    hb.add(G.box(0.14, 0.024, 0.024), '#fff3cf', { at: [tx, dy + 1.22, tz] });
  }

  // nave, vault, chapel domes and the dome over the crossing
  const nz0 = zf - 0.5, nl = 3.0, nzc = nz0 - nl / 2;
  hb.add(G.box(2.9, 2.0, nl, { base: true }), '#d9a94c', { at: [cx, y0, nzc], to: '#a98038' });
  hb.add(G.box(3.0, 0.07, nl + 0.06, { base: true }), cream, { at: [cx, y0 + 2.0, nzc] });
  hb.add(G.box(2.84, 0.03, nl - 0.1, { base: true }), '#9c8478', { at: [cx, y0 + 2.07, nzc] });
  hb.add(G.cyl(0.72, 0.72, nl - 0.2, 14), '#7e6f7a', { at: [cx, y0 + 2.05, nzc], rot: [Math.PI / 2, 0, 0], to: '#a99aa2' });
  for (let i = 0; i < 6; i++) hb.add(G.torus(0.725, 0.03, 4, 12, Math.PI), cream, { at: [cx, y0 + 2.05, nz0 - 0.12 - i * 0.55] });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = cx + s * 1.1, z = nz0 - 0.42 - i * 0.6;
      hb.add(G.cyl(0.22, 0.22, 0.05, 8, { base: true }), cream, { at: [x, y0 + 2.1, z] });
      hb.add(G.dome(0.2, 8, 4), '#566370', { at: [x, y0 + 2.15, z], to: '#8e9ca8', mat: 'flat' });
      hb.add(G.cyl(0.03, 0.035, 0.07, 6, { base: true }), cream, { at: [x, y0 + 2.34, z] });
    }
    hb.add(G.box(0.05, 0.12, nl, { base: true }), cream, { at: [cx + s * 1.44, y0 + 2.07, nzc] });
  }
  const dz = nz0 - nl + 0.4;
  hb.add(G.cyl(0.46, 0.5, 0.36, 8, { base: true }), '#e0b356', { at: [cx, y0 + 2.5, dz], to: '#b88a3c', mat: 'flat' });
  hb.add(G.cyl(0.53, 0.53, 0.04, 8, { base: true }), cream, { at: [cx, y0 + 2.86, dz] });
  hb.add(G.dome(0.47, 12, 6), '#566370', { at: [cx, y0 + 2.9, dz], to: '#93a1ad', mat: 'flat' });
  hb.add(G.cyl(0.05, 0.06, 0.12, 6, { base: true }), cream, { at: [cx, y0 + 3.36, dz] });
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 8;
    hb.add(G.box(0.1, 0.18, 0.02), '#ffcf78', { at: [cx + Math.sin(a) * 0.455, y0 + 2.68, dz + Math.cos(a) * 0.455], rot: [0, a, 0], mat: 'glow' });
  }
}

function palace(hb, tb, gl, uv, x0, x1, zf) {
  const w = x1 - x0, cx = (x0 + x1) / 2, h = 1.833, d = 2.3;
  const cream = '#f6ecd0', creamLo = '#d9cba6';
  const wood = '#3f2417';
  hb.add(G.box(w + 0.08, 0.08, d + 0.08, { base: true }), '#c9bda2', { at: [cx, Y0, zf - d / 2] });
  hb.add(G.box(w, h + 0.02, d, { base: true }), '#f3b62a', { at: [cx, Y0, zf - d / 2], to: '#c78c20' });
  tb.wallZ(x0, x1, Y0 + 0.02, Y0 + 0.02 + h, zf + 0.006, uv.palace);
  // raised stone portal
  const [u0, v0, u1, v1] = uv.palace;
  const pu = (px) => u0 + ((u1 - u0) * px) / 672;
  hb.add(G.box(0.66, h + 0.02, 0.07, { base: true }), '#d8c8a0', { at: [cx, Y0, zf + 0.035] });
  tb.wallZ(cx - 0.3273, cx + 0.3273, Y0 + 0.02, Y0 + 0.02 + h, zf + 0.073, [pu(256), v0, pu(416), v1]);
  for (const s of [-1, 1]) {
    hb.add(G.box(0.1, 0.16, 0.1, { base: true }), '#e2d2aa', { at: [cx + s * 0.26, Y0 + 0.02, zf + 0.12] });
    hb.add(G.cyl(0.03, 0.036, 0.76, 8, { base: true }), '#efe2bf', { at: [cx + s * 0.26, Y0 + 0.18, zf + 0.12], to: '#d8c8a0' });
    hb.add(G.cyl(0.026, 0.03, 0.6, 8, { base: true }), '#e9dab6', { at: [cx + s * 0.26, Y0 + 1.1, zf + 0.12] });
  }
  hb.add(G.box(0.74, 0.06, 0.16, { base: true }), cream, { at: [cx, Y0 + 0.96, zf + 0.09] });
  hb.add(G.box(0.74, 0.05, 0.16, { base: true }), cream, { at: [cx, Y0 + 1.72, zf + 0.09] });
  gl.halo(cx, Y0 + 1.36, zf + 0.12, 0.3, '#ffd27a', 0.28);

  // cornice, balustrade, finials, central crest
  hb.add(G.box(w + 0.14, 0.07, d + 0.14, { base: true }), cream, { at: [cx, Y0 + h + 0.02, zf - d / 2] });
  hb.add(G.box(w + 0.04, 0.14, 0.04, { base: true }), creamLo, { at: [cx, Y0 + h + 0.09, zf - 0.0] });
  hb.add(G.box(w + 0.06, 0.025, 0.07, { base: true }), cream, { at: [cx, Y0 + h + 0.23, zf - 0.0] });
  for (const s of [-1, 1]) hb.add(G.box(0.04, 0.14, d, { base: true }), creamLo, { at: [cx + s * (w / 2), Y0 + h + 0.09, zf - d / 2] });
  for (let i = 0; i <= 6; i++) {
    const x = x0 + (i * w) / 6;
    if (i === 3) continue;
    hb.add(G.box(0.08, 0.24, 0.08, { base: true }), cream, { at: [x, Y0 + h + 0.09, zf] });
    hb.add(G.pyramid(0.09, 0.14), cream, { at: [x, Y0 + h + 0.33, zf] });
    hb.add(G.sphere(0.03, 6, 5), cream, { at: [x, Y0 + h + 0.49, zf] });
  }
  const crest = [[-0.42, 0], [0.42, 0], [0.42, 0.12], [0.3, 0.16]];
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * Math.PI;
    crest.push([Math.cos(a) * 0.26, 0.2 + Math.sin(a) * 0.3]);
  }
  crest.push([-0.3, 0.16], [-0.42, 0.12]);
  hb.add(G.extrude(crest, 0.1), '#e2d2aa', { at: [cx, Y0 + h + 0.09, zf + 0.03], to: '#c9b790' });
  hb.add(G.cyl(0.08, 0.08, 0.02, 12), '#ffd27a', { at: [cx, Y0 + h + 0.31, zf + 0.085], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  hb.add(G.torus(0.09, 0.02, 4, 12), cream, { at: [cx, Y0 + h + 0.31, zf + 0.085] });
  // roof with a glazed patio
  hb.add(G.box(w - 0.1, 0.03, d - 0.1, { base: true }), '#9a7f70', { at: [cx, Y0 + h + 0.09, zf - d / 2] });
  hb.add(G.box(1.2, 0.07, 0.9, { base: true }), cream, { at: [cx, Y0 + h + 0.12, zf - 1.25] });
  hb.add(G.pyramid(1.1, 0.22, 0.8), '#9fc0c4', { at: [cx, Y0 + h + 0.19, zf - 1.25], mat: 'glass' });
  hb.add(G.box(0.3, 0.16, 0.3, { base: true }), '#f3b62a', { at: [x0 + 0.4, Y0 + h + 0.12, zf - 1.9] });
  hb.add(G.pyramid(0.36, 0.12), '#a3604a', { at: [x0 + 0.4, Y0 + h + 0.28, zf - 1.9] });

  // the carved wooden balconies
  const bw = 0.9, bh = 0.52, bd = 0.26;
  for (const s of [-1, 1]) {
    const bx = cx + s * 0.84, by = Y0 + 1.1;
    hb.add(G.box(bw + 0.05, 0.05, bd + 0.03, { base: true }), wood, { at: [bx, by - 0.05, zf + bd / 2] });
    for (let i = 0; i < 5; i++) {
      hb.add(G.extrude([[0, 0], [0, 0.15], [0.2, 0.15]], 0.045), '#5a3521', { at: [bx - 0.4 + i * 0.2, by - 0.2, zf], rot: [0, -Math.PI / 2, 0] });
    }
    tb.wallZ(bx - bw / 2, bx + bw / 2, by, by + bh, zf + bd, uv.balcony);
    tb.wallX(bx - bw / 2, zf, zf + bd, by, by + bh, uv.balcSide, null, 1, -1);
    tb.wallX(bx + bw / 2, zf, zf + bd, by, by + bh, uv.balcSide, null, 1, 1);
    hb.add(G.box(bw + 0.1, 0.035, bd + 0.07, { base: true }), '#5a3521', { at: [bx, by + bh, zf + bd / 2], rot: [0.1, 0, 0] });
    hb.add(G.box(bw + 0.04, 0.03, 0.03, { base: true }), '#7b4b2d', { at: [bx, by + bh + 0.03, zf + 0.03] });
    gl.halo(bx, by + 0.3, zf + bd + 0.05, 0.62, '#ffb052', 0.26);
    gl.pool(bx, Y0 + 0.012, zf + 0.5, 0.8, '#ffb052', 0.22, 0.5);
  }
}

// ---------- Costa Verde ----------

const CLIFF_H = 1.7;
const SHIFT = 1.2; // the headland sits at the left edge of an upright phone
const EDGE = [[-15, -5.3], [-10.5, -4.9], [-7.2, -4.35], [-4.6, -3.95], [-2.8, -3.5], [-1.4, -2.85], [-0.45, -2.15], [0.3, -1.62], [0.85, -1.78], [1.1, -2.5], [1.15, -3.7], [1.1, -5.6], [1.1, -7.8]].map(([x, z]) => [x + SHIFT, z]);
const LH = [0.3 + SHIFT, -2.45]; // the La Marina lighthouse
const AMOR = [-0.55, -3.5]; // Parque del Amor

function coast(b, gl, rng) {
  const H = CLIFF_H;
  const curve = new THREE.CatmullRomCurve3(EDGE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const N = 132;
  const pts = curve.getSpacedPoints(N);
  const nor = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(N, i + 1)];
    const tx = c.x - a.x, tz = c.z - a.z, l = Math.hypot(tx, tz) || 1;
    return [-tz / l, tx / l];
  });
  const off = (i, o, y) => [pts[i].x + nor[i][0] * o, y, pts[i].z + nor[i][1] * o];
  let iSea = N;
  for (let i = 0; i <= N; i++) {
    if (pts[i].x > 0 && nor[i][1] < 0.45) {
      iSea = i;
      break;
    }
  }

  // the cliff face: fluted, eroded, in two strata
  const flute = pts.map((_, i) => (i % 2 ? 0.085 : -0.05) + (rng() - 0.5) * 0.08);
  const rows = [[0, 1], [0.08, 0.8], [0.19, 0.55], [0.31, 0.27], [0.52, 0]];
  const P = (i, k) => {
    const [out, hk] = rows[k];
    const f = k === 0 ? 0 : k === 4 ? flute[i] * 1.3 : flute[i];
    const yj = k > 0 && k < 4 ? (((i * 37 + k * 11) % 7) - 3) * 0.014 : 0;
    return off(i, out + f, Y0 + (H - Y0) * hk + yj);
  };
  for (const [k0, k1, c0, c1] of [[0, 2, '#b28d63', '#e6c18a'], [2, 4, '#75604f', '#b28d63']]) {
    const tri = [];
    for (let i = 0; i < N; i++) {
      for (let k = k0; k < k1; k++) {
        const A = P(i, k), B = P(i + 1, k), C = P(i + 1, k + 1), D = P(i, k + 1);
        tri.push(...A, ...D, ...C, ...A, ...C, ...B);
      }
    }
    b.add(triGeo(tri), c0, { to: c1, mat: 'flat' });
  }

  const ribbon = (i0, i1, oOut, oIn, y) => {
    const tri = [];
    for (let i = i0; i < i1; i++) {
      const A = off(i, oOut, y), B = off(i + 1, oOut, y), C = off(i + 1, oIn, y), D = off(i, oIn, y);
      tri.push(...A, ...B, ...C, ...A, ...C, ...D);
    }
    return triGeo(tri);
  };

  // plateau, clifftop park, footpath, railing
  const shape = new THREE.Shape();
  pts.forEach((p, i) => (i ? shape.lineTo(p.x, -p.z) : shape.moveTo(p.x, -p.z)));
  shape.lineTo(-15, 7.8);
  const top = new THREE.ShapeGeometry(shape);
  top.rotateX(-Math.PI / 2);
  b.add(top, '#a69e94', { at: [0, H, 0] });
  b.add(ribbon(0, N, 0.03, -1.05, H + 0.006), '#5b8c4c');
  b.add(ribbon(0, N, -0.4, -0.55, H + 0.011), '#d8cdb4');
  b.add(ribbon(0, N, 0.06, -0.02, H + 0.02), '#6d9a52');
  const railPts = [];
  for (let i = 0; i <= N; i += 2) {
    const p = off(i, -0.07, H);
    b.add(G.box(0.016, 0.12, 0.016, { base: true }), '#e2ded6', { at: p });
    railPts.push([p[0], H + 0.12, p[2]]);
  }
  b.add(G.tube(railPts, 0.008, N, 4), '#e2ded6');

  // beach and the white line where the surf dies
  b.add(ribbon(0, iSea, 1.0, 0.4, Y0 + 0.012), '#8f897f');
  b.add(ribbon(0, iSea, 1.06, 0.97, Y0 + 0.016), '#e8eef0');
  for (let i = 3; i < iSea; i += 2) {
    if (rng() > 0.55) continue;
    const p = off(i, 0.55 + rng() * 0.3, Y0);
    b.add(G.ico(0.06 + rng() * 0.09, 0), rng() > 0.5 ? '#6f5f52' : '#857464', { at: [p[0], Y0 + 0.03, p[2]], scale: [1.3, 0.7, 1], rot: [0, rng() * 3, 0], mat: 'flat' });
  }

  // park dressing
  for (let i = 6; i < N - 30; i += 5) {
    const r = rng();
    const p = off(i, -0.8 - r * 0.15, H);
    if (Math.hypot(p[0] - LH[0], p[2] - LH[1]) < 0.6 || Math.hypot(p[0] - AMOR[0], p[2] - AMOR[1]) < 0.9) continue;
    PROPS.tree(b, p[0], p[2], { y: H, scale: 0.42 + r * 0.2, leaf: '#3f7a48', leaf2: '#86b85e' });
    if (i % 10 === 6) {
      const q = off(i + 2, -0.26, H);
      lamp(b, gl, q[0], q[2], { y: H, h: 0.6, arms: 0, pool: 0.6, poolK: 0.22 });
    }
  }

  return { H, pts, nor, off, iSea, N };
}

function lighthouse(b, gl, x, y, z) {
  const navy = '#2c4f94', white = '#f3f1ea';
  b.add(G.cyl(0.36, 0.38, 0.07, 8, { base: true }), '#cfc7b6', { at: [x, y, z] });
  b.add(G.cyl(0.27, 0.29, 0.21, 8, { base: true }), white, { at: [x, y + 0.07, z], mat: 'flat' });
  b.add(G.cyl(0.31, 0.31, 0.03, 8, { base: true }), navy, { at: [x, y + 0.28, z] });
  let yy = y + 0.31;
  const bands = 5, th = 1.6, r0 = 0.205, r1 = 0.125;
  for (let i = 0; i < bands; i++) {
    const ra = lerp(r0, r1, i / bands), rb = lerp(r0, r1, (i + 1) / bands);
    b.add(G.cyl(rb, ra, th / bands, 14, { base: true }), i % 2 ? white : navy, { at: [x, yy, z], mat: 'paint' });
    yy += th / bands;
  }
  b.add(G.box(0.08, 0.15, 0.02, { base: true }), '#182340', { at: [x, y + 0.07, z + 0.285] });
  for (let i = 0; i < 3; i++) {
    const hy = 0.45 + i * 0.45;
    b.add(G.box(0.035, 0.06, 0.02), '#ffd98a', { at: [x, y + 0.31 + hy, z + lerp(r0, r1, hy / th) - 0.002], mat: 'glow' });
  }
  // gallery
  b.add(G.cyl(0.215, 0.14, 0.05, 14, { base: true }), navy, { at: [x, yy, z] });
  yy += 0.05;
  b.add(G.torus(0.205, 0.008, 4, 14), white, { at: [x, yy + 0.075, z], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    b.add(G.box(0.01, 0.075, 0.01, { base: true }), white, { at: [x + Math.cos(a) * 0.205, yy, z + Math.sin(a) * 0.205] });
  }
  // lantern room
  const lampY = yy + 0.11;
  b.add(G.cyl(0.1, 0.1, 0.22, 10, { base: true }), '#fff2bc', { at: [x, yy, z], mat: 'glow' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.add(G.box(0.012, 0.22, 0.012, { base: true }), navy, { at: [x + Math.cos(a) * 0.102, yy, z + Math.sin(a) * 0.102] });
  }
  yy += 0.22;
  b.add(G.cyl(0.135, 0.135, 0.025, 10, { base: true }), navy, { at: [x, yy, z] });
  b.add(G.cone(0.125, 0.15, 10, { base: true }), navy, { at: [x, yy + 0.025, z] });
  b.add(G.sphere(0.025, 6, 5), '#e2b84a', { at: [x, yy + 0.19, z], mat: 'metal' });
  b.add(G.box(0.006, 0.12, 0.006, { base: true }), '#d8d8d8', { at: [x, yy + 0.2, z] });
  gl.halo(x, lampY, z, 0.95, '#fff0c0', 0.55);
  gl.pool(x, y + 0.03, z, 1.1, '#ffe2a6', 0.16);
  return lampY;
}

function lightBeam() {
  const L = 6.5;
  const parts = [];
  for (const s of [1, -1]) {
    const g = new THREE.ConeGeometry(0.42, L, 14, 1, true);
    g.translate(0, -L / 2, 0);
    g.rotateZ((s * Math.PI) / 2);
    parts.push(g.toNonIndexed());
  }
  const g = new THREE.BufferGeometry();
  const n = parts[0].attributes.position.count;
  const pos = new Float32Array(n * 6);
  pos.set(parts[0].attributes.position.array, 0);
  pos.set(parts[1].attributes.position.array, n * 3);
  const colr = new Float32Array(n * 6);
  for (let i = 0; i < n * 2; i++) {
    const k = Math.max(0, 1 - Math.abs(pos[i * 3]) / L);
    const v = k * k * k * 0.006;
    colr[i * 3] = v;
    colr[i * 3 + 1] = v * 0.92;
    colr[i * 3 + 2] = v * 0.7;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
  }));
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;
  return mesh;
}

function paraglider(colors, pilot) {
  const b = new Bake();
  const n = 9, R = 0.62, span = 1.9;
  const pt = (i) => {
    const a = ((i - (n - 1) / 2) / n) * span;
    return [Math.sin(a) * R, (Math.cos(a) - 1) * R, a];
  };
  for (let i = 0; i < n; i++) {
    const [x, y, a] = pt(i);
    b.add(G.box(0.142, 0.035, 0.3), colors[i % colors.length], { at: [x, y, 0], rot: [0, 0, -a] });
    b.add(G.cyl(0.019, 0.019, 0.142, 5), '#ffffff', { at: [x, y, 0.15], rot: [0, 0, Math.PI / 2 - a] });
    b.add(G.box(0.142, 0.02, 0.1), colors[i % colors.length], { at: [x, y - 0.004, -0.19], rot: [0, 0, -a] });
  }
  const seat = [0, -0.86, 0];
  for (let i = 0; i < n; i += 2) {
    const [x, y] = pt(i);
    rod(b, [seat[0] + Math.sign(x) * 0.04, seat[1] + 0.08, 0], [x, y, 0.1], 0.004, '#3a3a40', { seg: 3 });
    rod(b, [seat[0] + Math.sign(x) * 0.04, seat[1] + 0.08, 0], [x, y, -0.12], 0.004, '#3a3a40', { seg: 3 });
  }
  b.add(G.box(0.09, 0.13, 0.11), pilot, { at: [0, -0.86, -0.01] });
  b.add(G.sphere(0.036, 8, 6), '#f4f1ea', { at: [0, -0.76, 0.02] });
  b.add(G.box(0.03, 0.03, 0.14), '#2c3140', { at: [-0.025, -0.93, 0.07] });
  b.add(G.box(0.03, 0.03, 0.14), '#2c3140', { at: [0.025, -0.93, 0.07] });
  return b.build();
}

// ---------- Cerro San Cristobal ----------

const PEAK = [13.6, -5.7];
function hillH(x, z) {
  const g = (px, pz, H, sx, sz) => H * Math.exp(-Math.pow(((x - px) / sx) ** 2 + ((z - pz) / sz) ** 2, 0.72));
  let h = g(PEAK[0], PEAK[1], 2.6, 1.6, 1.5) + g(16.6, -6.4, 1.9, 2.0, 1.4) + g(20.0, -6.6, 1.6, 2.6, 1.5) + g(11.6, -6.6, 1.1, 1.3, 1.1);
  h += 0.06 * Math.sin(x * 3.1 + z * 1.7) + 0.04 * Math.sin(x * 5.3 - z * 4.1);
  return Math.max(0, h * smooth((-4.3 - z) / 1.0) * smooth((x - 10.4) / 1.2) - 0.03);
}

function cerro(b, gl, rng) {
  const X0 = 10.0, X1 = 23.5, Z0 = -7.6, Z1 = -4.2, nx = 46, nz = 14;
  const P = (i, j) => {
    const edge = i === 0 || j === 0 || i === nx || j === nz;
    const x = lerp(X0, X1, i / nx) + (edge ? 0 : Math.sin(i * 12.9 + j * 78.2) * 0.07);
    const z = lerp(Z0, Z1, j / nz) + (edge ? 0 : Math.sin(i * 39.3 + j * 11.1) * 0.06);
    return [x, Y0 + hillH(x, z) - 0.012, z];
  };
  const tri = [];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), D = P(i, j + 1);
      tri.push(...A, ...D, ...C, ...A, ...C, ...B);
    }
  }
  b.add(triGeo(tri), '#84705f', { to: '#cdb596', mat: 'flat' });

  // the cross
  const [px, pz] = PEAK;
  const py = Y0 + hillH(px, pz);
  b.add(G.cyl(0.2, 0.26, 0.08, 8, { base: true }), '#b9ad98', { at: [px, py - 0.03, pz], mat: 'flat' });
  b.add(G.box(0.16, 0.12, 0.16, { base: true }), '#e6dfd0', { at: [px, py + 0.04, pz] });
  b.add(G.box(0.07, 0.62, 0.07, { base: true }), '#fff8e6', { at: [px, py + 0.16, pz], mat: 'glow' });
  b.add(G.box(0.36, 0.07, 0.07), '#fff8e6', { at: [px, py + 0.57, pz], mat: 'glow' });
  gl.halo(px, py + 0.5, pz, 1.25, '#fff0d0', 0.5);
  gl.halo(px, py + 0.5, pz, 0.45, '#ffffff', 0.5);
  gl.pool(px, py + 0.06, pz, 0.8, '#fff0d0', 0.2);
  // mirador wall and antennas
  b.add(G.torus(0.34, 0.02, 4, 10), '#d8d0c0', { at: [px, py + 0.03, pz], rot: [Math.PI / 2, 0, 0] });
  const blink = new Bake();
  for (const [ax, az, ah] of [[px + 0.62, pz - 0.2, 0.5], [px + 0.95, pz - 0.38, 0.4], [px - 0.6, pz - 0.3, 0.34]]) {
    const ay = Y0 + hillH(ax, az);
    b.add(G.cyl(0.006, 0.014, ah, 4, { base: true }), '#c9c2c0', { at: [ax, ay, az] });
    b.add(G.box(0.06, 0.008, 0.008), '#c9c2c0', { at: [ax, ay + ah * 0.7, az] });
    blink.add(G.sphere(0.02, 6, 4), '#ff4a3a', { at: [ax, ay + ah + 0.01, az], mat: 'glow' });
  }

  // hundreds of small houses climbing the slopes
  const pal = ['#f2cf58', '#e88f6c', '#72b4d4', '#f0e6d2', '#b2d680', '#f2a090', '#c8a2e0', '#62c0ae', '#f4ae4c', '#ea6a5c', '#8fa8e0'];
  for (let gx = 10.6; gx < 22.6; gx += 0.236) {
    for (let gz = -7.05; gz < -4.55; gz += 0.214) {
      const r = [rng(), rng(), rng(), rng(), rng(), rng(), rng(), rng()];
      const x = gx + (r[0] - 0.5) * 0.1, z = gz + (r[1] - 0.5) * 0.08;
      const h = hillH(x, z);
      if (h < 0.05 || h > 2.0) continue;
      if (Math.hypot(x - px, z - pz) < 0.8) continue;
      if (r[2] > 0.95 - h * 0.34) continue;
      const w = 0.15 + r[3] * 0.07, d = 0.14 + r[4] * 0.05;
      const hh = 0.11 + r[5] * 0.09 + (r[2] < 0.1 ? 0.11 : 0);
      const lo = Math.min(h, hillH(x, z + d / 2), hillH(x - w / 2, z + d / 2), hillH(x + w / 2, z + d / 2)) - 0.02;
      const c = pal[(r[6] * pal.length) | 0];
      b.add(G.box(w, h - lo + hh, d, { base: true }), shade(c, 0.66), { at: [x, Y0 + lo, z], to: c });
      if (r[7] > 0.45) b.add(G.box(w + 0.025, 0.012, d + 0.025, { base: true }), r[7] > 0.75 ? '#d8d2c6' : '#b5745a', { at: [x, Y0 + h + hh, z] });
      const wy = Y0 + h + hh * 0.55;
      if (r[0] < 0.72) b.add(G.plane(0.036, 0.042), r[1] < 0.85 ? '#ffd27a' : '#cfe6ff', { at: [x - w * 0.22, wy, z + d / 2 + 0.003], mat: 'glow' });
      if (r[3] < 0.4) b.add(G.plane(0.036, 0.042), '#ffc266', { at: [x + w * 0.22, wy, z + d / 2 + 0.003], mat: 'glow' });
    }
  }

  // the yellow stairways, with a few lamps
  for (const [sx0, tx, tz, wig] of [[12.4, px - 0.2, pz + 0.55, 0.12], [14.7, px + 0.4, pz + 0.6, -0.12], [16.9, 16.7, -6.4, 0.12], [19.7, 20.0, -6.6, -0.12]]) {
    let prev = null;
    for (let k = 0; k <= 14; k++) {
      const s = 0.05 + (k / 14) * 0.9;
      const x = lerp(sx0, tx, s) + Math.sin(k * 1.9) * wig, z = lerp(-4.55, tz, s);
      const p = [x, Y0 + hillH(x, z) + 0.022, z];
      if (prev) rod(b, prev, p, 0.02, '#f0c62e', { seg: 4 });
      if (k % 4 === 2) {
        b.add(G.sphere(0.022, 6, 4), '#ffd88a', { at: [p[0] + 0.05, p[1] + 0.1, p[2]], mat: 'glow' });
        gl.halo(p[0] + 0.05, p[1] + 0.1, p[2], 0.2, WARM, 0.3);
      }
      prev = p;
    }
  }
  return blink.build();
}

// ---------- filler buildings ----------

// A house front of textured walls with a parapet and roof clutter. `o.y` is the
// ground it stands on, `o.face` picks the facade ('casona', 'colA', 'colB'),
// `o.balcony` adds projecting closed wooden balconies.
function colonialHouse(tb, b, uv, x0, x1, zf, d, h, tint, rng, variant = 0, o = {}) {
  const y = o.y === undefined ? Y0 : o.y;
  const faces = o.face === 'casona' ? [uv.casona] : o.face === 'colA' ? [uv.colA] : o.face === 'colB' ? [uv.colB] : [uv.colA, uv.colB];
  const tiles = Math.max(1, Math.round((x1 - x0) / 0.75));
  const w = (x1 - x0) / tiles;
  for (let i = 0; i < tiles; i++) tb.wallZ(x0 + i * w, x0 + (i + 1) * w, y, y + h, zf, faces[(i + variant) % faces.length], tint);
  const tz = Math.max(1, Math.round(d / 0.75));
  const side = o.face === 'casona' ? uv.casona : uv.colB;
  tb.wallX(x0, zf - d, zf, y, y + h, side, tint, tz, -1);
  tb.wallX(x1, zf - d, zf, y, y + h, side, tint, tz, 1);
  const cx = (x0 + x1) / 2, zc = zf - d / 2, yt = y + h;
  b.add(G.box(x1 - x0 + 0.07, 0.05, d + 0.07, { base: true }), '#f3ecdc', { at: [cx, yt, zc] });
  b.add(G.box(x1 - x0 - 0.02, 0.1, 0.035, { base: true }), tint, { at: [cx, yt + 0.05, zf - 0.02] });
  b.add(G.box(x1 - x0 - 0.1, 0.03, d - 0.1, { base: true }), ['#a98f7c', '#b8a690', '#9a8a80', '#b39484', '#a7a39a'][(rng() * 5) | 0], { at: [cx, yt + 0.05, zc] });
  if (o.face === 'casona') {
    // a balustraded parapet with urns, as on the republican houses
    b.add(G.box(x1 - x0 + 0.02, 0.025, 0.05, { base: true }), '#fbf6ea', { at: [cx, yt + 0.15, zf - 0.02] });
    for (let x = x0 + 0.06; x < x1 - 0.03; x += 0.07) b.add(G.cyl(0.012, 0.016, 0.1, 5, { base: true }), '#fbf6ea', { at: [x, yt + 0.05, zf - 0.02] });
    for (const x of [x0 + 0.04, x1 - 0.04]) {
      b.add(G.box(0.07, 0.17, 0.07, { base: true }), '#fbf6ea', { at: [x, yt + 0.05, zf - 0.02] });
      b.add(G.lathe([[0.025, 0], [0.04, 0.03], [0.03, 0.07], [0.012, 0.09], [0, 0.1]], 8), tint, { at: [x, yt + 0.22, zf - 0.02] });
    }
  }
  if (o.balcony) {
    for (let i = 0; i < tiles; i++) {
      const x = x0 + (i + 0.5) * w, by = y + h * 0.56, bw = w * 0.56, bh = h * 0.3;
      b.add(G.box(bw, bh, 0.12, { base: true }), '#53321e', { at: [x, by, zf + 0.06] });
      b.add(G.box(bw + 0.05, 0.03, 0.16, { base: true }), '#3b2314', { at: [x, by + bh, zf + 0.07] });
      b.add(G.box(bw + 0.03, 0.025, 0.15, { base: true }), '#3b2314', { at: [x, by - 0.025, zf + 0.07] });
      for (let k = 0; k <= 4; k++) b.add(G.box(0.012, bh * 0.92, 0.01, { base: true }), '#9a673e', { at: [x - bw / 2 + (k * bw) / 4, by + 0.01, zf + 0.122] });
      b.add(G.box(bw * 0.9, bh * 0.4, 0.004, { base: true }), '#ffc06a', { at: [x, by + bh * 0.48, zf + 0.121], mat: 'glow' });
      for (const s of [-1, 1]) b.add(G.extrude([[0, 0], [0, 0.07], [0.09, 0.07]], 0.025), '#3b2314', { at: [x + s * bw * 0.35, by - 0.095, zf], rot: [0, -Math.PI / 2, 0] });
    }
  }
  // teatinas (Lima's roof skylights), a water tank, a roof hut
  for (let i = 0; i < tiles; i++) {
    const x = x0 + (i + 0.5) * w;
    const r = rng();
    if (r < 0.55) {
      b.add(G.extrude([[0, 0], [0.2, 0], [0, 0.15]], 0.16), '#e9e2d4', { at: [x - 0.1, yt + 0.08, zc + (r - 0.3) * 0.5], rot: [0, -Math.PI / 2, 0] });
    } else if (r < 0.8) {
      b.add(G.cyl(0.07, 0.07, 0.13, 8, { base: true }), '#3f4a58', { at: [x, yt + 0.12, zc - 0.1] });
      b.add(G.box(0.16, 0.04, 0.16, { base: true }), '#8a8076', { at: [x, yt + 0.08, zc - 0.1] });
    } else {
      b.add(G.box(0.3, 0.2, 0.26, { base: true }), tint, { at: [x, yt + 0.08, zc - 0.1] });
      b.add(G.box(0.34, 0.025, 0.3, { base: true }), '#f3ecdc', { at: [x, yt + 0.28, zc - 0.1] });
    }
  }
}

function apartment(tb, b, uv, x, z, w, d, h, tint, rng) {
  const rowsN = Math.max(1, Math.round(h / 1.0));
  const th = h / rowsN;
  const tx = Math.max(1, Math.round(w / 0.6)), tz = Math.max(1, Math.round(d / 0.6));
  for (let r = 0; r < rowsN; r++) tb.block(x - w / 2, x + w / 2, CLIFF_H + r * th, CLIFF_H + (r + 1) * th, z - d / 2, z + d / 2, uv.modern, tint, tx, tz);
  const yt = CLIFF_H + h;
  b.add(G.box(w + 0.05, 0.05, d + 0.05, { base: true }), '#f4f2ec', { at: [x, yt, z] });
  b.add(G.box(w * 0.4, 0.12, d * 0.4, { base: true }), '#cfcdc6', { at: [x + (rng() - 0.5) * w * 0.3, yt + 0.05, z - d * 0.1] });
  b.add(G.cyl(0.05, 0.05, 0.1, 6, { base: true }), '#59626e', { at: [x - w * 0.28, yt + 0.05, z + d * 0.2] });
  if (rng() > 0.5) b.add(G.sphere(0.018, 5, 4), '#ff4a3a', { at: [x, yt + 0.19, z - d * 0.1], mat: 'glow' });
}

function churchTower(b, gl, x, z, h, wall, wallTop) {
  const cream = '#f6ecd0';
  b.add(G.box(0.62, h * 0.55, 0.62, { base: true }), wall, { at: [x, Y0, z], to: wallTop });
  b.add(G.box(0.7, 0.05, 0.7, { base: true }), cream, { at: [x, Y0 + h * 0.55, z] });
  b.add(G.cyl(0.27, 0.3, h * 0.22, 8, { base: true }), wall, { at: [x, Y0 + h * 0.55 + 0.05, z], to: wallTop, mat: 'flat' });
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 8;
    b.add(G.box(0.08, h * 0.13, 0.02), '#ffc670', { at: [x + Math.sin(a) * 0.272, Y0 + h * 0.67, z + Math.cos(a) * 0.272], rot: [0, a, 0], mat: 'glow' });
  }
  b.add(G.cyl(0.33, 0.33, 0.04, 8, { base: true }), cream, { at: [x, Y0 + h * 0.77 + 0.05, z] });
  b.add(G.cyl(0.2, 0.23, h * 0.1, 8, { base: true }), wall, { at: [x, Y0 + h * 0.77 + 0.09, z], mat: 'flat' });
  b.add(G.dome(0.22, 8, 4), '#5d6874', { at: [x, Y0 + h * 0.87 + 0.09, z], to: '#93a1ad', mat: 'flat' });
  b.add(G.box(0.018, 0.16, 0.018, { base: true }), cream, { at: [x, Y0 + h * 0.87 + 0.3, z] });
  b.add(G.box(0.09, 0.018, 0.018), cream, { at: [x, Y0 + h * 0.87 + 0.41, z] });
  gl.halo(x, Y0 + h * 0.67, z + 0.3, 0.5, '#ffb85a', 0.2);
}

// ---------- Barranco ----------
// Barranco stands on a terrace above the promenade. The Bajada de los Banos
// runs back through it in a cleft, crossed by the Puente de los Suspiros, with
// La Ermita at its head.

const UP = 0.62;
const TOP = Y0 + UP;
const RAV = [4.45, 5.75]; // the cleft of the Bajada
const RZF = -1.25; // front of the terrace
const RZS = -2.4; // foot of the steps
const RZT = -3.3; // top of the steps
const PLAT = [2.45, 24.5, -4.75]; // x0, x1 and back of the terrace
const BOUG = ['#c2257a', '#d93a8e', '#e85aa6', '#a81e66', '#f07ab8'];

function bougainvillea(b, x0, x1, y0, y1, z, rng, n) {
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, rng()), y = lerp(y0, y1, Math.sqrt(rng()));
    const r = 0.025 + rng() * 0.04;
    b.add(G.ico(r, 0), rng() < 0.2 ? '#3f6b3a' : BOUG[(rng() * BOUG.length) | 0], { at: [x, y, z + rng() * 0.05], scale: [1.3, 1, 0.8], mat: 'flat' });
  }
}

function terrace(b, tb, uv, rng) {
  const [rx0, rx1] = RAV;
  const stone = '#8f8070', stoneTop = '#b3a491';
  const blk = (x0, x1, zf, zb) => b.add(G.box(x1 - x0, UP, zf - zb, { base: true }), stone, { at: [(x0 + x1) / 2, Y0, (zf + zb) / 2], to: stoneTop });
  blk(PLAT[0], rx0, RZF, PLAT[2]);
  blk(rx1, PLAT[1], RZF, PLAT[2]);
  blk(rx0, rx1, RZT, PLAT[2]);
  // the terrace top: worn paving
  const pave = (x0, x1, zf, zb) => b.add(G.box(x1 - x0, 0.006, zf - zb, { base: true }), '#b8ad9c', { at: [(x0 + x1) / 2, TOP, (zf + zb) / 2] });
  pave(PLAT[0], rx0, RZF, PLAT[2]);
  pave(rx1, PLAT[1], RZF, PLAT[2]);
  pave(rx0, rx1, RZT, PLAT[2]);
  // coping along the front and down both sides of the cleft
  for (const [x0, x1] of [[PLAT[0], rx0], [rx1, PLAT[1]]]) b.add(G.box(x1 - x0 + 0.04, 0.04, 0.1, { base: true }), '#e2d8c6', { at: [(x0 + x1) / 2, TOP, RZF - 0.03] });
  for (const x of [rx0 - 0.04, rx1 + 0.04]) b.add(G.box(0.1, 0.04, RZF - RZT, { base: true }), '#e2d8c6', { at: [x, TOP, (RZF + RZT) / 2] });
  // murals on the retaining wall either side of the Bajada
  tb.wallZ(PLAT[0] + 0.05, rx0 - 0.05, Y0 + 0.04, TOP - 0.03, RZF + 0.003, uv.mural2);
  tb.wallZ(rx1 + 0.05, 8.55, Y0 + 0.04, TOP - 0.03, RZF + 0.003, uv.mural2, '#ffe2d0');
  // the floor of the Bajada: cobbles with a stone gutter, then the steps up
  b.add(G.box(rx1 - rx0, 0.012, RZS - -0.62 > 0 ? 0 : -0.62 - RZS, { base: true }), '#857a6d', { at: [(rx0 + rx1) / 2, Y0, (RZS - 0.62) / 2] });
  b.add(G.box(0.08, 0.016, -0.62 - RZS, { base: true }), '#b2a796', { at: [(rx0 + rx1) / 2, Y0, (RZS - 0.62) / 2] });
  const nS = 10;
  const dz = (RZS - RZT) / nS;
  for (let i = 0; i < nS; i++) {
    const zc = RZS - (i + 0.5) * dz;
    b.add(G.box(rx1 - rx0, ((i + 1) * UP) / nS, dz, { base: true }), i % 2 ? '#a39686' : '#ada190', { at: [(rx0 + rx1) / 2, Y0, zc] });
    b.add(G.box(rx1 - rx0, 0.012, 0.025, { base: true }), '#d6ccba', { at: [(rx0 + rx1) / 2, Y0 + ((i + 1) * UP) / nS, zc + dz / 2 - 0.012] });
  }
  // iron handrails up the steps
  for (const x of [rx0 + 0.08, rx1 - 0.08]) {
    rod(b, [x, Y0 + 0.2, RZS + 0.05], [x, TOP + 0.2, RZT - 0.02], 0.008, '#2a2a2e');
    for (let i = 0; i <= 3; i++) {
      const k = i / 3;
      b.add(G.box(0.012, 0.2, 0.012, { base: true }), '#2a2a2e', { at: [x, Y0 + UP * k, lerp(RZS + 0.05, RZT - 0.02, k)] });
    }
  }
  // bougainvillea spilling over the wall, ivy in the cleft
  bougainvillea(b, 8.7, 11.8, Y0 + 0.25, TOP + 0.05, RZF + 0.02, rng, 110);
  bougainvillea(b, 12.0, 24.4, Y0 + 0.3, TOP + 0.05, RZF + 0.02, rng, 250);
  bougainvillea(b, PLAT[0] + 0.05, PLAT[0] + 0.5, Y0 + 0.2, TOP + 0.05, RZF + 0.02, rng, 14);
  for (const x of [rx0 + 0.01, rx1 - 0.06]) {
    for (let i = 0; i < 26; i++) {
      const z = lerp(RZF - 0.1, RZS, rng());
      b.add(G.ico(0.04 + rng() * 0.04, 0), rng() < 0.45 ? BOUG[(rng() * 5) | 0] : '#3f6b3a', { at: [x + rng() * 0.05, Y0 + 0.15 + rng() * (UP - 0.1), z], mat: 'flat' });
    }
  }
}

// The wooden Puente de los Suspiros over the Bajada.
function suspiros(b, gl) {
  const [rx0, rx1] = RAV;
  const z = -1.95, xa = rx0 - 0.32, xb = rx1 + 0.32, L = xb - xa, cx = (xa + xb) / 2, W = 0.44;
  const wood = '#6a4329', dark = '#3e2716', rail = '#7a4c2c';
  const y = TOP + 0.035; // walking surface
  b.add(G.box(L, 0.06, W, { base: true }), wood, { at: [cx, y - 0.06, z] });
  for (let x = xa + 0.05; x < xb; x += 0.075) b.add(G.box(0.01, 0.004, W - 0.03, { base: true }), dark, { at: [x, y, z] });
  // two beams and knee braces from the walls of the cleft
  for (const s of [-1, 1]) {
    b.add(G.box(L - 0.1, 0.09, 0.06), dark, { at: [cx, y - 0.1, z + s * 0.15] });
    for (const [x0, x1] of [[rx0, rx0 + 0.34], [rx1, rx1 - 0.34]]) {
      rod(b, [x0, Y0 + 0.2, z + s * 0.15], [x1, y - 0.13, z + s * 0.15], 0.018, dark, { seg: 4 });
    }
    rod(b, [rx0 + 0.34, y - 0.13, z + s * 0.15], [rx1 - 0.34, y - 0.13, z + s * 0.15], 0.018, dark, { seg: 4 });
  }
  // railings: posts, rails and a lattice of crosses
  for (const s of [-1, 1]) {
    const zz = z + s * (W / 2 - 0.02);
    const n = 10;
    for (let i = 0; i <= n; i++) {
      const x = xa + 0.03 + (i * (L - 0.06)) / n;
      b.add(G.box(0.03, 0.24, 0.03, { base: true }), rail, { at: [x, y, zz] });
      b.add(G.pyramid(0.04, 0.03), rail, { at: [x, y + 0.24, zz] });
      if (i < n) {
        const xn = xa + 0.03 + ((i + 1) * (L - 0.06)) / n;
        rod(b, [x, y + 0.04, zz], [xn, y + 0.19, zz], 0.006, '#8d5d38', { seg: 3 });
        rod(b, [x, y + 0.19, zz], [xn, y + 0.04, zz], 0.006, '#8d5d38', { seg: 3 });
      }
    }
    b.add(G.box(L - 0.02, 0.025, 0.045, { base: true }), '#8d5d38', { at: [cx, y + 0.21, zz] });
    b.add(G.box(L - 0.04, 0.015, 0.03, { base: true }), rail, { at: [cx, y + 0.03, zz] });
  }
  // iron lamps at the four corners
  for (const x of [xa + 0.03, xb - 0.03]) {
    for (const s of [-1, 1]) lamp(b, gl, x, z + s * (W / 2 - 0.02), { y: y + 0.24, h: 0.3, arms: 0, pool: 0.35, poolK: 0.18 });
  }
  gl.pool(cx, Y0 + 0.02, z + 0.35, 0.6, WARM, 0.22, 0.5);
}

// La Ermita: pale yellow, its roof fallen in, the bell gable cracked and broken.
function ermita(hb, gl, x, zf) {
  const y = TOP;
  const W = 1.25, D = 1.6, Hw = 0.92;
  const yel = '#d9b24e', yelTop = '#e9cc78', trim = '#f3e6c4', trimLo = '#cdbb8a';
  hb.add(G.box(W + 0.1, 0.05, D + 0.1, { base: true }), '#c9bca2', { at: [x, y, zf - D / 2] });
  // nave walls standing open to the sky at the back
  for (const s of [-1, 1]) hb.add(G.box(0.1, Hw, D, { base: true }), yel, { at: [x + s * (W / 2 - 0.05), y + 0.05, zf - D / 2], to: yelTop });
  hb.add(G.box(W, Hw * 0.75, 0.1, { base: true }), yel, { at: [x, y + 0.05, zf - D + 0.05], to: yelTop });
  hb.add(G.box(W - 0.2, 0.02, D - 0.2, { base: true }), '#6a5a4a', { at: [x, y + 0.05, zf - D / 2] });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      hb.add(G.box(0.012, 0.24, 0.12, { base: true }), '#5a4a3e', { at: [x + s * W / 2, y + 0.4, zf - 0.4 - i * 0.45] });
      hb.add(G.cyl(0.06, 0.06, 0.012, 8), '#5a4a3e', { at: [x + s * W / 2, y + 0.64, zf - 0.4 - i * 0.45], rot: [0, 0, Math.PI / 2] });
    }
  }
  // a tiled roof over the front half only, and bare rafters over the rest
  const rl = Math.hypot(W / 2 + 0.06, 0.32);
  const ra = Math.atan2(0.32, W / 2 + 0.06);
  for (const s of [-1, 1]) hb.add(G.box(rl, 0.035, D * 0.45), '#a4664a', { at: [x + (s * (W / 2 + 0.06)) / 2, y + 0.05 + Hw + 0.16, zf - 0.12 - D * 0.225], rot: [0, 0, -s * ra], to: '#c08060' });
  for (let i = 0; i < 4; i++) {
    const zz = zf - 0.12 - D * 0.5 - i * 0.22;
    for (const s of [-1, 1]) {
      if (i === 2 && s > 0) continue;
      hb.add(G.box(rl, 0.025, 0.03), '#4f3a2a', { at: [x + (s * (W / 2 + 0.06)) / 2, y + 0.05 + Hw + 0.16, zz], rot: [0, 0, -s * ra * (i === 3 ? 0.6 : 1)] });
    }
  }
  hb.add(G.box(0.03, 0.03, D * 0.85), '#4f3a2a', { at: [x, y + 0.05 + Hw + 0.31, zf - D * 0.5] });
  // the front: a curved pediment, the door, an oculus
  const P = [[-W / 2, 0], [W / 2, 0], [W / 2, Hw], [0.44, Hw], [0.44, Hw + 0.08], [0.3, Hw + 0.14], [0.2, Hw + 0.26], [0.1, Hw + 0.32], [0, Hw + 0.34], [-0.1, Hw + 0.32], [-0.2, Hw + 0.26], [-0.3, Hw + 0.14], [-0.44, Hw + 0.08], [-0.44, Hw], [-W / 2, Hw]];
  const door = archPts(0, 0.03, 0.3, 0.3, 8);
  const ocul = [];
  for (let i = 0; i < 12; i++) ocul.push([Math.cos((-i / 12) * Math.PI * 2) * 0.085, Hw - 0.12 + Math.sin((-i / 12) * Math.PI * 2) * 0.085]);
  hb.add(G.extrude(P, 0.1, { holes: [door, ocul] }), yel, { at: [x, y + 0.05, zf - 0.05], to: yelTop });
  hb.add(G.box(0.3, 0.46, 0.03, { base: true }), '#4a2c1c', { at: [x, y + 0.08, zf - 0.07] });
  hb.add(G.cyl(0.09, 0.09, 0.02, 12), '#c98a3e', { at: [x, y + 0.05 + Hw - 0.12, zf - 0.08], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  hb.add(G.torus(0.095, 0.018, 4, 14), trim, { at: [x, y + 0.05 + Hw - 0.12, zf + 0.005] });
  // door surround, pilasters and cornice
  hb.add(G.extrude([...archPts(0, 0, 0.42, 0.3, 8)], 0.03, { holes: [archPts(0, 0.0001, 0.3, 0.3, 8)] }), trim, { at: [x, y + 0.05, zf + 0.012] });
  for (const px of [-0.58, -0.3, 0.3, 0.58]) hb.add(G.box(0.07, Hw - 0.05, 0.035, { base: true }), trim, { at: [x + px, y + 0.05, zf + 0.012], to: trimLo });
  hb.add(G.box(W + 0.08, 0.05, 0.08, { base: true }), trim, { at: [x, y + 0.05 + Hw - 0.03, zf] });
  for (const s of [-1, 1]) {
    hb.add(G.box(0.14, 0.22, 0.02, { base: true }), trim, { at: [x + s * 0.44, y + 0.5, zf + 0.012] });
    hb.add(G.box(0.1, 0.17, 0.02, { base: true }), '#3d3036', { at: [x + s * 0.44, y + 0.525, zf + 0.016] });
    for (let k = -1; k <= 1; k++) hb.add(G.box(0.008, 0.17, 0.012, { base: true }), '#1f1a1c', { at: [x + s * 0.44 + k * 0.03, y + 0.525, zf + 0.026] });
    hb.add(G.box(0.18, 0.03, 0.05, { base: true }), trim, { at: [x + s * 0.44, y + 0.72, zf + 0.02] });
  }
  hb.add(G.box(0.008, 0.3, 0.01), '#8a6a3a', { at: [x + 0.2, y + 0.82, zf + 0.002], rot: [0, 0, 0.4] });
  hb.add(G.box(0.008, 0.2, 0.01), '#8a6a3a', { at: [x + 0.25, y + 0.62, zf + 0.002], rot: [0, 0, -0.3] });
  for (const s of [-1, 1]) {
    hb.add(G.box(0.07, 0.12, 0.07, { base: true }), trim, { at: [x + s * 0.58, y + 0.05 + Hw + 0.02, zf - 0.02] });
    hb.add(G.sphere(0.04, 8, 6), trim, { at: [x + s * 0.58, y + 0.05 + Hw + 0.18, zf - 0.02] });
  }
  // the bell gable, cracked, its top broken away on one side
  const by = y + 0.05 + Hw + 0.26;
  const E = [[-0.27, 0], [0.27, 0], [0.27, 0.36], [0.2, 0.44], [0.13, 0.38], [0.08, 0.47], [0.02, 0.41], [-0.05, 0.56], [-0.13, 0.6], [-0.27, 0.6]];
  hb.add(G.extrude(E, 0.08, { holes: [archPts(-0.12, 0.1, 0.13, 0.14, 6), archPts(0.12, 0.1, 0.13, 0.1, 6)] }), yel, { at: [x, by, zf - 0.06], to: yelTop });
  hb.add(G.box(0.58, 0.03, 0.11, { base: true }), trim, { at: [x, by, zf - 0.06] });
  hb.add(G.lathe([[0.0, 0.0], [0.045, 0.005], [0.04, 0.04], [0.025, 0.08], [0, 0.085]], 8), '#5d4a2e', { at: [x - 0.12, by + 0.11, zf - 0.06], mat: 'metal' });
  hb.add(G.box(0.01, 0.2, 0.012), '#5a4a3e', { at: [x + 0.04, by + 0.26, zf - 0.015], rot: [0, 0, 0.35] });
  hb.add(G.box(0.01, 0.14, 0.012), '#5a4a3e', { at: [x + 0.02, by + 0.13, zf - 0.015], rot: [0, 0, -0.25] });
  // fallen stones and the warm floodlight
  for (let i = 0; i < 6; i++) hb.add(G.ico(0.03 + (i % 3) * 0.012, 0), '#d8c48a', { at: [x + 0.3 + (i % 3) * 0.06, y + 0.07, zf + 0.12 + (i >> 1) * 0.04], rot: [i, i * 2, 0], mat: 'flat' });
  gl.halo(x, y + 0.6, zf + 0.25, 0.9, '#ffcf8a', 0.12);
  gl.pool(x, y + 0.01, zf + 0.4, 0.9, '#ffbe70', 0.24, 0.45);
}

// The Biblioteca Municipal with its clock tower, on the far side of the park.
function library(hb, tb, gl, uv, cx, zf) {
  const y = TOP;
  const W = 2.3, D = 0.85, Hb = 0.66;
  const wall = '#e9c98a', wallTop = '#f4dfae', trim = '#fbf4e2', trimLo = '#ddd0b0';
  hb.add(G.box(W + 0.08, 0.06, D + 0.08, { base: true }), '#cdbfa6', { at: [cx, y, zf - D / 2] });
  hb.add(G.box(W, Hb, D, { base: true }), wall, { at: [cx, y + 0.06, zf - D / 2], to: wallTop });
  // arcade along the front, lit from within
  const n = 7, aw = (W - 0.3) / n;
  const holes = [];
  for (let i = 0; i < n; i++) holes.push(archPts(-W / 2 + 0.15 + (i + 0.5) * aw, 0.06, aw * 0.62, 0.2, 6));
  hb.add(G.box(W - 0.2, 0.36, 0.01, { base: true }), '#ffcf86', { at: [cx, y + 0.08, zf + 0.005], mat: 'glow' });
  hb.add(G.extrude([[-W / 2, 0], [W / 2, 0], [W / 2, Hb], [-W / 2, Hb]], 0.05, { holes }), wall, { at: [cx, y + 0.06, zf + 0.12], to: wallTop });
  for (const s of [-1, 1]) hb.add(G.box(0.05, Hb, 0.14, { base: true }), wall, { at: [cx + s * (W / 2 - 0.025), y + 0.06, zf + 0.07] });
  hb.add(G.box(W + 0.02, 0.02, 0.15, { base: true }), '#b9ab90', { at: [cx, y + 0.06, zf + 0.07] });
  for (let i = 0; i <= n; i++) hb.add(G.box(0.045, Hb - 0.08, 0.02, { base: true }), trim, { at: [cx - W / 2 + 0.15 + i * aw, y + 0.08, zf + 0.15], to: trimLo });
  // cornice and balustrade
  hb.add(G.box(W + 0.1, 0.05, D + 0.22, { base: true }), trim, { at: [cx, y + 0.06 + Hb, zf - D / 2 + 0.07] });
  for (let x = cx - W / 2 + 0.04; x <= cx + W / 2 - 0.03; x += 0.065) hb.add(G.cyl(0.012, 0.016, 0.09, 5, { base: true }), trim, { at: [x, y + 0.11 + Hb, zf + 0.16] });
  hb.add(G.box(W + 0.06, 0.025, 0.05, { base: true }), trim, { at: [cx, y + 0.2 + Hb, zf + 0.16] });
  hb.add(G.box(W - 0.05, 0.02, D - 0.05, { base: true }), '#a08a74', { at: [cx, y + 0.11 + Hb, zf - D / 2] });
  // the tower
  const T = 0.42, tz = zf - 0.15;
  const t0 = y + 0.06 + Hb;
  hb.add(G.box(T, 1.0, T, { base: true }), wall, { at: [cx, t0, tz], to: wallTop });
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) hb.add(G.box(0.06, 1.0, 0.06, { base: true }), trim, { at: [cx + dx * (T / 2), t0, tz + dz * (T / 2)], to: trimLo });
  for (const h of [0.25, 0.6]) hb.add(G.box(0.08, 0.2, 0.01), '#ffcf86', { at: [cx, t0 + h + 0.1, tz + T / 2 + 0.002], mat: 'glow' });
  hb.add(G.box(T + 0.1, 0.05, T + 0.1, { base: true }), trim, { at: [cx, t0 + 1.0, tz] });
  // the clock stage
  const c0 = t0 + 1.05, CS = 0.38;
  hb.add(G.box(CS, CS, CS, { base: true }), wall, { at: [cx, c0, tz], to: wallTop });
  const cl = 0.15;
  tb.wallZ(cx - cl, cx + cl, c0 + CS / 2 - cl, c0 + CS / 2 + cl, tz + CS / 2 + 0.004, uv.clock);
  tb.wallX(cx - CS / 2 - 0.004, tz - cl, tz + cl, c0 + CS / 2 - cl, c0 + CS / 2 + cl, uv.clock, null, 1, -1);
  tb.wallX(cx + CS / 2 + 0.004, tz - cl, tz + cl, c0 + CS / 2 - cl, c0 + CS / 2 + cl, uv.clock, null, 1, 1);
  gl.halo(cx, c0 + CS / 2, tz + CS / 2 + 0.05, 0.36, '#fff0c8', 0.3);
  hb.add(G.box(CS + 0.08, 0.04, CS + 0.08, { base: true }), trim, { at: [cx, c0 + CS, tz] });
  // open belfry, little dome and a finial
  const b0 = c0 + CS + 0.04;
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) hb.add(G.box(0.05, 0.22, 0.05, { base: true }), trim, { at: [cx + dx * 0.14, b0, tz + dz * 0.14] });
  hb.add(G.box(0.2, 0.18, 0.2, { base: true }), '#ffbf6a', { at: [cx, b0, tz], mat: 'glow' });
  hb.add(G.box(0.36, 0.04, 0.36, { base: true }), trim, { at: [cx, b0 + 0.22, tz] });
  hb.add(G.dome(0.16, 10, 5), '#c98a5a', { at: [cx, b0 + 0.26, tz], to: '#e0a878', mat: 'flat' });
  hb.add(G.cyl(0.012, 0.02, 0.18, 6, { base: true }), '#d8c08a', { at: [cx, b0 + 0.4, tz], mat: 'metal' });
  hb.add(G.sphere(0.022, 6, 5), '#e2b84a', { at: [cx, b0 + 0.58, tz], mat: 'metal' });
  gl.halo(cx, b0 + 0.1, tz + 0.15, 0.4, '#ffb85a', 0.3);
  return { flagAt: [cx + 0.9, t0 + 0.24, zf - 0.2] };
}

// Parque Municipal: lawns, palms, a fountain, benches and flowers.
function parque(b, hb, gl, x0, x1, zf, zb, rng) {
  const y = TOP, cx = (x0 + x1) / 2, zc = (zf + zb) / 2;
  b.add(G.box(x1 - x0, 0.01, zf - zb, { base: true }), '#cfc3ad', { at: [cx, y, zc] });
  const lawn = (a0, a1, c0, c1) => {
    b.add(G.box(a1 - a0 + 0.05, 0.022, c0 - c1 + 0.05, { base: true }), '#e0d6c2', { at: [(a0 + a1) / 2, y, (c0 + c1) / 2] });
    b.add(G.box(a1 - a0, 0.035, c0 - c1, { base: true }), '#4d7d43', { at: [(a0 + a1) / 2, y, (c0 + c1) / 2], to: '#6e9c55' });
    for (let i = 0; i < 16; i++) {
      b.add(G.ico(0.03, 0), ['#e8463a', '#f6d24a', '#e85aa6', '#ffffff'][i % 4], { at: [lerp(a0 + 0.08, a1 - 0.08, rng()), y + 0.05, lerp(c1 + 0.08, c0 - 0.08, rng())], mat: 'flat' });
    }
  };
  const g = 0.16;
  lawn(x0 + 0.1, cx - g, zf - 0.1, zc + g);
  lawn(cx + g, x1 - 0.1, zf - 0.1, zc + g);
  lawn(x0 + 0.1, cx - g, zc - g, zb + 0.1);
  lawn(cx + g, x1 - 0.1, zc - g, zb + 0.1);
  // a small fountain in the middle
  const s = 0.42;
  b.sub({ at: [cx * (1 - s), y - Y0 * s, zc * (1 - s)], scale: s }, (part) => fountain(part, { halo() {}, pool() {} }, cx, zc));
  gl.pool(cx, y + 0.02, zc, 0.6, '#ffc070', 0.3);
  // palms and flowering trees at the corners
  palm(b, x0 + 0.35, zf - 0.32, { y, scale: 0.82, spin: 0.4 });
  palm(b, x1 - 0.35, zf - 0.32, { y, scale: 0.86, spin: 1.7, lean: -0.08 });
  PROPS.tree(b, x0 + 0.4, zb + 0.4, { y, scale: 0.5, leaf: '#3f6f48', leaf2: '#7fa85e' });
  PROPS.tree(b, x1 - 0.4, zb + 0.4, { y, scale: 0.5, leaf: '#3f6f48', leaf2: '#7fa85e' });
  for (const [x, z] of [[cx - 0.5, zc], [cx + 0.5, zc]]) PROPS.bench(b, x, z + 0.25, { y, color: '#2f5a47' });
  for (const [x, z] of [[cx - g - 0.05, zf - 0.15], [cx + g + 0.05, zf - 0.15], [cx - g - 0.05, zb + 0.2], [cx + g + 0.05, zb + 0.2]]) lamp(b, gl, x, z, { y, h: 0.78, pool: 0.45, poolK: 0.2 });
  // a low balustrade along the front of the terrace
  for (let x = x0 + 0.05; x < x1; x += 0.08) b.add(G.cyl(0.012, 0.016, 0.1, 5, { base: true }), '#efe6d2', { at: [x, y, zf + 0.02] });
  b.add(G.box(x1 - x0, 0.025, 0.05, { base: true }), '#efe6d2', { at: [cx, y + 0.1, zf + 0.02] });
  // a bougainvillea pergola along the side
  for (let i = 0; i < 4; i++) {
    const z = lerp(zf - 0.3, zb + 0.3, i / 3);
    b.add(G.box(0.03, 0.42, 0.03, { base: true }), '#4a3a30', { at: [x1 - 0.06, y, z] });
  }
  b.add(G.box(0.05, 0.03, zf - zb - 0.5), '#4a3a30', { at: [x1 - 0.06, y + 0.43, zc] });
  for (let i = 0; i < 40; i++) b.add(G.ico(0.04 + rng() * 0.05, 0), BOUG[(rng() * 5) | 0], { at: [x1 - 0.06 + (rng() - 0.5) * 0.2, y + 0.3 + rng() * 0.18, lerp(zb + 0.2, zf - 0.2, rng())], mat: 'flat' });
}

// El Beso, the kissing couple of the Parque del Amor, inside its mosaic bench.
function amor(hb, b, x, y, z, rng) {
  const clay = '#6e4030', clayHi = '#a0664a';
  const s = 1.25;
  hb.sub({ at: [x, y, z], scale: s }, (k) => {
    k.add(G.rbox(1.0, 0.06, 0.42, 0.02, { base: true }), '#8c7f72', {});
    // she lies along the plinth, he leans over to kiss her
    k.add(G.sphere(0.5, 14, 10), clay, { at: [-0.05, 0.15, 0.06], scale: [0.48, 0.1, 0.14], to: clayHi });
    k.add(G.sphere(0.5, 12, 8), clay, { at: [-0.36, 0.12, 0.06], scale: [0.32, 0.07, 0.12], to: clayHi });
    k.add(G.sphere(0.075, 12, 8), clay, { at: [0.36, 0.2, 0.06], to: clayHi });
    k.add(G.sphere(0.5, 14, 10), clay, { at: [0.0, 0.27, -0.07], rot: [0, 0, 0.32], scale: [0.5, 0.13, 0.16], to: clayHi });
    k.add(G.sphere(0.5, 12, 8), clay, { at: [-0.33, 0.2, -0.08], rot: [0, 0, 0.1], scale: [0.34, 0.09, 0.13], to: clayHi });
    k.add(G.sphere(0.08, 12, 8), clay, { at: [0.34, 0.33, -0.01], to: clayHi });
    rod(k, [0.12, 0.3, 0.02], [0.33, 0.24, 0.12], 0.035, clay, { seg: 6 });
  });
  // the undulating mosaic bench round the back
  const pal = ['#e85a8a', '#f2b33d', '#2f9fd0', '#3fb47a', '#e0533d', '#f6efe0', '#8a5ac0'];
  const R = 0.95, n = 30;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1.05 + (0.9 * i) / (n - 1));
    const bx = x + Math.cos(a) * R * 1.25, bz = z + Math.sin(a) * R * 0.7;
    const h = 0.12 + 0.04 * Math.sin(i * 0.9);
    b.add(G.box(0.12, h, 0.09, { base: true }), pal[(rng() * pal.length) | 0], { at: [bx, y, bz], rot: [0, -a + Math.PI / 2, 0], mat: 'paint' });
    b.add(G.box(0.12, 0.02, 0.13, { base: true }), pal[(rng() * pal.length) | 0], { at: [bx, y + h, bz], rot: [0, -a + Math.PI / 2, 0], mat: 'paint' });
  }
  for (let i = 0; i < 18; i++) b.add(G.ico(0.04, 0), ['#e8463a', '#f6d24a', '#e85aa6'][i % 3], { at: [x + (rng() - 0.5) * 1.4, y + 0.03, z + 0.32 + rng() * 0.08], mat: 'flat' });
}

function folk(b, x, z, rng, y = Y0, s = 1) {
  const shirts = ['#d94a3a', '#2f6db0', '#f2c14e', '#f4f1ea', '#3a8a5c', '#8a4ab0', '#e07a2a', '#24303f'];
  const k = (0.9 + rng() * 0.2) * s;
  const r = rng() * Math.PI * 2;
  b.add(G.box(0.06 * k, 0.15 * k, 0.04 * k, { base: true }), rng() < 0.6 ? '#2c3140' : '#5a4a3a', { at: [x, y, z], rot: [0, r, 0] });
  b.add(G.cyl(0.035 * k, 0.045 * k, 0.15 * k, 6, { base: true }), shirts[(rng() * shirts.length) | 0], { at: [x, y + 0.15 * k, z] });
  b.add(G.sphere(0.032 * k, 6, 4), rng() < 0.7 ? '#a8734e' : '#e0b08a', { at: [x, y + 0.33 * k, z] });
  if (rng() < 0.35) b.add(G.cyl(0.04 * k, 0.04 * k, 0.012, 6), '#2a2a2e', { at: [x, y + 0.36 * k, z] });
}

// ---------- the playing field ----------

// Quads with uv, normal and rgba colour, for the field's few textured meshes.
class FQ {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
  }

  quad(a, b, c, d, uv, color = '#ffffff', alpha = 1, k = 1) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    _tint.set(color);
    const [u0, v0, u1, v1] = uv;
    const vs = [a, b, c, a, c, d];
    const ts = [u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1];
    for (let i = 0; i < 6; i++) {
      this.p.push(vs[i][0], vs[i][1], vs[i][2]);
      this.n.push(nx, ny, nz);
      this.u.push(ts[i * 2], ts[i * 2 + 1]);
      this.c.push(_tint.r * k, _tint.g * k, _tint.b * k, alpha);
    }
  }

  // lying flat at height y, centred on (x, z), w across and h deep
  flat(x, y, z, w, h, uv, color, alpha, k) {
    this.quad([x - w / 2, y, z + h / 2], [x + w / 2, y, z + h / 2], [x + w / 2, y, z - h / 2], [x - w / 2, y, z - h / 2], uv, color, alpha, k);
  }

  // standing up and facing the game camera
  sheet(x, y, z, r, uv, color, alpha, k) {
    this.quad([x - r, y - r * CU, z + r * SU], [x + r, y - r * CU, z + r * SU], [x + r, y + r * CU, z - r * SU], [x - r, y + r * CU, z - r * SU], uv, color, alpha, k);
  }

  build(material, order = 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 4));
    const mesh = new THREE.Mesh(g, material);
    mesh.renderOrder = order;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// One atlas for everything flat in the field: the deck's cycle lanes, puddles,
// worn combi-stop boxes and soft light.
const FA = 512;
const FREG = {
  lane: [0, 0, 128, 256],
  laneSym: [128, 0, 128, 256],
  ramp: [256, 0, 128, 256],
  puddleA: [384, 0, 128, 64],
  puddleB: [384, 64, 128, 64],
  streak: [384, 128, 64, 128],
  stop: [0, 256, 256, 96],
  glow: [256, 256, 128, 128],
};
const fuv = ([x, y, w, h], pad = 1) => [(x + pad) / FA, 1 - (y + h - pad) / FA, (x + w - pad) / FA, 1 - (y + pad) / FA];
const _fieldMat = {};

function paintLane(c, X, Y, W, H, kind) {
  const rng = mulberry(55 + X);
  const g = c.createLinearGradient(X, 0, X + W, 0);
  g.addColorStop(0, '#7e3a30');
  g.addColorStop(1, '#8c4436');
  c.fillStyle = g;
  c.fillRect(X, Y, W, H);
  // anti-slip grit and wear
  for (let i = 0; i < 900; i++) {
    c.fillStyle = rng() < 0.5 ? 'rgba(255,220,200,0.08)' : 'rgba(30,10,8,0.12)';
    c.fillRect(X + rng() * W, Y + rng() * H, 1 + rng() * 2, 1 + rng() * 2);
  }
  // tyre polish down the middle
  c.fillStyle = 'rgba(40,16,12,0.18)';
  c.fillRect(X + W * 0.4, Y, W * 0.2, H);
  c.fillStyle = '#efe9dc';
  c.fillRect(X + 5, Y, 6, H); // outer edge line
  if (kind === 'ramp') {
    for (let y = Y + 10; y < Y + H; y += 64) c.fillRect(X + W - 5, y, 5, 34); // half of the dashed centre line
  } else {
    c.fillRect(X + W - 9, Y, 6, H); // the line along the glass
  }
  if (kind === 'sym') {
    // a bicycle and an arrow pointing up the canvas
    const bx = X + W / 2, by = Y + H * 0.62;
    c.strokeStyle = '#efe9dc';
    c.lineWidth = 5;
    for (const dy of [-22, 22]) {
      c.beginPath();
      c.arc(bx, by + dy, 15, 0, Math.PI * 2);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(bx, by + 22);
    c.lineTo(bx + 4, by);
    c.lineTo(bx, by - 22);
    c.moveTo(bx + 4, by);
    c.lineTo(bx - 10, by - 8);
    c.lineTo(bx, by - 22);
    c.moveTo(bx - 12, by - 14);
    c.lineTo(bx + 12, by - 14);
    c.stroke();
    c.fillStyle = '#efe9dc';
    c.beginPath();
    c.moveTo(bx, Y + H * 0.12);
    c.lineTo(bx + 22, Y + H * 0.26);
    c.lineTo(bx + 8, Y + H * 0.26);
    c.lineTo(bx + 8, Y + H * 0.36);
    c.lineTo(bx - 8, Y + H * 0.36);
    c.lineTo(bx - 8, Y + H * 0.26);
    c.lineTo(bx - 22, Y + H * 0.26);
    c.closePath();
    c.fill();
    // worn away where the wheels run
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(126,58,48,0.35)';
    c.fillRect(X + W * 0.42, Y, W * 0.16, H);
    c.globalCompositeOperation = 'source-over';
  }
}

function fieldTex() {
  const texture = canvasTex(FA, FA, (c) => {
    c.clearRect(0, 0, FA, FA);
    paintLane(c, ...FREG.lane, 'plain');
    paintLane(c, ...FREG.laneSym, 'sym');
    paintLane(c, ...FREG.ramp, 'ramp');
    // puddles: dark wet asphalt with the sodium lights caught in them
    for (const [key, seed] of [['puddleA', 3], ['puddleB', 8]]) {
      const [X, Y, W, H] = FREG[key];
      const rng = mulberry(seed);
      c.save();
      c.beginPath();
      c.rect(X, Y, W, H);
      c.clip();
      for (let i = 0; i < 7; i++) {
        const x = X + W * (0.25 + rng() * 0.5), y = Y + H * (0.35 + rng() * 0.3), r = W * (0.12 + rng() * 0.14);
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(18,20,28,0.85)');
        g.addColorStop(0.7, 'rgba(22,24,32,0.65)');
        g.addColorStop(1, 'rgba(22,24,32,0)');
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(x, y, r * 1.4, r * 0.8, 0, 0, Math.PI * 2);
        c.fill();
      }
      for (let i = 0; i < 3; i++) {
        c.fillStyle = `rgba(255,190,110,${0.25 + rng() * 0.25})`;
        c.fillRect(X + W * (0.3 + rng() * 0.4), Y + H * 0.3, 2 + rng() * 3, H * 0.4);
      }
      c.restore();
    }
    // a long soft reflection of a lamp in the wet road
    {
      const [X, Y, W, H] = FREG.streak;
      const g = c.createLinearGradient(0, Y, 0, Y + H);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.25, 'rgba(255,255,255,0.8)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      for (let i = 0; i < W / 2; i++) {
        const k = 1 - Math.abs(i - W / 4) / (W / 4);
        c.globalAlpha = k * k;
        c.fillStyle = g;
        c.fillRect(X + W / 4 + (i - W / 4) * 1, Y, 1, H);
      }
      c.globalAlpha = 1;
    }
    // A worn combi stop with a yellow box, hatching and a label.
    {
      const [X, Y, W, H] = FREG.stop;
      c.save();
      c.beginPath();
      c.rect(X, Y, W, H);
      c.clip();
      c.strokeStyle = '#f2c21a';
      c.lineWidth = 6;
      c.strokeRect(X + 5, Y + 5, W - 10, H - 10);
      c.lineWidth = 4;
      for (let x = X - H; x < X + W; x += 22) {
        c.beginPath();
        c.moveTo(x, Y + H - 5);
        c.lineTo(x + H * 0.5, Y + H * 0.55);
        c.stroke();
      }
      c.fillStyle = '#f2c21a';
      c.font = 'bold 34px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(t('busStop'), X + W / 2, Y + H * 0.33, W - 24);
      c.globalCompositeOperation = 'destination-out';
      const rng = mulberry(17);
      for (let i = 0; i < 420; i++) {
        c.fillStyle = `rgba(0,0,0,${0.3 + rng() * 0.6})`;
        c.fillRect(X + rng() * W, Y + rng() * H, 2 + rng() * 9, 1 + rng() * 4);
      }
      c.restore();
    }
    // soft light
    {
      const [X, Y, W] = FREG.glow;
      const g = c.createRadialGradient(X + W / 2, Y + W / 2, 0, X + W / 2, Y + W / 2, W / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.2, 'rgba(255,255,255,0.55)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.16)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(X, Y, W, W);
    }
  });
  texture.anisotropy = 8;
  return texture;
}

function fieldMats() {
  if (_fieldMat.locale === language.locale) return _fieldMat;
  const map = fieldTex();
  _fieldMat.locale = language.locale;
  _fieldMat.deck = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.42, metalness: 0.05 });
  _fieldMat.decal = new THREE.MeshStandardMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.3, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  _fieldMat.glow = new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
  _fieldMat.glass = new THREE.MeshStandardMaterial({ color: '#cfeef6', transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.4, depthWrite: false, side: THREE.DoubleSide });
  return _fieldMat;
}

// The field art's shared flat layers: the bridge adds to them, field() builds them.
const SHARED = new WeakMap();
function shared(ctx) {
  let s = SHARED.get(ctx);
  if (!s) SHARED.set(ctx, (s = { glow: new FQ(), dec: new FQ() }));
  return s;
}

const CEL = '#5fb6e4'; // celeste steel
const CEL_HI = '#93d2f0';
const CEL_LO = '#4592bd';

// The Puente de la Paz: a celeste tubular steel bridge along the walker's way,
// with a two-way cycle track, a strip of glass down the middle, slim piers on
// the lines between the lanes and ramps at both ends.
function pazBridge(f, box, ctx) {
  const d = ctx.field.d;
  const b = ctx.bake;
  const { glow } = shared(ctx);
  const M = fieldMats();
  const deck = new FQ();
  const glass = new FQ();
  const { x0, x1, z0, z1 } = box;
  const cx = (x0 + x1) / 2, len = z1 - z0, zc = (z0 + z1) / 2;
  const H = DECK_H;
  const g0 = cx - 0.13, g1 = cx + 0.13; // the glass strip
  const e0 = x0 + 0.08, e1 = x1 - 0.08; // inside the edge girders
  const zA = z0 - d, zB = z1 + d; // feet of the ramps
  const Y = (z) => deckY(f, z / d);
  const U = (k) => fuv(FREG[k], 2);
  const flipU = ([u0, v0, u1, v1]) => [u1, v0, u0, v1];
  const flipV = ([u0, v0, u1, v1]) => [u0, v1, u1, v0];

  // ----- the riding surface, exactly at deckY -----
  for (let r = f.r0; r <= f.r1; r++) {
    const za = r * d, zb = (r + 1) * d;
    const symL = (r - f.r0) % 3 === 1, symR = (r - f.r0) % 3 === 2;
    // left lane rides towards the camera, right lane away from it
    deck.quad([e0, H, zb], [g0, H, zb], [g0, H, za], [e0, H, za], flipV(U(symL ? 'laneSym' : 'lane')));
    deck.quad([g1, H, zb], [e1, H, zb], [e1, H, za], [g1, H, za], flipU(U(symR ? 'laneSym' : 'lane')));
  }
  const ramp = (zF, zT) => {
    // zF: foot (pavement height), zT: top (deck height); the quad's far edge is the smaller z
    const [zn, zf] = zF > zT ? [zF, zT] : [zT, zF];
    const yn = Y(zn), yf = Y(zf);
    const L = U('ramp');
    deck.quad([e0, yn, zn], [cx, yn, zn], [cx, yf, zf], [e0, yf, zf], L);
    deck.quad([cx, yn, zn], [e1, yn, zn], [e1, yf, zf], [cx, yf, zf], flipU(L));
    // the solid wedge beneath it
    const prof = zF < zT
      ? [[zF, 0], [zT, 0], [zT, H - 0.006], [zF, PAVE_H - 0.006]]
      : [[zT, 0], [zF, 0], [zF, PAVE_H - 0.006], [zT, H - 0.006]];
    b.add(G.extrude(prof.map(([z, y]) => [-z, y]), x1 - x0 - 0.01), '#9c968e', { at: [cx, 0, 0], rot: [0, Math.PI / 2, 0], to: '#c4beb4' });
    // celeste girders along its sides, raised a little as kerbs
    const rl = Math.hypot(d, H - PAVE_H);
    const ang = Math.atan2(H - PAVE_H, d) * (zF < zT ? -1 : 1);
    for (const x of [x0 + 0.04, x1 - 0.04]) {
      b.add(G.box(0.08, 0.17, rl), CEL_LO, { at: [x, (H + PAVE_H) / 2 - 0.06, (zF + zT) / 2], rot: [ang, 0, 0], to: CEL });
      // a handrail and posts down the slope
      const hy = 0.31;
      rod(b, [x, PAVE_H + 0.025 + hy, zF], [x, H + 0.025 + hy, zT], 0.02, CEL_HI, { mat: 'paint', seg: 6 });
      rod(b, [x, PAVE_H + 0.025 + 0.15, zF], [x, H + 0.025 + 0.15, zT], 0.01, CEL, { mat: 'paint', seg: 5 });
      for (let i = 0; i <= 3; i++) {
        const k = i / 3, z = lerp(zF, zT, k), y = lerp(PAVE_H, H, k) + 0.025;
        b.add(G.cyl(0.013, 0.013, hy, 6, { base: true }), CEL, { at: [x, y, z], mat: 'paint' });
      }
      b.add(G.cyl(0.03, 0.035, 0.36, 8, { base: true }), CEL_LO, { at: [x, PAVE_H, zF], mat: 'paint' });
      b.add(G.sphere(0.034, 8, 6), '#ffd9a0', { at: [x, PAVE_H + 0.38, zF], mat: 'glow' });
      glow.sheet(x, PAVE_H + 0.38, zF, 0.22, fuv(FREG.glow), '#ffc980', 1, 0.5);
    }
  };
  ramp(zA, z0);
  ramp(zB, z1);

  // ----- the deck: slab either side of the glass, celeste edge girders -----
  for (const [a, e] of [[x0, g0], [g1, x1]]) b.add(G.box(e - a, 0.1, len), '#8e979c', { at: [(a + e) / 2, H - 0.056, zc] });
  for (const x of [x0 + 0.04, x1 - 0.04]) {
    b.add(G.box(0.08, 0.17, len), CEL_LO, { at: [x, H - 0.06, zc], to: CEL });
    b.add(G.box(0.085, 0.012, len), CEL_HI, { at: [x, H + 0.026, zc] });
    // a Warren truss of tubes along the outer face
    const xo = x < cx ? x0 - 0.012 : x1 + 0.012;
    rod(b, [xo, H + 0.01, z0], [xo, H + 0.01, z1], 0.016, CEL_HI, { seg: 6 });
    rod(b, [xo, H - 0.15, z0], [xo, H - 0.15, z1], 0.016, CEL, { seg: 6 });
    const nt = Math.max(4, Math.round(len / 0.3));
    for (let i = 0; i < nt; i++) {
      const za = z0 + (len * i) / nt, zb = z0 + (len * (i + 1)) / nt;
      rod(b, i % 2 ? [xo, H + 0.01, za] : [xo, H - 0.15, za], i % 2 ? [xo, H - 0.15, zb] : [xo, H + 0.01, zb], 0.01, CEL, { seg: 5 });
    }
  }
  // the glass strip, framed in steel, lit softly along its edges
  glass.quad([g0, H - 0.012, z1], [g1, H - 0.012, z1], [g1, H - 0.012, z0], [g0, H - 0.012, z0], [0, 0, 1, 1]);
  for (const x of [g0 + 0.012, g1 - 0.012]) {
    b.add(G.box(0.024, 0.03, len), '#9aa6ae', { at: [x, H - 0.011, zc], mat: 'metal' });
    b.add(G.box(0.008, 0.004, len - 0.04), '#9fd4ea', { at: [x + (x < cx ? 0.014 : -0.014), H - 0.004, zc], mat: 'glow' });
  }
  for (let z = z0 + 0.5; z < z1 - 0.1; z += 0.5) b.add(G.box(g1 - g0, 0.02, 0.02), '#9aa6ae', { at: [cx, H - 0.02, z], mat: 'metal' });

  // ----- the steel beneath: cross tubes, arched chords and their webs -----
  for (let z = z0 + 0.25; z < z1; z += 0.5) b.add(G.cyl(0.022, 0.022, x1 - x0 - 0.1, 6), CEL, { at: [cx, H - 0.13, z], rot: [0, 0, Math.PI / 2], mat: 'paint' });
  // piers stand on lines between lanes, spaced evenly
  const rows = f.r1 + 1 - f.r0;
  const nSpan = Math.max(2, Math.round(rows / 2.4));
  const piers = [];
  for (let k = 1; k < nSpan; k++) piers.push((f.r0 + Math.round((rows * k) / nSpan)) * d);
  const sup = [z0, ...piers, z1];
  const spring = H - 0.52;
  for (let i = 0; i < sup.length - 1; i++) {
    const za = sup[i], zb = sup[i + 1];
    for (const x of [x0 + 0.06, x1 - 0.06]) {
      const pts = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        pts.push([x, spring + (H - 0.16 - spring) * Math.sin(Math.PI * t), lerp(za, zb, t)]);
      }
      b.add(G.tube(pts, 0.03, 14, 6), CEL, { mat: 'paint' });
      // a Warren web between the arch and the girder
      const nw = Math.max(3, Math.round((zb - za) / 0.42));
      for (let k = 1; k < nw; k++) {
        const t = k / nw;
        const ya = spring + (H - 0.16 - spring) * Math.sin(Math.PI * t);
        const zk = lerp(za, zb, t);
        const zn = lerp(za, zb, t + (k % 2 ? 0.5 : -0.5) / nw);
        if (H - 0.15 - ya > 0.04) rod(b, [x, ya, zk], [x, H - 0.145, zn], 0.011, CEL_HI, { mat: 'paint', seg: 5 });
      }
    }
  }
  for (const zp of piers) {
    for (const x of [x0 + 0.06, x1 - 0.06]) {
      b.add(G.cyl(0.075, 0.09, 0.05, 10, { base: true }), '#a8a29a', { at: [x, 0, zp] });
      b.add(G.cyl(0.04, 0.05, spring + 0.02, 8, { base: true }), CEL_LO, { at: [x, 0.05, zp], mat: 'paint', to: CEL });
    }
    b.add(G.cyl(0.035, 0.035, x1 - x0 - 0.12, 8), CEL, { at: [cx, spring, zp], rot: [0, 0, Math.PI / 2], mat: 'paint' });
    rod(b, [x0 + 0.06, spring, zp], [cx, H - 0.14, zp], 0.016, CEL, { mat: 'paint', seg: 5 });
    rod(b, [x1 - 0.06, spring, zp], [cx, H - 0.14, zp], 0.016, CEL, { mat: 'paint', seg: 5 });
  }

  // ----- open railings with warm lights under the handrail -----
  const hy = 0.31;
  const nP = Math.max(4, Math.round(len / 0.42));
  for (const x of [x0 + 0.04, x1 - 0.04]) {
    const inward = x < cx ? 1 : -1;
    b.add(G.cyl(0.02, 0.02, len, 8), CEL_HI, { at: [x, H + 0.025 + hy, zc], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    b.add(G.cyl(0.01, 0.01, len, 5), CEL, { at: [x, H + 0.025 + 0.15, zc], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    for (let i = 0; i <= nP; i++) {
      const z = z0 + (len * i) / nP;
      b.add(G.cyl(0.012, 0.012, hy, 6, { base: true }), CEL, { at: [x, H + 0.025, z], mat: 'paint' });
      if (i % 2 === 1) {
        b.add(G.box(0.012, 0.014, 0.08), '#ffd38f', { at: [x + inward * 0.024, H + 0.025 + hy - 0.03, z], mat: 'glow' });
        glow.sheet(x + inward * 0.05, H + 0.025 + hy - 0.04, z, 0.14, fuv(FREG.glow), '#ffc06a', 1, 0.42);
        glow.flat(x + inward * 0.3, H + 0.004, z, 0.55, 0.5, fuv(FREG.glow), '#ffb860', 1, 0.16);
      }
    }
  }

  const object = new THREE.Group();
  object.name = 'lima-paz';
  object.add(deck.build(M.deck));
  const gm = glass.build(M.glass, 1);
  gm.receiveShadow = false;
  object.add(gm);
  return object;
}

// A slim lamp post with a single lantern, for the hedge cells by the photo spots.
function fieldLamp(b, glow, x, z, zPool, d) {
  const y = PAVE_H;
  const c = '#26252b';
  b.add(G.cyl(0.035, 0.045, 0.3, 8, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.014, 0.02, 0.8, 6, { base: true }), c, { at: [x, y + 0.3, z], mat: 'metal' });
  b.add(G.sphere(0.024, 6, 5), c, { at: [x, y + 0.72, z], mat: 'metal' });
  const top = y + 1.1;
  b.add(G.cyl(0.04, 0.026, 0.09, 6, { base: true }), '#ffd28a', { at: [x, top, z], mat: 'glow' });
  b.add(G.cone(0.055, 0.05, 6, { base: true }), c, { at: [x, top + 0.09, z], mat: 'metal' });
  b.add(G.sphere(0.012, 5, 4), c, { at: [x, top + 0.15, z], mat: 'metal' });
  const U = fuv(FREG.glow);
  glow.sheet(x, top + 0.05, z + 0.02, 0.3, U, '#ffbe62', 1, 0.5);
  glow.flat(x, PAVE_H + 0.004, zPool, 1.9, 1.3 * d, U, '#ffae55', 1, 0.3);
  glow.flat(x, 0.006, zPool + 1.2 * d, 0.3, 1.8 * d, fuv(FREG.streak), '#ffb060', 1, 0.14);
}

// ---------- backdrop helpers ----------

function streak(c, x, y, rw, rh, rgb, a) {
  c.save();
  c.translate(x, y);
  c.scale(1, rh / rw);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rw);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.6, `rgba(${rgb},${a * 0.45})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, rw, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function ridge(c, o, f, color, x0 = -42, x1 = 55) {
  c.beginPath();
  c.moveTo(o.sx(x0), o.sy(-0.5));
  for (let x = x0; x <= x1; x += 0.2) c.lineTo(o.sx(x), o.sy(f(x)));
  c.lineTo(o.sx(x1), o.sy(-0.5));
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

// ---------- the city ----------

export default {
  localisedSigns: true,
  env: {
    skyTop: '#6f6988',
    skyBottom: '#cdc3c4',
    sun: { color: '#f2ddd2', intensity: 1.0, dir: [-0.35, 1, 0.5] },
    hemi: { sky: '#d0cade', ground: '#a69890', intensity: 1.35 },
    fog: { color: FOG, amount: 0.85 },
    exposure: 1.02,
    night: 0.6,
    wet: 0.4,
    rain: 0,
    ground: '#b5ab9c',
  },

  backdrop(c, o) {
    const { w, sx, sy, unit: u } = o;
    const rng = mulberry(1010);
    // afterglow behind the fog
    const sunX = sx(3.4), sunY = sy(9.4);
    let g = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, u * 17);
    g.addColorStop(0, 'rgba(255,226,196,0.75)');
    g.addColorStop(0.25, 'rgba(250,208,184,0.42)');
    g.addColorStop(0.6, 'rgba(226,190,190,0.16)');
    g.addColorStop(1, 'rgba(226,190,190,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, o.h);
    // high stratus
    for (let i = 0; i < 90; i++) {
      const light = rng() > 0.45;
      streak(c, rng() * w, sy(8 + rng() * 16), u * (5 + rng() * 12), u * (0.35 + rng() * 0.8), light ? '222,208,214' : '84,78,112', 0.06 + rng() * 0.1);
    }
    // the dim sun
    g = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, u * 0.72);
    g.addColorStop(0, 'rgba(255,248,232,0.98)');
    g.addColorStop(0.78, 'rgba(255,244,224,0.94)');
    g.addColorStop(1, 'rgba(255,236,210,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(sunX, sunY, u * 0.75, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 7; i++) streak(c, sunX + (rng() - 0.5) * u * 5, sunY + (rng() - 0.3) * u * 1.6, u * (2 + rng() * 3), u * (0.14 + rng() * 0.2), '214,198,206', 0.3 + rng() * 0.2);

    const mist = (top, a) => {
      const m = c.createLinearGradient(0, sy(top), 0, sy(0));
      m.addColorStop(0, 'rgba(197,187,194,0)');
      m.addColorStop(1, `rgba(197,187,194,${a})`);
      c.fillStyle = m;
      c.fillRect(0, sy(top), w, sy(0) - sy(top));
    };
    // far ranges of the Andean foothills
    const f1 = (x) => 5.6 + 0.045 * x + 1.9 * Math.sin(x * 0.11 + 1) + 1.0 * Math.sin(x * 0.27 + 2.3) + 0.4 * Math.sin(x * 0.7);
    const f2 = (x) => 4.0 + 0.02 * x + 1.4 * Math.sin(x * 0.16 + 4) + 0.8 * Math.sin(x * 0.41 + 1) + 0.35 * Math.sin(x * 0.95 + 2);
    const f3 = (x) => 2.7 + 1.0 * Math.sin(x * 0.21 + 0.5) + 0.55 * Math.sin(x * 0.55 + 2) + 0.22 * Math.sin(x * 1.3) + 1.3 * Math.exp(-(((x - 20) / 5) ** 2));
    ridge(c, o, f1, 'rgba(146,136,160,0.55)');
    mist(8, 0.75);
    ridge(c, o, f2, 'rgba(126,116,142,0.7)');
    mist(6, 0.7);
    // towers of Miraflores and San Isidro in the haze on the left
    for (let x = -14; x < 2.5; x += 0.55 + rng() * 0.5) {
      const bw = 0.5 + rng() * 0.6, bh = 2.4 + rng() * 3.4;
      c.fillStyle = 'rgba(112,104,132,0.6)';
      c.fillRect(sx(x), sy(bh), bw * u, bh * u);
      for (let k = 0; k < bh * 4; k++) {
        if (rng() > 0.4) continue;
        c.fillStyle = `rgba(255,214,150,${0.35 + rng() * 0.4})`;
        c.fillRect(sx(x + 0.08 + rng() * (bw - 0.2)), sy(bh - 0.2 - rng() * (bh - 2.2)), 3, 3);
      }
    }
    ridge(c, o, f3, 'rgba(118,104,122,0.85)');
    // lights of the far barrios
    for (let i = 0; i < 1100; i++) {
      const x = -16 + rng() * 52;
      const top = f3(x);
      const y = 1.6 + rng() * rng() * (top - 1.7);
      if (y > top - 0.12) continue;
      c.fillStyle = rng() > 0.2 ? `rgba(255,208,140,${0.3 + rng() * 0.5})` : `rgba(226,236,255,${0.3 + rng() * 0.4})`;
      const s = 2 + rng() * 1.6;
      c.fillRect(sx(x), sy(y), s, s);
    }
    for (let i = 0; i < 60; i++) {
      const x = -14 + rng() * 48;
      streak(c, sx(x), sy(1.8 + rng() * (f3(x) - 2.2)), u * 0.35, u * 0.35, '255,200,130', 0.22);
    }
    mist(4.6, 0.85);
    // banks of garua
    for (let i = 0; i < 70; i++) {
      streak(c, rng() * w, sy(0.4 + rng() * rng() * 9), u * (4 + rng() * 11), u * (0.3 + rng() * 0.75), '214,204,210', 0.1 + rng() * 0.16);
    }
    g = c.createLinearGradient(0, sy(3.2), 0, sy(0));
    g.addColorStop(0, 'rgba(189,179,186,0)');
    g.addColorStop(1, 'rgba(189,179,186,0.95)');
    c.fillStyle = g;
    c.fillRect(0, sy(3.2), w, sy(0) - sy(3.2));
  },

  // The landmark band, recomposed round Barranco: the Bajada de los Banos with
  // the Puente de los Suspiros and La Ermita in the middle, the park and its
  // library to the right, the Miraflores cliffs, lighthouse and Parque del Amor
  // to the left, and old Lima (the Cathedral, the Archbishop's Palace, Cerro San
  // Cristobal) small and far back in the haze.
  build() {
    const rng = mulberry(1010);
    const b = new Bake(); // general scenery
    const hb = new Bake(); // floodlit monuments
    const tb = new TexBake();
    const gl = new Sprites();
    const mist = new Sprites();
    const object = new THREE.Group();
    object.name = 'lima-band';
    const atlas = makeAtlas();
    const uv = {};
    for (const k of Object.keys(REG)) uv[k] = uvOf(REG[k]);
    const scaled = (x, z, s, fn) => {
      const T = { x, y: Y0 - s * Y0, z, s };
      tb.T = gl.T = T;
      hb.sub({ at: [T.x, T.y, T.z], scale: s }, fn);
      tb.T = gl.T = null;
    };

    // ----- Barranco -----
    terrace(b, tb, uv, rng);
    suspiros(b, gl);
    const EX = (RAV[0] + RAV[1]) / 2;
    ermita(hb, gl, EX, -3.55);
    // republican casonas round the Bajada
    const house = (x0, x1, zf, d, h, tint, o = {}) => colonialHouse(tb, b, uv, x0, x1, zf, d, h, tint, rng, o.v || 0, { y: TOP, ...o });
    house(2.5, 4.12, -1.4, 0.95, 1.0, '#e2a23a', { face: 'casona', balcony: true });
    house(6.08, 7.45, -1.4, 0.95, 1.05, '#5b8fc2', { face: 'casona', balcony: true });
    house(7.5, 8.62, -1.4, 0.95, 0.9, '#e88a9c', { face: 'colA' });
    house(2.5, 4.3, -2.55, 0.9, 1.15, '#86ad5a', { face: 'colB' });
    house(6.05, 7.45, -2.55, 0.9, 1.12, '#efdcb6', { face: 'casona', v: 1 });
    house(2.5, 4.25, -3.65, 0.9, 0.95, '#d4584a');
    house(6.1, 7.3, -3.6, 0.9, 0.9, '#f0c25a', { face: 'colA' });
    house(7.5, 8.62, -2.6, 0.9, 1.0, '#7fb8b0', { face: 'colB' });
    // ficus along the edges of the cleft, lamps at the top of the steps
    for (const [tx, tz, ts] of [[4.2, -3.05, 0.6], [5.98, -3.1, 0.62], [4.3, -2.35, 0.5], [5.95, -2.3, 0.5]]) PROPS.tree(b, tx, tz, { y: TOP, scale: ts, leaf: '#36643f', leaf2: '#6f9c56' });
    for (const x of [RAV[0] + 0.12, RAV[1] - 0.12]) lamp(b, gl, x, RZT - 0.12, { y: TOP, h: 0.6, arms: 0, pool: 0.4, poolK: 0.2 });
    for (const x of [RAV[0] + 0.1, RAV[1] - 0.1]) lamp(b, gl, x, -0.9, { h: 0.7, arms: 0, pool: 0.4, poolK: 0.22, poolZ: 0.3 });
    // the park and the library with its clock tower
    parque(b, hb, gl, 8.85, 11.75, -1.32, -3.1, rng);
    const lib = library(hb, tb, gl, uv, 10.3, -3.3);
    // a little gallery with a mural, and the casonas of the right wing
    tb.wallZ(12.05, 13.6, TOP, TOP + 0.66, -1.38, uv.mural);
    b.add(G.box(1.55, 0.66, 0.8, { base: true }), '#efe6d2', { at: [12.825, TOP, -1.79] });
    b.add(G.box(1.6, 0.05, 0.85, { base: true }), '#fbf6ea', { at: [12.825, TOP + 0.66, -1.79] });
    const tints = ['#e2a23a', '#c8463c', '#5b8fc2', '#e88a9c', '#86ad5a', '#efdcb6', '#7fb8b0', '#f0c25a', '#b07ac0'];
    let n = 0;
    for (let x = 13.7; x < 24.2; n++) {
      const w = [1.5, 0.75, 1.5, 0.75, 2.25][n % 5];
      const x1 = Math.min(x + w, 24.4);
      const face = ['casona', 'colA', 'casona', 'colB', null][n % 5];
      house(x, x1, -1.4, 0.95, 0.9 + ((n * 7) % 4) * 0.08, tints[n % tints.length], { face, balcony: n % 3 === 0, v: n });
      x = x1 + (n % 4 === 2 ? 0.45 : 0.05);
    }
    n = 0;
    for (let x = 12.1; x < 24.2; n++) {
      const w = [1.5, 2.25, 0.75, 1.5][n % 4];
      const x1 = Math.min(x + w, 24.4);
      house(x, x1, -2.75, 0.9, 1.05 + (n % 3) * 0.1, tints[(n + 4) % tints.length], { v: n });
      x = x1 + 0.08;
    }
    for (let x = 12.5; x < 24.2; x += 1.6 + rng() * 0.8) PROPS.tree(b, x, -3.95 - rng() * 0.4, { y: TOP, scale: 0.55 + rng() * 0.2, leaf: '#3f6f48', leaf2: '#7fa85e' });
    for (let x = 2.7; x < 4.3; x += 0.8) PROPS.tree(b, x, -4.45, { y: TOP, scale: 0.5, leaf: '#3f6f48', leaf2: '#7fa85e' });

    // ----- old Lima, small and far back in the garua -----
    scaled(7.95, -5.35, 0.55, (part) => cathedral(part, tb, gl, uv, 0, 0));
    scaled(10.35, -5.3, 0.55, (part) => palace(part, tb, gl, uv, -1.375, 1.375, 0));
    const old = ['#eeb04e', '#e2806a', '#f0cf78', '#d9c7a0', '#e89a5a', '#7fa8c8'];
    let bx = 2.4;
    n = 0;
    while (bx < 6.4) {
      const w = n % 3 === 1 ? 0.75 : 1.5;
      colonialHouse(tb, b, uv, bx, Math.min(bx + w, 6.5), -5.6 - (n % 2) * 0.12, 0.9, 0.95 + (n % 3) * 0.15, old[n % old.length], rng, n);
      bx += w + 0.04;
      n++;
    }
    churchTower(b, gl, 3.4, -6.4, 2.0, '#d98c84', '#b0685f');

    // ----- Miraflores: the Costa Verde -----
    const co = coast(b, gl, rng);
    const lampY = lighthouse(b, gl, LH[0], co.H, LH[1]);
    const beam = lightBeam();
    beam.position.set(LH[0], lampY, LH[1]);
    amor(hb, b, AMOR[0], co.H, AMOR[1], rng);
    // sea wall along the promenade and round the corner
    const stone = '#cfc5b2';
    const SW = 2.4;
    b.add(G.box(SW + 15, 0.2, 0.1, { base: true }), '#b3a995', { at: [(SW - 15) / 2, Y0, -0.62], to: stone });
    b.add(G.box(SW + 15.04, 0.03, 0.15, { base: true }), '#e2d9c6', { at: [(SW - 15) / 2, Y0 + 0.2, -0.62] });
    b.add(G.box(0.1, 0.2, 0.66, { base: true }), '#b3a995', { at: [SW, Y0, -0.95], to: stone });
    b.add(G.box(0.15, 0.03, 0.7, { base: true }), '#e2d9c6', { at: [SW, Y0 + 0.2, -0.95] });
    for (let x = -13.0; x < SW; x += 1.3) {
      b.add(G.box(0.14, 0.27, 0.14, { base: true }), '#d8cfbc', { at: [x, Y0, -0.62] });
      b.add(G.sphere(0.055, 8, 6), '#e2d9c6', { at: [x, Y0 + 0.31, -0.62] });
    }
    for (const x of [-0.5, -3.1, -5.7]) lamp(b, gl, x, -0.62, { y: Y0 + 0.23, h: 0.95, pool: 0.01 });
    // rocks where the headland meets the terrace
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2, r = rng();
      const rx = 1.2 + SHIFT + Math.cos(a) * 0.34 * r, rz = -1.52 + Math.sin(a) * 0.3 * r - (i % 3) * 0.12;
      b.add(G.ico(0.08 + rng() * 0.12, 0), i % 2 ? '#7a6858' : '#93806c', { at: [rx, Y0 + 0.04 + rng() * 0.08, rz], scale: [1.2, 0.8, 1], rot: [rng(), rng() * 3, 0], mat: 'flat' });
    }

    // the Pacific, and surf rolling up the beach
    const seaMap = seaTex();
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(17.4, 4.5), new THREE.MeshStandardMaterial({ map: seaMap, roughness: 0.22, metalness: 0.35 }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(SW - 8.7, Y0 + 0.006, -2.92);
    sea.receiveShadow = true;
    object.add(sea);
    const foamMap = foamTex();
    const surfGeo = new THREE.BufferGeometry();
    {
      const pos = [], uvs = [];
      let len = 0;
      for (let i = 0; i < co.iSea; i++) {
        const k0 = smooth((co.iSea - i) / 8), k1 = smooth((co.iSea - i - 1) / 8);
        const A = co.off(i, 1.0 + 1.25 * k0, Y0 + 0.014), B = co.off(i + 1, 1.0 + 1.25 * k1, Y0 + 0.014);
        const C = co.off(i + 1, 1.0, Y0 + 0.014), D = co.off(i, 1.0, Y0 + 0.014);
        const l2 = len + Math.hypot(co.pts[i + 1].x - co.pts[i].x, co.pts[i + 1].z - co.pts[i].z);
        const ua = len / 2.2, ub = l2 / 2.2;
        pos.push(...A, ...B, ...C, ...A, ...C, ...D);
        uvs.push(ua, 0, ub, 0, ub, 1, ua, 0, ub, 1, ua, 1);
        len = l2;
      }
      surfGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      surfGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
    }
    const surf = new THREE.Mesh(surfGeo, new THREE.MeshBasicMaterial({ map: foamMap, alphaMap: fadeTex(), transparent: true, depthWrite: false, color: '#f4f8f8' }));
    surf.renderOrder = 1;
    object.add(surf);

    // apartment blocks along the Malecon
    const aptTints = ['#eeeae2', '#dfe3e8', '#efe2cc', '#e2e6dc', '#f1ded2'];
    const edgeZ = (x) => {
      let best = co.pts[0];
      for (let i = 0; i < co.iSea; i++) if (Math.abs(co.pts[i].x - x) < Math.abs(best.x - x)) best = co.pts[i];
      return best.z;
    };
    n = 0;
    for (let x = -12.4; x < 1.6; x += 1.12) {
      const ez = edgeZ(x);
      const z = ez - 1.75 - (n % 2) * 0.25 - (Math.abs(x - AMOR[0]) < 1.3 ? 0.5 : 0);
      const room = 6.6 + 0.62 * z - CLIFF_H;
      const h = Math.max(0.8, Math.min(room, 1.0 + (n % 3) * 0.5 + rng() * 0.3));
      apartment(tb, b, uv, x, z, 0.86, 0.8, h, aptTints[n % aptTints.length], rng);
      if (z - 1.3 > -7.2) apartment(tb, b, uv, x + 0.5, z - 1.35, 0.9, 0.8, Math.max(0.8, Math.min(room - 0.7, 1.4 + (n % 2) * 0.6)), aptTints[(n + 2) % aptTints.length], rng);
      n++;
    }
    apartment(tb, b, uv, 1.7, -5.0, 0.8, 0.8, 1.6, '#efe2cc', rng);
    apartment(tb, b, uv, 1.75, -6.2, 0.9, 0.8, 1.2, '#dfe3e8', rng);

    const gliders = [
      { obj: paraglider(['#e8463a', '#f4f1ea', '#e8463a', '#f6c81f'], '#2c5aa0'), x: -2.6, y: 3.7, z: -2.3, ax: 1.5, ph: 0, s: 1 },
      { obj: paraglider(['#22a7a0', '#f4f1ea', '#f6c81f', '#22a7a0'], '#d94a6a'), x: 0.9, y: 4.5, z: -1.8, ax: 1.0, ph: 2.1, s: 0.86 },
    ];
    for (const gd of gliders) {
      gd.obj.scale.setScalar(gd.s);
      object.add(gd.obj);
    }

    // ----- Cerro San Cristobal far behind -----
    const blink = cerro(b, gl, rng);
    object.add(blink);

    // ----- the promenade below the terrace -----
    b.add(G.box(SW + 15, 0.006, 0.5, { base: true }), '#a59a8a', { at: [(SW - 15) / 2, Y0, -0.85] });
    b.add(G.box(PLAT[1] - SW, 0.006, 0.66, { base: true }), '#c4b9a8', { at: [(PLAT[1] + SW) / 2, Y0, -0.88] });
    b.add(G.box(PLAT[1] - SW, 0.008, 0.035, { base: true }), '#e8dfcc', { at: [(PLAT[1] + SW) / 2, Y0, -0.56] });
    for (const x of [3.0, 7.2, 9.9, 13.0, 15.6, 18.2, 20.8, 23.4]) lamp(b, gl, x, -0.82, { h: 0.95, poolZ: 0.28, pool: 0.9 });
    for (const [x, s] of [[9.0, 0.85], [11.6, 0.9], [14.3, 0.88], [17.0, 0.92], [19.5, 0.86], [22.2, 0.9]]) palm(b, x, -1.08, { scale: s, spin: x, lean: x % 2 ? 0.08 : -0.08 });
    for (const x of [8.2, 16.3, 19.9]) PROPS.bench(b, x, -1.02, { y: Y0 });
    foodCart(b, gl, 12.0, -0.98);
    for (let i = 0; i < 26; i++) {
      const x = 2.6 + rng() * 18.8;
      if (x > RAV[0] - 0.1 && x < RAV[1] + 0.1 && rng() < 0.5) continue;
      folk(b, x, -0.7 - rng() * 0.45, rng);
    }
    for (let i = 0; i < 5; i++) folk(b, lerp(RAV[0] + 0.15, RAV[1] - 0.15, rng()), -0.75 - rng() * 1.4, rng);
    for (let i = 0; i < 4; i++) folk(b, lerp(RAV[0] - 0.1, RAV[1] + 0.1, rng()), -1.95 + (rng() - 0.5) * 0.25, rng, TOP + 0.035);
    for (let i = 0; i < 9; i++) folk(b, lerp(8.95, 11.6, rng()), lerp(-1.5, -3.0, rng()), rng, TOP + 0.01);
    for (let i = 0; i < 6; i++) folk(b, AMOR[0] + (rng() - 0.5) * 1.3, AMOR[1] + 0.3 + rng() * 0.1, rng, CLIFF_H + 0.01);

    // the flag of Peru on the library
    const flagObj = flag((c, w, h) => {
      c.fillStyle = '#d91023';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.fillRect(w / 3, 0, w / 3, h);
    }, { h: 0.9, w: 0.42 });
    flagObj.position.set(...lib.flagAt);
    object.add(flagObj);

    // ----- drifting garua -----
    mist.sheet(6.5, 1.3, -6.9, 22, 1.9, '#c3b9c0', 1, 0.5, [0, 0, 2.2, 1]);
    mist.sheet(9.5, 1.0, -4.95, 7, 0.75, '#c3b9c0', 1, 0.3, [0.2, 0, 1.2, 1]);
    mist.sheet(17, 1.5, -4.6, 7, 0.9, '#c3b9c0', 1, 0.3, [0.3, 0, 1.3, 1]);
    mist.sheet(-6, 2.5, -5.2, 9, 1.1, '#c3b9c0', 1, 0.34, [0.6, 0, 1.6, 1]);
    mist.sheet(-5.5, 0.45, -2.4, 7, 0.7, '#cfc7cc', 1, 0.28, [0.1, 0, 0.9, 1]);

    // ----- assemble -----
    const hero = hb.build();
    hero.traverse((m) => {
      if (m.material === MAT.matte) m.material = floodMat(MAT.matte, '0.42, 0.3, 0.16');
      else if (m.material === MAT.flat) m.material = floodMat(MAT.flat, '0.42, 0.3, 0.16');
    });
    object.add(hero);
    object.add(b.build());
    object.add(tb.build(new THREE.MeshStandardMaterial({
      map: atlas.map, emissiveMap: atlas.emissiveMap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.15,
      vertexColors: true, alphaTest: 0.5, roughness: 0.9,
    })));
    const mistMap = mistTex();
    object.add(mist.build(new THREE.MeshBasicMaterial({ map: mistMap, vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false }), 2));
    object.add(gl.build(new THREE.MeshBasicMaterial({ map: glowTex(), vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false }), 3));
    object.add(beam);

    // warm light in the Bajada and over the park
    for (const [lx, ly, lz, li] of [[EX, 1.3, -1.6, 4], [10.3, 1.5, -2.0, 3]]) {
      const l = new THREE.PointLight('#ffad5c', li, 4.5, 1.6);
      l.position.set(lx, ly, lz);
      object.add(l);
    }

    return {
      object,
      update(t) {
        beam.rotation.y = t * 0.55;
        for (const gd of gliders) {
          const a = t * 0.13 + gd.ph;
          gd.obj.position.set(gd.x + Math.sin(a) * gd.ax, gd.y + Math.sin(t * 0.31 + gd.ph) * 0.22, gd.z + Math.cos(a * 1.7) * 0.35);
          gd.obj.rotation.set(0.12, Math.cos(a) * 0.35, Math.sin(t * 0.47 + gd.ph) * 0.1 - Math.cos(a) * 0.12);
        }
        flagObj.userData.update(t);
        seaMap.offset.set(t * 0.012, -t * 0.02);
        foamMap.offset.y = -t * 0.11;
        mistMap.offset.x = t * 0.006;
        blink.visible = t % 1.8 < 1.0;
      },
    };
  },

  // The Puente de la Paz replaces the plain deck.
  feature(f, box, ctx) {
    if (f.type !== 'deck') return undefined;
    return pazBridge(f, box, ctx);
  },

  // Field detail: slim lamps in the hedge by the photo spots, and on the cells
  // the walker uses only flat things: sodium light, wet reflections, puddles
  // and worn combi-stop boxes.
  field(ctx) {
    const { game, field: F } = ctx;
    const d = F.d;
    const b = ctx.bake;
    const M = fieldMats();
    const { glow, dec } = shared(ctx);
    const rng = mulberry(20251010);
    const deck = game.features.find((f) => f.type === 'deck');
    const inDeck = (x) => deck && x > F.x(deck.c0) - 0.9 && x < F.x(deck.c1) + 0.9;
    const R = F.rows;
    const GL = fuv(FREG.glow);

    // lamps standing in the hedge, never next to a photo spot; a pair at the bridge head
    const far = game.cells[0];
    const hedge = (c) => far[c] && far[c].style === 'hedge';
    for (let c = CENTER - F.half[0]; c <= CENTER + F.half[0]; c++) {
      if (!hedge(c)) continue;
      const head = deck && (c === deck.c0 - 1 || c === deck.c1 + 1);
      if (!head && (!hedge(c - 1) || !hedge(c + 1) || ((((c - CENTER) % 3) + 3) % 3 !== 0) || (deck && c >= deck.c0 - 2 && c <= deck.c1 + 2))) continue;
      fieldLamp(b, glow, F.x(c), F.z(0), F.z(1), d);
    }

    // sodium light along the near pavement, from lamps just out of sight
    const hN = F.half[R - 1];
    for (let c = CENTER - hN - 1; c <= CENTER + hN + 1; c += 3) {
      glow.flat(F.x(c) + 0.5, PAVE_H + 0.004, F.z(R - 1) - 0.1 * d, 2.4, 1.2 * d, GL, '#ffae55', 1, 0.26);
      glow.flat(F.x(c) + 0.5, 0.006, F.z(R - 2) + 0.3 * d, 0.3, 1.2 * d, fuv(FREG.streak), '#ffb060', 1, 0.1);
    }

    // puddles in the wet road, and a few along the kerbs
    for (let r = 1; r < R - 1; r++) {
      const row = game.rows[r];
      const h = F.half[r] + 1;
      for (let c = CENTER - h; c <= CENTER + h; c++) {
        if (rng() > (row.kind === 'lane' ? 0.09 : 0.05)) continue;
        const x = F.x(c) + (rng() - 0.5) * 0.6;
        if (inDeck(x)) continue;
        const y = row.kind === 'lane' ? 0.004 : PAVE_H + 0.004;
        const w = 0.5 + rng() * 0.5;
        dec.flat(x, y, F.z(r) + (rng() - 0.5) * 0.5 * d, w, w * (0.4 + rng() * 0.2) * d, fuv(rng() < 0.5 ? FREG.puddleA : FREG.puddleB, 2), '#ffffff', 0.55);
      }
    }

    // worn combi stops in the kerbside lanes, clear of the bridge
    const stops = [];
    for (let r = 1; r < R - 1; r++) {
      const row = game.rows[r];
      if (row.kind !== 'lane') continue;
      const kerbFar = game.rows[r - 1].kind !== 'lane';
      const kerbNear = game.rows[r + 1].kind !== 'lane';
      if (kerbFar) stops.push([r, r * d + 0.42]);
      if (kerbNear) stops.push([r, (r + 1) * d - 0.42]);
    }
    for (const [r, z] of stops) {
      for (const at of [-0.62, 0.3]) {
        const x = F.x(CENTER + Math.round(at * F.half[r]));
        if (inDeck(x) || inDeck(x - 1) || inDeck(x + 1)) continue;
        dec.flat(x, 0.005, z, 2.0, 0.72, fuv(FREG.stop, 2), '#ffffff', 0.85);
      }
    }

    const object = new THREE.Group();
    object.name = 'lima-field';
    object.add(dec.build(M.decal, 1));
    const gm = glow.build(M.glow, 3);
    gm.receiveShadow = false;
    object.add(gm);
    return { object };
  },
};
