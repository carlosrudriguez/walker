/**
 * The old houses of Tbilisi: painted plaster or brick over an arched ground
 * floor, lit windows with shutters, hipped tile roofs with chimneys and dormers.
 * The wooden balconies that make each of them different are in balconies.js.
 * Uses kit.js, ./shapes.js and the roofs and skins of ../shared/.
 */
import { G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { hipped } from '../shared/roofs.js';
import { clad } from '../shared/skins.js';
import { gable, pediment, raking, wall, window_ } from './shapes.js';
import { SHOPS, fretwork } from './carving.js';
import { balcony } from './balconies.js';
import { AMBER } from './night.js';

const ROOFS = [['#8c3a34', '#d2694e'], ['#9a4636', '#dc7a54'], ['#80363a', '#c05c50'], ['#a2553c', '#e08a5e'], ['#7c4038', '#bc6a54'], ['#b4644a', '#f2a478'], ['#a85a50', '#e8987c']];
const WALLS = ['#f4e2be', '#f0b494', '#f2d68c', '#b8d4dc', '#eaa8a0', '#f2ead8', '#c8dcb4', '#e08c6c', '#d8c2e0', '#a8d0c4'];
const SHUTTERS = ['#3f7f74', '#8a4a38', '#3c5f92', '#6b7d3a', '#7a4a6a'];
export const FLOOR = 0.42;

const any = (list, rand) => list[Math.floor(rand() * list.length)];

/**
 * A house facing +z on y = 0, centred on x. `floors` counts the ground floor;
 * `kind` names the balcony, `on` the storeys that carry it, `far` leaves out what
 * cannot be made out behind other houses.
 */
export function house(b, night, o, rand) {
  const { w, d = 0.9, floors = 3, kind = 'long', on, tint = any(WALLS, rand), wood, shop = -1, brick = rand() < 0.22, far = false, roof = rand() < 0.2 ? 'gable' : 'hip' } = o;
  const h = floors * FLOOR,
    front = 0.001,
    bays = o.bays ?? Math.max(2, Math.round(w / 0.36)),
    step = w / bays,
    skin = brick ? 'brick' : 'plaster',
    base = brick ? '#c8765a' : mix(tint, '#7a5a80', 0.22),
    top = brick ? '#e2987a' : tint;
  wall(b, skin, 0, 0, -d / 2, w, h, d, base, top, 0.4);
  // plinth, string courses, corner stones and cornice
  b.add(G.box(w + 0.04, 0.07, 0.03), '#b4a2a6', { at: [0, 0.035, 0.012] });
  const pale = mix(top, '#fff8ea', 0.65);
  b.add(G.box(w + 0.03, 0.035, 0.04), pale, { at: [0, FLOOR - 0.01, 0.015] });
  if (!far) for (const s of [-1, 1]) for (let i = 0; i < floors * 3; i++) b.add(pane(i % 2 ? 0.05 : 0.075, 0.09), pale, { at: [s * (w / 2 - (i % 2 ? 0.024 : 0.036)), 0.12 + i * 0.138, 0.006] });
  b.add(G.box(w + 0.09, 0.045, 0.08), pale, { at: [0, h - 0.015, 0.03], to: '#fff6e4' });

  const carries = on ?? [floors - 1],
    shutter = any(SHUTTERS, rand);
  for (let f = 0; f < floors; f++)
    for (let i = 0; i < bays; i++) {
      const x = (i + 0.5) * step - w / 2,
        y = f * FLOOR,
        lit = rand() < (f ? 0.68 : 0.8),
        warm = Math.floor(rand() * 3);
      if (!f) {
        if (far && !o.ground) continue;
        const door = i === Math.floor(bays / 2);
        window_(b, x, door ? 0.0 : 0.1, front, step * (door ? 0.56 : 0.6), door ? 0.34 : 0.24, { kind: 'round', lit: door ? rand() < 0.5 : lit, cols: 2, rows: door ? 3 : 2, trim: pale, sill: !door, warm });
      } else {
        const open = carries.includes(f) && kind !== 'none';
        window_(b, x, y + (open ? 0.02 : 0.09), front, Math.min(0.17, step * 0.46), open ? 0.31 : 0.25, { kind: floors > 2 && f === 1 && !open ? 'round' : 'flat', lit, rows: far ? 2 : 3, trim: pale, sill: !open, warm });
        if (!open && !far) for (const s of [-1, 1]) if (rand() < 0.9) b.add(pane(0.05, 0.24), shutter, { at: [x + s * (Math.min(0.17, step * 0.46) / 2 + 0.04), y + 0.215, 0.016], to: mix(shutter, '#ffffff', 0.25) });
      }
    }
  if (shop >= 0) shopfront(b, night, w, shop % SHOPS, carries.includes(1) && kind !== 'none', rand);
  if (kind !== 'none') for (const f of carries) balcony(b, night, { w, y: f * FLOOR, kind, wood, roofed: f === floors - 1 || !carries.includes(f + 1), far }, rand);

  const [low, high] = any(ROOFS, rand),
    rise = 0.26 + 0.08 * rand() + d * 0.08;
  if (roof === 'gable') {
    gable(b, 'tile', 0, h, 0.09, w + 0.02, rise + 0.06, d + 0.1, low, high, 0.06);
    b.add(pediment(w, rise + 0.05), top, { at: [0, h, 0.004] });
    window_(b, 0, h + 0.05, 0.006, 0.13, 0.17, { kind: 'round', trim: pale, sill: false });
    raking(b, 0, h, 0.085, w + 0.06, rise + 0.075, 0.03, pale, 0.03);
  } else {
    clad(b, 'tile', hipped(w + 0.18, d + 0.18, rise, Math.min(w, d) * 0.5), low, { at: [0, h + 0.01, -d / 2 + 0.02], to: high });
    b.add(G.box(Math.max(0.1, w - Math.min(w, d) * 0.9), 0.03, 0.05), high, { at: [0, h + rise + 0.01, -d / 2 + 0.02] });
    if (!far && w > 1.2 && rand() < 0.45) dormer(b, (rand() - 0.5) * w * 0.4, h + 0.06, 0.02, low, high, pale);
  }
  if (rand() < 0.75) chimney(b, (rand() < 0.5 ? -1 : 1) * w * 0.27, h + rise * 0.35, -d * 0.45, rise * 0.65 + 0.12);
  if (!far) b.add(G.cyl(0.011, 0.011, h, 5, { base: true, open: true }), '#5a4a58', { at: [w / 2 - 0.03, 0, 0.022] });
}

function chimney(b, x, y, z, h) {
  clad(b, 'brick', G.box(0.12, h, 0.12, { base: true }), '#a85c48', { at: [x, y, z], to: '#d08a6c' });
  b.add(G.box(0.16, 0.03, 0.16), '#e6cdb8', { at: [x, y + h, z] });
  for (const s of [-1, 1]) b.add(G.cyl(0.02, 0.025, 0.07, 4, { base: true, open: true }), '#b0583e', { at: [x + s * 0.03, y + h, z] });
}

function dormer(b, x, y, z, low, high, pale) {
  b.add(G.box(0.2, 0.17, 0.3, { base: true }), pale, { at: [x, y, z - 0.18] });
  window_(b, x, y + 0.03, z - 0.028, 0.11, 0.12, { trim: null, sill: false });
  gable(b, 'tile', x, y + 0.17, z + 0.0, 0.22, 0.09, 0.4, low, high, 0.03);
  b.add(pediment(0.2, 0.08), pale, { at: [x, y + 0.17, z - 0.02] });
}

// A sign in Georgian under a small lamp, and a striped awning. Below a balcony
// (`under`) the sign hangs from its edge.
function shopfront(b, night, w, i, under, rand) {
  const wide = Math.min(w * 0.62, 0.62),
    x = (rand() < 0.5 ? -1 : 1) * (w - wide) * 0.3,
    [y, z] = under ? [0.335, 0.262] : [0.375, 0.045],
    board = ['#6c2430', '#7a4a1e', '#24505a', '#2c3f74', '#80341e', '#1f5c44', '#4a3a6a', '#7a2c56'][i],
    stripe = ['#c8404a', '#e0a040', '#3c9aa0', '#4a70c0', '#d8643a', '#3ca070', '#8a70c0', '#d05a90'][i];
  b.add(G.box(wide, 0.13, 0.03), board, { at: [x, y, z], to: mix(board, '#ffffff', 0.15) });
  fretwork(b, 'word' + i, x, y - 0.06, z + 0.018, wide * 0.94, 0.12, '#ffe9b8');
  night.lamp(x, y + 0.06, z + 0.28, 0.75, 1.5, '#ffd08a');
  const n = 7;
  for (let k = 0; k < n; k++) b.add(G.box((wide + 0.06) / n, 0.012, 0.17), k % 2 ? '#fff0da' : stripe, { at: [x + ((k + 0.5) / n - 0.5) * (wide + 0.06), y - 0.1, z + 0.04], rot: [0.5, 0, 0] });
  night.pool(x, 0.012, 0.3, wide * 1.6, 0.6, AMBER, 0.42);
}
