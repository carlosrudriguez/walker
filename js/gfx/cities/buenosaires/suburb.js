/**
 * The ordinary city behind the landmarks: apartment blocks of the last century
 * in plaster and brick, shoulder to shoulder, with balconies, party walls,
 * setback penthouses, water tanks, aerials and washing; and the row that lines
 * a street seen from its end. Cheap enough to fill two rows. A block is centred
 * on x = 0 with its front on z = 0. Uses kit.js and ../shared/.
 */
import { G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';

const WALLS = ['#e8dcc6', '#d8c4a8', '#c88868', '#f0e8d8', '#dcb894', '#c8bcac', '#e4c8b0'],
  GLASS = ['#5c7088', '#4c6078', '#6c8498'],
  AIR = '#bcd8ee';

/** `haze` (0 to 1) fades a block into the summer air; only the top `rows` storeys get windows, as the lower ones stand hidden. */
export function apartment(b, w, h, i, rand, haze = 0, rows = 3) {
  const tone = (c) => '#' + mix(c, AIR, haze).getHexString(),
    wall = WALLS[i % WALLS.length],
    trim = tone('#fff6e8'),
    F = 0.27,
    n = Math.floor((h - 0.1) / F),
    cols = Math.max(3, Math.round(w / 0.3)),
    style = i % 4;
  b.add(G.box(w, h, 1), tone(mix(wall, '#6c5c58', 0.22)), { at: [0, h / 2, -0.5], to: tone(wall) });
  // party wall in raw brick, with a painted stripe
  b.add(pane(0.9, h * 0.9), tone('#b87458'), { at: [w / 2 + 0.004, h * 0.45, -0.5], rot: [0, Math.PI / 2, 0] });
  for (let f = 0; f < Math.min(n, rows); f++) {
    const y = h - 0.17 - f * F;
    for (let k = 0; k < cols; k++) {
      const x = ((k + 0.5) / cols - 0.5) * w,
        q = Math.floor(rand() * 3);
      if (style !== 2) b.add(pane(0.135, 0.19), trim, { at: [x, y, 0.004] });
      b.add(pane(0.11, 0.17), tone(GLASS[q]), { at: [x, y, 0.008], to: tone('#b8ccdc') });
      if (rand() < 0.4) b.add(pane(0.11, 0.08), tone(['#f0e4d0', '#d8b890', '#a8bca8'][q]), { at: [x, y + 0.045, 0.011] });
      if (style === 1 && k % 2) {
        box(b, trim, x, y - 0.1, 0.06, 0.24, 0.02, 0.12);
        b.add(pane(0.24, 0.07), tone('#4c5c64'), { at: [x, y - 0.06, 0.122] });
      }
    }
    if (style === 2) {
      box(b, trim, 0, y - 0.1, 0.05, w * 0.94, 0.026, 0.12);
      b.add(pane(w * 0.94, 0.06), tone(f % 2 ? '#a8c4cc' : '#94b4c0'), { at: [0, y - 0.06, 0.112] });
    } else if (style !== 1) box(b, trim, 0, y - 0.125, 0.008, w, 0.016, 0.02);
  }
  box(b, trim, 0, h, -0.48, w + 0.05, 0.045, 1.08);
  // penthouse, tank, aerials
  const e = i % 2 ? 1 : -1;
  box(b, tone(wall), e * w * 0.2, h + 0.14, -0.5, w * 0.42, 0.26, 0.6, trim);
  for (const u of [-0.12, 0.12]) b.add(pane(0.14, 0.15), tone('#6c88a0'), { at: [e * w * 0.2 + u * w, h + 0.13, -0.197] });
  b.add(G.cyl(0.1, 0.1, 0.2, 9, { base: true }), tone('#9ca8b0'), { at: [-e * w * 0.27, h + 0.09, -0.5], to: trim });
  box(b, tone('#8c98a0'), -e * w * 0.27, h + 0.05, -0.5, 0.2, 0.08, 0.2);
  box(b, tone('#5c646c'), e * w * 0.32, h + 0.42, -0.5, 0.01, 0.34, 0.01);
  for (let k = 0; k < 3; k++) box(b, tone('#5c646c'), e * w * 0.32, h + 0.42 + k * 0.06, -0.5, 0.14 - k * 0.03, 0.008, 0.008);
  if (style === 3) for (let k = 0; k < 5; k++) b.add(pane(0.07, 0.1), tone(['#ffffff', '#e87c7c', '#7cb4e0'][k % 3]), { at: [-w * 0.36 + k * 0.085, h + 0.1, -0.05] });
}
