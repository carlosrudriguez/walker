// Buenos Aires: a bright late-spring afternoon, the jacarandas in full purple
// bloom. The landmark band: the Obelisco in the Plaza de la Republica, the Casa
// Rosada on the Plaza de Mayo, the painted tin houses of Caminito, the
// Biblioteca Nacional on its four legs, Floralis Generica in its pool, the
// Palacio de Aguas Corrientes, and the far bank of Puerto Madero: its yellow
// cranes, red-brick warehouses and glass towers. In the field, the dock of
// Puerto Madero itself crosses the avenue, walled in brick and granite, with
// the frigate Sarmiento moored by the Puente de la Mujer, the way over.
// Jacarandas stand in the hedges of the far pavement and in the band.

import { THREE, Bake, G, PROPS, canvasTex, flag, mulberry, col } from '../kit.js';
import { PAVE_H, WATER_H } from '../ground.js';
import { mergeGeometries } from '../../../vendor/BufferGeometryUtils.js';
import { CENTER } from '../../world.js';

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

const BANDS = 12;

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
    // red London-stock brick of the Puerto Madero warehouses
    const brick = (base) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 8) {
        for (let x = (y / 8) % 2 ? -8 : 0; x < 128; x += 16) {
          const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
          const k = v - Math.floor(v);
          c.fillStyle = k > 0.5 ? `rgba(255,220,190,${(k - 0.5) * 0.22})` : `rgba(60,20,10,${(0.5 - k) * 0.3})`;
          c.fillRect(x, y, 16, 8);
        }
        c.fillStyle = 'rgba(235,215,195,0.35)';
        c.fillRect(0, y, 128, 1.2);
      }
    };
    const glaze = (x, y, w, h, r) => {
      c.beginPath();
      c.arc(x + w / 2, y + r, r, PI, 0);
      c.rect(x, y + r, w, h - r);
      c.fill();
    };
    // 7: warehouse ground floor, a great arched opening glazed as a restaurant front
    band(7, () => {
      brick('#a5492f');
      c.fillStyle = '#e8dcc6';
      glaze(18, 22, 92, 106, 46);
      c.fillStyle = '#2f3b45';
      glaze(26, 30, 76, 98, 38);
      const g = c.createLinearGradient(0, 30, 0, 128);
      g.addColorStop(0, 'rgba(190,220,240,0.5)');
      g.addColorStop(0.5, 'rgba(190,220,240,0.05)');
      g.addColorStop(1, 'rgba(255,210,150,0.35)');
      c.fillStyle = g;
      glaze(26, 30, 76, 98, 38);
      c.fillStyle = '#e8dcc6';
      c.fillRect(62, 30, 4, 98);
      c.fillRect(26, 70, 76, 3);
      c.fillStyle = '#d8cbb3';
      c.fillRect(58, 18, 12, 14);
      c.fillStyle = '#5d5650';
      c.fillRect(0, 120, 128, 8);
    });
    // 8: warehouse upper floor, a tall arched window under a brick arch
    band(8, () => {
      brick('#ad5136');
      c.fillStyle = 'rgba(70,25,12,0.25)';
      c.fillRect(0, 0, 10, 128);
      c.fillStyle = '#8c3a25';
      glaze(36, 14, 56, 96, 28);
      c.fillStyle = '#efe6d4';
      glaze(42, 20, 44, 88, 22);
      c.fillStyle = '#34414c';
      glaze(46, 24, 36, 82, 18);
      c.fillStyle = 'rgba(190,220,240,0.35)';
      glaze(46, 24, 36, 30, 18);
      c.fillStyle = '#efe6d4';
      c.fillRect(62.5, 24, 3, 82);
      c.fillRect(46, 52, 36, 3);
      c.fillStyle = '#ddd0b8';
      c.fillRect(38, 108, 52, 7);
      c.fillStyle = 'rgba(0,0,0,0.18)';
      c.fillRect(38, 115, 52, 3);
    });
    // glazed terracotta of the Palacio de Aguas Corrientes
    const tiles = (base) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 128, 128);
      c.strokeStyle = 'rgba(120,60,25,0.28)';
      c.lineWidth = 1;
      for (let y = 0; y <= 128; y += 8) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(128, y);
        c.stroke();
      }
      for (let x = 0; x <= 128; x += 8) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, 128);
        c.stroke();
      }
    };
    const pilaster = (x) => {
      for (let y = 0; y < 128; y += 8) {
        c.fillStyle = (y / 8) % 3 === 0 ? '#2f7f6a' : (y / 8) % 3 === 1 ? '#3466a3' : '#e7bf5c';
        c.fillRect(x, y, 10, 8);
      }
      c.fillStyle = 'rgba(255,255,255,0.25)';
      c.fillRect(x, 0, 2, 128);
    };
    const win = (x, y, w, h, arch) => {
      c.fillStyle = '#f1e4c2';
      if (arch) glaze(x - 5, y - 5, w + 10, h + 8, (w + 10) / 2);
      else c.fillRect(x - 5, y - 5, w + 10, h + 8);
      c.fillStyle = '#30404e';
      if (arch) glaze(x, y, w, h, w / 2);
      else c.fillRect(x, y, w, h);
      c.fillStyle = 'rgba(190,220,240,0.35)';
      if (arch) glaze(x, y, w, h * 0.4, w / 2);
      else c.fillRect(x, y, w, h * 0.35);
      c.fillStyle = '#f1e4c2';
      c.fillRect(x + w / 2 - 1.5, y + (arch ? w / 2 : 0), 3, h - (arch ? w / 2 : 0));
    };
    // 9: ground floor, rusticated terracotta with arched windows
    band(9, () => {
      tiles('#c8774a');
      c.fillStyle = 'rgba(90,40,15,0.35)';
      for (let y = 10; y < 128; y += 16) c.fillRect(0, y, 128, 3);
      pilaster(0);
      win(44, 34, 40, 72, true);
      c.fillStyle = '#2f7f6a';
      c.fillRect(56, 20, 16, 10);
      c.fillStyle = '#7f746a';
      c.fillRect(0, 116, 128, 12);
    });
    // 10: principal floor, ochre tiles, pedimented window, balcony
    band(10, () => {
      tiles('#d99d57');
      c.fillStyle = 'rgba(52,102,163,0.55)';
      for (let y = 4; y < 128; y += 16) for (let x = 4; x < 128; x += 16) c.fillRect(x, y, 4, 4);
      pilaster(0);
      win(46, 36, 36, 66, false);
      c.fillStyle = '#b5582f';
      c.beginPath();
      c.moveTo(36, 30);
      c.lineTo(64, 10);
      c.lineTo(92, 30);
      c.closePath();
      c.fill();
      c.fillStyle = '#2f7f6a';
      c.beginPath();
      c.arc(64, 25, 5, 0, PI * 2);
      c.fill();
      c.fillStyle = '#f1e4c2';
      c.fillRect(36, 104, 56, 5);
      for (let x = 39; x < 92; x += 6) c.fillRect(x, 109, 3, 11);
      c.fillRect(36, 119, 56, 4);
    });
    // 11: upper floor, round-headed window and a frieze of blue and green tiles
    band(11, () => {
      tiles('#d4934f');
      pilaster(0);
      c.fillStyle = '#f1e4c2';
      c.fillRect(0, 0, 128, 8);
      for (let x = 0; x < 128; x += 16) {
        c.fillStyle = (x / 16) % 2 ? '#3466a3' : '#2f7f6a';
        c.fillRect(x, 8, 16, 16);
        c.fillStyle = '#e7bf5c';
        c.beginPath();
        c.arc(x + 8, 16, 4, 0, PI * 2);
        c.fill();
      }
      win(48, 46, 32, 56, true);
      c.fillStyle = 'rgba(110,50,20,0.4)';
      c.fillRect(0, 122, 128, 6);
    });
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
  // o.lo: the outer clumps are plainer (for trees in the playing field)
  const add = (dx, dy, dz, r, i) => {
    const p = pal[i % pal.length];
    b.add(G.ico(r * s, o.lo && i > 1 ? 0 : 1), p[0], {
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
// a little clump of fallen blossom (8 triangles)
const BLOSSOM = new THREE.OctahedronGeometry(0.03, 0);
// a joint between coping stones (2 triangles)
const JOINT = (() => {
  const g = new THREE.PlaneGeometry(0.008, 0.2);
  g.rotateX(-PI / 2);
  return g;
})();

// The classic three-lantern Buenos Aires street lamp.
function lamp(b, x, z, y = Y) {
  const c = PAL.iron;
  b.add(G.cyl(0.04, 0.056, 0.1, 8, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.015, 0.022, 0.9, 6, { base: true }), c, { at: [x, y + 0.1, z], mat: 'metal' });
  b.add(G.sphere(0.03, 6, 4), c, { at: [x, y + 0.99, z], mat: 'metal' });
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

// scene x of the Obelisco in the band (the axis no field tree may stand on)
const OBX = 6.5;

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
  // the balcony over the arch, on stone brackets, with its French windows
  b.add(G.box(0.62, 0.035, 0.17), trim, { at: [cx, y0 + 1.0, cz + 0.17] });
  for (const q of [-0.24, -0.08, 0.08, 0.24]) b.add(G.box(0.03, 0.06, 0.1), trim, { at: [cx + q, y0 + 0.96, cz + 0.14] });
  balustrade(b, cx - 0.3, cz + 0.245, cx + 0.3, cz + 0.245, y0 + 1.018, trim, 0.085);
  for (const q of [-1, 1]) balustrade(b, cx + q * 0.3, cz + 0.245, cx + q * 0.3, cz + 0.1, y0 + 1.018, trim, 0.085);
  for (const q of [-0.17, 0, 0.17]) {
    b.add(G.box(0.11, 0.24, 0.012, { base: true }), '#efd9cf', { at: [cx + q, y0 + 1.02, cz + 0.1] });
    b.add(G.box(0.08, 0.21, 0.014, { base: true }), '#3e4a58', { at: [cx + q, y0 + 1.02, cz + 0.104], mat: 'glass' });
  }
  // the Granaderos on guard either side of the gate
  for (const q of [-1, 1]) {
    const gx = cx + q * 0.3;
    b.add(G.cyl(0.022, 0.02, 0.12, 6, { base: true }), '#1d2a4a', { at: [gx, Y + 0.06, cz + 0.2] });
    b.add(G.cyl(0.026, 0.024, 0.08, 6, { base: true }), '#1d2a4a', { at: [gx, Y + 0.18, cz + 0.2] });
    b.add(G.sphere(0.02, 6, 5), '#e8b998', { at: [gx, Y + 0.28, cz + 0.2] });
    b.add(G.cyl(0.02, 0.023, 0.05, 6, { base: true }), '#141414', { at: [gx, Y + 0.29, cz + 0.2] });
    b.add(G.box(0.003, 0.1, 0.003), '#d6d6d6', { at: [gx + q * 0.03, Y + 0.3, cz + 0.21], mat: 'metal' });
  }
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

  // Plaza de Mayo: lawns, flower beds and palms either side of the approach,
  // and the Piramide de Mayo on the axis
  for (const s of [-1, 1]) {
    const lx = cx + s * 1.3;
    lawn(b, lx, zf + 0.82, 1.5, 0.56, 0.16);
    flowerbed(b, lx, zf + 0.82, 0.7, 0.18, ['#e2453c', '#ffffff', '#f2c12e'], rng);
    PROPS.tree(b, lx + s * 0.62, zf + 0.78, { kind: 'palm', scale: 0.56, y: Y + 0.05, leaf: '#3f8442', leaf2: '#86c05c' });
  }
  {
    const px = cx;
    const pz = zf + 0.86;
    b.add(G.rbox(0.36, 0.05, 0.36, 0.015, { base: true }), '#efe9de', { at: [px, Y, pz] });
    b.add(G.rbox(0.24, 0.06, 0.24, 0.012, { base: true }), '#f7f3ea', { at: [px, Y + 0.05, pz] });
    b.add(taper(0.14, 0.36, 0.14, 0.07), '#f2ede3', { at: [px, Y + 0.11, pz], to: '#fffdf8' });
    b.add(G.box(0.1, 0.025, 0.1), '#f7f3ea', { at: [px, Y + 0.48, pz] });
    b.add(G.cyl(0.018, 0.022, 0.09, 6, { base: true }), '#f8f5ee', { at: [px, Y + 0.49, pz] });
    b.add(G.sphere(0.017, 6, 5), '#f8f5ee', { at: [px, Y + 0.595, pz] });
    b.add(G.cyl(0.004, 0.004, 0.07, 4, { base: true }), '#f8f5ee', { at: [px + 0.02, Y + 0.56, pz], rot: [0, 0, -0.3] });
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
      x: 8.82, z: -1.6, w: 1.0, d: 0.9, side: true, roof: '#a86a4c', slope: 0.26, pipe: 1,
      floors: [
        { h: 0.74, c: P.yellow, frame: P.blue, shut: P.red, door: -0.24, doorC: P.green, win: [0.22] },
        { h: 0.7, c: P.blue, frame: P.cream, shut: P.yellow, balc: [-0.02, 0.72] },
      ],
    },
    {
      x: 9.86, z: -1.74, w: 1.06, d: 0.9, roof: '#9aa6ae', slope: 0.2, pipe: -1,
      floors: [
        { h: 0.78, c: P.red, frame: P.cream, shut: P.green, door: 0.26, doorC: P.blue, win: [-0.22] },
        { h: 0.7, c: P.green, frame: P.cream, shut: P.red, win: [-0.26, 0.26] },
        { h: 0.5, c: P.yellow, frame: P.blue, shut: P.blue, win: [0], sill: 0.14 },
      ],
    },
    {
      x: 10.92, z: -1.56, w: 1.02, d: 0.9, roof: '#b25a4c', slope: 0.3,
      floors: [
        { h: 0.74, c: P.blue, c2: P.orange, split: 0.52, frame: P.cream, shut: P.yellow, door: -0.25, doorC: P.red, win: [0.24] },
        { h: 0.7, c: P.orange, frame: P.blue, shut: P.green, balc: [0.02, 0.72] },
      ],
    },
    {
      x: 11.98, z: -1.7, w: 1.06, d: 0.9, roof: '#8f9da6', slope: 0.22, pipe: 1,
      floors: [
        { h: 0.8, c: P.green, frame: P.yellow, shut: P.red, door: 0.27, doorC: P.yellow, win: [-0.22] },
        { h: 0.74, c: P.yellow, c2: P.rose, split: 0.5, frame: P.cream, shut: P.blue, win: [-0.26, 0.26] },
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
  bunt(8.4, 1.4, -1.55, 9.6, 1.15, -0.75, 0.16, 11);
  bunt(9.6, 1.15, -0.75, 11.4, 1.5, -1.5, 0.2, 14);
  bunt(11.4, 1.5, -1.5, 12.45, 1.2, -0.8, 0.14, 9);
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
  table(8.75, -0.95, P.red, P.cream);
  table(11.65, -0.98, P.blue, P.yellow);
  table(12.3, -1.3, P.green, P.cream);
  // planter tubs with geraniums along the house fronts
  for (const [px, pz] of [[8.45, -1.45], [9.32, -1.48], [10.45, -1.42], [11.45, -1.44]]) {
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

// ---------- small helpers for the new landmarks ----------

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _rq = new THREE.Quaternion();
const _re = new THREE.Euler();

// A round rod from p to q, radius r0 at p and r1 at q.
function rod(b, p, q, r0, r1, color, mat = 'matte', seg = 6) {
  _dir.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  const len = _dir.length();
  if (len < 1e-5) return;
  _dir.divideScalar(len);
  _rq.setFromUnitVectors(_up, _dir);
  _re.setFromQuaternion(_rq);
  b.add(G.cyl(r1, r0, len, seg), color, { at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], rot: [_re.x, _re.y, _re.z], mat });
}

const lerp = (a, b, k) => a + (b - a) * k;

// A boat hull along x (bow at +x), beam along z, keel on y = 0, deck at y = H.
function hullGeo(L, B, H, o = {}) {
  const bow = o.bow || 0.3;
  const stern = o.stern || 0.12;
  const g = new THREE.BoxGeometry(L, H, B, o.seg || 8, 1, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = Math.min(1, Math.max(0, p.getX(i) / L + 0.5));
    const v = Math.min(1, Math.max(0, p.getY(i) / H + 0.5));
    const tb = Math.max(0, (u - (1 - bow)) / bow);
    const ts = Math.max(0, (stern - u) / stern);
    let k = (1 - Math.pow(tb, 1.7) * 0.96) * (1 - ts * (o.transom || 0.35));
    k *= 0.42 + 0.58 * Math.pow(v, 0.6);
    p.setZ(i, p.getZ(i) * k);
    let y = p.getY(i) + H / 2;
    if (v > 0.5) y += tb * tb * H * (o.sheer === undefined ? 0.25 : o.sheer);
    else y += tb * H * 0.55 + ts * H * 0.2;
    p.setY(i, y);
  }
  g.computeVertexNormals();
  return g;
}

// One steel petal of the Floralis Generica: its spine rises from the hub and
// curls outwards; the blade is cupped towards the axis. Radial along +x.
function petalGeo(L, W, a0, a1, cup) {
  const nu = 10;
  const nv = 5;
  const th = [];
  for (let i = 0; i <= nu; i++) th.push(a0 + a1 * Math.pow(i / nu, 1.4));
  const sp = [[0.05, 0]];
  for (let i = 1; i <= nu; i++) {
    const t = (th[i - 1] + th[i]) / 2;
    sp.push([sp[i - 1][0] + (Math.sin(t) * L) / nu, sp[i - 1][1] + (Math.cos(t) * L) / nu]);
  }
  const pos = [];
  const idx = [];
  for (const side of [0, 1]) {
    const off = side ? 0.016 : 0;
    const base = pos.length / 3;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const w = Math.max(0.05 * (1 - u), W * Math.pow(Math.sin(PI * u), 0.55) * (1 - 0.32 * u));
      const nx = Math.cos(th[i]);
      const ny = -Math.sin(th[i]);
      for (let j = 0; j <= nv; j++) {
        const v = (j / nv) * 2 - 1;
        const inward = cup * w * v * v;
        pos.push(sp[i][0] - nx * inward + nx * off, sp[i][1] - ny * inward + ny * off, (v * w) / 2);
      }
    }
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const a = base + i * (nv + 1) + j;
        const q = a + nv + 1;
        if (side) idx.push(a, q, a + 1, a + 1, q, q + 1);
        else idx.push(a, a + 1, q, a + 1, q + 1, q);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A square French dome (a four-sided lathe), w by d on plan and h tall.
function squareDome(w, d, h, bulge = 1) {
  const prof = [[0.71, 0], [0.71, 0.06], [0.66 + 0.03 * bulge, 0.3], [0.54, 0.58], [0.34, 0.82], [0.12, 0.97], [0, 1]];
  const g = G.lathe(prof, 4);
  g.rotateY(PI / 4);
  g.scale(w, h, d);
  const out = g.toNonIndexed();
  out.computeVertexNormals();
  return out;
}

// ---------- the Biblioteca Nacional ----------
// Clorindo Testa's Brutalist library: a great concrete block held high on four
// legs over a sunken plaza, in a terraced park.

function biblioteca(b, cx, cz) {
  const conc = '#827c71';
  const concHi = '#aaa396';
  const dark = '#2a333c';
  const P = Y;
  // the podium round the sunken plaza: the plaza floor is the ground itself
  const W = 3.3;
  const D = 1.9;
  const hw = 1.12;
  const hd = 0.62;
  const ph = 0.13;
  const pod = G.extrude([[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]], ph, { holes: [[[-hw, -hd], [-hw, hd], [hw, hd], [hw, -hd]]] });
  pod.rotateX(-PI / 2);
  b.add(pod, '#aaa397', { at: [cx, P + ph / 2, cz], to: '#c9c2b5' });
  // lawns on the podium and a parapet round the void
  for (const s of [-1, 1]) {
    b.add(G.box(0.36, 0.02, D - 0.2, { base: true }), '#5e9a4a', { at: [cx + s * (W / 2 - 0.22), P + ph, cz], to: '#7db45c' });
  }
  b.add(G.box(W - 0.9, 0.02, 0.22, { base: true }), '#5e9a4a', { at: [cx, P + ph, cz - D / 2 + 0.14], to: '#7db45c' });
  for (const s of [-1, 1]) b.add(G.box(2 * hw + 0.06, 0.05, 0.04, { base: true }), concHi, { at: [cx, P + ph, cz + s * (hd + 0.02)] });
  // steps down into the plaza along the front
  for (let i = 0; i < 3; i++) {
    b.add(G.box(1.2, ph - i * 0.042, 0.07, { base: true }), i % 2 ? '#c9c2b6' : '#d5cfc3', { at: [cx, P, cz + hd - 0.035 - i * 0.07] });
  }
  // plaza paving rings under the block
  b.add(G.box(2 * hw - 0.1, 0.006, 2 * hd - 0.3, { base: true }), '#a19a8f', { at: [cx, P, cz - 0.08] });

  // the four legs, flaring towards the block
  const LH = 0.86;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.add(taper(0.16, LH, 0.2, 0.26, 0.32), conc, { at: [cx + sx * 0.66, P, cz + sz * 0.3], to: concHi });
    }
  }
  // the service core with its slot of glass
  b.add(G.box(0.3, LH, 0.22, { base: true }), conc, { at: [cx, P, cz - 0.05], to: concHi });
  b.add(G.box(0.06, LH - 0.12, 0.01, { base: true }), dark, { at: [cx, P + 0.06, cz + 0.065], mat: 'glass' });
  // a ramp of stairs under the block
  b.add(G.box(0.18, 0.02, 0.5), '#c2bbaf', { at: [cx - 0.36, P + 0.26, cz + 0.05], rot: [0, 0, 0.9] });

  // the hammer-head: tapered underside, then three bands of floors
  const y0 = P + LH;
  b.add(section([[0.36, 0], [-0.36, 0], [-0.62, 0.17], [0.62, 0.17]], 2.4), '#6f6a62', { at: [cx, y0, cz], to: conc });
  const y1 = y0 + 0.17;
  // floor 1: recessed glazing behind a rank of concrete fins
  b.add(G.box(2.5, 0.22, 1.08, { base: true }), dark, { at: [cx, y1, cz], mat: 'glass' });
  for (let i = 0; i <= 16; i++) {
    const fx = cx - 1.26 + (2.52 * i) / 16;
    b.add(G.box(0.035, 0.22, 0.12, { base: true }), conc, { at: [fx, y1, cz + 0.56], to: concHi });
  }
  for (const s of [-1, 1]) b.add(G.box(0.05, 0.22, 1.12, { base: true }), conc, { at: [cx + s * 1.26, y1, cz] });
  // floor 2: a deep concrete band with a ribbon of slot windows
  const y2 = y1 + 0.22;
  b.add(G.box(2.8, 0.05, 1.24, { base: true }), '#9a9387', { at: [cx, y2, cz] });
  b.add(G.box(2.7, 0.26, 1.18, { base: true }), conc, { at: [cx, y2 + 0.05, cz], to: concHi });
  for (let i = 0; i < 12; i++) {
    const fx = cx - 1.21 + (2.42 * (i + 0.5)) / 12;
    b.add(G.box(0.13, 0.08, 0.01), dark, { at: [fx, y2 + 0.19, cz + 0.595], mat: 'glass' });
  }
  for (let i = 0; i < 4; i++) b.add(G.box(0.01, 0.08, 0.16), dark, { at: [cx + 1.355, y2 + 0.19, cz - 0.42 + i * 0.28], mat: 'glass' });
  // the angled terraces that jut from both ends
  for (const s of [-1, 1]) {
    b.add(section([[0.5, 0], [-0.5, 0], [-0.5, 0.2], [0.5, 0.08]], 0.32), conc, { at: [cx + s * 1.5, y2 + 0.02, cz], to: concHi });
    b.add(G.box(0.3, 0.06, 1.0, { base: true }), concHi, { at: [cx + s * 1.5, y2 + 0.2, cz] });
    b.add(G.box(0.012, 0.07, 1.0, { base: true }), '#5b6168', { at: [cx + s * 1.645, y2 + 0.26, cz], mat: 'metal' });
  }
  // floor 3: the reading room under its saw-tooth skylights
  const y3 = y2 + 0.31;
  b.add(G.box(2.86, 0.05, 1.28, { base: true }), '#9a9387', { at: [cx, y3, cz] });
  b.add(G.box(2.3, 0.16, 0.86, { base: true }), dark, { at: [cx, y3 + 0.05, cz], mat: 'glass' });
  for (let i = 0; i <= 10; i++) b.add(G.box(0.03, 0.16, 0.05, { base: true }), conc, { at: [cx - 1.15 + (2.3 * i) / 10, y3 + 0.05, cz + 0.43] });
  b.add(G.box(2.5, 0.06, 1.0, { base: true }), conc, { at: [cx, y3 + 0.21, cz], to: concHi });
  for (let i = 0; i < 5; i++) {
    b.add(section([[0.32, 0], [-0.32, 0], [-0.32, 0.12]], 0.36), conc, { at: [cx - 0.88 + i * 0.44, y3 + 0.27, cz], to: concHi });
    b.add(G.box(0.36, 0.11, 0.01), '#7fa6c4', { at: [cx - 0.88 + i * 0.44, y3 + 0.325, cz - 0.322], mat: 'glass' });
  }
  // the round lantern towers on the roof
  for (const s of [-1, 1]) {
    b.add(G.cyl(0.12, 0.12, 0.2, 12, { base: true }), conc, { at: [cx + s * 1.0, y3 + 0.27, cz - 0.2], to: concHi });
    b.add(G.cyl(0.14, 0.14, 0.03, 12, { base: true }), concHi, { at: [cx + s * 1.0, y3 + 0.47, cz - 0.2] });
  }
  return [cx - W / 2, cx + W / 2, cz - D / 2, cz + D / 2];
}

// ---------- the Palacio de Aguas Corrientes ----------
// The waterworks dressed as a palace: walls of glazed terracotta in ochres,
// greens and blues, slate mansards, square domes over the corner pavilions.

function aguasCorrientes(b, f, cx, cz) {
  const w = 2.9;
  const d = 1.5;
  const white = col('#ffffff');
  const cream = '#f0e2bd';
  const terra = '#b5582f';
  const gold = '#d9b45a';
  const slateLo = '#3a4656';
  const slateHi = '#7d8b9c';
  const H = [0.42, 0.4, 0.34];
  const top = H[0] + H[1] + H[2];
  b.add(G.box(w + 0.2, 0.09, d + 0.2, { base: true }), '#7f766c', { at: [cx, Y, cz], to: '#a2978a' });
  const y0 = Y + 0.09;
  const kk = (yy) => 0.8 + 0.2 * Math.min(1, (yy - y0) / (top + 0.2));
  const walls = (x, z, ww, dd, extra, bay) => {
    let yy = y0;
    H.forEach((h, i) => {
      const hh = h + (i === 2 ? extra : 0);
      f.box(x, yy, z, ww, dd, hh, 9 + i, white, { bay, k0: kk(yy), k1: kk(yy + hh) });
      yy += hh;
    });
    b.add(G.box(ww + 0.04, 0.025, dd + 0.04), cream, { at: [x, y0 + H[0], z] });
    b.add(G.box(ww + 0.03, 0.02, dd + 0.03), cream, { at: [x, y0 + H[0] + H[1], z] });
    b.add(G.box(ww + 0.05, 0.04, dd + 0.05, { base: true }), terra, { at: [x, yy, z] });
    b.add(G.box(ww + 0.12, 0.035, dd + 0.12, { base: true }), cream, { at: [x, yy + 0.04, z] });
    return yy + 0.075;
  };
  const yTop = walls(cx, cz, w, d, 0, 0.29);
  // the main mansard, its zinc flat and a row of dormers
  b.add(taper(w + 0.02, 0.3, d + 0.02, w - 0.42, d - 0.42), slateLo, { at: [cx, yTop, cz], to: slateHi });
  b.add(G.box(w - 0.4, 0.03, d - 0.4, { base: true }), '#8d96a0', { at: [cx, yTop + 0.3, cz] });
  for (let i = 0; i < 6; i++) {
    const dx = -1.12 + i * 0.45;
    if (Math.abs(dx) < 0.55) continue;
    dormer(b, cx + dx, yTop + 0.02, cz + d / 2 - 0.1, cream);
  }
  // iron cresting along the ridge
  for (let i = 0; i <= 12; i++) {
    b.add(G.cone(0.012, 0.06, 4, { base: true }), '#2b3440', { at: [cx - (w - 0.42) / 2 + ((w - 0.42) * i) / 12, yTop + 0.33, cz + (d - 0.42) / 2], mat: 'metal' });
  }
  const lantern = (x, y, z, s) => {
    b.add(G.cyl(0.05 * s, 0.06 * s, 0.1 * s, 8, { base: true }), cream, { at: [x, y, z] });
    b.add(G.cone(0.065 * s, 0.1 * s, 8, { base: true }), slateLo, { at: [x, y + 0.1 * s, z] });
    b.add(G.cyl(0.006, 0.008, 0.12 * s, 4, { base: true }), gold, { at: [x, y + 0.18 * s, z], mat: 'metal' });
    b.add(G.sphere(0.018 * s, 6, 5), gold, { at: [x, y + 0.3 * s, z], mat: 'metal' });
  };
  // corner pavilions under square domes
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = cx + sx * (w / 2 - 0.27);
      const pz = cz + sz * (d / 2 - 0.27);
      const yy = walls(px, pz, 0.62, 0.62, 0.14, 0.31);
      b.add(squareDome(0.66, 0.66, 0.46, 1), slateLo, { at: [px, yy, pz], mat: 'flat', to: slateHi });
      // round oeil-de-boeuf windows in the dome
      for (const [ox, oz, ry] of [[0, 0.27, 0], [sx * 0.27, 0, (sx * PI) / 2]]) {
        b.add(G.cyl(0.045, 0.045, 0.03, 10), cream, { at: [px + ox, yy + 0.12, pz + oz], rot: [PI / 2, ry, 0] });
        b.add(G.cyl(0.03, 0.03, 0.034, 10), '#33414e', { at: [px + ox, yy + 0.12, pz + oz], rot: [PI / 2, ry, 0], mat: 'glass' });
      }
      lantern(px, yy + 0.44, pz, 1);
    }
  }
  // the central pavilion, standing forward, with the tallest dome
  const zc = cz + d / 2 - 0.2;
  const yc = walls(cx, zc, 0.96, 0.52, 0.2, 0.32);
  b.add(squareDome(1.0, 0.6, 0.56, 1.4), slateLo, { at: [cx, yc, zc], mat: 'flat', to: slateHi });
  b.add(G.cyl(0.06, 0.06, 0.035, 10), cream, { at: [cx, yc + 0.18, zc + 0.27], rot: [PI / 2, 0, 0] });
  b.add(G.cyl(0.04, 0.04, 0.04, 10), '#33414e', { at: [cx, yc + 0.18, zc + 0.27], rot: [PI / 2, 0, 0], mat: 'glass' });
  lantern(cx, yc + 0.54, zc, 1.3);
  // the arched entrance, steps and lamps
  b.add(G.box(0.36, 0.34, 0.04, { base: true }), cream, { at: [cx, y0, zc + 0.27] });
  b.add(G.box(0.24, 0.28, 0.04, { base: true }), '#40302a', { at: [cx, y0, zc + 0.28] });
  b.add(G.box(0.6, 0.045, 0.16, { base: true }), '#a2978a', { at: [cx, Y, zc + 0.36] });
  b.add(G.box(0.5, 0.045, 0.1, { base: true }), '#b3a89a', { at: [cx, Y + 0.045, zc + 0.33] });
  // the garden railing in front, on a granite kerb
  const fz = cz + d / 2 + 0.5;
  for (const s of [-1, 1]) {
    const x0 = cx + s * 0.4;
    const x1 = cx + s * (w / 2 + 0.25);
    const mx = (x0 + x1) / 2;
    const len = Math.abs(x1 - x0);
    b.add(G.box(len, 0.06, 0.06, { base: true }), '#958a7d', { at: [mx, Y, fz] });
    b.add(G.box(len, 0.012, 0.012), '#2b3440', { at: [mx, Y + 0.2, fz], mat: 'metal' });
    const n = Math.round(len / 0.06);
    for (let i = 0; i <= n; i++) b.add(G.box(0.01, 0.16, 0.01, { base: true }), '#2b3440', { at: [x0 + ((x1 - x0) * i) / n, Y + 0.06, fz], mat: 'metal' });
    for (const px of [x0, x1]) {
      b.add(G.box(0.06, 0.24, 0.06, { base: true }), cream, { at: [px, Y, fz] });
      b.add(G.sphere(0.03, 6, 5), terra, { at: [px, Y + 0.27, fz] });
    }
  }
  return [cx - w / 2 - 0.1, cx + w / 2 + 0.1, cz - d / 2 - 0.1, cz + d / 2 + 0.1];
}

// ---------- Floralis Generica ----------

function floralis(b, cx, cz) {
  const steel = '#9eaab4';
  const steelHi = '#f1f4f7';
  b.add(G.cyl(1.04, 1.06, 0.03, 40, { base: true }), '#dcd6ca', { at: [cx, Y, cz] });
  b.add(G.cyl(0.92, 0.94, 0.09, 40, { base: true }), '#5f6266', { at: [cx, Y, cz], to: '#8a8b8c' });
  b.add(G.cyl(0.87, 0.87, 0.02, 40, { base: true }), '#3d7fb4', { at: [cx, Y + 0.072, cz], mat: 'paint' });
  // ripples
  for (const r of [0.42, 0.62]) b.add(G.torus(r, 0.006, 3, 32), '#8fc0e2', { at: [cx, Y + 0.093, cz], rot: [PI / 2, 0, 0], mat: 'paint' });
  // the plinth and the hub
  b.add(G.cyl(0.22, 0.26, 0.08, 18, { base: true }), '#6b7076', { at: [cx, Y + 0.08, cz] });
  b.add(G.lathe([[0.01, 0], [0.2, 0], [0.19, 0.08], [0.12, 0.2], [0.0, 0.24]], 14), steel, { at: [cx, Y + 0.16, cz], mat: 'metal', to: steelHi });
  // six petals, opened for the afternoon
  const pg = petalGeo(1.45, 0.58, 0.22, 0.78, 0.3);
  for (let k = 0; k < 6; k++) b.add(pg, steel, { at: [cx, Y + 0.18, cz], rot: [0, (k * PI) / 3 + 0.2, 0], mat: 'metal', to: steelHi });
  // the stamens and the pistil
  for (let k = 0; k < 6; k++) {
    const a = (k * PI) / 3 + 0.72;
    const tip = [cx + Math.cos(a) * 0.17, Y + 0.98, cz + Math.sin(a) * 0.17];
    rod(b, [cx, Y + 0.3, cz], tip, 0.014, 0.008, '#c3ccd3', 'metal', 5);
    b.add(G.sphere(0.03, 8, 6), '#e6ecf0', { at: tip, mat: 'metal' });
  }
  rod(b, [cx, Y + 0.3, cz], [cx, Y + 1.14, cz], 0.022, 0.012, '#c3ccd3', 'metal', 6);
  b.add(G.sphere(0.045, 10, 8), '#eef2f5', { at: [cx, Y + 1.15, cz], mat: 'metal' });
  return [cx - 1.0, cx + 1.0, cz - 1.0, cz + 1.0];
}

// ---------- Puerto Madero ----------

// The far bank of the dock, in the band: the crane rails (centred on QZ) run
// along the dockside, and the warehouse fronts stand at WZ.
const QZ = -1.08;
const WZ = -1.85;

// One red-brick dock warehouse, its long front facing the water (+z).
function warehouse(b, f, x0, x1, zf, dd, o = {}) {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const cz = zf - dd / 2;
  const white = col('#ffffff');
  b.add(G.box(w + 0.05, 0.05, dd + 0.05, { base: true }), '#6a625a', { at: [cx, Y, cz] });
  let y = Y + 0.05;
  f.box(cx, y, cz, w, dd, 0.42, 7, white, { bay: 0.36, k0: 0.86, k1: 0.92 });
  y += 0.42;
  b.add(G.box(w + 0.03, 0.025, dd + 0.03), '#e3d6bd', { at: [cx, y, cz] });
  const n = o.floors || 3;
  for (let i = 0; i < n; i++) {
    f.box(cx, y, cz, w, dd, 0.33, 8, white, { bay: 0.36, k0: 0.9 + i * 0.03, k1: 0.93 + i * 0.03 });
    y += 0.33;
  }
  // corbelled brick cornice and a slate roof
  b.add(G.box(w + 0.07, 0.04, dd + 0.07, { base: true }), '#8a3b27', { at: [cx, y, cz] });
  b.add(G.box(w + 0.1, 0.025, dd + 0.1, { base: true }), '#e3d6bd', { at: [cx, y + 0.04, cz] });
  y += 0.065;
  const roof = G.prism(dd + 0.04, 0.24, w + 0.04);
  roof.rotateY(PI / 2);
  b.add(roof, '#4c5560', { at: [cx, y, cz], to: '#7d8894' });
  // skylights along the roof
  for (let x = x0 + 0.4; x < x1 - 0.3; x += 0.72) b.add(G.box(0.24, 0.02, 0.16), '#9fc0d8', { at: [x, y + 0.1, cz + dd * 0.22], rot: [-0.45, 0, 0], mat: 'glass' });
  // a stair tower with a pyramid roof at one end
  const tx = o.towerLeft ? x0 + 0.24 : x1 - 0.24;
  b.add(G.box(0.4, 0.34, 0.42, { base: true }), '#a8492f', { at: [tx, y - 0.02, zf - 0.21], to: '#b95a3e' });
  for (const dx of [-0.08, 0.08]) b.add(G.box(0.06, 0.14, 0.01), '#34414c', { at: [tx + dx, y + 0.15, zf + 0.002], mat: 'glass' });
  b.add(G.box(0.46, 0.03, 0.48, { base: true }), '#e3d6bd', { at: [tx, y + 0.32, zf - 0.21] });
  b.add(G.pyramid(0.44, 0.2, 0.46), '#4c5560', { at: [tx, y + 0.35, zf - 0.21] });
  // restaurant awnings and parasols along the quay
  for (let x = x0 + 0.18; x < x1 - 0.1; x += 0.36) {
    b.add(G.box(0.3, 0.012, 0.14), o.awning || '#2f5a47', { at: [x, Y + 0.44, zf + 0.06], rot: [0.35, 0, 0] });
  }
  for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.9) {
    b.add(G.cyl(0.006, 0.006, 0.3, 4, { base: true }), '#e6e2d8', { at: [x, Y, zf + 0.3] });
    b.add(G.cone(0.15, 0.07, 8, { base: true }), '#f2efe6', { at: [x, Y + 0.27, zf + 0.3] });
    b.add(G.cyl(0.07, 0.07, 0.012, 8, { base: true }), '#f2efe6', { at: [x, Y + 0.12, zf + 0.3] });
  }
  return [x0, x1, zf - dd, zf];
}

// One of the yellow portal cranes kept along the docks. Its jib points along
// +x in its own frame; rot turns it.
function crane(b, x, z, rot) {
  const yel = '#eeb21e';
  const yelD = '#c68a12';
  const dark = '#2f3238';
  // the portal straddles the two rails, which run along x
  b.sub({ at: [x, Y, z] }, (p) => {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        p.add(G.box(0.12, 0.05, 0.06, { base: true }), dark, { at: [sx * 0.24, 0, sz * 0.18] });
        p.add(G.box(0.04, 0.57, 0.04, { base: true }), yelD, { at: [sx * 0.24, 0.05, sz * 0.18], to: yel });
      }
      rod(p, [sx * 0.24, 0.1, -0.18], [sx * 0.24, 0.6, 0.18], 0.01, 0.01, yelD, 'matte', 4);
      p.add(G.box(0.05, 0.05, 0.42), yel, { at: [sx * 0.24, 0.62, 0] });
    }
    for (const sz of [-1, 1]) {
      p.add(G.box(0.53, 0.05, 0.05), yel, { at: [0, 0.62, sz * 0.18] });
      rod(p, [-0.24, 0.12, sz * 0.18], [0.24, 0.58, sz * 0.18], 0.01, 0.01, yelD, 'matte', 4);
    }
  });
  // everything above the turntable slews round
  b.sub({ at: [x, Y, z], rot: [0, rot, 0] }, (p) => {
    // turntable, machinery house and cab
    p.add(G.cyl(0.15, 0.15, 0.04, 12, { base: true }), dark, { at: [0, 0.645, 0] });
    p.add(G.box(0.4, 0.22, 0.28, { base: true }), yel, { at: [-0.08, 0.685, 0], to: '#f6c94a' });
    p.add(G.box(0.44, 0.03, 0.32, { base: true }), yelD, { at: [-0.08, 0.905, 0] });
    for (const dx of [-0.2, -0.04]) p.add(G.box(0.08, 0.06, 0.01), dark, { at: [dx, 0.8, 0.142], mat: 'glass' });
    p.add(G.box(0.15, 0.16, 0.15, { base: true }), yel, { at: [0.2, 0.69, 0.1] });
    p.add(G.box(0.12, 0.07, 0.155), '#5b7d96', { at: [0.215, 0.79, 0.1], mat: 'glass' });
    p.add(G.box(0.17, 0.02, 0.17, { base: true }), yelD, { at: [0.2, 0.85, 0.1] });
    // counterweight at the back
    p.add(G.box(0.14, 0.2, 0.26, { base: true }), '#55585e', { at: [-0.3, 0.72, 0] });
    // the A-frame
    for (const sz of [-1, 1]) {
      rod(p, [-0.2, 0.93, sz * 0.11], [-0.02, 1.38, 0], 0.016, 0.012, yel, 'matte', 4);
      rod(p, [0.08, 0.93, sz * 0.11], [-0.02, 1.38, 0], 0.016, 0.012, yel, 'matte', 4);
    }
    // the lattice jib, raised at about 32 degrees
    const a = 0.56;
    const L = 1.75;
    const j0 = [0.14, 0.86];
    const J = (k, dy, dz) => [j0[0] + Math.cos(a) * L * k - Math.sin(a) * dy, j0[1] + Math.sin(a) * L * k + Math.cos(a) * dy, dz];
    const hh = 0.07;
    for (const dz of [-0.05, 0.05]) {
      rod(p, J(0, 0, dz), J(1, 0, dz * 0.4), 0.02, 0.013, yel, 'matte', 4);
    }
    rod(p, J(0, hh, 0), J(1, 0.02, 0), 0.02, 0.013, yel, 'matte', 4);
    const N = 9;
    for (let i = 0; i < N; i++) {
      const k0 = i / N;
      const k1 = (i + 1) / N;
      rod(p, J(k0, 0, 0.05 - 0.03 * k0), J(k1, hh * (1 - k1 * 0.7), 0), 0.009, 0.009, yelD, 'matte', 3);
      rod(p, J(k0, 0, -0.05 + 0.03 * k0), J(k1, hh * (1 - k1 * 0.7), 0), 0.009, 0.009, yelD, 'matte', 3);
    }
    // the luffing tie from the A-frame to the jib head, and the hook
    rod(p, [-0.02, 1.38, 0], J(0.72, hh, 0), 0.006, 0.006, dark, 'metal', 3);
    rod(p, J(1, 0, 0), [J(1, 0, 0)[0], 0.95, 0], 0.003, 0.003, dark, 'metal', 3);
    p.add(G.box(0.05, 0.05, 0.05), dark, { at: [J(1, 0, 0)[0], 0.93, 0], mat: 'metal' });
    p.add(G.box(0.07, 0.05, 0.08), yel, { at: J(1, 0.01, 0) });
  });
}

// The training frigate Presidente Sarmiento, now a museum ship, moored in the
// dock with her gangway to the quay at -z. Her keel is at y; she is drawn low,
// so that only the masts and rigging rise above the quay.
function frigate(b, x, y, z, s = 1) {
  b.sub({ at: [x, y, z], scale: s }, (p) => {
    const L = 3.0;
    const B = 0.42;
    const H = 0.3;
    p.add(hullGeo(L, B, H, { bow: 0.2, stern: 0.1, sheer: 0.3, transom: 0.4 }), '#1e2329', { to: '#2b3139' });
    // the white strake with its painted gun ports
    p.add(hullGeo(L * 0.985, B * 1.03, 0.05, { bow: 0.2, stern: 0.1, sheer: 0, transom: 0.4 }), '#f2efe6', { at: [0, 0.2, 0] });
    for (let i = 0; i < 11; i++) {
      const gx = -1.12 + i * 0.2;
      for (const s of [-1, 1]) p.add(G.box(0.05, 0.03, 0.006), '#1e2329', { at: [gx, 0.225, s * 0.217] });
    }
    p.add(G.box(L * 0.74, 0.02, B * 0.84), '#c8ad84', { at: [-0.06, 0.305, 0] });
    for (const s of [-1, 1]) p.add(G.box(L * 0.8, 0.03, 0.012), '#f2efe6', { at: [-0.04, 0.315, s * B * 0.43] });
    // deck houses and the funnel
    p.add(G.box(0.4, 0.1, 0.26, { base: true }), '#efe9dc', { at: [-0.95, 0.29, 0] });
    p.add(G.box(0.28, 0.08, 0.22, { base: true }), '#efe9dc', { at: [0.3, 0.29, 0] });
    p.add(G.cyl(0.045, 0.05, 0.28, 10, { base: true }), '#d9a441', { at: [-0.32, 0.29, 0] });
    p.add(G.cyl(0.048, 0.048, 0.05, 10, { base: true }), '#1e2329', { at: [-0.32, 0.55, 0] });
    // three masts with their yards and furled sails
    const masts = [[0.82, 1.7], [0.0, 1.86], [-0.74, 1.6]];
    for (const [mx, mh] of masts) {
      p.add(G.cyl(0.016, 0.026, mh, 8, { base: true }), '#c9a46a', { at: [mx, 0.29, 0] });
      p.add(G.box(0.1, 0.015, 0.16), '#3a2e24', { at: [mx, 0.29 + mh * 0.45, 0] });
      const nY = mx < -0.5 ? 3 : 4;
      for (let k = 0; k < nY; k++) {
        const yy = 0.29 + mh * (0.32 + k * 0.17);
        const half = 0.36 - k * 0.07;
        p.add(G.cyl(0.008, 0.008, half * 2, 5), '#3a2e24', { at: [mx, yy, 0], rot: [PI / 2, 0, 0] });
        p.add(G.cyl(0.022, 0.022, half * 1.8, 6), '#f3eee2', { at: [mx + 0.01, yy - 0.025, 0], rot: [PI / 2, 0, 0] });
      }
      // shrouds
      for (const s of [-1, 1]) rod(p, [mx, 0.29 + mh * 0.85, 0], [mx - 0.08, 0.27, s * 0.22], 0.003, 0.003, '#2d2a26', 'matte', 3);
    }
    // gaff on the mizzen with its spanker furled
    rod(p, [-0.74, 0.62, 0], [-1.3, 0.55, 0], 0.008, 0.008, '#3a2e24', 'matte', 5);
    // bowsprit, jib boom and stays
    rod(p, [1.3, 0.38, 0], [1.95, 0.6, 0], 0.016, 0.008, '#c9a46a', 'matte', 6);
    rod(p, [0.82, 0.29 + 1.7, 0], [1.95, 0.6, 0], 0.003, 0.003, '#2d2a26', 'matte', 3);
    rod(p, [0.0, 0.29 + 1.86, 0], [0.82, 0.29 + 1.7 * 0.8, 0], 0.003, 0.003, '#2d2a26', 'matte', 3);
    rod(p, [-0.74, 0.29 + 1.6, 0], [0.0, 0.29 + 1.86 * 0.8, 0], 0.003, 0.003, '#2d2a26', 'matte', 3);
    // the ensign at the stern, celeste and white
    p.add(G.cyl(0.006, 0.006, 0.36, 4, { base: true }), '#d8d8d8', { at: [-1.42, 0.3, 0], rot: [0, 0, 0.5] });
    for (let k = 0; k < 3; k++) p.add(G.box(0.16, 0.035, 0.005), k === 1 ? '#ffffff' : '#74acdf', { at: [-1.62, 0.6 - k * 0.035, 0] });
    // the gangway to the quay
    p.add(G.box(0.08, 0.012, 0.3), '#8b8f94', { at: [0.1, 0.35, -0.25], rot: [0.55, 0, 0], mat: 'metal' });
    for (const dx of [-0.04, 0.04]) p.add(G.box(0.006, 0.04, 0.3), '#c9ced2', { at: [0.1 + dx, 0.38, -0.25], rot: [0.55, 0, 0], mat: 'metal' });
  });
}

// A glass tower of Puerto Madero. o: round, crown, tint.
function tower(b, x, z, w, dd, h, o = {}) {
  const g0 = o.tint || '#2d5d8a';
  const g1 = o.tint2 || '#7fb2da';
  b.add(G.box(w + 0.24, 0.14, dd + 0.24, { base: true }), '#d8d5ce', { at: [x, Y, z], to: '#ebe8e1' });
  const y0 = Y + 0.14;
  if (o.round) b.add(G.cyl(w / 2, w / 2, h, 20, { base: true }), g0, { at: [x, y0, z], scale: [1, 1, dd / w], mat: 'paint', to: g1 });
  else b.add(G.box(w, h, dd, { base: true }), g0, { at: [x, y0, z], mat: 'paint', to: g1 });
  // a glazed lobby, then floor lines every few storeys
  b.add(G.box(w + 0.02, 0.2, dd + 0.02, { base: true }), '#2c3a46', { at: [x, y0, z], scale: o.round ? [0.96, 1, 0.96] : 1, mat: 'paint' });
  const n = Math.floor(h / 0.3);
  for (let i = 1; i < n; i++) {
    const yy = y0 + i * 0.3;
    if (o.round) b.add(G.cyl(w / 2 + 0.006, w / 2 + 0.006, 0.012, 20), '#b9cad6', { at: [x, yy, z], scale: [1, 1, dd / w] });
    else b.add(G.box(w + 0.012, 0.012, dd + 0.012), '#b9cad6', { at: [x, yy, z] });
  }
  // slim mullions on the square ones
  if (!o.round) {
    for (let i = 1; i < 6; i++) b.add(G.box(0.01, h, 0.012, { base: true }), '#c6d4de', { at: [x - w / 2 + (w * i) / 6, y0, z + dd / 2 + 0.004] });
    for (let i = 1; i < 4; i++) b.add(G.box(0.012, h, 0.01, { base: true }), '#a9bccb', { at: [x + w / 2 + 0.004, y0, z - dd / 2 + (dd * i) / 4] });
  }
  const yt = y0 + h;
  if (o.crown === 'slant') {
    b.add(section([[dd / 2, 0], [-dd / 2, 0], [-dd / 2, 0.28]], w), g1, { at: [x, yt, z], mat: 'paint', to: '#d8e8f3' });
    b.add(G.box(w + 0.02, 0.03, dd + 0.02, { base: true }), '#dfe6ea', { at: [x, yt - 0.01, z] });
  }
  else if (o.crown === 'mast') {
    b.add(G.box(w * 0.6, 0.12, dd * 0.6, { base: true }), '#dfe4e8', { at: [x, yt, z] });
    b.add(G.cyl(0.01, 0.016, 0.42, 5, { base: true }), '#9aa2a8', { at: [x, yt + 0.12, z], mat: 'metal' });
    b.add(G.sphere(0.02, 6, 5), '#ff5a4a', { at: [x, yt + 0.55, z], mat: 'glow' });
  } else {
    b.add(G.box(w + 0.03, 0.06, dd + 0.03, { base: true }), '#e9eef1', { at: [x, yt, z], scale: o.round ? [1, 1, 1] : 1 });
    b.add(G.box(w * 0.5, 0.1, dd * 0.5, { base: true }), '#c9ced2', { at: [x, yt + 0.06, z] });
  }
  return [x - w / 2 - 0.12, x + w / 2 + 0.12, z - dd / 2 - 0.12, z + dd / 2 + 0.12];
}

// ---------- ground painting for the landmark band ----------

const GX0 = -10;
const GX1 = 23;
const GZ0 = -7.5;
const GZ1 = -0.5;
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
    const rect = (x0, x1, z0, z1, fill) => {
      c.fillStyle = fill;
      c.fillRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));
    };
    const asphalt = (x0, x1, z0, z1) => {
      rect(x0 - 0.06, x1 + 0.06, z0 - 0.06, z1 + 0.06, '#eee8db');
      rect(x0, x1, z0, z1, '#4b4e55');
      for (let i = 0; i < ((x1 - x0) * (z1 - z0) * 90) | 0; i++) {
        c.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.1)';
        c.fillRect(X(x0) + rng() * (X(x1) - X(x0)), Z(z0) + rng() * (Z(z1) - Z(z0)), 2, 2);
      }
    };
    const grass = (x0, x1, z0, z1) => {
      rect(x0 - 0.05, x1 + 0.05, z0 - 0.05, z1 + 0.05, '#efe8d8');
      const g = c.createLinearGradient(0, Z(z0), 0, Z(z1));
      g.addColorStop(0, '#6ba352');
      g.addColorStop(1, '#7cb35e');
      c.fillStyle = g;
      c.fillRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));
      for (let i = 0; i < ((x1 - x0) * (z1 - z0) * 260) | 0; i++) {
        c.fillStyle = rng() > 0.5 ? 'rgba(200,240,150,0.18)' : 'rgba(30,70,20,0.16)';
        c.fillRect(X(x0) + rng() * (X(x1) - X(x0)), Z(z0) + rng() * (Z(z1) - Z(z0)), 2, 2);
      }
    };

    // Avenida 9 de Julio running away behind the obelisk, and the cross streets
    asphalt(5.55, 7.45, -7.5, -3.75);
    c.fillStyle = '#e8c94f';
    c.fillRect(X(6.5) - 3, Z(-7.5), 2, Z(-4.2) - Z(-7.5));
    c.fillRect(X(6.5) + 1, Z(-7.5), 2, Z(-4.2) - Z(-7.5));
    c.fillStyle = '#f2f0e8';
    for (const lx of [6.03, 6.97]) for (let z = -7.4; z < -4.3; z += 0.5) c.fillRect(X(lx) - 1, Z(z), 2.5, 0.26 * GU);
    for (let x = 5.68; x < 7.4; x += 0.2) c.fillRect(X(x), Z(-4.15), 0.1 * GU, 0.3 * GU);
    asphalt(-10, 0.4, -4.05, -3.35);
    asphalt(12.6, 23, -4.65, -4.05);
    for (let x = -9.8; x < 0.3; x += 0.6) rect(x, x + 0.3, -3.72, -3.68, '#f2f0e8');
    for (let x = 12.8; x < 23; x += 0.6) rect(x, x + 0.3, -4.37, -4.33, '#f2f0e8');

    // Plaza de la Republica: rings of pale and terracotta paving
    const [ox, oz, orr] = data.ob;
    const ring = (rx, color, lw) => {
      c.strokeStyle = color;
      c.lineWidth = lw;
      c.beginPath();
      c.ellipse(X(ox), Z(oz), rx * GU, rx * 0.8 * GU, 0, 0, PI * 2);
      c.stroke();
    };
    c.fillStyle = '#e7dfce';
    c.beginPath();
    c.ellipse(X(ox), Z(oz), orr * GU, orr * 0.8 * GU, 0, 0, PI * 2);
    c.fill();
    ring(orr, 'rgba(176,128,104,0.75)', 5);
    ring(orr * 0.9, 'rgba(176,128,104,0.4)', 2.5);
    c.strokeStyle = 'rgba(150,120,95,0.28)';
    c.lineWidth = 1.5;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * PI * 2;
      c.beginPath();
      c.moveTo(X(ox) + Math.cos(a) * orr * 0.8 * GU, Z(oz) + Math.sin(a) * orr * 0.64 * GU);
      c.lineTo(X(ox) + Math.cos(a) * orr * GU, Z(oz) + Math.sin(a) * orr * 0.8 * GU);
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
    const cobbles = (x0, x1, z0, z1, rad) => {
      c.save();
      c.beginPath();
      c.roundRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0), rad);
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
    };
    {
      const [x0, x1, z0, z1] = data.boca;
      cobbles(x0, x1, z0, z1, 14);
      c.strokeStyle = '#efe8d8';
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0), 14);
      c.stroke();
    }

    // the gardens of the Palacio de Aguas Corrientes
    {
      const [x0, x1, z0, z1] = data.aguas;
      grass(x0, x1, z0, z1);
      rect((x0 + x1) / 2 - 0.25, (x0 + x1) / 2 + 0.25, z0, z1, '#e3d6bd');
    }
    // the park round Floralis Generica: lawn, and paths radiating from the pool
    {
      const [fx, fz] = data.flor;
      c.fillStyle = '#efe8d8';
      c.beginPath();
      c.arc(X(fx), Z(fz), 1.62 * GU, 0, PI * 2);
      c.fill();
      c.fillStyle = '#72aa57';
      c.beginPath();
      c.arc(X(fx), Z(fz), 1.56 * GU, 0, PI * 2);
      c.fill();
      for (let i = 0; i < 1400; i++) {
        const a = rng() * PI * 2;
        const r = Math.sqrt(rng()) * 1.55 * GU;
        c.fillStyle = rng() > 0.5 ? 'rgba(200,240,150,0.2)' : 'rgba(30,70,20,0.16)';
        c.fillRect(X(fx) + Math.cos(a) * r, Z(fz) + Math.sin(a) * r, 2, 2);
      }
      c.strokeStyle = '#e8dfcc';
      c.lineWidth = 0.16 * GU;
      for (let i = 0; i < 4; i++) {
        const a = 0.6 + (i * PI) / 2;
        c.beginPath();
        c.moveTo(X(fx) + Math.cos(a) * 1.0 * GU, Z(fz) + Math.sin(a) * 1.0 * GU);
        c.lineTo(X(fx) + Math.cos(a) * 1.6 * GU, Z(fz) + Math.sin(a) * 1.6 * GU);
        c.stroke();
      }
    }
    // Puerto Madero: brick-paved quays and the crane rails
    {
      const [x0, x1, z0, z1] = data.quay;
      rect(x0, x1, z0, z1, '#b98a74');
      c.strokeStyle = 'rgba(90,50,40,0.25)';
      c.lineWidth = 1;
      for (let z = z0; z < z1; z += 0.07) {
        c.beginPath();
        c.moveTo(X(x0), Z(z));
        c.lineTo(X(x1), Z(z));
        c.stroke();
      }
      for (const rz of data.rails) {
        rect(x0, x1, rz - 0.012, rz + 0.012, '#555a60');
        rect(x0, x1, rz - 0.004, rz + 0.004, '#a8adb2');
      }
    }

    // soft contact shadows around every building
    c.save();
    c.shadowColor = 'rgba(52,38,26,0.55)';
    c.shadowBlur = 16;
    c.fillStyle = 'rgba(70,56,44,0.5)';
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

// ---------- the field: boats, petals, rails ----------

// Places sub-assemblies on the water: frame along x (bow at +x), turned by r.
function boatAt(b, x, y, z, r, s, fn) {
  b.sub({ at: [x, y, z], rot: [0, r, 0], scale: s }, fn);
}

const HULLS = {};
function hull(key, L, B, H, o) {
  if (!HULLS[key]) HULLS[key] = hullGeo(L, B, H, o);
  return HULLS[key];
}

function yacht(p, k) {
  const cols = ['#f4f3ee', '#f4f3ee', '#1f3550', '#f4f3ee', '#8a2f2c'];
  const hc = cols[k % cols.length];
  p.add(hull('yacht', 0.92, 0.26, 0.13, { bow: 0.35, stern: 0.06, sheer: 0.15, transom: 0.25, seg: 6 }), hc, { at: [0, -0.04, 0], mat: 'paint' });
  p.add(G.box(0.62, 0.012, 0.18), '#c09566', { at: [-0.04, 0.095, 0] });
  p.add(G.box(0.3, 0.06, 0.15, { base: true }), '#f1ede2', { at: [0.02, 0.09, 0] });
  p.add(G.box(0.2, 0.025, 0.152), '#2c3a48', { at: [0.02, 0.125, 0] });
  // mast, boom, sail cover and forestay
  p.add(G.cyl(0.006, 0.009, 0.92, 5, { base: true }), '#d9dde0', { at: [0.1, 0.09, 0] });
  p.add(G.cyl(0.006, 0.006, 0.36, 4), '#d9dde0', { at: [-0.08, 0.2, 0], rot: [0, 0, PI / 2] });
  p.add(G.cyl(0.02, 0.016, 0.32, 4), k % 2 ? '#2f5f9a' : '#e0d6c0', { at: [-0.08, 0.22, 0], rot: [0, 0, PI / 2] });
  rod(p, [0.1, 1.0, 0], [0.46, 0.1, 0], 0.003, 0.003, '#c9ced2', 'matte', 3);
}

function launch(p, k) {
  const hc = ['#f2efe6', '#a86b3c', '#1f4f6e'][k % 3];
  p.add(hull('launch', 0.72, 0.22, 0.12, { bow: 0.4, stern: 0.05, sheer: 0.2, transom: 0.2 }), hc, { at: [0, -0.04, 0], mat: 'paint' });
  p.add(G.box(0.5, 0.01, 0.16), '#b88a5e', { at: [-0.06, 0.08, 0] });
  p.add(G.box(0.22, 0.08, 0.15, { base: true }), '#f4f1e8', { at: [0.04, 0.08, 0] });
  p.add(G.box(0.16, 0.03, 0.152), '#2f3f4e', { at: [0.06, 0.13, 0], mat: 'paint' });
  p.add(G.box(0.26, 0.012, 0.18), k % 2 ? '#2f5a47' : '#d9cdb0', { at: [-0.12, 0.19, 0] });
  for (const sz of [-1, 1]) p.add(G.box(0.008, 0.1, 0.008, { base: true }), '#d0d4d8', { at: [-0.24, 0.085, sz * 0.08] });
  // two passengers
  for (const [px, c] of [[-0.12, '#d9433f'], [-0.2, '#2e6fb7']]) {
    p.add(G.cyl(0.018, 0.022, 0.06, 5, { base: true }), c, { at: [px, 0.08, 0.03] });
    p.add(G.ico(0.017, 0), '#e8b998', { at: [px, 0.16, 0.03] });
  }
  // a wake
  p.add(G.box(0.36, 0.004, 0.12), '#d9ecf2', { at: [-0.5, 0.0, 0], mat: 'paint' });
}

function rowingEight(p) {
  p.add(G.box(1.7, 0.035, 0.07), '#f1ece0', { at: [0, 0.02, 0], mat: 'paint' });
  p.add(G.cone(0.035, 0.18, 4), '#f1ece0', { at: [0.94, 0.02, 0], rot: [0, 0, -PI / 2], scale: [1, 1, 0.5], mat: 'paint' });
  p.add(G.cone(0.035, 0.14, 4), '#f1ece0', { at: [-0.92, 0.02, 0], rot: [0, 0, PI / 2], scale: [1, 1, 0.5], mat: 'paint' });
  for (let i = 0; i < 8; i++) {
    const x = -0.62 + i * 0.16;
    p.add(G.box(0.04, 0.07, 0.05, { base: true }), '#2e6fb7', { at: [x, 0.03, 0] });
    p.add(G.ico(0.018, 0), '#e2b190', { at: [x - 0.005, 0.12, 0] });
    const s = i % 2 ? 1 : -1;
    p.add(G.box(0.012, 0.006, 0.5), '#e8e3d6', { at: [x - 0.04, 0.05, s * 0.25], rot: [0, s * 0.35, s * -0.12] });
    p.add(G.box(0.05, 0.004, 0.03), '#2e6fb7', { at: [x - 0.12, 0.012, s * 0.46], rot: [0, s * 0.35, 0] });
  }
  p.add(G.sphere(0.017, 5, 4), '#e2b190', { at: [0.72, 0.07, 0] });
  p.add(G.box(1.2, 0.003, 0.05), '#dff0f5', { at: [-1.4, 0.0, 0], mat: 'paint' });
}

function buoy(b, x, y, z, red) {
  b.add(G.cyl(0.045, 0.05, 0.06, 8, { base: true }), red ? '#d9433f' : '#f0bd2a', { at: [x, y - 0.02, z], mat: 'paint' });
  b.add(G.cone(0.035, 0.08, 8, { base: true }), red ? '#d9433f' : '#f0bd2a', { at: [x, y + 0.04, z], mat: 'paint' });
  b.add(G.box(0.07, 0.015, 0.07), '#f4f3ee', { at: [x, y + 0.03, z] });
}

// Puerto Madero's dock, two units wide, in one texture. Top half: the face of
// the dock wall, as tall as the drop from the quay to below the water:
// courses of old red brick between granite piers, a granite plinth stained
// green at the waterline, and an iron mooring ring with its rust streak.
// Bottom half: the paving of a quay, one row deep: worn brick setts between
// bands of granite along both edges.
let DOCK_WALL = null;
function dockWallTex() {
  if (DOCK_WALL) return DOCK_WALL;
  DOCK_WALL = canvasTex(512, 256, (c, w) => {
    const h = 128;
    const rng = mulberry(77);
    quayPaving(c, w, rng);
    c.fillStyle = '#d6cfc4';
    c.fillRect(0, 0, w, h);
    // brick, English bond, darker and damper towards the water
    const top = 6;
    const plinth = 96;
    const ch = 9;
    for (let j = 0; top + j * ch < plinth; j++) {
      const y = top + j * ch;
      const bw = j % 2 ? 22 : 11;
      for (let x = -(j % 3) * 4; x < w; x += bw) {
        const v = rng();
        const damp = (y / plinth) * 0.25;
        const r = 168 - v * 40 - damp * 120;
        const g = 76 - v * 22 - damp * 50;
        const bl = 52 - v * 16 - damp * 30;
        c.fillStyle = `rgb(${r | 0},${g | 0},${bl | 0})`;
        c.fillRect(x + 1, y + 1, bw - 2, ch - 2);
        if (rng() < 0.15) {
          c.fillStyle = 'rgba(40,15,10,0.25)';
          c.fillRect(x + 1, y + 1, bw - 2, 2);
        }
      }
    }
    // granite piers every two units, and a capping course under the coping
    const granite = (x, y, gw, gh, k) => {
      const v = 150 + rng() * 30 - k;
      c.fillStyle = `rgb(${v | 0},${(v - 3) | 0},${(v - 8) | 0})`;
      c.fillRect(x + 1, y + 1, gw - 2, gh - 2);
      c.fillStyle = 'rgba(255,255,255,0.12)';
      c.fillRect(x + 1, y + 1, gw - 2, 2);
    };
    for (let i = 0; i < 6; i++) granite(-12, top + i * 15, 24 + (i % 2) * 8, 15, 0);
    for (let i = 0; i < 6; i++) granite(500 - (i % 2) * 8, top + i * 15, 24, 15, 0);
    for (let x = 0; x < w; x += 32) granite(x, 0, 32, top + 2, -10);
    // the granite plinth, wet and weedy at the waterline
    for (let x = -10; x < w; x += 40) granite(x, plinth, 40, 16, 20);
    for (let x = 6; x < w; x += 40) granite(x, plinth + 16, 40, 16, 50);
    const g = c.createLinearGradient(0, plinth + 6, 0, h);
    g.addColorStop(0, 'rgba(40,70,50,0)');
    g.addColorStop(0.45, 'rgba(46,82,52,0.55)');
    g.addColorStop(1, 'rgba(20,40,36,0.85)');
    c.fillStyle = g;
    c.fillRect(0, plinth, w, h - plinth);
    // weep holes with their stains
    for (const x of [140, 380]) {
      c.fillStyle = 'rgba(30,20,15,0.8)';
      c.fillRect(x, 70, 8, 6);
      c.fillStyle = 'rgba(60,70,50,0.25)';
      c.fillRect(x + 1, 76, 6, 20);
    }
    // mooring rings: an iron plate, the ring hanging from its eye, and rust below
    for (const x of [64, 320]) {
      c.fillStyle = 'rgba(120,60,30,0.3)';
      c.fillRect(x - 4, 30, 8, 60);
      c.fillStyle = '#2a2d31';
      c.fillRect(x - 9, 14, 18, 14);
      c.strokeStyle = '#1d2024';
      c.lineWidth = 3.5;
      c.beginPath();
      c.arc(x, 38, 11, 0, PI * 2);
      c.stroke();
      c.strokeStyle = 'rgba(200,200,200,0.35)';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, 38, 11, PI * 1.1, PI * 1.6);
      c.stroke();
    }
  });
  DOCK_WALL.wrapS = THREE.RepeatWrapping;
  return DOCK_WALL;
}

function quayPaving(c, w, rng) {
  c.save();
  c.translate(0, 128);
  c.fillStyle = '#9c7f70';
  c.fillRect(0, 0, w, 128);
  // brick setts in stretcher bond, running along the quay
  for (let j = 0; j < 13; j++) {
    const y = 15 + j * 7.6;
    for (let x = -(j % 2) * 9; x < w; x += 18) {
      const v = rng();
      const r = 184 - v * 34;
      const g = 140 - v * 30;
      const bl = 120 - v * 26;
      c.fillStyle = `rgb(${r | 0},${g | 0},${bl | 0})`;
      c.fillRect(x + 1, y + 0.8, 16, 6);
    }
  }
  // granite bands along both edges
  for (const y of [0, 114]) {
    for (let x = (y ? 10 : 0) - 20; x < w; x += 26) {
      const v = 168 + rng() * 26;
      c.fillStyle = `rgb(${v | 0},${(v - 4) | 0},${(v - 9) | 0})`;
      c.fillRect(x + 1, y + 1, 24, 12);
    }
  }
  // wear and stains
  for (let i = 0; i < 260; i++) {
    c.fillStyle = rng() > 0.5 ? 'rgba(255,240,225,0.08)' : 'rgba(60,35,25,0.08)';
    c.beginPath();
    c.arc(rng() * w, 14 + rng() * 100, 2 + rng() * 6, 0, PI * 2);
    c.fill();
  }
  c.restore();
}

// petals drifted in a long heap along x
function drift(b, x, z, rx, rz, n, rng, y, keep) {
  for (let i = 0; i < n; i++) {
    const a = rng() * PI * 2;
    const r = Math.pow(rng(), 0.6);
    const px = x + Math.cos(a) * rx * r;
    const pz = z + Math.sin(a) * rz * r;
    if (keep && !keep(px, pz)) continue;
    b.add(PETAL, PETAL_COLS[(rng() * 4) | 0], { at: [px, y + 0.003 + rng() * 0.003, pz], rot: [0, rng() * 3, 0], scale: 0.8 + rng() * 0.8 });
  }
}

// ---------- the Puente de la Mujer ----------
// Calatrava's footbridge: a slim white deck with a timber walkway, and one
// white mast leaning hard out over the water with its harp of cables. The mast
// stands on a round pier beside the deck and leans away from it, so nothing
// rises over the walkway.

function puenteMujer(b, box) {
  const { x0, x1, z0, z1 } = box;
  const W = x1 - x0;
  const L = z1 - z0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const P = PAVE_H;
  const white = '#f3f4f1';
  const whiteLo = '#c9cfd4';
  // the steel box girder under the deck, tapering to a keel
  const girder = G.extrude([[-W / 2 + 0.05, 0], [W / 2 - 0.05, 0], [W / 2 - 0.32, -0.15], [-W / 2 + 0.32, -0.15]], L + 0.02);
  b.add(girder, whiteLo, { at: [cx, P - 0.035, cz], to: white });
  // the deck plate and the pale timber walkway, flush at PAVE_H
  b.add(G.box(W, 0.035, L, { base: true }), white, { at: [cx, P - 0.035, cz] });
  b.add(G.box(W - 0.14, 0.004, L, { base: true }), '#cfa877', { at: [cx, P - 0.003, cz] });
  const n = Math.round(L / 0.1);
  for (let i = 1; i < n; i++) b.add(G.box(W - 0.14, 0.003, 0.01, { base: true }), '#9c7a52', { at: [cx, P, z0 + (L * i) / n] });
  b.add(G.box(0.03, 0.003, L, { base: true }), '#eef0ee', { at: [cx, P, cz] });
  // white edge beams with a line of lights, and low open railings
  for (const s of [-1, 1]) {
    const ex = cx + s * (W / 2 - 0.035);
    b.add(G.box(0.07, 0.04, L, { base: true }), white, { at: [ex, P, cz], mat: 'paint' });
    b.add(G.box(0.012, 0.012, L), '#eaf7ff', { at: [ex - s * 0.04, P + 0.008, cz], mat: 'glow' });
    // a fin on the outer face, as on the real deck
    b.add(G.box(0.02, 0.14, L, { base: true }), white, { at: [cx + s * (W / 2 + 0.01), P - 0.12, cz], mat: 'paint' });
    const np = Math.round(L / 0.24);
    for (let i = 0; i <= np; i++) b.add(G.box(0.012, 0.14, 0.012, { base: true }), '#e9ecef', { at: [ex, P + 0.04, z0 + 0.02 + ((L - 0.04) * i) / np], mat: 'metal' });
    b.add(G.cyl(0.011, 0.011, L, 6), '#f6f7f5', { at: [ex, P + 0.185, cz], rot: [PI / 2, 0, 0], mat: 'paint' });
    b.add(G.cyl(0.004, 0.004, L, 4), '#b9c0c6', { at: [ex, P + 0.11, cz], rot: [PI / 2, 0, 0], mat: 'metal' });
  }
  // the round pier and the stub that ties it to the deck
  const px = x1 + 0.34;
  const pz = z1 - Math.min(0.36, L * 0.18);
  b.add(G.cyl(0.29, 0.31, P - WATER_H + 0.1, 24, { base: true }), '#e3e5e2', { at: [px, WATER_H - 0.1, pz], to: white });
  b.add(G.cyl(0.33, 0.33, 0.04, 24, { base: true }), white, { at: [px, P - 0.04, pz], mat: 'paint' });
  b.add(G.box(0.36, 0.06, 0.4, { base: true }), white, { at: [x1 + 0.1, P - 0.06, pz] });
  b.add(G.torus(0.31, 0.012, 4, 24), '#eaf7ff', { at: [px, P - 0.02, pz], rot: [PI / 2, 0, 0], mat: 'glow' });
  // the mast: leaning 39 degrees from the horizontal, out and a little back
  const elev = (39 * PI) / 180;
  const yaw = 0.32;
  const Lm = 3.1;
  const dir = [Math.cos(elev) * Math.cos(yaw), Math.sin(elev), -Math.cos(elev) * Math.sin(yaw)];
  const base = [px, P, pz];
  const at = (u) => [base[0] + dir[0] * Lm * u, base[1] + dir[1] * Lm * u, base[2] + dir[2] * Lm * u];
  b.add(G.sphere(0.07, 12, 8), white, { at: [px, P + 0.02, pz], mat: 'paint' });
  rod(b, base, at(0.35), 0.06, 0.055, white, 'paint', 10);
  rod(b, at(0.35), at(0.75), 0.055, 0.038, white, 'paint', 10);
  rod(b, at(0.75), at(1), 0.038, 0.01, white, 'paint', 8);
  // the harp of cables: higher on the mast, further along the deck
  const nc = 9;
  for (let i = 0; i < nc; i++) {
    const k = i / (nc - 1);
    const m = at(0.3 + 0.66 * k);
    const dz = lerp(z1 - 0.25, z0 + 0.25, k);
    rod(b, m, [x1 - 0.03, P + 0.04, dz], 0.007, 0.007, '#f4f6f7', 'paint', 4);
    b.add(G.box(0.03, 0.03, 0.03), whiteLo, { at: [x1 - 0.03, P + 0.04, dz] });
  }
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

const DRAW_FLAG = (c, w, h) => {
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

// A tiny car or black-and-yellow taxi for the streets of the band; runs along x
// unless turned.
function tinyCar(b, x, z, rot, paint) {
  const taxi = paint === 'taxi';
  const body = taxi ? '#1d1f23' : paint;
  b.sub({ at: [x, Y, z], rot: [0, rot, 0] }, (p) => {
    p.add(G.box(0.36, 0.08, 0.17, { base: true }), body, { at: [0, 0.03, 0], mat: 'paint' });
    p.add(G.box(0.2, 0.07, 0.15, { base: true }), taxi ? '#f6c81f' : '#2b3a48', { at: [-0.02, 0.11, 0], mat: 'paint' });
    for (const sx of [-0.11, 0.11]) p.add(G.box(0.06, 0.05, 0.18, { base: true }), '#1a1a1a', { at: [sx, 0, 0] });
  });
}

// A tiny porteño or visitor, for squares and quays.
function folk(b, x, z, rng, y = Y) {
  const shirts = ['#d9433f', '#2e6fb7', '#f2c12e', '#f4f1e8', '#3f8a5a', '#e27a9a', '#5a4f8f', '#e8823a'];
  const legs = ['#2b3542', '#3e4a5c', '#6b5a48', '#1f2328'];
  const h = 0.9 + rng() * 0.2;
  b.add(G.cyl(0.02, 0.017, 0.11 * h, 5, { base: true }), legs[(rng() * legs.length) | 0], { at: [x, y, z] });
  b.add(G.cyl(0.022, 0.026, 0.1 * h, 5, { base: true }), shirts[(rng() * shirts.length) | 0], { at: [x, y + 0.11 * h, z] });
  b.add(G.sphere(0.02, 5, 4), ['#e8b998', '#c98f6a', '#8a5a3c'][(rng() * 3) | 0], { at: [x, y + 0.235 * h, z] });
}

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
    water: '#3b7d8c',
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

  // The landmark band. Front row, left to right: the Casa Rosada on the Plaza
  // de Mayo, the Obelisco, Caminito. Behind them the Biblioteca Nacional,
  // Floralis Generica and the Palacio de Aguas Corrientes; Puerto Madero's
  // cranes and warehouses, the far bank of the dock in the field, fill the
  // east wing and its glass towers the skyline; Belle Epoque blocks dress the
  // west wing.
  build() {
    const b = new Bake();
    const f = new Facades();
    const rng = mulberry(505);
    const object = new THREE.Group();
    object.name = 'buenosaires-band';
    const foot = [];
    const trees = [];
    const OB = [OBX, -2.4];

    const jac = (x, z, s, o) => {
      jacaranda(b, x, z, s, rng, { spray: '#d5c5f9', ...o });
      trees.push([x, z, 0.75 * s, true]);
    };
    const tip = (x, z, s, o) => {
      tipa(b, x, z, s, rng, o);
      trees.push([x, z, 0.75 * s, false]);
    };

    // ----- the front row -----
    casaRosada(b, 2.6, -1.75, rng);
    foot.push([0.42, 4.78, -3.25, -1.62]);
    b.sub({ at: [OB[0], 0, OB[1]], scale: [0.86, 1, 0.86] }, (p) => obelisco(p, 0, 0, rng));
    topiaryBA(b, OB[0], -1.02, rng);
    foot.push(...caminito(b, rng));

    // ----- the heroes behind -----
    foot.push(biblioteca(b, 2.1, -5.0));
    const FL = [4.68, -4.3];
    floralis(b, FL[0], FL[1]);
    foot.push(aguasCorrientes(b, f, 10.25, -4.85));

    // ----- Puerto Madero -----
    // The dock itself is the water in the playing field; here is its far bank:
    // the brick-paved dockside with the yellow cranes on their rails, and the
    // row of red-brick warehouses looking out over the avenue to the water.
    crane(b, 13.2, QZ, -2.5);
    crane(b, 16.9, QZ, -0.62);
    crane(b, 19.75, QZ, -2.62);
    crane(b, 22.5, QZ, -0.5);
    foot.push(warehouse(b, f, 12.85, 15.45, WZ, 1.0, {}));
    foot.push(warehouse(b, f, 15.75, 18.65, WZ, 1.0, { towerLeft: true, awning: '#7a2f2a' }));
    foot.push(warehouse(b, f, 18.95, 22.6, WZ, 1.0, { awning: '#1f4a6b' }));
    // the glass towers on the skyline
    foot.push(tower(b, 8.9, -6.6, 0.8, 0.6, 2.3, { crown: 'slant' }));
    foot.push(tower(b, 10.2, -6.4, 0.8, 0.8, 2.45, { round: true, tint: '#2f6f86', tint2: '#86c3cf' }));
    foot.push(tower(b, 11.6, -6.6, 0.85, 0.6, 2.2, { crown: 'mast', tint: '#7a9fb7', tint2: '#d0e1ec' }));
    foot.push(tower(b, 13.4, -5.6, 0.9, 0.8, 2.8, { crown: 'slant' }));
    foot.push(tower(b, 14.9, -5.3, 0.8, 0.8, 3.0, { round: true, tint: '#557fa6', tint2: '#aacbe5' }));
    foot.push(tower(b, 16.4, -5.8, 1.0, 0.7, 2.7, { crown: 'mast', tint: '#4b5966', tint2: '#9aa9b6' }));
    foot.push(tower(b, 18.0, -5.4, 0.9, 0.8, 3.0, {}));
    foot.push(tower(b, 19.6, -5.9, 0.8, 0.8, 2.6, { round: true, tint: '#5f8fb8', tint2: '#b8d4ea' }));
    foot.push(tower(b, 21.2, -5.5, 1.0, 0.8, 2.9, { crown: 'slant', tint: '#557fa6', tint2: '#aacbe5' }));

    // ----- the west wing: Belle Epoque blocks and the ministry with Evita -----
    const blocks = [
      { x: -2.6, z: -2.1, w: 3.0, d: 1.5, floors: 4, tint: '#efe2c6', cupola: 1, pediment: true },
      { x: -6.3, z: -2.25, w: 3.4, d: 1.7, floors: 4, tint: '#e6e0d4', cupola: -1 },
      { x: -4.9, z: -5.6, w: 4.4, d: 1.2, floors: 4, tint: '#f0dcc8', roof: 'flat' },
      { x: -9.0, z: -5.5, w: 2.6, d: 1.4, floors: 3, tint: '#efe2c6', cupola: 1 },
      { x: 2.6, z: -6.85, w: 3.4, d: 0.9, floors: 3, tint: '#e6e0d4', roof: 'flat' },
    ];
    for (const o of blocks) foot.push(belle(b, f, o));
    const ev = evitaTower(b, f, -0.85, -5.3);
    foot.push(ev.foot);
    object.add(ev.portrait);

    // ----- trees: jacarandas in bloom, a few tipas -----
    jac(-0.45, -1.35, 0.95);
    jac(-4.35, -1.35, 0.95);
    jac(-8.4, -1.4, 1.0);
    tip(-8.6, -3.7, 1.1);
    jac(0.25, -4.1, 1.05);
    jac(4.98, -1.3, 0.85);
    jac(5.35, -5.95, 1.0);
    jac(7.65, -5.95, 1.0);
    jac(5.35, -7.0, 0.95);
    jac(7.65, -7.0, 0.95);
    jac(7.75, -4.45, 1.0);
    jac(12.3, -3.25, 0.9);
    tip(14.1, -4.9, 1.1);
    jac(17.2, -4.9, 1.0);
    tip(20.3, -4.9, 1.05);
    jac(-2.4, -4.6, 0.95);

    // ----- traffic in the streets of the band -----
    const paints = ['taxi', '#c2483e', 'taxi', '#f1ece0', '#2f3f55', 'taxi', '#9aa5b0', '#2f6a5a'];
    for (let i = 0; i < 4; i++) tinyCar(b, 6.1 + (i % 2) * 0.8, -4.6 - i * 0.75, PI / 2, paints[i]);
    for (let i = 0; i < 6; i++) tinyCar(b, -9.4 + i * 1.6 + rng() * 0.4, i % 2 ? -3.55 : -3.85, 0, paints[(i + 3) % paints.length]);
    for (let i = 0; i < 5; i++) tinyCar(b, 13.2 + i * 1.9 + rng() * 0.4, i % 2 ? -4.22 : -4.48, 0, paints[(i + 5) % paints.length]);

    // ----- street furniture and people -----
    for (const [lx, lz] of [[-2.4, -0.8], [-6.4, -0.8], [0.3, -0.78], [8.15, -0.8], [12.55, -0.78], [5.6, -3.4], [7.4, -3.4]]) lamp(b, lx, lz);
    PROPS.bench(b, 3.7, -3.6, { y: Y, rot: -0.4, color: '#2f5a3f' });
    PROPS.bench(b, 5.75, -5.2, { y: Y, rot: PI / 2, color: '#2f5a3f' });
    for (let i = 0; i < 14; i++) folk(b, 0.7 + rng() * 3.8, -0.75 - rng() * 0.45, rng);
    for (let i = 0; i < 8; i++) folk(b, 8.3 + rng() * 4.0, -0.75 - rng() * 0.55, rng);
    for (let i = 0; i < 8; i++) {
      const a = rng() * PI * 2;
      folk(b, OB[0] + Math.cos(a) * (0.75 + rng() * 0.5), OB[1] + Math.sin(a) * (0.6 + rng() * 0.4), rng, Y + 0.05);
    }
    for (let i = 0; i < 16; i++) folk(b, 12.9 + rng() * 9.6, -0.62 - rng() * (-0.75 - WZ), rng);
    for (let i = 0; i < 6; i++) {
      const a = rng() * PI * 2;
      folk(b, FL[0] + Math.cos(a) * 1.05, FL[1] + Math.sin(a) * 1.05, rng);
    }
    for (let i = 0; i < 6; i++) folk(b, 1.3 + rng() * 1.6, -5.0 + (rng() - 0.5) * 0.9, rng);

    object.add(b.build());
    object.add(f.build());

    // painted ground for the whole band
    const gt = groundTex({
      ob: [OB[0], OB[1], 1.6],
      mayo: [0.3, 4.9, -1.72, -0.6],
      boca: [8.2, 12.62, -2.75, -0.6],
      aguas: [8.45, 12.05, -6.0, -2.95],
      flor: [FL[0], FL[1], 1.15],
      quay: [12.6, GX1, WZ - 0.1, -0.5],
      rails: [QZ - 0.18, QZ + 0.18],
      foot,
      trees,
    });
    const gg = new THREE.PlaneGeometry(GX1 - GX0, GZ1 - GZ0);
    gg.rotateX(-PI / 2);
    const gm = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ map: gt, roughness: 0.95 }));
    gm.position.set((GX0 + GX1) / 2, Y + 0.003, (GZ0 + GZ1) / 2);
    gm.receiveShadow = true;
    object.add(gm);

    // life: flags, pigeons, tango
    const flag1 = flag(DRAW_FLAG, { h: 0.8, w: 0.42 });
    flag1.position.set(2.6, Y + 1.62, -2.3);
    object.add(flag1);
    const flag2 = flag(DRAW_FLAG, { h: 1.25, w: 0.5 });
    flag2.position.set(1.15, Y, -1.25);
    object.add(flag2);

    const birds = new Bake();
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
    }
    const flockG = birds.build({ receiveShadow: false });
    flockG.position.set(OB[0], 3.9, OB[1] - 0.3);
    object.add(flockG);

    const tango = tangoCouple();
    tango.position.set(10.3, Y, -1.05);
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

  // The Puente de la Mujer, drawn into the shared field baker.
  feature(f, box, ctx) {
    if (f.id !== 'mujer') return undefined;
    puenteMujer(ctx.bake, box);
    return true;
  },

  // Detail for the playing field. The dock is Puerto Madero: red-brick walls
  // with granite coping, iron bollards and mooring rings, the frigate
  // Sarmiento and the yachts moored in it, and the Puente de la Mujer across.
  // On cells the walker can use there is only flat detail: crane rails in the
  // quays, Metrobus studs. Jacarandas and lamp posts stand in the hedges of
  // the far pavement, where they hide nothing but the band behind.
  field(ctx) {
    const { game, field: F } = ctx;
    const d = F.d;
    const b = ctx.bake;
    const rng = mulberry(9505);
    const object = new THREE.Group();
    object.name = 'buenosaires-field';
    const anim = [];
    const R = game.rows.length;
    const span = (r, m) => [F.x(CENTER - game.half[Math.min(r, game.half.length - 1)]) - 0.5 - m, F.x(CENTER + game.half[Math.min(r, game.half.length - 1)]) + 0.5 + m];
    const mujer = game.features.find((f) => f.id === 'mujer');
    const bb = mujer ? ctx.box(mujer) : null;

    // jacarandas in bloom and lamp posts in the hedges of the far pavement.
    // A tree beside a photo spot leans its trunk away from it, so the crown
    // frames the spot without covering it; none stands on the axis of the
    // Obelisco, whose plaza it would hide.
    const far = game.cells[0];
    const hedge = (c) => far[c] && far[c].style === 'hedge';
    const zH = F.z(0);
    const dep = Math.min(0.62, d * 0.62);
    const cA = CENTER - game.half[0] - 1;
    const cB = CENTER + game.half[0] + 1;
    const treeAt = [];
    let last = -99;
    for (let c = cA; c <= cB; c++) {
      if (!hedge(c) || (!hedge(c - 1) && !hedge(c + 1))) continue;
      if (Math.abs(F.x(c) - OBX) < 1.3 || c - last < 4) continue;
      last = c;
      treeAt.push(c);
      const x = F.x(c) + (hedge(c - 1) ? 0 : 0.22) - (hedge(c + 1) ? 0 : 0.22);
      const tz = zH - dep * 0.15;
      jacaranda(b, x, tz, 0.98 + rng() * 0.08, rng, { trunk: 0.52, blobs: 5, spread: 0.32, lo: true });
      // fallen blossom on the hedge top and on the paving either side of the bed
      for (let i = 0; i < 10; i++) {
        b.add(BLOSSOM, PETAL_COLS[(rng() * 4) | 0], {
          scale: 0.8 + rng() * 0.5,
          at: [x + (rng() - 0.5) * 1.1, PAVE_H + 0.45 + rng() * 0.02, zH + (rng() - 0.5) * dep * 0.6],
          mat: 'flat',
        });
      }
      const bed = dep / 2 + 0.06;
      const keep = (px, pz) => pz > 0.02 && pz < d - 0.02 && Math.abs(pz - zH) > bed && hedge(c + Math.round(px - F.x(c)));
      drift(b, x, zH - bed - 0.05, 0.6, 0.05, 12, rng, PAVE_H, keep);
      drift(b, x, zH + bed + 0.05, 0.6, 0.05, 12, rng, PAVE_H, keep);
    }
    last = -99;
    for (let c = cA; c <= cB; c++) {
      if (!hedge(c) || !hedge(c - 1) || !hedge(c + 1) || c - last < 3) continue;
      if (treeAt.some((t) => Math.abs(t - c) < 2)) continue;
      last = c;
      lamp(b, F.x(c), zH, PAVE_H);
    }

    // crane rails set in the setts of the quays
    for (let r = 0; r < R; r++) {
      const row = game.rows[r];
      const cells = game.cells[r];
      const z0 = r * d;
      const z1 = z0 + d;
      const [xa, xb] = span(r, 1.5);
      if (row.kind === 'safe' && row.style === 'quay') {
        const zc = F.z(r);
        for (const s of [-1, 1]) {
          const rz = zc + s * 0.15;
          b.add(G.box(xb - xa, 0.008, 0.026, { base: true }), '#8f959b', { at: [(xa + xb) / 2, PAVE_H, rz], mat: 'metal' });
          b.add(G.box(xb - xa, 0.003, 0.01, { base: true }), '#3b3d40', { at: [(xa + xb) / 2, PAVE_H + 0.008, rz - s * 0.022] });
        }
      } else if (row.kind === 'lane' && cells[CENTER] && cells[CENTER].style === 'bus') {
        // Metrobus: yellow studs along the outside of the bus lanes
        const bus = (rr) => game.cells[rr] && game.cells[rr][CENTER] && game.cells[rr][CENTER].style === 'bus';
        for (const [edge, s] of [[z0, 1], [z1, -1]]) {
          if (bus(r - s)) continue;
          for (let x = xa; x < xb; x += 0.7) b.add(G.box(0.09, 0.022, 0.045, { base: true }), '#f2c12e', { at: [x, 0, edge + s * 0.07], mat: 'paint' });
        }
      }
    }

    // ----- the dock of Puerto Madero -----
    let w0 = -1;
    let w1 = -1;
    game.rows.forEach((row, i) => {
      if (row.kind !== 'water') return;
      if (w0 < 0) w0 = i;
      w1 = i;
    });
    if (w0 >= 0) {
      const zA = w0 * d;
      const zB = (w1 + 1) * d;
      const len = zB - zA;
      const [xa, xb] = span(w0, 2.5);
      const WY = WATER_H;
      const xm = (xa + xb) / 2;

      // the far dock wall, the one the camera sees: old red brick on a granite
      // plinth, with iron mooring rings; one textured face over the plain wall
      // and the brick-paved quays either side, in the same mesh
      const wallH = PAVE_H - (WATER_H - 0.05);
      const sheet = (g, v0, v1, at, rx) => {
        if (rx) g.rotateX(rx);
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ((xb - xa) / 2) + xa / 2, v0 + uv.getY(i) * (v1 - v0));
        g.translate(at[0], at[1], at[2]);
        return g;
      };
      const parts = [sheet(new THREE.PlaneGeometry(xb - xa, wallH), 0.502, 0.998, [xm, WATER_H - 0.05 + wallH / 2, zA + 0.004])];
      for (const qr of [w0 - 1, w1 + 1]) {
        if (!game.rows[qr] || game.rows[qr].style !== 'quay') continue;
        const [qa, qb] = span(qr, 1.5);
        const pg = new THREE.PlaneGeometry(qb - qa, d);
        const uv = pg.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * ((qb - qa) / (xb - xa)) + (qa - xa) / (xb - xa));
        parts.push(sheet(pg, 0.002, 0.498, [(qa + qb) / 2, PAVE_H + 0.0045, F.z(qr)], -PI / 2));
      }
      const wall = new THREE.Mesh(mergeGeometries(parts, false), new THREE.MeshStandardMaterial({ map: dockWallTex(), roughness: 0.92 }));
      wall.receiveShadow = true;
      wall.name = 'buenosaires-dock';
      object.add(wall);

      // granite coping on both quay edges, jointed, with squat iron bollards
      // standing on its outer edge over the water
      const bollards = [[], []];
      for (const [ze, s, side] of [[zA, 1, 0], [zB, -1, 1]]) {
        b.add(G.box(xb - xa, 0.03, 0.2, { base: true }), '#8d8b86', { at: [xm, PAVE_H, ze - s * 0.03], to: '#b6b2aa' });
        for (let x = Math.ceil(xa / 0.55) * 0.55; x < xb; x += 0.55) b.add(JOINT, '#6a6762', { at: [x, PAVE_H + 0.031, ze - s * 0.03] });
        for (let x = Math.ceil(xa / 2) * 2 + 0.35; x < xb; x += 2) {
          if (bb && x > bb.x0 - 0.2 && x < bb.x1 + 0.75) continue;
          const bz = ze + s * 0.02;
          b.add(G.cyl(0.028, 0.034, 0.055, 6, { base: true }), '#262a2e', { at: [x, PAVE_H + 0.03, bz], mat: 'metal' });
          b.add(G.cyl(0.03, 0.042, 0.024, 6, { base: true }), '#30353a', { at: [x, PAVE_H + 0.085, bz], mat: 'metal' });
          bollards[side].push([x, PAVE_H + 0.075, bz]);
        }
      }
      const line = (p, q) => rod(b, p, q, 0.004, 0.004, '#e3dccb', 'matte', 3);
      const nearest = (side, x) => bollards[side].reduce((a, q) => (!a || Math.abs(q[0] - x) < Math.abs(a[0] - x) ? q : a), null);

      // the frigate Presidente Sarmiento, moored along the far wall beside the bridge
      const FS = 1.22;
      const fz = zA + 0.06 + 0.22 * FS;
      // beside the bridge, slid along until no mast stands in front of a photo spot
      const spotX = game.spots.filter((sp) => sp.row < w0).map((sp) => F.x(sp.col));
      const fx0 = bb ? bb.x0 - 0.35 - 1.95 * FS : xm - 3;
      let fx = fx0;
      for (let k = 0; k < 12; k++) {
        const x = fx0 - k * 0.2;
        if ([0.82, 0, -0.74].every((m) => spotX.every((sx) => Math.abs(x + m * FS - sx) > 0.4))) {
          fx = x;
          break;
        }
      }
      frigate(b, fx, WY - 0.06, fz, FS);
      for (const [px, side] of [[fx + 1.35 * FS, 1], [fx - 1.4 * FS, -1]]) {
        const q = nearest(0, px + side * 0.6);
        if (q) line([px, WY + 0.28, fz - 0.15], q);
      }
      const clear = (x, far) => {
        if (bb && x > bb.x0 - 0.8 && x < bb.x1 + 2.9) return false;
        if (far && x > fx - 2.4 && x < fx + 2.7) return false;
        return true;
      };

      // yachts moored in little groups along both walls, with lines ashore
      let k = 0;
      for (const [zz, rot, off, side] of [[zA + 0.19, 0, 0, 0], [zB - 0.19, PI, 3.2, 1]]) {
        for (let g0 = xa + off; g0 < xb; g0 += 7.5) {
          const n = 2 + ((rng() * 2) | 0);
          for (let i = 0; i < n; i++) {
            const x = g0 + i * 1.08;
            if (!clear(x, !side) || x > xb) continue;
            boatAt(b, x, WY, zz, rot + (rng() - 0.5) * 0.08, 1, (p) => yacht(p, k++));
            const bow = x + (side ? -0.36 : 0.36);
            const q = nearest(side, bow);
            if (q && Math.abs(q[0] - bow) < 0.9) line([bow, WY + 0.1, zz + (side ? 0.06 : -0.06)], q);
          }
          const bx = g0 + n * 1.08 + 0.6;
          if (clear(bx, !side)) buoy(b, bx, WY, zz + (rot ? -0.15 : 0.15), k % 2 === 0);
        }
      }
      // boats under way: launches one way, a rowing eight and a launch the other.
      // Each lane is one baked group that slides and wraps by its period.
      const period = 15;
      const n = Math.ceil((xb - xa) / period) + 1;
      const laneA = new Bake();
      const laneB = new Bake();
      const zLA = zA + Math.max(len * 0.42, 0.06 + 0.44 * FS + 0.25);
      const zLB = zA + len * 0.66;
      for (let i = 0; i < n; i++) {
        const x0 = xa + i * period;
        boatAt(laneA, x0 + 2, WY, zLA, 0, 1, (p) => launch(p, i));
        boatAt(laneB, x0 + 5, WY, zLB, PI, 1, (p) => rowingEight(p));
        boatAt(laneB, x0 + 12, WY, zLB, PI, 1, (p) => launch(p, i + 1));
      }
      const gA = laneA.build();
      const gB = laneB.build();
      gA.name = 'buenosaires-boats-a';
      gB.name = 'buenosaires-boats-b';
      object.add(gA, gB);
      anim.push((t) => {
        gA.position.x = ((t * 0.32) % period) - period;
        gB.position.x = -((t * 0.22) % period);
      });
    }

    return {
      object,
      update(t) {
        for (let i = 0; i < anim.length; i++) anim[i](t);
      },
    };
  },
};
