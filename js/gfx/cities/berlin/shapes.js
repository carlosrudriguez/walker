/**
 * Building blocks for Berlin at dusk: stone lit from below by floodlights,
 * windows with their lamps on, and sheet roofs with standing seams. Uses
 * kit.js geometry, the shapes and streets of ../shared/ and the painted surfaces
 * of ../shared/skins.js, to which it adds the floodlit stone and the club's brick.
 * Everything is added to a Bake, and the skyline must peel().
 */
import { THREE, G, col, mulberry } from '../../kit.js';
import { addRaw, archPane, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { SKINS, clad } from '../shared/skins.js';
import { blotches, brick, grey, marble } from '../shared/surfaces.js';

// Sandstone in large blocks, no two alike: honey, grey and sooty ones between
// sunken joints, with rain marks below.
function sandstone(c, w, h) {
  const rand = mulberry(71),
    rows = 18,
    dy = h / rows;
  c.fillStyle = '#b3a398';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++) {
    const n = 7 + (i % 3 === 1 ? 1 : 0),
      l = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + (i % 2) * 0.5) * l,
        v = 0.89 + rand() * 0.11,
        tone = rand();
      for (const u of [x, x - w]) {
        c.fillStyle = tone < 0.1 ? '#f0dfc6' : tone > 0.92 ? '#d3cbca' : grey(v);
        c.fillRect(u + 1.8, i * dy + 1.8, l - 3.6, dy - 3.6);
        c.fillStyle = 'rgba(255,255,255,0.42)';
        c.fillRect(u + 2, i * dy + 2, l - 4, 3);
        c.fillStyle = 'rgba(72,48,48,0.16)';
        c.fillRect(u + 2, (i + 1) * dy - 6, l - 4, 4);
      }
    }
  }
  blotches(c, w, h, rand, 40, 'rgba(84,60,60,0.18)', 40, 150);
  for (let i = 0; i < 130; i++) {
    const y = rand() * h,
      l = 30 + rand() * 140,
      g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, 'rgba(70,46,50,0.22)');
    g.addColorStop(1, 'rgba(70,46,50,0)');
    c.fillStyle = g;
    c.fillRect(rand() * w, y, 2 + rand() * 8, l);
  }
}
Object.assign(SKINS, {
  berlinStone: [sandstone, 1024, 2.2, 1.12, true],
  berlinLit: [marble, 1024, 2.1, 1.06, false, true],
  berlinBrick: [brick, 1024, 2.3, 1.3, true],
});

export const STONE = '#a88c74',
  STONE_LIGHT = '#dcc3a0',
  TRIM = '#fdecb9',
  SLATE = '#454b68',
  SLATE_LIGHT = '#7f88ac',
  ZINC = '#5877a8',
  DARK = '#37354a';

// A block of masonry. Its courses are laid out in the building's own frame, so
// that they run on from one block to the next.
export function masonry(b, colour, x, y, z, w, h, d, to, skin = 'berlinStone') {
  const g = G.box(w, h, d);
  g.translate(x, y, z);
  clad(b, skin, g, colour, { to });
}

// Floodlit stone. Its light is painted into the vertex colours: `low` where the
// lamps shine, `high` at the top, shaded by the direction each facet faces.
// `skin: null` leaves out the courses, for gold and paint.
const LIGHT = new THREE.Vector3(-0.42, 0.25, 0.87).normalize();
export function uplit(b, geometry, low, high, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], bend = 0.75, depth = 0.5, skin = 'berlinLit' } = {}) {
  const g = geometry.index ? geometry.toNonIndexed() : new THREE.BufferGeometry().copy(geometry);
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
  g.computeBoundingBox();
  const y0 = g.boundingBox.min.y,
    y1 = g.boundingBox.max.y,
    p = g.attributes.position,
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
  if (skin) clad(b, skin, g, null, { painted: true });
  else addRaw(b, g, 'glow');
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

