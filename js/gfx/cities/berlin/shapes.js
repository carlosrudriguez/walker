/**
 * Building blocks for Berlin at dusk: stone lit from below by floodlights,
 * windows with their lamps on, and swept shapes for the bronze figures.
 * Uses kit.js geometry, the sculpting helpers in ../rio/shapes.js and box()
 * from ../streets.js. Everything is added to a Bake.
 */
import { THREE, G, col } from '../../kit.js';
import { addRaw, archPane, loft, pane } from '../rio/shapes.js';
import { box } from '../streets.js';

export const STONE = '#a88c74',
  STONE_LIGHT = '#dcc3a0',
  TRIM = '#fdecb9',
  SLATE = '#454b68',
  SLATE_LIGHT = '#7f88ac',
  ZINC = '#5877a8',
  DARK = '#37354a';

// Floodlit stone. Its light is painted into the vertex colours: `low` where the
// lamps shine, `high` at the top, shaded by the direction each facet faces.
const LIGHT = new THREE.Vector3(-0.42, 0.25, 0.87).normalize();
export function uplit(b, geometry, low, high, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], range, bend = 0.75, depth = 0.5 } = {}) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
  g.computeBoundingBox();
  const [y0, y1] = range || [g.boundingBox.min.y, g.boundingBox.max.y];
  const p = g.attributes.position,
    n = g.attributes.normal,
    colours = new Float32Array(p.count * 3),
    c = new THREE.Color(),
    normal = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const k = Math.pow(Math.max(0, Math.min(1, (p.getY(i) - y0) / (y1 - y0))), bend);
    normal.fromBufferAttribute(n, i);
    c.copy(col(low)).lerp(col(high), k).multiplyScalar(1 - depth + depth * Math.max(0, normal.dot(LIGHT)));
    c.toArray(colours, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  addRaw(b, g, 'glow');
}

// A window facing +z, centred on x and standing on y. Lit ones glow, dark ones
// reflect the evening sky. `cols` and `rows` count the panes.
export function window_(b, x, y, z, w, h, { arch = false, lit = true, cols = 2, rows = 2, frame = DARK, surround = TRIM, sill = true } = {}) {
  const shape = (u, v) => (arch ? archPane(u, v) : pane(u, v));
  const place = (v, dz) => [x, arch ? y : y + v / 2, z + dz];
  if (surround) b.add(shape(w + 0.05, h + 0.035), surround, { at: place(h + 0.035, 0.004) });
  b.add(shape(w, h), frame, { at: place(h, 0.008) });
  const e = Math.min(0.014, w * 0.1);
  const glass = shape(w - e, h - e);
  if (lit) b.add(glass, '#ffab1f', { at: place(h - e, 0.012), to: '#fff08c', mat: 'glow' });
  else b.add(glass, '#4b4a68', { at: place(h - e, 0.012), to: '#7a76a4' });
  const bar = Math.max(0.007, w * 0.05);
  for (let i = 1; i < cols; i++) b.add(pane(bar, h * (arch ? 0.94 : 0.98)), frame, { at: [x + (i / cols - 0.5) * w, y + h * 0.48, z + 0.017] });
  for (let i = 1; i < rows; i++) b.add(pane(w * 0.96, bar), frame, { at: [x, y + (h * i) / rows, z + 0.017] });
  if (sill && surround) box(b, surround, x, y - 0.012, z + 0.02, w + 0.07, 0.022, 0.045);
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

// Standing-seam sheet roof between two lines: [x0, x1] at (y0, z0), [u0, u1] at (y1, z1).
export function sheet(b, [x0, x1], [y0, z0], [u0, u1], [y1, z1], low, high, seams = 10) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, z0, x1, y0, z0, u1, y1, z1, x0, y0, z0, u1, y1, z1, u0, y1, z1], 3));
  b.add(g, low, { to: high });
  for (let i = 0; i <= seams; i++) {
    const k = i / seams;
    b.add(G.tube([[x0 + (x1 - x0) * k, y0 + 0.006, z0], [u0 + (u1 - u0) * k, y1 + 0.006, z1]], 0.008, 1, 4), high);
  }
}

