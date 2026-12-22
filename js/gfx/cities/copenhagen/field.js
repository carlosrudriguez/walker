/**
 * Detail for Copenhagen's playing field, the cycling city: children's chalk with
 * a greeting in the player's language, fallen lime leaves, daisies, the green
 * lights of the cycle tracks, and on the hedge cells of the far pavement parked
 * bicycles, lamp posts and the cycle counter. Everything on a cell the walker
 * can use lies flat. Uses kit.js, ground.js, i18n.js and the centre column of
 * world.js; called through `field` in ../copenhagen.js.
 */
import { t } from '../../../i18n.js';
import { CENTER } from '../../../world.js';
import { THREE, G } from '../../kit.js';
import { PAVE_H } from '../../ground.js';

const B = { base: true };
const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);

// a flat rectangle lying on the ground
function flatGeo(w, d) {
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  return g;
}

// a thin rod between two points
function rod(b, p, q, r, colour) {
  const a = new THREE.Vector3(...p),
    c = new THREE.Vector3(...q),
    g = new THREE.CylinderGeometry(r, r, a.distanceTo(c), 3, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, c.clone().sub(a).normalize()));
  g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
  b.add(g, colour);
}

const cellHash = (c, r, k = 0) => {
  const s = Math.sin(c * 127.1 + r * 311.7 + k * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

// a parked bicycle seen side-on: wheels in the local xy plane
function parkedBike(S, color, basket) {
  const R = 0.1;
  for (const wx of [-0.165, 0.165]) S.add(G.torus(R, 0.011, 3, 10), '#23262b', { at: [wx, R, 0] });
  const bb = [-0.02, R + 0.005, 0];
  const seat = [-0.07, R + 0.165, 0];
  const head = [0.115, R + 0.175, 0];
  rod(S, [-0.165, R, 0], bb, 0.008, color);
  rod(S, bb, seat, 0.009, color);
  rod(S, seat, head, 0.009, color);
  rod(S, bb, head, 0.009, color);
  rod(S, [-0.165, R, 0], seat, 0.007, color);
  rod(S, head, [0.165, R, 0], 0.008, color);
  S.add(G.box(0.075, 0.018, 0.035), '#2a2a2a', { at: [-0.08, R + 0.19, 0] });
  S.add(G.box(0.014, 0.014, 0.13), '#2a2a2a', { at: [0.105, R + 0.215, 0] });
  if (basket) S.add(G.box(0.08, 0.06, 0.1), '#b88a55', { at: [0.185, R + 0.19, 0] });
}

const BIKE_COLS = ['#2b2f36', '#c5283a', '#e9e2d0', '#2f7f86', '#2b2f36', '#3f6fb0', '#d98a2f', '#5b7a4a'];
const LEAF_COLS = ['#c9a227', '#dcbc4c', '#a8b545', '#c77f2e', '#8fa83c'];
const CHALK = ['#ffffff', '#ff9fc0', '#ffe14d', '#7cc8ff', '#8fe38a'];

export function fieldArt(ctx, b) {
  const { game, field: F } = ctx;
  const d = F.d;
  const R = F.rows;
  const Y = PAVE_H + 0.007;
  const flat = (w, dz, color, x, y, z, ry = 0, mat = 'matte') => b.add(flatGeo(w, dz), color, { at: [x, y, z], rot: [0, ry, 0], mat });
  const isBike = (r) => r >= 0 && r < R && game.rows[r].kind === 'lane' && game.rows[r].lane && game.rows[r].lane.surface === 'bike';

  // chalk on the paving stones: outlines made of thin strokes
  const stroke = (x0, z0, x1, z1, c, w = 0.042) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    flat(len + w, w, c, (x0 + x1) / 2, Y, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0));
  };
  const boxOutline = (x, z, w, h, c) => {
    stroke(x - w / 2, z - h / 2, x + w / 2, z - h / 2, c);
    stroke(x - w / 2, z + h / 2, x + w / 2, z + h / 2, c);
    stroke(x - w / 2, z - h / 2, x - w / 2, z + h / 2, c);
    stroke(x + w / 2, z - h / 2, x + w / 2, z + h / 2, c);
  };
  const hopscotch = (x, z) => {
    const s = 0.24;
    let px = x - s * 2.5;
    [1, 1, 2, 1, 2, 1].forEach((n, i) => {
      if (n === 1) boxOutline(px, z, s, s, CHALK[i % CHALK.length]);
      else {
        boxOutline(px, z - s / 2, s, s, CHALK[i % CHALK.length]);
        boxOutline(px, z + s / 2, s, s, CHALK[(i + 2) % CHALK.length]);
      }
      px += s;
    });
  };
  const sun = (x, z) => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const a2 = ((i + 1) / 10) * TAU;
      stroke(x + Math.cos(a) * 0.14, z + Math.sin(a) * 0.14, x + Math.cos(a2) * 0.14, z + Math.sin(a2) * 0.14, CHALK[2]);
      stroke(x + Math.cos(a) * 0.2, z + Math.sin(a) * 0.2, x + Math.cos(a) * 0.32, z + Math.sin(a) * 0.32, CHALK[2]);
    }
  };
  // Keep the hand-drawn greeting in the same patch of pavement.
  const greeting = (x, z) => {
    const letters = {
      A: [[0, 2, 0.5, 0], [0.5, 0, 1, 2], [0.25, 1, 0.75, 1]],
      C: [[1, 0, 0, 0], [0, 0, 0, 2], [0, 2, 1, 2]],
      E: [[0, 0, 0, 2], [0, 0, 1, 0], [0, 1, 1, 1], [0, 2, 1, 2]],
      H: [[0, 0, 0, 2], [1, 0, 1, 2], [0, 1, 1, 1]],
      I: [[0.5, 0, 0.5, 2], [0, 0, 1, 0], [0, 2, 1, 2]],
      J: [[1, 0, 1, 2], [1, 2, 0, 2], [0, 2, 0, 1.5]],
      L: [[0, 0, 0, 2], [0, 2, 1, 2]],
      O: [[0, 0, 0, 2], [1, 0, 1, 2], [0, 0, 1, 0], [0, 2, 1, 2]],
      S: [[1, 0, 0, 0], [0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 2], [1, 2, 0, 2]],
      T: [[0, 0, 1, 0], [0.5, 0, 0.5, 2]],
      U: [[0, 0, 0, 2], [0, 2, 1, 2], [1, 2, 1, 0]],
    };
    letters.Á = [...letters.A, [0.4, -0.25, 0.8, -0.6]];
    const word = t('chalk');
    const w = 0.74 / (word.length * 1.6 - 0.6);
    for (let i = 0; i < word.length; i++) {
      const left = x - 0.37 + i * w * 1.6;
      for (const [a, b, c, d] of letters[word[i]] ?? []) {
        stroke(left + a * w, z + (b - 1) * 0.15, left + c * w, z + (d - 1) * 0.15, CHALK[3]);
      }
    }
  };

  // the cycle counter: the first hedge cell east of the middle with hedge either side
  const far = game.cells[0];
  const hedge = (c) => far[c] && far[c].style === 'hedge';
  let totem = -1;
  for (let c = CENTER + 1; c <= CENTER + F.half[0]; c++) {
    if (hedge(c - 1) && hedge(c) && hedge(c + 1)) {
      totem = c;
      break;
    }
  }

  for (let r = 0; r < R; r++) {
    const row = game.rows[r];
    const hw = F.half[r] + 2;
    const z0 = r * d;
    const zc = F.z(r);
    for (let c = CENTER - hw; c <= CENTER + hw; c++) {
      const cell = game.cells[r][c];
      if (!cell) continue;
      const x = F.x(c);
      const h1 = cellHash(c, r, 1);
      const h2 = cellHash(c, r, 2);
      const h3 = cellHash(c, r, 3);
      const m = (((c - CENTER) % 6) + 6) % 6;
      if (r === 0) {
        if (!hedge(c)) continue;
        const dep = Math.min(0.62, d * 0.62);
        const zk = zc + dep / 2 + 0.085; // the strip between the hedge and the kerb
        if (c === totem) {
          b.sub({ at: [x, PAVE_H, zk - 0.02] }, (S) => {
          S.add(G.box(0.1, 0.92, 0.045, B), '#2b3138', { to: '#3d454e' });
          S.add(G.box(0.108, 0.02, 0.05, B), '#11a05a', { at: [0, 0.92, 0] });
          S.add(G.box(0.08, 0.07, 0.006), '#101418', { at: [0, 0.8, 0.024] });
          for (let i = 0; i < 4; i++) S.add(G.box(0.012, 0.045, 0.004), '#ffd84a', { at: [-0.027 + i * 0.018, 0.8, 0.029], mat: 'glow' });
          for (let i = 0; i < 9; i++) S.add(G.box(0.06, 0.03, 0.004), i < 6 ? '#35d07f' : '#27323a', { at: [0, 0.3 + i * 0.045, 0.025], mat: i < 6 ? 'glow' : 'matte' });
          S.add(G.box(0.07, 0.07, 0.004), '#f4f6f8', { at: [0, 0.16, 0.025] });
          });
        } else if (m === 1 && hedge(c - 1) && hedge(c + 1)) {
          // a slender lamp post rising out of the hedge
          const p = '#3d444c';
          b.add(G.cyl(0.012, 0.018, 1.18, 5, B), p, { at: [x, PAVE_H + 0.03, zc] });
          b.add(G.box(0.02, 0.02, 0.3), p, { at: [x, PAVE_H + 1.2, zc + 0.13] });
          b.add(G.box(0.07, 0.024, 0.16), p, { at: [x, PAVE_H + 1.2, zc + 0.26] });
          b.add(G.box(0.05, 0.008, 0.12), '#fff7e2', { at: [x, PAVE_H + 1.186, zc + 0.26], mat: 'glow' });
        } else if (m === 3 || m === 4) {
          // bicycles left leaning along the hedge
          for (let i = 0; i < 2; i++) {
            const hb = cellHash(c, i, 7);
            if (hb < 0.15) continue;
            const lean = { at: [x - 0.24 + i * 0.48 + (hb - 0.5) * 0.06, PAVE_H, zk + (i ? 0.01 : -0.01)], rot: [-0.13 - hb * 0.08, hb > 0.55 ? Math.PI : 0, 0] };
            b.sub(lean, (S) => parkedBike(S, BIKE_COLS[Math.floor(hb * 97) % BIKE_COLS.length], hb > 0.7));
          }
        }
        continue;
      }
      if (cell.k === 'road') {
        if (!isBike(r)) continue;
        // the green wave: lights set in the kerb edge of the cycle track
        if (!isBike(r - 1)) for (const dx of [-0.25, 0.25]) flat(0.09, 0.045, '#5cf08c', x + dx, 0.012, z0 + 0.075, 0, 'glow');
        if (!isBike(r + 1)) for (const dx of [-0.25, 0.25]) flat(0.09, 0.045, '#5cf08c', x + dx, 0.012, z0 + d - 0.075, 0, 'glow');
        continue;
      }
      if (cell.k !== 'walk' || cell.feature || cell.style === 'spot') continue;
      if (row.style === 'grass') {
        // daisies and dandelions in the grass
        const n = 1 + Math.floor(h1 * 3);
        for (let i = 0; i < n; i++) {
          const fx = x - 0.4 + cellHash(c, r, 10 + i) * 0.8;
          const fz = zc - d * 0.36 + cellHash(c, r, 20 + i) * d * 0.72;
          const yellow = cellHash(c, r, 30 + i) < 0.3;
          flat(0.05, 0.016, yellow ? '#f6d94a' : '#ffffff', fx, Y, fz, 0.4);
          flat(0.016, 0.05, yellow ? '#f6d94a' : '#ffffff', fx, Y, fz, 0.4);
          if (!yellow) flat(0.02, 0.02, '#f2c230', fx, Y + 0.002, fz, 0.4);
        }
        if (h2 < 0.3) flat(0.07, 0.04, LEAF_COLS[Math.floor(h3 * 5)], x + (h3 - 0.5) * 0.6, Y, zc + (h2 - 0.15) * d, h3 * 6);
        continue;
      }
      // pavements: fallen linden leaves
      const n = h1 < 0.4 ? 0 : h1 < 0.75 ? 1 : h1 < 0.93 ? 2 : 4;
      for (let i = 0; i < n; i++) {
        const lx = x - 0.42 + cellHash(c, r, 40 + i) * 0.84;
        const lz = zc - d * 0.42 + cellHash(c, r, 50 + i) * d * 0.84;
        const k = cellHash(c, r, 60 + i);
        flat(0.075, 0.042, LEAF_COLS[Math.floor(k * 5)], lx, Y, lz, k * 6.28);
        flat(0.03, 0.012, LEAF_COLS[Math.floor(k * 5)], lx + Math.cos(k * 6.28) * 0.045, Y, lz - Math.sin(k * 6.28) * 0.045, k * 6.28);
      }
      // children's chalk
      const dc = c - CENTER;
      if (r === R - 2 && (dc === -2 || (((dc % 9) + 9) % 9 === 7 && dc !== 7))) hopscotch(x + 0.1, zc);
      else if (r === R - 1 && (dc === 3 || (((dc % 11) + 11) % 11 === 5 && dc > 5))) sun(x, zc + d * 0.1);
      else if (r === R - 1 && (dc === -3 || dc === -12 || dc === 11)) greeting(x, zc - d * 0.05);
      else if (row.kind === 'safe' && r < R - 2 && (dc === 2 || (((dc % 8) + 8) % 8 === 6 && Math.abs(dc) > 3))) {
        // a heart on the narrow median
        const c1 = CHALK[1];
        const k = 1.7;
        stroke(x, zc + 0.08 * k, x - 0.09 * k, zc - 0.02 * k, c1);
        stroke(x, zc + 0.08 * k, x + 0.09 * k, zc - 0.02 * k, c1);
        stroke(x - 0.09 * k, zc - 0.02 * k, x - 0.05 * k, zc - 0.07 * k, c1);
        stroke(x - 0.05 * k, zc - 0.07 * k, x, zc - 0.03 * k, c1);
        stroke(x + 0.09 * k, zc - 0.02 * k, x + 0.05 * k, zc - 0.07 * k, c1);
        stroke(x + 0.05 * k, zc - 0.07 * k, x, zc - 0.03 * k, c1);
      }
    }
  }
}
