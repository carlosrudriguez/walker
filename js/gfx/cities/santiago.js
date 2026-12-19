// Santiago de Chile: a crystal-clear winter morning after rain. In the band:
// the Palacio de La Moneda with the Bicentennial flag over the Plaza de la
// Ciudadania, Cerro San Cristobal with the Virgin, funicular, cable car and
// masts, the Gran Torre Costanera over its mall, the varied towers of
// Sanhattan with Titanium La Portada and the GAM, the Cathedral on the Plaza
// de Armas, Cerro Santa Lucia's castle terraces and the Torre Entel, and the
// snow-covered Andes behind everything.
//
// In the field (rebuilt for every screen shape): a look-both-ways warning painted
// at both kerbs of the two-way cycle track with paths through the grass
// median, arrows both ways on the track, puddles from last night's rain, worn
// paint and fallen plane leaves, and slim LED lamps in the hedge by the spots.

import { THREE, Bake, G, MAT, PROPS, canvasTex, facadeTex, flag, mulberry, col } from '../kit.js';
import { PAVE_H } from '../ground.js';
import { CENTER, GRID_W } from '../../world.js';
import { language, t } from '../../i18n.js';
import { mergeGeometries } from '../../../vendor/BufferGeometryUtils.js';

const Y = PAVE_H;
const PI = Math.PI;

// ---------- small helpers ----------

const C = (hex) => new THREE.Color(hex);
const mix = (a, b, k) => C(a).lerp(C(b), k);
const lerp = (a, b, k) => a + (b - a) * k;

// A box whose top (w1 x d1) differs from its bottom (w0 x d0), sitting on
// y = 0. `shift` moves the top sideways. Flat faces.
function taper(w0, d0, w1, d1, h, shift = [0, 0]) {
  const g = new THREE.BoxGeometry(w0, h, d0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) {
      p.setX(i, (p.getX(i) * w1) / w0 + shift[0]);
      p.setZ(i, (p.getZ(i) * d1) / d0 + shift[1]);
    }
  }
  g.translate(0, h / 2, 0);
  g.computeVertexNormals();
  return g;
}

// A box beam running from point p to point q.
function beam(p, q, w, t = w) {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const dz = q[2] - p[2];
  const g = new THREE.BoxGeometry(w, t, Math.hypot(dx, dy, dz));
  g.rotateX(-Math.atan2(dy, Math.hypot(dx, dz)));
  g.rotateY(Math.atan2(dx, dz));
  g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
  return g;
}

// A prism with flat faces (a cylinder with few sides, properly faceted).
function facet(g) {
  const n = g.index ? g.toNonIndexed() : g;
  n.computeVertexNormals();
  return n;
}

// The four textured walls of a box, pushed into `list` for one merged mesh.
// `bay` is the world width of one window bay; `cols` how many bays the texture holds.
function wallBox(list, w, h, d, at, bay, o = {}) {
  const [x, y, z] = at;
  const cols = o.cols || 4;
  const v0 = o.v0 || 0;
  const v1 = o.v1 === undefined ? 1 : o.v1;
  const faces = o.faces || 'fblr';
  const add = (len, px, pz, ry) => {
    const g = new THREE.PlaneGeometry(len, h);
    const uv = g.attributes.uv;
    const n = Math.max(1, Math.round(len / bay)) / cols;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n, v0 + uv.getY(i) * (v1 - v0));
    g.rotateY(ry);
    g.translate(x + px, y + h / 2, z + pz);
    list.push(g);
  };
  if (faces.includes('f')) add(w, 0, d / 2, 0);
  if (faces.includes('b')) add(w, 0, -d / 2, PI);
  if (faces.includes('r')) add(d, w / 2, 0, PI / 2);
  if (faces.includes('l')) add(d, -w / 2, 0, -PI / 2);
}

function texMesh(list, map) {
  const mesh = new THREE.Mesh(mergeGeometries(list, false), new THREE.MeshStandardMaterial({ map, roughness: 0.88 }));
  for (const g of list) g.dispose();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Faceted terrain from a height function. Triangles on flat ground are left out.
// height(x, z, rng) is the height above the plaza; colour(cx, h, cz, ny, rng, out).
function terrainGeo(o) {
  const { x0, x1, z0, z1, nx, nz, height, colour } = o;
  const rng = mulberry(o.seed || 1);
  const jit = o.jitter === undefined ? 0.3 : o.jitter;
  const dx = (x1 - x0) / nx;
  const dz = (z1 - z0) / nz;
  const P = new Float32Array((nx + 1) * (nz + 1) * 3);
  const up = new Uint8Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      let x = x0 + i * dx;
      let z = z0 + j * dz;
      if (i > 0 && i < nx) x += (rng() - 0.5) * 2 * jit * dx;
      if (j > 0 && j < nz) z += (rng() - 0.5) * 2 * jit * dz;
      const h = height(x, z, rng);
      const n = j * (nx + 1) + i;
      P[n * 3] = x;
      P[n * 3 + 1] = h > 0 ? Y + h : Y - 0.03;
      P[n * 3 + 2] = z;
      up[n] = h > 0 ? 1 : 0;
    }
  }
  const pos = [];
  const cols = [];
  const out = new THREE.Color();
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const tri = (a, b, c) => {
    if (!up[a] && !up[b] && !up[c]) return;
    va.fromArray(P, a * 3);
    vb.fromArray(P, b * 3);
    vc.fromArray(P, c * 3);
    nrm.copy(vb).sub(va).cross(vc.clone().sub(va)).normalize();
    pos.push(va.x, va.y, va.z, vb.x, vb.y, vb.z, vc.x, vc.y, vc.z);
    colour((va.x + vb.x + vc.x) / 3, (va.y + vb.y + vc.y) / 3 - Y, (va.z + vb.z + vc.z) / 3, nrm, rng, out);
    for (let k = 0; k < 3; k++) cols.push(out.r, out.g, out.b);
  };
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      const b = a + 1;
      const c = a + nx + 1;
      const d = c + 1;
      if ((i + j) % 2) {
        tri(a, c, b);
        tri(b, c, d);
      } else {
        tri(a, c, d);
        tri(a, d, b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return g;
}

// ---------- the landscape ----------

// Cerro San Cristobal: height above the plaza, <= 0 outside the hill.
const SUMMIT = { x: 4.75, z: -5.0, h: 2.3 };
function hillH(x, z) {
  const a = Math.exp(-(((x - 4.75) / 2.0) ** 2 + ((z + 5.0) / 1.0) ** 2));
  const s = Math.exp(-(((x - 7.4) / 1.6) ** 2 + ((z + 5.5) / 0.85) ** 2));
  const w = Math.exp(-(((x - 2.1) / 1.3) ** 2 + ((z + 5.3) / 0.8) ** 2));
  return Math.min(SUMMIT.h, 2.62 * a + 1.25 * s + 0.95 * w - 0.16);
}

function makeAndes() {
  const rng = mulberry(4471);
  const peaks = [];
  for (let x = -17; x < 31; x += 1.05 + rng() * 0.95) {
    // a lower, snowless saddle behind the hill so the white Virgin stands out
    const dip = 1 - 0.42 * Math.exp(-(((x - 4.75) / 1.5) ** 2));
    peaks.push({ x, z: -7.05 + (rng() - 0.5) * 0.4, h: (1.75 + rng() * 0.62) * dip, r: 1.5 + rng() * 0.9, k: 0.62 });
  }
  for (let x = -17; x < 31; x += 1.3 + rng() * 1.3) {
    peaks.push({ x, z: -6.2 + (rng() - 0.5) * 0.3, h: 0.5 + rng() * 0.5, r: 1.1 + rng() * 0.8, k: 0.8 });
  }
  for (const p of peaks) p.ph = rng() * 6;
  return (x, z) => {
    let h = 0;
    for (const p of peaks) {
      const ex = (x - p.x) / p.r;
      if (ex > 1 || ex < -1) continue;
      const ez = Math.max(0, z - p.z) / (p.r * p.k);
      const d = Math.sqrt(ex * ex + ez * ez);
      if (d < 1) {
        // ridges running down from the summit, with gullies between them
        const a = Math.atan2(ez, ex);
        const ridge = 0.5 + 0.5 * Math.cos(a * 5 + p.ph);
        h = Math.max(h, p.h * Math.pow(1 - d, 1.12) * (1 - 0.22 * (1 - ridge) * Math.min(1, d * 2.5)));
      }
    }
    return h;
  };
}

function buildTerrain() {
  const andes = makeAndes();
  const rockLo = C('#56609a');
  const rockHi = C('#8089ba');
  const foot = C('#7d8468');
  const snow = C('#f6f9ff');
  const range = terrainGeo({
    x0: -17, x1: 31, z0: -7.5, z1: -5.0, nx: 260, nz: 14, seed: 77, jitter: 0.34,
    height: (x, z, rng) => {
      const h = andes(x, z);
      return h > 0.04 ? h + (rng() - 0.5) * 0.12 * Math.min(1, h) : 0;
    },
    colour: (cx, h, cz, n, rng, out) => {
      const line = 1.34 + Math.sin(cx * 1.9) * 0.08 + Math.sin(cx * 0.6 + 1) * 0.08;
      if (h > line + (n.y > 0.62 ? -0.14 : 0.1)) {
        out.copy(snow).multiplyScalar(0.95 + rng() * 0.05);
      } else if (h < 0.5) {
        out.copy(foot).lerp(rockLo, Math.max(0, h / 0.5)).multiplyScalar(0.94 + rng() * 0.12);
      } else {
        out.copy(rockLo).lerp(rockHi, Math.min(1, (h - 0.5) / 0.9)).multiplyScalar(0.92 + rng() * 0.16);
      }
    },
  });
  const gLo = C('#3f7742');
  const gHi = C('#86ad55');
  const gDry = C('#a9a765');
  const hill = terrainGeo({
    x0: -0.4, x1: 10.6, z0: -7.3, z1: -3.1, nx: 34, nz: 13, seed: 21, jitter: 0.3,
    height: (x, z, rng) => {
      const h = hillH(x, z);
      if (h <= 0) return 0;
      const flat = h >= SUMMIT.h - 0.001;
      return h + (flat ? 0 : (rng() - 0.5) * 0.11 * Math.min(1, h * 2));
    },
    colour: (cx, h, cz, n, rng, out) => {
      out.copy(gLo).lerp(gHi, Math.min(1, h / 2.0));
      if (n.y < 0.62 && rng() > 0.45) out.lerp(gDry, 0.5);
      out.multiplyScalar(0.9 + rng() * 0.2);
    },
  });
  const rock = C('#9b8a6f');
  const lucia = terrainGeo({
    x0: -8.6, x1: -4.8, z0: -6.6, z1: -4.1, nx: 18, nz: 11, seed: 33, jitter: 0.3,
    height: (x, z) => {
      const h = luciaH(x, z);
      return h > 0.02 ? h : 0;
    },
    colour: (cx, h, cz, n, rng, out) => {
      out.copy(gLo).lerp(gHi, Math.min(1, h / 1.4));
      if (n.y < 0.7 || rng() > 0.7) out.lerp(rock, 0.6);
      out.multiplyScalar(0.9 + rng() * 0.2);
    },
  });
  const mesh = new THREE.Mesh(mergeGeometries([range, hill, lucia], false), MAT.flat);
  range.dispose();
  hill.dispose();
  lucia.dispose();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- textures ----------

function palaceTex() {
  const map = canvasTex(512, 256, (c) => {
    c.scale(2, 2);
    const w = 256;
    const h = 128;
    c.fillStyle = '#f2eee4';
    c.fillRect(0, 0, w, h);
    // rusticated ground floor
    c.fillStyle = '#e3ded1';
    c.fillRect(0, 70, w, 58);
    c.fillStyle = 'rgba(110,102,88,0.28)';
    for (let y = 78; y < 128; y += 9) c.fillRect(0, y, w, 1.5);
    c.fillStyle = '#cfc9bb';
    c.fillRect(0, 120, w, 8);
    // string course and entablature
    c.fillStyle = '#fcfaf5';
    c.fillRect(0, 65, w, 6);
    c.fillStyle = 'rgba(90,84,74,0.4)';
    c.fillRect(0, 71, w, 2);
    c.fillStyle = '#fcfaf5';
    c.fillRect(0, 0, w, 9);
    c.fillStyle = 'rgba(90,84,74,0.35)';
    c.fillRect(0, 9, w, 2);
    for (let k = 0; k < 4; k++) {
      const x = k * 64;
      // pilaster
      c.fillStyle = '#fbf8f1';
      c.fillRect(x, 11, 10, 54);
      c.fillStyle = 'rgba(90,84,74,0.26)';
      c.fillRect(x + 10, 11, 2, 54);
      c.fillStyle = '#fcfaf5';
      c.fillRect(x - 1, 11, 13, 4);
      // upper window with pediment
      c.fillStyle = '#fcfaf5';
      c.fillRect(x + 22, 24, 30, 40);
      c.beginPath();
      c.moveTo(x + 19, 25);
      c.lineTo(x + 55, 25);
      c.lineTo(x + 37, 14);
      c.fill();
      c.fillStyle = 'rgba(90,84,74,0.3)';
      c.fillRect(x + 20, 25, 34, 1.5);
      c.fillStyle = '#39475a';
      c.fillRect(x + 26, 29, 22, 33);
      c.fillStyle = 'rgba(255,255,255,0.2)';
      c.fillRect(x + 26, 29, 22, 11);
      c.fillStyle = '#e9e5da';
      c.fillRect(x + 36, 29, 2, 33);
      c.fillRect(x + 26, 44, 22, 2);
      // ground-floor window
      c.fillStyle = '#f4f1e8';
      c.fillRect(x + 24, 81, 26, 34);
      c.fillStyle = '#36414f';
      c.fillRect(x + 27, 84, 20, 29);
      c.fillStyle = '#d9d4c8';
      c.fillRect(x + 36, 84, 2, 29);
      c.fillRect(x + 27, 97, 20, 2);
      // keystone over the ground-floor window, iron balconet on the upper one
      c.fillStyle = '#fbf8f1';
      c.beginPath();
      c.moveTo(x + 33, 78);
      c.lineTo(x + 41, 78);
      c.lineTo(x + 39.5, 86);
      c.lineTo(x + 34.5, 86);
      c.fill();
      c.fillStyle = 'rgba(40,44,50,0.75)';
      c.fillRect(x + 24, 55, 26, 1.2);
      for (let i = 0; i < 9; i++) c.fillRect(x + 24.5 + i * 3.1, 55, 0.8, 7);
      c.fillRect(x + 24, 61.5, 26, 1);
    }
    // dentils under the cornice
    c.fillStyle = 'rgba(90,84,74,0.3)';
    for (let x = 0; x < w; x += 4) c.fillRect(x, 6, 2, 3);
  });
  map.wrapS = THREE.RepeatWrapping;
  return map;
}

// ---------- buildings ----------

// A stone or stucco city block with textured walls, plinth, cornice and a real roof.
function block(b, walls, x, z, w, h, d, o = {}) {
  const trim = o.trim || '#f4f0e6';
  const ph = 0.07;
  b.add(G.box(w + 0.07, ph, d + 0.07, { base: true }), o.plinth || '#a39c8e', { at: [x, Y, z] });
  wallBox(walls, w, h, d, [x, Y + ph, z], o.bay || 0.24, { v1: o.v1, cols: o.cols });
  const top = Y + ph + h;
  b.add(G.box(w + 0.08, 0.04, d + 0.08, { base: true }), trim, { at: [x, top, z] });
  if (o.roof === 'hip') {
    b.add(taper(w + 0.02, d + 0.02, Math.max(0.05, w - d * 0.85), 0.03, o.pitch || 0.22), o.tile || '#b06a52', {
      at: [x, top + 0.04, z], to: o.tile2 || '#cf8f73', mat: 'flat',
    });
    return top + 0.04 + (o.pitch || 0.22);
  }
  // flat roof behind a parapet
  const p = 0.07;
  b.add(G.box(w + 0.02, p, 0.04, { base: true }), trim, { at: [x, top + 0.04, z + d / 2 - 0.01] });
  b.add(G.box(w + 0.02, p, 0.04, { base: true }), trim, { at: [x, top + 0.04, z - d / 2 + 0.01] });
  b.add(G.box(0.04, p, d + 0.02, { base: true }), trim, { at: [x - w / 2 + 0.01, top + 0.04, z] });
  b.add(G.box(0.04, p, d + 0.02, { base: true }), trim, { at: [x + w / 2 - 0.01, top + 0.04, z] });
  b.add(G.box(w - 0.04, 0.02, d - 0.04, { base: true }), o.deck || '#a9a49b', { at: [x, top + 0.04, z] });
  const rng = mulberry(Math.round(x * 31 + z * 17 + 99));
  // stair hut, tanks and plant
  b.add(G.rbox(Math.min(0.34, w * 0.4), 0.14, Math.min(0.26, d * 0.4), 0.02, { base: true }), '#e2ddd2', {
    at: [x + (rng() - 0.5) * w * 0.4, top + 0.06, z - d * 0.15],
  });
  b.add(G.cyl(0.05, 0.05, 0.1, 8, { base: true }), '#c8ccd0', { at: [x - w * 0.3, top + 0.06, z + d * 0.18], mat: 'metal' });
  b.add(G.box(0.12, 0.06, 0.09, { base: true }), '#cfd3d6', { at: [x + w * 0.28, top + 0.06, z + d * 0.2], mat: 'metal' });
  return top + 0.11;
}

// A glass office tower: lobby plinth, a tapering curtain-wall shaft (square,
// or chamfered on the corners) and one of several crowns.
function glassTower(b, q, x, z, o) {
  const { w, d, h } = o;
  const k = o.taper === undefined ? 0.94 : o.taper;
  const fin = o.fin || '#eef3f7';
  // lobby
  b.add(G.rbox(w + 0.12, 0.08, d + 0.12, 0.02, { base: true }), '#c9cdd0', { at: [x, Y, z] });
  b.add(G.box(w * 0.92, 0.2, d * 0.92, { base: true }), '#1c3550', { at: [x, Y + 0.08, z], mat: 'glass' });
  b.add(G.rbox(w + 0.07, 0.05, d + 0.07, 0.02, { base: true }), fin, { at: [x, Y + 0.28, z] });
  for (let i = 0; i < 5; i++) b.add(G.box(0.02, 0.2, 0.02, { base: true }), fin, { at: [x - w * 0.4 + i * w * 0.2, Y + 0.08, z + d * 0.46 + 0.01] });
  const y0 = Y + 0.33;
  const pts = o.chamfer ? chamferPts(x, z, w, d, o.chamfer) : rectPts(x, z, w, d);
  glassPrism(q, b, o.strip === undefined ? CW.ribbon : o.strip, pts, x, z, y0, h, k, { bay: o.bay || 0.1, fh: o.fh || 0.085, lo: o.lo || '#a9b8c6', hi: o.hi || '#ffffff' });
  // corner fins
  if (!o.chamfer) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.add(taper(0.03, 0.03, 0.03, 0.03, h + 0.02, [(sx * w * (k - 1)) / 2, (sz * d * (k - 1)) / 2]), fin, {
          at: [x + (sx * w) / 2, y0, z + (sz * d) / 2], mat: 'paint',
        });
      }
    }
  }
  const lo = o.clo || '#2f6fae';
  const hi = o.chi || '#9fd2f0';
  const top = y0 + h;
  const tw = w * k;
  const td = d * k;
  if (o.crown === 'step') {
    b.add(G.box(tw + 0.05, 0.05, td + 0.05, { base: true }), fin, { at: [x, top, z] });
    b.add(taper(tw * 0.72, td * 0.72, tw * 0.68, td * 0.68, 0.34), mix(lo, hi, 0.7), { at: [x, top + 0.05, z], to: hi, mat: 'glass' });
    b.add(G.box(tw * 0.72 + 0.04, 0.04, td * 0.72 + 0.04, { base: true }), fin, { at: [x, top + 0.39, z] });
    b.add(taper(tw * 0.4, td * 0.4, tw * 0.36, td * 0.36, 0.24), mix(lo, hi, 0.85), { at: [x, top + 0.43, z], to: hi, mat: 'glass' });
    b.add(G.cyl(0.012, 0.018, 0.4, 6, { base: true }), '#e8edf0', { at: [x, top + 0.67, z], mat: 'metal' });
    return;
  }
  if (o.crown === 'slant') {
    // a sloping glass wedge between two white blades
    b.add(G.box(tw + 0.05, 0.05, td + 0.05, { base: true }), fin, { at: [x, top, z] });
    const g = G.extrude([[-tw / 2, 0], [tw / 2, 0], [tw / 2, 0.14], [-tw / 2, 0.5]], td * 0.9);
    b.add(g, mix(lo, hi, 0.8), { at: [x, top + 0.05, z], to: '#d5ecfa', mat: 'glass' });
    for (const sz of [-1, 1]) {
      b.add(G.extrude([[-tw / 2 - 0.02, 0], [tw / 2 + 0.02, 0], [tw / 2 + 0.02, 0.2], [-tw / 2 - 0.02, 0.58]], 0.035), fin, {
        at: [x, top + 0.05, z + (sz * td) / 2], mat: 'paint',
      });
    }
    return;
  }
  // frame crown: a white portal frame around a recessed plant deck
  b.add(G.box(tw + 0.05, 0.05, td + 0.05, { base: true }), fin, { at: [x, top, z] });
  b.add(G.box(tw * 0.8, 0.16, td * 0.8, { base: true }), '#4d6f8e', { at: [x, top + 0.05, z], to: '#7f9db6', mat: 'glass' });
  for (const sx of [-1, 1]) b.add(G.box(0.04, 0.24, td + 0.04, { base: true }), fin, { at: [x + (sx * tw) / 2, top + 0.05, z], mat: 'paint' });
  b.add(G.box(tw + 0.08, 0.04, td + 0.04, { base: true }), fin, { at: [x, top + 0.29, z], mat: 'paint' });
  b.add(G.box(tw * 0.6, 0.03, td * 0.5, { base: true }), '#aab3ba', { at: [x, top + 0.21, z], mat: 'metal' });
}

// Gran Torre Costanera: four gently tapering glass faces that rise past the
// roof into an open lattice crown, with recessed corners between them.
function costanera(b, q, cx, cz) {
  const H = 5.16; // top of the crown above the pavement
  const ROOF = 4.6;
  const wAt = (y) => {
    const t = y / H;
    return 0.96 - 0.13 * t - 0.29 * t * t;
  };
  const coreLo = '#173f73';
  const coreHi = '#5a98cc';
  const rotK = (k, p) => {
    const a = (k * PI) / 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [cx + p[0] * c + p[2] * s, Y + p[1], cz - p[0] * s + p[2] * c];
  };
  const cuts = [0, 0.6, 1.2, 1.8, 2.4, 3.0, 3.5, 4.0, ROOF];
  for (let i = 0; i < cuts.length - 1; i++) {
    const ya = cuts[i];
    const yb = cuts[i + 1];
    const wa = wAt(ya);
    const wb = wAt(yb);
    // the dark core shows in the notched corners
    b.add(taper(wa * 0.86, wa * 0.86, wb * 0.86, wb * 0.86, yb - ya).translate(0, ya, 0), mix(coreLo, coreHi, ya / ROOF), {
      at: [cx, Y, cz], to: mix(coreLo, coreHi, yb / ROOF), mat: 'glass',
    });
    for (let k = 0; k < 4; k++) {
      // the four faces: a fine curtain wall, slightly proud of the core
      curtain(q, CW.cost,
        rotK(k, [-wa * 0.36, ya, wa / 2]), rotK(k, [wa * 0.36, ya, wa / 2]),
        rotK(k, [-wb * 0.36, yb, wb / 2]), rotK(k, [wb * 0.36, yb, wb / 2]),
        0.075, 12, mix('#9fb4c8', '#ffffff', ya / ROOF), mix('#9fb4c8', '#ffffff', yb / ROOF), ya / 0.075);
      // the face's side returns into the notch
      for (const s of [-1, 1]) {
        const e = taper(0.03, wa * 0.07 + 0.01, 0.03, wb * 0.07 + 0.01, yb - ya, [(s * (wb - wa) * 0.72) / 2, (wb - wa) / 2 - ((wb - wa) * 0.07) / 2]).translate((s * wa * 0.72) / 2, ya, wa / 2 - (wa * 0.07) / 2);
        b.add(e, '#e6f1f9', { at: [cx, Y, cz], rot: [0, (k * PI) / 2, 0], mat: 'paint' });
      }
    }
  }
  // roof inside the crown
  const wr = wAt(ROOF);
  b.add(G.box(wr * 0.9, 0.04, wr * 0.9, { base: true }), '#dfe7ee', { at: [cx, Y + ROOF, cz] });
  b.add(G.box(wr * 0.5, 0.2, wr * 0.5, { base: true }), '#7f97ad', { at: [cx, Y + ROOF + 0.04, cz], to: '#a9bccd', mat: 'metal' });
  // the lattice crown: the four faces continue as open steelwork
  const steel = '#b7cfe2';
  const wt = wAt(H);
  for (let k = 0; k < 4; k++) {
    const opts = { at: [cx, Y, cz], rot: [0, (k * PI) / 2, 0], mat: 'paint' };
    for (let i = 0; i <= 6; i++) {
      const u = i / 6 - 0.5;
      b.add(beam([u * wr * 0.72, ROOF, wr / 2 - 0.015], [u * wt * 0.72, H, wt / 2 - 0.015], i % 3 ? 0.018 : 0.028), steel, opts);
    }
    for (let j = 1; j <= 3; j++) {
      const y = lerp(ROOF, H, j / 3);
      const w = wAt(y);
      b.add(G.box(w * 0.72 + 0.03, 0.022, 0.028).translate(0, y, w / 2 - 0.015), j === 3 ? '#e6f1f9' : steel, opts);
    }
    // diagonal bracing in every panel of the lattice
    for (let j = 0; j < 3; j++) {
      const ya = lerp(ROOF, H, j / 3);
      const yb = lerp(ROOF, H, (j + 1) / 3);
      const wa = wAt(ya) * 0.72;
      const wb = wAt(yb) * 0.72;
      for (let i = 0; i < 6; i++) {
        const ua = i / 6 - 0.5;
        const ub = (i + 1) / 6 - 0.5;
        const flip = (i + j) % 2;
        b.add(beam([(flip ? ub : ua) * wa, ya, wAt(ya) / 2 - 0.015], [(flip ? ua : ub) * wb, yb, wAt(yb) / 2 - 0.015], 0.012), steel, opts);
      }
    }
    // pale glass behind the lower lattice
    const g = taper(wr * 0.7, 0.012, lerp(wr, wt, 0.62) * 0.7, 0.012, (H - ROOF) * 0.62, [0, (lerp(wr, wt, 0.62) - wr) / 2]).translate(0, ROOF, wr / 2 - 0.035);
    b.add(g, '#8fc4ea', { ...opts, mat: 'glass', to: '#cfe9fa' });
  }
  b.add(G.cyl(0.012, 0.02, 0.5, 6, { base: true }), '#eef3f7', { at: [cx + 0.06, Y + ROOF + 0.24, cz - 0.05], mat: 'metal' });
}

// Titanium La Portada: a broad glass slab with a bulging face and a curved top.
function titanium(b, x, z) {
  const HS = 2.95; // shoulder height
  const RISE = 0.46;
  const hw0 = 0.5;
  const arc = (hw) => {
    const pts = [[-hw, 0], [hw, 0]];
    for (let i = 0; i <= 12; i++) {
      const px = hw - (2 * hw * i) / 12;
      pts.push([px, HS + RISE * Math.sqrt(Math.max(0, 1 - (px / (hw0 * 1.04)) ** 2))]);
    }
    return pts;
  };
  b.add(G.rbox(1.5, 0.1, 1.0, 0.03, { base: true }), '#c9cdd0', { at: [x, Y, z] });
  b.add(G.box(1.2, 0.22, 0.72, { base: true }), '#1c3550', { at: [x, Y + 0.1, z], mat: 'glass' });
  b.add(G.rbox(1.36, 0.06, 0.86, 0.02, { base: true }), '#eef3f7', { at: [x, Y + 0.32, z] });
  const y0 = Y + 0.38;
  const layers = [[hw0, 0.46, '#2f78aa', '#93c9e6'], [0.37, 0.58, '#3684b6', '#a4d5ee'], [0.2, 0.66, '#3d8fc0', '#b6e0f4']];
  for (const [hw, dep, lo, hi] of layers) b.add(G.extrude(arc(hw), dep), lo, { at: [x, y0, z], to: hi, mat: 'glass' });
  for (let y = 0.2; y < HS; y += 0.21) {
    b.add(G.box(hw0 * 2 + 0.012, 0.026, 0.46 + 0.012), '#d6e8f3', { at: [x, y0 + y, z] });
    b.add(G.box(0.74 + 0.012, 0.026, 0.58 + 0.012), '#d6e8f3', { at: [x, y0 + y, z] });
    b.add(G.box(0.4 + 0.012, 0.026, 0.66 + 0.012), '#d6e8f3', { at: [x, y0 + y, z] });
  }
  // vertical mullions over the stepped glass of both broad faces
  for (const [a0, a1, dep] of [[0.37, 0.5, 0.46], [0.2, 0.37, 0.58], [-0.2, 0.2, 0.66]]) {
    for (const s of a0 < 0 ? [1] : [-1, 1]) {
      for (let u = a0 + 0.04; u < a1 - 0.01; u += 0.065) {
        const hgt = HS + RISE * Math.sqrt(Math.max(0, 1 - (u / (hw0 * 1.04)) ** 2)) - 0.04;
        for (const f of [-1, 1]) b.add(G.box(0.012, hgt, 0.012, { base: true }), '#d6e8f3', { at: [x + s * u, y0, z + f * (dep / 2 + 0.004)] });
      }
    }
  }
  // the titanium blades on the narrow ends, and the mast
  for (const s of [-1, 1]) {
    b.add(G.rbox(0.06, HS + 0.2, 0.56, 0.02, { base: true }), '#d5dde4', { at: [x + s * (hw0 + 0.035), y0, z], to: '#f3f6f8', mat: 'metal' });
    for (let i = 0; i < 6; i++) {
      const ya = y0 + 0.15 + i * 0.47;
      b.add(beam([x + s * (hw0 + 0.07), ya, z - 0.24], [x + s * (hw0 + 0.07), ya + 0.45, z + 0.24], 0.022), '#f5f7f9', { mat: 'paint' });
    }
  }
  b.add(G.cyl(0.012, 0.022, 0.55, 6, { base: true }), '#eef3f7', { at: [x, y0 + HS + RISE - 0.02, z], mat: 'metal' });
}

// A round glass tower with a ring crown and a helipad.
function roundTower(b, q, x, z, r, h, strip) {
  b.add(G.cyl(r + 0.1, r + 0.12, 0.08, 20, { base: true }), '#c9cdd0', { at: [x, Y, z] });
  b.add(G.cyl(r * 0.92, r * 0.92, 0.2, 20, { base: true }), '#1c3550', { at: [x, Y + 0.08, z], mat: 'glass' });
  b.add(G.cyl(r + 0.05, r + 0.05, 0.05, 20, { base: true }), '#eef3f7', { at: [x, Y + 0.28, z] });
  const y0 = Y + 0.33;
  glassPrism(q, b, strip, roundPts(x, z, r, 18), x, z, y0, h, 0.95, { bay: 0.09, fh: 0.08, lo: '#a9b8c6', hi: '#ffffff' });
  b.add(G.cyl(r * 0.95 + 0.04, r * 0.95 + 0.04, 0.06, 20, { base: true }), '#eef3f7', { at: [x, y0 + h, z] });
  b.add(G.cyl(r * 0.7, r * 0.74, 0.16, 20, { base: true }), '#5d82a4', { at: [x, y0 + h + 0.06, z], to: '#8fb1cc', mat: 'glass' });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    b.add(G.box(0.02, 0.16, 0.02, { base: true }), '#eef3f7', { at: [x + Math.cos(a) * r * 0.75, y0 + h + 0.06, z + Math.sin(a) * r * 0.75] });
  }
  b.add(G.cyl(r * 0.8, r * 0.8, 0.03, 20, { base: true }), '#e4e8ea', { at: [x, y0 + h + 0.22, z] });
  b.add(G.torus(r * 0.5, 0.012, 4, 20), '#d9483a', { at: [x, y0 + h + 0.255, z], rot: [PI / 2, 0, 0] });
  b.add(G.box(r * 0.3, 0.004, 0.03), '#f4f4f4', { at: [x, y0 + h + 0.253, z] });
}

// Palacio de La Moneda: a long, low, white neoclassical block around two
// courtyards, with a taller central pavilion and a balustrade.
function moneda(b, walls, cx, zf) {
  const W = 5.4;
  const D = 1.7;
  const H = 0.74;
  const rd = 0.46; // depth of each range
  const zc = zf - D / 2;
  const stone = '#f5f1e8';
  const trim = '#fdfbf6';
  const tile = '#b46e56';
  const tile2 = '#d09478';
  const ph = 0.07;
  b.add(G.box(W + 0.16, ph, D + 0.16, { base: true }), '#b5ae9f', { at: [cx, Y, zc], to: '#cbc4b6' });
  const y0 = Y + ph;
  const ranges = [
    [cx, zf - rd / 2, W, rd],
    [cx, zf - D + rd / 2, W, rd],
    [cx - W / 2 + rd / 2, zc, rd, D - rd * 2],
    [cx + W / 2 - rd / 2, zc, rd, D - rd * 2],
  ];
  wallBox(walls, W, H, rd, [cx, y0, zf - rd / 2], 0.3);
  wallBox(walls, W, H, rd, [cx, y0, zf - D + rd / 2], 0.3);
  wallBox(walls, rd, H, D - rd * 2, [cx - W / 2 + rd / 2, y0, zc], 0.3, { faces: 'lr' });
  wallBox(walls, rd, H, D - rd * 2, [cx + W / 2 - rd / 2, y0, zc], 0.3, { faces: 'lr' });
  const top = y0 + H;
  // relief on the front: pilasters on the upper floor, quoins at the corners
  for (let i = 0; i <= 18; i += 2) {
    const px = cx - W / 2 + i * 0.3 + 0.023;
    if (Math.abs(px - cx) < 0.8) continue;
    b.add(G.box(0.04, H * 0.53, 0.025, { base: true }), '#fbf8f1', { at: [px, y0 + H * 0.45, zf + 0.012] });
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      b.add(G.box(i % 2 ? 0.08 : 0.12, H / 6 - 0.012, 0.03, { base: true }), '#e9e4d8', { at: [cx + s * (W / 2 - 0.04), y0 + (i * H) / 6, zf + 0.014] });
      b.add(G.box(0.03, H / 6 - 0.012, i % 2 ? 0.08 : 0.12, { base: true }), '#e9e4d8', { at: [cx + s * (W / 2 + 0.014), y0 + (i * H) / 6, zf - 0.04] });
    }
  }
  for (const [x, z, w, d] of ranges) {
    b.add(G.box(w + 0.07, 0.045, d + 0.07, { base: true }), trim, { at: [x, top, z] });
    const along = w > d;
    const rw = w - 0.1;
    const rdp = d - 0.1;
    // low tiled roof behind the balustrade
    b.add(taper(rw, rdp, along ? rw - 0.2 : 0.05, along ? 0.05 : rdp - 0.2, 0.11), tile, { at: [x, top + 0.045, z], to: tile2, mat: 'flat' });
  }
  // balustrade with pedestals and urns around the outside
  const rail = (x0, x1, z0, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.round(len / 0.3);
    b.add(beam([x0, top + 0.075, z0], [x1, top + 0.075, z1], 0.035, 0.06), stone, {});
    b.add(beam([x0, top + 0.11, z0], [x1, top + 0.11, z1], 0.05, 0.016), trim, {});
    for (let i = 0; i <= n; i++) {
      const px = lerp(x0, x1, i / n);
      const pz = lerp(z0, z1, i / n);
      b.add(G.box(0.06, 0.1, 0.06, { base: true }), trim, { at: [px, top + 0.045, pz] });
      if (i % 2 === 0) b.add(G.sphere(0.028, 6, 5), trim, { at: [px, top + 0.165, pz] });
    }
  };
  const xl = cx - W / 2;
  const xr = cx + W / 2;
  rail(xl, cx - 0.82, zf, zf);
  rail(cx + 0.82, xr, zf, zf);
  rail(xl, xr, zf - D, zf - D);
  rail(xl, xl, zf - D, zf);
  rail(xr, xr, zf - D, zf);

  // central pavilion: rusticated base with an arched gate, a giant order of
  // columns over a balcony, a deep entablature and an attic
  const PW = 1.5;
  const PH = 1.02;
  const pz = zf + 0.1; // its front
  const pd = D + 0.1;
  const pzc = pz - pd / 2;
  wallBox(walls, PW, PH, pd, [cx, y0, pzc], 0.3, { v1: 1 });
  // projecting gate block
  b.add(G.box(1.02, 0.36, 0.14, { base: true }), '#e6e1d5', { at: [cx, y0, pz + 0.07], to: stone });
  for (let i = 0; i < 4; i++) b.add(G.box(1.03, 0.012, 0.145), '#bfb8a8', { at: [cx, y0 + 0.07 + i * 0.075, pz + 0.07] });
  const arch = G.extrude([[-0.1, 0], [0.1, 0], [0.1, 0.17], [0.07, 0.24], [0, 0.27], [-0.07, 0.24], [-0.1, 0.17]], 0.03);
  b.add(arch, '#3a2f28', { at: [cx, y0, pz + 0.135] });
  for (const s of [-1, 1]) b.add(G.box(0.1, 0.2, 0.03, { base: true }), '#39475a', { at: [cx + s * 0.32, y0 + 0.08, pz + 0.135] });
  // balcony
  b.add(G.box(1.1, 0.035, 0.2, { base: true }), trim, { at: [cx, y0 + 0.36, pz + 0.08] });
  b.add(G.box(1.08, 0.05, 0.02, { base: true }), stone, { at: [cx, y0 + 0.395, pz + 0.165] });
  // columns
  for (const u of [-0.47, -0.33, -0.14, 0.14, 0.33, 0.47]) {
    b.add(G.cyl(0.028, 0.034, 0.5, 10, { base: true }), trim, { at: [cx + u, y0 + 0.395, pz + 0.07] });
    b.add(G.box(0.085, 0.03, 0.085, { base: true }), trim, { at: [cx + u, y0 + 0.895, pz + 0.07] });
  }
  // entablature, cornice and attic
  const ptop = y0 + PH;
  b.add(G.box(1.14, 0.1, 0.22, { base: true }), stone, { at: [cx, y0 + 0.92, pz + 0.06] });
  b.add(G.box(PW + 0.1, 0.05, pd + 0.1, { base: true }), trim, { at: [cx, ptop, pzc] });
  b.add(G.box(1.2, 0.05, 0.3, { base: true }), trim, { at: [cx, ptop, pz + 0.05] });
  b.add(G.box(0.9, 0.2, 0.3, { base: true }), stone, { at: [cx, ptop + 0.05, pz - 0.12], to: trim });
  b.add(G.box(0.98, 0.035, 0.36, { base: true }), trim, { at: [cx, ptop + 0.25, pz - 0.12] });
  // coat of arms on the attic
  b.add(G.cyl(0.06, 0.06, 0.02, 12), '#b9a36a', { at: [cx, ptop + 0.15, pz + 0.035], rot: [PI / 2, 0, 0], mat: 'metal' });
  // pavilion roof
  b.add(taper(PW - 0.06, pd - 0.5, PW - 0.5, 0.2, 0.14), tile, { at: [cx, ptop + 0.05, pzc - 0.2], to: tile2, mat: 'flat' });
  const prail = (x0, x1, z0, z1) => {
    b.add(beam([x0, ptop + 0.085, z0], [x1, ptop + 0.085, z1], 0.035, 0.07), stone, {});
    b.add(beam([x0, ptop + 0.125, z0], [x1, ptop + 0.125, z1], 0.05, 0.016), trim, {});
  };
  prail(cx - PW / 2, cx - PW / 2, pz - pd, pz);
  prail(cx + PW / 2, cx + PW / 2, pz - pd, pz);
  prail(cx - PW / 2, cx + PW / 2, pz - pd, pz - pd);
  prail(cx - PW / 2, cx - 0.5, pz, pz);
  prail(cx + 0.5, cx + PW / 2, pz, pz);
  for (const s of [-1, 1]) {
    b.add(G.box(0.07, 0.15, 0.07, { base: true }), trim, { at: [cx + (s * PW) / 2, ptop + 0.05, pz] });
    b.add(G.sphere(0.035, 8, 6), trim, { at: [cx + (s * PW) / 2, ptop + 0.225, pz] });
  }

  // the two courtyards: gravel, a fountain, and orange trees
  for (const s of [-1, 1]) {
    const qx = cx + s * (PW / 2 + (W / 2 - rd - PW / 2) / 2);
    const qw = W / 2 - rd - PW / 2;
    b.add(G.box(qw, 0.02, D - rd * 2, { base: true }), '#d9cfb8', { at: [qx, y0, zc] });
    b.add(G.cyl(0.13, 0.14, 0.05, 12, { base: true }), '#cfc8b8', { at: [qx, y0 + 0.02, zc] });
    b.add(G.cyl(0.1, 0.1, 0.02, 12, { base: true }), '#5fa8cf', { at: [qx, y0 + 0.06, zc], mat: 'glass' });
    for (const [ux, uz] of [[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.2], [0.4, 0.2], [-0.22, 0], [0.22, 0]]) {
      const tx = qx + ux * qw * 0.9;
      const tz = zc + uz * 1.3;
      b.add(G.cyl(0.012, 0.016, 0.14, 5, { base: true }), '#6b4a32', { at: [tx, y0 + 0.02, tz] });
      b.add(G.ico(0.1, 1), '#3f7f3f', { at: [tx, y0 + 0.22, tz], to: '#74aa52', mat: 'flat' });
      b.add(G.ico(0.022, 0), '#f08a24', { at: [tx + 0.07, y0 + 0.24, tz + 0.06], mat: 'flat' });
      b.add(G.ico(0.022, 0), '#f08a24', { at: [tx - 0.05, y0 + 0.27, tz + 0.07], mat: 'flat' });
    }
  }
  return { top: ptop + 0.285, pz };
}

// The Virgin on Cerro San Cristobal: white statue on a tall stepped pedestal.
function virgin(b, x, y, z) {
  const white = '#f7f6f1';
  b.add(G.cyl(0.46, 0.5, 0.06, 14, { base: true }), '#d8d1c2', { at: [x, y - 0.02, z] });
  b.add(G.cyl(0.3, 0.33, 0.06, 12, { base: true }), '#e6e0d4', { at: [x, y + 0.04, z] });
  b.add(facet(G.cyl(0.2, 0.24, 0.08, 8, { base: true })), '#ebe7dd', { at: [x, y + 0.1, z], mat: 'flat' });
  b.add(facet(G.cyl(0.125, 0.17, 0.32, 8, { base: true })), '#e9e5db', { at: [x, y + 0.18, z], to: white, mat: 'flat' });
  b.add(facet(G.cyl(0.16, 0.13, 0.04, 8, { base: true })), white, { at: [x, y + 0.5, z], mat: 'flat' });
  const sy = y + 0.54;
  const robe = G.lathe([[0.001, 0], [0.105, 0], [0.11, 0.05], [0.085, 0.24], [0.07, 0.38], [0.085, 0.45], [0.05, 0.5], [0.001, 0.52]], 12);
  b.add(robe, '#e9e8e2', { at: [x, sy, z], to: '#ffffff' });
  b.add(G.sphere(0.047, 10, 8), white, { at: [x, sy + 0.55, z] });
  b.add(G.sphere(0.056, 10, 8), white, { at: [x, sy + 0.55, z - 0.018], scale: [1, 1.05, 0.9] });
  for (const s of [-1, 1]) {
    b.add(G.cyl(0.016, 0.026, 0.2, 6), white, { at: [x + s * 0.125, sy + 0.37, z + 0.03], rot: [0.3, 0, s * 0.75] });
  }
  b.add(G.torus(0.065, 0.008, 4, 14), '#e2b84a', { at: [x, sy + 0.62, z - 0.01], rot: [PI / 2 - 0.25, 0, 0], mat: 'metal' });
}

// A red and white lattice radio mast.
function mast(b, x, y, z, h) {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const r0 = lerp(0.07, 0.018, i / n);
    const r1 = lerp(0.07, 0.018, (i + 1) / n);
    b.add(facet(G.cyl(r1, r0, h / n, 4, { base: true })), i % 2 ? '#f4f2ee' : '#d8402f', { at: [x, y + (i * h) / n, z], rot: [0, PI / 4, 0], mat: 'flat' });
  }
  b.add(G.cyl(0.006, 0.006, 0.22, 4, { base: true }), '#e8e8e8', { at: [x, y + h, z], mat: 'metal' });
  b.add(G.cyl(0.07, 0.07, 0.012, 8), '#e8e8e8', { at: [x + 0.05, y + h * 0.7, z + 0.04], rot: [PI / 2, 0, 0.3] });
}

// Torre Entel: the concrete telecom tower of the old centre.
function entel(b, x, z) {
  b.add(G.rbox(0.95, 0.4, 0.75, 0.03, { base: true }), '#d5cdbd', { at: [x, Y, z], to: '#e6e0d2' });
  b.add(G.box(0.8, 0.14, 0.77, { base: true }), '#46586c', { at: [x, Y + 0.16, z], mat: 'glass' });
  b.add(G.cyl(0.1, 0.15, 2.25, 12, { base: true }), '#c9c2b3', { at: [x, Y + 0.4, z], to: '#e9e4d8' });
  let y = Y + 1.95;
  for (const [r, c] of [[0.3, '#dcd6c9'], [0.36, '#e6e1d5'], [0.33, '#dcd6c9'], [0.25, '#e6e1d5']]) {
    b.add(G.cyl(r, r * 0.78, 0.06, 14, { base: true }), '#bdb6a6', { at: [x, y, z] });
    b.add(G.cyl(r, r, 0.05, 14, { base: true }), c, { at: [x, y + 0.06, z] });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2 + r * 9;
      b.add(G.cyl(0.05, 0.05, 0.02, 8), '#f4f4f0', { at: [x + Math.cos(a) * (r - 0.02), y + 0.16, z + Math.sin(a) * (r - 0.02)], rot: [PI / 2, 0, -a + PI / 2] });
    }
    y += 0.2;
  }
  b.add(G.cyl(0.05, 0.08, 0.3, 10, { base: true }), '#d6cfc1', { at: [x, y - 0.05, z] });
  mast(b, x, y + 0.25, z, 0.55);
  return y + 0.25 + 0.55 + 0.2;
}

// Iglesia de San Francisco: the red colonial church with its clock tower.
function church(b, x, z) {
  const red = '#a9483a';
  const red2 = '#c5604c';
  const stone = '#eee6d6';
  const tile = '#9c5642';
  b.add(G.box(1.1, 0.06, 1.75, { base: true }), '#b5ae9f', { at: [x, Y, z - 0.75] });
  // nave and aisles
  b.add(G.box(0.56, 0.62, 1.5, { base: true }), red, { at: [x, Y + 0.06, z - 0.8], to: red2 });
  b.add(G.prism(0.64, 0.24, 1.54), tile, { at: [x, Y + 0.68, z - 0.8], to: '#c27a60', mat: 'flat' });
  for (const s of [-1, 1]) {
    b.add(G.box(0.24, 0.36, 1.5, { base: true }), red, { at: [x + s * 0.4, Y + 0.06, z - 0.8], to: red2 });
    b.add(G.extrude([[0, 0], [0.28, 0], [0, 0.14]], 1.54), tile, { at: [x + s * 0.28, Y + 0.42, z - 0.8], scale: [s, 1, 1], to: '#c27a60', mat: 'flat' });
    for (let i = 0; i < 4; i++) {
      b.add(G.box(0.012, 0.16, 0.1), '#3b3a44', { at: [x + s * 0.522, Y + 0.25, z - 0.3 - i * 0.34] });
    }
  }
  // facade
  b.add(G.box(1.06, 0.5, 0.08, { base: true }), red, { at: [x, Y + 0.06, z - 0.02], to: red2 });
  b.add(G.box(1.1, 0.04, 0.12, { base: true }), stone, { at: [x, Y + 0.56, z - 0.02] });
  const door = G.extrude([[-0.08, 0], [0.08, 0], [0.08, 0.16], [0, 0.24], [-0.08, 0.16]], 0.03);
  b.add(door, '#4a3024', { at: [x, Y + 0.06, z + 0.025] });
  for (const s of [-1, 1]) b.add(G.box(0.04, 0.5, 0.04, { base: true }), stone, { at: [x + s * 0.52, Y + 0.06, z + 0.02] });
  // tower
  b.add(G.box(0.4, 0.75, 0.4, { base: true }), red, { at: [x, Y + 0.6, z - 0.22], to: red2 });
  b.add(G.box(0.46, 0.04, 0.46, { base: true }), stone, { at: [x, Y + 1.35, z - 0.22] });
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) b.add(G.box(0.045, 0.75, 0.045, { base: true }), stone, { at: [x + s * 0.2, Y + 0.6, z - 0.22 + t * 0.2] });
  }
  b.add(G.cyl(0.085, 0.085, 0.02, 14), '#fbf8ee', { at: [x, Y + 1.1, z - 0.012], rot: [PI / 2, 0, 0] });
  b.add(G.cyl(0.085, 0.085, 0.02, 14), '#fbf8ee', { at: [x - 0.208, Y + 1.1, z - 0.22], rot: [0, 0, PI / 2] });
  b.add(G.box(0.012, 0.06, 0.012), '#2c2c30', { at: [x, Y + 1.125, z + 0.002] });
  b.add(G.box(0.045, 0.012, 0.012), '#2c2c30', { at: [x + 0.02, Y + 1.1, z + 0.002] });
  b.add(facet(G.cyl(0.19, 0.19, 0.3, 8, { base: true })), '#7d3a30', { at: [x, Y + 1.39, z - 0.22], to: red, mat: 'flat' });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2;
    b.add(G.box(0.07, 0.18, 0.02), '#33303a', { at: [x + Math.sin(a) * 0.178, Y + 1.54, z - 0.22 + Math.cos(a) * 0.178], rot: [0, a, 0] });
  }
  b.add(G.cyl(0.22, 0.22, 0.035, 8, { base: true }), stone, { at: [x, Y + 1.69, z - 0.22] });
  b.add(facet(G.cone(0.2, 0.42, 8, { base: true })), '#4d5a5c', { at: [x, Y + 1.725, z - 0.22], to: '#7c8b8a', mat: 'flat' });
  b.add(G.box(0.014, 0.16, 0.014, { base: true }), '#d9b24a', { at: [x, Y + 2.13, z - 0.22], mat: 'metal' });
  b.add(G.box(0.08, 0.014, 0.014), '#d9b24a', { at: [x, Y + 2.24, z - 0.22], mat: 'metal' });
}

// ---------- curtain walls ----------

// One atlas, 512 x 1024, carries the glass of every tower: four strips, each
// eight bays wide and eight floors tall, that tile sideways.
//   0 Costanera: fine silver mullions and floor lines over blue panels
//   1 ribbon:    white spandrel bands between ribbons of dark glass
//   2 fins:      deep blue glass behind close white vertical fins
//   3 grid:      green-blue panes in a pale aluminium grid
const CW = { cost: 0, ribbon: 1, fins: 2, grid: 3 };
let curtainCache = null;
function curtainTex() {
  if (curtainCache) return curtainCache;
  curtainCache = canvasTex(512, 1024, (c) => {
    const rng = mulberry(7707);
    const strip = (s, fn) => {
      c.save();
      c.translate(0, s * 256);
      c.beginPath();
      c.rect(0, 0, 512, 256);
      c.clip();
      fn();
      c.restore();
    };
    const sheen = (x, y, w, h, a) => {
      const g = c.createLinearGradient(x, y, x + w * 0.6, y + h);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
    };
    strip(0, () => {
      c.fillStyle = '#3f7fb6';
      c.fillRect(0, 0, 512, 256);
      for (let f = 0; f < 8; f++) {
        for (let k = 0; k < 16; k++) {
          const t = rng();
          c.fillStyle = `hsl(${203 + rng() * 9}, ${48 + rng() * 14}%, ${36 + t * 24}%)`;
          c.fillRect(k * 32, f * 32, 32, 32);
          sheen(k * 32, f * 32, 32, 32, 0.12 + t * 0.2);
        }
      }
      c.fillStyle = '#e1edf6';
      for (let k = 0; k <= 16; k++) c.fillRect(k * 32 - 1.5, 0, 3, 256);
      for (let f = 0; f <= 8; f++) c.fillRect(0, f * 32 - 2, 512, 4);
      c.fillStyle = 'rgba(30,60,90,0.35)';
      for (let f = 0; f < 8; f++) c.fillRect(0, f * 32 + 2, 512, 1.5);
    });
    strip(1, () => {
      c.fillStyle = '#f0f2f2';
      c.fillRect(0, 0, 512, 256);
      for (let f = 0; f < 8; f++) {
        const y = f * 32 + 9;
        c.fillStyle = '#24465f';
        c.fillRect(0, y, 512, 21);
        for (let k = 0; k < 32; k++) sheen(k * 16, y, 16, 21, 0.06 + rng() * 0.22);
        c.fillStyle = '#c9d2d8';
        for (let k = 0; k <= 32; k++) c.fillRect(k * 16 - 1, y, 2, 21);
        c.fillStyle = 'rgba(0,0,0,0.18)';
        c.fillRect(0, y, 512, 2);
      }
    });
    strip(2, () => {
      c.fillStyle = '#21507e';
      c.fillRect(0, 0, 512, 256);
      for (let f = 0; f < 8; f++) for (let k = 0; k < 8; k++) sheen(k * 64, f * 32, 64, 32, 0.08 + rng() * 0.22);
      c.fillStyle = 'rgba(200,220,235,0.6)';
      for (let f = 0; f <= 8; f++) c.fillRect(0, f * 32 - 1, 512, 2);
      for (let k = 0; k <= 32; k++) {
        c.fillStyle = '#f4f6f7';
        c.fillRect(k * 16 - 2, 0, 4, 256);
        c.fillStyle = 'rgba(10,30,50,0.35)';
        c.fillRect(k * 16 + 2, 0, 2, 256);
      }
    });
    strip(3, () => {
      c.fillStyle = '#d5dade';
      c.fillRect(0, 0, 512, 256);
      for (let f = 0; f < 8; f++) {
        for (let k = 0; k < 8; k++) {
          const t = rng();
          c.fillStyle = `hsl(${176 + rng() * 14}, ${30 + rng() * 12}%, ${30 + t * 16}%)`;
          c.fillRect(k * 64 + 5, f * 32 + 4, 54, 24);
          sheen(k * 64 + 5, f * 32 + 4, 54, 24, 0.1 + t * 0.25);
          c.fillStyle = 'rgba(215,222,226,0.9)';
          c.fillRect(k * 64 + 31, f * 32 + 4, 2, 24);
        }
      }
      c.fillStyle = 'rgba(0,0,0,0.12)';
      for (let f = 0; f < 8; f++) c.fillRect(0, f * 32 + 28, 512, 2);
    });
  });
  curtainCache.wrapS = THREE.RepeatWrapping;
  return curtainCache;
}

const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// One face of curtain wall from the bottom edge L0-R0 up to the top edge L1-R1
// (left and right as seen from outside), cut every eight floors so that the
// strip can be reused up the height. fh is the floor height, nb the bays across.
function curtain(q, s, L0, R0, L1, R1, fh, nb, lo, hi, f0 = 0) {
  const floors = (L1[1] - L0[1]) / fh;
  const vb = 1 - (s + 1) / 4 + 2 / 1024;
  const vh = 1 / 4 - 4 / 1024;
  const u1 = nb / 8;
  const cLo = C(lo);
  const cHi = C(hi);
  let a = 0;
  while (a < floors - 1e-4) {
    const ph = (f0 + a) % 8;
    const e = Math.min(floors, a + (8 - ph));
    const t0 = a / floors;
    const t1 = e / floors;
    q.quad(lerp3(L0, L1, t0), lerp3(R0, R1, t0), lerp3(R0, R1, t1), lerp3(L0, L1, t1), 0, vb + (vh * ph) / 8, u1, vb + (vh * (ph + e - a)) / 8, cLo.clone().lerp(cHi, t0), cLo.clone().lerp(cHi, t1));
    a = e;
  }
}

// Plans as rings of [x, z] points: front-left first, going round to the right.
const rectPts = (x, z, w, d) => [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]];
const chamferPts = (x, z, w, d, k) => [
  [x - w / 2 + k, z + d / 2], [x + w / 2 - k, z + d / 2], [x + w / 2, z + d / 2 - k], [x + w / 2, z - d / 2 + k],
  [x + w / 2 - k, z - d / 2], [x - w / 2 + k, z - d / 2], [x - w / 2, z - d / 2 + k], [x - w / 2, z + d / 2 - k],
];
const roundPts = (x, z, r, n = 16) => Array.from({ length: n }, (_, i) => {
  const a = PI * 0.75 - (i / n) * PI * 2;
  return [x + Math.cos(a) * r, z + Math.sin(a) * r];
});

// A flat polygon lid over a ring of points, at height y.
function lid(pts, y) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))));
  g.rotateX(-PI / 2);
  g.translate(0, y, 0);
  return g;
}

// A glass shaft over a plan, shrinking by k towards the top about (cx, cz).
function glassPrism(q, b, s, pts, cx, cz, y0, h, k, o) {
  const top = pts.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    const len = Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]);
    curtain(q, s, [pts[i][0], y0, pts[i][1]], [pts[j][0], y0, pts[j][1]], [top[i][0], y0 + h, top[i][1]], [top[j][0], y0 + h, top[j][1]], o.fh, Math.max(1, Math.round(len / o.bay)), o.lo, o.hi);
  }
  b.add(lid(top, y0 + h - 0.01), '#9aa6b0', {});
  return top;
}

// ---------- the old centre ----------

// The Metropolitan Cathedral on the Plaza de Armas: a pale stone front between
// two towers with open belfries and copper cupolas, a giant order and pediment,
// a long nave under a grey roof and a lantern over the crossing.
function cathedral(b, x, zf) {
  const stone = '#d6c9ae';
  const hi = '#efe6d3';
  const trim = '#f8f2e4';
  const dark = '#3b3631';
  const copper = '#6f9e8e';
  const W = 2.3;
  const D = 2.0;
  const zc = zf - D / 2;
  b.add(G.box(W + 0.24, 0.06, D + 0.2, { base: true }), '#b9b09f', { at: [x, Y, zc] });
  for (let i = 0; i < 3; i++) b.add(G.box(1.2 - i * 0.08, 0.025, 0.1, { base: true }), '#cfc6b4', { at: [x, Y + 0.06 + i * 0.025, zf + 0.22 - i * 0.07] });
  const y0 = Y + 0.06;
  // nave and aisles
  b.add(G.box(1.0, 1.0, D - 0.2, { base: true }), stone, { at: [x, y0, zc - 0.1], to: hi });
  b.add(G.prism(1.08, 0.3, D - 0.15), '#7e8a8d', { at: [x, y0 + 1.0, zc - 0.1], to: '#a7b2b3', mat: 'flat' });
  for (const s of [-1, 1]) {
    b.add(G.box(0.62, 0.68, D - 0.3, { base: true }), stone, { at: [x + s * 0.8, y0, zc - 0.15], to: hi });
    b.add(G.box(0.66, 0.04, D - 0.26, { base: true }), trim, { at: [x + s * 0.8, y0 + 0.68, zc - 0.15] });
    b.add(G.extrude([[0, 0], [0.6, 0], [0, 0.18]], D - 0.3), '#7e8a8d', { at: [x + s * 0.5, y0 + 0.72, zc - 0.15], scale: [s, 1, 1], to: '#a7b2b3', mat: 'flat' });
    // clerestory and aisle windows down the sides
    for (let i = 0; i < 5; i++) {
      const wz = zf - 0.55 - i * 0.28;
      b.add(G.box(0.012, 0.2, 0.08), dark, { at: [x + s * 1.112, y0 + 0.38, wz] });
      b.add(G.box(0.012, 0.16, 0.07), dark, { at: [x + s * 0.502, y0 + 0.86, wz] });
    }
  }
  // lantern over the crossing
  const lx = zf - D + 0.55;
  b.add(facet(G.cyl(0.2, 0.22, 0.22, 8, { base: true })), stone, { at: [x, y0 + 1.15, lx], to: hi, mat: 'flat' });
  b.add(G.dome(0.21, 12, 6), copper, { at: [x, y0 + 1.37, lx], scale: [1, 1.2, 1], mat: 'flat' });
  b.add(G.cyl(0.04, 0.05, 0.12, 8, { base: true }), trim, { at: [x, y0 + 1.62, lx] });
  // the front: a giant order between the towers, entablature and pediment
  const fz = zf;
  b.add(G.box(1.2, 1.02, 0.14, { base: true }), stone, { at: [x, y0, fz - 0.05], to: hi });
  for (const u of [-0.48, -0.2, 0.2, 0.48]) {
    b.add(G.box(0.08, 0.05, 0.08, { base: true }), trim, { at: [x + u, y0, fz + 0.06] });
    b.add(G.cyl(0.032, 0.038, 0.78, 10, { base: true }), trim, { at: [x + u, y0 + 0.05, fz + 0.06] });
    b.add(G.box(0.085, 0.035, 0.085, { base: true }), trim, { at: [x + u, y0 + 0.83, fz + 0.06] });
  }
  b.add(G.box(1.26, 0.1, 0.2, { base: true }), trim, { at: [x, y0 + 0.865, fz + 0.03] });
  b.add(G.box(1.32, 0.03, 0.24, { base: true }), trim, { at: [x, y0 + 0.965, fz + 0.03] });
  b.add(G.extrude([[-0.66, 0], [0.66, 0], [0, 0.3]], 0.2), hi, { at: [x, y0 + 0.995, fz + 0.03] });
  b.add(G.extrude([[-0.52, 0.03], [0.52, 0.03], [0, 0.24]], 0.02), '#c8bba1', { at: [x, y0 + 0.995, fz + 0.135] });
  b.add(G.box(0.03, 0.14, 0.03, { base: true }), '#d9b24a', { at: [x, y0 + 1.29, fz + 0.03], mat: 'metal' });
  b.add(G.box(0.08, 0.025, 0.03), '#d9b24a', { at: [x, y0 + 1.39, fz + 0.03], mat: 'metal' });
  // three portals and a round window
  const portal = G.extrude([[-0.075, 0], [0.075, 0], [0.075, 0.2], [0.05, 0.26], [0, 0.28], [-0.05, 0.26], [-0.075, 0.2]], 0.03);
  b.add(portal, dark, { at: [x, y0, fz + 0.03] });
  b.add(portal, dark, { at: [x - 0.34, y0, fz + 0.03], scale: [0.75, 0.8, 1] });
  b.add(portal, dark, { at: [x + 0.34, y0, fz + 0.03], scale: [0.75, 0.8, 1] });
  b.add(G.cyl(0.075, 0.075, 0.03, 14), dark, { at: [x, y0 + 0.56, fz + 0.03], rot: [PI / 2, 0, 0] });
  b.add(G.torus(0.08, 0.014, 4, 16), trim, { at: [x, y0 + 0.56, fz + 0.045] });
  // the towers
  for (const s of [-1, 1]) {
    const tx = x + s * 0.85;
    const tz = fz - 0.25;
    b.add(G.box(0.56, 1.2, 0.56, { base: true }), stone, { at: [tx, y0, tz], to: hi });
    for (const yy of [0.42, 0.84, 1.2]) b.add(G.box(0.6, 0.035, 0.6, { base: true }), trim, { at: [tx, y0 + yy, tz] });
    for (const u of [-1, 1]) b.add(G.box(0.05, 1.2, 0.05, { base: true }), trim, { at: [tx + u * 0.26, y0, tz + 0.27] });
    b.add(G.box(0.1, 0.2, 0.02), dark, { at: [tx, y0 + 0.62, tz + 0.285] });
    b.add(G.box(0.08, 0.16, 0.02), dark, { at: [tx, y0 + 1.0, tz + 0.285] });
    // belfry with an arched opening on each face
    const by = y0 + 1.235;
    b.add(G.box(0.44, 0.36, 0.44, { base: true }), hi, { at: [tx, by, tz] });
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      const op = G.extrude([[-0.08, 0], [0.08, 0], [0.08, 0.19], [0, 0.26], [-0.08, 0.19]], 0.02);
      b.add(op, dark, { at: [tx + Math.sin(a) * 0.215, by + 0.05, tz + Math.cos(a) * 0.215], rot: [0, a, 0] });
    }
    for (const u of [-1, 1]) for (const v of [-1, 1]) b.add(G.sphere(0.03, 6, 5), trim, { at: [tx + u * 0.21, by + 0.4, tz + v * 0.21] });
    b.add(G.box(0.48, 0.04, 0.48, { base: true }), trim, { at: [tx, by + 0.36, tz] });
    // drum, cupola, lantern and cross
    b.add(facet(G.cyl(0.15, 0.16, 0.14, 8, { base: true })), hi, { at: [tx, by + 0.4, tz], mat: 'flat' });
    b.add(G.lathe([[0.17, 0], [0.165, 0.06], [0.14, 0.14], [0.09, 0.21], [0.03, 0.25], [0.001, 0.255]], 12), copper, { at: [tx, by + 0.54, tz], to: '#9cc5b3', mat: 'flat' });
    b.add(G.cyl(0.03, 0.035, 0.08, 6, { base: true }), trim, { at: [tx, by + 0.79, tz] });
    b.add(G.box(0.014, 0.13, 0.014, { base: true }), '#d9b24a', { at: [tx, by + 0.87, tz], mat: 'metal' });
    b.add(G.box(0.06, 0.014, 0.014), '#d9b24a', { at: [tx, by + 0.96, tz], mat: 'metal' });
  }
}

// The Plaza de Armas: paving, palms and plane trees, the bandstand, the
// fountain and the equestrian statue, and people.
function plazaDeArmas(b, x0, x1, z0, z1, rng) {
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  b.add(G.box(x1 - x0, 0.012, z0 - z1, { base: true }), '#e4dccb', { at: [cx, Y, cz] });
  // diagonal walks of red brick
  for (const s of [-1, 1]) b.add(G.box(Math.hypot(x1 - x0, z0 - z1), 0.004, 0.12, { base: true }), '#c08a6f', { at: [cx, Y + 0.012, cz], rot: [0, s * Math.atan2(z0 - z1, x1 - x0), 0] });
  for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const lx = cx + u * (x1 - x0) * 0.28;
    const lz = cz + v * (z0 - z1) * 0.26;
    lawn(b, lx - 0.42, lx + 0.42, lz - 0.2, lz + 0.2, '#6f9e52');
  }
  // the bandstand: eight posts under a green roof
  const gx = cx + 0.95;
  const gz = cz - 0.1;
  b.add(facet(G.cyl(0.26, 0.28, 0.07, 8, { base: true })), '#e9e2d3', { at: [gx, Y, gz], mat: 'flat' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    b.add(G.cyl(0.008, 0.008, 0.22, 4, { base: true }), '#f4f1ea', { at: [gx + Math.cos(a) * 0.22, Y + 0.07, gz + Math.sin(a) * 0.22] });
  }
  b.add(facet(G.cone(0.3, 0.14, 8, { base: true })), '#3f7a5b', { at: [gx, Y + 0.29, gz], mat: 'flat' });
  b.add(G.sphere(0.025, 6, 5), '#e2b84a', { at: [gx, Y + 0.44, gz], mat: 'metal' });
  // the fountain of American Liberty: a basin and a column with a figure
  const fx = cx - 0.05;
  b.add(G.cyl(0.24, 0.26, 0.05, 14, { base: true }), '#d9d1c1', { at: [fx, Y, cz] });
  b.add(G.cyl(0.2, 0.2, 0.02, 14, { base: true }), '#6fb2d6', { at: [fx, Y + 0.035, cz], mat: 'glass' });
  b.add(G.cyl(0.03, 0.04, 0.3, 8, { base: true }), '#ece6da', { at: [fx, Y + 0.05, cz] });
  b.add(G.cyl(0.012, 0.025, 0.08, 6, { base: true }), '#f6f3ec', { at: [fx, Y + 0.35, cz] });
  // Pedro de Valdivia on his horse
  const vx = cx - 1.0;
  const vz = cz + 0.15;
  b.add(G.rbox(0.2, 0.14, 0.12, 0.02, { base: true }), '#cfc6b4', { at: [vx, Y, vz] });
  b.add(G.rbox(0.15, 0.06, 0.05, 0.02), '#4d5a4c', { at: [vx, Y + 0.21, vz], mat: 'metal' });
  for (const u of [-0.05, 0.05]) b.add(G.box(0.015, 0.06, 0.015, { base: true }), '#4d5a4c', { at: [vx + u, Y + 0.14, vz], mat: 'metal' });
  b.add(G.box(0.03, 0.06, 0.025), '#4d5a4c', { at: [vx + 0.085, Y + 0.25, vz], rot: [0, 0, -0.6], mat: 'metal' });
  b.add(G.cyl(0.014, 0.02, 0.08, 5, { base: true }), '#4d5a4c', { at: [vx - 0.01, Y + 0.23, vz], mat: 'metal' });
  // palms and trees round the edge
  for (let i = 0; i < 7; i++) palm(b, lerp(x0 + 0.2, x1 - 0.2, i / 6), z0 - 0.12 - (i % 2) * 0.04, 0.5 + (i % 3) * 0.04);
  for (const [px, pz] of [[x0 + 0.25, cz], [x1 - 0.25, cz + 0.1], [cx - 0.55, z1 + 0.25], [cx + 0.5, z1 + 0.22]]) palm(b, px, pz, 0.58);
  plane(b, x0 + 0.5, z1 + 0.3, 0.7);
  plane(b, x1 - 0.45, z1 + 0.32, 0.72, true);
  for (let i = 0; i < 26; i++) folk(b, lerp(x0 + 0.15, x1 - 0.15, rng()), lerp(z1 + 0.1, z0 - 0.1, rng()), rng);
}

// The Palacio de la Real Audiencia, now the history museum: two storeys of
// white arcades with a slim clock tower.
function audiencia(b, walls, x, z) {
  const top = block(b, walls, x, z, 1.0, 0.62, 0.85, { bay: 0.22, roof: 'hip', pitch: 0.16, tile: '#a65f48', tile2: '#c98468', trim: '#fbf7ee' });
  const fz = z + 0.43;
  b.add(G.box(1.0, 0.03, 0.1, { base: true }), '#fbf7ee', { at: [x, Y + 0.33, fz] });
  for (let i = 0; i < 7; i++) b.add(G.box(0.04, 0.26, 0.05, { base: true }), '#fbf7ee', { at: [x - 0.45 + i * 0.15, Y + 0.07, fz] });
  const ty = top - 0.1;
  b.add(G.box(0.24, 0.42, 0.24, { base: true }), '#f4efe4', { at: [x, ty, z + 0.1], to: '#fffdf7' });
  b.add(G.box(0.28, 0.03, 0.28, { base: true }), '#d7cfbf', { at: [x, ty + 0.42, z + 0.1] });
  b.add(G.cyl(0.07, 0.07, 0.015, 12), '#fbf8ee', { at: [x, ty + 0.3, z + 0.225], rot: [PI / 2, 0, 0] });
  b.add(G.box(0.008, 0.05, 0.006), '#2c2c30', { at: [x, ty + 0.31, z + 0.233] });
  b.add(facet(G.cyl(0.1, 0.12, 0.1, 8, { base: true })), '#f4efe4', { at: [x, ty + 0.45, z + 0.1], mat: 'flat' });
  b.add(facet(G.cone(0.12, 0.16, 8, { base: true })), '#a65f48', { at: [x, ty + 0.55, z + 0.1], mat: 'flat' });
}

// The Portal Fernández Concha: a block on the plaza with an arcade along its foot.
function portalBlock(b, walls, x, z, w) {
  block(b, walls, x, z, w, 0.85, 1.1, { bay: 0.26, trim: '#f2ead8' });
  const fz = z + 0.56;
  b.add(G.box(w, 0.26, 0.2, { base: true }), '#3f3a35', { at: [x, Y + 0.07, fz - 0.09] });
  const n = Math.round(w / 0.2);
  for (let i = 0; i <= n; i++) b.add(G.box(0.045, 0.26, 0.045, { base: true }), '#efe6d2', { at: [x - w / 2 + (i * w) / n, Y + 0.07, fz] });
  b.add(G.box(w + 0.02, 0.05, 0.06, { base: true }), '#efe6d2', { at: [x, Y + 0.33, fz] });
  for (let i = 0; i < n; i++) b.add(G.box(0.12, 0.08, 0.01), '#c6402f', { at: [x - w / 2 + ((i + 0.5) * w) / n, Y + 0.3, fz + 0.03], rot: [0.5, 0, 0] });
}

// Cerro Santa Lucía: a rocky knoll ringed with castle terraces, the yellow
// Neptune terrace and its twin stairs at the foot, the little Hidalgo castle on top.
const SL = { x: -6.7, z: -5.2, sx: 1.25, sz: 0.8, A: 1.45, c: 0.1 };
function luciaH(x, z) {
  const u = (x - SL.x) / SL.sx;
  const v = (z - SL.z) / SL.sz;
  return SL.A * Math.exp(-(u * u + v * v)) - SL.c + 0.08 * Math.sin(x * 7.1) * Math.sin(z * 6.3);
}
function santaLucia(b, rng) {
  const ring = (h) => Math.sqrt(Math.log(SL.A / (h + SL.c)));
  // crenellated walls along two contours, the front half only
  for (const [h, n] of [[0.42, 15], [0.86, 10]]) {
    const r = ring(h);
    for (let i = 0; i < n; i++) {
      const a0 = PI * (0.04 + (0.92 * i) / n);
      const a1 = PI * (0.04 + (0.92 * (i + 1)) / n);
      const p = [SL.x + Math.cos(a0) * SL.sx * r, SL.z + Math.sin(a0) * SL.sz * r];
      const qq = [SL.x + Math.cos(a1) * SL.sx * r, SL.z + Math.sin(a1) * SL.sz * r];
      const y = Y + h;
      b.add(beam([p[0], y + 0.02, p[1]], [qq[0], y + 0.02, qq[1]], 0.06, 0.14), '#c9b48f', { to: '#dcc9a6' });
      const m = [(p[0] + qq[0]) / 2, (p[1] + qq[1]) / 2];
      b.add(G.box(0.05, 0.05, 0.06, { base: true }), '#d6c39f', { at: [m[0], y + 0.09, m[1]] });
    }
  }
  // the Hidalgo castle on the summit
  const sx = SL.x + 0.1;
  const sz = SL.z;
  const sy = Y + SL.A - SL.c - 0.05;
  b.add(G.box(0.5, 0.18, 0.34, { base: true }), '#cdb894', { at: [sx, sy, sz], to: '#e0cfab' });
  for (const u of [-1, 1]) {
    b.add(G.cyl(0.08, 0.09, 0.32, 8, { base: true }), '#d3bf9b', { at: [sx + u * 0.26, sy, sz + 0.12], to: '#e6d6b4' });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      b.add(G.box(0.03, 0.04, 0.03, { base: true }), '#d3bf9b', { at: [sx + u * 0.26 + Math.cos(a) * 0.07, sy + 0.32, sz + 0.12 + Math.sin(a) * 0.07] });
    }
  }
  for (let i = 0; i < 6; i++) b.add(G.box(0.04, 0.04, 0.03, { base: true }), '#d6c39f', { at: [sx - 0.2 + i * 0.08, sy + 0.18, sz + 0.16] });
  b.add(G.cyl(0.006, 0.006, 0.36, 4, { base: true }), '#e8e8e8', { at: [sx, sy + 0.18, sz], mat: 'metal' });
  b.add(G.box(0.14, 0.045, 0.004), '#d52b1e', { at: [sx + 0.075, sy + 0.49, sz] });
  b.add(G.box(0.14, 0.045, 0.004), '#ffffff', { at: [sx + 0.075, sy + 0.535, sz] });
  b.add(G.box(0.045, 0.045, 0.005), '#0039a6', { at: [sx + 0.03, sy + 0.535, sz] });
  // the Neptune terrace: a yellow baroque front with a fountain and curving stairs
  const nx = SL.x;
  const nz = SL.z + SL.sz * 1.08;
  b.add(G.box(1.1, 0.4, 0.22, { base: true }), '#e2b74e', { at: [nx, Y, nz], to: '#f0cd6c' });
  b.add(G.box(1.16, 0.04, 0.26, { base: true }), '#fbf3df', { at: [nx, Y + 0.4, nz] });
  for (let i = 0; i < 12; i++) b.add(G.box(0.03, 0.06, 0.03, { base: true }), '#fbf3df', { at: [nx - 0.55 + i * 0.1, Y + 0.44, nz + 0.1] });
  b.add(G.box(1.16, 0.02, 0.04, { base: true }), '#fbf3df', { at: [nx, Y + 0.5, nz + 0.1] });
  for (const u of [-0.5, -0.17, 0.17, 0.5]) b.add(G.box(0.05, 0.4, 0.02, { base: true }), '#fbf3df', { at: [nx + u, Y, nz + 0.115] });
  b.add(G.extrude([[-0.12, 0], [0.12, 0], [0.12, 0.2], [0, 0.3], [-0.12, 0.2]], 0.03), '#5a4a3a', { at: [nx, Y + 0.04, nz + 0.11] });
  b.add(G.cyl(0.24, 0.24, 0.05, 14, { base: true }), '#e9dfc8', { at: [nx, Y, nz + 0.22], scale: [1.3, 1, 0.6] });
  b.add(G.cyl(0.2, 0.2, 0.02, 14, { base: true }), '#6fb2d6', { at: [nx, Y + 0.04, nz + 0.22], scale: [1.3, 1, 0.6], mat: 'glass' });
  b.add(G.cone(0.02, 0.12, 6, { base: true }), '#e9f6fb', { at: [nx, Y + 0.05, nz + 0.2], mat: 'glow' });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) b.add(G.box(0.22, 0.03, 0.06, { base: true }), '#e9dfc8', { at: [nx + s * (0.7 + i * 0.045), Y + i * 0.065, nz + 0.05 - i * 0.05] });
    b.add(beam([nx + s * 0.62, Y + 0.08, nz + 0.12], [nx + s * 0.88, Y + 0.46, nz - 0.18], 0.025, 0.06), '#fbf3df', {});
  }
  // trees cling to the slopes
  for (let i = 0; i < 46; i++) {
    const x = SL.x + (rng() - 0.5) * SL.sx * 2.6;
    const z = SL.z + (rng() - 0.5) * SL.sz * 2.4;
    const h = luciaH(x, z);
    if (h < 0.08 || h > 1.15 || z > nz - 0.12) continue;
    const s = 0.08 + rng() * 0.07;
    b.add(G.ico(s, 0), rng() > 0.5 ? '#2f6338' : '#4a7f3e', { at: [x, Y + h + s * 0.5, z], scale: [1, 1.2, 1], to: '#6fa552', mat: 'flat' });
  }
}

// ---------- Providencia ----------

// The Gabriela Mistral cultural centre: a long low hall clad in perforated
// weathering steel, the great roof cantilevered over the plaza, the fly tower.
function gam(b, x, z) {
  const W = 2.7;
  const D = 1.15;
  const corten = '#6f3a22';
  const corten2 = '#8c4a2b';
  b.add(G.box(W + 0.5, 0.03, D + 0.7, { base: true }), '#cfc8bb', { at: [x, Y, z + 0.15] });
  b.add(G.box(W - 0.1, 0.46, D - 0.15, { base: true }), '#2c3842', { at: [x, Y + 0.03, z], mat: 'glass' });
  // perforated screens: vertical steel slats with gaps
  for (let i = 0; i < 30; i++) {
    const u = -W / 2 + 0.12 + i * ((W - 0.24) / 29);
    if (Math.abs(u + 0.2) < 0.22) continue; // the entrance
    b.add(G.box(0.05, 0.44, 0.02, { base: true }), i % 4 ? corten : corten2, { at: [x + u, Y + 0.04, z + D / 2 - 0.05] });
  }
  for (const s of [-1, 1]) b.add(G.box(0.02, 0.44, D - 0.2, { base: true }), corten, { at: [x + s * (W / 2 - 0.04), Y + 0.04, z] });
  // the roof slab with deep fascia, on a few great piers
  b.add(G.box(W + 0.6, 0.13, D + 0.55, { base: true }), corten, { at: [x - 0.15, Y + 0.56, z + 0.12], to: corten2, mat: 'flat' });
  b.add(G.box(W + 0.62, 0.02, D + 0.57, { base: true }), '#7a3d22', { at: [x - 0.15, Y + 0.55, z + 0.12] });
  for (let i = 0; i < 9; i++) b.add(G.box(0.24, 0.025, D + 0.4, { base: true }), '#8a4526', { at: [x - W / 2 + 0.05 + i * 0.34, Y + 0.69, z + 0.12], to: '#7c4226' });
  for (const u of [-1.25, -0.2, 0.9]) b.add(G.box(0.1, 0.53, 0.1, { base: true }), '#7c4126', { at: [x + u, Y + 0.03, z + D / 2 + 0.28] });
  for (let i = 0; i < 8; i++) b.add(G.box(0.08, 0.03, D - 0.1, { base: true }), '#9fc3d6', { at: [x - W / 2 + 0.22 + i * 0.34, Y + 0.69, z + 0.1], mat: 'glass' });
  // the fly tower of the big theatre
  b.add(G.box(0.8, 0.55, 0.75, { base: true }), corten, { at: [x + W / 2 - 0.45, Y + 0.69, z - 0.1], to: corten2, mat: 'flat' });
  for (let i = 0; i < 7; i++) b.add(G.box(0.012, 0.5, 0.012), '#6e381f', { at: [x + W / 2 - 0.8 + i * 0.12, Y + 0.96, z + 0.28] });
  // the letters
  b.add(G.box(0.36, 0.1, 0.02, { base: true }), '#f2efe8', { at: [x - 0.2, Y + 0.585, z + 0.71] });
}

// ---------- people ----------

const COATS = ['#2f3e56', '#7a2f2f', '#3f5f3f', '#c9a14a', '#4a4a52', '#a65a3a', '#e8e2d6', '#305e8a', '#6a4a7a'];
const SKIN = ['#e9c19f', '#c99a74', '#a8764f', '#7d5436', '#f1d2b4'];
function folk(b, x, z, rng, y = Y + 0.012, s = 1) {
  const coat = COATS[(rng() * COATS.length) | 0];
  b.add(G.cyl(0.018 * s, 0.026 * s, 0.075 * s, 6, { base: true }), coat, { at: [x, y + 0.045 * s, z] });
  b.add(G.cyl(0.02 * s, 0.02 * s, 0.045 * s, 5, { base: true }), '#2a2d33', { at: [x, y, z] });
  b.add(G.sphere(0.019 * s, 6, 4), SKIN[(rng() * SKIN.length) | 0], { at: [x, y + 0.14 * s, z] });
}

// ---------- band paving ----------

let pavingCache = null;
function bandPaving() {
  if (pavingCache) return pavingCache;
  pavingCache = canvasTex(256, 256, (c) => {
    const rng = mulberry(515);
    c.fillStyle = '#bdb5a6';
    c.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) {
      const off = r % 2 ? 24 : 0;
      for (let k = -1; k < 6; k++) {
        const t = rng();
        c.fillStyle = `rgb(${212 + t * 22},${205 + t * 20},${192 + t * 18})`;
        c.fillRect(k * 48 + off + 1.5, r * 32 + 1.5, 45, 29);
      }
    }
    for (let i = 0; i < 400; i++) {
      c.fillStyle = `rgba(${rng() < 0.5 ? '90,84,74' : '255,255,255'},${0.06 + rng() * 0.08})`;
      c.fillRect(rng() * 256, rng() * 256, 2, 2);
    }
  }, { repeat: [1, 1] });
  return pavingCache;
}

// ---------- street furniture ----------

function lawn(b, x0, x1, z0, z1, colour = '#6f9e52') {
  const w = x1 - x0;
  const d = z1 - z0;
  b.add(G.box(w + 0.08, 0.025, d + 0.08, { base: true }), '#efe9dc', { at: [(x0 + x1) / 2, Y - 0.002, (z0 + z1) / 2] });
  b.add(G.box(w, 0.03, d, { base: true }), colour, { at: [(x0 + x1) / 2, Y + 0.006, (z0 + z1) / 2] });
}

const plane = (b, x, z, s = 1, ochre = false) =>
  PROPS.tree(b, x, z, { y: Y, scale: s, leaf: ochre ? '#a58c3c' : '#4a8846', leaf2: ochre ? '#d9bd5c' : '#86b95c', trunk: '#7d6a55' });
const palm = (b, x, z, s = 0.82) => PROPS.tree(b, x, z, { kind: 'palm', y: Y, scale: s, leaf: '#3c7a45', leaf2: '#7fb463' });

// A modern LED street light: slim mast, cantilevered arm, flat head.
function lamp(b, x, z, dir = 1, h = 1.2) {
  const c = '#414a56';
  b.add(G.cyl(0.03, 0.04, 0.08, 8, { base: true }), c, { at: [x, Y, z], mat: 'metal' });
  b.add(G.cyl(0.015, 0.022, h, 6, { base: true }), c, { at: [x, Y, z], mat: 'metal' });
  b.add(beam([x, Y + h - 0.06, z], [x, Y + h + 0.02, z + dir * 0.26], 0.022), c, { mat: 'metal' });
  b.add(G.rbox(0.075, 0.028, 0.18, 0.012), '#e8ecef', { at: [x, Y + h + 0.03, z + dir * 0.3], mat: 'paint' });
  b.add(G.box(0.05, 0.01, 0.13), '#fff5d6', { at: [x, Y + h + 0.013, z + dir * 0.3], mat: 'glow' });
}

function kiosk(b, x, z) {
  const green = '#2f6e55';
  b.add(G.rbox(0.72, 0.62, 0.52, 0.03, { base: true }), green, { at: [x, Y, z], to: '#3f8a6b', mat: 'paint' });
  // open counter with rows of magazines
  b.add(G.box(0.56, 0.3, 0.02, { base: true }), '#22352f', { at: [x, Y + 0.22, z + 0.262] });
  const mags = ['#e2483a', '#f3c63a', '#3d7fd0', '#f4f1e8', '#e67a2e', '#59b06a'];
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 6; i++) {
      b.add(G.box(0.07, 0.1, 0.012), mags[(i + r * 2) % 6], { at: [x - 0.225 + i * 0.09, Y + 0.3 + r * 0.14, z + 0.275], rot: [-0.2, 0, 0] });
    }
  }
  b.add(G.box(0.6, 0.03, 0.12), '#d9d2c2', { at: [x, Y + 0.21, z + 0.3] });
  // awning and roof
  b.add(G.box(0.8, 0.02, 0.3), '#f1c232', { at: [x, Y + 0.6, z + 0.36], rot: [0.28, 0, 0], mat: 'paint' });
  b.add(taper(0.84, 0.64, 0.5, 0.3, 0.14), '#285c47', { at: [x, Y + 0.62, z], to: '#3b7d62', mat: 'flat' });
  b.add(G.box(0.5, 0.11, 0.03, { base: true }), '#f4f1e8', { at: [x, Y + 0.78, z + 0.1] });
  b.add(G.box(0.4, 0.05, 0.035, { base: true }), '#d5392e', { at: [x, Y + 0.81, z + 0.1] });
}

function busStop(b, x, z) {
  const c = '#39424d';
  for (const s of [-1, 1]) b.add(G.box(0.03, 0.62, 0.03, { base: true }), c, { at: [x + s * 0.5, Y, z + 0.14], mat: 'metal' });
  b.add(G.box(1.04, 0.5, 0.02, { base: true }), '#9fd0ea', { at: [x, Y + 0.1, z + 0.15], mat: 'glass' });
  b.add(G.rbox(1.16, 0.04, 0.42, 0.015, { base: true }), '#e9edf0', { at: [x, Y + 0.62, z], mat: 'paint' });
  b.add(G.box(0.7, 0.03, 0.14, { base: true }), '#8a5a3c', { at: [x, Y + 0.2, z + 0.06] });
  b.add(G.box(0.2, 0.3, 0.03, { base: true }), '#d7261e', { at: [x + 0.72, Y + 0.5, z], mat: 'paint' });
  b.add(G.box(0.025, 0.5, 0.025, { base: true }), c, { at: [x + 0.72, Y, z], mat: 'metal' });
}

function drawFlag(c, w, h) {
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#d52b1e';
  c.fillRect(0, h / 2, w, h / 2);
  c.fillStyle = '#0039a6';
  c.fillRect(0, 0, h / 2, h / 2);
  c.fillStyle = '#ffffff';
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -PI / 2 + (i * PI) / 5;
    const r = i % 2 ? h * 0.058 : h * 0.15;
    c.lineTo(h / 4 + Math.cos(a) * r, h / 4 + Math.sin(a) * r);
  }
  c.fill();
}

// ---------- the painted backdrop ----------

function paintRange(c, o, rng, p) {
  const { sx, sy } = o;
  const peaks = [];
  for (let x = -46; x < 60; x += p.step * (0.55 + rng() * 0.9)) {
    peaks.push({ x, y: p.y0 + rng() * (p.y1 - p.y0), w: p.w * (0.75 + rng() * 0.6) });
  }
  peaks.sort((a, b) => b.y - a.y);
  const path = (pts) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(sx(x), sy(y)) : c.moveTo(sx(x), sy(y))));
    c.closePath();
  };
  for (const k of peaks) {
    const B = p.base;
    const H = k.y - B;
    const L = k.x - k.w;
    const R = k.x + k.w * (0.85 + rng() * 0.4);
    const left = [[L, B]];
    for (let i = 1; i <= 3; i++) {
      const t = i / 4;
      left.push([lerp(L, k.x, t) + (rng() - 0.5) * k.w * 0.1, B + H * (t * (0.8 + t * 0.2) + (rng() - 0.35) * 0.09)]);
    }
    left.push([k.x, k.y]);
    const right = [];
    for (let i = 1; i <= 3; i++) {
      const t = i / 4;
      right.push([lerp(k.x, R, t) + (rng() - 0.5) * k.w * 0.1, B + H * ((1 - t) * (0.8 + (1 - t) * 0.2) + (rng() - 0.35) * 0.09)]);
    }
    right.push([R, B]);
    const spine = [];
    const foot = k.x + k.w * (0.1 + rng() * 0.3);
    for (let i = 1; i <= 4; i++) {
      const t = i / 4;
      spine.push([lerp(k.x, foot, t) + (i < 4 ? (i % 2 ? 1 : -1) * k.w * 0.07 : 0), k.y - H * t]);
    }
    const lit = [...left, ...spine];
    const shade = [[k.x, k.y], ...right, ...spine.slice().reverse()];
    const snowY = p.snow + (rng() - 0.5) * p.snowVar;
    const zig = (x0, x1, y) => {
      const pts = [];
      const n = 7;
      for (let i = 0; i <= n; i++) pts.push([lerp(x0, x1, i / n), y + (i % 2 ? -1 : 1) * H * 0.045 + (rng() - 0.5) * H * 0.04]);
      return pts;
    };
    for (const [poly, rock, snow] of [[lit, p.rockLit, p.snowLit], [shade, p.rockShade, p.snowShade]]) {
      path(poly);
      c.fillStyle = rock;
      c.fill();
      c.save();
      path(poly);
      c.clip();
      path([[L - 1, k.y + 1], [R + 1, k.y + 1], ...zig(R + 1, L - 1, snowY)]);
      c.fillStyle = snow;
      c.fill();
      // a few bare rock ribs showing through the snow
      c.fillStyle = rock;
      for (let i = 0; i < 3; i++) {
        const rx = lerp(L, R, 0.2 + rng() * 0.6);
        const ry = snowY + rng() * (k.y - snowY) * 0.55;
        path([[rx, ry], [rx + k.w * 0.1, ry - H * 0.03], [rx + k.w * 0.04, ry + H * 0.07]]);
        c.globalAlpha = 0.55;
        c.fill();
        c.globalAlpha = 1;
      }
      c.restore();
    }
  }
}

function paintCirrus(c, o, x, y, len, thick, alpha, rng) {
  const { sx, sy, unit } = o;
  for (let i = 0; i < 26; i++) {
    const t = rng();
    const px = sx(x + (t - 0.5) * len);
    const py = sy(y + (rng() - 0.5) * thick + (t - 0.5) * len * 0.07);
    const r = unit * thick * (0.35 + rng() * 0.5) * (1 - Math.abs(t - 0.5) * 1.2);
    c.save();
    c.translate(px, py);
    c.rotate(-0.07);
    c.scale(7 + rng() * 6, 1);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, r));
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, Math.max(1, r), 0, PI * 2);
    c.fill();
    c.restore();
  }
}

// ---------- the playing field ----------

// Textured, vertex-coloured flat quads collected into one geometry.
class Quads {
  constructor() {
    this.p = [];
    this.u = [];
    this.c = [];
  }

  // a bottom-left, b bottom-right, c top-right, d top-left; uv rectangle u0 v0 .. u1 v1
  quad(a, b, c, d, u0, v0, u1, v1, lo = '#ffffff', hi = lo) {
    const cl = col(lo);
    const ch = col(hi);
    const put = (p, u, v, k) => {
      this.p.push(p[0], p[1], p[2]);
      this.u.push(u, v);
      this.c.push(k.r, k.g, k.b);
    };
    put(a, u0, v0, cl);
    put(b, u1, v0, cl);
    put(c, u1, v1, ch);
    put(a, u0, v0, cl);
    put(c, u1, v1, ch);
    put(d, u0, v1, ch);
  }

  get empty() {
    return this.p.length === 0;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    g.computeVertexNormals();
    return g;
  }
}

// The field decal atlas, 1024 x 512, repainted when the language changes.
//   y   0..128   warning with arrows both ways
//   y 128..256   double arrow | tactile strip | worn patch | wet patch
//   y 256..512   four drifts of fallen plane leaves
const FA = {
  text: [0, 0, 1024, 128],
  arrows: [0, 128, 256, 256],
  tactile: [256, 128, 512, 256],
  worn: [512, 128, 768, 256],
  wet: [768, 128, 1024, 256],
  leaves: [[0, 256, 256, 512], [256, 256, 512, 512], [512, 256, 768, 512], [768, 256, 1024, 512]],
};
let fieldTex = null;
let fieldTexLanguage;
function fieldAtlas() {
  if (fieldTex && fieldTexLanguage === language.locale) return fieldTex;
  fieldTexLanguage = language.locale;
  fieldTex = canvasTex(1024, 512, (c) => {
    const rng = mulberry(4242);
    c.clearRect(0, 0, 1024, 512);
    // the warning, in yellow road paint with a worn edge
    const arrow = (x, y, s, dir) => {
      c.beginPath();
      c.moveTo(x + dir * s, y);
      c.lineTo(x, y - s * 0.62);
      c.lineTo(x, y - s * 0.24);
      c.lineTo(x - dir * s * 0.9, y - s * 0.24);
      c.lineTo(x - dir * s * 0.9, y + s * 0.24);
      c.lineTo(x, y + s * 0.24);
      c.lineTo(x, y + s * 0.62);
      c.closePath();
      c.fill();
    };
    c.font = 'bold 96px Arial, Helvetica, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.save();
    c.translate(512, 68);
    c.scale(0.8, 1);
    c.strokeStyle = 'rgba(38,40,46,0.9)';
    c.lineWidth = 14;
    const warning = t('look');
    c.strokeText(warning, 0, 0, 970);
    c.fillStyle = '#ffd20f';
    c.fillText(warning, 0, 0, 970);
    c.restore();
    c.fillStyle = 'rgba(38,40,46,0.9)';
    arrow(58, 64, 52, -1);
    arrow(966, 64, 52, 1);
    c.fillStyle = '#ffd20f';
    arrow(62, 64, 40, -1);
    arrow(962, 64, 40, 1);
    // double arrow: one each way, stacked
    c.fillStyle = '#ffffff';
    arrow(128, 162, 52, -1);
    arrow(128, 222, 52, 1);
    // tactile strip: yellow with rows of domes
    c.fillStyle = '#e8b917';
    c.fillRect(256, 128, 256, 128);
    for (let y = 140; y < 256; y += 24) {
      for (let x = 268 + ((y / 24) % 2) * 12; x < 512; x += 24) {
        c.fillStyle = 'rgba(120,90,10,0.55)';
        c.beginPath();
        c.arc(x + 1.5, y + 1.5, 7, 0, PI * 2);
        c.fill();
        c.fillStyle = '#f7d34a';
        c.beginPath();
        c.arc(x, y, 6.5, 0, PI * 2);
        c.fill();
      }
    }
    // worn patch: grey scuffs, soft at the edges (tinted to the road)
    const blot = (cx, cy, rx, ry, n, alpha) => {
      for (let i = 0; i < n; i++) {
        const x = cx + (rng() - 0.5) * rx * 1.5;
        const y = cy + (rng() - 0.5) * ry * 1.5;
        const r = 6 + rng() * 22;
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(255,255,255,${alpha})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      }
    };
    c.save();
    c.beginPath();
    c.rect(512, 128, 256, 128);
    c.clip();
    blot(640, 192, 150, 70, 90, 0.5);
    c.restore();
    c.save();
    c.beginPath();
    c.rect(768, 128, 256, 128);
    c.clip();
    blot(896, 192, 140, 64, 110, 0.55);
    c.restore();
    // fallen leaves of the plane trees, in ochres and browns
    const leafCols = ['#c58a2b', '#d9a441', '#a8662a', '#8a5a2a', '#e2b75a', '#b5772f'];
    FA.leaves.forEach(([x0, y0], k) => {
      const n = 26 + k * 6;
      for (let i = 0; i < n; i++) {
        const a = rng() * PI * 2;
        const r = Math.pow(rng(), 0.7) * 100;
        const x = x0 + 128 + Math.cos(a) * r;
        const y = y0 + 128 + Math.sin(a) * r * 0.8;
        const s = 9 + rng() * 9;
        c.save();
        c.translate(x, y);
        c.rotate(rng() * PI * 2);
        c.fillStyle = 'rgba(60,40,20,0.25)';
        c.beginPath();
        c.ellipse(2, 2, s, s * 0.8, 0, 0, PI * 2);
        c.fill();
        c.fillStyle = leafCols[(rng() * leafCols.length) | 0];
        c.beginPath();
        // a lobed plane leaf
        for (let j = 0; j <= 10; j++) {
          const t = (j / 10) * PI * 2;
          const rr = s * (0.75 + 0.3 * Math.cos(t * 5));
          c.lineTo(Math.cos(t) * rr, Math.sin(t) * rr * 0.9);
        }
        c.fill();
        c.strokeStyle = 'rgba(90,55,20,0.6)';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(0, s * 0.9);
        c.lineTo(0, -s * 0.6);
        c.stroke();
        c.restore();
      }
    });
  });
  return fieldTex;
}

// A puddle outline: an irregular blob rx by rz, lying flat.
function puddleGeo(rx, rz, rng) {
  const pts = [];
  const n = 14;
  const ph = rng() * 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2;
    const r = 1 + 0.18 * Math.sin(a * 2 + ph) + 0.1 * Math.sin(a * 3 + ph * 2) + (rng() - 0.5) * 0.12;
    pts.push(new THREE.Vector2(Math.cos(a) * rx * r, Math.sin(a) * rz * r));
  }
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts));
  g.rotateX(-PI / 2);
  return g;
}

// A modern LED street light for the hedge beside the photo spots, its arm out over the road.
function fieldLamp(b, x, y, z, h) {
  const c = '#3d4651';
  b.add(G.cyl(0.035, 0.045, 0.1, 8, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.014, 0.022, h, 6, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(beam([x, y + h - 0.05, z], [x, y + h + 0.03, z + 0.3], 0.02), c, { mat: 'metal' });
  b.add(G.rbox(0.07, 0.026, 0.2, 0.01), '#e4e8eb', { at: [x, y + h + 0.04, z + 0.36], mat: 'paint' });
  b.add(G.box(0.046, 0.008, 0.14), '#fff4d2', { at: [x, y + h + 0.024, z + 0.36], mat: 'glow' });
  // a small blue street sign on the post
  b.add(G.box(0.2, 0.07, 0.01), '#1f4f9a', { at: [x + 0.1, y + 0.82, z + 0.025], mat: 'paint' });
  b.add(G.box(0.18, 0.012, 0.011), '#f2f2f2', { at: [x + 0.1, y + 0.82, z + 0.026] });
}

function fieldArt(ctx) {
  const { game, field: F } = ctx;
  const b = ctx.bake;
  const d = F.d;
  const R = game.rows.length;
  const object = new THREE.Group();
  object.name = 'santiago-field';
  const q = new Quads();
  const rng = mulberry(31337);
  let reach = 4;
  for (const v of F.half) if (v > reach) reach = v;
  const cA = Math.max(0, CENTER - reach - 3);
  const cB = Math.min(GRID_W - 1, CENTER + reach + 3);
  const z0 = (r) => r * d; // far edge of a row
  const lift = 0.004;

  // one flat decal from the atlas, centred on (x, z), w across and h deep, turned by rot
  const decal = (slot, x, y, z, w, h, tint = '#ffffff', rot = 0, flip = false) => {
    const [a0, b0, a1, b1] = slot;
    const u0 = a0 / 1024;
    const u1 = a1 / 1024;
    const v0 = 1 - b1 / 512;
    const v1 = 1 - b0 / 512;
    const cs = Math.cos(rot);
    const sn = Math.sin(rot);
    const P = (dx, dz) => [x + dx * cs - dz * sn, y + lift, z + dx * sn + dz * cs];
    const [ua, ub] = flip ? [u1, u0] : [u0, u1];
    q.quad(P(-w / 2, h / 2), P(w / 2, h / 2), P(w / 2, -h / 2), P(-w / 2, -h / 2), ua, v0, ub, v1, tint);
  };
  const surfY = (cell) => (cell.k === 'road' ? 0 : PAVE_H);

  // ---- lamp posts in the hedge beside the photo spots ----
  const far = game.cells[0];
  const isSpot = (c) => far[c] && far[c].style === 'spot';
  for (let c = cA; c <= cB; c++) {
    if (!far[c] || far[c].style !== 'hedge') continue;
    // one beside each photo spot, and others at intervals along the hedge
    const bySpot = isSpot(c + 1);
    if (!bySpot && (isSpot(c - 1) || isSpot(c + 2) || isSpot(c - 2) || (((c - CENTER) % 6) + 6) % 6 !== 0)) continue;
    fieldLamp(b, F.x(c) + (bySpot ? 0.28 : 0), PAVE_H + 0.03, F.z(0) - Math.min(0.18, d * 0.18), 1.15);
  }

  // ---- the two-way cycle track: crossing paths, the warning and arrows both ways ----
  for (let r = 1; r < R - 1; r++) {
    if (!game.rows[r].twoWay) continue;
    const zTop = z0(r);
    const zBot = z0(r + 1);
    const above = game.rows[r - 1];
    const below = game.rows[r + 1];
    for (let c = cA + 1; c < cB; c++) {
      if ((((c - CENTER) % 6) + 6) % 6 !== 3) continue;
      const x = F.x(c);
      const wob = (rng() - 0.5) * 0.04;
      // on the near side: the warning at the kerb and a tactile strip
      if (below && below.kind === 'safe') {
        const zt = zBot + 0.24;
        decal(FA.text, x + wob, PAVE_H, zt, 2.7, 0.34, '#ffffff');
        decal(FA.tactile, x, PAVE_H, zBot + 0.5, 0.9, 0.14, '#ffffff');
      }
      // on the far side, a paved path through the grass median, with the same warning
      if (above && above.kind === 'safe') {
        if (above.style === 'grass') {
          const pz = z0(r - 1);
          b.add(G.box(2.9, 0.012, d - 0.1, { base: true }), '#c4bba8', { at: [x, PAVE_H, pz + d / 2] });
          b.add(G.box(2.82, 0.006, d - 0.14, { base: true }), '#d8d0bf', { at: [x, PAVE_H + 0.012, pz + d / 2] });
          for (let k = 1; k < 4; k++) b.add(G.box(2.82, 0.002, 0.008, { base: true }), '#b9b09d', { at: [x, PAVE_H + 0.018, pz + 0.06 + (k * (d - 0.12)) / 4] });
        }
        const zt = zTop - 0.24;
        decal(FA.text, x - wob, PAVE_H + 0.02, zt, 2.7, 0.34, '#ffffff');
        decal(FA.tactile, x, PAVE_H + 0.02, zTop - 0.5, 0.9, 0.14, '#ffffff');
      }
      // arrows both ways on the track itself, either side of the crossing
      for (const s of [-1, 1]) decal(FA.arrows, x + s * 0.75, 0, (zTop + zBot) / 2, 0.46, 0.46, '#f4f4f4');
    }
  }

  // ---- puddles from last night's rain, wet rims, worn paint and fallen leaves ----
  for (let r = 0; r < R; r++) {
    const row = game.cells[r];
    const info = game.rows[r];
    for (let c = cA; c <= cB; c++) {
      const cell = row[c];
      if (!cell || cell.spot) continue;
      const x = F.x(c);
      const zr = z0(r);
      const y = surfY(cell);
      const p = rng();
      if (cell.k === 'road') {
        // puddles gather in the gutters next to a kerb
        const kerbAbove = r > 0 && game.rows[r - 1].kind !== 'lane';
        const kerbBelow = r < R - 1 && game.rows[r + 1].kind !== 'lane';
        if ((kerbAbove || kerbBelow) && p < 0.16) {
          const zp = kerbAbove ? zr + 0.12 + rng() * 0.06 : zr + d - 0.12 - rng() * 0.06;
          const rx = 0.22 + rng() * 0.28;
          const rz = 0.07 + rng() * 0.05;
          decal(FA.wet, x + 0.1, y, zp, rx * 3, rz * 3.4, '#33363c');
          b.add(puddleGeo(rx, rz, rng), '#9ec4e6', { at: [x + 0.1, y + 0.006, zp], mat: 'glass' });
        } else if (info.kind === 'lane' && !info.twoWay && p > 0.86) {
          // tyres have worn the paint along the lane line
          decal(FA.worn, x + rng() - 0.5, y, zr + (rng() < 0.5 ? 0.02 : d - 0.02), 0.9, 0.26, info.lane && info.lane.surface === 'bus' ? '#8a4d46' : '#4a4c52', rng() * 0.3 - 0.15);
        }
        if ((kerbAbove || kerbBelow) && rng() < 0.12) {
          const lz = kerbAbove ? zr + 0.1 : zr + d - 0.1;
          decal(FA.leaves[(rng() * 4) | 0], x + rng() - 0.5, y, lz, 0.7, 0.35, '#ffffff', rng() * 0.4 - 0.2);
        }
        continue;
      }
      if (cell.k !== 'walk') continue;
      if (info.kind === 'safe' || info.kind === 'start') {
        if (p < 0.09 && cell.style !== 'grass') {
          const rx = 0.16 + rng() * 0.2;
          const rz = 0.08 + rng() * 0.08;
          const zp = zr + d * (0.3 + rng() * 0.4);
          decal(FA.wet, x + rng() * 0.4 - 0.2, y, zp, rx * 3, rz * 3.4, '#8a8478');
          b.add(puddleGeo(rx, rz, rng), '#a9cbe8', { at: [x + rng() * 0.2 - 0.1, y + 0.006, zp], mat: 'glass' });
        } else if (p < 0.4) {
          decal(FA.leaves[(rng() * 4) | 0], x + rng() - 0.5, y, zr + d * (0.15 + rng() * 0.7), 0.55 + rng() * 0.35, 0.3 + rng() * 0.2, '#ffffff', rng() * PI);
        }
      }
    }
  }

  if (!q.empty) {
    const mesh = new THREE.Mesh(
      q.geometry(),
      new THREE.MeshStandardMaterial({
        map: fieldAtlas(), vertexColors: true, transparent: true, depthWrite: false, roughness: 0.75,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }),
    );
    mesh.receiveShadow = true;
    mesh.renderOrder = 1;
    mesh.name = 'santiago-decals';
    object.add(mesh);
  }
  return { object, update() {} };
}

// ---------- the city ----------

export default {
  localisedSigns: true,
  env: {
    skyTop: '#1b62c4',
    skyBottom: '#a8d3f3',
    sun: { color: '#fff5e2', intensity: 3.5, dir: [-0.62, 1, 0.5] },
    hemi: { sky: '#cfe2ff', ground: '#a3a39f', intensity: 0.95 },
    fog: { color: '#cfe3f3', amount: 0.1 },
    exposure: 1.02,
    night: 0,
    wet: 0.15,
    rain: 0,
    ground: '#d7d0c1',
  },

  backdrop(c, o) {
    const { sx, sy, w, h } = o;
    const rng = mulberry(9091);
    // a soft brightening low in the sky
    const glow = c.createLinearGradient(0, sy(0), 0, sy(11));
    glow.addColorStop(0, 'rgba(226,240,252,0.75)');
    glow.addColorStop(1, 'rgba(226,240,252,0)');
    c.fillStyle = glow;
    c.fillRect(0, sy(11), w, sy(0) - sy(11));
    // thin high clouds
    paintCirrus(c, o, -6, 13.2, 22, 0.5, 0.2, rng);
    paintCirrus(c, o, 16, 11.4, 17, 0.4, 0.17, rng);
    paintCirrus(c, o, 3, 16.5, 26, 0.45, 0.13, rng);
    paintCirrus(c, o, 30, 14.6, 20, 0.5, 0.15, rng);
    paintCirrus(c, o, -26, 12, 18, 0.45, 0.15, rng);
    // the high cordillera: far, pale and almost all snow
    paintRange(c, o, rng, {
      base: 0, y0: 5.6, y1: 9.0, w: 6.2, step: 5.2, snow: 3.3, snowVar: 0.8,
      rockLit: '#aebade', rockShade: '#93a1cf', snowLit: '#ffffff', snowShade: '#d3e0f4',
    });
    // a nearer, lower range in front of it
    paintRange(c, o, rng, {
      base: 0, y0: 3.4, y1: 5.2, w: 4.2, step: 3.6, snow: 2.7, snowVar: 0.6,
      rockLit: '#919dcb', rockShade: '#7482b8', snowLit: '#fbfdff', snowShade: '#c3d3ee',
    });
    // haze where the mountains meet the valley
    const haze = c.createLinearGradient(0, sy(0), 0, sy(3.2));
    haze.addColorStop(0, 'rgba(150,160,205,0.55)');
    haze.addColorStop(1, 'rgba(150,160,205,0)');
    c.fillStyle = haze;
    c.fillRect(0, sy(3.2), w, sy(0) - sy(3.2));
    void sx;
    void h;
  },

  // The landmark band. La Moneda, the hill with the Virgin and the Costanera
  // stand within x 0.5 to 12 so that an upright phone shows them all; the old
  // centre (Plaza de Armas, the Cathedral, Santa Lucia) dresses the west wing
  // and the towers of Sanhattan with the GAM the east wing.
  build() {
    const b = new Bake();
    const q = new Quads();
    const object = new THREE.Group();
    object.name = 'santiago-band';
    const rng = mulberry(909);

    object.add(buildTerrain());

    // ----- textured facades -----
    const palaceWalls = [];
    const stoneWalls = [];
    const flatWalls = [];
    const stoneTex = facadeTex({ cols: 4, rows: 4, wall: '#dcd2bd', glass: '#4f5d6e', frame: 'rgba(250,246,236,0.9)', band: 'rgba(120,110,95,0.35)', sill: '#c2b9a6', winW: 0.42, winH: 0.6, seed: 5 });
    const flatTex = facadeTex({ cols: 4, rows: 4, wall: '#efeae0', glass: '#5c7890', frame: 'rgba(255,255,255,0.9)', band: '#d8d0c0', sill: '#b9c4cc', winW: 0.62, winH: 0.5, seed: 8 });

    // ----- La Moneda and the Plaza de la Ciudadania -----
    const MX = 2.9;
    const MZ = -1.75;
    moneda(b, palaceWalls, MX, MZ);
    // the plaza: pale stone, two long water mirrors, lawns and benches
    b.add(G.box(5.6, 0.01, 1.05, { base: true }), '#e6dfd0', { at: [MX, Y, -1.13] });
    for (const s of [-1, 1]) {
      const px = MX + s * 1.55;
      b.add(G.box(1.6, 0.05, 0.36, { base: true }), '#cfc6b4', { at: [px, Y, -1.2] });
      b.add(G.box(1.5, 0.02, 0.28, { base: true }), '#78b8dc', { at: [px, Y + 0.035, -1.2], to: '#a8d4ee', mat: 'glass' });
      lawn(b, px - 0.8, px + 0.8, -0.95, -0.72, '#74a355');
      lamp(b, MX + s * 2.6, -0.66, -1, 0.85);
      for (let i = 0; i < 3; i++) palm(b, MX + s * (0.8 + i * 0.75), -0.8, 0.52);
    }
    // the bronze of Allende at the corner of the square
    b.add(G.rbox(0.16, 0.18, 0.16, 0.02, { base: true }), '#e2dccf', { at: [0.55, Y, -1.55] });
    b.add(G.cyl(0.03, 0.045, 0.18, 8, { base: true }), '#5b6a58', { at: [0.55, Y + 0.18, -1.55], mat: 'metal' });
    b.add(G.sphere(0.028, 8, 6), '#5b6a58', { at: [0.55, Y + 0.38, -1.55], mat: 'metal' });
    for (let i = 0; i < 22; i++) folk(b, MX - 2.5 + rng() * 5, -0.7 - rng() * 0.95, rng);
    // the guard at the gate
    for (const s of [-1, 1]) folk(b, MX + s * 0.18, MZ + 0.32, () => 0.3, Y + 0.07, 1.05);

    // ----- the Plaza de Armas and the old centre -----
    const PX = -2.6;
    cathedral(b, PX, -2.2);
    plazaDeArmas(b, -4.1, -0.1, -0.62, -2.0, rng);
    audiencia(b, stoneWalls, -0.6, -2.55);
    portalBlock(b, stoneWalls, -5.05, -1.65, 1.6);
    church(b, -7.3, -1.25);
    entel(b, -4.35, -4.25);
    santaLucia(b, rng);
    block(b, stoneWalls, -2.0, -4.75, 1.5, 1.05, 0.9, { bay: 0.26, roof: 'hip' });
    block(b, stoneWalls, -0.3, -4.2, 1.2, 1.2, 0.9, { bay: 0.26, v1: 0.75 });
    block(b, flatWalls, -3.05, -6.0, 1.4, 0.9, 0.8, { bay: 0.22, v1: 0.75 });
    block(b, stoneWalls, -9.4, -2.4, 1.6, 1.3, 1.3, { bay: 0.26, roof: 'hip' });
    block(b, flatWalls, -9.6, -4.4, 1.3, 1.5, 0.9, { bay: 0.22 });
    block(b, stoneWalls, -5.0, -3.05, 1.2, 0.95, 0.8, { bay: 0.26, v1: 0.75, roof: 'hip' });

    // ----- Cerro San Cristobal -----
    const sy = Y + SUMMIT.h;
    virgin(b, SUMMIT.x, sy, SUMMIT.z);
    // the summit terrace with the open-air sanctuary below the statue
    b.add(G.cyl(0.62, 0.66, 0.05, 16, { base: true }), '#d8d1c2', { at: [SUMMIT.x + 0.1, sy - 0.04, SUMMIT.z + 0.25], scale: [1, 1, 0.55] });
    for (let i = 0; i < 4; i++) b.add(G.cyl(0.5 - i * 0.07, 0.5 - i * 0.07, 0.03, 16, 0), '#cfc6b4', { at: [SUMMIT.x + 0.1, sy + 0.01 + i * 0.03, SUMMIT.z + 0.36], scale: [1, 1, 0.45] });
    b.add(G.box(0.24, 0.16, 0.14, { base: true }), '#eee8dc', { at: [SUMMIT.x - 0.42, sy - 0.02, SUMMIT.z + 0.18] });
    b.add(G.prism(0.28, 0.1, 0.18), '#a9634c', { at: [SUMMIT.x - 0.42, sy + 0.14, SUMMIT.z + 0.18], rot: [0, PI / 2, 0], mat: 'flat' });
    b.add(G.box(0.012, 0.14, 0.012, { base: true }), '#f2f2f2', { at: [SUMMIT.x - 0.42, sy + 0.23, SUMMIT.z + 0.18] });
    b.add(G.box(0.07, 0.012, 0.012), '#f2f2f2', { at: [SUMMIT.x - 0.42, sy + 0.33, SUMMIT.z + 0.18] });
    for (let i = 0; i < 8; i++) folk(b, SUMMIT.x - 0.25 + rng() * 0.7, SUMMIT.z + 0.2 + rng() * 0.25, rng, sy + 0.02, 0.8);
    mast(b, 3.55, Y + hillH(3.55, -5.15) - 0.05, -5.15, 0.95);
    mast(b, 5.9, Y + hillH(5.9, -5.2) - 0.05, -5.2, 0.7);
    mast(b, 3.1, Y + hillH(3.1, -5.45) - 0.05, -5.45, 0.55);
    // woods on the lower slopes
    for (let i = 0; i < 170; i++) {
      const x = 0.2 + rng() * 9.8;
      const z = -6.2 + rng() * 3.0;
      const h = hillH(x, z);
      if (h < 0.06 || h > 1.85) continue;
      if (Math.abs(x - lerp(6.2, 5.0, h / 2.3)) < 0.22 && z > -4.9) continue; // keep the funicular clear
      const s = 0.1 + rng() * 0.1;
      const dark = rng() > 0.5;
      b.add(G.ico(s, 0), dark ? '#2f6338' : '#447c3f', { at: [x, Y + h + s * 0.6, z], scale: [1, 1.25, 1], to: dark ? '#4f8a48' : '#6fa552', mat: 'flat' });
    }
    // funicular: track on its trestle, stations and a red car
    const F0 = [6.25, -3.42];
    const F1 = [5.08, -4.72];
    const track = [];
    for (let i = 0; i <= 14; i++) {
      const x = lerp(F0[0], F1[0], i / 14);
      const z = lerp(F0[1], F1[1], i / 14);
      track.push([x, Y + Math.max(0, hillH(x, z)) + 0.06, z]);
    }
    for (let i = 0; i < 14; i++) {
      b.add(beam(track[i], track[i + 1], 0.13, 0.03), '#cfc8b8', {});
      for (const s of [-1, 1]) {
        const off = [s * 0.04 * 0.74, 0.022, s * 0.04 * 0.67];
        b.add(beam([track[i][0] + off[0], track[i][1] + off[1], track[i][2] + off[2]], [track[i + 1][0] + off[0], track[i + 1][1] + off[1], track[i + 1][2] + off[2]], 0.018), '#5c6066', { mat: 'metal' });
      }
      b.add(G.box(0.03, 0.08, 0.03, { base: true }), '#bdb6a6', { at: [track[i][0], track[i][1] - 0.09, track[i][2]] });
    }
    // lower station: a small stone lodge with a turret
    b.add(G.box(0.5, 0.26, 0.34, { base: true }), '#d8cdb6', { at: [6.42, Y, -3.3], to: '#e9e0cc' });
    b.add(taper(0.56, 0.4, 0.3, 0.06, 0.13), '#a9634c', { at: [6.42, Y + 0.26, -3.3], to: '#c98a6c', mat: 'flat' });
    b.add(facet(G.cyl(0.085, 0.09, 0.42, 8, { base: true })), '#dccfb6', { at: [6.7, Y, -3.2], to: '#eee6d4', mat: 'flat' });
    b.add(facet(G.cone(0.115, 0.16, 8, { base: true })), '#a9634c', { at: [6.7, Y + 0.42, -3.2], mat: 'flat' });
    b.add(G.extrude([[-0.06, 0], [0.06, 0], [0.06, 0.12], [0, 0.16], [-0.06, 0.12]], 0.02), '#4a3a2e', { at: [6.42, Y, -3.12] });
    // upper station
    b.add(G.rbox(0.3, 0.16, 0.22, 0.02, { base: true }), '#e9e0cc', { at: [F1[0] - 0.04, track[14][1] - 0.04, F1[1] - 0.06] });
    b.add(taper(0.36, 0.28, 0.2, 0.04, 0.08), '#a9634c', { at: [F1[0] - 0.04, track[14][1] + 0.12, F1[1] - 0.06], mat: 'flat' });

    // cable car from the summit down towards Providencia
    const K0 = [5.5, sy + 0.2, -4.95];
    const K1 = [8.55, Y + 0.42, -4.35];
    b.add(beam(K0, K1, 0.012), '#3d444c', {});
    b.add(beam([K0[0], K0[1], K0[2] - 0.1], [K1[0], K1[1], K1[2] - 0.1], 0.01), '#3d444c', {});
    b.add(G.box(0.3, 0.2, 0.3, { base: true }), '#e9e0cc', { at: [K0[0] - 0.05, sy - 0.02, K0[2] - 0.05] });
    b.add(G.box(0.36, 0.03, 0.36, { base: true }), '#a9634c', { at: [K0[0] - 0.05, sy + 0.18, K0[2] - 0.05] });
    b.add(G.rbox(0.42, 0.34, 0.34, 0.03, { base: true }), '#e3e6e8', { at: [K1[0] + 0.1, Y, K1[2]], to: '#f4f5f6' });
    b.add(G.box(0.5, 0.04, 0.42, { base: true }), '#d5392e', { at: [K1[0] + 0.1, Y + 0.38, K1[2]], mat: 'paint' });
    for (const t of [0.34, 0.68]) {
      const x = lerp(K0[0], K1[0], t);
      const z = lerp(K0[2], K1[2], t) - 0.05;
      const yTop = lerp(K0[1], K1[1], t);
      const g = Y + Math.max(0, hillH(x, z));
      b.add(G.cyl(0.02, 0.035, yTop - g + 0.03, 6, { base: true }), '#e6e9eb', { at: [x, g - 0.03, z], mat: 'paint' });
      b.add(G.box(0.03, 0.03, 0.2), '#e6e9eb', { at: [x, yTop + 0.01, z], mat: 'paint' });
    }

    // ----- Parque Forestal -----
    lawn(b, 5.95, 8.05, -2.9, -0.72, '#74a355');
    b.add(G.cyl(0.2, 0.22, 0.06, 14, { base: true }), '#e2dccf', { at: [7.0, Y + 0.03, -1.75] });
    b.add(G.cyl(0.16, 0.16, 0.02, 14, { base: true }), '#5fa8cf', { at: [7.0, Y + 0.08, -1.75], mat: 'glass' });
    b.add(G.cyl(0.03, 0.05, 0.16, 8, { base: true }), '#e2dccf', { at: [7.0, Y + 0.08, -1.75] });
    b.add(G.box(0.12, 0.012, 2.1, { base: true }), '#d9cfb8', { at: [7.0, Y + 0.03, -1.8] });
    for (const [x, z, s, o] of [[6.2, -1.0, 0.95, 0], [7.85, -1.05, 0.9, 1], [6.15, -2.35, 1.05, 1], [7.8, -2.5, 1.0, 0], [7.2, -2.95, 0.9, 0], [6.6, -2.75, 0.8, 0]]) plane(b, x, z, s, !!o);
    PROPS.bench(b, 6.55, -1.5, { y: Y, rot: PI / 2 });
    PROPS.bench(b, 7.45, -1.5, { y: Y, rot: -PI / 2 });
    for (let i = 0; i < 10; i++) folk(b, 6.1 + rng() * 1.8, -1.0 - rng() * 1.7, rng, Y + 0.03);
    lamp(b, 5.8, -0.66, -1, 0.85);
    lamp(b, 8.2, -0.66, -1, 0.85);

    // ----- Costanera Center -----
    const TX = 9.55;
    const TZ = -2.45;
    const PXc = TX + 0.45;
    // the mall: two stepped storeys of glass bands and white floor plates
    b.add(G.rbox(2.9, 0.06, 2.0, 0.03, { base: true }), '#d9dee2', { at: [PXc, Y, TZ + 0.05] });
    for (let i = 0; i < 3; i++) {
      const w = 2.86 - i * 0.12;
      const dd = 1.96 - i * 0.1;
      const yy = Y + 0.06 + i * 0.14;
      b.add(G.box(w - 0.04, 0.11, dd - 0.04, { base: true }), '#2a5f8f', { at: [PXc, yy, TZ + 0.05], to: '#7fbfe6', mat: 'glass' });
      b.add(G.rbox(w, 0.03, dd, 0.012, { base: true }), '#f4f6f7', { at: [PXc, yy + 0.11, TZ + 0.05] });
    }
    for (let i = 0; i < 12; i++) b.add(G.box(0.02, 0.4, 0.02, { base: true }), '#eef1f3', { at: [PXc - 1.38 + i * 0.25, Y + 0.06, TZ + 1.04] });
    b.add(G.box(1.0, 0.05, 0.2, { base: true }), '#f4f6f7', { at: [PXc - 0.55, Y + 0.24, TZ + 1.1] });
    b.add(G.box(0.8, 0.1, 0.02, { base: true }), '#d5392e', { at: [PXc + 0.75, Y + 0.3, TZ + 1.06], mat: 'paint' });
    b.add(G.box(0.62, 0.035, 0.022, { base: true }), '#ffffff', { at: [PXc + 0.75, Y + 0.33, TZ + 1.07] });
    // roof: skylight ridges, plant and a terrace
    for (let i = 0; i < 4; i++) b.add(G.prism(0.2, 0.08, 1.0), '#7fbfe6', { at: [PXc + 0.55 + i * 0.24, Y + 0.48, TZ + 0.35], mat: 'glass' });
    b.add(G.box(0.5, 0.18, 0.3, { base: true }), '#c6ccd1', { at: [TX - 0.75, Y + 0.48, TZ - 0.65], mat: 'metal' });
    for (let i = 0; i < 6; i++) folk(b, PXc - 1.2 + rng() * 2.2, TZ + 1.2 + rng() * 0.3, rng);
    costanera(b, q, TX, TZ);
    // the lower towers of the centre on the podium
    glassTower(b, q, TX + 1.42, TZ - 0.55, { w: 0.6, d: 0.52, h: 1.3, strip: CW.fins, crown: 'frame', taper: 1, clo: '#2f7aa8', chi: '#8fd0e6' });
    glassTower(b, q, TX - 0.95, TZ - 0.75, { w: 0.5, d: 0.46, h: 0.8, strip: CW.fins, crown: 'frame', taper: 1, clo: '#2f7aa8', chi: '#8fd0e6' });

    // ----- Sanhattan -----
    titanium(b, 12.05, -4.0);
    glassTower(b, q, 7.75, -3.95, { w: 0.72, d: 0.62, h: 2.0, strip: CW.grid, crown: 'step', taper: 0.93, clo: '#2f7f86', chi: '#a5d8d6' });
    glassTower(b, q, 14.55, -3.55, { w: 0.82, d: 0.66, h: 2.45, strip: CW.ribbon, crown: 'slant', taper: 0.95, clo: '#2c6aa8', chi: '#a4d2f2' });
    roundTower(b, q, 16.9, -2.85, 0.36, 1.95, CW.fins);
    glassTower(b, q, 18.65, -3.75, { w: 0.86, d: 0.72, h: 2.3, chamfer: 0.16, strip: CW.grid, crown: 'step', taper: 0.95, clo: '#2f7f86', chi: '#a5d8d6' });
    glassTower(b, q, 20.55, -2.95, { w: 0.74, d: 0.62, h: 1.75, strip: CW.cost, bay: 0.06, crown: 'frame', taper: 0.97 });
    glassTower(b, q, 13.05, -5.2, { w: 0.7, d: 0.6, h: 1.4, strip: CW.fins, crown: 'frame', taper: 1 });
    glassTower(b, q, 22.4, -4.4, { w: 0.8, d: 0.66, h: 1.5, strip: CW.ribbon, crown: 'step', taper: 0.96 });
    gam(b, 14.6, -1.5);
    for (let i = 0; i < 12; i++) folk(b, 13.2 + rng() * 2.8, -0.75 - rng() * 0.25, rng);
    block(b, flatWalls, 18.35, -1.75, 1.25, 1.0, 0.9, { bay: 0.22, trim: '#fbfaf6' });
    block(b, flatWalls, 20.55, -1.45, 1.2, 0.75, 0.7, { bay: 0.22, v1: 0.75, trim: '#fbfaf6' });
    block(b, flatWalls, 22.4, -2.3, 1.2, 1.3, 1.0, { bay: 0.22, trim: '#fbfaf6' });
    for (const [x, z, w, h, d] of [[11.0, -5.6, 1.0, 0.9, 0.7], [15.9, -5.0, 1.3, 1.1, 0.8], [17.3, -5.7, 1.2, 0.8, 0.7], [20.3, -5.1, 1.2, 1.15, 0.8], [-1.2, -6.2, 1.2, 0.7, 0.7]]) {
      block(b, flatWalls, x, z, w, h, d, { bay: 0.22, v1: h > 1.0 ? 1 : 0.75, trim: '#f3f0e8' });
    }

    // ----- the back of the valley: low roofs and trees up to the foothills -----
    for (const [x, z, w, h, d] of [[13.9, -6.3, 1.3, 0.6, 0.6], [15.6, -6.4, 1.0, 0.5, 0.5], [19.0, -6.3, 1.4, 0.6, 0.6], [21.4, -6.0, 1.2, 0.75, 0.6], [-4.6, -6.5, 1.2, 0.5, 0.5], [-9.2, -6.1, 1.4, 0.6, 0.6]]) {
      block(b, flatWalls, x, z, w, h, d, { bay: 0.22, v1: 0.5, trim: '#f3f0e8', roof: 'hip', pitch: 0.12, tile: '#b9775c', tile2: '#d09174' });
    }
    for (let i = 0; i < 60; i++) {
      const x = rng() < 0.6 ? 11 + rng() * 12 : -10 + rng() * 6;
      const z = -4.9 - rng() * 1.8;
      if (luciaH(x, z) > 0) continue;
      const s = 0.12 + rng() * 0.1;
      b.add(G.ico(s, 0), rng() > 0.5 ? '#3f7742' : '#5f8f46', { at: [x, Y + s * 0.8, z], scale: [1, 1.1, 1], to: '#86ad55', mat: 'flat' });
    }

    // ----- trees and lamps along the front of the band -----
    for (const [x, z, s, o] of [[11.65, -0.9, 0.75, 0], [12.5, -0.95, 0.72, 1], [16.4, -1.0, 0.8, 0], [17.4, -1.05, 0.78, 1], [19.5, -0.95, 0.8, 0], [21.5, -0.9, 0.78, 1],
      [16.5, -4.4, 0.8, 0], [19.6, -4.4, 0.85, 1], [-6.0, -0.9, 0.78, 1], [-8.4, -0.95, 0.8, 0], [-6.35, -2.75, 0.85, 0], [-8.6, -3.4, 0.8, 1], [-3.7, -3.0, 0.75, 0], [-1.2, -3.4, 0.8, 1]]) plane(b, x, z, s, !!o);
    for (const x of [-7.9, -4.3, 11.2, 13.5, 15.7, 19.0, 21.0]) lamp(b, x, -0.66, -1, 0.85);
    for (let i = 0; i < 24; i++) folk(b, -9 + rng() * 31, -0.6 - rng() * 0.2, rng);
    kiosk(b, 13.15, -0.95);
    busStop(b, 19.9, -0.78);

    object.add(b.build());
    object.add(texMesh(palaceWalls, palaceTex()));
    object.add(texMesh(stoneWalls, stoneTex.map));
    object.add(texMesh(flatWalls, flatTex.map));
    const glass = new THREE.Mesh(q.geometry(), new THREE.MeshStandardMaterial({ map: curtainTex(), vertexColors: true, roughness: 0.28, metalness: 0.4 }));
    glass.castShadow = true;
    glass.receiveShadow = true;
    glass.name = 'santiago-curtain-walls';
    object.add(glass);
    // granite paving under everything, from the far pavement back to the mountains
    const pav = bandPaving();
    pav.repeat.set(40, 6.7);
    const paving = new THREE.Mesh(new THREE.PlaneGeometry(40, 6.7), new THREE.MeshStandardMaterial({ map: pav, roughness: 0.95 }));
    paving.rotation.x = -PI / 2;
    paving.position.set(6.5, Y + 0.0015, -3.85);
    paving.receiveShadow = true;
    object.add(paving);

    // ----- things that move -----
    // the Bicentennial flag on its great mast in front of the palace
    const mastH = 2.95;
    const big = flag(drawFlag, { h: mastH, w: 1.15, fh: 0.74 });
    big.position.set(MX, Y, -0.8);
    big.children[0].visible = false;
    object.add(big);
    const fb = new Bake();
    fb.add(G.cyl(0.12, 0.14, 0.05, 12, { base: true }), '#cfc6b4', { at: [MX, Y, -0.8] });
    fb.add(G.cyl(0.07, 0.09, 0.06, 10, { base: true }), '#d9d3c6', { at: [MX, Y + 0.05, -0.8] });
    fb.add(G.cyl(0.018, 0.03, mastH, 8, { base: true }), '#eef0f1', { at: [MX, Y, -0.8], mat: 'metal' });
    fb.add(G.sphere(0.035, 8, 6), '#e2b84a', { at: [MX, Y + mastH + 0.02, -0.8], mat: 'metal' });
    // the funicular car
    const car = new THREE.Group();
    fb.add(G.box(0.001, 0.001, 0.001), '#000000', { at: [MX, -1, -0.8], mat: 'metal' });
    object.add(fb.build());
    {
      const cb = new Bake();
      cb.add(G.rbox(0.17, 0.13, 0.3, 0.025, { base: true }), '#d5392e', { at: [0, 0.02, 0], mat: 'paint' });
      cb.add(G.box(0.175, 0.05, 0.24), '#27323f', { at: [0, 0.105, 0], mat: 'paint' });
      cb.add(G.rbox(0.19, 0.025, 0.32, 0.01, { base: true }), '#f4f1e8', { at: [0, 0.15, 0], mat: 'paint' });
      car.add(cb.build());
    }
    car.rotation.order = 'YXZ';
    car.rotation.y = Math.atan2(F1[0] - F0[0], F1[1] - F0[1]);
    object.add(car);

    // cable-car gondolas, one instanced mesh
    let gondolas;
    {
      const gb = new Bake();
      gb.add(G.box(0.012, 0.09, 0.012, { base: true }), '#3d444c', { at: [0, -0.09, 0], mat: 'paint' });
      gb.add(G.rbox(0.12, 0.11, 0.1, 0.03), '#f2c230', { at: [0, -0.14, 0], mat: 'paint' });
      gb.add(G.box(0.124, 0.04, 0.08), '#2b3745', { at: [0, -0.125, 0], mat: 'paint' });
      const proto = gb.build().children[0];
      gondolas = new THREE.InstancedMesh(proto.geometry, proto.material, 6);
      gondolas.castShadow = true;
      gondolas.frustumCulled = false;
      object.add(gondolas);
    }

    // condors circling over the hill
    const birds = new THREE.Group();
    {
      const pos = [];
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * PI * 2 + i * 0.5;
        const r = 1.1 + i * 0.35;
        const bx = Math.cos(a) * r;
        const bz = Math.sin(a) * r * 0.6;
        const by = i * 0.16;
        const tx = -Math.sin(a);
        const tz = Math.cos(a);
        const s = 0.15;
        pos.push(bx, by, bz, bx + tz * s + tx * -0.05, by + 0.035, bz - tx * s + tz * -0.05, bx + tx * 0.06, by, bz + tz * 0.06);
        pos.push(bx, by, bz, bx + tx * 0.06, by, bz + tz * 0.06, bx - tz * s + tx * -0.05, by + 0.035, bz + tx * s + tz * -0.05);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      birds.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#2a2a33', side: THREE.DoubleSide })));
      birds.position.set(4.9, Y + 3.25, -4.2);
      object.add(birds);
    }

    // aircraft warning lights
    const beacons = new THREE.Mesh(
      mergeGeometries([
        new THREE.SphereGeometry(0.035, 8, 6).translate(TX + 0.06, Y + 5.12, TZ - 0.05),
        new THREE.SphereGeometry(0.03, 8, 6).translate(12.05, Y + 4.36, -4.0),
        new THREE.SphereGeometry(0.03, 8, 6).translate(3.55, Y + hillH(3.55, -5.15) + 1.14, -5.15),
        new THREE.SphereGeometry(0.03, 8, 6).translate(-4.35, Y + 3.95, -4.25),
      ], false),
      new THREE.MeshBasicMaterial({ color: '#ff4a3a', toneMapped: false, fog: false }),
    );
    object.add(beacons);

    const M4 = new THREE.Matrix4();
    return {
      object,
      update(t) {
        big.userData.update(t);
        // the funicular glides up and down, pausing at each station
        const ph = (t * 0.06) % 2;
        let k = ph < 1 ? ph : 2 - ph;
        k = Math.min(1, Math.max(0, (k - 0.08) / 0.84));
        k = k * k * (3 - 2 * k);
        const f = k * 14;
        const i = Math.min(13, Math.floor(f));
        const a = track[i];
        const c = track[i + 1];
        const u = f - i;
        car.position.set(lerp(a[0], c[0], u), lerp(a[1], c[1], u) + 0.02, lerp(a[2], c[2], u));
        car.rotation.x = -Math.atan2(c[1] - a[1], Math.hypot(c[0] - a[0], c[2] - a[2]));
        for (let n = 0; n < 6; n++) {
          let g = (t * 0.02 + n / 6) % 1;
          if (n % 2) g = 1 - g;
          const zo = n % 2 ? -0.1 : 0;
          M4.makeTranslation(lerp(K0[0], K1[0], g), lerp(K0[1], K1[1], g), lerp(K0[2], K1[2], g) + zo);
          gondolas.setMatrixAt(n, M4);
        }
        gondolas.instanceMatrix.needsUpdate = true;
        birds.rotation.y = t * 0.22;
        beacons.visible = t % 1.6 < 0.9;
      },
    };
  },

  // Detail for the playing field: flat paint, puddles and leaves on the cells
  // the walker uses, and slim lamp posts only in the hedge by the photo spots.
  field(ctx) {
    return fieldArt(ctx);
  },
};
