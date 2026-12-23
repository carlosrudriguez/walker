/**
 * Geneve's grand lakeside hotels: cream stone fronts with flower balconies,
 * slate mansards with dormers and chimneys, round corner towers, awnings and
 * cafe terraces. Each function draws in its own frame: the front stands on
 * z = 0 facing +z, centred on x, with the ground at y = 0. Place it with
 * Bake.sub. The dressed stone painted here joins the table of
 * ../shared/skins.js; also uses kit.js and the shapes, roofs and surfaces of
 * ../shared/.
 */
import { THREE, G, mulberry } from '../../kit.js';
import { mix, pane, archPane } from '../shared/shapes.js';
import { slope } from '../shared/roofs.js';
import { SKINS, clad } from '../shared/skins.js';
import { blotches, grey } from '../shared/surfaces.js';

const STONE = '#efd2aa',
  LIGHT = '#ffead0',
  TRIM = '#fff3de',
  JOINT = '#d8b67f';
const SLATE = '#545e74',
  SLATE_LIGHT = '#7b8599',
  ZINC = '#a3aebf',
  IRON = '#2c3038';
const GLASS = ['#2d3b50', '#3c4d66', '#25324a'];
const SKY = ['#8fa6bf', '#a9b9c8', '#7489a3'];
const GROUND = 0.56; // height of the ground floor

// Large blocks of dressed stone, each a shade of its own, with rain marks.
function dressed(c, w, h) {
  const rand = mulberry(58),
    rows = 22,
    dy = h / rows;
  c.fillStyle = '#b5a48e';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++) {
    const n = 7 + (i % 3 === 1 ? 1 : 0),
      l = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + (i % 2) * 0.5) * l,
        v = 0.86 + rand() * 0.14,
        tone = rand();
      for (const u of [x, x - w]) {
        c.fillStyle = tone < 0.1 ? '#f1e2cb' : tone > 0.86 ? '#e2e1dd' : grey(v);
        c.fillRect(u + 1.6, i * dy + 1.6, l - 3.2, dy - 3.2);
        c.fillStyle = 'rgba(255,255,255,0.55)';
        c.fillRect(u + 2, i * dy + 1.8, l - 4, 3);
        c.fillStyle = 'rgba(104,84,66,0.2)';
        c.fillRect(u + 2, (i + 1) * dy - 5.4, l - 4, 3.6);
      }
    }
  }
  blotches(c, w, h, rand, 34, 'rgba(134,114,96,0.14)', 40, 150);
  for (let i = 0; i < 110; i++) {
    const y = rand() * h,
      l = 30 + rand() * 130,
      g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, 'rgba(98,76,58,0.16)');
    g.addColorStop(1, 'rgba(98,76,58,0)');
    c.fillStyle = g;
    c.fillRect(rand() * w, y, 2 + rand() * 8, l);
  }
}
Object.assign(SKINS, { geneveStone: [dressed, 1024, 2.3, 1.13, true] });
const stone = (b, x, y, z, w, h, d) => clad(b, 'geneveStone', G.box(w, h, d), STONE, { at: [x, y, z], to: LIGHT });

function box(b, c, x, y, z, w, h, d, to) {
  b.add(G.box(w, h, d), c, { at: [x, y, z], to });
}

const TUFT = G.ico(0.036, 0),
  BLOOM = G.ico(0.03, 0); // one of each for hundreds of flowers
function flowers(b, x, y, z, w, rand) {
  box(b, '#3f6b2f', x, y, z, w, 0.055, 0.06, '#5d9440');
  const n = Math.max(4, Math.round(w / 0.05));
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * w;
    if (i % 2) b.add(TUFT, i % 4 === 1 ? '#4f8a2c' : '#6da838', { at: [u, y + 0.03 + rand() * 0.02, z - 0.004] });
    b.add(BLOOM, ['#e8331f', '#f2512f', '#d3281c', '#f58a2c'][Math.floor(rand() * 4)], { at: [u + 0.012, y + 0.03 + rand() * 0.045, z + 0.026] });
  }
}

function railing(b, x, y, z, w, stone) {
  const c = stone ? TRIM : IRON,
    n = Math.max(4, Math.round(w / 0.045));
  box(b, c, x, y + 0.105, z, w, stone ? 0.022 : 0.013, 0.02);
  for (let i = 0; i <= n; i++) b.add(pane(stone ? 0.022 : 0.009, 0.1), c, { at: [x + (i / n - 0.5) * w, y + 0.05, z] });
}

// `hood` is what crowns it: 0 a plain ledge, 1 a keystone, 2 a pediment.
function sash(b, x, y, w, h, rand, hood = 0) {
  const i = Math.floor(rand() * 3),
    mood = rand(),
    top = y + h / 2 + 0.045;
  b.add(pane(w + 0.1, h + 0.075), JOINT, { at: [x, y, 0.004] });
  b.add(pane(w + 0.07, h + 0.06), TRIM, { at: [x, y, 0.007] });
  b.add(pane(w, h), GLASS[i], { at: [x, y, 0.012], to: SKY[i] });
  // curtains, a blind half down, or a lamp in the room
  if (mood < 0.42) for (const s of [-1, 1]) b.add(pane(w * 0.24, h * 0.96), '#cfc4b4', { at: [x + s * w * 0.36, y, 0.014], to: '#fbf3e4' });
  else if (mood < 0.58) b.add(pane(w, h * 0.4), '#e2d3b8', { at: [x, y + h * 0.3, 0.014], to: '#fff6e2' });
  else if (mood > 0.9) b.add(pane(w * 0.94, h * 0.96), '#e0a458', { at: [x, y, 0.014], to: '#ffe2a4' });
  b.add(pane(w, 0.022), '#1f2a3a', { at: [x, y + h / 2 - 0.011, 0.016] }); // shade under the lintel
  b.add(pane(0.014, h), TRIM, { at: [x, y, 0.018] });
  b.add(pane(w, 0.012), TRIM, { at: [x, y + h * 0.16, 0.018] });
  box(b, TRIM, x, top, 0.018, w + 0.1, 0.022, 0.042);
  b.add(pane(w + 0.1, 0.014), JOINT, { at: [x, top - 0.018, 0.011] });
  if (hood === 1) b.add(G.extrude([[-0.018, 0], [0.018, 0], [0.028, 0.06], [-0.028, 0.06]], 0.03), LIGHT, { at: [x, top - 0.03, 0.026] });
  if (hood === 2) b.add(G.extrude([[-w / 2 - 0.06, 0], [w / 2 + 0.06, 0], [0, 0.062]], 0.035), TRIM, { at: [x, top + 0.011, 0.02] });
}

// Windows of one storey. `dress` is what hangs below them: 'boxes' (flower
// boxes), 'balcony' (iron with flowers), 'long', 'stone' or 'plain'.
function storey(b, { w, bays, y, dy, dress, hood, rand }) {
  const dx = w / bays;
  for (let j = 0; j < bays; j++) {
    const x = (j - (bays - 1) / 2) * dx;
    sash(b, x, y + dy * 0.52, Math.min(0.17, dx * 0.42), dy * 0.62, rand, hood);
    if (dress === 'plain') box(b, TRIM, x, y + dy * 0.17, 0.02, 0.25, 0.02, 0.04);
    if (dress === 'boxes') flowers(b, x, y + dy * 0.2, 0.045, Math.min(0.26, dx * 0.7), rand);
    if (dress === 'balcony') {
      const wide = Math.min(0.36, dx * 0.84);
      box(b, TRIM, x, y + 0.012, 0.06, wide + 0.03, 0.026, 0.13);
      b.add(pane(wide + 0.02, 0.05), '#b8925f', { at: [x, y - 0.026, 0.005], to: '#8f6d44' }); // its shadow on the wall
      for (const s of [-1, 1]) box(b, LIGHT, x + s * wide * 0.36, y - 0.028, 0.03, 0.024, 0.055, 0.06, TRIM);
      flowers(b, x, y + 0.055, 0.085, wide * 0.86, rand);
      railing(b, x, y + 0.02, 0.122, wide);
    }
    if (dress === 'stone') railing(b, x, y + 0.02, 0.05, dx * 0.7, true);
  }
  if (dress === 'long') {
    box(b, TRIM, 0, y + 0.01, 0.06, w - 0.06, 0.028, 0.13);
    b.add(pane(w - 0.08, 0.05), '#b8925f', { at: [0, y - 0.028, 0.005], to: '#8f6d44' });
    for (let j = 0; j <= bays; j++) box(b, LIGHT, (j / bays - 0.5) * (w - 0.16), y - 0.03, 0.03, 0.026, 0.055, 0.06, TRIM);
    railing(b, 0, y + 0.02, 0.12, w - 0.08);
  }
}

function dormer(b, x, y, z) {
  box(b, TRIM, x, y + 0.14, z - 0.12, 0.19, 0.28, 0.26);
  b.add(G.prism(0.25, 0.1, 0.3), TRIM, { at: [x, y + 0.28, z - 0.11] });
  clad(b, 'slate', G.prism(0.285, 0.115, 0.27), SLATE, { at: [x, y + 0.286, z - 0.14], to: SLATE_LIGHT });
  b.add(pane(0.24, 0.012), JOINT, { at: [x, y + 0.272, z + 0.012] });
  b.add(pane(0.13, 0.2), JOINT, { at: [x, y + 0.14, z + 0.011] });
  b.add(pane(0.11, 0.18), GLASS[0], { at: [x, y + 0.14, z + 0.013], to: '#8397ae' });
  b.add(pane(0.012, 0.18), TRIM, { at: [x, y + 0.14, z + 0.016] });
  b.add(pane(0.11, 0.01), TRIM, { at: [x, y + 0.17, z + 0.016] });
}

function chimney(b, x, y, z, h = 0.36, pots = 3) {
  const w = 0.07 + pots * 0.05;
  stone(b, x, y + h / 2, z, w, h, 0.17);
  box(b, JOINT, x, y + h - 0.07, z, w + 0.02, 0.018, 0.19);
  box(b, TRIM, x, y + h, z, w + 0.05, 0.035, 0.21);
  for (let i = 0; i < pots; i++) b.add(G.cyl(0.02, 0.026, 0.085, 6, { base: true }), '#b9552e', { at: [x + (i - (pots - 1) / 2) * 0.06, y + h + 0.015, z], to: '#e08a55' });
}

// Striped cafe awning with its tables, `w` wide.
function terrace(b, x, w) {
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

function groundFloor(b, { w, bays, style }, rand) {
  const dx = w / bays;
  for (let j = 0; j < bays; j++) {
    const x = (j - (bays - 1) / 2) * dx,
      open = Math.min(0.3, dx * 0.68);
    const kind = style[j % style.length];
    b.add(archPane(open + 0.07, 0.47), TRIM, { at: [x, 0, 0.006] });
    b.add(archPane(open, 0.43), '#3a3c42', { at: [x, 0, 0.012], to: '#75777c' });
    if (rand() < 0.45) b.add(archPane(open * 0.9, 0.4), '#8c5f36', { at: [x, 0.01, 0.014], to: '#f0c078' }); // lamps on inside
    b.add(pane(0.014, 0.4), '#8b8b8a', { at: [x, 0.2, 0.017] });
    b.add(pane(open, 0.014), '#8b8b8a', { at: [x, 0.43 - open / 2, 0.017] });
    b.add(G.extrude([[-0.02, 0], [0.02, 0], [0.032, 0.07], [-0.032, 0.07]], 0.03), LIGHT, { at: [x, 0.435, 0.018] });
    if (kind === 'r')
      b.add(new THREE.SphereGeometry(1, 12, 5, 0, Math.PI, 0, Math.PI / 2), '#b81f20', { at: [x, 0.3, 0.01], scale: [open / 2 + 0.03, 0.19, 0.17], to: '#ee4036' });
  }
  // cafes cover runs of 'c' bays
  for (let j = 0; j < bays; j++) {
    if (style[j % style.length] !== 'c' || (j && style[(j - 1) % style.length] === 'c')) continue;
    let k = j;
    while (k + 1 < bays && style[(k + 1) % style.length] === 'c') k++;
    terrace(b, ((j + k) / 2 - (bays - 1) / 2) * dx, (k - j + 1) * dx * 0.94);
  }
}

/**
 * A hotel block. `h` is the height of the eaves, `dress` one entry per upper
 * storey from the bottom, `style` one letter per ground-floor bay
 * (a arch, r red awning, c cafe), `rise` the height of the mansard. `stacks`
 * chimneys stand between `ends`; a wing leaves out the end that meets a block.
 */
export function hotel(b, { w, h, d = 1.7, bays, dress, style = 'a', rise = 0.62, dormers = bays, stacks = 2, ends = [-1, 1] }, rand) {
  stone(b, 0, h / 2, -d / 2, w, h, d);
  // the wall darkens below the cornice; the strip repeats the wall's pattern
  const shade = pane(w, 0.3).translate(0, h / 2 - 0.15, d / 2 + 0.002);
  clad(b, 'geneveStone', shade, mix(STONE, LIGHT, 1 - 0.3 / h), { at: [0, h / 2, -d / 2], to: '#c39a66' });
  // rusticated base and corner stones
  for (let i = 1; i < 5; i++) {
    b.add(pane(w, 0.014), '#a8834f', { at: [0, i * 0.11, 0.003] });
    b.add(pane(w, 0.007), TRIM, { at: [0, i * 0.11 - 0.011, 0.003] });
  }
  for (const s of [-1, 1])
    for (let i = 0; i < Math.floor((h - GROUND) / 0.12); i++) {
      const l = i % 2 ? 0.1 : 0.14;
      box(b, LIGHT, s * (w / 2 - l / 2 + 0.006), GROUND + 0.07 + i * 0.12, 0.004, l, 0.1, 0.024, TRIM);
    }
  groundFloor(b, { w: w - 0.2, bays, style }, rand);
  const dy = (h - GROUND - 0.06) / dress.length;
  dress.forEach((kind, i) => {
    const y = GROUND + i * dy;
    if (i && kind !== 'long') {
      box(b, TRIM, 0, y - 0.012, 0.008, w - 0.29, 0.022, 0.03);
      b.add(pane(w - 0.29, 0.012), JOINT, { at: [0, y - 0.03, 0.004] });
    }
    storey(b, { w: w - 0.2, bays, y, dy, dress: kind, hood: i === 0 ? 2 : i === 1 ? 1 : 0, rand });
  });
  box(b, TRIM, 0, GROUND - 0.03, 0.02, w + 0.03, 0.04, 0.08);
  b.add(pane(w, 0.02), '#a8834f', { at: [0, GROUND - 0.06, 0.004] });
  // cornice on its row of brackets
  box(b, JOINT, 0, h - 0.075, 0.012, w + 0.01, 0.02, 0.05);
  for (let i = 0, n = Math.round(w / 0.085); i < n; i++) box(b, TRIM, ((i + 0.5) / n - 0.5) * w, h - 0.045, 0.035, 0.034, 0.04, 0.06);
  box(b, TRIM, 0, h, -d / 2 + 0.02, w + 0.12, 0.05, d + 0.16);
  // mansard: steep slate slope between lead hips, then a shallow zinc top
  const inset = rise * 0.42;
  clad(b, 'slate', slope(w + 0.04, d + 0.04, rise, inset), SLATE, { at: [0, h + 0.02, -d / 2], to: SLATE_LIGHT });
  for (const s of [-1, 1]) b.add(G.tube([[s * (w / 2 + 0.02), h + 0.03, 0.02], [s * (w / 2 + 0.02 - inset), h + rise + 0.02, 0.02 - inset]], 0.017, 1, 5), ZINC);
  clad(b, 'copper', G.box(w - inset * 2 + 0.08, 0.035, d - inset * 2 + 0.08), ZINC, { at: [0, h + rise + 0.03, -d / 2] });
  b.add(G.tube([[inset - w / 2, h + rise + 0.03, 0.05 - inset], [w / 2 - inset, h + rise + 0.03, 0.05 - inset]], 0.026, 1, 6), ZINC, { to: '#d3dbe6' });
  for (let j = 0; j < dormers; j++) dormer(b, ((j + 0.5) / dormers - 0.5) * (w - 0.3), h + 0.09, -0.04);
  for (let i = 0; i < stacks; i++) {
    const s = stacks === 1 ? ends[0] : ends[0] + (i / (stacks - 1)) * (ends[1] - ends[0]);
    chimney(b, s * (w / 2 - 0.1), h + rise * 0.55, -d * 0.28, rise * 0.75 + rand() * 0.08);
    chimney(b, s * (w / 2 - 0.24), h + rise, -d * 0.72, 0.26, 2 + (i % 2));
  }
}

// Round corner tower under a ribbed slate dome.
export function tower(b, { r, h, floors, from = -1.5, to = 1.5 }, rand) {
  const dy = (h - GROUND - 0.05) / floors,
    n = Math.max(4, Math.round(((to - from) * r) / 0.36));
  clad(b, 'geneveStone', G.cyl(r, r, h, 28, { base: true, open: true }), STONE, { to: LIGHT, wrap: [2, h / 2.3] });
  for (let i = 1; i < 5; i++) b.add(G.cyl(r + 0.003, r + 0.003, 0.014, 28, { open: true }), '#a8834f', { at: [0, i * 0.11, 0] });
  for (let k = 0; k < n; k++) {
    const a = from + ((k + 0.5) / n) * (to - from);
    b.sub({ rot: [0, a, 0] }, (p) =>
      p.sub({ at: [0, 0, r] }, (q) => {
        q.add(archPane(0.28, 0.46), TRIM, { at: [0, 0, 0.004] });
        q.add(archPane(0.21, 0.42), '#3a3c42', { at: [0, 0, 0.012], to: '#75777c' });
        for (let i = 0; i < floors; i++) sash(q, 0, GROUND + (i + 0.52) * dy, 0.14, dy * 0.6, rand, i ? 0 : 1);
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
  ring(h - 0.075, 0.02, 0.03, JOINT);
  ring(h - 0.03, 0.06, 0.09);
  for (let k = 0; k < 26; k++) {
    const a = from + (k / 25) * (to - from);
    b.add(G.box(0.03, 0.04, 0.05), TRIM, { at: [(r + 0.03) * Math.sin(a), h - 0.045, (r + 0.03) * Math.cos(a)], rot: [0, a, 0] });
  }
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
  clad(b, 'slate', G.lathe(shell.map(([u, v]) => [u * r, h + 0.03 + v * rise]), 28), SLATE, { to: SLATE_LIGHT, wrap: [4, rise * 1.35] });
  for (let k = 0; k < 9; k++) {
    const a = from + (k / 8) * (to - from);
    b.add(G.tube(shell.map(([u, v]) => [(u * r + 0.004) * Math.sin(a), h + 0.03 + v * rise, (u * r + 0.004) * Math.cos(a)]), 0.009, 10, 4), ZINC);
  }
  b.add(G.lathe([[0.2 * r, 0], [0.24 * r, 0.03], [0.16 * r, 0.08], [0.1 * r, 0.18], [0.03, 0.2], [0.012, 0.42], [0, 0.44]], 12), ZINC, { at: [0, h + rise + 0.02, 0] });
}
