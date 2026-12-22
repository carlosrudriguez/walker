/**
 * The towers of the Sagrada Família. bellTower() is one of the slender Nativity
 * or Passion towers, with its seated apostle and mosaic pinnacle; lantern() one
 * of the later central towers, topped by an evangelist's winged creature, by
 * Mary's star or by the great cross of Jesus. Each stands on y = 0 at x, z.
 * Uses the skins of ./skins.js and the carving tools of ./sculpt.js.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { FINE, TAU, flat, gem, saint } from './sculpt.js';
import { TOWER_BAYS } from './skins.js';

const STONE = '#c39a62',
  PALE = '#f4ddb0',
  WHITE = '#fffaf0',
  GOLD = '#f0b024',
  GOLD_LIGHT = '#ffe07a';

// Lathe outline with evenly spaced rings, so that the painted bays run true.
const outline = (r0, h, tip, bend, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [r0 * (tip + (1 - tip) * Math.pow(1 - Math.pow(t, bend), 0.86)), t * h];
  });
const radius = (pts, y) => {
  for (let i = 1; i < pts.length; i++) if (y <= pts[i][1]) return pts[i - 1][0] + ((pts[i][0] - pts[i - 1][0]) * (y - pts[i - 1][1])) / (pts[i][1] - pts[i - 1][1]);
  return pts[pts.length - 1][0];
};

// Ribs that stand proud of the skin, on the side towards the viewer.
function ribs(b, pts, n, turn, colour, to, from = 0) {
  const h = pts[pts.length - 1][1];
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * TAU;
    if (Math.cos(a) < 0.05) continue;
    flat(b, G.tube(Array.from({ length: 6 }, (_, k) => {
      const y = from + (h * 0.985 - from) * (k / 5),
        r = radius(pts, y) + 0.004;
      return [r * Math.sin(a), y, r * Math.cos(a)];
    }), 0.0105, 7, 3), colour, [0, 0, 0], to);
  }
}

// Subirachs would call it a bishop's ring, mitre and staff in one.
function pinnacle(b, y, s, accent, second) {
  b.sub({ at: [0, y, 0], scale: s }, (p) => {
    p.add(G.lathe([[0.052, 0], [0.03, 0.06], [0.034, 0.14], [0.026, 0.2]], 7), PALE, { to: WHITE });
    // the faceted knop with its white balls
    p.add(G.ico(0.066, 0), accent, { at: [0, 0.23, 0], scale: [1, 1.35, 1], to: second });
    for (let i = 0; i < 6; i++) flat(p, gem(0.024), WHITE, [0.07 * Math.cos((i / 6) * TAU), 0.23, 0.07 * Math.sin((i / 6) * TAU)]);
    p.add(G.cyl(0.016, 0.026, 0.16, 5), second, { at: [0, 0.38, 0], to: GOLD_LIGHT });
    // the crosier: a shield on edge, fringed with white balls, a cross in the middle
    p.sub({ at: [0, 0.52, 0], rot: [0, 0.35, 0] }, (q) => {
      q.add(G.cyl(0.088, 0.088, 0.034, 12), GOLD, { rot: [Math.PI / 2, 0, 0], to: GOLD_LIGHT });
      flat(q, new THREE.CircleGeometry(0.068, 12), accent, [0, 0, 0.0185]);
      flat(q, G.box(0.1, 0.026, 0.012), WHITE, [0, 0, 0.022]);
      flat(q, G.box(0.026, 0.1, 0.012), WHITE, [0, 0, 0.022]);
      for (let i = 0; i < 10; i++) flat(q, gem(0.02), WHITE, [0.1 * Math.cos((i / 10) * TAU), 0.1 * Math.sin((i / 10) * TAU), 0]);
    });
    for (const [u, v] of [[-0.05, 0.66], [0.05, 0.66], [0, 0.69]]) flat(p, gem(0.022), WHITE, [u, v, 0]);
  });
}

export function bellTower(b, x, z, h, { r = 0.27, accent, second = GOLD, far = false, tones = [STONE, PALE] }) {
  const pts = outline(r, h, 0.2, 2.1, far ? 9 : 14);
  b.sub({ at: [x, 0, z] }, (p) => {
    clad(p, 'bcnBelfry', G.lathe(pts, far ? 12 : 20), tones[0], { to: tones[1], wrap: [12 / TOWER_BAYS, 1] });
    pinnacle(p, h - 0.02, far ? 0.85 : 1, accent, second);
    if (far) return;
    ribs(p, pts, 12, 0, tones[0], tones[1], h * 0.36);
    for (const t of [0.44, 0.66, 0.84]) p.add(G.torus(radius(pts, t * h) + 0.008, 0.013, 4, 18), PALE, { at: [0, t * h, 0], rot: [Math.PI / 2, 0, 0], ...FINE });
    // an apostle under a pointed canopy, where the square foot turns round
    const y = h * 0.46,
      out = radius(pts, y);
    p.add(G.lathe([[0.02, -0.12], [0.05, -0.04], [0.09, 0]], 6), STONE, { at: [0, y, out + 0.02], to: PALE, ...FINE });
    saint(p, 0, y, out + 0.05, 0.26, { arms: 'book' });
    p.add(G.cone(0.085, 0.17, 5, { base: true }), STONE, { at: [0, y + 0.27, out + 0.02], to: WHITE, ...FINE });
  });
}

// ---------- the central towers ----------
function creature(b, y, kind) {
  b.sub({ at: [0, y, 0] }, (p) => {
    p.add(G.cone(0.07, 0.13, 6, { base: true }), GOLD, { at: [0, 0.02, 0], to: GOLD_LIGHT });
    p.add(G.ico(0.062, 1), WHITE, { at: [0, 0.2, 0], scale: [0.9, 1.25, 1] });
    p.add(gem(0.038), WHITE, { at: [0, 0.31, 0.02], ...FINE });
    // wings spread to either side, a book of gold at the feet
    for (const e of [-1, 1]) {
      const wing = [[0, 0], [0.12 * e, 0.13], [0.26 * e, 0.15], [0.2 * e, 0.03], [0.13 * e, -0.06], [0.05 * e, -0.09]];
      p.add(G.extrude(e > 0 ? wing.reverse() : wing, 0.03), '#e9dfcc', { at: [e * 0.02, 0.21, -0.01], to: WHITE });
      for (let k = 1; k < 4; k++) flat(p, G.box(0.006, 0.12, 0.006), '#c9b99c', [e * (0.05 + k * 0.045), 0.25, 0.012], undefined, [0, 0, e * -0.5]);
    }
    if (kind === 'bull') for (const e of [-1, 1]) flat(p, G.cone(0.012, 0.06, 4), GOLD, [e * 0.035, 0.355, 0.02], undefined, [0, 0, e * -0.7]);
    if (kind === 'eagle') flat(p, G.cone(0.014, 0.05, 4), GOLD, [0, 0.31, 0.065], undefined, [Math.PI / 2, 0, 0]);
    if (kind === 'lion') flat(p, G.torus(0.04, 0.017, 4, 8), GOLD_LIGHT, [0, 0.31, 0.012]);
    if (kind === 'man') flat(p, G.torus(0.055, 0.007, 4, 12), GOLD_LIGHT, [0, 0.32, -0.02]);
    flat(p, G.box(0.09, 0.055, 0.03), GOLD_LIGHT, [0, 0.13, 0.075]);
    p.add(G.sphere(0.026, 6, 5), WHITE, { at: [0, 0.4, 0], ...FINE });
  });
}

function star(b, y) {
  // a crown of twelve gold stars, and the great star that is lit at night
  b.add(G.lathe([[0.085, 0], [0.05, 0.06], [0.045, 0.16], [0.02, 0.24]], 8), WHITE, { at: [0, y, 0] });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    flat(b, G.cone(0.014, 0.09, 4), GOLD, [0.075 * Math.sin(a), y + 0.1, 0.075 * Math.cos(a)], GOLD_LIGHT, [Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35]);
  }
  b.add(G.ico(0.075, 0), '#fff0ae', { at: [0, y + 0.42, 0], mat: 'glow' });
  const up = new THREE.Vector3(0, 1, 0),
    p = new THREE.IcosahedronGeometry(1, 0).attributes.position,
    seen = new Set();
  for (let i = 0; i < p.count; i++) {
    const d = new THREE.Vector3().fromBufferAttribute(p, i).normalize(),
      key = d.toArray().map((v) => v.toFixed(2)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d));
    b.add(G.cone(0.04, 0.17, 5), '#ffe88c', { at: [d.x * 0.13, y + 0.42 + d.y * 0.13, d.z * 0.13], rot: [e.x, e.y, e.z], to: '#fffbe0', mat: 'glow' });
  }
}

function greatCross(b, y) {
  // four arms, each opening towards its end, in white glaze with a heart of light
  b.add(G.lathe([[0.11, 0], [0.075, 0.05], [0.06, 0.13], [0.05, 0.16]], 10), WHITE, { at: [0, y, 0] });
  const at = y + 0.5,
    arm = G.lathe([[0, 0], [0.04, 0.0], [0.04, 0.1], [0.075, 0.23], [0.055, 0.25], [0, 0.25]], 4);
  const down = G.lathe([[0.07, 0], [0.04, 0.12], [0.04, 0.36]], 4);
  b.add(down, '#e8e4da', { at: [0, y + 0.14, 0], rot: [0, Math.PI / 4, 0], to: WHITE });
  for (const rot of [[0, 0, 0], [0, 0, Math.PI / 2], [0, 0, -Math.PI / 2], [Math.PI / 2, 0, 0], [-Math.PI / 2, 0, 0]]) b.add(arm, '#f3efe6', { at: [0, at, 0], rot, to: '#ffffff' });
  for (const [u, v] of [[0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.13]]) flat(b, G.box(0.03, 0.03, 0.01), '#9ecbe4', [u, at + v, 0.05]);
  b.add(G.ico(0.062, 0), '#ffe9a0', { at: [0, at, 0.02], mat: 'glow' });
}

/** `top` is 'cross', 'star' or an evangelist: 'man', 'lion', 'bull', 'eagle'. */
export function lantern(b, x, z, h, { r, top, from = 0 }) {
  const main = top === 'cross',
    pts = outline(r, h, main ? 0.2 : 0.24, 1.75, 14).filter(([, y]) => y >= from);
  b.sub({ at: [x, 0, z] }, (p) => {
    clad(p, 'bcnLantern', G.lathe(pts, main ? 24 : 16), '#cba875', { to: '#fff2d6', wrap: [(main ? 12 : 8) / TOWER_BAYS, 1] });
    ribs(p, pts, main ? 12 : 8, 0, '#d8bb8a', WHITE, from);
    const crown = radius(pts, h * 0.93) + 0.012;
    p.add(G.torus(crown, 0.016, 4, 16), WHITE, { at: [0, h * 0.93, 0], rot: [Math.PI / 2, 0, 0], ...FINE });
    for (let i = 0; i < 8; i++) flat(p, G.cone(0.014, 0.07, 4), WHITE, [crown * Math.sin((i / 8) * TAU), h * 0.93 + 0.04, crown * Math.cos((i / 8) * TAU)]);
    if (main) greatCross(p, h - 0.01);
    else if (top === 'star') star(p, h - 0.01);
    else creature(p, h - 0.01, top);
  });
}
