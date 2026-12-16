// Vehicle models: toy-scale low-poly miniatures, built in code.
//
// Contract: createVehicle(v, theme, env) returns a THREE.Object3D that
//   - faces +x (the stage turns it round for left-moving lanes),
//   - is centred on x and z with its wheels on y = 0,
//   - is v.len long (x),
//   - may set object.userData.update = (t, speed) => {} for animation.
//
// How it stays fast: every distinct look (type + livery + style + day/night)
// is modelled once with the Bake class, merged into ONE geometry and cached.
// A per-vertex `surf` attribute (roughness, metalness, glow) lets paint, glass,
// rubber, chrome and lamps share a single material, so a vehicle is one draw
// call plus one shared-material ground decal (soft contact shadow and, at
// night, the pools of light from its lamps).

import { THREE, Bake, G, col, canvasTex } from './kit.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { createVehicle as fallbackVehicle } from './fallback.js';

const NIGHT_AT = 0.4;

// ---------- small helpers ----------

const _c = new THREE.Color();
const mix = (a, b, k) => '#' + _c.copy(col(a)).lerp(col(b), k).getHexString();
const lighten = (c, k) => mix(c, '#ffffff', k);
const darken = (c, k) => mix(c, '#000000', k);
const pick = (list, v) => list[Math.min(list.length - 1, Math.max(0, Math.floor(v * list.length)))];
const sub = (v, k) => (v * k) % 1; // a second, decorrelated random number from the same variant
const lerp = (a, b, k) => a + (b - a) * k;
const luma = (c) => {
  const k = col(c);
  return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b;
};

const TYRE = '#1d1f23';
const RUBBER = '#16181b';
const TRIM = '#23262b';
const CHROME = '#dfe4ea';
const SILVER = '#b9c0c9';
const GLASS = '#22303f';
const GLASS_TOP = '#51687d';
const HEAD = '#fff4d2';
const TAIL = '#e3312b';
const AMBER = '#ffab2e';

// ---------- the one vehicle material ----------
// surf = (roughness, metalness, glow). Glow is emissive in the vertex colour.

const SURF = {
  paint: [0.3, 0.32, 0],
  matte: [0.9, 0, 0],
  flat: [0.9, 0, 0],
  plastic: [0.62, 0.02, 0],
  tyre: [0.86, 0, 0],
  glass: [0.07, 0.82, 0],
  metal: [0.35, 0.9, 0],
  chrome: [0.16, 1, 0],
  lens: [0.2, 0.1, 0.3],
  glow: [0.5, 0, 2.6],
  lit: [0.5, 0, 0.85],
};

export const vehicleMaterial = new THREE.MeshStandardMaterial({ vertexColors: true });
vehicleMaterial.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec3 surf;\nvarying vec3 vSurf;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSurf;')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb * vSurf.z;');
};
vehicleMaterial.customProgramCacheKey = () => 'walker-vehicle';

// Merge everything collected in a Bake into one geometry carrying `surf`.
function finish(b) {
  const list = [];
  for (const [mat, geos] of Object.entries(b.parts)) {
    const s = SURF[mat] || SURF.matte;
    for (const g of geos) {
      const n = g.attributes.position.count;
      const a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        a[i * 3] = s[0];
        a[i * 3 + 1] = s[1];
        a[i * 3 + 2] = s[2];
      }
      g.setAttribute('surf', new THREE.BufferAttribute(a, 3));
      list.push(g);
    }
  }
  const merged = mergeGeometries(list, false);
  for (const g of list) g.dispose();
  b.parts = {};
  merged.computeBoundingSphere();
  return merged;
}

// ---------- modelling tools ----------

function geoFrom(pos, nor) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  return g;
}

// A lofted, mirror-symmetric body. Each station is { x, r: [[z, y], ...] }:
// the half cross-section from the bottom centre (z = 0), up the +z side, to
// the top centre (z = 0). All stations have the same number of points.
// tagOf(i, j, side) names the paint group of the quad between stations i and
// i + 1 and ring points j and j + 1 (i = -1 and i = n - 1 are the end caps).
// Normals are smooth across the whole skin; the end caps are flat.
// Returns { tag: BufferGeometry }.
function loft(st, tagOf) {
  const n = st.length;
  const K = st[0].r.length;
  const R = 2 * K - 2;
  const P = new Float32Array(n * R * 3);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < R; k++) {
      const j = k < K ? k : R - k;
      const p = st[i].r[j];
      const o = (i * R + k) * 3;
      P[o] = st[i].x;
      P[o + 1] = p[1];
      P[o + 2] = k < K ? p[0] : -p[0];
    }
  }
  const N = new Float32Array(n * R * 3);
  const tris = [];
  const tags = [];
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < R; k++) {
      const k2 = (k + 1) % R;
      const a = i * R + k;
      const b = i * R + k2;
      const c = (i + 1) * R + k2;
      const d = (i + 1) * R + k;
      const j = k < K - 1 ? k : R - 1 - k;
      const tag = tagOf(i, j, k < K - 1 ? 1 : -1);
      tris.push(a, d, b, b, d, c);
      tags.push(tag, tag);
    }
  }
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t] * 3;
    const b = tris[t + 1] * 3;
    const c = tris[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const o of [a, b, c]) {
      N[o] += nx;
      N[o + 1] += ny;
      N[o + 2] += nz;
    }
  }
  // vertices on the centre line are shared by both halves: keep them upright
  for (let i = 0; i < n; i++) {
    for (const k of [0, K - 1]) N[(i * R + k) * 3 + 2] = 0;
  }
  for (let o = 0; o < N.length; o += 3) {
    const l = Math.hypot(N[o], N[o + 1], N[o + 2]) || 1;
    N[o] /= l;
    N[o + 1] /= l;
    N[o + 2] /= l;
  }
  const out = {};
  const bucket = (tag) => out[tag] || (out[tag] = { p: [], n: [] });
  for (let t = 0; t < tris.length; t += 3) {
    const tag = tags[t / 3];
    if (!tag) continue;
    const g = bucket(tag);
    for (let q = 0; q < 3; q++) {
      const o = tris[t + q] * 3;
      g.p.push(P[o], P[o + 1], P[o + 2]);
      g.n.push(N[o], N[o + 1], N[o + 2]);
    }
  }
  // end caps: strips across the body, so they inherit the ring's bands
  for (const end of [0, n - 1]) {
    const nx = end === 0 ? -1 : 1;
    const at = (k) => (end * R + (((k % R) + R) % R)) * 3;
    for (let j = 0; j < K - 1; j++) {
      const tag = tagOf(end === 0 ? -1 : n - 1, j, 0);
      if (!tag) continue;
      const g = bucket(tag);
      const quad = [at(j), at(j + 1), at(R - j - 1), at(R - j)];
      const order = nx > 0 ? [0, 3, 1, 1, 3, 2] : [0, 1, 3, 1, 2, 3];
      for (let q = 0; q < 6; q += 3) {
        const a = quad[order[q]];
        const b = quad[order[q + 1]];
        const c = quad[order[q + 2]];
        if (a === b || b === c || a === c) continue;
        // make sure the triangle faces outwards
        const ux = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
        const vx = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
        const face = ux * vz - uz * vx; // x component of the normal
        const tri = face * nx >= 0 ? [a, b, c] : [a, c, b];
        for (const o of tri) {
          g.p.push(P[o], P[o + 1], P[o + 2]);
          g.n.push(nx, 0, 0);
        }
      }
    }
  }
  const geos = {};
  for (const [tag, g] of Object.entries(out)) geos[tag] = geoFrom(g.p, g.n);
  return geos;
}

// Add a loft to a baker. pal maps tag -> [colour, surface, gradientTopColour?].
function addLoft(b, st, tagOf, pal, o = {}) {
  const geos = loft(st, tagOf);
  for (const [tag, g] of Object.entries(geos)) {
    const p = pal[tag] || pal.body;
    b.add(g, p[0], { ...o, mat: p[1], to: p[2] });
    g.dispose();
  }
}

// Insert an extra station at x (linear interpolation, shape unchanged).
function splitAt(st, x) {
  for (let i = 0; i < st.length - 1; i++) {
    const a = st[i];
    const c = st[i + 1];
    if (Math.abs(a.x - x) < 0.006 || Math.abs(c.x - x) < 0.006) return;
    if (x > a.x && x < c.x) {
      const k = (x - a.x) / (c.x - a.x);
      st.splice(i + 1, 0, { ...a, x, r: a.r.map((p, j) => [lerp(p[0], c.r[j][0], k), lerp(p[1], c.r[j][1], k)]) });
      return;
    }
  }
}

// Surface of revolution about the z axis from a profile [[radius, z, smooth?], ...].
// Returns one geometry per profile segment (band). Faces point away from the
// axis when z increases along the profile, and towards +z when the radius shrinks.
function revolve(prof, seg = 12, arc = Math.PI * 2, a0 = 0) {
  const m = prof.length;
  const sn = [];
  for (let i = 0; i < m - 1; i++) {
    const dr = prof[i + 1][0] - prof[i][0];
    const dz = prof[i + 1][1] - prof[i][1];
    const l = Math.hypot(dr, dz) || 1;
    sn.push([dz / l, -dr / l]);
  }
  const pn = (i, own) => {
    // normal at profile point i as seen from segment `own`
    const other = own === i ? i - 1 : i;
    if (prof[i][2] && other >= 0 && other < m - 1 && other !== own) {
      const x = sn[own][0] + sn[other][0];
      const z = sn[own][1] + sn[other][1];
      const l = Math.hypot(x, z) || 1;
      return [x / l, z / l];
    }
    return sn[own];
  };
  const bands = [];
  for (let i = 0; i < m - 1; i++) {
    const [r1, z1] = prof[i];
    const [r2, z2] = prof[i + 1];
    const n1 = pn(i, i);
    const n2 = pn(i + 1, i);
    const p = [];
    const nn = [];
    const put = (r, z, a, nrm) => {
      p.push(r * Math.cos(a), r * Math.sin(a), z);
      nn.push(nrm[0] * Math.cos(a), nrm[0] * Math.sin(a), nrm[1]);
    };
    for (let s = 0; s < seg; s++) {
      const a = a0 + (s / seg) * arc;
      const c = a0 + ((s + 1) / seg) * arc;
      if (r1 > 1e-6) {
        put(r1, z1, a, n1);
        put(r1, z1, c, n1);
        put(r2, z2, a, n2);
      }
      if (r2 > 1e-6) {
        put(r1, z1, c, n1);
        put(r2, z2, c, n2);
        put(r2, z2, a, n2);
      }
    }
    bands.push(geoFrom(p, nn));
  }
  return bands;
}

// A wheel seen from outside: tyre, rim, spokes and centre cap. Only the outer
// half is modelled (the inside is never seen). `side` is +1 for the +z side.
// o.style: 'alloy' (spoked), 'cap' (plain hubcap), 'steel' (dark wheel, bright nut ring)
const _wheels = new Map();
function wheelBands(R, W, seg, style) {
  const key = [R, W, seg, style].join();
  let list = _wheels.get(key);
  if (list) return list;
  list = [];
  const rim = R * (style === 'steel' ? 0.6 : 0.7);
  const put = (geos, role) => geos.forEach((g) => list.push([g, role]));
  put(revolve([[R, -W], [R, -0.016, 1], [R - 0.016, 0, 1], [rim, 0.003]], seg), 'tyre');
  if (style === 'alloy') {
    put(revolve([[rim, 0.003], [rim * 0.84, -0.005]], seg), 'rim');
    for (let i = 0; i < seg; i++) {
      put(revolve([[rim * 0.84, -0.005], [rim * 0.24, 0.004]], 1, (Math.PI * 2) / seg, (i / seg) * Math.PI * 2), i % 2 ? 'gap' : 'rim');
    }
    put(revolve([[rim * 0.24, 0.004], [0, 0.007]], seg), 'cap');
  } else if (style === 'bus') {
    list.length = 0;
    put(revolve([[R, -W], [R, -0.014, 1], [R * 0.6, 0.004]], seg), 'tyre');
    put(revolve([[R * 0.6, 0.004], [R * 0.3, -0.014]], seg), 'rim');
    put(revolve([[R * 0.3, -0.014], [0, 0.008]], seg), 'cap');
  } else if (style === 'steel') {
    put(revolve([[rim, 0.003], [rim * 0.8, -0.012]], seg), 'gap');
    put(revolve([[rim * 0.8, -0.012], [rim * 0.42, -0.006]], seg), 'rim');
    put(revolve([[rim * 0.42, -0.006], [rim * 0.3, 0.01, 1], [0, 0.014]], seg), 'cap');
  } else {
    put(revolve([[rim, 0.003], [rim * 0.9, -0.004]], seg), 'gap');
    put(revolve([[rim * 0.9, -0.004], [rim * 0.45, 0.008, 1], [0, 0.012]], seg), 'rim');
  }
  _wheels.set(key, list);
  return list;
}

function wheel(b, x, z, side, R, W, o = {}) {
  const rim = o.rim || SILVER;
  const role = {
    tyre: [TYRE, 'tyre'],
    rim: [rim, o.rimMat || 'metal'],
    gap: [o.gap || '#2a2d33', 'plastic'],
    cap: [o.cap || rim, o.capMat || o.rimMat || 'metal'],
  };
  const rot = side > 0 ? [0, 0, 0] : [0, Math.PI, 0];
  for (const [g, r] of wheelBands(R, W, o.seg || 10, o.style || 'alloy')) b.add(g, role[r][0], { at: [x, R, z], rot, mat: role[r][1] });
}

// The dark opening of a wheel arch: a half disc with straight legs down to the sill.
function arch(b, x, yc, z, side, r, yb, color = RUBBER) {
  const g = revolve([[r, 0], [0, 0]], 10, Math.PI, 0)[0];
  const rot = side > 0 ? [0, 0, 0] : [0, Math.PI, 0];
  b.add(g, color, { at: [x, yc, z], rot, mat: 'matte' });
  g.dispose();
  if (yb < yc) b.add(G.plane(r * 2, yc - yb), color, { at: [x, (yc + yb) / 2, z], rot, mat: 'matte' });
}

const _ball = new Map();
function ball(ws = 6, hs = 4) {
  const k = ws + ':' + hs;
  if (!_ball.has(k)) _ball.set(k, G.sphere(1, ws, hs));
  return _ball.get(k);
}

// ---------- ground decal: contact shadow and pools of light ----------

let _decalMat = null;
function decalMaterial() {
  if (_decalMat) return _decalMat;
  const tex = canvasTex(
    64,
    64,
    (c) => {
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (let i = 0; i <= 10; i++) {
        const r = i / 10;
        const f = Math.round(255 * Math.pow(1 - r * r, 2));
        g.addColorStop(r, `rgb(${f},${f},${f})`);
      }
      c.fillStyle = '#000';
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    },
    { data: true },
  );
  // rgb adds light, alpha darkens: one blend mode for shadow and glow together
  _decalMat = new THREE.MeshBasicMaterial({
    map: tex,
    alphaMap: tex,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    fog: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return _decalMat;
}

const DECAL_Y = 0.011;

class Decal {
  constructor() {
    this.p = [];
    this.uv = [];
    this.c = [];
  }

  // a flat quad showing the whole radial texture (u0..u1 lets the bright core sit off-centre)
  quad(x0, x1, z0, z1, rgba, u0 = 0, u1 = 1, y = DECAL_Y) {
    const P = [[x0, z1, u0, 0], [x1, z1, u1, 0], [x1, z0, u1, 1], [x0, z0, u0, 1]];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.p.push(P[i][0], y, P[i][1]);
      this.uv.push(P[i][2], P[i][3]);
      this.c.push(rgba[0], rgba[1], rgba[2], rgba[3]);
    }
    return this;
  }

  // a soft-edged rounded rectangle (nine-slice of the radial texture)
  soft(x0, x1, z0, z1, e, rgba, y = DECAL_Y) {
    const xs = [x0, x0 + e, x1 - e, x1];
    const zs = [z0, z0 + e, z1 - e, z1];
    const us = [0, 0.5, 0.5, 1];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const P = [[xs[i], zs[j + 1], us[i], us[j + 1]], [xs[i + 1], zs[j + 1], us[i + 1], us[j + 1]], [xs[i + 1], zs[j], us[i + 1], us[j]], [xs[i], zs[j], us[i], us[j]]];
        for (const k of [0, 1, 2, 0, 2, 3]) {
          this.p.push(P[k][0], y, P[k][1]);
          this.uv.push(P[k][2], P[k][3]);
          this.c.push(rgba[0], rgba[1], rgba[2], rgba[3]);
        }
      }
    }
    return this;
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 4));
    g.computeBoundingSphere();
    return g;
  }
}

const WARM = [0.11, 0.078, 0.024, 0];

// Standard decal for a vehicle of a given footprint: a soft contact shadow
// and, at night, one gentle pool of warm light from the front bumper forwards.
function groundDecal(len, width, night, o = {}) {
  const d = new Decal();
  const e = o.edge || 0.16;
  d.soft(-len / 2 - e * 0.55, len / 2 + e * 0.55, -width / 2 - e * 0.6, width / 2 + e * 0.6, e, [0, 0, 0, o.dark || 0.5]);
  if (night && !o.noLamps) {
    const k = o.beam || 1;
    const hw = Math.min(0.46, width / 2 + 0.06);
    d.quad(len / 2 - 0.12, len / 2 + 1.2 * k, -hw, hw, WARM, 0.06, 1);
  }
  return d.build();
}

// ---------- cars ----------

// Half cross-section of a car body. s = { hw, yb, yh, yr, ti, crown }:
// half-width, underside, shoulder (belt) height, roof height (0 = no cabin
// here: bonnet or boot), tumblehome, bonnet crown.
// Segments: 0 underside, 1 sill, 2-3 flank, 4 shoulder, 5 window ledge,
// 6 side glass, 7-8 roof rail, 9 roof / windscreen / bonnet.
function ringCar(s) {
  const { hw, yb, yh } = s;
  const mid = (yb + yh) / 2;
  const r = [
    [0, yb],
    [hw - 0.045, yb],
    [hw - 0.01, yb + 0.026],
    [hw, Math.min(yb + 0.075, mid - 0.004)],
    [hw, Math.max(yh - 0.036, mid + 0.004)],
    [hw - 0.011, yh - 0.009],
    [hw - 0.034, yh],
  ];
  if (s.yr > 0) {
    const zt = hw - 0.034 - (s.ti === undefined ? 0.05 : s.ti);
    const rr = s.rr === undefined ? 1 : s.rr;
    r.push([zt, s.yr - 0.044 * rr], [zt - 0.02 * rr, s.yr - 0.013 * rr], [zt - 0.052 * rr, s.yr], [0, s.yr + 0.009]);
  } else {
    r.push([hw - 0.044, yh + 0.002], [hw - 0.056, yh + 0.004], [hw - 0.074, yh + 0.006], [0, yh + (s.crown === undefined ? 0.014 : s.crown)]);
  }
  return r;
}

// rows: [x, hw, yb, yh, yr, sideTag, topTag]; the tags describe the span from
// that station to the next one.
function carStations(rows, o = {}) {
  return rows.map(([x, hw, yb, yh, yr, side, top]) => ({ x, r: ringCar({ hw, yb, yh, yr, ...o }), side, top, yr }));
}

function carTagger(st, o = {}) {
  const doors = o.doors;
  return (i, j) => {
    if (j === 0) return 'under';
    if (j === 1) return 'sill';
    if (i < 0) return o.rearCab ? (j <= 5 ? 'body' : j === 6 ? o.rearCab : 'roof') : j >= 5 ? 'boot' : 'body';
    if (i >= st.length - 1) return j >= 5 ? 'hood' : 'body';
    const s = st[i];
    const xm = (s.x + st[i + 1].x) / 2;
    const cabin = s.top === 'roof' || s.top === 'glass';
    if (j <= 4) return doors && xm > doors[0] && xm < doors[1] ? 'door' : 'body';
    if (!cabin) return s.top; // bonnet or boot, all the way across
    if (j === 5) return doors && xm > doors[0] && xm < doors[1] ? 'door' : 'body';
    if (j === 6) return s.side === 'glass' ? 'glass' : s.side === 'pillar' ? 'pillar' : 'body';
    if (j <= 8) return s.top === 'roof' ? 'roof' : 'pillar';
    return s.top === 'roof' ? 'roof' : 'screen';
  };
}

// interpolated [hw, yb, yh] of the body at x
function rowAt(rows, x) {
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i];
    const c = rows[i + 1];
    if (x >= a[0] && x <= c[0]) {
      const k = (x - a[0]) / (c[0] - a[0] || 1);
      return [lerp(a[1], c[1], k), lerp(a[2], c[2], k), lerp(a[3], c[3], k)];
    }
  }
  const e = x < rows[0][0] ? rows[0] : rows[rows.length - 1];
  return [e[1], e[2], e[3]];
}

// Rounded end of a car body (in plan and in profile). Returns four rows in
// ascending x. dir = +1 for the nose, -1 for the tail.
function tip(x, dir, hw, yb, yh, o = {}) {
  const r = o.r || 0.075;
  const rows = [0, 0.6, 0.9, 1].map((u) => {
    const ins = 1 - Math.sqrt(1 - u * u);
    return [x - dir * r * (1 - u), hw - (o.pin || 0.062) * ins, yb + (o.lift || 0.045) * ins, yh - (o.drop === undefined ? 0.032 : o.drop) * ins - (o.slope || 0) * u, o.yr ? o.yr - (o.roofDrop || 0) * ins : 0, 'body', o.top];
  });
  if (dir < 0) {
    rows.reverse();
    if (o.last) rows[3][6] = o.last;
  }
  return rows;
}

const CAR_STYLES = {
  hatch: {
    rows: [
      ...tip(-0.75, -1, 0.3, 0.078, 0.316, { top: 'boot', last: 'glass', drop: 0.028 }),
      [-0.555, 0.3, 0.075, 0.315, 0.458, 'body', 'roof'],
      [-0.465, 0.3, 0.075, 0.313, 0.472, 'glass', 'roof'],
      [-0.12, 0.3, 0.075, 0.307, 0.482, 'pillar', 'roof'],
      [-0.085, 0.3, 0.075, 0.307, 0.482, 'glass', 'roof'],
      [0.16, 0.3, 0.075, 0.303, 0.468, 'glass', 'glass'],
      [0.4, 0.3, 0.075, 0.3, 0, 'body', 'hood'],
      [0.57, 0.3, 0.075, 0.292, 0, 'body', 'hood'],
      ...tip(0.75, 1, 0.3, 0.078, 0.286, { top: 'hood', slope: 0.012 }),
    ],
    axles: [-0.47, 0.47],
    R: 0.114,
    doors: [-0.325, 0.325],
    seams: [-0.325, -0.1, 0.325],
    mirror: 0.33,
  },
  saloon: {
    rows: [
      ...tip(-0.75, -1, 0.3, 0.078, 0.318, { top: 'boot', drop: 0.03 }),
      [-0.525, 0.3, 0.075, 0.321, 0, 'body', 'glass'],
      [-0.335, 0.3, 0.075, 0.315, 0.452, 'body', 'roof'],
      [-0.29, 0.3, 0.075, 0.314, 0.459, 'glass', 'roof'],
      [-0.08, 0.3, 0.075, 0.308, 0.465, 'pillar', 'roof'],
      [-0.045, 0.3, 0.075, 0.308, 0.465, 'glass', 'roof'],
      [0.145, 0.3, 0.075, 0.304, 0.455, 'glass', 'glass'],
      [0.385, 0.3, 0.075, 0.3, 0, 'body', 'hood'],
      [0.57, 0.3, 0.075, 0.292, 0, 'body', 'hood'],
      ...tip(0.75, 1, 0.3, 0.078, 0.286, { top: 'hood', slope: 0.012 }),
    ],
    axles: [-0.465, 0.47],
    R: 0.112,
    doors: [-0.32, 0.325],
    seams: [-0.32, -0.062, 0.325],
    mirror: 0.315,
  },
  suv: {
    rows: [
      ...tip(-0.75, -1, 0.305, 0.105, 0.348, { top: 'boot', last: 'glass', r: 0.06, pin: 0.05, drop: 0.02, lift: 0.05 }),
      [-0.61, 0.305, 0.1, 0.347, 0.503, 'body', 'roof'],
      [-0.525, 0.305, 0.1, 0.345, 0.514, 'glass', 'roof'],
      [-0.105, 0.305, 0.1, 0.341, 0.522, 'pillar', 'roof'],
      [-0.07, 0.305, 0.1, 0.341, 0.522, 'glass', 'roof'],
      [0.195, 0.305, 0.1, 0.339, 0.508, 'glass', 'glass'],
      [0.395, 0.305, 0.1, 0.337, 0, 'body', 'hood'],
      [0.59, 0.305, 0.1, 0.332, 0, 'body', 'hood'],
      ...tip(0.75, 1, 0.305, 0.105, 0.328, { top: 'hood', drop: 0.03, pin: 0.055, r: 0.07 }),
    ],
    axles: [-0.465, 0.465],
    R: 0.126,
    doors: [-0.305, 0.31],
    seams: [-0.305, -0.087, 0.31],
    mirror: 0.325,
    rails: true,
    cladding: true,
  },
};

// thin flat panel on a body side (z) facing outwards
function sidePanel(b, x, y, z, w, h, color, mat = 'matte') {
  b.add(G.plane(w, h), color, { at: [x, y, z], rot: z > 0 ? [0, 0, 0] : [0, Math.PI, 0], mat });
}

// A car body with all its fittings. look: { style, body, roof, doors, hood, sign, ... }
function buildCar(look, night) {
  const S = look.spec || CAR_STYLES[look.style];
  const rows = S.rows;
  const b = new Bake();
  const st = carStations(rows, S.ring);
  for (const x of S.splits || []) splitAt(st, x);
  if (S.doors) {
    splitAt(st, S.doors[0]);
    splitAt(st, S.doors[1]);
  }
  const body = look.body;
  const paint = (c) => [darken(c, 0.05), 'paint', lighten(c, luma(c) < 0.05 ? 0.08 : 0.1)];
  const sill = S.cladding ? [TRIM, 'plastic'] : [darken(body, 0.6), 'plastic'];
  const pal = {
    under: [RUBBER, 'matte'],
    sill,
    body: paint(body),
    door: paint(look.doors || body),
    hood: paint(look.hood || body),
    boot: paint(look.hood || body),
    roof: paint(look.roof || body),
    pillar: paint(look.pillar || body),
    glass: [GLASS, 'glass', GLASS_TOP],
    screen: [GLASS, 'glass', GLASS_TOP],
  };
  addLoft(b, st, carTagger(st, { doors: look.doors ? S.doors : null, rearCab: S.rearCab }), pal);

  const xf = rows[rows.length - 1][0];
  const xr = rows[0][0];
  const hw = Math.max(...rows.map((r) => r[1]));
  const top = Math.max(...rows.map((r) => r[4]));
  const lamp = night ? 'glow' : 'lens';

  // wheels in dark arches
  for (const x of S.axles) {
    const yb = rowAt(rows, x)[1];
    for (const s of [1, -1]) {
      wheel(b, x, s * (hw + (S.wheelOut || 0.016)), s, S.R, 0.09, { rim: look.rim || SILVER, gap: look.rimGap, cap: look.cap, style: S.wheel });
      if (!S.noArch) arch(b, x, S.R, s * (hw + 0.003), s, S.R + (S.cladding ? 0.032 : 0.022), yb + 0.02, S.cladding ? TRIM : RUBBER);
    }
  }

  // lamps: lenses wrapped round the corners, just proud of the body so they
  // also show from above
  const nose = rows[rows.length - 1];
  const tail = rows[0];
  for (const s of S.noLamps ? [] : [1, -1]) {
    if (S.roundLamps) {
      b.add(ball(7, 4), CHROME, { at: [xf - 0.02, nose[3] - 0.03, s * (nose[1] - 0.05)], scale: [0.03, 0.046, 0.046], mat: 'chrome' });
      b.add(ball(7, 4), HEAD, { at: [xf - 0.01, nose[3] - 0.03, s * (nose[1] - 0.05)], scale: [0.026, 0.038, 0.038], mat: lamp });
    } else {
      b.add(ball(), HEAD, { at: [xf - 0.03, nose[3] - 0.014, s * (nose[1] + 0.002)], scale: [0.045, 0.03, 0.06], mat: lamp });
    }
    b.add(ball(), TAIL, { at: [xr + 0.03, tail[3] - (S.tailDrop || 0.016), s * (tail[1] + 0.002)], scale: [0.042, 0.031, 0.06], mat: lamp });
  }
  // grille, number plates
  const fh = nose[3] - nose[2];
  if (!S.noGrille) b.add(G.box(0.012, fh * 0.4, nose[1] * 1.2), TRIM, { at: [xf, nose[2] + fh * 0.62, 0], mat: 'plastic' });
  if (!S.noPlates) b.add(G.box(0.008, 0.028, 0.1), '#f4f4f0', { at: [xf + 0.004, nose[2] + fh * 0.2, 0], mat: 'plastic' });
  if (!S.noPlates) b.add(G.box(0.008, 0.028, 0.1), look.plate || '#f4f4f0', { at: [xr - 0.004, tail[2] + (tail[3] - tail[2]) * 0.35, 0], mat: 'plastic' });

  // door mirrors and shut lines
  const [mhw, , myh] = rowAt(rows, S.mirror);
  for (const s of [1, -1]) {
    if (!S.noMirrors) b.add(G.box(0.03, 0.024, 0.04), look.mirror || body, { at: [S.mirror, myh + 0.016, s * (mhw - 0.004)], mat: 'paint' });
    for (const x of S.seams || []) {
      const [shw, syb, syh] = rowAt(rows, x);
      sidePanel(b, x, (syb + syh) / 2 + 0.014, s * (shw + 0.0015), 0.005, syh - syb - 0.07, darken(look.doors || body, 0.5));
    }
  }

  if (S.rails) {
    for (const s of [1, -1]) b.add(G.box(0.5, 0.012, 0.014), TRIM, { at: [-0.2, top + 0.006, s * (hw - 0.115)], mat: 'plastic' });
  }

  // taxi roof sign
  if (look.sign) {
    const sx = S.signX === undefined ? -0.03 : S.signX;
    b.add(G.box(0.075, 0.014, 0.21), TRIM, { at: [sx, top + 0.012, 0], mat: 'plastic' });
    b.add(G.box(0.055, 0.05, 0.18), look.sign, { at: [sx, top + 0.042, 0], mat: night ? 'glow' : 'lens' });
  }
  if (S.extra) S.extra(b, look, night, { rows, hw, xf, xr, top });
  if (look.extra) look.extra(b, look, night, { rows, hw, xf, xr, top });
  return { geo: finish(b), decal: groundDecal(xf - xr, hw * 2, night) };
}

// London black cab: tall, upright and rounded, with round lamps and a chrome grille.
CAR_STYLES.cab = {
  rows: [
    ...tip(-0.75, -1, 0.3, 0.085, 0.326, { top: 'boot', last: 'glass', r: 0.07, pin: 0.06, drop: 0.03 }),
    [-0.59, 0.3, 0.082, 0.326, 0.525, 'body', 'roof'],
    [-0.45, 0.3, 0.082, 0.324, 0.553, 'glass', 'roof'],
    [-0.13, 0.3, 0.082, 0.32, 0.56, 'pillar', 'roof'],
    [-0.095, 0.3, 0.082, 0.32, 0.56, 'glass', 'roof'],
    [0.17, 0.3, 0.082, 0.318, 0.548, 'glass', 'glass'],
    [0.33, 0.3, 0.082, 0.318, 0, 'body', 'hood'],
    [0.56, 0.296, 0.082, 0.306, 0, 'body', 'hood'],
    ...tip(0.75, 1, 0.292, 0.085, 0.3, { top: 'hood', r: 0.075, pin: 0.07, drop: 0.035 }),
  ],
  ring: { ti: 0.04 },
  axles: [-0.47, 0.47],
  R: 0.116,
  seams: [-0.33, -0.112, 0.3],
  mirror: 0.29,
  roundLamps: true,
  noGrille: true,
  signX: 0.1,
  wheel: 'cap',
  extra(b, look, night, c) {
    b.add(G.box(0.016, 0.09, 0.15), CHROME, { at: [c.xf, 0.215, 0], mat: 'chrome' });
    b.add(G.box(0.02, 0.022, 0.5), CHROME, { at: [c.xf - 0.004, 0.125, 0], mat: 'chrome' });
    b.add(G.box(0.02, 0.022, 0.5), CHROME, { at: [c.xr + 0.004, 0.13, 0], mat: 'chrome' });
  },
};

// The vocho: a rounded classic bug with separate wings and round lamps.
CAR_STYLES.beetle = {
  rows: [
    ...tip(-0.65, -1, 0.25, 0.1, 0.215, { top: 'boot', r: 0.09, pin: 0.1, drop: 0.06, lift: 0.03 }),
    [-0.46, 0.255, 0.09, 0.285, 0, 'body', 'boot'],
    [-0.35, 0.26, 0.085, 0.328, 0, 'body', 'glass'],
    [-0.2, 0.26, 0.085, 0.33, 0.448, 'body', 'roof'],
    [-0.14, 0.26, 0.085, 0.33, 0.47, 'glass', 'roof'],
    [-0.02, 0.26, 0.085, 0.33, 0.48, 'glass', 'roof'],
    [0.1, 0.26, 0.085, 0.328, 0.462, 'glass', 'glass'],
    [0.235, 0.258, 0.085, 0.322, 0, 'body', 'hood'],
    [0.4, 0.25, 0.09, 0.295, 0, 'body', 'hood'],
    ...tip(0.65, 1, 0.24, 0.095, 0.262, { top: 'hood', r: 0.13, pin: 0.11, drop: 0.085, lift: 0.04 }),
  ],
  ring: { ti: 0.062, rr: 1.25, crown: 0.03 },
  axles: [-0.41, 0.41],
  R: 0.104,
  wheelOut: 0.05,
  wheel: 'cap',
  seams: [-0.22, 0.2],
  mirror: 0.2,
  noArch: true,
  noLamps: true,
  noGrille: true,
  noPlates: true,
  extra(b, look, night, c) {
    const body = look.body;
    const lamp = night ? 'glow' : 'lens';
    for (const s of [1, -1]) {
      // wings over the wheels, running boards between them
      for (const x of [-0.41, 0.41]) b.add(G.torus(0.142, 0.047, 4, 8, Math.PI), darken(body, 0.05), { at: [x, 0.1, s * 0.25], scale: [1.12, 1, 1.55], mat: 'paint', to: lighten(body, 0.12) });
      b.add(G.box(0.5, 0.018, 0.05), TRIM, { at: [0, 0.092, s * 0.275], mat: 'plastic' });
      b.add(ball(7, 4), HEAD, { at: [0.548, 0.222, s * 0.225], scale: [0.04, 0.042, 0.042], mat: lamp });
      b.add(ball(), TAIL, { at: [-0.575, 0.2, s * 0.215], scale: [0.03, 0.035, 0.028], mat: lamp });
    }
    b.add(G.box(0.02, 0.022, 0.5), CHROME, { at: [0.645, 0.125, 0], mat: 'chrome' });
    b.add(G.box(0.02, 0.022, 0.5), CHROME, { at: [-0.645, 0.125, 0], mat: 'chrome' });
    b.add(G.box(0.008, 0.026, 0.09), '#f4f4f0', { at: [-0.648, 0.175, 0], mat: 'plastic' });
  },
};

// Vans: a tall cabin right to the tail, short sloping bonnet.
// h = half length, windows = side glazing behind the front doors.
function vanStyle(h, windows, o = {}) {
  const hw = 0.315;
  const yb = 0.09;
  const yh = 0.375;
  const yr = o.yr || 0.69;
  const side = windows ? 'glass' : 'body';
  const rows = [...tip(-h, -1, hw, yb + 0.005, yh, { yr, top: 'roof', r: 0.05, pin: 0.035, drop: 0, lift: 0.03, roofDrop: 0.02 })];
  const door0 = h - 0.83;
  if (-h + 0.09 < door0 - 0.5) {
    const mid = (-h + 0.09 + door0) / 2;
    rows.push([-h + 0.09, hw, yb, yh, yr + 0.008, side, 'roof'], [mid - 0.02, hw, yb, yh, yr + 0.01, 'pillar', 'roof'], [mid + 0.02, hw, yb, yh, yr + 0.01, side, 'roof']);
  } else {
    rows.push([-h + 0.09, hw, yb, yh, yr + 0.008, side, 'roof']);
  }
  rows.push(
    [door0 - 0.04, hw, yb, yh, yr + 0.01, 'pillar', 'roof'],
    [door0, hw, yb, yh, yr + 0.01, 'glass', 'roof'],
    [h - 0.39, hw, yb, yh, yr + 0.004, 'glass', 'glass'],
    [h - 0.17, hw, yb, yh + 0.004, 0, 'body', 'hood'],
    ...tip(h, 1, hw, yb + 0.005, yh - 0.008, { top: 'hood', r: 0.1, pin: 0.05, drop: 0.055, slope: 0.035 }),
  );
  return {
    rows,
    ring: { ti: 0.03, rr: 0.8 },
    axles: [-h + 0.4, h - 0.36],
    R: 0.12,
    wheel: 'cap',
    seams: [door0 - 0.02, h - 0.21],
    mirror: h - 0.24,
    rearCab: windows ? 'glass' : 'body',
    tailDrop: 0.05,
    h,
  };
}

function buildVan(look, night) {
  const S = vanStyle(look.h, look.windows, look);
  const h = look.h;
  return buildCar(
    {
      ...look,
      spec: S,
      mirror: TRIM,
      extra(b, lk, n, c) {
        for (const s of [1, -1]) {
          for (const [y, hh, color] of look.stripes || []) sidePanel(b, -0.04, y, s * (c.hw + 0.002), h * 2 - 0.24, hh, color, 'paint');
        }
        if (look.rack) {
          for (const s of [1, -1]) b.add(G.box(h * 1.1, 0.012, 0.014), TRIM, { at: [-0.2, c.top + 0.012, s * 0.17], mat: 'plastic' });
          for (const x of [-0.6, -0.2, 0.2]) b.add(G.box(0.014, 0.012, 0.35), TRIM, { at: [x * h, c.top + 0.02, 0], mat: 'plastic' });
        } else {
          b.add(G.box(0.22, 0.016, 0.2), darken(look.roof || look.body, 0.14), { at: [-h * 0.35, c.top + 0.008, 0], mat: 'plastic' });
        }
        if (look.more) look.more(b, n, c);
      },
    },
    night,
  );
}

// ---------- buses, trucks: slab-sided bodies ----------

// A slab-sided body with horizontal colour bands and rounded ends.
// o: { x0, x1, hw, yb, yt, r, crown, ys: [band boundary heights], names: [band
// names, one more than ys], front / rear: { r, pin, drop, lift, ys } or null
// for a flat end, cuts: [x, ...], tag(name, xm, side, zone) -> palette key }
function slabBody(b, o, pal) {
  const r = o.r === undefined ? 0.05 : o.r;
  const crown = o.crown === undefined ? 0.012 : o.crown;
  const ring = (hw, yb, yt, ys) => {
    const pts = [[0, yb], [hw - 0.03, yb], [hw, yb + 0.03]];
    for (const y of ys) pts.push([hw, y]);
    pts.push([hw, yt - r], [hw - r * 0.3, yt - r * 0.3], [hw - r, yt], [0, yt + crown]);
    return pts;
  };
  const end = (x, dir, e) => {
    if (!e) return [{ x, r: ring(o.hw, o.yb, o.yt, o.ys), zone: 'side' }];
    const rows = [0, 0.5, 0.85, 1].map((u) => {
      const ins = 1 - Math.sqrt(1 - u * u);
      const ys = e.ys ? o.ys.map((y, i) => lerp(y, e.ys[i], u)) : o.ys;
      return { x: x - dir * e.r * (1 - u), r: ring(o.hw - e.pin * ins, o.yb + (e.lift || 0) * ins, o.yt - (e.drop || 0) * ins, ys), zone: dir > 0 ? 'front' : 'rear' };
    });
    if (dir < 0) {
      rows.reverse();
      rows[3].zone = 'side';
    }
    return rows;
  };
  const st = [...end(o.x0, -1, o.rear)];
  const lastRear = st[st.length - 1].x;
  const front = end(o.x1, 1, o.front);
  for (const x of [...(o.cuts || [])].sort((p, q) => p - q)) {
    if (x > lastRear + 0.01 && x < front[0].x - 0.01) st.push({ x, r: ring(o.hw, o.yb, o.yt, o.ys), zone: 'side' });
  }
  st.push(...front);
  const nn = o.names.length;
  addLoft(
    b,
    st,
    (i, j, side) => {
      if (j === 0) return 'under';
      const name = j === 1 ? 'sill' : j - 2 < nn ? o.names[j - 2] : j < nn + 4 ? 'edge' : 'roof';
      const zone = i < 0 ? 'rearcap' : i >= st.length - 1 ? 'frontcap' : st[i].zone;
      const xm = i < 0 ? o.x0 : i >= st.length - 1 ? o.x1 : (st[i].x + st[i + 1].x) / 2;
      return o.tag ? o.tag(name, xm, side, zone) || name : name;
    },
    pal,
  );
}

const inRange = (x, ranges) => ranges.some(([p, q]) => x > p && x < q);

// One bus body section. o: { x0, x1, front, rear, doors: [[x0, x1], ...], axles, double, pillars }
function busSection(b, th, night, o) {
  const dbl = !!th.double;
  const hw = 0.325;
  const yt = dbl ? 1.07 : 0.87;
  const ys = dbl ? [0.27, 0.37, 0.58, 0.71, 0.94] : [0.3, 0.37, 0.45, 0.735];
  const names = dbl ? ['stripe', 'belt', 'win', 'mid', 'win2', 'head'] : ['skirt', 'stripe', 'belt', 'win', 'head'];
  const fys = dbl ? [0.25, 0.32, 0.58, 0.73, 0.94] : [0.27, 0.31, 0.345, 0.735];
  const doorSide = dbl ? -1 : 1;
  const body = th.body;
  const paint = (c, k = 0.1) => [darken(c, 0.05), 'paint', lighten(c, k)];
  const win = night ? ['#ffd993', 'lit'] : [GLASS, 'glass', GLASS_TOP];
  const pal = {
    under: [RUBBER, 'matte'],
    sill: [darken(body, 0.62), 'plastic'],
    body: paint(body),
    skirt: paint(body),
    belt: paint(body),
    mid: paint(body),
    head: paint(body),
    stripe: paint(th.stripe, 0.04),
    win,
    win2: win,
    screen: [GLASS, 'glass', GLASS_TOP],
    door: [darken(body, 0.35), 'paint'],
    doorglass: night ? ['#ffe2ad', 'lit'] : [GLASS, 'glass', GLASS_TOP],
    dest: ['#15171a', 'plastic'],
    edge: paint(body),
    roof: paint(th.roof, 0.06),
  };
  const doors = o.doors || [];
  slabBody(
    b,
    {
      x0: o.x0, x1: o.x1, hw, yb: 0.11, yt, r: 0.055, ys, names,
      front: o.front ? { r: 0.13, pin: 0.045, drop: 0.03, lift: 0.02, ys: fys } : null,
      rear: o.rear ? { r: 0.08, pin: 0.035, drop: 0.02, lift: 0.02 } : null,
      cuts: doors.flat(),
      tag(name, xm, side, zone) {
        const glass = name === 'win' || name === 'win2';
        if (zone === 'side' && side === doorSide && inRange(xm, doors) && !(dbl && (name === 'win2' || name === 'mid' || name === 'head')) && name !== 'head' && name !== 'edge' && name !== 'roof' && name !== 'sill') {
          return name === 'skirt' || (dbl && name === 'stripe') ? 'door' : 'doorglass';
        }
        if (glass) return zone === 'side' ? name : 'screen';
        if (name === 'head' && zone === 'frontcap') return 'dest';
        return name;
      },
    },
    pal,
  );
  // window pillars, door leaves
  const rows = dbl ? [[0.37, 0.58], [0.71, 0.94]] : [[0.45, 0.735]];
  const x0 = o.x0 + (o.rear ? 0.1 : 0.03);
  const x1 = o.x1 - (o.front ? 0.14 : 0.03);
  const n = Math.max(1, Math.round((x1 - x0) / 0.4));
  for (const s of [1, -1]) {
    const z = s * (hw + 0.002);
    rows.forEach(([y0, y1], ri) => {
      for (let i = 0; i <= n; i++) {
        const x = lerp(x0, x1, i / n);
        if (s === doorSide && ri === 0 && doors.some(([p, q]) => x > p - 0.06 && x < q + 0.06)) continue;
        sidePanel(b, x, (y0 + y1) / 2, z, 0.028, y1 - y0, darken(body, 0.05), 'paint');
      }
    });
    if (s === doorSide) {
      for (const [p, q] of doors) {
        const top = dbl ? 0.58 : 0.735;
        for (const x of [p, (p + q) / 2, q]) sidePanel(b, x, (0.14 + top) / 2, z, x === (p + q) / 2 ? 0.012 : 0.022, top - 0.14, x === (p + q) / 2 ? TRIM : darken(body, 0.05), 'paint');
      }
    }
  }
  // wheels
  for (const x of o.axles) {
    for (const s of [1, -1]) {
      wheel(b, x, s * (hw + 0.01), s, 0.15, 0.1, { style: 'bus', rim: '#7d848d', cap: '#c9ced6' });
      arch(b, x, 0.15, s * (hw + 0.003), s, 0.176, 0.14);
    }
  }
  return { hw, yt, dbl };
}

function busFittings(b, th, night, xf, xr, c) {
  const lamp = night ? 'glow' : 'lens';
  const hw = c.hw;
  for (const s of [1, -1]) {
    b.add(G.box(0.02, 0.045, 0.09), HEAD, { at: [xf - 0.006, 0.2, s * (hw - 0.11)], mat: lamp });
    b.add(G.box(0.02, 0.06, 0.08), TAIL, { at: [xr + 0.006, 0.25, s * (hw - 0.1)], mat: lamp });
    b.add(G.box(0.02, 0.03, 0.07), TAIL, { at: [xr + 0.012, c.yt - 0.15, s * (hw - 0.1)], mat: lamp });
    // mirrors on arms
    b.add(G.box(0.03, 0.018, 0.06), TRIM, { at: [xf - 0.06, c.dbl ? 0.6 : 0.69, s * (hw + 0.02)], mat: 'plastic' });
    b.add(G.box(0.022, 0.1, 0.035), TRIM, { at: [xf - 0.05, c.dbl ? 0.55 : 0.64, s * (hw + 0.055)], mat: 'plastic' });
  }
  // destination display, number plates
  b.add(G.box(0.01, 0.045, 0.3), AMBER, { at: [xf + 0.001, c.yt - 0.095, 0], mat: lamp });
  b.add(G.box(0.008, 0.03, 0.11), '#f4f4f0', { at: [xf + 0.003, 0.15, 0], mat: 'plastic' });
  b.add(G.box(0.008, 0.03, 0.11), '#f4f4f0', { at: [xr - 0.003, 0.17, 0], mat: 'plastic' });
}

function roofUnits(b, th, y, list) {
  const c = darken(th.roof, 0.16);
  for (const [x, w, d, h] of list) {
    b.add(G.box(w, h, d), c, { at: [x, y + h / 2, 0], mat: 'plastic', to: lighten(c, 0.25) });
    b.add(G.box(w * 0.7, 0.008, d * 0.7), darken(c, 0.3), { at: [x, y + h + 0.002, 0], mat: 'plastic' });
  }
}

function buildBus(look, night) {
  const th = look.theme;
  const b = new Bake();
  const c = busSection(b, th, night, { x0: -1.5, x1: 1.5, front: true, rear: true, doors: [[1.08, 1.33], [-0.2, 0.15]], axles: [-0.95, 0.82] });
  busFittings(b, th, night, 1.5, -1.5, c);
  if (c.dbl) roofUnits(b, th, c.yt + 0.006, [[-0.9, 0.3, 0.3, 0.025], [0.3, 0.3, 0.3, 0.025]]);
  else roofUnits(b, th, c.yt + 0.004, [[-0.6, 0.75, 0.42, 0.06], [0.45, 0.26, 0.26, 0.022], [1.0, 0.26, 0.26, 0.022]]);
  return { geo: finish(b), decal: groundDecal(3, 0.66, night, { dark: 0.55 }) };
}

function buildArtic(look, night) {
  const th = look.theme;
  const b = new Bake();
  const c = busSection(b, th, night, { x0: 0.12, x1: 2.2, front: true, rear: false, doors: [[1.8, 2.04], [0.82, 1.12]], axles: [1.52, 0.42] });
  busSection(b, th, night, { x0: -2.2, x1: -0.28, front: false, rear: true, doors: [[-1.2, -0.9]], axles: [-1.62] });
  // bellows
  const st = [];
  for (let i = 0; i <= 8; i++) {
    const k = i % 2 ? 0.02 : 0;
    const hw = 0.3 + k;
    st.push({ x: -0.28 + i * 0.05, r: [[0, 0.16], [hw - 0.03, 0.16], [hw, 0.19], [hw, 0.8 + k], [hw - 0.03, 0.83 + k], [0, 0.835 + k]] });
  }
  addLoft(b, st, (i) => (i % 2 ? 'a' : 'b'), { a: ['#2b2e33', 'matte'], b: ['#3c4046', 'matte'], body: ['#2b2e33', 'matte'] });
  busFittings(b, th, night, 2.2, -2.2, c);
  roofUnits(b, th, c.yt + 0.004, [[1.1, 0.7, 0.42, 0.06], [-1.25, 0.7, 0.42, 0.06]]);
  return { geo: finish(b), decal: groundDecal(4.4, 0.66, night, { dark: 0.55 }) };
}

const TRUCK_CABS = ['#d9534f', '#2f7fc1', '#f4f4f4', '#3fae5a', '#e8b53a', '#2f3640'];
const TRUCK_BOXES = ['#eef0f2', '#d9dde1', '#c9b28a', '#e8e2d2'];

function buildTruck(look, night) {
  const b = new Bake();
  const cab = look.cab;
  const box = look.box;
  const lamp = night ? 'glow' : 'lens';
  const paint = (c, k = 0.1) => [darken(c, 0.05), 'paint', lighten(c, k)];
  // cab-over cab
  const hw = 0.31;
  slabBody(
    b,
    {
      x0: 0.7, x1: 1.35, hw, yb: 0.17, yt: 0.8, r: 0.06, ys: [0.5, 0.72], names: ['body', 'win', 'head'],
      front: { r: 0.09, pin: 0.04, drop: 0.04, lift: 0.02, ys: [0.44, 0.72] },
      rear: null,
      cuts: [0.82, 1.2],
      tag(name, xm, side, zone) {
        if (name === 'win') return zone !== 'side' ? 'screen' : xm > 0.82 && xm < 1.2 ? 'glass' : 'body';
        return name === 'head' || name === 'edge' || name === 'roof' ? 'body' : name;
      },
    },
    { under: [RUBBER, 'matte'], sill: [TRIM, 'plastic'], body: paint(cab), glass: [GLASS, 'glass', GLASS_TOP], screen: [GLASS, 'glass', GLASS_TOP] },
  );
  // roof deflector, grille, bumper, lamps, mirrors
  b.add(G.box(0.34, 0.1, 0.5), darken(cab, 0.05), { at: [0.9, 0.845, 0], rot: [0, 0, -0.32], mat: 'paint', to: lighten(cab, 0.12) });
  b.add(G.box(0.012, 0.12, 0.36), TRIM, { at: [1.35, 0.33, 0], mat: 'plastic' });
  b.add(G.box(0.03, 0.05, 0.6), TRIM, { at: [1.34, 0.19, 0], mat: 'plastic' });
  for (const s of [1, -1]) {
    b.add(ball(), HEAD, { at: [1.345, 0.2, s * 0.21], scale: [0.02, 0.026, 0.05], mat: lamp });
    b.add(G.box(0.022, 0.1, 0.035), TRIM, { at: [1.27, 0.6, s * (hw + 0.04)], mat: 'plastic' });
    sidePanel(b, 0.82, 0.38, s * (hw + 0.002), 0.005, 0.36, darken(cab, 0.5));
    sidePanel(b, 1.2, 0.38, s * (hw + 0.002), 0.005, 0.36, darken(cab, 0.5));
  }
  // chassis and box body
  b.add(G.box(2.1, 0.08, 0.36), '#24272c', { at: [-0.28, 0.24, 0], mat: 'plastic' });
  b.add(G.cyl(0.055, 0.055, 0.26, 8), '#8d949c', { at: [0.25, 0.2, 0.25], rot: [0, 0, Math.PI / 2], mat: 'metal' });
  b.add(G.cyl(0.055, 0.055, 0.26, 8), '#8d949c', { at: [0.25, 0.2, -0.25], rot: [0, 0, Math.PI / 2], mat: 'metal' });
  const bw = 0.33;
  slabBody(
    b,
    {
      x0: -1.35, x1: 0.62, hw: bw, yb: 0.29, yt: 0.95, r: 0.025, crown: 0.004, ys: [0.5, 0.62], names: ['box', 'stripe', 'box'],
      front: { r: 0.03, pin: 0.02, drop: 0.01 },
      rear: { r: 0.03, pin: 0.02, drop: 0.01 },
    },
    { under: [RUBBER, 'matte'], sill: [darken(box, 0.3), 'plastic'], box: [darken(box, 0.08), 'paint', lighten(box, 0.08)], body: paint(box), stripe: paint(look.stripe, 0.04), edge: [darken(box, 0.12), 'metal'], roof: paint(box, 0.2) },
  );
  for (const s of [1, -1]) {
    for (let x = -1.05; x < 0.5; x += 0.3) sidePanel(b, x, 0.62, s * (bw + 0.0015), 0.006, 0.6, darken(box, 0.22));
    b.add(G.box(0.012, 0.05, 0.04), TAIL, { at: [-1.352, 0.36, s * 0.26], mat: lamp });
    b.add(G.box(0.16, 0.11, 0.012), '#1b1d21', { at: [-1.1, 0.2, s * 0.29], mat: 'plastic' });
  }
  b.add(G.box(0.006, 0.6, 0.008), darken(box, 0.3), { at: [-1.352, 0.62, 0], mat: 'matte' });
  b.add(G.box(0.02, 0.04, 0.6), '#24272c', { at: [-1.34, 0.22, 0], mat: 'plastic' });
  for (const [x, arched] of [[1.0, true], [-0.6, false], [-0.93, false]]) {
    for (const s of [1, -1]) {
      wheel(b, x, s * (hw + 0.012), s, 0.14, 0.1, { style: 'bus', rim: '#7d848d', cap: '#c9ced6' });
      if (arched) arch(b, x, 0.14, s * (hw + 0.003), s, 0.166, 0.2);
    }
  }
  return { geo: finish(b), decal: groundDecal(2.7, 0.66, night, { dark: 0.55 }) };
}

// ---------- ambulance ----------

function buildExpress(look, night) {
  const red = '#d8262c';
  const model = buildVan(
    {
      h: 0.85, windows: false, yr: 0.67, body: '#f6f6f3', roof: '#f6f6f3',
      stripes: [[0.3, 0.05, red], [0.215, 0.018, '#f2b21e']],
      more(b, n, c) {
        // red crosses on the sides and the roof, light-bar base
        for (const s of [1, -1]) {
          sidePanel(b, -0.38, 0.5, s * (c.hw - 0.03), 0.16, 0.05, red, 'paint');
          sidePanel(b, -0.38, 0.5, s * (c.hw - 0.03), 0.05, 0.16, red, 'paint');
        }
        b.add(G.box(0.3, 0.006, 0.09), red, { at: [-0.3, c.top + 0.012, 0], mat: 'paint' });
        b.add(G.box(0.09, 0.006, 0.3), red, { at: [-0.3, c.top + 0.012, 0], mat: 'paint' });
        b.add(G.box(0.1, 0.02, 0.44), '#2a2d33', { at: [0.3, c.top + 0.014, 0], mat: 'plastic' });
        b.add(G.box(0.07, 0.035, 0.1), '#e9edf2', { at: [0.3, c.top + 0.04, 0], mat: 'plastic' });
        for (const s of [1, -1]) b.add(G.box(0.07, 0.04, 0.15), s > 0 ? '#1c4fa8' : '#a81c22', { at: [0.3, c.top + 0.042, s * 0.135], mat: 'plastic' });
      },
    },
    night,
  );
  // the two halves of the light bar, shown in turn
  const y = 0.67 + 0.01 + 0.044;
  model.flash = [['#4db4ff', 1], ['#ff3b30', -1]].map(([color, s]) => {
    const b = new Bake();
    b.add(G.box(0.078, 0.046, 0.158), color, { at: [0.3, y, s * 0.135], mat: 'glow' });
    b.add(G.box(0.02, 0.03, 0.05), color, { at: [0.838, 0.33, s * 0.12], mat: 'glow' });
    b.add(G.box(0.02, 0.03, 0.05), color, { at: [-0.853, 0.6, -s * 0.2], mat: 'glow' });
    return finish(b);
  });
  const d = new Decal();
  d.quad(-0.25, 0.85, -0.5, 0.5, [0.05, 0.12, 0.26, 0]);
  const d2 = new Decal();
  d2.quad(-0.25, 0.85, -0.5, 0.5, [0.26, 0.05, 0.04, 0]);
  model.flashDecal = [d.build(), d2.build()];
  model.animate = (group) => {
    const a = new THREE.Mesh(model.flash[0], vehicleMaterial);
    const c = new THREE.Mesh(model.flash[1], vehicleMaterial);
    const ga = new THREE.Mesh(model.flashDecal[0], decalMaterial());
    const gc = new THREE.Mesh(model.flashDecal[1], decalMaterial());
    ga.renderOrder = gc.renderOrder = 1;
    group.add(a, c, ga, gc);
    group.userData.update = (t) => {
      const p = (t * 2.6) % 1;
      const blue = p < 0.5;
      const on = (p % 0.5) < 0.38 && (p % 0.19) < 0.13;
      a.visible = blue && on;
      c.visible = !blue && on;
      ga.visible = night && a.visible;
      gc.visible = night && c.visible;
    };
    group.userData.update(0);
  };
  return model;
}

// ---------- riders and two-wheelers ----------

const SKIN = ['#f1c9a5', '#d9a47a', '#a8744f', '#7a4f33'];
const SHIRTS = ['#e4572e', '#2f7fc1', '#3fae5a', '#f6c81f', '#8a5bd1', '#f4f4f4', '#e6398b', '#2f3640'];
const PANTS = ['#2f3b52', '#3a3f47', '#5b6b82', '#6b4f3a', '#27303d'];
const HELMETS = ['#f4f4f4', '#2f3640', '#d9534f', '#f6c81f', '#3b82c4'];
const SCOOTERS = ['#7fc7b8', '#e8c95a', '#d9534f', '#f4f1e6', '#6fa8d8', '#ef9a9a', '#2f3640'];
const MOTOTAXI = ['#d9432f', '#2f7fc1', '#f6c81f', '#3aa35a', '#f08a24'];
const BIKES = ['#d9534f', '#2f3640', '#f4f4f4', '#3b82c4', '#3f9b6b', '#e8b53a'];

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _one = new THREE.Vector3(1, 1, 1);
const _up = new THREE.Vector3(0, 1, 0);
const _qq = new THREE.Quaternion();
const _mm = new THREE.Matrix4();

// a tapered rod from a to c
function limb(b, a, c, r0, r1, color, mat = 'matte', seg = 4) {
  _v1.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const len = _v1.length();
  if (len < 1e-5) return;
  _qq.setFromUnitVectors(_up, _v1.multiplyScalar(1 / len));
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, false);
  g.applyMatrix4(_mm.compose(_v2.set((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), _qq, _one));
  b.add(g, color, { mat });
  g.dispose();
}

// middle joint of a two-bone limb in the xy plane (bend +1: knee forwards, -1: elbow back)
function joint(h, f, l1, l2, bend) {
  const dx = f[0] - h[0];
  const dy = f[1] - h[1];
  const d = Math.min(Math.max(Math.hypot(dx, dy), 1e-4), l1 + l2 - 1e-4);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / Math.hypot(dx, dy);
  const uy = dy / Math.hypot(dx, dy);
  return [h[0] + ux * a - uy * hh * bend, h[1] + uy * a + ux * hh * bend];
}

// Torso, head and arms of a seated rider.
// p: { hip: [x, y], sh: [x, y], head: [x, y], hands: [x, y, z], helmet: 'bike' | 'full' | null }
function riderTop(b, p, c) {
  const k = p.k || 1;
  limb(b, [p.hip[0], p.hip[1], 0], [p.sh[0], p.sh[1], 0], 0.06 * k, 0.062 * k, c.shirt, 'matte', 6);
  b.add(ball(), c.shirt, { at: [p.sh[0], p.sh[1] - 0.012 * k, 0], scale: [0.052 * k, 0.045 * k, 0.092 * k] });
  b.add(ball(), c.pants, { at: [p.hip[0], p.hip[1], 0], scale: [0.066 * k, 0.052 * k, 0.078 * k] });
  const hr = 0.056 * k;
  b.add(ball(7, 4), c.skin, { at: [p.head[0], p.head[1], 0], scale: hr });
  if (p.helmet === 'full') {
    b.add(ball(7, 4), c.helmet, { at: [p.head[0] - 0.004, p.head[1] + 0.008, 0], scale: [hr * 1.2, hr * 1.16, hr * 1.16], mat: 'paint' });
    b.add(G.box(0.02, hr * 0.62, hr * 1.5), '#1b2530', { at: [p.head[0] + hr * 1.02, p.head[1] + 0.006, 0], mat: 'glass' });
  } else if (p.helmet === 'bike') {
    b.add(ball(7, 4), c.helmet, { at: [p.head[0] - 0.006, p.head[1] + 0.022 * k, 0], scale: [hr * 1.22, hr * 0.82, hr * 1.12], mat: 'plastic' });
  } else {
    b.add(ball(7, 4), c.hair || '#3b2a20', { at: [p.head[0] - 0.012, p.head[1] + 0.014 * k, 0], scale: [hr * 1.05, hr * 0.92, hr * 1.06] });
  }
  for (const s of [1, -1]) {
    const sh = [p.sh[0], p.sh[1] - 0.012 * k];
    const hand = p.hands;
    const el = joint(sh, hand, 0.115 * k, 0.115 * k, -1);
    const ez = s * lerp(0.085 * k, hand[2], 0.5);
    limb(b, [sh[0], sh[1], s * 0.082 * k], [el[0], el[1], ez], 0.026 * k, 0.022 * k, c.shirt);
    limb(b, [el[0], el[1], ez], [hand[0], hand[1], s * hand[2]], 0.021 * k, 0.018 * k, c.sleeve || c.skin);
    b.add(G.box(0.036 * k, 0.03 * k, 0.034 * k), c.glove || c.skin, { at: [hand[0], hand[1] + 0.004, s * hand[2]] });
  }
}

// Legs of a rider; feet = [[x, y], [x, y]] for the +z and -z legs.
function riderLegs(b, p, c, feet, fz = 0.06) {
  const k = p.k || 1;
  const L = p.leg || 0.19;
  [1, -1].forEach((s, i) => {
    const hip = [p.hip[0], p.hip[1] - 0.012];
    const f = feet[i];
    const kn = joint(hip, f, L, L, 1);
    limb(b, [hip[0], hip[1], s * 0.042 * k], [kn[0], kn[1], s * fz], 0.036 * k, 0.029 * k, c.pants);
    limb(b, [kn[0], kn[1], s * fz], [f[0], f[1] + 0.012, s * fz], 0.027 * k, 0.022 * k, c.pants);
    b.add(G.box(0.075 * k, 0.03 * k, 0.036 * k), c.shoe || '#2a2c30', { at: [f[0] + 0.012, f[1], s * fz] });
  });
}

function riderColours(i) {
  return {
    shirt: SHIRTS[i % SHIRTS.length],
    pants: PANTS[(i * 3 + 1) % PANTS.length],
    skin: SKIN[(i * 5 + 2) % SKIN.length],
    helmet: HELMETS[(i * 2 + 1) % HELMETS.length],
    hair: ['#3b2a20', '#1f1a17', '#8a5a2b', '#c9a15a'][i % 4],
  };
}

function tyre(b, x, y, R, t, z = 0, seg = 12) {
  b.add(G.torus(R - t, t, 3, seg), TYRE, { at: [x, y, z], mat: 'tyre' });
}

// Pedal-driven models are baked as a ring of whole-model frames (one mesh,
// the geometry is swapped), so pedalling costs nothing per frame.
const FRAMES = 8;
function pedalFrames(staticGeo, legs) {
  const frames = [];
  for (let f = 0; f < FRAMES; f++) {
    const b = new Bake();
    legs(b, (-f / FRAMES) * Math.PI * 2);
    const g = finish(b);
    const m = mergeGeometries([staticGeo, g], false);
    m.computeBoundingSphere();
    g.dispose();
    frames.push(m);
  }
  staticGeo.dispose();
  return frames;
}

function pedalAnimate(model) {
  return (group, mesh, v) => {
    const phase = v.variant * 7.3;
    let cur = -1;
    group.userData.update = (t, speed) => {
      const f = Math.floor((t * (0.45 + 0.4 * (speed || 1.6)) + phase) * FRAMES) % FRAMES;
      if (f !== cur) {
        cur = f;
        mesh.geometry = model.frames[f];
      }
    };
    group.userData.update(0, 1.6);
  };
}

// crank, pedals and the rider's legs at crank angle a
function pedalling(b, bb, p, c, a, metal = '#30343a') {
  const cr = 0.062;
  const feet = [];
  [1, -1].forEach((s) => {
    const ang = a + (s > 0 ? 0 : Math.PI);
    const px = bb[0] + Math.cos(ang) * cr;
    const py = bb[1] + Math.sin(ang) * cr;
    limb(b, [bb[0], bb[1], s * 0.03], [px, py, s * 0.036], 0.008, 0.008, metal, 'metal', 4);
    b.add(G.box(0.05, 0.01, 0.05), metal, { at: [px, py, s * 0.062], mat: 'metal' });
    feet.push([px, py + 0.02]);
  });
  riderLegs(b, p, c, feet, 0.06);
}

function buildBike(look, night) {
  const c = riderColours(look.i);
  const frame = BIKES[look.i % BIKES.length];
  const R = 0.155;
  const b = new Bake();
  const rear = [-0.24, R];
  const front = [0.24, R];
  const bb = [-0.03, 0.15];
  const seat = [-0.13, 0.4];
  const head = [0.17, 0.42];
  const rod = (p, q, r = 0.011, color = frame, mat = 'paint') => limb(b, [p[0], p[1], p[2] || 0], [q[0], q[1], q[2] || 0], r, r, color, mat, 3);
  tyre(b, rear[0], rear[1], R, 0.012);
  tyre(b, front[0], front[1], R, 0.012);
  for (const w of [rear, front]) b.add(G.box(0.03, 0.03, 0.05), SILVER, { at: [w[0], w[1], 0], rot: [0, 0, 0.78], mat: 'metal' });
  rod(bb, seat, 0.012);
  rod([seat[0] + 0.012, seat[1] - 0.03], head);
  rod(bb, [head[0] + 0.012, head[1] - 0.06], 0.013);
  rod(bb, rear, 0.009);
  rod([seat[0] + 0.006, seat[1] - 0.02], rear, 0.008);
  rod([head[0] - 0.006, head[1] + 0.03], front, 0.01);
  rod([head[0] - 0.008, head[1] + 0.03], [head[0] - 0.012, head[1] + 0.07], 0.008, '#30343a', 'metal');
  rod([head[0] - 0.01, head[1] + 0.07, -0.11], [head[0] - 0.01, head[1] + 0.07, 0.11], 0.008, '#30343a', 'metal');
  b.add(ball(), '#2a2420', { at: [seat[0] - 0.01, seat[1] + 0.012, 0], scale: [0.062, 0.018, 0.036] });
  b.add(G.cyl(0.038, 0.038, 0.008, 6), SILVER, { at: [bb[0], bb[1], 0.02], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  // mudguards, lamp and (sometimes) a basket or a rack box
  b.add(G.torus(R + 0.014, 0.007, 3, 8, Math.PI * 0.6), darken(frame, 0.2), { at: [rear[0], rear[1], 0], rot: [0, 0, Math.PI * 0.45], mat: 'paint' });
  b.add(G.box(0.02, 0.022, 0.022), HEAD, { at: [head[0] + 0.03, head[1] + 0.03, 0], mat: night ? 'glow' : 'lens' });
  b.add(G.box(0.012, 0.018, 0.02), TAIL, { at: [rear[0] - 0.1, rear[1] + 0.135, 0], mat: night ? 'glow' : 'lens' });
  if (look.i % 3 === 0) {
    b.add(G.box(0.11, 0.075, 0.15), '#b98a55', { at: [head[0] + 0.09, head[1] + 0.02, 0], to: '#d2a86f' });
    b.add(G.box(0.09, 0.01, 0.13), '#6b4a2c', { at: [head[0] + 0.09, head[1] + 0.06, 0] });
  } else if (look.i % 3 === 1) {
    b.add(G.box(0.15, 0.008, 0.08), '#30343a', { at: [rear[0] + 0.005, rear[1] + 0.19, 0], mat: 'metal' });
    b.add(G.box(0.12, 0.07, 0.035), SHIRTS[(look.i + 3) % SHIRTS.length], { at: [rear[0] + 0.005, rear[1] + 0.15, 0.05] });
  }
  const p = { hip: [-0.135, 0.45], sh: [0.012, 0.607], head: [0.05, 0.68], hands: [head[0] - 0.01, head[1] + 0.08, 0.095], helmet: look.i % 4 === 3 ? null : 'bike', leg: 0.192, k: 1.12 };
  riderTop(b, p, c);
  const model = { frames: pedalFrames(finish(b), (bk, a) => pedalling(bk, bb, p, c, a)), decal: groundDecal(0.8, 0.14, night, { beam: 0.5, edge: 0.1, dark: 0.42 }) };
  model.geo = model.frames[0];
  model.animate = pedalAnimate(model);
  return model;
}

function buildCargo(look, night) {
  const c = riderColours(look.i + 3);
  const frame = ['#2f3640', '#c8102e', '#f4f4f4', '#2f7fc1'][look.i % 4];
  const wood = look.i % 2 ? '#2f3640' : '#b98a55';
  const R = 0.155;
  const b = new Bake();
  const rear = [-0.42, R];
  const bb = [-0.2, 0.15];
  const seat = [-0.31, 0.4];
  const rod = (p, q, r = 0.012, color = frame, mat = 'paint') => limb(b, [p[0], p[1], p[2] || 0], [q[0], q[1], q[2] || 0], r, r, color, mat, 3);
  tyre(b, rear[0], rear[1], R, 0.012);
  b.add(G.box(0.03, 0.03, 0.05), SILVER, { at: [rear[0], rear[1], 0], rot: [0, 0, 0.78], mat: 'metal' });
  rod(bb, seat);
  rod(bb, rear, 0.009);
  rod([seat[0] + 0.006, seat[1] - 0.02], rear, 0.008);
  rod(bb, [0.02, 0.2], 0.016);
  rod([seat[0] + 0.012, seat[1] - 0.04], [0.02, 0.3], 0.012);
  b.add(ball(), '#2a2420', { at: [seat[0] - 0.01, seat[1] + 0.012, 0], scale: [0.062, 0.018, 0.036] });
  b.add(G.cyl(0.038, 0.038, 0.008, 6), SILVER, { at: [bb[0], bb[1], 0.02], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  // the box between two front wheels
  const boxRing = (hw, yb) => [[0, yb], [hw - 0.02, yb], [hw, yb + 0.03], [hw, 0.385], [hw - 0.012, 0.4], [hw - 0.03, 0.4], [hw - 0.032, 0.385], [0, 0.385]];
  addLoft(
    b,
    [{ x: 0.02, r: boxRing(0.16, 0.13) }, { x: 0.04, r: boxRing(0.165, 0.13) }, { x: 0.47, r: boxRing(0.165, 0.13) }, { x: 0.56, r: boxRing(0.145, 0.2) }, { x: 0.575, r: boxRing(0.13, 0.22) }],
    (i, j) => (j === 0 ? 'under' : j <= 2 ? 'body' : j <= 5 ? 'trim' : 'in'),
    { under: [RUBBER, 'matte'], body: [darken(wood, 0.1), 'matte', lighten(wood, 0.1)], trim: [lighten(wood, 0.22), 'matte'], in: ['#3a2a1e', 'matte'] },
  );
  for (const s of [1, -1]) {
    tyre(b, 0.3, 0.12, 0.12, 0.012, s * 0.2, 12);
    b.add(G.box(0.03, 0.03, 0.03), SILVER, { at: [0.3, 0.12, s * 0.2], rot: [0, 0, 0.78], mat: 'metal' });
    rod([0.0, 0.47, s * 0.13], [0.03, 0.39, s * 0.13], 0.009, '#30343a', 'metal');
  }
  rod([0.0, 0.47, -0.15], [0.0, 0.47, 0.15], 0.009, '#30343a', 'metal');
  b.add(G.box(0.02, 0.022, 0.03), HEAD, { at: [0.578, 0.3, 0], mat: night ? 'glow' : 'lens' });
  b.add(G.box(0.012, 0.018, 0.02), TAIL, { at: [rear[0] - 0.1, rear[1] + 0.135, 0], mat: night ? 'glow' : 'lens' });
  // what rides in the box
  const kind = look.i % 3;
  if (kind === 0 || kind === 2) {
    const kids = kind === 2 ? [[0.2, -0.06, 4], [0.38, 0.06, 6]] : [[0.3, 0, 2]];
    for (const [x, z, ci] of kids) {
      const kc = riderColours(look.i + ci);
      b.add(ball(), kc.shirt, { at: [x, 0.4, z], scale: [0.055, 0.06, 0.07] });
      b.add(ball(6, 4), kc.skin, { at: [x + 0.012, 0.485, z], scale: 0.047 });
      b.add(ball(6, 4), HELMETS[(look.i + ci) % HELMETS.length], { at: [x + 0.008, 0.502, z], scale: [0.056, 0.04, 0.052], mat: 'plastic' });
    }
  } else {
    b.add(G.box(0.14, 0.15, 0.12), '#c9a676', { at: [0.2, 0.41, -0.05], to: '#dcc097' });
    b.add(ball(), '#4f9a4a', { at: [0.2, 0.5, -0.05], scale: [0.06, 0.035, 0.05] });
    b.add(G.box(0.15, 0.1, 0.14), '#e9e4d8', { at: [0.4, 0.4, 0.04] });
    limb(b, [0.36, 0.42, 0.06], [0.44, 0.54, 0.02], 0.016, 0.014, '#d9a55a');
    b.add(ball(), '#d9534f', { at: [0.42, 0.455, -0.05], scale: 0.03 });
  }
  const p = { hip: [-0.305, 0.45], sh: [-0.175, 0.615], head: [-0.14, 0.688], hands: [0.0, 0.478, 0.13], helmet: look.i % 4 === 1 ? null : 'bike', leg: 0.192, k: 1.12 };
  riderTop(b, p, c);
  const model = { frames: pedalFrames(finish(b), (bk, a) => pedalling(bk, bb, p, c, a)), decal: groundDecal(1.15, 0.36, night, { beam: 0.5, edge: 0.1, dark: 0.42 }) };
  model.geo = model.frames[0];
  model.animate = pedalAnimate(model);
  return model;
}

// fat little scooter wheel
function scooterWheel(b, x, R, w = 0.05) {
  b.add(G.torus(R - 0.028, 0.028, 3, 10), TYRE, { at: [x, R, 0], mat: 'tyre', scale: [1, 1, w / 0.056] });
  b.add(G.cyl(R - 0.035, R - 0.035, w * 0.8, 6), SILVER, { at: [x, R, 0], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
}

function buildMoto(look, night) {
  const body = SCOOTERS[look.i % SCOOTERS.length];
  const c = riderColours(look.i + 1);
  c.helmet = HELMETS[(look.i * 3) % HELMETS.length];
  const b = new Bake();
  const lamp = night ? 'glow' : 'lens';
  const pt = (x, y, z, sx, sy, sz, color = body, mat = 'paint', rot) => b.add(ball(8, 4), darken(color, 0.04), { at: [x, y, z], scale: [sx, sy, sz], mat, rot, to: lighten(color, 0.14) });
  scooterWheel(b, -0.3, 0.09);
  scooterWheel(b, 0.3, 0.09);
  pt(-0.21, 0.2, 0, 0.2, 0.105, 0.088); // rear cowl
  b.add(ball(), '#3a2a22', { at: [-0.14, 0.295, 0], scale: [0.16, 0.035, 0.062], mat: 'plastic' }); // seat
  b.add(G.box(0.24, 0.026, 0.15), darken(body, 0.08), { at: [0.03, 0.105, 0], mat: 'paint' });
  b.add(G.box(0.2, 0.006, 0.11), '#2a2d33', { at: [0.03, 0.12, 0], mat: 'plastic' });
  pt(0.165, 0.26, 0, 0.034, 0.175, 0.105, body, 'paint', [0, 0, 0.16]); // leg shield
  pt(0.3, 0.15, 0, 0.11, 0.07, 0.042); // front mudguard
  limb(b, [0.27, 0.12, 0], [0.175, 0.44, 0], 0.014, 0.014, '#30343a', 'metal', 4);
  pt(0.185, 0.455, 0, 0.055, 0.04, 0.06); // headset
    b.add(ball(7, 4), HEAD, { at: [0.236, 0.455, 0], scale: [0.018, 0.028, 0.028], mat: lamp });
  limb(b, [0.165, 0.47, -0.13], [0.165, 0.47, 0.13], 0.009, 0.009, '#30343a', 'metal', 4);
  for (const s of [1, -1]) {
    b.add(G.box(0.008, 0.036, 0.046), CHROME, { at: [0.158, 0.555, s * 0.13], mat: 'chrome' });
  }
  b.add(G.box(0.014, 0.03, 0.05), TAIL, { at: [-0.405, 0.22, 0], mat: lamp });
  b.add(G.box(0.008, 0.045, 0.07), '#f4f4f0', { at: [-0.41, 0.155, 0], mat: 'plastic' });
  if (look.i % 3 === 0) b.add(G.box(0.1, 0.09, 0.12), '#2a2d33', { at: [-0.34, 0.33, 0], mat: 'plastic' });
  const p = { hip: [-0.13, 0.345], sh: [-0.085, 0.545], head: [-0.06, 0.628], hands: [0.16, 0.478, 0.105], helmet: 'full', leg: 0.165, k: 1.1 };
  riderTop(b, p, c);
  riderLegs(b, p, c, [[0.06, 0.135], [0.06, 0.135]], 0.05);
  return { geo: finish(b), decal: groundDecal(0.85, 0.16, night, { beam: 0.75, edge: 0.1, dark: 0.42 }) };
}

function buildMototaxi(look, night) {
  const canopy = MOTOTAXI[look.i % MOTOTAXI.length];
  const body = look.i % 2 ? canopy : '#f1efe8';
  const c = riderColours(look.i + 2);
  const b = new Bake();
  const lamp = night ? 'glow' : 'lens';
  const hw = 0.255;
  const paint = (col2, k = 0.1) => [darken(col2, 0.05), 'paint', lighten(col2, k)];
  // front wheel, fork, fairing
  scooterWheel(b, 0.44, 0.095, 0.05);
  b.add(ball(8, 4), darken(body, 0.04), { at: [0.44, 0.165, 0], scale: [0.11, 0.06, 0.042], mat: 'paint' });
  limb(b, [0.43, 0.1, 0], [0.33, 0.44, 0], 0.014, 0.014, '#30343a', 'metal', 4);
  b.add(ball(8, 4), darken(body, 0.04), { at: [0.35, 0.34, 0], scale: [0.06, 0.1, 0.13], mat: 'paint', to: lighten(body, 0.14) });
  b.add(ball(7, 4), HEAD, { at: [0.405, 0.36, 0], scale: [0.02, 0.034, 0.034], mat: lamp });
  limb(b, [0.31, 0.44, -0.13], [0.31, 0.44, 0.13], 0.009, 0.009, '#30343a', 'metal', 4);
  // windscreen and canopy frame
  b.add(G.box(0.012, 0.25, 0.42), GLASS, { at: [0.325, 0.53, 0], rot: [0, 0, 0.2], mat: 'glass', to: GLASS_TOP });
  // passenger tub
  slabBody(
    b,
    {
      x0: -0.55, x1: 0.16, hw, yb: 0.1, yt: 0.36, r: 0.03, crown: 0, ys: [0.2, 0.25], names: ['body', 'stripe', 'body'],
      front: { r: 0.05, pin: 0.03 },
      rear: { r: 0.06, pin: 0.04, lift: 0.03 },
    },
    { under: [RUBBER, 'matte'], sill: [TRIM, 'plastic'], body: paint(body), stripe: paint(look.i % 2 ? '#f1efe8' : canopy, 0.04), edge: paint(body), roof: ['#2a2d33', 'matte'] },
  );
  b.add(G.box(0.2, 0.09, 0.42), '#4a3a30', { at: [-0.3, 0.38, 0], mat: 'plastic' }); // bench
  b.add(G.box(0.05, 0.2, 0.42), '#4a3a30', { at: [-0.42, 0.44, 0], mat: 'plastic' });
  // rear wall and roof
  b.add(G.box(0.025, 0.3, hw * 2 - 0.02), darken(canopy, 0.1), { at: [-0.515, 0.5, 0], mat: 'matte', to: canopy });
  b.add(G.box(0.006, 0.1, 0.26), GLASS, { at: [-0.53, 0.53, 0], mat: 'glass' });
  slabBody(
    b,
    { x0: -0.56, x1: 0.33, hw: hw + 0.012, yb: 0.615, yt: 0.665, r: 0.02, crown: 0.014, ys: [], names: ['body'], front: { r: 0.06, pin: 0.04, lift: 0.01 }, rear: { r: 0.05, pin: 0.03 } },
    { under: [darken(canopy, 0.35), 'matte'], sill: [darken(canopy, 0.1), 'matte'], body: [darken(canopy, 0.06), 'matte'], edge: [canopy, 'matte'], roof: [lighten(canopy, 0.06), 'matte'] },
  );
  for (const s of [1, -1]) {
    limb(b, [0.15, 0.34, s * (hw - 0.02)], [0.27, 0.63, s * (hw - 0.02)], 0.009, 0.009, '#30343a', 'metal', 4);
    limb(b, [-0.12, 0.34, s * (hw - 0.01)], [-0.12, 0.63, s * (hw - 0.01)], 0.008, 0.008, '#30343a', 'metal', 4);
    wheel(b, -0.34, s * (hw + 0.012), s, 0.095, 0.06, { style: 'bus', rim: '#8d949c', cap: SILVER });
    arch(b, -0.34, 0.095, s * (hw + 0.002), s, 0.115, 0.13);
    b.add(G.box(0.012, 0.035, 0.04), TAIL, { at: [-0.553, 0.3, s * 0.17], mat: lamp });
    // side curtain rolled up under the roof edge
    limb(b, [-0.5, 0.6, s * (hw + 0.004)], [0.2, 0.6, s * (hw + 0.004)], 0.014, 0.014, darken(canopy, 0.18), 'matte', 5);
  }
  b.add(G.box(0.008, 0.04, 0.1), '#f4f4f0', { at: [-0.553, 0.22, 0], mat: 'plastic' });
  // driver on the front seat
  b.add(G.box(0.14, 0.05, 0.2), '#2a2420', { at: [0.02, 0.385, 0], mat: 'plastic' });
  const p = { hip: [0.02, 0.43], sh: [0.06, 0.6], head: [0.075, 0.672], hands: [0.3, 0.45, 0.11], helmet: null, leg: 0.15, k: 0.9 };
  p.head[1] = 0.6 + 0.062;
  riderTop(b, { ...p, sh: [0.06, 0.575], head: [0.08, 0.578 + 0.07 * 0 + 0.0] }, c);
  riderLegs(b, p, c, [[0.2, 0.3], [0.2, 0.3]], 0.06);
  return { geo: finish(b), decal: groundDecal(1.1, 0.5, night, { beam: 0.75, dark: 0.45 }) };
}

// ---------- registry ----------

const idx = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(v * n)));

const TYPES = {
  car: {
    look(v, theme) {
      const ci = idx(v.variant, theme.cars.length);
      const style = pick(['hatch', 'saloon', 'suv', 'hatch', 'saloon'], sub(v.variant, 37.7));
      const body = theme.cars[ci];
      const dark = sub(v.variant, 91.3) > 0.6;
      return { key: style + ci + (dark ? 'k' : ''), style, body, rim: dark ? '#4a4f57' : SILVER, rimGap: dark ? '#1c1e22' : undefined };
    },
    build: buildCar,
  },
  taxi: {
    look(v, theme) {
      const t = theme.taxi;
      const cab = t.body === '#17191d' && t.roof === t.body;
      return {
        key: [t.body, t.roof, t.doors, t.hood, t.sign].join(),
        style: cab ? 'cab' : 'saloon',
        body: t.body, roof: t.roof, doors: t.doors, hood: t.hood, sign: cab ? AMBER : t.sign,
        plate: cab ? '#f2c230' : undefined,
      };
    },
    build: buildCar,
  },
  beetle: {
    look(v, theme) {
      const list = theme.beetle || theme.cars;
      const ci = idx(v.variant, list.length);
      return { key: list[ci], style: 'beetle', body: list[ci], rim: CHROME };
    },
    build: buildCar,
  },
  van: {
    look(v, theme) {
      const t = theme.van;
      const windows = sub(v.variant, 13.7) < 0.7;
      const rack = sub(v.variant, 29.1) < 0.35;
      return { key: [t.body, t.roof, t.stripe, windows, rack].join(), h: 0.95, windows, rack, body: t.body, roof: t.roof, stripes: [[0.302, 0.05, t.stripe]] };
    },
    build: buildVan,
  },
  bus: {
    look(v, theme) {
      const t = theme.bus;
      return { key: [t.body, t.roof, t.stripe, !!t.double].join(), theme: t };
    },
    build: buildBus,
  },
  artic: {
    look(v, theme) {
      const t = theme.bus;
      return { key: [t.body, t.roof, t.stripe].join(), theme: { ...t, double: false } };
    },
    build: buildArtic,
  },
  truck: {
    look(v) {
      const ci = idx(v.variant, TRUCK_CABS.length);
      const bi = idx(sub(v.variant, 7), TRUCK_BOXES.length);
      return { key: ci + '-' + bi, cab: TRUCK_CABS[ci], box: TRUCK_BOXES[bi], stripe: TRUCK_CABS[ci] === '#f4f4f4' ? '#2f7fc1' : TRUCK_CABS[ci] };
    },
    build: buildTruck,
  },
  express: {
    look() {
      return { key: 'ambulance' };
    },
    build: buildExpress,
  },
  bike: {
    look(v) {
      const i = idx(v.variant, 8);
      return { key: 'b' + i, i };
    },
    build: buildBike,
  },
  cargo: {
    look(v) {
      const i = idx(v.variant, 6);
      return { key: 'c' + i, i };
    },
    build: buildCargo,
  },
  moto: {
    look(v) {
      const i = idx(v.variant, 14);
      return { key: 'm' + i, i };
    },
    build: buildMoto,
  },
  mototaxi: {
    look(v) {
      const i = idx(v.variant, 10);
      return { key: 't' + i, i };
    },
    build: buildMototaxi,
  },
};

const cache = new Map();

export function createVehicle(v, theme, env) {
  const type = TYPES[v.type];
  if (!type) return fallbackVehicle(v, theme, env);
  const night = !!(env && env.night > NIGHT_AT);
  const look = type.look(v, theme);
  const key = v.type + '|' + look.key + '|' + (night ? 'n' : 'd');
  let model = cache.get(key);
  if (!model) {
    model = type.build(look, night, v, theme);
    cache.set(key, model);
  }
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(model.geo, vehicleMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  if (model.decal) {
    const decal = new THREE.Mesh(model.decal, decalMaterial());
    decal.renderOrder = 1;
    group.add(decal);
  }
  if (model.animate) model.animate(group, mesh, v);
  return group;
}
