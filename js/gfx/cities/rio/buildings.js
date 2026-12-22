/**
 * Rio's street fronts: modernist slabs, balcony towers, arcaded classical
 * blocks and the painted colonial houses beside the Arcos da Lapa.
 * Each function adds one building to a Bake, standing on y = 0 with the middle
 * of its facade at (x, z). Uses kit.js geometry and the flat panes in
 * ../shared/shapes.js.
 */
import { G } from '../../kit.js';
import { pane, archPane, mix } from '../shared/shapes.js';

const GLASS = ['#35566f', '#4a7a90', '#27435a', '#5f93a3'];
const TRIM = '#ffedd0';
const TILE = '#b24d28',
  TILE_LIGHT = '#dc7a42';
const pick = (list, rand) => list[Math.floor(rand() * list.length)];

function block(b, colour, x, y, z, w, h, d, to) {
  b.add(G.box(w, h, d), colour, { at: [x, y + h / 2, z], to });
}
function face(b, geometry, colour, x, y, z, to) {
  b.add(geometry, colour, { at: [x, y, z], to });
}

// Water tank, lift house and aerials: every flat roof in the city has them.
function rooftop(b, x, y, z, w, d, colour, rand) {
  for (const s of [-1, 1]) block(b, colour, x + s * (w / 2 - 0.02), y, z, 0.04, 0.09, d);
  block(b, colour, x, y, z + d / 2 - 0.02, w, 0.09, 0.04, TRIM);
  const u = x + (rand() - 0.5) * w * 0.3;
  block(b, colour, u, y, z - 0.1, w * 0.34, 0.27, d * 0.4, TRIM);
  block(b, TRIM, u, y + 0.27, z - 0.1, w * 0.38, 0.035, d * 0.44);
  face(b, pane(0.07, 0.09), GLASS[2], u - 0.08, y + 0.15, z - 0.1 + d * 0.2 + 0.006);
  face(b, pane(0.07, 0.09), GLASS[2], u + 0.08, y + 0.15, z - 0.1 + d * 0.2 + 0.006);
  b.add(G.cyl(0.055, 0.06, 0.13, 8, { base: true }), '#d8d2c4', { at: [x - w * 0.32, y, z] });
  for (const [dx, h] of [[0.08, 0.42], [-0.12, 0.27]]) b.add(G.cyl(0.006, 0.009, h, 4, { base: true }), '#59636b', { at: [u + dx, y + 0.3, z - 0.1] });
}

// Ribbon windows on the side wall that turns towards the middle of the view.
function sideWindows(b, x, z, w, d, base, floors, dy) {
  const s = x < 6.5 ? 1 : -1;
  for (let i = 0; i < floors; i++)
    for (let k = 0; k < 3; k++)
      b.add(pane(d * 0.2, dy * 0.42), GLASS[(i + k) % 4], {
        at: [x + s * (w / 2 + 0.006), base + (i + 0.55) * dy, z + (k - 1) * d * 0.28],
        rot: [0, (s * Math.PI) / 2, 0],
      });
}

// Modernist slab: white floor bands and long window ribbons.
export function slab(b, { x, z, w, h, d = 1.1, c = '#e9e6dc', floors = 7, bays = 6, shops = true }, rand) {
  const base = shops ? 0.34 : 0.06,
    dy = (h - base) / floors,
    dx = (w - 0.12) / bays,
    mid = z - d / 2;
  block(b, c, x, 0, mid, w, h, d, '#fff3e0');
  for (let i = 0; i < floors; i++) {
    const y = base + i * dy;
    block(b, TRIM, x, y - 0.012, z, w + 0.03, dy * 0.3, 0.075);
    for (let j = 0; j < bays; j++) {
      const u = x + (j - (bays - 1) / 2) * dx;
      face(b, pane(dx * 0.86, dy * 0.52), pick(GLASS, rand), u, y + dy * 0.6, z + 0.008, '#86b4bd');
      if (rand() < 0.3) face(b, pane(dx * 0.36, dy * 0.5), '#e8dfca', u + dx * 0.2, y + dy * 0.6, z + 0.014);
    }
  }
  if (shops) {
    face(b, pane(w - 0.14, 0.27), '#2f5872', x, 0.145, z + 0.01, '#4c8197');
    for (let j = 0; j <= 4; j++) block(b, c, x + (j / 4 - 0.5) * (w - 0.08), 0, z + 0.03, 0.05, 0.32, 0.07);
  }
  sideWindows(b, x, mid, w, d, base, floors, dy);
  rooftop(b, x, h, mid, w, d, c, rand);
}

// Apartment tower with a deep balcony on every floor.
export function balconies(b, { x, z, w, h, d = 1.1, c = '#d9c3a5', to = TRIM, rail = '#efe0c6', floors = 7, bays = 4 }, rand) {
  const base = 0.4,
    dy = (h - base) / floors,
    dx = (w - 0.1) / bays,
    mid = z - d / 2;
  block(b, c, x, 0, mid, w, h, d, to);
  for (let i = 0; i < floors; i++) {
    const y = base + i * dy;
    face(b, pane(w - 0.12, dy * 0.8), '#3b3f42', x, y + dy * 0.5, z + 0.006, '#4e5a5c');
    for (let j = 0; j < bays; j++) {
      const u = x + (j - (bays - 1) / 2) * dx;
      face(b, pane(dx * 0.4, dy * 0.7), pick(['#5b8a93', '#7ba08f', '#3f6673', '#c9b99a', '#8fa79c'], rand), u - dx * 0.2, y + dy * 0.48, z + 0.012);
      face(b, pane(dx * 0.34, dy * 0.7), pick(GLASS, rand), u + dx * 0.21, y + dy * 0.48, z + 0.012);
    }
    block(b, c, x, y - 0.02, z + 0.05, w + 0.02, 0.04, 0.17, to);
    block(b, rail, x, y + 0.02, z + 0.12, w - 0.02, dy * 0.3, 0.022);
  }
  for (let j = 0; j <= bays; j += bays / 2) block(b, c, x + (j / bays - 0.5) * (w - 0.04), base - 0.06, z + 0.05, 0.05, h - base + 0.06, 0.17, to);
  for (let j = 0; j < bays; j++) face(b, archPane(dx * 0.72, 0.33), '#33404a', x + (j - (bays - 1) / 2) * dx, 0, z + 0.01, '#4d6470');
  sideWindows(b, x, mid, w, d, base, floors, dy);
  rooftop(b, x, h, mid, w, d, c, rand);
}

function tiledRoof(b, x, y, z, w, d, h = 0.26) {
  b.add(G.prism(d + 0.16, h, w + 0.1), TILE, { at: [x, y, z], rot: [0, Math.PI / 2, 0], to: TILE_LIGHT });
  const ribs = Math.round(w / 0.09),
    slope = Math.atan(h / (d / 2 + 0.08));
  for (let i = 0; i < ribs; i++)
    b.add(G.box(0.022, 0.018, Math.hypot(h, d / 2 + 0.08)), i % 2 ? '#c65f34' : '#a2431f', {
      at: [x + ((i + 0.5) / ribs - 0.5) * (w + 0.06), y + h / 2 + 0.006, z + d / 4 + 0.04],
      rot: [slope, 0, 0],
    });
}

// Arcaded town block: framed windows, cornices, and a tiled roof or an attic.
export function classic(b, { x, z, w, h, d = 1.1, c, to, floors = 3, bays = 4, roof = 'attic', shutter }, rand) {
  const base = 0.5,
    dy = (h - base - 0.08) / floors,
    dx = (w - 0.08) / bays,
    mid = z - d / 2,
    light = to || TRIM;
  block(b, c, x, 0, mid, w, h, d, light);
  for (let j = 0; j < bays; j++) {
    const u = x + (j - (bays - 1) / 2) * dx;
    face(b, archPane(dx * 0.72, 0.42), light, u, 0, z + 0.008);
    face(b, archPane(dx * 0.56, 0.375), j % 3 === 1 ? '#6b4a34' : '#3b4650', u, 0, z + 0.014, '#5d717c');
    for (let i = 0; i < floors; i++) {
      const y = base + (i + 0.5) * dy;
      face(b, pane(dx * 0.58, dy * 0.76), TRIM, u, y, z + 0.008);
      face(b, pane(dx * 0.42, dy * 0.6), pick(GLASS, rand), u, y, z + 0.014, '#7fa9b5');
      face(b, pane(0.012, dy * 0.6), TRIM, u, y, z + 0.018);
      block(b, TRIM, u, y - dy * 0.42, z + 0.02, dx * 0.66, 0.022, 0.06);
      if (shutter) for (const s of [-1, 1]) face(b, pane(dx * 0.14, dy * 0.62), shutter, u + s * dx * 0.36, y, z + 0.012);
    }
  }
  for (const [y, t, out] of [[base - 0.05, 0.045, 0.09], [h - 0.07, 0.035, 0.08], [h - 0.03, 0.05, 0.14]]) block(b, light, x, y, z - 0.02, w + 0.03, t, out + 0.04);
  for (const s of [-1, 1]) block(b, light, x + s * (w / 2 - 0.025), 0, z + 0.008, 0.05, h - 0.04, 0.03);
  if (roof === 'tile') return tiledRoof(b, x, h + 0.02, mid, w, d);
  rooftop(b, x, h, mid, w, d, c, rand);
  if (roof === 'attic') {
    block(b, c, x + w * 0.12, h, mid + 0.1, w * 0.46, 0.36, d * 0.5, light);
    block(b, light, x + w * 0.12, h + 0.36, mid + 0.1, w * 0.5, 0.045, d * 0.55);
    for (const s of [-1, 0, 1]) face(b, pane(0.09, 0.14), GLASS[0], x + w * 0.12 + s * 0.2, h + 0.19, mid + 0.1 + d * 0.25 + 0.008);
  }
}

// Two-storey colonial house: round-headed windows, green doors and a pediment.
export function colonial(b, { x, z, w, h, d = 1.1, c, to, surround = true }) {
  const base = 0.52,
    dy = (h - base - 0.12) / 2,
    dx = (w - 0.12) / 3,
    mid = z - d / 2;
  block(b, c, x, 0, mid, w - 0.01, h, d, to);
  for (const s of [-1, 1]) {
    if (surround) face(b, archPane(0.36, 0.43), TRIM, x + s * w * 0.23, 0, z + 0.008);
    face(b, archPane(0.28, 0.38), '#1f5238', x + s * w * 0.23, 0, z + 0.014, '#2f7a50');
    face(b, pane(0.012, 0.37), '#153b28', x + s * w * 0.23, 0.185, z + 0.018);
    block(b, TRIM, x + s * (w / 2 - 0.025), 0, z + 0.008, 0.045, h, 0.03);
  }
  for (let i = 0; i < 2; i++) {
    const y = base + i * dy;
    block(b, TRIM, x, y - 0.035, z + 0.01, w, 0.028, 0.06);
    for (let j = -1; j <= 1; j++) {
      const u = x + j * dx;
      face(b, archPane(dx * 0.68, dy * 0.84), TRIM, u, y + 0.02, z + 0.008);
      face(b, archPane(dx * 0.46, dy * 0.74), '#26423f', u, y + 0.02, z + 0.014, '#4a7a6c');
      face(b, pane(0.012, dy * 0.66), TRIM, u, y + dy * 0.36, z + 0.018);
      // wrought-iron balcony
      block(b, TRIM, u, y - 0.006, z + 0.05, dx * 0.84, 0.024, 0.1);
      block(b, '#2b3438', u, y + 0.115, z + 0.092, dx * 0.82, 0.014, 0.012);
      for (let k = -2; k <= 2; k++) block(b, '#2b3438', u + k * dx * 0.19, y + 0.015, z + 0.092, 0.01, 0.105, 0.01);
    }
  }
  block(b, TRIM, x, h - 0.1, z + 0.005, w, 0.05, 0.1);
  for (let k = -5; k <= 5; k++) block(b, c, x + k * w * 0.086, h - 0.045, z + 0.035, 0.05, 0.035, 0.05);
  block(b, TRIM, x, h - 0.01, z + 0.02, w + 0.03, 0.035, 0.16);
  // the gable faces the street, under a tiled roof
  b.add(G.prism(w + 0.06, 0.25, d), TILE, { at: [x, h + 0.05, mid], to: TILE_LIGHT });
  b.add(G.prism(w - 0.02, 0.2, 0.05), TRIM, { at: [x, h + 0.02, z + 0.03] });
  b.add(G.prism(w - 0.2, 0.145, 0.05), c, { at: [x, h + 0.035, z + 0.045], to });
  const slope = Math.atan2(0.25, w / 2 + 0.03),
    length = Math.hypot(0.25, w / 2 + 0.03);
  for (const s of [-1, 1])
    for (let k = 0; k < 9; k++)
      b.add(G.box(length, 0.02, 0.03), k % 2 ? '#c65f34' : '#a2431f', {
        at: [x + (s * (w / 2 + 0.03)) / 2, h + 0.185, z - 0.05 - k * 0.12],
        rot: [0, 0, -s * slope],
      });
}

// A small hillside house with a shallow tiled or flat roof.
export function cottage(b, [x, y, z], w, h, turn, c, rand) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    const d = 0.5;
    p.add(G.box(w, h + 0.4, d), c, { at: [0, h / 2 - 0.2, 0], to: mix(c, '#fff0d8', 0.25) });
    if (rand() < 0.82) {
      const roof = G.pyramid(1, 0.12);
      p.add(roof, '#d0632c', { at: [0, h, 0], scale: [w + 0.12, 1, d + 0.12], to: '#f39a5c' });
      p.add(G.box(w + 0.12, 0.03, d + 0.12), '#c4602f', { at: [0, h, 0] });
    } else {
      p.add(G.box(w + 0.05, 0.05, d + 0.05), TRIM, { at: [0, h, 0] });
      p.add(G.cyl(0.07, 0.07, 0.13, 8, { base: true }), '#4f86a8', { at: [w * 0.2, h, 0] });
    }
    const rows = h > 0.5 ? 2 : 1,
      n = Math.round(w / 0.24);
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5) / n - 0.5) * (w - 0.06),
          v = h * (rows === 1 ? 0.55 : 0.28 + i * 0.44);
        p.add(pane(0.075, 0.1), '#24394a', { at: [u, v, d / 2 + 0.008], to: '#47708a' });
        p.add(G.box(0.1, 0.014, 0.03), TRIM, { at: [u, v - 0.058, d / 2 + 0.01] });
      }
    // only the side turned to the viewer is ever seen
    const s = turn < 0 ? 1 : -1;
    for (let i = 0; i < rows; i++)
      for (const u of [-0.12, 0.12]) p.add(pane(0.075, 0.1), '#24394a', { at: [s * (w / 2 + 0.008), h * (rows === 1 ? 0.55 : 0.28 + i * 0.44), u], rot: [0, (s * Math.PI) / 2, 0], to: '#47708a' });
  });
}
