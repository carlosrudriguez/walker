/**
 * Detail of Lima's avenue: slim lamps in the beds by the photo spots, and flat
 * things on the cells the walker uses: sodium light, wet reflections, puddles
 * and worn bus stop boxes. Everything is placed from ctx.field, because the
 * field changes with the window. The beds are in ./verge.js; the cyclists are handed
 * on to ./cycleway.js. Uses ./flats.js.
 */
import { THREE, G, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { CENTER } from '../../../world.js';
import { FREG, fieldMats, fuv, shared } from './flats.js';
import { escort } from './cycleway.js';
import { verge } from './verge.js';

// A slim lamp post with a single lantern, for the hedge cells by the photo spots.
function fieldLamp(b, glow, x, z, zPool, d) {
  const y = PAVE_H;
  const c = '#26252b';
  b.add(G.cyl(0.035, 0.045, 0.3, 8, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.014, 0.02, 0.8, 6, { base: true }), c, { at: [x, y + 0.3, z], mat: 'metal' });
  b.add(G.sphere(0.024, 6, 5), c, { at: [x, y + 0.72, z], mat: 'metal' });
  const top = y + 1.1;
  b.add(G.cyl(0.04, 0.026, 0.09, 6, { base: true }), '#ffd28a', { at: [x, top, z], mat: 'glow' });
  b.add(G.cone(0.055, 0.05, 6, { base: true }), c, { at: [x, top + 0.09, z], mat: 'metal' });
  b.add(G.sphere(0.012, 5, 4), c, { at: [x, top + 0.15, z], mat: 'metal' });
  const U = fuv(FREG.glow);
  glow.sheet(x, top + 0.05, z + 0.02, 0.3, U, '#ffbe62', 1, 0.5);
  glow.flat(x, PAVE_H + 0.004, zPool, 1.9, 1.3 * d, U, '#ffae55', 1, 0.3);
  glow.flat(x, 0.006, zPool + 1.2 * d, 0.3, 1.8 * d, fuv(FREG.streak), '#ffb060', 1, 0.14);
}

export function avenue(ctx) {
  const { game, field: F } = ctx;
  const d = F.d;
  const b = ctx.bake;
  const M = fieldMats();
  const { glow, dec } = shared(ctx);
  const rng = mulberry(20251010);
  const deck = game.features.find((f) => f.type === 'deck');
  const inDeck = (x) => deck && x > F.x(deck.c0) - 0.9 && x < F.x(deck.c1) + 0.9;
  const R = F.rows;
  const GL = fuv(FREG.glow);

  // lamps standing in the hedge, never next to a photo spot; a pair at the bridge head
  const far = game.cells[0];
  const hedge = (c) => far[c] && far[c].style === 'hedge';
  for (let c = CENTER - F.half[0]; c <= CENTER + F.half[0]; c++) {
    if (!hedge(c)) continue;
    const head = deck && (c === deck.c0 - 1 || c === deck.c1 + 1);
    if (!head && (!hedge(c - 1) || !hedge(c + 1) || ((((c - CENTER) % 3) + 3) % 3 !== 0) || (deck && c >= deck.c0 - 2 && c <= deck.c1 + 2))) continue;
    fieldLamp(b, glow, F.x(c), F.z(0), F.z(1), d);
  }

  // sodium light along the near pavement, from lamps just out of sight
  const hN = F.half[R - 1];
  for (let c = CENTER - hN - 1; c <= CENTER + hN + 1; c += 3) {
    glow.flat(F.x(c) + 0.5, PAVE_H + 0.004, F.z(R - 1) - 0.1 * d, 2.4, 1.2 * d, GL, '#ffae55', 1, 0.26);
    glow.flat(F.x(c) + 0.5, 0.006, F.z(R - 2) + 0.3 * d, 0.3, 1.2 * d, fuv(FREG.streak), '#ffb060', 1, 0.1);
  }

  // puddles in the wet road, and a few along the kerbs
  for (let r = 1; r < R - 1; r++) {
    const row = game.rows[r];
    const h = F.half[r] + 1;
    for (let c = CENTER - h; c <= CENTER + h; c++) {
      if (rng() > (row.kind === 'lane' ? 0.09 : 0.05)) continue;
      const x = F.x(c) + (rng() - 0.5) * 0.6;
      if (inDeck(x)) continue;
      const y = row.kind === 'lane' ? 0.004 : PAVE_H + 0.004;
      const w = 0.5 + rng() * 0.5;
      dec.flat(x, y, F.z(r) + (rng() - 0.5) * 0.5 * d, w, w * (0.4 + rng() * 0.2) * d, fuv(rng() < 0.5 ? FREG.puddleA : FREG.puddleB, 2), '#ffffff', 0.55);
    }
  }

  // worn combi stops in the kerbside lanes, clear of the bridge
  const stops = [];
  for (let r = 1; r < R - 1; r++) {
    const row = game.rows[r];
    if (row.kind !== 'lane') continue;
    const kerbFar = game.rows[r - 1].kind !== 'lane';
    const kerbNear = game.rows[r + 1].kind !== 'lane';
    if (kerbFar) stops.push([r, r * d + 0.42]);
    if (kerbNear) stops.push([r, (r + 1) * d - 0.42]);
  }
  for (const [r, z] of stops) {
    for (const at of [-0.62, 0.3]) {
      const x = F.x(CENTER + Math.round(at * F.half[r]));
      if (inDeck(x) || inDeck(x - 1) || inDeck(x + 1)) continue;
      dec.flat(x, 0.005, z, 2.0, 0.72, fuv(FREG.stop, 2), '#ffffff', 0.85);
    }
  }

  const lanes = deck ? [F.x(deck.c0), F.x(deck.c1)] : [];
  const object = new THREE.Group();
  object.name = 'lima-field';
  object.add(verge(ctx, lanes));
  object.add(dec.build(M.decal, 1));
  const gm = glow.build(M.glow, 3);
  gm.receiveShadow = false;
  object.add(gm);
  return { object, update: deck ? escort(object, lanes) : undefined };
}
