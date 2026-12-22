/**
 * The planting of the Quebrada de Armendariz: agaves, grasses, creeping mounds,
 * drifts of flowers, cacti, prickly pears, boulders and small pepper trees, all of
 * the dry coast and all cheap to draw. A Growth collects their triangles with a
 * colour at every corner and hands them to a Bake as one part. ./ravine.js plants
 * the terraces with them and ./verge.js the edges of the avenue. Uses kit.js.
 */
import { THREE, G } from '../../kit.js';
import { addRaw, mix } from '../shared/shapes.js';
import { lerp, pick, rod } from './forms.js';

const TAU = Math.PI * 2,
  AGAVE = [['#4f8468', '#a9d0ac'], ['#5c8c78', '#bcdcc4'], ['#6c8c48', '#cadc88']],
  GRASS = [['#7c8a34', '#dccf7c'], ['#64882c', '#bcd25c'], ['#8c8440', '#ecdc9c']],
  MOUND = [['#44802e', '#94cc50'], ['#54882e', '#b0dc5c'], ['#64924e', '#bcd88c'], ['#387440', '#7cbc58']],
  CACTUS = ['#2f6a44', '#7cb068'];
export const DRIFTS = [['#c23ab0', '#e874d0'], ['#ffb01e', '#ffd95a'], ['#f0523a', '#ff8a5c'], ['#7e5cd0', '#b09af0'], ['#fff4e0', '#ffffff']];

// Towards the camera, from every place it can take before the field and the skyline.
const VIEWS = [-0.75, 0.75].flatMap((x) => [0.1, 1.5].map((y) => new THREE.Vector3(x, y, 1)));
const u = new THREE.Vector3(),
  v = new THREE.Vector3();

export class Growth {
  constructor() {
    this.at = [];
    this.tint = [];
  }

  /** One triangle, turned to look away from `inside`; left out if nobody can see it. */
  tri(p, q, r, a, b, c, inside) {
    u.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    v.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]);
    u.cross(v);
    if (inside && u.x * (p[0] - inside[0]) + u.y * (p[1] - inside[1]) + u.z * (p[2] - inside[2]) < 0) {
      [q, r, b, c] = [r, q, c, b];
      u.negate();
    }
    if (VIEWS.every((view) => view.dot(u) <= 0)) return;
    this.at.push(...p, ...q, ...r);
    for (const t of [a, b, c]) this.tint.push(t.r, t.g, t.b);
  }

  quad(p, q, r, s, low, high, inside) {
    this.tri(p, q, r, low, low, high, inside);
    this.tri(p, r, s, low, high, high, inside);
  }

  /** Hand everything over to a Bake; `deep` deepens the colours, as grade() does for the skyline. */
  into(b, deep = 1) {
    if (!this.at.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.tint.map((t) => t ** deep), 3));
    g.computeVertexNormals();
    addRaw(b, g);
    this.at = [];
    this.tint = [];
  }
}

// A fleshy blade from `root` to `tip`, widest a third of the way along.
function blade(p, root, tip, wide, low, high) {
  const mid = [0, 1, 2].map((i) => lerp(root[i], tip[i], 0.38)),
    long = Math.hypot(tip[0] - root[0], tip[2] - root[2]) || 1,
    side = [(-(tip[2] - root[2]) / long) * wide, 0, ((tip[0] - root[0]) / long) * wide];
  mid[1] += wide * 0.35;
  const l = mid.map((m, i) => m - side[i]),
    r = mid.map((m, i) => m + side[i]),
    under = [mid[0], mid[1] - wide * 0.55, mid[2]],
    heart = [mid[0], mid[1] - wide * 0.2, mid[2]],
    waist = mix(low, high, 0.55);
  p.tri(root, l, r, low, waist, waist, heart);
  p.tri(l, r, tip, waist, waist, high, heart);
  p.tri(root, l, under, low, waist, low, heart);
  p.tri(root, r, under, low, waist, low, heart);
  p.tri(l, under, tip, waist, low, high, heart);
  p.tri(r, under, tip, waist, low, high, heart);
}

/** A rosette about `s` tall and twice as wide; `n` blades. */
export function agave(p, x, y, z, s, rand, n = 11) {
  const [low, high] = pick(AGAVE, rand).map((c) => mix(c, c, 0)),
    phase = rand() * TAU;
  for (let i = 0; i < n; i++) {
    const inner = i >= n * 0.62,
      a = phase + i * 2.4,
      reach = s * (inner ? 0.42 : 0.95) * (0.9 + rand() * 0.2);
    blade(p, [x, y, z], [x + reach * Math.sin(a), y + s * (inner ? 0.95 : 0.42 + rand() * 0.16), z + reach * Math.cos(a)], s * 0.17, low, high);
  }
}

/** A tuft of grass: single blades, facing the viewer. */
export function tuft(p, x, y, z, s, rand, n = 9) {
  const [low, high] = pick(GRASS, rand).map((c) => mix(c, c, 0));
  for (let i = 0; i < n; i++) {
    const lean = ((i + 0.5) / n - 0.5) * 1.7 + (rand() - 0.5) * 0.3,
      tall = s * (1 - Math.abs(lean) * 0.35) * (0.8 + rand() * 0.35),
      w = 0.055 * s + 0.004,
      foot = x + lean * 0.16 * s,
      d = z + (rand() - 0.5) * 0.2 * s;
    p.tri([foot - w, y, d], [foot + w, y, d], [foot + lean * 0.6 * s, y + tall, d + (rand() - 0.3) * 0.3 * s], low, low, high);
  }
}

/** Low, creeping foliage: a flattened dome with an uneven rim. */
export function mound(p, x, y, z, r, tall, rand) {
  const [low, high] = pick(MOUND, rand).map((c) => mix(c, c, 0)),
    n = 7,
    top = [x + (rand() - 0.5) * r * 0.4, y + tall, z + (rand() - 0.5) * r * 0.3],
    ring = (k, h) => Array.from({ length: n }, (_, i) => {
      const a = ((i + k * 0.5) / n) * TAU,
        q = r * k * (0.82 + rand() * 0.36);
      return [x + q * Math.sin(a), y + h * tall * (0.85 + rand() * 0.3), z + q * 0.8 * Math.cos(a)];
    }),
    rim = ring(1, 0),
    belly = ring(0.72, 0.68),
    waist = mix(low, high, 0.6),
    heart = [x, y - r, z];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    p.quad(rim[i], rim[j], belly[j], belly[i], low, waist, heart);
    p.tri(belly[i], belly[j], top, waist, waist, high, heart);
  }
}

/** `n` small blooms where `place(rand)` says, in the two tones of a drift. */
export function blooms(p, n, size, [dark, light], rand, place) {
  for (let i = 0; i < n; i++) {
    const [x, y, z] = place(rand),
      r = size * (0.75 + rand() * 0.5),
      c = mix(dark, light, rand()),
      t = rand() * 2;
    p.tri([x + r * Math.cos(t), y + r * Math.sin(t), z], [x + r * Math.cos(t + 2.1), y + r * Math.sin(t + 2.1), z + r * 0.4], [x + r * Math.cos(t + 4.2), y + r * Math.sin(t + 4.2), z + r * 0.2], c, c, c, [x, y - 0.2, z - 1]);
  }
}

/** Runners hanging over the edge of a wall from (x, y, z), `drop` long. */
export function trail(p, x, y, z, wide, drop, rand, tones = pick(MOUND, rand)) {
  const n = Math.round(wide * drop * 260);
  for (let i = 0; i < n; i++) {
    const k = rand(),
      px = x + (rand() - 0.5) * wide * (1 - k * 0.6),
      py = y + 0.02 - k * drop * (0.6 + 0.4 * Math.sin(px * 17 + x)),
      r = 0.028 + rand() * 0.02,
      t = rand() * TAU,
      c = mix(...tones, 0.25 + rand() * 0.75);
    p.tri([px + r * Math.cos(t), py + r * Math.sin(t), z + 0.02 + rand() * 0.02], [px + r * Math.cos(t + 2.2), py + r * Math.sin(t + 2.2), z + 0.035], [px + r * Math.cos(t + 4), py + r * Math.sin(t + 4), z + 0.02], c, c, c, [px, py, z - 1]);
  }
}

/** A column with an arm or two. */
export function cactus(b, x, y, z, s, rand) {
  const [low, high] = CACTUS,
    stem = (px, py, h, r) => {
      b.add(G.cyl(r * 0.94, r, h, 7, { base: true, open: true }), low, { at: [px, py, z], to: high });
      b.add(G.dome(r * 0.94, 7, 2), high, { at: [px, py + h, z] });
    };
  stem(x, y, s, 0.1 * s);
  for (const e of rand() < 0.5 ? [-1, 1] : [1]) {
    const low1 = s * (0.32 + rand() * 0.2);
    rod(b, [x, y + low1, z], [x + e * 0.24 * s, y + low1 + 0.05 * s, z], 0.055 * s, low, { seg: 5, to: high });
    stem(x + e * 0.25 * s, y + low1, s * (0.34 + rand() * 0.16), 0.068 * s);
  }
}

/** A prickly pear: flat pads in a fan, with red fruit along their rims. */
export function pricklyPear(b, p, x, y, z, s, rand) {
  for (const [dx, dy, r, turn] of [[0, 0.24, 0.26, 0.1], [-0.27, 0.56, 0.2, 0.55], [0.24, 0.6, 0.21, -0.5], [0.02, 0.72, 0.17, 0.05]]) {
    const at = [x + dx * s, y + dy * s, z + (dx ? 0.05 : 0) * s];
    b.add(G.sphere(1, 8, 5), '#3f7a48', { at, scale: [r * 0.8 * s, r * s, 0.06 * s], rot: [-0.15, 0, turn], to: '#94c070' });
    if (dy > 0.5) blooms(p, 4, 0.045 * s, ['#c8283c', '#ff7a4a'], rand, () => [at[0] - Math.sin(turn) * r * s + (rand() - 0.5) * r * 1.2 * s, at[1] + r * s * (0.8 + rand() * 0.25), at[2] + 0.03 * s]);
  }
}

export function boulder(b, x, y, z, r, rand) {
  b.add(G.ico(r, 0), '#8c7a66', { at: [x, y + r * 0.35, z], scale: [1.3, 0.8, 1], rot: [rand() * 3, rand() * 3, 0], to: '#d0bc9c', mat: 'flat' });
}

/** A young pepper tree: a leaning stem and a loose, drooping crown. */
export function molle(b, p, x, y, z, s, rand) {
  const lean = (rand() - 0.5) * 0.24 * s;
  rod(b, [x, y - 0.02, z], [x + lean, y + 0.5 * s, z], 0.036 * s, '#5a4030', { r2: 0.022 * s, seg: 6, to: '#8c6a4c' });
  for (const [dx, dy, dz, r] of [[0, 0.8, 0, 0.27], [-0.22, 0.62, 0.05, 0.21], [0.22, 0.64, 0.03, 0.22], [0.03, 0.6, 0.16, 0.19]]) {
    const [cx, cy, cz] = [x + lean + dx * s, y + dy * s, z + dz * s];
    b.add(G.ico(r * s, 1), '#41702c', { at: [cx, cy, cz], scale: [1.08, 0.86, 1], rot: [0, rand() * 6, 0], to: '#a4c454', mat: 'flat' });
    for (let i = 0; i < 9; i++) trail(p, cx + (rand() - 0.5) * r * 1.7 * s, cy - r * 0.2 * s, cz + r * 0.7 * s, 0.05 * s, 0.24 * s, rand, ['#4c7e30', '#b8d468']);
  }
}
