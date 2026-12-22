/**
 * The roofs of Paris: slate or zinc mansards, straight, bowed or in two tiers,
 * with stone and zinc dormers, round lucarnes, cast ridges, skylights, painters'
 * studios and roof gardens, and the long chimney walls with their terracotta
 * pots. A roof sits on a house whose front stands on z = 0. Uses kit.js,
 * ./facade.js, ./materials.js and the skins of ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { archPane, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { GLASS, SHADE, SKY, TRIM } from './facade.js';
import { railing, thin } from './materials.js';

// skin, foot, top, lead trim
export const COVER = {
  slate: ['slate', '#434f68', '#8290ac', '#8e9cb4'],
  zinc: ['parisZinc', '#6d7f9c', '#aebdd2', '#c2cede'],
  lead: ['parisZinc', '#59687e', '#94a4ba', '#aebbcc'],
};

// A band of roof between two plans, each [left, right, front, back].
function band([l0, r0, f0, k0], y0, [l1, r1, f1, k1], y1) {
  const A = [[l0, y0, f0], [r0, y0, f0], [r0, y0, k0], [l0, y0, k0]],
    B = [[l1, y1, f1], [r1, y1, f1], [r1, y1, k1], [l1, y1, k1]],
    pos = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pos.push(...A[i], ...A[j], ...B[j], ...A[i], ...B[j], ...B[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** A dormer with its foot on y and its window in the plane z. */
export function dormer(b, x, y, z, { w = 0.17, h = 0.27, kind = 'gable', cover = 'slate', lit = false, deep = 0.3 } = {}) {
  const [, low, high] = COVER[cover],
    glass = lit ? ['#f0a03c', '#ffe6a4'] : [GLASS[Math.floor(x * 7 + 900) % 3], SKY[Math.floor(x * 5 + 900) % 3]];
  if (kind === 'eye') {
    // a round lucarne in a zinc frame
    const r = w * 0.52;
    b.add(G.cyl(r + 0.035, r + 0.035, deep * 0.7, 12), SHADE, { at: [x, y + r + 0.03, z - deep * 0.33], rot: [Math.PI / 2, 0, 0], to: TRIM });
    thin(b, new THREE.CircleGeometry(r * 0.82, 12), glass[0], { at: [x, y + r + 0.03, z + deep * 0.02 + 0.004], to: glass[1] });
    for (const a of [0, Math.PI / 2]) thin(b, pane(0.01, r * 1.6), TRIM, { at: [x, y + r + 0.03, z + deep * 0.02 + 0.008], rot: [0, 0, a] });
    return;
  }
  box(b, SHADE, x, y + h / 2, z - deep / 2, w, h, deep, TRIM);
  const round = kind === 'arch';
  thin(b, round ? archPane(w * 0.66, h * 0.86) : pane(w * 0.66, h * 0.8), glass[0], { at: [x, y + (round ? 0.02 : h * 0.47), z + 0.004], to: glass[1] });
  thin(b, pane(0.011, h * 0.78), TRIM, { at: [x, y + h * 0.46, z + 0.008] });
  thin(b, pane(w * 0.66, 0.009), TRIM, { at: [x, y + h * 0.58, z + 0.008] });
  if (kind === 'gable') {
    b.add(G.prism(w + 0.07, 0.08, deep + 0.05), low, { at: [x, y + h, z - deep / 2 + 0.02], to: high });
    thin(b, G.extrude([[-w / 2 - 0.045, 0], [w / 2 + 0.045, 0], [0, 0.09]], 0.012), SHADE, { at: [x, y + h, z + 0.052], to: TRIM });
  } else {
    b.add(G.cyl(w * 0.56, w * 0.56, deep + 0.05, 10), low, { at: [x, y + h, z - deep / 2 + 0.02], rot: [Math.PI / 2, 0, 0], scale: [1, 1, round ? 0.72 : 0.3], to: high });
  }
  thin(b, G.box(w + 0.07, 0.02, 0.06), SHADE, { at: [x, y + 0.008, z + 0.02], to: TRIM });
}

/** A chimney wall with a row of pots; `turn` sets it along the party wall. */
export function chimney(b, x, y, z, long, tall, rand, turn = false) {
  const deep = 0.13,
    n = Math.max(2, Math.round(long / 0.075));
  b.sub({ at: [x, y, z], rot: [0, turn ? Math.PI / 2 : 0, 0] }, (p) => {
    clad(p, 'parisStone', G.box(long, tall, deep), '#cdbb9e', { at: [0, tall / 2, 0], to: '#f4e8d2' });
    box(p, SHADE, 0, tall - 0.045, 0, long + 0.03, 0.024, deep + 0.03, TRIM);
    box(p, '#c4b498', 0, tall + 0.012, 0, long + 0.015, 0.028, deep + 0.02, '#e4d8c2');
    for (let i = 0; i < n; i++) {
      const h = 0.075 + rand() * 0.05,
        u = ((i + 0.5) / n - 0.5) * (long - 0.02);
      p.add(G.cyl(0.018, 0.024, h, 6, { base: true, open: true }), rand() < 0.75 ? '#b25a34' : '#c4865a', { at: [u, tall + 0.024, 0], to: '#e89a68' });
      if (rand() < 0.3) thin(p, G.cone(0.026, 0.026, 6), '#5c6470', { at: [u, tall + h + 0.044, 0], to: '#98a2b0' });
    }
  });
}

/**
 * The roof of a house `w` wide and `d` deep with its eaves on y = 0. `open`
 * lists the free ends (-1 left, 1 right), where the slope turns the corner.
 */
export function mansard(b, { w, d, rise = 0.62, cover = 'slate', shape = 'straight', open = [], dormers = 4, style = 'gable', stacks = 2, extra }, rand) {
  const [skin, low, high, trim] = COVER[cover],
    x = w / 2,
    lean = rise * 0.34,
    side = (s, k) => (open.includes(s) ? lean * k : 0),
    plan = (k) => [-x + side(-1, k), x - side(1, k), -lean * k, -d + lean * k];
  const tiers = shape === 'bowed' ? [[0, 0], [0.24, 0.42], [0.62, 0.8], [1, 1]] : shape === 'double' ? [[0, 0], [0.5, 0.56], [0.56, 0.56], [1, 1]] : [[0, 0], [1, 1]];
  // each tier is [share of the lean, share of the rise]
  for (let i = 1; i < tiers.length; i++) clad(b, skin, band(plan(tiers[i - 1][0]), tiers[i - 1][1] * rise, plan(tiers[i][0]), tiers[i][1] * rise), low, { to: high });
  if (shape === 'double') {
    const [l, r, f] = plan(0.53);
    box(b, trim, (l + r) / 2, rise * 0.56, f + 0.012, r - l + 0.03, 0.028, 0.05);
  }
  const [l, r, f, k] = plan(1),
    mid = (l + r) / 2;
  // the shallow zinc top, its rolled edge and a cast ridge
  clad(b, 'parisZinc', band(plan(1), rise, [l + (r - l) * 0.04, r - (r - l) * 0.04, (f + k) / 2 + 0.06, (f + k) / 2 - 0.06], rise + 0.14), COVER.zinc[1], { to: COVER.zinc[2] });
  b.add(G.box(r - l + 0.04, 0.034, 0.05), trim, { at: [mid, rise, f], to: '#eef2f8' });
  for (const s of open) b.add(G.tube([[s * x, 0, 0], s < 0 ? [l, rise, f] : [r, rise, f]], 0.018, 1, 5), low, { to: trim });
  const put = shape === 'double' ? 0.3 : 0.44;
  for (let i = 0; i < dormers; i++) {
    const u = ((i + 0.5) / dormers - 0.5) * (w - (open.length ? 0.2 : 0.08)) + (open.includes(-1) ? 0.05 : 0) - (open.includes(1) ? 0.05 : 0),
      kind = style === 'mixed' ? (i % 2 ? 'arch' : 'gable') : style;
    dormer(b, u, 0.05, 0.012, { kind, cover, h: Math.min(0.28, rise * put), lit: rand() < 0.2 });
    if (shape === 'double') dormer(b, u, rise * 0.62, -lean * 0.52, { kind: 'eye', w: 0.13, cover, lit: rand() < 0.15 });
  }
  const crest = rise + 0.02;
  for (let i = 0; i < stacks; i++) {
    const s = stacks === 1 ? 0 : (i / (stacks - 1)) * 2 - 1,
      u = mid + s * ((r - l) / 2 - 0.12 - (open.length ? 0.1 : 0)),
      along = rand() < 0.5;
    chimney(b, u, crest - 0.3, -lean - 0.16 - rand() * (d * 0.3), along ? 0.34 + rand() * 0.16 : 0.44, 0.5 + rand() * 0.18, rand, !along);
  }
  if (extra) extras[extra](b, { mid, y: rise, z: f, d, rand });
}

const extras = {
  // the north light of a painter's studio
  studio(b, { mid, y, z }) {
    b.add(G.extrude([[0, 0], [0.32, 0], [0.32, 0.36], [0.24, 0.36]], 0.62), COVER.zinc[1], { at: [mid + 0.1, y - 0.04, z - 0.06], rot: [0, Math.PI / 2, 0], to: COVER.zinc[2] });
    b.sub({ at: [mid + 0.1, y - 0.04, z - 0.055], rot: [-0.588, 0, 0] }, (p) => {
      thin(p, pane(0.56, 0.38), '#f0b860', { at: [0, 0.215, 0.004], to: '#cfe0f0' });
      for (let i = 0; i <= 5; i++) thin(p, pane(0.012, 0.4), '#3a4454', { at: [(i / 5 - 0.5) * 0.56, 0.215, 0.008] });
      for (const v of [0.03, 0.16, 0.29, 0.41]) thin(p, pane(0.58, 0.012), '#3a4454', { at: [0, v, 0.008] });
    });
  },
  // pots, a railing and a parasol
  garden(b, { mid, y, z, rand }) {
    railing(b, 0.9, 0.12, [mid, y + 0.02, z + 0.01], { kind: 1 });
    for (let i = 0; i < 7; i++) {
      const u = mid + (i / 6 - 0.5) * 0.8,
        r = 0.045 + rand() * 0.03;
      thin(b, G.cyl(0.03, 0.022, 0.05, 6), '#b8643e', { at: [u, y + 0.04, z - 0.07] });
      b.add(G.ico(r, 0), i % 2 ? '#3f7a34' : '#5a8c3c', { at: [u, y + 0.08 + r, z - 0.07], scale: [1, 1.3, 1], rot: [0, i, 0], to: '#a4c45c' });
    }
    thin(b, G.cyl(0.008, 0.008, 0.36, 5, { base: true }), '#6a5a48', { at: [mid + 0.16, y, z - 0.16] });
    b.add(G.cone(0.19, 0.09, 9), '#e8dcc4', { at: [mid + 0.16, y + 0.38, z - 0.16], to: '#fffaf0' });
  },
  // skylights and a row of wireless aerials
  attic(b, { mid, y, z, d }) {
    for (const s of [-0.32, 0.28]) {
      b.add(G.box(0.24, 0.02, 0.26), '#3c4656', { at: [mid + s, y + 0.09, z - 0.22], rot: [0.32, 0, 0] });
      thin(b, G.box(0.2, 0.02, 0.22), '#8fb0d4', { at: [mid + s, y + 0.094, z - 0.218], rot: [0.32, 0, 0], to: '#e0ecf8' });
    }
    const u = mid + 0.02;
    b.add(G.cyl(0.007, 0.007, 0.5, 4, { base: true }), '#4a505a', { at: [u, y + 0.1, z - d * 0.4] });
    for (const [v, l] of [[0.56, 0.2], [0.5, 0.26], [0.44, 0.16]]) thin(b, G.box(l, 0.008, 0.008), '#4a505a', { at: [u, y + v, z - d * 0.4] });
  },
};
