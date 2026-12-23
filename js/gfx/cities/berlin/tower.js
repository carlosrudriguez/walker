/**
 * The Fernsehturm: a floodlit concrete shaft flaring at the foot, the steel
 * sphere with its two rows of lit windows and the famous cross of light, and
 * the red and white mast. The aircraft beacon is a separate mesh so that the
 * skyline can blink it. Stands on y = 0. Uses kit.js and ./shapes.js.
 */
import { THREE, G, col, mulberry } from '../../kit.js';
import { addRaw } from '../shared/shapes.js';
import { uplit } from './shapes.js';

const BALL = 3.62,
  R = 0.52;
export const TIP = 5.8;

// Steel panels, each with its own sheen: dusk above, city lights below.
function sphere(b) {
  const rand = mulberry(9),
    LAT = 18,
    LON = 30,
    pos = [],
    colours = [];
  const point = (i, j) => {
    const v = (i / LAT) * Math.PI,
      a = (j / LON) * Math.PI * 2;
    return [R * Math.sin(v) * Math.sin(a), BALL + R * Math.cos(v), R * Math.sin(v) * Math.cos(a)];
  };
  const sky = col('#8f8ccb'),
    pale = col('#f4ecff'),
    warm = col('#e8b27c'),
    dark = col('#4a4a72');
  for (let i = 0; i < LAT; i++)
    for (let j = -10; j < 10; j++) {
      const p = point(i, j),
        q = point(i, j + 1),
        r = point(i + 1, j + 1),
        s = point(i + 1, j);
      const x = (p[0] + r[0]) / 2 / R,
        y = ((p[1] + r[1]) / 2 - BALL) / R;
      const c = sky.clone().lerp(dark, Math.min(1, Math.max(0, Math.abs(x + 0.2) * 1.1 - 0.1)));
      if (y < -0.1) c.lerp(warm, Math.min(1, -y * 1.15));
      // sunlight on the panels always draws a cross
      if (y > 0) c.lerp(pale, 0.85 * Math.max(Math.max(0, 1 - Math.abs(x + 0.18) * 7), Math.max(0, 1 - Math.abs(y - 0.5) * 7) * Math.max(0, 1 - Math.abs(x + 0.18) * 1.7)));
      c.multiplyScalar(0.86 + rand() * 0.22);
      for (const k of [p, s, r, p, r, q]) pos.push(...k), colours.push(c.r, c.g, c.b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(b, g, 'glow');
  // observation deck and revolving restaurant
  for (const [y, lit] of [[-0.03, 0.75], [-0.13, 0.55]]) {
    const r = Math.sqrt(R * R - y * y) + 0.006;
    b.add(G.cyl(r, r, 0.075, 40, { open: true }), '#2f2b40', { at: [0, BALL + y, 0] });
    for (let i = 0; i < 26; i++) {
      const a = -1.75 + (i / 25) * 3.5;
      if (rand() < lit) b.add(G.plane(0.042, 0.048), '#ffb02e', { at: [(r + 0.004) * Math.sin(a), BALL + y, (r + 0.004) * Math.cos(a)], rot: [0, a, 0], to: '#ffe88a', mat: 'glow' });
    }
    b.add(G.torus(r, 0.008, 4, 40), '#d8d3e8', { at: [0, BALL + y + 0.042, 0], rot: [Math.PI / 2, 0, 0] });
  }
  for (const y of [0.32, 0.2, -0.28]) b.add(G.torus(Math.sqrt(R * R - y * y), 0.005, 4, 40), '#6a6890', { at: [0, BALL + y, 0], rot: [Math.PI / 2, 0, 0] });
}

export function fernsehturm(b) {
  uplit(b, G.lathe([[0.5, 0], [0.38, 0.35], [0.31, 0.9], [0.265, 1.7], [0.22, 2.5], [0.19, BALL - R + 0.03]], 28), '#ffeeb4', '#dcae94', { depth: 0.55 });
  for (const y of [0.9, 1.6, 2.3]) b.add(G.torus(0.312 - (y - 0.9) * 0.058, 0.006, 4, 24), '#c08f70', { at: [0, y, 0], rot: [Math.PI / 2, 0, 0] });
  uplit(b, G.lathe([[0.215, 0], [0.27, 0.03], [0.27, 0.09], [0.225, 0.11]], 24), '#fff1b4', '#ffd48a', { at: [0, BALL - R - 0.1, 0] });
  sphere(b);
  // technical floors above the ball
  b.add(G.lathe([[0.2, 0], [0.2, 0.1], [0.25, 0.12], [0.25, 0.17], [0.16, 0.19], [0.16, 0.27], [0.21, 0.29], [0.21, 0.33], [0.09, 0.35]], 20), '#8f86a8', { at: [0, BALL + R - 0.05, 0], to: '#ded4ea' });
  for (let i = 0; i < 9; i++) b.add(G.box(0.012, 0.07, 0.012), '#e9e2f2', { at: [0.23 * Math.sin(i * 0.7), BALL + R + 0.14, 0.23 * Math.cos(i * 0.7)] });
  const y0 = BALL + R + 0.28,
    n = 11,
    step = (TIP - 0.04 - y0) / n;
  for (let i = 0; i < n; i++) {
    const r = 0.072 - i * 0.0045;
    uplit(b, G.cyl(r - 0.004, r, step, 10, { base: true }), i % 2 ? '#fff4f0' : '#f0303a', i % 2 ? '#fff4f0' : '#ff4a4a', { at: [0, y0 + i * step, 0], depth: 0.35, skin: null });
  }
}

export function beacon() {
  const mesh = new THREE.Mesh(G.ico(0.075, 1), new THREE.MeshBasicMaterial({ color: '#ffe7cd', toneMapped: false }));
  mesh.name = 'beacon';
  return mesh;
}
