/**
 * The painted merchants' houses of Nyhavn: plastered fronts with rows of white
 * sashes, shopfronts, tiled roofs with dormers, wall gables with hoist beams,
 * firewalls, chimneys and downpipes. ROW lists the houses from west to east; a
 * front stands on z = 0, centred, on y = 0. The cafés before them are in
 * ./cafes.js. Uses kit.js, ./parts.js and the shapes and skins of ../shared/.
 */
import { G } from '../../kit.js';
import { archPane, mix, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, block, rod, sash, shade } from './parts.js';
import { awning, terrace } from './cafes.js';

const WHITE = '#fffaf0',
  TILE = ['#a8452a', '#e08a62'],
  SLATE = ['#38424e', '#7c8794'],
  D = 1.35;
const RED = ['#c5283a', '#fbf4e6'],
  NAVY = ['#2f4e7c', '#fbf4e6'],
  PLAIN = ['#f1e6cc'];
// width, storeys above the shop, wall, roof ('eaves', 'gable' or 'kvist', a wall gable)
export const ROW = [
  { w: 1.2, n: 4, wall: '#86b4d8', roof: 'eaves', awning: PLAIN, chimney: -0.3, cafe: '#f4efe2', door: 1 },
  { w: 1.0, n: 5, wall: '#e2a034', roof: 'gable', cafe: '#c5283a', door: 0 },
  { w: 1.3, n: 4, wall: '#b8402f', roof: 'kvist', awning: NAVY, cafe: '#f4efe2', door: 3 },
  { w: 1.25, n: 5, wall: '#efc450', roof: 'kvist', cafe: '#2f5a44', shop: '#f2ecde', door: 1 },
  { w: 1.0, n: 5, wall: '#4c82be', roof: 'gable', awning: PLAIN, cafe: '#f0bd3e', door: 2 },
  { w: 1.25, n: 4, wall: '#d8683a', roof: 'kvist', awning: RED, cafe: '#f4efe2', flowers: '#d6453f', door: 2 },
  { w: 1.15, n: 3, wall: '#f0e0ba', roof: 'eaves', cover: SLATE, skylight: 0.25, cafe: '#2f5a44', door: 0, chimney: 0.1 },
  { w: 1.0, n: 5, wall: '#7fae7c', roof: 'gable', awning: NAVY, cafe: '#c5283a', door: 1 },
];

function chimney(b, x, y, z, h) {
  block(b, 'brick', x, y, z, 0.15, h, 0.15, PAL.brick, PAL.brickLight);
  box(b, '#d8cebe', x, y + h, z, 0.19, 0.03, 0.19, WHITE);
  for (const e of [-1, 1]) b.add(G.cyl(0.024, 0.03, 0.09, 6, { base: true }), '#a8552f', { at: [x + e * 0.036, y + h + 0.012, z], to: '#dc8a5c' });
}

/** A gabled roof with its ridge along z when `deep`, along x otherwise. */
function tiles(b, w, d, h, [low, high], deep) {
  const half = (deep ? w : d) / 2 + 0.05,
    rise = h + 0.05 * (h / (half - 0.05)),
    long = deep ? d - 0.03 : w; // a wall gable stands before a deep roof
  clad(b, 'tile', G.prism(half * 2, rise, long), low, { at: [0, -rise + h, deep ? -d / 2 - 0.03 : -d / 2], rot: [0, deep ? 0 : Math.PI / 2, 0], to: high });
  if (deep) rod(b, [0, h + 0.012, 0.01], [0, h + 0.012, -d - 0.04], 0.032, low, { to: high, seg: 6 });
  else rod(b, [-w / 2, h + 0.012, -d / 2], [w / 2, h + 0.012, -d / 2], 0.032, low, { to: high, seg: 6 });
}

function dormer(b, x, H, rise, cover, front = 0) {
  const y = H + rise * 0.17,
    z = -0.17 * (D / 2) + 0.02 + front;
  box(b, WHITE, x, y + 0.13, z - 0.14, 0.22, 0.26, 0.28);
  sash(b, x, y + 0.13, 0.12, 0.17, { z: z + 0.002, rows: 2, sill: false });
  clad(b, 'tile', G.prism(0.3, 0.12, 0.36), cover[0], { at: [x, y + 0.255, z - 0.15], to: cover[1] });
}

function shopfront(b, o, cols) {
  const { w } = o,
    tone = o.shop || shade(o.wall, 0.62),
    slot = (w - 0.1) / cols;
  b.add(pane(w - 0.02, 0.44), tone, { at: [0, 0.24, 0.006], to: mix(tone, '#ffffff', 0.16), ...FINE });
  box(b, '#7c766c', 0, 0.035, 0.012, w + 0.02, 0.07, 0.05, '#b0a898');
  for (let i = 0; i < cols; i++) {
    const x = -w / 2 + 0.05 + (i + 0.5) * slot;
    if (i === o.door) {
      b.add(pane(0.19, 0.42), WHITE, { at: [x, 0.23, 0.012], ...FINE });
      b.add(pane(0.13, 0.28), '#1f4034', { at: [x, 0.17, 0.016], to: '#3f7460', ...FINE });
      b.add(pane(0.13, 0.075), '#33465a', { at: [x, 0.37, 0.016], to: '#9cb8d0', ...FINE });
      b.add(pane(0.095, 0.1), '#33465a', { at: [x, 0.23, 0.02], to: '#7c98b4', ...FINE });
      b.add(G.sphere(0.01, 5, 4), PAL.goldLight, { at: [x + 0.045, 0.16, 0.024], ...FINE });
      for (let k = 0; k < 2; k++) box(b, '#b0a898', x, 0.012 + k * 0.022, 0.1 - k * 0.035, 0.26 - k * 0.04, 0.024, 0.09, '#dcd4c6');
    } else {
      b.add(pane(slot - 0.03, 0.33), WHITE, { at: [x, 0.265, 0.012], ...FINE });
      b.add(pane(slot - 0.07, 0.29), '#3a2c20', { at: [x, 0.265, 0.016], to: '#ffd28a', ...FINE });
      b.add(pane(slot - 0.07, 0.1), '#7c98b4', { at: [x, 0.36, 0.018], to: '#c0d4e4', ...FINE });
      b.add(pane(0.011, 0.29), WHITE, { at: [x, 0.265, 0.021], ...FINE });
      b.add(pane(slot - 0.07, 0.011), WHITE, { at: [x, 0.31, 0.021], ...FINE });
    }
  }
  box(b, WHITE, 0, 0.475, 0.022, w + 0.01, 0.035, 0.07);
}

export function house(b, o) {
  const { w, n, wall, roof } = o,
    foot = 0.5,
    fh = 0.41,
    H = foot + n * fh + 0.05,
    cover = o.cover || TILE,
    cols = w > 1.22 ? 4 : 3,
    pitch = (w - 0.12) / cols,
    ww = Math.min(0.17, pitch * 0.54);
  block(b, 'plaster', 0, 0, -D / 2, w - 0.008, H, D, shade(wall, 0.9), mix(wall, '#ffffff', 0.12));
  shopfront(b, o, cols);
  for (let f = 0; f < n; f++) {
    const y = foot + 0.06 + (f + 0.5) * fh - 0.02;
    for (let i = 0; i < cols; i++) {
      const x = -w / 2 + 0.06 + (i + 0.5) * pitch;
      sash(b, x, y, ww, f === n - 1 ? 0.21 : 0.26, { i: i + f * 3 + Math.round(w * 10), rows: f === n - 1 ? 2 : 3 });
      if (o.flowers && f === 0) {
        box(b, '#5c3c26', x, y - 0.165, 0.04, ww + 0.05, 0.035, 0.05);
        for (let k = 0; k < 5; k++) b.add(G.ico(0.021, 0), k % 2 ? '#fbdfe4' : o.flowers, { at: [x - ww / 2 + (k * ww) / 4, y - 0.138 + (k % 2) * 0.01, 0.045], ...FINE });
      }
    }
  }
  // iron wall anchors, a downpipe and the cornice
  for (const e of [-1, 1]) for (let f = 1; f < n; f += 2) b.add(pane(0.012, 0.07), '#2c2c30', { at: [e * (w / 2 - 0.035), foot + f * fh + 0.03, 0.008], ...FINE });
  rod(b, [w / 2 - 0.012, 0.07, 0.026], [w / 2 - 0.012, H - 0.04, 0.026], 0.013, '#3a434c', { to: '#7c8892', seg: 5 });
  box(b, '#e6dcc8', 0, H - 0.04, 0.02, w, 0.03, 0.07, WHITE);
  box(b, WHITE, 0, H - 0.005, 0.035, w + 0.015, 0.04, 0.11);
  if (o.awning) awning(b, w, 0.46, o.awning);

  if (roof === 'gable') {
    const h = Math.min(0.8, w * 0.7);
    b.sub({ at: [0, H, 0] }, (p) => {
      clad(p, 'plaster', G.prism(w - 0.01, h, 0.12), wall, { at: [0, 0, -0.058], to: mix(wall, '#ffffff', 0.2) });
      tiles(p, w, D, h - 0.02, cover, true);
      const a = Math.atan2(h, w / 2),
        l = Math.hypot(h, w / 2) + 0.05;
      for (const e of [-1, 1]) p.add(G.box(l, 0.05, 0.05), '#e8dfcc', { at: [e * w * 0.25, h / 2 + 0.012, 0.03], rot: [0, 0, -e * a], to: WHITE });
      sash(p, 0, h * 0.32, 0.15, 0.22, { z: 0.004 });
      p.add(G.torus(0.05, 0.012, 4, 14), WHITE, { at: [0, h * 0.68, 0.012] });
      p.add(G.cyl(0.045, 0.045, 0.01, 12), '#2f3b4b', { at: [0, h * 0.68, 0.008], rot: [Math.PI / 2, 0, 0], to: '#7d97b4' });
      hoist(p, h * 0.86);
      chimney(p, w * 0.27, h * 0.3, -D * 0.62, 0.52);
    });
    return;
  }
  const rise = 0.76;
  b.sub({ at: [0, H, 0] }, (p) => tiles(p, w, D, rise, cover, false));
  // the raised firewall on the party line
  clad(b, 'plaster', G.prism(D + 0.06, rise + 0.07, 0.055), wall, { at: [-w / 2 + 0.028, H, -D / 2], rot: [0, Math.PI / 2, 0], to: mix(wall, '#ffffff', 0.3) });
  if (roof === 'kvist') {
    const kw = Math.min(0.64, w * 0.5),
      kh = 0.38,
      kr = kw * 0.56;
    b.sub({ at: [0, H, 0] }, (p) => {
      block(p, 'plaster', 0, 0, -0.3, kw, kh, 0.6, wall, mix(wall, '#ffffff', 0.14));
      for (const e of [-1, 1]) sash(p, e * kw * 0.23, kh * 0.52, 0.12, 0.21, { z: 0.002, rows: 2 });
      box(p, WHITE, 0, kh, 0.012, kw + 0.03, 0.035, 0.06);
      clad(p, 'plaster', G.prism(kw, kr, 0.12), wall, { at: [0, kh, -0.058], to: mix(wall, '#ffffff', 0.2) });
      p.sub({ at: [0, kh, 0.0] }, (q) => {
        const g = G.prism(kw + 0.12, kr + 0.06, 0.74);
        clad(q, 'tile', g, cover[0], { at: [0, -0.02, -0.39], to: cover[1] });
        const a = Math.atan2(kr, kw / 2),
          l = Math.hypot(kr, kw / 2) + 0.05;
        for (const e of [-1, 1]) q.add(G.box(l, 0.045, 0.05), '#e8dfcc', { at: [e * kw * 0.25, kr / 2 + 0.012, 0.02], rot: [0, 0, -e * a], to: WHITE });
        q.add(archPane(0.075, 0.1), '#2f3b4b', { at: [0, kr * 0.2, 0.004], to: '#7d97b4', ...FINE });
        hoist(q, kr * 0.72);
      });
    });
    if (w > 1.1) for (const e of [-1, 1]) dormer(b, e * w * 0.38, H, rise, cover);
  } else for (const e of w > 1.18 ? [-0.24, 0.24] : [-0.23, 0.2]) dormer(b, e * w, H, rise, cover);
  const slope = Math.atan2(rise, D / 2);
  for (const u of o.skylight ? [o.skylight, -o.skylight] : [0.4]) {
    // a skylight on the upper slope
    const v = o.skylight ? 0.7 : 0.62;
    b.add(G.box(0.14, 0.2, 0.02), '#2c3b4c', { at: [u * w * (o.skylight ? 1 : -0.95), H + rise * v + 0.03, -v * (D / 2) + 0.03], rot: [-(Math.PI / 2 - slope), 0, 0], to: '#b4cce0' });
  }
  chimney(b, (o.chimney === undefined ? 0.3 : o.chimney) * w, H + rise - 0.2, -D / 2 - 0.02, 0.4);
}

/** The whole row from x = 0 eastwards, with its cafés. */
export function nyhavn(b, rand) {
  let x = 0;
  ROW.forEach((o, i) => {
    b.sub({ at: [x + o.w / 2, 0, (((i * 37) % 5) - 2) * 0.012] }, (p) => {
      house(p, o);
      terrace(p, o.w, o.cafe, rand);
    });
    x += o.w;
  });
}

/** The beam and pulley that once lifted goods to the lofts. */
function hoist(b, y) {
  rod(b, [0, y, 0], [0, y, 0.17], 0.017, '#5c3c26', { to: '#8c6440', seg: 4 });
  rod(b, [0, y - 0.01, 0.15], [0, y - 0.13, 0.15], 0.005, '#d8c49a', { seg: 3 });
  b.add(G.torus(0.017, 0.005, 3, 8), PAL.iron, { at: [0, y - 0.14, 0.15] });
}
