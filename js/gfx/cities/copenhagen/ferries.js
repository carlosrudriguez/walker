/**
 * The two passenger boats of the harbour: the low canal tour boat, open and full
 * of sightseers, and the yellow harbour bus. Each is a Group at the waterline
 * y = 0, lying along x, so that it can rock. Uses kit.js, ./parts.js, ./ships.js.
 */
import { Bake, G, mulberry } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { PAL, rod } from './parts.js';
import { hull } from './ships.js';

const COATS = ['#c5283a', '#2f4e7c', '#e9e2d0', '#2f7f86', '#d98a2f', '#5b7a4a', '#f0bd3e', '#8a5fa8'],
  HAIR = ['#e0b860', '#5c3c26', '#26201e', '#fffaf0', '#c5283a'];

export function tourBoat() {
  const b = new Bake(),
    rand = mulberry(77),
    H = hull(b, 1.75, 0.38, 0.13, { bottom: '#1f3f66', side: '#f0ebe0', strake: '#2f6fb0', rail: PAL.wood, inner: '#d9c7a4', deck: '#a8845c' });
  for (let i = 0; i < 9; i++) {
    // benches across the boat, three to a bench
    const x = -0.56 + i * 0.12,
      y = H.deck(x);
    box(b, '#8a5c38', x - 0.02, y + 0.035, 0, 0.03, 0.05, 0.26, '#c79a64');
    for (const z of [-0.08, 0, 0.08]) {
      if (rand() < 0.14) continue;
      const c = COATS[Math.floor(rand() * COATS.length)];
      b.add(G.cyl(0.02, 0.026, 0.07, 5, { base: true, open: true }), c, { at: [x + 0.012, y + 0.035, z] });
      b.add(G.ico(0.021, 0), ['#f2c8a4', '#e0a880', '#a87050'][Math.floor(rand() * 3)], { at: [x + 0.014, y + 0.125, z] });
      b.add(G.cone(0.025, 0.022, 5), HAIR[Math.floor(rand() * 5)], { at: [x + 0.01, y + 0.145, z] });
    }
  }
  // the guide with a microphone, the helmsman's wheel, lamps, fenders, the name board
  const y = H.deck(0.62);
  box(b, '#f4efe2', 0.6, y + 0.07, 0, 0.05, 0.14, 0.2, '#ffffff');
  box(b, '#2c3a4c', 0.575, y + 0.12, 0, 0.012, 0.06, 0.16, '#9cb8d0');
  b.add(G.cyl(0.024, 0.032, 0.13, 6, { base: true }), '#1f3f66', { at: [0.52, y, 0.03], to: '#3f6fa0' });
  b.add(G.sphere(0.022, 7, 5), '#e9b48c', { at: [0.52, y + 0.152, 0.03] });
  b.add(G.dome(0.024, 7, 3), '#fffaf0', { at: [0.52, y + 0.156, 0.03] });
  for (const x of [-0.5, -0.1, 0.3]) b.add(G.sphere(0.024, 6, 5), '#e8e2d4', { at: [x, 0.07, H.half(x / 1.75 + 0.5) + 0.015], scale: [1, 1.5, 1], to: '#ffffff' });
  for (let i = 0; i < 9; i++) b.add(pane(0.05, 0.018), i % 2 ? '#2f6fb0' : '#c5283a', { at: [-0.5 + i * 0.125, 0.075, 0.196] });
  rod(b, [-0.82, H.rail(0.03) - 0.03, 0], [-0.85, H.rail(0.03) + 0.33, 0], 0.008, '#f1ead8');
  return { group: b.build(), flagAt: [-0.845, H.rail(0.03) + 0.325, 0] };
}

export function harbourBus() {
  const b = new Bake();
  // a black hull with a rubbing strake, yellow topsides, the glazed saloon
  b.add(G.rbox(1.5, 0.16, 0.4, 0.06), '#15191e', { at: [0, 0.03, 0], to: '#3a434c' });
  box(b, '#8a9299', 0, 0.105, 0, 1.5, 0.018, 0.42, '#c4ccd2');
  b.add(G.rbox(1.44, 0.14, 0.38, 0.05), '#dca010', { at: [0, 0.17, 0], to: '#ffd838' });
  box(b, '#1f2c3a', -0.08, 0.3, 0, 1.08, 0.13, 0.33, '#7d97b4');
  for (let i = 0; i <= 8; i++) box(b, '#f4efe2', -0.62 + i * 0.135, 0.3, 0.167, 0.016, 0.13, 0.008);
  for (let i = 0; i < 7; i++) {
    // passengers behind the glass
    b.add(pane(0.04, 0.05), COATS[i % 8], { at: [-0.55 + i * 0.135 + (i % 2) * 0.03, 0.262, 0.1665] });
    b.add(pane(0.026, 0.03), '#e9b48c', { at: [-0.55 + i * 0.135 + (i % 2) * 0.03, 0.303, 0.1668] });
  }
  box(b, '#e4ae18', -0.08, 0.378, 0, 1.16, 0.03, 0.38, '#ffe060');
  // the wheelhouse, its mast, radar and lamps, the ramp at the bow
  box(b, '#dca010', 0.42, 0.45, 0, 0.24, 0.12, 0.24, '#ffd838');
  box(b, '#1f2c3a', 0.43, 0.465, 0, 0.235, 0.06, 0.246, '#9cb8d0');
  box(b, '#fffaf0', 0.42, 0.52, 0, 0.28, 0.02, 0.28);
  rod(b, [0.38, 0.53, 0], [0.38, 0.72, 0], 0.008, '#e8e2d4');
  box(b, '#fffaf0', 0.38, 0.66, 0, 0.1, 0.014, 0.02);
  for (const e of [-1, 1]) rod(b, [0.56 + e * 0.12, 0.23, 0.17], [0.56 + e * 0.12, 0.34, 0.17], 0.006, '#e8e2d4', { seg: 3 });
  rod(b, [0.44, 0.34, 0.17], [0.7, 0.34, 0.17], 0.006, '#e8e2d4', { seg: 3 });
  box(b, '#1c4f86', -0.3, 0.17, 0.193, 0.5, 0.05, 0.006, '#2f76bc');
  for (let i = 0; i < 5; i++) box(b, '#fffaf0', -0.48 + i * 0.09, 0.17, 0.198, 0.05 + (i % 2) * 0.02, 0.016, 0.004);
  for (const x of [-0.6, -0.2, 0.2, 0.6]) b.add(G.torus(0.032, 0.012, 4, 9), '#1c1f22', { at: [x, 0.09, 0.216], to: '#4c5258' });
  b.add(G.torus(0.032, 0.011, 4, 10), '#e8542e', { at: [0.62, 0.29, 0.176] });
  return { group: b.build() };
}
