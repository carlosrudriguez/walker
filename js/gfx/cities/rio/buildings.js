/**
 * Rio's street fronts: modernist slabs, balcony towers, arcaded classical
 * blocks and the painted colonial houses beside the Arcos da Lapa.
 * Each function adds one building to a Bake, standing on y = 0 with the middle
 * of its facade at (x, z). Walls, concrete and roofs wear the painted surfaces
 * of ../shared/skins.js, so the skyline must peel(). Also uses kit.js geometry
 * and the flat panes in ../shared/shapes.js.
 */
import { THREE, G, col, mulberry } from '../../kit.js';
import { addRaw, pane, archPane, mix } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';

const GLASS = ['#35566f', '#4a7a90', '#27435a', '#5f93a3'];
const TRIM = '#ffedd0',
  IRON = '#2b3438';
const TILE = '#b24d28',
  TILE_LIGHT = '#dc7a42';
const pick = (list, rand) => list[Math.floor(rand() * list.length)];

function block(b, colour, x, y, z, w, h, d, to) {
  b.add(G.box(w, h, d), colour, { at: [x, y + h / 2, z], to });
}
function face(b, geometry, colour, x, y, z, to) {
  b.add(geometry, colour, { at: [x, y, z], to });
}
// The thousands of flat panes that face the street, written out corner by corner:
// a pane() of its own for each took a third of the time the fronts need.
const AHEAD = new Float32Array(18).map((_, i) => (i % 3 === 2 ? 1 : 0));
function flat(b, w, h, colour, x, y, z, to = colour) {
  const f = Math.fround, // as pane() rounds its corners
    x0 = f(-w / 2) + x,
    x1 = f(w - w / 2) + x,
    y0 = f(h / 2 - h) + y,
    y1 = f(h / 2) + y,
    { r, g, b: u } = col(colour),
    top = col(to),
    r1 = r + (top.r - r), // as Bake.add() mixes it
    g1 = g + (top.g - g),
    u1 = u + (top.b - u),
    quad = new THREE.BufferGeometry();
  quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0, y1, z, x0, y0, z, x1, y1, z, x0, y0, z, x1, y0, z, x1, y1, z]), 3));
  quad.setAttribute('normal', new THREE.BufferAttribute(AHEAD.slice(), 3));
  quad.setAttribute('color', new THREE.BufferAttribute(new Float32Array([r1, g1, u1, r, g, u, r1, g1, u1, r, g, u, r, g, u, r1, g1, u1]), 3));
  addRaw(b, quad);
}
// A painted wall. The pattern is laid out in the skyline's own frame, so that no
// two houses share the same stains.
function wall(b, skin, colour, x, y, z, w, h, d, to) {
  const g = G.box(w, h, d);
  g.translate(x, y + h / 2, z);
  clad(b, skin, g, colour, { to });
}
// Chance for the small things people add to a building, by its address, so that
// they never disturb the numbers the composition draws.
const tenants = (x, z) => mulberry(Math.round(Math.abs(x) * 100 - z * 10) + 3);

// Glass set back in the wall: sky above, a room behind, shade under the lintel.
function glazing(b, x, y, z, w, h, glass, to, own) {
  flat(b, w, h, glass, x, y, z, to);
  const mood = own();
  if (mood < 0.36) for (const s of [-1, 1]) flat(b, w * 0.24, h * 0.96, '#d8cdb8', x + s * w * 0.36, y, z + 0.002, '#fff6e4');
  else if (mood < 0.52) flat(b, w, h * 0.42, '#dccdb0', x, y + h * 0.28, z + 0.002, '#fbf0d8');
  flat(b, w, h * 0.1, '#1c2c3a', x, y + h * 0.45, z + 0.004);
}

// An air conditioner hanging under a window.
function cooler(b, x, y, z) {
  block(b, '#d5d2c8', x, y, z + 0.025, 0.085, 0.055, 0.05, '#fbf8ee');
  flat(b, 0.05, 0.036, '#8b918f', x - 0.01, y + 0.027, z + 0.052);
}

// A striped canvas awning over a shop front.
function awning(b, x, y, z, w, colour) {
  const n = Math.max(4, Math.round(w / 0.07));
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? '#fff6e6' : colour,
      u = x + ((i + 0.5) / n - 0.5) * w;
    b.add(pane(w / n, 0.17), c, { at: [u, y, z + 0.075], rot: [0.5 - Math.PI / 2, 0, 0] });
    flat(b, w / n, 0.03, c, u, y - 0.052, z + 0.152);
  }
}

// Water tank, lift house and aerials: every flat roof in the city has them.
function rooftop(b, x, y, z, w, d, colour, rand) {
  for (const s of [-1, 1]) wall(b, 'plaster', colour, x + s * (w / 2 - 0.02), y, z, 0.04, 0.09, d);
  wall(b, 'plaster', colour, x, y, z + d / 2 - 0.02, w, 0.09, 0.04, TRIM);
  flat(b, w, 0.014, '#8f8574', x, y + 0.008, z + d / 2 + 0.003);
  const u = x + (rand() - 0.5) * w * 0.3;
  wall(b, 'plaster', colour, u, y, z - 0.1, w * 0.34, 0.27, d * 0.4, TRIM);
  block(b, TRIM, u, y + 0.27, z - 0.1, w * 0.38, 0.035, d * 0.44);
  flat(b, 0.07, 0.09, GLASS[2], u - 0.08, y + 0.15, z - 0.1 + d * 0.2 + 0.006);
  flat(b, 0.07, 0.09, GLASS[2], u + 0.08, y + 0.15, z - 0.1 + d * 0.2 + 0.006);
  b.add(G.cyl(0.055, 0.06, 0.13, 8, { base: true }), '#d8d2c4', { at: [x - w * 0.32, y, z] });
  b.add(G.cyl(0.062, 0.062, 0.016, 8), '#8aa0ac', { at: [x - w * 0.32, y + 0.135, z] });
  block(b, '#a9aaa4', x + w * 0.34, y, z + d * 0.2, 0.12, 0.13, 0.1, '#dcdad0');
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
  const own = tenants(x, z);
  wall(b, 'concrete', mix(c, '#ffffff', 0.45), x, 0, mid, w, h, d, '#fffaf0');
  for (let i = 0; i < floors; i++) {
    const y = base + i * dy;
    wall(b, 'plaster', '#fff4e2', x, y - 0.012, z, w + 0.03, dy * 0.3, 0.075, '#fffaf0');
    flat(b, w, 0.016, '#a1957f', x, y - 0.02, z + 0.006); // its shadow
    for (let j = 0; j < bays; j++) {
      const u = x + (j - (bays - 1) / 2) * dx;
      glazing(b, u, y + dy * 0.6, z + 0.008, dx * 0.86, dy * 0.52, pick(GLASS, rand), '#86b4bd', own);
      if (rand() < 0.3) flat(b, dx * 0.36, dy * 0.5, '#e8dfca', u + dx * 0.2, y + dy * 0.6, z + 0.014);
      for (const s of [-1, 0]) flat(b, 0.009, dy * 0.52, '#f4efe4', u + s * dx * 0.43, y + dy * 0.6, z + 0.016);
      if (own() < 0.12) cooler(b, u, y + 0.01, z + 0.034);
    }
  }
  if (shops) {
    flat(b, w - 0.14, 0.27, '#24465c', x, 0.145, z + 0.01, '#5b93a8');
    for (let j = 0; j < 4; j++) flat(b, 0.05, 0.16, ['#e9c169', '#c9583e', '#f2e6cf', '#5e9c7a'][Math.floor(own() * 4)], x + ((j + 0.3 + own() * 0.4) / 4 - 0.5) * (w - 0.2), 0.1, z + 0.014);
    awning(b, x, 0.31, z + 0.05, w - 0.1, ['#c8452f', '#2f7d5a', '#e0a02c', '#2f6f9c'][Math.floor(own() * 4)]);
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
  const own = tenants(x, z);
  wall(b, 'concrete', c, x, 0, mid, w, h, d, to);
  for (let i = 0; i < floors; i++) {
    const y = base + i * dy;
    flat(b, w - 0.12, dy * 0.8, '#3b3f42', x, y + dy * 0.5, z + 0.006, '#4e5a5c');
    for (let j = 0; j < bays; j++) {
      const u = x + (j - (bays - 1) / 2) * dx;
      flat(b, dx * 0.4, dy * 0.7, pick(['#5b8a93', '#7ba08f', '#3f6673', '#c9b99a', '#8fa79c'], rand), u - dx * 0.2, y + dy * 0.48, z + 0.012);
      flat(b, dx * 0.34, dy * 0.7, pick(GLASS, rand), u + dx * 0.21, y + dy * 0.48, z + 0.012, '#8fb6bc');
      for (const s of [-0.4, 0, 0.4]) flat(b, 0.009, dy * 0.7, '#e6dcc6', u + s * dx, y + dy * 0.48, z + 0.016);
      // plants, washing or a parasol on the balcony
      const life = own(),
        top = y + 0.02 + dy * 0.3;
      if (life < 0.32) for (let k = 0; k < 2; k++) b.add(G.ico(0.036 + own() * 0.016, 0), k ? '#3f7a2c' : '#6fa53a', { at: [u + (k - 0.5) * 0.06, top + 0.012, z + 0.1], to: '#a4cf52' });
      else if (life < 0.5) flat(b, dx * 0.4, dy * 0.26, pick(['#e2674b', '#f4d27a', '#6fa9cf', '#fff6ea'], own), u, top - dy * 0.12, z + 0.134);
      else if (life < 0.58) block(b, '#e9e6dc', u, y + 0.03, z + 0.05, 0.1, dy * 0.34, 0.06);
    }
    flat(b, w - 0.12, dy * 0.1, '#22282c', x, y + dy * 0.86, z + 0.02);
    wall(b, 'concrete', c, x, y - 0.02, z + 0.05, w + 0.02, 0.04, 0.17, to);
    wall(b, 'plaster', rail, x, y + 0.02, z + 0.12, w - 0.02, dy * 0.3, 0.022);
    block(b, mix(rail, '#fff6e6', 0.5), x, y + 0.02 + dy * 0.3, z + 0.12, w, 0.012, 0.034);
  }
  for (let j = 0; j <= bays; j += bays / 2) wall(b, 'concrete', c, x + (j / bays - 0.5) * (w - 0.04), base - 0.06, z + 0.05, 0.05, h - base + 0.06, 0.17, to);
  for (let j = 0; j < bays; j++) face(b, archPane(dx * 0.72, 0.33), '#33404a', x + (j - (bays - 1) / 2) * dx, 0, z + 0.01, '#4d6470');
  sideWindows(b, x, mid, w, d, base, floors, dy);
  rooftop(b, x, h, mid, w, d, c, rand);
}

function tiledRoof(b, x, y, z, w, d, h = 0.26) {
  clad(b, 'tile', G.prism(d + 0.16, h, w + 0.1), TILE, { at: [x, y, z], rot: [0, Math.PI / 2, 0], to: TILE_LIGHT });
  // ridge tiles, and the shadow of the eaves
  b.add(G.cyl(0.02, 0.02, w + 0.12, 6), '#e08a52', { at: [x, y + h, z], rot: [0, 0, Math.PI / 2] });
  block(b, '#7d3218', x, y - 0.014, z + d / 2 + 0.06, w + 0.08, 0.018, 0.03);
}

// Arcaded town block: framed windows, cornices, and a tiled roof or an attic.
export function classic(b, { x, z, w, h, d = 1.1, c, to, floors = 3, bays = 4, roof = 'attic' }, rand) {
  const base = 0.5,
    dy = (h - base - 0.08) / floors,
    dx = (w - 0.08) / bays,
    mid = z - d / 2,
    light = to || TRIM,
    shade = mix(c, '#5a4030', 0.35),
    own = tenants(x, z);
  wall(b, 'plaster', c, x, 0, mid, w, h, d, light);
  // rusticated ground floor
  for (let k = 1; k < 5; k++) flat(b, w - 0.02, 0.008, shade, x, k * 0.09, z + 0.004);
  for (let j = 0; j < bays; j++) {
    const u = x + (j - (bays - 1) / 2) * dx;
    face(b, archPane(dx * 0.72, 0.42), light, u, 0, z + 0.008);
    face(b, archPane(dx * 0.56, 0.375), j % 3 === 1 ? '#6b4a34' : '#3b4650', u, 0, z + 0.014, '#5d717c');
    flat(b, dx * 0.56, 0.012, light, u, 0.24, z + 0.018);
    for (const s of [-1, 0, 1]) flat(b, 0.009, s ? 0.24 : 0.37, j % 3 === 1 ? '#4a3020' : light, u + s * dx * 0.16, s ? 0.12 : 0.185, z + 0.017);
    flat(b, 0.035, 0.055, TRIM, u, 0.41, z + 0.02); // keystone
    for (let i = 0; i < floors; i++) {
      const y = base + (i + 0.5) * dy;
      flat(b, dx * 0.64, dy * 0.8, shade, u, y - 0.004, z + 0.005);
      flat(b, dx * 0.58, dy * 0.76, TRIM, u, y, z + 0.008);
      glazing(b, u, y, z + 0.014, dx * 0.42, dy * 0.6, pick(GLASS, rand), '#7fa9b5', own);
      flat(b, 0.012, dy * 0.6, TRIM, u, y, z + 0.02);
      flat(b, dx * 0.42, 0.01, TRIM, u, y + dy * 0.12, z + 0.02);
      block(b, TRIM, u, y - dy * 0.42, z + 0.02, dx * 0.66, 0.022, 0.06);
      // a hood above: pediments on the first floor, ledges higher up
      if (i) {
        flat(b, dx * 0.7, 0.022, TRIM, u, y + dy * 0.39, z + 0.024);
        flat(b, dx * 0.7, 0.012, shade, u, y + dy * 0.39 - 0.017, z + 0.023);
      } else b.add(G.prism(dx * 0.7, 0.045, 0.045), TRIM, { at: [u, y + dy * 0.38, z + 0.022] });
      if (!i && j % 2) {
        // an iron balcony
        block(b, light, u, y - dy * 0.46, z + 0.055, dx * 0.84, 0.02, 0.11, TRIM);
        block(b, IRON, u, y - dy * 0.46 + 0.115, z + 0.1, dx * 0.82, 0.011, 0.011);
        for (let k = -3; k <= 3; k++) flat(b, 0.008, 0.1, IRON, u + k * dx * 0.13, y - dy * 0.46 + 0.067, z + 0.1);
      }
    }
  }
  for (let i = 1; i < floors; i++) block(b, light, x, base + i * dy - 0.012, z + 0.004, w, 0.018, 0.03, TRIM);
  const teeth = Math.round(w / 0.07);
  for (let k = 0; k < teeth; k++) flat(b, 0.032, 0.026, shade, x + ((k + 0.5) / teeth - 0.5) * w, h - 0.066, z + 0.047);
  // quoins on the corners
  for (const s of [-1, 1]) for (let k = 0; k * 0.12 < h - base - 0.2; k++) {
    const wide = k % 2 ? 0.07 : 0.1;
    flat(b, wide, 0.104, shade, x + s * (w / 2 - wide / 2), base + 0.076 + k * 0.12, z + 0.0245);
    flat(b, wide, 0.096, light, x + s * (w / 2 - wide / 2), base + 0.08 + k * 0.12, z + 0.026, TRIM);
  }
  for (const [y, t, out] of [[base - 0.05, 0.045, 0.09], [h - 0.07, 0.035, 0.08], [h - 0.03, 0.05, 0.14]]) block(b, light, x, y, z - 0.02, w + 0.03, t, out + 0.04);
  for (const s of [-1, 1]) block(b, light, x + s * (w / 2 - 0.025), 0, z + 0.008, 0.05, h - 0.04, 0.03);
  if (roof === 'tile') return tiledRoof(b, x, h + 0.02, mid, w, d);
  rooftop(b, x, h, mid, w, d, c, rand);
  if (roof === 'attic') {
    wall(b, 'plaster', c, x + w * 0.12, h, mid + 0.1, w * 0.46, 0.36, d * 0.5, light);
    block(b, light, x + w * 0.12, h + 0.36, mid + 0.1, w * 0.5, 0.045, d * 0.55);
    for (const s of [-1, 0, 1]) flat(b, 0.09, 0.14, GLASS[0], x + w * 0.12 + s * 0.2, h + 0.19, mid + 0.1 + d * 0.25 + 0.008);
  }
}

// Two-storey colonial house: round-headed windows, green doors and a pediment.
export function colonial(b, { x, z, w, h, d = 1.1, c, to, surround = true }) {
  const base = 0.52,
    dy = (h - base - 0.12) / 2,
    dx = (w - 0.12) / 3,
    mid = z - d / 2;
  wall(b, 'plaster', c, x, 0, mid, w - 0.01, h, d, to);
  for (const s of [-1, 1]) {
    if (surround) face(b, archPane(0.36, 0.43), TRIM, x + s * w * 0.23, 0, z + 0.008);
    face(b, archPane(0.28, 0.38), '#1f5238', x + s * w * 0.23, 0, z + 0.014, '#2f7a50');
    flat(b, 0.012, 0.37, '#153b28', x + s * w * 0.23, 0.185, z + 0.018);
    // door panels and a lamp between the arches
    for (const e of [-1, 1]) for (const v of [0.07, 0.19]) flat(b, 0.09, 0.085, '#18442d', x + s * w * 0.23 + e * 0.068, v, z + 0.017, '#246443');
    flat(b, 0.27, 0.012, TRIM, x + s * w * 0.23, 0.255, z + 0.019);
    block(b, TRIM, x + s * (w / 2 - 0.025), 0, z + 0.008, 0.045, h, 0.03);
  }
  for (let i = 0; i < 2; i++) {
    const y = base + i * dy;
    block(b, TRIM, x, y - 0.035, z + 0.01, w, 0.028, 0.06);
    for (let j = -1; j <= 1; j++) {
      const u = x + j * dx;
      face(b, archPane(dx * 0.68, dy * 0.84), TRIM, u, y + 0.02, z + 0.008);
      face(b, archPane(dx * 0.46, dy * 0.74), '#26423f', u, y + 0.02, z + 0.014, '#4a7a6c');
      // slatted shutters
      for (const e of [-1, 1]) for (let k = 0; k < 6; k++) flat(b, dx * 0.19, 0.008, '#16302c', u + e * dx * 0.11, y + 0.13 + k * 0.035, z + 0.016, '#6f9c8c');
      flat(b, 0.012, dy * 0.66, TRIM, u, y + dy * 0.36, z + 0.018);
      block(b, TRIM, u, y + 0.005 + dy * 0.82, z + 0.015, 0.035, 0.05, 0.03);
      // wrought-iron balcony
      block(b, TRIM, u, y - 0.006, z + 0.05, dx * 0.84, 0.024, 0.1);
      block(b, IRON, u, y + 0.115, z + 0.092, dx * 0.82, 0.014, 0.012);
      for (let k = -2; k <= 2; k++) block(b, IRON, u + k * dx * 0.19, y + 0.015, z + 0.092, 0.01, 0.105, 0.01);
    }
  }
  block(b, TRIM, x, h - 0.1, z + 0.005, w, 0.05, 0.1);
  for (let k = -5; k <= 5; k++) block(b, c, x + k * w * 0.086, h - 0.045, z + 0.035, 0.05, 0.035, 0.05);
  block(b, TRIM, x, h - 0.01, z + 0.02, w + 0.03, 0.035, 0.16);
  // the gable faces the street, under a tiled roof
  clad(b, 'tile', G.prism(w + 0.06, 0.25, d), TILE, { at: [x, h + 0.05, mid], to: TILE_LIGHT });
  b.add(G.cyl(0.018, 0.018, d + 0.02, 6), '#e08a52', { at: [x, h + 0.3, mid], rot: [Math.PI / 2, 0, 0] });
  b.add(G.prism(w - 0.02, 0.2, 0.05), TRIM, { at: [x, h + 0.02, z + 0.03] });
  b.add(G.prism(w - 0.2, 0.145, 0.05), c, { at: [x, h + 0.035, z + 0.045], to });
  face(b, new THREE.CircleGeometry(0.045, 14), TRIM, x, h + 0.085, z + 0.072);
  face(b, new THREE.CircleGeometry(0.03, 14), '#2a4a48', x, h + 0.085, z + 0.075);
}

// A small hillside house with a shallow tiled or flat roof.
export function cottage(b, [x, y, z], w, h, turn, c, rand) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    const d = 0.5;
    const shift = (x * 7.3) % 1.7, // so that neighbours wear different stains
      body = G.box(w, h + 0.4, d);
    body.translate(shift, 0, 0);
    clad(p, 'plaster', body, c, { at: [-shift, h / 2 - 0.2, 0], to: mix(c, '#fff0d8', 0.25) });
    if (rand() < 0.82) {
      const roof = G.pyramid(1, 0.12);
      clad(p, 'tile', roof, '#d0632c', { at: [0, h, 0], scale: [w + 0.12, 1, d + 0.12], to: '#f39a5c' });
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
        p.add(pane(0.1, 0.125), TRIM, { at: [u, v, d / 2 + 0.004] });
        p.add(pane(0.075, 0.1), '#24394a', { at: [u, v, d / 2 + 0.008], to: '#5f8ba3' });
        p.add(pane(0.008, 0.1), TRIM, { at: [u, v, d / 2 + 0.011] });
        // half of the houses keep their shutters open
        if (Math.floor(shift * 10) % 2) for (const s of [-1, 1]) p.add(pane(0.032, 0.11), '#2c6a58', { at: [u + s * 0.062, v, d / 2 + 0.012], to: '#4f9a80' });
        p.add(G.box(0.1, 0.014, 0.03), TRIM, { at: [u, v - 0.058, d / 2 + 0.01] });
      }
    // only the side turned to the viewer is ever seen
    const s = turn < 0 ? 1 : -1;
    for (let i = 0; i < rows; i++)
      for (const u of [-0.12, 0.12]) p.add(pane(0.075, 0.1), '#24394a', { at: [s * (w / 2 + 0.008), h * (rows === 1 ? 0.55 : 0.28 + i * 0.44), u], rot: [0, (s * Math.PI) / 2, 0], to: '#47708a' });
  });
}
