/**
 * The three bridges over the Seine in the playing field: Pont Alexandre III,
 * Pont Neuf and the Pont des Arts. Each is modelled round the flat walkway that
 * ground.js lays at PAVE_H over the box, baked into the field's shared baker.
 * Everything tall is slender; railings and parapets are low, so the walker is
 * always in view. Uses kit.js, ground.js and ./forms.js.
 */
import { G, mulberry } from '../../kit.js';
import { PAVE_H, WATER_H } from '../../ground.js';
import { arcade, archBand, bar } from './forms.js';

const LAMP = '#ffe3a6';
const P = PAVE_H;
const WY = WATER_H;
const BR_STONE = '#d6c9ad';
const BR_STONE_HI = '#f2e9d4';
const GOLD = '#f0b93a';
const IRON_G = '#2c3b38';

const dims = (box) => ({ cx: (box.x0 + box.x1) / 2, cz: (box.z0 + box.z1) / 2, W: box.x1 - box.x0, L: box.z1 - box.z0 });

// The dark under the deck, seen through the arches.
function underside(b, box) {
  const { cz, L } = dims(box);
  for (const s of [-1, 1]) b.add(G.box(0.006, P - WY, L), '#243238', { at: [s < 0 ? box.x0 - 0.015 : box.x1 + 0.015, (P + WY) / 2 - 0.004, cz] });
}

// A side elevation: an outline in (along the bridge, height above the water)
// stood on the outside of the box on side s.
function fascia(b, box, s, pts, th, color, to) {
  const { cz } = dims(box);
  b.add(G.extrude(pts, th), color, { at: [s < 0 ? box.x0 - 0.019 - th / 2 : box.x1 + 0.019 + th / 2, WY, cz], rot: [0, Math.PI / 2, 0], to });
}

function bridgeLamp(b, x, y, z, h, color = IRON_G) {
  b.add(G.cyl(0.008, 0.013, h, 5, { base: true }), color, { at: [x, y, z] });
  b.add(G.cyl(0.03, 0.02, 0.055, 6, { base: true }), LAMP, { at: [x, y + h, z], mat: 'glow' });
  b.add(G.cone(0.04, 0.035, 6, { base: true }), color, { at: [x, y + h + 0.055, z] });
}

// Pont Alexandre III: one low steel arch hung with gilded garlands, a stone
// balustrade lined with candelabra, and four pylons carrying gilded Fames.
function pontAlexandre(b, box) {
  const { cx, cz, W, L } = dims(box);
  const H = P - WY - 0.02;
  const a = L / 2 - 0.03;
  const yc = H - 0.11;
  const N = 18;
  const arch = (i) => {
    const f = (i / N) * Math.PI;
    return [-a * Math.cos(f), yc * Math.pow(Math.sin(f), 0.75)];
  };
  const pts = [[-L / 2, 0]];
  for (let i = 0; i <= N; i++) pts.push(arch(i));
  pts.push([L / 2, 0], [L / 2, H], [-L / 2, H]);
  underside(b, box);
  for (const s of [-1, 1]) {
    const xs = s < 0 ? box.x0 : box.x1;
    fascia(b, box, s, pts, 0.05, '#c2cac8', '#e6eae4');
    const fx = xs + s * 0.075;
    // the rib of the arch and the uprights of the spandrel
    for (let i = 0; i < N; i++) {
      const p = arch(i);
      const q = arch(i + 1);
      b.add(bar([fx, WY + p[1], cz + p[0]], [fx, WY + q[1], cz + q[0]], 0.014), '#98a4a3');
    }
    for (let i = 1; i < N; i++) {
      const p = arch(i);
      if (H - p[1] > 0.03) b.add(G.box(0.012, H - p[1], 0.01), '#a9b3b1', { at: [fx - s * 0.004, WY + (H + p[1]) / 2, cz + p[0]] });
    }
    // cornice, gilded garlands and the cartouche at the crown
    b.add(G.box(0.1, 0.03, L), '#f3ecd9', { at: [xs + s * 0.035, P - 0.015, cz] });
    const ng = Math.max(8, Math.round(L / 0.16));
    for (let i = 0; i < ng; i++) {
      const z = box.z0 + ((i + 0.5) / ng) * L;
      b.add(G.ico(0.03, 0), GOLD, { at: [xs + s * 0.085, P - 0.06, z], scale: [0.6, 0.7, 1.6], mat: 'metal' });
    }
    b.add(G.ico(0.055, 0), GOLD, { at: [xs + s * 0.09, P - 0.045, cz], scale: [0.6, 1.2, 1.1], mat: 'metal' });
    for (const e of [-1, 1]) b.add(G.ico(0.05, 0), '#efe6d2', { at: [xs + s * 0.1, P - 0.07, cz + e * 0.13], scale: [0.7, 0.9, 1.4] });
    // stone balustrade
    const bx = xs - s * 0.04;
    b.add(G.box(0.05, 0.02, L), BR_STONE_HI, { at: [bx, P + 0.01, cz] });
    b.add(G.box(0.055, 0.022, L), BR_STONE_HI, { at: [bx, P + 0.119, cz] });
    const nb = Math.round(L / 0.075);
    for (let i = 0; i < nb; i++) b.add(G.box(0.024, 0.09, 0.024, { base: true }), '#e9dfc8', { at: [bx, P + 0.02, box.z0 + ((i + 0.5) / nb) * L] });
    // candelabra on pedestals
    const nl = Math.max(4, Math.round(L / 0.5));
    for (let i = 0; i < nl; i++) {
      const z = box.z0 + ((i + 0.5) / nl) * L;
      b.add(G.box(0.07, 0.15, 0.07, { base: true }), BR_STONE_HI, { at: [bx, P, z] });
      b.add(G.cyl(0.009, 0.014, 0.25, 5, { base: true }), '#c99a34', { at: [bx, P + 0.15, z], mat: 'metal' });
      b.add(G.box(0.012, 0.012, 0.12), '#c99a34', { at: [bx, P + 0.33, z], mat: 'metal' });
      b.add(G.ico(0.046, 0), '#fff3cf', { at: [bx, P + 0.44, z], mat: 'glow' });
      for (const e of [-1, 1]) b.add(G.ico(0.036, 0), '#fff3cf', { at: [bx, P + 0.36, z + e * 0.058], mat: 'glow' });
      b.add(G.box(0.078, 0.014, 0.078), GOLD, { at: [bx, P + 0.155, z], mat: 'metal' });
    }
    // pylons at the two ends
    for (const pz of [box.z0 + 0.1, box.z1 - 0.1]) {
      const px = xs + s * 0.08;
      b.add(G.box(0.15, P - WY, 0.18), BR_STONE, { at: [px, (P + WY) / 2, pz], to: BR_STONE_HI });
      b.add(G.box(0.118, 0.1, 0.118, { base: true }), BR_STONE_HI, { at: [px, P, pz] });
      b.add(G.box(0.092, 0.44, 0.092, { base: true }), '#e6dcc4', { at: [px, P + 0.1, pz], to: '#fbf5e6' });
      for (const ex of [-1, 1]) for (const ez of [-1, 1]) b.add(G.cyl(0.012, 0.012, 0.4, 5, { base: true }), '#fbf5e6', { at: [px + ex * 0.046, P + 0.12, pz + ez * 0.046] });
      b.add(G.box(0.118, 0.03, 0.118, { base: true }), BR_STONE_HI, { at: [px, P + 0.54, pz] });
      // gilded Fame reining in Pegasus
      b.add(G.ico(0.042, 0), GOLD, { at: [px, P + 0.62, pz], scale: [0.75, 1, 1.25], mat: 'metal' });
      b.add(G.ico(0.024, 0), GOLD, { at: [px, P + 0.7, pz + 0.02], scale: [0.8, 1.4, 0.8], mat: 'metal' });
      for (const e of [-1, 1]) b.add(G.box(0.012, 0.1, 0.05), GOLD, { at: [px + e * 0.034, P + 0.69, pz - 0.015], rot: [0.3, 0, -e * 0.5], mat: 'metal' });
    }
    // granite footway with its kerb
    b.add(G.box(0.26, 0.005, L), '#efe8d8', { at: [xs - s * 0.195, P + 0.0025, cz] });
    b.add(G.box(0.03, 0.007, L), '#fbf7ec', { at: [xs - s * 0.335, P + 0.0035, cz] });
  }
  // the carriageway: grey setts with lighter bands across
  const cw = W - 0.7;
  b.add(G.box(cw, 0.004, L), '#8d8a8c', { at: [cx, P + 0.002, cz] });
  const nj = Math.round(L / 0.33);
  for (let i = 0; i <= nj; i++) b.add(G.box(cw, 0.005, 0.03), '#a7a4a3', { at: [cx, P + 0.0025, box.z0 + 0.015 + (i / nj) * (L - 0.03)] });
  b.add(G.box(0.03, 0.005, L), '#a7a4a3', { at: [cx, P + 0.0025, cz] });
}

// Pont Neuf: short stone arches, a half-round bastion over every pier, the
// cornice with its row of mascarons, and Henri IV on horseback mid-stream.
function pontNeuf(b, box) {
  const { cx, cz, W, L } = dims(box);
  const H = P - WY - 0.02;
  const n = 4;
  const sp = L / n;
  const ow = sp - 0.15;
  const rise = Math.min(0.25, ow * 0.6);
  const ops = [];
  for (let i = 0; i < n; i++) ops.push([-L / 2 + (i + 0.5) * sp, ow, 0.03, rise]);
  const wall = arcade(L, H, ops, 10);
  underside(b, box);
  for (const s of [-1, 1]) {
    const xs = s < 0 ? box.x0 : box.x1;
    fascia(b, box, s, wall, 0.07, BR_STONE, BR_STONE_HI);
    // keystones, cornice and mascarons
    for (const [oz] of ops) b.add(G.box(0.03, 0.06, 0.05), '#f6eedb', { at: [xs + s * 0.095, WY + 0.03 + rise, cz + oz] });
    b.add(G.box(0.13, 0.035, L), '#f6eedb', { at: [xs + s * 0.05, P - 0.017, cz] });
    const nm = Math.round(L / 0.11);
    for (let i = 0; i < nm; i++) {
      const z = box.z0 + ((i + 0.5) / nm) * L;
      b.add(G.box(0.035, 0.045, 0.04), i % 2 ? '#a99878' : '#c4b391', { at: [xs + s * 0.1, P - 0.058, z] });
    }
    // piers: cutwater, corbelled bastion, parapet blocks, lantern
    const gaps = [];
    for (let k = 1; k < n; k++) {
      const z = box.z0 + k * sp;
      const bxc = xs + s * 0.06;
      gaps.push(z);
      b.add(G.cyl(0.1, 0.13, 0.26, 6, { base: true }), BR_STONE, { at: [xs + s * 0.17, WY - 0.02, z], scale: [1.5, 1, 0.75], to: BR_STONE_HI });
      b.add(G.cyl(0.25, 0.12, 0.15, 12, { base: true }), BR_STONE, { at: [bxc, WY + 0.22, z], to: BR_STONE_HI });
      b.add(G.cyl(0.25, 0.25, 0.03, 12, { base: true }), '#efe6d2', { at: [bxc, P - 0.033, z] });
      for (let j = 0; j < 9; j++) {
        const phi = (-0.44 + (j / 8) * 0.88) * Math.PI;
        b.add(G.box(0.092, 0.13, 0.045, { base: true }), j % 2 ? BR_STONE_HI : '#e6dbc2', {
          at: [bxc + s * Math.cos(phi) * 0.23, P - 0.003, z + Math.sin(phi) * 0.23],
          rot: [0, Math.atan2(s * Math.cos(phi), Math.sin(phi)), 0],
        });
      }
      b.add(G.torus(0.14, 0.02, 4, 10, Math.PI), '#cdbf9f', { at: [bxc, P + 0.03, z], rot: [Math.PI / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2] });
      if (s < 0 && k === n >> 1) {
        // Henri IV, the Vert-Galant, in bronze
        const hx = bxc - 0.04;
        b.add(G.box(0.1, 0.2, 0.2, { base: true }), '#efe6d2', { at: [hx, P, z] });
        b.add(G.box(0.115, 0.02, 0.215, { base: true }), '#fbf5e6', { at: [hx, P + 0.2, z] });
        const BZ = '#46685a';
        b.add(G.ico(0.05, 0), BZ, { at: [hx, P + 0.31, z], scale: [0.55, 0.75, 1.7], to: '#6f9a86' });
        for (const e of [-1, 1]) b.add(G.box(0.012, 0.07, 0.012, { base: true }), BZ, { at: [hx, P + 0.22, z + e * 0.06] });
        b.add(G.ico(0.026, 0), BZ, { at: [hx, P + 0.37, z + 0.085], scale: [0.7, 1.2, 1] });
        b.add(G.box(0.03, 0.08, 0.035, { base: true }), BZ, { at: [hx, P + 0.33, z - 0.005], to: '#6f9a86' });
        b.add(G.ico(0.018, 0), BZ, { at: [hx, P + 0.425, z - 0.005] });
      } else {
        bridgeLamp(b, bxc + s * 0.23, P + 0.127, z, 0.3);
      }
    }
    // straight parapets between the bastions, and end piers
    const cuts = [box.z0, ...gaps, box.z1];
    for (let i = 0; i < cuts.length - 1; i++) {
      const za = cuts[i] + (i === 0 ? 0 : 0.22);
      const ze = cuts[i + 1] - (i === cuts.length - 2 ? 0 : 0.22);
      b.add(G.box(0.06, 0.13, ze - za, { base: true }), '#e6dbc2', { at: [xs - s * 0.032, P, (za + ze) / 2], to: BR_STONE_HI });
      b.add(G.box(0.075, 0.016, ze - za, { base: true }), BR_STONE_HI, { at: [xs - s * 0.032, P + 0.13, (za + ze) / 2] });
    }
    for (const z of [box.z0 + 0.05, box.z1 - 0.05]) b.add(G.box(0.09, 0.18, 0.09, { base: true }), BR_STONE_HI, { at: [xs - s * 0.032, P, z] });
    // gutters along the footways
    b.add(G.box(0.03, 0.006, L), '#f3ecd9', { at: [xs - s * 0.3, P + 0.003, cz] });
  }
  // the roadway: warm cobbles laid in bands
  const cw = W - 0.63;
  const rngc = mulberry(1607);
  const nrow = Math.round(L / 0.11);
  for (let i = 0; i < nrow; i++) {
    b.add(G.box(cw, 0.004, L / nrow - 0.012), ['#b3a58a', '#a89a80', '#bcae93', '#ad9f86'][(rngc() * 4) | 0], { at: [cx, P + 0.002, box.z0 + ((i + 0.5) / nrow) * L] });
  }
}

// Pont des Arts: a slim iron footbridge on thin arches, with ringed
// spandrels, open railings and a deck of timber boards.
function pontDesArts(b, box) {
  const { cx, cz, W, L } = dims(box);
  const n = 4;
  const sp = L / n;
  const IRON_HI = '#536862';
  const rng = mulberry(1804);
  underside(b, box);
  // stone piers with rounded noses
  for (let k = 0; k <= n; k++) {
    const z = k === 0 ? box.z0 + 0.04 : k === n ? box.z1 - 0.04 : box.z0 + k * sp;
    const hh = P - 0.07 - WY + 0.02;
    b.add(G.box(W + 0.2, hh, 0.08), BR_STONE, { at: [cx, WY - 0.02 + hh / 2, z], to: BR_STONE_HI });
    for (const s of [-1, 1]) b.add(G.cyl(0.04, 0.045, hh, 6, { base: true }), BR_STONE, { at: [cx + s * (W / 2 + 0.1), WY - 0.02, z], to: BR_STONE_HI });
    b.add(G.box(W + 0.3, 0.02, 0.1), '#f6eedb', { at: [cx, P - 0.075, z] });
  }
  for (const s of [-1, 1]) {
    const xs = s < 0 ? box.x0 : box.x1;
    const fx = xs + s * 0.035;
    // deck beam, arches and the rings in the spandrels
    b.add(G.box(0.03, 0.05, L), IRON_G, { at: [fx, P - 0.025, cz], to: IRON_HI });
    for (let i = 0; i < n; i++) {
      const zc = box.z0 + (i + 0.5) * sp;
      const ar = sp / 2 - 0.045;
      b.add(G.extrude(archBand(ar - 0.028, 0.265, ar, 0.295, 12), 0.022), IRON_G, { at: [fx, WY, zc], rot: [0, Math.PI / 2, 0], to: IRON_HI });
      for (const e of [-1, 1]) {
        b.add(G.torus(0.055, 0.009, 3, 9), IRON_HI, { at: [fx, WY + 0.275, zc + e * (ar - 0.075)], rot: [0, Math.PI / 2, 0] });
        b.add(G.torus(0.036, 0.008, 3, 8), IRON_HI, { at: [fx, WY + 0.315, zc + e * (ar - 0.19)], rot: [0, Math.PI / 2, 0] });
      }
    }
    // open railings
    const rx = xs - s * 0.04;
    b.add(G.box(0.02, 0.014, L), IRON_G, { at: [rx, P + 0.153, cz] });
    b.add(G.box(0.01, 0.01, L), IRON_G, { at: [rx, P + 0.085, cz] });
    b.add(G.box(0.01, 0.01, L), IRON_G, { at: [rx, P + 0.028, cz] });
    const np = Math.round(L / 0.16);
    for (let i = 0; i <= np; i++) b.add(G.box(0.014, 0.15, 0.014, { base: true }), IRON_G, { at: [rx, P, box.z0 + 0.01 + (i / np) * (L - 0.02)] });
    for (const k of [0.125, 0.5, 0.875]) bridgeLamp(b, rx, P + 0.15, box.z0 + k * L, 0.26);
    b.add(G.box(0.035, 0.012, L), '#4a3a2c', { at: [xs - s * 0.075, P + 0.006, cz] });
  }
  // timber boards
  const boards = ['#a8845c', '#9a7650', '#b38f66', '#a08a70', '#94704c'];
  const nb = Math.round(L / 0.085);
  const pitch = L / nb;
  for (let i = 0; i < nb; i++) {
    b.add(G.box(W - 0.18, 0.006, pitch - 0.012), boards[(rng() * boards.length) | 0], { at: [cx, P + 0.003, box.z0 + (i + 0.5) * pitch] });
  }
}

const BRIDGES = { alexandre: pontAlexandre, neuf: pontNeuf, arts: pontDesArts };

// Called by the stage for every named feature of the field.
export function feature(f, box, ctx) {
  const make = f.type === 'bridge' && BRIDGES[f.id];
  if (!make) return undefined;
  make(ctx.bake, box);
  return true;
}
