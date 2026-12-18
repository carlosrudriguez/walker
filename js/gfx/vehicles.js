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
  behind: [0.24, 0.18, 0], // people and fittings seen through glass
  cloth: [0.95, 0, 0],
};

export const vehicleMaterial = new THREE.MeshStandardMaterial({ vertexColors: true });
vehicleMaterial.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\n#define GLOW_SCALE 4.0\nattribute vec3 surf;\nvarying vec3 vSurf;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf * vec3(1.0, 1.0, GLOW_SCALE);');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSurf;')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb * vSurf.z;');
};
vehicleMaterial.customProgramCacheKey = () => 'walker-vehicle-2';

// Merge everything collected in a Bake into one geometry carrying `surf`.
function finish(b) {
  flushFlat(b);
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
  return compact(merged);
}

// Vehicles carry a lot of vertices and many looks are cached at once, so the
// attributes are packed: normals in bytes, colours in 16 bits, surface in bytes
// (glow is stored divided by GLOW_SCALE). Half the memory of plain floats.
const GLOW_SCALE = 4;
function compact(g) {
  const n = g.attributes.position.count;
  const nor = g.attributes.normal.array;
  const col8 = g.attributes.color.array;
  const sf = g.attributes.surf.array;
  const N = new Int8Array(n * 3);
  const C = new Uint16Array(n * 3);
  const S = new Uint8Array(n * 3);
  for (let i = 0; i < n * 3; i++) {
    N[i] = Math.round(Math.max(-1, Math.min(1, nor[i])) * 127);
    C[i] = Math.round(Math.max(0, Math.min(1, col8[i])) * 65535);
    S[i] = Math.round(Math.max(0, Math.min(1, i % 3 === 2 ? sf[i] / GLOW_SCALE : sf[i])) * 255);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3, true));
  g.setAttribute('surf', new THREE.BufferAttribute(S, 3, true));
  return g;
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
  } else if (style === 'classic') {
    list.length = 0;
    put(revolve([[R, -W], [R, -0.016, 1], [R - 0.014, 0, 1], [R * 0.86, 0.003]], seg), 'tyre');
    put(revolve([[R * 0.86, 0.003], [R * 0.7, 0.003]], seg), 'wall');
    put(revolve([[R * 0.7, 0.003], [R * 0.6, -0.008]], seg), 'gap');
    put(revolve([[R * 0.6, -0.008], [R * 0.44, -0.002]], seg), 'rim');
    put(revolve([[R * 0.44, -0.002], [R * 0.3, 0.012, 1], [0, 0.018]], seg), 'cap');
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
    wall: [o.wall || '#e9e6dc', 'plastic'],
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

// ---------- flat detail: decals, lettering, silhouettes ----------

// Flat polygons are collected per colour and surface and added to the baker
// in one go by finish(), so hundreds of small decals stay cheap to build.
function flushFlat(b) {
  if (!b._flat) return;
  for (const f of b._flat.values()) {
    const g = geoFrom(f.p, f.n);
    b.add(g, f.color, { mat: f.mat });
    g.dispose();
  }
  b._flat = null;
}

// A flat convex polygon through 3D points, facing the way `toward` points.
function poly3(b, P, toward, color, mat = 'plastic') {
  const a = P[0];
  const c = P[1];
  const d = P[P.length - 1];
  let nx = (c[1] - a[1]) * (d[2] - a[2]) - (c[2] - a[2]) * (d[1] - a[1]);
  let ny = (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]);
  let nz = (c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]);
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l;
  ny /= l;
  nz /= l;
  const flip = nx * toward[0] + ny * toward[1] + nz * toward[2] < 0;
  if (flip) {
    nx = -nx;
    ny = -ny;
    nz = -nz;
  }
  if (!b._flat) b._flat = new Map();
  const key = mat + color;
  let f = b._flat.get(key);
  if (!f) b._flat.set(key, (f = { p: [], n: [], color, mat }));
  for (let i = 1; i < P.length - 1; i++) {
    const tri = flip ? [a, P[i + 1], P[i]] : [a, P[i], P[i + 1]];
    for (const q of tri) {
      f.p.push(q[0], q[1], q[2]);
      f.n.push(nx, ny, nz);
    }
  }
}

// height of the top skin of a ring at half-width z (as seen from above)
function ringTop(r, z) {
  z = Math.abs(z);
  let j = r.length - 1;
  while (j > 0 && r[j - 1][0] > r[j][0] + 1e-6) {
    const a = r[j];
    const c = r[j - 1];
    if (z <= c[0]) return lerp(a[1], c[1], (z - a[0]) / (c[0] - a[0]));
    j--;
  }
  return r[j][1];
}

// half-width of a ring at height y (the outer skin)
function ringSide(r, y) {
  for (let j = 1; j < r.length - 1; j++) {
    const a = r[j];
    const c = r[j + 1];
    if (c[1] > a[1] && y >= a[1] && y <= c[1]) return lerp(a[0], c[0], (y - a[1]) / (c[1] - a[1]));
  }
  return y < r[1][1] ? r[1][0] : r[r.length - 2][0];
}

// the pair of stations around x, and the blend between them
function span(st, x) {
  if (x <= st[0].x) return [0, 0];
  for (let i = 0; i < st.length - 1; i++) {
    if (x <= st[i + 1].x) return [i, (x - st[i].x) / (st[i + 1].x - st[i].x || 1)];
  }
  return [st.length - 2, 1];
}

function topAt(st, x, z) {
  const [i, k] = span(st, x);
  return lerp(ringTop(st[i].r, z), ringTop(st[i + 1].r, z), k);
}

function sideAt(st, x, y) {
  const [i, k] = span(st, x);
  return lerp(ringSide(st[i].r, y), ringSide(st[i + 1].r, y), k);
}

const LIFT = 0.0035;

// a polygon [[x, z], ...] draped on the top skin of a lofted body
function topPoly(b, st, pts, color, mat = 'plastic', lift = LIFT) {
  poly3(b, pts.map(([x, z]) => [x, topAt(st, x, z) + lift, z]), [0, 1, 0], color, mat);
}

// a polygon [[x, y], ...] laid on one flank (s = +1 or -1) of a lofted body
function sidePoly(b, st, s, pts, color, mat = 'plastic', lift = LIFT) {
  poly3(b, pts.map(([x, y]) => [x, y, s * (sideAt(st, x, y) + lift)]), [0, 0, s], color, mat);
}

// where the line from p to q crosses a station (fractions of its length)
function crossings(st, x0, x1) {
  const ts = [0];
  if (Math.abs(x1 - x0) > 1e-6) {
    for (const s of st) {
      const t = (s.x - x0) / (x1 - x0);
      if (t > 0.02 && t < 0.98) ts.push(t);
    }
  }
  ts.push(1);
  return ts.sort((p, q) => p - q);
}

// a ribbon of width w draped on the top skin from p to q ([x, z])
function topLine(b, st, p, q, w, color, mat = 'plastic', lift = LIFT) {
  const dx = q[0] - p[0];
  const dz = q[1] - p[1];
  const l = Math.hypot(dx, dz) || 1;
  const nx = ((-dz / l) * w) / 2;
  const nz = ((dx / l) * w) / 2;
  const ts = crossings(st, p[0], q[0]);
  for (let i = 0; i < ts.length - 1; i++) {
    const ax = p[0] + dx * ts[i];
    const az = p[1] + dz * ts[i];
    const cx = p[0] + dx * ts[i + 1];
    const cz = p[1] + dz * ts[i + 1];
    topPoly(b, st, [[ax - nx, az - nz], [cx - nx, cz - nz], [cx + nx, cz + nz], [ax + nx, az + nz]], color, mat, lift);
  }
}

// a rectangle draped on the top skin (split along the centre line to follow the crown)
function topRect(b, st, x0, x1, z0, z1, color, mat = 'plastic', lift = LIFT) {
  const zs = z0 < -0.01 && z1 > 0.01 ? [z0, 0, z1] : [z0, z1];
  for (let i = 0; i < zs.length - 1; i++) topLine(b, st, [x0, (zs[i] + zs[i + 1]) / 2], [x1, (zs[i] + zs[i + 1]) / 2], zs[i + 1] - zs[i], color, mat, lift);
}

// a ribbon of width w on a flank from p to q ([x, y])
function sideLine(b, st, s, p, q, w, color, mat = 'plastic', lift = LIFT) {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = ((-dy / l) * w) / 2;
  const ny = ((dx / l) * w) / 2;
  const ts = crossings(st, p[0], q[0]);
  for (let i = 0; i < ts.length - 1; i++) {
    const ax = p[0] + dx * ts[i];
    const ay = p[1] + dy * ts[i];
    const cx = p[0] + dx * ts[i + 1];
    const cy = p[1] + dy * ts[i + 1];
    sidePoly(b, st, s, [[ax - nx, ay - ny], [cx - nx, cy - ny], [cx + nx, cy + ny], [ax + nx, ay + ny]], color, mat, lift);
  }
}

function sideRect(b, st, s, x0, x1, y0, y1, color, mat = 'plastic', lift = LIFT) {
  sideLine(b, st, s, [x0, (y0 + y1) / 2], [x1, (y0 + y1) / 2], y1 - y0, color, mat, lift);
}

// Lettering in a 3 x 5 pixel face. `face` names the way the text looks:
// xp (read from the front), xn (from behind), zp, zn (the flanks), yp (from above).
const FONT = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
  5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111',
  A: '010101111101101', B: '110101110101110', I: '111010010010111', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', X: '101101010101101', '-': '000000111000000',
};
const FACES = {
  xp: [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
  xn: [[0, 0, 1], [0, 1, 0], [-1, 0, 0]],
  zp: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  zn: [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
  yp: [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
};

// a rectangle on a named face, centred on `at`, offset (u, v) in the face's own axes
function faceRect(b, face, at, u0, u1, v0, v1, color, mat = 'plastic') {
  const [R, U, N] = FACES[face];
  const P = (u, v) => [at[0] + R[0] * u + U[0] * v, at[1] + R[1] * u + U[1] * v, at[2] + R[2] * u + U[2] * v];
  poly3(b, [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], N, color, mat);
}

// any convex outline [[u, v], ...] on a named face
function facePoly(b, face, at, pts, color, mat = 'plastic') {
  const [R, U, N] = FACES[face];
  poly3(b, pts.map(([u, v]) => [at[0] + R[0] * u + U[0] * v, at[1] + R[1] * u + U[1] * v, at[2] + R[2] * u + U[2] * v]), N, color, mat);
}

function text(b, str, face, at, px, color, mat = 'plastic') {
  const w = str.length * 4 - 1;
  for (let ci = 0; ci < str.length; ci++) {
    const g = FONT[str[ci]];
    if (!g) continue;
    for (let r = 0; r < 5; r++) {
      let c = 0;
      while (c < 3) {
        if (g[r * 3 + c] !== '1') {
          c++;
          continue;
        }
        let e = c;
        while (e < 3 && g[r * 3 + e] === '1') e++;
        faceRect(b, face, at, (ci * 4 + c - w / 2) * px, (ci * 4 + e - w / 2) * px, (1.5 - r) * px, (2.5 - r) * px, color, mat);
        c = e;
      }
    }
  }
}

// regular outline for round decals
function ngon(cx, cy, rx, ry, n = 6, a0 = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) pts.push([cx + Math.cos(a0 + (i / n) * Math.PI * 2) * rx, cy + Math.sin(a0 + (i / n) * Math.PI * 2) * ry]);
  return pts;
}

// colours of somebody seen through tinted glass
const thru = (c, k = 0.38) => mix(c, GLASS, k);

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

// ---------- people behind glass ----------

// Head and shoulders on a side window. x is where the head is, y0..y1 the
// height of the glass there. `lit` draws a dark shape against a lit window.
function sideFigure(b, st, s, x, y0, y1, c, lit) {
  const h = y1 - y0;
  const r = Math.min(0.037, h * 0.3);
  const cy = y0 + Math.min(h - r * 1.2, r * 1.9);
  const shirt = lit ? '#5a4436' : thru(c.shirt, 0.36);
  const skin = lit ? '#3d2f28' : thru(c.skin, 0.24);
  const hair = lit ? '#2a2220' : thru(c.hair, 0.3);
  sidePoly(b, st, s, [[x - 0.064, y0 + 0.003], [x + 0.052, y0 + 0.003], [x + 0.034, cy - r * 0.7], [x - 0.046, cy - r * 0.7]], shirt, 'behind');
  sidePoly(b, st, s, ngon(x + 0.004, cy, r * 0.92, r, 6, Math.PI / 6), skin, 'behind', LIFT + 0.001);
  sidePoly(b, st, s, [[x - r * 0.98, cy - r * 0.15], [x + r * 0.2, cy + r * 0.55], [x + r * 0.5, cy + r * 1.02], [x - r * 0.62, cy + r]], hair, 'behind', LIFT + 0.002);
}

// Head and shoulders on a windscreen that runs from x0 (roof edge) down to x1.
// Laid out in distances up the glass, so it is not stretched on a steep screen.
function screenFigure(b, st, x0, x1, z, c, lit) {
  const L = x1 - x0;
  const len = Math.hypot(L, topAt(st, x0, z) - topAt(st, x1, z));
  const k = L / len;
  const X = (d) => x1 - d * k; // d: distance up the glass from its base
  const r = 0.036;
  const hd = Math.min(0.128, len - 0.055);
  const shirt = lit ? '#5a4436' : thru(c.shirt, 0.36);
  const skin = lit ? '#3d2f28' : thru(c.skin, 0.24);
  const hair = lit ? '#2a2220' : thru(c.hair, 0.3);
  topPoly(b, st, [[X(0.014), z - 0.07], [X(0.014), z + 0.07], [X(hd - r * 0.7), z + 0.048], [X(hd - r * 0.7), z - 0.048]], shirt, 'behind');
  topPoly(b, st, ngon(X(hd), z, r * k, r, 6), skin, 'behind', LIFT + 0.001);
  topPoly(b, st, [[X(hd + r * 0.3), z - r * 0.96], [X(hd + r * 1.08), z - r * 0.78], [X(hd + r * 1.08), z + r * 0.78], [X(hd + r * 0.3), z + r * 0.96]], hair, 'behind', LIFT + 0.002);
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

// o: { doors: [x0, x1] painted as doors, rearCab, valance: [xTail, xNose] }
function carTagger(st, o = {}) {
  const doors = o.doors;
  const val = o.valance;
  return (i, j) => {
    if (j === 0) return 'under';
    if (j === 1) return 'sill';
    if (i < 0) {
      if (j === 2 && val) return 'valance';
      return o.rearCab ? (j <= 5 ? 'body' : j === 6 ? o.rearCab : 'roof') : j >= 5 ? 'boot' : 'body';
    }
    if (i >= st.length - 1) return j === 2 && val ? 'valance' : j >= 5 ? 'hood' : 'body';
    const s = st[i];
    const xm = (s.x + st[i + 1].x) / 2;
    const cabin = s.top === 'roof' || s.top === 'glass';
    const door = doors && xm > doors[0] && xm < doors[1];
    if (j === 2 && val && (xm < val[0] || xm > val[1])) return 'valance';
    if (j <= 4) return door ? 'door' : 'body';
    if (!cabin) return s.top; // bonnet or boot, all the way across
    if (j === 5) return s.side === 'glass' ? 'belt' : door ? 'door' : 'body';
    if (j === 6) return s.side === 'glass' ? 'glass' : s.side === 'pillar' ? 'bpost' : 'body';
    if (j <= 8) return s.top === 'roof' ? 'roof' : 'pillar';
    return s.top === 'roof' ? 'roof' : 'screen';
  };
}

// interpolated [hw, yb, yh, yr] of the body at x
function rowAt(rows, x) {
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i];
    const c = rows[i + 1];
    if (x >= a[0] && x <= c[0]) {
      const k = (x - a[0]) / (c[0] - a[0] || 1);
      return [lerp(a[1], c[1], k), lerp(a[2], c[2], k), lerp(a[3], c[3], k), lerp(a[4], c[4], k)];
    }
  }
  const e = x < rows[0][0] ? rows[0] : rows[rows.length - 1];
  return [e[1], e[2], e[3], e[4]];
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
    spoiler: true,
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
    bootLid: true,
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
    spoiler: true,
  },
};

// thin flat panel on a body side (z) facing outwards
function sidePanel(b, x, y, z, w, h, color, mat = 'matte') {
  faceRect(b, z > 0 ? 'zp' : 'zn', [x, y, z], -w / 2, w / 2, -h / 2, h / 2, color, mat);
}

// contiguous x ranges of stations whose `flag` ('top' or 'side') is glass
function glassRuns(st, flag) {
  const out = [];
  let cur = null;
  for (let i = 0; i < st.length - 1; i++) {
    if (st[i][flag] === 'glass') {
      if (cur) cur[1] = st[i + 1].x;
      else out.push((cur = [st[i].x, st[i + 1].x]));
    } else cur = null;
  }
  return out;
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
  const dark = luma(body) < 0.1;
  const bright = S.chrome || dark; // brightwork instead of black trim
  const INK = '#15171a';
  const xf = rows[rows.length - 1][0];
  const xr = rows[0][0];
  const hw = Math.max(...rows.map((r) => r[1]));
  const top = Math.max(...rows.map((r) => r[4]));
  const lamp = night ? 'glow' : 'lens';
  const rr = S.ring && S.ring.rr !== undefined ? S.ring.rr : 1;
  const paint = (c) => [darken(c, 0.05), 'paint', lighten(c, luma(c) < 0.05 ? 0.08 : 0.1)];
  const sill = S.cladding ? [TRIM, 'plastic'] : [darken(body, 0.6), 'plastic'];
  const pal = {
    under: [RUBBER, 'matte'],
    sill,
    valance: S.cladding ? [TRIM, 'plastic'] : [mix(darken(body, 0.55), TRIM, 0.6), 'plastic'],
    body: paint(body),
    door: paint(look.doors || body),
    hood: paint(look.hood || body),
    boot: paint(look.hood || body),
    roof: paint(look.roof || body),
    pillar: paint(look.pillar || look.roof || body),
    bpost: S.bodyPost ? paint(look.roof || body) : ['#14171b', 'paint'],
    belt: bright ? [CHROME, 'chrome'] : [INK, 'plastic'],
    glass: [GLASS, 'glass', GLASS_TOP],
    screen: [GLASS, 'glass', GLASS_TOP],
  };
  addLoft(b, st, carTagger(st, { doors: look.doors ? S.doors : null, rearCab: S.rearCab, valance: S.noValance ? null : [xr + 0.085, xf - 0.085] }), pal);

  const nose = rows[rows.length - 1];
  const tail = rows[0];
  const fh = nose[3] - nose[2];
  const th = tail[3] - tail[2];
  const screens = glassRuns(st, 'top');
  const wind = screens[screens.length - 1]; // windscreen: [roof edge, base]
  const rear = screens.length > 1 ? screens[0] : null; // rear screen: [base, roof edge]
  const sides = glassRuns(st, 'side');
  const ctx = { rows, st, hw, xf, xr, top, wind, rear, sides, lamp, nose, tail };

  // wheels in dark arches
  for (const x of S.axles) {
    const yb = rowAt(rows, x)[1];
    for (const s of [1, -1]) {
      wheel(b, x, s * (hw + (S.wheelOut || 0.016)), s, S.R, 0.09, { rim: look.rim || SILVER, gap: look.rimGap, cap: look.cap, capMat: look.capMat, wall: look.wall, style: look.wheel || S.wheel });
      if (!S.noArch) arch(b, x, S.R, s * (hw + 0.003), s, S.R + (S.cladding ? 0.032 : 0.022), yb + 0.02, S.cladding ? TRIM : RUBBER);
    }
  }

  // lamps: a dark housing wrapped round each corner with the lens set into it,
  // just proud of the body so that it also shows from above
  for (const s of S.noLamps ? [] : [1, -1]) {
    const hy = nose[3] - (S.headDrop || 0.016);
    if (S.roundLamps) {
      b.add(ball(8, 4), CHROME, { at: [xf - 0.024, nose[3] - 0.03, s * (nose[1] - 0.05)], scale: [0.034, 0.05, 0.05], mat: 'chrome' });
      b.add(ball(7, 4), HEAD, { at: [xf - 0.012, nose[3] - 0.03, s * (nose[1] - 0.05)], scale: [0.028, 0.04, 0.04], mat: lamp });
      b.add(ball(5, 3), AMBER, { at: [xf - 0.012, nose[3] - 0.085, s * (nose[1] - 0.045)], scale: [0.014, 0.016, 0.022], mat: 'lens' });
    } else {
      b.add(ball(), INK, { at: [xf - 0.042, hy - 0.006, s * (nose[1] - 0.004)], scale: [0.054, 0.034, 0.068], mat: 'plastic' });
      b.add(ball(), HEAD, { at: [xf - 0.03, hy, s * (nose[1] + 0.004)], scale: [0.046, 0.03, 0.058], mat: lamp });
      b.add(ball(5, 3), AMBER, { at: [xf - 0.09, hy - 0.008, s * (hw - 0.004)], scale: [0.022, 0.014, 0.012], mat: 'lens' });
    }
    const ty = tail[3] - (S.tailDrop || 0.016);
    b.add(ball(), INK, { at: [xr + 0.042, ty - 0.006, s * (tail[1] - 0.004)], scale: [0.05, 0.035, 0.068], mat: 'plastic' });
    b.add(ball(), TAIL, { at: [xr + 0.03, ty, s * (tail[1] + 0.004)], scale: [0.042, 0.031, 0.058], mat: lamp });
    if (!S.rearCab) b.add(G.box(0.01, 0.016, 0.03), '#f1ede4', { at: [xr - 0.001, ty - 0.004, s * (tail[1] - 0.078)], mat: 'lens' });
  }

  // front: grille with a bright bar and badge, lower intake with fog lamps, plate
  if (!S.noGrille) {
    const gy = nose[2] + fh * 0.68;
    b.add(G.box(0.012, fh * 0.34, nose[1] * 1.08), INK, { at: [xf, gy, 0], mat: 'plastic' });
    b.add(G.box(0.014, 0.007, nose[1] * 1.02), CHROME, { at: [xf + 0.001, gy + fh * 0.1, 0], mat: 'chrome' });
    b.add(G.box(0.016, 0.022, 0.032), CHROME, { at: [xf + 0.002, gy, 0], mat: 'chrome' });
    b.add(G.box(0.012, fh * 0.3, nose[1] * 1.5), INK, { at: [xf - 0.001, nose[2] + fh * 0.18, 0], mat: 'plastic' });
    for (const s of [1, -1]) b.add(G.box(0.014, 0.016, 0.034), '#f3efe2', { at: [xf, nose[2] + fh * 0.18, s * nose[1] * 0.62], mat: 'lens' });
  }
  if (!S.noPlates) {
    b.add(G.box(0.008, 0.03, 0.1), '#f4f4f0', { at: [xf + 0.005, nose[2] + fh * 0.2, 0], mat: 'plastic' });
    const py = tail[2] + th * (S.rearCab ? 0.2 : 0.44);
    b.add(G.box(0.01, 0.046, 0.14), INK, { at: [xr, py, 0], mat: 'plastic' });
    b.add(G.box(0.008, 0.03, 0.1), look.plate || '#f4f4f0', { at: [xr - 0.005, py, 0], mat: 'plastic' });
    if (!S.rearCab) b.add(G.box(0.012, 0.007, 0.16), CHROME, { at: [xr - 0.001, py + 0.034, 0], mat: 'chrome' });
    for (const s of [1, -1]) b.add(G.box(0.01, 0.012, 0.04), '#c2271f', { at: [xr - 0.001, tail[2] + th * 0.06, s * tail[1] * 0.74], mat: 'lens' });
    b.add(G.cyl(0.013, 0.013, 0.05, 6), CHROME, { at: [xr + 0.023, tail[2] - 0.006, look.rhd ? 0.15 : -0.15], rot: [0, 0, Math.PI / 2], mat: 'chrome' });
  }

  // flanks: mirrors, shut lines, handles, mouldings, repeaters
  const [mhw, , myh] = rowAt(rows, S.mirror);
  const seams = S.seams || [];
  const handle = bright ? [CHROME, 'chrome'] : [INK, 'plastic'];
  const seamC = darken(look.doors || body, 0.55);
  for (const s of [1, -1]) {
    if (!S.noMirrors) {
      b.add(G.box(0.024, 0.012, 0.03), INK, { at: [S.mirror, myh + 0.012, s * (mhw - 0.014)], mat: 'plastic' });
      b.add(G.box(0.03, 0.03, 0.046), look.mirror || body, { at: [S.mirror - 0.003, myh + 0.022, s * (mhw + 0.012)], mat: 'paint' });
      faceRect(b, 'xn', [S.mirror - 0.0185, myh + 0.022, s * (mhw + 0.012)], -0.019, 0.019, -0.011, 0.011, '#a9bccd', 'glass');
    }
    seams.forEach((x, i) => {
      const [shw, syb, syh] = rowAt(rows, x);
      sidePanel(b, x, (syb + syh) / 2 + 0.014, s * (shw + 0.0015), 0.006, syh - syb - 0.07, seamC);
      const hx = S.handles ? S.handles[i] : i < seams.length - 1 ? x + 0.055 : null;
      if (hx !== null && hx !== undefined) b.add(G.box(0.042, 0.01, 0.01), handle[0], { at: [hx, syh - 0.056, s * (shw + 0.004)], mat: handle[1] });
    });
    if (!S.noMoulding && !look.chequer) {
      const x0 = S.axles[0] + S.R + 0.04;
      const x1 = S.axles[1] - S.R - 0.04;
      const [, lyb] = rowAt(rows, 0);
      sidePanel(b, (x0 + x1) / 2, lyb + 0.088, s * (hw + 0.002), x1 - x0, 0.012, S.cladding ? TRIM : mix(darken(body, 0.5), TRIM, 0.5), 'plastic');
    }
    if (!S.noLamps) {
      const [rhw, , ryh] = rowAt(rows, S.axles[1] - 0.01);
      sidePanel(b, S.axles[1] - 0.01, ryh - 0.05, s * (rhw + 0.002), 0.03, 0.012, AMBER, 'lens');
    }
  }
  if (S.fuel !== false && seams.length) {
    const fx = seams[0] - 0.075;
    const [fhw, , fyh] = rowAt(rows, fx);
    const fs = look.rhd ? -1 : 1;
    sidePanel(b, fx, fyh - 0.066, fs * (fhw + 0.002), 0.04, 0.036, darken(body, 0.2), 'paint');
  }

  // from above: scuttle, wipers, bonnet and boot shut lines
  if (wind) {
    const [x0, x1] = wind;
    const zw = hw - 0.105;
    const hood = look.hood || body;
    const lineC = darken(hood, 0.4);
    topRect(b, st, x1 - 0.004, x1 + 0.016, -zw, zw, INK, 'plastic');
    const ws = look.rhd ? -1 : 1;
    topLine(b, st, [x1 - 0.022, ws * 0.165], [x1 - 0.05, ws * 0.02], 0.008, INK, 'plastic', LIFT + 0.002);
    topLine(b, st, [x1 - 0.022, ws * -0.01], [x1 - 0.05, ws * -0.15], 0.008, INK, 'plastic', LIFT + 0.002);
    if (!S.noBonnetLines) {
      const zl = hw - 0.088;
      for (const s of [1, -1]) {
        topLine(b, st, [x1 + 0.02, s * zl], [xf - 0.085, s * (zl - 0.012)], 0.006, lineC, 'paint');
        topLine(b, st, [xf - 0.085, s * (zl - 0.012)], [xf - 0.03, s * (zl - 0.06)], 0.006, lineC, 'paint');
      }
    }
  }
  if (S.bootLid && rear) {
    const lineC = darken(look.hood || body, 0.4);
    const zl = hw - 0.09;
    topLine(b, st, [xr + 0.1, -zl + 0.02], [xr + 0.1, zl - 0.02], 0.006, lineC, 'paint');
    for (const s of [1, -1]) topLine(b, st, [xr + 0.1, s * (zl - 0.02)], [rear[0] + 0.01, s * zl], 0.006, lineC, 'paint');
  }

  // roof: rear spoiler with a brake light, aerial, rails, and a kit by variant
  const roof0 = rear ? rear[1] : rows.find((r) => r[4] > 0)[0];
  const roof1 = wind ? wind[0] : xf;
  const roofMid = (roof0 + roof1) / 2;
  if (S.spoiler && rear) {
    const sy = topAt(st, rear[1], 0);
    b.add(G.box(0.05, 0.012, (hw - 0.11) * 2), darken(look.roof || body, 0.08), { at: [rear[1] - 0.012, sy + 0.001, 0], mat: 'paint' });
    b.add(G.box(0.012, 0.008, 0.11), TAIL, { at: [rear[1] - 0.036, sy + 0.001, 0], mat: lamp });
    topLine(b, st, [lerp(rear[0], rear[1], 0.2), 0.02], [lerp(rear[0], rear[1], 0.32), 0.13], 0.008, INK, 'plastic', LIFT + 0.002);
  } else if (rear && !S.noLamps) {
    topRect(b, st, rear[1] - 0.016, rear[1] - 0.006, -0.06, 0.06, TAIL, night ? 'glow' : 'lens', LIFT + 0.001);
  }
  if (!S.noAerial) {
    const ax = S.aerialX === undefined ? roof0 + 0.06 : S.aerialX;
    const az = S.aerialZ || 0;
    const ay = topAt(st, ax, az);
    b.add(G.box(0.03, 0.01, 0.018), INK, { at: [ax, ay + 0.004, az], mat: 'plastic' });
    limb(b, [ax, ay, az], [ax - 0.035, ay + 0.062, az], 0.004, 0.003, INK, 'plastic', 3);
  }
  if (S.rails) {
    for (const s of [1, -1]) {
      b.add(G.box(0.5, 0.012, 0.014), SILVER, { at: [-0.2, top + 0.012, s * (hw - 0.115)], mat: 'metal' });
      for (const x of [-0.42, 0.02]) b.add(G.box(0.03, 0.016, 0.016), INK, { at: [x, top + 0.004, s * (hw - 0.115)], mat: 'plastic' });
    }
  }
  const kit = look.kit || 0;
  if (kit === 1) {
    topRect(b, st, roofMid - 0.075, roofMid + 0.105, -0.115, 0.115, '#161d26', 'glass', LIFT + 0.001);
    topRect(b, st, roofMid + 0.012, roofMid + 0.02, -0.115, 0.115, INK, 'plastic', LIFT + 0.002);
  } else if (kit === 2 && !S.ownKit) {
    for (const x of [roofMid - 0.13, roofMid + 0.11]) b.add(G.box(0.02, 0.012, (hw - 0.09) * 2), INK, { at: [x, topAt(st, x, 0) + 0.008, 0], mat: 'plastic' });
    b.add(ball(8, 4), '#2b2f36', { at: [roofMid - 0.01, top + 0.038, 0.03], scale: [0.2, 0.03, 0.085], mat: 'plastic', to: '#4a505a' });
  }

  // people
  if (wind && !S.empty) {
    const who = riderColours(look.who || 0);
    const ds = look.rhd ? 1 : -1;
    screenFigure(b, st, wind[0], wind[1], ds * 0.135, who);
    const front = sides[sides.length - 1];
    const dx = S.seatX === undefined ? lerp(front[0], wind[0], 0.5) : S.seatX;
    const gy = (x) => {
      const r = rowAt(rows, x);
      return [r[2], r[3] - 0.044 * rr];
    };
    for (const s of [1, -1]) sideFigure(b, st, s, dx, ...gy(dx), who);
    if (look.mate) {
      const mate = riderColours((look.who || 0) + 5);
      screenFigure(b, st, wind[0], wind[1], -ds * 0.135, mate);
    }
    if (look.back && sides.length > 1) {
      const back = sides[sides.length - 2];
      const bx = lerp(back[0], back[1], 0.6);
      const kid = riderColours((look.who || 0) + 3);
      for (const s of [1, -1]) sideFigure(b, st, s, bx, ...gy(bx), kid);
    }
  }

  // taxi roof sign and lettering
  if (look.sign) {
    const sx = S.signX === undefined ? -0.03 : S.signX;
    const sy = topAt(st, sx, 0);
    const sh = S.signH || 0.046;
    b.add(G.box(0.07, 0.012, 0.2), INK, { at: [sx, sy + 0.005, 0], mat: 'plastic' });
    b.add(G.box(0.05, sh, 0.176), look.sign, { at: [sx, sy + 0.011 + sh / 2, 0], mat: night ? 'glow' : 'lens' });
    const px = Math.min(0.0085, (sh - 0.006) / 5);
    text(b, 'TAXI', 'xp', [sx + 0.0262, sy + 0.011 + sh / 2, 0], px, INK);
    text(b, 'TAXI', 'xn', [sx - 0.0262, sy + 0.011 + sh / 2, 0], px, INK);
  }
  if (look.mark && seams.length > 2) {
    const mx = (seams[1] + seams[2]) / 2 + 0.015;
    const [dhw, dyb, dyh] = rowAt(rows, mx);
    for (const s of [1, -1]) {
      text(b, 'TAXI', s > 0 ? 'zp' : 'zn', [mx, (dyb + dyh) / 2 + 0.03, s * (dhw + 0.0025)], 0.0105, look.mark, 'paint');
      if (look.chequer) {
        const q = 0.022;
        const n = Math.floor((seams[2] - seams[0] - 0.02) / q);
        for (let i = 0; i < n; i++) {
          const x = seams[0] + 0.01 + (i + 0.5) * q;
          sidePanel(b, x, dyb + 0.088 + (i % 2 ? q : 0) + q / 2 - 0.006, s * (dhw + 0.0025), q, q, look.mark, 'paint');
        }
      }
    }
  }
  if (S.extra) S.extra(b, look, night, ctx);
  if (look.extra) look.extra(b, look, night, ctx);
  return { geo: finish(b), decal: groundDecal(xf - xr, hw * 2, night) };
}

// London black cab: tall, upright and rounded, with round lamps and a chrome grille.
CAR_STYLES.cab = {
  rows: [
    ...tip(-0.75, -1, 0.3, 0.085, 0.326, { top: 'boot', last: 'glass', r: 0.07, pin: 0.06, drop: 0.03 }),
    [-0.6, 0.3, 0.082, 0.326, 0.482, 'body', 'roof'],
    [-0.47, 0.3, 0.082, 0.324, 0.508, 'glass', 'roof'],
    [-0.13, 0.3, 0.082, 0.32, 0.515, 'pillar', 'roof'],
    [-0.095, 0.3, 0.082, 0.32, 0.515, 'glass', 'roof'],
    [0.17, 0.3, 0.082, 0.318, 0.503, 'glass', 'glass'],
    [0.33, 0.3, 0.082, 0.318, 0, 'body', 'hood'],
    [0.56, 0.296, 0.082, 0.306, 0, 'body', 'hood'],
    ...tip(0.75, 1, 0.292, 0.085, 0.3, { top: 'hood', r: 0.075, pin: 0.07, drop: 0.035 }),
  ],
  ring: { ti: 0.04 },
  axles: [-0.47, 0.47],
  R: 0.116,
  seams: [-0.33, -0.112, 0.3],
  handles: [null, -0.165, -0.06],
  mirror: 0.29,
  roundLamps: true,
  noGrille: true,
  chrome: true,
  bodyPost: true,
  signX: 0.105,
  signH: 0.03,
  noAerial: true,
  wheel: 'cap',
  extra(b, look, night, c) {
    // upright chrome grille with dark slats, chrome bumpers with overriders
    b.add(G.box(0.016, 0.1, 0.16), CHROME, { at: [c.xf, 0.212, 0], mat: 'chrome' });
    for (let i = -3; i <= 3; i++) faceRect(b, 'xp', [c.xf + 0.009, 0.212, i * 0.02], -0.006, 0.006, -0.04, 0.04, '#1b1e22');
    for (const x of [c.xf - 0.004, c.xr + 0.004]) {
      b.add(G.box(0.02, 0.024, 0.52), CHROME, { at: [x, 0.125, 0], mat: 'chrome' });
      for (const s of [1, -1]) b.add(G.box(0.022, 0.05, 0.02), CHROME, { at: [x, 0.132, s * 0.13], mat: 'chrome' });
    }
    // the licence plate on the boot and the fold-down luggage hint beside the driver
    faceRect(b, 'xn', [c.xr - 0.002, 0.262, -0.14], -0.03, 0.03, -0.02, 0.02, '#f4f4f0');
  },
};

// The vocho: a rounded classic bug with separate wings, running boards and chrome.
CAR_STYLES.beetle = {
  rows: [
    ...tip(-0.65, -1, 0.25, 0.1, 0.228, { top: 'boot', r: 0.1, pin: 0.1, drop: 0.075, lift: 0.03 }),
    [-0.51, 0.257, 0.09, 0.272, 0, 'body', 'boot'],
    [-0.41, 0.26, 0.085, 0.316, 0, 'body', 'glass'],
    [-0.235, 0.26, 0.085, 0.33, 0.442, 'body', 'roof'],
    [-0.15, 0.26, 0.085, 0.33, 0.472, 'glass', 'roof'],
    [-0.03, 0.26, 0.085, 0.33, 0.486, 'glass', 'roof'],
    [0.095, 0.26, 0.085, 0.328, 0.468, 'glass', 'glass'],
    [0.235, 0.258, 0.085, 0.322, 0, 'body', 'hood'],
    [0.4, 0.25, 0.09, 0.295, 0, 'body', 'hood'],
    ...tip(0.65, 1, 0.24, 0.095, 0.262, { top: 'hood', r: 0.13, pin: 0.11, drop: 0.085, lift: 0.04 }),
  ],
  ring: { ti: 0.062, rr: 1.25, crown: 0.03 },
  axles: [-0.41, 0.41],
  R: 0.104,
  wheelOut: 0.05,
  wheel: 'classic',
  seams: [-0.235, 0.2],
  handles: [-0.185, null],
  mirror: 0.2,
  chrome: true,
  bodyPost: true,
  noArch: true,
  noLamps: true,
  noGrille: true,
  noPlates: true,
  noValance: true,
  noMoulding: true,
  noBonnetLines: true,
  fuel: false,
  ownKit: true,
  aerialX: 0.3,
  aerialZ: -0.19,
  seatX: -0.02,
  extra(b, look, night, c) {
    const body = look.body;
    const lamp = night ? 'glow' : 'lens';
    const st = c.st;
    for (const s of [1, -1]) {
      // wings over the wheels, running boards between them
      for (const x of [-0.41, 0.41]) b.add(G.torus(0.142, 0.047, 5, 9, Math.PI), darken(body, 0.05), { at: [x, 0.1, s * 0.25], scale: [1.12, 1, 1.55], mat: 'paint', to: lighten(body, 0.12) });
      b.add(G.box(0.5, 0.018, 0.05), TRIM, { at: [0, 0.092, s * 0.275], mat: 'plastic' });
      b.add(G.box(0.5, 0.007, 0.008), CHROME, { at: [0, 0.103, s * 0.3], mat: 'chrome' });
      // chrome-ringed lamps on the wings, small tail lamps on chrome stalks
      b.add(ball(8, 4), CHROME, { at: [0.535, 0.222, s * 0.225], scale: [0.04, 0.052, 0.052], mat: 'chrome' });
      b.add(ball(7, 4), HEAD, { at: [0.55, 0.222, s * 0.225], scale: [0.036, 0.042, 0.042], mat: lamp });
      b.add(ball(5, 3), AMBER, { at: [0.47, 0.262, s * 0.235], scale: [0.022, 0.012, 0.016], mat: 'lens' });
      b.add(ball(), CHROME, { at: [-0.565, 0.2, s * 0.215], scale: [0.034, 0.042, 0.034], mat: 'chrome' });
      b.add(ball(), TAIL, { at: [-0.578, 0.2, s * 0.215], scale: [0.03, 0.034, 0.028], mat: lamp });
      // bright strip along the waist
      sideLine(b, st, s, [-0.42, 0.262], [0.44, 0.266], 0.008, CHROME, 'chrome');
    }
    // chrome bumpers with overriders, plates
    for (const [x, y] of [[0.642, 0.125], [-0.642, 0.125]]) {
      b.add(G.box(0.02, 0.024, 0.5), CHROME, { at: [x, y, 0], mat: 'chrome' });
      for (const s of [1, -1]) {
        b.add(G.box(0.022, 0.05, 0.018), CHROME, { at: [x, y + 0.008, s * 0.1], mat: 'chrome' });
        b.add(ball(5, 3), CHROME, { at: [x - Math.sign(x) * 0.012, y, s * 0.25], scale: [0.022, 0.012, 0.014], mat: 'chrome' });
      }
    }
    b.add(G.box(0.008, 0.026, 0.09), '#f4f4f0', { at: [-0.65, 0.176, 0], mat: 'plastic' });
    b.add(G.box(0.008, 0.026, 0.09), '#f4f4f0', { at: [0.652, 0.126, 0], mat: 'plastic' });
    // bonnet strip and handle, engine-lid louvres, lid handle
    topLine(b, st, [0.26, 0], [0.6, 0], 0.01, CHROME, 'chrome');
    b.add(G.box(0.02, 0.012, 0.05), CHROME, { at: [0.618, topAt(st, 0.618, 0) + 0.002, 0], mat: 'chrome' });
    for (const x of [-0.45, -0.475, -0.5]) topLine(b, st, [x, -0.075], [x, 0.075], 0.009, darken(body, 0.5), 'paint');
    b.add(G.box(0.014, 0.01, 0.05), CHROME, { at: [-0.6, topAt(st, -0.6, 0) + 0.002, 0], mat: 'chrome' });
    // roof rack with luggage on some
    if (look.kit === 2) {
      const y = c.top + 0.012;
      for (const s of [1, -1]) b.add(G.box(0.3, 0.008, 0.01), CHROME, { at: [-0.05, y + 0.012, s * 0.13], mat: 'chrome' });
      for (const x of [-0.19, -0.05, 0.09]) b.add(G.box(0.01, 0.014, 0.27), CHROME, { at: [x, y + 0.004, 0], mat: 'chrome' });
      b.add(G.box(0.17, 0.05, 0.13), '#8a5a3c', { at: [-0.08, y + 0.04, -0.03], mat: 'matte', to: '#a8744f' });
      b.add(G.box(0.1, 0.035, 0.09), '#3f6f9a', { at: [0.06, y + 0.032, 0.06], mat: 'matte' });
    }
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
  const slide = o.slide === false ? null : door0 - 0.46;
  return {
    rows,
    ring: { ti: 0.03, rr: 0.8 },
    axles: [-h + 0.4, h - 0.36],
    R: 0.12,
    wheel: 'cap',
    seams: slide === null ? [door0 - 0.02, h - 0.21] : [slide, door0 - 0.02, h - 0.21],
    handles: slide === null ? [null, null] : [null, door0 - 0.075, null],
    mirror: h - 0.24,
    rearCab: windows ? 'glass' : 'body',
    tailDrop: 0.05,
    headDrop: 0.03,
    noMirrors: true,
    noMoulding: true,
    noAerial: true,
    noBonnetLines: true,
    fuel: false,
    seatX: door0 + 0.16,
    bodyPost: !windows,
    slide,
    door0,
    h,
  };
}

function buildVan(look, night) {
  const S = vanStyle(look.h, look.windows, look);
  const h = look.h;
  const INK = '#15171a';
  return buildCar(
    {
      ...look,
      spec: S,
      extra(b, lk, n, c) {
        const st = c.st;
        const body = look.body;
        const roof = look.roof || body;
        const seamC = darken(body, 0.55);
        const yh = 0.375;
        for (const s of [1, -1]) {
          for (const [y, hh, color] of look.stripes || []) sidePanel(b, -0.04, y, s * (c.hw + 0.002), h * 2 - 0.24, hh, color, 'paint');
          // front door handle, sliding-door handle and track, big mirrors on arms
          b.add(G.box(0.042, 0.011, 0.01), INK, { at: [S.door0 + 0.04, yh - 0.05, s * (c.hw + 0.004)], mat: 'plastic' });
          if (S.slide !== null) sidePanel(b, (S.slide - h + 0.14) / 2, yh - 0.026, s * (c.hw + 0.002), S.slide + h - 0.14, 0.01, seamC, 'plastic');
          b.add(G.box(0.02, 0.014, 0.05), INK, { at: [S.mirror, yh + 0.05, s * (c.hw - 0.016)], mat: 'plastic' });
          b.add(G.box(0.028, 0.085, 0.034), INK, { at: [S.mirror - 0.004, yh + 0.058, s * (c.hw + 0.012)], mat: 'plastic' });
          faceRect(b, 'xn', [S.mirror - 0.0185, yh + 0.058, s * (c.hw + 0.012)], -0.013, 0.013, -0.036, 0.036, '#a9bccd', 'glass');
          // rear door hinges and upper tail lamps
          for (const y of [0.24, 0.52]) b.add(G.box(0.024, 0.03, 0.012), INK, { at: [-h + 0.03, y, s * (c.hw - 0.008)], mat: 'plastic' });
          b.add(G.box(0.012, 0.022, 0.05), TAIL, { at: [-h - 0.001, c.top - 0.06, s * 0.2], mat: c.lamp });
        }
        // black bumpers, rear doors with handles, step
        b.add(G.box(0.03, 0.05, 0.6), INK, { at: [-h + 0.011, 0.135, 0], mat: 'plastic' });
        faceRect(b, 'xn', [-h - 0.0025, 0.4, 0], -0.004, 0.004, -0.22, 0.25, seamC);
        b.add(G.box(0.012, 0.05, 0.012), INK, { at: [-h - 0.002, 0.37, -0.025], mat: 'plastic' });
        if (look.windows) {
          // passengers along the side windows
          const who = look.who || 0;
          c.sides.slice(0, -1).forEach((run, ri) => {
            const n2 = Math.max(1, Math.round((run[1] - run[0]) / 0.2));
            for (let i = 0; i < n2; i++) {
              const x = lerp(run[0], run[1], (i + 0.6) / n2);
              for (const s of [1, -1]) {
                if ((who + ri * 3 + i * 5 + (s > 0 ? 0 : 2)) % 3 === 0) continue;
                sideFigure(b, st, s, x, yh + 0.075, c.top - 0.05, riderColours(who + ri * 4 + i * 3 + (s > 0 ? 1 : 6)));
              }
            }
          });
        }
        // roof: ribs, vents or a rack with a ladder
        const ribC = darken(roof, 0.13);
        if (!look.plainRoof) for (let x = -h + 0.2; x < S.door0 + 0.1; x += 0.24) topLine(b, st, [x, -0.2], [x, 0.2], 0.012, ribC, 'paint');
        if (look.plainRoof) {
          // the owner of the roof draws its own
        } else if (look.rack) {
          for (const s of [1, -1]) b.add(G.box(h * 1.1, 0.012, 0.014), INK, { at: [-0.2, c.top + 0.016, s * 0.17], mat: 'plastic' });
          for (const x of [-0.6, -0.2, 0.2]) b.add(G.box(0.014, 0.012, 0.35), INK, { at: [x * h, c.top + 0.024, 0], mat: 'plastic' });
          for (const z of [-0.11, -0.03]) b.add(G.box(h * 0.95, 0.012, 0.012), SILVER, { at: [-0.2, c.top + 0.036, z], mat: 'metal' });
          for (let i = 0; i < 6; i++) b.add(G.box(0.012, 0.01, 0.08), SILVER, { at: [-0.2 + (i - 2.5) * h * 0.17, c.top + 0.036, -0.07], mat: 'metal' });
        } else {
          b.add(G.box(0.2, 0.016, 0.2), darken(roof, 0.14), { at: [-h * 0.42, c.top + 0.01, 0], mat: 'plastic' });
          b.add(G.box(0.14, 0.006, 0.14), darken(roof, 0.3), { at: [-h * 0.42, c.top + 0.02, 0], mat: 'plastic' });
          b.add(G.cyl(0.045, 0.05, 0.022, 8), darken(roof, 0.2), { at: [h * 0.05, c.top + 0.016, 0], mat: 'plastic' });
        }
        // a firm's mark on panel vans
        if (!look.windows && look.livery) {
          const [c1, c2] = look.livery;
          for (const s of [1, -1]) {
            const x0 = -h + 0.3;
            sidePoly(b, st, s, ngon(x0, 0.52, 0.075, 0.075, 8), c1, 'paint');
            sidePoly(b, st, s, ngon(x0, 0.52, 0.04, 0.04, 8), '#f6f4ee', 'paint', LIFT + 0.001);
            sidePoly(b, st, s, [[x0 + 0.12, 0.535], [x0 + 0.46, 0.535], [x0 + 0.46, 0.575], [x0 + 0.12, 0.575]], c2, 'paint');
            sidePoly(b, st, s, [[x0 + 0.12, 0.47], [x0 + 0.36, 0.47], [x0 + 0.36, 0.5], [x0 + 0.12, 0.5]], c1, 'paint');
          }
        }
        if (look.more) look.more(b, n, c, S);
      },
    },
    night,
  );
}
// ---------- buses, trucks: slab-sided bodies ----------

// Head and shoulders on a flat face (see FACES); `at` is the centre of the head.
function faceFigure(b, face, at, r, c, lit) {
  const N = FACES[face][2];
  const up = (k) => [at[0] + N[0] * k, at[1] + N[1] * k, at[2] + N[2] * k];
  const shirt = lit ? '#5a4436' : thru(c.shirt, 0.36);
  const skin = lit ? '#3d2f28' : thru(c.skin, 0.24);
  const hair = lit ? '#2a2220' : thru(c.hair, 0.3);
  facePoly(b, face, at, [[-r * 2, -r * 2.7], [r * 2, -r * 2.7], [r * 1.35, -r * 0.8], [-r * 1.35, -r * 0.8]], shirt, 'behind');
  facePoly(b, face, up(0.001), ngon(0, 0, r * 0.95, r, 6, Math.PI / 6), skin, 'behind');
  facePoly(b, face, up(0.002), [[-r, r * 0.3], [r, r * 0.3], [r * 0.75, r * 1.08], [-r * 0.75, r * 1.08]], hair, 'behind');
}

// A slab-sided body with horizontal colour bands and rounded ends.
// o: { x0, x1, hw, yb, yt, r, crown, ys: [band boundary heights], names: [band
// names, one more than ys], front / rear: { r, pin, drop, lift, ys } or null
// for a flat end, cuts: [x, ...], tag(name, xm, side, zone) -> palette key }
// Returns its stations, for draping detail on it afterwards.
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
  return st;
}

const inRange = (x, ranges) => ranges.some(([p, q]) => x > p && x < q);
const INK = '#15171a';
const ROUTES = ['12', '5', '73', '38', '24', '9', '47', '60', '152', '7'];
const routeOf = (th) => ROUTES[Math.round(luma(th.body) * 97 + luma(th.stripe) * 31) % ROUTES.length];

// One bus body section.
// o: { x0, x1, front, rear, doors: [[x0, x1], ...], axles, seed, engine }
function busSection(b, th, night, o) {
  const dbl = !!th.double;
  const hw = 0.325;
  const yt = dbl ? 1.07 : 0.87;
  const ys = dbl ? [0.27, 0.37, 0.58, 0.71, 0.94] : [0.3, 0.37, 0.45, 0.735];
  const names = dbl ? ['stripe', 'belt', 'win', 'mid', 'win2', 'head'] : ['skirt', 'stripe', 'belt', 'win', 'head'];
  const fys = dbl ? [0.25, 0.32, 0.58, 0.73, 0.94] : [0.27, 0.31, 0.345, 0.735];
  const doorSide = dbl ? -1 : 1;
  const body = th.body;
  const seed = o.seed || 0;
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
    dest: ['#121417', 'plastic'],
    edge: paint(body),
    roof: paint(th.roof, 0.06),
  };
  const doors = o.doors || [];
  const st = slabBody(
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
        if (zone === 'frontcap' && (dbl ? name === 'mid' : name === 'head' || name === 'edge')) return 'dest';
        return name;
      },
    },
    pal,
  );
  const wins = dbl ? [[0.37, 0.58], [0.71, 0.94]] : [[0.45, 0.735]];
  const x0 = o.x0 + (o.rear ? 0.1 : 0.03);
  const x1 = o.x1 - (o.front ? 0.14 : 0.03);
  const n = Math.max(1, Math.round((x1 - x0) / 0.4));
  const frame = darken(body, 0.05);
  const nearDoor = (x, pad) => doors.some(([p, q]) => x > p - pad && x < q + pad);
  for (const s of [1, -1]) {
    const z = s * (hw + 0.006);
    const zd = s * (hw + 0.0025);
    wins.forEach(([y0, y1], ri) => {
      const doored = s === doorSide && ri === 0;
      // pillars
      for (let i = 0; i <= n; i++) {
        const x = lerp(x0, x1, i / n);
        if (doored && nearDoor(x, 0.06)) continue;
        sidePanel(b, x, (y0 + y1) / 2, z, 0.028, y1 - y0, frame, 'paint');
      }
      // people in the bays, hopper vents above them
      for (let i = 0; i < n; i++) {
        const xa = lerp(x0, x1, i / n);
        const xc = lerp(x0, x1, (i + 1) / n);
        const x = (xa + xc) / 2;
        if (doored && nearDoor(x, 0.12)) continue;
        sidePanel(b, x, y1 - (y1 - y0) * 0.27, zd, xc - xa, 0.009, frame, 'paint');
        if (o.front && i === n - 1 && ri === 0) continue; // the driver's cab
        if ((i * 7 + ri * 5 + (s > 0 ? 3 : 0) + seed) % 5 > 2) continue;
        sideFigure(b, st, s, x - 0.015, y0 + (dbl ? 0.004 : 0.035), y1, riderColours(i * 3 + ri * 7 + (s > 0 ? 2 : 5) + seed), night);
      }
    });
    if (s === doorSide) {
      for (const [p, q] of doors) {
        const top = dbl ? 0.58 : 0.735;
        for (const x of [p, (p + q) / 2, q]) sidePanel(b, x, (0.14 + top) / 2, z, x === (p + q) / 2 ? 0.012 : 0.022, top - 0.14, x === (p + q) / 2 ? TRIM : frame, 'paint');
        // sill of the glass, kick plate, yellow grab rails
        sidePanel(b, (p + q) / 2, dbl ? 0.275 : 0.305, z, q - p, 0.014, frame, 'paint');
        sidePanel(b, (p + q) / 2, 0.155, zd, q - p - 0.02, 0.03, '#2a2d33', 'plastic');
        for (const k of [0.25, 0.75]) sidePanel(b, lerp(p, q, k), (dbl ? 0.4 : 0.46), s * (hw + 0.004), 0.008, 0.16, '#f2c230', 'behind');
      }
    }
    // skirt: panel seams, amber markers, mud flaps
    for (let x = o.x0 + 0.3; x < o.x1 - 0.25; x += 0.52) {
      if (s === doorSide && nearDoor(x, 0.03)) continue;
      if (o.axles.some((a) => Math.abs(a - x) < 0.2)) continue;
      sidePanel(b, x, 0.215, zd, 0.006, 0.14, darken(body, 0.45));
      sidePanel(b, x + 0.12, 0.158, zd, 0.04, 0.014, AMBER, 'lens');
    }
    for (const a of o.axles) b.add(G.box(0.012, 0.085, 0.07), '#1b1d21', { at: [a - 0.2, 0.105, s * (hw - 0.05)], mat: 'plastic' });
    // engine louvres at the back, fuel flap further forward (away from the doors)
    if (o.engine && s !== doorSide) {
      const ex = o.x0 + 0.3;
      sidePanel(b, ex, 0.225, zd, 0.3, 0.12, '#22252a', 'plastic');
      for (const y of [0.19, 0.225, 0.26]) sidePanel(b, ex, y, s * (hw + 0.004), 0.27, 0.01, '#3a3f47', 'plastic');
    }
    if (o.front && s !== doorSide) sidePanel(b, o.x1 - 1.0, 0.24, zd, 0.07, 0.06, darken(body, 0.18), 'paint');
  }
  // the driver, seen through the cab window and the windscreen
  if (o.front) {
    const ds = -doorSide;
    const who = riderColours(seed + 9);
    sideFigure(b, st, ds, o.x1 - 0.3, wins[0][0] + (dbl ? 0.004 : 0.035), wins[0][1], who, night);
    const hy = dbl ? 0.475 : 0.55;
    faceFigure(b, 'xp', [o.x1 + 0.003, hy, ds * 0.15], 0.04, who, false);
    facePoly(b, 'xp', [o.x1 + 0.006, hy - 0.125, ds * 0.15], ngon(0, 0, 0.065, 0.024, 8), INK, 'plastic');
  }
  // roof seams
  const ribC = darken(th.roof, 0.1);
  for (let x = o.x0 + 0.25; x < o.x1 - 0.2; x += 0.5) topLine(b, st, [x, -(hw - 0.07)], [x, hw - 0.07], 0.012, ribC, 'paint');
  // wheels
  for (const x of o.axles) {
    for (const s of [1, -1]) {
      wheel(b, x, s * (hw + 0.01), s, 0.15, 0.1, { style: 'bus', rim: '#7d848d', cap: '#c9ced6', seg: 12 });
      arch(b, x, 0.15, s * (hw + 0.003), s, 0.176, 0.14);
    }
  }
  return { hw, yt, dbl, doorSide, st, wins };
}

function busFittings(b, th, night, xf, xr, c) {
  const lamp = night ? 'glow' : 'lens';
  const sign = night ? 'lit' : 'lens';
  const hw = c.hw;
  const route = routeOf(th);
  for (const s of [1, -1]) {
    // lamp panels: twin head lamps and an indicator, stacked tail cluster
    b.add(G.box(0.012, 0.075, 0.175), INK, { at: [xf - 0.002, 0.2, s * 0.185], mat: 'plastic' });
    b.add(G.box(0.02, 0.045, 0.048), HEAD, { at: [xf, 0.203, s * 0.226], mat: lamp });
    b.add(G.box(0.02, 0.045, 0.048), HEAD, { at: [xf, 0.203, s * 0.172], mat: lamp });
    b.add(G.box(0.02, 0.03, 0.03), AMBER, { at: [xf, 0.2, s * 0.124], mat: 'lens' });
    b.add(G.box(0.012, 0.19, 0.07), INK, { at: [xr + 0.002, 0.275, s * (hw - 0.1)], mat: 'plastic' });
    b.add(G.box(0.02, 0.06, 0.052), TAIL, { at: [xr, 0.3, s * (hw - 0.1)], mat: lamp });
    b.add(G.box(0.02, 0.035, 0.052), AMBER, { at: [xr, 0.245, s * (hw - 0.1)], mat: 'lens' });
    b.add(G.box(0.02, 0.026, 0.052), '#f1ede4', { at: [xr, 0.207, s * (hw - 0.1)], mat: 'lens' });
    b.add(G.box(0.02, 0.03, 0.07), TAIL, { at: [xr + 0.012, c.yt - 0.15, s * (hw - 0.1)], mat: lamp });
    // mirrors on arms
    b.add(G.box(0.03, 0.018, 0.06), INK, { at: [xf - 0.06, c.dbl ? 0.6 : 0.69, s * (hw + 0.02)], mat: 'plastic' });
    b.add(G.box(0.022, 0.1, 0.035), INK, { at: [xf - 0.05, c.dbl ? 0.55 : 0.64, s * (hw + 0.055)], mat: 'plastic' });
    faceRect(b, 'xn', [xf - 0.0615, c.dbl ? 0.55 : 0.64, s * (hw + 0.055)], -0.013, 0.013, -0.04, 0.04, '#a9bccd', 'glass');
    // wipers
    const wy = c.dbl ? 0.345 : 0.37;
    facePoly(b, 'xp', [xf + 0.004, wy, s * 0.03], [[0, 0], [0.012, 0], [-s * 0.13 + 0.012, 0.15], [-s * 0.13, 0.15]], INK, 'plastic');
  }
  // bumpers, grille slot with a badge, plates
  b.add(G.box(0.03, 0.05, 0.6), INK, { at: [xf - 0.012, 0.137, 0], mat: 'plastic' });
  b.add(G.box(0.03, 0.05, 0.6), INK, { at: [xr + 0.012, 0.137, 0], mat: 'plastic' });
  faceRect(b, 'xp', [xf + 0.003, 0.2, 0], -0.08, 0.08, -0.022, 0.022, '#22252a', 'plastic');
  b.add(G.box(0.012, 0.018, 0.04), CHROME, { at: [xf + 0.002, 0.262, 0], mat: 'chrome' });
  b.add(G.box(0.008, 0.03, 0.11), '#f4f4f0', { at: [xf + 0.003, 0.14, 0], mat: 'plastic' });
  b.add(G.box(0.008, 0.03, 0.11), c.dbl ? '#f2c230' : '#f4f4f0', { at: [xr - 0.003, 0.14, 0], mat: 'plastic' });
  // destination blind: route number and the name of the place
  const dy = c.dbl ? 0.655 : 0.787;
  const px = c.dbl ? 0.013 : 0.0105;
  const nw = (route.length * 4 - 1) * px;
  text(b, route, 'xp', [xf + 0.003, dy, 0.25 - nw / 2], px, AMBER, sign);
  let u = -0.25 + nw + 0.035;
  for (const w of [0.11, 0.07, 0.1]) {
    if (u + w > 0.25) break;
    faceRect(b, 'xp', [xf + 0.003, dy, 0], u, u + w, -px * 1.4, px * 1.4, AMBER, sign);
    u += w + 0.022;
  }
  // rear: engine cover with louvres, route number in the window
  faceRect(b, 'xn', [xr - 0.003, 0.3, 0], -0.19, 0.19, -0.075, 0.06, '#22252a', 'plastic');
  for (const y of [0.25, 0.285, 0.32]) faceRect(b, 'xn', [xr - 0.005, y, 0], -0.17, 0.17, -0.006, 0.006, '#3a3f47', 'plastic');
  const ry = c.dbl ? 0.89 : 0.685;
  faceRect(b, 'xn', [xr - 0.003, ry, -0.17], -0.07, 0.07, -0.038, 0.038, '#121417', 'plastic');
  text(b, route, 'xn', [xr - 0.005, ry, -0.17], 0.0105, AMBER, sign);
  // side blind over the first window behind the front door
  const bx = xf - (c.dbl ? 0.62 : 0.68);
  const by = c.dbl ? 0.645 : 0.776;
  const face = c.doorSide > 0 ? 'zp' : 'zn';
  const fz = c.doorSide * (hw + 0.0025);
  faceRect(b, face, [bx, by, fz], -0.17, 0.17, -0.034, 0.034, '#121417', 'plastic');
  const sw = (route.length * 4 - 1) * 0.0085;
  text(b, route, face, [bx + c.doorSide * (-0.155 + sw / 2), by, c.doorSide * (hw + 0.0045)], 0.0085, AMBER, sign);
  faceRect(b, face, [bx, by, c.doorSide * (hw + 0.0045)], -0.02, 0.14, -0.012, 0.012, AMBER, sign);
}

function roofUnits(b, th, y, list) {
  const c = darken(th.roof, 0.16);
  for (const [x, w, d, h] of list) {
    b.add(G.box(w, h, d), c, { at: [x, y + h / 2, 0], mat: 'plastic', to: lighten(c, 0.25) });
    if (h > 0.04) {
      // air-conditioning pod: two fans under grilles
      for (const k of [-0.22, 0.22]) {
        facePoly(b, 'yp', [x + w * k, y + h + 0.002, 0], ngon(0, 0, d * 0.34, d * 0.34, 8), darken(c, 0.45), 'plastic');
        facePoly(b, 'yp', [x + w * k, y + h + 0.004, 0], ngon(0, 0, d * 0.1, d * 0.1, 6), lighten(c, 0.2), 'plastic');
      }
    } else {
      // escape hatch
      b.add(G.box(w * 0.7, 0.008, d * 0.7), darken(c, 0.3), { at: [x, y + h + 0.002, 0], mat: 'plastic' });
      b.add(G.box(0.02, 0.012, d * 0.3), darken(c, 0.5), { at: [x - w * 0.3, y + h + 0.008, 0], mat: 'plastic' });
    }
  }
}

// London's own touches: the stair windows climbing between the decks and a
// long advertisement panel on each side.
function deckerExtras(b, th, night, c, x0, x1) {
  const glass = night ? ['#ffd993', 'lit'] : [GLASS_TOP, 'glass'];
  const hw = c.hw;
  for (const s of [1, -1]) {
    const face = s > 0 ? 'zp' : 'zn';
    const k = s > 0 ? 1 : -1; // u runs towards +x on the +z side and towards -x on the other
    const zc = s * (hw + 0.0025);
    // stairs: behind the driver on the offside, at the tail on the door side
    const sx = s === c.doorSide ? x0 + 0.5 : x1 - 0.52;
    const dir = s === c.doorSide ? -1 : 1; // which way the stairs climb (towards -x at the tail)
    const P = (dx, y) => [dx * k, y];
    facePoly(b, face, [sx, 0, zc], [P(-0.05 * dir, 0.58), P(0.11 * dir, 0.58), P(-0.13 * dir, 0.71), P(-0.29 * dir, 0.71)], glass[0], glass[1]);
    facePoly(b, face, [sx, 0, s * (hw + 0.004)], [P(0.11 * dir, 0.58), P(0.135 * dir, 0.58), P(-0.105 * dir, 0.71), P(-0.13 * dir, 0.71)], darken(th.body, 0.08), 'paint');
    facePoly(b, face, [sx, 0, s * (hw + 0.004)], [P(-0.075 * dir, 0.58), P(-0.05 * dir, 0.58), P(-0.29 * dir, 0.71), P(-0.315 * dir, 0.71)], darken(th.body, 0.08), 'paint');
    // advertisement panel between the decks
    const a0 = s === c.doorSide ? x0 + 0.86 : x0 + 0.35;
    const a1 = s === c.doorSide ? x1 - 0.95 : x1 - 1.0;
    const am = (a0 + a1) / 2;
    faceRect(b, face, [am, 0.645, zc], -(a1 - a0) / 2, (a1 - a0) / 2, -0.05, 0.05, '#f3ecd8', 'paint');
    faceRect(b, face, [am - k * (a1 - a0) * 0.3, 0.645, s * (hw + 0.004)], -(a1 - a0) * 0.16, (a1 - a0) * 0.16, -0.04, 0.04, s > 0 ? '#2f6fb7' : '#3fa66a', 'paint');
    faceRect(b, face, [am + k * (a1 - a0) * 0.12, 0.662, s * (hw + 0.004)], -(a1 - a0) * 0.2, (a1 - a0) * 0.2, -0.012, 0.012, '#2a2d33', 'paint');
    faceRect(b, face, [am + k * (a1 - a0) * 0.06, 0.628, s * (hw + 0.004)], -(a1 - a0) * 0.14, (a1 - a0) * 0.14, -0.009, 0.009, '#8a8f96', 'paint');
  }
}

function buildBus(look, night) {
  const th = look.theme;
  const b = new Bake();
  const dbl = !!th.double;
  // the double-decker's doors are on the other side, so its front door is still at the front
  const c = busSection(b, th, night, { x0: -1.5, x1: 1.5, front: true, rear: true, engine: true, doors: [[1.08, 1.33], [-0.2, 0.15]], axles: [-0.95, 0.82], seed: look.seed || 0 });
  busFittings(b, th, night, 1.5, -1.5, c);
  if (dbl) {
    roofUnits(b, th, c.yt + 0.006, [[-0.9, 0.3, 0.3, 0.025], [0.3, 0.3, 0.3, 0.025]]);
    deckerExtras(b, th, night, c, -1.5, 1.5);
    // upper-deck front passengers enjoying the view
    for (const [z, i] of [[0.14, 1], [-0.12, 4]]) faceFigure(b, 'xp', [1.503, 0.83, z], 0.04, riderColours(i), false);
  } else {
    roofUnits(b, th, c.yt + 0.004, [[-0.6, 0.75, 0.42, 0.06], [0.45, 0.26, 0.26, 0.022], [1.0, 0.26, 0.26, 0.022]]);
  }
  if (!dbl) limb(b, [1.2, c.yt + 0.01, 0.2], [1.17, c.yt + 0.075, 0.2], 0.005, 0.003, INK, 'plastic', 3);
  return { geo: finish(b), decal: groundDecal(3, 0.66, night, { dark: 0.55 }) };
}

function buildArtic(look, night) {
  const th = look.theme;
  const b = new Bake();
  const c = busSection(b, th, night, { x0: 0.12, x1: 2.2, front: true, rear: false, doors: [[1.8, 2.04], [0.82, 1.12]], axles: [1.52, 0.42], seed: 2 });
  busSection(b, th, night, { x0: -2.2, x1: -0.28, front: false, rear: true, engine: true, doors: [[-1.2, -0.9]], axles: [-1.62], seed: 5 });
  // bellows between two hoops
  const st = [];
  for (let i = 0; i <= 8; i++) {
    const k = i % 2 ? 0.022 : 0;
    const hw = 0.298 + k;
    st.push({ x: -0.28 + i * 0.05, r: [[0, 0.16], [hw - 0.03, 0.16], [hw, 0.19], [hw, 0.8 + k], [hw - 0.03, 0.83 + k], [0, 0.835 + k]] });
  }
  addLoft(b, st, (i) => (i % 2 ? 'a' : 'b'), { a: ['#25282d', 'cloth'], b: ['#40444b', 'cloth'], body: ['#25282d', 'cloth'] });
  for (const x of [-0.285, 0.115]) {
    const hoop = [[0, 0.13], [0.3, 0.13], [0.332, 0.16], [0.332, 0.835], [0.3, 0.868], [0, 0.874]];
    addLoft(b, [{ x: x - 0.012, r: hoop }, { x: x + 0.012, r: hoop }], () => 'body', { body: ['#8d949c', 'metal'] });
  }
  busFittings(b, th, night, 2.2, -2.2, c);
  roofUnits(b, th, c.yt + 0.004, [[1.1, 0.7, 0.42, 0.06], [-1.25, 0.7, 0.42, 0.06], [1.75, 0.24, 0.26, 0.022], [-0.7, 0.24, 0.26, 0.022]]);
  limb(b, [1.95, c.yt + 0.01, 0.2], [1.92, c.yt + 0.075, 0.2], 0.005, 0.003, INK, 'plastic', 3);
  return { geo: finish(b), decal: groundDecal(4.4, 0.66, night, { dark: 0.55 }) };
}

const TRUCK_CABS = ['#d9534f', '#2f7fc1', '#f4f4f4', '#3fae5a', '#e8b53a', '#2f3640'];
const TRUCK_BOXES = ['#eef0f2', '#d9dde1', '#c9b28a', '#e8e2d2'];
// what the lorry carries: box body, box body with another livery, flatbed load, tanker
const TRUCK_LOADS = ['box', 'box', 'flat', 'tank'];

function buildTruck(look, night) {
  const b = new Bake();
  const cab = look.cab;
  const box = look.box;
  const load = look.load || 'box';
  const lamp = night ? 'glow' : 'lens';
  const paint = (c, k = 0.1) => [darken(c, 0.05), 'paint', lighten(c, k)];
  const who = riderColours(look.who || 0);
  // cab-over cab
  const hw = 0.31;
  const cst = slabBody(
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
  // grille with bright bars, bumper with lamps, visor with marker lamps, horns
  b.add(G.box(0.012, 0.15, 0.4), INK, { at: [1.35, 0.335, 0], mat: 'plastic' });
  for (const y of [0.29, 0.335, 0.38]) b.add(G.box(0.014, 0.012, 0.36), CHROME, { at: [1.352, y, 0], mat: 'chrome' });
  b.add(G.box(0.016, 0.03, 0.07), CHROME, { at: [1.354, 0.335, 0], mat: 'chrome' });
  b.add(G.box(0.04, 0.07, 0.62), mix(cab, '#20242a', 0.75), { at: [1.33, 0.195, 0], mat: 'plastic' });
  b.add(G.box(0.008, 0.03, 0.11), '#f4f4f0', { at: [1.352, 0.19, 0], mat: 'plastic' });
  b.add(G.box(0.06, 0.016, 0.58), INK, { at: [1.326, 0.742, 0], rot: [0, 0, -0.25], mat: 'plastic' });
  for (const z of [-0.2, -0.1, 0, 0.1, 0.2]) b.add(G.box(0.014, 0.014, 0.03), AMBER, { at: [1.3, 0.812, z], mat: night ? 'glow' : 'lens' });
  for (const z of [0.07, -0.07]) limb(b, [1.02, 0.83, z], [1.2, 0.83, z], 0.012, 0.022, CHROME, 'chrome', 5);
  for (const s of [1, -1]) {
    b.add(G.box(0.014, 0.05, 0.1), INK, { at: [1.352, 0.2, s * 0.215], mat: 'plastic' });
    b.add(G.box(0.02, 0.036, 0.05), HEAD, { at: [1.354, 0.2, s * 0.235], mat: lamp });
    b.add(G.box(0.02, 0.036, 0.036), AMBER, { at: [1.354, 0.2, s * 0.185], mat: 'lens' });
    // mirrors on arms, door seams, handle, step, wiper
    b.add(G.box(0.02, 0.014, 0.07), INK, { at: [1.27, 0.68, s * (hw + 0.02)], mat: 'plastic' });
    b.add(G.box(0.024, 0.13, 0.036), INK, { at: [1.27, 0.61, s * (hw + 0.05)], mat: 'plastic' });
    faceRect(b, 'xn', [1.2575, 0.61, s * (hw + 0.05)], -0.014, 0.014, -0.055, 0.055, '#a9bccd', 'glass');
    sidePanel(b, 0.82, 0.38, s * (hw + 0.002), 0.006, 0.36, darken(cab, 0.5));
    sidePanel(b, 1.2, 0.38, s * (hw + 0.002), 0.006, 0.36, darken(cab, 0.5));
    b.add(G.box(0.05, 0.012, 0.012), INK, { at: [0.88, 0.46, s * (hw + 0.005)], mat: 'plastic' });
    b.add(G.box(0.16, 0.02, 0.03), '#2a2d33', { at: [1.0, 0.31, s * (hw + 0.006)], mat: 'plastic' });
    facePoly(b, 'xp', [1.354, 0.45, s * 0.03], [[0, 0], [0.012, 0], [-s * 0.12 + 0.012, 0.13], [-s * 0.12, 0.13]], INK, 'plastic');
    // twin exhaust stacks behind the cab
    limb(b, [0.665, 0.3, s * 0.2], [0.665, 0.9, s * 0.2], 0.022, 0.022, '#aab1ba', 'metal', 6);
    b.add(G.box(0.05, 0.2, 0.05), '#2a2d33', { at: [0.665, 0.5, s * 0.2], mat: 'plastic' });
    sideFigure(b, cst, s, 1.02, 0.5, 0.72, who, false);
  }
  faceFigure(b, 'xp', [1.353, 0.585, look.rhd ? 0.14 : -0.14], 0.04, who, false);
  if (look.who % 2) faceFigure(b, 'xp', [1.353, 0.58, look.rhd ? -0.14 : 0.14], 0.038, riderColours(look.who + 4), false);

  // chassis, tanks, lamps bar, mud flaps
  b.add(G.box(2.1, 0.08, 0.36), '#24272c', { at: [-0.28, 0.24, 0], mat: 'plastic' });
  for (const s of [1, -1]) {
    b.add(G.cyl(0.055, 0.055, 0.26, 8), '#8d949c', { at: [0.25, 0.2, s * 0.25], rot: [0, 0, Math.PI / 2], mat: 'metal' });
    for (const x of [0.17, 0.33]) b.add(G.box(0.014, 0.118, 0.118), '#2a2d33', { at: [x, 0.2, s * 0.25], mat: 'plastic' });
    b.add(G.box(0.012, 0.11, 0.1), '#1b1d21', { at: [-1.13, 0.13, s * 0.27], mat: 'plastic' });
    b.add(G.box(0.012, 0.09, 0.1), '#1b1d21', { at: [0.82, 0.12, s * 0.27], mat: 'plastic' });
    b.add(G.box(0.012, 0.045, 0.085), INK, { at: [-1.345, 0.225, s * 0.25], mat: 'plastic' });
    b.add(G.box(0.014, 0.034, 0.04), TAIL, { at: [-1.35, 0.225, s * 0.27], mat: lamp });
    b.add(G.box(0.014, 0.034, 0.03), AMBER, { at: [-1.35, 0.225, s * 0.23], mat: 'lens' });
    // side guard rail between the axles
    b.add(G.box(0.62, 0.02, 0.012), '#b9c0c9', { at: [-0.17, 0.2, s * 0.315], mat: 'metal' });
    for (const x of [-0.4, 0.06]) b.add(G.box(0.014, 0.08, 0.012), '#b9c0c9', { at: [x, 0.235, s * 0.313], mat: 'metal' });
  }
  b.add(G.box(0.02, 0.04, 0.6), '#24272c', { at: [-1.34, 0.17, 0], mat: 'plastic' });
  b.add(G.box(0.008, 0.03, 0.11), look.rhd ? '#f2c230' : '#f4f4f0', { at: [-1.352, 0.17, 0], mat: 'plastic' });
  for (const k of [-2, -1, 1, 2]) faceRect(b, 'xn', [-1.3505, 0.17, k * 0.115], -0.035, 0.035, -0.012, 0.012, k % 2 ? '#d7261e' : '#f4f4f0', 'lens');

  const bw = 0.33;
  if (load === 'box') {
    // box body: ribs, a firm's livery, roller door at the back, roof deflector on the cab
    b.add(G.box(0.34, 0.1, 0.5), darken(cab, 0.05), { at: [0.9, 0.845, 0], rot: [0, 0, -0.32], mat: 'paint', to: lighten(cab, 0.12) });
    const bst = slabBody(
      b,
      {
        x0: -1.35, x1: 0.62, hw: bw, yb: 0.29, yt: 0.95, r: 0.025, crown: 0.004, ys: [0.5, 0.62], names: ['box', 'stripe', 'box'],
        front: { r: 0.03, pin: 0.02, drop: 0.01 },
        rear: { r: 0.03, pin: 0.02, drop: 0.01 },
      },
      { under: [RUBBER, 'matte'], sill: [darken(box, 0.3), 'plastic'], box: [darken(box, 0.08), 'paint', lighten(box, 0.08)], body: paint(box), stripe: paint(look.stripe, 0.04), edge: [darken(box, 0.12), 'metal'], roof: paint(box, 0.2) },
    );
    const ink = mix(look.stripe, '#20242a', 0.7);
    for (const s of [1, -1]) {
      const face = s > 0 ? 'zp' : 'zn';
      for (let x = -1.05; x < 0.5; x += 0.3) sidePanel(b, x, 0.62, s * (bw + 0.0015), 0.006, 0.6, darken(box, 0.22));
      if (look.livery) {
        // a sun-and-hills mark with two lines of lettering
        facePoly(b, face, [-0.95 * 1, 0.79, s * (bw + 0.003)], ngon(0, 0, 0.1, 0.1, 10), look.stripe, 'paint');
        facePoly(b, face, [-0.95, 0.79, s * (bw + 0.0045)], ngon(0, 0, 0.055, 0.055, 8), lighten(box, 0.5), 'paint');
        faceRect(b, face, [-0.25, 0.815, s * (bw + 0.003)], -0.45, 0.45, -0.03, 0.03, ink, 'paint');
        faceRect(b, face, [-0.25 - s * 0.13, 0.745, s * (bw + 0.003)], -0.32, 0.32, -0.018, 0.018, look.stripe, 'paint');
      } else {
        // a big chevron
        const k = s;
        facePoly(b, face, [-0.4, 0.62, s * (bw + 0.003)], [[-0.5 * k, 0.07], [0.3 * k, 0.07], [0.52 * k, 0.29], [-0.28 * k, 0.29]], look.stripe, 'paint');
        facePoly(b, face, [-0.4, 0.62, s * (bw + 0.003)], [[0.36 * k, 0.07], [0.44 * k, 0.07], [0.66 * k, 0.29], [0.58 * k, 0.29]], ink, 'paint');
      }
    }
    for (let x = -1.1; x < 0.5; x += 0.4) topLine(b, bst, [x, -(bw - 0.03)], [x, bw - 0.03], 0.01, darken(box, 0.16), 'paint');
    // roller door: slats, lock bar, handle
    for (let y = 0.36; y < 0.9; y += 0.075) faceRect(b, 'xn', [-1.352, y, 0], -0.27, 0.27, -0.004, 0.004, darken(box, 0.25));
    for (const z of [-0.285, 0.285]) b.add(G.box(0.012, 0.6, 0.014), '#8d949c', { at: [-1.352, 0.62, z], mat: 'metal' });
    b.add(G.box(0.014, 0.02, 0.1), INK, { at: [-1.354, 0.36, 0], mat: 'plastic' });
    for (const s of [1, -1]) b.add(G.box(0.012, 0.03, 0.04), TAIL, { at: [-1.352, 0.9, s * 0.27], mat: lamp });
  } else if (load === 'flat') {
    // flatbed: deck, headboard, and a load under straps
    const wood = '#8f6b47';
    b.add(G.box(1.97, 0.045, 0.66), '#3a3f47', { at: [-0.365, 0.305, 0], mat: 'plastic' });
    b.add(G.box(1.93, 0.012, 0.62), wood, { at: [-0.365, 0.334, 0], mat: 'matte', to: lighten(wood, 0.12) });
    b.add(G.box(0.03, 0.42, 0.64), cab, { at: [0.6, 0.53, 0], mat: 'paint', to: lighten(cab, 0.1) });
    for (const s of [1, -1]) {
      b.add(G.box(1.93, 0.07, 0.014), darken(box, 0.2), { at: [-0.365, 0.365, s * 0.322], mat: 'paint', to: box });
      for (let x = -1.2; x < 0.5; x += 0.42) b.add(G.box(0.02, 0.085, 0.02), '#2a2d33', { at: [x, 0.37, s * 0.326], mat: 'plastic' });
    }
    b.add(G.box(0.014, 0.07, 0.64), darken(box, 0.2), { at: [-1.343, 0.365, 0], mat: 'paint', to: box });
    const kind = look.who % 3;
    if (kind === 0) {
      // pallets of crates and a row of drums
      for (const [x, z, w, h, d, c2] of [[0.32, 0, 0.42, 0.26, 0.5, '#c9a676'], [-0.16, -0.06, 0.44, 0.34, 0.42, '#b98a55'], [-0.16, 0.24, 0.3, 0.16, 0.14, '#d9534f'], [-0.62, 0.02, 0.4, 0.2, 0.52, '#c9a676'], [-0.6, 0, 0.3, 0.14, 0.36, '#3f6f9a']]) {
        const y0 = c2 === '#3f6f9a' ? 0.54 : 0.34;
        b.add(G.box(w, h, d), darken(c2, 0.12), { at: [x, y0 + h / 2, z], mat: 'matte', to: lighten(c2, 0.1) });
        b.add(G.box(w + 0.006, 0.014, d + 0.006), darken(c2, 0.35), { at: [x, y0 + h * 0.5, z], mat: 'matte' });
      }
      for (const [x, z] of [[-1.02, 0.17], [-1.02, -0.17], [-1.2, 0]]) {
        b.add(G.cyl(0.085, 0.085, 0.24, 8), '#2f7fc1', { at: [x, 0.46, z], mat: 'paint', to: '#5aa0dc' });
        b.add(G.cyl(0.088, 0.088, 0.02, 8), '#1d4f7c', { at: [x, 0.5, z], mat: 'paint' });
      }
    } else if (kind === 1) {
      // sawn timber in bundles
      for (const [x, y, z, l] of [[-0.35, 0.34, -0.15, 1.7], [-0.35, 0.34, 0.15, 1.7], [-0.3, 0.5, 0, 1.55]]) {
        b.add(G.box(l, 0.16, 0.27), '#c79a5f', { at: [x, y + 0.08, z], mat: 'matte', to: '#e2bf86' });
        for (const k of [-1, 1]) faceRect(b, k > 0 ? 'xp' : 'xn', [x + (k * l) / 2 + k * 0.002, y + 0.08, z], -0.11, 0.11, -0.012, 0.012, '#9c7342');
        for (const k of [-0.3, 0.3]) b.add(G.box(0.02, 0.166, 0.276), '#2a2d33', { at: [x + l * k, y + 0.08, z], mat: 'plastic' });
      }
    } else {
      // a tarpaulin lashed over the load
      const tarp = ['#3f7a5a', '#2f6fb7', '#b8632e'][Math.floor(look.who / 3) % 3];
      const tst = slabBody(
        b,
        { x0: -1.28, x1: 0.52, hw: 0.29, yb: 0.34, yt: 0.72, r: 0.09, crown: 0.03, ys: [0.5], names: ['a', 'a'], front: { r: 0.12, pin: 0.06, drop: 0.08 }, rear: { r: 0.16, pin: 0.07, drop: 0.14 } },
        { under: [RUBBER, 'matte'], sill: [darken(tarp, 0.2), 'cloth'], a: [darken(tarp, 0.15), 'cloth', tarp], body: [tarp, 'cloth'], edge: [lighten(tarp, 0.06), 'cloth'], roof: [lighten(tarp, 0.12), 'cloth'] },
      );
      for (const x of [-0.95, -0.4, 0.15]) {
        topLine(b, tst, [x, -0.3], [x, 0.3], 0.02, '#e8dfc8', 'cloth', 0.004);
        for (const s of [1, -1]) sideLine(b, tst, s, [x, 0.345], [x, 0.63], 0.02, '#e8dfc8', 'cloth', 0.004);
      }
    }
  } else {
    // tanker: a bright barrel on cradles, catwalk and hatches on top, ladder at the back
    const R = 0.285;
    const cy = 0.6;
    const ring = (r) => {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const a = -Math.PI / 2 + (i / 8) * Math.PI;
        pts.push([Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      pts[0][0] = 0;
      pts[8][0] = 0;
      return pts;
    };
    const stn = [[-1.35, 0.72], [-1.32, 0.9], [-1.26, 1], [-0.9, 1], [-0.86, 1.025], [-0.82, 1], [-0.36, 1], [-0.32, 1.025], [-0.28, 1], [0.5, 1], [0.56, 0.9], [0.59, 0.72]].map(([x, k]) => ({ x, r: ring(R * k) }));
    const shell = look.who % 2 ? '#d9dee4' : box;
    addLoft(b, stn, (i) => (i === 3 || i === 4 || i === 6 || i === 7 ? 'band' : 'body'), { body: [darken(shell, 0.22), 'metal', lighten(shell, 0.1)], band: [look.stripe, 'paint'] });
    for (const x of [-1.0, -0.2, 0.35]) b.add(G.box(0.1, 0.12, 0.4), '#2a2d33', { at: [x, 0.33, 0], mat: 'plastic' });
    b.add(G.box(1.5, 0.012, 0.16), '#3a3f47', { at: [-0.4, cy + R + 0.014, 0], mat: 'metal' });
    for (const x of [-0.95, -0.4, 0.15]) {
      b.add(G.cyl(0.06, 0.07, 0.04, 8), '#aab1ba', { at: [x, cy + R + 0.035, 0], mat: 'metal' });
      b.add(G.cyl(0.03, 0.03, 0.02, 6), '#2a2d33', { at: [x, cy + R + 0.062, 0], mat: 'plastic' });
    }
    for (const z of [-0.06, 0.06]) limb(b, [-1.35, 0.3, z], [-1.29, cy + R * 0.86, z], 0.008, 0.008, '#b9c0c9', 'metal', 3);
    for (let y = 0.36; y < 0.82; y += 0.075) b.add(G.box(0.012, 0.01, 0.12), '#b9c0c9', { at: [-1.345 + (y - 0.3) * 0.12, y, 0], mat: 'metal' });
    // a hazard plate at the back and a stripe of lettering on the barrel
    faceRect(b, 'xn', [-1.356, 0.3, 0.17], -0.05, 0.05, -0.035, 0.035, '#f08a24', 'paint');
    for (const s of [1, -1]) {
      const face = s > 0 ? 'zp' : 'zn';
      faceRect(b, face, [-0.6, cy + 0.02, s * (R + 0.002)], -0.2, 0.2, -0.03, 0.03, mix(look.stripe, '#20242a', 0.7), 'paint');
      b.add(G.box(1.7, 0.02, 0.012), '#3a3f47', { at: [-0.38, 0.31, s * 0.26], mat: 'plastic' });
    }
  }
  for (const [x, arched] of [[1.0, true], [-0.6, false], [-0.93, false]]) {
    for (const s of [1, -1]) {
      wheel(b, x, s * (hw + 0.012), s, 0.14, 0.1, { style: 'bus', rim: '#7d848d', cap: '#c9ced6', seg: 12 });
      if (arched) arch(b, x, 0.14, s * (hw + 0.003), s, 0.166, 0.2);
    }
  }
  // mudguards over the rear bogie
  if (load !== 'box') {
    for (const s of [1, -1]) b.add(G.box(0.7, 0.014, 0.11), '#24272c', { at: [-0.765, 0.3, s * 0.275], mat: 'plastic' });
  }
  return { geo: finish(b), decal: groundDecal(2.7, 0.66, night, { dark: 0.55 }) };
}

// ---------- ambulance ----------

// clip a convex outline [[u, v], ...] to lo <= u <= hi
function clipU(pts, lo, hi) {
  for (const [edge, keep] of [[lo, (u) => u >= lo], [hi, (u) => u <= hi]]) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const c = pts[(i + 1) % pts.length];
      if (keep(a[0])) out.push(a);
      if (keep(a[0]) !== keep(c[0])) {
        const k = (edge - a[0]) / (c[0] - a[0]);
        out.push([edge, lerp(a[1], c[1], k)]);
      }
    }
    pts = out;
  }
  return pts;
}

// six-armed star: three crossed bars
function starBars(cx, cy, L, w) {
  return [Math.PI / 2, Math.PI / 6, -Math.PI / 6].map((a) => {
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    return [[cx - dx * L + dy * w, cy - dy * L - dx * w], [cx + dx * L + dy * w, cy + dy * L - dx * w], [cx + dx * L - dy * w, cy + dy * L + dx * w], [cx - dx * L - dy * w, cy - dy * L + dx * w]];
  });
}

function buildExpress(look, night) {
  const red = '#d8262c';
  const blue = '#1f5fbf';
  const yellow = '#f2c21e';
  const h = 0.85;
  const model = buildVan(
    {
      h, windows: false, yr: 0.67, body: '#f6f6f3', roof: '#f6f6f3', slide: false, rack: false, plainRoof: true, who: 3, mate: true,
      stripes: [[0.3, 0.05, red], [0.215, 0.018, yellow]],
      more(b, n, c) {
        const st = c.st;
        for (const s of [1, -1]) {
          // blue star, treatment-bay window, side door, scene light
          for (const bar of starBars(-0.56, 0.52, 0.085, 0.024)) sidePoly(b, st, s, bar, blue, 'paint');
          sidePoly(b, st, s, [[-0.36, 0.45], [-0.1, 0.45], [-0.1, 0.6], [-0.36, 0.6]], INK, 'plastic');
          sidePoly(b, st, s, [[-0.35, 0.46], [-0.11, 0.46], [-0.11, 0.59], [-0.35, 0.59]], night ? '#ffe2ad' : GLASS_TOP, night ? 'lit' : 'glass', LIFT + 0.001);
          sideLine(b, st, s, [-0.4, 0.4], [-0.4, 0.635], 0.006, '#8a8f96');
          sideLine(b, st, s, [-0.06, 0.4], [-0.06, 0.635], 0.006, '#8a8f96');
          sidePanel(b, -0.4, 0.26, s * (c.hw + 0.002), 0.006, 0.2, '#8a8f96');
          sidePanel(b, -0.06, 0.26, s * (c.hw + 0.002), 0.006, 0.2, '#8a8f96');
          b.add(G.box(0.042, 0.011, 0.01), INK, { at: [-0.12, 0.325, s * (c.hw + 0.004)], mat: 'plastic' });
          sidePoly(b, st, s, [[-0.74, 0.6], [-0.66, 0.6], [-0.66, 0.63], [-0.74, 0.63]], '#f3efe2', 'lens');
        }
        // roof: big star, vent, light bar
        for (const bar of starBars(-0.36, 0, 0.16, 0.042)) topPoly(b, st, bar, blue, 'paint');
        b.add(G.box(0.12, 0.02, 0.12), '#d9dde1', { at: [-0.68, c.top + 0.014, 0], mat: 'plastic' });
        b.add(G.box(0.11, 0.02, 0.46), '#2a2d33', { at: [0.3, c.top + 0.014, 0], mat: 'plastic' });
        b.add(G.box(0.07, 0.035, 0.1), '#e9edf2', { at: [0.3, c.top + 0.04, 0], mat: 'plastic' });
        for (const s of [1, -1]) {
          b.add(G.box(0.07, 0.04, 0.15), s > 0 ? '#1c4fa8' : '#a81c22', { at: [0.3, c.top + 0.042, s * 0.135], mat: 'plastic' });
          b.add(G.box(0.08, 0.044, 0.012), CHROME, { at: [0.3, c.top + 0.04, s * 0.214], mat: 'chrome' });
        }
        limb(b, [-0.1, c.top + 0.008, -0.12], [-0.13, c.top + 0.075, -0.12], 0.005, 0.003, INK, 'plastic', 3);
        // rear doors: chevrons below, windows above, handles
        const xr = -h - 0.003;
        const cw = 0.04;
        for (let i = -3; i < 4; i++) {
          const u0 = -0.275 + i * 2 * cw;
          const p = clipU([[u0, 0.15], [u0 + cw, 0.15], [u0 + cw + 0.11, 0.37], [u0 + 0.11, 0.37]], -0.275, -0.006);
          if (p.length < 3) continue;
          facePoly(b, 'xn', [xr, 0, 0], p, red, 'paint');
          facePoly(b, 'xn', [xr, 0, 0], p.map(([u, v]) => [-u, v]), red, 'paint');
        }
        facePoly(b, 'xn', [xr + 0.001, 0, 0], [[-0.275, 0.15], [0.275, 0.15], [0.275, 0.37], [-0.275, 0.37]], yellow, 'paint');
        for (const zc of [-0.14, 0.14]) {
          faceRect(b, 'xn', [xr, 0.5, zc], -0.1, 0.1, -0.07, 0.07, INK, 'plastic');
          faceRect(b, 'xn', [xr - 0.001, 0.5, zc], -0.09, 0.09, -0.06, 0.06, night ? '#ffe2ad' : GLASS_TOP, night ? 'lit' : 'glass');
        }
        for (const bar of starBars(0, 0.625, 0.03, 0.009)) facePoly(b, 'xn', [xr, 0, -0.17], bar, blue, 'paint');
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
    b.add(G.box(0.02, 0.03, 0.05), color, { at: [-0.853, 0.63, -s * 0.2], mat: 'glow' });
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
      const blue2 = p < 0.5;
      const on = (p % 0.5) < 0.38 && (p % 0.19) < 0.13;
      a.visible = blue2 && on;
      c.visible = !blue2 && on;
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
const PACKS = ['#2f3640', '#d9534f', '#3b82c4', '#3f9b6b', '#8a5bd1', '#e8b53a'];
const COURIERS = ['#e4572e', '#19b37a', '#f6c81f', '#2f7fc1']; // delivery boxes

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

// Torso, head and arms of a seated rider: chunky, so that the jacket, the
// helmet and whatever is on the back still read from the game camera.
// p: { hip: [x, y], sh: [x, y], head: [x, y], hands: [x, y, z], k,
//      helmet: 'bike' | 'full' | 'cap' | null, arms: false to leave them out }
// c: colours, plus optional pack (rucksack), vest (hi-vis), bun (hair tied back)
function riderTop(b, p, c) {
  const k = p.k || 1;
  const hip = p.hip;
  const sh = p.sh;
  const at = (t, back = 0) => {
    // a point along the spine, pushed out behind the back
    const dx = sh[0] - hip[0];
    const dy = sh[1] - hip[1];
    const l = Math.hypot(dx, dy) || 1;
    return [lerp(hip[0], sh[0], t) - (dy / l) * back, lerp(hip[1], sh[1], t) + (dx / l) * back];
  };
  const lean = Math.atan2(sh[0] - hip[0], sh[1] - hip[1]);
  limb(b, [hip[0], hip[1], 0], [sh[0], sh[1], 0], 0.066 * k, 0.072 * k, c.shirt, 'matte', 6);
  b.add(ball(), c.shirt, { at: [sh[0], sh[1] - 0.012 * k, 0], scale: [0.058 * k, 0.05 * k, 0.106 * k] });
  b.add(ball(), c.pants, { at: [hip[0], hip[1], 0], scale: [0.072 * k, 0.056 * k, 0.086 * k] });
  if (c.vest) {
    const a = at(0.3);
    const e = at(0.97);
    limb(b, [a[0], a[1], 0], [e[0], e[1], 0], 0.071 * k, 0.078 * k, c.vest, 'matte', 6);
    const s0 = at(0.52);
    const s1 = at(0.64);
    limb(b, [s0[0], s0[1], 0], [s1[0], s1[1], 0], 0.075 * k, 0.078 * k, '#e9edf2', 'plastic', 6);
  }
  if (c.pack) {
    const m = at(0.56, 0.088 * k);
    b.add(G.box(0.085 * k, 0.17 * k, 0.15 * k), darken(c.pack, 0.1), { at: [m[0], m[1], 0], rot: [0, 0, -lean], mat: 'matte', to: lighten(c.pack, 0.12) });
    const q = at(0.44, 0.14 * k);
    b.add(G.box(0.03 * k, 0.07 * k, 0.1 * k), lighten(c.pack, 0.3), { at: [q[0], q[1], 0], rot: [0, 0, -lean], mat: 'matte' });
  }
  const hr = 0.06 * k;
  const hx = p.head[0];
  const hy = p.head[1];
  b.add(ball(7, 4), c.skin, { at: [hx, hy, 0], scale: hr });
  if (p.helmet === 'full') {
    b.add(ball(7, 4), c.helmet, { at: [hx - 0.004, hy + 0.008, 0], scale: [hr * 1.2, hr * 1.16, hr * 1.16], mat: 'paint' });
    b.add(G.box(0.02, hr * 0.62, hr * 1.5), '#1b2530', { at: [hx + hr * 1.02, hy + 0.006, 0], mat: 'glass' });
    b.add(G.box(hr * 1.5, 0.012, hr * 0.5), c.stripe || lighten(c.helmet, 0.5), { at: [hx - 0.01, hy + hr * 1.13, 0], mat: 'paint' });
  } else if (p.helmet === 'bike') {
    b.add(ball(7, 4), c.helmet, { at: [hx - 0.006, hy + 0.022 * k, 0], scale: [hr * 1.24, hr * 0.84, hr * 1.14], mat: 'plastic' });
    b.add(G.box(hr * 1.5, 0.012, hr * 0.42), darken(c.helmet, 0.45), { at: [hx - 0.01, hy + 0.022 * k + hr * 0.78, 0], mat: 'plastic' });
    b.add(ball(5, 3), c.hair || '#3b2a20', { at: [hx - hr * 0.5, hy - hr * 0.15, 0], scale: [hr * 0.7, hr * 0.62, hr * 0.92] });
  } else if (p.helmet === 'cap') {
    b.add(ball(7, 4), c.helmet, { at: [hx - 0.006, hy + 0.022 * k, 0], scale: [hr * 1.1, hr * 0.7, hr * 1.08] });
    b.add(G.box(hr * 0.9, 0.012, hr * 1.3), darken(c.helmet, 0.2), { at: [hx + hr * 0.95, hy + hr * 0.3, 0] });
  } else {
    b.add(ball(7, 4), c.hair || '#3b2a20', { at: [hx - 0.012, hy + 0.014 * k, 0], scale: [hr * 1.05, hr * 0.92, hr * 1.06] });
    if (c.bun) b.add(ball(5, 3), c.hair || '#3b2a20', { at: [hx - hr * 1.15, hy + hr * 0.1, 0], scale: [hr * 0.5, hr * 0.6, hr * 0.45] });
  }
  if (p.arms === false) return;
  for (const s of [1, -1]) {
    const s2 = [sh[0], sh[1] - 0.012 * k];
    const hand = p.hands;
    const el = joint(s2, hand, 0.115 * k, 0.115 * k, -1);
    const ez = s * lerp(0.09 * k, hand[2], 0.5);
    limb(b, [s2[0], s2[1], s * 0.086 * k], [el[0], el[1], ez], 0.03 * k, 0.026 * k, c.shirt);
    limb(b, [el[0], el[1], ez], [hand[0], hand[1], s * hand[2]], 0.025 * k, 0.021 * k, c.sleeve || c.skin);
    b.add(G.box(0.04 * k, 0.034 * k, 0.038 * k), c.glove || c.skin, { at: [hand[0], hand[1] + 0.004, s * hand[2]] });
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
    limb(b, [hip[0], hip[1], s * 0.044 * k], [kn[0], kn[1], s * fz], 0.04 * k, 0.032 * k, c.pants);
    limb(b, [kn[0], kn[1], s * fz], [f[0], f[1] + 0.012, s * fz], 0.03 * k, 0.024 * k, c.pants);
    b.add(G.box(0.082 * k, 0.034 * k, 0.04 * k), c.shoe || '#2a2c30', { at: [f[0] + 0.012, f[1], s * fz] });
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

// a small passenger: body, head and a helmet or hair (child seat, cargo box, bench)
function smallFigure(b, x, y, z, k, c, helmet) {
  b.add(ball(5, 3), c.shirt, { at: [x, y, z], scale: [0.058 * k, 0.066 * k, 0.076 * k] });
  b.add(ball(6, 4), c.skin, { at: [x + 0.012 * k, y + 0.092 * k, z], scale: 0.05 * k });
  if (helmet) b.add(ball(6, 4), helmet, { at: [x + 0.008 * k, y + 0.11 * k, z], scale: [0.06 * k, 0.043 * k, 0.056 * k], mat: 'plastic' });
  else b.add(ball(6, 4), c.hair, { at: [x - 0.004 * k, y + 0.106 * k, z], scale: [0.054 * k, 0.046 * k, 0.054 * k] });
}

// A spoked cycle wheel standing in the xy plane: fat tyre, bright rim, hub.
function cycleWheel(b, x, R, z = 0, o = {}) {
  const t = o.t || 0.017;
  const seg = o.seg || 12;
  b.add(G.torus(R - t, t, 4, seg), TYRE, { at: [x, R, z], scale: [1, 1, o.fat || 1.5], mat: 'tyre' });
  if (o.rim === false) b.add(G.cyl(R - t * 2 + 0.002, R - t * 2 + 0.002, 0.012, seg), '#c9ced6', { at: [x, R, z], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  else b.add(G.torus(R - t * 2 - 0.003, 0.006, 3, seg), '#c9ced6', { at: [x, R, z], mat: 'metal' });
  const n = o.spokes === undefined ? 3 : o.spokes;
  for (let i = 0; i < n; i++) b.add(G.box((R - t * 2) * 2, 0.005, 0.006), '#aeb5be', { at: [x, R, z], rot: [0, 0, (i / n) * Math.PI + 0.35], mat: 'metal' });
  b.add(G.cyl(0.018, 0.018, o.hub || 0.05, 6), SILVER, { at: [x, R, z], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
}

// a mudguard hugging a wheel: an arc from angle a0 over `arc` radians
function mudguard(b, x, R, color, a0, arc, z = 0, w = 2.6) {
  b.add(G.torus(R + 0.012, 0.009, 3, 7, arc), color, { at: [x, R, z], rot: [0, 0, a0], scale: [1, 1, w], mat: 'paint' });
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
  riderLegs(b, p, c, feet, 0.062);
}

function buildBike(look, night) {
  const c = riderColours(look.i);
  const frame = BIKES[look.i % BIKES.length];
  const lamp = night ? 'glow' : 'lens';
  const R = 0.155;
  const b = new Bake();
  const rear = [-0.24, R];
  const front = [0.24, R];
  const bb = [-0.03, 0.15];
  const seat = [-0.13, 0.4];
  const head = [0.17, 0.42];
  const rod = (p, q, r = 0.013, color = frame, mat = 'paint') => limb(b, [p[0], p[1], p[2] || 0], [q[0], q[1], q[2] || 0], r, r, color, mat, 3);
  cycleWheel(b, rear[0], R);
  cycleWheel(b, front[0], R);
  rod(bb, seat, 0.014);
  rod([seat[0] + 0.012, seat[1] - 0.03], head, 0.013);
  rod(bb, [head[0] + 0.012, head[1] - 0.06], 0.015);
  rod(bb, rear, 0.011);
  rod([seat[0] + 0.006, seat[1] - 0.02], rear, 0.01);
  rod([head[0] - 0.006, head[1] + 0.03], front, 0.012);
  rod([head[0] - 0.008, head[1] + 0.03], [head[0] - 0.012, head[1] + 0.07], 0.009, '#30343a', 'metal');
  rod([head[0] - 0.01, head[1] + 0.07, -0.115], [head[0] - 0.01, head[1] + 0.07, 0.115], 0.009, '#30343a', 'metal');
  b.add(ball(), '#2a2420', { at: [seat[0] - 0.01, seat[1] + 0.012, 0], scale: [0.068, 0.02, 0.04] });
  b.add(G.cyl(0.04, 0.04, 0.01, 6), SILVER, { at: [bb[0], bb[1], 0.022], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  // mudguards, chain guard, lamps
  const guard = look.i % 2 ? darken(frame, 0.25) : '#d9dde1';
  mudguard(b, rear[0], R, guard, Math.PI * 0.25, Math.PI * 0.6);
  mudguard(b, front[0], R, guard, Math.PI * 0.15, Math.PI * 0.55);
  b.add(G.box(0.2, 0.03, 0.012), darken(frame, 0.2), { at: [-0.13, 0.165, 0.03], rot: [0, 0, -0.02], mat: 'paint' });
  b.add(G.box(0.03, 0.034, 0.034), '#30343a', { at: [head[0] + 0.03, head[1] + 0.032, 0], mat: 'plastic' });
  b.add(G.box(0.012, 0.028, 0.028), HEAD, { at: [head[0] + 0.048, head[1] + 0.032, 0], mat: lamp });
  b.add(G.box(0.014, 0.026, 0.03), TAIL, { at: [rear[0] - 0.14, rear[1] + 0.09, 0], mat: lamp });
  // what the bike carries: front basket, panniers, a child seat, or nothing
  const kind = look.i % 4;
  const p = { hip: [-0.135, 0.457], sh: [0.024, 0.632], head: [0.068, 0.722], hands: [head[0] - 0.01, head[1] + 0.08, 0.104], helmet: ['bike', 'bike', 'bike', null, 'cap', 'bike', null, 'bike'][look.i % 8], leg: 0.192, k: 1.34 };
  if (look.i % 8 === 6) c.bun = true;
  if (kind === 0) {
    b.add(G.box(0.12, 0.08, 0.17), '#b98a55', { at: [head[0] + 0.1, head[1] + 0.02, 0], to: '#d2a86f' });
    b.add(G.box(0.1, 0.01, 0.15), '#6b4a2c', { at: [head[0] + 0.1, head[1] + 0.058, 0] });
    if (look.i % 8 === 0) {
      limb(b, [head[0] + 0.07, head[1] + 0.04, 0.03], [head[0] + 0.15, head[1] + 0.16, -0.02], 0.018, 0.014, '#d9a55a');
      b.add(ball(5, 3), '#4f9a4a', { at: [head[0] + 0.1, head[1] + 0.08, -0.04], scale: [0.04, 0.03, 0.04] });
    } else {
      for (const [dx, dz, fc] of [[0.08, 0.03, '#e6398b'], [0.12, -0.03, '#f6c81f'], [0.1, 0, '#e4572e']]) b.add(ball(5, 3), fc, { at: [head[0] + dx, head[1] + 0.085, dz], scale: 0.03 });
    }
  } else if (kind === 1) {
    b.add(G.box(0.17, 0.01, 0.09), '#30343a', { at: [rear[0] + 0.005, rear[1] + 0.19, 0], mat: 'metal' });
    for (const s of [1, -1]) b.add(G.box(0.13, 0.11, 0.045), SHIRTS[(look.i + 3) % SHIRTS.length], { at: [rear[0] + 0.005, rear[1] + 0.125, s * 0.06], to: lighten(SHIRTS[(look.i + 3) % SHIRTS.length], 0.2) });
    c.vest = look.i % 8 === 5 ? '#d8f02a' : null;
  } else if (kind === 2) {
    // child seat behind the rider
    b.add(G.box(0.1, 0.03, 0.13), '#30343a', { at: [-0.275, 0.4, 0], mat: 'plastic' });
    b.add(G.box(0.03, 0.2, 0.14), '#3a4a5c', { at: [-0.335, 0.49, 0], rot: [0, 0, 0.12], mat: 'plastic' });
    smallFigure(b, -0.275, 0.47, 0, 0.95, riderColours(look.i + 5), HELMETS[(look.i + 2) % HELMETS.length]);
  } else {
    c.pack = PACKS[look.i % PACKS.length];
  }
  riderTop(b, p, c);
  const model = { frames: pedalFrames(finish(b), (bk, a) => pedalling(bk, bb, p, c, a)), decal: groundDecal(0.8, 0.2, night, { beam: 0.5, edge: 0.1, dark: 0.52 }) };
  model.geo = model.frames[0];
  model.animate = pedalAnimate(model);
  return model;
}

function buildCargo(look, night) {
  const c = riderColours(look.i + 3);
  const frame = ['#2f3640', '#c8102e', '#f4f4f4', '#2f7fc1'][look.i % 4];
  const wood = look.i % 2 ? '#2f3640' : '#b98a55';
  const lamp = night ? 'glow' : 'lens';
  const R = 0.155;
  const b = new Bake();
  const rear = [-0.42, R];
  const bb = [-0.2, 0.15];
  const seat = [-0.31, 0.4];
  const rod = (p, q, r = 0.014, color = frame, mat = 'paint') => limb(b, [p[0], p[1], p[2] || 0], [q[0], q[1], q[2] || 0], r, r, color, mat, 3);
  cycleWheel(b, rear[0], R, 0, { spokes: 2 });
  mudguard(b, rear[0], R, darken(frame, 0.2), Math.PI * 0.25, Math.PI * 0.6);
  rod(bb, seat);
  rod(bb, rear, 0.011);
  rod([seat[0] + 0.006, seat[1] - 0.02], rear, 0.01);
  rod(bb, [0.02, 0.2], 0.018);
  rod([seat[0] + 0.012, seat[1] - 0.04], [0.02, 0.3], 0.014);
  b.add(ball(), '#2a2420', { at: [seat[0] - 0.01, seat[1] + 0.012, 0], scale: [0.068, 0.02, 0.04] });
  b.add(G.cyl(0.04, 0.04, 0.01, 6), SILVER, { at: [bb[0], bb[1], 0.022], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  // the box between two front wheels
  const boxRing = (hw, yb) => [[0, yb], [hw - 0.02, yb], [hw, yb + 0.03], [hw, 0.385], [hw - 0.012, 0.4], [hw - 0.03, 0.4], [hw - 0.032, 0.385], [0, 0.385]];
  addLoft(
    b,
    [{ x: 0.02, r: boxRing(0.16, 0.13) }, { x: 0.04, r: boxRing(0.165, 0.13) }, { x: 0.47, r: boxRing(0.165, 0.13) }, { x: 0.56, r: boxRing(0.145, 0.2) }, { x: 0.575, r: boxRing(0.13, 0.22) }],
    (i, j) => (j === 0 ? 'under' : j <= 2 ? 'body' : j <= 5 ? 'trim' : 'in'),
    { under: [RUBBER, 'matte'], body: [darken(wood, 0.1), 'matte', lighten(wood, 0.1)], trim: [lighten(wood, 0.22), 'matte'], in: ['#3a2a1e', 'matte'] },
  );
  const mark = look.i % 2 ? COURIERS[look.i % COURIERS.length] : darken(wood, 0.35);
  for (const s of [1, -1]) {
    cycleWheel(b, 0.3, 0.12, s * 0.205, { seg: 10, spokes: 0, rim: false, hub: 0.03, t: 0.016 });
    rod([0.0, 0.47, s * 0.13], [0.03, 0.39, s * 0.13], 0.01, '#30343a', 'metal');
    // planks or a courier's stripe on the box
    if (look.i % 2) {
      sidePanel(b, 0.25, 0.3, s * 0.1675, 0.4, 0.05, mark, 'paint');
      sidePanel(b, 0.25, 0.3, s * 0.1685, 0.06, 0.05, '#f4f1e8', 'paint');
    } else {
      for (const y of [0.22, 0.3]) sidePanel(b, 0.25, y, s * 0.1675, 0.42, 0.006, mark);
    }
  }
  rod([0.0, 0.47, -0.155], [0.0, 0.47, 0.155], 0.01, '#30343a', 'metal');
  b.add(G.box(0.02, 0.03, 0.04), HEAD, { at: [0.58, 0.3, 0], mat: lamp });
  b.add(G.box(0.014, 0.026, 0.03), TAIL, { at: [rear[0] - 0.14, rear[1] + 0.09, 0], mat: lamp });
  // what rides in the box
  const kind = look.i % 3;
  if (kind === 0 || kind === 2) {
    const kids = kind === 2 ? [[0.2, -0.06, 4], [0.38, 0.06, 6]] : [[0.3, 0, 2]];
    for (const [x, z, ci] of kids) smallFigure(b, x, 0.4, z, 1.02, riderColours(look.i + ci), HELMETS[(look.i + ci) % HELMETS.length]);
  } else {
    b.add(G.box(0.14, 0.15, 0.12), '#c9a676', { at: [0.2, 0.41, -0.05], to: '#dcc097' });
    b.add(ball(), '#4f9a4a', { at: [0.2, 0.5, -0.05], scale: [0.06, 0.035, 0.05] });
    b.add(G.box(0.15, 0.1, 0.14), '#e9e4d8', { at: [0.4, 0.4, 0.04] });
    limb(b, [0.36, 0.42, 0.06], [0.44, 0.54, 0.02], 0.016, 0.014, '#d9a55a');
    b.add(ball(), '#d9534f', { at: [0.42, 0.455, -0.05], scale: 0.03 });
  }
  const p = { hip: [-0.305, 0.457], sh: [-0.168, 0.634], head: [-0.124, 0.724], hands: [0.0, 0.478, 0.135], helmet: ['bike', null, 'bike', 'cap', 'bike', 'bike'][look.i % 6], leg: 0.192, k: 1.34 };
  if (look.i % 6 === 1) c.bun = true;
  if (look.i % 3 === 1) c.vest = look.i % 2 ? '#ff8a2a' : '#d8f02a';
  riderTop(b, p, c);
  const model = { frames: pedalFrames(finish(b), (bk, a) => pedalling(bk, bb, p, c, a)), decal: groundDecal(1.15, 0.38, night, { beam: 0.5, edge: 0.1, dark: 0.45 }) };
  model.geo = model.frames[0];
  model.animate = pedalAnimate(model);
  return model;
}

// fat little scooter wheel: tyre, bright hub, dark centre
function scooterWheel(b, x, R, w = 0.055) {
  b.add(G.torus(R - 0.03, 0.03, 4, 10), TYRE, { at: [x, R, 0], mat: 'tyre', scale: [1, 1, w / 0.06] });
  b.add(G.cyl(R - 0.036, R - 0.036, w * 0.8, 8), SILVER, { at: [x, R, 0], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  b.add(G.cyl(R * 0.3, R * 0.3, w * 0.86, 6), '#30343a', { at: [x, R, 0], rot: [Math.PI / 2, 0, 0], mat: 'plastic' });
}

function buildMoto(look, night) {
  const body = SCOOTERS[look.i % SCOOTERS.length];
  const c = riderColours(look.i + 1);
  c.helmet = HELMETS[(look.i * 3) % HELMETS.length];
  c.glove = '#2a2c30';
  const b = new Bake();
  const lamp = night ? 'glow' : 'lens';
  const pt = (x, y, z, sx, sy, sz, color = body, mat = 'paint', rot) => b.add(ball(8, 4), darken(color, 0.04), { at: [x, y, z], scale: [sx, sy, sz], mat, rot, to: lighten(color, 0.14) });
  scooterWheel(b, -0.3, 0.095);
  scooterWheel(b, 0.3, 0.095);
  pt(-0.21, 0.205, 0, 0.2, 0.108, 0.094); // rear cowl
  b.add(ball(), '#3a2a22', { at: [-0.14, 0.302, 0], scale: [0.165, 0.036, 0.068], mat: 'plastic' }); // seat
  b.add(G.box(0.24, 0.026, 0.16), darken(body, 0.08), { at: [0.03, 0.105, 0], mat: 'paint' });
  b.add(G.box(0.2, 0.006, 0.12), '#2a2d33', { at: [0.03, 0.12, 0], mat: 'plastic' });
  pt(0.165, 0.265, 0, 0.036, 0.18, 0.112, body, 'paint', [0, 0, 0.16]); // leg shield
  pt(0.3, 0.158, 0, 0.115, 0.07, 0.046); // front mudguard
  limb(b, [0.27, 0.12, 0], [0.175, 0.44, 0], 0.015, 0.015, '#30343a', 'metal', 4);
  pt(0.185, 0.46, 0, 0.058, 0.042, 0.064); // headset
  b.add(ball(7, 4), CHROME, { at: [0.228, 0.46, 0], scale: [0.022, 0.036, 0.036], mat: 'chrome' });
  b.add(ball(7, 4), HEAD, { at: [0.238, 0.46, 0], scale: [0.018, 0.028, 0.028], mat: lamp });
  limb(b, [0.165, 0.475, -0.135], [0.165, 0.475, 0.135], 0.01, 0.01, '#30343a', 'metal', 4);
  for (const s of [1, -1]) {
    // mirrors, indicators, a bright strip along the cowl
    limb(b, [0.16, 0.475, s * 0.115], [0.15, 0.56, s * 0.135], 0.004, 0.004, '#30343a', 'metal', 3);
    b.add(G.box(0.008, 0.04, 0.05), CHROME, { at: [0.15, 0.572, s * 0.135], mat: 'chrome' });
    b.add(G.box(0.02, 0.016, 0.016), AMBER, { at: [0.215, 0.42, s * 0.07], mat: 'lens' });
    b.add(G.box(0.02, 0.016, 0.014), AMBER, { at: [-0.385, 0.235, s * 0.06], mat: 'lens' });
    faceRect(b, s > 0 ? 'zp' : 'zn', [-0.22, 0.2, s * 0.093], -0.13, 0.13, -0.008, 0.008, CHROME, 'chrome');
  }
  b.add(G.box(0.014, 0.032, 0.06), TAIL, { at: [-0.408, 0.225, 0], mat: lamp });
  b.add(G.box(0.008, 0.045, 0.07), '#f4f4f0', { at: [-0.413, 0.16, 0], mat: 'plastic' });
  limb(b, [-0.36, 0.13, -0.085], [-0.14, 0.12, -0.085], 0.024, 0.02, '#aab1ba', 'metal', 5); // silencer
  const kind = look.i % 3;
  const fwd = kind === 2 ? 0.045 : 0;
  const p = { hip: [-0.13 + fwd, 0.35], sh: [-0.08 + fwd, 0.558], head: [-0.05 + fwd, 0.654], hands: [0.16, 0.482, 0.11], helmet: 'full', leg: 0.165, k: kind === 2 ? 1.16 : 1.28 };
  if (kind === 0) {
    // a courier's box on the rack
    const cc = COURIERS[Math.floor(look.i / 3) % COURIERS.length];
    b.add(G.box(0.19, 0.19, 0.2), darken(cc, 0.12), { at: [-0.315, 0.41, 0], mat: 'matte', to: lighten(cc, 0.08) });
    b.add(G.box(0.196, 0.02, 0.206), '#22252a', { at: [-0.315, 0.5, 0], mat: 'plastic' });
    b.add(G.box(0.196, 0.04, 0.206), '#f4f1e8', { at: [-0.315, 0.4, 0], mat: 'matte' });
    b.add(G.box(0.14, 0.014, 0.14), '#30343a', { at: [-0.31, 0.308, 0], mat: 'metal' });
  } else if (kind === 1) {
    c.pack = PACKS[(look.i + 1) % PACKS.length];
    // a low screen on the headset
    b.add(G.box(0.01, 0.1, 0.13), '#9fb4c6', { at: [0.2, 0.535, 0], rot: [0, 0, 0.3], mat: 'glass' });
  } else {
    // someone riding pillion
    const pc = riderColours(look.i + 4);
    pc.helmet = HELMETS[(look.i + 2) % HELMETS.length];
    const q = { hip: [-0.285, 0.355], sh: [-0.262, 0.54], head: [-0.245, 0.62], hands: [-0.08, 0.45, 0.095], helmet: 'full', k: 1.0, leg: 0.15 };
    riderTop(b, q, pc);
    for (const s of [1, -1]) {
      limb(b, [-0.285, 0.345, s * 0.05], [-0.14, 0.3, s * 0.1], 0.038, 0.03, pc.pants);
      limb(b, [-0.14, 0.3, s * 0.1], [-0.15, 0.17, s * 0.1], 0.028, 0.022, pc.pants);
    }
  }
  riderTop(b, p, c);
  riderLegs(b, p, c, [[0.06, 0.14], [0.06, 0.14]], 0.056);
  return { geo: finish(b), decal: groundDecal(0.85, 0.22, night, { beam: 0.75, edge: 0.1, dark: 0.52 }) };
}

function buildMototaxi(look, night) {
  const canopy = MOTOTAXI[look.i % MOTOTAXI.length];
  const body = look.i % 2 ? canopy : '#f1efe8';
  const second = look.i % 2 ? '#f1efe8' : canopy;
  const c = riderColours(look.i + 2);
  const b = new Bake();
  const lamp = night ? 'glow' : 'lens';
  const hw = 0.255;
  const paint = (col2, k = 0.1) => [darken(col2, 0.05), 'paint', lighten(col2, k)];
  // front wheel, fork, fairing with a chrome-ringed lamp
  scooterWheel(b, 0.44, 0.095, 0.05);
  b.add(ball(8, 4), darken(body, 0.04), { at: [0.44, 0.168, 0], scale: [0.11, 0.06, 0.044], mat: 'paint' });
  limb(b, [0.43, 0.1, 0], [0.33, 0.44, 0], 0.015, 0.015, '#30343a', 'metal', 4);
  b.add(ball(8, 4), darken(body, 0.04), { at: [0.35, 0.34, 0], scale: [0.06, 0.1, 0.135], mat: 'paint', to: lighten(body, 0.14) });
  b.add(ball(7, 4), CHROME, { at: [0.398, 0.36, 0], scale: [0.022, 0.044, 0.044], mat: 'chrome' });
  b.add(ball(7, 4), HEAD, { at: [0.408, 0.36, 0], scale: [0.02, 0.034, 0.034], mat: lamp });
  for (const s of [1, -1]) b.add(G.box(0.02, 0.02, 0.02), AMBER, { at: [0.385, 0.33, s * 0.1], mat: 'lens' });
  limb(b, [0.31, 0.44, -0.13], [0.31, 0.44, 0.13], 0.01, 0.01, '#30343a', 'metal', 4);
  // windscreen with a wiper
  b.add(G.box(0.012, 0.25, 0.42), GLASS, { at: [0.325, 0.53, 0], rot: [0, 0, 0.2], mat: 'glass', to: GLASS_TOP });
  limb(b, [0.357, 0.43, 0.02], [0.318, 0.6, -0.1], 0.005, 0.005, '#15171a', 'plastic', 3);
  // passenger tub
  const st = slabBody(
    b,
    {
      x0: -0.55, x1: 0.16, hw, yb: 0.1, yt: 0.36, r: 0.03, crown: 0, ys: [0.2, 0.25], names: ['body', 'stripe', 'body'],
      front: { r: 0.05, pin: 0.03 },
      rear: { r: 0.06, pin: 0.04, lift: 0.03 },
    },
    { under: [RUBBER, 'matte'], sill: [TRIM, 'plastic'], body: paint(body), stripe: paint(second, 0.04), edge: paint(body), roof: ['#2a2d33', 'matte'] },
  );
  b.add(G.box(0.2, 0.09, 0.42), '#4a3a30', { at: [-0.3, 0.38, 0], mat: 'plastic' }); // bench
  b.add(G.box(0.05, 0.2, 0.42), '#4a3a30', { at: [-0.42, 0.44, 0], mat: 'plastic' });
  // rear wall and roof with a bright valance
  b.add(G.box(0.025, 0.3, hw * 2 - 0.02), darken(canopy, 0.1), { at: [-0.515, 0.5, 0], mat: 'matte', to: canopy });
  b.add(G.box(0.006, 0.1, 0.26), GLASS, { at: [-0.53, 0.53, 0], mat: 'glass' });
  const rst = slabBody(
    b,
    { x0: -0.56, x1: 0.33, hw: hw + 0.012, yb: 0.615, yt: 0.665, r: 0.02, crown: 0.014, ys: [], names: ['body'], front: { r: 0.06, pin: 0.04, lift: 0.01 }, rear: { r: 0.05, pin: 0.03 } },
    { under: [darken(canopy, 0.35), 'cloth'], sill: [second, 'cloth'], body: [darken(canopy, 0.06), 'cloth'], edge: [canopy, 'cloth'], roof: [lighten(canopy, 0.06), 'cloth'] },
  );
  for (const x of [-0.3, -0.02]) topLine(b, rst, [x, -0.22], [x, 0.22], 0.014, darken(canopy, 0.22), 'cloth', 0.005);
  // striped vinyl
  for (const z of [-0.11, 0.11]) topLine(b, rst, [-0.5, z], [0.27, z], 0.055, second, 'cloth');
  for (const s of [1, -1]) {
    limb(b, [0.15, 0.34, s * (hw - 0.02)], [0.27, 0.63, s * (hw - 0.02)], 0.01, 0.01, '#30343a', 'metal', 4);
    limb(b, [-0.12, 0.34, s * (hw - 0.01)], [-0.12, 0.63, s * (hw - 0.01)], 0.009, 0.009, '#30343a', 'metal', 4);
    wheel(b, -0.34, s * (hw + 0.012), s, 0.095, 0.06, { style: 'bus', rim: '#8d949c', cap: SILVER });
    arch(b, -0.34, 0.095, s * (hw + 0.002), s, 0.115, 0.13);
    b.add(G.box(0.012, 0.04, 0.045), TAIL, { at: [-0.553, 0.3, s * 0.17], mat: lamp });
    b.add(G.box(0.012, 0.07, 0.07), '#1b1d21', { at: [-0.47, 0.085, s * (hw - 0.03)], mat: 'plastic' });
    // side curtain rolled up under the roof edge
    limb(b, [-0.5, 0.6, s * (hw + 0.004)], [0.2, 0.6, s * (hw + 0.004)], 0.014, 0.014, darken(canopy, 0.18), 'cloth', 5);
    // painted diamond and a door line on the tub
    const face = s > 0 ? 'zp' : 'zn';
    facePoly(b, face, [-0.02, 0.305, s * (hw + 0.0025)], [[-0.06, 0], [0, -0.04], [0.06, 0], [0, 0.04]], second, 'paint');
    facePoly(b, face, [-0.02, 0.305, s * (hw + 0.004)], [[-0.028, 0], [0, -0.019], [0.028, 0], [0, 0.019]], canopy === second ? '#2a2d33' : canopy, 'paint');
    sidePanel(b, -0.16, 0.24, s * (hw + 0.0025), 0.006, 0.2, darken(body, 0.5));
  }
  b.add(G.box(0.008, 0.04, 0.1), '#f4f4f0', { at: [-0.553, 0.22, 0], mat: 'plastic' });
  b.add(G.box(0.02, 0.022, 0.46), CHROME, { at: [-0.55, 0.15, 0], mat: 'chrome' });
  // luggage on the roof of some
  if (look.i % 5 === 3) {
    b.add(G.box(0.2, 0.07, 0.24), '#8a5a3c', { at: [-0.25, 0.715, 0.04], mat: 'matte', to: '#a8744f' });
    b.add(G.box(0.14, 0.05, 0.16), '#3f6f9a', { at: [-0.02, 0.705, -0.06], mat: 'matte' });
  }
  // passengers on the bench
  const riders = [[1, 0.1], [2, -0.1]].slice(0, look.i % 3);
  for (const [ci, z] of riders) smallFigure(b, -0.3, 0.465, z, 0.95, riderColours(look.i * 3 + ci), null);
  // driver on the front seat
  b.add(G.box(0.14, 0.05, 0.2), '#2a2420', { at: [0.02, 0.385, 0], mat: 'plastic' });
  const p = { hip: [0.02, 0.416], sh: [0.056, 0.528], head: [0.078, 0.552], hands: [0.3, 0.45, 0.11], helmet: look.i % 4 === 1 ? 'cap' : null, leg: 0.15, k: 0.86 };
  riderTop(b, p, c);
  return { geo: finish(b), decal: groundDecal(1.1, 0.5, night, { beam: 0.75, dark: 0.45 }) };
}

// ---------- registry ----------

const idx = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(v * n)));
// London drives on the left: the driver sits on the right
const isRhd = (theme) => !!(theme.bus && theme.bus.double);

// Two bogies, a bellows joint and a diamond pantograph above the lead car.
function buildTram({ body }, night) {
  const b = new Bake();
  const trim = night ? '#ffce27' : '#ffebc5';
  for (const sign of [-1, 1]) {
    const x = sign * 1.13;
    b.add(G.rbox(2.14, 0.69, 0.66, 0.095), body, { at: [x, 0.49, 0], mat: 'paint' });
    b.add(G.rbox(2.13, 0.38, 0.67, 0.06), trim, { at: [x, 0.595, 0] });
    b.add(G.rbox(2.16, 0.09, 0.7, 0.04), night ? '#41435a' : trim, { at: [x, 0.85, 0] });
    b.add(G.box(0.64, 0.05, 0.44), SILVER, { at: [x, 0.92, 0] });
    for (let j = -2; j <= 2; j++) b.add(G.box(0.033, 0.015, 0.404), TRIM, { at: [x + j * 0.099, 0.951, 0] });
    for (const side of [-1, 1]) {
      b.add(G.box(2.08, 0.061, 0.027), night ? body : '#f1c870', { at: [x, 0.332, side * 0.325] });
      b.add(G.box(2.095, 0.049, 0.022), TRIM, { at: [x, 0.17, side * 0.319] });
      b.add(G.box(2.107, 0.039, 0.029), trim, { at: [x, 0.805, side * 0.327] });
      for (let i = -3; i <= 3; i++) {
        const door = i === sign * 2;
        b.add(G.box(0.238, door ? 0.54 : 0.29, 0.018), night ? '#694037' : GLASS, {
          at: [x + i * 0.28, door ? 0.47 : 0.6, side * 0.34],
          mat: night ? 'lit' : 'glass',
        });
        if (door) b.add(G.box(0.025, 0.54, 0.023), trim, { at: [x + i * 0.28, 0.47, side * 0.35] });
        else if (side > 0) faceFigure(b, 'zp', [x + i * 0.28, 0.55, 0.355], 0.043, riderColours(i + 4), false);
      }
      for (const axle of [-0.61, 0.61])
        b.add(G.cyl(0.13, 0.13, 0.09, 12), TRIM, { at: [x + axle, 0.135, side * 0.23], rot: [Math.PI / 2, 0, 0] });
      b.add(G.box(0.024, 0.07, 0.09), HEAD, { at: [sign * 2.2, 0.32, side * 0.2], mat: 'glow' });
    }
    b.add(G.box(0.018, 0.29, 0.53), GLASS, { at: [sign * 2.2, 0.6, 0], mat: 'glass' });
  }
  b.add(G.box(0.14, 0.6, 0.61), TRIM, { at: [0, 0.49, 0] });
  for (let i = -2; i <= 2; i++) b.add(G.box(0.025, 0.656, 0.651), '#52535c', { at: [i * 0.049, 0.51, 0] });
  for (const side of [-1, 1]) {
    const elbow = [0.55 + side * 0.32, 1.084, 0];
    limb(b, [0.55, 0.89, 0], elbow, 0.02, 0.02, TRIM);
    limb(b, elbow, [0.55, 1.27, 0], 0.02, 0.02, TRIM);
  }
  b.add(G.box(0.065, 0.032, 0.54), TRIM, { at: [0.55, 1.27, 0] });
  return { geo: finish(b), decal: groundDecal(4.4, 0.66, night, { dark: 0.5 }) };
}

// Berlin's low-floor cars share a continuous window band. The two cabs
// taper towards the roof, leaving the full collision length at sill height.
function buildLongTram({ body }, night) {
  const b = new Bake();
  const black = '#161829',
    steel = '#515465';
  const panel = (x, y, z, w, h, d, color, mat = 'plastic') => b.add(G.box(w, h, d), color, { at: [x, y, z], mat });
  const cab = [
    [1.49, 0.17],
    [3.62, 0.17],
    [3.74, 0.22],
    [3.76, 0.34],
    [3.64, 0.91],
    [3.56, 1.015],
    [3.44, 1.045],
    [1.49, 1.045],
  ];
  panel(0, 0.15, 0, 7.21, 0.12, 0.6, TRIM);
  panel(0, 0.607, 0, 2.32, 0.95, 0.72, body, 'lit');
  for (const s of [-1, 1]) {
    b.add(
      G.extrude(
        cab.map(([x, y]) => [x * s, y]),
        0.72,
        { bevel: 0.04 }
      ),
      body,
      { mat: 'lit' }
    );
    // Curved windscreen, headlamps and the concertina between cars.
    const screen = [
      [3.789, 0.43],
      [3.684, 0.92],
      [3.6, 1.042],
      [3.46, 1.08],
    ];
    for (let i = 1; i < screen.length; i++) {
      const [x, y] = screen[i - 1],
        [u, v] = screen[i];
      b.add(G.box(0.02, Math.hypot(x - u, y - v) + 0.01, 0.603), black, {
        at: [(s * (x + u)) / 2, (y + v) / 2, 0],
        rot: [0, 0, s * Math.atan2(x - u, v - y)],
        mat: 'glass',
      });
    }
    const joint = s * 1.305;
    panel(joint, 0.6, 0, 0.306, 0.9, 0.66, black);
    for (let j = -2; j <= 2; j++) panel(joint + j * 0.056, 0.607, 0, 0.031, 0.946, 0.736, steel);
    for (const side of [-1, 1]) {
      panel(s * 3.783, 0.335, side * 0.239, 0.028, 0.074, 0.114, s > 0 ? HEAD : '#ff3925', 'glow');
      const face = side > 0 ? 'zp' : 'zn';
      facePoly(
        b,
        face,
        [0, 0, side * 0.363],
        [
          [3.31, 0.413],
          [3.724, 0.413],
          [3.614, 0.883],
          [3.546, 0.913],
          [3.31, 0.913],
        ].map(([x, y]) => [x * s * side, y]),
        black,
        'glass'
      );
      sidePanel(b, s * 3.243, 0.605, side * 0.363, 0.025, 0.89, TRIM);
      sidePanel(b, s * 3.705, 0.34, side * 0.363, 0.065, 0.056, s > 0 ? HEAD : '#ff4339', 'glow');
    }
  }
  for (const section of [-1, 0, 1]) {
    const x = section * 2.322,
      span = section ? 1.75 : 2.31;
    const roof = section * 2.468;
    panel(roof, 1.085, 0, 2.03, 0.038, 0.587, '#c6c8d5', 'lit');
    for (const offset of [-0.562, 0.562]) {
      const u = roof + offset;
      panel(u, 1.133, 0, 0.743, 0.068, 0.402, black);
      faceRect(b, 'yp', [u, 1.17, 0], -0.343, 0.343, -0.171, 0.171, steel);
      for (let j = -2; j <= 2; j++) faceRect(b, 'yp', [u + j * 0.108, 1.172, 0], -0.01, 0.01, -0.161, 0.161, '#888b99');
      b.add(G.cyl(0.125, 0.125, 0.59, 10), TRIM, { at: [u, 0.148, 0], rot: [Math.PI / 2, 0, 0] });
    }
    for (const s of [-1, 1]) {
      const strip = (u, y, w, h, color, depth = 0, mat) => sidePanel(b, u, y, s * (0.364 + depth), w, h, color, mat);
      strip(x, 0.662, span, 0.507, black);
      strip(x, 0.647, span - 0.08, 0.385, '#422c35', 0.002, 'lit');
      strip(x, 0.843, span - 0.084, 0.026, '#f9b854', 0.004, 'lit');
      strip(x, 0.275, span, 0.243, '#ffbd01', 0.002, 'lit');
      strip(x, 0.98, span, 0.115, '#ffbd01', 0.002, 'lit');
      const n = section ? 3 : 4,
        step = span / n;
      for (let j = 0; j < n; j++) {
        const u = x + (j - (n - 1) / 2) * step;
        if (s === 1)
          for (const k of [-1, 1]) {
            const index = 8 * (section + 1) + 2 * j + (k + 1) / 2,
              px = u + k * 0.138;
            const y = 0.647 + (index % 3) * 0.021;
            const shirt = ['#9a3646', '#5263a1', '#b56733', '#4e4073'][index % 4];
            facePoly(
              b,
              'zp',
              [px, 0, 0.37],
              [
                [-0.112, 0.459],
                [0.107, 0.459],
                [0.067, y - 0.058],
                [-0.062, y - 0.058],
              ],
              shirt,
              'lit'
            );
            facePoly(b, 'zp', [px, y, 0.372], ngon(0, 0, 0.066, 0.077, 8), index % 4 ? '#e9a055' : '#b97246', 'lit');
            facePoly(
              b,
              'zp',
              [px, y, 0.374],
              [
                [-0.07, 0.002],
                [0.067, 0.04],
                [0.05, 0.085],
                [-0.044, 0.084],
                [-0.069, 0.05],
              ],
              riderColours(index).hair
            );
          }
        if (j) strip(u - step / 2, 0.662, 0.043, 0.485, black, 0.014);
      }
      for (const edge of [-1, 1]) strip(x + edge * (section ? step * 0.5 : step), 0.59, 0.02, 0.908, black, 0.016);
    }
  }
  // Single-arm pantograph with two parallel struts and a contact shoe.
  for (const z of [-0.099, 0.099]) {
    const elbow = [-0.617, 1.361, z];
    limb(b, [-1.132, 1.12, z], elbow, 0.033, 0.033, black);
    limb(b, elbow, [-1.211, 1.623, z], 0.027, 0.027, black);
  }
  panel(-1.211, 1.633, 0, 0.079, 0.039, 0.55, TRIM);
  return { geo: finish(b), decal: groundDecal(7.6, 0.72, night, { dark: 0.6, beam: 0.82 }) };
}

const TYPES = {
  longTram: { look: (v, theme) => ({ body: theme.tram, key: theme.tram }), build: buildLongTram },
  tram: { look: (v, theme) => ({ body: theme.tram, key: theme.tram }), build: buildTram },
  car: {
    look(v, theme) {
      const ci = idx(v.variant, theme.cars.length);
      const style = pick(['hatch', 'saloon', 'suv', 'hatch', 'saloon'], sub(v.variant, 37.7));
      const body = theme.cars[ci];
      const dark = sub(v.variant, 91.3) > 0.6;
      const rhd = isRhd(theme);
      // roof kit and occupants follow from the look, so the cache does not grow
      const n = ci * 3 + { hatch: 0, saloon: 1, suv: 2 }[style] + (dark ? 2 : 0);
      const kit = style === 'suv' ? (n % 3 === 0 ? 1 : 0) : [0, 1, 0, 2, 1, 0][n % 6];
      return {
        key: style + ci + (dark ? 'k' : '') + (rhd ? 'r' : ''),
        style, body, rhd, kit, who: n, mate: n % 3 === 1, back: n % 4 === 2,
        rim: dark ? '#4a4f57' : SILVER, rimGap: dark ? '#1c1e22' : undefined, plate: rhd ? '#f2c230' : undefined,
      };
    },
    build: buildCar,
  },
  taxi: {
    look(v, theme) {
      const t = theme.taxi;
      const cab = t.body === '#17191d' && t.roof === t.body;
      const doorC = t.doors || t.body;
      const plain = !t.doors && !t.hood && t.roof === t.body;
      // lettering in whatever reads best on the doors
      const mark = cab ? null : luma(doorC) > 0.35 ? '#17191d' : luma(t.sign) > 0.45 ? t.sign : '#f4f1e8';
      return {
        key: [t.body, t.roof, t.doors, t.hood, t.sign].join(),
        style: cab ? 'cab' : 'saloon',
        body: t.body, roof: t.roof, doors: t.doors, hood: t.hood, sign: cab ? AMBER : t.sign,
        plate: cab ? '#f2c230' : undefined,
        mark, chequer: plain && !cab, rhd: cab || isRhd(theme), who: 6, back: true,
      };
    },
    build: buildCar,
  },
  beetle: {
    look(v, theme) {
      const list = theme.beetle || theme.cars;
      const ci = idx(v.variant, list.length);
      return { key: list[ci], style: 'beetle', body: list[ci], rim: '#efe9da', cap: CHROME, capMat: 'chrome', kit: ci % 4 === 2 ? 2 : 0, who: ci + 4, mate: ci % 2 === 0 };
    },
    build: buildCar,
  },
  van: {
    look(v, theme) {
      const t = theme.van;
      const windows = sub(v.variant, 13.7) < 0.7;
      const rack = sub(v.variant, 29.1) < 0.35;
      const rhd = isRhd(theme);
      return {
        key: [t.body, t.roof, t.stripe, windows, rack, rhd].join(), h: 0.95, windows, rack, body: t.body, roof: t.roof, stripes: [[0.302, 0.05, t.stripe]],
        rhd, who: windows ? 1 + (rack ? 3 : 0) : 4, mate: !windows, livery: [t.stripe, mix(t.stripe, '#20242a', 0.75)], plate: rhd ? '#f2c230' : undefined,
      };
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
    look(v, theme) {
      const ci = idx(v.variant, TRUCK_CABS.length);
      const bi = idx(sub(v.variant, 7), TRUCK_BOXES.length);
      const rhd = isRhd(theme);
      return {
        key: ci + '-' + bi + (rhd ? 'r' : ''), cab: TRUCK_CABS[ci], box: TRUCK_BOXES[bi], stripe: TRUCK_CABS[ci] === '#f4f4f4' ? '#2f7fc1' : TRUCK_CABS[ci],
        load: TRUCK_LOADS[bi], livery: bi === 0, who: ci + bi * 2, rhd,
      };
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
