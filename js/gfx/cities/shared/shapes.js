/**
 * Sculpting helpers for the 3D skylines: colours that vary per facet, rocky or
 * wooded hills, skins through rings of points, swept limbs, fluted shafts and
 * flat faces for doors and windows. Depends only on the shared toolkit in
 * kit.js. What is added to a Bake still ends up in one draw call per material.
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
// Angle 0 faces the camera. `add(b, geometry)` may give the ground a skin of its own.
// Returns a function that finds points on the surface.
export function hill(b, o) {
  const { x, z, rx, rz, h, profile, seed = 1, rough = 0.07, lean = 0, rings = 12, sides = 28, paint, add = addRaw } = o;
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
  add(b, g);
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

// A smooth limb through [x, y, z, across, along] points, closed at both ends.
export function sweep(points, sides = 8) {
  const at = points.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    n = at.length;
  const run = at[n - 1].clone().sub(at[0]).normalize();
  const ref = Math.abs(run.z) < 0.75 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const rings = at.map((p, i) => {
    const t = at[Math.min(n - 1, i + 1)].clone().sub(at[Math.max(0, i - 1)]).normalize(),
      u = ref.clone().cross(t).normalize(),
      v = t.clone().cross(u);
    const [, , , ru, rv = ru] = points[i];
    return Array.from({ length: sides }, (_, j) => {
      const a = (j / sides) * Math.PI * 2;
      return p.clone().addScaledVector(u, ru * Math.cos(a)).addScaledVector(v, rv * Math.sin(a)).toArray();
    });
  });
  const cap = (p) => Array.from({ length: sides }, () => p.toArray());
  return loft([cap(at[0]), ...rings, cap(at[n - 1])]);
}

// A fluted Doric or Corinthian shaft standing on y = 0.
export function shaft(r, top, h, flutes = 18) {
  const g = new THREE.CylinderGeometry(top, r, h, flutes * 2, 1, true),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if ((i % (flutes * 2 + 1)) % 2) p.setXYZ(i, p.getX(i) * 0.9, p.getY(i), p.getZ(i) * 0.9);
  g.translate(0, h / 2, 0);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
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
