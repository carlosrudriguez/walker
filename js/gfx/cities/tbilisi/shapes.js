/**
 * Building blocks for Tbilisi at blue hour: walls cut fine enough to take pools of
 * lamplight, openings with round, pointed or horseshoe heads, windows with their
 * lamps on, rings of voussoirs, and the flared Georgian cross for the domes.
 * Everything is added to a Bake. Uses kit.js and the shapes of ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';

export const GOLD = '#ffb83c',
  GOLD_LIGHT = '#ffeaa0';

// A box standing on y = 0 whose faces are divided every `step` units.
export const block = (w, h, d, step = 0.3) => {
  const n = (v) => Math.max(1, Math.min(14, Math.round(v / step)));
  const g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d));
  g.translate(0, h / 2, 0);
  return g;
};
// The same, with a surface from ../shared/skins.js.
export const wall = (b, skin, x, y, z, w, h, d, low, high, step) => clad(b, skin, block(w, h, d, step), low, { at: [x, y, z], to: high });

// The front and the top of a window sill, one unit wide.
const LEDGE = new THREE.BufferGeometry();
LEDGE.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.02, 0.04, 0.5, -0.02, 0.04, 0.5, 0, 0.04, -0.5, -0.02, 0.04, 0.5, 0, 0.04, -0.5, 0, 0.04, -0.5, 0, 0.04, 0.5, 0, 0.04, 0.5, 0, 0, -0.5, 0, 0.04, 0.5, 0, 0, -0.5, 0, 0], 3));
LEDGE.computeVertexNormals();

// A little tuft of leaves or petals, four faces.
export const tuft = (r) => new THREE.TetrahedronGeometry(r * 1.35);

// Outline of an opening standing on y = 0. `kind`: round, pointed, horseshoe or flat.
export function opening(w, h, kind = 'round', n = 5) {
  if (kind === 'flat') return pane(w, h).translate(0, h / 2, 0);
  if (kind === 'round') return archPane(w, h);
  const r = w / 2,
    s = new THREE.Shape();
  if (kind === 'pointed') {
    const y = h - r * 1.25;
    s.moveTo(-r, 0);
    s.lineTo(r, 0);
    s.lineTo(r, y);
    s.quadraticCurveTo(r, y + r * 0.72, 0, h);
    s.quadraticCurveTo(-r, y + r * 0.72, -r, y);
  } else {
    const a = 0.42,
      y = h - r,
      foot = r * Math.cos(a);
    s.moveTo(-foot, 0);
    s.lineTo(foot, 0);
    s.lineTo(foot, y - r * Math.sin(a));
    s.absarc(0, y, r, -a, Math.PI + a, false);
  }
  return new THREE.ShapeGeometry(s, n);
}

/**
 * A window or door facing +z, centred on x and standing on y. Lit ones glow, dark
 * ones reflect the evening. `cols` and `rows` count the panes; `trim` is the
 * surround, `sill` a ledge below it.
 */
export function window_(b, x, y, z, w, h, { kind = 'flat', lit = true, cols = 2, rows = 2, frame = '#4a3428', trim = '#f4e6cc', sill = true, warm = 0 } = {}) {
  if (trim) b.add(opening(w + 0.045, h + 0.03, kind), trim, { at: [x, y, z + 0.004] });
  b.add(opening(w, h, kind), frame, { at: [x, y, z + 0.008] });
  const e = Math.min(0.018, w * 0.12),
    glass = opening(w - e, h - e * 0.7, kind);
  if (lit) b.add(glass, ['#ffa032', '#ffb648', '#ff8c28'][warm % 3], { at: [x, y, z + 0.012], to: ['#ffe49a', '#fff2c0', '#ffcc70'][warm % 3], mat: 'glow' });
  else b.add(glass, '#2c3358', { at: [x, y, z + 0.012], to: '#6a72a8' });
  const bar = Math.max(0.007, w * 0.045);
  for (let i = 1; i < cols; i++) b.add(pane(bar, h * 0.94), frame, { at: [x + (i / cols - 0.5) * w, y + h * 0.47, z + 0.016] });
  for (let i = 1; i < rows; i++) b.add(pane(w * 0.94, bar), frame, { at: [x, y + (h * i) / rows, z + 0.016] });
  if (sill && trim) b.add(LEDGE, trim, { at: [x, y, z], scale: [w + 0.07, 1, 1] });
}

// Alternating stones round the head of an arch of radius `r` centred on (x, y).
export function voussoirs(b, x, y, z, r, thick, n, tones, a0 = 0, a1 = Math.PI) {
  for (let i = 0; i < n; i++) {
    const s = new THREE.Shape(),
      u = a0 + ((a1 - a0) * i) / n,
      v = a0 + ((a1 - a0) * (i + 1)) / n;
    s.moveTo(r * Math.cos(u), r * Math.sin(u));
    s.lineTo((r + thick) * Math.cos(u), (r + thick) * Math.sin(u));
    s.lineTo((r + thick) * Math.cos(v), (r + thick) * Math.sin(v));
    s.lineTo(r * Math.cos(v), r * Math.sin(v));
    b.add(new THREE.ShapeGeometry(s), tones[i % tones.length], { at: [x, y, z] });
  }
}

// A cross with flared arms, as Georgian churches carry, standing on y.
export function cross(b, x, y, z, h, { mat = 'glow', low = GOLD, high = GOLD_LIGHT } = {}) {
  const u = h * 0.33,
    v = y + h * 0.62,
    arm = (l) => G.extrude([[-h * 0.03, 0], [h * 0.03, 0], [h * 0.075, l], [-h * 0.075, l]], h * 0.07);
  b.add(arm(h * 0.36), low, { at: [x, v, z], to: high, mat });
  for (const s of [-1, 1]) b.add(arm(u), low, { at: [x, v, z], rot: [0, 0, s * Math.PI * 0.5], to: high, mat });
  b.add(arm(h * 0.62), low, { at: [x, v, z], rot: [0, 0, Math.PI], to: high, mat });
  b.add(G.sphere(h * 0.075, 8, 6), low, { at: [x, y, z], to: high, mat });
}

// A roof with two slopes; the gable faces +z and the ridge runs back `d` units.
// The skin 'gilt' gives plain gilding instead of tiles.
export function gable(b, skin, x, y, z, w, h, d, low, high, over = 0.05) {
  for (const s of [-1, 1]) {
    const g = new THREE.BufferGeometry(),
      e = (s * w) / 2 + s * over,
      drop = (-h * over * 2) / w,
      p = [[e, drop, 0], [0, h, 0], [0, h, -d], [e, drop, -d]];
    const order = s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => p[i]), 3));
    g.computeVertexNormals();
    if (skin === 'gilt') b.add(g, low, { at: [x, y, z], to: high, mat: 'paint' });
    else clad(b, skin, g, low, { at: [x, y, z], to: high });
  }
}

// The stone triangle under such a roof, facing +z.
export const pediment = (w, h) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, h, 0], 3));
  g.computeVertexNormals();
  return g;
};

// A thin moulding along the two slopes of a gable.
export function raking(b, x, y, z, w, h, t, tone, deep = 0.06) {
  const l = Math.hypot(w / 2, h),
    a = Math.atan2(h, w / 2);
  for (const s of [-1, 1]) b.add(G.box(l + t * 0.6, t, deep), tone, { at: [x + (s * w) / 4, y + h / 2, z], rot: [0, 0, -s * a] });
}
