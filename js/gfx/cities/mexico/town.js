/**
 * The ordinary streets of the old centre. casona() is a front near the kerb,
 * modelled window by window: arcaded shops with striped awnings, balconies with
 * flowerpots, cornices, and a red roof terrace with black water tanks and
 * washing. azulejos() is a house faced with blue and white tiles. behind() is a
 * plain block for the distance with a painted front. All stand on y = 0 and face
 * +z. Uses kit.js, ./parts.js and the skins of ./surfaces.js.
 */
import { THREE, G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { balustrade, cornice, opening, pilaster, railing, slabOn, urn } from './parts.js';

const TRIM = ['#c0ae98', '#f8ead2'],
  AZOTEA = ['#b04432', '#d86a50'], // the red waterproofing of most flat roofs
  ROOFS = [AZOTEA, ['#b87048', '#e0a070'], AZOTEA, ['#a89c94', '#d4c8bc'], ['#9c3c38', '#c86450']];
export const WALLS = {
  cantera: ['sillar', '#c8b498', '#f0e0c0'],
  tezontle: ['tezontle', '#9c4238', '#c86858'],
  ocre: ['plaster', '#cf9440', '#f4c878'],
  rosa: ['plaster', '#c4607a', '#f0a0a8'],
  azul: ['plaster', '#4a78a8', '#94bcd8'],
  verde: ['plaster', '#6c9478', '#b4d0a8'],
};
const CLOTH = ['#e0388a', '#1f9ac0', '#f6c81f', '#3aa05c', '#fff4e4', '#f07f2a'];

/** What people keep on a flat roof w by d whose surface is at y. */
function azotea(b, y, w, d, rand, full = true, [low, high] = AZOTEA) {
  box(b, low, 0, y - 0.01, -d / 2, w - 0.06, 0.02, d - 0.06, high);
  // the stair head, its door, and a pair of tanks on a stand
  const x = (rand() - 0.5) * w * 0.4;
  slabOn(b, TRIM[0], x, y, -d * 0.62, 0.36, 0.26, 0.3, TRIM[1]);
  box(b, low, x, y + 0.27, -d * 0.62, 0.42, 0.03, 0.36, high);
  b.add(pane(0.11, 0.19), '#5a4438', { at: [x - 0.06, y + 0.1, -d * 0.62 + 0.152] });
  const side = x > 0 ? -1 : 1;
  for (let i = 0; i < (full ? 2 : 1); i++) tank(b, side * w * 0.3 + i * 0.2, y, -d * 0.55 - i * 0.05, full);
  if (!full) return;
  // washing on a line
  const [u0, u1, z] = [side * w * 0.05, side * w * 0.24, -d * 0.3];
  for (const u of [u0, u1]) b.add(G.cyl(0.006, 0.006, 0.26, 4, { base: true }), '#5c5a5e', { at: [u, y, z] });
  box(b, '#efe6d8', (u0 + u1) / 2, y + 0.25, z, Math.abs(u1 - u0), 0.005, 0.005);
  for (let i = 0; i < 4; i++) b.add(pane(0.055, 0.075 + 0.05 * (i % 2)), CLOTH[Math.floor(rand() * 6)], { at: [u0 + ((i + 0.6) / 4.4) * (u1 - u0), y + 0.2 - 0.02 * (i % 2), z + 0.006] });
  // a dish and an aerial
  b.add(G.dome(0.055, 9, 3), '#e8e4e0', { at: [-side * w * 0.38, y + 0.14, -d * 0.25], rot: [0.9, 0.4, 0] });
  b.add(G.cyl(0.007, 0.007, 0.13, 4, { base: true }), '#5c5a5e', { at: [-side * w * 0.38, y, -d * 0.26] });
}

function tank(b, x, y, z, fine) {
  slabOn(b, TRIM[0], x, y, z, 0.16, 0.09, 0.16, TRIM[1]);
  b.add(G.lathe([[0.08, 0], [0.082, 0.13], [0.03, 0.18], [0, 0.2]], fine ? 9 : 7), '#1f2026', { at: [x, y + 0.09, z], to: '#565a64' });
}

// A shop under an arch: lit window, stall riser and striped awning.
function shop(b, x, w, h, tone, i) {
  b.add(archPane(w, h), TRIM[1], { at: [x, 0.03, 0.005] });
  b.add(archPane(w - 0.05, h - 0.03), '#4a342a', { at: [x, 0.03, 0.009] });
  b.add(pane(w * 0.42, h * 0.46), '#ffb84a', { at: [x - w * 0.19, 0.04 + h * 0.38, 0.013], to: '#ffecb0', mat: 'glow' });
  b.add(pane(w * 0.26, h * 0.6), '#7a4a30', { at: [x + w * 0.24, 0.03 + h * 0.31, 0.013], to: '#c08050' });
  b.add(pane(w * 0.18, h * 0.3), '#ffc860', { at: [x + w * 0.24, 0.03 + h * 0.42, 0.016], to: '#ffecb0', mat: 'glow' });
  // goods in the window
  for (let k = 0; k < 4; k++) b.add(pane(0.028, 0.045 + 0.03 * (k % 2)), CLOTH[(k + i) % 6], { at: [x - w * 0.33 + k * w * 0.1, 0.085 + 0.015 * (k % 2), 0.018] });
  const n = 6,
    s = (w + 0.05) / n,
    tilt = -0.72;
  for (let k = 0; k < n; k++) {
    const u = x + ((k + 0.5) / n - 0.5) * (w + 0.05),
      c = k % 2 ? '#fff4e0' : tone;
    b.add(pane(s, 0.17), c, { at: [u, h * 0.86, 0.065], rot: [tilt, 0, 0] });
    b.add(new THREE.CircleGeometry(s / 2, 3, Math.PI, Math.PI), c, { at: [u, h * 0.86 - 0.063, 0.122] });
  }
}

function balcony(b, x, y, w, rand) {
  box(b, TRIM[1], x, y - 0.012, 0.045, w, 0.022, 0.09);
  for (const e of [-1, 1]) box(b, TRIM[0], x + e * w * 0.36, y - 0.04, 0.03, 0.022, 0.04, 0.05);
  railing(b, x, y, 0.086, w, 0.085, '#2a2c34', 0.028);
  // pots of geraniums and bougainvillea
  for (let i = 0; i < 3; i++) {
    const u = x + (i / 2 - 0.5) * w * 0.72;
    b.add(pane(0.034, 0.03), '#c0603c', { at: [u, y + 0.014, 0.09], to: '#e88c5c' });
    b.add(G.ico(0.024 + rand() * 0.008, 0), '#4c8a3c', { at: [u, y + 0.044, 0.08], to: ['#e0388a', '#f0503c', '#ff9ac0'][i] });
  }
}

/** A town house. `o`: w, floors, bays, kind, pediment, turret, cloth. */
export function casona(b, o, rand) {
  const { w, floors = 3, bays = 5, kind = 'cantera', d = 1.7, cloth = CLOTH[0] } = o,
    [skin, low, high] = WALLS[kind],
    base = 0.52,
    fh = 0.45,
    h = base + floors * fh,
    dx = (w - 0.24) / bays;
  clad(b, skin, G.box(w, h, d), low, { at: [0, h / 2, -d / 2], to: high });
  // rusticated ground floor and the quoins
  for (let i = 1; i < 6; i++) b.add(pane(w, 0.006), '#8c7460', { at: [0, i * 0.085, 0.003] });
  for (const e of [-1, 1]) for (let i = 0; i < Math.floor(h / 0.095); i++) b.add(pane(i % 2 ? 0.075 : 0.105, 0.08), i % 2 ? TRIM[0] : TRIM[1], { at: [e * (w / 2 - (i % 2 ? 0.035 : 0.05)), 0.05 + i * 0.095, 0.006] });
  box(b, TRIM[1], 0, base, 0.015, w + 0.03, 0.045, 0.06);
  const door = Math.floor(bays / 2);
  for (let i = 0; i < bays; i++) {
    const x = (i - (bays - 1) / 2) * dx;
    if (i === door) {
      b.add(archPane(dx * 0.62, 0.44), TRIM[1], { at: [x, 0, 0.005] });
      b.add(archPane(dx * 0.46, 0.39), '#4a2c1e', { at: [x, 0, 0.01], to: '#a8683c' });
      b.add(pane(0.007, 0.3), '#2c1a14', { at: [x, 0.15, 0.014] });
      for (const e of [-1, 1]) for (const v of [0.08, 0.19]) b.add(pane(dx * 0.14, 0.08), '#8a5230', { at: [x + e * dx * 0.115, v, 0.013] });
      for (const e of [-1, 1]) pilaster(b, x + e * dx * 0.38, 0, 0.012, 0.035, 0.46, TRIM[0], TRIM[1]);
    } else shop(b, x, dx * 0.8, 0.44, cloth, i);
    for (let f = 0; f < floors; f++) {
      const y = base + f * fh + 0.07,
        tall = f === 0,
        lit = rand() < 0.27;
      opening(b, x, y, 0, dx * 0.4, tall ? 0.3 : 0.265, { arch: f === floors - 1 && kind !== 'tezontle', lit, rows: 3, surround: TRIM[1], frame: kind === 'azul' || kind === 'tezontle' ? '#fff4e0' : '#5a3a28', hood: f < floors - 1 ? TRIM[1] : undefined, sill: tall ? undefined : TRIM[1] });
      if (tall && f === 0 && (i % 2 === door % 2 || bays < 5)) balcony(b, x, y, dx * 0.72, rand);
      else if (tall) railing(b, x, y, 0.024, dx * 0.4, 0.075, '#2a2c34', 0.026);
      if (f === floors - 1 && kind !== 'tezontle') b.add(G.ico(0.016, 0), TRIM[1], { at: [x, y + 0.29, 0.015] });
    }
  }
  for (let f = 1; f < floors; f++) box(b, TRIM[1], 0, base + f * fh, 0.01, w + 0.015, 0.026, 0.035);
  cornice(b, 0, h + 0.04, -d / 2, w, d, TRIM, 0.055);
  const n = Math.round(w / 0.085);
  for (let i = 0; i < n; i++) b.add(pane(0.03, 0.028), TRIM[1], { at: [((i + 0.5) / n - 0.5) * w, h - 0.05, 0.02] });
  azotea(b, h + 0.05, w, d, rand);
  if (o.pediment) {
    b.add(G.extrude([[-0.42, 0], [0.42, 0], [0.36, 0.1], [0.2, 0.13], [0.12, 0.25], [-0.12, 0.25], [-0.2, 0.13], [-0.36, 0.1]], 0.1), TRIM[0], { at: [0, h + 0.03, -0.02], to: TRIM[1] });
    b.add(new THREE.CircleGeometry(0.055, 12), '#4a5670', { at: [0, h + 0.145, 0.032], to: '#8c9cbc' });
    for (const e of [-1, 1]) balustrade(b, e > 0 ? 0.42 : -w / 2, e > 0 ? w / 2 : -0.42, h + 0.04, 0.02, TRIM[1], { posts: 2 });
  } else for (let i = 0; i <= bays; i++) urn(b, (i / bays - 0.5) * (w - 0.05), h + 0.03, 0.01, 0.12, TRIM);
  if (o.turret) turret(b, o.turret * (w / 2 - 0.2), h);
}

// A corner lantern with a dome of glazed tiles.
function turret(b, x, y) {
  b.add(G.cyl(0.23, 0.24, 0.36, 8, { base: true }), TRIM[0], { at: [x, y, -0.2], rot: [0, Math.PI / 8, 0], to: TRIM[1] });
  for (const i of [-1, 0, 1]) b.sub({ at: [x, y + 0.08, -0.2], rot: [0, (i * Math.PI) / 4, 0] }, (p) => opening(p, 0, 0, 0.218, 0.1, 0.22, { arch: true, lit: i === 0, surround: TRIM[1] }));
  b.add(G.cyl(0.27, 0.25, 0.04, 8), TRIM[1], { at: [x, y + 0.38, -0.2], rot: [0, Math.PI / 8, 0] });
  clad(b, 'tile', G.lathe([[0.24, 0], [0.225, 0.08], [0.17, 0.18], [0.09, 0.25], [0.03, 0.3], [0, 0.4]], 16), '#2f7c9c', { at: [x, y + 0.4, -0.2], to: '#8fd0d8' });
}

/** A palace faced with tiles in blue, white and yellow, three bays wide. */
export function azulejos(b, w, rand) {
  const h = 1.72;
  slabOn(b, '#7fa4c8', 0, 0, -0.8, w, h, 1.6, '#c4dcec');
  // the tiled field: a chequer of three glazes
  const s = 0.0815,
    n = Math.floor((w - 0.16) / s),
    m = Math.floor((h - 0.56) / s);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2) b.add(pane(s * 0.94, s * 0.94), (i * 3 + j) % 4 === 1 ? '#f8f4e4' : '#2f64a8', { at: [(i - (n - 1) / 2) * s, 0.55 + (j + 0.5) * s, 0.003], to: (i * 3 + j) % 4 === 1 ? '#fffaf0' : '#4c88cc' });
  for (const e of [-1, 0, 1]) {
    const x = e * w * 0.31;
    if (e) shop(b, x, w * 0.25, 0.45, '#2f64a8', e + 1);
    else {
      slabOn(b, TRIM[0], 0, 0, 0.01, w * 0.27, h + 0.02, 0.05, TRIM[1]);
      b.add(archPane(w * 0.17, 0.46), '#4a2c1e', { at: [0, 0, 0.038], to: '#a8683c' });
    }
    for (const [y, tall] of [[0.62, 0.36], [1.16, 0.32]]) {
      opening(b, x, y, e ? 0.005 : 0.038, 0.17, tall, { lit: (e + tall * 100) % 3 < 1, rows: 3, surround: TRIM[1], edge: 0.04, frame: '#5a3a28', hood: TRIM[1] });
      b.sub({ at: [0, 0, e ? 0 : 0.034] }, (p) => balcony(p, x, y, 0.3, rand));
    }
  }
  for (const e of [-1, 1]) slabOn(b, TRIM[0], e * (w / 2 - 0.04), 0, 0, 0.09, h, 0.03, TRIM[1]);
  box(b, TRIM[1], 0, 0.54, 0.015, w + 0.03, 0.045, 0.06);
  cornice(b, 0, h + 0.04, -0.8, w, 1.6, TRIM, 0.06);
  for (let i = 0; i < 12; i++) {
    const x = ((i + 0.5) / 12 - 0.5) * (w - 0.06);
    slabOn(b, i % 2 ? '#2f64a8' : '#f8f4e4', x, h + 0.04, 0, 0.09, 0.09, 0.05, '#fffaf0');
    urn(b, x, h + 0.12, 0, 0.1, ['#2f64a8', '#d8e8f4']);
  }
  azotea(b, h + 0.05, w, 1.6, rand);
}

/** A block in the middle distance: painted front and sides, busy roof;
 * those marked `far` keep less on it. */
export function behind(b, { w, d = 1.3, h, kind = 0, far = false }, rand) {
  const [low, high] = [['#c8a888', '#f4dcb8'], ['#b8706a', '#e8a898'], ['#d8a860', '#fad898'], ['#a8a0a8', '#dcd4d0'], ['#c88898', '#f4c0c0'], ['#8ca898', '#ccdcc4']][kind % 6],
    floors = Math.max(2, Math.round(h / 0.34)),
    bays = Math.max(3, Math.round(w / 0.34));
  clad(b, 'fachada', G.plane(w, h), low, { at: [0, h / 2, 0], wrap: [bays / 4, floors / 4], to: high });
  for (const s of [-1, 1]) clad(b, 'fachada', G.plane(d, h), low, { at: [(s * w) / 2, h / 2, -d / 2], rot: [0, (s * Math.PI) / 2, 0], wrap: [1, floors / 4], to: high });
  // parapet and terrace
  box(b, TRIM[1], 0, h + 0.03, 0, w + 0.05, 0.06, 0.05);
  for (const s of [-1, 1]) box(b, TRIM[0], (s * w) / 2, h + 0.03, -d / 2, 0.05, 0.06, d);
  const roof = ROOFS[Math.floor(rand() * ROOFS.length)];
  const busy = !far || rand() < 0.5;
  if (!busy) box(b, roof[0], 0, h + 0.005, -d / 2, w - 0.06, 0.02, d - 0.06, roof[1]);
  if (busy) azotea(b, h + 0.015, w, d, rand, !far && rand() < 0.4, roof);
  // some keep a garden along the parapet
  if (!far && rand() < 0.3) for (let i = 0; i < 5; i++) b.add(G.ico(0.045 + rand() * 0.02, 0), '#4c8040', { at: [(i / 4 - 0.5) * w * 0.6, h + 0.09, -0.07], to: i % 2 ? '#a8c860' : '#f08cb0' });
}
