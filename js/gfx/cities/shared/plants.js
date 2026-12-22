/**
 * Planting for temperate cities: limes and chestnuts with boughs, layered crowns
 * and loose leaves at the edge, lighter trees for the distance, poplars,
 * cypresses, shrubs, ivy for old walls, flower beds and tufts of grass. Crowns
 * wear the leaf skin of ./skins.js. Uses kit.js and ./shapes.js; everything is
 * added to a Bake. Elms and round limes are in ./trees.js, palms in ./palms.js.
 */
import { THREE, G } from '../../kit.js';
import { addRaw, mix } from './shapes.js';
import { clad } from './skins.js';

export const FRESH = [['#649632', '#b7cd64'], ['#6e9e38', '#c1d56e'], ['#588a34', '#a6c158']],
  MID = [['#3f7238', '#86ad50'], ['#487a3a', '#92b658'], ['#38683a', '#789f4c']],
  DEEP = [['#2c5640', '#5f8a50'], ['#325e42', '#6a9456'], ['#284e3e', '#547e4c']];
const BARK = '#5a3c28',
  BARK_LIGHT = '#93694a';

// Uneven, faceted clumps of foliage.
const clumps = [2, 5, 9, 13].map((seed) => {
  const g = G.ico(1, 1).toNonIndexed(),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)],
      k = 1 + 0.13 * Math.sin(x * 5 + seed) * Math.cos(y * 4 + z * 3 + seed) + 0.06 * Math.sin(y * 9 + seed);
    p.setXYZ(i, x * k, y * k * (y < 0 ? 0.8 : 1), z * k);
  }
  g.computeVertexNormals();
  return g;
});
const any = (list, rand) => list[Math.floor(rand() * list.length)];

export function clump(b, x, y, z, r, tones, rand, tall = 1) {
  const [low, high] = any(tones, rand);
  clad(b, 'leaf', any(clumps, rand), low, { at: [x, y, z], rot: [0, rand() * 6.3, 0], scale: [r, r * tall, r], to: high });
}

// Single leaves that break up the outline, one triangle each.
export function loose(b, spots, n, size, tones, rand) {
  const pos = [],
    colours = [];
  for (let i = 0; i < n; i++) {
    const [x, y, z, r, tall = 1] = any(spots, rand),
      a = rand() * 6.3,
      e = Math.asin(rand() * 1.7 - 0.7),
      d = r * (1.0 + rand() * 0.1),
      [px, py, pz] = [x + d * Math.cos(e) * Math.sin(a), y + d * tall * Math.sin(e), z + d * Math.cos(e) * Math.cos(a)];
    if (Math.cos(a) < -0.4) continue;
    const t = rand() * 6.3,
      c = mix(...any(tones, rand), 0.55 + rand() * 0.45);
    for (const k of [0, 2.3, 4.0]) {
      pos.push(px + size * Math.cos(t + k), py + size * Math.sin(t + k), pz + size * 0.5 * Math.sin(k));
      colours.push(c.r, c.g, c.b);
    }
  }
  if (!pos.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => [0.35, 0.6, 0.72][i % 3]), 3));
  orient(g);
  addRaw(b, g);
}

// Turn every triangle to face the viewer (+z).
function orient(g) {
  const a = g.attributes.position.array;
  for (let i = 0; i < a.length; i += 9)
    if ((a[i + 3] - a[i]) * (a[i + 7] - a[i + 1]) < (a[i + 4] - a[i + 1]) * (a[i + 6] - a[i])) for (let k = 0; k < 3; k++) [a[i + 3 + k], a[i + 6 + k]] = [a[i + 6 + k], a[i + 3 + k]];
}

export function bough(b, from, to, r0, r1, sides = 5, [low, high] = [BARK, BARK_LIGHT]) {
  const a = new THREE.Vector3(...from),
    v = new THREE.Vector3(...to).sub(a),
    g = G.cyl(r1, r0, v.length(), sides, { base: true, open: true });
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()));
  b.add(g, low, { at: from, rot: [e.x, e.y, e.z], to: high });
}

/**
 * A street tree about `s` units tall. `kind` 'lime' is upright and rounded,
 * 'chestnut' broader and in flower. `bed` adds a stone-edged circle of grass.
 */
export function tree(b, x, y, z, s, rand, { crown = FRESH, kind = 'lime', bed = false } = {}) {
  const wide = kind === 'chestnut' ? 1.22 : 1;
  if (bed) {
    b.add(G.cyl(0.17 * s, 0.18 * s, 0.028, 14, { base: true }), '#d8c9b6', { at: [x, y, z], to: '#efe4d4' });
    b.add(G.cyl(0.15 * s, 0.15 * s, 0.036, 12, { base: true }), '#4f8a30', { at: [x, y, z], to: '#86b848' });
  }
  bough(b, [x, y - 0.02, z], [x + 0.012 * s, y + 0.46 * s, z], 0.05 * s, 0.03 * s, 7);
  for (const e of [-1, 1]) bough(b, [x + 0.01 * s, y + (0.3 + 0.05 * e) * s, z], [x + e * 0.14 * wide * s, y + 0.55 * s, z + 0.05 * s], 0.022 * s, 0.012 * s, 4);
  const spots = [[0, 0.9, -0.02, 0.17, 1.1]];
  const turn = rand() * 6;
  for (let i = 0; i < 4; i++) {
    const a = turn + i * 1.57;
    spots.push([0.15 * wide * Math.cos(a), 0.68 + 0.05 * Math.sin(i * 2.4), 0.13 * wide * Math.sin(a), (0.165 + rand() * 0.02) * (wide * 0.5 + 0.5), 1]);
  }
  spots.push([0.03, 0.72, 0.14, 0.135, 0.9]);
  const placed = spots.map(([u, v, w, r, tall]) => [x + u * s, y + v * s, z + w * s, r * s, tall]);
  for (const [u, v, w, r, tall] of placed) clump(b, u, v, w, r, crown, rand, tall);
  loose(b, placed, 44, 0.02 * s + 0.004, crown, rand);
  if (kind === 'chestnut')
    for (const [u, v, w, r] of placed)
      for (let i = 0; i < 3; i++) {
        const a = -0.9 + rand() * 1.8;
        b.add(G.cone(0.012, 0.055, 4), i % 2 ? '#fff0e4' : '#f4c0b8', { at: [u + r * 0.85 * Math.sin(a), v + r * (0.35 + rand() * 0.45), w + r * 0.8 * Math.cos(a)], to: '#fffaf4' });
      }
}

// Three crowns on a trunk, for the hill and the streets behind.
export function farTree(b, x, y, z, s, rand, crown) {
  bough(b, [x, y - 0.03, z], [x, y + 0.5 * s, z], 0.044 * s, 0.026 * s);
  const flip = rand() < 0.5 ? 1 : -1;
  const spots = [[0.02, 0.8, -0.03, 0.24], [0.14, 0.62, 0.05, 0.2], [-0.14, 0.6, 0.08, 0.19]].map(([u, v, w, r]) => [x + flip * u * s, y + v * s, z + w * s, r * s, 1.14]);
  for (const [u, v, w, r, tall] of spots) clump(b, u, v, w, r, crown, rand, tall);
  loose(b, spots, 26, 0.02 * s + 0.004, crown, rand);
}

export function poplar(b, x, y, z, s, rand) {
  bough(b, [x, y, z], [x, y + 0.3 * s, z], 0.036 * s, 0.026 * s);
  const spots = [[0.45, 0.16], [0.75, 0.15], [1.02, 0.11]].map(([v, r]) => [x + (rand() - 0.5) * 0.03, y + v * s, z, r * s, 1.7]);
  for (const [u, v, w, r, tall] of spots) clump(b, u, v, w, r, DEEP, rand, tall);
  loose(b, spots, 16, 0.02 * s, MID, rand);
}

export function cypress(b, x, y, z, s) {
  const pts = [[0.02, 0], [0.13, 0.12], [0.155, 0.34], [0.12, 0.72], [0.06, 1.05], [0, 1.24]].map(([r, v]) => [r * s, v * s]);
  const g = G.lathe(pts, 9);
  g.rotateY(x * 3);
  clad(b, 'leaf', g, '#264a3a', { at: [x, y, z], to: '#5c8656' });
}

export function shrub(b, x, y, z, s, rand, tones = MID) {
  clump(b, x, y + s * 0.5, z, s, tones, rand, 0.8);
}

// Ivy climbing a wall that faces +z: wandering stems and overlapping leaves,
// in the wall's own frame. `w` and `h` are its spread and height above y.
export function ivy(b, x, y, z, w, h, rand) {
  const pos = [],
    colours = [],
    stems = Array.from({ length: Math.max(3, Math.round(w / 0.09)) }, () => [(rand() - 0.5) * w * 0.7, 0.55 + rand() * 0.45, rand() * 6.3]);
  const leaf = (u, v, lift, s, tone) => {
    const t = rand() * 6.3;
    for (const k of [0, 2.2, 4.1]) {
      pos.push(u + s * Math.cos(t + k), v + s * Math.sin(t + k), z + lift);
      colours.push(tone.r, tone.g, tone.b);
    }
  };
  for (const [u, tall, bend] of stems) {
    const top = tall * h,
      n = Math.round(top / 0.0065);
    for (let i = 0; i < n; i++) {
      const k = i / n,
        spread = 0.075 * (1 - k * 0.7),
        lift = 0.006 + rand() * 0.03;
      leaf(x + u + 0.05 * Math.sin(k * 5 + bend) + (rand() + rand() - 1) * spread, y + k * top, lift, 0.017 + rand() * 0.011, mix('#2c5434', '#92b04e', lift * 16 + rand() * 0.45));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => [0, 0.35, 0.94][i % 3]), 3));
  orient(g);
  addRaw(b, g);
}

// A bed of flowers in rows, edged with low box.
export function flowers(b, x, y, z, w, d, rand, tones = ['#e2574c', '#f6c14a', '#fff4e4', '#d8709a']) {
  b.add(G.box(w, 0.04, d, { base: true }), '#3f7030', { at: [x, y, z], to: '#6a9a40' });
  const n = Math.round((w * d) / 0.0045);
  const pos = [],
    colours = [];
  for (let i = 0; i < n; i++) {
    const [u, v] = [x + (rand() - 0.5) * (w - 0.03), z + (rand() - 0.5) * (d - 0.03)],
      c = mix(tones[Math.floor(((u - x) / w + 0.5) * tones.length * 0.999)], '#ffffff', rand() * 0.2),
      r = 0.014 + rand() * 0.008,
      top = y + 0.05 + rand() * 0.02;
    for (const [a, e] of [[-r, 0], [r, 0], [0, r * 2]]) {
      pos.push(u + a, top + e, v);
      colours.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => [0, 0.7, 0.71][i % 3]), 3));
  addRaw(b, g);
}

// Blades of grass and daisies scattered over a lawn; `height(x, z)` seats them.
export function meadow(b, [x0, x1], [z0, z1], n, height, rand) {
  const pos = [],
    colours = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = [x0 + rand() * (x1 - x0), z0 + rand() * (z1 - z0)],
      y = height(x, z);
    if (Math.abs(height(x, z + 0.12) - y) > 0.1) continue; // not on a step
    const daisy = rand() < 0.12,
      c = daisy ? mix('#fff8e6', '#ffd86a', rand()) : mix('#4c8432', '#b4cc5e', rand());
    for (let k = 0; k < (daisy ? 1 : 3); k++) {
      const u = x + (k - 1) * 0.014,
        s = daisy ? 0.018 : 0.035 + rand() * 0.035;
      pos.push(u - 0.007, y, z, u + 0.007, y, z, u + (k - 1) * 0.012, y + s, z);
      for (let j = 0; j < 3; j++) colours.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => [0, 0.8, 0.6][i % 3]), 3));
  addRaw(b, g);
}
