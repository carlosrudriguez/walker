// Tbilisi at blue hour: Narikala fortress and Kartlis Deda floodlit on the
// Sololaki ridge, the old town tumbling down to the Mtkvari, the Bridge of
// Peace sparkling over the river and Sameba cathedral glowing on its hill.

import { THREE, Bake, G, PROPS, canvasTex, flag, mulberry } from '../kit.js';
import { PAVE_H } from '../ground.js';
import { CENTER } from '../../world.js';
import { mergeGeometries } from '../../../vendor/BufferGeometryUtils.js';

const ss = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const gauss = (x, w) => Math.exp(-((x / w) ** 2));

// ---------- the lie of the land ----------

const X0 = -11;
const X1 = 24;
const Z0 = -7.5;
const Z1 = -0.5;
const BASE = 0.3; // street level of the old town, a step above the pavement
const WATER_Y = PAVE_H + 0.03;
const RIV_HALF = 1.0;
const rivX = (z) => 9.35 + 0.4 * Math.sin((z + 1.2) * 0.6);

const KD = { x: 0.8, z: -3.6 }; // Kartlis Deda
const SAM = { x: 12.3, z: -4.3 }; // Sameba
const MET = { x: 10.72, z: -2.68 }; // Metekhi church on its cliff over the river
const VAK = { x: 10.42, z: -2.2 }; // King Vakhtang Gorgasali on horseback
const FS = { x: 2.6, z: -1.18 }; // Freedom Square and the St George column
const OPERA = { x: -1.15, z: -1.27 }; // Opera and Ballet Theatre on Rustaveli Avenue
const PARL = { x: 0.86, z: -1.2 }; // the Parliament's colonnade
const CLK = { x: 7.72, z: -2.12 }; // the leaning clock tower of the puppet theatre
const BATHS = { x: 6.6, z: -1.08 }; // Abanotubani
const BR = { x0: 7.5, x1: 11.1, z: -1.5 }; // Bridge of Peace
const CAB_A = { x: 11.3, z: -1.8 }; // cable car, riverside station
const CAB_B = { x: 2.05, z: -3.95 }; // cable car, ridge station

const crestZ = (x) => -4.9 + 1.25 * gauss(x - 0.8, 1.25) + 0.16 * Math.sin(x * 0.8 + 0.5);
function crestH(x) {
  const h = 2.2 + 0.14 * Math.sin(x * 0.55 + 1.0) - 0.35 * gauss(x - 0.8, 1.3);
  return lerp(h, 1.05, ss(6.9, 8.2, x));
}
const terraceH = (z) => BASE + 0.4 * ss(-1.5, -1.75, z) + 0.4 * ss(-2.5, -2.75, z);

function height(x, z) {
  const rx = rivX(z);
  if (x < rx) {
    const zc = crestZ(x);
    const H = crestH(x);
    const d = z - zc;
    const tH = terraceH(z);
    let h;
    if (d >= 0) h = Math.max(tH, H * (1 - ss(0.4, 1.75, d)));
    else h = H * (1 - 0.6 * ss(0.5, 2.6, -d));
    const rocky = d < 0 ? ss(0.4, 0.9, -d) : ss(0.03, 0.3, h - tH) * ss(0.35, 0.7, d);
    h += rocky * 0.08 * Math.sin(x * 3.3 + z * 2.1) * Math.sin(z * 3.7 - x * 1.9);
    return BASE + (h - BASE) * ss(0, 1.3, rx - RIV_HALF - x);
  }
  let h = BASE;
  h += 0.7 * ss(-3.9, -6.7, z) * ss(10.4, 12.6, x);
  h += 0.3 * ss(2.0, 1.25, Math.hypot(x - SAM.x, (z - SAM.z) * 1.15));
  h += 0.82 * ss(1.15, 0.72, Math.hypot(x - MET.x, (z - MET.z) * 0.85));
  h += 0.45 * ss(18.2, 20.5, x) * ss(-1.6, -1.85, z);
  return BASE + (h - BASE) * ss(0, 0.5, x - rx - RIV_HALF);
}

function cableY(s) {
  const ya = height(CAB_A.x, CAB_A.z) + 0.72;
  const yb = height(CAB_B.x, CAB_B.z) + 0.5;
  return lerp(ya, yb, s) - 0.16 * Math.sin(Math.PI * s);
}
const cableX = (s) => lerp(CAB_A.x, CAB_B.x, s);
const cableZ = (s) => lerp(CAB_A.z, CAB_B.z, s);

// ---------- materials of our own ----------

// Vertex-coloured standard material that also glows with its own colour, for
// floodlit stone. k is how much of the colour is emitted.
function lumMat(k, flat) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, flatShading: !!flat });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(3)};`,
    );
  };
  m.customProgramCacheKey = () => `tbilisi-lum-${k}-${flat ? 1 : 0}`;
  return m;
}

function bakeWith(b, material) {
  const g = b.build();
  for (const m of g.children) m.material = material;
  return g;
}

let GLOW_TEX = null;
function glowTex() {
  if (!GLOW_TEX) {
    GLOW_TEX = canvasTex(64, 64, (c) => {
      const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.22, 'rgba(255,255,255,0.42)');
      gr.addColorStop(0.55, 'rgba(255,255,255,0.1)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr;
      c.fillRect(0, 0, 64, 64);
    });
  }
  return GLOW_TEX;
}

// Additive light quads: soft halos round lamps and pools of light on the ground.
class Lights {
  constructor() {
    this.pos = [];
    this.uv = [];
    this.col = [];
    this.c = new THREE.Color();
    this.zmax = Infinity;
  }

  push(p, color, k) {
    this.c.set(color);
    const u = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(p[i][0], p[i][1], p[i][2]);
      this.col.push(this.c.r * k, this.c.g * k, this.c.b * k);
    }
    this.uv.push(...u);
  }

  // a halo that faces the game camera
  halo(x, y, z, s, color = '#ffc878', k = 0.6) {
    const uy = 0.682 * s;
    const uz = -0.731 * s;
    this.push([[x - s, y - uy, z - uz], [x + s, y - uy, z - uz], [x + s, y + uy, z + uz], [x - s, y + uy, z + uz]], color, k);
  }

  // a pool of light lying on the ground
  pool(x, y, z, s, color = '#ffb866', k = 0.3, sz = s) {
    // squeeze a pool that would spill past the near edge (the band stops at z = -0.5)
    if (z + sz > this.zmax) {
      const z0 = z - sz;
      if (z0 >= this.zmax) return;
      sz = (this.zmax - z0) / 2;
      z = this.zmax - sz;
    }
    this.push([[x - s, y, z + sz], [x + s, y, z + sz], [x + s, y, z - sz], [x - s, y, z - sz]], color, k);
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const tex = glowTex();
    const mesh = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        map: tex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending,
        depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide,
      }),
    );
    mesh.renderOrder = 5;
    return mesh;
  }
}

// ---------- terrain ----------

function terrainMesh(floods, material) {
  const rng = mulberry(8081);
  const pos = [];
  const colr = [];
  const NZ = 28;
  const C = (h) => new THREE.Color(h);
  const cCobble = C('#5f5b70');
  const cWall = C('#8a8299');
  const cRock = C('#746c84');
  const cRockD = C('#4b475e');
  const cScrub = C('#3b5749');
  const cForest = C('#28433f');
  const cLawn = C('#3d6b4e');
  const cLawnD = C('#2f5745');
  const tmp = new THREE.Color();
  const out = new THREE.Color();
  const a = new THREE.Vector3();
  const bb = new THREE.Vector3();
  const cc = new THREE.Vector3();
  const n = new THREE.Vector3();

  const tri = (p, q, r) => {
    a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    bb.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]);
    n.crossVectors(a, bb).normalize();
    cc.set((p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3);
    const slope = 1 - n.y;
    const noise = 0.5 + 0.5 * Math.sin(cc.x * 2.3 + cc.z * 3.1) * Math.sin(cc.z * 1.7 - cc.x * 0.9);
    if (cc.x < rivX(cc.z)) {
      const d = cc.z - crestZ(cc.x);
      const onRidge = d < 0 || cc.y > terraceH(cc.z) + 0.04;
      if (!onRidge) out.copy(slope > 0.1 ? cWall : cCobble);
      else if (d < -0.75) out.copy(cForest).lerp(cRockD, ss(0.25, 0.55, slope));
      else out.copy(cScrub).lerp(cRockD, noise).lerp(cRock, ss(0.1, 0.42, slope));
    } else {
      const park = cc.x < 13.75 && cc.z > -2.2;
      const mound = Math.hypot(cc.x - SAM.x, (cc.z - SAM.z) * 1.15) < 2.1;
      const back = cc.z < -5.1 && cc.x < 14.5;
      if (slope > 0.16) out.copy(mound || back ? cLawnD : cRock).lerp(cRockD, noise * 0.5);
      else if (park || mound) out.copy(cLawn).lerp(cLawnD, noise);
      else if (back) out.copy(cForest);
      else out.copy(cCobble);
    }
    out.multiplyScalar(0.9 + rng() * 0.2);
    for (const f of floods) {
      const w = f.k * ss(f.r, f.r * 0.15, Math.hypot(cc.x - f.x, cc.z - f.z));
      if (w > 0) {
        tmp.set(f.c || '#ffb45e');
        out.r += tmp.r * w;
        out.g += tmp.g * w;
        out.b += tmp.b * w;
      }
    }
    for (const v of [p, q, r]) {
      pos.push(v[0], v[1], v[2]);
      colr.push(out.r, out.g, out.b);
    }
  };

  const strip = (xa, xb, N) => {
    const P = [];
    for (let j = 0; j <= NZ; j++) {
      const z = Z0 + ((Z1 - Z0) * j) / NZ;
      const row = [];
      const x0 = xa(z);
      const x1 = xb(z);
      for (let i = 0; i <= N; i++) {
        let x = x0 + ((x1 - x0) * i) / N;
        let zz = z;
        const edge = i === 0 || i === N || j === 0 || j === NZ;
        if (!edge) {
          const left = x < rivX(z);
          const wild = left ? z - crestZ(x) < 1.3 : height(x, z) > BASE + 0.12;
          if (wild) {
            x += (rng() - 0.5) * 0.14;
            zz += (rng() - 0.5) * 0.12;
          }
        }
        row.push([x, height(x, zz), zz]);
      }
      P.push(row);
    }
    for (let j = 0; j < NZ; j++) {
      for (let i = 0; i < N; i++) {
        const A = P[j][i];
        const B = P[j + 1][i];
        const Cc = P[j + 1][i + 1];
        const D = P[j][i + 1];
        if ((i + j) % 2) {
          tri(A, B, Cc);
          tri(A, Cc, D);
        } else {
          tri(A, B, D);
          tri(B, Cc, D);
        }
      }
    }
  };
  strip(() => X0, (z) => rivX(z) - RIV_HALF, 78);
  strip((z) => rivX(z) + RIV_HALF, () => X1, 56);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- the old town ----------

const WALLS = ['#ecdcbc', '#e6b594', '#ead28f', '#bccdd8', '#dba7a2', '#ece4d4', '#cbd8ba', '#cf8f6c'];

// One atlas for every house: 8 facades, each 4 bays wide and 3 floors tall.
function houseAtlas() {
  const TW = 256;
  const TH = 256;
  const FH = TH / 3;
  const rng = mulberry(4711);
  const cells = [];
  for (let t = 0; t < 8; t++) {
    const tile = { door: 1 + ((rng() * 2) | 0), shut: rng() > 0.45, f: [] };
    for (let f = 0; f < 3; f++) {
      const row = [];
      for (let k = 0; k < 4; k++) row.push({ lit: rng() < (f === 0 ? 0.72 : 0.5), hue: rng() });
      tile.f.push(row);
    }
    cells.push(tile);
  }
  const paint = (c, em) => {
    c.fillStyle = em ? '#000' : '#888';
    c.fillRect(0, 0, TW * 4, TH * 2);
    for (let t = 0; t < 8; t++) {
      const ox = (t % 4) * TW;
      const oy = Math.floor(t / 4) * TH;
      const tile = cells[t];
      if (!em) {
        const g = c.createLinearGradient(0, oy, 0, oy + TH);
        g.addColorStop(0, WALLS[t]);
        g.addColorStop(1, WALLS[t]);
        c.fillStyle = g;
        c.fillRect(ox, oy, TW, TH);
        c.fillStyle = 'rgba(60,40,60,0.13)';
        c.fillRect(ox, oy + TH - FH, TW, FH);
        // plinth
        c.fillStyle = 'rgba(70,60,70,0.55)';
        c.fillRect(ox, oy + TH - 10, TW, 10);
        const r2 = mulberry(90 + t);
        for (let i = 0; i < 26; i++) {
          c.fillStyle = `rgba(${r2() > 0.5 ? '255,255,255' : '40,30,50'},${0.03 + r2() * 0.05})`;
          c.fillRect(ox + r2() * TW, oy + r2() * TH, 10 + r2() * 40, 3 + r2() * 8);
        }
      }
      for (let f = 0; f < 3; f++) {
        const fy = oy + TH - (f + 1) * FH;
        if (!em) {
          c.fillStyle = 'rgba(255,255,255,0.5)';
          c.fillRect(ox, fy, TW, 3);
          c.fillStyle = 'rgba(50,40,60,0.28)';
          c.fillRect(ox, fy + 3, TW, 2);
        }
        for (let k = 0; k < 4; k++) {
          const cell = tile.f[f][k];
          const bx = ox + k * 64;
          const door = f === 0 && k === tile.door;
          const wx = bx + (door ? 16 : 19);
          const ww = door ? 32 : 26;
          const wy = fy + (door ? 20 : 17);
          const wh = door ? FH - 20 : FH - 36;
          const warm = c.createLinearGradient(0, wy, 0, wy + wh);
          if (cell.hue > 0.7) {
            warm.addColorStop(0, '#fff0c2');
            warm.addColorStop(1, '#ffc46a');
          } else if (cell.hue > 0.25) {
            warm.addColorStop(0, '#ffd98a');
            warm.addColorStop(1, '#f79a3c');
          } else {
            warm.addColorStop(0, '#ffc070');
            warm.addColorStop(1, '#e8742c');
          }
          const arch = (x, y, w, h) => {
            c.beginPath();
            c.moveTo(x, y + h);
            c.lineTo(x, y + w / 2);
            c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
            c.lineTo(x + w, y + h);
            c.closePath();
          };
          if (em) {
            if (!cell.lit) continue;
            const gl = c.createRadialGradient(wx + ww / 2, wy + wh / 2, 4, wx + ww / 2, wy + wh / 2, 44);
            gl.addColorStop(0, 'rgba(255,150,60,0.34)');
            gl.addColorStop(1, 'rgba(255,150,60,0)');
            c.fillStyle = gl;
            c.fillRect(bx - 10, fy - 6, 84, FH + 12);
            c.fillStyle = warm;
            if (door || f === 0) arch(wx, wy, ww, wh);
            else {
              c.beginPath();
              c.rect(wx, wy, ww, wh);
            }
            c.fill();
            c.fillStyle = 'rgba(0,0,0,0.5)';
            c.fillRect(wx + ww / 2 - 1, wy, 2, wh);
            if (!door) c.fillRect(wx, wy + wh * 0.42, ww, 2);
            continue;
          }
          // frame
          c.fillStyle = door ? '#5b3a2e' : '#f6efe2';
          if (door || f === 0) arch(wx - 4, wy - 4, ww + 8, wh + 4 + (door ? 0 : 4));
          else {
            c.beginPath();
            c.rect(wx - 4, wy - 4, ww + 8, wh + 8);
          }
          c.fill();
          c.fillStyle = cell.lit ? warm : door ? '#2b2230' : '#27304c';
          if (door || f === 0) arch(wx, wy, ww, wh);
          else {
            c.beginPath();
            c.rect(wx, wy, ww, wh);
          }
          c.fill();
          if (!cell.lit) {
            c.fillStyle = 'rgba(140,160,220,0.22)';
            c.fillRect(wx, wy + (f === 0 ? ww / 2 : 0), ww, wh * 0.3);
          }
          c.fillStyle = door ? '#3d2a24' : '#efe6d6';
          c.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
          if (!door) c.fillRect(wx, wy + wh * 0.42, ww, 2.5);
          if (!door && f > 0) {
            // sill and shutters
            c.fillStyle = 'rgba(255,255,255,0.75)';
            c.fillRect(wx - 7, wy + wh + 4, ww + 14, 4);
            if (tile.shut) {
              c.fillStyle = t % 2 ? '#2f8c8a' : '#3a6f9e';
              c.fillRect(wx - 13, wy - 2, 8, wh + 4);
              c.fillRect(wx + ww + 5, wy - 2, 8, wh + 4);
            }
          }
        }
      }
    }
  };
  return {
    map: canvasTex(TW * 4, TH * 2, (c) => paint(c, false)),
    emissiveMap: canvasTex(TW * 4, TH * 2, (c) => paint(c, true)),
  };
}

// A box whose four walls show part of one atlas tile.
function houseGeo(w, h, d, tile, bays, floors, sideBays) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  const uv = g.attributes.uv;
  const u0 = (tile % 4) * 0.25;
  const v0 = 1 - (Math.floor(tile / 4) + 1) * 0.5;
  const fu = (bays / 4) * 0.25;
  const su = (sideBays / 4) * 0.25;
  const sv = (floors / 3) * 0.5;
  for (let i = 0; i < 24; i++) {
    const face = Math.floor(i / 4);
    const u = uv.getX(i);
    const v = uv.getY(i);
    if (face === 2 || face === 3) uv.setXY(i, u0 + 0.012, v0 + 0.3);
    else if (face < 2) uv.setXY(i, u0 + 0.25 - su + u * su, v0 + v * sv);
    else uv.setXY(i, u0 + u * fu, v0 + v * sv);
  }
  return g;
}

// Hip roof on y = 0, ridge along the longer side.
function hipRoof(w, d, h, k = 0.85) {
  const alongX = w >= d;
  const L = alongX ? w : d;
  const S = alongX ? d : w;
  const r = Math.max(0.001, L / 2 - (S / 2) * k);
  const A = [-L / 2, 0, -S / 2];
  const B = [L / 2, 0, -S / 2];
  const Cc = [L / 2, 0, S / 2];
  const D = [-L / 2, 0, S / 2];
  const R1 = [-r, h, 0];
  const R2 = [r, h, 0];
  const v = [D, Cc, R2, D, R2, R1, B, A, R1, B, R1, R2, Cc, B, R2, A, D, R1].flat();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  if (!alongX) g.rotateY(Math.PI / 2);
  return g;
}

const WOODS = [
  ['#1f7f7c', '#49b8ad'], ['#1f7f7c', '#49b8ad'], ['#2b619a', '#5d9fd6'], ['#2b619a', '#5d9fd6'],
  ['#256e8e', '#56aacc'], ['#d9d2c2', '#f4efe2'], ['#6b4636', '#a06c4e'],
];
const ROOFS = [['#7c3a32', '#b55a44'], ['#8a4335', '#c26649'], ['#74363a', '#a85248'], ['#93503a', '#c97850']];

function house(tb, b, lights, rng, x, y, z, w, d, floors, o = {}) {
  const FH = 0.3;
  const hgt = floors * FH + 0.035;
  const rot = o.rot !== undefined ? o.rot : (rng() - 0.5) * 0.12;
  const cs = Math.cos(rot);
  const sn = Math.sin(rot);
  const P = (lx, ly, lz) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];
  const tile = (rng() * 8) | 0;
  const bays = Math.max(2, Math.min(4, Math.round(w / 0.27)));
  const sideBays = Math.max(1, Math.min(3, Math.round(d / 0.27)));
  const g = houseGeo(w, hgt, d, tile, bays, floors, sideBays);
  g.rotateY(rot);
  g.translate(x, y, z);
  tb.push(g);
  // footing
  b.add(G.box(w + 0.05, 0.6, d + 0.05), '#5a5468', { at: P(0, -0.3 + 0.03, 0), rot: [0, rot, 0], to: '#7d768c' });
  // roof
  const [r1, r2] = ROOFS[(rng() * ROOFS.length) | 0];
  const rh = 0.15 + rng() * 0.09;
  const ov = 0.055;
  b.add(G.box(w + ov * 2, 0.03, d + ov * 2), '#e9dfcf', { at: P(0, hgt + 0.012, 0), rot: [0, rot, 0] });
  b.add(hipRoof(w + ov * 2 + 0.02, d + ov * 2 + 0.02, rh, 0.8 + rng() * 0.2), r1, { at: P(0, hgt + 0.026, 0), rot: [0, rot, 0], to: r2, mat: 'flat' });
  // chimneys
  const nch = rng() < 0.75 ? 1 + ((rng() * 2) | 0) : 0;
  for (let i = 0; i < nch; i++) {
    const cx = (rng() - 0.5) * w * 0.6;
    const cz = -d * (0.12 + rng() * 0.2);
    b.add(G.box(0.055, 0.2, 0.055), '#a8644c', { at: P(cx, hgt + rh * 0.55 + 0.04, cz), rot: [0, rot, 0], to: '#c98a6c' });
    b.add(G.box(0.075, 0.02, 0.075), '#d8cfc0', { at: P(cx, hgt + rh * 0.55 + 0.15, cz), rot: [0, rot, 0] });
  }
  // carved wooden balconies
  const [w1, w2] = WOODS[(rng() * WOODS.length) | 0];
  const balcony = (level, bw, off, deep) => {
    const y0 = level * FH + 0.01;
    const zf = d / 2;
    const add = (geo, c, lx, ly, lz, to) => b.add(geo, c, { at: P(off + lx, y0 + ly, zf + lz), rot: [0, rot, 0], to });
    add(G.box(bw + 0.03, 0.024, deep + 0.01), w1, 0, 0, deep / 2);
    add(G.box(bw, 0.085, 0.014), w1, 0, 0.055, deep - 0.007, w2);
    add(G.box(bw + 0.02, 0.014, 0.022), w2, 0, 0.104, deep - 0.007);
    add(G.box(bw + 0.03, 0.028, deep + 0.02), w1, 0, FH - 0.05, deep / 2, w2);
    add(G.box(bw, 0.03, 0.01), w2, 0, FH - 0.08, deep - 0.004);
    const np = Math.max(2, Math.round(bw / 0.15)) + 1;
    for (let i = 0; i < np; i++) {
      const px = -bw / 2 + (bw * i) / (np - 1);
      add(G.box(0.018, FH - 0.05, 0.018), w2, px, (FH - 0.05) / 2, deep - 0.008);
    }
    for (const sx of [-1, 1]) {
      add(G.box(0.014, 0.085, deep), w1, (sx * bw) / 2, 0.055, deep / 2, w2);
      add(G.box(0.02, 0.07, 0.07), w1, sx * (bw / 2 - 0.05), -0.04, 0.03);
    }
  };
  if (floors >= 2 && rng() < 0.85) {
    const full = rng() < 0.6;
    const bw = full ? w - 0.04 : w * (0.5 + rng() * 0.2);
    const off = full ? 0 : (rng() < 0.5 ? -1 : 1) * (w - bw) * 0.45;
    balcony(floors - 1, bw, off, 0.1);
    if (floors === 3 && rng() < 0.6) balcony(1, bw, off, 0.1);
  } else if (floors >= 2) {
    // an awning over the door instead
    b.add(G.box(w * 0.5, 0.02, 0.12), w1, { at: P(0, FH - 0.02, d / 2 + 0.06), rot: [0.3, rot, 0], to: w2 });
  }
  // warm light spilling onto the street
  if (lights && !o.dark) lights.pool(P(0, 0, d / 2 + 0.22)[0], y + 0.02, P(0, 0, d / 2 + 0.22)[2], 0.42, '#ff9f4a', 0.2, 0.3);
  return hgt + rh;
}

// A small Georgian church: cross plan, drum and a conical dome.
function church(b, glow, x, y, z, s, o = {}) {
  const wall = o.wall || '#ffd79a';
  const wall2 = o.wall2 || '#c08f55';
  const roof = o.roof || '#8f4a3c';
  const roof2 = o.roof2 || '#c8715a';
  const yaw = o.rot || 0;
  const cs = Math.cos(yaw);
  const sn = Math.sin(yaw);
  const P = (lx, ly, lz) => [x + (lx * cs + lz * sn) * s, y + ly * s, z + (-lx * sn + lz * cs) * s];
  const A = (geo, c, lx, ly, lz, e = {}) => b.add(geo, c, { at: P(lx, ly, lz), rot: [0, yaw + (e.ry || 0), 0], scale: s, to: e.to, mat: e.mat });
  A(G.box(1.3, 0.3, 1.0), wall2, 0, -0.1, 0);
  A(G.box(1.12, 0.56, 0.42, { base: true }), wall, 0, 0.05, 0, { to: wall2 });
  A(G.prism(0.5, 0.2, 1.16), roof, 0, 0.61, 0, { ry: Math.PI / 2, to: roof2 });
  A(G.box(0.42, 0.56, 0.9, { base: true }), wall, 0, 0.05, 0, { to: wall2 });
  A(G.prism(0.5, 0.2, 0.94), roof, 0, 0.61, 0, { to: roof2 });
  A(G.cyl(0.17, 0.17, 0.5, 8, { base: true }), wall, 0.56, 0.05, 0, { to: wall2 });
  A(G.cone(0.19, 0.14, 8, { base: true }), roof, 0.56, 0.55, 0, { to: roof2 });
  A(G.box(0.46, 0.34, 0.46, { base: true }), wall, 0, 0.5, 0, { to: wall2 });
  A(G.cyl(0.2, 0.21, 0.38, 10, { base: true }), wall, 0, 0.8, 0, { to: wall2 });
  A(G.cyl(0.245, 0.215, 0.045, 10, { base: true }), wall, 0, 1.18, 0);
  A(G.cone(0.26, 0.4, 10, { base: true }), roof, 0, 1.22, 0, { to: roof2 });
  A(G.sphere(0.03, 6, 5), '#ffe7a6', 0, 1.63, 0);
  // slit windows and door, glowing
  const lit = o.lit || '#ffc670';
  const W = (lx, ly, lz, ry, hh = 0.2, ww = 0.05) => glow.add(G.box(ww, hh, 0.012), lit, { at: P(lx, ly, lz), rot: [0, yaw + ry, 0], scale: s, mat: 'glow' });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    W(Math.sin(a) * 0.206, 1.0, Math.cos(a) * 0.206, a, 0.2, 0.04);
  }
  W(0, 0.25, 0.453, 0, 0.26, 0.09);
  W(-0.36, 0.34, 0.213, 0, 0.18, 0.04);
  W(0.36, 0.34, 0.213, 0, 0.18, 0.04);
  W(-0.563, 0.34, 0, Math.PI / 2, 0.2, 0.05);
  W(0.213, 0.34, 0.33, Math.PI / 2, 0.18, 0.04);
  W(-0.213, 0.34, 0.33, Math.PI / 2, 0.18, 0.04);
  // cross
  glow.add(G.box(0.022, 0.16, 0.022), '#ffe9a8', { at: P(0, 1.73, 0), scale: s, mat: 'glow' });
  glow.add(G.box(0.1, 0.022, 0.022), '#ffe9a8', { at: P(0, 1.75, 0), rot: [0, yaw, 0], scale: s, mat: 'glow' });
}

// ---------- heroes ----------

function narikala(bm, b, lights, floods) {
  const s1 = '#ffd58c';
  const s2 = '#c48a4a';
  const dark = '#5a3a22';
  const wall = (x0, z0, x1, z1, hgt = 0.4, th = 0.12) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / 0.26));
    const ang = Math.atan2(-(z1 - z0), x1 - x0);
    const L = len / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const x = lerp(x0, x1, t);
      const z = lerp(z0, z1, t);
      const y = Math.min(height(lerp(x0, x1, i / n), lerp(z0, z1, i / n)), height(lerp(x0, x1, (i + 1) / n), lerp(z0, z1, (i + 1) / n)), height(x, z));
      const hh = hgt + 0.1;
      bm.add(G.box(L + 0.03, hh + 0.5, th), s1, { at: [x, y + hh / 2 - 0.25, z], rot: [0, ang, 0], to: s2 });
      for (const k of [-0.25, 0.25]) {
        bm.add(G.box(L * 0.3, 0.075, th), s2, { at: [x + Math.cos(ang) * k * L, y + hh + 0.037, z - Math.sin(ang) * k * L], rot: [0, ang, 0] });
      }
      if (i % 2 === 0) floods.push({ x, z: z + 0.25, r: 0.75, k: 0.42 });
    }
  };
  const tower = (x, z, r, h, kind = 'round') => {
    const y = height(x, z) - 0.06;
    if (kind === 'square') {
      bm.add(G.box(r * 2, h + 0.6, r * 1.8), s1, { at: [x, y + h / 2 - 0.3, z], to: s2 });
      bm.add(G.box(r * 2.16, 0.07, r * 1.96), s2, { at: [x, y + h + 0.035, z] });
      for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) bm.add(G.box(r * 0.42, 0.08, r * 0.3), s2, { at: [x + sx * r * 0.85, y + h + 0.11, z + sz * r * 0.82] });
      for (const sx of [-1, 1]) bm.add(G.box(r * 0.3, 0.08, r * 0.42), s2, { at: [x + sx * r * 0.92, y + h + 0.11, z] });
      // gate arch
      bm.add(G.box(r * 0.8, h * 0.42, 0.02), dark, { at: [x, y + h * 0.3, z + r * 0.9 + 0.005] });
      bm.add(G.cyl(r * 0.4, r * 0.4, 0.02, 10), dark, { at: [x, y + h * 0.51, z + r * 0.9 + 0.005], rot: [Math.PI / 2, 0, 0] });
    } else {
      bm.add(G.cyl(r * 0.9, r * 1.08, h + 0.6, 12), s1, { at: [x, y + h / 2 - 0.3, z], to: s2 });
      bm.add(G.cyl(r * 1.02, r * 0.9, 0.07, 12, { base: true }), s2, { at: [x, y + h, z] });
      const nm = kind === 'ruin' ? 5 : 8;
      for (let i = 0; i < nm; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        bm.add(G.box(r * 0.42, kind === 'ruin' ? 0.05 + (i % 3) * 0.04 : 0.085, r * 0.2), s2, { at: [x + Math.sin(a) * r * 0.9, y + h + 0.11, z + Math.cos(a) * r * 0.9], rot: [0, a, 0] });
      }
      for (const a of [-0.5, 0.45]) {
        bm.add(G.box(0.025, 0.1, 0.02), dark, { at: [x + Math.sin(a) * r * 0.97, y + h * 0.66, z + Math.cos(a) * r * 0.97], rot: [0, a, 0] });
      }
    }
    floods.push({ x, z: z + 0.3, r: 1.0, k: 0.55 });
    lights.halo(x, y + 0.12, z + r + 0.16, 0.34, '#ffb055', 0.5);
  };
  // the citadel on the crest
  const loop = [[2.55, -4.72], [3.55, -4.22], [4.7, -4.12], [5.9, -4.27], [7.0, -4.62], [6.7, -5.42], [5.3, -5.72], [3.7, -5.62]];
  for (let i = 0; i < loop.length; i++) {
    const p = loop[i];
    const q = loop[(i + 1) % loop.length];
    wall(p[0], p[1], q[0], q[1], i >= 4 ? 0.34 : 0.42);
  }
  tower(2.55, -4.72, 0.25, 0.92);
  tower(3.55, -4.22, 0.2, 0.74);
  tower(4.7, -4.12, 0.24, 0.86, 'square');
  tower(5.9, -4.27, 0.2, 0.78);
  tower(7.0, -4.62, 0.26, 0.9);
  tower(6.7, -5.42, 0.18, 0.6, 'ruin');
  tower(5.3, -5.72, 0.2, 0.66);
  tower(3.7, -5.62, 0.18, 0.6, 'ruin');
  // the lower wall running down towards the baths
  wall(5.9, -4.27, 6.5, -3.72, 0.36);
  tower(6.5, -3.72, 0.2, 0.74);
  wall(2.55, -4.72, 2.95, -5.5, 0.3);
  // St Nicholas church inside the walls
  church(bm, b, 4.95, height(4.95, -4.9) + 0.02, -4.9, 0.52, { roof: '#b0644c', roof2: '#e09a78', rot: 0.15 });
  floods.push({ x: 4.95, z: -4.8, r: 1.1, k: 0.5 });
}

function kartlisDeda(bm, b, lights, floods) {
  const x = KD.x;
  const z = KD.z;
  const y = height(x, z) - 0.04;
  const S = 1.0;
  const al = '#f2f6fb';
  const al2 = '#97a9c4';
  const A = (geo, c, lx, ly, lz, o = {}) => bm.add(geo, c, {
    at: [x + lx * S, y + ly * S, z + lz * S], rot: o.rot, to: o.to,
    scale: o.scale ? o.scale.map((v) => v * S) : S,
  });
  A(G.cyl(0.4, 0.46, 0.5, 12), '#c9b594', 0, -0.15, 0, { to: '#9c8c76' });
  A(G.cyl(0.2, 0.26, 0.34, 10, { base: true }), '#ead9b6', 0, 0.1, 0, { to: '#a89678' });
  A(G.cyl(0.245, 0.2, 0.045, 10, { base: true }), '#d9c8a6', 0, 0.44, 0);
  const f = 0.485;
  A(G.lathe([[0.03, 0], [0.19, 0], [0.185, 0.1], [0.155, 0.42], [0.122, 0.72], [0.098, 0.93], [0.105, 1.0]], 14), al2, 0, f, 0, { to: al, scale: [1, 1, 0.82] });
  A(G.lathe([[0.105, 0], [0.122, 0.1], [0.148, 0.22], [0.142, 0.3], [0.08, 0.37], [0.045, 0.44]], 14), '#cfd9e8', 0, f + 0.99, 0, { to: al, scale: [1, 1, 0.68] });
  A(G.sphere(0.072, 12, 8), al, 0, f + 1.5, 0.005, { scale: [0.9, 1.12, 0.95] });
  A(G.sphere(0.064, 10, 8), '#cfd9e8', 0, f + 1.515, -0.04, { scale: [1, 1, 1] });
  // her left arm lifts the bowl of wine
  A(G.tube([[0.12, f + 1.29, 0], [0.24, f + 1.12, 0.05], [0.335, f + 1.3, 0.09]], 0.031, 10, 6), al, 0, 0, 0);
  A(G.lathe([[0.0, 0], [0.05, 0.008], [0.1, 0.055], [0.115, 0.085], [0.105, 0.085], [0.0, 0.03]], 12), al, 0.345, f + 1.32, 0.095);
  // her right arm holds the sword
  A(G.tube([[-0.12, f + 1.29, 0], [-0.225, f + 1.08, 0.04], [-0.27, f + 0.88, 0.085]], 0.031, 10, 6), al, 0, 0, 0);
  const sw = 0.2;
  A(G.box(0.03, 0.66, 0.012), al, -0.27 - Math.sin(sw) * 0.3, f + 0.86 - Math.cos(sw) * 0.3, 0.095, { rot: [0, 0, -sw] });
  A(G.box(0.15, 0.024, 0.024), al, -0.265, f + 0.885, 0.095, { rot: [0, 0, -sw] });
  A(G.sphere(0.022, 6, 5), al, -0.255, f + 0.95, 0.095);
  floods.push({ x, z: z + 0.2, r: 1.1, k: 0.5, c: '#aebfe6' });
  lights.halo(x - 0.5, y + 0.1, z + 0.45, 0.3, '#cfe0ff', 0.45);
  lights.halo(x + 0.5, y + 0.1, z + 0.45, 0.3, '#cfe0ff', 0.45);
  b.add(G.box(0.06, 0.05, 0.06), '#20242e', { at: [x - 0.5, y + 0.06, z + 0.45] });
  b.add(G.box(0.06, 0.05, 0.06), '#20242e', { at: [x + 0.5, y + 0.06, z + 0.45] });
}

function sameba(bm, b, lights, floods, gold) {
  const x = SAM.x;
  const z = SAM.z;
  const y = height(x, z) - 0.03;
  const S = 0.78;
  const st1 = '#ffe2a6';
  const st2 = '#c79c5a';
  const g1 = '#d99a32';
  const g2 = '#ffd76a';
  const lit = '#ffc56e';
  const A = (geo, c, lx, ly, lz, o = {}) => bm.add(geo, c, { at: [x + lx * S, y + ly * S, z + lz * S], rot: [0, o.ry || 0, 0], scale: S, to: o.to });
  const W = (lx, ly, lz, ry, hh, ww = 0.05) => b.add(G.box(ww, hh, 0.014), lit, { at: [x + lx * S, y + ly * S, z + lz * S], rot: [0, ry, 0], scale: S, mat: 'glow' });
  A(G.box(3.0, 0.5, 2.6), '#b79d78', 0, -0.2, 0, { to: '#d6bd92' });
  A(G.rbox(2.6, 0.1, 2.2, 0.03, { base: true }), '#ecd3a2', 0, 0.05, 0);
  // steps to the west door
  for (let i = 0; i < 4; i++) A(G.box(0.7, 0.04, 0.12), '#e2caa0', 0, 0.02 + i * 0.035, 1.5 - i * 0.1);
  const y0 = 0.15;
  const tiers = [[0.86, 1.72, 0.74], [0.66, 1.26, 1.0], [0.46, 0.82, 1.2]];
  for (let k = 0; k < 4; k++) {
    const ry = (k * Math.PI) / 2;
    const dx = Math.sin(ry);
    const dz = Math.cos(ry);
    tiers.forEach(([tw, th, reach], ti) => {
      A(G.box(tw, th, reach, { base: true }), st1, (dx * reach) / 2, y0, (dz * reach) / 2, { ry, to: st2 });
      A(G.prism(tw + 0.07, tw * 0.44, reach + 0.05), g1, (dx * reach) / 2, y0 + th, (dz * reach) / 2, { ry, to: g2 });
      A(G.box(tw + 0.05, 0.035, reach + 0.03), st1, (dx * reach) / 2, y0 + th - 0.01, (dz * reach) / 2, { ry });
      const e = reach + 0.006;
      if (ti === 2) {
        W(dx * e, y0 + 0.22, dz * e, ry, 0.34, 0.13);
        W(dx * e + dz * 0.15, y0 + 0.5, dz * e - dx * 0.15, ry, 0.2, 0.035);
        W(dx * e - dz * 0.15, y0 + 0.5, dz * e + dx * 0.15, ry, 0.2, 0.035);
      } else {
        W(dx * e, y0 + th - 0.1 + tw * 0.14, dz * e, ry, 0.24, 0.05);
      }
      // side windows on the part that shows past the next tier
      const prev = ti === 0 ? 0.46 : tiers[ti - 1][2];
      const mid = (prev + reach) / 2;
      if (ti > 0) {
        for (const sd of [-1, 1]) {
          W(dx * mid + dz * sd * (tw / 2 + 0.006), y0 + th * 0.55, dz * mid - dx * sd * (tw / 2 + 0.006), ry + Math.PI / 2, th * 0.42, 0.04);
        }
      }
    });
  }
  // corner chapels with their own little domes
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * 0.52;
      const cz = sz * 0.52;
      A(G.box(0.42, 1.08, 0.42, { base: true }), st1, cx, y0, cz, { to: st2 });
      A(G.pyramid(0.5, 0.2), g1, cx, y0 + 1.08, cz, { to: g2 });
      A(G.cyl(0.085, 0.09, 0.22, 8, { base: true }), st1, cx + sx * 0.02, y0 + 1.2, cz + sz * 0.02, { to: st2 });
      A(G.cone(0.115, 0.24, 8, { base: true }), g1, cx + sx * 0.02, y0 + 1.42, cz + sz * 0.02, { to: g2 });
      W(cx + sx * 0.212, y0 + 0.6, cz, Math.PI / 2, 0.36, 0.04);
      W(cx, y0 + 0.6, cz + sz * 0.212, 0, 0.36, 0.04);
    }
  }
  // crossing tower, drum and the golden dome
  A(G.box(0.88, 1.98, 0.88, { base: true }), st1, 0, y0, 0, { to: st2 });
  A(G.rbox(0.98, 0.07, 0.98, 0.02, { base: true }), st1, 0, y0 + 1.96, 0);
  const yd = y0 + 2.03;
  A(G.cyl(0.38, 0.39, 0.96, 12, { base: true }), st1, 0, yd, 0, { to: '#e0b874' });
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    W(Math.sin(a) * 0.378, yd + 0.5, Math.cos(a) * 0.378, a, 0.56, 0.06);
    const a2 = (i / 12) * Math.PI * 2;
    A(G.box(0.035, 0.96, 0.035), st1, Math.sin(a2) * 0.392, yd + 0.48, Math.cos(a2) * 0.392, { ry: a2 });
  }
  A(G.cyl(0.45, 0.4, 0.07, 12, { base: true }), st1, 0, yd + 0.94, 0);
  gold.add(G.cone(0.47, 0.86, 12, { base: true }), '#d8a03a', { at: [x, y + (yd + 1.0) * S, z], scale: S, to: '#ffe08a' });
  gold.add(G.sphere(0.05, 8, 6), '#ffe08a', { at: [x, y + (yd + 1.88) * S, z], scale: S });
  b.add(G.box(0.03 * S, 0.3 * S, 0.03 * S), '#fff0b0', { at: [x, y + (yd + 2.06) * S, z], mat: 'glow' });
  b.add(G.box(0.15 * S, 0.03 * S, 0.03 * S), '#fff0b0', { at: [x, y + (yd + 2.1) * S, z], mat: 'glow' });
  floods.push({ x, z: z + 0.5, r: 2.4, k: 0.42 });
  for (const [hx, hz] of [[-1.25, 1.2], [1.25, 1.2], [-1.45, -0.3], [1.45, -0.3]]) {
    lights.halo(x + hx, y + 0.12, z + hz, 0.42, '#ffb860', 0.45);
    b.add(G.box(0.07, 0.05, 0.07), '#20242e', { at: [x + hx, y + 0.05, z + hz] });
  }
  // free-standing bell tower
  const bx = x + 1.6;
  const bz = z + 1.3;
  const by = height(bx, bz) - 0.03;
  bm.add(G.box(0.3, 0.75, 0.3), st1, { at: [bx, by + 0.3, bz], to: st2 });
  bm.add(G.box(0.36, 0.04, 0.36), st1, { at: [bx, by + 0.69, bz] });
  bm.add(G.cyl(0.13, 0.13, 0.24, 8, { base: true }), st1, { at: [bx, by + 0.71, bz], to: st2 });
  bm.add(G.cone(0.17, 0.28, 8, { base: true }), g1, { at: [bx, by + 0.95, bz], to: g2 });
  b.add(G.box(0.06, 0.16, 0.012), lit, { at: [bx, by + 0.82, bz + 0.131], mat: 'glow' });
  b.add(G.box(0.07, 0.2, 0.012), lit, { at: [bx, by + 0.3, bz + 0.151], mat: 'glow' });
}

function bridgeOfPeace(group, b, bm, lights, extra = []) {
  const { x0, x1, z: zc } = BR;
  const NU = 30;
  const NV = 8;
  const pos = [];
  const uv = [];
  const idx = [];
  const at = (u, v) => {
    const s = Math.sin(Math.PI * u);
    const spine = 0.03 + 1.02 * Math.pow(s, 0.85);
    const halfW = 0.15 + 0.43 * Math.pow(s, 0.6);
    const droop = 0.02 + 0.44 * Math.pow(s, 0.8);
    const a = (v * Math.PI) / 2;
    return [lerp(x0, x1, u), BASE + spine - droop * (1 - Math.cos(a)) * 1.0, zc + 0.07 * Math.sin(2 * Math.PI * u) + halfW * Math.sin(a)];
  };
  for (let i = 0; i <= NU; i++) {
    for (let j = 0; j <= NV; j++) {
      const p = at(i / NU, (j / NV) * 2 - 1);
      pos.push(p[0], p[1], p[2]);
      uv.push((i / NU) * 15, (j / NV) * 4);
    }
  }
  for (let i = 0; i < NU; i++) {
    for (let j = 0; j < NV; j++) {
      const a = i * (NV + 1) + j;
      const c = a + NV + 1;
      idx.push(a, a + 1, c, a + 1, c + 1, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const lattice = (em) => (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = em ? '#0b1422' : 'rgba(190,215,245,0.3)';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = em ? '#7f93b4' : '#f4f8ff';
    c.lineWidth = em ? 7 : 9;
    for (let k = -1; k <= 1; k++) {
      c.beginPath();
      c.moveTo(k * w, 0);
      c.lineTo(k * w + w, h);
      c.moveTo(k * w + w, 0);
      c.lineTo(k * w, h);
      c.stroke();
    }
    c.fillStyle = '#ffffff';
    for (const [px, py] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) {
      c.beginPath();
      c.arc(px, py, em ? 9 : 7, 0, Math.PI * 2);
      c.fill();
    }
  };
  const mat = new THREE.MeshStandardMaterial({
    map: canvasTex(64, 64, lattice(false), { repeat: [1, 1] }),
    emissiveMap: canvasTex(64, 64, lattice(true), { repeat: [1, 1] }),
    emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.5,
    transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.25, metalness: 0.3,
  });
  const canopy = new THREE.Mesh(extra.length ? mergeGeometries([g, ...extra], false) : g, mat);
  canopy.renderOrder = 3;
  group.add(canopy);

  // steel rims with a string of white lights
  for (const v of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 20; i++) pts.push(at(i / 20, v));
    bm.add(G.tube(pts, 0.02, 40, 5), '#f4f8ff', {});
    for (let i = 1; i < 24; i++) {
      const p = at(i / 24, v);
      b.add(G.ico(0.017, 0), '#ffffff', { at: [p[0], p[1] + 0.012, p[2] + v * 0.012], mat: 'glow' });
    }
  }
  const spine = [];
  for (let i = 0; i <= 20; i++) spine.push(at(i / 20, 0));
  bm.add(G.tube(spine, 0.014, 40, 5), '#eef4ff', {});
  for (let i = 2; i < 23; i += 1) {
    const p = at(i / 24, 0);
    b.add(G.ico(0.013, 0), '#ffffff', { at: [p[0], p[1] + 0.016, p[2]], mat: 'glow' });
  }
  // deck: a gentle arch
  const dx0 = x0 + 0.42;
  const dx1 = x1 - 0.42;
  const deckY = (u) => BASE + 0.03 + 0.17 * Math.sin(Math.PI * u);
  const ND = 12;
  for (let i = 0; i < ND; i++) {
    const u0 = i / ND;
    const u1 = (i + 1) / ND;
    const xa = lerp(dx0, dx1, u0);
    const xb = lerp(dx0, dx1, u1);
    const ya = deckY(u0);
    const yb = deckY(u1);
    const L = Math.hypot(xb - xa, yb - ya);
    const ang = Math.atan2(yb - ya, xb - xa);
    const um = (u0 + u1) / 2;
    const zo = zc + 0.07 * Math.sin(2 * Math.PI * lerp(0.117, 0.883, um));
    b.add(G.box(L + 0.01, 0.045, 0.36), '#8f97a8', { at: [(xa + xb) / 2, (ya + yb) / 2, zo], rot: [0, 0, ang], to: '#c4cad6' });
    for (const sd of [-1, 1]) {
      b.add(G.box(L + 0.01, 0.07, 0.012), '#a9c4de', { at: [(xa + xb) / 2, (ya + yb) / 2 + 0.06, zo + sd * 0.175], rot: [0, 0, ang], mat: 'glass' });
      b.add(G.box(L + 0.01, 0.012, 0.016), '#dff0ff', { at: [(xa + xb) / 2, (ya + yb) / 2 + 0.1, zo + sd * 0.175], rot: [0, 0, ang], mat: 'glow' });
      b.add(G.box(L + 0.01, 0.014, 0.014), '#bfe0ff', { at: [(xa + xb) / 2, (ya + yb) / 2 - 0.02, zo + sd * 0.184], rot: [0, 0, ang], mat: 'glow' });
    }
  }
  // slender columns carry the canopy
  for (const u of [0.22, 0.36, 0.5, 0.64, 0.78]) {
    for (const v of [-1, 1]) {
      const top = at(u, v * 0.86);
      const ud = (lerp(x0, x1, u) - dx0) / (dx1 - dx0);
      const foot = [top[0] + (0.5 - u) * 0.2, deckY(ud), zc + 0.07 * Math.sin(2 * Math.PI * u) + v * 0.19];
      bm.add(G.tube([foot, top], 0.013, 1, 5), '#eef4ff', {});
    }
  }
  // piers in the river
  for (const u of [0.3, 0.7]) {
    const px = lerp(dx0, dx1, u);
    b.add(G.cyl(0.07, 0.1, 0.4, 8), '#7f8696', { at: [px, WATER_Y + 0.14, zc], to: '#b3bac8' });
  }
  lights.halo((x0 + x1) / 2, BASE + 0.7, zc + 0.2, 1.5, '#bcd8ff', 0.16);
  lights.halo((x0 + x1) / 2 - 0.9, BASE + 0.5, zc + 0.2, 0.9, '#bcd8ff', 0.12);
  lights.halo((x0 + x1) / 2 + 0.9, BASE + 0.5, zc + 0.2, 0.9, '#bcd8ff', 0.12);
  return mat;
}

function river(group) {
  const NZ = 28;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= NZ; j++) {
    const z = Z0 - 0.4 + ((Z1 - Z0 + 0.4) * j) / NZ;
    const cx = rivX(z);
    pos.push(cx - RIV_HALF - 0.02, WATER_Y, z, cx + RIV_HALF + 0.02, WATER_Y, z);
    uv.push(0, j / NZ, 1, j / NZ);
    if (j < NZ) {
      const a = j * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const vBridge = 1 - (BR.z - (Z0 - 0.4)) / (Z1 - Z0 + 0.4); // canvas y fraction
  const paint = (em) => (c, w, h) => {
    const rng = mulberry(31);
    if (em) {
      c.fillStyle = '#000';
      c.fillRect(0, 0, w, h);
    } else {
      const gr = c.createLinearGradient(0, h, 0, 0);
      gr.addColorStop(0, '#7a5a86');
      gr.addColorStop(0.2, '#4a4a86');
      gr.addColorStop(0.55, '#2b3a78');
      gr.addColorStop(1, '#233468');
      c.fillStyle = gr;
      c.fillRect(0, 0, w, h);
    }
    const streak = (x, y, len, col, a) => {
      c.fillStyle = col;
      c.globalAlpha = a;
      c.fillRect(x - len / 2, y, len, 2);
      c.globalAlpha = 1;
    };
    // ripples
    if (!em) for (let i = 0; i < 260; i++) streak(rng() * w, rng() * h, 6 + rng() * 22, rng() > 0.5 ? '#9fb4ff' : '#0c1640', 0.12 + rng() * 0.14);
    // warm town lights along the old-town bank
    for (let i = 0; i < 150; i++) {
      const y = rng() * h;
      const x = rng() * rng() * w * 0.42;
      streak(x, y, 5 + rng() * 14, rng() > 0.3 ? '#ffb45a' : '#ffd9a0', (em ? 0.5 : 0.75) * (0.3 + rng() * 0.7));
    }
    for (let i = 0; i < 60; i++) {
      const y = rng() * h * 0.75;
      const x = w - rng() * rng() * w * 0.3;
      streak(x, y, 5 + rng() * 12, '#ffc070', (em ? 0.4 : 0.6) * (0.3 + rng() * 0.7));
    }
    // the bridge's white lights shimmer underneath it
    for (let i = 0; i < 170; i++) {
      const y = h * vBridge + (rng() - 0.35) * h * 0.11;
      streak(rng() * w, y, 5 + rng() * 16, rng() > 0.4 ? '#eaf4ff' : '#9fd0ff', (em ? 0.6 : 0.85) * (0.3 + rng() * 0.7));
    }
  };
  const mat = new THREE.MeshStandardMaterial({
    map: canvasTex(128, 512, paint(false)),
    emissiveMap: canvasTex(128, 512, paint(true)),
    emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.3, roughness: 0.22, metalness: 0.55,
  });
  const water = new THREE.Mesh(g, mat);
  water.receiveShadow = true;
  group.add(water);
  // drifting glints
  const glintTex = canvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const rng = mulberry(77);
    for (let i = 0; i < 46; i++) {
      c.fillStyle = `rgba(${rng() > 0.5 ? '255,214,160' : '200,225,255'},${0.25 + rng() * 0.5})`;
      c.fillRect(rng() * w, rng() * h, 3 + rng() * 10, 1.5);
    }
  }, { repeat: [1.5, 7] });
  const glints = new THREE.Mesh(
    g.clone().translate(0, 0.004, 0),
    new THREE.MeshBasicMaterial({ map: glintTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, opacity: 0.7 }),
  );
  glints.renderOrder = 2;
  group.add(glints);
  return glintTex;
}

function georgianFlag(c, w, h) {
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#e3241b';
  const t = h * 0.19;
  c.fillRect(w / 2 - t / 2, 0, t, h);
  c.fillRect(0, h / 2 - t / 2, w, t);
  const a = h * 0.125;
  const n = h * 0.022;
  const f = h * 0.05;
  for (const qx of [w * 0.215, w * 0.785]) {
    for (const qy of [h * 0.2, h * 0.8]) {
      for (let k = 0; k < 4; k++) {
        c.save();
        c.translate(qx, qy);
        c.rotate((k * Math.PI) / 2);
        c.beginPath();
        c.moveTo(-n, 0);
        c.lineTo(-f, -a);
        c.lineTo(f, -a);
        c.lineTo(n, 0);
        c.closePath();
        c.fill();
        c.restore();
      }
    }
  }
}

function makeFlag(h, w) {
  const f = flag(georgianFlag, { h, w });
  const cloth = f.children[f.children.length - 1];
  cloth.material.emissive = new THREE.Color('#ffffff');
  cloth.material.emissiveMap = cloth.material.map;
  cloth.material.emissiveIntensity = 0.42;
  return f;
}

// ---------- more materials ----------

// Gilding that gleams in the floodlights: metal, plus a little of its own colour.
function goldMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.88 });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * 0.42;',
    );
  };
  m.customProgramCacheKey = () => 'tbilisi-gold';
  return m;
}

// Glossy paint whose pale parts (lit windows) shine: lets a cable car cabin be one draw call.
function cabinMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.3 });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * smoothstep(0.62, 0.74, diffuseColor.g) * 1.6;',
    );
  };
  m.customProgramCacheKey = () => 'tbilisi-cabin';
  return m;
}

// ---------- the landmark atlas: Opera, Parliament, Orbeliani bath, the clock tower ----------

const AW = 1024;
const AH = 512;
const AR = {
  opF: [0, 0, 512, 256], // Opera: the arcaded front
  opP: [512, 0, 256, 256], // Opera: the entrance portal
  bath: [768, 0, 256, 256], // Chreli-Abano: the blue-tiled facade
  parl: [0, 256, 512, 256], // Parliament: the wall behind the colonnade
  side: [512, 256, 256, 256], // side walls in striped stone
  clk: [768, 256, 248, 256], // patchwork of stones and ceramics for the clock tower
  roof: [1018, 262, 4, 4],
  tile: [800, 150, 30, 40], // plain blue tiles
};

function horseshoePath(c, cx, cy, r, yb, th = 0.5) {
  const jx = r * Math.sin(th);
  c.beginPath();
  c.moveTo(cx - jx, yb);
  c.lineTo(cx - jx, cy + r * Math.cos(th));
  c.arc(cx, cy, r, Math.PI / 2 + th, Math.PI / 2 - th);
  c.lineTo(cx + jx, yb);
  c.closePath();
}

function voussoirs(c, cx, cy, r, ring, th, n, c1, c2) {
  const a0 = Math.PI / 2 + th;
  const a1 = Math.PI / 2 - th + Math.PI * 2;
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 2 ? c1 : c2;
    c.beginPath();
    c.moveTo(cx, cy);
    c.arc(cx, cy, r + ring, a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n);
    c.closePath();
    c.fill();
  }
}

function pointedPath(c, x, y, w, ys, yb) {
  c.beginPath();
  c.moveTo(x, yb);
  c.lineTo(x, ys);
  c.quadraticCurveTo(x, y + (ys - y) * 0.2, x + w / 2, y);
  c.quadraticCurveTo(x + w, y + (ys - y) * 0.2, x + w, ys);
  c.lineTo(x + w, yb);
  c.closePath();
}

function warmFill(c, y0, y1, k = 0) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, k ? '#ffd27e' : '#fff0c0');
  g.addColorStop(1, k ? '#e8782e' : '#ffa448');
  return g;
}

// Each painter draws the wall, then (for the glow map) darkens it to a floodlit
// dimness, then draws the lit openings at full strength.
function paintOpera(c, [X, Y, W, H], em) {
  const terra = '#a3432b';
  const cream = '#f4dcae';
  const g = c.createLinearGradient(0, Y, 0, Y + H);
  g.addColorStop(0, '#e6bf84');
  g.addColorStop(1, '#bf8f55');
  c.fillStyle = g;
  c.fillRect(X, Y, W, H);
  // striped courses on the ground floor
  c.fillStyle = 'rgba(180,86,58,0.32)';
  for (let y = Y + H * 0.52; y < Y + H - 10; y += 13) c.fillRect(X, y, W, 5);
  // frieze of diamonds along the top
  c.fillStyle = terra;
  c.fillRect(X, Y, W, H * 0.1);
  c.fillStyle = cream;
  for (let x = X + 8; x < X + W; x += 16) {
    c.beginPath();
    c.moveTo(x, Y + 3);
    c.lineTo(x + 6, Y + H * 0.05);
    c.lineTo(x, Y + H * 0.1 - 3);
    c.lineTo(x - 6, Y + H * 0.05);
    c.fill();
  }
  // string course
  c.fillStyle = terra;
  c.fillRect(X, Y + H * 0.5 - 4, W, 7);
  c.fillStyle = cream;
  c.fillRect(X, Y + H * 0.5 + 3, W, 3);
  c.fillStyle = '#8e7558';
  c.fillRect(X, Y + H - 9, W, 9);
  const n = 5;
  const bw = W / n;
  for (let i = 0; i <= n; i++) {
    c.fillStyle = cream;
    c.fillRect(X + i * bw - 4, Y + H * 0.1, 8, H * 0.9 - 9);
  }
  const arches = [];
  const wins = [];
  for (let i = 0; i < n; i++) {
    const cx = X + (i + 0.5) * bw;
    const r = bw * 0.3;
    const cy = Y + H * 0.7;
    voussoirs(c, cx, cy, r, r * 0.34, 0.5, 15, terra, cream);
    arches.push([cx, cy, r]);
    for (const s of [-1, 1]) {
      const wx = cx + s * bw * 0.15 - bw * 0.08;
      c.fillStyle = terra;
      pointedPath(c, wx - 3, Y + H * 0.17 - 3, bw * 0.16 + 6, Y + H * 0.26, Y + H * 0.45 + 3);
      c.fill();
      wins.push(wx);
    }
    c.fillStyle = terra;
    c.beginPath();
    c.arc(cx, Y + H * 0.2, 5, 0, Math.PI * 2);
    c.fill();
  }
  if (em) {
    c.fillStyle = 'rgba(0,0,0,0.84)';
    c.fillRect(X, Y, W, H);
  }
  for (const [cx, cy, r] of arches) {
    c.fillStyle = warmFill(c, cy - r, Y + H);
    horseshoePath(c, cx, cy, r, Y + H - 9, 0.5);
    c.fill();
    c.fillStyle = 'rgba(70,30,20,0.55)';
    c.fillRect(cx - 1.5, cy - r * 0.2, 3, Y + H - cy);
    c.fillRect(cx - r * 0.5, Y + H - 40, r, 3);
  }
  for (const wx of wins) {
    c.fillStyle = warmFill(c, Y + H * 0.17, Y + H * 0.45, 1);
    pointedPath(c, wx, Y + H * 0.17, bw * 0.16, Y + H * 0.26, Y + H * 0.45);
    c.fill();
  }
}

function paintPortal(c, [X, Y, W, H], em) {
  const terra = '#a3432b';
  const cream = '#f4dcae';
  const g = c.createLinearGradient(0, Y, 0, Y + H);
  g.addColorStop(0, '#e6bf84');
  g.addColorStop(1, '#bf8f55');
  c.fillStyle = g;
  c.fillRect(X, Y, W, H);
  c.fillStyle = 'rgba(180,86,58,0.32)';
  for (let y = Y + 30; y < Y + H; y += 13) c.fillRect(X, y, W, 5);
  c.fillStyle = terra;
  c.fillRect(X, Y, W, 18);
  // the alfiz: a frame round the great arch
  c.strokeStyle = terra;
  c.lineWidth = 7;
  c.strokeRect(X + 22, Y + 34, W - 44, H - 40);
  c.strokeStyle = cream;
  c.lineWidth = 3;
  c.strokeRect(X + 30, Y + 42, W - 60, H - 52);
  const cx = X + W / 2;
  const r = W * 0.27;
  const cy = Y + H * 0.52;
  voussoirs(c, cx, cy, r, r * 0.32, 0.45, 21, terra, cream);
  if (em) {
    c.fillStyle = 'rgba(0,0,0,0.84)';
    c.fillRect(X, Y, W, H);
  }
  c.fillStyle = warmFill(c, cy - r, Y + H);
  horseshoePath(c, cx, cy, r, Y + H - 6, 0.45);
  c.fill();
  c.fillStyle = 'rgba(70,30,20,0.6)';
  for (const dx of [-r * 0.45, 0, r * 0.45]) c.fillRect(cx + dx - 2, cy, 4, Y + H - cy);
  c.fillRect(cx - r, cy + 6, r * 2, 3);
  for (const dx of [-60, 0, 60]) {
    c.fillStyle = warmFill(c, Y + 18, Y + 32, 1);
    c.fillRect(cx + dx - 8, Y + 20, 16, 10);
  }
}

function paintBath(c, [X, Y, W, H], em) {
  c.fillStyle = '#1d5a92';
  c.fillRect(X, Y, W, H);
  // mosaic: eight-pointed stars on a blue ground
  for (let y = Y + 30; y < Y + H; y += 16) {
    for (let x = X + ((y / 16) % 2) * 8; x < X + W; x += 16) {
      c.fillStyle = '#37b2c4';
      c.fillRect(x - 3.5, y - 3.5, 7, 7);
      c.save();
      c.translate(x, y);
      c.rotate(Math.PI / 4);
      c.fillRect(-3.5, -3.5, 7, 7);
      c.restore();
      c.fillStyle = '#e8f2ee';
      c.fillRect(x + 6, y + 6, 2, 2);
    }
  }
  // a band of white tiles with blue script along the top
  c.fillStyle = '#efe7d3';
  c.fillRect(X, Y, W, 26);
  c.strokeStyle = '#1d5a92';
  c.lineWidth = 2;
  for (let x = X + 6; x < X + W - 8; x += 9) {
    c.beginPath();
    c.arc(x, Y + 15, 3 + ((x * 7) % 3), Math.PI, 0);
    c.stroke();
  }
  c.fillStyle = '#e9a83a';
  c.fillRect(X, Y + 26, W, 3);
  // the iwan: a tall pointed arch framed in white and turquoise
  const ix = X + 58;
  const iw = W - 116;
  c.fillStyle = '#f1e9d6';
  pointedPath(c, ix - 10, Y + 34, iw + 20, Y + 96, Y + H);
  c.fill();
  c.fillStyle = '#45c6cc';
  pointedPath(c, ix - 3, Y + 42, iw + 6, Y + 98, Y + H);
  c.fill();
  c.fillStyle = '#143d72';
  pointedPath(c, ix + 3, Y + 50, iw - 6, Y + 100, Y + H);
  c.fill();
  // stalactite niches in the head of the arch
  c.strokeStyle = '#5fb7d6';
  c.lineWidth = 2;
  for (let row = 0; row < 3; row++) {
    const yy = Y + 84 + row * 14;
    const span = 18 + row * 22;
    for (let x = X + W / 2 - span; x <= X + W / 2 + span; x += 14) {
      c.beginPath();
      c.arc(x, yy, 6, Math.PI, 0);
      c.stroke();
    }
  }
  c.fillStyle = '#c9bda4';
  c.fillRect(X, Y + H - 8, W, 8);
  if (em) {
    c.fillStyle = 'rgba(0,0,0,0.7)';
    c.fillRect(X, Y, W, H);
  }
  // lit door and lattice window
  c.fillStyle = warmFill(c, Y + 160, Y + H);
  pointedPath(c, X + W / 2 - 24, Y + 158, 48, Y + 182, Y + H - 8);
  c.fill();
  c.fillStyle = warmFill(c, Y + 112, Y + 146, 1);
  c.fillRect(X + W / 2 - 22, Y + 114, 44, 32);
  c.strokeStyle = 'rgba(20,40,80,0.8)';
  c.lineWidth = 2;
  for (let k = 1; k < 4; k++) {
    c.beginPath();
    c.moveTo(X + W / 2 - 22 + k * 11, Y + 114);
    c.lineTo(X + W / 2 - 22 + k * 11, Y + 146);
    c.moveTo(X + W / 2 - 22, Y + 114 + k * 8);
    c.lineTo(X + W / 2 + 22, Y + 114 + k * 8);
    c.stroke();
  }
  for (const wx of [X + 14, X + W - 40]) {
    c.fillStyle = '#f1e9d6';
    pointedPath(c, wx - 3, Y + 115, 32, Y + 132, Y + 182);
    c.fill();
    c.fillStyle = warmFill(c, Y + 118, Y + 180, 1);
    pointedPath(c, wx, Y + 118, 26, Y + 134, Y + 179);
    c.fill();
  }
}

function paintParliament(c, [X, Y, W, H], em) {
  const g = c.createLinearGradient(0, Y, 0, Y + H);
  g.addColorStop(0, '#a29280');
  g.addColorStop(1, '#7c6e5e');
  c.fillStyle = g;
  c.fillRect(X, Y, W, H);
  c.fillStyle = 'rgba(255,240,220,0.25)';
  c.fillRect(X, Y + H * 0.48, W, 5);
  const n = 9;
  const bw = W / n;
  const wins = [];
  for (let i = 0; i < n; i++) {
    const cx = X + (i + 0.5) * bw;
    c.fillStyle = '#c9bba5';
    c.fillRect(cx - 16, Y + 26, 32, 84);
    c.fillRect(cx - 18, Y + 136, 36, 112);
    wins.push(cx);
  }
  if (em) {
    c.fillStyle = 'rgba(0,0,0,0.75)';
    c.fillRect(X, Y, W, H);
  }
  for (const cx of wins) {
    c.fillStyle = warmFill(c, Y + 30, Y + 106, 1);
    c.fillRect(cx - 12, Y + 30, 24, 76);
    c.fillStyle = warmFill(c, Y + 140, Y + H - 8);
    c.beginPath();
    c.moveTo(cx - 14, Y + H - 8);
    c.lineTo(cx - 14, Y + 154);
    c.arc(cx, Y + 154, 14, Math.PI, 0);
    c.lineTo(cx + 14, Y + H - 8);
    c.fill();
    c.fillStyle = 'rgba(60,40,30,0.6)';
    c.fillRect(cx - 1.5, Y + 30, 3, 76);
    c.fillRect(cx - 12, Y + 66, 24, 3);
    c.fillRect(cx - 1.5, Y + 154, 3, H - 162);
  }
}

function paintSide(c, [X, Y, W, H], em) {
  const g = c.createLinearGradient(0, Y, 0, Y + H);
  g.addColorStop(0, '#e6bf84');
  g.addColorStop(1, '#bf8f55');
  c.fillStyle = g;
  c.fillRect(X, Y, W, H);
  c.fillStyle = 'rgba(180,86,58,0.3)';
  for (let y = Y + 12; y < Y + H; y += 13) c.fillRect(X, y, W, 5);
  c.fillStyle = '#b4563a';
  c.fillRect(X, Y, W, 14);
  c.fillRect(X, Y + H * 0.5, W, 6);
  if (em) {
    c.fillStyle = 'rgba(0,0,0,0.84)';
    c.fillRect(X, Y, W, H);
  }
  const rng = mulberry(55);
  for (let f = 0; f < 2; f++) {
    for (let k = 0; k < 3; k++) {
      const x = X + 26 + k * 78;
      const y = Y + 34 + f * 112;
      c.fillStyle = rng() < 0.7 ? warmFill(c, y, y + 70, f) : '#2e3550';
      pointedPath(c, x, y, 32, y + 18, y + 72);
      c.fill();
    }
  }
}

function paintPatchwork(c, [X, Y, W, H], em) {
  const rng = mulberry(1981);
  c.fillStyle = '#cbb592';
  c.fillRect(X, Y, W, H);
  const cols = ['#dcc7a2', '#b9a58a', '#a8644c', '#c98a6c', '#8f8a84', '#e8dfca', '#3f8f9a', '#5aa7b5', '#2f6f8a', '#d9b26a'];
  for (let i = 0; i < 160; i++) {
    const w = 10 + rng() * 34;
    const h = 7 + rng() * 22;
    const x = X + rng() * (W - w);
    const y = Y + rng() * (H - h);
    c.fillStyle = cols[(rng() * cols.length) | 0];
    c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(60,40,30,0.45)';
    c.lineWidth = 1.5;
    c.strokeRect(x, y, w, h);
    if (rng() < 0.2) {
      // a little painted ceramic
      c.fillStyle = '#f4efe2';
      c.beginPath();
      c.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.32, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#2f6f8a';
      c.beginPath();
      c.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.16, 0, Math.PI * 2);
      c.fill();
    }
  }
  if (em) {
    c.fillStyle = 'rgba(0,0,0,0.68)';
    c.fillRect(X, Y, W, H);
  }
}

let ATLAS = null;
let ARM = null; // one arm of a Bolnisi cross, flat on the ground
function landmarkAtlas() {
  if (ATLAS) return ATLAS;
  const paint = (em) => (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, AW, AH);
    paintOpera(c, AR.opF, em);
    paintPortal(c, AR.opP, em);
    paintBath(c, AR.bath, em);
    paintParliament(c, AR.parl, em);
    paintSide(c, AR.side, em);
    paintPatchwork(c, AR.clk, em);
    c.fillStyle = em ? '#0c0b0e' : '#6d6676';
    c.fillRect(1016, 256, 8, 256);
  };
  ATLAS = { map: canvasTex(AW, AH, paint(false)), emissiveMap: canvasTex(AW, AH, paint(true)) };
  return ATLAS;
}

// A box on y = 0 whose faces show rectangles of the atlas: { front, back, side, top }.
function atlasBox(w, h, d, faces) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  const uv = g.attributes.uv;
  const order = ['side', 'side', 'top', 'top', 'front', 'back'];
  for (let f = 0; f < 6; f++) {
    const r = faces[order[f]] || faces.side || AR.roof;
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (r[0] + uv.getX(i) * r[2]) / AW, 1 - (r[1] + (1 - uv.getY(i)) * r[3]) / AH);
    }
  }
  return g;
}

function placeGeo(list, g, x, y, z, ry = 0, m = null) {
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  if (m) g.applyMatrix4(m);
  list.push(g);
  return g;
}

// ---------- horsemen ----------

// A horse facing +x in its own frame, about 1.3 long and 1.3 tall to the ears,
// rearing by `rear` radians about its hind quarters. o.rider(T, seat) adds a rider.
function horse(B, at, ry, s, o) {
  const c = o.color;
  const to = o.to;
  const mat = o.mat;
  const rear = o.rear || 0;
  const add = (bk, geo, e = {}) => bk.add(geo, c, { at: e.at, rot: e.rot, scale: e.scale, mat, to: e.flat ? undefined : to });
  B.sub({ at, rot: [0, ry, 0], scale: s }, (H) => {
    for (const sz of [-0.09, 0.09]) {
      add(H, G.tube([[-0.3, 0.56, sz], [-0.42, 0.3, sz], [-0.36, 0.03, sz]], 0.045, 6, 5));
      add(H, G.cyl(0.05, 0.055, 0.05, 6, { base: true }), { at: [-0.36, 0, sz] });
    }
    H.sub({ at: [-0.3, 0.56, 0], rot: [0, 0, rear] }, (T) => {
      add(T, G.sphere(0.5, 12, 8), { at: [0.36, 0.12, 0], scale: [0.98, 0.42, 0.34] });
      add(T, G.sphere(0.2, 10, 8), { at: [0.02, 0.13, 0], scale: [1.1, 1, 0.9] });
      add(T, G.tube([[0.66, 0.2, 0], [0.8, 0.42, 0], [0.86, 0.6, 0]], 0.1, 6, 6));
      add(T, G.cyl(0.05, 0.08, 0.32, 6), { at: [0.99, 0.5, 0], rot: [0, 0, -2.16] });
      for (const sz of [-0.03, 0.03]) add(T, G.cone(0.025, 0.09, 4), { at: [0.86, 0.7, sz], rot: [0, 0, -0.3] });
      add(T, G.box(0.36, 0.05, 0.035), { at: [0.74, 0.5, 0], rot: [0, 0, 0.95] });
      add(T, G.tube([[-0.14, 0.2, 0], [-0.3, 0.1, 0], [-0.32, -0.22, 0]], 0.045, 6, 5));
      for (const sz of [-0.09, 0.09]) {
        if (rear > 0.2) add(T, G.tube([[0.62, 0.02, sz], [0.82, -0.06, sz], [0.74, -0.3, sz]], 0.04, 6, 5));
        else add(T, G.tube([[0.62, 0, sz], [0.66, -0.28, sz], [0.64, -0.55, sz]], 0.04, 6, 5));
      }
      if (o.rider) {
        T.sub({ at: [0.34, 0.33, 0], rot: [0, 0, -rear * 0.75] }, (Rr) => {
          for (const sz of [-0.13, 0.13]) add(Rr, G.tube([[0, 0.02, sz * 0.7], [0.1, -0.12, sz], [0.04, -0.3, sz]], 0.035, 5, 5));
          add(Rr, G.cyl(0.07, 0.095, 0.27, 8, { base: true }), { at: [0, -0.02, 0] });
          add(Rr, G.sphere(0.065, 8, 6), { at: [0.01, 0.33, 0] });
          o.rider(Rr, add);
        });
      }
    });
  });
}

// ---------- new landmarks ----------

function freedomSquare(K) {
  const { b, bm, gold, lights, floods } = K;
  const { x, z } = FS;
  const y = BASE;
  // the round square: a ring of road round a stone island and a ring of flowers
  b.add(G.cyl(0.62, 0.62, 0.012, 36, { base: true }), '#4b4853', { at: [x, y, z] });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    b.add(G.box(0.08, 0.006, 0.018), '#e4dccb', { at: [x + Math.cos(a) * 0.5, y + 0.012, z + Math.sin(a) * 0.5], rot: [0, -a + Math.PI / 2, 0] });
  }
  b.add(G.cyl(0.4, 0.41, 0.045, 28, { base: true }), '#d8cfbd', { at: [x, y, z] });
  b.add(G.cyl(0.36, 0.36, 0.05, 28, { base: true }), '#35603f', { at: [x, y, z] });
  const rng = mulberry(26);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + rng() * 0.1;
    const r = 0.27 + rng() * 0.06;
    b.add(G.ico(0.024, 0), rng() < 0.5 ? '#e0443c' : '#f6f1e6', { at: [x + Math.cos(a) * r, y + 0.07, z + Math.sin(a) * r], mat: 'flat' });
  }
  b.add(G.cyl(0.21, 0.22, 0.055, 16, { base: true }), '#cfc4b0', { at: [x, y, z] });
  // the column: stepped base, red granite pedestal, pale shaft, gilded capital
  bm.add(G.cyl(0.17, 0.18, 0.05, 8, { base: true }), '#cdbfa6', { at: [x, y + 0.05, z], rot: [0, Math.PI / 8, 0] });
  bm.add(G.cyl(0.14, 0.15, 0.05, 8, { base: true }), '#d9ccb2', { at: [x, y + 0.1, z], rot: [0, Math.PI / 8, 0] });
  bm.add(G.rbox(0.2, 0.3, 0.2, 0.015, { base: true }), '#8f5a50', { at: [x, y + 0.15, z], to: '#b27c6c' });
  bm.add(G.box(0.24, 0.035, 0.24, { base: true }), '#d9ccb2', { at: [x, y + 0.45, z] });
  const y1 = y + 0.485;
  const SH = 1.9;
  gold.add(G.cyl(0.085, 0.09, 0.05, 14, { base: true }), '#c8902e', { at: [x, y1, z], to: '#f0c862' });
  bm.add(G.cyl(0.054, 0.068, SH, 14, { base: true }), '#e4dac6', { at: [x, y1 + 0.05, z], to: '#fff6e4' });
  gold.add(G.torus(0.064, 0.008, 6, 16), '#e0b04a', { at: [x, y1 + 0.05 + SH * 0.33, z], rot: [Math.PI / 2, 0, 0] });
  const yc = y1 + 0.05 + SH;
  gold.add(G.torus(0.058, 0.01, 5, 14), '#d9a640', { at: [x, yc + 0.005, z], rot: [Math.PI / 2, 0, 0] });
  gold.add(G.lathe([[0.056, 0], [0.064, 0.03], [0.085, 0.07], [0.1, 0.09], [0, 0.09]], 14), '#c8902e', { at: [x, yc, z], to: '#ffd978' });
  gold.add(G.box(0.2, 0.025, 0.2, { base: true }), '#d9a640', { at: [x, yc + 0.09, z], rot: [0, Math.PI / 4 - 0.35, 0] });
  // a gilded plinth along the horse
  gold.add(G.rbox(0.3, 0.03, 0.12, 0.01, { base: true }), '#c8902e', { at: [x, yc + 0.115, z], rot: [0, -0.35, 0], to: '#f0c862' });
  // St George on his horse, lancing the dragon
  const ys = yc + 0.145;
  const gcol = { color: '#d8a03a', to: '#ffe08a' };
  const gx = x - 0.94 * 0.085;
  const gz = z - 0.34 * 0.085;
  horse(gold, [gx, ys, gz], -0.35, 0.29, {
    ...gcol,
    rear: 0.26,
    rider(Rr, add) {
      add(Rr, G.tube([[0.02, 0.22, 0.09], [0.16, 0.16, 0.14], [0.26, 0.2, 0.12]], 0.03, 6, 5));
      add(Rr, G.tube([[0.02, 0.22, -0.09], [0.12, 0.13, -0.1], [0.24, 0.1, -0.06]], 0.03, 6, 5));
      add(Rr, G.cone(0.07, 0.11, 8, { base: true }), { at: [0.01, 0.37, 0] });
      // the cloak streaming behind
      add(Rr, G.cone(0.1, 0.36, 6), { at: [-0.14, 0.2, 0], rot: [0, 0, 1.1], scale: [1, 1, 0.45] });
      // the lance, thrust down into the dragon
      add(Rr, G.cyl(0.012, 0.012, 1.2, 5), { at: [0.53, -0.16, 0.12], rot: [0, 0, 0.63] });
    },
  });
  gold.sub({ at: [gx, ys, gz], rot: [0, -0.35, 0], scale: 0.29 }, (D) => {
    D.add(G.tube([[0.1, 0.05, -0.2], [0.5, 0.04, -0.24], [0.85, 0.06, -0.08], [0.82, 0.1, 0.14], [1.02, 0.26, 0.12]], 0.07, 16, 6), '#c8902e', { to: '#ffd978' });
    D.add(G.cone(0.07, 0.2, 6), '#d9a640', { at: [1.08, 0.36, 0.12], rot: [0, 0, -0.6] });
    D.add(G.extrude([[0, 0], [0.34, 0.32], [0.16, 0.02]], 0.02), '#e0b04a', { at: [0.6, 0.08, -0.22], rot: [0.5, 0, 0] });
    D.add(G.tube([[0.1, 0.05, -0.2], [-0.2, 0.04, -0.1], [-0.36, 0.06, 0.12]], 0.04, 8, 5), '#c8902e');
  });
  lights.halo(x, ys + 0.2, z + 0.05, 0.42, '#ffd27a', 0.6);
  lights.halo(x, yc - 0.6, z + 0.05, 0.3, '#ffe0a0', 0.25);
  for (const [hx, hz] of [[-0.16, 0.16], [0.16, 0.16]]) lights.halo(x + hx, y + 0.12, z + hz, 0.2, '#ffd9a0', 0.5);
  lights.pool(x, y + 0.06, z, 0.5, '#ffc070', 0.3);
  floods.push({ x, z: z + 0.2, r: 0.9, k: 0.25 });
  // ornate lamps round the square
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * 0.08 + (i / 5) * Math.PI * 0.84;
    K.lamp(x + Math.cos(a) * 0.72, z - Math.sin(a) * 0.62, 0.62, y);
  }
}

function opera(K) {
  const { bm, gold, ta, lights, floods, glow } = K;
  const { x, z } = OPERA;
  const y = BASE + 0.02;
  const W = 1.5;
  const D = 0.8;
  const H = 0.56;
  const zf = z + D / 2;
  bm.add(G.box(W + 0.08, 0.6, D + 0.08), '#8a6f4c', { at: [x, y - 0.28, z], to: '#b89366' });
  placeGeo(ta, atlasBox(W, H, D, { front: AR.opF, side: AR.side, back: AR.side, top: AR.roof }), x, y, z);
  bm.add(G.box(W + 0.05, 0.03, D + 0.05), '#e9c68c', { at: [x, y + H + 0.015, z] });
  // Moorish stepped merlons along the front and sides
  const merlon = (mx, mz, ry = 0) => {
    bm.add(G.box(0.055, 0.035, 0.03, { base: true }), '#e2b878', { at: [mx, y + H + 0.03, mz], rot: [0, ry, 0] });
    bm.add(G.box(0.03, 0.03, 0.03, { base: true }), '#e2b878', { at: [mx, y + H + 0.065, mz], rot: [0, ry, 0] });
  };
  for (let i = 0; i < 15; i++) merlon(x - W / 2 + (i + 0.5) * (W / 15), zf - 0.01);
  for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) merlon(x + sx * (W / 2 - 0.01), zf - 0.06 - i * 0.1, Math.PI / 2);
  // the projecting portal
  const PW = 0.52;
  const PH = 0.74;
  placeGeo(ta, atlasBox(PW, PH, 0.12, { front: AR.opP, side: AR.side, top: AR.roof }), x, y, zf + 0.055);
  bm.add(G.box(PW + 0.04, 0.03, 0.16), '#e9c68c', { at: [x, y + PH + 0.015, zf + 0.055] });
  for (let i = 0; i < 5; i++) {
    const mx = x - PW / 2 + (i + 0.5) * (PW / 5);
    bm.add(G.box(0.05, 0.04, 0.03, { base: true }), '#e2b878', { at: [mx, y + PH + 0.03, zf + 0.11] });
    bm.add(G.box(0.026, 0.03, 0.03, { base: true }), '#e2b878', { at: [mx, y + PH + 0.07, zf + 0.11] });
  }
  // slim turrets either side of the portal and towers at the corners
  const kiosk = (kx, kz, r, h) => {
    bm.add(G.cyl(r, r * 1.08, h, 8, { base: true }), '#c98d4c', { at: [kx, y, kz], to: '#e2b070' });
    for (const k of [0.3, 0.6]) bm.add(G.cyl(r * 1.05, r * 1.05, 0.02, 8, { base: true }), '#a3432b', { at: [kx, y + h * k, kz] });
    bm.add(G.cyl(r * 1.35, r * 1.1, 0.03, 8, { base: true }), '#e9c68c', { at: [kx, y + h, kz] });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      bm.add(G.box(r * 0.3, r * 1.4, r * 0.3, { base: true }), '#dcae6e', { at: [kx + Math.cos(a) * r * 0.8, y + h + 0.03, kz + Math.sin(a) * r * 0.8] });
    }
    glow.add(G.cyl(r * 0.7, r * 0.7, r * 1.3, 8, { base: true }), '#ffc870', { at: [kx, y + h + 0.03, kz], mat: 'glow' });
    bm.add(G.lathe([[r * 1.2, 0], [r * 1.35, r * 0.6], [r * 1.1, r * 1.3], [r * 0.5, r * 1.9], [r * 0.12, r * 2.3], [0, r * 2.4]], 10), '#2b5f66', { at: [kx, y + h + 0.03 + r * 1.4, kz], to: '#5f9e98' });
    gold.add(G.cone(r * 0.18, r * 1.2, 6, { base: true }), '#e0b04a', { at: [kx, y + h + 0.03 + r * 3.8, kz] });
  };
  kiosk(x - PW / 2 - 0.04, zf + 0.08, 0.04, 0.82);
  kiosk(x + PW / 2 + 0.04, zf + 0.08, 0.04, 0.82);
  for (const sx of [-1, 1]) {
    kiosk(x + sx * (W / 2 + 0.02), zf + 0.02, 0.085, 0.68);
    kiosk(x + sx * (W / 2 + 0.02), z - D / 2 + 0.02, 0.075, 0.62);
  }
  // the auditorium's ribbed dome on its windowed drum
  const yd = y + H + 0.02;
  const zd = z - 0.08;
  bm.add(G.cyl(0.27, 0.28, 0.11, 16, { base: true }), '#dcae6e', { at: [x, yd, zd] });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    glow.add(G.box(0.05, 0.06, 0.01), '#ffcf80', { at: [x + Math.sin(a) * 0.282, yd + 0.055, zd + Math.cos(a) * 0.282], rot: [0, a, 0], mat: 'glow' });
  }
  bm.add(G.lathe([[0.31, 0], [0.3, 0.07], [0.26, 0.15], [0.18, 0.22], [0.08, 0.26], [0, 0.27]], 16), '#3f646a', { at: [x, yd + 0.11, zd], to: '#7fa8a2' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pts = [[0.31, 0], [0.3, 0.07], [0.26, 0.15], [0.18, 0.22], [0.08, 0.26]].map(([r, h]) => [x + Math.sin(a) * (r + 0.008), yd + 0.11 + h, zd + Math.cos(a) * (r + 0.008)]);
    bm.add(G.tube(pts, 0.008, 8, 4), '#e2b878');
  }
  bm.add(G.cyl(0.05, 0.06, 0.08, 8, { base: true }), '#dcae6e', { at: [x, yd + 0.37, zd] });
  gold.add(G.lathe([[0.05, 0], [0.06, 0.03], [0.03, 0.07], [0.008, 0.12], [0, 0.13]], 8), '#e0b04a', { at: [x, yd + 0.45, zd] });
  lights.pool(x, BASE + 0.02, zf + 0.25, 0.9, '#ffb866', 0.3, 0.28);
  for (const hx of [-0.55, 0, 0.55]) lights.halo(x + hx, y + 0.1, zf + 0.2, 0.28, '#ffcf8a', 0.42);
  floods.push({ x, z: zf, r: 1.2, k: 0.3 });
}

function parliament(K) {
  const { b, bm, ta, lights, floods } = K;
  const { x, z } = PARL;
  const y = BASE + 0.02;
  const W = 1.46;
  const D = 0.66;
  const H = 0.62;
  const zf = z + D / 2;
  bm.add(G.box(W + 0.1, 0.6, D + 0.2), '#8f8272', { at: [x, y - 0.27, z + 0.04], to: '#c2b49e' });
  for (let i = 0; i < 3; i++) b.add(G.box(W * 0.62 - i * 0.04, 0.025, 0.05), '#9a8870', { at: [x, y + 0.0125 + i * 0.025, zf + 0.13 - i * 0.045] });
  b.add(G.box(W + 0.06, 0.08, D + 0.12), '#7c6c58', { at: [x, y + 0.04, z + 0.02] });
  placeGeo(ta, atlasBox(W, H, D - 0.16, { front: AR.parl, side: AR.side, back: AR.side, top: AR.roof }), x, y + 0.08, z - 0.08);
  // the great colonnade of square piers
  const n = 10;
  for (let i = 0; i < n; i++) {
    const px = x - W / 2 + 0.03 + (i * (W - 0.06)) / (n - 1);
    b.add(G.box(0.07, 0.03, 0.07, { base: true }), '#6f604f', { at: [px, y + 0.08, zf - 0.035] });
    b.add(G.box(0.055, 0.5, 0.055, { base: true }), '#7e6d5a', { at: [px, y + 0.11, zf - 0.035], to: '#a89379' });
  }
  b.add(G.box(W + 0.04, 0.09, 0.2), '#8c7a63', { at: [x, y + 0.65, zf - 0.08], to: '#ae9a7e' });
  b.add(G.box(W + 0.08, 0.025, 0.24), '#b8a486', { at: [x, y + 0.705, zf - 0.08] });
  b.add(G.box(W - 0.02, 0.06, D - 0.1), '#7e6d5a', { at: [x, y + 0.73, z - 0.02] });
  for (let i = 0; i < 24; i++) b.add(G.box(0.02, 0.04, 0.02, { base: true }), '#a89379', { at: [x - W / 2 + 0.04 + (i * (W - 0.08)) / 23, y + 0.72, zf - 0.02] });
  b.add(G.box(W + 0.02, 0.015, 0.025), '#a89379', { at: [x, y + 0.765, zf - 0.02] });
  lights.pool(x, BASE + 0.02, zf + 0.22, 0.9, '#ffc070', 0.26, 0.26);
  for (const hx of [-0.6, 0, 0.6]) lights.halo(x + hx, y + 0.1, zf + 0.16, 0.2, '#ffd9a0', 0.25);
  floods.push({ x, z: zf, r: 1.1, k: 0.28 });
  return [x + 0.45, y + 0.79, z - 0.15];
}

function abanotubani(K) {
  const { b, bm, gold, ta, lights, floods, glow } = K;
  const by = BASE;
  // the square sunk round the bath domes, with low brick domes rising out of the paving
  b.add(G.rbox(1.9, 0.06, 0.95, 0.02, { base: true }), '#7a6a66', { at: [BATHS.x + 0.15, by - 0.03, BATHS.z - 0.05] });
  const domes = [[6.05, -1.25, 0.2], [6.4, -0.95, 0.17], [6.72, -1.28, 0.25], [7.08, -0.97, 0.2], [7.36, -1.3, 0.17], [6.08, -0.84, 0.12], [7.5, -0.82, 0.12], [6.38, -1.42, 0.12]];
  for (const [dx, dz, r] of domes) {
    b.add(G.cyl(r * 1.06, r * 1.12, 0.07, 12, { base: true }), '#a9654a', { at: [dx, by, dz], to: '#c88563' });
    b.add(G.dome(r, 12, 6), '#9a583f', { at: [dx, by + 0.06, dz], scale: [1, 0.7, 1], to: '#d08a62' });
    // brick courses
    b.add(G.torus(r * 0.82, 0.008, 4, 14), '#c9846a', { at: [dx, by + 0.06 + r * 0.38, dz], rot: [Math.PI / 2, 0, 0] });
    // the glass lantern on top, lit from the steam room below
    b.add(G.cyl(0.04, 0.045, 0.012, 6, { base: true }), '#d9c7a8', { at: [dx, by + 0.06 + r * 0.68, dz] });
    glow.add(G.cyl(0.032, 0.035, 0.05, 6, { base: true }), '#ffd28a', { at: [dx, by + 0.07 + r * 0.68, dz], mat: 'glow' });
    b.add(G.cone(0.045, 0.04, 6, { base: true }), '#6a3a2c', { at: [dx, by + 0.12 + r * 0.68, dz] });
    lights.halo(dx, by + 0.1 + r * 0.7, dz, 0.18, '#ffb45a', 0.5);
  }
  floods.push({ x: 6.75, z: -1.0, r: 1.1, k: 0.22 });
  // Chreli-Abano: the blue mosaic facade, its tall pointed iwan and two minaret-like towers
  const fx = 5.45;
  const fz = -1.08;
  const FW = 0.84;
  const FH = 0.66;
  bm.add(G.box(FW + 0.04, 0.5, 0.48), '#4d6f86', { at: [fx, by - 0.24, fz] });
  placeGeo(ta, atlasBox(FW, FH, 0.44, { front: AR.bath, side: AR.tile, back: AR.tile, top: AR.roof }), fx, by, fz);
  // the raised head of the iwan
  const crest = [[-0.22, 0], [0.22, 0], [0.22, 0.06], [0.1, 0.12], [0, 0.2], [-0.1, 0.12], [-0.22, 0.06]];
  bm.add(G.extrude(crest, 0.06), '#2d7fae', { at: [fx, by + FH, fz + 0.2], to: '#7fd6dc' });
  bm.add(G.box(FW + 0.03, 0.025, 0.46), '#efe6d2', { at: [fx, by + FH + 0.012, fz] });
  for (const sx of [-1, 1]) {
    const tx = fx + sx * 0.26;
    const tz = fz + 0.2;
    bm.add(G.cyl(0.042, 0.05, 0.96, 10, { base: true }), '#2a7fae', { at: [tx, by, tz], to: '#8fe0e0' });
    for (const k of [0.25, 0.5]) bm.add(G.cyl(0.052, 0.052, 0.02, 10, { base: true }), '#efe6d2', { at: [tx, by + k * 0.96, tz] });
    bm.add(G.cyl(0.07, 0.05, 0.035, 10, { base: true }), '#efe6d2', { at: [tx, by + 0.8, tz] });
    glow.add(G.cyl(0.034, 0.034, 0.08, 8, { base: true }), '#ffd08a', { at: [tx, by + 0.835, tz], mat: 'glow' });
    bm.add(G.cyl(0.05, 0.05, 0.02, 10, { base: true }), '#efe6d2', { at: [tx, by + 0.915, tz] });
    bm.add(G.lathe([[0.048, 0], [0.05, 0.03], [0.035, 0.08], [0.01, 0.14], [0, 0.15]], 10), '#3aa8bc', { at: [tx, by + 0.935, tz], to: '#9fe6e0' });
    gold.add(G.cone(0.008, 0.06, 5, { base: true }), '#e0b04a', { at: [tx, by + 1.08, tz] });
  }
  lights.pool(fx, by + 0.02, fz + 0.45, 0.55, '#ffb45a', 0.32, 0.28);
  lights.halo(fx, by + 0.2, fz + 0.3, 0.42, '#7fd0ff', 0.22);
  floods.push({ x: fx, z: fz + 0.3, r: 0.7, k: 0.2, c: '#7fbfff' });
}

function clockTower(K) {
  const { b, bm, gold, ta, lights, floods, glow } = K;
  const { x, z } = CLK;
  const y0 = Math.min(height(x - 0.15, z), height(x + 0.15, z)) - 0.03;
  const lean = -0.075;
  const tilt = 0.03;
  const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, lean)), new THREE.Vector3(1, 1, 1));
  const rng = mulberry(1010);
  const segs = [[0.3, 0.27], [0.2, 0.25], [0.18, 0.24], [0.22, 0.23], [0.16, 0.22], [0.22, 0.21], [0.14, 0.2]];
  let yy = 0;
  let jog = 0;
  const tops = [];
  for (let i = 0; i < segs.length; i++) {
    const [h, w] = segs[i];
    const r1 = [AR.clk[0] + ((rng() * 170) | 0), AR.clk[1] + ((rng() * 140) | 0), 70, 110];
    const r2 = [AR.clk[0] + ((rng() * 170) | 0), AR.clk[1] + ((rng() * 140) | 0), 70, 110];
    jog += (rng() - 0.5) * 0.025;
    placeGeo(ta, atlasBox(w, h, w, { front: r1, back: r2, side: r2, top: AR.roof }), jog, yy, 0, (rng() - 0.5) * 0.14, M);
    tops.push([jog, yy + h, w]);
    yy += h;
  }
  b.sub({ at: [x, y0, z], rot: [tilt, 0, lean] }, (T) => {
    // ledges between the stages
    for (let i = 0; i < tops.length - 1; i++) {
      const [jx, ty, w] = tops[i];
      T.add(G.box(w + 0.05, 0.022, w + 0.05), i % 2 ? '#e6dcc6' : '#b9714f', { at: [jx, ty, 0], rot: [0, (i - 3) * 0.05, 0] });
    }
    // the door, a balcony and little arched windows
    T.add(G.box(0.1, 0.17, 0.012), '#4a2e24', { at: [0, 0.085, 0.137] });
    const [cx, cy] = [tops[4][0], tops[4][1]];
    T.add(G.cyl(0.085, 0.085, 0.02, 20), '#2c3e5a', { at: [cx, cy + 0.11, 0.115], rot: [Math.PI / 2, 0, 0] });
    T.add(G.box(0.006, 0.055, 0.006), '#1c1c24', { at: [cx + 0.008, cy + 0.13, 0.136], rot: [0, 0, -0.5] });
    T.add(G.box(0.006, 0.04, 0.006), '#1c1c24', { at: [cx - 0.01, cy + 0.1, 0.136], rot: [0, 0, -2.4] });
    T.add(G.box(0.17, 0.015, 0.07), '#5b3a2a', { at: [tops[3][0], tops[3][1] + 0.005, 0.15] });
    for (let i = 0; i < 6; i++) T.add(G.box(0.006, 0.05, 0.006), '#2a2a30', { at: [tops[3][0] - 0.075 + i * 0.03, tops[3][1] + 0.035, 0.18] });
    T.add(G.box(0.17, 0.008, 0.008), '#2a2a30', { at: [tops[3][0], tops[3][1] + 0.06, 0.18] });
    // the belfry and its little pointed roof, set askew
    const [tx, ty, tw] = tops[tops.length - 1];
    for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T.add(G.box(0.025, 0.16, 0.025, { base: true }), '#e6dcc6', { at: [tx + px * tw * 0.42, ty, pz * tw * 0.42] });
    T.add(G.box(tw + 0.04, 0.03, tw + 0.04, { base: true }), '#b9714f', { at: [tx, ty + 0.16, 0] });
    T.add(G.pyramid(tw + 0.08, 0.26), '#a0503a', { at: [tx + 0.01, ty + 0.19, 0], rot: [0.05, 0.3, -0.06], to: '#d98a62', mat: 'flat' });
  });
  // the clock face glowing, the bell and the angel in gold
  const [cx, cy] = [tops[4][0], tops[4][1]];
  glow.sub({ at: [x, y0, z], rot: [tilt, 0, lean] }, (T) => {
    T.add(G.cyl(0.068, 0.068, 0.012, 20), '#fff4d8', { at: [cx, cy + 0.11, 0.122], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
    for (const [wx, wy, wz] of [[tops[1][0], tops[1][1] - 0.1, 0.127], [tops[2][0], tops[2][1] - 0.09, 0.122], [tops[5][0], tops[5][1] - 0.08, 0.107]]) {
      T.add(G.box(0.04, 0.07, 0.01), '#ffc670', { at: [wx, wy, wz], mat: 'glow' });
    }
    const [tx, ty] = tops[tops.length - 1];
    T.add(G.sphere(0.035, 8, 6), '#ffd890', { at: [tx, ty + 0.09, 0], mat: 'glow' });
  });
  gold.sub({ at: [x, y0, z], rot: [tilt, 0, lean] }, (T) => {
    const [tx, ty] = tops[tops.length - 1];
    T.add(G.torus(0.07, 0.007, 5, 20), '#d9a640', { at: [cx, cy + 0.11, 0.128] });
    T.add(G.cyl(0.006, 0.006, 0.12, 5, { base: true }), '#d9a640', { at: [tx + 0.025, ty + 0.42, 0] });
    T.add(G.sphere(0.02, 8, 6), '#ffd978', { at: [tx + 0.025, ty + 0.55, 0] });
    // the angel who comes out to strike the bell
    T.add(G.cone(0.03, 0.08, 6, { base: true }), '#e0b04a', { at: [tops[3][0] + 0.05, tops[3][1] + 0.012, 0.15] });
    T.add(G.sphere(0.014, 6, 5), '#ffd978', { at: [tops[3][0] + 0.05, tops[3][1] + 0.105, 0.15] });
    T.add(G.box(0.08, 0.04, 0.006), '#ffd978', { at: [tops[3][0] + 0.05, tops[3][1] + 0.075, 0.14], rot: [0, 0, 0.3] });
  });
  // the puppet theatre's café at its foot
  bm.add(G.box(0.36, 0.26, 0.3, { base: true }), '#e6d4b4', { at: [x - 0.3, y0, z + 0.02], to: '#f3e6cc' });
  b.add(hipRoof(0.42, 0.36, 0.1), '#7c3a32', { at: [x - 0.3, y0 + 0.26, z + 0.02], to: '#b55a44', mat: 'flat' });
  glow.add(G.box(0.2, 0.1, 0.01), '#ffc670', { at: [x - 0.3, y0 + 0.1, z + 0.175], mat: 'glow' });
  b.add(G.box(0.26, 0.02, 0.08), '#2f8c8a', { at: [x - 0.3, y0 + 0.19, z + 0.2], rot: [0.35, 0, 0] });
  lights.halo(x, y0 + 0.2, z + 0.25, 0.32, '#ffbe70', 0.45);
  lights.halo(x - 0.05, y0 + 1.0, z + 0.15, 0.22, '#fff0c8', 0.35);
  floods.push({ x, z: z + 0.25, r: 0.75, k: 0.3 });
}

function metekhi(K) {
  const { b, bm, lights, floods } = K;
  const y = height(MET.x, MET.z);
  church(bm, b, MET.x + 0.05, y + 0.01, MET.z - 0.05, 0.62, { rot: -0.12, wall: '#f6d595', wall2: '#b98b55', roof: '#7f5a46', roof2: '#b08466' });
  // the cliff: crags falling to the river
  const rng = mulberry(311);
  for (let i = 0; i < 16; i++) {
    const zz = -1.95 - rng() * 1.55;
    const bank = rivX(zz) + RIV_HALF;
    const xx = bank + 0.02 + rng() * 0.3;
    const top = height(xx + 0.15, zz);
    const s = 0.14 + rng() * 0.12;
    b.add(G.ico(1, 0), rng() < 0.5 ? '#4a4352' : '#564a52', { at: [xx, WATER_Y + (top - WATER_Y) * (0.25 + rng() * 0.55), zz], scale: [s * 0.8, s * 1.6, s * 1.1], rot: [rng(), rng() * 3, rng()], to: '#857682', mat: 'flat' });
  }
  // the old fortress wall along the brink
  const wallPts = [[10.12, -2.05], [10.14, -2.5], [10.1, -2.95], [10.18, -3.35]];
  for (let i = 0; i < wallPts.length - 1; i++) {
    const [x0, z0] = wallPts[i];
    const [x1, z1] = wallPts[i + 1];
    const xm = (x0 + x1) / 2 + 0.12;
    const zm = (z0 + z1) / 2;
    const hy = Math.min(height(xm, zm), height(xm + 0.1, zm));
    const L = Math.hypot(x1 - x0, z1 - z0);
    const ang = Math.atan2(-(z1 - z0), x1 - x0);
    bm.add(G.box(L + 0.02, 0.28, 0.07), '#e3c28c', { at: [xm, hy + 0.02, zm], rot: [0, ang, 0], to: '#f2d9a6' });
    for (let k = 0; k < 4; k++) {
      const t = (k + 0.5) / 4;
      bm.add(G.box(0.045, 0.05, 0.07, { base: true }), '#f2d9a6', { at: [lerp(x0, x1, t) + 0.12, hy + 0.16, lerp(z0, z1, t)], rot: [0, ang, 0] });
    }
  }
  floods.push({ x: MET.x, z: MET.z + 0.3, r: 1.2, k: 0.42 });
  lights.halo(MET.x - 0.3, y + 0.1, MET.z + 0.45, 0.26, '#ffb860', 0.35);
  // King Vakhtang Gorgasali on his rearing horse, on a tall plinth at the brink
  const vy = height(VAK.x, VAK.z) - 0.02;
  bm.add(G.box(0.3, 0.06, 0.38, { base: true }), '#8a8076', { at: [VAK.x, vy, VAK.z] });
  bm.add(G.rbox(0.15, 0.36, 0.26, 0.012, { base: true }), '#5e5750', { at: [VAK.x, vy + 0.06, VAK.z], to: '#8c8278' });
  bm.add(G.box(0.18, 0.025, 0.29, { base: true }), '#9a9086', { at: [VAK.x, vy + 0.42, VAK.z] });
  horse(bm, [VAK.x - 0.02, vy + 0.445, VAK.z + 0.03], -2.75, 0.24, {
    color: '#3b3226',
    to: '#8c7350',
    rear: 0.55,
    rider(Rr, add) {
      add(Rr, G.tube([[0.02, 0.22, 0.09], [0.06, 0.4, 0.14], [0.12, 0.58, 0.12]], 0.03, 6, 5));
      add(Rr, G.tube([[0.02, 0.22, -0.09], [0.16, 0.16, -0.1], [0.3, 0.16, -0.05]], 0.03, 6, 5));
      add(Rr, G.cone(0.075, 0.14, 6, { base: true }), { at: [0.01, 0.37, 0] });
      add(Rr, G.box(0.05, 0.28, 0.2), { at: [-0.1, 0.16, 0], rot: [0, 0, 0.3] });
    },
  });
  lights.halo(VAK.x + 0.05, vy + 0.12, VAK.z + 0.2, 0.18, '#ffd9a0', 0.3);
  floods.push({ x: VAK.x, z: VAK.z + 0.2, r: 0.5, k: 0.3 });
}

// The two steel-and-glass tubes of the Rike concert hall. The glass skin shares the
// Bridge of Peace's lattice material; returns its geometries for merging.
function rikeTubes(K) {
  const { bm, glow, lights } = K;
  const prof = [[0.2, 0], [0.22, 0.12], [0.215, 0.45], [0.22, 0.85], [0.26, 1.15], [0.32, 1.4], [0.35, 1.5]];
  const out = [];
  const tube = (x, z, yaw, tilt, s) => {
    const y = BASE + 0.27 * s;
    const phi = -(Math.PI / 2 - tilt);
    const g = G.lathe(prof, 18);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 10, uv.getY(i) * 9);
    g.scale(s, s, s);
    g.rotateZ(phi);
    g.rotateY(yaw);
    g.translate(x, y, z);
    out.push(g);
    const rot = [0, yaw, phi];
    bm.add(G.lathe(prof.map(([r, h]) => [r * 0.9, h]), 14), '#46557a', { at: [x, y, z], rot, scale: s, to: '#9aa8cc' });
    bm.sub({ at: [x, y, z], rot, scale: s }, (T) => {
      for (const [k, r] of [[0.02, 0.205], [0.5, 0.222], [1.0, 0.235], [1.48, 0.35]]) {
        T.add(G.torus(r * 1.03, 0.014, 4, 18), '#eef3fb', { at: [0, k, 0], rot: [Math.PI / 2, 0, 0] });
      }
    });
    // the open, flared end glows warm; the narrow end is a dark glass disc
    const ax = Math.cos(tilt) * Math.cos(yaw);
    const ay = Math.sin(tilt);
    const az = -Math.cos(tilt) * Math.sin(yaw);
    const L = 1.48 * s;
    glow.add(G.cyl(0.33, 0.33, 0.01, 18), '#ffd9a0', { at: [x + ax * L, y + ay * L, z + az * L], rot, scale: s, mat: 'glow' });
    glow.add(G.cyl(0.19, 0.19, 0.01, 18), '#9fc6ff', { at: [x, y, z], rot, scale: s, mat: 'glow' });
    // legs
    for (const k of [0.25, 0.9]) {
      const px = x + ax * k * s;
      const pz = z + az * k * s;
      const py = y + ay * k * s;
      bm.add(G.cyl(0.018, 0.022, py - BASE, 6, { base: true }), '#cfd6e2', { at: [px, BASE, pz] });
    }
    lights.halo(x + ax * L, y + ay * L, z + az * L + 0.1, 0.5, '#ffcf8a', 0.3);
    lights.pool(x + ax * L * 0.5, BASE + 0.02, z + az * L * 0.5 + 0.25, 0.8, '#bcd8ff', 0.18, 0.35);
  };
  tube(11.58, -0.86, 0.2, 0.16, 0.95);
  tube(13.98, -1.98, Math.PI + 0.22, 0.2, 1.0);
  return out;
}

// ---------- the city ----------

export default {
  env: {
    skyTop: '#1b2152',
    skyBottom: '#f09a6c',
    sun: { color: '#c3b4f2', intensity: 1.7, dir: [-0.5, 0.85, 0.62] },
    hemi: { sky: '#8c9cf0', ground: '#7a5a66', intensity: 1.5 },
    fog: { color: '#473f70', amount: 0.2 },
    exposure: 1.3,
    night: 0.75,
    wet: 0,
    rain: 0,
  },

  backdrop(c, o) {
    const { w, h, sx, sy, unit: u } = o;
    const rng = mulberry(1808);
    // dusk: orange and rose at the horizon, indigo overhead
    const g = c.createLinearGradient(0, sy(0), 0, sy(17));
    g.addColorStop(0, '#ffb873');
    g.addColorStop(0.09, '#f79a6a');
    g.addColorStop(0.17, '#e37b78');
    g.addColorStop(0.27, '#b0679a');
    g.addColorStop(0.4, '#6a4f98');
    g.addColorStop(0.6, '#33367a');
    g.addColorStop(1, '#171d4c');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // the last glow where the sun went down
    const sg = c.createRadialGradient(sx(1.5), sy(0.6), 0, sx(1.5), sy(0.6), u * 13);
    sg.addColorStop(0, 'rgba(255,226,150,0.75)');
    sg.addColorStop(0.35, 'rgba(255,170,100,0.3)');
    sg.addColorStop(1, 'rgba(255,150,100,0)');
    c.fillStyle = sg;
    c.fillRect(0, 0, w, h);
    // first stars
    for (let i = 0; i < 420; i++) {
      const x = rng() * w;
      const yy = 4.2 + rng() * 19;
      const a = ss(4, 11, yy) * (0.35 + rng() * 0.65);
      const r = rng() < 0.08 ? 2.4 : 1 + rng() * 0.8;
      c.fillStyle = `rgba(${rng() > 0.7 ? '255,236,210' : '232,238,255'},${a})`;
      c.beginPath();
      c.arc(x, sy(yy), r, 0, Math.PI * 2);
      c.fill();
    }
    // a thin new moon
    c.save();
    const mx = sx(10.6);
    const my = sy(11.2);
    c.shadowColor = 'rgba(255,240,210,0.8)';
    c.shadowBlur = 26;
    c.fillStyle = '#fff3d6';
    c.beginPath();
    c.arc(mx, my, u * 0.5, 0, Math.PI * 2);
    c.arc(mx + u * 0.2, my - u * 0.1, u * 0.47, 0, Math.PI * 2, true);
    c.fill('evenodd');
    c.restore();
    // long thin clouds catching the afterglow
    for (let i = 0; i < 16; i++) {
      const cx = rng() * w;
      const cy = sy(2.6 + rng() * 5.5);
      const len = u * (4 + rng() * 9);
      const th = u * (0.12 + rng() * 0.22);
      const cg = c.createLinearGradient(0, cy - th, 0, cy + th);
      cg.addColorStop(0, 'rgba(120,90,150,0.0)');
      cg.addColorStop(0.45, 'rgba(150,100,150,0.42)');
      cg.addColorStop(1, 'rgba(255,170,120,0.62)');
      c.fillStyle = cg;
      c.beginPath();
      c.ellipse(cx, cy, len / 2, th, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(cx + len * 0.2, cy - th * 0.7, len / 3.4, th * 0.8, 0, 0, Math.PI * 2);
      c.fill();
    }
    // hazy far range
    const ridge = (fn, x0, x1, fill) => {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(sx(x0), sy(-1));
      for (let x = x0; x <= x1; x += 0.25) c.lineTo(sx(x), sy(fn(x)));
      c.lineTo(sx(x1), sy(-1));
      c.closePath();
      c.fill();
    };
    const far = (x) => 1.75 + 0.45 * Math.sin(x * 0.21 + 1) + 0.18 * Math.sin(x * 0.63) + 0.07 * Math.sin(x * 1.7);
    const fg = c.createLinearGradient(0, sy(2.4), 0, sy(0));
    fg.addColorStop(0, '#9a6690');
    fg.addColorStop(1, '#6a4f86');
    ridge(far, -42, 55, fg);
    // Mtatsminda, dark against the glow
    const TX = 8.9;
    const mt = (x) => 0.95 + 0.62 * gauss(x - TX + 0.6, 6.5) + 0.3 * gauss(x + 12, 7) + 0.25 * gauss(x - 27, 6) + 0.05 * Math.sin(x * 1.3) + 0.03 * Math.sin(x * 3.1);
    const mg = c.createLinearGradient(0, sy(1.7), 0, sy(0));
    mg.addColorStop(0, '#3a2f66');
    mg.addColorStop(1, '#2a2552');
    ridge(mt, -42, 55, mg);
    // lights of the city climbing the slopes
    for (let i = 0; i < 900; i++) {
      const x = -30 + rng() * 74;
      const top = mt(x);
      const yy = rng() * rng() * top * 0.95;
      c.fillStyle = `rgba(${rng() > 0.25 ? '255,196,120' : '255,236,200'},${0.35 + rng() * 0.6})`;
      c.fillRect(sx(x), sy(yy), rng() > 0.8 ? 3 : 2, 2);
    }
    // the funicular climbing to its palace of a station by the summit
    const FX = TX - 0.75;
    const ftop = mt(FX) - 0.02;
    const track = (k) => [lerp(FX - 0.05, FX - 2.3, k), lerp(ftop, 0.45, k)];
    c.save();
    c.strokeStyle = 'rgba(30,22,50,0.9)';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(sx(track(0)[0]), sy(track(0)[1]));
    c.lineTo(sx(track(1)[0]), sy(track(1)[1]));
    c.stroke();
    c.shadowColor = 'rgba(255,220,160,0.9)';
    c.shadowBlur = 6;
    for (let i = 0; i <= 26; i++) {
      const [px, py] = track(i / 26);
      c.fillStyle = 'rgba(255,232,190,0.95)';
      c.fillRect(sx(px) - 4, sy(py) - 1, 2.5, 2.5);
      c.fillRect(sx(px) + 3, sy(py) - 1, 2.5, 2.5);
    }
    const ang = Math.atan2(-(track(1)[1] - track(0)[1]) * u, (track(1)[0] - track(0)[0]) * u);
    for (const k of [0.22, 0.6]) {
      const [px, py] = track(k);
      c.save();
      c.translate(sx(px), sy(py) - u * 0.05);
      c.rotate(ang);
      c.fillStyle = '#d8423a';
      c.fillRect(-u * 0.11, -u * 0.05, u * 0.22, u * 0.09);
      c.fillStyle = '#ffe2ae';
      c.fillRect(-u * 0.08, -u * 0.035, u * 0.16, u * 0.035);
      c.restore();
    }
    // the station: an arcaded palace with a little tower, lit for the evening
    const sw = 0.95;
    const sh = 0.26;
    c.shadowColor = 'rgba(255,200,120,0.8)';
    c.shadowBlur = 14;
    c.fillStyle = '#f2d39c';
    c.fillRect(sx(FX - sw / 2), sy(ftop + sh), sw * u, sh * u + 6);
    c.fillRect(sx(FX - 0.12), sy(ftop + sh + 0.16), 0.24 * u, 0.16 * u);
    c.beginPath();
    c.ellipse(sx(FX), sy(ftop + sh + 0.16), 0.1 * u, 0.09 * u, 0, Math.PI, 0);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#c99a62';
    c.fillRect(sx(FX - sw / 2 - 0.03), sy(ftop + sh + 0.02), (sw + 0.06) * u, 0.035 * u);
    for (let i = 0; i < 9; i++) {
      const ax = FX - sw / 2 + 0.06 + (i * (sw - 0.12)) / 8;
      c.fillStyle = '#ffb04a';
      c.beginPath();
      c.moveTo(sx(ax - 0.035), sy(ftop + 0.02));
      c.lineTo(sx(ax - 0.035), sy(ftop + 0.13));
      c.arc(sx(ax), sy(ftop + 0.13), 0.035 * u, Math.PI, 0);
      c.lineTo(sx(ax + 0.035), sy(ftop + 0.02));
      c.fill();
      c.fillStyle = '#ffe0a0';
      c.fillRect(sx(ax - 0.02), sy(ftop + 0.235), 0.04 * u, 0.045 * u);
    }
    c.fillStyle = '#ffd890';
    c.fillRect(sx(FX - 0.03), sy(ftop + sh + 0.12), 0.06 * u, 0.08 * u);
    c.restore();
    // the TV tower, lit red and white
    const tb = mt(TX) - 0.03;
    const tt = tb + 1.12;
    c.save();
    c.shadowColor = 'rgba(255,120,90,0.9)';
    c.shadowBlur = 10;
    const tw = u * 0.13;
    const bands = 9;
    for (let i = 0; i < bands; i++) {
      const k0 = i / bands;
      const k1 = (i + 1) / bands;
      const wa = tw * (1 - k0 * 0.86);
      const wb = tw * (1 - k1 * 0.86);
      c.fillStyle = i % 2 ? '#fff1e6' : '#ff5a44';
      c.beginPath();
      c.moveTo(sx(TX) - wa, sy(lerp(tb, tt, k0)));
      c.lineTo(sx(TX) + wa, sy(lerp(tb, tt, k0)));
      c.lineTo(sx(TX) + wb, sy(lerp(tb, tt, k1)));
      c.lineTo(sx(TX) - wb, sy(lerp(tb, tt, k1)));
      c.closePath();
      c.fill();
    }
    // tripod legs and the antenna
    c.strokeStyle = '#ffd9cc';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(sx(TX) - u * 0.3, sy(tb - 0.05));
    c.lineTo(sx(TX), sy(lerp(tb, tt, 0.42)));
    c.lineTo(sx(TX) + u * 0.3, sy(tb - 0.05));
    c.stroke();
    c.strokeStyle = '#ffe8e0';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(sx(TX), sy(tt));
    c.lineTo(sx(TX), sy(tt + 0.2));
    c.stroke();
    c.fillStyle = '#ffe9e0';
    c.fillRect(sx(TX) - u * 0.07, sy(lerp(tb, tt, 0.55)) - 2, u * 0.14, 4);
    c.shadowColor = 'rgba(255,60,40,1)';
    c.shadowBlur = 14;
    c.fillStyle = '#ff4030';
    for (const k of [0.3, 0.62, 1.0]) {
      c.beginPath();
      c.arc(sx(TX), sy(lerp(tb, tt, k) + (k === 1 ? 0.2 : 0)), 3, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    // the Ferris wheel in Mtatsminda park, rim and gondolas lit
    const WX = TX - 2.25;
    const WR = 0.44;
    const wb = mt(WX) - 0.03;
    const wx = sx(WX);
    const wy = sy(wb + WR + 0.1);
    const R = WR * u;
    c.save();
    c.strokeStyle = 'rgba(40,34,70,0.95)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(sx(WX - 0.24), sy(wb));
    c.lineTo(wx, wy);
    c.lineTo(sx(WX + 0.24), sy(wb));
    c.stroke();
    c.shadowColor = 'rgba(150,215,255,0.95)';
    c.shadowBlur = 10;
    c.strokeStyle = 'rgba(200,232,255,0.95)';
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(wx, wy, R, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(wx, wy, R * 0.9, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = 'rgba(200,232,255,0.55)';
    c.lineWidth = 1;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      c.beginPath();
      c.moveTo(wx, wy);
      c.lineTo(wx + Math.cos(a) * R * 0.9, wy + Math.sin(a) * R * 0.9);
      c.stroke();
    }
    c.shadowBlur = 6;
    const gcols = ['#ffd27a', '#ff8fb0', '#9fe6ff'];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.1;
      const gx = wx + Math.cos(a) * R;
      const gy = wy + Math.sin(a) * R;
      c.shadowColor = gcols[i % 3];
      c.fillStyle = gcols[i % 3];
      c.fillRect(gx - u * 0.035, gy + 1, u * 0.07, u * 0.06);
    }
    c.fillStyle = '#fff4d8';
    c.beginPath();
    c.arc(wx, wy, 3, 0, Math.PI * 2);
    c.fill();
    c.restore();
    // haze where the hills meet the town
    const hz = c.createLinearGradient(0, sy(1.3), 0, sy(0));
    hz.addColorStop(0, 'rgba(90,70,130,0)');
    hz.addColorStop(1, 'rgba(90,70,130,0.5)');
    c.fillStyle = hz;
    c.fillRect(0, sy(1.3), w, sy(0) - sy(1.3));
  },

  build() {
    const b = new Bake(); // ordinary materials
    const bm = new Bake(); // floodlit stone and steel
    const lights = new Lights();
    lights.zmax = Z1 - 0.01;
    const floods = [];
    const tb = []; // textured house walls
    const rng = mulberry(808);
    const object = new THREE.Group();

    const gold = new Bake(); // gilding
    const ta = []; // walls textured from the landmark atlas
    const lampC = { color: '#262a36', light: '#ffe0a6' };
    const lamp = (x, z, hgt = 0.9, y = height(x, z)) => {
      PROPS.lamp(b, x, z, { y, h: hgt, ...lampC });
      lights.halo(x, y + hgt + 0.1, z, 0.3, '#ffc070', 0.55);
      lights.pool(x, y + 0.02, z + 0.05, 0.75, '#ffab55', 0.26);
    };
    const K = { b, bm, gold, ta, tb, lights, floods, glow: b, rng, lamp };

    // ----- heroes -----
    narikala(bm, b, lights, floods);
    kartlisDeda(bm, b, lights, floods);
    sameba(bm, b, lights, floods, gold);
    const tubes = rikeTubes(K);
    const canopyMat = bridgeOfPeace(object, b, bm, lights, tubes);
    const glintTex = river(object);
    freedomSquare(K);
    opera(K);
    const flagAt = parliament(K);
    abanotubani(K);
    clockTower(K);
    metekhi(K);

    {
      const by = BASE;
      // the brick minaret of the Juma mosque behind the baths
      const mx = 7.05;
      const mz = -2.12;
      const my = height(mx, mz);
      b.add(G.box(0.5, 0.4, 0.4, { base: true }), '#a8644c', { at: [mx - 0.3, my, mz], to: '#c98a6c' });
      b.add(G.box(0.54, 0.03, 0.44, { base: true }), '#e2d3b8', { at: [mx - 0.3, my + 0.37, mz] });
      for (const wx of [-0.16, 0, 0.16]) {
        b.add(G.box(0.07, 0.15, 0.01), '#ffcf80', { at: [mx - 0.3 + wx, my + 0.2, mz + 0.201], mat: 'glow' });
        b.add(G.cyl(0.035, 0.035, 0.01, 8, { base: true }), '#ffcf80', { at: [mx - 0.3 + wx, my + 0.275, mz + 0.201], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
        b.add(G.box(0.1, 0.012, 0.03), '#e2d3b8', { at: [mx - 0.3 + wx, my + 0.12, mz + 0.21] });
      }
      b.add(hipRoof(0.56, 0.46, 0.1), '#7c3a32', { at: [mx - 0.3, my + 0.4, mz], to: '#b55a44', mat: 'flat' });
      b.add(G.cyl(0.07, 0.085, 0.8, 8, { base: true }), '#a8644c', { at: [mx, my, mz], to: '#d09674' });
      b.add(G.cyl(0.11, 0.08, 0.05, 8, { base: true }), '#e2d3b8', { at: [mx, my + 0.8, mz] });
      b.add(G.cyl(0.06, 0.06, 0.12, 8, { base: true }), '#ffd28a', { at: [mx, my + 0.85, mz], mat: 'glow' });
      b.add(G.cone(0.085, 0.18, 8, { base: true }), '#3f8f8a', { at: [mx, my + 0.97, mz], to: '#6fc9bd' });
      lights.halo(mx, my + 0.92, mz, 0.26, '#ffb45a', 0.5);
    }

    // ----- churches of the old town -----
    const churches = [[4.35, -2.12, 0.5, 0.1], [-3.4, -2.1, 0.6, -0.1], [-7.2, -3.2, 0.5, 0.2], [19.6, -2.4, 0.55, 0]];
    for (const [cx, cz, s, r] of churches) {
      church(bm, b, cx, height(cx, cz) + 0.02, cz, s, { rot: r });
      floods.push({ x: cx, z: cz + 0.3, r: 0.9, k: 0.3 });
    }

    // ----- houses -----
    const keepOut = (x, z, w) => {
      for (const [cx, cz, s] of churches) if (Math.abs(x - cx) < 0.62 * s + w / 2 + 0.06 && Math.abs(z - cz) < 0.75) return true;
      if (x > -2.1 && x < 3.4 && z > -1.75) return true; // Rustaveli: the Opera, the Parliament, Freedom Square
      if (x > 4.95 && x < 7.9 && z > -1.6) return true; // baths
      if (x > 6.3 && x < 8.2 && z < -1.7 && z > -2.55) return true; // minaret and clock tower
      if (Math.hypot(x - SAM.x, (z - SAM.z) * 1.1) < 2.4) return true;
      if (Math.hypot(x - MET.x, z - MET.z) < 1.45) return true;
      if (x > rivX(z) && x < 13.8 && z > -2.4) return true; // Rike park
      if (Math.hypot(x - KD.x, z - KD.z) < 0.8) return true;
      if (Math.hypot(x - CAB_B.x, z - CAB_B.z) < 0.5) return true;
      return false;
    };
    const rows = [
      { z: -1.07, d: 0.56, x0: -10.6, x1: 5.0, fl: [2, 3, 3], tol: 0.1 },
      { z: -2.1, d: 0.5, x0: -10.7, x1: 8.0, fl: [2, 2, 3], tol: 0.12 },
      { z: -3.13, d: 0.48, x0: -10.5, x1: 7.6, fl: [1, 2, 2], tol: 0.3 },
      { z: -3.95, d: 0.42, x0: -10.4, x1: 6.0, fl: [1, 1, 2], tol: 0.42, skip: 0.35 },
      { z: -1.07, d: 0.56, x0: 13.9, x1: 23.6, fl: [2, 3, 3], tol: 0.1 },
      { z: -2.2, d: 0.5, x0: 10.6, x1: 23.6, fl: [2, 2, 3], tol: 0.2 },
      { z: -3.3, d: 0.48, x0: 13.4, x1: 23.6, fl: [1, 2, 2], tol: 0.3 },
      { z: -4.4, d: 0.46, x0: 13.6, x1: 23.6, fl: [1, 2], tol: 0.3, skip: 0.2 },
    ];
    const trees = [];
    for (const row of rows) {
      let x = row.x0 + rng() * 0.3;
      while (x < row.x1) {
        const w = 0.62 + rng() * 0.46;
        const cx = x + w / 2;
        const cz = row.z + (rng() - 0.5) * 0.1;
        const d = row.d + (rng() - 0.5) * 0.08;
        const hs = [height(cx - w / 2, cz - d / 2), height(cx + w / 2, cz - d / 2), height(cx - w / 2, cz + d / 2), height(cx + w / 2, cz + d / 2), height(cx, cz)];
        const hmin = Math.min(...hs);
        const hmax = Math.max(...hs);
        const floors = row.fl[(rng() * row.fl.length) | 0];
        // keep clear of the cable car
        const sC = (CAB_A.x - cx) / (CAB_A.x - CAB_B.x);
        const underCable = sC > 0.02 && sC < 0.98 && Math.abs(cz - cableZ(sC)) < 0.55 && cableY(sC) - 0.5 < hmax + floors * 0.3 + 0.25;
        if (cx + w / 2 > rivX(cz) - RIV_HALF - 0.1 && cx - w / 2 < rivX(cz) + RIV_HALF + 0.1) {
          x += 0.3;
          continue;
        }
        if (hmax - hmin > row.tol || keepOut(cx, cz, w) || underCable || (row.skip && rng() < row.skip)) {
          x += 0.34;
          continue;
        }
        const y = hmin + (hmax - hmin) * 0.55;
        house(tb, b, lights, rng, cx, y, cz, w, d, floors);
        // a lower wing behind some houses
        if (rng() < 0.3 && floors > 1 && row.tol < 0.2) {
          const ww = w * 0.55;
          const wx = cx + (rng() < 0.5 ? -1 : 1) * (w - ww) * 0.5;
          if (Math.abs(height(wx, cz - d / 2 - 0.15) - y) < 0.1) house(tb, b, null, rng, wx, y, cz - d / 2 - 0.13, ww, 0.3, floors - 1, { rot: 0, dark: true });
        }
        const gap = rng() < 0.22 ? 0.3 + rng() * 0.3 : 0.02 + rng() * 0.06;
        if (gap > 0.3) trees.push([cx + w / 2 + gap / 2, cz + 0.1]);
        x += w + gap;
      }
    }
    const atlas = houseAtlas();
    const houses = new THREE.Mesh(
      mergeGeometries(tb, false),
      new THREE.MeshStandardMaterial({
        map: atlas.map, emissiveMap: atlas.emissiveMap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.9, roughness: 0.9,
      }),
    );
    for (const g of tb) g.dispose();
    houses.castShadow = true;
    houses.receiveShadow = true;
    object.add(houses);

    // ----- greenery -----
    const leafA = '#27503f';
    const leafB = '#5c9468';
    for (const [tx, tz] of trees) if (!keepOut(tx, tz, 0.3)) PROPS.tree(b, tx, tz, { y: height(tx, tz), scale: 0.5 + rng() * 0.2, leaf: leafA, leaf2: leafB });
    // cypresses and pines on the rocky slope
    for (let i = 0; i < 150; i++) {
      const x = -10.5 + rng() * 18.4;
      const zc = crestZ(x);
      const z = zc + 0.25 + rng() * 1.5;
      if (z > -2.85 || Math.hypot(x - KD.x, z - KD.z) < 0.55 || Math.hypot(x - CAB_B.x, z - CAB_B.z) < 0.45) continue;
      if (x > 2.2 && x < 7.4 && z < zc + 0.95) continue; // fortress walls
      if (x > 5.6 && x < 6.9 && z < -3.4) continue;
      const hh = height(x, z);
      if (Math.abs(height(x + 0.2, z) - hh) + Math.abs(height(x, z + 0.2) - hh) < 0.03 && rng() < 0.7) continue; // terrace: houses live there
      const sC = (CAB_A.x - x) / (CAB_A.x - CAB_B.x);
      if (sC > 0 && sC < 1 && Math.abs(z - cableZ(sC)) < 0.3) continue;
      if (rng() < 0.62) PROPS.tree(b, x, z, { kind: 'cypress', y: hh - 0.04, scale: 0.34 + rng() * 0.22, leaf: '#1f4038', leaf2: '#4a7a5c' });
      else PROPS.tree(b, x, z, { y: hh - 0.04, scale: 0.36 + rng() * 0.2, leaf: '#24483c', leaf2: '#55875f' });
    }
    // the wooded back of the ridge (the botanical garden)
    for (let i = 0; i < 120; i++) {
      const x = -10.5 + rng() * 18.6;
      const z = crestZ(x) - 0.85 - rng() * 1.7;
      if (z < -7.3) continue;
      if (x > 2.2 && x < 7.5 && z > -6.0) continue;
      const s = 0.2 + rng() * 0.16;
      b.add(G.ico(s, 1), '#1f3d39', { at: [x, height(x, z) + s * 0.6, z], scale: [1, 0.85 + rng() * 0.5, 1], to: '#3d6a56', mat: 'flat' });
    }
    // trees behind Sameba and up the far bank
    for (let i = 0; i < 70; i++) {
      const x = 10.5 + rng() * 13;
      const z = -4.2 - rng() * 3.1;
      if (Math.hypot(x - SAM.x, (z - SAM.z) * 1.1) < 1.75 || x < rivX(z) + RIV_HALF + 0.2) continue;
      if (x > 13.3 && z > -4.9) continue;
      const s = 0.2 + rng() * 0.16;
      if (rng() < 0.3) PROPS.tree(b, x, z, { kind: 'cypress', y: height(x, z) - 0.03, scale: 0.4 + rng() * 0.2, leaf: '#1f4038', leaf2: '#4a7a5c' });
      else b.add(G.ico(s, 1), '#1f3d39', { at: [x, height(x, z) + s * 0.6, z], scale: [1, 0.9 + rng() * 0.4, 1], to: '#3d6a56', mat: 'flat' });
    }
    // cypresses round the cathedral
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2;
      const x = SAM.x + Math.cos(a) * 1.72;
      const z = SAM.z + Math.sin(a) * 1.5;
      if (Math.sin(a) > 0.55 && Math.abs(Math.cos(a)) < 0.5) continue;
      if (x < rivX(z) + RIV_HALF + 0.15) continue;
      PROPS.tree(b, x, z, { kind: 'cypress', y: height(x, z) - 0.03, scale: 0.36 + rng() * 0.14, leaf: '#1f4038', leaf2: '#4f8060' });
    }

    // ----- Rike park by the bridge: plane trees and paths round the concert hall -----
    b.add(G.box(2.4, 0.012, 0.2), '#8d8799', { at: [12.5, BASE + 0.008, -1.42], rot: [0, 0.25, 0] });
    b.add(G.box(0.2, 0.012, 1.2), '#8d8799', { at: [11.95, BASE + 0.008, -1.55] });
    for (const [tx, tz, s] of [[10.7, -0.95, 0.5], [13.6, -0.8, 0.62], [11.85, -2.2, 0.5], [13.15, -2.3, 0.55], [14.4, -1.1, 0.6]]) {
      PROPS.tree(b, tx, tz, { y: BASE, scale: s, leaf: leafA, leaf2: leafB });
    }
    PROPS.bench(b, 12.35, -1.5, { y: BASE, rot: 0.25 });
    lamp(11.3, -1.2);
    lamp(13.4, -1.45);

    // ----- cable car -----
    const yA = height(CAB_A.x, CAB_A.z);
    const yB = height(CAB_B.x, CAB_B.z);
    const station = (x, y, z, ry) => {
      b.add(G.box(0.62, 0.3, 0.5), '#5c5a6c', { at: [x, y, z], rot: [0, ry, 0] });
      b.add(G.rbox(0.5, 0.34, 0.4, 0.03, { base: true }), '#9fb6cf', { at: [x, y + 0.12, z], rot: [0, ry, 0], mat: 'glass' });
      b.add(G.box(0.36, 0.2, 0.012), '#ffd9a0', { at: [x + Math.sin(ry) * 0.2, y + 0.26, z + Math.cos(ry) * 0.2], rot: [0, ry, 0], mat: 'glow' });
      b.add(G.rbox(0.66, 0.05, 0.56, 0.02, { base: true }), '#e9edf3', { at: [x, y + 0.46, z], rot: [0, ry, 0] });
      b.add(G.box(0.1, 0.2, 0.3), '#d8322a', { at: [x, y + 0.58, z], rot: [0, ry, 0], mat: 'paint' });
      lights.halo(x, y + 0.3, z + 0.25, 0.4, '#ffc070', 0.4);
    };
    const cabAng = Math.atan2(-(CAB_B.z - CAB_A.z), CAB_B.x - CAB_A.x);
    station(CAB_A.x + 0.12, yA, CAB_A.z - 0.03, cabAng);
    station(CAB_B.x - 0.12, yB, CAB_B.z - 0.03, cabAng);
    const off = [Math.sin(cabAng) * 0.07, Math.cos(cabAng) * 0.07];
    for (const sd of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 12; i++) pts.push([cableX(i / 12) + off[0] * sd, cableY(i / 12), cableZ(i / 12) + off[1] * sd]);
      b.add(G.tube(pts, 0.009, 24, 4), '#1d2030', {});
    }
    for (const s of [0.5]) {
      const px = cableX(s);
      const pz = cableZ(s);
      const py = height(px, pz);
      const top = cableY(s) + 0.03;
      b.add(G.cyl(0.03, 0.05, top - py + 0.2, 6), '#cfd6e2', { at: [px, (top + py) / 2 - 0.1, pz], mat: 'metal' });
      b.add(G.box(0.3, 0.03, 0.05), '#cfd6e2', { at: [px, top, pz], rot: [0, cabAng + Math.PI / 2, 0], mat: 'metal' });
      b.add(G.sphere(0.022, 6, 5), '#ff4a3a', { at: [px, top + 0.05, pz], mat: 'glow' });
    }
    const cabins = [];
    const cabMat = cabinMat();
    for (const sd of [-1, 1]) {
      const cb = new Bake();
      cb.add(G.cyl(0.008, 0.008, 0.16, 5, { base: true }), '#2a2d3a', { at: [0, -0.16, 0] });
      cb.add(G.box(0.08, 0.025, 0.03), '#2a2d3a', { at: [0, 0, 0] });
      cb.add(G.rbox(0.22, 0.2, 0.17, 0.045), '#d8322a', { at: [0, -0.25, 0] });
      cb.add(G.box(0.225, 0.085, 0.13), '#ffe2ae', { at: [0, -0.215, 0] });
      cb.add(G.box(0.16, 0.085, 0.175), '#ffe2ae', { at: [0, -0.215, 0] });
      cb.add(G.rbox(0.2, 0.03, 0.15, 0.012), '#c9c9c9', { at: [0, -0.15, 0] });
      const grp = bakeWith(cb, cabMat);
      grp.rotation.y = cabAng;
      object.add(grp);
      cabins.push({ grp, sd });
    }

    // ----- river banks, the quay walls and the edge of the old town -----
    const quay = '#6f697e';
    const quay2 = '#a39cb0';
    for (const sd of [-1, 1]) {
      const NQ = 16;
      for (let i = 0; i < NQ; i++) {
        const za = Z0 + ((Z1 - Z0) * i) / NQ;
        const zb = Z0 + ((Z1 - Z0) * (i + 1)) / NQ;
        const xa = rivX(za) + sd * (RIV_HALF + 0.03);
        const xb = rivX(zb) + sd * (RIV_HALF + 0.03);
        const L = Math.hypot(xb - xa, zb - za);
        const ang = Math.atan2(-(zb - za), xb - xa);
        const top = Math.max(height(xa - sd * 0.0, za), height(xb, zb), BASE);
        b.add(G.box(L + 0.03, top + 0.09, 0.1), quay, { at: [(xa + xb) / 2, (top + 0.09) / 2 + 0.02, (za + zb) / 2], rot: [0, ang, 0], to: quay2 });
        b.add(G.box(L + 0.04, 0.03, 0.14), '#bdb6c8', { at: [(xa + xb) / 2, top + 0.11, (za + zb) / 2], rot: [0, ang, 0] });
        if (i % 2 === 1 && za > -6.5) {
          const lx = (xa + xb) / 2 + sd * 0.14;
          const lz = (za + zb) / 2;
          PROPS.lamp(b, lx, lz, { y: top, h: 0.55, ...lampC });
          lights.halo(lx, top + 0.66, lz, 0.24, '#ffc070', 0.5);
          lights.pool(lx - sd * 0.25, WATER_Y + 0.01, lz, 0.5, '#ffab55', 0.2);
        }
      }
    }
    // terrace edge towards the pavement, with steps
    const edge = (xa, xb) => {
      b.add(G.box(xb - xa, BASE - PAVE_H + 0.3, 0.08), '#7a7389', { at: [(xa + xb) / 2, (BASE + PAVE_H) / 2 - 0.15, Z1 - 0.045], to: '#a9a2b6' });
      b.add(G.box(xb - xa, 0.03, 0.1), '#c2bccd', { at: [(xa + xb) / 2, BASE + 0.012, Z1 - 0.05] });
    };
    const rl = rivX(Z1) - RIV_HALF;
    const rr = rivX(Z1) + RIV_HALF;
    edge(X0, rl - 0.05);
    edge(rr + 0.05, X1);
    // the embankment road crosses the river on a low stone bridge
    b.add(G.box(rr - rl + 0.3, 0.42, 0.1), '#7a7389', { at: [(rl + rr) / 2, PAVE_H + 0.13, Z1 - 0.06], to: '#b5aec2' });
    b.add(G.box(rr - rl + 0.36, 0.035, 0.12), '#cdc7d8', { at: [(rl + rr) / 2, PAVE_H + 0.35, Z1 - 0.06] });
    for (const px of [rl - 0.08, (rl + rr) / 2, rr + 0.08]) {
      b.add(G.box(0.14, 0.5, 0.12), '#8a8399', { at: [px, PAVE_H + 0.17, Z1 - 0.07], to: '#c2bccd' });
      b.add(G.sphere(0.04, 8, 6), '#ffe0a6', { at: [px, PAVE_H + 0.47, Z1 - 0.07], mat: 'glow' });
      lights.halo(px, PAVE_H + 0.47, Z1 - 0.07, 0.22, '#ffc070', 0.5);
    }

    // ----- street lamps of the old town -----
    for (let x = -9.8; x < 23; x += 1.56) {
      if (Math.abs(x - rivX(-0.7)) < RIV_HALF + 0.3) continue;
      if (x > -2.2 && x < 3.5) continue;
      lamp(x, -0.64, 0.8, BASE);
    }
    for (const [lx, lz] of [[-6.5, -1.62], [-2.5, -1.75], [3.6, -1.62], [5.6, -1.66], [-4.6, -2.66], [-0.6, -2.66], [2.6, -2.66], [5.3, -2.66], [15.9, -1.66], [18.4, -1.66], [21.2, -1.66]]) {
      lamp(lx, lz, 0.6, height(lx, lz + 0.12));
    }

    for (const lx of [-1.95, -0.1, 1.75]) lamp(lx, -0.66, 0.78, BASE);
    for (const tx of [-2.4, -0.15]) PROPS.tree(b, tx, -1.05, { y: BASE, scale: 0.55, leaf: leafA, leaf2: leafB });

    // ----- flags -----
    const flagTower = makeFlag(0.7, 0.46);
    flagTower.position.set(6.5, height(6.5, -3.72) + 0.74, -3.72);
    object.add(flagTower);
    const flagParl = makeFlag(0.55, 0.36);
    flagParl.position.set(flagAt[0], flagAt[1], flagAt[2]);
    object.add(flagParl);

    // ----- assemble -----
    const terrain = terrainMesh(floods, lumMat(0.2, true));
    object.add(terrain);
    object.add(bakeWith(bm, lumMat(0.62, false)));
    object.add(bakeWith(gold, goldMat()));
    object.add(b.build());
    const lmAtlas = landmarkAtlas();
    const marks = new THREE.Mesh(
      mergeGeometries(ta, false),
      new THREE.MeshStandardMaterial({
        map: lmAtlas.map, emissiveMap: lmAtlas.emissiveMap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.5, roughness: 0.88,
      }),
    );
    for (const g of ta) g.dispose();
    marks.castShadow = true;
    marks.receiveShadow = true;
    object.add(marks);
    object.add(lights.build());

    const p = new THREE.Vector3();
    return {
      object,
      update(t) {
        for (const cab of cabins) {
          let s = 0.5 - 0.44 * Math.cos(t * 0.16 + 0.5);
          if (cab.sd > 0) s = 1 - s;
          p.set(cableX(s) + off[0] * cab.sd, cableY(s), cableZ(s) + off[1] * cab.sd);
          cab.grp.position.copy(p);
          cab.grp.rotation.z = Math.sin(t * 1.3 + cab.sd) * 0.03;
        }
        flagTower.userData.update(t);
        flagParl.userData.update(t + 1.7);
        glintTex.offset.y = (t * 0.03) % 1;
        canopyMat.emissiveIntensity = 1.45 + 0.35 * Math.sin(t * 2.4);
      },
    };
  },

  // Detail for the playing field. Everything the walker can step on gets only
  // flat paint: pools of lamplight, fallen plane leaves and the odd inlaid
  // Georgian cross. Slender lamp posts rise out of the hedges by the photo spots.
  field(ctx) {
    const { game, field: F } = ctx;
    const B = ctx.bake;
    const d = F.d;
    const lights = new Lights();
    const rng = mulberry(2024);
    const object = new THREE.Group();
    object.name = 'tbilisi-field';
    const R = game.rows.length;
    const span = (r) => [Math.max(0, CENTER - F.half[r] - 3), Math.min(game.cells[r].length - 1, CENTER + F.half[r] + 3)];
    const y = PAVE_H;

    // lamp posts standing in the hedge either side of each photo spot
    const far = game.cells[0];
    const posts = [];
    for (const sp of game.spots) {
      if (sp.row !== 0) continue;
      for (const sd of [-1, 1]) {
        const c = sp.col + sd;
        if (far[c] && far[c].style === 'hedge') posts.push(F.x(c) - sd * 0.3);
      }
    }
    const z0 = F.z(0);
    for (const x of posts) {
      B.add(G.cyl(0.05, 0.06, 0.1, 8, { base: true }), '#1f232c', { at: [x, y, z0], mat: 'metal' });
      B.add(G.cyl(0.018, 0.026, 1.0, 6, { base: true }), '#262a36', { at: [x, y, z0], mat: 'metal' });
      B.add(G.cyl(0.03, 0.03, 0.03, 6, { base: true }), '#262a36', { at: [x, y + 0.98, z0], mat: 'metal' });
      B.add(G.box(0.07, 0.1, 0.07, { base: true }), '#ffe2a6', { at: [x, y + 1.01, z0], mat: 'glow' });
      for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add(G.box(0.01, 0.1, 0.01, { base: true }), '#262a36', { at: [x + ex * 0.037, y + 1.01, z0 + ez * 0.037], mat: 'metal' });
      B.add(G.pyramid(0.11, 0.06), '#262a36', { at: [x, y + 1.11, z0], mat: 'metal' });
      B.add(G.sphere(0.014, 6, 5), '#262a36', { at: [x, y + 1.18, z0], mat: 'metal' });
      lights.halo(x, y + 1.06, z0, 0.34, '#ffc070', 0.55);
      lights.pool(x, 0.006, F.z(1) - d * 0.22, 0.85, '#ffab55', 0.2, 0.42 * d);
    }

    // pools of warm lamplight along the pavements, as if from lamps just out of view
    for (let r = 1; r < R; r++) {
      const kind = game.rows[r].kind;
      if (kind !== 'safe' && kind !== 'start') continue;
      const [cA, cB] = span(r);
      const phase = (r * 1.37) % 2.6;
      for (let x = F.x(cA) + phase; x < F.x(cB); x += 2.6) {
        const big = rng();
        lights.pool(x, y + 0.004, F.z(r) - d * 0.1 + (rng() - 0.5) * d * 0.16, 1.0 + big * 0.35, '#ffa24a', 0.24 + big * 0.08, (0.46 + big * 0.08) * d);
      }
    }

    // fallen plane leaves and the odd Georgian cross set into the paving
    const leafCols = ['#c98a3a', '#d9a441', '#a8602c', '#8a5a2a', '#b77a36'];
    const leaf = G.plane(0.07, 0.045).rotateX(-Math.PI / 2);
    const arm = ARM || (ARM = G.extrude([[-0.06, 0], [0.06, 0], [0.16, 0.44], [-0.16, 0.44]], 0.003).rotateX(-Math.PI / 2));
    for (let r = 0; r < R; r++) {
      const row = game.cells[r];
      const [cA, cB] = span(r);
      const pave = game.rows[r].kind === 'safe' || game.rows[r].kind === 'start';
      for (let c = cA; c <= cB; c++) {
        const cell = row[c];
        if (!cell || cell.k !== 'walk') continue;
        if (rng() < 0.22) {
          const lx = F.x(c) + (rng() - 0.5) * 0.7;
          const lz = F.z(r) + (rng() - 0.5) * d * 0.7;
          const n = 2 + ((rng() * 5) | 0);
          for (let i = 0; i < n; i++) {
            B.add(leaf, leafCols[(rng() * leafCols.length) | 0], { at: [lx + (rng() - 0.5) * 0.3, y + 0.003 + i * 0.0004, lz + (rng() - 0.5) * 0.24], rot: [0, rng() * 6.3, 0], scale: 0.7 + rng() * 0.6 });
          }
        }
      }
      if (!pave) continue;
      // a cross every few metres, away from the middle column
      for (let c = cA + 2; c <= cB - 2; c++) {
        if (((c - CENTER + r * 5) % 11 + 11) % 11 !== 0 || c === CENTER) continue;
        const cx = F.x(c);
        const cz = F.z(r);
        // a worn painted Bolnisi cross: four flared arms in a ring
        const S = 0.34;
        B.add(G.cyl(S * 0.6, S * 0.6, 0.003, 20, { base: true }), '#b7ab98', { at: [cx, y + 0.001, cz] });
        B.add(G.cyl(S * 0.54, S * 0.54, 0.004, 20, { base: true }), '#ddd3c2', { at: [cx, y + 0.0012, cz] });
        for (let k = 0; k < 4; k++) {
          B.add(arm, '#a9463c', { at: [cx, y + 0.0045, cz], rot: [0, (k * Math.PI) / 2, 0], scale: S });
        }
      }
    }

    object.add(lights.build());
    return { object };
  },
};
