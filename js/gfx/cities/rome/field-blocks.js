/**
 * The playing field of Rome: the centro storico seen from above. The level is a
 * labyrinth of block cells. Here they become a town: plots of uneven width cut out
 * of each run of blocks, every plot a house with its own wall colour, height and
 * roof, with courtyards, terraces, domes and bell towers among them.
 *
 * The camera looks down at 47 degrees, so anything standing here hides the ground
 * behind it for about its own height. Eaves stay under 0.37 where a street or an
 * alley runs behind; domes and towers rise only where the cell behind is a block.
 */
import { mulberry } from '../../kit.js';
import { CENTER } from '../../../world.js';
import { FY, INSET, rgb } from './field-mesh.js';
import { house, lots, cortile, giardino } from './field-houses.js';
import { bellTower, towerHouse, chiesa } from './field-churches.js';

// Turns the level's block cells into the town.
export function cityBlocks(K) {
  const { game, field: F } = K.ctx;
  const cells = game.cells;
  const R = F.rows;
  const d = F.d;
  const GW = cells[0].length;
  let reach = 4;
  for (const v of F.half) if (v > reach) reach = v;
  const cA = Math.max(0, CENTER - reach - 4);
  const cB = Math.min(GW - 1, CENTER + reach + 4);
  const xOf = (c) => F.x(c) - 0.5; // left edge of a column
  const isPal = (r, c) => r >= 0 && r < R && c >= 0 && c < GW && cells[r][c].k === 'block' && cells[r][c].style === 'palazzo';
  const blockBehind = (r, c) => r <= 0 || (cells[r - 1][c] && cells[r - 1][c].k === 'block');
  const used = new Set();
  const key = (r, c) => r * 1000 + c;
  const free = (r, c) => c <= cB && isPal(r, c) && !used.has(key(r, c));
  const seed = (game.seed || 7) % 9973;
  let specials = 0;

  for (let r = 1; r < R; r++) {
    for (let c = cA; c <= cB; c++) {
      if (!free(r, c)) continue;
      const rng = mulberry(seed * 31 + r * 7919 + c * 104729);
      const want = 1 + ((rng() * 3) | 0);
      let cw = 1;
      while (cw < want && free(r, c + cw)) cw++;
      let ch = 1;
      const deep = rng();
      const wantH = deep < 0.38 ? 1 : deep < 0.88 || cw > 1 ? 2 : 3;
      grow: while (ch < wantH) {
        for (let k = 0; k < cw; k++) if (!free(r + ch, c + k)) break grow;
        ch++;
      }
      for (let dr = 0; dr < ch; dr++) for (let dc = 0; dc < cw; dc++) used.add(key(r + dr, c + dc));
      // stand back from streets and alleys, but join the neighbours in the same block
      let west = true;
      let east = true;
      let north = true;
      let south = true;
      let tall = true;
      for (let dr = 0; dr < ch; dr++) {
        if (!isPal(r + dr, c - 1)) west = false;
        if (!isPal(r + dr, c + cw)) east = false;
      }
      for (let dc = 0; dc < cw; dc++) {
        if (!isPal(r - 1, c + dc)) north = false;
        if (!isPal(r + ch, c + dc)) south = false;
        if (!blockBehind(r, c + dc)) tall = false;
      }
      const x0 = xOf(c) + (west ? 0 : INSET);
      const x1 = xOf(c + cw) - (east ? 0 : INSET);
      const z0 = r * d + (north ? 0 : INSET);
      const z1 = (r + ch) * d - (south ? 0 : INSET);
      const P = { rng, z0, low: !tall, e0: 0.23, eLow: 0.33, e1: 0.4, row: 0 };
      const pickS = rng();
      if (tall && cw <= 2 && ch <= 2 && (pickS < 0.13 || specials < 1)) {
        chiesa(K, x0, x1, z0, z1, P, true);
        specials++;
      } else if (cw >= 2 && ch >= 2 && pickS < 0.85) {
        cortile(K, x0, x1, z0, z1, P);
      } else if (cw * ch <= 2 && pickS > 0.96) {
        chiesa(K, x0, x1, z0, z1, P, false);
      } else if (cw * ch <= 2 && x1 - x0 > 0.8 && pickS > 0.915) {
        giardino(K, x0, x1, z0, z1, P, tall);
      } else {
        lots(K, x0, x1, z0, z1, P);
        // a bell tower or a tower house, where the cell behind is a block too
        for (let dc = 0; dc < cw; dc++) {
          if (!blockBehind(r, c + dc) || rng() > 0.16) continue;
          const tx = xOf(c + dc) + 0.3 + rng() * 0.4;
          const tz = r * d + d * 0.5 + rng() * 0.15;
          if (rng() < 0.7) bellTower(K, tx, tz, 0.15 + rng() * 0.03, 0.7 + rng() * 0.22, rng);
          else towerHouse(K, tx, tz, 0.28, 0.56 + rng() * 0.12, rng);
          specials++;
          break;
        }
      }
    }
  }

  // fallen leaves and petals in the alleys: flat, nothing to trip over
  const S = K.solid;
  const LITTER = ['#b98a3c', '#a8663a', '#8a8a3c', '#c9a24a', '#d98aa6', '#9a5a34'];
  for (let r = 1; r < R - 1; r++) {
    for (let cc = cA; cc <= cB; cc++) {
      if (cells[r][cc].style !== 'alley') continue;
      const rng = mulberry(seed * 13 + r * 331 + cc * 7177);
      if (rng() > 0.45) continue;
      const side = isPal(r, cc - 1) ? -1 : isPal(r, cc + 1) ? 1 : 0;
      const bx = xOf(cc) + 0.5 + side * (0.3 + rng() * 0.12);
      const bz = r * d + d * (0.2 + rng() * 0.6);
      const n = 4 + ((rng() * 5) | 0);
      for (let i = 0; i < n; i++) {
        const lx = bx + (rng() - 0.5) * 0.24;
        const lz = bz + (rng() - 0.5) * 0.3;
        const a = rng() * 3;
        const ux = Math.cos(a) * 0.022;
        const uz = Math.sin(a) * 0.022;
        const lc = rgb(LITTER[(rng() * LITTER.length) | 0]);
        S.tri([lx - ux, FY + 0.004, lz - uz], [lx + uz * 0.6, FY + 0.004, lz - ux * 0.6], [lx + ux, FY + 0.004, lz + uz], lc);
        S.tri([lx - ux, FY + 0.004, lz - uz], [lx + ux, FY + 0.004, lz + uz], [lx - uz * 0.6, FY + 0.004, lz + ux * 0.6], lc);
      }
    }
  }

  // the far wall: a taller front of palazzi, with nothing behind it but the skyline
  let c = cA;
  let n = 0;
  while (c <= cB) {
    if (!isPal(0, c) || K.taken.has(c)) {
      c++;
      continue;
    }
    let e = c;
    while (e + 1 <= cB && isPal(0, e + 1) && !K.taken.has(e + 1)) e++;
    const rng = mulberry(seed * 17 + c * 911);
    let x = xOf(c);
    const xe = xOf(e + 1);
    while (x < xe - 0.01) {
      let w = 0.7 + rng() * 1.0;
      if (xe - x - w < 0.6) w = xe - x;
      const eaves = 0.38 + rng() * 0.14;
      const k = n % 8;
      if (k === 3 && w > 0.75) {
        chiesa(K, x, x + w, 0.02, d - INSET, { rng, low: false }, true);
      } else {
        house(K, x, x + w, 0.02, d - INSET, { rng, eaves, row: 1, kind: rng() < 0.2 ? 'terrace' : rng() < 0.3 ? 'split' : rng() < 0.4 ? 'gable' : 'hip' });
        if (k === 7) bellTower(K, x + w * 0.5, d * 0.4, 0.17, 0.95 + rng() * 0.15, rng);
      }
      x += w;
      n++;
    }
    c = e + 1;
  }
}
