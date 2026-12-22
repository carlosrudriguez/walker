/**
 * Paseo de la Reforma as the playing field: jacarandas and hedges along the far
 * pavement, green cycle lanes, garden walks and the planted central reservation
 * with its lamps. field() is called again whenever the window changes shape, so
 * everything is placed from ctx.field and ctx.game. Uses kit.js, ground.js,
 * world.js, ../shared/front.js, ./bits.js, ./glorietas.js and ./paint.js.
 */
import { THREE, G, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { CENTER } from '../../../world.js';
import { hideBacks } from '../shared/front.js';
import { FLOWERS, OCT, aim, jacaranda, youngJacaranda } from './bits.js';
import { islandSpan } from './glorietas.js';
import { Paint } from './paint.js';

const TAU = Math.PI * 2;
const PH = PAVE_H;

// a slim lamp standard of the central reservation: post, two lanterns
function slimLamp(b, x, z, y = PH) {
  const c = '#2a3138';
  b.add(G.cyl(0.03, 0.04, 0.06, 6, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.012, 0.018, 0.96, 5, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.box(0.12, 0.012, 0.012), c, { at: [x, y + 0.9, z], mat: 'metal' });
  for (const s of [-1, 1]) {
    b.add(G.cyl(0.018, 0.012, 0.02, 6, { base: true }), c, { at: [x + s * 0.055, y + 0.88, z], mat: 'metal' });
    b.add(G.sphere(0.03, 6, 4), '#ffe9b0', { at: [x + s * 0.055, y + 0.86, z], mat: 'glow' });
  }
  b.add(G.sphere(0.035, 6, 4), '#fff2c8', { at: [x, y + 1.0, z], mat: 'glow' });
}

// The far pavement between the photo spots: low clipped hedges in stone-edged
// beds, broken by jacarandas in bloom standing in their own tree pits. Only the
// landmark band lies behind this row, so the trees hide no lane. A full-grown
// tree stands only where a hedge is on either side, clear of the photo spots; on
// a narrow screen, where single hedges sit between the spots, a smaller one whose
// crown keeps to its own cell.
function farPavement(b, F, game, cA, cB) {
  const row = game.cells[0];
  const zc = F.z(0);
  const dep = Math.min(0.62, F.d * 0.62);
  const hedge = (c) => !!row[c] && row[c].style === 'hedge';
  const spot = (c) => !!row[c] && row[c].style === 'spot';
  const tree = (c) => {
    if (!hedge(c)) return 0;
    if (hedge(c - 1) && hedge(c + 1)) return (((c - CENTER) % 2) + 2) % 2 ? 0 : 1;
    return spot(c - 1) && spot(c + 1) ? 0.74 : 0;
  };
  const hh = 0.2;
  const kerb = (x0, x1) => {
    b.add(G.box(x1 - x0 + 0.1, 0.05, dep + 0.1, { base: true }), '#d2c8b4', { at: [(x0 + x1) / 2, PH, zc], to: '#ebe3d2' });
    b.add(G.box(x1 - x0 + 0.02, 0.012, dep + 0.02, { base: true }), '#4b3a2c', { at: [(x0 + x1) / 2, PH + 0.05, zc] });
  };
  const bed = (c0, c1) => {
    const rng = mulberry(7070 + c0 * 31);
    const x0 = F.x(c0) - 0.5 + 0.08;
    const x1 = F.x(c1) + 0.5 - 0.08;
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    kerb(x0, x1);
    b.add(G.box(w - 0.04, hh - 0.04, dep - 0.06, { base: true }), '#24532b', { at: [cx, PH + 0.05, zc], to: '#4a8e40' });
    b.add(G.box(w - 0.1, 0.04, dep - 0.12, { base: true }), '#4a8e40', { at: [cx, PH + 0.01 + hh, zc], to: '#5a9c48' });
    for (let i = 0; i < w * 2.4; i++) {
      b.add(G.ico(0.09 + rng() * 0.04, 0), '#3f7d3c', { at: [x0 + 0.14 + rng() * (w - 0.28), PH + 0.05 + hh - 0.01, zc + (rng() - 0.5) * dep * 0.5], scale: [1.4, 0.42, 1.1], rot: [0, rng() * 3, 0], to: '#68a64e', mat: 'flat' });
    }
    for (let i = 0; i < w * 4; i++) {
      b.add(OCT(0.028), FLOWERS[(rng() * 4) | 0], { at: [x0 + 0.12 + rng() * (w - 0.24), PH + 0.05 + hh + 0.03, zc + (rng() - 0.5) * dep * 0.7], mat: 'flat' });
    }
  };
  // hedges are cut into lengths so that they look built, and opened round each tree
  let start = null;
  for (let c = cA - 1; c <= cB + 2; c++) {
    const on = c <= cB + 1 && hedge(c) && !tree(c);
    if (start !== null && (!on || c % 6 === 0)) {
      bed(start, c - 1);
      start = null;
    }
    if (on && start === null) start = c;
  }
  for (let c = cA - 1; c <= cB + 1; c++) {
    const s = tree(c);
    if (!s) continue;
    const rng = mulberry(7171 + c * 37);
    const x = F.x(c);
    // the tree pit: a kerb, dark soil, a ring of low planting, blossom on the ground
    kerb(x - 0.42, x + 0.42);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + rng() * 0.3;
      b.add(G.ico(0.07, 0), '#2f6a36', { at: [x + Math.cos(a) * 0.3, PH + 0.08, zc + Math.sin(a) * dep * 0.36], scale: [1.3, 0.6, 1.1], rot: [0, rng() * 3, 0], to: '#5e9c48', mat: 'flat' });
    }
    jacaranda(b, x + (rng() - 0.5) * 0.08 * s, zc, s, rng, PH + 0.062, { rx: 0.3, rz: dep * 0.32, y: PH + 0.063 });
  }
}

// Reforma's planted central reservation, between two runs of columns
function reservation(b, F, r, ca, cb, rng) {
  const d = F.d;
  const zc = F.z(r);
  const x0 = F.x(ca) - 0.5 + 0.05;
  const x1 = F.x(cb) + 0.5 - 0.05;
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const dep = Math.min(0.86, d * 0.8);
  b.add(G.box(w, 0.06, dep, { base: true }), '#d3c9b6', { at: [cx, PH, zc], to: '#ebe3d2' });
  b.add(G.box(w - 0.06, 0.012, dep - 0.06, { base: true }), '#4b3a2c', { at: [cx, PH + 0.06, zc] });
  // clipped box hedges along both kerbs, cut into lengths
  for (const s of [-1, 1]) {
    const hz = zc + s * (dep / 2 - 0.1);
    for (let c = ca; c <= cb; c++) {
      const hx0 = Math.max(x0 + 0.05, F.x(c) - 0.47);
      const hx1 = Math.min(x1 - 0.05, F.x(c) + 0.47);
      b.add(G.box(hx1 - hx0, 0.13, 0.13, { base: true }), '#24532b', { at: [(hx0 + hx1) / 2, PH + 0.06, hz], to: '#3d7a3a' });
      b.add(G.box(hx1 - hx0 - 0.03, 0.04, 0.1, { base: true }), '#3f7d3c', { at: [(hx0 + hx1) / 2, PH + 0.19, hz], to: '#68a64e' });
    }
  }
  // the bed between: bedding plants in flower, agaves, a clipped ball, a lamp now and then
  const inner = dep - 0.42;
  for (let c = ca; c <= cb; c++) {
    const x = F.x(c);
    for (let i = 0; i < 3; i++) {
      const gx = x - 0.32 + i * 0.32 + (rng() - 0.5) * 0.1;
      if (gx < x0 + 0.08 || gx > x1 - 0.08) continue;
      b.add(G.ico(0.1, 0), '#2f6a36', { at: [gx, PH + 0.07, zc + (rng() - 0.5) * inner * 0.5], scale: [1.5, 0.55, inner * 4], rot: [0, rng(), 0], to: '#5e9c48', mat: 'flat' });
    }
    const tint = FLOWERS[(c * 7 + r) % 3];
    for (let i = 0; i < 6; i++) {
      const fx = x - 0.42 + rng() * 0.84;
      if (fx < x0 + 0.06 || fx > x1 - 0.06) continue;
      b.add(OCT(0.032 + rng() * 0.012), rng() < 0.7 ? tint : '#fff3e0', { at: [fx, PH + 0.13 + rng() * 0.02, zc + (rng() - 0.5) * inner], mat: 'flat' });
    }
    if (c % 3 === 2) youngJacaranda(b, x, PH + 0.072, zc, rng, { rx: 0.3, rz: inner * 0.45, y: PH + 0.072 });
    if (c % 3 === 1 && c > ca && c < cb) {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU;
        aim(b, G.cone(0.03, 1, 4), [x + 0.25, PH + 0.07, zc], [x + 0.25 + Math.cos(a) * 0.12, PH + 0.26, zc + Math.sin(a) * 0.1], '#5f8f7a', { to: '#a9c8a8', mat: 'flat', w: [1, 0.35] });
      }
    }
    if (c % 3 === 0 && c > ca && c < cb) slimLamp(b, x, zc);
  }
}

// hideBacks() thinks in the frame of the skyline, which leans back from the far
// kerb. Lean the geometry the same way, sort it, and set it upright again.
const TILT = Math.PI / 6;
function trim(mesh) {
  const g = mesh.geometry;
  g.translate(0, -PH, 0).rotateX(TILT).translate(0, PH, 0);
  hideBacks(mesh);
  g.translate(0, -PH, 0).rotateX(-TILT).translate(0, PH, 0);
}

export function field(ctx) {
  const { game, field: F } = ctx;
  const b = ctx.bake;
  const d = F.d;
  const R = game.R;
  const paint = new Paint();
  const maxHalf = Math.max(...F.half);
  const cA = Math.max(0, CENTER - maxHalf - 4);
  const cB = Math.min(game.cells[0].length - 1, CENTER + maxHalf + 4);

  // the columns of the barrier taken by the glorietas
  const taken = new Set();
  for (const f of game.features) {
    if (f.type !== 'island') continue;
    const [s0, s1] = islandSpan(f);
    for (let c = s0; c <= s1; c++) taken.add(c);
  }
  const grass = [];
  game.rows.forEach((info, r) => {
    if (info.kind === 'safe' && info.style === 'grass') grass.push(r);
  });
  const gA = grass.length ? grass[0] : -1;
  const gB = grass.length ? grass[grass.length - 1] : -1;

  farPavement(b, F, game, cA, cB);

  for (let r = 0; r < R; r++) {
    const info = game.rows[r];
    const zc = F.z(r);
    const z0 = r * d;
    const lane = info.lane;
    if (info.kind === 'barrier') {
      const rng = mulberry(9000 + r);
      let start = -1;
      for (let c = cA; c <= cB + 1; c++) {
        const free = c <= cB && !taken.has(c);
        if (free && start < 0) start = c;
        // runs are cut into lengths of six so that the reservation looks built
        if (start >= 0 && (!free || c - start >= 6)) {
          reservation(b, F, r, start, c - 1, rng);
          start = free ? c : -1;
        }
      }
    } else if (info.kind === 'lane' && lane && lane.surface === 'bike') {
      // the Ecobici lane: green paint, a bicycle and an arrow every few cells
      for (let c = cA; c <= cB; c++) paint.put('lane', F.x(c), zc, 1.004, d - 0.17, 0.006);
      for (let c = cA; c <= cB; c++) {
        if ((c + r) % 5) continue;
        paint.put('bike', F.x(c), zc, 0.46, 0.46, 0.008, 0, lane.dir < 0);
        paint.put('arrow', F.x(c) + lane.dir * 0.62, zc, 0.42, 0.21, 0.008, 0, lane.dir < 0);
      }
    } else if (info.kind === 'safe' && info.style === 'grass') {
      // a paved walk along the middle, an Ecobici dock or two
      const pw = Math.min(0.3, d * 0.26);
      for (let c = cA; c <= cB; c++) paint.put('path', F.x(c), zc, 1.004, pw, PH + 0.006);
      for (const side of [-1, 1]) {
        const c = CENTER + side * Math.max(2, Math.round(F.near * 0.5)) + (r % 2 ? 1 : -1);
        const x = F.x(c) + 0.5;
        const dz = zc + (r === gA ? -1 : 1) * Math.min(0.25, d * 0.2);
        b.add(G.box(2.5, 0.014, 0.6, { base: true }), '#e2dccf', { at: [x, PH, dz] });
        paint.put('dock', x, dz, 2.4, 0.56, PH + 0.016);
      }
    }
    // worn crossings over the main carriageway at each glorieta
    if (info.kind === 'lane' && lane && r > gA && r < gB && lane.surface !== 'bike') {
      for (const f of game.features) {
        if (f.type !== 'island') continue;
        const x0 = F.x(f.c0) - 0.5 + 0.08;
        const x1 = F.x(f.c1) + 0.5 - 0.08;
        const n = Math.max(3, Math.floor(d / 0.27));
        for (let i = 0; i < n; i++) {
          const z = z0 + ((i + 0.5) / n) * d;
          paint.put('stripe', (x0 + x1) / 2, z, x1 - x0, Math.min(0.13, (d / n) * 0.5), 0.005, 0);
        }
      }
    }
  }

  const object = new THREE.Group();
  object.name = 'mexico-field';
  object.add(paint.mesh());
  // Build the baked field here, with the glorietas already in it, so that the
  // undersides and backs that no camera sees can be left out of the picture.
  const models = ctx.bake.build().children.slice();
  models.forEach(trim);
  object.add(...models);
  return { object };
}
