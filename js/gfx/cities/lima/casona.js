/**
 * The painted houses of Barranco. house() builds one front on y = 0, facing +z
 * and centred on x = 0: a republican casona with an iron balcony, a colonial house
 * with closed wooden balconies, a seaside rancho behind its veranda, or a plain
 * wall for a mural, each under its own cornice, parapet and roof clutter.
 * Uses kit.js, ./forms.js for plaster and mouldings and ./openings.js for doors
 * and windows.
 */
import { G } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { shrub, FRESH, MID } from '../shared/plants.js';
import { CREAM, SHADE, balustrade, pick, plaster, rod, urn } from './forms.js';
import { closedBalcony, door, ironBalcony, wallLamp, window } from './openings.js';

const plane = (b, x, y, z, w, h, c, o) => b.add(G.plane(w, h), c, { at: [x, y, z], ...o });

// ---------- crowns ----------
function cornice(b, w, d, y, trim, far) {
  b.add(G.box(w + 0.03, 0.05, d + 0.02), mix(trim, SHADE, 0.35), { at: [0, y - 0.045, -d / 2 + 0.01] });
  b.add(G.box(w + 0.09, 0.035, d + 0.09), trim, { at: [0, y - 0.002, -d / 2 + 0.03] });
  if (far) return;
  const n = Math.round(w / 0.075);
  for (let i = 0; i < n; i++) b.add(G.box(0.03, 0.026, 0.025), trim, { at: [((i + 0.5) / n - 0.5) * w, y - 0.032, 0.03] });
}

const CROWNS = {
  balusters(b, w, y, wall, trim, far) {
    balustrade(b, 0, y + 0.015, -0.01, w, 0.15, { trim, step: far ? 0.14 : 0.085, piers: w > 1.2 ? 3 : 2 });
    if (far) return;
    for (const s of [-1, 1]) urn(b, (s * w) / 2, y + 0.18, -0.01, 0.85, mix(wall, SHADE, 0.3), trim);
  },
  // a curved gable with an oculus, in the seaside manner
  gable(b, w, y, wall, trim) {
    const half = [[0.5, 0], [0.5, 0.07], [0.4, 0.09], [0.32, 0.19], [0.2, 0.24], [0.13, 0.33], [0, 0.36]],
      line = [...half, ...half.slice(0, -1).reverse().map(([x, v]) => [-x, v])],
      up = Math.min(1.1, 0.72 + w * 0.25);
    b.add(G.extrude(line.map(([x, v]) => [x * (w + 0.06), v * up + 0.03]), 0.07), trim, { at: [0, y, -0.03] });
    plaster(b, G.extrude(line.map(([x, v]) => [x * (w - 0.04), v * up]), 0.07), mix(wall, SHADE, 0.2), { at: [0, y, -0.02], to: wall, seed: w * 5 });
    b.add(G.cyl(0.066, 0.066, 0.012, 12), trim, { at: [0, y + 0.17 * up, 0.016], rot: [Math.PI / 2, 0, 0] });
    b.add(G.cyl(0.045, 0.045, 0.012, 10), '#ffc870', { at: [0, y + 0.17 * up, 0.02], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
    for (const s of [-1, 1]) urn(b, s * w * 0.47, y + 0.09, -0.02, 0.7, SHADE, trim);
  },
  parapet(b, w, y, wall, trim) {
    plaster(b, G.box(w, 0.15, 0.05, { base: true }), mix(wall, SHADE, 0.25), { at: [0, y, -0.02], to: wall, seed: w * 5 });
    b.add(G.box(w + 0.05, 0.028, 0.08), trim, { at: [0, y + 0.155, -0.02] });
    const n = Math.round(w / 0.3);
    for (let i = 0; i < n; i++) plane(b, ((i + 0.5) / n - 0.5) * w, y + 0.08, 0.008, 0.2, 0.07, trim);
    b.add(G.box(0.3, 0.09, 0.07, { base: true }), trim, { at: [0, y + 0.16, -0.02] });
    b.add(G.prism(0.34, 0.07, 0.07), trim, { at: [0, y + 0.25, -0.02] });
  },
  // stepped points between piers
  merlons(b, w, y, wall, trim) {
    b.add(G.box(w, 0.08, 0.05, { base: true }), wall, { at: [0, y, -0.02] });
    const n = Math.max(3, Math.round(w / 0.22));
    for (let i = 0; i <= n; i++) {
      b.add(G.box(0.07, 0.14, 0.07, { base: true }), trim, { at: [(i / n - 0.5) * (w - 0.05), y, -0.02] });
      b.add(G.pyramid(0.085, 0.07), trim, { at: [(i / n - 0.5) * (w - 0.05), y + 0.14, -0.02] });
    }
  },
};

// ---------- on the roof ----------
function roofLife(b, w, d, y, wall, rand) {
  const z = -d * 0.55;
  const n = w > 1.2 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w * 0.86,
      k = rand();
    if (k < 0.4) {
      // a teatina, the roof light of old Lima
      b.add(G.extrude([[0, 0], [0.24, 0], [0, 0.24]], 0.2), '#e4dccc', { at: [x - 0.12, y, z], to: CREAM });
      b.add(G.box(0.012, 0.17, 0.15), '#ffcf86', { at: [x - 0.122, y + 0.12, z], mat: 'glow' });
      plane(b, x - 0.03, y + 0.09, z + 0.102, 0.1, 0.1, '#5a6480');
    } else if (k < 0.62) {
      b.add(G.box(0.22, 0.12, 0.22, { base: true }), '#a89888', { at: [x, y, z] });
      b.add(G.cyl(0.085, 0.085, 0.17, 10, { base: true }), '#3c5270', { at: [x, y + 0.12, z], to: '#6c8cb0' });
      b.add(G.cyl(0.03, 0.088, 0.03, 10, { base: true }), '#5c7898', { at: [x, y + 0.29, z] });
    } else if (k < 0.84) {
      plaster(b, G.box(0.34, 0.3, 0.3, { base: true }), mix(wall, SHADE, 0.3), { at: [x, y, z], to: wall });
      b.add(G.box(0.4, 0.03, 0.36), '#c86848', { at: [x, y + 0.31, z] });
      plane(b, x - 0.06, y + 0.17, z + 0.152, 0.09, 0.12, '#ffb45c', { mat: 'glow', to: '#ffe09a' });
      plane(b, x + 0.09, y + 0.12, z + 0.152, 0.09, 0.23, '#4c5a58');
    } else {
      // washing on a line
      for (const s of [-1, 1]) b.add(G.cyl(0.008, 0.008, 0.3, 4, { base: true }), '#6a5a50', { at: [x + s * 0.2, y, z] });
      rod(b, [x - 0.2, y + 0.29, z], [x + 0.2, y + 0.29, z], 0.003, '#e8e0d4', { seg: 3 });
      ['#f8f2e6', '#e4502f', '#4a90c8', '#f4c040'].forEach((c, j) => b.add(G.box(0.07, 0.1 + (j % 2) * 0.03, 0.006), c, { at: [x - 0.14 + j * 0.092, y + 0.23 - (j % 2) * 0.015, z] }));
    }
  }
  if (rand() < 0.4) {
    b.add(G.cyl(0.006, 0.008, 0.4, 4, { base: true }), '#5a5660', { at: [w * 0.4, y, z] });
    for (const v of [0.26, 0.32, 0.38]) b.add(G.box(0.16 - (v - 0.26), 0.006, 0.006), '#5a5660', { at: [w * 0.4, y + v, z] });
  }
}

// A lookout room on the roof, with glass all round.
function mirador(b, x, y, z, wall, trim) {
  plaster(b, G.box(0.42, 0.46, 0.42, { base: true }), mix(wall, SHADE, 0.3), { at: [x, y, z], to: wall });
  b.add(G.box(0.5, 0.035, 0.5), trim, { at: [x, y + 0.13, z] });
  for (const u of [-0.12, 0, 0.12]) {
    plane(b, x + u, y + 0.29, z + 0.213, 0.095, 0.22, '#ffab4a', { to: '#ffe6a4', mat: 'glow' });
    plane(b, x + u, y + 0.29, z + 0.216, 0.008, 0.22, trim);
  }
  for (const u of [-0.2, 0.2]) b.add(G.box(0.045, 0.32, 0.045, { base: true }), trim, { at: [x + u, y + 0.14, z + 0.2] });
  b.add(G.box(0.54, 0.035, 0.54), trim, { at: [x, y + 0.47, z] });
  b.add(G.pyramid(0.52, 0.2), '#b04a34', { at: [x, y + 0.485, z], to: '#e08058' });
  b.add(G.lathe([[0.02, 0], [0.012, 0.03], [0.024, 0.06], [0, 0.12]], 6), trim, { at: [x, y + 0.66, z] });
}

// ---------- fronts ----------
const upstairs = (o) => o.h * 0.5;

function ground(b, o, rand) {
  if (o.hidden) return; // behind the row in front
  const { w, h, trim, shutters, bays, head } = o,
    f = o.kind === 'rancho' ? h : upstairs(o),
    mid = Math.floor(bays / 2);
  for (let i = 0; i < bays; i++) {
    const x = ((i + 0.5) / bays - 0.5) * (w - 0.1);
    if (i === (o.door ?? mid)) door(b, x, 0.0, 0.2, Math.min(0.5, f * 0.8), { tone: o.wood, trim });
    else window(b, x, f * 0.2, 0.0, 0.13, f * 0.52, { on: rand() < 0.55, head: head === 'arch' ? 'cornice' : head, trim, shutters });
  }
}

const FRONTS = {
  casona(b, o, rand) {
    const { w, h, trim, shutters, bays, head } = o,
      y = upstairs(o);
    ground(b, o, rand);
    if (o.iron !== false) ironBalcony(b, 0, y + 0.05, 0, w * 0.88, 0.13, 0.15);
    for (let i = 0; i < bays; i++) window(b, ((i + 0.5) / bays - 0.5) * (w - 0.1), y + 0.075, 0.0, 0.135, h * 0.32, { on: rand() < 0.62, head, trim, shutters });
  },
  colonial(b, o, rand) {
    const { w, h, trim, bays } = o,
      y = upstairs(o);
    ground(b, o, rand);
    const boxes = w > 1.3 ? [-0.27, 0.27] : [0];
    for (const k of boxes) closedBalcony(b, k * w, y + 0.04, 0, boxes.length > 1 ? w * 0.4 : w * 0.7, { h: h * 0.33, wood: o.wood, tint: o.tint });
    if (boxes.length > 1) window(b, 0, y + 0.12, 0, 0.09, h * 0.24, { on: true, trim });
    else for (const s of [-1, 1]) plane(b, s * w * 0.43, y + h * 0.2, 0.004, 0.05, h * 0.28, trim);
    if (bays > 2) for (const s of [-1, 1]) wallLamp(b, s * 0.17, y * 0.76, 0.02);
  },
  // one storey behind a timber veranda
  rancho(b, o, rand) {
    const { w, h, trim, wood } = o;
    ground(b, o, rand);
    const deep = 0.3,
      posts = o.bays + 1;
    b.add(G.box(w, 0.05, deep, { base: true }), '#c8b8a0', { at: [0, 0, deep / 2] });
    b.add(G.box(w + 0.06, 0.03, deep + 0.08), '#a84a34', { at: [0, h * 0.86, deep / 2], rot: [0.16, 0, 0], to: '#d87850' });
    b.add(G.box(w + 0.04, 0.05, 0.03), trim, { at: [0, h * 0.8, deep] });
    for (let i = 0; i < posts; i++) {
      const x = (i / (posts - 1) - 0.5) * (w - 0.05);
      b.add(G.cyl(0.014, 0.018, h * 0.8, 6, { base: true }), trim, { at: [x, 0.04, deep - 0.01] });
      for (const s of [-1, 1]) if (Math.abs(x + s * 0.05) < w / 2) b.add(G.extrude([[0, 0], [s * 0.07, 0], [0, -0.07]], 0.012), trim, { at: [x, h * 0.775, deep - 0.01] });
      if (i === posts - 1 || i === (o.door ?? Math.floor(o.bays / 2))) continue;
      const step = (w - 0.05) / (posts - 1);
      for (const v of [0.07, 0.19]) b.add(G.box(step, 0.014, 0.014), wood, { at: [x + step / 2, v, deep - 0.01] });
      for (let k = 1; k < 7; k++) b.add(G.plane(0.01, 0.12), wood, { at: [x + (step * k) / 7, 0.13, deep - 0.01] });
    }
    // fretwork under the eaves
    const n = Math.round(w / 0.07);
    for (let i = 0; i < n; i++) b.add(G.cone(0.024, 0.035, 3), trim, { at: [((i + 0.5) / n - 0.5) * w, h * 0.765, deep + 0.012], rot: [Math.PI, 0, 0] });
  },
  blank() {},
};

/**
 * `kind` names a front, `crown` what stands on the cornice, `bays` the openings
 * across a floor. `tower` puts a lookout on the roof at that share of the width.
 * `hidden` leaves out the ground floor of a house behind another, `far` the finest
 * mouldings of one in the distance.
 */
export function house(b, { x = 0, y = 0, z = 0, turn = 0, ...own }, rand) {
  const o = { w: 1.4, h: 1.3, d: 1, wall: '#e2a23a', trim: CREAM, wood: '#7a4426', kind: 'casona', crown: 'balusters', bays: 3, head: 'cornice', ...own },
    { w, h, d, wall, trim } = o;
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    plaster(p, G.box(w, h, d, { base: true }), mix(wall, '#5c3440', 0.2), { at: [0, 0, -d / 2], to: wall, seed: x * 1.7 + z * 2.3 });
    p.add(G.box(w + 0.03, 0.09, d + 0.03, { base: true }), mix(trim, '#8c7868', 0.55), { at: [0, 0, -d / 2], to: mix(trim, '#8c7868', 0.25) });
    for (const s of [-1, 1]) {
      p.add(G.box(0.06, h, 0.03, { base: true }), mix(trim, SHADE, 0.35), { at: [s * (w / 2 - 0.028), 0, 0.006], to: trim });
      if (o.kind !== 'blank' && !o.far && !o.hidden) for (let v = 0.16; v < h * 0.46; v += 0.08) p.add(G.box(0.08, 0.034, 0.012), mix(trim, SHADE, 0.2), { at: [s * (w / 2 - 0.035), v, 0.02] });
    }
    if (o.kind !== 'rancho' && o.kind !== 'blank') p.add(G.box(w + 0.03, 0.03, 0.05), trim, { at: [0, h * 0.5, 0.01] });
    FRONTS[o.kind](p, o, rand);
    cornice(p, w, d, h, trim, o.far);
    plaster(p, G.box(w - 0.04, 0.02, d - 0.04), pick(['#a98f7c', '#b8a690', '#b39484', '#a7a39a'], rand), { at: [0, h + 0.02, -d / 2] });
    CROWNS[o.crown](p, w, h + 0.015, wall, trim, o.far);
    if (o.tower !== undefined) mirador(p, o.tower * w, h + 0.02, -d * 0.45, wall, trim);
    else roofLife(p, w, d, h + 0.03, wall, rand);
    if (o.pots) for (let i = 0; i < 3; i++) {
      p.add(G.cyl(0.035, 0.026, 0.06, 7, { base: true }), '#c06038', { at: [(i - 1) * w * 0.33 + 0.07, 0, 0.1] });
      shrub(p, (i - 1) * w * 0.33 + 0.07, 0.05, 0.1, 0.05, rand, i % 2 ? MID : FRESH);
    }
  });
}
