/**
 * What stands at the foot of Paris's houses: cafes and brasseries with striped
 * or plain awnings and terraces of round tables, painted shopfronts with their
 * windows dressed for the trade, and hotel canopies. A shop draws in the frame
 * of its wall: z = 0, facing +z, foot on y = 0. Uses kit.js, ./facade.js and
 * ./materials.js. The words are generic trades, never a real name.
 */
import { G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { GLASS, SKY } from './facade.js';
import { bud } from './forms.js';
import { sign, thin } from './materials.js';

// word, joinery, awning (a colour, two colours for stripes, or none), terrace
const SHOPS = {
  cafe: ['CAFÉ', '#1f4436', ['#c4332a', '#fff4e2'], true],
  brasserie: ['BRASSERIE', '#5a1a20', ['#a8242a'], true],
  bistrot: ['BISTROT', '#8a2a22', ['#8e2620', '#f8e6c8'], true],
  bakery: ['BOULANGERIE', '#8a4a2a', ['#d9a040', '#fff2d8']],
  pastry: ['PÂTISSERIE', '#e6bdb6', ['#f0c4bc', '#fff8f0']],
  books: ['LIBRAIRIE', '#24406c', ['#2c4a78']],
  flowers: ['FLEURISTE', '#5a7a48', ['#4c7a48', '#f6f4e2']],
  cheese: ['FROMAGERIE', '#e0b450', ['#e0b04c', '#fffae8']],
  chemist: ['PHARMACIE', '#20684a', null],
  chocolate: ['CHOCOLATIER', '#4a2e22', ['#5a3828']],
  antiques: ['ANTIQUITÉS', '#33363f', null],
  grocer: ['ÉPICERIE', '#2c6076', ['#2f6a80', '#f4f0e0']],
  hatter: ['CHAPELIER', '#6e5080', null],
  wine: ['VINS', '#5a2440', ['#5e2444']],
  ices: ['GLACES', '#c4e2de', ['#7cc0b8', '#ffffff'], true],
  hotel: ['HÔTEL', '#2f3454', null],
};

export function awning(b, x, y, w, tones, { deep = 0.3, drop = 0.13 } = {}) {
  const n = tones.length > 1 ? Math.max(5, Math.round(w / 0.062)) | 1 : Math.max(3, Math.round(w / 0.16)),
    s = w / n,
    long = Math.hypot(deep, drop),
    lean = Math.atan2(drop, deep);
  for (let i = 0; i < n; i++) {
    const c = tones[i % tones.length],
      u = x + ((i + 0.5) / n - 0.5) * w;
    b.add(G.box(s, 0.012, long), mix(c, '#30202a', 0.12), { at: [u, y - drop / 2, deep / 2], rot: [lean, 0, 0], to: c });
    thin(b, G.extrude([[-s / 2, 0], [-s / 2, -0.028], [0, -0.05], [s / 2, -0.028], [s / 2, 0]], 0.006), c, { at: [u, y - drop, deep] });
  }
}

function bistroSet(b, x, z, rand) {
  const tone = rand() < 0.5 ? '#c03a2c' : '#d8a45c';
  b.add(G.cyl(0.046, 0.046, 0.01, 9), '#f8f2e6', { at: [x, 0.13, z] });
  thin(b, G.cyl(0.007, 0.007, 0.13, 4, { base: true }), '#3a3f45', { at: [x, 0, z] });
  thin(b, G.cyl(0.03, 0.034, 0.01, 7, { base: true }), '#3a3f45', { at: [x, 0, z] });
  if (rand() < 0.6) thin(b, G.cyl(0.01, 0.008, 0.022, 5), rand() < 0.5 ? '#c0392c' : '#ffffff', { at: [x + 0.014, 0.146, z + 0.01] });
  for (const s of [-1, 1]) {
    const u = x + s * 0.085;
    b.add(G.box(0.046, 0.01, 0.048), tone, { at: [u, 0.078, z] });
    b.add(G.box(0.009, 0.075, 0.048), tone, { at: [u + s * 0.024, 0.118, z], to: mix(tone, '#ffffff', 0.3) });
    for (const e of [-1, 1]) thin(b, G.box(0.006, 0.078, 0.006, { base: true }), '#7a5a3a', { at: [u, 0, z + e * 0.018] });
  }
  if (rand() < 0.55) sitter(b, x + (rand() < 0.5 ? -1 : 1) * 0.085, z, rand);
}

const COATS = ['#c2483e', '#3f68bb', '#e8c057', '#f1ece0', '#3d5a55', '#d88a4a', '#7a5a8a', '#2c3a58'],
  SKIN = ['#f2c8a4', '#dca47c', '#a86c48'],
  HAIR = ['#3a2820', '#7a4c2c', '#c89a54', '#2a2426'];
function sitter(b, x, z, rand) {
  const coat = COATS[Math.floor(rand() * COATS.length)];
  b.add(G.cyl(0.022, 0.03, 0.085, 6, { base: true }), coat, { at: [x, 0.084, z], to: mix(coat, '#ffffff', 0.2) });
  b.add(G.sphere(0.023, 6, 5), SKIN[Math.floor(rand() * 3)], { at: [x, 0.194, z + 0.002] });
  thin(b, G.dome(0.026, 6, 3), HAIR[Math.floor(rand() * 4)], { at: [x, 0.197, z - 0.004] });
}

// What the trade puts in its window, `w` wide with its shelf on y.
function display(b, kind, x, y, w, rand) {
  const tones = { bakery: ['#c98a48', '#e8b870', '#a8622c'], pastry: ['#f4b8c0', '#fff0dc', '#d85c6c'], books: ['#c8402e', '#3a62a0', '#e8c868', '#3c7a5c'], flowers: ['#e2504c', '#f4c24a', '#f0a0b8', '#fff4ea'], cheese: ['#f4d070', '#ffe8a8', '#e09a3c'], chocolate: ['#6a3c28', '#a8683c', '#e8c890'], grocer: ['#e2583a', '#f2b43c', '#7ca840'], wine: ['#3c5a34', '#5a2038', '#c8a850'], hatter: ['#3a3038', '#d8c4a0', '#8a3a3c'], antiques: ['#c89a4c', '#7c94b0', '#e8dcc4'] }[kind];
  if (!tones) return;
  const n = Math.max(2, Math.round(w / 0.05));
  for (let i = 0; i < n; i++) {
    const c = tones[Math.floor(rand() * tones.length)],
      h = kind === 'books' || kind === 'wine' ? 0.04 + rand() * 0.02 : 0.026 + rand() * 0.016;
    thin(b, kind === 'books' || kind === 'wine' ? G.box(0.022, h, 0.014) : G.ico(h * 0.72, 0), c, { at: [x + ((i + 0.5) / n - 0.5) * w * 0.9, y + h / 2, 0.034], rot: [0, i, 0], to: mix(c, '#ffffff', 0.3) });
  }
}

/** A shopfront `w` wide and `h` high, of `kind` from SHOPS. */
export function shop(b, kind, x, w, h, rand) {
  const [word, tone, stripes, seats] = SHOPS[kind],
    light = mix(tone, '#ffffff', 0.18),
    n = Math.max(2, Math.round(w / 0.32)),
    door = Math.floor(rand() * n),
    dx = (w - 0.05) / n,
    foot = 0.11,
    head = h - 0.13;
  box(b, tone, x, h / 2, 0.012, w, h, 0.04, light);
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * (w - 0.05),
      g = i % 3,
      warm = seats || rand() < 0.45;
    const low = i === door ? 0.05 : foot;
    thin(b, pane(dx - 0.05, head - low), warm ? '#a8642c' : GLASS[g], { at: [u, (head + low) / 2, 0.034], to: warm ? '#ffd68a' : SKY[g] });
    if (i === door) {
      thin(b, pane(0.012, head - 0.05), light, { at: [u, head / 2 + 0.025, 0.037] });
      thin(b, bud(0.011), '#f0c464', { at: [u + 0.025, 0.2, 0.042] });
    } else {
      thin(b, pane(dx - 0.05, 0.07), mix(tone, '#10141c', 0.25), { at: [u, 0.062, 0.034], to: tone });
      display(b, kind, u, foot, dx - 0.07, rand);
    }
    thin(b, pane(dx - 0.05, 0.01), light, { at: [u, head - 0.075, 0.037] });
  }
  for (let i = 0; i <= n; i++) thin(b, G.box(0.034, h - 0.08, 0.03), tone, { at: [x + (i / n - 0.5) * (w - 0.05), h / 2 - 0.04, 0.042], to: light });
  thin(b, G.box(w + 0.02, 0.028, 0.08), tone, { at: [x, h - 0.004, 0.036], to: light });
  sign(b, word, Math.min(w * 0.86, 0.098 * 8), 0.098, [x, h - 0.069, 0.044]);
  if (stripes) awning(b, x, h - 0.13, w - 0.02, stripes, seats ? { deep: 0.34 } : { deep: 0.2, drop: 0.1 });
  if (kind === 'chemist')
    for (const r of [0, Math.PI / 2]) b.add(G.box(0.12, 0.04, 0.02), '#4fe08a', { at: [x + w / 2 - 0.09, h + 0.14, 0.09], rot: [0, 0, r], mat: 'glow' });
  if (kind === 'hotel') {
    b.add(G.box(0.36, 0.022, 0.24), '#3a3f5c', { at: [x, h - 0.15, 0.14], to: '#7c86a8' });
    for (const s of [-1, 1]) shrubTub(b, x + s * 0.22, 0.16);
  }
  if (kind === 'flowers' || kind === 'grocer')
    for (let i = 0; i < Math.round(w / 0.13); i++) {
      const u = x + (i - (Math.round(w / 0.13) - 1) / 2) * 0.13;
      b.add(G.cyl(0.04, 0.032, 0.07, 7, { base: true }), kind === 'grocer' ? '#b08048' : '#8a9aa4', { at: [u, 0, 0.13], to: '#e0c494' });
      for (let k = 0; k < 4; k++) {
        const c = kind === 'grocer' ? ['#e2583a', '#f2b43c', '#7ca840', '#c83c4c'][i % 4] : ['#e2504c', '#f4c24a', '#f0a0b8', '#fff4ea', '#a070c0'][(i + (k >> 1)) % 5];
        thin(b, bud(0.028), k === 3 && kind === 'flowers' ? '#5c9440' : c, { at: [u + 0.024 * Math.cos(k * 1.6), 0.08 + (kind === 'flowers' ? 0.022 : 0) + (k % 2) * 0.014, 0.13 + 0.024 * Math.sin(k * 1.6)], to: mix(c, '#ffffff', 0.3) });
      }
    }
  if (seats) {
    const m = Math.max(2, Math.round(w / 0.27));
    for (let i = 0; i < m; i++) bistroSet(b, x + ((i + 0.5) / m - 0.5) * w, 0.2 + (i % 2) * 0.1, rand);
  }
}

export function shrubTub(b, x, z, s = 1) {
  b.add(G.box(0.085 * s, 0.09 * s, 0.085 * s, { base: true }), '#2f5a44', { at: [x, 0, z], to: '#5c8468' });
  b.add(G.ico(0.066 * s, 1), '#386c30', { at: [x, 0.155 * s, z], to: '#84b04a' });
  thin(b, G.cyl(0.008, 0.008, 0.06 * s, 4), '#6b4a32', { at: [x, 0.1 * s, z] });
}
