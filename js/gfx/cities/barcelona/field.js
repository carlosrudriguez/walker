/**
 * La Rambla and the rest of the playing field. Everything the walker can step on
 * gets only flat paint: the decals of ./decals.js in a single transparent mesh.
 * Iron lamps rise out of the hedges, and pigeons gather round Miró's mosaic.
 * Placed from ctx.field alone, because the field is rebuilt with the window.
 */
import { THREE, G, mulberry } from '../../kit.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';
import { PAVE_H } from '../../ground.js';
import { CENTER } from '../../../world.js';
import { decal, fieldTex } from './decals.js';

const TAU = Math.PI * 2;

// A slender iron lamp with a crook and a lantern, for the hedges.
function slenderLamp(b, x, z, s = 1) {
  const iron = '#2a3038';
  const P = (dx, dy) => [x + dx * s, PAVE_H + dy * s, z];
  b.add(G.cyl(0.016 * s, 0.026 * s, 1.0 * s, 6, { base: true }), iron, { at: P(0, 0), mat: 'metal' });
  b.add(G.cyl(0.035 * s, 0.04 * s, 0.08 * s, 6, { base: true }), iron, { at: P(0, 0), mat: 'metal' });
  b.add(G.tube([P(0, 0.95), P(0.02, 1.08), P(0.1, 1.15), P(0.19, 1.1), P(0.2, 1.03)], 0.01 * s, 10, 4), iron, { mat: 'metal' });
  b.add(G.tube([P(0, 0.8), P(0.06, 0.86), P(0.06, 0.94), P(0, 0.95)], 0.007 * s, 6, 3), iron, { mat: 'metal' });
  b.add(G.cone(0.05 * s, 0.05 * s, 6), iron, { at: P(0.2, 1.02), mat: 'metal' });
  b.add(G.cyl(0.035 * s, 0.025 * s, 0.08 * s, 6), '#fff3c9', { at: P(0.2, 0.96), mat: 'glow' });
}

function pigeon(b, x, z, a, rng) {
  const y = PAVE_H;
  b.add(G.ico(0.026, 0), rng() < 0.3 ? '#8f8a86' : '#6f737c', { at: [x, y + 0.025, z], scale: [1.5, 0.8, 0.9], rot: [0, a, 0], mat: 'flat' });
  b.add(G.ico(0.014, 0), '#5f646c', { at: [x + Math.cos(a) * 0.035, y + 0.045, z - Math.sin(a) * 0.035], mat: 'flat' });
}

export function buildField(ctx) {
  const { game, field: F } = ctx;
  const d = F.d;
  const b = ctx.bake;
  const list = [];
  const maxHalf = Math.max(...F.half);
  const cL = Math.max(0, CENTER - maxHalf - 3);
  const cR = Math.min(game.cells[0].length - 1, CENTER + maxHalf + 3);
  const rng = mulberry(404 + Math.round(d * 100));
  const Ys = PAVE_H + 0.004;
  const Yd = PAVE_H + 0.006;
  const Yl = PAVE_H + 0.008;

  // ---- La Rambla: every run of promenade rows ----
  const runs = [];
  game.rows.forEach((row, r) => {
    if (row.kind !== 'safe' || row.style !== 'rambla') return;
    const last = runs[runs.length - 1];
    if (last && last[1] === r - 1) last[1] = r;
    else runs.push([r, r]);
  });
  for (const [rA, rB] of runs) {
    const zA = rA * d;
    const zB = (rB + 1) * d;
    const W = zB - zA;
    const zc = (zA + zB) / 2;
    const tz = [zA + Math.min(0.32, W * 0.15), zB - Math.min(0.32, W * 0.15)];
    for (let c = cL; c <= cR; c++) {
      const k = c - CENTER;
      const x = F.x(c);
      // the plane trees' grilles along both edges, and their dappled shade
      if (((k % 2) + 2) % 2 === 0) {
        for (const z of tz) {
          decal(list, 'grille', x, z, 0.3, 0.3, 0, Yd);
          decal(list, 'dapple', x + 0.45, z + (z < zc ? 0.15 : -0.15), 2.0, Math.min(1.6, W * 0.66), rng() * TAU, Ys);
        }
      }
      // fallen leaves
      for (let i = 0; i < 2; i++) {
        decal(list, 'leaves', x - 0.5 + rng(), zA + 0.25 + rng() * (W - 0.5), 0.55, 0.55, rng() * TAU, Yl);
      }
      // down the middle: Miro's mosaic, stalls and kiosks, chalk
      const m = ((k % 9) + 9) % 9;
      if (k === 2) {
        const D = Math.min(1.35, W * 0.62);
        decal(list, 'miro', x, zc, D, D, 0.3, Yd);
        for (let i = 0; i < 5; i++) {
          const a = rng() * TAU;
          pigeon(b, x + Math.cos(a) * (D * 0.55 + 0.1), zc + Math.sin(a) * (D * 0.4), rng() * TAU, rng);
        }
      } else if (m === 6) {
        decal(list, 'stall', x + 0.5, zc, 1.7, 0.42, 0, Yd);
      } else if (m === 0) {
        decal(list, 'kiosk', x + 0.5, zc, 1.3, 0.34, 0, Yd);
      } else if (k === -3 || k === 11 || k === -16) {
        decal(list, 'chalk', x, zc, 0.62, 0.62, 0.2, Yd);
      } else if (k === 7 || k === -10) {
        decal(list, 'hop', x, zc, 0.6, 0.6, Math.PI / 2, Yd);
      }
    }
  }

  // ---- the other cells the walker uses: panots, manholes, a few leaves ----
  game.rows.forEach((row, r) => {
    if (row.kind === 'lane' || row.kind === 'goal' || row.style === 'rambla') return;
    const z = F.z(r);
    for (let c = cL; c <= cR; c++) {
      const cell = game.cells[r][c];
      if (!cell || cell.k !== 'walk' || cell.style === 'hedge') continue;
      const k = c - CENTER;
      const x = F.x(c);
      const h = ((k * 7 + r * 13) % 11 + 11) % 11;
      if (h === 3) decal(list, 'panot', x + 0.1, z, 0.56, Math.min(0.56, d * 0.56), 0, Yd);
      else if (h === 7) decal(list, 'manhole', x - 0.15, z + d * 0.18, 0.36, 0.36, rng() * TAU, Yd);
      else if (h === 9) decal(list, 'leaves', x, z, 0.5, 0.5, rng() * TAU, Yl);
    }
  });

  // ---- slender lamps rising out of the hedges by the photo spots ----
  game.rows.forEach((row, r) => {
    const cells = game.cells[r];
    for (let c = cL; c <= cR; c++) {
      if (!cells[c] || cells[c].style !== 'hedge') continue;
      if (!cells[c - 1] || cells[c - 1].style !== 'hedge' || !cells[c + 1] || cells[c + 1].style !== 'hedge') continue;
      if ((((c - CENTER) % 4) + 4) % 4 !== 2) continue;
      slenderLamp(b, F.x(c), F.z(r));
    }
  });

  const object = new THREE.Group();
  object.name = 'barcelona-field';
  if (list.length) {
    const mesh = new THREE.Mesh(
      mergeGeometries(list, false),
      new THREE.MeshStandardMaterial({
        map: fieldTex(), transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }),
    );
    for (const g of list) g.dispose();
    mesh.receiveShadow = true;
    mesh.renderOrder = 1;
    object.add(mesh);
  }
  return { object };
}
