/**
 * Rio's Metropolitan Cathedral: sixteen concrete fins that sweep down from a
 * polygonal crown, with panels of gridded louvres between them, a glazed
 * doorway and a cross. Fins and masonry go into the shared Bake, clad in the
 * weathered concrete of ../shared/skins.js, so the skyline must peel(); the louvres
 * carry a painted texture, so louvres() returns a mesh of its own.
 */
import { THREE, G, canvasTex, mulberry } from '../../kit.js';
import { curve, pane, mix } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';

const AT = [9.15, 0, -2.75],
  SIZE = 1.06,
  FINS = 16,
  STRIPS = 6;
const HEIGHTS = [0.06, 0.3, 0.6, 0.95, 1.3, 1.55, 1.75, 1.92, 2.06, 2.2];
const radius = curve([[0.06, 2.04], [0.6, 1.71], [1.3, 1.29], [1.55, 1.15], [1.75, 1.06], [1.92, 1.01], [2.06, 0.985], [2.2, 0.975], [2.62, 1.06]]);
const angle = (i) => ((i + 0.5) / FINS) * Math.PI * 2;
const visible = (a) => Math.cos(a) > -0.25;

const quad = (list, p, q, r, s) => list.push(...p, ...q, ...r, ...p, ...r, ...s);
// Sharp edges between the faces of a turned shape.
function faceted(geometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.computeVertexNormals();
  return g;
}
function mesh(list) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
  return g;
}

function fins(b) {
  const levels = [...HEIGHTS, 2.4, 2.6];
  for (let i = 0; i < FINS; i++) {
    const a = angle(i);
    if (!visible(a)) continue;
    const s = Math.sin(a),
      c = Math.cos(a);
    const front = [],
      sides = [];
    const point = (y, side, inner) => {
      const t = y / 2.6,
        half = 0.088 - 0.042 * t,
        out = 0.17 - 0.06 * t;
      const r = radius(y) + (inner ? -0.12 : out);
      return [r * s + side * half * c, y, r * c - side * half * s];
    };
    for (let k = 1; k < levels.length; k++) {
      const y0 = levels[k - 1],
        y1 = levels[k];
      quad(front, point(y0, -1), point(y0, 1), point(y1, 1), point(y1, -1));
      quad(sides, point(y0, 1), point(y0, 1, true), point(y1, 1, true), point(y1, 1));
      quad(sides, point(y0, -1, true), point(y0, -1), point(y1, -1), point(y1, -1, true));
    }
    clad(b, 'concrete', mesh(front), '#ead2ae', { to: '#fff2dc' });
    clad(b, 'concrete', mesh(sides), '#a98d6b', { to: '#d6bd98' });
  }
}

function crown(b) {
  const turn = [0, Math.PI / FINS, 0];
  const band = (r0, r1, h, y, c, to) => clad(b, 'concrete', faceted(G.cyl(r1, r0, h, FINS, { base: true })), c, { at: [0, y, 0], rot: turn, to });
  band(1.1, 1.13, 0.085, 2.17, '#e6cfac', '#fff0d8');
  band(0.93, 0.98, 0.36, 2.25, '#8b7359', '#a88d6e');
  // a recessed bay between every pair of fins, with its little window
  for (let i = 0; i < FINS; i++) {
    const a = (i / FINS) * Math.PI * 2;
    if (!visible(a)) continue;
    b.sub({ rot: [0, a, 0] }, (p) => {
      p.add(pane(0.3, 0.22), '#c9ad87', { at: [0, 2.4, 0.985], to: '#ecd6b4' });
      if (i === 0) p.add(G.cyl(0.05, 0.05, 0.02, 14), '#4d4a45', { at: [0, 2.42, 0.99], rot: [Math.PI / 2, 0, 0] });
      else for (const u of [-0.075, 0.075]) p.add(pane(0.1, 0.14), '#5f5347', { at: [u, 2.4, 0.992], to: '#8c7862' });
      p.add(G.box(0.34, 0.03, 0.06), '#f2dfc0', { at: [0, 2.285, 0.99] });
    });
  }
  // lid with a raised rim around a sunken deck
  clad(b, 'concrete', faceted(G.lathe([[1.02, 2.56], [1.23, 2.62], [1.26, 2.66], [1.26, 2.75], [1.2, 2.78], [1.14, 2.78], [1.12, 2.7], [0, 2.7]], FINS)), '#f1dcba', { rot: turn, to: '#fff8ea' });
  const box = (c, x, y, z, w, h, d, to) => b.add(G.box(w, h, d), c, { at: [x, y, z], to });
  box('#dcc6a4', 0, 2.83, 0.1, 0.66, 0.27, 0.56, '#f8e8cd');
  box('#fff1d8', 0, 2.975, 0.1, 0.72, 0.035, 0.62);
  box('#e3cfae', 0.2, 2.86, 0.4, 0.2, 0.16, 0.06, '#f8e8cd');
  for (const [x, w] of [[-0.12, 0.11], [0.2, 0.07]]) box('#5b554d', x, 2.86, x < 0 ? 0.385 : 0.435, w, 0.08, 0.012);
  box('#dcc6a4', -0.55, 2.8, 0.35, 0.07, 0.24, 0.07, '#f8e8cd');
  box('#e8d5b4', 0.62, 2.75, 0.3, 0.14, 0.1, 0.12);
  box('#d8b988', 0, 3.4, 0.1, 0.07, 0.84, 0.07, '#f5dfb8');
  box('#ecd3a8', 0, 3.58, 0.1, 0.46, 0.07, 0.07);
}

function doorway(b) {
  // pale mullion above the lintel
  const bar = HEIGHTS.slice(1, -1).map((y) => [0, y, radius(y) + 0.02]);
  b.add(G.tube(bar, 0.016, 24, 4), '#f2dfc0');
  const z = 1.99;
  const box = (c, x, y, w, h, d, dz = 0, to) => b.add(G.box(w, h, d), c, { at: [x, y, z + dz], to });
  box('#3a3029', 0, 0.26, 0.68, 0.42, 0.04);
  for (const x of [-0.15, 0.06]) box('#4c4f52', x, 0.25, 0.14, 0.38, 0.02, 0.025, '#23262a');
  for (const x of [-0.33, -0.26, -0.045, -0.015]) box('#c9a77c', x, 0.26, 0.032, 0.42, 0.05, 0.03, '#e8cda2');
  box('#a98962', 0.215, 0.26, 0.13, 0.42, 0.05, 0.02, '#caa97e');
  box('#4c4036', 0.215, 0.31, 0.045, 0.06, 0.02, 0.045);
  box('#c9a77c', 0.33, 0.26, 0.03, 0.42, 0.05, 0.03, '#e8cda2');
  box('#fbe7c6', 0, 0.5, 0.78, 0.065, 0.16, 0.02);
}

function steps(r) {
  const g = G.cyl(r, r, 0.022, 48, { base: true }),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.max(p.getZ(i), -0.5));
  return g;
}

export function cathedral(b) {
  b.sub({ at: AT, scale: SIZE }, (p) => {
    // shallow steps fan out from the foot
    // (cut off straight at the back, where the aqueduct passes)
    for (let i = 0; i < 5; i++) clad(p, 'concrete', steps(2.5 - i * 0.07), i % 2 ? '#ead6b6' : '#cdb592', { at: [0, i * 0.018, 0] });
    fins(p);
    crown(p);
    doorway(p);
  });
}

// Concrete screens: a tan frame of beams and mullions over rows of thin slats.
function louvreTexture() {
  const rand = mulberry(88);
  return canvasTex(192, 768, (c, w, h) => {
    c.fillStyle = '#665a50';
    c.fillRect(0, 0, w, h);
    const rows = 9,
      cols = 3;
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < cols; k++) {
        const x = (k * w) / cols,
          y = (r * h) / rows;
        const tone = 0.08 + rand() * 0.26;
        c.fillStyle = rand() < 0.45 ? `rgba(28,26,30,${tone})` : `rgba(176,140,100,${tone})`;
        c.fillRect(x, y, w / cols, h / rows);
        for (let u = 5; u < w / cols - 3; u += 7) {
          c.fillStyle = rand() < 0.5 ? '#9a806566' : '#7d695580';
          c.fillRect(x + u, y, 2.4, h / rows);
          c.fillStyle = '#1f1a1a66';
          c.fillRect(x + u + 2.4, y, 2.6, h / rows);
        }
        c.fillStyle = '#7f6b5688';
        c.fillRect(x, y + h / rows / 2, w / cols, 2);
      }
    for (let r = 0; r <= rows; r++) {
      const y = (r * h) / rows;
      c.fillStyle = '#1b161580';
      c.fillRect(0, y + 4, w, 5);
      c.fillStyle = '#c0a27d';
      c.fillRect(0, y - 4, w, 8);
    }
    for (let k = 0; k <= cols; k++) {
      c.fillStyle = '#ae9270';
      c.fillRect((k * w) / cols - 3, 0, 6, h);
    }
  });
}

export function louvres() {
  const pos = [],
    uv = [],
    colours = [];
  for (let i = 0; i < FINS; i++) {
    const a = (i / FINS) * Math.PI * 2;
    if (!visible(a)) continue;
    const half = Math.PI / FINS;
    const point = (y, e) => [(radius(y) / Math.cos(half)) * 0.985 * Math.sin(a + e * half), y, (radius(y) / Math.cos(half)) * 0.985 * Math.cos(a + e * half)];
    // cool shade on the left panels, warm bounce on the right
    const tint = mix('#c3cad6', '#ffe2ba', 0.5 + 0.62 * Math.sin(a));
    for (let k = 1; k < HEIGHTS.length; k++) {
      const y0 = HEIGHTS[k - 1],
        y1 = HEIGHTS[k];
      const v0 = (y0 - 0.06) / 2.14,
        v1 = (y1 - 0.06) / 2.14;
      // narrow strips, so that the mullions stay straight as the bay tapers
      for (let k = 0; k < STRIPS; k++) {
        const u0 = k / STRIPS,
          u1 = (k + 1) / STRIPS;
        quad(pos, point(y0, 2 * u0 - 1), point(y0, 2 * u1 - 1), point(y1, 2 * u1 - 1), point(y1, 2 * u0 - 1));
        quad(uv, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
        for (let n = 0; n < 6; n++) colours.push(tint.r, tint.g, tint.b);
      }
    }
  }
  const g = mesh(pos);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  const screen = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: louvreTexture(), vertexColors: true, roughness: 0.85 }));
  screen.receiveShadow = true;
  screen.position.set(...AT);
  screen.scale.setScalar(SIZE);
  return screen;
}
