// Copenhagen: a crisp Scandinavian morning on the harbour.
// Nyhavn's gabled townhouses along the canal, the corkscrew spire of the
// Church of Our Saviour, the Little Mermaid on her boulder and the offshore
// wind turbines of Middelgrunden.

import { THREE, Bake, G, MAT, PROPS, canvasTex, mulberry } from '../kit.js';
import { PAVE_H } from '../ground.js';

const WATER_Y = PAVE_H + 0.006; // harbour surface
const QUAY_Y = 0.5; // top of the far quays (the water reads as lying well below)
const CANAL_Z0 = -2.2; // face of the Nyhavn quay wall
const CANAL_Z1 = -0.5; // near edge of the water
const QUAY_X1 = 10.45; // east end of the Nyhavn quay, open harbour beyond
const PIER_X0 = 17.4; // west end of the warehouse pier
const WALL_Z = -7.5;
const FACADE_Z = -3.0;

const PAL = {
  ochre: '#e2a43a', orange: '#d8703c', red: '#b8473b', blue: '#5c8ec4', cream: '#efe1c0', sage: '#89ad80',
  yellow: '#efc65c', white: '#f2eee4', sky: '#93bbd8', terracotta: '#c8774e', rose: '#d99684',
  tile: '#b2502f', tileDark: '#4d525b',
  trim: '#f8f4ea', granite: '#dcd6ca', stone: '#b5ad9f', stoneDark: '#6c675f', paving: '#c9c1b2',
  wood: '#b98f5c', woodDark: '#63483a', mast: '#c8a068', iron: '#31373e',
  copper: '#6aa994', copper2: '#a8d8c4', gold: '#f0bd3e', brick: '#a2573b', brick2: '#c57f59', black: '#24272d',
  leaf: '#4b8f3d', leaf2: '#a6cf62',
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
  const S = new Sub(b, mat4([x, o.y === undefined ? QUAY_Y : o.y, z]));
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

// Nyhavn: [width, floors, wall, roof type, extras]
const STRIPE_RED = ['#c5283a', '#f6f0e4'];
const STRIPE_NAVY = ['#2f4e7c', '#f6f0e4'];
const ROW = [
  [1.2, 4, PAL.sky, 'eaves', { awning: ['#f1e9d6'], chim: -0.3 }],
  [1.0, 5, PAL.ochre, 'gable', {}],
  [1.3, 4, PAL.red, 'kvist', { awning: STRIPE_NAVY }],
  [1.1, 3, PAL.cream, 'eaves', { tile: PAL.tileDark, skylight: 0.25 }],
  [1.25, 5, PAL.terracotta, 'kvist', { cafe: '#f4efe2' }],
  [1.15, 4, PAL.cream, 'eaves', { awning: ['#2f5a44'], flowers: '#d6453f' }],
  [1.0, 5, PAL.blue, 'gable', { cafe: '#f4efe2' }],
  [1.25, 4, PAL.ochre, 'kvist', { awning: STRIPE_RED }],
  [1.05, 3, PAL.red, 'eaves', { chim: -0.28, skylight: 0.22 }],
  [1.2, 5, PAL.yellow, 'kvist', { cafe: '#c5283a' }],
  [0.95, 4, PAL.sage, 'gable', { awning: ['#f1e9d6'] }],
  [1.3, 4, PAL.white, 'eaves', { tile: PAL.tileDark, awning: STRIPE_NAVY, chim2: -0.3, flowers: '#d6453f' }],
  [1.05, 5, PAL.rose, 'kvist', {}],
  // from here on the row is on screen on an upright phone
  [1.2, 4, PAL.orange, 'kvist', { awning: STRIPE_RED, cafe: '#f4efe2' }],
  [1.0, 5, PAL.yellow, 'gable', { cafe: '#f4efe2', ground: '#f2ecde' }],
  [1.25, 4, PAL.blue, 'eaves', { awning: ['#f1e9d6'], skylight: -0.2, flowers: '#d6453f' }],
  [1.05, 5, PAL.red, 'kvist', { cafe: '#2f5a44', ground: '#efe6d2' }],
  [1.15, 3, PAL.cream, 'eaves', { awning: ['#2f5a44'], tile: PAL.tileDark, chim: -0.3, cafe: '#2f5a44' }],
  [1.0, 5, PAL.sage, 'gable', { awning: STRIPE_NAVY }],
  [1.3, 4, PAL.ochre, 'kvist', { awning: STRIPE_RED, cafe: '#f4efe2', flowers: '#d6453f' }],
  [1.0, 4, PAL.sky, 'eaves', { chim: 0.28, cafe: '#f4efe2', ground: '#f2ecde' }],
];
const ROW_X1 = 7.95;

function nyhavn(b, spans) {
  let x = ROW_X1 - ROW.reduce((s, h) => s + h[0], 0);
  ROW.forEach((h, i) => {
    const [w, floors, wall, type, extra] = h;
    const z = FACADE_Z + (((i * 37) % 5) - 2) * 0.018;
    house(b, x + w / 2, z, w, { floors, wall, type, seed: 31 + i * 7, ...extra });
    spans.push({ x0: x, x1: x + w, color: wall });
    x += w;
  });
}

// Lower streets behind Nyhavn: only their upper floors and roofs show.
function backRow(b) {
  const walls = [PAL.cream, '#e6c98f', PAL.white, '#d9b27c', '#e9d9b8', PAL.rose, '#cfd6d2'];
  const rng = mulberry(77);
  let x = -15.6;
  let i = 0;
  while (x < 7.9) {
    const w = 1.5 + rng() * 0.9;
    const skip = (x + w > 2.3 && x < 4.6) || (x + w > -5.0 && x < -3.9);
    if (!skip) {
      house(b, x + w / 2, -5.0 - rng() * 0.15, w, {
        floors: 3 + (i % 3 === 1 ? 1 : 0), fh: 0.38, wall: walls[i % walls.length], type: 'eaves', plain: true, d: 1.5, rh: 0.6,
        seed: 300 + i, tile: i % 4 === 2 ? PAL.tileDark : shade(PAL.tile, 0.95 + rng() * 0.14), cols: Math.round(w / 0.36), pipe: false,
        chim2: -0.3, noDormers: i % 2 === 0, dormers: [-w * 0.3, 0, w * 0.3],
      });
    }
    x += w;
    i++;
  }
}

// Frederik's Church (the Marble Church): the great verdigris dome over the rooftops.
function marbleChurch(b, x, z) {
  const S = new Sub(b, mat4([x, QUAY_Y, z]));
  S.add(G.box(1.6, 0.85, 1.6, { base: true }), '#cdc3ae', { to: '#efe7d6' });
  S.add(G.box(1.68, 0.06, 1.68, { base: true }), '#f4eddd', { at: [0, 0.85, 0] });
  S.add(G.cyl(0.6, 0.62, 0.5, 16, { base: true }), '#d6ccb7', { at: [0, 0.91, 0], to: '#f1eadb' });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    S.add(G.cyl(0.03, 0.034, 0.46, 6, { base: true }), '#f7f1e4', { at: [Math.cos(a) * 0.66, 0.92, Math.sin(a) * 0.66] });
  }
  S.add(G.cyl(0.72, 0.72, 0.055, 16, { base: true }), '#f4eddd', { at: [0, 1.4, 0] });
  S.add(G.dome(0.64, 16, 8), PAL.copper, { at: [0, 1.455, 0], scale: [1, 1.06, 1], to: PAL.copper2 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    S.add(G.torus(0.645, 0.012, 4, 10, Math.PI / 2), '#8fc3ae', { at: [0, 1.455, 0], rot: [0, a, 0], scale: [1, 1.06, 1] });
  }
  S.add(G.cyl(0.1, 0.12, 0.2, 8, { base: true }), '#efe7d6', { at: [0, 2.1, 0] });
  S.add(G.dome(0.12, 8, 5), PAL.copper, { at: [0, 2.3, 0], to: PAL.copper2 });
  S.add(G.sphere(0.04, 8, 6), PAL.gold, { at: [0, 2.45, 0], mat: 'paint' });
  S.rod([0, 2.45, 0], [0, 2.6, 0], 0.008, PAL.gold, { mat: 'paint' });
  S.rod([-0.035, 2.55, 0], [0.035, 2.55, 0], 0.008, PAL.gold, { mat: 'paint' });
}

// a slim brick church tower with a copper spire
function copperSpire(b, x, z) {
  const S = new Sub(b, mat4([x, QUAY_Y, z]));
  S.add(G.box(0.6, 1.6, 0.6, { base: true }), shade(PAL.brick, 0.85), { to: PAL.brick2 });
  S.add(G.box(0.66, 0.05, 0.66, { base: true }), '#e9dfca', { at: [0, 1.6, 0] });
  for (const [dx, dz, ry] of [[0, 0.305, 0], [-0.305, 0, -Math.PI / 2]]) {
    const F = S.child([dx, 0, dz], [0, ry, 0]);
    F.add(G.extrude(archPts(0.16, 0.36), 0.03), '#2a3038', { at: [0, 1.08, 0], mat: 'paint' });
    F.add(G.cyl(0.09, 0.09, 0.02, 12), '#f3ead2', { at: [0, 0.82, 0.005], rot: [Math.PI / 2, 0, 0] });
  }
  S.add(G.pyramid(0.66, 0.3), PAL.copper, { at: [0, 1.65, 0], to: PAL.copper2 });
  S.add(G.cone(0.17, 0.85, 8, { base: true }), PAL.copper, { at: [0, 1.82, 0], to: PAL.copper2 });
  S.add(G.sphere(0.035, 8, 6), PAL.gold, { at: [0, 2.69, 0], mat: 'paint' });
}

// The Church of Our Saviour. Local origin: centre of the tower base on the quay.
function saviour(b, x, z) {
  const S = new Sub(b, mat4([x, QUAY_Y, z]));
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
  for (const sx of [-1, 1]) {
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

// ---------- quays, harbour furniture ----------

function coping(b, x0, x1, z, y, hw, hh, color = PAL.granite) {
  const len = x1 - x0;
  const g = G.extrude([[-hw, 0], [hw, 0], [hw, hh * 0.55], [hw - 0.03, hh], [-hw + 0.03, hh], [-hw, hh * 0.55]], len);
  b.add(g, shade(color, 0.86), { at: [(x0 + x1) / 2, y, z], rot: [0, Math.PI / 2, 0], to: color });
  for (let x = Math.max(x0, -16) + 0.45; x < Math.min(x1, 30); x += 0.9) {
    b.add(G.box(0.014, hh + 0.004, hw * 2 + 0.004, { base: true }), shade(color, 0.72), { at: [x, y, z] });
  }
}

function quays(b) {
  const hq = QUAY_Y - 0.05;
  const cy = 0.05 + hq / 2;
  // Nyhavn quay
  const w1 = QUAY_X1 + 46;
  const cx1 = (QUAY_X1 - 46) / 2;
  b.add(G.box(w1, hq, 6.4), PAL.paving, { at: [cx1, cy, CANAL_Z0 - 3.2] });
  b.add(G.box(w1, hq, 0.04), PAL.stoneDark, { at: [cx1, cy, CANAL_Z0 + 0.012], to: '#b9b1a3' });
  b.add(G.box(0.04, hq, 6.4), PAL.stoneDark, { at: [QUAY_X1 + 0.012, cy, CANAL_Z0 - 3.2], to: '#b9b1a3' });
  for (const yy of [0.25, 0.37]) b.add(G.box(w1, 0.012, 0.012), '#8a8479', { at: [cx1, yy, CANAL_Z0 + 0.034] });
  b.add(G.box(w1, 0.06, 0.012), '#4f5a49', { at: [cx1, WATER_Y + 0.03, CANAL_Z0 + 0.035] });
  coping(b, -46, QUAY_X1 + 0.06, CANAL_Z0 - 0.06, QUAY_Y, 0.1, 0.05);
  b.add(G.box(0.2, 0.05, 6.3, { base: true }), PAL.granite, { at: [QUAY_X1 - 0.04, QUAY_Y, CANAL_Z0 - 3.2] });
  // darker cobbles between the kerb and the houses
  b.add(G.box(w1 - 0.3, 0.012, 0.6, { base: true }), '#b7ae9f', { at: [cx1, QUAY_Y, CANAL_Z0 - 0.48] });
  // timber fender piles
  for (let x = -15.2; x < QUAY_X1 - 0.2; x += 0.62) {
    b.add(G.cyl(0.028, 0.03, QUAY_Y - 0.02, 7, { base: true }), '#4a3a2e', { at: [x, 0.05, CANAL_Z0 + 0.05], to: '#8d745a' });
  }
  for (let z = CANAL_Z0 - 0.5; z > -7; z -= 0.62) {
    b.add(G.cyl(0.028, 0.03, QUAY_Y - 0.02, 7, { base: true }), '#4a3a2e', { at: [QUAY_X1 + 0.05, 0.05, z], to: '#8d745a' });
  }
  // iron ladders
  for (const x of [-1.25, 5.55, 9.9]) {
    b.add(rodGeo([x - 0.045, 0.1, CANAL_Z0 + 0.06], [x - 0.045, QUAY_Y + 0.12, CANAL_Z0 + 0.06], 0.008), PAL.iron);
    b.add(rodGeo([x + 0.045, 0.1, CANAL_Z0 + 0.06], [x + 0.045, QUAY_Y + 0.12, CANAL_Z0 + 0.06], 0.008), PAL.iron);
    for (let k = 0; k < 5; k++) b.add(G.box(0.09, 0.012, 0.012), PAL.iron, { at: [x, 0.17 + k * 0.075, CANAL_Z0 + 0.06] });
  }
  // mooring bollards and lantern posts on the promenade
  for (const x of [-8.1, -5.3, -2.3, 0.35, 2.35, 3.5, 5.15, 6.0, 7.95]) PROPS.bollard(b, x, CANAL_Z0 - 0.13, { y: QUAY_Y + 0.05, color: '#2b3036' });
  for (const x of [-9.4, -6.3, -3.2, -0.2, 2.9, 5.85, 8.38]) {
    b.add(G.cyl(0.014, 0.022, 0.62, 6, { base: true }), '#27382f', { at: [x, QUAY_Y, CANAL_Z0 - 0.3], mat: 'paint' });
    b.add(G.cyl(0.04, 0.026, 0.085, 6, { base: true }), '#fff3cf', { at: [x, QUAY_Y + 0.62, CANAL_Z0 - 0.3], mat: 'glow' });
    b.add(G.cone(0.055, 0.05, 6, { base: true }), '#27382f', { at: [x, QUAY_Y + 0.705, CANAL_Z0 - 0.3], mat: 'paint' });
  }

  // the near kerb of the harbour: heavy granite coping, bollards, life rings
  coping(b, -46, 60, CANAL_Z1 + 0.09, PAVE_H, 0.11, 0.1);
  for (let x = -14.5; x < 30; x += 2) PROPS.bollard(b, x, CANAL_Z1 + 0.1, { y: PAVE_H + 0.1, color: '#2b3036' });
  for (const x of [-3.5, 4.5, 10.5, 16.5]) {
    b.add(G.cyl(0.014, 0.014, 0.3, 6, { base: true }), '#c5283a', { at: [x, PAVE_H + 0.1, CANAL_Z1 + 0.1], mat: 'paint' });
    b.add(G.torus(0.055, 0.02, 5, 12), '#f26b3a', { at: [x, PAVE_H + 0.34, CANAL_Z1 + 0.115], mat: 'paint' });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.78;
      b.add(G.sphere(0.022, 6, 4), '#ffffff', { at: [x + Math.cos(a) * 0.055, PAVE_H + 0.34 + Math.sin(a) * 0.055, CANAL_Z1 + 0.116] });
    }
  }

  // the warehouse pier on the right
  const w2 = 60 - PIER_X0;
  const cx2 = (60 + PIER_X0) / 2;
  b.add(G.box(w2, hq, 3.1), PAL.paving, { at: [cx2, cy, -3.85] });
  b.add(G.box(w2, hq, 0.04), PAL.stoneDark, { at: [cx2, cy, -2.3 + 0.012], to: '#b9b1a3' });
  b.add(G.box(0.04, hq, 3.1), PAL.stoneDark, { at: [PIER_X0 - 0.012, cy, -3.85], to: '#b9b1a3' });
  b.add(G.box(0.012, 0.06, 3.1), '#4f5a49', { at: [PIER_X0 - 0.036, WATER_Y + 0.03, -3.85] });
  b.add(G.box(w2, 0.06, 0.012), '#4f5a49', { at: [cx2, WATER_Y + 0.03, -2.3 + 0.035] });
  coping(b, PIER_X0 - 0.06, 60, -2.36, QUAY_Y, 0.1, 0.05);
  b.add(G.box(0.2, 0.05, 3.0, { base: true }), PAL.granite, { at: [PIER_X0 + 0.04, QUAY_Y, -3.85] });
  for (let z = -2.6; z > -5.3; z -= 0.62) {
    b.add(G.cyl(0.028, 0.03, QUAY_Y - 0.02, 7, { base: true }), '#4a3a2e', { at: [PIER_X0 - 0.05, 0.05, z], to: '#8d745a' });
  }
  for (let x = PIER_X0 + 0.3; x < 30; x += 0.62) {
    b.add(G.cyl(0.028, 0.03, QUAY_Y - 0.02, 7, { base: true }), '#4a3a2e', { at: [x, 0.05, -2.3 + 0.05], to: '#8d745a' });
  }
  // old brick warehouses with hoist gables
  house(b, 20.75, -3.25, 4.7, { floors: 3, fh: 0.36, wall: '#a85a40', type: 'kvist', plain: true, d: 1.7, rh: 0.7, cols: 10, seed: 5, pipe: false, chim: 0.38, tile: PAL.tile });
  house(b, 25.6, -3.3, 4.6, { floors: 3, fh: 0.36, wall: '#dcae58', type: 'kvist', plain: true, d: 1.7, rh: 0.7, cols: 10, seed: 6, pipe: false, chim: -0.38, tile: PAL.tile });
  // harbour light at the pier head
  const L = new Sub(b, mat4([PIER_X0 + 0.5, QUAY_Y, -2.85]));
  L.add(G.cyl(0.2, 0.22, 0.06, 12, { base: true }), '#9d968b');
  const bands = ['#f4f1ea', '#c5283a', '#f4f1ea', '#c5283a', '#f4f1ea'];
  bands.forEach((c, i) => {
    const r0 = 0.15 - i * 0.012;
    L.add(G.cyl(r0 - 0.012, r0, 0.15, 12, { base: true }), c, { at: [0, 0.06 + i * 0.15, 0], mat: 'paint' });
  });
  L.add(G.cyl(0.14, 0.13, 0.025, 12, { base: true }), PAL.iron, { at: [0, 0.81, 0] });
  L.add(G.torus(0.135, 0.008, 4, 12), PAL.iron, { at: [0, 0.9, 0], rot: [Math.PI / 2, 0, 0] });
  L.add(G.cyl(0.065, 0.07, 0.14, 8, { base: true }), '#fff4c2', { at: [0, 0.835, 0], mat: 'glow' });
  L.add(G.cone(0.095, 0.1, 8, { base: true }), PAL.copper, { at: [0, 0.975, 0], to: PAL.copper2 });
  L.add(G.sphere(0.02, 6, 5), PAL.gold, { at: [0, 1.085, 0], mat: 'paint' });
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
  return { group, o, flagAt: [staffTop[0] + 0.01, staffTop[1] - 0.005, 0], ph: o.ph || 0 };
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

function buildWater(spans, boats) {
  const xs = [];
  for (let x = -46; x < -14; x += 4) xs.push(x);
  for (let i = 0; i <= 152; i++) xs.push(-14 + i * 0.25);
  for (let x = 28; x <= 60; x += 4) xs.push(x);
  const zs = [];
  for (let i = 0; i <= 28; i++) zs.push(WALL_Z + i * 0.25);
  const nx = xs.length;
  const nz = zs.length;
  const pos = new Float32Array(nx * nz * 3);
  const col = new Float32Array(nx * nz * 3);
  const nor = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2);
  const deep = new THREE.Color('#2a6d9c');
  const far = new THREE.Color('#86b9d6');
  const dark = new THREE.Color('#1c4257');
  const stone = new THREE.Color('#7b8a8c');
  const spanCols = spans.map((s) => ({ x0: s.x0, x1: s.x1, c: new THREE.Color(s.color).multiplyScalar(0.8) }));
  const hullCols = boats.map((bt) => ({ x: bt.o.x, z: bt.o.z, l: bt.o.L || 0.8, c: new THREE.Color('#16242e') }));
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
      if (x < QUAY_X1 + 0.2 && z > CANAL_Z0 - 0.01) {
        // the canal mirrors the quay wall and the painted facades above it
        const dz = z - CANAL_Z0;
        let rc = stone;
        for (const s of spanCols) {
          if (x >= s.x0 && x < s.x1) {
            rc = s.c;
            break;
          }
        }
        const streak = 0.78 + 0.22 * Math.sin(x * 19.0) * Math.sin(x * 7.3 + 1.1);
        const fade = Math.max(0, 1 - Math.max(0, dz - 0.25) / 1.45);
        out.lerp(rc, 0.66 * Math.pow(fade, 0.7) * streak * (x > QUAY_X1 - 0.3 ? 0.4 : 1));
        if (dz < 0.3) out.lerp(dark, (1 - dz / 0.3) * 0.6);
      } else {
        // shade under the quay walls
        const dq = Math.min(x > QUAY_X1 ? x - QUAY_X1 : 9, x < PIER_X0 ? PIER_X0 - x : 9, x > PIER_X0 ? Math.abs(z + 2.3) : 9);
        if (dq < 0.4) out.lerp(dark, (1 - dq / 0.4) * 0.5);
      }
      for (const hc of hullCols) {
        const dxh = Math.abs(x - hc.x) / (hc.l * 0.5);
        const dzh = z - hc.z;
        if (dxh < 1 && dzh > 0 && dzh < 0.75) out.lerp(hc.c, 0.55 * (1 - dxh * dxh) * (1 - dzh / 0.75));
      }
      const n = j * nx + i;
      pos[n * 3] = x;
      pos[n * 3 + 1] = WATER_Y;
      pos[n * 3 + 2] = z;
      col[n * 3] = out.r;
      col[n * 3 + 1] = out.g;
      col[n * 3 + 2] = out.b;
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
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.14, metalness: 0.3, normalMap: rippleNormals(), normalScale: new THREE.Vector2(0.5, 0.5), envMapIntensity: 1.5,
  }));
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- wind turbines ----------

function turbines(b) {
  const list = [];
  for (let i = 0; i < 6; i++) {
    const x = 11.3 + i * 1.72;
    const z = -5.3 - i * 0.31 - (i > 3 ? 0.1 : 0);
    const s = 1 - i * 0.055;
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
    [2.6, 2.7, -1.6, 2.2, 0.55, 0.42, 0.0],
    [5.4, 3.3, -2.0, 1.9, 0.7, -0.36, 2.1],
    [8.3, 2.2, -1.5, 1.5, 0.5, 0.5, 4.0],
    [12.2, 1.75, -1.8, 1.25, 0.7, -0.55, 1.0],
    [13.4, 2.5, -3.2, 2.3, 1.2, 0.33, 3.2],
    [15.8, 1.6, -2.2, 1.6, 0.8, 0.46, 5.1],
    [-2.5, 2.9, -1.7, 2.4, 0.6, -0.4, 0.7],
    [11.0, 3.4, -2.6, 1.4, 0.9, 0.6, 2.6],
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

// ---------- street dressing ----------

function linden(b, x, z, y, s = 1, seed = 1) {
  const rng = mulberry(seed * 13 + 5);
  b.add(G.cyl(0.15 * s, 0.15 * s, 0.008, 10, { base: true }), '#59554f', { at: [x, y, z] });
  b.add(G.cyl(0.028 * s, 0.045 * s, 0.56 * s, 6, { base: true }), '#5a4636', { at: [x, y, z], to: '#7a6350' });
  const leaf = shade(PAL.leaf, 0.92 + rng() * 0.16);
  b.add(G.ico(0.33 * s, 1), leaf, { at: [x, y + 0.86 * s, z], scale: [1, 1.2, 1], to: PAL.leaf2, mat: 'flat' });
  for (let i = 0; i < 4; i++) {
    const a = rng() * 6.28 + i * 1.57;
    b.add(G.ico(0.2 * s, 1), leaf, {
      at: [x + Math.cos(a) * 0.2 * s, y + (0.62 + rng() * 0.22) * s, z + Math.sin(a) * 0.2 * s],
      to: PAL.leaf2, mat: 'flat',
    });
  }
}

function slimLamp(b, x, z, y, dir = 1) {
  const c = '#3d444c';
  b.add(G.cyl(0.03, 0.036, 0.05, 8, { base: true }), c, { at: [x, y, z], mat: 'paint' });
  b.add(G.cyl(0.012, 0.018, 1.2, 6, { base: true }), c, { at: [x, y, z], mat: 'paint' });
  b.add(G.box(0.022, 0.02, 0.26), c, { at: [x, y + 1.2, z + dir * 0.11], mat: 'paint' });
  b.add(G.rbox(0.075, 0.024, 0.17, 0.01), c, { at: [x, y + 1.205, z + dir * 0.22], mat: 'paint' });
  b.add(G.box(0.052, 0.008, 0.13), '#fff7e2', { at: [x, y + 1.19, z + dir * 0.22], mat: 'glow' });
}

function bike(S, color, o = {}) {
  const R = 0.105;
  for (const wx of [-0.17, 0.17]) {
    S.add(G.torus(R, 0.011, 4, 12), '#23262b', { at: [wx, R, 0] });
    S.add(G.cyl(0.012, 0.012, 0.03, 6), '#b9bec4', { at: [wx, R, 0], rot: [Math.PI / 2, 0, 0] });
  }
  const bb = [-0.02, R + 0.005, 0];
  const seat = [-0.07, R + 0.165, 0];
  const head = [0.115, R + 0.175, 0];
  const rear = [-0.17, R, 0];
  const front = [0.17, R, 0];
  S.rod(rear, bb, 0.008, color, { seg: 4 });
  S.rod(bb, seat, 0.009, color, { seg: 4 });
  S.rod(seat, head, 0.009, color, { seg: 4 });
  S.rod(bb, head, 0.01, color, { seg: 4 });
  S.rod(rear, seat, 0.007, color, { seg: 4 });
  S.rod(head, front, 0.008, color, { seg: 4 });
  S.rod(seat, [-0.08, R + 0.215, 0], 0.006, '#b9bec4', { seg: 4 });
  S.add(G.box(0.075, 0.016, 0.034), '#2a2a2a', { at: [-0.085, R + 0.223, 0] });
  S.rod(head, [0.105, R + 0.235, 0], 0.006, '#b9bec4', { seg: 4 });
  S.rod([0.105, R + 0.235, -0.065], [0.105, R + 0.235, 0.065], 0.006, '#2a2a2a', { seg: 4 });
  S.add(G.box(0.16, 0.008, 0.02), shade(color, 0.8), { at: [-0.17, R * 2 + 0.012, 0] });
  if (o.basket) S.add(G.box(0.09, 0.07, 0.11), '#b88a55', { at: [0.2, R + 0.2, 0] });
}

function bikeRack(b, x0, x1, z, y, seed) {
  const rng = mulberry(seed);
  const colors = ['#2b2f36', '#c5283a', '#e9e2d0', '#2f7f86', '#2b2f36', '#3f6fb0', '#d98a2f', '#5b7a4a'];
  let i = 0;
  for (let x = x0; x <= x1 + 0.001; x += 0.3) {
    // a steel hoop
    b.add(rodGeo([x, y, z - 0.12], [x, y + 0.24, z - 0.12], 0.009), '#aab1b8', { mat: 'metal' });
    b.add(rodGeo([x, y, z + 0.12], [x, y + 0.24, z + 0.12], 0.009), '#aab1b8', { mat: 'metal' });
    b.add(rodGeo([x, y + 0.24, z - 0.125], [x, y + 0.24, z + 0.125], 0.009), '#aab1b8', { mat: 'metal' });
    if (rng() < 0.82) {
      const S = new Sub(b, mat4([x + 0.07, y, z + (rng() - 0.5) * 0.1], [0.1 * (rng() > 0.5 ? 1 : -1), Math.PI / 2 + (rng() - 0.5) * 0.2 + (i % 2 ? Math.PI : 0), 0]));
      bike(S, colors[Math.floor(rng() * colors.length)], { basket: rng() > 0.6 });
    }
    i++;
  }
}

// the Christiania cargo trike
function cargoBike(b, x, z, y, ry) {
  const S = new Sub(b, mat4([x, y, z], [0, ry, 0]));
  const R = 0.1;
  S.add(G.torus(R, 0.012, 4, 12), '#23262b', { at: [-0.24, R, 0] });
  for (const sz of [-1, 1]) S.add(G.torus(R, 0.012, 4, 12), '#23262b', { at: [0.2, R, sz * 0.15] });
  S.add(G.box(0.3, 0.17, 0.25, { base: true }), '#1f5f8a', { at: [0.2, 0.09, 0], to: '#3f86b5', mat: 'paint' });
  S.add(G.box(0.31, 0.02, 0.26, { base: true }), '#b98f5c', { at: [0.2, 0.26, 0] });
  S.add(G.box(0.2, 0.012, 0.012), '#f6f0e4', { at: [0.2, 0.18, 0.127] });
  const seat = [-0.12, R + 0.17, 0];
  S.rod([-0.24, R, 0], seat, 0.009, '#23262b', { seg: 4 });
  S.rod([-0.24, R, 0], [-0.02, R + 0.01, 0], 0.009, '#23262b', { seg: 4 });
  S.rod([-0.02, R + 0.01, 0], seat, 0.009, '#23262b', { seg: 4 });
  S.rod([-0.02, R + 0.01, 0], [0.06, R + 0.06, 0], 0.011, '#23262b', { seg: 4 });
  S.rod(seat, [0.04, R + 0.19, 0], 0.009, '#23262b', { seg: 4 });
  S.add(G.box(0.08, 0.018, 0.04), '#2a2a2a', { at: [-0.13, R + 0.225, 0] });
  S.rod(seat, [-0.125, R + 0.22, 0], 0.006, '#b9bec4', { seg: 4 });
  S.rod([0.04, R + 0.24, -0.12], [0.04, R + 0.24, 0.12], 0.007, '#b9bec4', { seg: 4 });
  S.rod([0.04, R + 0.19, 0], [0.04, R + 0.24, 0], 0.007, '#b9bec4', { seg: 4 });
}

function dressing(b, game) {
  const Y = PAVE_H;
  const rows = game.rows;
  let paveRun = 0;
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const z = r + 0.5;
    if (row.kind === 'safe' && row.style === 'grass') {
      // an avenue of lindens on the green median
      [-2.3, -4.7, -7.1, -9.5, 15.3, 17.7, 20.1, 22.5].forEach((x, i) => linden(b, x, z, Y, 1, r * 10 + i));
      const rng = mulberry(r * 91);
      for (let i = 0; i < 40; i++) {
        const x = rng() > 0.5 ? -1.3 - rng() * 9 : 14.3 + rng() * 9;
        b.add(G.ico(0.03, 0), ['#ffffff', '#f6d94a', '#f3b8c8'][i % 3], { at: [x, Y + 0.03, z + (rng() - 0.5) * 0.6], mat: 'flat' });
      }
      paveRun = 0;
    } else if (row.kind === 'safe' || row.kind === 'start') {
      const next = rows[r + 1];
      const wide = (next && (next.kind === 'safe' || next.kind === 'start')) || paveRun > 0;
      if (!wide) {
        // a narrow paved median: lamps and bollards
        [-1.5, -5.1, -8.7, 14.5, 18.1, 21.7].forEach((x, i) => slimLamp(b, x, z, Y, i % 2 ? 1 : -1));
        for (const x of [-2.7, -3.9, -6.3, -7.5, 15.7, 16.9, 19.3, 20.5]) PROPS.bollard(b, x, z, { y: Y });
      } else if (paveRun === 0) {
        // bicycle parking
        bikeRack(b, -4.55, -1.45, z - 0.05, Y, 11);
        bikeRack(b, 15.25, 17.65, z - 0.05, Y, 23);
        cargoBike(b, 14.6, z + 0.02, Y, Math.PI / 2 + 0.15);
        bikeRack(b, -8.6, -5.6, z - 0.05, Y, 37);
        bikeRack(b, 18.6, 21.6, z - 0.05, Y, 41);
      } else if (paveRun === 1) {
        PROPS.bench(b, -2.2, z + 0.1, { y: Y, color: '#2f5a3c' });
        PROPS.bench(b, 15.3, z + 0.1, { y: Y, color: '#2f5a3c' });
        PROPS.bench(b, -6.4, z + 0.1, { y: Y, color: '#2f5a3c' });
        PROPS.bench(b, 19.4, z + 0.1, { y: Y, color: '#2f5a3c' });
        [-3.8, -8.0, 16.9, 21.0].forEach((x, i) => linden(b, x, z + 0.05, Y, 0.95, r * 7 + i));
        slimLamp(b, -1.35, z + 0.2, Y, -1);
        slimLamp(b, 14.35, z + 0.2, Y, -1);
        // litter bins
        for (const x of [-2.85, 14.65]) {
          b.add(G.cyl(0.06, 0.05, 0.2, 8, { base: true }), '#2f5a3c', { at: [x, Y, z + 0.1], mat: 'paint' });
          b.add(G.cyl(0.065, 0.065, 0.02, 8, { base: true }), '#23262b', { at: [x, Y + 0.2, z + 0.1] });
        }
      } else {
        [-1.9, -4.4, -6.9, 14.9, 17.4, 19.9].forEach((x, i) => linden(b, x, z + 0.1, Y, 1, r * 5 + i));
      }
      paveRun++;
    } else {
      paveRun = 0;
    }
  }
  // the near pavement beyond the kerb
  [-3.2, -6.2, 16.2, 19.2].forEach((x, i) => {
    linden(b, x, 13.6, Y, 1.25, 60 + i);
    slimLamp(b, x + 1.4 * (x < 0 ? -1 : 1), 13.2, Y, -1);
  });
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
  skyline(21, -44, 12.5, 0.95, 1.7, 'rgba(169,196,219,0.75)', 0.14);
  skyline(22, -44, 11.2, 0.6, 1.2, 'rgba(142,172,198,0.8)', 0.1);

  // the Sound: a low far shore and the Øresund Bridge
  c.fillStyle = 'rgba(150,186,205,0.9)';
  c.beginPath();
  c.moveTo(sx(9), sy(0));
  c.lineTo(sx(10), sy(0.34));
  for (let x = 11; x <= 56; x += 1.5) c.lineTo(sx(x), sy(0.4 + Math.sin(x * 0.9) * 0.05 + Math.sin(x * 0.37) * 0.07));
  c.lineTo(sx(56), sy(0));
  c.fill();
  c.fillStyle = 'rgba(122,164,186,0.9)';
  c.beginPath();
  c.moveTo(sx(9.5), sy(0));
  for (let x = 9.5; x <= 56; x += 1.5) c.lineTo(sx(x), sy(0.2 + Math.sin(x * 1.3 + 1) * 0.035));
  c.lineTo(sx(56), sy(0));
  c.fill();
  c.strokeStyle = 'rgba(128,160,184,0.85)';
  c.fillStyle = 'rgba(128,160,184,0.85)';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(sx(13.5), sy(0.52));
  c.quadraticCurveTo(sx(20), sy(0.84), sx(26.5), sy(0.52));
  c.stroke();
  for (const x of [18.2, 21.8]) {
    c.fillRect(sx(x) - 2.5, sy(1.5), 5, sy(0.3) - sy(1.5));
    c.lineWidth = 1;
    for (let k = 1; k <= 5; k++) {
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(sx(x), sy(1.5 - k * 0.05));
        c.lineTo(sx(x + s * k * 0.3), sy(0.74 - Math.abs(x + s * k * 0.3 - 20) * 0.03));
        c.stroke();
      }
    }
  }
  for (let x = 14; x < 26.5; x += 0.8) c.fillRect(sx(x) - 1, sy(0.62), 2, sy(0.3) - sy(0.62));
  // distant sails
  c.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [x, s] of [[11.9, 0.16], [15.4, 0.12], [24.3, 0.15], [29, 0.12]]) {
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

  build(ctx) {
    const b = new Bake();
    const object = new THREE.Group();
    const spans = [];

    quays(b);
    nyhavn(b, spans);
    backRow(b);
    marbleChurch(b, 3.45, -6.0);
    copperSpire(b, -4.45, -5.6);
    saviour(b, 9.25, -3.2);
    spans.push({ x0: 8.77, x1: 9.73, color: PAL.brick });
    linden(b, 8.36, -2.75, QUAY_Y, 1.15, 3);
    linden(b, 10.05, -3.9, QUAY_Y, 1.2, 4);
    linden(b, 10.0, -5.3, QUAY_Y, 1.1, 5);
    mermaid(b, 12.15, -1.5);
    perchedGull(b, 12.66, WATER_Y + 0.17, -1.38, 0.9);
    perchedGull(b, 10.5, PAVE_H + 0.39, CANAL_Z1 + 0.1, -0.5);
    perchedGull(b, 3.5, QUAY_Y + 0.34, CANAL_Z0 - 0.13, 0.4);
    // channel buoys
    for (const [x, z, c] of [[14.2, -1.6, '#c5283a'], [16.3, -3.9, '#2f8f55'], [10.9, -3.6, '#c5283a']]) {
      b.add(G.cyl(0.035, 0.07, 0.11, 8, { base: true }), c, { at: [x, WATER_Y - 0.01, z], mat: 'paint' });
      b.add(G.cyl(0.012, 0.012, 0.14, 5, { base: true }), c, { at: [x, WATER_Y + 0.1, z], mat: 'paint' });
      b.add(G.sphere(0.022, 6, 5), '#fff4c2', { at: [x, WATER_Y + 0.25, z], mat: 'glow' });
    }
    linden(b, 18.6, -2.75, QUAY_Y, 1.0, 8);
    const wind = turbines(b);
    dressing(b, ctx.game);
    object.add(b.build());

    // moored ships of the veteran harbour, and a dinghy out on the water
    const boats = [
      makeBoat({ x: 1.35, z: CANAL_Z0 + 0.36, L: 1.9, B: 0.46, hull: '#23272d', strake: '#f1ead8', sail: '#a4553c', masts: [{ x: 0.3, h: 2.0, boom: 0.95 }, { x: -0.52, h: 1.45, boom: 0.5, pennant: '#f0bd3e' }], cabins: [{ x: -0.18, l: 0.34, h: 0.1 }], hatch: 0.55, bunting: true, ph: 0.3 }),
      makeBoat({ x: 4.3, z: CANAL_Z0 + 0.34, L: 1.45, B: 0.42, hull: '#8a2f2c', strake: '#f1ead8', sail: '#efe6d0', masts: [{ x: 0.16, h: 1.7, boom: 0.72 }], cabins: [{ x: -0.3, l: 0.3, h: 0.11 }], hatch: 0.42, ph: 1.9 }),
      makeBoat({ x: 6.95, z: CANAL_Z0 + 0.36, L: 1.75, B: 0.46, hull: '#27503f', strake: '#f0bd3e', sail: '#efe6d0', masts: [{ x: 0.28, h: 1.9, boom: 0.85 }, { x: -0.5, h: 1.35, boom: 0.45 }], cabins: [{ x: -0.17, l: 0.3, h: 0.1 }], hatch: 0.52, cabin: '#e2c79a', ph: 3.6 }),
      makeBoat({ x: -3.6, z: CANAL_Z0 + 0.36, L: 1.9, B: 0.46, hull: '#f1ead8', strake: '#2f4e7c', sail: '#a4553c', masts: [{ x: 0.3, h: 1.95, boom: 0.9 }, { x: -0.52, h: 1.4, boom: 0.5 }], cabins: [{ x: -0.18, l: 0.34, h: 0.1 }], hatch: 0.55, ph: 5.0 }),
      makeBoat({ x: -6.9, z: CANAL_Z0 + 0.34, L: 1.5, B: 0.42, hull: '#23272d', strake: '#c5283a', sail: '#efe6d0', masts: [{ x: 0.16, h: 1.7, boom: 0.72 }], cabins: [{ x: -0.3, l: 0.3, h: 0.11 }], hatch: 0.42, bunting: true, ph: 2.7 }),
    ];
    const dinghy = makeDinghy(15.2, -2.9, 0.5);
    const afloat = [...boats, dinghy];
    for (const bt of afloat) object.add(bt.group);

    object.add(buildWater(spans, boats));

    const flags = new Flags();
    for (const bt of boats) flags.add(bt.flagAt, 0.36, 0.26, { boat: bt.group, ph: bt.ph });
    // the Dannebrog on tall poles at the quay head and the pier
    const pole = (x, z, h) => {
      const pb = new Sub(b);
      pb.add(G.cyl(0.05, 0.06, 0.06, 8, { base: true }), '#9d968b', { at: [x, QUAY_Y, z] });
      pb.rod([x, QUAY_Y, z], [x, QUAY_Y + h, z], 0.02, '#f4f1ea', { r2: 0.011, seg: 6 });
      pb.add(G.sphere(0.03, 8, 6), PAL.gold, { at: [x, QUAY_Y + h + 0.02, z], mat: 'paint' });
      flags.add([x + 0.015, QUAY_Y + h - 0.02, z], 0.62, 0.46, { ph: x });
    };
    pole(10.12, -2.62, 2.15);
    pole(18.05, -2.62, 1.7);
    object.add(b.build());
    object.add(flags.build());
    object.add(wind.mesh);
    const birds = gulls();
    object.add(birds.mesh);

    const water = object.children.find((m) => m.material && m.material.normalMap);
    const ripple = water.material.normalMap;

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
      },
    };
  },
};
