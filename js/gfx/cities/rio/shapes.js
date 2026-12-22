/**
 * Sculpting helpers for the Rio skyline: rocky or wooded hills with their own
 * colour per facet, soft foliage clumps and flat faces for windows.
 * Depends only on the shared toolkit in kit.js. Every helper adds to a Bake,
 * so a whole hillside still ends up in one draw call per material.
 */
import { THREE, G, col, mulberry } from '../../kit.js';

// Straight-line interpolation through [[t, value], ...].
export function curve(points) {
  return (t) => {
    for (let i = 1; i < points.length; i++) {
      const [t0, a] = points[i - 1],
        [t1, b] = points[i];
      if (t <= t1) return a + ((b - a) * Math.max(0, t - t0)) / (t1 - t0);
    }
    return points[points.length - 1][1];
  };
}

export const mix = (a, b, k) => col(a).clone().lerp(col(b), Math.max(0, Math.min(1, k)));

// Add geometry that already carries its own vertex colours.
export function addRaw(b, geometry, mat = 'matte') {
  (b.parts[mat] || (b.parts[mat] = [])).push(geometry);
}

// Smooth, repeatable roughness around a hill.
const bumps = (a, v, seed) =>
  0.5 * Math.sin(a * 3.1 + seed) + 0.32 * Math.sin(a * 6.7 + v * 5 + seed * 2.3) + 0.18 * Math.sin(a * 13 - v * 11 + seed * 4.1);

// A hill seen from the front. `profile(v)` gives its half-width from the foot
// (v = 0) to the top (v = 1), `paint(a, v, rand)` the colour of each facet.
// Angle 0 faces the camera. Returns a function that finds points on the surface.
export function hill(b, o) {
  const { x, z, rx, rz, h, profile, seed = 1, rough = 0.07, lean = 0, rings = 12, sides = 28, paint } = o;
  const rand = mulberry(seed * 97 + 5);
  const surface = (a, v, lift = 0) => {
    const r = profile(v) * (1 + rough * bumps(a, v, seed)) + lift;
    return [x + lean * v + rx * r * Math.sin(a), h * v, z + rz * r * Math.cos(a)];
  };
  const grid = [];
  for (let i = 0; i <= rings; i++) {
    const row = [];
    for (let j = 0; j <= sides; j++) {
      const inner = i && i < rings && j && j < sides ? 1 : 0;
      const a = -1.9 + (3.8 * (j + inner * (rand() - 0.5) * 0.7)) / sides;
      row.push(surface(a, (i + inner * (rand() - 0.5) * 0.6) / rings));
    }
    grid.push(row);
  }
  const pos = [],
    colours = [];
  const face = (p, q, r, a, v) => {
    pos.push(...p, ...q, ...r);
    const c = paint(a, v, rand);
    for (let k = 0; k < 3; k++) colours.push(c.r, c.g, c.b);
  };
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sides; j++) {
      const a = -1.9 + (3.8 * (j + 0.5)) / sides,
        v = (i + 0.5) / rings;
      const p = grid[i][j],
        q = grid[i][j + 1],
        r = grid[i + 1][j + 1],
        s = grid[i + 1][j];
      face(p, q, r, a, v);
      face(p, r, s, a, v);
    }
  }
  const top = [x + lean, h * 1.015, z];
  for (let j = 0; j < sides; j++) face(grid[rings][j], grid[rings][j + 1], top, 0, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(b, g);
  return surface;
}

// Granite with long weathered streaks running down the face.
export const granite = (dark, light) => (a, v, rand) => {
  const streak = 0.5 + 0.34 * Math.sin(a * 9 + Math.sin(v * 5) * 0.7) + 0.2 * Math.sin(a * 23 + 2);
  return mix(dark, light, streak * 0.75 + rand() * 0.36);
};
export const turf = (dark, light) => (a, v, rand) => mix(dark, light, v * 0.5 + rand() * 0.5);

// Skin a closed tube through rings of points, each with the same count.
// Smooth normals, so shallow displacements read as carved folds.
export function loft(rings) {
  const n = rings[0].length,
    pos = rings.flat(2),
    index = [];
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j,
        b = i * n + ((j + 1) % n);
      index.push(a, b, b + n, a, b + n, a + n);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// ---------- foliage ----------
// Four lumpy balls, each used at many sizes.
const lumps = [1, 2, 3, 4].map((seed) => {
  const g = G.ico(1, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const k = 1 + 0.13 * Math.sin(x * 5 + seed * 2) + 0.1 * Math.sin(y * 7 + z * 4 + seed);
    p.setXYZ(i, x * k, y * k * 0.86, z * k);
  }
  g.computeVertexNormals();
  // Round the facets off part of the way: soft clumps with a hand-cut edge.
  const m = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize().multiplyScalar(2).add(new THREE.Vector3().fromBufferAttribute(m, i)).normalize();
    m.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
});
const LEAVES = {
  lime: [['#3f7a1c', '#a5cf35'], ['#4c861d', '#bcd944'], ['#37701d', '#93c233']],
  mid: [['#22591f', '#6fa92f'], ['#2a6424', '#84b838'], ['#1d5222', '#5b9a33']],
  deep: [['#123f22', '#3f7f33'], ['#174a27', '#4e8d38'], ['#0f3a22', '#357338']],
};
export function leaves(b, x, y, z, r, rand, tone = 'mid') {
  const [dark, light] = LEAVES[tone][Math.floor(rand() * 3)];
  b.add(lumps[Math.floor(rand() * 4)], dark, {
    at: [x, y, z],
    rot: [0, rand() * 6.28, 0],
    scale: [r * (0.9 + rand() * 0.35), r * (0.8 + rand() * 0.3), r],
    to: light,
  });
}

// ---------- flat faces for doors and windows, facing +z ----------
export const pane = (w, h) => G.plane(w, h);
// Round-headed opening standing on y = 0.
export function archPane(w, h) {
  const r = w / 2,
    s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(r, 0);
  s.lineTo(r, h - r);
  s.absarc(0, h - r, r, 0, Math.PI, false);
  return new THREE.ShapeGeometry(s, 5);
}

// A leaning skyline faces the sun squarely, which bleaches pale colours.
// Deepen them once, after baking, so that the palettes can stay natural.
export function grade(object, warmth = [0.97, 0.89, 0.81]) {
  object.traverse((part) => {
    const colour = part.geometry?.attributes.color;
    if (!colour || part.material.map) return;
    const c = colour.array;
    for (let i = 0; i < c.length; i++) c[i] = warmth[i % 3] * Math.pow(c[i], 1.32);
  });
}
