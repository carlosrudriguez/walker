// Lima: a misty evening under the garua. Plaza Mayor (the Cathedral and the
// Archbishop's Palace with its carved wooden balconies) in the centre, the
// Costa Verde cliffs with the La Marina lighthouse and paragliders on the left,
// Cerro San Cristobal with its glowing cross and hillside houses on the right.

import { THREE, Bake, G, MAT, PROPS, canvasTex, flag, mulberry } from '../kit.js';
import { PAVE_H } from '../ground.js';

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

// Textured quads that share one atlas material (one draw call).
const _tint = new THREE.Color();
class TexBake {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
  }

  quad(a, b, c, d, uv, tint) {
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
  }

  quad(a, b, c, d, color, k, alpha = 1, uv = [0, 0, 1, 1]) {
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
  gl.pool(x, y + 0.012, z, o.pool || 0.95, light, o.poolK || 0.26);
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
const EDGE = [[-15, -5.3], [-10.5, -4.9], [-7.2, -4.35], [-4.6, -3.95], [-2.8, -3.5], [-1.4, -2.85], [-0.45, -2.15], [0.3, -1.62], [0.85, -1.78], [1.1, -2.5], [1.15, -3.7], [1.1, -5.6], [1.1, -7.8]];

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
    if (Math.hypot(p[0] - 0.3, p[2] + 2.45) < 0.6) continue;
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
    const g = new THREE.ConeGeometry(0.75, L, 14, 1, true);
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
    const v = k * k * 0.085;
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

const PEAK = [12.3, -4.5];
function hillH(x, z) {
  const g = (px, pz, H, sx, sz) => H * Math.exp(-Math.pow(((x - px) / sx) ** 2 + ((z - pz) / sz) ** 2, 0.72));
  let h = g(PEAK[0], PEAK[1], 2.75, 1.75, 1.8) + g(15.5, -5.6, 1.85, 2.0, 1.6) + g(19.0, -6.2, 1.6, 2.6, 1.7) + g(10.0, -6.5, 0.9, 1.2, 1.2);
  h += 0.06 * Math.sin(x * 3.1 + z * 1.7) + 0.04 * Math.sin(x * 5.3 - z * 4.1);
  return Math.max(0, h * smooth((-1.5 - z) / 1.3) * smooth((x - 9.0) / 1.3) - 0.03);
}

function cerro(b, gl, rng) {
  const X0 = 8.7, X1 = 23.5, Z0 = -7.6, Z1 = -1.4, nx = 50, nz = 24;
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
  for (let gx = 9.35; gx < 22.6; gx += 0.236) {
    for (let gz = -7.05; gz < -2.55; gz += 0.214) {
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
  for (const [sx0, tx, tz, wig] of [[10.7, px - 0.25, pz + 0.75, 0.16], [13.4, px + 0.5, pz + 0.9, -0.14], [15.4, 15.4, -5.2, 0.15], [18.6, 18.9, -5.9, -0.15]]) {
    let prev = null;
    for (let k = 0; k <= 14; k++) {
      const s = 0.05 + (k / 14) * 0.9;
      const x = lerp(sx0, tx, s) + Math.sin(k * 1.9) * wig, z = lerp(-2.75, tz, s);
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

function colonialHouse(tb, b, uv, x0, x1, zf, d, h, tint, rng, variant = 0) {
  const tiles = Math.max(1, Math.round((x1 - x0) / 0.75));
  const w = (x1 - x0) / tiles;
  for (let i = 0; i < tiles; i++) tb.wallZ(x0 + i * w, x0 + (i + 1) * w, Y0, Y0 + h, zf, (i + variant) % 2 ? uv.colB : uv.colA, tint);
  const tz = Math.max(1, Math.round(d / 0.75));
  tb.wallX(x0, zf - d, zf, Y0, Y0 + h, uv.colB, tint, tz, -1);
  tb.wallX(x1, zf - d, zf, Y0, Y0 + h, uv.colB, tint, tz, 1);
  const cx = (x0 + x1) / 2, zc = zf - d / 2, yt = Y0 + h;
  b.add(G.box(x1 - x0 + 0.07, 0.05, d + 0.07, { base: true }), '#f3ecdc', { at: [cx, yt, zc] });
  b.add(G.box(x1 - x0 - 0.02, 0.1, 0.035, { base: true }), tint, { at: [cx, yt + 0.05, zf - 0.02] });
  b.add(G.box(x1 - x0 - 0.1, 0.03, d - 0.1, { base: true }), '#9b8274', { at: [cx, yt + 0.05, zc] });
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

  build(ctx) {
    const { game } = ctx;
    const rng = mulberry(1010);
    const b = new Bake(); // general scenery
    const hb = new Bake(); // the floodlit buildings of Plaza Mayor
    const tb = new TexBake();
    const gl = new Sprites();
    const mist = new Sprites();
    const object = new THREE.Group();
    const atlas = makeAtlas();
    const uv = {};
    for (const k of Object.keys(REG)) uv[k] = uvOf(REG[k]);

    // ----- Plaza Mayor -----
    const CX = 6.8, ZF = -2.3;
    cathedral(hb, tb, gl, uv, CX, ZF);
    palace(hb, tb, gl, uv, 1.75, 4.5, ZF + 0.05);
    fountain(hb, gl, CX, -1.05);
    // paving rings and lawns
    b.add(G.cyl(1.3, 1.3, 0.004, 32, { base: true }), '#c7bca8', { at: [CX, Y0 + 0.002, -1.05] });
    b.add(G.torus(1.3, 0.02, 3, 40), '#8f8676', { at: [CX, Y0 + 0.006, -1.05], rot: [Math.PI / 2, 0, 0] });
    b.add(G.torus(0.95, 0.012, 3, 36), '#9d9484', { at: [CX, Y0 + 0.006, -1.05], rot: [Math.PI / 2, 0, 0] });
    for (const [lx, lw] of [[5.0, 0.95], [8.6, 0.95], [2.3, 0.9], [3.95, 0.9]]) {
      b.add(G.box(lw, 0.03, 0.62, { base: true }), '#4f7f46', { at: [lx, Y0, -1.05], to: '#6f9c56' });
      b.add(G.box(lw + 0.06, 0.02, 0.68, { base: true }), '#d8ccb2', { at: [lx, Y0 - 0.004, -1.05] });
      for (let i = 0; i < 12; i++) {
        b.add(G.ico(0.03, 0), i % 3 ? '#e8463a' : '#f6d24a', { at: [lx + (rng() - 0.5) * (lw - 0.25), Y0 + 0.05, -1.05 + (rng() - 0.5) * 0.42], mat: 'flat' });
      }
    }
    palm(b, 5.0, -1.05, { scale: 1.2, spin: 0.3 });
    palm(b, 8.6, -1.05, { scale: 1.25, spin: 1.1, lean: -0.1 });
    palm(b, 2.3, -1.05, { scale: 1.0, spin: 2 });
    palm(b, 3.95, -1.05, { scale: 1.05, spin: 0.7, lean: -0.08 });
    for (const [lx, lz] of [[5.75, -0.62], [7.85, -0.62], [5.75, -1.5], [7.85, -1.5], [3.12, -0.75], [9.25, -0.9]]) lamp(hb, gl, lx, lz, { h: 0.95 });
    PROPS.bench(b, 5.0, -0.62, { y: Y0 });
    PROPS.bench(b, 8.6, -0.62, { y: Y0 });
    PROPS.bench(b, 2.3, -0.6, { y: Y0 });
    PROPS.bench(b, 3.95, -0.6, { y: Y0 });
    gl.pool(CX, Y0 + 0.014, ZF + 0.75, 2.6, '#ffb860', 0.3, 0.9);
    gl.pool(3.12, Y0 + 0.014, ZF + 0.7, 1.7, '#ffb860', 0.24, 0.8);

    // old town behind the plaza
    const tints = ['#eeb04e', '#e2806a', '#f0cf78', '#d9c7a0', '#e89a5a', '#7fa8c8', '#e8c060', '#c9a2cc'];
    let bx = 1.35;
    let n = 0;
    while (bx < 9.3) {
      const w = n % 3 === 1 ? 0.75 : 1.5;
      colonialHouse(tb, b, uv, bx, bx + w, -5.95 - (n % 2) * 0.12, 1.1, 1.5 + (n % 3) * 0.22, tints[n % tints.length], rng, n);
      bx += w + 0.04;
      n++;
    }
    churchTower(b, gl, 3.0, -5.2, 2.5, '#d98c84', '#b0685f');
    for (const [tx, tz, ts] of [[1.9, -5.0, 0.8], [4.1, -5.15, 0.9], [2.4, -5.4, 0.7]]) PROPS.tree(b, tx, tz, { y: Y0, scale: ts, leaf: '#3f6f48', leaf2: '#7fa85e' });

    // ----- Costa Verde -----
    const co = coast(b, gl, rng);
    const lampY = lighthouse(b, gl, 0.3, co.H, -2.45);
    const beam = lightBeam();
    beam.position.set(0.3, lampY, -2.45);
    // sea wall along the pavement and round the corner
    const stone = '#cfc5b2';
    b.add(G.box(16.4, 0.2, 0.1, { base: true }), '#b3a995', { at: [-6.9, Y0, -0.42], to: stone });
    b.add(G.box(16.44, 0.03, 0.15, { base: true }), '#e2d9c6', { at: [-6.9, Y0 + 0.2, -0.42] });
    b.add(G.box(0.1, 0.2, 1.0, { base: true }), '#b3a995', { at: [1.3, Y0, -0.87], to: stone });
    b.add(G.box(0.15, 0.03, 1.04, { base: true }), '#e2d9c6', { at: [1.3, Y0 + 0.2, -0.87] });
    for (let x = -14.2; x < 1.4; x += 1.3) {
      b.add(G.box(0.14, 0.27, 0.14, { base: true }), '#d8cfbc', { at: [x, Y0, -0.42] });
      b.add(G.sphere(0.055, 8, 6), '#e2d9c6', { at: [x, Y0 + 0.31, -0.42] });
    }
    // rocks where the headland meets the plaza
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2, r = rng();
      const rx = 1.2 + Math.cos(a) * 0.34 * r, rz = -1.52 + Math.sin(a) * 0.3 * r - (i % 3) * 0.12;
      b.add(G.ico(0.08 + rng() * 0.12, 0), i % 2 ? '#7a6858' : '#93806c', { at: [rx, Y0 + 0.04 + rng() * 0.08, rz], scale: [1.2, 0.8, 1], rot: [rng(), rng() * 3, 0], mat: 'flat' });
    }
    palm(b, 1.52, -1.0, { scale: 0.9, spin: 1.6 });

    // the Pacific, and surf rolling up the beach
    const seaMap = seaTex();
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(16.5, 4.75), new THREE.MeshStandardMaterial({ map: seaMap, roughness: 0.22, metalness: 0.35 }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(-6.95, Y0 + 0.006, -2.82);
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
    for (let x = -13.6; x < 0.6; x += 1.12) {
      const ez = edgeZ(x);
      const z = ez - 1.75 - (n % 2) * 0.25;
      const room = 6.6 + 0.62 * z - CLIFF_H;
      const h = Math.max(0.8, Math.min(room, 1.0 + (n % 3) * 0.5 + rng() * 0.3));
      apartment(tb, b, uv, x, z, 0.86, 0.8, h, aptTints[n % aptTints.length], rng);
      if (z - 1.3 > -7.2) apartment(tb, b, uv, x + 0.5, z - 1.35, 0.9, 0.8, Math.max(0.8, Math.min(room - 0.7, 1.4 + (n % 2) * 0.6)), aptTints[(n + 2) % aptTints.length], rng);
      n++;
    }
    apartment(tb, b, uv, 0.45, -4.3, 0.8, 0.8, 2.0, '#efe2cc', rng);
    apartment(tb, b, uv, 0.5, -5.6, 0.9, 0.8, 1.5, '#dfe3e8', rng);

    const gliders = [
      { obj: paraglider(['#e8463a', '#f4f1ea', '#e8463a', '#f6c81f'], '#2c5aa0'), x: -3.2, y: 3.7, z: -2.3, ax: 1.5, ph: 0, s: 1 },
      { obj: paraglider(['#22a7a0', '#f4f1ea', '#f6c81f', '#22a7a0'], '#d94a6a'), x: 1.2, y: 4.55, z: -1.7, ax: 1.2, ph: 2.1, s: 0.86 },
    ];
    for (const gd of gliders) {
      gd.obj.scale.setScalar(gd.s);
      object.add(gd.obj);
    }

    // ----- Cerro San Cristobal and the houses of Rimac in front of it -----
    const blink = cerro(b, gl, rng);
    object.add(blink);
    bx = 9.5;
    n = 0;
    const rimac = ['#e8a252', '#de7a6c', '#6fa6cc', '#ecd58a', '#c9a6d4', '#8fc4a2', '#e88a4e', '#e9e0cc'];
    while (bx < 22) {
      const w = [1.5, 0.75, 1.5, 2.25][n % 4];
      colonialHouse(tb, b, uv, bx, bx + w, -1.55 - (n % 2) * 0.1, 0.95, 1.2 + ((n * 7) % 3) * 0.1, rimac[n % rimac.length], rng, n);
      bx += w + 0.05;
      n++;
    }
    for (const lx of [10.4, 12.6]) lamp(b, gl, lx, -0.85, { h: 0.95 });
    palm(b, 11.5, -0.95, { scale: 0.95, spin: 0.4 });
    palm(b, 13.6, -0.9, { scale: 1.0, spin: 2.2, lean: -0.08 });
    PROPS.bench(b, 11.5, -0.6, { y: Y0 });
    for (const lx of [14.9, 17.3, 19.7]) lamp(b, gl, lx, -0.85, { h: 1.0 });
    palm(b, 16.1, -0.95, { scale: 1.0, spin: 1.2 });
    palm(b, 18.5, -0.95, { scale: 1.05, spin: 0.2, lean: -0.1 });

    // ----- street dressing outside the crossing -----
    for (const x of [-1.7, -4.3, -6.9]) lamp(b, gl, x, -0.42, { y: Y0 + 0.23, h: 0.95, pool: 0.01 });
    game.rows.forEach((r, row) => {
      if (r.kind !== 'safe') return;
      const z = row + 0.5;
      lamp(b, gl, -1.6, z, { h: 1.05 });
      foodCart(b, gl, -3.3, z);
      palm(b, -4.7, z, { scale: 0.82, spin: 0.5 });
      lamp(b, gl, -5.8, z, { h: 1.05 });
      lamp(b, gl, 14.6, z, { h: 1.05 });
      palm(b, 15.7, z, { scale: 0.82, spin: 1.3, lean: -0.08 });
      PROPS.bench(b, 16.8, z, { y: Y0, rot: Math.PI });
      lamp(b, gl, 17.9, z, { h: 1.05 });
      palm(b, 19.1, z, { scale: 0.8, spin: 2.4 });
    });
    for (const x of [-3.0, 16.0]) palm(b, x, 13.2, { scale: 0.85, spin: x });
    for (const x of [-4.3, 17.3]) lamp(b, gl, x, 13.0, { h: 1.05 });
    PROPS.bench(b, 2.5, 13.1, { y: Y0, rot: Math.PI });
    PROPS.bench(b, 10.5, 13.1, { y: Y0, rot: Math.PI });

    // the flag of Peru above the palace
    const flagObj = flag((c, w, h) => {
      c.fillStyle = '#d91023';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.fillRect(w / 3, 0, w / 3, h);
      c.fillStyle = '#c9a23a';
      c.fillRect(w / 2 - 6, h / 2 - 8, 12, 16);
      c.fillStyle = '#3d8a4c';
      c.fillRect(w / 2 - 6, h / 2 - 8, 6, 8);
    }, { h: 1.25, w: 0.62 });
    flagObj.position.set(3.125, Y0 + 2.0, ZF - 0.45);
    object.add(flagObj);

    // ----- drifting mist -----
    mist.sheet(6.5, 1.3, -6.9, 22, 1.9, '#c3b9c0', 1, 0.55, [0, 0, 2.2, 1]);
    mist.sheet(15, 1.25, -3.7, 8, 1.0, '#c3b9c0', 1, 0.36, [0.3, 0, 1.3, 1]);
    mist.sheet(-6, 2.5, -5.2, 9, 1.1, '#c3b9c0', 1, 0.34, [0.6, 0, 1.6, 1]);
    mist.sheet(-5.5, 0.45, -2.4, 7, 0.7, '#cfc7cc', 1, 0.3, [0.1, 0, 0.9, 1]);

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

    // warm floodlights on the plaza
    for (const [lx, ly, lz, li] of [[CX, 0.9, -0.9, 7], [3.1, 0.8, -1.0, 4.5]]) {
      const l = new THREE.PointLight('#ffad5c', li, 7, 1.6);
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
};
