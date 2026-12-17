// Shared 3D toolkit: materials, geometry helpers, a geometry baker and a few
// common props. Everything in the scene is built from this so that all cities,
// vehicles and characters share one look.
//
// Units: 1 unit = 1 grid cell. +x is right, +y is up, +z points at the camera.

import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../../vendor/RoundedBoxGeometry.js';

export { THREE };

// Shared materials. All take their colour from vertex colours, so any number
// of differently coloured parts can be merged into one draw call.
export const MAT = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }),
  flat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true }),
  paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35 }),
  glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.9 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.9 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }),
};

const _colors = new Map();
export function col(c) {
  if (c instanceof THREE.Color) return c;
  let v = _colors.get(c);
  if (!v) {
    v = new THREE.Color(c);
    _colors.set(c, v);
  }
  return v;
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- geometry helpers ----------
// Every helper returns a BufferGeometry. Pass { base: true } to sit the shape
// on y = 0 instead of centring it.

function based(g, h, o) {
  if (o && o.base) g.translate(0, h / 2, 0);
  return g;
}

export const G = {
  box: (w, h, d, o) => based(new THREE.BoxGeometry(w, h, d), h, o),
  rbox: (w, h, d, r = 0.05, o) => based(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), h, o),
  cyl: (rTop, rBottom, h, seg = 16, o) => based(new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1, !!(o && o.open)), h, o),
  cone: (r, h, seg = 16, o) => based(new THREE.ConeGeometry(r, h, seg), h, o),
  sphere: (r, ws = 16, hs = 12) => new THREE.SphereGeometry(r, ws, hs),
  ico: (r, detail = 1) => new THREE.IcosahedronGeometry(r, detail),
  // upper half of a sphere, flat side on y = 0
  dome: (r, ws = 20, hs = 10) => new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, 0, Math.PI / 2),
  torus: (R, r, rs = 8, ts = 32, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc),
  plane: (w, h) => new THREE.PlaneGeometry(w, h),
  // surface of revolution around the y axis from [[radius, y], ...]
  lathe: (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg),
  // 2D outline [[x, y], ...] in the XY plane, extruded along z and centred on z
  extrude(pts, depth, o = {}) {
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    if (o.holes) for (const h of o.holes) shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
    const bevel = o.bevel || 0;
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: depth - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: o.bevelSegments || 2,
      curveSegments: o.curveSegments || 12,
    });
    g.translate(0, 0, -(depth - bevel * 2) / 2);
    return g;
  },
  // gable roof: triangular section w wide and h tall, ridge running along z for d
  prism: (w, h, d) => G.extrude([[-w / 2, 0], [w / 2, 0], [0, h]], d),
  // four-sided pyramid on y = 0
  pyramid(w, h, d = w) {
    const g = new THREE.ConeGeometry(Math.SQRT1_2, h, 4, 1);
    g.rotateY(Math.PI / 4);
    g.scale(w, 1, d);
    g.translate(0, h / 2, 0);
    return g;
  },
  // round tube through 3D points [[x, y, z], ...]
  tube(pts, radius = 0.03, seg = 24, radial = 6) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(curve, seg, radius, radial, false);
  },
};

// ---------- baker ----------
// Collects coloured geometry and merges it into at most one mesh per material.
//
//   const b = new Bake();
//   b.add(G.box(1, 2, 1, { base: true }), '#d9b98a', { at: [0, 0, -3] });
//   b.add(G.cone(0.6, 1), '#b5533c', { at: [0, 2.5, -3], mat: 'matte' });
//   scene.add(b.build());
//
// Options: at [x,y,z], rot [x,y,z] (radians), scale (number or [x,y,z]),
// mat ('matte' | 'flat' | 'paint' | 'glass' | 'metal' | 'glow'),
// to (second colour: vertical gradient from `color` at the bottom to `to`).

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

export class Bake {
  constructor() {
    this.parts = {};
  }

  add(geo, color, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    const at = o.at || [0, 0, 0];
    const rot = o.rot || [0, 0, 0];
    const sc = o.scale === undefined ? [1, 1, 1] : typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : o.scale;
    _p.set(at[0], at[1], at[2]);
    _q.setFromEuler(_e.set(rot[0], rot[1], rot[2]));
    _s.set(sc[0], sc[1], sc[2]);
    g.applyMatrix4(_m.compose(_p, _q, _s));
    const pos = g.attributes.position;
    const n = pos.count;
    const colors = new Float32Array(n * 3);
    const c1 = col(color);
    if (o.to) {
      const c2 = col(o.to);
      g.computeBoundingBox();
      const y0 = g.boundingBox.min.y;
      const span = Math.max(1e-6, g.boundingBox.max.y - y0);
      for (let i = 0; i < n; i++) {
        const k = (pos.getY(i) - y0) / span;
        colors[i * 3] = c1.r + (c2.r - c1.r) * k;
        colors[i * 3 + 1] = c1.g + (c2.g - c1.g) * k;
        colors[i * 3 + 2] = c1.b + (c2.b - c1.b) * k;
      }
    } else {
      for (let i = 0; i < n; i++) {
        colors[i * 3] = c1.r;
        colors[i * 3 + 1] = c1.g;
        colors[i * 3 + 2] = c1.b;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = o.mat || 'matte';
    (this.parts[mat] || (this.parts[mat] = [])).push(g);
    return this;
  }

  // Builds a sub-assembly in its own frame and adds it here moved, turned or
  // scaled as a whole: b.sub({ at, rot, scale }, (part) => { part.add(...); }).
  sub(o, fn) {
    const inner = new Bake();
    fn(inner);
    const at = o.at || [0, 0, 0];
    const rot = o.rot || [0, 0, 0];
    const sc = o.scale === undefined ? [1, 1, 1] : typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : o.scale;
    _p.set(at[0], at[1], at[2]);
    _q.setFromEuler(_e.set(rot[0], rot[1], rot[2]));
    _s.set(sc[0], sc[1], sc[2]);
    _m.compose(_p, _q, _s);
    for (const [mat, list] of Object.entries(inner.parts)) {
      for (const g of list) {
        g.applyMatrix4(_m);
        (this.parts[mat] || (this.parts[mat] = [])).push(g);
      }
    }
    return this;
  }

  // Returns a Group holding one mesh per material used.
  build(o = {}) {
    const group = new THREE.Group();
    for (const [mat, list] of Object.entries(this.parts)) {
      if (!list.length) continue;
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      const mesh = new THREE.Mesh(merged, MAT[mat]);
      mesh.castShadow = o.castShadow !== false && mat !== 'glow';
      mesh.receiveShadow = o.receiveShadow !== false && mat !== 'glow';
      group.add(mesh);
    }
    this.parts = {};
    return group;
  }
}

// ---------- textures ----------

export function canvasTex(w, h, draw, o = {}) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (o.repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(o.repeat[0], o.repeat[1]);
  }
  return tex;
}

// A window-grid facade. Returns { map, emissiveMap } canvas textures that tile
// horizontally. litChance > 0 lights some windows for dusk and night scenes.
export function facadeTex(o = {}) {
  const cols = o.cols || 4;
  const rows = o.rows || 4;
  const W = 64 * cols;
  const H = 64 * rows;
  const rng = mulberry(o.seed || 1);
  const lit = [];
  for (let i = 0; i < cols * rows; i++) lit.push(rng() < (o.litChance || 0));
  const paint = (c, emissive) => {
    c.fillStyle = emissive ? '#000' : o.wall || '#d9c9b0';
    c.fillRect(0, 0, W, H);
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const x = k * 64 + 64 * (1 - (o.winW || 0.5)) / 2;
        const y = r * 64 + 64 * (1 - (o.winH || 0.6)) / 2;
        const ww = 64 * (o.winW || 0.5);
        const wh = 64 * (o.winH || 0.6);
        if (emissive) {
          if (lit[r * cols + k]) {
            c.fillStyle = o.lit || '#ffd58a';
            c.fillRect(x, y, ww, wh);
          }
          continue;
        }
        c.fillStyle = o.frame || 'rgba(255,255,255,0.75)';
        c.fillRect(x - 3, y - 3, ww + 6, wh + 6);
        c.fillStyle = lit[r * cols + k] ? o.lit || '#ffd58a' : o.glass || '#4a5d75';
        c.fillRect(x, y, ww, wh);
        c.fillStyle = 'rgba(255,255,255,0.18)';
        c.fillRect(x, y, ww, wh * 0.35);
        if (o.sill) {
          c.fillStyle = o.sill;
          c.fillRect(x - 5, y + wh + 3, ww + 10, 4);
        }
      }
      if (o.band) {
        c.fillStyle = o.band;
        c.fillRect(0, r * 64, W, 3);
      }
    }
  };
  const map = canvasTex(W, H, (c) => paint(c, false));
  map.wrapS = THREE.RepeatWrapping;
  const emissiveMap = o.litChance ? canvasTex(W, H, (c) => paint(c, true)) : null;
  if (emissiveMap) emissiveMap.wrapS = THREE.RepeatWrapping;
  return { map, emissiveMap };
}

// A box building with a facade on its four walls and a plain roof.
export function building(w, h, d, o = {}) {
  const tex = o.tex || facadeTex(o);
  const wall = new THREE.MeshStandardMaterial({
    map: tex.map,
    roughness: 0.9,
    emissiveMap: tex.emissiveMap || null,
    emissive: tex.emissiveMap ? new THREE.Color('#ffffff') : new THREE.Color('#000000'),
    emissiveIntensity: tex.emissiveMap ? 1.4 : 0,
  });
  const roof = new THREE.MeshStandardMaterial({ color: o.roof || '#8a8f96', roughness: 0.9 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [wall, wall, roof, roof, wall, wall]);
  mesh.position.y = h / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const g = new THREE.Group();
  g.add(mesh);
  return g;
}

// ---------- common props (add into a Bake) ----------

export const PROPS = {
  // kinds: 'round' | 'poplar' | 'palm' | 'pine' (umbrella pine) | 'cypress' | 'blossom'
  tree(b, x, z, o = {}) {
    const kind = o.kind || 'round';
    const s = o.scale || 1;
    const y = o.y || 0;
    const leaf = o.leaf || '#4f8f4a';
    const leaf2 = o.leaf2 || '#7fb85e';
    const trunk = o.trunk || '#6b4a32';
    if (kind === 'palm') {
      const h = 1.5 * s;
      b.add(G.cyl(0.035 * s, 0.06 * s, h, 6, { base: true }), '#8a6a48', { at: [x, y, z], rot: [0, 0, 0.06] });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        b.add(G.cone(0.09 * s, 0.75 * s, 4), leaf, {
          at: [x - 0.09 * s + Math.cos(a) * 0.28 * s, y + h - 0.05 * s, z + Math.sin(a) * 0.28 * s],
          rot: [Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9],
          scale: [1, 1, 0.35],
          to: leaf2,
          mat: 'flat',
        });
      }
      return;
    }
    if (kind === 'pine') {
      const h = 1.7 * s;
      b.add(G.cyl(0.04 * s, 0.06 * s, h, 6, { base: true }), trunk, { at: [x, y, z] });
      b.add(G.ico(0.55 * s, 1), leaf, { at: [x, y + h + 0.05 * s, z], scale: [1, 0.36, 1], to: leaf2, mat: 'flat' });
      b.add(G.ico(0.34 * s, 1), leaf, { at: [x + 0.3 * s, y + h + 0.16 * s, z + 0.1 * s], scale: [1, 0.4, 1], to: leaf2, mat: 'flat' });
      return;
    }
    if (kind === 'cypress' || kind === 'poplar') {
      const h = (kind === 'cypress' ? 1.5 : 1.7) * s;
      b.add(G.cyl(0.03 * s, 0.04 * s, 0.3 * s, 6, { base: true }), trunk, { at: [x, y, z] });
      b.add(G.ico(0.5, 1), leaf, { at: [x, y + 0.25 * s + h / 2, z], scale: [0.36 * s, h, 0.36 * s], to: leaf2, mat: 'flat' });
      return;
    }
    const h = 0.55 * s;
    b.add(G.cyl(0.04 * s, 0.055 * s, h, 6, { base: true }), trunk, { at: [x, y, z] });
    b.add(G.ico(0.38 * s, 1), leaf, { at: [x, y + h + 0.26 * s, z], to: leaf2, mat: 'flat' });
    b.add(G.ico(0.26 * s, 1), leaf, { at: [x + 0.22 * s, y + h + 0.12 * s, z + 0.1 * s], to: leaf2, mat: 'flat' });
    b.add(G.ico(0.24 * s, 1), leaf, { at: [x - 0.2 * s, y + h + 0.1 * s, z - 0.08 * s], to: leaf2, mat: 'flat' });
  },

  lamp(b, x, z, o = {}) {
    const y = o.y || 0;
    const h = o.h || 1.15;
    const c = o.color || '#2f3640';
    b.add(G.cyl(0.018, 0.028, h, 6, { base: true }), c, { at: [x, y, z], mat: 'metal' });
    b.add(G.cyl(0.05, 0.035, 0.05, 8, { base: true }), c, { at: [x, y + h, z], mat: 'metal' });
    b.add(G.sphere(0.065, 10, 8), o.light || '#fff1c4', { at: [x, y + h + 0.1, z], mat: 'glow' });
  },

  bollard(b, x, z, o = {}) {
    b.add(G.cyl(0.04, 0.05, 0.28, 8, { base: true }), o.color || '#39424d', { at: [x, o.y || 0, z], mat: 'metal' });
    b.add(G.sphere(0.05, 8, 6), o.color || '#39424d', { at: [x, (o.y || 0) + 0.29, z], mat: 'metal' });
  },

  bench(b, x, z, o = {}) {
    const y = o.y || 0;
    const r = o.rot || 0;
    const wood = o.color || '#8a5a3c';
    const place = (dx, dy, dz) => [x + dx * Math.cos(r) + dz * Math.sin(r), y + dy, z - dx * Math.sin(r) + dz * Math.cos(r)];
    b.add(G.box(0.7, 0.04, 0.2), wood, { at: place(0, 0.2, 0), rot: [0, r, 0] });
    b.add(G.box(0.7, 0.16, 0.03), wood, { at: place(0, 0.34, -0.1), rot: [0, r, 0] });
    b.add(G.box(0.04, 0.2, 0.2, { base: true }), '#2f3640', { at: place(-0.3, 0, 0), rot: [0, r, 0] });
    b.add(G.box(0.04, 0.2, 0.2, { base: true }), '#2f3640', { at: place(0.3, 0, 0), rot: [0, r, 0] });
  },
};

// A flag on a pole. `draw(ctx, w, h)` paints the flag. Returns a Group whose
// userData.update(t) makes the cloth ripple.
export function flag(draw, o = {}) {
  const h = o.h || 1.6;
  const fw = o.w || 0.55;
  const fh = o.fh || fw * 0.62;
  const g = new THREE.Group();
  const b = new Bake();
  b.add(G.cyl(0.015, 0.02, h, 6, { base: true }), '#e8e8e8', { mat: 'metal' });
  b.add(G.sphere(0.03, 8, 6), '#e2b84a', { at: [0, h + 0.02, 0], mat: 'metal' });
  g.add(b.build());
  const geo = new THREE.PlaneGeometry(fw, fh, 10, 1);
  geo.translate(fw / 2 + 0.01, h - fh / 2 - 0.02, 0);
  const base = geo.attributes.position.array.slice();
  const cloth = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ map: canvasTex(128, 80, draw), side: THREE.DoubleSide, roughness: 0.8 }),
  );
  cloth.castShadow = true;
  g.add(cloth);
  g.userData.update = (t) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3];
      p.setZ(i, Math.sin(x * 9 - t * 5) * 0.035 * (x / fw));
    }
    p.needsUpdate = true;
  };
  return g;
}
