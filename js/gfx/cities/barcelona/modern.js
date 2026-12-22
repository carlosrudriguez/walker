/**
 * Two towers of coloured glass. hotel() is the sail-shaped hotel on its quay by
 * the sea, with podium, pool deck, palms and breakwater, and carries no name;
 * glories() is Torre Glòries, whose skin of small panels runs from crimson to
 * ice blue under a glass dome. The glass is painted in ./patterns.js.
 */
import { THREE, G } from '../../kit.js';
import { palm } from '../shared/palms.js';
import { FRESH, farTree } from '../shared/plants.js';
import { face, outline } from './faces.js';
import { FINE, bar, faded, flat, noise, pane, solid } from './sculpt.js';

const WHITE = '#fdfbf4',
  SHADE = '#c8d0d4';

export function rocks(b, x, y, z, w, d, n, rand) {
  for (let i = 0; i < n; i++) {
    const s = 0.09 + rand() * 0.11,
      k = 0.5 + rand() * 0.4;
    b.add(G.ico(s, 0), ['#a89c88', '#c0b49c', '#948a7a'][i % 3], { at: [x + (rand() - 0.5) * w, y + s * 0.15, z + (rand() - 0.5) * d], rot: [rand() * 3, rand() * 3, 0], scale: [1.2, k, 1], to: '#e8dcc4', mat: i % 2 ? 'fine' : 'matte' });
  }
}

/** The hotel stands at x, z on a quay whose deck is at height `y`. */
export function hotel(b, x, y, z, rand) {
  // quay, breakwater and pool deck
  solid(b, x + 0.35, y - 0.14, z + 0.1, 3.3, 0.3, 1.7, '#b8a888', '#ecdcbc');
  bar(b, x + 0.35, y + 0.02, z + 0.94, 3.3, 0.03, 0.05, WHITE);
  rocks(b, x - 0.1, y - 0.24, z + 1.05, 2.8, 0.35, 34, rand);
  rocks(b, x - 1.5, y - 0.2, z + 0.4, 0.5, 1.4, 22, rand);
  // the sail: straight along one edge, bellied along the other
  const h = 3.4,
    sail = [[0.62, 0], [0.62, h]];
  for (let i = 1; i <= 14; i++) {
    const v = 1 - i / 14;
    sail.push([0.62 - 1.42 * Math.pow(1 - Math.pow(v, 1.9), 0.62), v * h]);
  }
  b.add(G.extrude(sail.slice().reverse(), 0.42), SHADE, { at: [x, y + 0.3, z - 0.215], to: WHITE });
  face(b, 'hotel', outline(sail.slice().reverse().map(([u, v]) => [u * 0.985, v * 0.992])), { at: [x, y + 0.302, z + 0.002] });
  // the slot that parts the sail, white fins along its edges
  pane(b, x + 0.2, y + 0.3 + h * 0.42, z + 0.006, 0.035, h * 0.83, '#24486c', '#5c94bc');
  bar(b, x + 0.632, y + 0.3 + h / 2, z - 0.1, 0.03, h + 0.06, 0.34, WHITE);
  b.add(G.tube(sail.slice(1).map(([u, v]) => [x + u, y + 0.3 + v, z + 0.01]), 0.016, 26, 4), WHITE, FINE);
  // podium with its terraces
  for (const [k, w, d] of [[0, 2.3, 0.95], [1, 1.86, 0.7]]) {
    solid(b, x + 0.1, y + 0.075 + k * 0.15, z + 0.12, w, 0.13, d, '#5c8cac', '#a8cce0');
    bar(b, x + 0.1, y + 0.15 + k * 0.15, z + 0.12, w + 0.08, 0.025, d + 0.08, WHITE);
    for (let i = 0; i < 15; i++) bar(b, x + 0.1 + (i / 14 - 0.5) * w, y + 0.07 + k * 0.15, z + 0.125 + d / 2, 0.018, 0.13, 0.012, WHITE);
  }
  // pool, loungers and parasols
  bar(b, x + 0.1, y + 0.022, z + 0.74, 1.15, 0.02, 0.17, '#2cb4d4', '#8ce4f0');
  for (let i = 0; i < 7; i++) {
    bar(b, x - 0.9 + i * 0.28 + (i > 3 ? 0.3 : 0), y + 0.03, z + 0.88, 0.05, 0.016, 0.09, WHITE);
    if (i % 2) b.add(G.cone(0.075, 0.04, 8), '#f4f0e4', { at: [x - 0.83 + i * 0.28 + (i > 3 ? 0.3 : 0), y + 0.15, z + 0.86], ...FINE });
  }
  for (const [u, v, s] of [[-1.15, 0.66, 0.46], [-0.75, 0.72, 0.4], [1.0, 0.72, 0.44], [1.45, 0.62, 0.5]]) palm(b, x + u, y, z + v, s, 0.03, rand, 1.2, { light: true, trunk: 0.7, lush: true });
}

export function glories(b, x, z, h, rand) {
  const r = 0.72,
    body = [];
  // a shell: nearly straight at the foot, closing in a parabola
  for (let i = 0; i <= 26; i++) {
    const v = i / 26,
      k = v < 0.45 ? 0.94 + 0.06 * Math.sin((v / 0.45) * Math.PI * 0.5) : Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.45) / 0.552, 2.5)));
    body.push(new THREE.Vector2(r * k, v * h));
  }
  const skin = new THREE.LatheGeometry(body, 26, -1.75, 3.5);
  // the lathe spreads its uv over the points, not the height
  const p = skin.attributes.position,
    uv = skin.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i) / h);
  face(b, 'glories', skin, { at: [x, 0.04, z] });
  b.add(new THREE.LatheGeometry(body.map((q) => new THREE.Vector2(q.x * 0.97, q.y * 0.985)).filter((q, i) => i % 3 === 0 || i > 24), 10), '#4c5c8c', { at: [x, 0.04, z] });
  // sunshades of tilted glass stand off the skin
  for (let i = 0; i < 150; i++) {
    const a = -1.3 + rand() * 2.6,
      v = 0.12 + rand() * 0.72,
      q = body[Math.round(v * 26)].x + 0.018;
    flat(b, G.box(0.05, 0.006, 0.03), noise(i, 3) > 0.5 ? '#e4f2fa' : '#b8d8ec', [x + q * Math.sin(a), 0.04 + v * h, z + q * Math.cos(a)], undefined, [0.5, a, 0]);
  }
  // the moat and trees about its foot
  b.add(G.cyl(1.0, 1.02, 0.06, 24, { base: true }), '#d8ccb4', { at: [x, 0, z], to: WHITE });
  b.add(G.cyl(0.93, 0.93, 0.012, 24), '#2c8cb8', { at: [x, 0.066, z], ...FINE });
  for (const [u, v] of [[-1.3, 0.5], [1.35, 0.4]]) faded(farTree, b, x + u, 0, z + v, 1.1, rand, FRESH);
}
