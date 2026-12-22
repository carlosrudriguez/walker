/**
 * Geneve's grand lakeside hotels: cream stone fronts with flower balconies,
 * slate mansards with dormers and chimneys, round corner towers, awnings and
 * cafe terraces. Each function draws in its own frame: the front stands on
 * z = 0 facing +z, centred on x, with the ground at y = 0. Place it with
 * Bake.sub. Uses kit.js geometry and the flat panes in ../rio/shapes.js.
 */
import { THREE, G } from '../../kit.js';
import { pane, archPane } from '../rio/shapes.js';

const STONE = '#f1cfa0',
  LIGHT = '#ffe7c6',
  TRIM = '#fff3de',
  JOINT = '#d8b67f';
const SLATE = '#545e74',
  SLATE_LIGHT = '#7b8599',
  ZINC = '#a3aebf',
  IRON = '#2c3038';
const GLASS = ['#2d3b50', '#3c4d66', '#25324a'];
const GROUND = 0.56; // height of the ground floor

function box(b, c, x, y, z, w, h, d, to) {
  b.add(G.box(w, h, d), c, { at: [x, y, z], to });
}

// Truncated pyramid on y = 0: the steep lower slope of a mansard.
export function slope(w, d, h, inset) {
  const x = w / 2,
    z = d / 2,
    u = x - inset,
    v = z - inset;
  const low = [[-x, 0, z], [x, 0, z], [x, 0, -z], [-x, 0, -z]],
    high = [[-u, h, v], [u, h, v], [u, h, -v], [-u, h, -v]];
  const pos = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pos.push(...low[i], ...low[j], ...high[j], ...low[i], ...high[j], ...high[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

function flowers(b, x, y, z, w, rand) {
  box(b, '#3f6b2f', x, y, z, w, 0.055, 0.06, '#5d9440');
  const n = Math.max(4, Math.round(w / 0.05));
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * w;
    if (i % 2) b.add(G.ico(0.036, 0), i % 4 === 1 ? '#4f8a2c' : '#6da838', { at: [u, y + 0.03 + rand() * 0.02, z - 0.004] });
    b.add(G.ico(0.03, 0), ['#e8331f', '#f2512f', '#d3281c', '#f58a2c'][Math.floor(rand() * 4)], { at: [u + 0.012, y + 0.03 + rand() * 0.045, z + 0.026] });
  }
}

function railing(b, x, y, z, w, stone) {
  const c = stone ? TRIM : IRON,
    n = Math.max(4, Math.round(w / 0.045));
  box(b, c, x, y + 0.105, z, w, stone ? 0.022 : 0.013, 0.02);
  for (let i = 0; i <= n; i++) b.add(pane(stone ? 0.022 : 0.009, 0.1), c, { at: [x + (i / n - 0.5) * w, y + 0.05, z] });
}

function sash(b, x, y, w, h, glass) {
  b.add(pane(w + 0.07, h + 0.06), TRIM, { at: [x, y, 0.006] });
  b.add(pane(w, h), glass, { at: [x, y, 0.012], to: '#7f93ab' });
  b.add(pane(0.014, h), TRIM, { at: [x, y, 0.018] });
  b.add(pane(w, 0.012), TRIM, { at: [x, y + h * 0.16, 0.018] });
  box(b, TRIM, x, y + h / 2 + 0.045, 0.015, w + 0.09, 0.022, 0.035);
}

// Windows of one storey. `dress` is what hangs below them: 'boxes' (flower
// boxes), 'balcony' (iron with flowers), 'long', 'stone' or 'plain'.
function storey(b, { w, bays, y, dy, dress, rand }) {
  const dx = w / bays;
  for (let j = 0; j < bays; j++) {
    const x = (j - (bays - 1) / 2) * dx;
    sash(b, x, y + dy * 0.52, Math.min(0.17, dx * 0.42), dy * 0.62, GLASS[Math.floor(rand() * 3)]);
    if (dress === 'plain') box(b, TRIM, x, y + dy * 0.17, 0.02, 0.25, 0.02, 0.04);
    if (dress === 'boxes') flowers(b, x, y + dy * 0.2, 0.045, Math.min(0.26, dx * 0.7), rand);
    if (dress === 'balcony') {
      const wide = Math.min(0.36, dx * 0.84);
      box(b, TRIM, x, y + 0.012, 0.06, wide + 0.03, 0.026, 0.13);
      flowers(b, x, y + 0.055, 0.085, wide * 0.86, rand);
      railing(b, x, y + 0.02, 0.122, wide);
    }
    if (dress === 'stone') railing(b, x, y + 0.02, 0.05, dx * 0.7, true);
  }
  if (dress === 'long') {
    box(b, TRIM, 0, y + 0.01, 0.06, w - 0.06, 0.028, 0.13);
    railing(b, 0, y + 0.02, 0.12, w - 0.08);
  }
}

function dormer(b, x, y, z) {
  box(b, TRIM, x, y + 0.14, z - 0.12, 0.19, 0.28, 0.26);
  b.add(G.prism(0.25, 0.1, 0.3), TRIM, { at: [x, y + 0.28, z - 0.11] });
  b.add(pane(0.11, 0.18), GLASS[0], { at: [x, y + 0.14, z + 0.012], to: '#8397ae' });
  b.add(pane(0.012, 0.18), TRIM, { at: [x, y + 0.14, z + 0.016] });
}

export function chimney(b, x, y, z, h = 0.36, pots = 3) {
  const w = 0.07 + pots * 0.05;
  box(b, STONE, x, y + h / 2, z, w, h, 0.17, LIGHT);
  box(b, TRIM, x, y + h, z, w + 0.05, 0.035, 0.21);
  for (let i = 0; i < pots; i++) b.add(G.cyl(0.02, 0.026, 0.085, 6, { base: true }), '#b9552e', { at: [x + (i - (pots - 1) / 2) * 0.06, y + h + 0.015, z], to: '#e08a55' });
}

// Striped cafe awning with its tables, `n` bays wide.
export function terrace(b, x, w) {
  const n = Math.round(w / 0.075) | 1,
    s = w / n;
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? '#fff6ea' : '#dc2f2b';
    b.add(G.box(s, 0.014, 0.36), c, { at: [x + (i - (n - 1) / 2) * s, 0.45, 0.17], rot: [0.42, 0, 0] });
    b.add(pane(s, 0.05), c, { at: [x + (i - (n - 1) / 2) * s, 0.35, 0.338] });
  }
  b.add(pane(w * 0.94, 0.34), '#30333c', { at: [x, 0.18, 0.012], to: '#6a4a36' });
  const seats = Math.max(2, Math.round(w / 0.24));
  for (let i = 0; i < seats; i++) {
    const u = x + ((i + 0.5) / seats - 0.5) * w;
    b.add(G.cyl(0.05, 0.05, 0.012, 8), '#b7834f', { at: [u, 0.13, 0.27] });
    b.add(G.cyl(0.008, 0.012, 0.13, 4, { base: true }), IRON, { at: [u, 0, 0.27] });
    for (const e of [-1, 1]) {
      box(b, IRON, u + e * 0.078, 0.075, 0.27, 0.045, 0.012, 0.05);
      box(b, IRON, u + e * 0.1, 0.1, 0.27, 0.01, 0.13, 0.05);
    }
  }
}

function groundFloor(b, { w, bays, style, rand }) {
  const dx = w / bays;
  for (let j = 0; j < bays; j++) {
    const x = (j - (bays - 1) / 2) * dx,
      open = Math.min(0.3, dx * 0.68);
    const kind = style[j % style.length];
    b.add(archPane(open + 0.07, 0.47), TRIM, { at: [x, 0, 0.006] });
    b.add(archPane(open, 0.43), '#3a3c42', { at: [x, 0, 0.012], to: '#75777c' });
    b.add(pane(0.014, 0.4), '#8b8b8a', { at: [x, 0.2, 0.017] });
    if (kind === 'r')
      b.add(new THREE.SphereGeometry(1, 12, 5, 0, Math.PI, 0, Math.PI / 2), '#b81f20', { at: [x, 0.3, 0.01], scale: [open / 2 + 0.03, 0.19, 0.17], to: '#ee4036' });
  }
  // cafes cover runs of 'c' bays
  for (let j = 0; j < bays; j++) {
    if (style[j % style.length] !== 'c' || (j && style[(j - 1) % style.length] === 'c')) continue;
    let k = j;
    while (k + 1 < bays && style[(k + 1) % style.length] === 'c') k++;
    terrace(b, ((j + k) / 2 - (bays - 1) / 2) * dx, (k - j + 1) * dx * 0.94, rand);
  }
}

/**
 * A hotel block. `h` is the height of the eaves, `dress` one entry per upper
 * storey from the bottom, `style` one letter per ground-floor bay
 * (a arch, r red awning, c cafe), `rise` the height of the mansard. `stacks`
 * chimneys stand between `ends`; a wing leaves out the end that meets a block.
 */
export function hotel(b, { w, h, d = 1.7, bays, dress, style = 'a', rise = 0.62, dormers = bays, stacks = 2, ends = [-1, 1] }, rand) {
  box(b, STONE, 0, h / 2, -d / 2, w, h, d, LIGHT);
  // rusticated base and corner stones
  for (let i = 1; i < 5; i++) b.add(pane(w, 0.008), JOINT, { at: [0, i * 0.11, 0.003] });
  for (const s of [-1, 1])
    for (let i = 0; i < Math.floor((h - GROUND) / 0.12); i++)
      b.add(pane(i % 2 ? 0.1 : 0.14, 0.1), TRIM, { at: [s * (w / 2 - (i % 2 ? 0.05 : 0.07)), GROUND + 0.07 + i * 0.12, 0.004] });
  groundFloor(b, { w: w - 0.2, bays, style, rand });
  const dy = (h - GROUND - 0.06) / dress.length;
  dress.forEach((kind, i) => storey(b, { w: w - 0.2, bays, y: GROUND + i * dy, dy, dress: kind, rand }));
  box(b, TRIM, 0, GROUND - 0.03, 0.02, w + 0.03, 0.04, 0.08);
  box(b, JOINT, 0, h - 0.06, 0.012, w + 0.01, 0.03, 0.05);
  box(b, TRIM, 0, h, -d / 2 + 0.02, w + 0.12, 0.05, d + 0.16);
  // mansard: steep slate slope, then a shallow zinc top
  const inset = rise * 0.42;
  b.add(slope(w + 0.04, d + 0.04, rise, inset), SLATE, { at: [0, h + 0.02, -d / 2], to: SLATE_LIGHT });
  box(b, ZINC, 0, h + rise + 0.03, -d / 2, w - inset * 2 + 0.08, 0.035, d - inset * 2 + 0.08);
  for (let j = 0; j < dormers; j++) dormer(b, ((j + 0.5) / dormers - 0.5) * (w - 0.3), h + 0.09, -0.04);
  for (let i = 0; i < stacks; i++) {
    const s = stacks === 1 ? ends[0] : ends[0] + (i / (stacks - 1)) * (ends[1] - ends[0]);
    chimney(b, s * (w / 2 - 0.1), h + rise * 0.55, -d * 0.28, rise * 0.75 + rand() * 0.08);
    chimney(b, s * (w / 2 - 0.24), h + rise, -d * 0.72, 0.26, 2 + (i % 2));
  }
}

// Round corner tower under a ribbed slate dome.
export function tower(b, { r, h, floors, from = -1.5, to = 1.5 }) {
  const dy = (h - GROUND - 0.05) / floors,
    n = Math.max(4, Math.round(((to - from) * r) / 0.36));
  b.add(G.cyl(r, r, h, 28, { base: true }), STONE, { to: LIGHT });
  for (let k = 0; k < n; k++) {
    const a = from + ((k + 0.5) / n) * (to - from);
    b.sub({ rot: [0, a, 0] }, (p) =>
      p.sub({ at: [0, 0, r] }, (q) => {
        q.add(archPane(0.28, 0.46), TRIM, { at: [0, 0, 0.004] });
        q.add(archPane(0.21, 0.42), '#3a3c42', { at: [0, 0, 0.012], to: '#75777c' });
        for (let i = 0; i < floors; i++) sash(q, 0, GROUND + (i + 0.52) * dy, 0.14, dy * 0.6, GLASS[(i + k) % 3]);
        // round-headed lucarne at the foot of the dome
        const out = r * 0.06 + 0.012;
        box(q, TRIM, 0, h + 0.12, out - 0.07, 0.13, 0.13, 0.14);
        q.add(G.cyl(0.066, 0.066, 0.14, 12), TRIM, { at: [0, h + 0.185, out - 0.07], rot: [Math.PI / 2, 0, 0] });
        q.add(archPane(0.075, 0.13), GLASS[0], { at: [0, h + 0.075, out + 0.004] });
      })
    );
  }
  const ring = (y, t, out, c = TRIM) => b.add(G.lathe([[r, y], [r + out, y], [r + out, y + t], [r, y + t]], 28), c);
  ring(GROUND - 0.05, 0.05, 0.05);
  ring(h - 0.03, 0.06, 0.09);
  for (const i of [0, floors - 1]) {
    const y = GROUND + i * dy;
    ring(y, 0.03, 0.12);
    b.add(G.torus(r + 0.11, 0.008, 4, 36), IRON, { at: [0, y + 0.13, 0], rot: [Math.PI / 2, 0, 0] });
    for (let k = 0; k < 40; k++) {
      const a = from + (k / 39) * (to - from);
      b.add(pane(0.01, 0.11), IRON, { at: [(r + 0.11) * Math.sin(a), y + 0.075, (r + 0.11) * Math.cos(a)], rot: [0, a, 0] });
    }
  }
  const rise = r * 1.25,
    shell = [[1.06, 0], [1.05, 0.2], [0.97, 0.45], [0.8, 0.7], [0.52, 0.9], [0.2, 1]];
  b.add(G.lathe(shell.map(([u, v]) => [u * r, h + 0.03 + v * rise]), 28), SLATE, { to: SLATE_LIGHT });
  for (let k = 0; k < 9; k++) {
    const a = from + (k / 8) * (to - from);
    b.add(G.tube(shell.map(([u, v]) => [(u * r + 0.004) * Math.sin(a), h + 0.03 + v * rise, (u * r + 0.004) * Math.cos(a)]), 0.009, 10, 4), ZINC);
  }
  b.add(G.lathe([[0.2 * r, 0], [0.24 * r, 0.03], [0.16 * r, 0.08], [0.1 * r, 0.18], [0.03, 0.2], [0.012, 0.42], [0, 0.44]], 12), ZINC, { at: [0, h + rise + 0.02, 0] });
}
