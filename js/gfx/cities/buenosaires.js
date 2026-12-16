// Buenos Aires: a bright late-spring afternoon on Avenida 9 de Julio.
// The Obelisco stands in the middle of the Plaza de la Republica, the Casa
// Rosada to its left, the painted tin houses of Caminito to its right, and
// Belle Epoque apartment blocks with slate cupolas all around. The jacarandas
// are in full purple bloom.

import { THREE, Bake, G, PROPS, canvasTex, flag, mulberry, col } from '../kit.js';
import { PAVE_H } from '../ground.js';

const Y = PAVE_H;
const PI = Math.PI;

const PAL = {
  stone: '#e6dfd0',
  stoneHi: '#f8f4ea',
  stoneLo: '#cbc3b2',
  trim: '#f4eee2',
  slateLo: '#4c5a6c',
  slateHi: '#8292a3',
  pinkLo: '#d5848f',
  pinkHi: '#f1b4b7',
  pinkTrim: '#fbe3de',
  pinkDark: '#6c404e',
  lawnLo: '#5c9c4a',
  lawnHi: '#86c267',
  iron: '#27352f',
  yellow: '#f0bd2a',
  blue: '#2a76bb',
  red: '#d2432f',
  green: '#2e9a58',
  orange: '#ee8728',
  teal: '#25a49a',
  rose: '#e2648a',
  cream: '#f5efe0',
};

function shade(hex, k) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
}

// ---------- geometry helpers ----------

// A box whose top is smaller than its bottom (obelisk shaft, mansard roof).
function taper(w, h, d, tw, td = tw) {
  const g = new THREE.BoxGeometry(w, h, d);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) {
      p.setX(i, (p.getX(i) * tw) / w);
      p.setZ(i, (p.getZ(i) * td) / d);
    }
  }
  g.translate(0, h / 2, 0);
  const out = g.toNonIndexed();
  out.computeVertexNormals();
  return out;
}

// A wall panel (origin bottom centre, facing +z) pierced by rows of arched
// openings: rows = [{ y, n, ow, oh, x0, x1, square }].
function arcade(w, h, depth, rows) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  s.closePath();
  for (const r of rows) {
    const x0 = r.x0 === undefined ? -w / 2 : r.x0;
    const x1 = r.x1 === undefined ? w / 2 : r.x1;
    const step = (x1 - x0) / r.n;
    for (let i = 0; i < r.n; i++) {
      const cx = x0 + step * (i + 0.5);
      const hw = r.ow / 2;
      const p = new THREE.Path();
      if (r.square) {
        p.moveTo(cx - hw, r.y);
        p.lineTo(cx + hw, r.y);
        p.lineTo(cx + hw, r.y + r.oh);
        p.lineTo(cx - hw, r.y + r.oh);
      } else {
        const sh = r.oh - hw;
        p.moveTo(cx - hw, r.y);
        p.lineTo(cx + hw, r.y);
        p.lineTo(cx + hw, r.y + sh);
        p.absarc(cx, r.y + sh, hw, 0, PI, false);
      }
      p.closePath();
      s.holes.push(p);
    }
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 5 });
  g.translate(0, 0, -depth / 2);
  return g;
}

// A sheet of corrugated metal, w wide and h tall, standing on y = 0 with the
// ribs running vertically and facing +z.
function corr(w, h, pitch = 0.075, amp = 0.016) {
  const n = Math.max(2, Math.round(w / pitch));
  const st = w / n;
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -0.012);
  s.lineTo(w / 2, -0.012);
  for (let i = n; i > 0; i--) {
    const x1 = -w / 2 + i * st;
    s.lineTo(x1, 0);
    s.lineTo(x1 - st * 0.22, amp);
    s.lineTo(x1 - st * 0.5, amp);
    s.lineTo(x1 - st * 0.72, 0);
  }
  s.lineTo(-w / 2, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
  g.rotateX(PI / 2);
  g.translate(0, h, 0);
  return g;
}

function rrShape(w, d, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -PI / 2, 0, false);
  s.lineTo(x + w, y + d - r);
  s.absarc(x + w - r, y + d - r, r, 0, PI / 2, false);
  s.lineTo(x + r, y + d);
  s.absarc(x + r, y + d - r, r, PI / 2, PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, PI, PI * 1.5, false);
  return s;
}

// A flat slab with a rounded-rectangle plan, sitting on y = 0.
function slab(w, d, r, h, bevel = 0.012) {
  const g = new THREE.ExtrudeGeometry(rrShape(w, d, Math.min(r, w / 2 - 0.001, d / 2 - 0.001)), {
    depth: h - bevel,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
    curveSegments: 5,
  });
  g.rotateX(-PI / 2);
  return g;
}

// A prism with the given (z, y) section, w wide along x.
function section(pts, w) {
  const g = G.extrude(pts, w);
  g.rotateY(-PI / 2);
  return g;
}

// ---------- textured facades (one draw call for every apartment block) ----------

const BANDS = 8;

class Facades {
  constructor() {
    this.p = [];
    this.n = [];
    this.uv = [];
    this.c = [];
  }

  wall(ax, az, bx, bz, y0, y1, nx, nz, bays, band, tint, k0, k1) {
    const v0 = 1 - (band + 1) / BANDS + 0.004;
    const v1 = 1 - band / BANDS - 0.004;
    const q = [
      [ax, y0, az, 0, v0, k0], [bx, y0, bz, bays, v0, k0], [bx, y1, bz, bays, v1, k1],
      [ax, y0, az, 0, v0, k0], [bx, y1, bz, bays, v1, k1], [ax, y1, az, 0, v1, k1],
    ];
    for (const v of q) {
      this.p.push(v[0], v[1], v[2]);
      this.n.push(nx, 0, nz);
      this.uv.push(v[3], v[4]);
      this.c.push(tint.r * v[5], tint.g * v[5], tint.b * v[5]);
    }
  }

  // three visible walls of a box whose base centre is (cx, y, cz)
  box(cx, y, cz, w, d, h, band, tint, o = {}) {
    const bay = o.bay || 0.36;
    const nb = Math.max(1, Math.round(w / bay));
    const nd = Math.max(1, Math.round(d / bay));
    const k0 = o.k0 === undefined ? 1 : o.k0;
    const k1 = o.k1 === undefined ? 1 : o.k1;
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const z0 = cz - d / 2;
    const z1 = cz + d / 2;
    this.wall(x0, z1, x1, z1, y, y + h, 0, 1, nb, o.front === undefined ? band : o.front, tint, k0, k1);
    this.wall(x1, z1, x1, z0, y, y + h, 1, 0, nd, band, tint, k0 * 0.94, k1 * 0.94);
    this.wall(x0, z0, x0, z1, y, y + h, -1, 0, nd, band, tint, k0, k1);
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    const map = facadeAtlas();
    map.wrapS = THREE.RepeatWrapping;
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.9 }));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// Eight 128 px bands, one bay wide, stacked top to bottom:
// 0 ground floor arcade, 1 floor with balcony, 2 floor with shutters,
// 3 attic floor, 4 modern floor, 5 modern ground floor, 6 blank concrete, 7 spare.
function facadeAtlas() {
  return canvasTex(128, 128 * BANDS, (c) => {
    const wall = '#f3eee4';
    const glass = '#465870';
    const band = (i, fn) => {
      c.save();
      c.translate(0, i * 128);
      c.beginPath();
      c.rect(0, 0, 128, 128);
      c.clip();
      c.fillStyle = wall;
      c.fillRect(0, 0, 128, 128);
      fn();
      c.restore();
    };
    const pane = (x, y, w, h) => {
      c.fillStyle = glass;
      c.fillRect(x, y, w, h);
      const g = c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, 'rgba(190,220,245,0.55)');
      g.addColorStop(0.5, 'rgba(190,220,245,0.05)');
      g.addColorStop(1, 'rgba(0,0,0,0.15)');
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
    };
    // 0: rusticated ground floor with an arched shop opening
    band(0, () => {
      c.fillStyle = 'rgba(110,90,70,0.2)';
      for (let y = 6; y < 128; y += 17) c.fillRect(0, y, 128, 2.5);
      c.fillRect(0, 0, 3, 128);
      c.fillStyle = 'rgba(255,255,255,0.5)';
      c.beginPath();
      c.arc(64, 62, 44, PI, 0);
      c.rect(20, 62, 88, 56);
      c.fill();
      c.fillStyle = '#3a4656';
      c.beginPath();
      c.arc(64, 62, 36, PI, 0);
      c.rect(28, 62, 72, 56);
      c.fill();
      const g = c.createLinearGradient(0, 30, 0, 118);
      g.addColorStop(0, 'rgba(180,215,240,0.5)');
      g.addColorStop(0.45, 'rgba(180,215,240,0.0)');
      g.addColorStop(1, 'rgba(255,214,150,0.25)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(64, 62, 36, PI, 0);
      c.rect(28, 62, 72, 56);
      c.fill();
      c.fillStyle = wall;
      c.fillRect(62, 26, 4, 92);
      c.fillRect(28, 62, 72, 4);
      // striped awning
      for (let i = 0; i < 9; i++) {
        c.fillStyle = i % 2 ? '#f7f2e6' : '#8f3d3a';
        c.fillRect(22 + i * 9.4, 66, 9.4, 13);
      }
      c.fillStyle = 'rgba(0,0,0,0.18)';
      c.fillRect(22, 79, 84.6, 3);
      c.fillStyle = 'rgba(90,75,60,0.5)';
      c.fillRect(0, 118, 128, 10);
    });
    // 1: tall French window with a wrought-iron balcony
    band(1, () => {
      c.fillStyle = 'rgba(110,90,70,0.14)';
      c.fillRect(0, 0, 3, 128);
      c.fillStyle = 'rgba(255,255,255,0.65)';
      c.fillRect(30, 10, 68, 104);
      c.fillStyle = 'rgba(110,90,70,0.3)';
      c.fillRect(26, 6, 76, 6);
      pane(38, 18, 52, 92);
      c.fillStyle = wall;
      c.fillRect(62, 18, 4, 92);
      c.fillRect(38, 42, 52, 3);
      // balcony
      c.fillStyle = 'rgba(120,105,90,0.9)';
      c.fillRect(18, 110, 92, 7);
      c.strokeStyle = '#2c3138';
      c.lineWidth = 2;
      c.strokeRect(21, 82, 86, 28);
      c.lineWidth = 1.4;
      for (let x = 26; x < 106; x += 6) {
        c.beginPath();
        c.moveTo(x, 82);
        c.lineTo(x, 110);
        c.stroke();
      }
      c.fillStyle = 'rgba(0,0,0,0.16)';
      c.fillRect(18, 117, 92, 5);
    });
    // 2: window with louvred shutters
    band(2, () => {
      c.fillStyle = 'rgba(110,90,70,0.14)';
      c.fillRect(0, 0, 3, 128);
      c.fillStyle = 'rgba(255,255,255,0.65)';
      c.fillRect(40, 20, 48, 82);
      pane(45, 25, 38, 72);
      c.fillStyle = wall;
      c.fillRect(62.5, 25, 3, 72);
      for (const x of [22, 88]) {
        c.fillStyle = '#7f9aa6';
        c.fillRect(x, 22, 18, 78);
        c.fillStyle = 'rgba(30,50,60,0.35)';
        for (let y = 26; y < 98; y += 6) c.fillRect(x + 2, y, 14, 2);
      }
      c.fillStyle = 'rgba(120,105,90,0.75)';
      c.fillRect(36, 102, 56, 6);
      c.fillStyle = 'rgba(0,0,0,0.14)';
      c.fillRect(36, 108, 56, 4);
      c.fillStyle = 'rgba(110,90,70,0.2)';
      c.fillRect(0, 124, 128, 4);
    });
    // 3: attic floor under a heavy cornice
    band(3, () => {
      c.fillStyle = 'rgba(110,90,70,0.14)';
      c.fillRect(0, 0, 3, 128);
      c.fillStyle = 'rgba(110,90,70,0.3)';
      c.fillRect(0, 0, 128, 8);
      for (let x = 4; x < 128; x += 16) c.fillRect(x, 8, 8, 8);
      c.fillStyle = 'rgba(255,255,255,0.65)';
      c.beginPath();
      c.arc(64, 56, 26, PI, 0);
      c.rect(38, 56, 52, 50);
      c.fill();
      c.fillStyle = glass;
      c.beginPath();
      c.arc(64, 56, 20, PI, 0);
      c.rect(44, 56, 40, 44);
      c.fill();
      c.fillStyle = 'rgba(190,220,245,0.35)';
      c.beginPath();
      c.arc(64, 56, 20, PI, 0);
      c.fill();
      c.fillStyle = wall;
      c.fillRect(62.5, 36, 3, 64);
      c.fillStyle = 'rgba(120,105,90,0.75)';
      c.fillRect(34, 104, 60, 6);
      c.fillStyle = 'rgba(110,90,70,0.22)';
      c.fillRect(0, 122, 128, 6);
    });
    // 4: modern floor, a ribbon of windows between concrete spandrels
    band(4, () => {
      c.fillStyle = 'rgba(100,100,100,0.1)';
      c.fillRect(0, 0, 128, 128);
      pane(12, 30, 104, 62);
      c.fillStyle = '#e9e6dc';
      c.fillRect(62, 30, 4, 62);
      c.fillRect(0, 0, 10, 128);
      c.fillRect(118, 0, 10, 128);
      c.fillStyle = 'rgba(0,0,0,0.12)';
      c.fillRect(10, 92, 108, 4);
      c.fillRect(0, 124, 128, 4);
    });
    // 5: modern ground floor, glazed between piers
    band(5, () => {
      c.fillStyle = '#d6d1c4';
      c.fillRect(0, 0, 128, 128);
      pane(16, 22, 96, 100);
      c.fillStyle = '#d6d1c4';
      c.fillRect(62, 22, 4, 100);
      c.fillRect(16, 60, 96, 3);
      c.fillStyle = 'rgba(0,0,0,0.2)';
      c.fillRect(0, 0, 128, 8);
    });
    // 6: blank concrete panels
    band(6, () => {
      c.fillStyle = '#efebe1';
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = 'rgba(90,90,90,0.1)';
      c.fillRect(0, 0, 128, 1.5);
      c.fillRect(0, 0, 1.5, 128);
    });
    band(7, () => {});
  });
}

// ---------- props ----------

function jacaranda(b, x, z, s, rng, o = {}) {
  const y = o.y === undefined ? Y : o.y;
  const trunk = '#4a3a33';
  const h = (o.trunk || 0.6) * s;
  const pal = o.pal || [['#7352be', '#a98de9'], ['#8562cc', '#c0a9f5'], ['#6a4ab4', '#9d81e0']];
  const lean = (rng() - 0.5) * 0.24;
  b.add(G.cyl(0.03 * s, 0.058 * s, h, 6, { base: true }), trunk, { at: [x, y, z], rot: [0, 0, lean] });
  const tx = x - Math.sin(lean) * h;
  for (let k = 0; k < 3; k++) {
    const a = rng() * PI * 2;
    b.add(G.cyl(0.014 * s, 0.028 * s, 0.46 * s, 5, { base: true }), trunk, {
      at: [tx, y + h * 0.88, z],
      rot: [Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75],
    });
  }
  const cy = y + h + 0.32 * s;
  const flat = o.flat || 0.6;
  const add = (dx, dy, dz, r, i) => {
    const p = pal[i % pal.length];
    b.add(G.ico(r * s, 1), p[0], {
      at: [tx + dx * s, cy + dy * s, z + dz * s],
      scale: [1.12, flat, 1.12],
      rot: [0, rng() * 3, 0],
      to: p[1],
      mat: 'flat',
    });
  };
  add(0, 0.08, 0, 0.4, 0);
  const n = o.blobs || 5;
  const a0 = rng() * 6;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * PI * 2;
    const r = 0.25 + rng() * 0.1;
    const dist = (o.spread || 0.34) * (0.85 + rng() * 0.3);
    add(Math.cos(a) * dist, -0.06 + rng() * 0.1, Math.sin(a) * dist, r, i + 1);
  }
  // sprays of the lightest blossom on the sunny side
  if (o.spray) {
    for (let i = 0; i < 5; i++) {
      const a = rng() * PI * 2;
      const d = rng() * 0.36;
      b.add(G.ico(0.07 * s, 0), o.spray, {
        at: [tx + Math.cos(a) * d * s, cy + (0.3 - d * 0.35) * s * flat * 1.3, z + Math.sin(a) * d * s],
        mat: 'flat',
      });
    }
  }
}

const TIPA = [['#467f37', '#93c257'], ['#52903f', '#a9cf63'], ['#3f7634', '#86b84f']];

function tipa(b, x, z, s, rng, o = {}) {
  jacaranda(b, x, z, s, rng, { pal: TIPA, trunk: 0.72, flat: 0.66, spread: 0.4, blobs: 6, spray: '#dccd4e', ...o });
}

const PETAL = (() => {
  const g = new THREE.PlaneGeometry(0.06, 0.04);
  g.rotateX(-PI / 2);
  return g;
})();
const PETAL_COLS = ['#9a79d9', '#b79df0', '#8660cc', '#c7b3f4'];

function petals(b, x, z, r, n, rng, y, keep) {
  for (let i = 0; i < n; i++) {
    const a = rng() * PI * 2;
    const d = r * Math.pow(rng(), 0.7);
    const px = x + Math.cos(a) * d;
    const pz = z + Math.sin(a) * d * 0.85;
    if (keep && !keep(px, pz)) continue;
    b.add(PETAL, PETAL_COLS[(rng() * 4) | 0], { at: [px, y + 0.004 + rng() * 0.002, pz], rot: [0, rng() * 3, 0], scale: 0.6 + rng() * 0.9 });
  }
}

// The classic three-lantern Buenos Aires street lamp.
function lamp(b, x, z, y = Y) {
  const c = PAL.iron;
  b.add(G.cyl(0.04, 0.056, 0.1, 8, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.015, 0.022, 0.9, 6, { base: true }), c, { at: [x, y + 0.1, z], mat: 'metal' });
  b.add(G.sphere(0.03, 8, 6), c, { at: [x, y + 0.99, z], mat: 'metal' });
  for (const s of [-1, 1]) {
    b.add(G.box(0.17, 0.014, 0.014), c, { at: [x + s * 0.085, y + 0.975, z], mat: 'metal' });
    b.add(G.cyl(0.032, 0.022, 0.07, 6, { base: true }), '#fff6da', { at: [x + s * 0.17, y + 0.885, z], mat: 'glow' });
    b.add(G.cone(0.042, 0.035, 6, { base: true }), c, { at: [x + s * 0.17, y + 0.955, z], mat: 'metal' });
  }
  b.add(G.cyl(0.036, 0.025, 0.08, 6, { base: true }), '#fff6da', { at: [x, y + 1.03, z], mat: 'glow' });
  b.add(G.cone(0.047, 0.045, 6, { base: true }), c, { at: [x, y + 1.11, z], mat: 'metal' });
}

function lawn(b, cx, cz, w, d, r = 0.12) {
  b.add(slab(w + 0.07, d + 0.07, r + 0.03, 0.03), PAL.stoneHi, { at: [cx, Y, cz] });
  b.add(slab(w, d, r, 0.05), PAL.lawnLo, { at: [cx, Y + 0.005, cz], to: PAL.lawnHi });
}

function flowers(b, cx, cz, w, d, cols, rng, y, n) {
  for (let i = 0; i < n; i++) {
    b.add(G.ico(0.03 + rng() * 0.012, 0), cols[(rng() * cols.length) | 0], {
      at: [cx + (rng() - 0.5) * w, y + rng() * 0.012, cz + (rng() - 0.5) * d],
      mat: 'flat',
    });
  }
}

function flowerbed(b, cx, cz, w, d, cols, rng) {
  b.add(slab(w, d, Math.min(w, d) / 2, 0.075), '#4f7f3f', { at: [cx, Y, cz], to: '#6da552' });
  flowers(b, cx, cz, w - 0.08, d - 0.08, cols, rng, Y + 0.08, Math.round(w * d * 150));
}

function balustrade(b, x0, z0, x1, z1, y, c, h = 0.09) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const a = Math.atan2(-(z1 - z0), x1 - x0);
  const mx = (x0 + x1) / 2;
  const mz = (z0 + z1) / 2;
  b.add(G.box(len, 0.018, 0.034), c, { at: [mx, y + h, mz], rot: [0, a, 0] });
  b.add(G.box(len, 0.012, 0.03), c, { at: [mx, y + 0.006, mz], rot: [0, a, 0] });
  const n = Math.max(2, Math.round(len / 0.065));
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    b.add(G.box(0.02, h, 0.02, { base: true }), c, { at: [x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k] });
  }
}

// ---------- the Obelisco and the Plaza de la Republica ----------

function obelisco(b, x, z, rng) {
  const sc = [1, 1, 0.8];
  // the stepped oval plaza
  b.add(G.cyl(1.62, 1.66, 0.05, 44, { base: true }), PAL.stoneLo, { at: [x, Y, z], scale: sc, to: PAL.stone });
  b.add(G.cyl(1.16, 1.19, 0.05, 40, { base: true }), PAL.stone, { at: [x, Y + 0.05, z], scale: sc });
  b.add(G.cyl(0.7, 0.72, 0.06, 32, { base: true }), PAL.stoneHi, { at: [x, Y + 0.1, z], scale: sc });
  // curved beds of grass and flowers on the lowest step
  const beds = [[0.38, 0.86], [1.9, 0.86], [3.52, 0.86], [5.04, 0.86]];
  const fc = [['#e2453c', '#f2c12e'], ['#ffffff', '#f2c12e'], ['#e2453c', '#ffffff'], ['#f2c12e', '#e2453c']];
  beds.forEach(([a0, arc], bi) => {
    const g = G.torus(1.4, 0.13, 6, 14, arc);
    g.rotateZ(a0);
    g.rotateX(-PI / 2);
    g.scale(1, 0.42, 0.8);
    b.add(g, '#4b8a3e', { at: [x, Y + 0.05, z], to: '#79b65c' });
    for (let i = 0; i < 26; i++) {
      const a = a0 + 0.06 + rng() * (arc - 0.12);
      const r = 1.4 + (rng() - 0.5) * 0.14;
      b.add(G.ico(0.032, 0), fc[bi][(rng() * 2) | 0], { at: [x + Math.cos(a) * r, Y + 0.105 + rng() * 0.01, z - Math.sin(a) * r * 0.8], mat: 'flat' });
    }
  });
  // low iron railing on the top step
  const rail = G.torus(0.6, 0.008, 4, 28);
  rail.rotateX(-PI / 2);
  rail.scale(1, 1, 0.8);
  b.add(rail, PAL.iron, { at: [x, Y + 0.25, z], mat: 'metal' });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * PI * 2;
    b.add(G.cyl(0.008, 0.008, 0.1, 4, { base: true }), PAL.iron, { at: [x + Math.cos(a) * 0.6, Y + 0.16, z + Math.sin(a) * 0.48], mat: 'metal' });
  }
  // the obelisk
  const y0 = Y + 0.16;
  b.add(G.rbox(0.68, 0.07, 0.68, 0.02, { base: true }), PAL.stoneLo, { at: [x, y0, z], to: PAL.stoneHi });
  b.add(G.rbox(0.58, 0.07, 0.58, 0.02, { base: true }), PAL.stoneHi, { at: [x, y0 + 0.07, z] });
  const H = 4.24;
  const wb = 0.48;
  const wt = 0.27;
  b.add(taper(wb, H, wb, wt), '#ddd6c8', { at: [x, y0 + 0.14, z], to: '#fffdf7' });
  b.add(taper(wt, 0.36, wt, 0.004), '#fffdf7', { at: [x, y0 + 0.14 + H, z] });
  // faint stone courses
  for (let i = 1; i < 9; i++) {
    const k = i / 9;
    const ww = wb + (wt - wb) * k + 0.004;
    b.add(G.box(ww, 0.008, ww), '#cfc8ba', { at: [x, y0 + 0.14 + H * k, z] });
  }
  // the little window under the tip and the door at the foot, on every face
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2;
    const dx = Math.sin(a);
    const dz = Math.cos(a);
    const kw = 0.955;
    const rw = (wb + (wt - wb) * kw) / 2;
    b.add(G.box(0.055, 0.085, 0.012), '#56606a', { at: [x + dx * rw, y0 + 0.14 + H * kw, z + dz * rw], rot: [0, a, 0] });
    if (i % 2 === 0) b.add(G.box(0.1, 0.19, 0.014), '#6f675c', { at: [x + dx * (wb / 2 - 0.004), y0 + 0.14 + 0.1, z + dz * (wb / 2 - 0.004)], rot: [0, a, 0] });
  }
}

// The big topiary "BA" on its sloping bed in front of the obelisk.
function topiaryBA(b, x, z, rng) {
  // sloping stone bed, square to the camera
  b.add(slab(1.5, 0.74, 0.1, 0.04), PAL.stoneHi, { at: [x, Y, z - 0.02] });
  b.add(section([[0.3, 0], [-0.3, 0], [-0.3, 0.5], [-0.24, 0.5], [0.3, 0.05]], 1.34), '#d9d2c2', { at: [x, Y + 0.03, z], to: '#fbf7ee' });
  const slope = Math.atan2(0.45, 0.54);
  const tilt = -(PI / 2 - slope);
  const B = new THREE.Shape();
  B.moveTo(0, 0);
  B.lineTo(0.33, 0);
  B.absarc(0.33, 0.28, 0.28, -PI / 2, PI / 2, false);
  B.absarc(0.33, 0.78, 0.22, -PI / 2, PI / 2, false);
  B.lineTo(0, 1);
  B.closePath();
  const h1 = new THREE.Path();
  h1.moveTo(0.2, 0.17);
  h1.lineTo(0.33, 0.17);
  h1.absarc(0.33, 0.28, 0.11, -PI / 2, PI / 2, false);
  h1.lineTo(0.2, 0.39);
  h1.closePath();
  const h2 = new THREE.Path();
  h2.moveTo(0.2, 0.63);
  h2.lineTo(0.33, 0.63);
  h2.absarc(0.33, 0.715, 0.085, -PI / 2, PI / 2, false);
  h2.lineTo(0.2, 0.8);
  h2.closePath();
  B.holes.push(h1, h2);
  const A = new THREE.Shape();
  [[0, 0], [0.2, 0], [0.262, 0.22], [0.518, 0.22], [0.58, 0], [0.78, 0], [0.49, 1], [0.29, 1]].forEach(([px, py], i) => (i ? A.lineTo(px, py) : A.moveTo(px, py)));
  A.closePath();
  const h3 = new THREE.Path();
  h3.moveTo(0.312, 0.4);
  h3.lineTo(0.468, 0.4);
  h3.lineTo(0.39, 0.7);
  h3.closePath();
  A.holes.push(h3);
  const S = 0.5;
  const opts = { depth: 0.1, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 7 };
  const total = 0.61 + 0.14 + 0.78;
  [[B, 0], [A, 0.61 + 0.14]].forEach(([shape, off]) => {
    const g = new THREE.ExtrudeGeometry(shape, opts);
    g.translate(off - total / 2, 0.1, 0.03);
    g.scale(S, S, S);
    g.rotateX(tilt);
    b.add(g, '#2c7436', { at: [x, Y + 0.08, z + 0.3], to: '#64b455' });
  });
  // flowers along the foot of the bed
  flowers(b, x, z + 0.33, 1.3, 0.05, ['#e2453c', '#f2c12e', '#ffffff'], rng, Y + 0.05, 34);
}

// ---------- the Casa Rosada ----------

function casaRosada(b, cx, zf, rng) {
  const lo = PAL.pinkLo;
  const hi = PAL.pinkHi;
  const trim = PAL.pinkTrim;
  const dark = PAL.pinkDark;
  const y0 = Y + 0.06;
  const D = 1.5;
  const HB = 1.2;
  b.add(slab(4.56, D + 0.36, 0.04, 0.06), '#ecdcd4', { at: [cx, Y, zf - D / 2 + 0.08] });
  b.add(G.box(4.2, HB, D, { base: true }), lo, { at: [cx, y0, zf - D / 2], to: hi });
  // cornice slab and roof terrace
  b.add(G.box(4.3, 0.05, D + 0.1), trim, { at: [cx, y0 + HB - 0.005, zf - D / 2] });
  b.add(G.box(4.12, 0.03, D - 0.08), '#cfa69f', { at: [cx, y0 + HB + 0.03, zf - D / 2] });

  const rows = (n, s = 1) => [
    { y: 0.07, n, ow: 0.135 * s, oh: 0.33 },
    { y: 0.52, n, ow: 0.125 * s, oh: 0.31 },
    { y: 0.94, n, ow: 0.09 * s, oh: 0.17 },
  ];
  // the two wings: three storeys of arcaded loggias
  for (const s of [-1, 1]) {
    const wx = cx + s * 1.025;
    b.add(G.box(1.05, HB - 0.04, 0.012, { base: true }), dark, { at: [wx, y0 + 0.02, zf + 0.006], to: '#8a5866' });
    b.add(arcade(1.05, HB, 0.085, rows(5)), lo, { at: [wx, y0, zf + 0.054], to: hi });
    for (const yy of [0.455, 0.885]) b.add(G.box(1.07, 0.03, 0.03), trim, { at: [wx, y0 + yy, zf + 0.105] });
    // loggia balustrades between the first-floor arches
    b.add(G.box(1.05, 0.014, 0.014), trim, { at: [wx, y0 + 0.6, zf + 0.06] });
    balustrade(b, wx - 0.525, zf + 0.02, wx + 0.525, zf + 0.02, y0 + HB + 0.02, trim);
  }
  // side wall facing the obelisk
  const sl = D - 0.52;
  b.add(G.box(0.012, HB - 0.04, sl, { base: true }), dark, { at: [cx + 2.106, y0 + 0.02, zf - 0.52 - sl / 2] });
  b.add(arcade(sl, HB, 0.085, rows(5)), lo, { at: [cx + 2.154, y0, zf - 0.52 - sl / 2], rot: [0, PI / 2, 0], to: hi });
  for (const yy of [0.455, 0.885]) b.add(G.box(0.03, 0.03, sl), trim, { at: [cx + 2.205, y0 + yy, zf - 0.52 - sl / 2] });
  balustrade(b, cx + 2.12, zf - 0.5, cx + 2.12, zf - D + 0.03, y0 + HB + 0.02, trim);
  balustrade(b, cx - 2.12, zf - 0.5, cx - 2.12, zf - D + 0.03, y0 + HB + 0.02, trim);
  balustrade(b, cx - 2.12, zf - D + 0.03, cx + 2.12, zf - D + 0.03, y0 + HB + 0.02, trim);

  // corner pavilions with slate caps
  for (const s of [-1, 1]) {
    const px = cx + s * 1.85;
    const pw = 0.62;
    const ph = 1.36;
    const pz = zf + 0.13;
    b.add(G.box(pw, ph, 0.62, { base: true }), lo, { at: [px, y0, pz - 0.31], to: hi });
    b.add(G.box(pw - 0.06, ph - 0.06, 0.012, { base: true }), dark, { at: [px, y0 + 0.02, pz + 0.006] });
    b.add(arcade(pw, ph, 0.085, [
      { y: 0.07, n: 2, ow: 0.15, oh: 0.33, x0: -0.25, x1: 0.25 },
      { y: 0.52, n: 2, ow: 0.14, oh: 0.31, x0: -0.25, x1: 0.25 },
      { y: 0.96, n: 2, ow: 0.11, oh: 0.24, x0: -0.25, x1: 0.25 },
    ]), lo, { at: [px, y0, pz + 0.054], to: hi });
    for (const yy of [0.455, 0.885]) b.add(G.box(pw + 0.04, 0.03, 0.03), trim, { at: [px, y0 + yy, pz + 0.105] });
    // quoins at the corners
    for (const q of [-1, 1]) b.add(G.box(0.035, ph, 0.1), trim, { at: [px + q * (pw / 2 - 0.012), y0 + ph / 2, pz + 0.06] });
    if (s > 0) {
      b.add(G.box(0.012, ph - 0.06, 0.5, { base: true }), dark, { at: [px + pw / 2 + 0.006, y0 + 0.02, pz - 0.31] });
      b.add(arcade(0.62, ph, 0.085, [
        { y: 0.07, n: 2, ow: 0.15, oh: 0.33, x0: -0.25, x1: 0.25 },
        { y: 0.52, n: 2, ow: 0.14, oh: 0.31, x0: -0.25, x1: 0.25 },
        { y: 0.96, n: 2, ow: 0.11, oh: 0.24, x0: -0.25, x1: 0.25 },
      ]), lo, { at: [px + pw / 2 + 0.054, y0, pz - 0.31], rot: [0, PI / 2, 0], to: hi });
    }
    b.add(G.box(pw + 0.1, 0.05, 0.72), trim, { at: [px, y0 + ph + 0.02, pz - 0.31] });
    b.add(taper(pw + 0.02, 0.2, 0.64, 0.34, 0.36), '#7d6572', { at: [px, y0 + ph + 0.045, pz - 0.31], to: '#a58d98' });
    b.add(G.box(0.36, 0.025, 0.38), trim, { at: [px, y0 + ph + 0.255, pz - 0.31] });
    b.add(G.cyl(0.008, 0.012, 0.16, 5, { base: true }), '#d8b45a', { at: [px, y0 + ph + 0.26, pz - 0.31], mat: 'metal' });
  }

  // the central block with the great arch
  const cw = 1.0;
  const ch = 1.5;
  const cz = zf + 0.2;
  b.add(G.box(cw, ch, 0.8, { base: true }), lo, { at: [cx, y0, cz - 0.4], to: hi });
  b.add(G.box(cw - 0.06, ch - 0.1, 0.012, { base: true }), dark, { at: [cx, y0 + 0.02, cz + 0.006], to: '#8a5866' });
  b.add(arcade(cw, ch, 0.09, [
    { y: 0.04, n: 1, ow: 0.46, oh: 0.86, x0: -0.25, x1: 0.25 },
    { y: 0.07, n: 1, ow: 0.1, oh: 0.3, x0: -0.46, x1: -0.28 },
    { y: 0.07, n: 1, ow: 0.1, oh: 0.3, x0: 0.28, x1: 0.46 },
    { y: 0.52, n: 1, ow: 0.1, oh: 0.3, x0: -0.46, x1: -0.28 },
    { y: 0.52, n: 1, ow: 0.1, oh: 0.3, x0: 0.28, x1: 0.46 },
    { y: 1.02, n: 5, ow: 0.1, oh: 0.27, x0: -0.42, x1: 0.42 },
  ]), lo, { at: [cx, y0, cz + 0.056], to: hi });
  b.add(G.torus(0.25, 0.024, 6, 16, PI), trim, { at: [cx, y0 + 0.04 + 0.86 - 0.23, cz + 0.105] });
  b.add(G.box(0.07, 0.09, 0.05), trim, { at: [cx, y0 + 0.93, cz + 0.11] });
  for (const q of [-1, 1]) {
    b.add(G.box(0.04, ch, 0.11), trim, { at: [cx + q * (cw / 2 - 0.015), y0 + ch / 2, cz + 0.06] });
    b.add(G.box(0.035, 0.66, 0.03), trim, { at: [cx + q * 0.262, y0 + 0.33, cz + 0.11] });
  }
  b.add(G.box(cw + 0.04, 0.03, 0.03), trim, { at: [cx, y0 + 0.985, cz + 0.11] });
  // the gate inside the arch and the steps up to it
  b.add(G.box(0.4, 0.5, 0.02, { base: true }), '#4a2c38', { at: [cx, y0 + 0.02, cz + 0.02] });
  b.add(G.box(0.012, 0.5, 0.025, { base: true }), '#8a5866', { at: [cx, y0 + 0.02, cz + 0.03] });
  b.add(G.rbox(0.7, 0.03, 0.16, 0.012, { base: true }), '#f3e6df', { at: [cx, Y + 0.03, cz + 0.16] });
  b.add(G.rbox(0.84, 0.03, 0.3, 0.012, { base: true }), '#ecdcd4', { at: [cx, Y, cz + 0.2] });
  // crown: cornice, attic, pediment with a sculpture group
  b.add(G.box(cw + 0.1, 0.05, 0.9), trim, { at: [cx, y0 + ch + 0.02, cz - 0.4] });
  b.add(G.box(cw - 0.08, 0.03, 0.72), '#cfa69f', { at: [cx, y0 + ch + 0.05, cz - 0.4] });
  balustrade(b, cx - 0.5, cz - 0.02, cx + 0.5, cz - 0.02, y0 + ch + 0.045, trim, 0.08);
  b.add(G.box(0.5, 0.1, 0.14, { base: true }), hi, { at: [cx, y0 + ch + 0.045, cz - 0.1] });
  b.add(G.prism(0.58, 0.13, 0.14), trim, { at: [cx, y0 + ch + 0.145, cz - 0.1] });
  b.add(G.ico(0.045, 0), '#fbf0ea', { at: [cx, y0 + ch + 0.31, cz - 0.1], mat: 'flat' });
  for (const q of [-1, 1]) b.add(G.cone(0.03, 0.09, 5, { base: true }), '#fbf0ea', { at: [cx + q * 0.25, y0 + ch + 0.145, cz - 0.1], mat: 'flat' });

  // roof life: skylights, a palm patio, chimneys
  const ry = y0 + HB + 0.045;
  for (const s of [-1, 1]) {
    const sx = cx + s * 1.25;
    b.add(G.box(0.62, 0.05, 0.42, { base: true }), trim, { at: [sx, ry, zf - 0.8] });
    b.add(taper(0.56, 0.1, 0.36, 0.3, 0.06), '#9ec3d8', { at: [sx, ry + 0.05, zf - 0.8], mat: 'glass' });
    b.add(G.box(0.1, 0.12, 0.1, { base: true }), hi, { at: [cx + s * 0.75, ry, zf - 1.2] });
    b.add(G.box(0.13, 0.02, 0.13, { base: true }), trim, { at: [cx + s * 0.75, ry + 0.12, zf - 1.2] });
  }
  b.add(G.box(0.74, 0.012, 0.44, { base: true }), '#6f8f52', { at: [cx, ry, zf - 1.12] });
  b.add(G.box(0.8, 0.04, 0.03, { base: true }), trim, { at: [cx, ry, zf - 0.9] });
  b.add(G.box(0.8, 0.04, 0.03, { base: true }), trim, { at: [cx, ry, zf - 1.34] });
  for (const q of [-1, 1]) {
    b.add(G.box(0.03, 0.04, 0.44, { base: true }), trim, { at: [cx + q * 0.385, ry, zf - 1.12] });
    PROPS.tree(b, cx + q * 0.2, zf - 1.12, { kind: 'palm', scale: 0.26, y: ry, leaf: '#3f8442', leaf2: '#7cba5a' });
  }

  // Plaza de Mayo: lawns, flower beds and palms either side of the approach
  for (const s of [-1, 1]) {
    const lx = cx + s * 1.3;
    lawn(b, lx, zf + 0.82, 1.5, 0.62, 0.16);
    flowerbed(b, lx, zf + 0.82, 0.7, 0.2, ['#e2453c', '#ffffff', '#f2c12e'], rng);
    PROPS.tree(b, lx - s * 0.56, zf + 0.76, { kind: 'palm', scale: 0.62, y: Y + 0.05, leaf: '#3f8442', leaf2: '#86c05c' });
    PROPS.tree(b, lx + s * 0.6, zf + 0.9, { kind: 'palm', scale: 0.5, y: Y + 0.05, leaf: '#3f8442', leaf2: '#86c05c' });
  }
  // the iron fence across the front
  for (const s of [-1, 1]) {
    const x0 = cx + s * 0.5;
    const x1 = cx + s * 2.2;
    const fz = zf + 0.4;
    b.add(G.box(Math.abs(x1 - x0), 0.012, 0.012), PAL.iron, { at: [(x0 + x1) / 2, Y + 0.17, fz], mat: 'metal' });
    b.add(G.box(Math.abs(x1 - x0), 0.012, 0.012), PAL.iron, { at: [(x0 + x1) / 2, Y + 0.05, fz], mat: 'metal' });
    for (let i = 0; i <= 17; i++) {
      const px = x0 + ((x1 - x0) * i) / 17;
      const post = i % 4 === 0;
      b.add(G.box(post ? 0.03 : 0.012, post ? 0.24 : 0.2, post ? 0.03 : 0.012, { base: true }), post ? '#e9d9d2' : PAL.iron, { at: [px, Y, fz], mat: post ? 'matte' : 'metal' });
    }
  }
}

// ---------- Caminito ----------

function bocaWindow(b, x, y, z, o) {
  const w = o.w || 0.2;
  const h = o.h || 0.27;
  b.add(G.box(w, h, 0.03), o.frame, { at: [x, y + h / 2, z + 0.022] });
  b.add(G.box(w - 0.06, h - 0.06, 0.02), '#2a3f52', { at: [x, y + h / 2, z + 0.034], mat: 'glass' });
  b.add(G.box(0.012, h - 0.06, 0.012), o.frame, { at: [x, y + h / 2, z + 0.046] });
  b.add(G.box(w - 0.06, 0.012, 0.012), o.frame, { at: [x, y + h * 0.58, z + 0.046] });
  if (o.shut) {
    for (const s of [-1, 1]) {
      const lw = w / 2 - 0.005;
      b.add(G.box(lw, h, 0.014), o.shut, {
        at: [x + s * (w / 2 + (lw / 2) * Math.cos(0.55)), y + h / 2, z + 0.024 + (lw / 2) * Math.sin(0.55)],
        rot: [0, -s * 0.55, 0],
      });
    }
  }
}

function bocaBalcony(b, x, y, z, w, c) {
  const dp = 0.17;
  b.add(G.box(w, 0.025, dp), '#5b4b42', { at: [x, y, z + dp / 2] });
  b.add(G.box(w, 0.016, 0.016), c, { at: [x, y + 0.165, z + dp - 0.008] });
  b.add(G.box(w, 0.012, 0.012), c, { at: [x, y + 0.08, z + dp - 0.008] });
  for (const s of [-1, 1]) {
    b.add(G.box(0.016, 0.016, dp), c, { at: [x + s * (w / 2 - 0.008), y + 0.165, z + dp / 2] });
    b.add(G.box(0.012, 0.012, dp), c, { at: [x + s * (w / 2 - 0.008), y + 0.08, z + dp / 2] });
  }
  const n = Math.round(w / 0.055);
  for (let i = 0; i <= n; i++) b.add(G.box(0.012, 0.16, 0.012, { base: true }), c, { at: [x - w / 2 + 0.008 + ((w - 0.016) * i) / n, y + 0.01, z + dp - 0.008] });
  // wooden brackets
  for (const s of [-1, 1]) b.add(G.box(0.02, 0.07, 0.12), '#5b4b42', { at: [x + s * (w / 2 - 0.06), y - 0.04, z + 0.06], rot: [0.5, 0, 0] });
}

// One painted tin house. o: x (centre), z (front wall), w, d, floors, roof, slope.
// Each floor: { h, c, c2, frame, shut, win: [dx...], door: dx, doorC, balc: [dx, w] }.
function bocaHouse(b, o, rng) {
  const { x, z, w, d } = o;
  let y = Y;
  o.floors.forEach((fl, i) => {
    const h = fl.h;
    b.add(G.box(w - 0.03, h, d - 0.03, { base: true }), shade(fl.c, 0.72), { at: [x, y, z - d / 2], to: shade(fl.c, 0.95) });
    if (fl.c2) {
      const k = fl.split || 0.5;
      b.add(corr(w * k, h), shade(fl.c, 0.8), { at: [x - (w * (1 - k)) / 2, y, z], to: fl.c });
      b.add(corr(w * (1 - k), h), shade(fl.c2, 0.8), { at: [x + (w * k) / 2, y, z], to: fl.c2 });
    } else {
      b.add(corr(w, h), shade(fl.c, 0.8), { at: [x, y, z], to: fl.c });
    }
    if (o.side) {
      const sg = corr(d, h);
      b.add(sg, shade(fl.c, 0.7), { at: [x - w / 2, y, z - d / 2], rot: [0, -PI / 2, 0], to: shade(fl.c, 0.9) });
      if (i > 0 || o.floors.length === 1) bocaSideWindow(b, x - w / 2, y + h * 0.3, z - d / 2, fl.frame);
    }
    // corner boards and the skirting / floor board
    for (const s of [-1, 1]) b.add(G.box(0.035, h, 0.04), fl.frame, { at: [x + s * (w / 2 - 0.012), y + h / 2, z + 0.012] });
    b.add(G.box(w + 0.02, i === 0 ? 0.07 : 0.035, 0.035), i === 0 ? shade(fl.frame, 0.75) : fl.frame, { at: [x, y + (i === 0 ? 0.035 : 0.0), z + 0.024] });
    if (fl.door !== undefined) {
      b.add(G.box(0.24, 0.44, 0.03, { base: true }), fl.frame, { at: [x + fl.door, y, z + 0.024] });
      b.add(G.box(0.17, 0.39, 0.02, { base: true }), fl.doorC || fl.shut, { at: [x + fl.door, y, z + 0.04] });
      b.add(G.box(0.17, 0.09, 0.022, { base: true }), '#2a3f52', { at: [x + fl.door, y + 0.3, z + 0.042], mat: 'glass' });
      b.add(G.rbox(0.3, 0.035, 0.1, 0.01, { base: true }), '#cfc6b6', { at: [x + fl.door, Y, z + 0.07] });
    }
    for (const dx of fl.win || []) bocaWindow(b, x + dx, y + (fl.sill || h * 0.36), z, { frame: fl.frame, shut: fl.shut, h: Math.min(0.28, h * 0.4) });
    if (fl.balc) {
      const [bx, bw] = fl.balc;
      bocaBalcony(b, x + bx, y + 0.012, z, bw, fl.frame);
      b.add(G.box(0.22, 0.4, 0.03, { base: true }), fl.frame, { at: [x + bx, y + 0.03, z + 0.024] });
      b.add(G.box(0.16, 0.36, 0.02, { base: true }), '#2a3f52', { at: [x + bx, y + 0.03, z + 0.036], mat: 'glass' });
      b.add(G.box(0.012, 0.36, 0.012, { base: true }), fl.frame, { at: [x + bx, y + 0.03, z + 0.048] });
      for (const s of [-1, 1]) {
        b.add(G.box(0.1, 0.4, 0.014), fl.shut, { at: [x + bx + s * (0.11 + 0.05 * Math.cos(0.6)), y + 0.23, z + 0.024 + 0.05 * Math.sin(0.6)], rot: [0, -s * 0.6, 0] });
      }
      // geraniums on the rail
      for (let k = 0; k < 2; k++) {
        const px = x + bx + (k ? 1 : -1) * (bw / 2 - 0.09);
        b.add(G.cyl(0.03, 0.022, 0.045, 6, { base: true }), '#b5553a', { at: [px, y + 0.025, z + 0.12] });
        b.add(G.ico(0.045, 0), '#3f8a3f', { at: [px, y + 0.1, z + 0.12], mat: 'flat' });
        b.add(G.ico(0.022, 0), k ? '#f2c12e' : '#ef4f5f', { at: [px + 0.015, y + 0.135, z + 0.13], mat: 'flat' });
      }
    }
    y += h;
  });
  // the lean-to tin roof and the gable under it
  const top = o.floors[o.floors.length - 1];
  const s = o.slope || 0.24;
  const rise = d * Math.tan(s);
  b.add(section([[d / 2, 0], [-d / 2, 0], [-d / 2, rise]], w - 0.03), shade(top.c, 0.72), { at: [x, y, z - d / 2], to: shade(top.c, 0.9) });
  const ov = 0.12;
  const L = (d + ov * 2) / Math.cos(s);
  const rc = o.roof || '#97a3ab';
  b.add(corr(w + 0.14, L, 0.085, 0.018), shade(rc, 0.82), { at: [x, y + 0.018 - ov * Math.tan(s), z + ov], rot: [-(PI / 2 - s), 0, 0], to: shade(rc, 1.08) });
  // fascia board under the eave
  b.add(G.box(w + 0.1, 0.03, 0.02), top.frame, { at: [x, y - 0.005, z + 0.03] });
  if (o.pipe) {
    const px = x + o.pipe * w * 0.3;
    b.add(G.cyl(0.022, 0.022, 0.3, 6, { base: true }), '#6f777d', { at: [px, y + rise * 0.6, z - d * 0.6], mat: 'metal' });
    b.add(G.cone(0.045, 0.04, 6, { base: true }), '#6f777d', { at: [px, y + rise * 0.6 + 0.31, z - d * 0.6], mat: 'metal' });
  }
  return y + rise;
}

function bocaSideWindow(b, x, y, z, frame) {
  b.add(G.box(0.03, 0.24, 0.18), frame, { at: [x - 0.02, y + 0.12, z] });
  b.add(G.box(0.02, 0.19, 0.13), '#2a3f52', { at: [x - 0.032, y + 0.12, z], mat: 'glass' });
}

function caminito(b, rng) {
  const P = PAL;
  const houses = [
    {
      x: 9.5, z: -2.3, w: 1.02, d: 1.0, side: true, roof: '#a86a4c', slope: 0.26, pipe: 1,
      floors: [
        { h: 0.76, c: P.yellow, frame: P.blue, shut: P.red, door: -0.24, doorC: P.green, win: [0.22] },
        { h: 0.72, c: P.blue, frame: P.cream, shut: P.yellow, balc: [-0.02, 0.74] },
      ],
    },
    {
      x: 10.56, z: -2.46, w: 1.06, d: 1.0, roof: '#9aa6ae', slope: 0.2, pipe: -1,
      floors: [
        { h: 0.8, c: P.red, frame: P.cream, shut: P.green, door: 0.26, doorC: P.blue, win: [-0.22] },
        { h: 0.72, c: P.green, frame: P.cream, shut: P.red, win: [-0.26, 0.26] },
        { h: 0.56, c: P.yellow, frame: P.blue, shut: P.blue, win: [0], sill: 0.16 },
      ],
    },
    {
      x: 11.62, z: -2.26, w: 1.02, d: 1.0, roof: '#b25a4c', slope: 0.3,
      floors: [
        { h: 0.74, c: P.blue, c2: P.orange, split: 0.52, frame: P.cream, shut: P.yellow, door: -0.25, doorC: P.red, win: [0.24] },
        { h: 0.7, c: P.orange, frame: P.blue, shut: P.green, balc: [0.02, 0.72] },
      ],
    },
    {
      x: 12.68, z: -2.42, w: 1.06, d: 1.0, roof: '#8f9da6', slope: 0.22, pipe: 1,
      floors: [
        { h: 0.82, c: P.green, frame: P.yellow, shut: P.red, door: 0.27, doorC: P.yellow, win: [-0.22] },
        { h: 0.76, c: P.yellow, c2: P.rose, split: 0.5, frame: P.cream, shut: P.blue, win: [-0.26, 0.26] },
      ],
    },
    {
      x: 13.72, z: -2.28, w: 0.98, d: 1.0, roof: '#a86a4c', slope: 0.26,
      floors: [
        { h: 0.76, c: P.rose, frame: P.cream, shut: P.teal, door: -0.2, doorC: P.blue, win: [0.22] },
        { h: 0.7, c: P.teal, frame: P.yellow, shut: P.red, balc: [0, 0.7] },
      ],
    },
    // desktop only, beyond the phone frame
    {
      x: 14.78, z: -2.44, w: 1.06, d: 1.0, roof: '#9aa6ae', slope: 0.22, pipe: -1,
      floors: [
        { h: 0.8, c: P.blue, frame: P.yellow, shut: P.red, door: 0.26, doorC: P.red, win: [-0.22] },
        { h: 0.74, c: P.red, frame: P.cream, shut: P.green, win: [-0.26, 0.26] },
        { h: 0.54, c: P.green, frame: P.cream, shut: P.yellow, win: [0], sill: 0.16 },
      ],
    },
    // back row, peeping over the roofs
    {
      x: 10.0, z: -3.62, w: 1.36, d: 0.9, roof: '#8f9da6', slope: 0.2, side: true,
      floors: [
        { h: 0.8, c: P.teal, frame: P.cream, shut: P.red },
        { h: 0.8, c: P.rose, frame: P.cream, shut: P.blue, win: [-0.34, 0.34] },
        { h: 0.72, c: P.yellow, frame: P.blue, shut: P.green, win: [-0.34, 0, 0.34] },
      ],
    },
    {
      x: 11.42, z: -3.7, w: 1.42, d: 0.9, roof: '#a86a4c', slope: 0.24, pipe: 1,
      floors: [
        { h: 0.8, c: P.orange, frame: P.cream, shut: P.red },
        { h: 0.76, c: P.red, frame: P.cream, shut: P.yellow, win: [-0.36, 0.36] },
        { h: 0.7, c: P.blue, c2: P.green, frame: P.cream, shut: P.yellow, win: [-0.36, 0, 0.36] },
      ],
    },
    {
      x: 12.9, z: -3.6, w: 1.5, d: 0.9, roof: '#9aa6ae', slope: 0.2, pipe: -1,
      floors: [
        { h: 0.8, c: P.green, frame: P.cream, shut: P.red },
        { h: 0.8, c: P.yellow, frame: P.blue, shut: P.red, win: [-0.4, 0.4] },
        { h: 0.72, c: P.red, frame: P.cream, shut: P.teal, win: [-0.4, 0, 0.4] },
        { h: 0.5, c: P.teal, frame: P.yellow, shut: P.yellow, win: [-0.3, 0.3], sill: 0.14 },
      ],
    },
    {
      x: 14.4, z: -3.72, w: 1.4, d: 0.9, roof: '#b25a4c', slope: 0.22,
      floors: [
        { h: 0.8, c: P.yellow, frame: P.cream, shut: P.red },
        { h: 0.8, c: P.blue, frame: P.yellow, shut: P.red, win: [-0.36, 0.36] },
        { h: 0.7, c: P.orange, frame: P.cream, shut: P.green, win: [-0.36, 0, 0.36] },
      ],
    },
  ];
  const foot = [];
  for (const h of houses) {
    bocaHouse(b, h, rng);
    foot.push([h.x - h.w / 2, h.x + h.w / 2, h.z - h.d, h.z]);
  }

  // the lane in front: lamp posts, bunting, cafe tables, planters
  const bunt = (x0, y0, z0, x1, y1, z1, sag, n) => {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const k = i / 8;
      pts.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * PI) * sag, z0 + (z1 - z0) * k]);
    }
    b.add(G.tube(pts, 0.005, 16, 4), '#4a4038');
    const cols = [P.yellow, P.red, P.blue, P.green, P.cream, P.orange];
    const tri = G.extrude([[-0.035, 0], [0.035, 0], [0, -0.085]], 0.006);
    const a = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 1; i < n; i++) {
      const k = i / n;
      b.add(tri, cols[i % cols.length], {
        at: [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * PI) * sag - 0.004, z0 + (z1 - z0) * k],
        rot: [0, a, 0],
      });
    }
  };
  bunt(9.2, 1.45, -2.22, 11.0, 1.2, -1.32, 0.18, 14);
  bunt(11.0, 1.2, -1.32, 12.9, 1.5, -2.3, 0.2, 14);
  bunt(12.9, 1.5, -2.3, 14.3, 1.25, -1.3, 0.16, 11);
  // parasol tables
  const table = (x, z, c1, c2) => {
    b.add(G.cyl(0.012, 0.012, 0.42, 5, { base: true }), '#e9e4d8', { at: [x, Y, z], mat: 'metal' });
    b.add(G.cyl(0.1, 0.1, 0.014, 12, { base: true }), '#f3ede0', { at: [x, Y + 0.15, z] });
    const seg = 8;
    for (let i = 0; i < seg; i++) {
      const g = new THREE.ConeGeometry(0.21, 0.1, 1, 1, true, (i / seg) * PI * 2, (PI * 2) / seg + 0.01);
      g.translate(0, 0.05, 0);
      const nn = g.toNonIndexed();
      nn.computeVertexNormals();
      b.add(nn, i % 2 ? c1 : c2, { at: [x, Y + 0.36, z] });
    }
    b.add(G.cone(0.21, 0.1, 8, { base: true }), shade(c1, 0.75), { at: [x, Y + 0.355, z], scale: [0.98, 0.9, 0.98] });
    for (const s of [-1, 1]) {
      b.add(G.box(0.07, 0.012, 0.07), '#2f3b46', { at: [x + s * 0.17, Y + 0.1, z + 0.02] });
      b.add(G.box(0.012, 0.1, 0.012, { base: true }), '#2f3b46', { at: [x + s * 0.17, Y, z + 0.02] });
      b.add(G.box(0.07, 0.09, 0.012), '#2f3b46', { at: [x + s * 0.205, Y + 0.15, z + 0.02], rot: [0, PI / 2, 0] });
    }
  };
  table(9.75, -1.45, P.red, P.cream);
  table(12.55, -1.5, P.blue, P.yellow);
  table(13.75, -1.38, P.green, P.cream);
  // planter tubs with geraniums along the house fronts
  for (const [px, pz] of [[9.12, -2.14], [10.1, -2.16], [11.2, -2.1], [12.12, -2.12], [13.24, -2.14], [14.22, -2.14]]) {
    b.add(G.cyl(0.07, 0.055, 0.1, 8, { base: true }), '#b5553a', { at: [px, Y, pz] });
    b.add(G.ico(0.09, 0), '#3f8a3f', { at: [px, Y + 0.16, pz], mat: 'flat', to: '#6fb054' });
    b.add(G.ico(0.035, 0), '#ef4f5f', { at: [px + 0.04, Y + 0.22, pz + 0.03], mat: 'flat' });
    b.add(G.ico(0.03, 0), '#ef4f5f', { at: [px - 0.04, Y + 0.2, pz + 0.04], mat: 'flat' });
  }
  return foot;
}

// Two tango dancers for the cobbles of Caminito.
function tangoCouple() {
  const b = new Bake();
  const skin = '#e8b998';
  // him: dark suit and a fedora
  b.add(G.cyl(0.028, 0.024, 0.15, 6, { base: true }), '#20242c', { at: [-0.05, 0, 0] });
  b.add(G.cyl(0.036, 0.03, 0.13, 6, { base: true }), '#262b35', { at: [-0.05, 0.15, 0] });
  b.add(G.sphere(0.03, 8, 6), skin, { at: [-0.05, 0.31, 0] });
  b.add(G.cyl(0.05, 0.05, 0.008, 10, { base: true }), '#15181d', { at: [-0.05, 0.33, 0] });
  b.add(G.cyl(0.027, 0.03, 0.03, 8, { base: true }), '#15181d', { at: [-0.05, 0.335, 0] });
  // her: red dress, one leg back
  b.add(G.cone(0.06, 0.17, 8, { base: true }), '#d42f3c', { at: [0.05, 0.02, 0], to: '#f0505a' });
  b.add(G.cyl(0.026, 0.024, 0.1, 6, { base: true }), '#d42f3c', { at: [0.05, 0.17, 0] });
  b.add(G.sphere(0.028, 8, 6), skin, { at: [0.05, 0.295, 0] });
  b.add(G.sphere(0.022, 6, 5), '#3a2218', { at: [0.068, 0.315, -0.012] });
  b.add(G.cyl(0.008, 0.008, 0.14, 4, { base: true }), skin, { at: [0.06, 0.03, 0], rot: [0, 0, -1.0] });
  // arms joined
  b.add(G.cyl(0.007, 0.007, 0.13, 4), '#262b35', { at: [0, 0.26, 0.03], rot: [0, 0, PI / 2] });
  b.add(G.cyl(0.007, 0.007, 0.12, 4), skin, { at: [0, 0.23, -0.03], rot: [0, 0, PI / 2 - 0.3] });
  return b.build();
}

// ---------- Belle Epoque apartment blocks ----------

function cupola(b, x, y, z, r, wall, trim) {
  b.add(G.cyl(r * 1.1, r * 1.1, 0.045, 14, { base: true }), trim, { at: [x, y, z] });
  b.add(G.cyl(r * 0.94, r * 0.94, 0.2, 14, { base: true }), wall, { at: [x, y + 0.045, z] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + 0.39;
    b.add(G.box(0.06, 0.12, 0.02), '#4a5a70', { at: [x + Math.sin(a) * r * 0.94, y + 0.145, z + Math.cos(a) * r * 0.94], rot: [0, a, 0], mat: 'glass' });
  }
  b.add(G.cyl(r * 1.04, r * 1.04, 0.035, 14, { base: true }), trim, { at: [x, y + 0.245, z] });
  const prof = [[0.98, 0], [0.99, 0.22], [0.9, 0.62], [0.68, 1.02], [0.42, 1.3], [0.24, 1.44], [0.2, 1.5]].map(([pr, py]) => [pr * r, py * r]);
  b.add(G.lathe(prof, 14), PAL.slateLo, { at: [x, y + 0.28, z], to: PAL.slateHi });
  const ty = y + 0.28 + 1.5 * r;
  b.add(G.cyl(r * 0.2, r * 0.22, 0.1, 8, { base: true }), trim, { at: [x, ty, z] });
  b.add(G.cone(r * 0.3, 0.12, 8, { base: true }), PAL.slateLo, { at: [x, ty + 0.1, z] });
  b.add(G.cyl(0.006, 0.008, 0.14, 4, { base: true }), '#d8b45a', { at: [x, ty + 0.2, z], mat: 'metal' });
  b.add(G.sphere(0.022, 6, 5), '#e2c15a', { at: [x, ty + 0.34, z], mat: 'metal' });
}

function dormer(b, x, y, z, wall) {
  b.add(G.box(0.15, 0.17, 0.16, { base: true }), wall, { at: [x, y, z] });
  b.add(G.box(0.085, 0.11, 0.012), '#4a5a70', { at: [x, y + 0.085, z + 0.082], mat: 'glass' });
  b.add(G.prism(0.2, 0.07, 0.19), PAL.slateLo, { at: [x, y + 0.17, z] });
}

// o: x, z (centre), w, d, floors, tint, cupola: -1 | 1 | 0, roof: 'mansard' | 'flat'
function belle(b, f, o) {
  const { x, z, w, d } = o;
  const tint = col(o.tint || '#efe4cc');
  const wallC = o.tint || '#efe4cc';
  const trim = PAL.trim;
  const gh = 0.44;
  const fh = 0.37;
  const n = o.floors;
  const total = gh + n * fh;
  let y = Y;
  b.add(G.box(w + 0.07, 0.06, d + 0.07, { base: true }), '#b9b1a2', { at: [x, y, z] });
  y += 0.06;
  const k = (yy) => 0.8 + 0.2 * Math.min(1, (yy - Y - 0.06) / total);
  f.box(x, y, z, w, d, gh, 0, tint, { k0: k(y), k1: k(y + gh) });
  y += gh;
  b.add(G.box(w + 0.07, 0.035, d + 0.07), trim, { at: [x, y, z] });
  for (let i = 0; i < n; i++) {
    const band = i === n - 1 ? 3 : i % 2 === 0 ? 1 : 2;
    f.box(x, y, z, w, d, fh, band, tint, { k0: k(y), k1: k(y + fh) });
    y += fh;
  }
  // cornice
  b.add(G.box(w + 0.14, 0.05, d + 0.14, { base: true }), trim, { at: [x, y - 0.01, z] });
  y += 0.04;
  if (o.roof === 'flat') {
    b.add(G.box(w, 0.03, d, { base: true }), '#b7b0a2', { at: [x, y, z] });
    balustrade(b, x - w / 2, z + d / 2, x + w / 2, z + d / 2, y, trim, 0.1);
    balustrade(b, x - w / 2, z + d / 2, x - w / 2, z - d / 2, y, trim, 0.1);
    balustrade(b, x + w / 2, z + d / 2, x + w / 2, z - d / 2, y, trim, 0.1);
    b.add(G.box(0.5, 0.22, 0.4, { base: true }), wallC, { at: [x + w * 0.2, y + 0.03, z - d * 0.1] });
    b.add(G.box(0.56, 0.03, 0.46, { base: true }), trim, { at: [x + w * 0.2, y + 0.25, z - d * 0.1] });
    b.add(G.cyl(0.11, 0.11, 0.16, 10, { base: true }), '#8a8f96', { at: [x - w * 0.25, y + 0.03, z - d * 0.15] });
    b.add(G.cone(0.12, 0.06, 10, { base: true }), '#73787f', { at: [x - w * 0.25, y + 0.19, z - d * 0.15] });
  } else {
    const mh = 0.32;
    b.add(taper(w + 0.04, mh, d + 0.04, w - 0.26, d - 0.26), PAL.slateLo, { at: [x, y, z], to: PAL.slateHi });
    b.add(G.box(w - 0.22, 0.03, d - 0.22, { base: true }), '#98a4b0', { at: [x, y + mh, z] });
    b.add(G.box(w - 0.5, 0.02, d - 0.5, { base: true }), '#6e7b8a', { at: [x, y + mh + 0.03, z] });
    const nd = Math.max(2, Math.round((w - 0.6) / 0.42));
    for (let i = 0; i < nd; i++) {
      const dx = -((nd - 1) * 0.42) / 2 + i * 0.42;
      if (o.cupola && Math.abs(x + dx - (x + o.cupola * w / 2)) < 0.42) continue;
      dormer(b, x + dx, y + 0.03, z + d / 2 - 0.1, wallC);
    }
    // chimney stacks
    for (const [dx, dz] of [[-0.3, -0.2], [0.34, 0.05]]) {
      const cxp = x + dx * w;
      b.add(G.box(0.2, 0.2, 0.12, { base: true }), '#c08a6a', { at: [cxp, y + mh, z + dz * d], to: '#d8a888' });
      b.add(G.box(0.24, 0.025, 0.16, { base: true }), trim, { at: [cxp, y + mh + 0.2, z + dz * d] });
      for (const q of [-0.06, 0.06]) b.add(G.cyl(0.022, 0.026, 0.07, 6, { base: true }), '#a55f44', { at: [cxp + q, y + mh + 0.225, z + dz * d] });
    }
    if (o.pediment) {
      b.add(G.box(0.7, 0.2, 0.1, { base: true }), wallC, { at: [x, y, z + d / 2 + 0.02] });
      b.add(G.prism(0.84, 0.16, 0.14), trim, { at: [x, y + 0.2, z + d / 2 + 0.02] });
      b.add(G.cyl(0.07, 0.07, 0.012, 12), '#4a5a70', { at: [x, y + 0.11, z + d / 2 + 0.075], rot: [PI / 2, 0, 0], mat: 'glass' });
    }
  }
  if (o.cupola) {
    const cxp = x + (o.cupola * w) / 2 - o.cupola * 0.06;
    const czp = z + d / 2 - 0.06;
    const r = o.cr || 0.3;
    // round corner tower running the full height
    b.add(G.cyl(r, r, total, 14, { base: true }), shade(wallC, 0.84), { at: [cxp, Y + 0.06, czp], to: wallC });
    b.add(G.cyl(r + 0.03, r + 0.03, 0.035, 14), trim, { at: [cxp, Y + 0.06 + gh, czp] });
    for (let i = 0; i <= n; i++) {
      const wy = Y + 0.06 + gh + (i - 1) * fh + (i === 0 ? fh - gh + 0.08 : 0.09);
      for (const a of [-0.75, 0, 0.75]) {
        const aa = a + o.cupola * -0.5;
        b.add(G.box(0.085, i === 0 ? 0.26 : 0.2, 0.02, { base: true }), '#4a5a70', { at: [cxp + Math.sin(aa) * r, wy, czp + Math.cos(aa) * r], rot: [0, aa, 0], mat: 'glass' });
        b.add(G.box(0.12, 0.02, 0.03), trim, { at: [cxp + Math.sin(aa) * r, wy - 0.012, czp + Math.cos(aa) * r], rot: [0, aa, 0] });
      }
    }
    cupola(b, cxp, y - 0.03, czp, r, wallC, trim);
  }
  return [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
}

// The tall mid-century ministry block with the line portrait on its end wall.
function evitaTower(b, f, x, z) {
  const tint = col('#e6e2d6');
  const w = 1.56;
  const d = 1.1;
  let y = Y;
  b.add(G.box(w + 0.56, 0.05, d + 0.36, { base: true }), '#b9b3a6', { at: [x, y, z] });
  y += 0.05;
  f.box(x, y, z, w + 0.44, d + 0.24, 0.36, 5, tint, { bay: 0.33, k0: 0.85, k1: 0.9 });
  b.add(G.box(w + 0.5, 0.045, d + 0.3, { base: true }), '#f1ede3', { at: [x, y + 0.36, z] });
  y += 0.405;
  const fl = 0.3;
  const n = 10;
  for (let i = 0; i < n; i++) {
    f.box(x, y + i * fl, z, w, d, fl, 4, tint, { bay: 0.26, front: i >= 3 ? 6 : 4, k0: 0.86 + 0.14 * (i / n), k1: 0.86 + 0.14 * ((i + 1) / n) });
  }
  // concrete piers at the corners
  for (const s of [-1, 1]) b.add(G.box(0.07, n * fl, 0.07, { base: true }), '#d3cec1', { at: [x + s * (w / 2 - 0.02), y, z + d / 2 - 0.02], to: '#f3efe6' });
  const top = y + n * fl;
  b.add(G.box(w + 0.08, 0.06, d + 0.08, { base: true }), '#f1ede3', { at: [x, top, z] });
  b.add(G.box(w - 0.4, 0.2, d - 0.36, { base: true }), '#cfcabd', { at: [x, top + 0.06, z], to: '#e6e2d6' });
  b.add(G.box(w - 0.3, 0.03, d - 0.26, { base: true }), '#f1ede3', { at: [x, top + 0.26, z] });
  b.add(G.cyl(0.012, 0.02, 0.7, 5, { base: true }), '#8b9197', { at: [x + 0.2, top + 0.29, z], mat: 'metal' });
  b.add(G.sphere(0.03, 6, 5), '#ff5a4a', { at: [x + 0.2, top + 1.0, z], mat: 'glow' });
  b.add(G.box(0.3, 0.12, 0.2, { base: true }), '#b9b3a6', { at: [x - 0.3, top + 0.29, z] });
  // the portrait
  const ph = 1.62;
  const pw = 1.24;
  const tex = canvasTex(256, 336, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    c.strokeStyle = '#2e2a28';
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = 7;
    // hair: swept back from the brow into a low chignon
    c.beginPath();
    c.moveTo(86, 98);
    c.bezierCurveTo(92, 40, 186, 26, 204, 104);
    c.stroke();
    c.beginPath();
    c.arc(206, 150, 34, -PI * 0.62, PI * 0.78);
    c.stroke();
    c.beginPath();
    c.moveTo(86, 98);
    c.bezierCurveTo(128, 92, 162, 112, 176, 150);
    c.stroke();
    c.beginPath();
    c.moveTo(110, 66);
    c.bezierCurveTo(150, 60, 180, 84, 192, 118);
    c.stroke();
    // profile: brow, nose, lips, chin
    c.beginPath();
    c.moveTo(86, 98);
    c.lineTo(80, 126);
    c.quadraticCurveTo(70, 150, 60, 162);
    c.lineTo(78, 168);
    c.lineTo(72, 182);
    c.lineTo(82, 189);
    c.lineTo(75, 200);
    c.quadraticCurveTo(74, 226, 104, 236);
    c.quadraticCurveTo(136, 232, 152, 204);
    c.stroke();
    // eye, brow, smile
    c.lineWidth = 5.5;
    c.beginPath();
    c.moveTo(92, 120);
    c.quadraticCurveTo(108, 112, 124, 120);
    c.stroke();
    c.beginPath();
    c.moveTo(96, 136);
    c.quadraticCurveTo(108, 128, 120, 137);
    c.stroke();
    c.beginPath();
    c.moveTo(82, 189);
    c.quadraticCurveTo(96, 194, 106, 186);
    c.stroke();
    // ear, neck, shoulders
    c.lineWidth = 7;
    c.beginPath();
    c.arc(160, 160, 13, -PI * 0.4, PI * 0.7);
    c.stroke();
    c.beginPath();
    c.moveTo(114, 238);
    c.quadraticCurveTo(118, 266, 110, 284);
    c.quadraticCurveTo(70, 292, 30, 322);
    c.stroke();
    c.beginPath();
    c.moveTo(178, 190);
    c.quadraticCurveTo(176, 250, 190, 278);
    c.quadraticCurveTo(226, 290, 244, 322);
    c.stroke();
    c.beginPath();
    c.moveTo(110, 284);
    c.quadraticCurveTo(140, 310, 190, 278);
    c.stroke();
  });
  const portrait = new THREE.Mesh(
    new THREE.PlaneGeometry(pw, ph),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.35, roughness: 0.6, metalness: 0.2 }),
  );
  portrait.position.set(x, y + 3 * fl + (7 * fl) / 2, z + d / 2 + 0.012);
  return { portrait, foot: [x - w / 2 - 0.22, x + w / 2 + 0.22, z - d / 2, z + d / 2 + 0.12] };
}

// ---------- ground painting for the landmark zone ----------

const GX0 = -10;
const GX1 = 22;
const GZ0 = -7.5;
const GZ1 = 0;
const GU = 64;

function groundTex(data) {
  return canvasTex((GX1 - GX0) * GU, (GZ1 - GZ0) * GU, (c, w, h) => {
    const X = (x) => (x - GX0) * GU;
    const Z = (z) => (z - GZ0) * GU;
    const rng = mulberry(1107);
    c.fillStyle = '#ddd5c4';
    c.fillRect(0, 0, w, h);
    // stone flags, half a cell wide, laid in running bond
    const s = GU / 2;
    for (let j = 0; j < h / s; j++) {
      for (let i = -1; i < w / s; i++) {
        const v = (rng() - 0.5) * 0.1;
        c.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(70,50,20,${-v})`;
        c.fillRect(i * s + (j % 2 ? s / 2 : 0), j * s, s, s);
      }
    }
    c.strokeStyle = 'rgba(120,104,84,0.2)';
    c.lineWidth = 1;
    for (let j = 0; j <= h / s; j++) {
      c.beginPath();
      c.moveTo(0, j * s);
      c.lineTo(w, j * s);
      c.stroke();
      for (let i = -1; i < w / s; i++) {
        const x = i * s + (j % 2 ? s / 2 : 0);
        c.beginPath();
        c.moveTo(x, j * s);
        c.lineTo(x, (j + 1) * s);
        c.stroke();
      }
    }

    // the avenue running away behind the obelisk
    const road = (x0, x1, z0, z1) => {
      c.fillStyle = '#e9e3d6';
      c.fillRect(X(x0) - 5, Z(z0), X(x1) - X(x0) + 10, Z(z1) - Z(z0) + 5);
      c.fillStyle = '#4b4e55';
      c.fillRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));
      for (let i = 0; i < 900; i++) {
        c.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.1)';
        c.fillRect(X(x0) + rng() * (X(x1) - X(x0)), Z(z0) + rng() * (Z(z1) - Z(z0)), 2, 2);
      }
    };
    road(5.55, 7.45, -7.5, -4.3);
    c.fillStyle = '#e8c94f';
    c.fillRect(X(6.5) - 3, Z(-7.5), 2, Z(-4.75) - Z(-7.5));
    c.fillRect(X(6.5) + 1, Z(-7.5), 2, Z(-4.75) - Z(-7.5));
    c.fillStyle = '#f2f0e8';
    for (const lx of [6.03, 6.97]) for (let z = -7.4; z < -4.9; z += 0.5) c.fillRect(X(lx) - 1, Z(z), 2.5, 0.26 * GU);
    for (let x = 5.68; x < 7.4; x += 0.2) c.fillRect(X(x), Z(-4.7), 0.1 * GU, 0.3 * GU);

    // Plaza de la Republica: rings of pale and terracotta paving
    const ring = (rx, color, lw) => {
      c.strokeStyle = color;
      c.lineWidth = lw;
      c.beginPath();
      c.ellipse(X(data.ob[0]), Z(data.ob[1]), rx * GU, rx * 0.8 * GU, 0, 0, PI * 2);
      c.stroke();
    };
    c.fillStyle = '#e7dfce';
    c.beginPath();
    c.ellipse(X(data.ob[0]), Z(data.ob[1]), 2.08 * GU, 2.08 * 0.8 * GU, 0, 0, PI * 2);
    c.fill();
    ring(2.08, 'rgba(176,128,104,0.75)', 5);
    ring(1.86, 'rgba(176,128,104,0.4)', 2.5);
    c.strokeStyle = 'rgba(150,120,95,0.28)';
    c.lineWidth = 1.5;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * PI * 2;
      c.beginPath();
      c.moveTo(X(data.ob[0]) + Math.cos(a) * 1.66 * GU, Z(data.ob[1]) + Math.sin(a) * 1.66 * 0.8 * GU);
      c.lineTo(X(data.ob[0]) + Math.cos(a) * 2.06 * GU, Z(data.ob[1]) + Math.sin(a) * 2.06 * 0.8 * GU);
      c.stroke();
    }

    // Plaza de Mayo: rose and cream chequer in front of the palace
    {
      const [x0, x1, z0, z1] = data.mayo;
      const t = GU / 4;
      c.save();
      c.beginPath();
      c.rect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));
      c.clip();
      c.fillStyle = '#e6cfc0';
      c.fillRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));
      for (let j = 0; j < (Z(z1) - Z(z0)) / t; j++) {
        for (let i = 0; i < (X(x1) - X(x0)) / t; i++) {
          if ((i + j) % 2) continue;
          c.fillStyle = `rgba(196,128,112,${0.34 + rng() * 0.12})`;
          c.fillRect(X(x0) + i * t, Z(z0) + j * t, t, t);
        }
      }
      c.restore();
      c.strokeStyle = 'rgba(160,110,96,0.7)';
      c.lineWidth = 3;
      c.strokeRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));
    }

    // Caminito: cobbles
    {
      const [x0, x1, z0, z1] = data.boca;
      c.save();
      c.beginPath();
      c.roundRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0), 14);
      c.clip();
      c.fillStyle = '#8f867a';
      c.fillRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));
      for (let j = 0; j < (Z(z1) - Z(z0)) / 7; j++) {
        for (let i = -1; i < (X(x1) - X(x0)) / 10; i++) {
          const v = 0.62 + rng() * 0.38;
          c.fillStyle = `rgba(${(186 * v) | 0},${(176 * v) | 0},${(160 * v) | 0},1)`;
          c.beginPath();
          c.roundRect(X(x0) + i * 10 + (j % 2 ? 5 : 0) + 0.8, Z(z0) + j * 7 + 0.8, 8.4, 5.4, 2);
          c.fill();
        }
      }
      c.restore();
      c.strokeStyle = '#efe8d8';
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0), 14);
      c.stroke();
    }

    // soft contact shadows around every building
    c.save();
    c.shadowColor = 'rgba(52,38,26,0.55)';
    c.shadowBlur = 16;
    c.fillStyle = 'rgba(70,56,44,0.55)';
    for (const [x0, x1, z0, z1] of data.foot) c.fillRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));
    c.restore();

    // tree pits, then the fallen jacaranda blossom
    for (const [tx, tz, r, purple] of data.trees) {
      c.fillStyle = 'rgba(86,66,48,0.55)';
      c.beginPath();
      c.arc(X(tx), Z(tz), 7, 0, PI * 2);
      c.fill();
      if (!purple) continue;
      const cols = ['#9a79d9', '#b79df0', '#8660cc', '#c7b3f4', '#a98de9'];
      for (let i = 0; i < 150 * r * r; i++) {
        const a = rng() * PI * 2;
        const d = r * 1.25 * Math.pow(rng(), 0.75) * GU;
        c.fillStyle = cols[(rng() * cols.length) | 0];
        c.globalAlpha = 0.6 + rng() * 0.4;
        c.beginPath();
        c.ellipse(X(tx) + Math.cos(a) * d, Z(tz) + Math.sin(a) * d * 0.9, 1.3 + rng() * 1.2, 0.9 + rng() * 0.6, rng() * 3, 0, PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  });
}

// ---------- backdrop helpers ----------

function cloud(c, cx, cy, s, rng) {
  const puffs = [];
  const n = 6 + ((rng() * 4) | 0);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const r = s * (0.3 + 0.55 * Math.sin(t * PI) * (0.75 + rng() * 0.4));
    puffs.push([cx + (t - 0.5) * s * 2.6, cy - r * 0.6, r]);
  }
  c.save();
  c.beginPath();
  c.rect(cx - s * 3, cy - s * 3, s * 6, s * 3);
  c.clip();
  c.shadowColor = 'rgba(255,255,255,0.9)';
  c.shadowBlur = s * 0.25;
  c.fillStyle = '#dfeaf6';
  for (const [x, y, r] of puffs) {
    c.beginPath();
    c.arc(x, y + r * 0.08, r, 0, PI * 2);
    c.fill();
  }
  c.shadowBlur = 0;
  c.fillStyle = '#ffffff';
  for (const [x, y, r] of puffs) {
    c.beginPath();
    c.arc(x - r * 0.1, y - r * 0.14, r * 0.86, 0, PI * 2);
    c.fill();
  }
  c.restore();
  // soften the flat base
  const g = c.createLinearGradient(0, cy - s * 0.2, 0, cy + s * 0.14);
  g.addColorStop(0, 'rgba(206,224,242,0)');
  g.addColorStop(0.6, 'rgba(206,224,242,0.75)');
  g.addColorStop(1, 'rgba(206,224,242,0)');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(cx, cy, s * 1.6, s * 0.16, 0, 0, PI * 2);
  c.fill();
}

// ---------- the city ----------

export default {
  env: {
    skyTop: '#3d96e4',
    skyBottom: '#c2e1f7',
    sun: { color: '#fff1d6', intensity: 3.2, dir: [-0.6, 1, 0.58] },
    hemi: { sky: '#d6e8ff', ground: '#b3a38c', intensity: 1.05 },
    fog: { color: '#cde5f6', amount: 0.3 },
    exposure: 1.0,
    night: 0,
    wet: 0,
    rain: 0,
    ground: '#ddd5c4',
  },

  backdrop(c, o) {
    const { sx, sy, unit: u } = o;
    const rng = mulberry(909);
    // a hazy line of distant towers, two layers deep
    const towers = (color, hMin, hMax, wMin, wMax, seed) => {
      const r = mulberry(seed);
      c.fillStyle = color;
      let x = -22;
      while (x < 36) {
        const w = wMin + r() * (wMax - wMin);
        const h = hMin + r() * r() * (hMax - hMin);
        c.fillRect(sx(x), sy(h), w * u, h * u + 4);
        const kind = r();
        if (kind > 0.72) c.fillRect(sx(x + w * 0.25), sy(h + 0.35), w * 0.5 * u, 0.36 * u);
        else if (kind > 0.55) {
          c.beginPath();
          c.moveTo(sx(x + w * 0.2), sy(h));
          c.lineTo(sx(x + w * 0.5), sy(h + 0.6));
          c.lineTo(sx(x + w * 0.8), sy(h));
          c.fill();
        } else if (kind > 0.45) c.fillRect(sx(x + w * 0.46), sy(h + 0.8), 0.05 * u, 0.8 * u);
        x += w + r() * 0.5;
      }
    };
    towers('rgba(150,190,226,0.55)', 1.4, 6.2, 0.7, 1.6, 31);
    towers('rgba(128,172,214,0.6)', 0.9, 3.6, 0.6, 1.5, 47);
    // haze rising from the ground
    const g = c.createLinearGradient(0, sy(4.5), 0, sy(0));
    g.addColorStop(0, 'rgba(205,229,246,0)');
    g.addColorStop(1, 'rgba(214,234,248,0.7)');
    c.fillStyle = g;
    c.fillRect(0, sy(4.5), o.w, sy(0) - sy(4.5));
    // summer clouds
    const clouds = [
      [-9, 9.5, 2.3], [-1.5, 6.6, 1.5], [3.4, 12.4, 2.6], [9.6, 8.2, 1.9], [13.6, 14.6, 2.2], [17.5, 10.4, 2.4],
      [24, 7.2, 1.8], [-16, 13.2, 2.6], [29, 13.5, 2.6], [6.2, 17.6, 2.0], [-4.5, 16.4, 1.7], [20.5, 17.4, 1.9],
      [0.6, 3.3, 0.9], [11.8, 3.9, 1.0], [-7, 3.7, 1.1], [19.5, 3.6, 1.1],
    ];
    for (const [x, y, s] of clouds) cloud(c, sx(x), sy(y), s * u, rng);
  },

  build(ctx) {
    const b = new Bake();
    const f = new Facades();
    const rng = mulberry(505);
    const object = new THREE.Group();
    const foot = [];
    const trees = [];
    const OB = [6.5, -2.5];

    const jac = (x, z, s, o) => {
      jacaranda(b, x, z, s, rng, { spray: '#d5c5f9', ...o });
      trees.push([x, z, 0.75 * s, true]);
    };
    const tip = (x, z, s, o) => {
      tipa(b, x, z, s, rng, o);
      trees.push([x, z, 0.75 * s, false]);
    };

    // heroes
    obelisco(b, OB[0], OB[1], rng);
    topiaryBA(b, OB[0], -0.98, rng);
    casaRosada(b, 2.2, -2.05, rng);
    foot.push([0.02, 4.38, -3.6, -1.88]);
    foot.push(...caminito(b, rng));

    // filler: Belle Epoque blocks and the ministry tower
    const blocks = [
      { x: 1.2, z: -5.95, w: 3.3, d: 1.4, floors: 4, tint: '#efe2c6', cupola: 1, pediment: true },
      { x: 9.05, z: -5.75, w: 2.5, d: 1.4, floors: 4, tint: '#e6e0d4', cupola: -1 },
      { x: 12.5, z: -6.1, w: 3.6, d: 1.3, floors: 4, tint: '#f0dcc8', cupola: 1 },
      // desktop wings
      { x: -3.35, z: -3.5, w: 3.5, d: 1.9, floors: 5, tint: '#efe2c6', cupola: 1, pediment: true },
      { x: -7.5, z: -3.9, w: 3.4, d: 1.9, floors: 4, tint: '#e6e0d4', cupola: -1 },
      { x: -4.6, z: -6.3, w: 4.6, d: 1.3, floors: 4, tint: '#f0dcc8', roof: 'flat' },
      { x: 17.6, z: -3.6, w: 3.4, d: 1.9, floors: 5, tint: '#e6e0d4', cupola: -1, pediment: true },
      { x: 21.3, z: -4.0, w: 3.0, d: 1.9, floors: 4, tint: '#efe2c6', cupola: 1 },
      { x: 17.0, z: -6.4, w: 4.4, d: 1.2, floors: 4, tint: '#efe2c6', roof: 'flat' },
    ];
    for (const o of blocks) foot.push(belle(b, f, o));
    const ev = evitaTower(b, f, 4.2, -5.4);
    foot.push(ev.foot);
    object.add(ev.portrait);

    // trees: jacarandas lining the avenue and framing the heroes, tipas behind
    jac(5.2, -4.55, 1.25);
    jac(7.8, -4.55, 1.25);
    jac(5.25, -6.5, 1.15);
    jac(7.75, -6.5, 1.15);
    jac(4.72, -1.2, 0.95);
    jac(8.3, -1.25, 0.95);
    jac(-0.75, -1.5, 1.2);
    jac(-0.9, -3.6, 1.3);
    tip(-0.6, -5.4, 1.4);
    jac(-2.6, -1.3, 1.1);
    jac(-5.2, -1.4, 1.25);
    tip(-7.6, -1.3, 1.2);
    jac(15.75, -1.4, 1.2);
    jac(16.3, -3.3, 1.2);
    tip(15.9, -5.4, 1.4);
    jac(18.2, -1.3, 1.1);
    jac(20.6, -1.5, 1.25);
    tip(8.9, -4.3, 1.0);
    tip(3.0, -4.4, 1.1);
    jac(11.0, -4.9, 1.1);
    jac(14.0, -5.0, 1.15);
    jac(1.0, -4.5, 1.05);

    // street furniture in the landmark zone
    for (const [lx, lz] of [[4.55, -3.4], [8.45, -3.4], [5.2, -0.72], [7.8, -0.72], [-1.6, -0.75], [14.9, -0.75], [-4.0, -0.75], [17.2, -0.75], [9.0, -1.25], [11.6, -1.2], [13.0, -1.22]]) lamp(b, lx, lz);
    PROPS.bench(b, 5.0, -1.72, { y: Y, rot: 0.5, color: '#2f5a3f' });
    PROPS.bench(b, 8.0, -1.72, { y: Y, rot: -0.5, color: '#2f5a3f' });
    PROPS.bench(b, -1.9, -0.9, { y: Y, color: '#2f5a3f' });
    PROPS.bench(b, 16.6, -0.9, { y: Y, color: '#2f5a3f' });
    PROPS.bench(b, -4.6, -0.9, { y: Y, color: '#2f5a3f' });

    // medians and the near pavement, outside the crossing
    const rows = ctx.game.rows;
    rows.forEach((r, row) => {
      if (r.kind !== 'safe') return;
      const z = row + 0.5;
      const outside = (px) => px < -1.05 || px > 14.05;
      [-2.0, -5.4, -8.8, 15.0, 18.4, 21.8].forEach((tx, i) => {
        const txx = tx + (row % 2 ? 0.5 : 0);
        jacaranda(b, txx, z, 0.78, rng, { spray: '#d5c5f9', spread: 0.3, blobs: 5 });
        petals(b, txx, z, 0.62, 46, rng, Y, (px, pz) => outside(px) && Math.abs(pz - z) < 0.47);
        petals(b, txx, z, 1.05, 30, rng, 0.002, (px, pz) => outside(px) && Math.abs(pz - z) > 0.52);
        if (i % 3 !== 2) lamp(b, txx + (tx < 0 ? -1.7 : 1.7), z);
      });
    });
    const nz = rows.length;
    for (const [tx, tz, s, kind] of [[-3.3, nz + 0.9, 1.0, 'j'], [-6.6, nz + 0.8, 1.1, 't'], [16.3, nz + 0.9, 1.0, 'j'], [19.6, nz + 0.8, 1.1, 'j'], [-9.5, nz + 1.0, 1.0, 'j']]) {
      if (kind === 'j') {
        jacaranda(b, tx, tz, s, rng, { spray: '#d5c5f9' });
        petals(b, tx, tz, 0.95 * s, 90, rng, Y, (px, pz) => pz > nz + 0.12 && (px < -1.6 || px > 14.6));
        petals(b, tx, tz, 1.2 * s, 24, rng, 0.002, (px, pz) => pz < nz - 0.05 && (px < -1.05 || px > 14.05));
      } else tipa(b, tx, tz, s, rng);
    }
    lamp(b, -2.3, nz + 0.45);
    lamp(b, 15.3, nz + 0.45);
    PROPS.bench(b, -4.6, nz + 0.7, { y: Y, rot: PI, color: '#2f5a3f' });
    PROPS.bench(b, 17.6, nz + 0.7, { y: Y, rot: PI, color: '#2f5a3f' });

    object.add(b.build());
    object.add(f.build());

    // painted ground for the whole landmark zone
    const gt = groundTex({ ob: OB, mayo: [-0.2, 4.6, -1.92, -0.62], boca: [8.82, 15.5, -4.4, -0.95], foot, trees });
    const gg = new THREE.PlaneGeometry(GX1 - GX0, GZ1 - GZ0);
    gg.rotateX(-PI / 2);
    const gm = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ map: gt, roughness: 0.95 }));
    gm.position.set((GX0 + GX1) / 2, Y + 0.003, (GZ0 + GZ1) / 2);
    gm.receiveShadow = true;
    object.add(gm);

    // life: flags, pigeons, tango
    const drawFlag = (c, w, h) => {
      c.fillStyle = '#74acdf';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.fillRect(0, h / 3, w, h / 3);
      c.fillStyle = '#f6b40e';
      c.beginPath();
      c.arc(w / 2, h / 2, h * 0.115, 0, PI * 2);
      c.fill();
      c.strokeStyle = '#f6b40e';
      c.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2;
        c.beginPath();
        c.moveTo(w / 2 + Math.cos(a) * h * 0.1, h / 2 + Math.sin(a) * h * 0.1);
        c.lineTo(w / 2 + Math.cos(a) * h * 0.17, h / 2 + Math.sin(a) * h * 0.17);
        c.stroke();
      }
    };
    const flag1 = flag(drawFlag, { h: 0.95, w: 0.5 });
    flag1.position.set(2.2, Y + 0.06 + 1.55, -2.25);
    object.add(flag1);
    const flag2 = flag(drawFlag, { h: 1.7, w: 0.5 });
    flag2.position.set(7.95, Y, -2.2);
    object.add(flag2);

    const birds = new Bake();
    const flock = [];
    for (let i = 0; i < 9; i++) {
      const a = rng() * PI * 2;
      const r = 0.7 + rng() * 0.9;
      const y = (rng() - 0.5) * 0.9;
      const c = rng() > 0.4 ? '#f4f4f0' : '#9aa3ad';
      const at = [Math.cos(a) * r, y, Math.sin(a) * r];
      birds.add(G.ico(0.022, 0), c, { at, scale: [1, 0.7, 1.9], rot: [0, -a, 0], mat: 'flat' });
      for (const s of [-1, 1]) {
        birds.add(G.box(0.085, 0.006, 0.04), c, {
          at: [at[0] + Math.cos(a) * s * 0.04, y + 0.014, at[2] + Math.sin(a) * s * 0.04],
          rot: [0, -a, s * 0.45],
          mat: 'flat',
        });
      }
      flock.push(i);
    }
    const flockG = birds.build({ receiveShadow: false });
    flockG.position.set(OB[0], 3.9, OB[1] - 0.3);
    object.add(flockG);

    const tango = tangoCouple();
    tango.position.set(11.05, Y, -1.62);
    tango.scale.setScalar(1.15);
    object.add(tango);

    return {
      object,
      update(t) {
        flag1.userData.update(t);
        flag2.userData.update(t + 1.3);
        flockG.rotation.y = -t * 0.32;
        flockG.position.y = 3.9 + Math.sin(t * 0.6) * 0.25;
        tango.rotation.y = t * 0.7;
      },
    };
  },
};
