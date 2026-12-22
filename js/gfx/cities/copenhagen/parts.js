/**
 * What the models of Copenhagen share: the palette, sash and arched windows,
 * rods, cornices, balustrades, patinated spires and little bronze or stone
 * figures. Flat details go into the 'fine' and 'spark' parts of a Bake, which
 * cast no shadow and so cost half as much; fine() takes them out again as
 * meshes and must run before build(). Uses kit.js, its geometry merger and the
 * shapes, skins and streets of ../shared/.
 */
import { THREE, G, MAT, col } from '../../kit.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';
import { archPane, mix, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';

export const TAU = Math.PI * 2;
export const PAL = {
  white: '#fffaf0', cream: '#f8ecd6', shade: '#e0d2ba',
  granite: '#cfc8bb', graniteLight: '#efe8da', sand: '#d2bd94', sandLight: '#f3e4c2',
  brick: '#86452f', brickLight: '#bd7a58', tile: '#a8452a', tileLight: '#df8358',
  slate: '#38424e', slateLight: '#74808e', iron: '#23282c', ironLight: '#5a6468',
  copper: '#3f8f80', copperLight: '#a4dccb', copperDark: '#2a6a60',
  gold: '#d69a1e', goldLight: '#ffe07a', bulb: '#ffe08a', wood: '#8a5c38', woodLight: '#c79a64',
};
const GLASS = ['#26313f', '#2f3b4b', '#212a36'],
  SKY = ['#7d97b4', '#a2b8ce', '#5e7690'];
export const FINE = { mat: 'fine' };

/** The parts of a Bake that throw no shadow, as one mesh per material. */
export function fine(b) {
  const meshes = [];
  for (const [part, material] of [['fine', MAT.matte], ['spark', MAT.paint]]) {
    const list = b.parts[part];
    delete b.parts[part];
    if (!list) continue;
    const mesh = new THREE.Mesh(mergeGeometries(list, false), material);
    for (const g of list) g.dispose();
    mesh.receiveShadow = true;
    meshes.push(mesh);
  }
  return meshes;
}

export function shade(c, k) {
  const v = col(c).clone().multiplyScalar(k);
  return v.setRGB(Math.min(1, v.r), Math.min(1, v.g), Math.min(1, v.b));
}

/** A tapering rod from p to q, open at both ends. */
const UP = new THREE.Vector3(0, 1, 0);
export function rod(b, p, q, r, colour, { r2 = r, seg = 5, to, mat } = {}) {
  const a = new THREE.Vector3(...p),
    v = new THREE.Vector3(...q).sub(a),
    g = new THREE.CylinderGeometry(r2, r, v.length(), seg, 1, true);
  g.translate(0, v.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, v.normalize()));
  b.add(g, colour, { at: p, to, mat });
}

/** Do something `n` times round a circle, on the side that faces the viewer. */
export function ring(b, n, r, fn, { from = -0.2, turn = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * TAU;
    if (Math.cos(a) > from) b.sub({ rot: [0, a, 0] }, (p) => p.sub({ at: [0, 0, r] }, (q) => fn(q, i, a)));
  }
}

/** A block of coloured masonry standing on y, z at its middle. */
export function block(b, skin, x, y, z, w, h, d, low, high) {
  clad(b, skin, G.box(w, h, d, { base: true }), low, { at: [x, y, z], to: high });
}

/** A sash window centred on x, y with glazing bars, on the plane z. */
export function sash(b, x, y, w, h, { z = 0, cols = 2, rows = 3, frame = PAL.white, sill = true, i = 0, edge = 0.024, head = 0 } = {}) {
  const k = Math.abs(Math.round(i * 7 + x * 13 + y * 5)) % 3;
  b.add(pane(w + 2 * edge, h + 2 * edge), frame, { at: [x, y, z + 0.005], ...FINE });
  b.add(pane(w, h), GLASS[k], { at: [x, y, z + 0.009], to: SKY[(k + Math.abs(Math.round(y * 9))) % 3], ...FINE });
  if (k === 1) for (const s of [-1, 1]) b.add(pane(w * 0.2, h * 0.94), '#a7a5ac', { at: [x + s * w * 0.38, y, z + 0.011], to: '#e2deda', ...FINE });
  for (let j = 1; j < cols; j++) b.add(pane(0.012, h), frame, { at: [x + (j / cols - 0.5) * w, y, z + 0.014], ...FINE });
  for (let j = 1; j < rows; j++) b.add(pane(w, 0.011), frame, { at: [x, y + (j / rows - 0.5) * h, z + 0.014], ...FINE });
  if (sill) b.add(G.box(w + 2 * edge + 0.03, 0.022, 0.04), PAL.shade, { at: [x, y - h / 2 - edge - 0.008, z + 0.018], to: frame, ...FINE });
  if (head) b.add(G.box(w + 2 * edge + 0.03, head, 0.03), PAL.shade, { at: [x, y + h / 2 + edge + head / 2, z + 0.014], to: frame, ...FINE });
}

/** A round-headed window or doorway standing on y. */
export function arched(b, x, y, w, h, { z = 0, frame = PAL.white, edge = 0.028, bars = 2, low, high, key = false, sill = true } = {}) {
  b.add(archPane(w + 2 * edge, h + edge * 1.4), frame, { at: [x, y - edge * 0.4, z + 0.005], ...FINE });
  b.add(archPane(w, h), low || GLASS[0], { at: [x, y, z + 0.009], to: high || SKY[0], ...FINE });
  if (bars) {
    b.add(pane(0.012, h * 0.98), frame, { at: [x, y + h * 0.49, z + 0.013], ...FINE });
    for (let j = 1; j <= bars; j++) b.add(pane(w, 0.011), frame, { at: [x, y + ((h - w / 2) * j) / bars, z + 0.013], ...FINE });
  }
  if (key) b.add(G.box(w * 0.2, w * 0.3, 0.03), PAL.shade, { at: [x, y + h + edge, z + 0.012], to: PAL.white, ...FINE });
  if (sill) b.add(G.box(w + 2 * edge + 0.03, 0.02, 0.036), PAL.shade, { at: [x, y - edge - 0.004, z + 0.016], to: frame, ...FINE });
}

/** A moulded cornice, its top at y, projecting from a wall w wide and d deep. */
export function cornice(b, y, w, d, { z = 0, h = 0.09, out = 0.05, low = PAL.shade, high = PAL.white, teeth = 0 } = {}) {
  box(b, low, 0, y - h * 0.8, z, w + out * 0.7, h * 0.4, d + out * 0.7, high);
  box(b, low, 0, y - h * 0.42, z, w + out * 1.4, h * 0.36, d + out * 1.4, high);
  box(b, high, 0, y - h * 0.12, z, w + out * 2, h * 0.24, d + out * 2);
  for (let i = 0; i < teeth; i++) b.add(pane((w / teeth) * 0.5, h * 0.3), high, { at: [((i + 0.5) / teeth - 0.5) * w, y - h * 1.12, z + d / 2 + 0.006], ...FINE });
}

/** Rail, balusters and piers from x0 to x1, standing on y. */
export function balustrade(b, x0, x1, y, z, h = 0.12, { low = PAL.shade, high = PAL.white, piers = 0 } = {}) {
  const w = x1 - x0,
    x = (x0 + x1) / 2,
    n = Math.round(w / 0.052);
  box(b, low, x, y + h * 0.09, z, w, h * 0.18, 0.05, high);
  box(b, high, x, y + h * 0.91, z, w + 0.01, h * 0.18, 0.06);
  for (let i = 0; i < n; i++) b.add(pane(0.022, h * 0.7), low, { at: [x0 + ((i + 0.5) * w) / n, y + h * 0.48, z + 0.012], to: high, ...FINE });
  for (let i = 0; i < piers; i++) box(b, low, x0 + (i * w) / Math.max(1, piers - 1), y + h * 0.55, z, 0.06, h * 1.1, 0.075, high);
}

export const gilt = (b, g, at, o = {}) => b.add(g, PAL.gold, { at, to: PAL.goldLight, ...o });
export function finial(b, y, r = 0.03, tall = 0.12, x = 0, z = 0) {
  gilt(b, G.sphere(r, 8, 6), [x, y + r * 0.8, z]);
  rod(b, [x, y + r, z], [x, y + tall, z], r * 0.22, PAL.gold, { to: PAL.goldLight, seg: 4 });
}

/**
 * A baroque copper spire on y = 0: a bell roof, an open lantern with columns, a
 * second bell and a needle. `r` is half the width of the tower, `h` its height.
 */
export function spire(b, r, h, { sides = 8, crowns = 0, tint = PAL.copper, light = PAL.copperLight } = {}) {
  const turn = Math.PI / sides,
    wide = sides === 4 ? Math.SQRT2 : 1.09,
    shell = (pts, n = sides, wrap = [2, 1]) => {
      const g = G.lathe(pts.map(([u, v]) => [u * r, v * h]), n).toNonIndexed();
      g.computeVertexNormals();
      clad(b, 'copper', g, tint, { rot: [0, Math.PI / n, 0], to: light, wrap });
    };
  shell([[wide, 0], [wide * 0.98, 0.012], [wide * 0.8, 0.045], [wide * 0.62, 0.09], [wide * 0.52, 0.14], [wide * 0.5, 0.185]]);
  b.add(G.cyl(r * 0.36, r * 0.36, h * 0.13, 8, { base: true }), '#20463f', { at: [0, h * 0.185, 0], rot: [0, turn, 0], to: '#3c7467' });
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * (TAU / 8);
    if (Math.cos(a) > -0.3) b.add(G.box(r * 0.09, h * 0.13, r * 0.09, { base: true }), tint, { at: [Math.sin(a) * r * 0.45, h * 0.185, Math.cos(a) * r * 0.45], rot: [0, a, 0], to: light });
  }
  shell([[0.62, 0.305], [0.64, 0.32], [0.6, 0.335], [0.44, 0.38], [0.24, 0.43], [0.19, 0.47]], 8);
  shell([[0.21, 0.465], [0.235, 0.49], [0.19, 0.52], [0.13, 0.66], [0.07, 0.84], [0.02, 0.985]], 8, [1, 2]);
  for (let i = 0; i < crowns; i++) crown(b, 0, h * (0.56 + i * 0.12), 0, r * (0.34 - i * 0.07));
  finial(b, h * 0.975, r * 0.09 + 0.012, h * 0.07 + 0.05);
}

/** A gilded royal crown round a spire. */
export function crown(b, x, y, z, r) {
  b.add(G.torus(r * 0.8, r * 0.16, 5, 12), PAL.gold, { at: [x, y, z], rot: [Math.PI / 2, 0, 0], to: PAL.goldLight });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    if (Math.cos(a) > -0.4) b.add(G.cone(r * 0.2, r * 0.75, 4), PAL.gold, { at: [x + Math.sin(a) * r * 0.86, y + r * 0.45, z + Math.cos(a) * r * 0.86], rot: [Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25], to: PAL.goldLight });
  }
}

/** A robed figure about a quarter of a unit tall, for roofs and niches. */
export function figure(b, x, y, z, s, low, high, { arm = 0, staff = false, turn = 0 } = {}) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: s }, (p) => {
    p.add(G.box(0.1, 0.03, 0.09, { base: true }), low, { to: high });
    p.add(G.lathe([[0.046, 0.03], [0.04, 0.08], [0.027, 0.135], [0.042, 0.19], [0.03, 0.212], [0.01, 0.222]], 7), low, { scale: [1, 1, 0.75], to: high });
    p.add(G.sphere(0.02, 7, 5), high, { at: [0, 0.242, 0.003] });
    for (const e of [-1, 1]) rod(p, [e * 0.036, 0.196, 0], [e * (0.052 + (e > 0 ? arm * 0.05 : 0)), e > 0 && arm ? 0.196 + arm * 0.07 : 0.115, 0.028], 0.0115, low, { to: high, seg: 4 });
    if (staff) rod(p, [0.066, 0.03, 0.03], [0.066, 0.31, 0.03], 0.005, low, { to: high, seg: 3 });
  });
}

/** An urn or vase for parapets. */
export function urn(b, x, y, z, s, low = PAL.shade, high = PAL.white) {
  b.add(G.lathe([[0.03, 0], [0.026, 0.02], [0.012, 0.035], [0.036, 0.07], [0.034, 0.095], [0.018, 0.108], [0.026, 0.12], [0, 0.15]].map(([r, v]) => [r * s, v * s]), 7), low, { at: [x, y, z], to: high });
}

/** The scrolled gable of the Dutch Renaissance, as an outline from the left foot. */
export function scrolled(w, h, foot = 0) {
  const a = w / 2,
    half = [[-1, 0], [-1, 0.16], [-0.94, 0.2], [-0.86, 0.24], [-0.76, 0.34], [-0.7, 0.46], [-0.6, 0.48], [-0.55, 0.54], [-0.42, 0.6], [-0.36, 0.7], [-0.34, 0.78], [-0.22, 0.8], [-0.2, 0.86], [-0.1, 0.97], [0, 1]];
  return [...half, ...half.slice(0, -1).reverse().map(([u, v]) => [-u, v])].map(([u, v]) => [u * a, foot + v * h]);
}
/** A gable of brick with a pale coping along its scrolls. */
export function gable(b, w, h, { depth = 0.06, low = PAL.brick, high = PAL.brickLight, skin = 'brick', trim = PAL.sandLight, size = 0.022 } = {}) {
  const points = scrolled(w, h);
  clad(b, skin, G.extrude(points, depth), low, { to: high });
  for (let i = 1; i < points.length; i++) {
    const [p, q] = [points[i - 1], points[i]],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    b.add(G.box(l + size * 0.6, size, depth + 0.03), mix(trim, '#8c7a5c', 0.15), { at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], rot: [0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])], to: trim });
  }
  rod(b, [0, h, 0], [0, h + 0.1 * Math.min(1, w * 1.6), 0], 0.02 * Math.min(1, w * 1.6), trim, { r2: 0.003, seg: 4 });
}

/** A lantern on a post, dark green with a warm light. */
export function lantern(b, x, y, z, h = 0.62) {
  const post = '#1d3028';
  b.add(G.lathe([[0.034, 0], [0.034, 0.03], [0.018, 0.05], [0.014, h * 0.3], [0.009, h * 0.36], [0.009, h - 0.02], [0.024, h]], 6), post, { at: [x, y, z], to: '#3f5c4e' });
  b.add(G.cyl(0.042, 0.026, 0.085, 6, { base: true }), '#ffe9b0', { at: [x, y + h, z], to: '#fffbe8', mat: 'glow' });
  b.add(G.cone(0.056, 0.05, 6, { base: true }), post, { at: [x, y + h + 0.085, z], to: '#3f5c4e' });
}
