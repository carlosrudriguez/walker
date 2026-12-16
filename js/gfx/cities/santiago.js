// Santiago de Chile: a crystal-clear winter morning after rain. The glass
// towers of "Sanhattan" around the Gran Torre Costanera, the Palacio de La
// Moneda with its giant flag, Cerro San Cristobal with the Virgin on its
// summit, and the snow-covered Andes behind everything.

import { THREE, Bake, G, MAT, PROPS, canvasTex, facadeTex, flag, mulberry } from '../kit.js';
import { PAVE_H } from '../ground.js';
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
  return (x, z) => {
    let h = 0;
    for (const p of peaks) {
      const ex = (x - p.x) / p.r;
      if (ex > 1 || ex < -1) continue;
      const ez = Math.max(0, z - p.z) / (p.r * p.k);
      const d = Math.sqrt(ex * ex + ez * ez);
      if (d < 1) h = Math.max(h, p.h * (1 - d));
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
    x0: -17, x1: 31, z0: -7.5, z1: -5.0, nx: 200, nz: 10, seed: 77, jitter: 0.34,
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
  const mesh = new THREE.Mesh(mergeGeometries([range, hill], false), MAT.flat);
  range.dispose();
  hill.dispose();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- textures ----------

function palaceTex() {
  const map = canvasTex(256, 128, (c, w, h) => {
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
    }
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

// A glass office tower: lobby plinth, tapered curtain wall with floor lines, and a crown.
function glassTower(b, x, z, o) {
  const { w, d, h } = o;
  const lo = o.lo || '#2f6fae';
  const hi = o.hi || '#9fd2f0';
  const k = o.taper === undefined ? 0.94 : o.taper;
  const fin = o.fin || '#eef3f7';
  // lobby
  b.add(G.rbox(w + 0.12, 0.08, d + 0.12, 0.02, { base: true }), '#c9cdd0', { at: [x, Y, z] });
  b.add(G.box(w * 0.92, 0.2, d * 0.92, { base: true }), '#1c3550', { at: [x, Y + 0.08, z], mat: 'glass' });
  b.add(G.rbox(w + 0.07, 0.05, d + 0.07, 0.02, { base: true }), fin, { at: [x, Y + 0.28, z] });
  const y0 = Y + 0.33;
  b.add(taper(w, d, w * k, d * k, h), lo, { at: [x, y0, z], to: hi, mat: 'glass' });
  const step = o.step || 0.2;
  for (let y = step * 0.8; y < h - 0.05; y += step) {
    const s = lerp(1, k, y / h);
    b.add(G.box(w * s + 0.014, 0.026, d * s + 0.014), o.line || '#d3e6f3', { at: [x, y0 + y, z] });
  }
  // corner fins
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.add(taper(0.035, 0.035, 0.035, 0.035, h + 0.02, [(sx * w * (k - 1)) / 2, (sz * d * (k - 1)) / 2]), fin, {
        at: [x + (sx * w) / 2, y0, z + (sz * d) / 2], mat: 'paint',
      });
    }
  }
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
function costanera(b, cx, cz) {
  const H = 5.16; // top of the crown above the pavement
  const ROOF = 4.6;
  const wAt = (y) => {
    const t = y / H;
    return 0.96 - 0.13 * t - 0.29 * t * t;
  };
  const lo = '#2a6cb2';
  const hi = '#a9d8f5';
  const coreLo = '#173f73';
  const coreHi = '#5a98cc';
  const cuts = [0, 0.8, 1.7, 2.6, 3.4, 4.05, ROOF];
  for (let i = 0; i < cuts.length - 1; i++) {
    const ya = cuts[i];
    const yb = cuts[i + 1];
    const wa = wAt(ya);
    const wb = wAt(yb);
    b.add(taper(wa * 0.86, wa * 0.86, wb * 0.86, wb * 0.86, yb - ya).translate(0, ya, 0), mix(coreLo, coreHi, ya / ROOF), {
      at: [cx, Y, cz], to: mix(coreLo, coreHi, yb / ROOF), mat: 'glass',
    });
    for (let k = 0; k < 4; k++) {
      const t = 0.07;
      const g = taper(wa * 0.72, t, wb * 0.72, t, yb - ya, [0, (wb - wa) / 2]).translate(0, ya, wa / 2 - t / 2);
      b.add(g, mix(lo, hi, ya / ROOF), { at: [cx, Y, cz], rot: [0, (k * PI) / 2, 0], to: mix(lo, hi, yb / ROOF), mat: 'glass' });
      // bright edge mullions that draw the slender outline
      for (const s of [-1, 1]) {
        const e = taper(0.03, 0.03, 0.03, 0.03, yb - ya, [(s * (wb - wa) * 0.72) / 2, (wb - wa) / 2]).translate((s * wa * 0.72) / 2, ya, wa / 2 - 0.01);
        b.add(e, '#e6f1f9', { at: [cx, Y, cz], rot: [0, (k * PI) / 2, 0], mat: 'paint' });
      }
    }
  }
  // floor lines
  for (let y = 0.62; y < ROOF - 0.05; y += 0.19) {
    const w = wAt(y);
    for (let k = 0; k < 4; k++) {
      const g = G.box(w * 0.72, 0.026, 0.02).translate(0, y, w / 2 + 0.004);
      b.add(g, '#cfe4f4', { at: [cx, Y, cz], rot: [0, (k * PI) / 2, 0] });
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
    for (let i = 0; i <= 4; i++) {
      const u = i / 4 - 0.5;
      b.add(beam([u * wr * 0.72, ROOF, wr / 2 - 0.015], [u * wt * 0.72, H, wt / 2 - 0.015], 0.028), steel, opts);
    }
    for (let j = 1; j <= 3; j++) {
      const y = lerp(ROOF, H, j / 3);
      const w = wAt(y);
      b.add(G.box(w * 0.72 + 0.03, 0.028, 0.028).translate(0, y, w / 2 - 0.015), j === 3 ? '#e6f1f9' : steel, opts);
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
function roundTower(b, x, z, r, h, lo, hi) {
  b.add(G.cyl(r + 0.1, r + 0.12, 0.08, 20, { base: true }), '#c9cdd0', { at: [x, Y, z] });
  b.add(G.cyl(r * 0.92, r * 0.92, 0.2, 20, { base: true }), '#1c3550', { at: [x, Y + 0.08, z], mat: 'glass' });
  b.add(G.cyl(r + 0.05, r + 0.05, 0.05, 20, { base: true }), '#eef3f7', { at: [x, Y + 0.28, z] });
  const y0 = Y + 0.33;
  b.add(G.cyl(r * 0.95, r, h, 20, { base: true }), lo, { at: [x, y0, z], to: hi, mat: 'glass' });
  for (let y = 0.17; y < h - 0.05; y += 0.2) {
    const rr = lerp(r, r * 0.95, y / h) + 0.008;
    b.add(G.cyl(rr, rr, 0.026, 20, { base: true }), '#d3e6f3', { at: [x, y0 + y, z] });
  }
  b.add(G.cyl(r * 0.95 + 0.04, r * 0.95 + 0.04, 0.06, 20, { base: true }), '#eef3f7', { at: [x, y0 + h, z] });
  b.add(G.cyl(r * 0.7, r * 0.74, 0.16, 20, { base: true }), '#5d82a4', { at: [x, y0 + h + 0.06, z], to: '#8fb1cc', mat: 'glass' });
  b.add(G.cyl(r * 0.8, r * 0.8, 0.03, 20, { base: true }), '#e4e8ea', { at: [x, y0 + h + 0.22, z] });
  b.add(G.torus(r * 0.5, 0.012, 4, 20), '#d9483a', { at: [x, y0 + h + 0.255, z], rot: [PI / 2, 0, 0] });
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

// ---------- the city ----------

export default {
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

  build(ctx) {
    const { game } = ctx;
    const b = new Bake();
    const object = new THREE.Group();
    const rng = mulberry(909);

    object.add(buildTerrain());

    // ----- textured facades -----
    const palaceWalls = [];
    const stoneWalls = [];
    const flatWalls = [];
    const stoneTex = facadeTex({ cols: 4, rows: 4, wall: '#dcd4c3', glass: '#4f5d6e', frame: 'rgba(250,246,236,0.85)', band: 'rgba(120,110,95,0.35)', sill: '#c2b9a6', winW: 0.46, winH: 0.62, seed: 5 });
    const flatTex = facadeTex({ cols: 4, rows: 4, wall: '#efeae0', glass: '#5c7890', frame: 'rgba(255,255,255,0.9)', band: '#d8d0c0', sill: '#b9c4cc', winW: 0.62, winH: 0.5, seed: 8 });

    // ----- La Moneda and its plaza -----
    const MX = 2.9;
    const MZ = -1.75;
    const palace = moneda(b, palaceWalls, MX, MZ);
    lawn(b, 0.35, 2.25, -1.45, -0.72);
    lawn(b, 3.55, 5.45, -1.45, -0.72);
    for (const s of [-1, 1]) {
      // clipped hedges and flower beds framing the central walk
      b.add(G.rbox(0.1, 0.1, 0.7, 0.03, { base: true }), '#3c7a3e', { at: [MX + s * 0.56, Y + 0.03, -1.08], to: '#5fa24e' });
      for (let i = 0; i < 4; i++) palm(b, MX + s * (1.0 + i * 0.55), -0.98 + (i % 2) * 0.0, 0.62);
      lamp(b, MX + s * 2.45, -0.62, -1, 0.9);
      PROPS.bench(b, MX + s * 1.3, -0.6, { y: Y, rot: PI });
    }
    // bronze statue on a plinth beside the walk
    b.add(G.rbox(0.16, 0.2, 0.16, 0.02, { base: true }), '#e2dccf', { at: [1.3, Y + 0.03, -1.1] });
    b.add(G.cyl(0.03, 0.045, 0.2, 8, { base: true }), '#5b6a58', { at: [1.3, Y + 0.23, -1.1], mat: 'metal' });
    b.add(G.sphere(0.03, 8, 6), '#5b6a58', { at: [1.3, Y + 0.45, -1.1], mat: 'metal' });
    // puddles left by the night's rain
    for (const [px, pz, pr] of [[2.3, -0.62, 0.2], [4.6, -0.55, 0.14], [6.6, -0.7, 0.22], [12.2, -0.75, 0.18], [-1.0, -0.7, 0.2], [15.4, -0.8, 0.2]]) {
      b.add(G.cyl(pr, pr, 0.004, 14), '#8fb4d6', { at: [px, Y + 0.004, pz], scale: [1.5, 1, 0.75], mat: 'glass' });
    }

    // ----- Cerro San Cristobal -----
    const sy = Y + SUMMIT.h;
    virgin(b, SUMMIT.x, sy, SUMMIT.z);
    mast(b, 3.55, Y + hillH(3.55, -5.15) - 0.05, -5.15, 0.95);
    mast(b, 5.9, Y + hillH(5.9, -5.2) - 0.05, -5.2, 0.7);
    // woods on the lower slopes
    for (let i = 0; i < 150; i++) {
      const x = 0.2 + rng() * 9.8;
      const z = -6.2 + rng() * 3.0;
      const h = hillH(x, z);
      if (h < 0.06 || h > 1.75) continue;
      if (Math.abs(x - lerp(6.2, 5.0, (h / 2.3))) < 0.22 && z > -4.9) continue; // keep the funicular clear
      const s = 0.1 + rng() * 0.1;
      const dark = rng() > 0.5;
      b.add(G.ico(s, 0), dark ? '#2f6338' : '#447c3f', { at: [x, Y + h + s * 0.6, z], scale: [1, 1.25, 1], to: dark ? '#4f8a48' : '#6fa552', mat: 'flat' });
    }
    // funicular: track, stations and a red car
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
    }
    // lower station: a small stone lodge with a turret
    b.add(G.box(0.5, 0.26, 0.34, { base: true }), '#d8cdb6', { at: [6.42, Y, -3.3], to: '#e9e0cc' });
    b.add(taper(0.56, 0.4, 0.3, 0.06, 0.13), '#a9634c', { at: [6.42, Y + 0.26, -3.3], to: '#c98a6c', mat: 'flat' });
    b.add(facet(G.cyl(0.085, 0.09, 0.42, 8, { base: true })), '#dccfb6', { at: [6.7, Y, -3.2], to: '#eee6d4', mat: 'flat' });
    b.add(facet(G.cone(0.115, 0.16, 8, { base: true })), '#a9634c', { at: [6.7, Y + 0.42, -3.2], mat: 'flat' });
    // upper station
    b.add(G.rbox(0.3, 0.16, 0.22, 0.02, { base: true }), '#e9e0cc', { at: [F1[0] - 0.04, track[14][1] - 0.04, F1[1] - 0.06] });
    b.add(taper(0.36, 0.28, 0.2, 0.04, 0.08), '#a9634c', { at: [F1[0] - 0.04, track[14][1] + 0.12, F1[1] - 0.06], mat: 'flat' });

    // cable car from the summit down towards Providencia
    const K0 = [5.5, sy + 0.2, -4.95];
    const K1 = [8.55, Y + 0.42, -4.35];
    b.add(beam(K0, K1, 0.012), '#3d444c', {});
    b.add(G.box(0.3, 0.2, 0.24, { base: true }), '#e9e0cc', { at: [K0[0] - 0.05, sy - 0.02, K0[2]] });
    b.add(G.box(0.36, 0.03, 0.3, { base: true }), '#a9634c', { at: [K0[0] - 0.05, sy + 0.18, K0[2]] });
    b.add(G.rbox(0.42, 0.34, 0.34, 0.03, { base: true }), '#e3e6e8', { at: [K1[0] + 0.1, Y, K1[2]], to: '#f4f5f6' });
    b.add(G.box(0.5, 0.04, 0.42, { base: true }), '#d5392e', { at: [K1[0] + 0.1, Y + 0.38, K1[2]], mat: 'paint' });
    for (const t of [0.34, 0.68]) {
      const x = lerp(K0[0], K1[0], t);
      const z = lerp(K0[2], K1[2], t);
      const yTop = lerp(K0[1], K1[1], t);
      const g = Y + Math.max(0, hillH(x, z));
      b.add(G.cyl(0.02, 0.035, yTop - g + 0.03, 6, { base: true }), '#e6e9eb', { at: [x, g - 0.03, z], mat: 'paint' });
      b.add(G.box(0.03, 0.03, 0.2), '#e6e9eb', { at: [x, yTop + 0.01, z], mat: 'paint' });
    }

    // ----- Sanhattan -----
    const TX = 9.55;
    const TZ = -2.45;
    // Costanera Center mall: the podium the great tower stands in
    b.add(G.rbox(2.9, 0.44, 2.0, 0.05, { base: true }), '#d9dee2', { at: [TX + 0.45, Y, TZ + 0.05], to: '#f1f3f4' });
    b.add(G.box(2.6, 0.2, 2.02, { base: true }), '#2a5f8f', { at: [TX + 0.45, Y + 0.08, TZ + 0.05], to: '#6fb0dc', mat: 'glass' });
    b.add(G.box(2.92, 0.2, 1.7, { base: true }), '#2a5f8f', { at: [TX + 0.45, Y + 0.08, TZ + 0.05], to: '#6fb0dc', mat: 'glass' });
    for (let i = 0; i < 9; i++) b.add(G.box(0.03, 0.26, 2.04, { base: true }), '#eef1f3', { at: [TX + 0.45 - 1.2 + i * 0.3, Y + 0.05, TZ + 0.05] });
    b.add(G.rbox(2.98, 0.05, 2.08, 0.02, { base: true }), '#fafbfb', { at: [TX + 0.45, Y + 0.44, TZ + 0.05] });
    b.add(G.box(2.7, 0.02, 1.8, { base: true }), '#b7bec4', { at: [TX + 0.45, Y + 0.49, TZ + 0.05] });
    // skylights and a red sign on the mall roof
    for (let i = 0; i < 3; i++) {
      b.add(G.prism(0.22, 0.09, 0.9), '#7fbfe6', { at: [TX + 1.0 + i * 0.3, Y + 0.51, TZ + 0.35], mat: 'glass' });
    }
    b.add(G.box(0.7, 0.14, 0.03, { base: true }), '#d5392e', { at: [TX + 0.9, Y + 0.25, TZ + 1.065], mat: 'paint' });
    b.add(G.box(0.5, 0.2, 0.3, { base: true }), '#c6ccd1', { at: [TX - 0.6, Y + 0.51, TZ - 0.6], mat: 'metal' });
    costanera(b, TX, TZ);
    // lower towers of the centre, on the podium
    glassTower(b, TX + 1.42, TZ - 0.55, { w: 0.6, d: 0.5, h: 1.25, lo: '#2f7aa8', hi: '#8fd0e6', crown: 'frame', taper: 1 });
    titanium(b, 12.45, -3.55);
    roundTower(b, 13.2, -1.75, 0.34, 1.85, '#2b7397', '#95d2e4');
    glassTower(b, 7.75, -3.85, { w: 0.72, d: 0.62, h: 2.05, lo: '#356fa6', hi: '#a9d3f0', crown: 'step', taper: 0.93 });
    // further east along Avenida Apoquindo
    glassTower(b, 14.75, -3.3, { w: 0.8, d: 0.66, h: 2.45, lo: '#2c6aa8', hi: '#a4d2f2', crown: 'slant', taper: 0.95 });
    glassTower(b, 17.45, -3.5, { w: 0.74, d: 0.62, h: 2.0, lo: '#2f7aa8', hi: '#98d4e8', crown: 'frame', taper: 0.96 });
    glassTower(b, 20.3, -3.2, { w: 0.7, d: 0.6, h: 1.7, lo: '#35689e', hi: '#a9d0ee', crown: 'step', taper: 0.94 });
    block(b, flatWalls, 16.05, -2.0, 1.3, 1.5, 0.9, { bay: 0.22, trim: '#fbfaf6' });
    block(b, flatWalls, 18.85, -2.2, 1.4, 1.15, 1.0, { bay: 0.22, v1: 0.75, trim: '#fbfaf6' });
    block(b, flatWalls, 21.6, -2.1, 1.2, 1.4, 1.0, { bay: 0.22, trim: '#fbfaf6' });
    // quieter blocks filling in behind
    for (const [x, z, w, h, d] of [[10.6, -4.9, 1.2, 1.1, 0.8], [13.9, -4.8, 1.1, 1.3, 0.8], [16.2, -4.7, 1.3, 1.0, 0.8], [18.7, -4.9, 1.2, 1.35, 0.8], [21.2, -4.7, 1.2, 1.0, 0.8]]) {
      block(b, flatWalls, x, z, w, h, d, { bay: 0.22, v1: h > 1.2 ? 1 : 0.75, trim: '#f3f0e8' });
    }

    // ----- the old centre, west of the palace -----
    church(b, -1.85, -1.35);
    entel(b, -3.55, -4.0);
    block(b, stoneWalls, -4.75, -2.3, 2.1, 1.3, 1.5, { bay: 0.26, roof: 'hip', pitch: 0.24 });
    block(b, stoneWalls, -7.6, -2.5, 1.9, 1.75, 1.3, { bay: 0.26 });
    block(b, stoneWalls, -0.75, -4.2, 1.5, 1.1, 0.9, { bay: 0.26, v1: 0.75, roof: 'hip' });
    block(b, stoneWalls, -5.6, -4.6, 1.6, 1.25, 0.9, { bay: 0.26 });
    block(b, flatWalls, -8.2, -4.7, 1.3, 1.6, 0.9, { bay: 0.22 });
    block(b, stoneWalls, -10.4, -2.6, 1.8, 1.4, 1.3, { bay: 0.26, roof: 'hip' });

    // ----- parks, trees and street furniture in the landmark zone -----
    lawn(b, 5.95, 8.05, -2.9, -0.72, '#74a355'); // Parque Forestal
    b.add(G.cyl(0.2, 0.22, 0.06, 14, { base: true }), '#e2dccf', { at: [7.0, Y + 0.03, -1.75] });
    b.add(G.cyl(0.16, 0.16, 0.02, 14, { base: true }), '#5fa8cf', { at: [7.0, Y + 0.08, -1.75], mat: 'glass' });
    b.add(G.cyl(0.03, 0.05, 0.16, 8, { base: true }), '#e2dccf', { at: [7.0, Y + 0.08, -1.75] });
    for (const [x, z, s, o] of [[6.2, -1.0, 0.95, 0], [7.85, -1.05, 0.9, 1], [6.15, -2.35, 1.05, 1], [7.8, -2.5, 1.0, 0], [7.2, -2.95, 0.9, 0], [6.6, -2.75, 0.8, 0]]) plane(b, x, z, s, !!o);
    PROPS.bench(b, 6.55, -1.5, { y: Y, rot: PI / 2 });
    PROPS.bench(b, 7.45, -1.5, { y: Y, rot: -PI / 2 });
    lamp(b, 5.8, -0.62, -1, 0.9);
    lamp(b, 8.2, -0.62, -1, 0.9);
    for (const [x, z, s, o] of [[-0.4, -1.0, 0.9, 1], [-0.25, -2.6, 1.0, 0], [-3.1, -1.1, 0.95, 0], [-3.35, -2.4, 0.9, 1], [-6.2, -1.3, 1.0, 0], [-6.3, -3.0, 0.9, 0], [-9.0, -1.4, 0.95, 1],
      [11.6, -0.95, 0.75, 0], [12.4, -0.95, 0.75, 1], [14.0, -1.2, 0.95, 0], [15.0, -1.5, 0.9, 1], [17.1, -1.5, 1.0, 0], [17.6, -2.4, 0.9, 0], [20.0, -1.6, 0.95, 1], [20.4, -2.1, 0.9, 0],
      [9.2, -4.7, 0.9, 0], [12.2, -5.0, 0.9, 0], [15.1, -4.9, 0.85, 0], [-2.4, -4.6, 0.9, 0], [-4.2, -4.4, 0.85, 1]]) plane(b, x, z, s, !!o);
    for (const x of [8.5, 9.1, 10.3, 10.9]) palm(b, x, -1.05, 0.6);
    lawn(b, 13.6, 15.4, -1.75, -0.8, '#74a355');
    lawn(b, 16.9, 17.9, -2.8, -1.2, '#74a355');
    lawn(b, -1.0, 0.0, -3.0, -0.8, '#74a355');
    lawn(b, -3.6, -2.9, -2.9, -0.8, '#74a355');
    for (const x of [-4.4, -1.1, 11.2, 14.3, 17.2]) lamp(b, x, -0.62, -1, 0.9);

    // ----- street dressing beside the crossing -----
    const rows = game.rows;
    for (let r = 1; r < rows.length - 1; r++) {
      if (rows[r].kind !== 'safe') continue;
      const z = r + 0.5;
      const grass = rows[r].style === 'grass';
      for (const [x, k] of [[-1.9, 0], [-3.5, 1], [-5.3, 0], [-7.1, 1], [-9.0, 0], [14.9, 1], [16.5, 0], [18.3, 1], [20.1, 0], [22.0, 1]]) {
        if (k && grass) palm(b, x, z, 0.78);
        else plane(b, x, z, 0.95, x < -5 || x > 20);
      }
      for (const x of [-2.7, -6.2, 15.7, 19.2]) lamp(b, x, z - 0.05, 1, 1.15);
    }
    const zn = rows.length - 1 + 0.55;
    for (const [x, o] of [[-1.8, 0], [-4.4, 1], [-6.6, 0], [-8.8, 0], [14.8, 0], [18.6, 1], [20.8, 0]]) plane(b, x, zn, 0.98, !!o);
    for (const x of [-5.5, 15.9, 19.7]) lamp(b, x, zn - 0.3, -1, 1.15);
    kiosk(b, -3.1, zn + 0.1);
    busStop(b, 16.9, zn + 0.05);
    PROPS.bench(b, -7.7, zn + 0.1, { y: Y });
    PROPS.bench(b, 19.8, zn + 0.5, { y: Y });

    object.add(b.build());
    object.add(texMesh(palaceWalls, palaceTex()));
    object.add(texMesh(stoneWalls, stoneTex.map));
    object.add(texMesh(flatWalls, flatTex.map));

    // ----- things that move -----
    // the great flag in front of the palace
    const mastH = 2.75;
    const big = flag(drawFlag, { h: mastH, w: 1.05, fh: 0.68 });
    big.position.set(MX, Y, -0.78);
    object.add(big);
    const fb = new Bake();
    fb.add(G.cyl(0.07, 0.09, 0.06, 10, { base: true }), '#d9d3c6', { at: [MX, Y, -0.78] });
    fb.add(G.cyl(0.022, 0.03, mastH, 8, { base: true }), '#eef0f1', { at: [MX, Y, -0.78], mat: 'paint' });
    // the funicular car
    fb.add(G.box(0.01, 0.01, 0.01), '#000000', { at: [0, -5, 0], mat: 'paint' });
    object.add(fb.build());

    const car = new THREE.Group();
    {
      const cb = new Bake();
      cb.add(G.rbox(0.17, 0.13, 0.3, 0.025, { base: true }), '#d5392e', { at: [0, 0.02, 0], mat: 'paint' });
      cb.add(G.box(0.175, 0.05, 0.24), '#27323f', { at: [0, 0.105, 0], mat: 'paint' });
      cb.add(G.rbox(0.19, 0.025, 0.32, 0.01, { base: true }), '#f4f1e8', { at: [0, 0.15, 0], mat: 'paint' });
      car.add(cb.build());
    }
    const dxT = F1[0] - F0[0];
    const dzT = F1[1] - F0[1];
    car.rotation.order = 'YXZ';
    car.rotation.y = Math.atan2(dxT, dzT);
    object.add(car);

    // cable-car gondolas
    const gondolas = [];
    {
      const gb = new Bake();
      gb.add(G.box(0.012, 0.09, 0.012, { base: true }), '#3d444c', { at: [0, -0.09, 0], mat: 'paint' });
      gb.add(G.rbox(0.12, 0.11, 0.1, 0.03), '#f2c230', { at: [0, -0.14, 0], mat: 'paint' });
      gb.add(G.box(0.124, 0.04, 0.08), '#2b3745', { at: [0, -0.125, 0], mat: 'paint' });
      const proto = gb.build().children[0];
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(proto.geometry, proto.material);
        m.castShadow = true;
        object.add(m);
        gondolas.push(m);
      }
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
        // two swept wings
        pos.push(bx, by, bz, bx + tz * s + tx * -0.05, by + 0.035, bz - tx * s + tz * -0.05, bx + tx * 0.06, by, bz + tz * 0.06);
        pos.push(bx, by, bz, bx + tx * 0.06, by, bz + tz * 0.06, bx - tz * s + tx * -0.05, by + 0.035, bz + tx * s + tz * -0.05);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#2a2a33', side: THREE.DoubleSide }));
      birds.add(m);
      birds.position.set(4.9, Y + 3.25, -4.2);
      object.add(birds);
    }

    // aircraft warning lights
    const beacons = new THREE.Mesh(
      mergeGeometries([
        new THREE.SphereGeometry(0.035, 8, 6).translate(TX + 0.06, Y + 5.12, TZ - 0.05),
        new THREE.SphereGeometry(0.03, 8, 6).translate(12.45, Y + 4.36, -3.55),
        new THREE.SphereGeometry(0.03, 8, 6).translate(3.55, Y + hillH(3.55, -5.15) + 1.14, -5.15),
      ], false),
      new THREE.MeshBasicMaterial({ color: '#ff4a3a', toneMapped: false, fog: false }),
    );
    object.add(beacons);

    const place = (o, p0, p1, k) => o.position.set(lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k), lerp(p0[2], p1[2], k));
    void palace;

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
        for (let n = 0; n < gondolas.length; n++) {
          let g = (t * 0.022 + n * 0.25) % 1;
          if (n % 2) g = 1 - g;
          place(gondolas[n], K0, K1, g);
          gondolas[n].position.z += n % 2 ? 0.05 : -0.05;
        }
        birds.rotation.y = t * 0.22;
        beacons.visible = t % 1.6 < 0.9;
      },
    };
  },
};
