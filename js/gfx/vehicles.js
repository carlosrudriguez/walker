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
  for (const [g, r] of wheelBands(R, W, o.seg || 12, o.style || 'alloy')) b.add(g, role[r][0], { at: [x, R, z], rot, mat: role[r][1] });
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

const WARM = [0.17, 0.145, 0.09, 0];

// Standard decal for a vehicle of a given footprint: a soft contact shadow
// and, at night, one gentle pool of warm light from the front bumper forwards.
function groundDecal(len, width, night, o = {}) {
  const d = new Decal();
  const e = o.edge || 0.16;
  d.soft(-len / 2 - e * 0.55, len / 2 + e * 0.55, -width / 2 - e * 0.6, width / 2 + e * 0.6, e, [0, 0, 0, o.dark || 0.5]);
  if (night && !o.noLamps) {
    const k = o.beam || 1;
    const hw = width / 2 + 0.1 * k;
    d.quad(len / 2 - 0.02, len / 2 + 1.2 * k, -hw, hw, WARM, 0.3, 1);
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
      b.add(ball(8, 5), CHROME, { at: [xf - 0.02, nose[3] - 0.03, s * (nose[1] - 0.05)], scale: [0.03, 0.046, 0.046], mat: 'chrome' });
      b.add(ball(8, 5), HEAD, { at: [xf - 0.012, nose[3] - 0.03, s * (nose[1] - 0.05)], scale: [0.026, 0.038, 0.038], mat: lamp });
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

// ---------- registry ----------

const TYPES = {
  car: {
    look(v, theme) {
      const ci = Math.min(theme.cars.length - 1, Math.floor(v.variant * theme.cars.length));
      const style = pick(['hatch', 'saloon', 'suv', 'hatch', 'saloon'], sub(v.variant, 37.7));
      return { key: style + ci, style, body: theme.cars[ci] };
    },
    build: buildCar,
  },
  taxi: {
    look(v, theme) {
      const t = theme.taxi;
      return { key: [t.body, t.roof, t.doors, t.hood, t.sign].join(), style: 'saloon', body: t.body, roof: t.roof, doors: t.doors, hood: t.hood, sign: t.sign };
    },
    build: buildCar,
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
