/**
 * Small shapes and light shared by the Lima models: rods, arch outlines,
 * balustrades, the limewashed plaster of every wall, floodlit and hazy colours,
 * and the halos and pools of lamplight, which travel in a Bake as parts of their
 * own and come out as one additive mesh. Uses kit.js and ../shared/skins.js.
 */
import { THREE, G, MAT, canvasTex, col, mulberry } from '../../kit.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';
import { SKINS, clad, deepen } from '../shared/skins.js';
import { blotches, grey } from '../shared/surfaces.js';

export const WARM = '#ffb552', // sodium street light
  HAZE = '#a79fb4', // the colour the distance sinks into
  CREAM = '#fbf0da',
  SHADE = '#cdb795',
  IRON = '#26252c',
  LIT = ['#ff9f35', '#ffdf8c'], // a window with its lamp on, bottom and top
  DUSK = ['#3d4260', '#8d8aae']; // one without, reflecting the sky

export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (v) => {
  const k = Math.min(1, Math.max(0, v));
  return k * k * (3 - 2 * k);
};
export const pick = (list, rand) => list[Math.floor(rand() * list.length)];

// A thin rod between two points.
const run = new THREE.Vector3(),
  turn = new THREE.Quaternion(),
  euler = new THREE.Euler(),
  UP = new THREE.Vector3(0, 1, 0);
export function rod(b, p, q, r, colour, { r2 = r, seg = 5, mat, to } = {}) {
  run.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  const length = run.length();
  if (length < 1e-5) return;
  euler.setFromQuaternion(turn.setFromUnitVectors(UP, run.normalize()));
  b.add(G.cyl(r2, r, length, seg), colour, { at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], rot: [euler.x, euler.y, euler.z], mat, to });
}

// Outline of a round-headed opening whose straight sides are `hs` high.
export function archPts(cx, y0, w, hs, n = 8) {
  const pts = [[cx - w / 2, y0], [cx + w / 2, y0]];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    pts.push([cx + (Math.cos(a) * w) / 2, y0 + hs + (Math.sin(a) * w) / 2]);
  }
  return pts;
}

// Stone balusters under a rail, along x and centred on x.
export function balustrade(b, x, y, z, w, h = 0.15, { trim = CREAM, step = 0.062, piers = 0 } = {}) {
  const n = Math.max(2, Math.round(w / step));
  b.add(G.box(w, 0.022, 0.05), SHADE, { at: [x, y + 0.011, z], to: trim });
  for (let i = 0; i < n; i++) b.add(G.lathe([[0.012, 0], [0.02, 0.32], [0.011, 1]], 4), SHADE, { at: [x + ((i + 0.5) / n - 0.5) * w, y + 0.022, z], scale: [1, h - 0.045, 1], to: trim });
  b.add(G.box(w + 0.02, 0.026, 0.06), trim, { at: [x, y + h - 0.012, z] });
  for (let i = 0; i <= piers && piers; i++) b.add(G.box(0.07, h + 0.02, 0.07, { base: true }), SHADE, { at: [x + (i / piers - 0.5) * w, y, z], to: trim });
}

export function urn(b, x, y, z, s, colour, to = CREAM) {
  b.add(G.lathe([[0.03, 0], [0.018, 0.02], [0.045, 0.06], [0.04, 0.1], [0.02, 0.115], [0.026, 0.13], [0, 0.17]], 7), colour, { at: [x, y, z], scale: s, to });
}

// ---------- plaster ----------
// Limewash over quincha: uneven coats, faint courses scored to look like stone,
// flakes where an older coat shows, hairline cracks and what the garua washed down.
function limewash(c, w, h) {
  const rand = mulberry(1551),
    rows = 20,
    cols = 9,
    dy = h / rows,
    dx = w / cols;
  c.fillStyle = grey(0.88);
  c.fillRect(0, 0, w, h);
  blotches(c, w, h, rand, 60, 'rgba(255,250,240,0.42)', 30, 130);
  blotches(c, w, h, rand, 60, 'rgba(98,76,52,0.17)', 24, 120);
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const x = (j + (i % 2) * 0.5) * dx;
      c.fillStyle = rand() < 0.5 ? 'rgba(255,248,236,' + rand() * 0.16 + ')' : 'rgba(86,64,44,' + rand() * 0.11 + ')';
      for (const u of [x, x - w]) c.fillRect(u, i * dy, dx, dy);
      c.fillStyle = 'rgba(80,58,42,0.19)';
      for (const u of [x, x - w]) c.fillRect(u, i * dy, 2.6, dy);
      c.fillRect(x % w, i * dy, dx, 3);
      c.fillStyle = 'rgba(255,250,240,0.22)';
      c.fillRect(x % w, i * dy + 3, dx, 2.4);
    }
  // flakes, each with a line of shade under its upper edge
  for (let i = 0; i < 15; i++) {
    const x = 60 + rand() * (w - 120),
      y = 50 + rand() * (h - 100),
      r = 12 + rand() * 30,
      rim = Array.from({ length: 11 }, (_, k) => [Math.cos((k / 11) * Math.PI * 2) * r * (0.7 + rand() * 0.6) * 1.3, Math.sin((k / 11) * Math.PI * 2) * r * (0.6 + rand() * 0.5)]);
    for (const [drop, tone] of [[-3, 'rgba(76,54,42,0.42)'], [0, 'rgba(255,246,230,0.6)']]) {
      c.fillStyle = tone;
      c.beginPath();
      for (const [u, v] of rim) c.lineTo(x + u, y + v + drop);
      c.fill();
    }
  }
  c.lineWidth = 2.2;
  c.strokeStyle = 'rgba(76,54,42,0.28)';
  for (let i = 0; i < 9; i++) {
    let [x, y] = [80 + rand() * (w - 160), rand() * h * 0.8];
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < 6; k++) c.lineTo((x += (rand() - 0.5) * 34), (y += 8 + rand() * 22));
    c.stroke();
  }
  for (let i = 0; i < 90; i++) {
    const y = Math.floor(rand() * rows) * dy,
      l = 50 + rand() * 190,
      g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, i % 4 ? 'rgba(84,62,46,0.28)' : 'rgba(255,250,240,0.36)');
    g.addColorStop(1, 'rgba(84,62,46,0)');
    c.fillStyle = g;
    c.fillRect(rand() * w, y, 4 + rand() * 13, l);
  }
}
Object.assign(SKINS, { limewash: [limewash, 1024, 2.9, 1.42, true] });

/**
 * Add a plastered `geometry`, with the options of Bake.add(). `seed` moves the
 * painting along, so that neighbours do not share their stains; `facets` gives
 * a shaft its edges back.
 */
export function plaster(b, geometry, colour, { at = [0, 0, 0], rot = [0, 0, 0], seed = at[0] * 1.7 + at[2] * 2.3, facets = false, ...o } = {}) {
  const shift = new THREE.Vector3(seed, seed * 0.61, seed),
    g = facets ? geometry.toNonIndexed() : geometry;
  if (facets) g.computeVertexNormals();
  g.translate(...shift);
  shift.applyEuler(euler.set(...rot));
  clad(b, 'limewash', g, colour, { at: [at[0] - shift.x, at[1] - shift.y, at[2] - shift.z], rot, ...o });
}

// ---------- lamplight ----------
function light(b, geometry, colour, k, at, flat) {
  const g = geometry.toNonIndexed(),
    c = new THREE.Color(colour).multiplyScalar(k),
    n = g.attributes.position.count;
  if (flat) g.rotateX(-Math.PI / 2);
  g.translate(...at);
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3));
  (b.parts.light || (b.parts.light = [])).push(g);
}
export const halo = (b, x, y, z, r, colour = WARM, k = 0.5) => light(b, G.plane(2 * r, 2 * r), colour, k, [x, y, z + 0.03], false);
export const pool = (b, x, y, z, r, colour = WARM, k = 0.4, depth = r) => light(b, G.plane(2 * r, 2 * depth), colour, k, [x, y + 0.012, z], true);

// Light washing up a wall that faces +z.
export const wash = (b, x, y, z, w, h, colour = WARM, k = 0.3) => light(b, G.plane(w, h), colour, k, [x, y, z + 0.02], false);

export function glowTexture() {
  return canvasTex(64, 64, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 64, 64);
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [at, a] of [[0, 1], [0.12, 0.6], [0.35, 0.22], [0.7, 0.05], [1, 0]]) g.addColorStop(at, 'rgba(255,255,255,' + a + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
}
export const additive = (o) => new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false, ...o });

/** All the lamplight of `bakes` as one mesh; `material` when there is one already. */
export function lightMesh(bakes, material = additive({ map: glowTexture() })) {
  const list = bakes.flatMap((b) => {
    const own = b.parts.light || [];
    delete b.parts.light;
    return own;
  });
  const mesh = new THREE.Mesh(mergeGeometries(list, false), material);
  for (const g of list) g.dispose();
  mesh.renderOrder = 3;
  return mesh;
}

// ---------- colour ----------
/** Sink everything in a Bake into the haze; `k(z)` is the share at depth z. */
export function veil(b, k, tone = HAZE) {
  const plain = col(tone),
    worn = new THREE.Color(...deepen(plain)); // plaster has its evening colours already
  for (const [mat, list] of Object.entries(b.parts)) {
    if (mat === 'light') continue;
    const c = mat === 'limewash' ? worn : plain;
    for (const g of list) {
      const p = g.attributes.position,
        a = g.attributes.color.array;
      for (let i = 0; i < p.count; i++) {
        const share = Math.min(0.92, Math.max(0, k(p.getZ(i), p.getY(i)))) * (mat === 'glow' ? 0.45 : 1);
        a[i * 3] += (c.r - a[i * 3]) * share;
        a[i * 3 + 1] += (c.g - a[i * 3 + 1]) * share;
        a[i * 3 + 2] += (c.b - a[i * 3 + 2]) * share;
      }
    }
  }
}

// Lima's skyline has its own haze, painted into the colours, so the stage's fog
// stays off it. `flood` makes a material shine with its own colour, as stone
// under floodlights does; the skins that peel() returns have materials of their own.
export function clear(object, flood) {
  const own = new Map();
  object.traverse((part) => {
    if (!part.isMesh) return;
    let m = part.material;
    if (Object.values(MAT).includes(m)) {
      if (!own.has(m)) own.set(m, m.clone());
      m = part.material = own.get(m);
    }
    if (flood && !m.isMeshBasicMaterial) {
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * vec3(' + flood + ');');
      };
      m.customProgramCacheKey = () => 'lima-flood-' + flood;
    }
    m.fog = false;
  });
  return object;
}
