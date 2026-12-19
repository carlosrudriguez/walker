// Copenhagen: a crisp Scandinavian morning on the harbour.
//
// The landmark band, west to east: City Hall and its square; Tivoli Gardens
// (the Moorish Nimb palace, the wooden roller coaster on its mountain, the
// lake and the Japanese Pagoda, the Star Flyer, the entrance gate); on
// Slotsholmen the Black Diamond leaning over the quay with Christiansborg and
// Borsen's dragon spire behind; the Opera House on its island, facing
// Amalienborg and the green dome of the Marble Church on one line across the
// water; the Church of Our Saviour; the Nyhavn row with the Round Tower and
// Rosenborg behind; the Little Mermaid, and the turbines out in the Sound.

import { t } from '../../i18n.js';
import { THREE, Bake, G, MAT, PROPS, canvasTex, mulberry, col as colour } from '../kit.js';
import { PAVE_H } from '../ground.js';
import { CENTER } from '../../world.js';

const WATER_Y = PAVE_H + 0.006; // harbour surface
const LAND = 0.4; // top of the quays and of all the land in the band
const ZW = -0.7; // near edge of the harbour water
const ZF = -0.75; // front edge of the west bank
const QZ = -2.6; // face of the far quay
const WX = 2.1; // the west bank ends here: the harbour lies east of it
const QX1 = 18.1; // east end of the far quay, open water beyond
const PIER_X0 = 19.9; // west end of the warehouse pier
const WALL_Z = -7.5;
const FACADE_Z = -3.2; // the Nyhavn house fronts
const NS = 0.66; // scale of the Nyhavn houses beside the monuments
// Everything in the band is modelled in its own coordinates and then moved this
// far east as a whole, which centres the heroes on what an upright phone shows.
const BAND_X = 0.9;

const PAL = {
  ochre: '#e2a43a', orange: '#d8703c', red: '#b8473b', blue: '#5c8ec4', cream: '#efe1c0', sage: '#89ad80',
  yellow: '#efc65c', white: '#f2eee4', sky: '#93bbd8', terracotta: '#c8774e', rose: '#d99684',
  tile: '#b2502f', tileDark: '#4d525b',
  trim: '#f8f4ea', granite: '#dcd6ca', stone: '#b5ad9f', stoneDark: '#6c675f', paving: '#c2b9a8',
  wood: '#b98f5c', woodDark: '#63483a', mast: '#c8a068', iron: '#31373e',
  copper: '#5fa58e', copper2: '#abdcc8', gold: '#f0bd3e', brick: '#a2573b', brick2: '#c57f59', black: '#24272d',
  leaf: '#4b8f3d', leaf2: '#a6cf62', slate: '#4b5059',
};

// ---------- small helpers ----------

function shade(hex, k) {
  const c = new THREE.Color(hex).multiplyScalar(k);
  c.r = Math.min(1, c.r);
  c.g = Math.min(1, c.g);
  c.b = Math.min(1, c.b);
  return `#${c.getHexString()}`;
}

function mat4(at = [0, 0, 0], rot = [0, 0, 0], scale = 1) {
  const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
  return new THREE.Matrix4().compose(
    new THREE.Vector3(at[0], at[1], at[2]),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])),
    new THREE.Vector3(s[0], s[1], s[2]),
  );
}

const UP = new THREE.Vector3(0, 1, 0);

// a (tapered) rod between two points
function rodGeo(p, q, r, r2 = r, seg = 5) {
  const a = new THREE.Vector3(p[0], p[1], p[2]);
  const c = new THREE.Vector3(q[0], q[1], q[2]);
  const g = new THREE.CylinderGeometry(r2, r, a.distanceTo(c), seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, c.clone().sub(a).normalize()));
  g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
  return g;
}

// A local coordinate frame that feeds a Bake.
class Sub {
  constructor(b, M = new THREE.Matrix4()) {
    this.b = b;
    this.M = M;
  }

  child(at, rot, scale) {
    return new Sub(this.b, this.M.clone().multiply(mat4(at, rot, scale)));
  }

  add(geo, color, o = {}) {
    if (o.at || o.rot || o.scale !== undefined) geo.applyMatrix4(mat4(o.at, o.rot, o.scale));
    geo.applyMatrix4(this.M);
    this.b.add(geo, color, { mat: o.mat, to: o.to });
    return this;
  }

  rod(p, q, r, color, o = {}) {
    return this.add(rodGeo(p, q, r, o.r2 === undefined ? r : o.r2, o.seg || 5), color, { mat: o.mat, to: o.to });
  }
}

// Swept tube of varying radius through control points: smooth limbs, stairs, rails.
function sweep(pts, radii, radial = 8, perSeg = 5) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const n = (pts.length - 1) * perSeg;
  const pos = [];
  const idx = [];
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const Bn = new THREE.Vector3();
  const P = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    curve.getPoint(t, P);
    curve.getTangent(t, T);
    if (i === 0) N.set(Math.abs(T.y) > 0.9 ? 1 : 0, Math.abs(T.y) > 0.9 ? 0 : 1, 0);
    N.addScaledVector(T, -N.dot(T)).normalize();
    Bn.crossVectors(T, N);
    const f = t * (radii.length - 1);
    const k = Math.min(radii.length - 2, Math.floor(f));
    const u = f - k;
    const r = radii[k] + (radii[k + 1] - radii[k]) * (u * u * (3 - 2 * u));
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const ca = Math.cos(a) * r;
      const sa = Math.sin(a) * r;
      pos.push(P.x + N.x * ca + Bn.x * sa, P.y + N.y * ca + Bn.y * sa, P.z + N.z * ca + Bn.z * sa);
    }
    if (i === 0 || i === n) pos.push(P.x, P.y, P.z); // cap centre
  }
  const ring = (i) => (i === 0 ? 0 : i * radial + 1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < radial; j++) {
      const a = ring(i) + j;
      const b2 = ring(i) + ((j + 1) % radial);
      const c = ring(i + 1) + j;
      const d = ring(i + 1) + ((j + 1) % radial);
      idx.push(a, b2, c, b2, d, c);
    }
  }
  const c0 = radial;
  const c1 = ring(n) + radial;
  for (let j = 0; j < radial; j++) {
    idx.push(c0, (j + 1) % radial, j);
    idx.push(c1, ring(n) + j, ring(n) + ((j + 1) % radial));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// a weathered boulder
function rockGeo(r, seed, sc = [1, 1, 1]) {
  const g = new THREE.IcosahedronGeometry(r, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = Math.round(p.getX(i) * 500);
    const y = Math.round(p.getY(i) * 500);
    const z = Math.round(p.getZ(i) * 500);
    const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed * 3.1) * 43758.5453;
    const k = 0.84 + (h - Math.floor(h)) * 0.3;
    p.setXYZ(i, p.getX(i) * k * sc[0], p.getY(i) * k * sc[1], p.getZ(i) * k * sc[2]);
  }
  g.deleteAttribute('normal');
  return g;
}

function archPts(w, h, n = 8) {
  const r = w / 2;
  const pts = [[-r, 0], [r, 0]];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    pts.push([r * Math.cos(a), h - r + r * Math.sin(a)]);
  }
  return pts;
}

const B = { base: true };
const TAU = Math.PI * 2;

// ---------- window walls: one small atlas, one draw call for the whole band ----------
// Each strip of the atlas holds one storey, eight bays wide, and repeats sideways.
// The walls are painted near-white so that the vertex colour tints them.

const STRIPS = { sash: [0, 64], arch: [64, 160], brick: [160, 224], moor: [224, 320], glass: [320, 384], shop: [384, 448], sign: [448, 512] };

function atlasTex() {
  const tex = canvasTex(512, 512, (c) => {
    const bay = 64;
    c.fillStyle = '#f6f2e9';
    c.fillRect(0, 0, 512, 512);
    const glass = (x, y, w, h, a = '#7391ab', b2 = '#2a3a4f') => {
      const g = c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, a);
      g.addColorStop(0.5, b2);
      g.addColorStop(1, b2);
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
    };
    // brick ground for its strip
    c.fillStyle = '#b55c41';
    c.fillRect(0, 160, 512, 64);
    for (let y = 160; y < 224; y += 4) {
      c.fillStyle = 'rgba(60,20,10,0.16)';
      c.fillRect(0, y, 512, 1);
      for (let x = (y % 8) * 2; x < 512; x += 16) {
        c.fillStyle = (x * 7 + y * 3) % 5 < 2 ? 'rgba(255,200,160,0.14)' : 'rgba(40,10,0,0.1)';
        c.fillRect(x, y + 1, 8, 3);
      }
    }
    c.fillStyle = '#e6d9ba';
    c.fillRect(0, 160, 512, 5);
    c.fillRect(0, 220, 512, 4);
    // glass curtain wall
    glass(0, 320, 512, 64, '#7fa3bf', '#263a4e');
    c.fillStyle = 'rgba(190,214,230,0.8)';
    for (let x = 0; x < 512; x += 16) c.fillRect(x, 320, 1.5, 64);
    for (const y of [320, 341, 362, 382]) c.fillRect(0, y, 512, 2);
    // rusticated ground floor
    for (let y = 384; y < 448; y += 11) {
      c.fillStyle = 'rgba(70,60,45,0.16)';
      c.fillRect(0, y, 512, 2);
    }
    // Moorish frieze of glazed tiles
    for (let x = 0; x < 512; x += 8) {
      c.fillStyle = (x / 8) % 2 ? '#d2a842' : '#2f8a92';
      c.fillRect(x, 226, 8, 7);
    }
    for (let i = 0; i < 8; i++) {
      const x = i * bay;
      // sash windows
      c.fillStyle = '#ffffff';
      c.fillRect(x + 17, 9, 30, 46);
      glass(x + 20, 12, 24, 40);
      c.fillStyle = '#ffffff';
      c.fillRect(x + 31, 12, 2, 40);
      c.fillRect(x + 20, 27, 24, 2);
      c.fillStyle = 'rgba(60,50,40,0.22)';
      c.fillRect(x + 15, 55, 34, 3);
      // tall round-headed windows
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(x + 15, 150);
      c.lineTo(x + 15, 98);
      c.arc(x + 32, 98, 17, Math.PI, 0);
      c.lineTo(x + 49, 150);
      c.fill();
      c.save();
      c.beginPath();
      c.moveTo(x + 19, 147);
      c.lineTo(x + 19, 98);
      c.arc(x + 32, 98, 13, Math.PI, 0);
      c.lineTo(x + 45, 147);
      c.clip();
      glass(x + 19, 84, 26, 64);
      c.restore();
      c.fillStyle = '#ffffff';
      c.fillRect(x + 31, 85, 2, 62);
      c.fillRect(x + 19, 112, 26, 2);
      c.fillStyle = 'rgba(60,50,40,0.2)';
      c.fillRect(x, 155, bay, 3);
      // brick: sandstone-framed windows
      c.fillStyle = '#e6d9ba';
      c.fillRect(x + 18, 171, 28, 44);
      glass(x + 21, 174, 22, 38);
      c.fillStyle = '#e6d9ba';
      c.fillRect(x + 31, 174, 2, 38);
      c.fillRect(x + 21, 190, 22, 2);
      // Moorish horseshoe arches
      c.fillStyle = '#d7b45c';
      c.beginPath();
      c.arc(x + 32, 266, 22, 0, TAU);
      c.fill();
      c.fillRect(x + 14, 272, 36, 44);
      c.save();
      c.beginPath();
      c.arc(x + 32, 266, 18, 0, TAU);
      c.rect(x + 18, 274, 28, 42);
      c.clip();
      glass(x + 12, 246, 40, 72, '#5aa0b0', '#1f4654');
      c.restore();
      // arched openings of the ground floor
      c.fillStyle = '#e9e3d6';
      c.beginPath();
      c.moveTo(x + 13, 448);
      c.lineTo(x + 13, 412);
      c.arc(x + 32, 412, 19, Math.PI, 0);
      c.lineTo(x + 51, 448);
      c.fill();
      c.fillStyle = '#2b323c';
      c.beginPath();
      c.moveTo(x + 17, 448);
      c.lineTo(x + 17, 412);
      c.arc(x + 32, 412, 15, Math.PI, 0);
      c.lineTo(x + 47, 448);
      c.fill();
      c.fillStyle = '#e9e3d6';
      c.fillRect(x + 31, 398, 2, 50);
    }
    // the Tivoli name board, and a strip of plain ashlar
    c.fillStyle = '#1c4535';
    c.fillRect(0, 448, 256, 64);
    c.strokeStyle = '#f0c24a';
    c.lineWidth = 4;
    c.strokeRect(5, 453, 246, 54);
    c.fillStyle = '#ffd35c';
    c.font = 'bold 44px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('TIVOLI', 128, 482);
    for (let y = 448; y < 512; y += 16) {
      c.fillStyle = 'rgba(70,60,45,0.14)';
      c.fillRect(256, y, 256, 1.5);
      for (let x = 256 + ((y / 16) % 2) * 16; x < 512; x += 32) c.fillRect(x, y, 1.5, 16);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

const _qv = new THREE.Vector3();
const _qn = new THREE.Vector3();

class Quads {
  constructor() {
    this.pos = [];
    this.uv = [];
    this.col = [];
    this.nor = [];
  }

  // a w x h rectangle centred on the origin of M and facing its +z
  add(M, w, h, strip, bays, c0, c1, u0 = 0) {
    const [p0, p1] = STRIPS[strip];
    const vT = 1 - (p0 + 1) / 512;
    const vB = 1 - (p1 - 1) / 512;
    const uA = u0 / 8;
    const uB = (u0 + bays) / 8;
    const a = colour(c0);
    const t = colour(c1);
    _qn.set(0, 0, 1).transformDirection(M);
    const put = (x, y, u, v, k) => {
      _qv.set(x, y, 0).applyMatrix4(M);
      this.pos.push(_qv.x, _qv.y, _qv.z);
      this.uv.push(u, v);
      this.col.push(k.r, k.g, k.b);
      this.nor.push(_qn.x, _qn.y, _qn.z);
    };
    const x = w / 2;
    const y = h / 2;
    put(-x, -y, uA, vB, a);
    put(x, -y, uB, vB, a);
    put(x, y, uB, vT, t);
    put(-x, -y, uA, vB, a);
    put(x, y, uB, vT, t);
    put(-x, y, uA, vT, t);
  }

  mesh() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: atlasTex(), vertexColors: true, roughness: 0.9 }));
    m.receiveShadow = true;
    m.name = 'copenhagen-facades';
    return m;
  }
}

let FAC = null; // the facade batch of the band being built

Sub.prototype.face = function face(strip, w, h, bays, color, o = {}) {
  FAC.add(this.M.clone().multiply(mat4(o.at, o.rot)), w, h, strip, bays, color, o.to || color, o.u0 || 0);
  return this;
};

// A walled block: a solid for the shadows and the unseen sides, and window walls
// on the front and both ends (and the back if asked). Origin: middle of its base.
function block(S, w, h, d, o) {
  const wall = o.wall;
  const solid = o.solid || wall;
  S.add(G.box(w - 0.012, h, d - 0.012, B), shade(solid, 0.8), { to: solid });
  const n = o.floors || 1;
  const fh = h / n;
  const side = o.side === undefined ? Math.max(1, Math.round((o.bays * d) / w)) : o.side;
  for (let f = 0; f < n; f++) {
    const strip = (f === 0 && o.ground) || o.band || 'sash';
    const y = (f + 0.5) * fh;
    const c = f === 0 ? shade(wall, 0.93) : wall;
    S.face(strip, w, fh, o.bays, c, { at: [0, y, d / 2] });
    if (o.back) S.face(strip, w, fh, o.bays, c, { at: [0, y, -d / 2], rot: [0, Math.PI, 0] });
    if (side) for (const s of [-1, 1]) S.face(strip, d, fh, side, shade(c, s < 0 ? 1 : 0.9), { at: [(s * w) / 2, y, 0], rot: [0, (s * Math.PI) / 2, 0] });
  }
}

// a box whose top is a different size: hipped and mansard roofs
function frust(w0, d0, w1, d1, h) {
  const a = [[-w0 / 2, 0, d0 / 2], [w0 / 2, 0, d0 / 2], [w0 / 2, 0, -d0 / 2], [-w0 / 2, 0, -d0 / 2]];
  const t = [[-w1 / 2, h, d1 / 2], [w1 / 2, h, d1 / 2], [w1 / 2, h, -d1 / 2], [-w1 / 2, h, -d1 / 2]];
  const p = [];
  const quad = (A, B2, C, D) => p.push(...A, ...B2, ...C, ...A, ...C, ...D);
  for (let i = 0; i < 4; i++) quad(a[i], a[(i + 1) % 4], t[(i + 1) % 4], t[i]);
  quad(t[0], t[1], t[2], t[3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}

// a flat rectangle lying on the ground
function flatGeo(w, d) {
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  return g;
}

// outline of a wall W x H pierced by a round-headed opening w x h standing on the ground
function portalPts(W, H, w, h, n = 8) {
  const r = w / 2;
  const pts = [[W / 2, 0], [W / 2, H], [-W / 2, H], [-W / 2, 0], [-r, 0]];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI - (i / n) * Math.PI;
    pts.push([r * Math.cos(a), h - r + r * Math.sin(a)]);
  }
  pts.push([r, 0]);
  return pts;
}

function onionGeo(r, seg = 10) {
  return G.lathe([[r * 0.62, 0], [r, r * 0.42], [r * 0.95, r * 0.8], [r * 0.6, r * 1.25], [r * 0.24, r * 1.62], [r * 0.02, r * 2.05]], seg);
}

// the scrolled gable of the Dutch Renaissance
function dutchGable(w, h) {
  const a = w / 2;
  return [[-a, 0], [a, 0], [a, h * 0.22], [a * 0.72, h * 0.3], [a * 0.66, h * 0.55], [a * 0.3, h * 0.66], [a * 0.22, h * 0.9], [0, h],
    [-a * 0.22, h * 0.9], [-a * 0.3, h * 0.66], [-a * 0.66, h * 0.55], [-a * 0.72, h * 0.3], [-a, h * 0.22]];
}

// A tiered copper spire: bell roof, open lantern, second bell, needle and a
// gilded ball. `r` is half the width of the tower it stands on, `h` its height.
function copperSpire(S, y, r, h, o = {}) {
  const c1 = o.c1 || PAL.copper;
  const c2 = o.c2 || PAL.copper2;
  const seg = o.seg || 8;
  const ry = seg === 4 ? Math.PI / 4 : Math.PI / 8;
  const k = seg === 4 ? 1.5 : 1.12;
  S.add(G.lathe([[r * k, 0], [r * k * 0.74, h * 0.05], [r * 0.62, h * 0.13], [r * 0.5, h * 0.2]], seg), c1, { at: [0, y, 0], rot: [0, ry, 0], to: c2, mat: seg === 4 ? 'flat' : 'matte' });
  S.add(G.cyl(r * 0.42, r * 0.46, h * 0.14, 8, B), '#3d7565', { at: [0, y + h * 0.2, 0] });
  S.add(G.cyl(r * 0.62, r * 0.62, h * 0.014, 8, B), c2, { at: [0, y + h * 0.335, 0] });
  S.add(G.lathe([[r * 0.62, 0], [r * 0.38, h * 0.05], [r * 0.2, h * 0.13]], 8), c1, { at: [0, y + h * 0.345, 0], to: c2 });
  S.add(G.cone(r * 0.21, h * 0.47, 6, B), c1, { at: [0, y + h * 0.47, 0], to: c2 });
  if (o.crowns) {
    [0.56, 0.68, 0.79].forEach((f, i) => {
      S.add(G.torus(r * (0.2 - i * 0.045), r * 0.045, 4, 8), PAL.gold, { at: [0, y + h * f, 0], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    });
  }
  S.add(G.sphere(r * 0.13 + 0.014, 6, 5), PAL.gold, { at: [0, y + h * 0.945, 0], mat: 'paint' });
  S.rod([0, y + h * 0.945, 0], [0, y + h * 1.03, 0], 0.006, PAL.gold, { mat: 'paint', seg: 4 });
}

function tree(b, x, z, s = 1, seed = 1, y = LAND) {
  const leaf = shade(PAL.leaf, 0.88 + ((seed * 37) % 10) * 0.024);
  b.add(G.cyl(0.022 * s, 0.035 * s, 0.42 * s, 5, B), '#5a4636', { at: [x, y, z] });
  b.add(G.ico(0.27 * s, 1), leaf, { at: [x, y + 0.66 * s, z], scale: [1, 1.15, 1], to: PAL.leaf2, mat: 'flat' });
  b.add(G.ico(0.17 * s, 0), leaf, { at: [x + 0.15 * s * (seed % 2 ? 1 : -1), y + 0.5 * s, z + 0.1 * s], to: PAL.leaf2, mat: 'flat' });
}

const COATS = ['#c5283a', '#2f4e7c', '#e9e2d0', '#2f7f86', '#d98a2f', '#3b3f45', '#5b7a4a', '#f0bd3e', '#8a5fa8'];

function folk(b, x, z, seed, y = LAND) {
  b.add(G.cyl(0.016, 0.025, 0.085, 5, B), COATS[seed % COATS.length], { at: [x, y, z] });
  b.add(G.ico(0.018, 0), seed % 3 ? '#e8c9a8' : '#c99a78', { at: [x, y + 0.1, z], mat: 'flat' });
}

// a string of coloured bulbs sagging between two points
function festoon(b, p, q, n, sag = 0.08) {
  const cols = ['#ffd95a', '#ff8a2a', '#ffe9a0', '#ff5a4a', '#ffd95a', '#4fc3f7'];
  let prev = p;
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const at = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - Math.sin(u * Math.PI) * sag, p[2] + (q[2] - p[2]) * u];
    if (i % 2 === 0 || i === n) {
      b.add(rodGeo(prev, at, 0.004, 0.004, 3), '#3a4048');
      prev = at;
    }
    if (i < n) b.add(G.box(0.045, 0.045, 0.045), cols[i % cols.length], { at: [at[0], at[1] - 0.025, at[2]], mat: 'glow' });
  }
}

function pole(b, x, z, h, y = LAND, c = '#2f4a3f') {
  b.add(G.cyl(0.011, 0.016, h, 5, B), c, { at: [x, y, z] });
}
// ---------- architecture ----------

// white-framed sash window on the local z = 0 plane (or o.z)
function windowAt(S, x, y, ww, wh, o = {}) {
  const z = o.z || 0;
  const frame = o.frame || PAL.trim;
  S.add(G.box(ww + 0.05, wh + 0.05, 0.02), frame, { at: [x, y, z + 0.006] });
  S.add(G.box(ww, wh, 0.02), '#22303f', { at: [x, y, z + 0.013], to: '#6585a6', mat: 'paint' });
  if (o.bars !== false) {
    S.add(G.box(0.014, wh, 0.008), frame, { at: [x, y, z + 0.026] });
    S.add(G.box(ww, 0.014, 0.008), frame, { at: [x, y + wh * 0.14, z + 0.026] });
  }
  if (o.sill) S.add(G.box(ww + 0.08, 0.02, 0.045), frame, { at: [x, y - wh / 2 - 0.033, z + 0.022] });
}

// Tiled gable roof. Local frame: ridge along z, centred, eaves at y = 0.
function gableRoof(S, W, h, D, o = {}) {
  const tile = o.tile || PAL.tile;
  const tile2 = o.tile2 || shade(tile, 1.28);
  const t = o.t || 0.045;
  const ov = o.ov === undefined ? 0.07 : o.ov;
  const og = o.og === undefined ? 0.04 : o.og;
  const half = W / 2;
  const a = Math.atan2(h, half);
  const sl = Math.hypot(half, h) + ov;
  const dx = Math.cos(a);
  const dy = -Math.sin(a);
  const nx = Math.sin(a);
  const ny = Math.cos(a);
  const len = D + og * 2;
  if (o.wall) S.add(G.prism(W, h, D), o.wall, { to: o.wall2 });
  for (const s of [1, -1]) {
    if (o.only && o.only !== s) continue;
    S.add(G.box(sl, t, len), tile, { at: [s * ((dx * sl) / 2 + (nx * t) / 2), h + (dy * sl) / 2 + (ny * t) / 2, 0], rot: [0, 0, -s * a], to: tile2 });
    if (o.courses !== false) {
      const n = Math.max(2, Math.round(sl / 0.125));
      for (let k = 1; k < n; k++) {
        const d = (k / n) * sl;
        S.add(G.box(0.018, 0.014, len), o.course || shade(tile, 0.78), {
          at: [s * (dx * d + nx * (t + 0.003)), h + dy * d + ny * (t + 0.003), 0],
          rot: [0, 0, -s * a],
        });
      }
    }
    if (o.verge) {
      S.add(G.box(sl, 0.04, 0.022), o.verge, { at: [s * ((dx * sl) / 2 + (nx * t) / 2), h + (dy * sl) / 2 + (ny * t) / 2, D / 2 + og + 0.004], rot: [0, 0, -s * a] });
    }
  }
  const rr = o.ridgeR || 0.032;
  S.add(G.cyl(rr, rr, len + 0.02, 6), o.ridge || shade(tile, 0.82), { at: [0, h + t * 0.85, 0], rot: [Math.PI / 2, 0, 0] });
}

function chimney(S, x, y, z, h = 0.3) {
  S.add(G.box(0.13, h, 0.13, { base: true }), '#8c5440', { at: [x, y, z], to: '#b57557' });
  S.add(G.box(0.165, 0.03, 0.165, { base: true }), '#ddd6c9', { at: [x, y + h, z] });
  S.add(G.cyl(0.022, 0.027, 0.07, 6, { base: true }), '#b8663f', { at: [x - 0.032, y + h + 0.03, z] });
  S.add(G.cyl(0.022, 0.027, 0.07, 6, { base: true }), '#b8663f', { at: [x + 0.032, y + h + 0.03, z] });
}

function awning(S, w, y, c1, c2) {
  const aw = w - 0.12;
  const n = c2 ? Math.max(4, Math.round(aw / 0.1) | 1) : 1;
  const sw = aw / n;
  const th = 0.44;
  const len = 0.28;
  for (let i = 0; i < n; i++) {
    S.add(G.box(sw, 0.018, len), i % 2 ? c2 : c1, {
      at: [-aw / 2 + (i + 0.5) * sw, y - (Math.sin(th) * len) / 2, 0.02 + (Math.cos(th) * len) / 2],
      rot: [th, 0, 0],
    });
  }
  S.add(G.box(aw, 0.04, 0.01), c1, { at: [0, y - Math.sin(th) * len - 0.014, 0.02 + Math.cos(th) * len] });
}

function parasol(S, x, z, color, rng) {
  S.rod([x, 0, z], [x, 0.43, z], 0.008, '#ece7db');
  S.add(G.cone(0.2, 0.085, 8, { base: true }), color, { at: [x, 0.4, z], to: shade(color, 1.15) });
  S.add(G.cyl(0.2, 0.2, 0.022, 8, { open: true }), shade(color, 0.9), { at: [x, 0.392, z] });
  S.add(G.cyl(0.065, 0.065, 0.012, 8), '#f3eee2', { at: [x, 0.145, z] });
  S.add(G.cyl(0.03, 0.035, 0.012, 6), '#4a4f55', { at: [x, 0.006, z] });
  for (let i = 0; i < 3; i++) {
    const a = rng() * 6.28;
    S.add(G.box(0.05, 0.09, 0.05, { base: true }), i % 2 ? '#3b3f45' : '#a9794c', { at: [x + Math.cos(a) * 0.12, 0, z + Math.sin(a) * 0.1], rot: [0, a, 0] });
  }
}

// One townhouse. Local frame: x centred, y = 0 on the quay, facade on z = 0.
function house(b, x, z, w, o) {
  const rng = mulberry(o.seed || 7);
  const S = new Sub(b, mat4([x, o.y === undefined ? LAND : o.y, z], [0, 0, 0], o.s || 1));
  const d = o.d || 1.35;
  const gf = o.plain ? 0.34 : 0.46;
  const fh = o.fh || 0.4;
  const H = gf + o.floors * fh + 0.06;
  const wall = o.wall;
  const wallD = shade(wall, 0.82);
  const wallL = shade(wall, 1.1);
  const trim = o.trim || PAL.trim;
  const tile = o.tile || PAL.tile;
  const tile2 = shade(tile, 1.3);
  const cols = o.cols || (w > 1.22 ? 4 : 3);

  S.add(G.box(w, H, d, { base: true }), wallD, { at: [0, 0, -d / 2], to: wallL });
  S.add(G.box(w + 0.02, 0.08, 0.04, { base: true }), '#75706a', { at: [0, 0, 0.012] });

  if (!o.plain) {
    // shopfront: one door, big cafe windows, a string course above
    const gcol = o.ground || shade(wall, 0.72);
    S.add(G.box(w, gf - 0.08, 0.02, { base: true }), gcol, { at: [0, 0.08, 0.006], to: shade(gcol, 1.18) });
    const slot = (w - 0.12) / cols;
    const door = o.door === undefined ? Math.floor(rng() * cols) : o.door;
    for (let i = 0; i < cols; i++) {
      const cx = -w / 2 + 0.06 + (i + 0.5) * slot;
      if (i === door) {
        S.add(G.box(0.16, 0.36, 0.02, { base: true }), trim, { at: [cx, 0.05, 0.012] });
        S.add(G.box(0.11, 0.25, 0.02, { base: true }), o.doorCol || '#2f4a3f', { at: [cx, 0.06, 0.02] });
        S.add(G.box(0.11, 0.055, 0.02, { base: true }), '#2a3848', { at: [cx, 0.33, 0.02], mat: 'paint' });
        S.add(G.box(0.2, 0.03, 0.09, { base: true }), '#aaa398', { at: [cx, 0, 0.05] });
      } else {
        const sw = slot - 0.07;
        S.add(G.box(sw + 0.045, 0.3, 0.02, { base: true }), trim, { at: [cx, 0.1, 0.012] });
        S.add(G.box(sw, 0.26, 0.02, { base: true }), '#1f2a36', { at: [cx, 0.12, 0.02], to: '#6381a0', mat: 'paint' });
        S.add(G.box(0.012, 0.26, 0.008, { base: true }), trim, { at: [cx, 0.12, 0.032] });
      }
    }
    S.add(G.box(w + 0.02, 0.035, 0.05), trim, { at: [0, gf, 0.02] });
    if (o.awning) awning(S, w, gf - 0.035, o.awning[0], o.awning[1]);
    if (o.cafe) {
      parasol(S, -w * 0.24, 0.44, o.cafe, rng);
      parasol(S, w * 0.24, 0.5, o.cafe, rng);
    }
  }

  // window grid
  const pitch = (w - 0.14) / cols;
  const ww = Math.min(0.17, pitch * 0.6);
  const wh = fh * 0.6;
  for (let f = 0; f < o.floors; f++) {
    const y = gf + 0.06 + f * fh + fh / 2;
    for (let i = 0; i < cols; i++) {
      const cx = -w / 2 + 0.07 + (i + 0.5) * pitch;
      windowAt(S, cx, y, ww, wh, { frame: trim, sill: true });
      if (o.flowers && f === 0) {
        S.add(G.box(ww + 0.05, 0.03, 0.045), '#3d7a3a', { at: [cx, y - wh / 2 - 0.012, 0.05] });
        for (let k = 0; k < 3; k++) S.add(G.ico(0.016, 0), k % 2 ? '#f2d7dc' : o.flowers, { at: [cx - 0.05 + k * 0.05, y - wh / 2 + 0.012, 0.055], mat: 'flat' });
      }
    }
  }
  S.add(G.box(w + 0.03, 0.06, 0.08), trim, { at: [0, H - 0.012, 0.03] });
  if (o.pipe !== false) S.rod([w / 2 - 0.016, 0.04, 0.03], [w / 2 - 0.016, H - 0.05, 0.03], 0.011, '#3a424b', { seg: 5 });

  // roof
  if (o.type === 'gable') {
    const h = Math.min(0.8, w * 0.66);
    gableRoof(S.child([0, H, -d / 2]), w, h, d, { tile, tile2, wall: wallL, wall2: shade(wall, 1.16), og: 0.05, ov: 0.03, verge: trim });
    windowAt(S, 0, H + h * 0.3, 0.13, 0.17, { frame: trim, sill: true });
    S.add(G.cyl(0.035, 0.035, 0.02, 10), '#22303f', { at: [0, H + h * 0.66, 0.008], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    S.add(G.torus(0.04, 0.009, 4, 12), trim, { at: [0, H + h * 0.66, 0.014] });
    chimney(S, w * 0.27, H + h * 0.3, -d * 0.62, 0.42);
    return { H: H + h };
  }
  const rh = o.rh || 0.74;
  gableRoof(S.child([0, H, -d / 2], [0, Math.PI / 2, 0]), d, rh, w, { tile, tile2, wall: wallL, og: 0, ov: 0.07 });
  // raised firewall on the left party wall
  S.add(G.prism(d + 0.04, rh + 0.05, 0.05), shade(wall, 0.95), { at: [-w / 2 + 0.01, H, -d / 2], rot: [0, Math.PI / 2, 0], to: wallL });
  const slopeZ = (yy) => -(yy / rh) * (d / 2);
  const dormer = (dx2) => {
    const y0 = rh * 0.2;
    const dw = 0.2;
    const dh = 0.19;
    const zf = slopeZ(y0) + 0.03;
    const dd = (dh / rh) * (d / 2) + 0.04;
    S.add(G.box(dw, dh, dd), trim, { at: [dx2, H + y0 + dh / 2, zf - dd / 2] });
    windowAt(S, dx2, H + y0 + dh / 2, dw - 0.085, dh - 0.07, { frame: trim, z: zf });
    gableRoof(S.child([dx2, H + y0 + dh, zf - dd / 2]), dw + 0.05, 0.085, dd + 0.08, { tile, tile2, wall: trim, courses: false, ov: 0.02, og: 0.0, t: 0.03, ridgeR: 0.016 });
  };
  if (o.type === 'kvist') {
    // gabled wall dormer rising from the facade
    const kw = Math.min(0.62, w * 0.5);
    const kh = 0.36;
    const kr = kw * 0.5;
    S.add(G.box(kw, kh, 0.6, { base: true }), wall, { at: [0, H, -0.3], to: wallL });
    windowAt(S, 0, H + kh * 0.54, 0.14, 0.2, { frame: trim, sill: true });
    S.add(G.box(kw + 0.03, 0.035, 0.06), trim, { at: [0, H + kh, 0.02] });
    gableRoof(S.child([0, H + kh, -0.33]), kw, kr, 0.7, { tile, tile2, wall: wallL, ov: 0.04, og: 0.03, verge: trim, courses: false, ridgeR: 0.022 });
    S.rod([0, H + kh + kr * 0.42, 0.02], [0, H + kh + kr * 0.42, 0.13], 0.012, PAL.woodDark);
    if (w > 1.1) {
      dormer(-w * 0.36);
      dormer(w * 0.36);
    }
  } else if (!o.noDormers) {
    const n = w > 1.2 ? 2 : w > 3 ? 4 : 1;
    if (o.dormers) for (const dxx of o.dormers) dormer(dxx);
    else if (n === 1) dormer(0);
    else {
      dormer(-w * 0.24);
      dormer(w * 0.24);
    }
  }
  // skylight on the upper slope
  if (o.skylight) {
    const yy = rh * 0.7;
    S.add(G.box(0.13, 0.012, 0.17), '#2c3b4c', { at: [o.skylight * w, H + yy + 0.045, slopeZ(yy) + 0.035], rot: [Math.atan2(rh, d / 2), 0, 0], mat: 'paint' });
  }
  chimney(S, (o.chim === undefined ? 0.3 : o.chim) * w, H + rh - 0.16, -d / 2 - 0.02, 0.3);
  if (o.chim2) chimney(S, o.chim2 * w, H + rh - 0.16, -d / 2 - 0.02, 0.26);
  return { H: H + rh };
}

// Nyhavn: [width, floors, wall, roof type, extras]. A short stretch of the row,
// built at NS scale so that it stands as one district among the monuments.
const STRIPE_RED = ['#c5283a', '#f6f0e4'];
const STRIPE_NAVY = ['#2f4e7c', '#f6f0e4'];
const ROW = [
  [1.2, 4, PAL.sky, 'eaves', { awning: ['#f1e9d6'], chim: -0.3, cafe: '#f4efe2' }],
  [1.0, 5, PAL.ochre, 'gable', { cafe: '#c5283a' }],
  [1.3, 4, PAL.red, 'kvist', { awning: STRIPE_NAVY, cafe: '#f4efe2' }],
  [1.25, 5, PAL.yellow, 'kvist', { cafe: '#2f5a44', ground: '#f2ecde' }],
  [1.0, 5, PAL.blue, 'gable', { awning: ['#f1e9d6'] }],
  [1.25, 4, PAL.orange, 'kvist', { awning: STRIPE_RED, cafe: '#f4efe2', flowers: '#d6453f' }],
  [1.15, 3, PAL.cream, 'eaves', { tile: PAL.tileDark, skylight: 0.25, cafe: '#2f5a44' }],
  [1.0, 5, PAL.sage, 'gable', { awning: STRIPE_NAVY }],
];
const ROW_X0 = 9.0;

function nyhavn(b, spans) {
  let x = ROW_X0;
  ROW.forEach((h, i) => {
    const [w0, floors, wall, type, extra] = h;
    const w = w0 * NS;
    const z = FACADE_Z + (((i * 37) % 5) - 2) * 0.012;
    house(b, x + w / 2, z, w0, { floors, wall, type, seed: 31 + i * 7, s: NS, ...extra });
    spans.push({ x0: x, x1: x + w, color: wall });
    x += w;
  });
  return x;
}

// An ordinary town house for the streets behind: window walls from the atlas
// and a tiled roof. Origin: middle of its base, front towards +z.
function filler(b, x, z, w, o = {}) {
  const S = new Sub(b, mat4([x, o.y === undefined ? LAND : o.y, z], [0, o.ry || 0, 0]));
  const floors = o.floors || 3;
  const h = floors * (o.fh || 0.27);
  const d = o.d || 0.8;
  block(S, w, h, d, { wall: o.wall || PAL.cream, band: o.band || 'sash', ground: o.shop ? 'shop' : undefined, floors, bays: Math.max(2, Math.round(w / 0.24)), side: Math.max(1, Math.round(d / 0.26)), solid: o.solid });
  S.add(G.box(w + 0.03, 0.025, d + 0.03, B), '#f4eee0', { at: [0, h, 0] });
  const tile = o.tile || PAL.tile;
  const rh = d * (o.pitch || 0.46);
  if (o.hip) S.add(frust(w + 0.02, d + 0.02, Math.max(0.05, w - d * 0.9), 0.04, rh), shade(tile, 0.86), { at: [0, h + 0.025, 0], to: shade(tile, 1.25) });
  else S.add(G.prism(d + 0.04, rh, w + 0.02), shade(tile, 0.86), { at: [0, h + 0.025, 0], rot: [0, Math.PI / 2, 0], to: shade(tile, 1.25) });
  S.add(G.box(0.09, 0.2, 0.09, B), '#9a5d47', { at: [w * 0.28, h + rh * 0.55, -d * 0.12] });
  if (o.dormers) {
    for (let i = 0; i < o.dormers; i++) {
      S.add(G.box(0.1, 0.1, 0.12), '#f4eee0', { at: [-w / 2 + ((i + 0.5) * w) / o.dormers, h + rh * 0.42, d * 0.3] });
    }
  }
  return h + rh;
}

function fillerRow(b, x0, x1, z, seed, o = {}) {
  const walls = [PAL.cream, '#e6c98f', PAL.white, '#d9b27c', '#e9d9b8', PAL.rose, '#cfd6d2', PAL.ochre, '#c9d8e2', PAL.terracotta];
  const rng = mulberry(seed);
  let x = x0;
  let i = Math.floor(rng() * walls.length);
  while (x < x1 - 0.5) {
    const w = Math.min(x1 - x, 0.95 + rng() * 0.7);
    filler(b, x + w / 2, z - rng() * 0.1, w - 0.01, {
      floors: (o.floors || 3) + (!o.low && rng() < 0.35 ? 1 : 0), wall: walls[i % walls.length], d: o.d || 0.8,
      tile: rng() < 0.22 ? PAL.tileDark : shade(PAL.tile, 0.92 + rng() * 0.16), hip: rng() < 0.2, dormers: rng() < 0.6 ? Math.max(1, Math.round(w / 0.4)) : 0, shop: o.shop,
    });
    x += w;
    i += 1 + Math.floor(rng() * 3);
  }
}
// The Church of Our Saviour. Local origin: centre of the tower base on the quay.
function saviour(b, x, z, s = 1, sides = [-1, 1]) {
  const S = new Sub(b, mat4([x, LAND, z], [0, 0, 0], s));
  const tw = 0.96;
  const th = 1.95;
  const y0 = 0.12;
  const STONE = '#e8dec8';
  const BLACK = PAL.black;
  const GOLD = PAL.gold;
  S.add(G.box(tw + 0.2, 0.06, tw + 0.2, { base: true }), '#99938a');
  S.add(G.box(tw + 0.1, 0.06, tw + 0.1, { base: true }), '#bab3a6', { at: [0, 0.06, 0] });
  S.add(G.box(tw, th, tw, { base: true }), shade(PAL.brick, 0.84), { at: [0, y0, 0], to: PAL.brick2 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      S.add(G.box(0.15, th, 0.15, { base: true }), shade(PAL.brick, 0.95), { at: [sx * (tw / 2 - 0.055), y0, sz * (tw / 2 - 0.055)], to: shade(PAL.brick2, 1.08) });
    }
  }
  for (const y of [y0 + 0.64, y0 + 1.3]) S.add(G.box(tw + 0.07, 0.045, tw + 0.07), STONE, { at: [0, y, 0] });
  // faces: front, left, right
  for (const ry of [0, -Math.PI / 2, Math.PI / 2]) {
    const F = S.child([0, y0, 0], [0, ry, 0]);
    const zf = tw / 2;
    if (ry === 0) {
      // sandstone portal
      F.add(G.box(0.36, 0.44, 0.05, { base: true }), STONE, { at: [0, 0, zf + 0.01] });
      F.add(G.prism(0.42, 0.1, 0.06), STONE, { at: [0, 0.44, zf + 0.012] });
      F.add(G.extrude(archPts(0.2, 0.36), 0.05), '#4a3528', { at: [0, 0, zf + 0.02] });
    } else {
      F.add(G.extrude(archPts(0.21, 0.42), 0.03), STONE, { at: [0, 0.12, zf] });
      F.add(G.extrude(archPts(0.15, 0.37), 0.04), '#27303b', { at: [0, 0.14, zf], mat: 'paint' });
    }
    // tall middle window
    F.add(G.extrude(archPts(0.25, 0.54), 0.03), STONE, { at: [0, 0.7, zf] });
    F.add(G.extrude(archPts(0.18, 0.49), 0.04), '#27303b', { at: [0, 0.72, zf], mat: 'paint' });
    F.add(G.box(0.014, 0.44, 0.01, { base: true }), STONE, { at: [0, 0.72, zf + 0.022] });
    // belfry opening with louvres
    F.add(G.extrude(archPts(0.3, 0.54), 0.03), STONE, { at: [0, 1.36, zf] });
    F.add(G.extrude(archPts(0.23, 0.49), 0.04), '#2a2622', { at: [0, 1.38, zf] });
    for (let k = 0; k < 5; k++) F.add(G.box(0.22, 0.02, 0.02), '#7d6a55', { at: [0, 1.43 + k * 0.066, zf + 0.022], rot: [0.5, 0, 0] });
  }
  let y = y0 + th;
  S.add(G.box(tw + 0.08, 0.04, tw + 0.08, { base: true }), shade(PAL.brick, 1.0), { at: [0, y, 0] });
  S.add(G.box(tw + 0.16, 0.05, tw + 0.16, { base: true }), STONE, { at: [0, y + 0.04, 0] });
  y += 0.09;
  // the four evangelists on the corners
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      S.add(G.cone(0.035, 0.13, 6, { base: true }), '#59685a', { at: [sx * 0.47, y, sz * 0.47], mat: 'paint' });
      S.add(G.sphere(0.022, 6, 5), '#59685a', { at: [sx * 0.47, y + 0.14, sz * 0.47], mat: 'paint' });
    }
  }
  // black octagon with the gilded clock faces
  const R8 = Math.PI / 8;
  S.add(G.cyl(0.46, 0.5, 0.07, 8, { base: true }), BLACK, { at: [0, y, 0], rot: [0, R8, 0], mat: 'paint' });
  S.add(G.cyl(0.41, 0.43, 0.42, 8, { base: true }), BLACK, { at: [0, y + 0.07, 0], rot: [0, R8, 0], to: '#3d424b', mat: 'paint' });
  for (const ry of [0, -Math.PI / 2, Math.PI / 2, Math.PI]) {
    const F = S.child([0, y + 0.29, 0], [0, ry, 0]);
    F.add(G.cyl(0.13, 0.13, 0.02, 16), GOLD, { at: [0, 0, 0.388], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    F.add(G.cyl(0.097, 0.097, 0.02, 16), '#1c1e22', { at: [0, 0, 0.394], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    F.add(G.box(0.014, 0.085, 0.01, { base: true }), GOLD, { at: [0, 0, 0.406], mat: 'paint' });
    F.add(G.box(0.014, 0.06, 0.01, { base: true }), GOLD, { at: [0, 0, 0.406], rot: [0, 0, -1.2], mat: 'paint' });
  }
  for (let i = 0; i < 8; i++) {
    const a = R8 + (i / 8) * Math.PI * 2;
    S.rod([Math.sin(a) * 0.44, y + 0.07, Math.cos(a) * 0.44], [Math.sin(a) * 0.42, y + 0.49, Math.cos(a) * 0.42], 0.013, GOLD, { mat: 'paint', seg: 4 });
  }
  y += 0.49;
  S.add(G.cyl(0.45, 0.43, 0.035, 8, { base: true }), BLACK, { at: [0, y, 0], rot: [0, R8, 0], mat: 'paint' });
  S.add(G.torus(0.44, 0.014, 4, 8), GOLD, { at: [0, y + 0.075, 0], rot: [Math.PI / 2, 0, R8], mat: 'paint' });
  for (let i = 0; i < 8; i++) {
    const a = R8 + (i / 8) * Math.PI * 2;
    S.rod([Math.sin(a) * 0.44, y + 0.03, Math.cos(a) * 0.44], [Math.sin(a) * 0.44, y + 0.085, Math.cos(a) * 0.44], 0.011, GOLD, { mat: 'paint', seg: 4 });
  }
  y += 0.035;
  // the spire: a black cone with the external staircase winding four times round it
  const sh = 1.32;
  const rc = (yy) => 0.33 - (yy / sh) * 0.285;
  S.add(G.cyl(0.045, 0.33, sh, 12, { base: true }), BLACK, { at: [0, y, 0], to: '#3a3f48', mat: 'paint' });
  const stair = [];
  const rail = [];
  const turns = 4;
  const steps = turns * 10;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = u * turns * Math.PI * 2 + 0.6;
    const yy = 0.05 + u * (sh - 0.16);
    const r = rc(yy);
    stair.push([Math.cos(a) * (r + 0.014), y + yy, -Math.sin(a) * (r + 0.014)]);
    rail.push([Math.cos(a) * (r + 0.058 - u * 0.02), y + yy + 0.052 - u * 0.015, -Math.sin(a) * (r + 0.058 - u * 0.02)]);
  }
  S.add(sweep(stair, [0.056, 0.05, 0.042, 0.034, 0.026], 5, 1), '#2b2f36', { mat: 'paint' });
  S.add(sweep(rail, [0.017, 0.015, 0.013, 0.011, 0.009], 4, 1), GOLD, { mat: 'paint' });
  y += sh;
  // golden globe with the figure of Christ and his banner
  S.add(G.sphere(0.075, 12, 8), GOLD, { at: [0, y + 0.04, 0], mat: 'paint' });
  S.add(G.cone(0.028, 0.15, 6, { base: true }), GOLD, { at: [0, y + 0.1, 0], mat: 'paint' });
  S.add(G.sphere(0.02, 6, 5), GOLD, { at: [0, y + 0.265, 0], mat: 'paint' });
  S.rod([0.03, y + 0.12, 0], [0.03, y + 0.33, 0], 0.005, GOLD, { mat: 'paint', seg: 4 });
  S.add(G.box(0.06, 0.04, 0.006), GOLD, { at: [0.063, y + 0.305, 0], mat: 'paint' });

  // the nave behind the tower: brick, cross plan, black glazed tiles
  const ROOF = '#3d434c';
  const nz = -tw / 2 - 0.82;
  S.add(G.box(1.75, 1.2, 1.7, { base: true }), shade(PAL.brick, 0.82), { at: [0, 0, nz], to: PAL.brick2 });
  S.add(G.box(1.81, 0.05, 1.76, { base: true }), STONE, { at: [0, 1.2, nz] });
  gableRoof(S.child([0, 1.25, nz], [0, Math.PI / 2, 0]), 1.7, 0.62, 1.75, { tile: ROOF, tile2: '#5a626d', og: 0.03, wall: PAL.brick2 });
  for (const sx of sides) {
    S.add(G.box(0.5, 1.2, 0.95, { base: true }), shade(PAL.brick, 0.82), { at: [sx * 1.1, 0, nz], to: PAL.brick2 });
    S.add(G.box(0.53, 0.05, 1.01, { base: true }), STONE, { at: [sx * 1.12, 1.2, nz] });
    gableRoof(S.child([sx * 1.02, 1.25, nz]), 0.95, 0.5, 0.72, { tile: ROOF, tile2: '#5a626d', og: 0.03, wall: PAL.brick2 });
    const F = S.child([sx * 1.35, 0, nz], [0, (sx * Math.PI) / 2, 0]);
    F.add(G.extrude(archPts(0.26, 0.8), 0.03), STONE, { at: [0, 0.22, 0] });
    F.add(G.extrude(archPts(0.19, 0.75), 0.04), '#27303b', { at: [0, 0.24, 0], mat: 'paint' });
    // windows on the nave front either side of the tower
    S.add(G.extrude(archPts(0.2, 0.7), 0.03), STONE, { at: [sx * 0.68, 0.26, nz + 0.85] });
    S.add(G.extrude(archPts(0.14, 0.65), 0.04), '#27303b', { at: [sx * 0.68, 0.28, nz + 0.85], mat: 'paint' });
    S.add(G.extrude(archPts(0.2, 0.7), 0.03), STONE, { at: [sx * 1.1, 0.26, nz + 0.475] });
    S.add(G.extrude(archPts(0.14, 0.65), 0.04), '#27303b', { at: [sx * 1.1, 0.28, nz + 0.475], mat: 'paint' });
  }
}

// The Little Mermaid on her granite boulder.
function mermaid(b, x, z) {
  const rock = (r, seed, sc, at) => b.add(rockGeo(r, seed, sc), '#7f786f', { at, to: '#c2b9ab', mat: 'flat' });
  rock(0.36, 3, [1.3, 0.82, 1.05], [x, WATER_Y + 0.13, z]);
  rock(0.2, 8, [1.2, 0.8, 1], [x + 0.5, WATER_Y + 0.03, z + 0.12]);
  rock(0.15, 5, [1.1, 0.8, 1.1], [x - 0.5, WATER_Y + 0.02, z + 0.2]);
  rock(0.17, 11, [1.3, 0.7, 1], [x - 0.3, WATER_Y + 0.02, z - 0.3]);
  rock(0.11, 14, [1, 0.8, 1], [x + 0.2, WATER_Y + 0.01, z + 0.42]);
  const S = new Sub(b, mat4([x - 0.06, WATER_Y + 0.385, z + 0.02], [0, -0.35, 0], 1.38));
  const BZ = '#54594a';
  const BZ2 = '#99a184';
  const add = (g, o = {}) => S.add(g, BZ, { to: BZ2, mat: 'paint', ...o });
  // legs folded to her left, knees forward, ending in fins
  add(sweep([[0.0, 0.065, 0.0], [0.09, 0.075, 0.085], [0.2, 0.085, 0.12], [0.275, 0.05, 0.06], [0.32, 0.022, -0.01], [0.37, 0.0, -0.07]], [0.078, 0.07, 0.056, 0.044, 0.03, 0.014], 8));
  add(sweep([[0.0, 0.09, -0.04], [0.08, 0.11, 0.04], [0.185, 0.125, 0.085], [0.26, 0.085, 0.03], [0.31, 0.045, -0.04]], [0.07, 0.062, 0.05, 0.04, 0.026], 8));
  add(G.cone(0.05, 0.12, 6), { at: [0.395, -0.004, -0.1], rot: [Math.PI / 2, 0, -0.9], scale: [1, 1, 0.32] });
  // torso, leaning on her right arm
  add(sweep([[0.0, 0.05, 0.0], [-0.02, 0.16, 0.0], [-0.045, 0.27, 0.012], [-0.06, 0.355, 0.03], [-0.066, 0.405, 0.045]], [0.082, 0.056, 0.066, 0.052, 0.026], 8));
  // head, bowed a little, hair gathered at the back
  add(G.sphere(0.05, 10, 8), { at: [-0.076, 0.462, 0.066], scale: [0.92, 1.08, 1.0] });
  add(G.sphere(0.036, 8, 6), { at: [-0.066, 0.482, 0.022] });
  add(G.sphere(0.03, 8, 6), { at: [-0.118, 0.35, 0.025] });
  add(G.sphere(0.03, 8, 6), { at: [0.0, 0.356, 0.04] });
  add(sweep([[-0.118, 0.35, 0.025], [-0.155, 0.21, 0.04], [-0.165, 0.07, 0.06], [-0.16, 0.0, 0.07]], [0.028, 0.023, 0.019, 0.02], 6));
  add(sweep([[0.0, 0.356, 0.04], [0.055, 0.25, 0.075], [0.085, 0.16, 0.12], [0.12, 0.13, 0.13]], [0.027, 0.022, 0.018, 0.018], 6));
}

// a perched gull
function perchedGull(b, x, y, z, ry = 0) {
  const S = new Sub(b, mat4([x, y, z], [0, ry, 0]));
  S.add(G.sphere(0.03, 8, 6), '#ffffff', { at: [0, 0.045, 0], scale: [0.8, 0.85, 1.5] });
  S.add(G.sphere(0.02, 6, 5), '#ffffff', { at: [0, 0.078, 0.036] });
  S.add(G.box(0.036, 0.012, 0.07), '#aab3bd', { at: [0, 0.058, -0.012] });
  S.add(G.cone(0.007, 0.024, 4), '#f0b030', { at: [0, 0.076, 0.062], rot: [Math.PI / 2, 0, 0] });
  S.rod([0, 0, 0], [0, 0.03, 0], 0.004, '#f0b030', { seg: 4 });
}
function coping(b, x0, x1, z, y, hw, hh, color = PAL.granite) {
  const len = x1 - x0;
  const g = G.extrude([[-hw, 0], [hw, 0], [hw, hh * 0.55], [hw - 0.03, hh], [-hw + 0.03, hh], [-hw, hh * 0.55]], len);
  b.add(g, shade(color, 0.86), { at: [(x0 + x1) / 2, y, z], rot: [0, Math.PI / 2, 0], to: color });
  for (let x = Math.max(x0, -16) + 0.45; x < Math.min(x1, 30); x += 0.9) {
    b.add(G.box(0.014, hh + 0.004, hw * 2 + 0.004, { base: true }), shade(color, 0.72), { at: [x, y, z] });
  }
}

// ---------- the green copper skyline ----------

// Frederik's Church, the Marble Church: rotunda, columned drum and the great dome.
function marbleChurch(b, x, z, s = 1) {
  const S = new Sub(b, mat4([x, LAND, z], [0, 0, 0], s));
  const M1 = '#cbc2b0';
  const M2 = '#f4eddd';
  S.add(G.cyl(0.9, 0.94, 0.06, 20, B), '#b7b0a2');
  S.add(G.cyl(0.74, 0.76, 0.72, 20, B), M1, { at: [0, 0.06, 0], to: M2 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + TAU / 32;
    if (Math.cos(a) < -0.45) continue;
    S.add(G.box(0.1, 0.3, 0.02), '#2b3442', { at: [Math.sin(a) * 0.752, 0.44, Math.cos(a) * 0.752], rot: [0, a, 0], mat: 'paint' });
    S.add(G.box(0.14, 0.03, 0.03), M2, { at: [Math.sin(a) * 0.756, 0.62, Math.cos(a) * 0.756], rot: [0, a, 0] });
  }
  // the portico
  const P = S.child([0, 0.06, 0.72]);
  P.add(G.box(0.8, 0.04, 0.3, B), '#d9d2c2', { at: [0, 0, 0.1] });
  for (let i = 0; i < 6; i++) P.add(G.cyl(0.026, 0.03, 0.5, 6, B), M2, { at: [-0.3 + i * 0.12, 0.04, 0.18] });
  P.add(G.box(0.74, 0.07, 0.3, B), M2, { at: [0, 0.54, 0.06] });
  P.add(G.prism(0.76, 0.15, 0.3), M2, { at: [0, 0.61, 0.06] });
  P.add(G.box(0.16, 0.3, 0.02, B), '#4a3a2c', { at: [0, 0.04, 0.035] });
  // cornice, balustrade and its ring of statues
  S.add(G.cyl(0.8, 0.77, 0.05, 20, B), M2, { at: [0, 0.78, 0] });
  S.add(G.cyl(0.775, 0.775, 0.06, 20, B), M1, { at: [0, 0.83, 0], to: M2 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    S.add(G.cone(0.022, 0.11, 5, B), '#e2dccd', { at: [Math.sin(a) * 0.74, 0.89, Math.cos(a) * 0.74] });
  }
  // the drum: twelve columns between tall windows
  S.add(G.cyl(0.58, 0.6, 0.5, 20, B), M1, { at: [0, 0.86, 0], to: M2 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    S.add(G.cyl(0.028, 0.032, 0.46, 6, B), M2, { at: [Math.sin(a) * 0.63, 0.88, Math.cos(a) * 0.63] });
    const w = a + TAU / 24;
    if (Math.cos(w) > -0.3) S.add(G.box(0.09, 0.3, 0.02), '#2b3442', { at: [Math.sin(w) * 0.594, 1.1, Math.cos(w) * 0.594], rot: [0, w, 0], mat: 'paint' });
  }
  S.add(G.cyl(0.69, 0.66, 0.05, 20, B), M2, { at: [0, 1.34, 0] });
  S.add(G.cyl(0.625, 0.635, 0.07, 20, B), '#d9c58c', { at: [0, 1.39, 0], mat: 'paint' });
  // the dome, ribbed, with its ring of oval lights
  const R = 0.62;
  const DH = 0.68;
  const pts = [];
  for (let k = 0; k <= 8; k++) {
    const t = (k / 8) * (Math.PI / 2) * 0.93;
    pts.push([R * Math.cos(t), DH * Math.sin(t)]);
  }
  S.add(G.lathe(pts, 24), PAL.copper, { at: [0, 1.46, 0], to: PAL.copper2 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    S.add(G.torus(R + 0.004, 0.014, 3, 7, (Math.PI / 2) * 0.93), '#c4ead9', { at: [0, 1.46, 0], rot: [0, a, 0], scale: [1, DH / R, 1] });
    const w = a + TAU / 24;
    const t = 0.52;
    S.add(G.sphere(0.035, 6, 4), '#2f6253', { at: [Math.sin(w) * R * Math.cos(t), 1.46 + DH * Math.sin(t), Math.cos(w) * R * Math.cos(t)], scale: [1, 1.3, 1] });
  }
  // lantern, gilded ball and cross
  const y = 1.46 + DH * 0.995;
  S.add(G.cyl(0.13, 0.15, 0.04, 10, B), M2, { at: [0, y - 0.03, 0] });
  S.add(G.cyl(0.085, 0.095, 0.2, 10, B), M2, { at: [0, y, 0] });
  for (let i = 0; i < 6; i++) S.add(G.box(0.03, 0.13, 0.01), '#2b3442', { at: [Math.sin((i / 6) * TAU) * 0.091, y + 0.1, Math.cos((i / 6) * TAU) * 0.091], rot: [0, (i / 6) * TAU, 0] });
  S.add(G.dome(0.11, 10, 5), PAL.copper, { at: [0, y + 0.2, 0], to: PAL.copper2 });
  S.add(G.sphere(0.04, 8, 6), PAL.gold, { at: [0, y + 0.34, 0], mat: 'paint' });
  S.rod([0, y + 0.34, 0], [0, y + 0.52, 0], 0.008, PAL.gold, { mat: 'paint', seg: 4 });
  S.rod([-0.04, y + 0.46, 0], [0.04, y + 0.46, 0], 0.008, PAL.gold, { mat: 'paint', seg: 4 });
}

// Christiansborg Palace: granite wings under copper roofs, and the tall crowned tower.
function christiansborg(b, x, z, s = 1) {
  const S = new Sub(b, mat4([x, LAND, z], [0, 0, 0], s));
  const GR = '#d3cabb';
  const ROOF = '#4a8b77';
  const ROOF2 = '#93c8b4';
  block(S, 2.6, 0.78, 0.6, { wall: GR, band: 'sash', ground: 'shop', floors: 3, bays: 16, side: 3 });
  S.add(G.box(2.66, 0.03, 0.66, B), '#e9e2d3', { at: [0, 0.78, 0] });
  S.add(frust(2.62, 0.62, 2.3, 0.24, 0.2), ROOF, { at: [0, 0.81, 0], to: ROOF2 });
  for (const e of [-1, 1]) {
    const P = S.child([e * 1.14, 0, 0.07]);
    block(P, 0.42, 0.86, 0.72, { wall: GR, band: 'sash', ground: 'shop', floors: 3, bays: 3, side: 4 });
    P.add(G.box(0.46, 0.03, 0.76, B), '#e9e2d3', { at: [0, 0.86, 0] });
    P.add(frust(0.44, 0.74, 0.2, 0.42, 0.2), ROOF, { at: [0, 0.89, 0], to: ROOF2 });
  }
  // the centre under the tower: arched gateway, tall windows and a pediment
  const C = S.child([0, 0, 0.1]);
  block(C, 0.72, 0.9, 0.66, { wall: GR, band: 'arch', ground: 'shop', floors: 2, bays: 4, side: 3 });
  C.add(G.box(0.78, 0.035, 0.7, B), '#e9e2d3', { at: [0, 0.9, 0] });
  C.add(G.prism(0.72, 0.13, 0.1), '#e0d8c8', { at: [0, 0.935, 0.3] });
  const T = S.child([0, 0.93, 0]);
  T.add(G.box(0.46, 0.92, 0.46, B), '#aaa193', { to: '#d9d1c2' });
  for (const ry of [0, Math.PI / 2, -Math.PI / 2]) {
    const F = T.child([0, 0, 0], [0, ry, 0]);
    F.face('arch', 0.36, 0.42, 2, GR, { at: [0, 0.6, 0.232] });
    for (const e of [-1, 1]) F.add(G.box(0.05, 0.92, 0.03, B), '#e3dccd', { at: [e * 0.215, 0, 0.225] });
    F.add(G.box(0.4, 0.03, 0.02), '#e3dccd', { at: [0, 0.34, 0.235] });
  }
  T.add(G.box(0.56, 0.05, 0.56, B), '#e9e2d3', { at: [0, 0.92, 0] });
  copperSpire(T, 0.97, 0.24, 1.5, { crowns: true });
}

// City Hall: red brick with battlements, the gilded Absalon over the door and the slim clock tower.
function cityHall(b, x, z) {
  const S = new Sub(b, mat4([x, LAND, z]));
  const BR = '#a8553b';
  const BR2 = '#c97d5b';
  const STONE = '#dccdaa';
  block(S, 2.3, 0.84, 1.0, { wall: '#ffffff', solid: BR, band: 'brick', floors: 3, bays: 12, side: 5 });
  S.add(G.box(2.34, 0.025, 1.04, B), STONE, { at: [0, 0.84, 0] });
  for (let i = 0; i < 23; i++) S.add(G.box(0.06, 0.06, 0.05, B), BR2, { at: [-1.1 + i * 0.1, 0.865, 0.475] });
  S.add(frust(2.2, 0.9, 1.5, 0.08, 0.3), PAL.slate, { at: [0, 0.865, 0], to: '#737a85' });
  S.add(G.cone(0.05, 0.32, 6, B), PAL.copper, { at: [0.35, 1.15, 0], to: PAL.copper2 });
  // the gabled centre
  S.add(G.box(0.56, 1.02, 0.08, B), BR, { at: [0, 0, 0.5], to: BR2 });
  for (const [dx, h] of [[-0.22, 0.06], [-0.11, 0.1], [0, 0.14], [0.11, 0.1], [0.22, 0.06]]) S.add(G.box(0.08, h, 0.08, B), BR2, { at: [dx, 1.02, 0.5] });
  S.add(G.extrude(archPts(0.2, 0.34), 0.03), '#3a2a22', { at: [0, 0, 0.545] });
  S.add(G.box(0.34, 0.025, 0.1), STONE, { at: [0, 0.42, 0.57] });
  S.add(G.box(0.06, 0.11, 0.03), PAL.gold, { at: [0, 0.5, 0.56], mat: 'paint' });
  for (const e of [-1, 1]) S.add(G.extrude(archPts(0.07, 0.2), 0.02), '#27303b', { at: [e * 0.17, 0.58, 0.545], mat: 'paint' });
  S.add(G.extrude(archPts(0.09, 0.14), 0.02), '#27303b', { at: [0, 0.8, 0.545], mat: 'paint' });
  for (const e of [-1, 1]) {
    S.add(G.cyl(0.07, 0.07, 1.0, 8, B), BR, { at: [e * 1.15, 0, 0.5], to: BR2 });
    S.add(G.cone(0.085, 0.24, 8, B), PAL.copper, { at: [e * 1.15, 1.0, 0.5], to: PAL.copper2 });
  }
  // the tower
  const T = S.child([-0.8, 0, -0.28]);
  T.add(G.box(0.42, 2.3, 0.42, B), '#8f4833', { to: BR2 });
  for (const ry of [0, Math.PI / 2, -Math.PI / 2]) {
    const F = T.child([0, 0, 0], [0, ry, 0]);
    for (const e of [-1, 1]) F.add(G.box(0.04, 0.8, 0.01), '#3a2a22', { at: [e * 0.08, 1.45, 0.212] });
    F.add(G.cyl(0.115, 0.115, 0.016, 14), PAL.gold, { at: [0, 2.08, 0.212], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    F.add(G.cyl(0.092, 0.092, 0.016, 14), '#f6efdc', { at: [0, 2.08, 0.218], rot: [Math.PI / 2, 0, 0] });
    F.add(G.box(0.012, 0.075, 0.008, B), '#2a2622', { at: [0, 2.08, 0.228] });
    F.add(G.box(0.012, 0.055, 0.008, B), '#2a2622', { at: [0, 2.08, 0.228], rot: [0, 0, -1.9] });
    F.add(G.extrude(archPts(0.1, 0.2), 0.02), '#2a2622', { at: [0, 2.4, 0.172] });
    F.add(G.box(0.5, 0.05, 0.012), '#2b2f36', { at: [0, 2.39, 0.255] });
  }
  T.add(G.box(0.52, 0.05, 0.52, B), STONE, { at: [0, 2.3, 0] });
  T.add(G.box(0.34, 0.3, 0.34, B), BR, { at: [0, 2.35, 0], to: BR2 });
  T.add(G.box(0.4, 0.03, 0.4, B), STONE, { at: [0, 2.65, 0] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) T.add(G.cone(0.035, 0.24, 5, B), PAL.copper, { at: [sx * 0.16, 2.68, sz * 0.16], to: PAL.copper2 });
  T.add(G.cyl(0.1, 0.12, 0.14, 8, B), '#3d7565', { at: [0, 2.68, 0] });
  T.add(G.cone(0.13, 0.8, 8, B), PAL.copper, { at: [0, 2.82, 0], to: PAL.copper2 });
  T.add(G.sphere(0.03, 6, 5), PAL.gold, { at: [0, 3.63, 0], mat: 'paint' });
  T.rod([0, 3.63, 0], [0, 3.74, 0], 0.006, PAL.gold, { mat: 'paint', seg: 4 });
  // the square in front, with the Dragon Fountain
  S.add(G.box(2.7, 0.012, 1.55, B), '#dcd3c0', { at: [0, 0, 1.33] });
  for (let i = -3; i <= 3; i++) S.add(G.box(0.012, 0.004, 1.5, B), '#bdb4a2', { at: [i * 0.42, 0.012, 1.33] });
  const fx = 0.55;
  const fz = 1.45;
  S.add(G.cyl(0.2, 0.22, 0.05, 12, B), '#bfb8a9', { at: [fx, 0.012, fz] });
  S.add(G.cyl(0.17, 0.17, 0.012, 12, B), '#4f93b8', { at: [fx, 0.055, fz], mat: 'paint' });
  S.add(rockGeo(0.075, 4, [1.2, 0.9, 1]), '#4f6b5a', { at: [fx, 0.11, fz], to: '#8fb09c', mat: 'flat' });
  S.add(G.cone(0.03, 0.12, 5, B), '#5f8572', { at: [fx + 0.02, 0.15, fz], rot: [0, 0, -0.4] });
}

// Rosenborg Castle: brick and sandstone under three green spires, in the King's Garden.
function rosenborg(b, x, z, s = 1) {
  const S = new Sub(b, mat4([x, LAND, z], [0, 0, 0], s));
  const BR = '#a8553b';
  const STONE = '#dccfb0';
  block(S, 1.3, 0.62, 0.42, { wall: '#ffffff', solid: BR, band: 'brick', floors: 3, bays: 8, side: 3 });
  S.add(G.prism(0.46, 0.34, 1.3), PAL.slate, { at: [0, 0.62, 0], rot: [0, Math.PI / 2, 0], to: '#757c88' });
  for (const e of [-1, 1]) S.add(G.extrude(dutchGable(0.46, 0.52), 0.04), '#b9694a', { at: [e * 0.65, 0.62, 0], rot: [0, Math.PI / 2, 0], to: STONE });
  for (const dx of [-0.36, 0.36]) {
    S.add(G.extrude(dutchGable(0.2, 0.24), 0.03), '#c57a58', { at: [dx, 0.62, 0.2], to: STONE });
    S.add(G.prism(0.18, 0.13, 0.22), PAL.slate, { at: [dx, 0.62, 0.09] });
  }
  const tower = (tx, tz, w, h, sh) => {
    const T = S.child([tx, 0, tz]);
    T.add(G.box(w, h, w, B), '#96492f', { to: '#c97d5b' });
    for (const f of [0.28, 0.54, 0.8]) {
      T.add(G.box(w + 0.014, 0.025, w + 0.014), STONE, { at: [0, f * h, 0] });
      T.add(G.box(w * 0.3, h * 0.12, 0.01), '#27303b', { at: [0, (f - 0.1) * h, w / 2 + 0.004], mat: 'paint' });
    }
    T.add(G.box(w + 0.05, 0.03, w + 0.05, B), STONE, { at: [0, h, 0] });
    copperSpire(T, h + 0.03, w / 2, sh, { seg: 4 });
  };
  tower(0, 0.26, 0.3, 1.2, 1.0);
  tower(-0.52, -0.22, 0.22, 0.95, 0.75);
  tower(0.52, -0.22, 0.22, 0.95, 0.75);
  // the King's Garden
  S.add(G.box(2.0, 0.014, 1.0, B), '#6ba24f', { at: [0, 0, 1.0], to: '#86b860' });
  S.add(G.box(0.1, 0.004, 1.0, B), '#e0d6bf', { at: [0, 0.014, 1.0] });
  S.add(G.box(2.0, 0.004, 0.08, B), '#e0d6bf', { at: [0, 0.014, 1.0] });
  S.add(G.cyl(0.12, 0.12, 0.006, 10, B), '#e0d6bf', { at: [0, 0.014, 1.0] });
  for (const e of [-1, 1]) {
    for (let i = 0; i < 9; i++) S.add(G.ico(0.028, 0), i % 2 ? '#d6453f' : '#f3d9e0', { at: [e * (0.14 + i * 0.1), 0.035, 0.56], mat: 'flat' });
    for (let i = 0; i < 9; i++) S.add(G.ico(0.028, 0), i % 2 ? '#f6d94a' : '#d6453f', { at: [e * (0.14 + i * 0.1), 0.035, 1.44], mat: 'flat' });
  }
}

// The Round Tower with its observatory, and Trinitatis Church beside it.
function roundTower(b, x, z) {
  const S = new Sub(b, mat4([x, LAND, z]));
  const H = 1.4;
  const R = 0.32;
  S.add(G.cyl(R, R + 0.015, H, 16, B), '#b98a5a', { to: '#e6c48e' });
  for (let k = 0; k < 6; k++) S.add(G.cyl(R + 0.017, R + 0.017, 0.035, 16, { open: true }), '#b46d4c', { at: [0, 0.2 + k * 0.21, 0] });
  for (let k = 0; k < 6; k++) {
    for (const a0 of [-1.05, 0, 1.05]) {
      const y = 0.26 + k * 0.17 + (a0 + 1.05) * 0.04;
      for (const e of [-1, 1]) {
        const a = a0 + e * 0.09;
        S.add(G.box(0.036, 0.09, 0.02), '#2c2a2a', { at: [Math.sin(a) * (R + 0.016), y, Math.cos(a) * (R + 0.016)], rot: [0, a, 0] });
      }
    }
  }
  S.add(G.box(0.2, 0.08, 0.02), PAL.gold, { at: [0, 1.31, R + 0.012], mat: 'paint' });
  S.add(G.cyl(R + 0.07, R + 0.015, 0.06, 16, B), '#dccfb2', { at: [0, H, 0] });
  S.add(G.torus(R + 0.045, 0.008, 3, 16), '#2b2f36', { at: [0, H + 0.17, 0], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    S.rod([Math.sin(a) * (R + 0.045), H + 0.06, Math.cos(a) * (R + 0.045)], [Math.sin(a) * (R + 0.045), H + 0.17, Math.cos(a) * (R + 0.045)], 0.005, '#2b2f36', { seg: 3 });
  }
  S.add(G.cyl(0.13, 0.14, 0.17, 10, B), '#dccfb2', { at: [0, H + 0.06, 0] });
  S.add(G.dome(0.15, 10, 5), PAL.copper, { at: [0, H + 0.23, 0], to: PAL.copper2 });
  S.add(G.box(0.03, 0.012, 0.2), '#2f6253', { at: [0, H + 0.335, 0.05], rot: [0.75, 0, 0] });
  const C = S.child([1.0, 0, -0.12]);
  block(C, 1.34, 0.55, 0.5, { wall: '#ecd9a6', band: 'arch', floors: 1, bays: 5, side: 2 });
  C.add(G.box(1.38, 0.025, 0.54, B), '#f6ecd0', { at: [0, 0.55, 0] });
  C.add(G.prism(0.54, 0.34, 1.36), '#40454d', { at: [0, 0.575, 0], rot: [0, Math.PI / 2, 0], to: '#676e79' });
}

// ---------- famous buildings ----------

// Amalienborg: four palaces round the octagonal square, Frederik V on horseback in the middle.
function amalienborg(b, x, z, flags) {
  const S = new Sub(b, mat4([x, LAND, z]));
  S.add(G.cyl(1.07, 1.07, 0.01, 8, B), '#b3ab9c', { rot: [0, Math.PI / 8, 0] });
  S.add(G.cyl(1.0, 1.0, 0.016, 8, B), '#e3dac6', { rot: [0, Math.PI / 8, 0] });
  S.add(G.torus(0.43, 0.014, 3, 24), '#a9a192', { at: [0, 0.016, 0], rot: [Math.PI / 2, 0, 0] });
  S.add(G.torus(0.74, 0.012, 3, 32), '#bbb3a3', { at: [0, 0.016, 0], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    S.add(G.box(0.014, 0.004, 0.5), '#a9a192', { at: [Math.sin(a) * 0.68, 0.019, Math.cos(a) * 0.68], rot: [0, a, 0] });
  }
  // the equestrian statue on its plinth, inside a ring of chains
  S.add(G.cyl(0.19, 0.2, 0.02, 12, B), '#c9c2b3', { at: [0, 0.016, 0] });
  S.add(G.torus(0.185, 0.006, 3, 12), '#2b2f36', { at: [0, 0.075, 0], rot: [Math.PI / 2, 0, 0] });
  S.add(G.box(0.22, 0.2, 0.11, B), '#bdb5a5', { at: [0, 0.03, 0], to: '#e6dfd0' });
  S.add(G.box(0.26, 0.025, 0.14, B), '#e6dfd0', { at: [0, 0.23, 0] });
  const BZ = '#3f7563';
  const BZ2 = '#8fc4b0';
  const H = S.child([0, 0.255, 0], [0, Math.PI / 2, 0], 1.5);
  H.add(G.rbox(0.06, 0.075, 0.17, 0.028), BZ, { at: [0, 0.135, 0], to: BZ2 });
  for (const [dx, dz] of [[-0.02, 0.06], [0.02, 0.065], [-0.02, -0.06], [0.02, -0.055]]) H.rod([dx, 0, dz], [dx, 0.11, dz * 0.95], 0.009, BZ, { seg: 4 });
  H.rod([0, 0.15, 0.07], [0, 0.235, 0.115], 0.022, BZ2, { r2: 0.016, seg: 5 });
  H.add(G.box(0.03, 0.035, 0.07), BZ2, { at: [0, 0.245, 0.14], rot: [0.5, 0, 0] });
  H.rod([0, 0.15, -0.085], [0, 0.07, -0.12], 0.008, BZ, { seg: 4 });
  H.add(G.box(0.045, 0.1, 0.035, B), BZ, { at: [0, 0.165, -0.005], to: BZ2 });
  H.add(G.sphere(0.02, 6, 5), BZ2, { at: [0, 0.285, 0] });
  // the four palaces on the diagonals, each facing the statue
  let k = 0;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const P = S.child([sx * 0.76, 0, sz * 0.76], [0, Math.atan2(-sx, -sz), 0]);
      const W = '#ddd6c6';
      block(P, 0.5, 0.44, 0.3, { wall: W, band: 'sash', ground: 'shop', floors: 3, bays: 5, side: 2, back: true });
      P.add(G.box(0.54, 0.02, 0.34, B), '#f1ebdc', { at: [0, 0.44, 0] });
      P.add(frust(0.52, 0.32, 0.32, 0.1, 0.12), '#2f343c', { at: [0, 0.46, 0], to: '#565d68' });
      // centre bay with its balustrade and sculpture
      P.add(G.box(0.2, 0.47, 0.03, B), '#e9e2d2', { at: [0, 0, 0.155] });
      P.add(G.box(0.07, 0.17, 0.012, B), '#2b323c', { at: [0, 0, 0.172] });
      P.add(G.box(0.22, 0.03, 0.06), '#f1ebdc', { at: [0, 0.48, 0.15] });
      P.add(G.box(0.05, 0.06, 0.03), '#d9c58c', { at: [0, 0.52, 0.15], mat: 'paint' });
      for (const e of [-1, 1]) {
        const Q = P.child([e * 0.36, 0, -0.02]);
        block(Q, 0.22, 0.3, 0.26, { wall: W, band: 'sash', ground: 'shop', floors: 2, bays: 2, side: 2, back: true });
        Q.add(G.box(0.25, 0.02, 0.29, B), '#f1ebdc', { at: [0, 0.3, 0] });
        Q.add(frust(0.24, 0.28, 0.08, 0.1, 0.09), '#2f343c', { at: [0, 0.32, 0], to: '#565d68' });
        P.add(G.box(0.05, 0.12, 0.05, B), '#8c5440', { at: [e * 0.12, 0.5, -0.04] });
      }
      // a sentry box, and the standard over the palace the monarch is in
      P.add(G.box(0.035, 0.07, 0.035, B), '#c5283a', { at: [0.1, 0.016, 0.2] });
      P.add(G.pyramid(0.045, 0.03), '#8f1c2a', { at: [0.1, 0.086, 0.2] });
      if (k === 2 && flags) {
        const wx = x + sx * 0.76;
        const wz = z + sz * 0.76;
        b.add(G.cyl(0.006, 0.008, 0.3, 4, B), '#f4f1ea', { at: [wx, LAND + 0.55, wz] });
        flags.add([wx + 0.008, LAND + 0.84, wz], 0.2, 0.14, { ph: 2 });
      }
      k++;
    }
  }
}

// Borsen, the old stock exchange: a long gabled hall and the spire of four twisted dragon tails.
function borsen(b, x, z, ry) {
  const S = new Sub(b, mat4([x, LAND, z], [0, ry, 0]));
  const L = 2.2;
  const D = 0.5;
  const H = 0.4;
  const STONE = '#e3d6b6';
  block(S, L, H, D, { wall: '#ffffff', solid: '#a8553b', band: 'brick', floors: 2, bays: 12, side: 3, back: true });
  S.add(G.box(L + 0.04, 0.03, D + 0.04, B), STONE, { at: [0, H - 0.01, 0] });
  S.add(G.prism(D + 0.05, 0.3, L + 0.02), '#4a8b77', { at: [0, H + 0.02, 0], rot: [0, Math.PI / 2, 0], to: '#93c8b4' });
  for (const e of [-1, 1]) {
    S.add(G.extrude(dutchGable(D + 0.02, 0.5), 0.05), '#c0714f', { at: [e * (L / 2 + 0.01), H, 0], rot: [0, Math.PI / 2, 0], to: STONE });
    S.add(G.cone(0.02, 0.1, 4, B), STONE, { at: [e * (L / 2 + 0.01), H + 0.5, 0] });
    S.add(G.box(0.03, 0.12, 0.08), '#27303b', { at: [e * (L / 2 + 0.03), H + 0.14, 0], mat: 'paint' });
  }
  // the row of gabled dormers along each eave
  for (let i = 0; i < 7; i++) {
    const xx = -L / 2 + ((i + 0.5) * L) / 7;
    if (i === 3) continue;
    for (const s of [-1, 1]) {
      S.add(G.extrude([[-0.1, 0], [0.1, 0], [0.1, 0.07], [0.05, 0.11], [0, 0.22], [-0.05, 0.11], [-0.1, 0.07]], 0.03), '#c57a58', { at: [xx, H, s * (D / 2 + 0.005)], to: STONE });
      S.add(G.prism(0.17, 0.12, 0.2), '#4a8b77', { at: [xx, H + 0.02, s * (D / 2 - 0.1)], to: '#93c8b4' });
      S.add(G.box(0.05, 0.07, 0.012), '#27303b', { at: [xx, H + 0.065, s * (D / 2 + 0.022)], mat: 'paint' });
    }
  }
  // the tower and its lantern
  const T = S.child([0, H, 0]);
  T.add(G.box(0.3, 0.5, 0.3, B), '#a8553b', { to: '#c97d5b' });
  for (const yy of [0.2, 0.36]) T.add(G.box(0.315, 0.025, 0.315), STONE, { at: [0, yy, 0] });
  T.add(G.box(0.36, 0.035, 0.36, B), STONE, { at: [0, 0.5, 0] });
  T.add(frust(0.34, 0.34, 0.2, 0.2, 0.08), '#52665f', { at: [0, 0.535, 0], to: '#8ba39a' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) T.add(G.box(0.025, 0.14, 0.025, B), '#52665f', { at: [sx * 0.08, 0.615, sz * 0.08] });
  T.add(frust(0.24, 0.24, 0.2, 0.2, 0.03), '#52665f', { at: [0, 0.755, 0] });
  // four dragons, heads at the corners, tails twisting together to the point
  const y0 = 0.78;
  const SH = 1.25;
  for (let k = 0; k < 4; k++) {
    const pts = [];
    const N = 30;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const a = k * (Math.PI / 2) + Math.PI / 4 + u * 3.25 * TAU;
      const r = 0.085 * Math.pow(1 - u, 1.15) + 0.006;
      pts.push([Math.sin(a) * r, y0 + u * SH, Math.cos(a) * r]);
    }
    T.add(sweep(pts, [0.052, 0.046, 0.038, 0.03, 0.022, 0.012], 5, 1), '#43574f', { to: '#8faaa0' });
    const a = k * (Math.PI / 2) + Math.PI / 4;
    T.add(G.cone(0.04, 0.16, 5), '#43574f', { at: [Math.sin(a) * 0.15, y0 + 0.02, Math.cos(a) * 0.15], rot: [Math.cos(a) * 1.75, 0, -Math.sin(a) * 1.75] });
  }
  // three crowns and a gilded point
  const yt = y0 + SH;
  [0.045, 0.036, 0.027].forEach((r, i) => T.add(G.torus(r, 0.012, 4, 8), PAL.gold, { at: [0, yt + 0.02 + i * 0.06, 0], rot: [Math.PI / 2, 0, 0], mat: 'paint' }));
  T.rod([0, yt - 0.05, 0], [0, yt + 0.32, 0], 0.008, PAL.gold, { r2: 0.003, mat: 'paint', seg: 4 });
  T.add(G.sphere(0.02, 6, 5), PAL.gold, { at: [0, yt + 0.2, 0], mat: 'paint' });
}

// The Black Diamond: two blocks of black granite leaning out over the quay, a
// cleft of glass between them. `z` is the quay edge.
function blackDiamond(b, x, z) {
  const S = new Sub(b, mat4([x, LAND, z]));
  const D = 0.8;
  const H = 0.95;
  const prof = [[0.16, 0], [-0.16, H], [0.16 + D, H + 0.04], [0.16 + D, 0]];
  for (const e of [-1, 1]) {
    S.add(G.extrude(prof, 0.9), '#101317', { at: [e * 0.62, 0.05, 0], rot: [0, Math.PI / 2, 0], to: '#2a3038', mat: 'glass' });
    // the glazed ground floor that makes the granite float
    S.add(G.box(0.86, 0.05, D - 0.06, B), '#6f93ab', { at: [e * 0.62, 0, -0.14 - D / 2], mat: 'paint' });
    // thin window bands across the leaning face
    for (let k = 1; k <= 4; k++) {
      const y = 0.05 + k * 0.185;
      S.add(G.box(0.9, 0.012, 0.006), '#566a7a', { at: [e * 0.62, y, -0.16 + 0.32 * ((y - 0.05) / H) + 0.004], mat: 'paint' });
    }
  }
  // the atrium: glass from quay to roof, wavy white balconies inside
  S.add(G.box(0.36, H - 0.02, D - 0.2, B), '#2f7397', { at: [0, 0.04, -0.2 - (D - 0.2) / 2], to: '#c4e6f2', mat: 'paint' });
  for (let k = 0; k < 4; k++) S.add(G.box(0.34, 0.03, 0.02), '#f6f6f2', { at: [(k % 2 ? 0.02 : -0.02), 0.2 + k * 0.2, -0.19], rot: [0, 0, k % 2 ? 0.05 : -0.05] });
  S.add(G.box(0.012, H - 0.02, 0.012, B), '#dfeaf0', { at: [0, 0.04, -0.195] });
  // the quay under the overhang: timber deck, deck chairs
  S.add(G.box(2.2, 0.012, 0.16, B), '#b79a6e', { at: [0, 0, -0.02] });
  // the old brick library behind, joined by glazed bridges
  const O = S.child([0, 0, -1.5]);
  block(O, 2.0, 0.5, 0.45, { wall: '#ffffff', solid: '#a8553b', band: 'brick', floors: 2, bays: 10, side: 2 });
  O.add(frust(2.04, 0.49, 1.7, 0.1, 0.2), '#4a8b77', { at: [0, 0.5, 0], to: '#93c8b4' });
  for (const e of [-1, 1]) S.add(G.box(0.12, 0.1, 0.5), '#7fa3bf', { at: [e * 0.5, 0.42, -1.1], mat: 'paint' });
}

// The Opera House on its island: limestone, a glazed foyer round the maple
// shell of the auditorium, and the huge roof floating out over the water.
function opera(b, x, z) {
  const S = new Sub(b, mat4([x, WATER_Y, z]));
  S.add(G.box(2.9, 0.2, 1.25, B), '#7d7a72', { at: [0, -0.02, -0.05], to: '#bcb7aa' });
  S.add(G.box(2.96, 0.03, 1.31, B), '#cfcabd', { at: [0, 0.165, -0.05] });
  for (let i = -5; i <= 5; i++) S.add(G.box(0.01, 0.004, 1.25, B), '#a9a497', { at: [i * 0.26, 0.195, -0.05] });
  const Y = 0.195;
  const ST = '#c9b98d';
  const ST2 = '#efe3c2';
  // rehearsal wings and the main house
  S.add(G.box(2.5, 0.36, 0.5, B), '#bfb086', { at: [0, Y, -0.38], to: '#e4d8b6' });
  S.add(G.box(1.9, 0.62, 0.74, B), ST, { at: [0, Y, -0.24], to: ST2 });
  for (const y of [0.12, 0.24, 0.36, 0.48]) S.add(G.box(1.91, 0.007, 0.75), '#b09f74', { at: [0, Y + y, -0.24] });
  for (const e of [-1, 1]) S.face('glass', 0.3, 0.3, 2, '#ffffff', { at: [e * 1.1, Y + 0.17, -0.128] });
  // the foyer: steel and glass round the warm maple shell of the auditorium
  S.add(G.sphere(0.4, 14, 8), '#b0561a', { at: [0, Y + 0.3, 0.2], scale: [1.36, 0.74, 0.72], to: '#ffae42', mat: 'paint' });
  for (let i = 0; i <= 14; i++) {
    const a = -Math.PI / 2 + (i / 14) * Math.PI;
    S.rod([Math.sin(a) * 0.7, Y, 0.13 + Math.cos(a) * 0.43], [Math.sin(a) * 0.7, Y + 0.62, 0.13 + Math.cos(a) * 0.43], 0.008, '#3f4952', { seg: 3 });
  }
  for (const y of [0.02, 0.21, 0.41, 0.6]) {
    S.add(G.torus(1, 0.022, 3, 14, Math.PI), '#3f4952', { at: [0, Y + y, 0.13], rot: [Math.PI / 2, 0, 0], scale: [0.7, 0.43, 1] });
  }
  // the roof: a thin blade with a dark soffit, flying out beyond the foyer and far out at the sides
  S.add(G.box(2.74, 0.035, 1.44), '#4f555c', { at: [0, Y + 0.645, -0.03] });
  S.add(G.box(2.86, 0.03, 1.52), '#9aa2a8', { at: [0, Y + 0.678, -0.03], to: '#c3c9cd', mat: 'paint' });
  for (let i = -6; i <= 6; i++) S.add(G.box(0.008, 0.004, 1.5, B), '#8a9298', { at: [i * 0.22, Y + 0.693, -0.03] });
  // fly tower, clad in metal
  S.add(G.box(1.2, 0.34, 0.52, B), '#8f8672', { at: [0, Y + 0.69, -0.32], to: '#c4bca6' });
  for (const y of [0.09, 0.18, 0.27]) S.add(G.box(1.21, 0.008, 0.53), '#746c5a', { at: [0, Y + 0.69 + y, -0.32] });
  S.add(G.box(1.24, 0.02, 0.56, B), '#d5cfbf', { at: [0, Y + 1.03, -0.32] });
}

// ---------- Tivoli Gardens ----------

const LIGHT = '#ffb62e';

// The Nimb: a white Moorish palace of onion domes and minarets, outlined in lights.
function nimb(b, x, z) {
  const S = new Sub(b, mat4([x, LAND, z]));
  const W = '#f6f0e2';
  block(S, 2.2, 0.52, 0.55, { wall: W, band: 'moor', bays: 10, side: 2 });
  S.add(G.box(2.26, 0.03, 0.6, B), '#ffffff', { at: [0, 0.52, 0] });
  for (let i = 0; i < 28; i++) S.add(G.box(0.045, 0.05, 0.03, B), '#ffffff', { at: [-1.08 + i * 0.08, 0.55, 0.28] });
  S.add(G.box(2.2, 0.02, 0.02), LIGHT, { at: [0, 0.535, 0.31], mat: 'glow' });
  for (let i = 0; i < 23; i++) S.add(G.box(0.035, 0.035, 0.03), '#ffe08a', { at: [-1.1 + i * 0.1, 0.625, 0.3], mat: 'glow' });
  S.add(G.box(2.5, 0.3, 0.14, B), '#2f6a36', { at: [0, 0, -0.4], to: '#4f8f43' });
  // flower beds and a red carpet before the door
  S.add(G.box(0.3, 0.006, 0.42, B), '#b8473b', { at: [0, 0.012, 0.6] });
  for (const e of [-1, 1]) {
    S.add(G.box(0.62, 0.03, 0.14, B), '#4f8f43', { at: [e * 0.62, 0.012, 0.52] });
    for (let i = 0; i < 7; i++) S.add(G.ico(0.03, 0), i % 2 ? '#d6453f' : '#f6d94a', { at: [e * (0.36 + i * 0.085), 0.06, 0.52], mat: 'flat' });
  }
  S.add(G.box(2.2, 0.014, 0.014), LIGHT, { at: [0, 0.02, 0.29], mat: 'glow' });
  for (const e of [-1, 1]) {
    const P = S.child([e * 0.98, 0, 0.03]);
    block(P, 0.36, 0.68, 0.62, { wall: W, band: 'moor', bays: 2, side: 2 });
    P.add(G.box(0.4, 0.03, 0.66, B), '#ffffff', { at: [0, 0.68, 0] });
    P.add(G.cyl(0.1, 0.11, 0.06, 10, B), W, { at: [0, 0.71, 0] });
    P.add(onionGeo(0.13), '#d9cfb8', { at: [0, 0.77, 0], to: '#fffdf4' });
    P.rod([0, 1.02, 0], [0, 1.15, 0], 0.006, PAL.gold, { mat: 'paint', seg: 4 });
    P.add(G.torus(0.108, 0.009, 3, 10), LIGHT, { at: [0, 0.775, 0], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
    for (const s of [-1, 1]) P.add(G.box(0.014, 0.66, 0.014, B), LIGHT, { at: [s * 0.185, 0.02, 0.315], mat: 'glow' });
    P.add(G.box(0.36, 0.014, 0.014), LIGHT, { at: [0, 0.695, 0.335], mat: 'glow' });
  }
  // the centre: keyhole portal, great dome, two minarets
  const C = S.child([0, 0, 0.06]);
  C.add(G.box(0.66, 0.86, 0.62, B), shade(W, 0.86), { to: W });
  C.add(G.extrude(portalPts(0.66, 0.86, 0.34, 0.62), 0.06), '#ffffff', { at: [0, 0, 0.32] });
  C.add(G.box(0.34, 0.62, 0.02, B), '#1f4654', { at: [0, 0, 0.315], to: '#5aa0b0', mat: 'paint' });
  C.add(G.box(0.72, 0.035, 0.68, B), '#ffffff', { at: [0, 0.86, 0] });
  for (let i = 0; i < 9; i++) C.add(G.box(0.045, 0.05, 0.03, B), '#ffffff', { at: [-0.32 + i * 0.08, 0.895, 0.32] });
  C.add(G.cyl(0.2, 0.22, 0.1, 12, B), W, { at: [0, 0.895, 0] });
  C.add(onionGeo(0.26, 12), '#d9cfb8', { at: [0, 0.99, 0], to: '#fffdf4' });
  for (let i = 0; i < 8; i++) C.add(G.torus(0.262, 0.009, 3, 6, 1.9), LIGHT, { at: [0, 1.1, 0], rot: [0, (i / 8) * TAU, 0.0], scale: [1, 1.55, 1], mat: 'glow' });
  C.rod([0, 1.5, 0], [0, 1.74, 0], 0.008, PAL.gold, { mat: 'paint', seg: 4 });
  C.add(G.sphere(0.03, 6, 5), PAL.gold, { at: [0, 1.6, 0], mat: 'paint' });
  C.add(G.torus(0.215, 0.011, 3, 12), LIGHT, { at: [0, 0.995, 0], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  C.add(G.torus(0.268, 0.01, 3, 14), LIGHT, { at: [0, 1.1, 0], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    C.add(G.box(0.026, 0.026, 0.02), LIGHT, { at: [Math.cos(a) * 0.215, 0.45 + Math.sin(a) * 0.215, 0.36], mat: 'glow' });
  }
  for (const e of [-1, 1]) {
    C.add(G.box(0.014, 0.86, 0.014, B), LIGHT, { at: [e * 0.335, 0, 0.36], mat: 'glow' });
    const M = C.child([e * 0.46, 0, 0.3]);
    M.add(G.cyl(0.032, 0.042, 1.2, 6, B), shade(W, 0.9), { to: '#ffffff' });
    for (const yy of [0.72, 1.02]) {
      M.add(G.cyl(0.062, 0.05, 0.03, 8, B), '#ffffff', { at: [0, yy, 0] });
      M.add(G.torus(0.064, 0.008, 3, 8), LIGHT, { at: [0, yy + 0.035, 0], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
    }
    M.add(onionGeo(0.055, 8), '#e6dfcd', { at: [0, 1.2, 0], to: '#ffffff' });
    M.rod([0, 1.3, 0], [0, 1.4, 0], 0.005, PAL.gold, { mat: 'paint', seg: 4 });
  }
}

// The main entrance: an archway between rusticated piers under a copper dome.
function tivoliGate(b, x, z, flags) {
  const S = new Sub(b, mat4([x, LAND, z], [0, 0, 0], 1.15));
  const W = '#ebe0c8';
  S.add(G.extrude(portalPts(0.92, 0.8, 0.5, 0.6), 0.28), shade(W, 0.88), { to: W });
  for (const e of [-1, 1]) for (let k = 1; k < 5; k++) S.add(G.box(0.2, 0.008, 0.29), '#c9bd9d', { at: [e * 0.355, k * 0.115, 0] });
  S.add(G.box(1.0, 0.04, 0.34, B), '#f8f1de', { at: [0, 0.8, 0] });
  S.face('sign', 0.52, 0.12, 4, '#ffffff', { at: [0, 0.7, 0.143] });
  S.add(G.cyl(0.25, 0.28, 0.08, 12, B), W, { at: [0, 0.84, 0] });
  S.add(G.dome(0.26, 12, 6), '#4a8b77', { at: [0, 0.92, 0], scale: [1, 0.85, 1], to: PAL.copper2 });
  S.add(G.cyl(0.05, 0.06, 0.1, 8, B), W, { at: [0, 1.13, 0] });
  S.add(G.cone(0.075, 0.1, 8, B), '#4a8b77', { at: [0, 1.23, 0] });
  S.rod([0, 1.3, 0], [0, 1.72, 0], 0.007, '#f4f1ea', { seg: 4 });
  if (flags) flags.add([x + 0.01, LAND + 1.71 * 1.15, z], 0.22, 0.16, { ph: 1 });
  for (const e of [-1, 1]) {
    const P = S.child([e * 0.62, 0, -0.01]);
    block(P, 0.32, 0.5, 0.26, { wall: W, band: 'arch', bays: 2, side: 1 });
    P.add(G.box(0.36, 0.03, 0.3, B), '#f8f1de', { at: [0, 0.5, 0] });
    P.add(frust(0.34, 0.28, 0.12, 0.1, 0.14), '#4a8b77', { at: [0, 0.53, 0], to: PAL.copper2 });
    P.add(G.sphere(0.022, 6, 4), PAL.gold, { at: [0, 0.69, 0], mat: 'paint' });
    P.add(G.box(0.32, 0.014, 0.014), LIGHT, { at: [0, 0.515, 0.155], mat: 'glow' });
  }
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    S.add(G.box(0.028, 0.028, 0.02), LIGHT, { at: [Math.cos(a) * 0.29, 0.35 + Math.sin(a) * 0.29, 0.15], mat: 'glow' });
  }
  S.add(G.box(0.96, 0.016, 0.016), LIGHT, { at: [0, 0.82, 0.175], mat: 'glow' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    S.add(G.box(0.026, 0.026, 0.026), LIGHT, { at: [Math.sin(a) * 0.262, 0.94, Math.cos(a) * 0.262], mat: 'glow' });
  }
  // steps down to the pavement
  for (let k = 0; k < 3; k++) S.add(G.box(0.62, 0.08, 0.075, B), '#cfc7b6', { at: [0, -0.24 + k * 0.08, 0.545 - k * 0.075] });
}

// The Japanese Pagoda: four tiers of upturned roofs, every eave strung with lights.
function pagoda(b, x, z) {
  const S = new Sub(b, mat4([x, LAND, z], [0, 0, 0], 1.3));
  S.add(G.box(0.72, 0.03, 0.72, B), '#7a5a40', { at: [0, 0.02, 0] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.add(G.box(0.04, 0.06, 0.04, B), '#4a3a2e', { at: [sx * 0.3, -0.03, sz * 0.3] });
  let y = 0.05;
  for (let i = 0; i < 4; i++) {
    const w = 0.5 - i * 0.09;
    S.add(G.box(w, 0.17, w, B), '#a3261f', { at: [0, y, 0], to: '#dc4632' });
    S.add(G.box(w + 0.008, 0.075, w + 0.008), '#ffd15e', { at: [0, y + 0.095, 0], mat: 'glow' });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.add(G.box(0.035, 0.17, 0.035, B), '#7a1f1a', { at: [(sx * w) / 2, y, (sz * w) / 2] });
    for (const s of [-1, 1]) {
      S.add(G.box(0.03, 0.08, 0.02), '#7a1f1a', { at: [0, y + 0.095, s * (w / 2 + 0.006)] });
      S.add(G.box(0.02, 0.08, 0.03), '#7a1f1a', { at: [s * (w / 2 + 0.006), y + 0.095, 0] });
    }
    y += 0.17;
    const e = w / 2 + 0.14;
    S.add(G.lathe([[e * Math.SQRT2, 0], [e * 0.86, 0.03], [e * 0.6, 0.1]], 4), '#26332e', { at: [0, y, 0], rot: [0, Math.PI / 4, 0], to: '#5a7065', mat: 'flat' });
    for (const s of [-1, 1]) {
      S.add(G.box(e * 2, 0.014, 0.014), LIGHT, { at: [0, y - 0.002, s * e], mat: 'glow' });
      S.add(G.box(0.014, 0.014, e * 2), LIGHT, { at: [s * e, y - 0.002, 0], mat: 'glow' });
      for (const t of [-1, 1]) S.add(G.cone(0.016, 0.07, 4), PAL.gold, { at: [s * (e + 0.015), y + 0.025, t * (e + 0.015)], rot: [t * 0.6, 0, -s * 0.6], mat: 'paint' });
    }
    y += 0.1;
  }
  S.add(G.pyramid(0.2, 0.08), '#26332e', { at: [0, y - 0.01, 0] });
  S.rod([0, y, 0], [0, y + 0.3, 0], 0.008, PAL.gold, { mat: 'paint', seg: 4 });
  for (let k = 0; k < 3; k++) S.add(G.sphere(0.026 - k * 0.006, 6, 4), PAL.gold, { at: [0, y + 0.09 + k * 0.07, 0], mat: 'paint' });
}

// The Star Flyer: the mast and its gilded star. Returns the turning carriage of swings.
function starFlyer(b, x, z) {
  const S = new Sub(b, mat4([x, LAND, z]));
  const top = 2.8;
  S.add(G.cyl(0.25, 0.28, 0.05, 10, B), '#c9c1b0');
  S.add(G.cyl(0.2, 0.2, 0.16, 10, B), '#b82a35', { at: [0, 0.05, 0], to: '#e2574f' });
  S.add(G.cone(0.27, 0.1, 10, B), '#f4efe2', { at: [0, 0.21, 0] });
  S.add(G.cyl(0.04, 0.062, top - 0.25, 8, B), '#e4dfd3', { at: [0, 0.25, 0], to: '#ffffff' });
  for (let i = 0; i < 9; i++) {
    const r = 0.064 - i * 0.0024;
    S.add(G.cyl(r, r, 0.045, 8, B), i % 2 ? '#c5283a' : PAL.gold, { at: [0, 0.5 + i * 0.25, 0], mat: 'paint' });
  }
  S.add(G.sphere(0.085, 10, 8), PAL.gold, { at: [0, top + 0.08, 0], mat: 'paint' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    S.add(G.cone(0.024, 0.17, 4), PAL.gold, { at: [Math.cos(a) * 0.16, top + 0.08 + Math.sin(a) * 0.16, 0], rot: [0, 0, a - Math.PI / 2], mat: 'paint' });
  }
  const rb = new Bake();
  rb.add(G.cyl(0.085, 0.085, 0.2, 8), '#b82a35', {});
  rb.add(G.cone(0.5, 0.11, 12, B), '#c5283a', { at: [0, 0.02, 0], to: '#f0bd3e' });
  rb.add(G.torus(0.5, 0.02, 4, 16), '#f0bd3e', { at: [0, 0.02, 0], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const q = [ca * 0.8, -0.4, sa * 0.8];
    rb.add(rodGeo([ca * 0.47, 0.01, sa * 0.47], q, 0.005, 0.005, 3), '#3a4048', {});
    rb.add(G.box(0.055, 0.035, 0.055), ['#c5283a', '#2f6fb0', '#f0bd3e'][i % 3], { at: q, rot: [0, -a, 0] });
    rb.add(G.ico(0.024, 0), i % 2 ? '#f2d2b0' : '#d9a888', { at: [q[0], q[1] + 0.05, q[2]] });
    rb.add(G.box(0.032, 0.032, 0.032), '#fff7d6', { at: [ca * 0.5, -0.025, sa * 0.5] });
  }
  const group = rb.build({ receiveShadow: false });
  group.position.set(x, LAND + top - 0.45, z);
  group.name = 'copenhagen-star-flyer';
  return group;
}

// Rutschebanen, the wooden roller coaster winding round its mountain.
// Returns the train and a function that moves it along the track.
function coaster(b, x, z) {
  const S = new Sub(b, mat4([x, LAND, z]));
  const peak = (px, pz, r, h, turn) => {
    S.add(G.cone(r, h, 7, B), '#6a655f', { at: [px, 0, pz], rot: [0, turn, 0], to: '#b3ac9f', mat: 'flat' });
    S.add(G.cone(r * 0.33, h * 0.32, 7, B), '#f6f6f2', { at: [px, h * 0.69, pz], rot: [0, turn, 0], mat: 'flat' });
  };
  peak(0, -0.08, 0.62, 1.3, 0.3);
  peak(-0.58, 0.02, 0.48, 0.9, 1.1);
  peak(0.55, -0.1, 0.5, 1.02, 2.0);
  peak(0.12, 0.28, 0.4, 0.62, 0.7);
  for (const [px, pz, s] of [[-0.9, 0.3, 1], [-0.3, 0.45, 0.8], [0.5, 0.36, 0.9], [0.95, 0.1, 1], [-1.0, -0.2, 0.9]]) {
    S.add(G.cone(0.09 * s, 0.3 * s, 6, B), '#2f6a3c', { at: [px, 0, pz], to: '#5c9a4c', mat: 'flat' });
  }
  const N = 32;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    pts.push(new THREE.Vector3(Math.cos(a) * 1.28, 0.4 + 0.2 * Math.sin(a * 2 + 0.6) + 0.12 * Math.sin(a * 3), Math.sin(a) * 0.7));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  S.add(new THREE.TubeGeometry(curve, 80, 0.03, 4, true), '#c8402f');
  for (let i = 0; i < N; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % N];
    S.rod([p.x, 0, p.z], [p.x, p.y, p.z], 0.011, '#e9e2cf', { seg: 4 });
    S.rod([p.x, 0, p.z], [q.x, q.y, q.z], 0.007, '#d6ceb9', { seg: 3 });
  }
  const tb = new Bake();
  for (let k = 0; k < 3; k++) {
    tb.add(G.box(0.13, 0.06, 0.09), k === 0 ? '#c5283a' : '#2f6fb0', { at: [k * 0.15 - 0.15, 0.055, 0] });
    tb.add(G.ico(0.024, 0), '#f2d2b0', { at: [k * 0.15 - 0.15, 0.11, 0.015] });
    tb.add(G.ico(0.024, 0), '#d9a888', { at: [k * 0.15 - 0.12, 0.11, -0.02] });
  }
  const train = tb.build({ receiveShadow: false });
  train.name = 'copenhagen-coaster-train';
  const P = new THREE.Vector3();
  const Q = new THREE.Vector3();
  const move = (t) => {
    // slow on the climbs, quick on the drops
    const u = (((t * 0.045 + Math.sin(t * 0.5) * 0.012) % 1) + 1) % 1;
    curve.getPointAt(u, P);
    curve.getPointAt((u + 0.012) % 1, Q);
    train.position.set(x + P.x, LAND + P.y, z + P.z);
    train.rotation.set(0, Math.atan2(-(Q.z - P.z), Q.x - P.x), 0);
    train.rotation.z = Math.atan2(Q.y - P.y, Math.hypot(Q.x - P.x, Q.z - P.z));
  };
  move(0);
  return { train, move };
}

// Ballongyngen: the little wheel whose gondolas hang under balloons. Returns the turning wheel.
function ferrisWheel(b, x, z) {
  const S = new Sub(b, mat4([x, LAND, z]));
  const HUB = 0.72;
  const R = 0.5;
  for (const s of [-1, 1]) {
    S.rod([-0.3, 0, s * 0.12], [0, HUB, s * 0.08], 0.016, '#f4efe2', { seg: 4 });
    S.rod([0.3, 0, s * 0.12], [0, HUB, s * 0.08], 0.016, '#f4efe2', { seg: 4 });
  }
  S.rod([0, HUB, -0.1], [0, HUB, 0.1], 0.035, '#c5283a', { seg: 6 });
  S.add(G.box(0.8, 0.03, 0.4, B), '#b79a6e');
  const wb = new Bake();
  const cols = ['#d6453f', '#f6c63a', '#3f8fd0', '#58a84f'];
  for (const s of [-1, 1]) wb.add(G.torus(R, 0.014, 4, 20), '#f4efe2', { at: [0, 0, s * 0.05] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    wb.add(rodGeo([0, 0, 0], [Math.cos(a) * R, Math.sin(a) * R, 0], 0.008, 0.008, 3), '#e9e2cf', {});
    wb.add(G.sphere(0.08, 7, 5), cols[i % 4], { at: [Math.cos(a) * R, Math.sin(a) * R, 0], to: '#fff4d6' });
  }
  const wheel = wb.build({ receiveShadow: false });
  wheel.position.set(x, LAND + HUB, z);
  wheel.name = 'copenhagen-balloon-wheel';
  return wheel;
}

function tivoli(b, flags) {
  const Y = LAND;
  // gravel walks, lawns and flower beds
  b.add(G.box(6.5, 0.012, 4.35, B), '#d3c5a4', { at: [-1.35, Y, -2.95] });
  const lawn = (x0, x1, z0, z1) => {
    b.add(G.box(x1 - x0, 0.014, z1 - z0, B), '#5f9a48', { at: [(x0 + x1) / 2, Y + 0.012, (z0 + z1) / 2], to: '#84b85e' });
  };
  lawn(-1.15, 0.25, -2.05, -0.95);
  lawn(-4.5, -3.8, -3.1, -0.95);
  lawn(0.3, 1.85, -2.2, -1.6);
  lawn(-1.2, 1.85, -4.95, -3.45);
  const rng = mulberry(1843);
  const bloom = ['#d6453f', '#f6d94a', '#f3b8c8', '#ffffff', '#e8772e'];
  for (let i = 0; i < 46; i++) {
    const on = i % 2 ? [-1.1 + rng() * 1.3, -1.02 - rng() * 0.12] : [0.35 + rng() * 1.45, -1.66 - rng() * 0.1];
    b.add(G.ico(0.03, 0), bloom[i % bloom.length], { at: [on[0], Y + 0.04, on[1]], mat: 'flat' });
  }
  // the garden wall along the street, a clipped hedge on top and lamps on the piers
  for (const [x0, x1] of [[-4.6, 0.12]]) {
    b.add(G.box(x1 - x0, 0.1, 0.1, B), '#3f7a3a', { at: [(x0 + x1) / 2, Y, ZF - 0.07], to: '#63a24f' });
    for (let px = x0 + 0.05; px < x1; px += 1.0) {
      b.add(G.box(0.09, 0.2, 0.12, B), '#d9d1c0', { at: [px, Y, ZF - 0.07] });
      b.add(G.sphere(0.04, 6, 5), '#fff3c4', { at: [px, Y + 0.25, ZF - 0.07], mat: 'glow' });
    }
  }
  nimb(b, -2.5, -1.75);
  tivoliGate(b, 1.07, -1.22, flags);
  // the lake, with the pagoda on its shore
  const lx = 0.05;
  const lz = -2.78;
  b.add(G.cyl(1, 1, 0.014, 24, B), '#bdb39c', { at: [lx, Y + 0.012, lz], scale: [1.08, 1, 0.52] });
  b.add(G.cyl(1, 1, 0.016, 24, B), '#3f88b2', { at: [lx, Y + 0.016, lz], scale: [1.0, 1, 0.45], mat: 'paint' });
  for (let i = 0; i < 9; i++) {
    const a = rng() * TAU;
    const r = 0.25 + rng() * 0.6;
    b.add(G.cyl(0.035, 0.035, 0.004, 6, B), '#4f8f43', { at: [lx + Math.cos(a) * r, Y + 0.034, lz + Math.sin(a) * r * 0.42] });
  }
  // a little dragon boat
  b.add(G.box(0.22, 0.04, 0.07, B), '#c5283a', { at: [lx - 0.35, Y + 0.03, lz + 0.1] });
  b.add(G.cone(0.03, 0.09, 5), '#f0bd3e', { at: [lx - 0.22, Y + 0.09, lz + 0.1], rot: [0, 0, -0.9] });
  pagoda(b, 1.02, -2.95);
  const flyer = starFlyer(b, 1.5, -4.15);
  const ride = coaster(b, -2.7, -4.05);
  // festoons over the walks
  const posts = [[0.35, -1.45], [-0.6, -2.25], [-1.25, -1.2], [-1.25, -2.3], [-3.7, -2.4], [-3.7, -3.2], [0.35, -3.35]];
  for (const [px, pz] of posts) pole(b, px, pz, 0.5);
  const link = (i, j, n) => festoon(b, [posts[i][0], Y + 0.5, posts[i][1]], [posts[j][0], Y + 0.5, posts[j][1]], n);
  link(0, 1, 9);
  link(1, 3, 7);
  link(2, 3, 9);
  link(3, 4, 15);
  link(4, 5, 7);
  link(1, 6, 9);
  // trees
  const trees = [[-4.2, -1.3], [-4.15, -2.2], [-4.3, -3.4], [-0.75, -1.5], [-0.95, -3.55], [0.45, -3.75], [-1.3, -4.7], [0.7, -4.75], [1.8, -3.6], [-4.3, -4.8], [1.8, -4.9], [-1.2, -2.85], [-3.6, -2.6], [-1.5, -2.5]];
  trees.forEach(([tx, tz], i) => tree(b, tx, tz, 0.62 + (i % 3) * 0.08, i + 3));
  for (let i = 0; i < 30; i++) {
    const fx = -3.9 + rng() * 5.6;
    const fz = -1.0 - rng() * 2.3;
    if (Math.abs(fx + 2.5) < 1.3 && Math.abs(fz + 1.75) < 0.5) continue; // inside the Nimb
    if (Math.hypot((fx - lx) / 1.1, (fz - lz) / 0.55) < 1 || (fx > 0.2 && fz > -1.5)) continue; // in the lake, under the gate
    folk(b, fx, fz, i);
  }
  const wheel = ferrisWheel(b, -0.55, -4.15);
  return { flyer, ride, wheel };
}

// ---------- land, quays and harbour furniture ----------

function land(b) {
  const hq = LAND - 0.05;
  const cy = 0.05 + hq / 2;
  const slab = (x0, x1, z0, z1, c = PAL.paving) => b.add(G.box(x1 - x0, hq, z1 - z0), c, { at: [(x0 + x1) / 2, cy, (z0 + z1) / 2] });
  // a quay wall facing +z along x0..x1, or facing east / west along z0..z1
  const faceZ = (x0, x1, z, wet = true) => {
    b.add(G.box(x1 - x0, hq, 0.04), PAL.stoneDark, { at: [(x0 + x1) / 2, cy, z + 0.012], to: '#bdb5a6' });
    for (const yy of [0.22, 0.31]) b.add(G.box(x1 - x0, 0.01, 0.012), '#8a8479', { at: [(x0 + x1) / 2, yy, z + 0.034] });
    if (wet) b.add(G.box(x1 - x0, 0.05, 0.012), '#4f5a49', { at: [(x0 + x1) / 2, WATER_Y + 0.025, z + 0.035] });
  };
  const faceX = (x, z0, z1, dir) => {
    b.add(G.box(0.04, hq, z1 - z0), PAL.stoneDark, { at: [x + dir * 0.012, cy, (z0 + z1) / 2], to: '#bdb5a6' });
    b.add(G.box(0.012, 0.05, z1 - z0), '#4f5a49', { at: [x + dir * 0.035, WATER_Y + 0.025, (z0 + z1) / 2] });
    b.add(G.box(0.2, 0.045, z1 - z0, B), PAL.granite, { at: [x - dir * 0.07, LAND, (z0 + z1) / 2] });
  };
  const piles = (x0, x1, z) => {
    for (let x = x0; x < x1; x += 0.62) b.add(G.cyl(0.026, 0.03, LAND - 0.03, 6, B), '#4a3a2e', { at: [x, 0.05, z], to: '#8d745a' });
  };

  // the west bank (City Hall, Tivoli) and the city across the harbour
  slab(-46, WX, WALL_Z - 0.2, ZF);
  slab(WX - 0.02, QX1, WALL_Z - 0.2, QZ);
  faceZ(-46, WX, ZF, false);
  b.add(G.box(WX + 46, 0.035, 0.14, B), PAL.granite, { at: [(WX - 46) / 2, LAND, ZF - 0.07] });
  faceX(WX, QZ, ZF, 1);
  faceZ(WX, QX1, QZ);
  coping(b, WX, QX1 + 0.06, QZ - 0.06, LAND, 0.1, 0.045);
  faceX(QX1, WALL_Z, QZ, 1);
  piles(WX + 0.35, QX1 - 0.1, QZ + 0.05);
  // darker setts along the quayside
  b.add(G.box(QX1 - WX - 0.3, 0.01, 0.42, B), '#b9b0a1', { at: [(WX + QX1) / 2, LAND, QZ - 0.36] });
  for (const x of [5.25, 8.0, 12.1]) {
    b.add(rodGeo([x - 0.04, 0.1, QZ + 0.06], [x - 0.04, LAND + 0.1, QZ + 0.06], 0.007), PAL.iron);
    b.add(rodGeo([x + 0.04, 0.1, QZ + 0.06], [x + 0.04, LAND + 0.1, QZ + 0.06], 0.007), PAL.iron);
    for (let k = 0; k < 4; k++) b.add(G.box(0.08, 0.01, 0.01), PAL.iron, { at: [x, 0.17 + k * 0.07, QZ + 0.06] });
  }
  // mooring bollards and lanterns along Nyhavn
  for (const x of [9.3, 10.7, 12.0, 13.4, 14.7]) PROPS.bollard(b, x, QZ - 0.12, { y: LAND + 0.045, color: '#2b3036' });
  for (const x of [9.05, 10.3, 11.6, 12.9, 14.2, 15.3, 17.5]) {
    b.add(G.cyl(0.012, 0.02, 0.5, 5, B), '#27382f', { at: [x, LAND, QZ - 0.26], mat: 'paint' });
    b.add(G.cyl(0.036, 0.024, 0.075, 6, B), '#fff3cf', { at: [x, LAND + 0.5, QZ - 0.26], mat: 'glow' });
    b.add(G.cone(0.05, 0.045, 6, B), '#27382f', { at: [x, LAND + 0.575, QZ - 0.26], mat: 'paint' });
  }

  // the near kerb of the harbour: heavy granite coping, bollards, life rings
  coping(b, WX - 0.1, 60, ZW + 0.09, PAVE_H, 0.1, 0.09);
  for (let x = WX + 0.6; x < 30; x += 2) PROPS.bollard(b, x, ZW + 0.09, { y: PAVE_H + 0.09, color: '#2b3036' });
  for (const x of [4.6, 9.4, 13.6, 17.6]) {
    b.add(G.cyl(0.013, 0.013, 0.28, 5, B), '#c5283a', { at: [x, PAVE_H + 0.09, ZW + 0.09], mat: 'paint' });
    b.add(G.torus(0.05, 0.019, 4, 10), '#f26b3a', { at: [x, PAVE_H + 0.31, ZW + 0.1], mat: 'paint' });
  }

  // the warehouse pier out to the east, with the harbour light at its head
  slab(PIER_X0, 60, -4.9, -2.9);
  faceZ(PIER_X0, 60, -2.9);
  faceX(PIER_X0, -4.9, -2.9, -1);
  coping(b, PIER_X0 - 0.06, 60, -2.96, LAND, 0.1, 0.045);
  piles(PIER_X0 + 0.3, 30, -2.85);
  filler(b, PIER_X0 + 2.4, -3.75, 3.4, { floors: 3, fh: 0.3, wall: '#ffffff', solid: '#a85a40', band: 'brick', d: 1.1, dormers: 5, pitch: 0.5 });
  filler(b, PIER_X0 + 6.2, -3.8, 3.6, { floors: 3, fh: 0.3, wall: '#e9c36c', d: 1.1, dormers: 5, pitch: 0.5 });
  filler(b, PIER_X0 + 10.4, -3.8, 4.2, { floors: 4, fh: 0.3, wall: PAL.white, d: 1.1, dormers: 6, pitch: 0.5, tile: PAL.tileDark });
  const L = new Sub(b, mat4([PIER_X0 + 0.42, LAND, -3.3]));
  L.add(G.cyl(0.2, 0.22, 0.06, 12, B), '#9d968b');
  ['#f4f1ea', '#c5283a', '#f4f1ea', '#c5283a', '#f4f1ea'].forEach((c, i) => {
    const r0 = 0.15 - i * 0.012;
    L.add(G.cyl(r0 - 0.012, r0, 0.15, 12, B), c, { at: [0, 0.06 + i * 0.15, 0], mat: 'paint' });
  });
  L.add(G.cyl(0.14, 0.13, 0.025, 12, B), PAL.iron, { at: [0, 0.81, 0] });
  L.add(G.cyl(0.065, 0.07, 0.14, 8, B), '#fff4c2', { at: [0, 0.835, 0], mat: 'glow' });
  L.add(G.cone(0.095, 0.1, 8, B), PAL.copper, { at: [0, 0.975, 0], to: PAL.copper2 });
  L.add(G.sphere(0.02, 6, 5), PAL.gold, { at: [0, 1.085, 0], mat: 'paint' });
}

// a brick church tower under a green spire, for the skyline behind
function spireChurch(b, x, z, h, sh) {
  const S = new Sub(b, mat4([x, LAND, z]));
  S.add(G.box(0.34, h, 0.34, B), shade(PAL.brick, 0.85), { to: PAL.brick2 });
  for (const yy of [0.45, 0.75]) S.add(G.box(0.1, 0.16, 0.01), '#27303b', { at: [0, h * yy, 0.172], mat: 'paint' });
  S.add(G.box(0.4, 0.03, 0.4, B), '#e3d6b6', { at: [0, h, 0] });
  copperSpire(S, h + 0.03, 0.17, sh, { seg: 4 });
}

// a canal tour boat full of sightseers
function tourBoat(b, x, z, ry) {
  const S = new Sub(b, mat4([x, WATER_Y, z], [0, ry, 0]));
  S.add(G.rbox(1.15, 0.11, 0.3, 0.045), '#f4f1ea', { at: [0, 0.03, 0] });
  S.add(G.box(1.08, 0.02, 0.25), '#2f6fb0', { at: [0, 0.086, 0], mat: 'paint' });
  S.add(G.box(1.16, 0.02, 0.012), '#2f6fb0', { at: [0, 0.05, 0.151] });
  for (let i = 0; i < 7; i++) {
    for (const e of [-1, 1]) S.add(G.ico(0.024, 0), COATS[(i * 2 + e + 9) % COATS.length], { at: [-0.44 + i * 0.12, 0.118, e * 0.065], mat: 'flat' });
  }
  S.add(G.box(0.13, 0.1, 0.2), '#f4f1ea', { at: [0.46, 0.14, 0] });
  S.add(G.box(0.132, 0.04, 0.202), '#27323f', { at: [0.46, 0.16, 0], mat: 'paint' });
  S.rod([-0.52, 0.09, 0], [-0.52, 0.3, 0], 0.005, '#f4f1ea', { seg: 3 });
  S.add(G.box(0.08, 0.05, 0.004), '#d01c34', { at: [-0.475, 0.275, 0] });
}

// a yellow harbour bus crossing in front of the Black Diamond
function harbourBus(b, x, z) {
  const S = new Sub(b, mat4([x, WATER_Y, z], [0, 0.08, 0]));
  S.add(G.rbox(0.95, 0.12, 0.28, 0.05), '#27303b', { at: [0, 0.02, 0] });
  S.add(G.rbox(0.9, 0.11, 0.27, 0.04), '#f2c51f', { at: [0, 0.12, 0], to: '#ffe067', mat: 'paint' });
  S.add(G.box(0.62, 0.1, 0.23), '#f7f3e8', { at: [-0.06, 0.22, 0] });
  S.add(G.box(0.63, 0.05, 0.235), '#27323f', { at: [-0.06, 0.225, 0], mat: 'paint' });
  S.add(G.box(0.66, 0.02, 0.25), '#f2c51f', { at: [-0.06, 0.28, 0] });
  S.add(G.box(0.3, 0.012, 0.012), '#1f5f8a', { at: [0.1, 0.12, 0.137] });
}
// ---------- boats ----------

function hull(S, L, B, fb, c) {
  const N = 16;
  const hbAt = (t) => (B / 2) * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.85))), 0.55);
  const sheerAt = (t) => {
    const e = t > 0.42 ? (t - 0.42) / 0.58 : (0.42 - t) / 0.42;
    return fb + (t > 0.42 ? 0.13 : 0.07) * e * e;
  };
  const rows = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const x = (t - 0.5) * L;
    const hb = i === 0 || i === N ? 0 : hbAt(t);
    const sh = sheerAt(t);
    const inner = Math.max(0, hb * 1.03 - 0.03);
    rows.push([
      [x, -0.05, hb * 0.8], [x, sh * 0.5, hb], [x, sh - 0.055, hb * 1.03], [x, sh, hb * 1.03],
      [x, sh, inner], [x, sh - 0.055, inner], [x, sh - 0.045, 0],
    ]);
  }
  const cols = [c.bottom, c.side, c.strake, c.rail, c.inner, c.deck];
  for (let k = 0; k < 6; k++) {
    for (const s of [1, -1]) {
      const pos = [];
      const idx = [];
      for (let i = 0; i <= N; i++) {
        const p = rows[i][k];
        const q = rows[i][k + 1];
        pos.push(p[0], p[1], p[2] * s, q[0], q[1], q[2] * s);
      }
      for (let i = 0; i < N; i++) {
        const a = i * 2;
        const b2 = i * 2 + 1;
        const a2 = a + 2;
        const b3 = b2 + 2;
        if (s > 0) idx.push(a, a2, b3, a, b3, b2);
        else idx.push(a, b3, a2, a, b2, b3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      S.add(g, cols[k], k === 1 ? { to: shade(cols[k], 1.25) } : {});
    }
  }
  return { hbAt, sheerAt, deckY: (x) => sheerAt(x / L + 0.5) - 0.045 };
}

const BUNTING = ['#c5283a', '#f6f0e4', '#f0bd3e', '#2f6fb0', '#f6f0e4', '#3f8f55'];

// A moored wooden sailing ship. Bow towards +x. Everything is one material.
function makeBoat(o) {
  const b = new Bake();
  const S = new Sub(b);
  const { L, B } = o;
  const H = hull(S, L, B, o.fb || 0.19, { bottom: '#1c2025', side: o.hull, strake: o.strake, rail: PAL.wood, inner: o.inner || '#ece5d6', deck: '#c4a274' });
  const RIG = '#2c2e33';
  // deck houses
  for (const cb of o.cabins || []) {
    const y = H.deckY(cb.x);
    S.add(G.box(cb.l, cb.h, B * 0.46, { base: true }), o.cabin || '#f0e9da', { at: [cb.x, y, 0], to: '#ffffff' });
    S.add(G.box(cb.l + 0.04, 0.02, B * 0.46 + 0.04, { base: true }), o.cabinRoof || '#8a5a3c', { at: [cb.x, y + cb.h, 0] });
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k += 2) S.add(G.box(cb.l * 0.22, cb.h * 0.42, 0.01), '#27323f', { at: [cb.x + k * cb.l * 0.22, y + cb.h * 0.56, s * (B * 0.23 + 0.003)] });
  }
  // hatch and a coil of rope
  S.add(G.box(0.16, 0.035, B * 0.34, { base: true }), '#8a6a4c', { at: [o.hatch || 0.34, H.deckY(o.hatch || 0.34), 0] });
  S.add(G.torus(0.035, 0.012, 4, 10), '#d8c9a4', { at: [L * 0.36, H.deckY(L * 0.36) + 0.012, 0.03], rot: [Math.PI / 2, 0, 0] });
  S.add(G.torus(0.04, 0.014, 4, 10), '#f26b3a', { at: [-L * 0.3, H.deckY(-L * 0.3) + 0.1, B * 0.2], rot: [0, 0.4, 0] });
  let mastTop = null;
  for (const m of o.masts) {
    const y0 = H.deckY(m.x);
    const top = y0 + m.h;
    if (!mastTop) mastTop = [m.x, top, 0];
    S.rod([m.x, y0, 0], [m.x, top, 0], 0.023, PAL.mast, { r2: 0.011, seg: 6, to: shade(PAL.mast, 1.2) });
    S.add(G.sphere(0.018, 6, 4), '#f1ead8', { at: [m.x, top + 0.008, 0] });
    S.rod([m.x, y0 + m.h * 0.7, -0.075], [m.x, y0 + m.h * 0.7, 0.075], 0.008, PAL.mast, { seg: 4 });
    const bl = m.boom;
    S.rod([m.x - 0.03, y0 + 0.2, 0], [m.x - bl, y0 + 0.235, 0], 0.013, PAL.mast);
    S.rod([m.x - 0.06, y0 + 0.25, 0], [m.x - bl + 0.05, y0 + 0.28, 0], 0.034, o.sail, { r2: 0.024, seg: 7, to: shade(o.sail, 1.15) });
    S.rod([m.x - 0.04, y0 + 0.3, 0], [m.x - bl * 0.82, y0 + 0.325, 0], 0.009, PAL.mast, { seg: 4 });
    for (let k = 1; k < 5; k++) {
      const u = k / 5;
      S.add(G.cyl(0.036 - u * 0.008, 0.036 - u * 0.008, 0.012, 7), '#6a5a48', { at: [m.x - 0.06 - u * (bl - 0.11), y0 + 0.25 + u * 0.03, 0], rot: [0, 0, Math.PI / 2] });
    }
    for (const s of [-1, 1]) {
      for (const dx of [-0.09, 0.0, 0.07]) {
        const t = (m.x + dx) / L + 0.5;
        S.rod([m.x, y0 + m.h * 0.7, 0], [m.x + dx, H.sheerAt(t), s * H.hbAt(t)], 0.006, RIG, { seg: 4 });
      }
    }
    S.rod([m.x, top - 0.03, 0], [m.x - bl, y0 + 0.245, 0], 0.005, RIG, { seg: 4 });
    // pennant
    S.add(G.box(0.1, 0.035, 0.004), m.pennant || '#c5283a', { at: [m.x + 0.06, top + 0.045, 0], rot: [0, 0, -0.12] });
    S.rod([m.x, top, 0], [m.x, top + 0.07, 0], 0.004, RIG, { seg: 4 });
  }
  // bowsprit, stays
  const bowY = H.sheerAt(0.97);
  const tip = [L / 2 + L * 0.2, bowY + 0.11, 0];
  S.rod([L / 2 - 0.2, bowY - 0.01, 0], tip, 0.015, PAL.mast, { r2: 0.009 });
  const m0 = o.masts[0];
  const y00 = H.deckY(m0.x);
  S.rod([m0.x, y00 + m0.h - 0.02, 0], tip, 0.006, RIG, { seg: 4 });
  S.rod([m0.x, y00 + m0.h * 0.7, 0], [L / 2 - 0.03, bowY, 0], 0.006, RIG, { seg: 4 });
  // a furled jib on the forestay
  S.rod([L / 2 - 0.02, bowY + 0.06, 0], [m0.x + (L / 2 - m0.x) * 0.45, y00 + m0.h * 0.45, 0], 0.02, o.sail, { r2: 0.01, seg: 6 });
  const last = o.masts[o.masts.length - 1];
  const sternTop = [-L / 2 + 0.03, H.sheerAt(0.03), 0];
  S.rod([last.x, H.deckY(last.x) + last.h - 0.02, 0], sternTop, 0.006, RIG, { seg: 4 });
  if (o.masts.length > 1) S.rod([m0.x, y00 + m0.h - 0.03, 0], [last.x, H.deckY(last.x) + last.h - 0.03, 0], 0.005, RIG, { seg: 4 });
  // bunting from the bowsprit over the mastheads to the stern
  if (o.bunting) {
    const pts = [tip, [m0.x, y00 + m0.h + 0.02, 0], [-L / 2, H.sheerAt(0) + 0.12, 0]];
    for (let seg = 0; seg < 2; seg++) {
      const p = pts[seg];
      const q = pts[seg + 1];
      const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.085);
      for (let k = 1; k < n; k++) {
        const u = k / n;
        const sag = Math.sin(u * Math.PI) * 0.05;
        S.add(G.box(0.045, 0.055, 0.004), BUNTING[(k + seg) % BUNTING.length], { at: [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - sag - 0.03, 0.012] });
      }
      S.rod(p, q, 0.004, RIG, { seg: 4 });
    }
  }
  // ensign staff at the stern
  const staffTop = [-L / 2 - 0.02, H.sheerAt(0.02) + 0.5, 0];
  S.rod([-L / 2 + 0.07, H.sheerAt(0.04) - 0.02, 0], staffTop, 0.008, '#f1ead8', { seg: 5 });
  // fenders over the side
  for (const fx of [-L * 0.22, L * 0.05, L * 0.28]) {
    const t = fx / L + 0.5;
    S.add(G.sphere(0.028, 6, 5), '#f3efe6', { at: [fx, H.sheerAt(t) - 0.08, H.hbAt(t) + 0.02], scale: [1, 1.5, 1] });
  }
  const group = new THREE.Group();
  group.add(b.build());
  group.position.set(o.x, WATER_Y, o.z);
  group.scale.setScalar(o.s || 1);
  return { group, o, flagAt: [(staffTop[0] + 0.01) * (o.s || 1), (staffTop[1] - 0.005) * (o.s || 1), 0], ph: o.ph || 0 };
}

// a small sailing dinghy under sail
function makeDinghy(x, z, ry) {
  const b = new Bake();
  const S = new Sub(b);
  const H = hull(S, 0.82, 0.26, 0.1, { bottom: '#e9e6df', side: '#f6f4ee', strake: '#2f6fb0', rail: PAL.wood, inner: '#d9c7a4', deck: '#c4a274' });
  const y0 = H.deckY(0.1);
  S.rod([0.1, y0, 0], [0.1, y0 + 1.05, 0], 0.012, '#e9e6df', { r2: 0.007 });
  S.rod([0.08, y0 + 0.12, 0], [-0.36, y0 + 0.14, 0.05], 0.008, '#e9e6df');
  const tri = (pts) => {
    const g = new THREE.BufferGeometry();
    const p = [];
    for (const v of pts) p.push(v[0], v[1], v[2]);
    for (const v of [pts[0], pts[2], pts[1]]) p.push(v[0], v[1], v[2] - 0.001);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
    return g;
  };
  S.add(tri([[0.085, y0 + 0.16, 0.003], [-0.35, y0 + 0.16, 0.05], [0.09, y0 + 1.02, 0]]), '#ffffff', { to: '#fdf6e6' });
  S.add(tri([[0.39, y0 + 0.08, 0], [0.13, y0 + 0.12, 0.03], [0.105, y0 + 0.86, 0]]), '#fbf3df', { to: '#ffffff' });
  S.add(G.sphere(0.03, 6, 5), '#d94f3a', { at: [-0.22, y0 + 0.075, -0.03], scale: [1, 1.3, 1] });
  S.add(G.sphere(0.022, 6, 5), '#e8c9a8', { at: [-0.22, y0 + 0.13, -0.03] });
  const group = new THREE.Group();
  group.add(b.build());
  group.position.set(x, WATER_Y, z);
  group.rotation.y = ry;
  return { group, o: { x, z }, ph: 2.2, heel: 0.16, ry };
}

// ---------- flags (one mesh for all of them) ----------

class Flags {
  constructor() {
    this.list = [];
  }

  add(anchor, w, h, o = {}) {
    this.list.push({ a: new THREE.Vector3(anchor[0], anchor[1], anchor[2]), w, h, ph: o.ph || 0, boat: o.boat || null, wa: new THREE.Vector3() });
  }

  build() {
    const SEG = 8;
    const vpf = (SEG + 1) * 2;
    const n = this.list.length;
    this.SEG = SEG;
    const uv = new Float32Array(n * vpf * 2);
    const nor = new Float32Array(n * vpf * 3);
    const idx = [];
    for (let f = 0; f < n; f++) {
      for (let i = 0; i <= SEG; i++) {
        for (let j = 0; j < 2; j++) {
          const v = f * vpf + i * 2 + j;
          uv[v * 2] = i / SEG;
          uv[v * 2 + 1] = 1 - j;
          nor[v * 3] = -0.2;
          nor[v * 3 + 1] = 0.35;
          nor[v * 3 + 2] = 0.915;
        }
      }
      for (let i = 0; i < SEG; i++) {
        const a = f * vpf + i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(n * vpf * 3), 3);
    this.col = new THREE.BufferAttribute(new Float32Array(n * vpf * 3), 3);
    geo.setAttribute('position', this.pos);
    geo.setAttribute('color', this.col);
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setIndex(idx);
    const tex = canvasTex(74, 56, (c, w, h) => {
      c.fillStyle = '#d01c34';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.fillRect(24, 0, 8, h);
      c.fillRect(0, 24, w, 8);
    });
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }));
    mesh.frustumCulled = false;
    this.update(0);
    return mesh;
  }

  update(t) {
    const SEG = this.SEG;
    const vpf = (SEG + 1) * 2;
    const p = this.pos.array;
    const c = this.col.array;
    for (let f = 0; f < this.list.length; f++) {
      const fl = this.list[f];
      const wa = fl.wa;
      if (fl.boat) wa.copy(fl.a).applyEuler(fl.boat.rotation).add(fl.boat.position);
      else wa.copy(fl.a);
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG;
        const ph = u * 6.5 - t * 5.5 + fl.ph;
        const wave = Math.sin(ph) * u;
        const x = wa.x + u * fl.w * (1 - 0.05 * u);
        const y = wa.y + wave * 0.085 * fl.h - u * u * 0.1 * fl.h;
        const z = wa.z + Math.cos(ph) * 0.07 * fl.w * u;
        const k = 0.86 + 0.2 * Math.cos(ph) * Math.min(1, u * 3);
        const v = (f * vpf + i * 2) * 3;
        p[v] = x;
        p[v + 1] = y;
        p[v + 2] = z;
        p[v + 3] = x - 0.03 * fl.h * u;
        p[v + 4] = y - fl.h * (1 - 0.04 * wave);
        p[v + 5] = z;
        c[v] = c[v + 1] = c[v + 2] = c[v + 3] = c[v + 4] = c[v + 5] = k;
      }
    }
    this.pos.needsUpdate = true;
    this.col.needsUpdate = true;
  }
}

// ---------- water ----------

function rippleNormals() {
  return canvasTex(256, 256, (c, w, h) => {
    const img = c.createImageData(w, h);
    const waves = [[3, 1, 1.0, 0.3], [-2, 4, 0.8, 1.7], [5, -3, 0.5, 4.1], [7, 6, 0.3, 2.2], [1, -8, 0.36, 5.3], [11, 2, 0.2, 0.9], [-6, 9, 0.22, 3.3]];
    const K = (Math.PI * 2) / w;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let gx = 0;
        let gy = 0;
        for (const [kx, ky, a, ph] of waves) {
          const d = Math.cos((kx * x + ky * y) * K + ph) * a;
          gx += d * kx;
          gy += d * ky;
        }
        const nx = -gx * 0.09;
        const ny = -gy * 0.09;
        const l = 1 / Math.hypot(nx, ny, 1);
        const i = (y * w + x) * 4;
        img.data[i] = (nx * l * 0.5 + 0.5) * 255;
        img.data[i + 1] = (ny * l * 0.5 + 0.5) * 255;
        img.data[i + 2] = (l * 0.5 + 0.5) * 255;
        img.data[i + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  }, { data: true, repeat: [1, 1] });
}

// The harbour. Vertex colours carry the reflections: the Nyhavn fronts, the
// black granite of the Diamond, and the shade under the quays and hulls.
function buildWater(spans, hulls) {
  const xs = [];
  for (let x = WX - 0.15; x < 26; x += 0.25) xs.push(x);
  for (let x = 26; x <= 62; x += 4) xs.push(x);
  const zs = [];
  for (let i = 0; i <= 27; i++) zs.push(WALL_Z + i * 0.25);
  zs.push(ZW + 0.04);
  const nx = xs.length;
  const nz = zs.length;
  const pos = new Float32Array(nx * nz * 3);
  const cols = new Float32Array(nx * nz * 3);
  const nor = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2);
  const deep = new THREE.Color('#2a6d9c');
  const far = new THREE.Color('#86b9d6');
  const dark = new THREE.Color('#1c4257');
  const stone = new THREE.Color('#7b8a8c');
  const black = new THREE.Color('#0e151b');
  const sand = new THREE.Color('#b9ad8c');
  const spanCols = spans.map((s) => ({ x0: s.x0, x1: s.x1, c: new THREE.Color(s.color).multiplyScalar(0.8) }));
  const hullCol = new THREE.Color('#16242e');
  const out = new THREE.Color();
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = xs[i];
      const z = zs[j];
      const k = Math.min(1, Math.max(0, (-z - 0.5) / 7));
      out.copy(deep).lerp(far, Math.pow(k, 1.5) * 0.85);
      // broad, slow variation so the open water is not one flat tone
      const v = Math.sin(x * 0.63 + z * 1.1) * Math.sin(x * 0.21 - z * 0.7 + 1.3);
      out.lerp(v > 0 ? far : deep, Math.abs(v) * 0.16);
      if (x < QX1 + 0.2 && z > QZ - 0.01) {
        // the water in front of the far quay mirrors what stands on it
        const dz = z - QZ;
        let rc = stone;
        let str = 0.45;
        if (x > 2.3 && x < 4.32) {
          rc = black;
          str = 0.8;
        } else {
          for (const s of spanCols) {
            if (x >= s.x0 && x < s.x1) {
              rc = s.c;
              str = 0.66;
              break;
            }
          }
        }
        const streak = 0.78 + 0.22 * Math.sin(x * 19.0) * Math.sin(x * 7.3 + 1.1);
        const fade = Math.max(0, 1 - Math.max(0, dz - 0.25) / 1.3);
        out.lerp(rc, str * Math.pow(fade, 0.7) * streak * (x > QX1 - 0.3 ? 0.4 : 1));
        if (dz < 0.3) out.lerp(dark, (1 - dz / 0.3) * 0.6);
        if (x - WX < 0.4) out.lerp(dark, (1 - (x - WX) / 0.4) * 0.5);
      } else {
        const dq = Math.min(x > QX1 ? x - QX1 : 9, x < PIER_X0 ? PIER_X0 - x : Math.abs(z + 2.9));
        if (dq < 0.4) out.lerp(dark, (1 - dq / 0.4) * 0.5);
      }
      // the Opera's island: shade at its foot, pale stone mirrored in front
      const ox = Math.max(4.95 - x, 0, x - 7.85);
      const oz = Math.max(-2.1 - z, 0, z + 0.85);
      const od = Math.hypot(ox, oz);
      if (od < 0.5) out.lerp(z > -0.9 ? sand : dark, (1 - od / 0.5) * 0.5);
      for (const h of hulls) {
        const dxh = Math.abs(x - h.x) / (h.l * 0.5);
        const dzh = z - h.z;
        if (dxh < 1 && dzh > 0 && dzh < 0.7) out.lerp(hullCol, 0.55 * (1 - dxh * dxh) * (1 - dzh / 0.7));
      }
      const n = j * nx + i;
      pos[n * 3] = x;
      pos[n * 3 + 1] = WATER_Y;
      pos[n * 3 + 2] = z;
      cols[n * 3] = out.r;
      cols[n * 3 + 1] = out.g;
      cols[n * 3 + 2] = out.b;
      nor[n * 3 + 1] = 1;
      uv[n * 2] = x / 1.9;
      uv[n * 2 + 1] = z / 1.9;
    }
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const b2 = a + nx;
      idx.push(a, b2, b2 + 1, a, b2 + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  const ripple = rippleNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.14, metalness: 0.3, normalMap: ripple, normalScale: new THREE.Vector2(0.5, 0.5), envMapIntensity: 1.5,
  }));
  mesh.receiveShadow = true;
  mesh.name = 'copenhagen-harbour';
  return { mesh, ripple };
}
// ---------- wind turbines ----------

function turbines(b) {
  const list = [];
  for (let i = 0; i < 5; i++) {
    const x = 18.6 + i * 0.95;
    const z = -5.5 - i * 0.33;
    const s = 0.8 - i * 0.045;
    const S = new Sub(b, mat4([x, WATER_Y, z], [0, 0, 0], s));
    S.add(G.cyl(0.085, 0.1, 0.1, 10, { base: true }), '#8e949a', { at: [0, -0.02, 0] });
    S.add(G.cyl(0.06, 0.065, 0.22, 10, { base: true }), '#f1c232', { at: [0, 0.08, 0], mat: 'paint' });
    S.add(G.cyl(0.1, 0.1, 0.02, 10, { base: true }), '#f1c232', { at: [0, 0.3, 0], mat: 'paint' });
    S.add(G.torus(0.098, 0.006, 4, 10), '#f1c232', { at: [0, 0.37, 0], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    S.add(G.cyl(0.026, 0.052, 1.75, 10, { base: true }), '#d8dfe6', { at: [0, 0.3, 0], to: '#ffffff' });
    const yaw = -0.42;
    const N = S.child([0, 2.07, 0], [0, yaw, 0]);
    N.add(G.rbox(0.09, 0.085, 0.26, 0.035), '#f4f6f8', { at: [0, 0, -0.03] });
    list.push({ x: x + Math.sin(yaw) * 0.125 * s, y: WATER_Y + 2.07 * s, z: z + Math.cos(yaw) * 0.125 * s, s, yaw, w: 0.75 + (i % 3) * 0.09, ph: i * 1.3 });
  }
  // rotor: hub and three slender blades, spinning about local z
  const rb = new Bake();
  rb.add(G.sphere(0.05, 8, 6), '#f4f6f8', { scale: [1, 1, 1.25] });
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const g = G.cyl(0.008, 0.04, 0.74, 5, { base: true });
    g.scale(1, 1, 0.3);
    g.rotateY(0.25);
    g.translate(0, 0.02, 0);
    g.rotateZ(a);
    rb.add(g, '#ffffff', {});
  }
  const geo = rb.build().children[0].geometry;
  const mesh = new THREE.InstancedMesh(geo, MAT.matte, list.length);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, 'YXZ');
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const update = (t) => {
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      e.set(0, r.yaw, t * r.w + r.ph);
      q.setFromEuler(e);
      p.set(r.x, r.y, r.z);
      sc.set(r.s, r.s, r.s);
      m.compose(p, q, sc);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { mesh, update };
}

// ---------- gulls ----------

function gulls() {
  const gb = new Bake();
  const body = G.sphere(0.021, 6, 4);
  gb.add(body, '#ffffff', { scale: [0.8, 0.75, 2.7] });
  gb.add(G.cone(0.007, 0.03, 4), '#f0b030', { at: [0, 0, 0.066], rot: [Math.PI / 2, 0, 0] });
  const tri = (pts) => {
    const g = new THREE.BufferGeometry();
    const p = [];
    for (const v of pts) p.push(v[0], v[1], v[2]);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
    return g;
  };
  const rl = [0, 0.004, 0.032];
  const rt = [0, 0.004, -0.022];
  const ml = [0.085, 0.018, 0.04];
  const mt = [0.085, 0.018, -0.012];
  const tl = [0.15, 0.006, 0.012];
  const tp = [0.185, 0.0, -0.014];
  gb.add(tri([rl, ml, rt, rt, ml, mt]), '#f4f6f8', {});
  gb.add(tri([ml, tl, mt]), '#cfd6dd', {});
  gb.add(tri([tl, tp, mt]), '#2c3037', {});
  const geo = gb.build().children[0].geometry;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 });
  // [centre x, y, z, radius x, radius z, speed, phase]
  const flock = [
    [4.0, 2.3, -1.5, 1.6, 0.5, 0.42, 0.0],
    [7.6, 3.0, -2.0, 1.9, 0.7, -0.36, 2.1],
    [10.6, 2.2, -1.6, 1.5, 0.5, 0.5, 4.0],
    [13.2, 1.9, -1.8, 1.25, 0.6, -0.55, 1.0],
    [16.4, 2.5, -3.2, 2.3, 1.2, 0.33, 3.2],
    [18.0, 1.6, -2.2, 1.6, 0.8, 0.46, 5.1],
    [3.2, 2.9, -1.7, 1.2, 0.5, -0.4, 0.7],
    [12.0, 3.2, -2.4, 1.4, 0.8, 0.6, 2.6],
  ];
  const mesh = new THREE.InstancedMesh(geo, mat, flock.length * 2);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, 'YXZ');
  const p = new THREE.Vector3();
  const one = new THREE.Vector3(1.25, 1.25, 1.25);
  const update = (t) => {
    for (let i = 0; i < flock.length; i++) {
      const f = flock[i];
      const a = t * f[5] + f[6];
      const dir = f[5] > 0 ? 1 : -1;
      p.set(f[0] + Math.cos(a) * f[3], f[1] + Math.sin(a * 2 + f[6]) * 0.14, f[2] + Math.sin(a) * f[4]);
      const heading = Math.atan2(-Math.sin(a) * f[3] * dir, Math.cos(a) * f[4] * dir);
      const amt = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.7 + f[6] * 2));
      const flap = 0.12 + Math.sin(t * 8.5 + f[6] * 3) * 0.55 * amt;
      const bank = -0.28 * dir;
      e.set(0, heading, bank + flap);
      q.setFromEuler(e);
      m.compose(p, q, one);
      mesh.setMatrixAt(i * 2, m);
      e.set(0, heading, Math.PI + bank - flap);
      q.setFromEuler(e);
      m.compose(p, q, one);
      mesh.setMatrixAt(i * 2 + 1, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { mesh, update };
}

// ---------- the playing field ----------
// Copenhagen is the cycling city. Everything on a cell the walker can use is
// flat paint, chalk or fallen leaves; the parked bicycles, the lamp posts and
// the cycle counter stand on the hedge cells of the far pavement.

const cellHash = (c, r, k = 0) => {
  const s = Math.sin(c * 127.1 + r * 311.7 + k * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

// a parked bicycle seen side-on: wheels in the local xy plane
function parkedBike(S, color, basket) {
  const R = 0.1;
  for (const wx of [-0.165, 0.165]) S.add(G.torus(R, 0.011, 3, 10), '#23262b', { at: [wx, R, 0] });
  const bb = [-0.02, R + 0.005, 0];
  const seat = [-0.07, R + 0.165, 0];
  const head = [0.115, R + 0.175, 0];
  S.rod([-0.165, R, 0], bb, 0.008, color, { seg: 3 });
  S.rod(bb, seat, 0.009, color, { seg: 3 });
  S.rod(seat, head, 0.009, color, { seg: 3 });
  S.rod(bb, head, 0.009, color, { seg: 3 });
  S.rod([-0.165, R, 0], seat, 0.007, color, { seg: 3 });
  S.rod(head, [0.165, R, 0], 0.008, color, { seg: 3 });
  S.add(G.box(0.075, 0.018, 0.035), '#2a2a2a', { at: [-0.08, R + 0.19, 0] });
  S.add(G.box(0.014, 0.014, 0.13), '#2a2a2a', { at: [0.105, R + 0.215, 0] });
  if (basket) S.add(G.box(0.08, 0.06, 0.1), '#b88a55', { at: [0.185, R + 0.19, 0] });
}

const BIKE_COLS = ['#2b2f36', '#c5283a', '#e9e2d0', '#2f7f86', '#2b2f36', '#3f6fb0', '#d98a2f', '#5b7a4a'];
const LEAF_COLS = ['#c9a227', '#dcbc4c', '#a8b545', '#c77f2e', '#8fa83c'];
const CHALK = ['#ffffff', '#ff9fc0', '#ffe14d', '#7cc8ff', '#8fe38a'];

function fieldArt(ctx, b) {
  const { game, field: F } = ctx;
  const d = F.d;
  const R = F.rows;
  const Y = PAVE_H + 0.007;
  const flat = (w, dz, color, x, y, z, ry = 0, mat = 'matte') => b.add(flatGeo(w, dz), color, { at: [x, y, z], rot: [0, ry, 0], mat });
  const isBike = (r) => r >= 0 && r < R && game.rows[r].kind === 'lane' && game.rows[r].lane && game.rows[r].lane.surface === 'bike';

  // chalk on the paving stones: outlines made of thin strokes
  const stroke = (x0, z0, x1, z1, c, w = 0.042) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    flat(len + w, w, c, (x0 + x1) / 2, Y, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0));
  };
  const boxOutline = (x, z, w, h, c) => {
    stroke(x - w / 2, z - h / 2, x + w / 2, z - h / 2, c);
    stroke(x - w / 2, z + h / 2, x + w / 2, z + h / 2, c);
    stroke(x - w / 2, z - h / 2, x - w / 2, z + h / 2, c);
    stroke(x + w / 2, z - h / 2, x + w / 2, z + h / 2, c);
  };
  const hopscotch = (x, z) => {
    const s = 0.24;
    let px = x - s * 2.5;
    [1, 1, 2, 1, 2, 1].forEach((n, i) => {
      if (n === 1) boxOutline(px, z, s, s, CHALK[i % CHALK.length]);
      else {
        boxOutline(px, z - s / 2, s, s, CHALK[i % CHALK.length]);
        boxOutline(px, z + s / 2, s, s, CHALK[(i + 2) % CHALK.length]);
      }
      px += s;
    });
  };
  const sun = (x, z) => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const a2 = ((i + 1) / 10) * TAU;
      stroke(x + Math.cos(a) * 0.14, z + Math.sin(a) * 0.14, x + Math.cos(a2) * 0.14, z + Math.sin(a2) * 0.14, CHALK[2]);
      stroke(x + Math.cos(a) * 0.2, z + Math.sin(a) * 0.2, x + Math.cos(a) * 0.32, z + Math.sin(a) * 0.32, CHALK[2]);
    }
  };
  // Keep the hand-drawn greeting in the same patch of pavement.
  const greeting = (x, z) => {
    const letters = {
      A: [[0, 2, 0.5, 0], [0.5, 0, 1, 2], [0.25, 1, 0.75, 1]],
      C: [[1, 0, 0, 0], [0, 0, 0, 2], [0, 2, 1, 2]],
      E: [[0, 0, 0, 2], [0, 0, 1, 0], [0, 1, 1, 1], [0, 2, 1, 2]],
      H: [[0, 0, 0, 2], [1, 0, 1, 2], [0, 1, 1, 1]],
      I: [[0.5, 0, 0.5, 2], [0, 0, 1, 0], [0, 2, 1, 2]],
      J: [[1, 0, 1, 2], [1, 2, 0, 2], [0, 2, 0, 1.5]],
      L: [[0, 0, 0, 2], [0, 2, 1, 2]],
      O: [[0, 0, 0, 2], [1, 0, 1, 2], [0, 0, 1, 0], [0, 2, 1, 2]],
      S: [[1, 0, 0, 0], [0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 2], [1, 2, 0, 2]],
      T: [[0, 0, 1, 0], [0.5, 0, 0.5, 2]],
      U: [[0, 0, 0, 2], [0, 2, 1, 2], [1, 2, 1, 0]],
    };
    letters.Á = [...letters.A, [0.4, -0.25, 0.8, -0.6]];
    const word = t('chalk');
    const w = 0.74 / (word.length * 1.6 - 0.6);
    for (let i = 0; i < word.length; i++) {
      const left = x - 0.37 + i * w * 1.6;
      for (const [a, b, c, d] of letters[word[i]] ?? []) {
        stroke(left + a * w, z + (b - 1) * 0.15, left + c * w, z + (d - 1) * 0.15, CHALK[3]);
      }
    }
  };

  // the cycle counter: the first hedge cell east of the middle with hedge either side
  const far = game.cells[0];
  const hedge = (c) => far[c] && far[c].style === 'hedge';
  let totem = -1;
  for (let c = CENTER + 1; c <= CENTER + F.half[0]; c++) {
    if (hedge(c - 1) && hedge(c) && hedge(c + 1)) {
      totem = c;
      break;
    }
  }

  for (let r = 0; r < R; r++) {
    const row = game.rows[r];
    const hw = F.half[r] + 2;
    const z0 = r * d;
    const zc = F.z(r);
    for (let c = CENTER - hw; c <= CENTER + hw; c++) {
      const cell = game.cells[r][c];
      if (!cell) continue;
      const x = F.x(c);
      const h1 = cellHash(c, r, 1);
      const h2 = cellHash(c, r, 2);
      const h3 = cellHash(c, r, 3);
      const m = (((c - CENTER) % 6) + 6) % 6;
      if (r === 0) {
        if (!hedge(c)) continue;
        const dep = Math.min(0.62, d * 0.62);
        const zk = zc + dep / 2 + 0.085; // the strip between the hedge and the kerb
        if (c === totem) {
          const S = new Sub(b, mat4([x, PAVE_H, zk - 0.02]));
          S.add(G.box(0.1, 0.92, 0.045, B), '#2b3138', { to: '#3d454e' });
          S.add(G.box(0.108, 0.02, 0.05, B), '#11a05a', { at: [0, 0.92, 0] });
          S.add(G.box(0.08, 0.07, 0.006), '#101418', { at: [0, 0.8, 0.024] });
          for (let i = 0; i < 4; i++) S.add(G.box(0.012, 0.045, 0.004), '#ffd84a', { at: [-0.027 + i * 0.018, 0.8, 0.029], mat: 'glow' });
          for (let i = 0; i < 9; i++) S.add(G.box(0.06, 0.03, 0.004), i < 6 ? '#35d07f' : '#27323a', { at: [0, 0.3 + i * 0.045, 0.025], mat: i < 6 ? 'glow' : 'matte' });
          S.add(G.box(0.07, 0.07, 0.004), '#f4f6f8', { at: [0, 0.16, 0.025] });
        } else if (m === 1 && hedge(c - 1) && hedge(c + 1)) {
          // a slender lamp post rising out of the hedge
          const p = '#3d444c';
          b.add(G.cyl(0.012, 0.018, 1.18, 5, B), p, { at: [x, PAVE_H + 0.03, zc] });
          b.add(G.box(0.02, 0.02, 0.3), p, { at: [x, PAVE_H + 1.2, zc + 0.13] });
          b.add(G.box(0.07, 0.024, 0.16), p, { at: [x, PAVE_H + 1.2, zc + 0.26] });
          b.add(G.box(0.05, 0.008, 0.12), '#fff7e2', { at: [x, PAVE_H + 1.186, zc + 0.26], mat: 'glow' });
        } else if (m === 3 || m === 4) {
          // bicycles left leaning along the hedge
          for (let i = 0; i < 2; i++) {
            const hb = cellHash(c, i, 7);
            if (hb < 0.15) continue;
            const S = new Sub(b, mat4([x - 0.24 + i * 0.48 + (hb - 0.5) * 0.06, PAVE_H, zk + (i ? 0.01 : -0.01)], [-0.13 - hb * 0.08, hb > 0.55 ? Math.PI : 0, 0]));
            parkedBike(S, BIKE_COLS[Math.floor(hb * 97) % BIKE_COLS.length], hb > 0.7);
          }
        }
        continue;
      }
      if (cell.k === 'road') {
        if (!isBike(r)) continue;
        // the green wave: lights set in the kerb edge of the cycle track
        if (!isBike(r - 1)) for (const dx of [-0.25, 0.25]) flat(0.09, 0.045, '#5cf08c', x + dx, 0.012, z0 + 0.075, 0, 'glow');
        if (!isBike(r + 1)) for (const dx of [-0.25, 0.25]) flat(0.09, 0.045, '#5cf08c', x + dx, 0.012, z0 + d - 0.075, 0, 'glow');
        continue;
      }
      if (cell.k !== 'walk' || cell.feature || cell.style === 'spot') continue;
      if (row.style === 'grass') {
        // daisies and dandelions in the grass
        const n = 1 + Math.floor(h1 * 3);
        for (let i = 0; i < n; i++) {
          const fx = x - 0.4 + cellHash(c, r, 10 + i) * 0.8;
          const fz = zc - d * 0.36 + cellHash(c, r, 20 + i) * d * 0.72;
          const yellow = cellHash(c, r, 30 + i) < 0.3;
          flat(0.05, 0.016, yellow ? '#f6d94a' : '#ffffff', fx, Y, fz, 0.4);
          flat(0.016, 0.05, yellow ? '#f6d94a' : '#ffffff', fx, Y, fz, 0.4);
          if (!yellow) flat(0.02, 0.02, '#f2c230', fx, Y + 0.002, fz, 0.4);
        }
        if (h2 < 0.3) flat(0.07, 0.04, LEAF_COLS[Math.floor(h3 * 5)], x + (h3 - 0.5) * 0.6, Y, zc + (h2 - 0.15) * d, h3 * 6);
        continue;
      }
      // pavements: fallen linden leaves
      const n = h1 < 0.4 ? 0 : h1 < 0.75 ? 1 : h1 < 0.93 ? 2 : 4;
      for (let i = 0; i < n; i++) {
        const lx = x - 0.42 + cellHash(c, r, 40 + i) * 0.84;
        const lz = zc - d * 0.42 + cellHash(c, r, 50 + i) * d * 0.84;
        const k = cellHash(c, r, 60 + i);
        flat(0.075, 0.042, LEAF_COLS[Math.floor(k * 5)], lx, Y, lz, k * 6.28);
        flat(0.03, 0.012, LEAF_COLS[Math.floor(k * 5)], lx + Math.cos(k * 6.28) * 0.045, Y, lz - Math.sin(k * 6.28) * 0.045, k * 6.28);
      }
      // children's chalk
      const dc = c - CENTER;
      if (r === R - 2 && (dc === -2 || (((dc % 9) + 9) % 9 === 7 && dc !== 7))) hopscotch(x + 0.1, zc);
      else if (r === R - 1 && (dc === 3 || (((dc % 11) + 11) % 11 === 5 && dc > 5))) sun(x, zc + d * 0.1);
      else if (r === R - 1 && (dc === -3 || dc === -12 || dc === 11)) greeting(x, zc - d * 0.05);
      else if (row.kind === 'safe' && r < R - 2 && (dc === 2 || (((dc % 8) + 8) % 8 === 6 && Math.abs(dc) > 3))) {
        // a heart on the narrow median
        const c1 = CHALK[1];
        const k = 1.7;
        stroke(x, zc + 0.08 * k, x - 0.09 * k, zc - 0.02 * k, c1);
        stroke(x, zc + 0.08 * k, x + 0.09 * k, zc - 0.02 * k, c1);
        stroke(x - 0.09 * k, zc - 0.02 * k, x - 0.05 * k, zc - 0.07 * k, c1);
        stroke(x - 0.05 * k, zc - 0.07 * k, x, zc - 0.03 * k, c1);
        stroke(x + 0.09 * k, zc - 0.02 * k, x + 0.05 * k, zc - 0.07 * k, c1);
        stroke(x + 0.05 * k, zc - 0.07 * k, x, zc - 0.03 * k, c1);
      }
    }
  }
}
// ---------- the painted far distance ----------

function puff(c, x, y, rx, ry, rgb, a) {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.55, `rgba(${rgb},${a * 0.8})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
}

function cloud(c, o, cx, base, w, h, seed, a = 0.95) {
  const rng = mulberry(seed);
  const U = o.unit;
  const X = o.sx(cx);
  const Y = o.sy(base);
  // soft blue-grey underside
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7 - 0.5;
    puff(c, X + t * w * U * 0.9, Y - h * U * 0.12, w * U * 0.2, h * U * 0.3, '158,182,212', a * 0.45);
  }
  // sunlit billows, biggest in the middle
  const n = Math.round(10 + w * 2.2);
  for (let i = 0; i < n; i++) {
    const t = rng() - 0.5;
    const env = 1 - Math.pow(Math.abs(t) * 2, 1.7);
    const r = (0.2 + rng() * 0.3) * h * U * (0.45 + env * 0.75);
    puff(c, X + t * w * U * 0.86, Y - h * U * 0.2 - rng() * h * U * 0.62 * env - r * 0.25, r * 1.25, r, '255,255,255', a * (0.5 + rng() * 0.4));
  }
  for (let i = 0; i < 5; i++) {
    const t = (i + 0.5) / 5 - 0.5;
    puff(c, X + t * w * U * 0.6, Y - h * U * 0.48, w * U * 0.17, h * U * 0.33, '255,255,255', a * 0.7);
  }
}

function paintBackdrop(c, o) {
  const { sx, sy, unit: U, w } = o;
  // morning haze along the horizon
  let g = c.createLinearGradient(0, sy(6), 0, sy(0));
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(255,251,240,0.6)');
  c.fillStyle = g;
  c.fillRect(0, sy(6), w, sy(0) - sy(6));

  // the pale northern sun
  const sunX = sx(2.4);
  const sunY = sy(11.4);
  g = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, U * 7);
  g.addColorStop(0, 'rgba(255,253,240,1)');
  g.addColorStop(0.075, 'rgba(255,252,236,0.98)');
  g.addColorStop(0.09, 'rgba(255,250,228,0.5)');
  g.addColorStop(0.3, 'rgba(255,250,230,0.2)');
  g.addColorStop(1, 'rgba(255,250,230,0)');
  c.fillStyle = g;
  c.fillRect(sunX - U * 7, sunY - U * 7, U * 14, U * 14);

  // thin high cirrus
  const rng = mulberry(404);
  for (let i = 0; i < 26; i++) {
    const x = sx(-24 + rng() * 62);
    const y = sy(11 + rng() * 6);
    puff(c, x, y, U * (2 + rng() * 3.5), U * (0.12 + rng() * 0.16), '255,255,255', 0.2 + rng() * 0.2);
  }
  // fair-weather cumulus, larger overhead and flatter towards the horizon
  cloud(c, o, -3.2, 12.2, 8.5, 2.5, 1);
  cloud(c, o, 12.8, 13.4, 10, 2.8, 2);
  cloud(c, o, 8.6, 8.6, 7.5, 2.3, 3);
  cloud(c, o, -8.5, 7.6, 9, 2.5, 4);
  cloud(c, o, 19.5, 9.6, 8, 2.4, 5);
  cloud(c, o, 0.6, 6.0, 5.2, 1.5, 6, 0.9);
  cloud(c, o, 15.2, 5.4, 6.2, 1.5, 7, 0.9);
  cloud(c, o, 28, 6.8, 9, 2.3, 8);
  cloud(c, o, -19, 10, 10, 2.8, 9);
  cloud(c, o, -15, 4.6, 6, 1.3, 10, 0.85);
  cloud(c, o, 6.2, 3.7, 4.6, 0.95, 11, 0.85);
  cloud(c, o, 22.5, 3.6, 5.5, 1.0, 12, 0.85);
  cloud(c, o, -5.5, 3.3, 5, 0.9, 13, 0.8);
  // low streaks just over the horizon
  for (let i = 0; i < 22; i++) {
    const x = sx(-26 + rng() * 66);
    const y = sy(1.3 + rng() * 1.5);
    puff(c, x, y, U * (1.6 + rng() * 2.6), U * (0.1 + rng() * 0.12), '255,255,255', 0.35 + rng() * 0.3);
  }

  // the city beyond: two soft layers of roofs, towers and green spires
  const skyline = (seed, x0, x1, hMin, hMax, color, spires) => {
    const r2 = mulberry(seed);
    c.fillStyle = color;
    let x = x0;
    while (x < x1) {
      const bw = 0.5 + r2() * 1.3;
      const taper = Math.min(1, (x1 - x) / 5);
      const bh = (hMin + r2() * (hMax - hMin)) * (0.35 + 0.65 * taper);
      const px = sx(x);
      const pw = bw * U;
      c.fillRect(px, sy(bh), pw + 1, sy(0) - sy(bh));
      const kind = r2();
      if (kind < 0.45) {
        // pitched roof
        c.beginPath();
        c.moveTo(px, sy(bh));
        c.lineTo(px + pw / 2, sy(bh + 0.22));
        c.lineTo(px + pw, sy(bh));
        c.fill();
      } else if (kind < 0.45 + spires && taper > 0.5) {
        // needle spire
        const cx = px + pw / 2;
        c.fillRect(cx - U * 0.1, sy(bh + 0.35), U * 0.2, U * 0.36);
        c.beginPath();
        c.moveTo(cx - U * 0.12, sy(bh + 0.35));
        c.lineTo(cx, sy(bh + 1.0 + r2() * 0.5));
        c.lineTo(cx + U * 0.12, sy(bh + 0.35));
        c.fill();
      } else if (kind > 0.93 && taper > 0.5) {
        // dome
        c.beginPath();
        c.arc(px + pw / 2, sy(bh), Math.min(pw * 0.42, U * 0.4), Math.PI, 0);
        c.fill();
      }
      x += bw;
    }
  };
  skyline(21, -44, 17.5, 0.95, 1.7, 'rgba(169,196,219,0.75)', 0.14);
  skyline(22, -44, 16.2, 0.6, 1.2, 'rgba(142,172,198,0.8)', 0.1);

  // the Sound: a low far shore and the Øresund Bridge
  c.fillStyle = 'rgba(150,186,205,0.9)';
  c.beginPath();
  c.moveTo(sx(14), sy(0));
  c.lineTo(sx(15), sy(0.34));
  for (let x = 16; x <= 56; x += 1.5) c.lineTo(sx(x), sy(0.4 + Math.sin(x * 0.9) * 0.05 + Math.sin(x * 0.37) * 0.07));
  c.lineTo(sx(56), sy(0));
  c.fill();
  c.fillStyle = 'rgba(122,164,186,0.9)';
  c.beginPath();
  c.moveTo(sx(14.5), sy(0));
  for (let x = 14.5; x <= 56; x += 1.5) c.lineTo(sx(x), sy(0.2 + Math.sin(x * 1.3 + 1) * 0.035));
  c.lineTo(sx(56), sy(0));
  c.fill();
  c.strokeStyle = 'rgba(128,160,184,0.85)';
  c.fillStyle = 'rgba(128,160,184,0.85)';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(sx(16.5), sy(0.52));
  c.quadraticCurveTo(sx(23), sy(0.84), sx(29.5), sy(0.52));
  c.stroke();
  for (const x of [21.2, 24.8]) {
    c.fillRect(sx(x) - 2.5, sy(1.5), 5, sy(0.3) - sy(1.5));
    c.lineWidth = 1;
    for (let k = 1; k <= 5; k++) {
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(sx(x), sy(1.5 - k * 0.05));
        c.lineTo(sx(x + s * k * 0.3), sy(0.74 - Math.abs(x + s * k * 0.3 - 23) * 0.03));
        c.stroke();
      }
    }
  }
  for (let x = 17; x < 29.5; x += 0.8) c.fillRect(sx(x) - 1, sy(0.62), 2, sy(0.3) - sy(0.62));
  // distant sails
  c.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [x, s] of [[16.4, 0.16], [19.4, 0.12], [26.3, 0.15], [31, 0.12]]) {
    c.beginPath();
    c.moveTo(sx(x), sy(0.16));
    c.lineTo(sx(x), sy(0.16 + s * 2));
    c.lineTo(sx(x + s), sy(0.16));
    c.fill();
  }
  // haze over the foot of everything
  g = c.createLinearGradient(0, sy(1.3), 0, sy(0));
  g.addColorStop(0, 'rgba(232,242,248,0)');
  g.addColorStop(1, 'rgba(232,242,248,0.55)');
  c.fillStyle = g;
  c.fillRect(0, sy(1.3), w, sy(0) - sy(1.3));
}

// ---------- the city ----------

export default {
  localisedSigns: true,
  env: {
    skyTop: '#3c8ede',
    skyBottom: '#d9ecf8',
    sun: { color: '#fff8ea', intensity: 3.3, dir: [-0.62, 0.8, 0.55] },
    hemi: { sky: '#d2e6ff', ground: '#a59c8e', intensity: 1.05 },
    fog: { color: '#dcecf6', amount: 0.3 },
    exposure: 1.02,
    night: 0,
    wet: 0,
    rain: 0,
    ground: '#cbc4b5',
  },

  backdrop(c, o) {
    paintBackdrop(c, o);
  },

  // The landmark band. Low, wide things stand at the front (the Opera on its
  // island, the Tivoli gate, the Nimb, the Diamond on its quay), the towers
  // behind and clear of one another. An upright phone sees Tivoli's gate,
  // pagoda and Star Flyer, Slotsholmen, the royal axis, Our Saviour and the
  // start of Nyhavn. The wings are for wide screens.
  build() {
    const b = new Bake();
    FAC = new Quads();
    const object = new THREE.Group();
    object.name = 'copenhagen-band';
    const band = new THREE.Group();
    band.position.x = BAND_X;
    object.add(band);
    const spans = [];
    const flags = new Flags();
    const rng = mulberry(1167);

    land(b);

    // ----- the west bank: City Hall, Tivoli -----
    cityHall(b, -6.4, -2.9);
    const tiv = tivoli(b, flags);
    fillerRow(b, -12.4, -7.9, -1.9, 11, { floors: 4, shop: true });
    fillerRow(b, -12.2, -7.8, -4.3, 12, { floors: 3 });
    fillerRow(b, -12.6, 1.9, -6.25, 13, { floors: 3 });
    spireChurch(b, -0.55, -5.55, 1.0, 0.95);
    [[-7.6, -1.2], [-5.2, -1.15], [-7.55, -2.0], [-4.95, -2.05], [-4.9, -3.6], [-4.85, -4.6]].forEach(([tx, tz], i) => tree(b, tx, tz, 0.75, i));
    for (const [px, pz] of [[-7.2, -0.95], [-5.6, -0.95]]) {
      b.add(G.cyl(0.011, 0.016, 1.3, 5, B), '#f4f1ea', { at: [px, LAND, pz] });
      flags.add([px + 0.012, LAND + 1.29, pz], 0.32, 0.23, { ph: px });
    }
    for (let i = 0; i < 12; i++) folk(b, -7.4 + rng() * 2.2, -0.95 - rng() * 1.2, i + 2);

    // ----- Slotsholmen: the Black Diamond on the quay, Borsen and Christiansborg behind -----
    blackDiamond(b, 3.3, QZ - 0.03);
    christiansborg(b, 3.3, -5.4, 0.86);
    borsen(b, 4.74, -3.95, Math.PI / 2);
    [[2.45, -4.75], [3.0, -4.6], [3.65, -4.75], [4.2, -4.6], [5.3, -5.6], [5.25, -6.5]].forEach(([tx, tz], i) => tree(b, tx, tz, 0.8, i + 20));
    filler(b, 5.0, -6.6, 0.9, { floors: 3, wall: PAL.cream });
    for (let i = 0; i < 8; i++) folk(b, 2.4 + rng() * 2.4, QZ - 0.1 - rng() * 0.12, i + 5);
    harbourBus(b, 3.7, -1.35);
    tourBoat(b, 8.85, -1.95, -0.1);

    // ----- the royal axis: Opera, Amalienborg, Marble Church -----
    opera(b, 6.4, -1.42);
    amalienborg(b, 6.4, -3.9, flags);
    marbleChurch(b, 6.4, -5.95, 0.95);
    for (const e of [-1, 1]) {
      // Amaliehaven on the quay, and the street running back to the church
      tree(b, 6.4 + e * 0.5, QZ - 0.14, 0.6, 31 + e);
      tree(b, 6.4 + e * 0.95, QZ - 0.16, 0.6, 33 + e);
      tree(b, 6.4 + e * 1.15, -5.5, 0.7, 36 + e);
    }
    b.add(G.cyl(0.09, 0.1, 0.03, 10, B), '#bfb8a9', { at: [6.4, LAND, QZ - 0.16] });
    b.add(G.cone(0.02, 0.14, 5, B), '#eaf6fb', { at: [6.4, LAND + 0.03, QZ - 0.16] });
    for (let i = 0; i < 14; i++) {
      const a = rng() * TAU;
      const r = 0.3 + rng() * 0.5;
      folk(b, 6.4 + Math.cos(a) * r, -3.9 + Math.sin(a) * r, i, LAND + 0.016);
    }
    for (let i = 0; i < 10; i++) folk(b, 5.3 + rng() * 2.2, -1.42 + 0.32 + rng() * 0.2, i + 1, WATER_Y + 0.195);

    // ----- Christianshavn's spire and the Nyhavn row -----
    saviour(b, 8.3, -3.3, 0.82, []);
    spans.push({ x0: 7.92, x1: 8.68, color: PAL.brick });
    const rowEnd = nyhavn(b, spans);
    tree(b, 7.55, -2.95, 0.8, 4);
    fillerRow(b, 9.2, 15.2, -4.55, 14, { floors: 2, d: 0.6, low: true });
    fillerRow(b, 7.4, 9.8, -6.45, 15, { floors: 3 });
    roundTower(b, 10.3, -5.75);
    rosenborg(b, 16.72, -4.85, 1.32);
    spireChurch(b, 13.2, -5.55, 1.1, 1.05);
    fillerRow(b, 11.9, 18.0, -6.45, 16, { floors: 3 });
    [[15.22, -3.0], [15.22, -3.9], [18.0, -3.3], [18.0, -4.1], [15.3, -4.9], [17.95, -5.0], [15.7, -5.6], [17.6, -5.65], [12.3, -5.5], [14.3, -5.6]].forEach(([tx, tz], i) => tree(b, tx, tz, 0.72, i + 40));
    for (let i = 0; i < 22; i++) folk(b, 9.1 + rng() * 8.4, QZ - 0.14 - rng() * 0.1, i + 3);
    // the tall flag at the quay head
    b.add(G.cyl(0.012, 0.02, 1.7, 6, B), '#f4f1ea', { at: [QX1 - 0.2, LAND, QZ - 0.2] });
    b.add(G.sphere(0.028, 6, 5), PAL.gold, { at: [QX1 - 0.2, LAND + 1.72, QZ - 0.2], mat: 'paint' });
    flags.add([QX1 - 0.185, LAND + 1.68, QZ - 0.2], 0.56, 0.42, { ph: 3 });

    // ----- out in the harbour -----
    mermaid(b, 10.45, -1.3);
    perchedGull(b, 10.95, WATER_Y + 0.17, -1.18, 0.9);
    perchedGull(b, 8.6, PAVE_H + 0.37, ZW + 0.09, -0.5);
    for (const [x, z, c] of [[15.4, -1.5, '#c5283a'], [18.7, -3.7, '#2f8f55'], [8.25, -1.15, '#2f8f55']]) {
      b.add(G.cyl(0.035, 0.07, 0.11, 8, B), c, { at: [x, WATER_Y - 0.01, z], mat: 'paint' });
      b.add(G.cyl(0.012, 0.012, 0.14, 5, B), c, { at: [x, WATER_Y + 0.1, z], mat: 'paint' });
      b.add(G.sphere(0.022, 6, 5), '#fff4c2', { at: [x, WATER_Y + 0.25, z], mat: 'glow' });
    }
    const wind = turbines(b);
    band.add(b.build());

    // moored ships of the veteran harbour, and a dinghy out on the water
    const boats = [
      makeBoat({ x: 10.25, z: QZ + 0.3, s: 0.8, L: 1.9, B: 0.46, hull: '#23272d', strake: '#f1ead8', sail: '#a4553c', masts: [{ x: 0.3, h: 2.0, boom: 0.95 }, { x: -0.52, h: 1.45, boom: 0.5, pennant: '#f0bd3e' }], cabins: [{ x: -0.18, l: 0.34, h: 0.1 }], hatch: 0.55, bunting: true, ph: 0.3 }),
      makeBoat({ x: 13.2, z: QZ + 0.29, s: 0.8, L: 1.75, B: 0.46, hull: '#27503f', strake: '#f0bd3e', sail: '#efe6d0', masts: [{ x: 0.28, h: 1.9, boom: 0.85 }, { x: -0.5, h: 1.35, boom: 0.45 }], cabins: [{ x: -0.17, l: 0.3, h: 0.1 }], hatch: 0.52, cabin: '#e2c79a', ph: 3.6 }),
    ];
    const dinghy = makeDinghy(17.0, -1.65, 0.5);
    const afloat = [...boats, dinghy];
    for (const bt of afloat) band.add(bt.group);
    const water = buildWater(spans, boats.map((bt) => ({ x: bt.o.x, z: bt.o.z, l: bt.o.L * bt.o.s })));
    band.add(water.mesh);
    for (const bt of boats) flags.add(bt.flagAt, 0.3, 0.22, { boat: bt.group, ph: bt.ph });
    band.add(flags.build());
    band.add(FAC.mesh());
    FAC = null;
    band.add(wind.mesh);
    const birds = gulls();
    band.add(birds.mesh);
    band.add(tiv.flyer);
    band.add(tiv.ride.train);
    band.add(tiv.wheel);

    const ripple = water.ripple;
    const flyer = tiv.flyer;
    const ride = tiv.ride;
    const wheel = tiv.wheel;
    return {
      object,
      update(t) {
        ripple.offset.set(t * 0.013, t * 0.021);
        for (let i = 0; i < afloat.length; i++) {
          const bt = afloat[i];
          const g = bt.group;
          g.position.y = WATER_Y + Math.sin(t * 1.15 + bt.ph) * 0.011;
          g.rotation.x = (bt.heel || 0) + Math.sin(t * 0.9 + bt.ph * 1.7) * 0.022;
          g.rotation.z = Math.sin(t * 0.7 + bt.ph) * 0.007;
        }
        flags.update(t);
        wind.update(t);
        birds.update(t);
        flyer.rotation.y = t * 0.9;
        ride.move(t);
        wheel.rotation.z = t * 0.3;
      },
    };
  },

  // Detail for the playing field, rebuilt for every window shape.
  field(ctx) {
    const shared = !!ctx.bake;
    const b = ctx.bake || new Bake();
    fieldArt(ctx, b);
    const object = shared ? new THREE.Group() : b.build();
    object.name = 'copenhagen-field';
    return { object, update() {} };
  },
};
