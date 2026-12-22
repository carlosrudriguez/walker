// Shared miniature architecture. Box coordinates describe centres, drums
// sit on their y coordinate, and all street furniture sits on the pavement.
import { G, PROPS, mulberry } from '../kit.js';
import { PAVE_H, WATER_H } from '../ground.js';

export const stone = '#fff0d4',
  ink = '#253547';
export function box(b, colour, x, y, z, w, h, d, to, mat) {
  b.add(G.box(w, h, d), colour, { at: [x, y, z], to, mat });
}
export function drum(b, colour, x, y, z, r, h, top = r, n = 12) {
  b.add(G.cyl(top, r, h, n), colour, { at: [x, y + h / 2, z] });
}
export function beam(b, colour, a, end, r = 0.03) {
  b.add(G.tube([a, end], r, 1, 5), colour);
}
export function arch(b, x, y, z, w, h, d, c) {
  const r = w * 0.39,
    pts = [
      [-w / 2, 0],
      [-w / 2, h],
      [w / 2, h],
      [w / 2, 0],
    ];
  pts.push([r, 0]);
  for (let i = 0; i <= 12; i++) {
    const angle = (i * Math.PI) / 12;
    pts.push([r * Math.cos(angle), h * 0.85 - r + r * Math.sin(angle)]);
  }
  pts.push([-r, 0]);
  b.add(G.extrude(pts, d), c, { at: [x, y, z], to: stone });
}
export function house(b, x, z, w, h, c, roof, night = false) {
  const y = PAVE_H,
    cols = Math.max(2, Math.round(w / 0.42)),
    floors = Math.max(2, Math.round(h / 0.58));
  const dx = w / cols,
    dy = h / floors;
  box(b, c, x, y + h / 2, z - 0.59, w, h, 1.16, stone);
  box(b, c, x, y + h / 2, z, w - 0.07, h - 0.1, 0.04);
  for (let i = 0; i < floors; i++) {
    for (let j = 0; j < cols; j++) {
      const u = x + (j - (cols - 1) / 2) * dx,
        v = y + (i + 0.5) * dy;
      const door = !i && j === Math.floor(cols / 2);
      const lit = night && (i + j * 3) % 4 !== 1;
      box(b, stone, u, v, z + 0.03, dx * 0.64, dy * 0.76, 0.06);
      box(
        b,
        lit ? '#ffd276' : ink,
        u,
        door ? v - 0.05 : v,
        z + 0.066,
        dx * 0.49,
        dy * (door ? 0.86 : 0.61),
        0.02,
        null,
        lit ? 'glow' : undefined
      );
      if (!door) box(b, stone, u, v + 0.06, z + 0.08, dx * 0.54, 0.022, 0.02);
    }
    box(b, stone, x, y + i * dy, z + 0.03, w, 0.044, 0.12);
  }
  box(b, stone, x, y + h, z - 0.55, w + 0.08, 0.1, 1.32);
  if (!roof) {
    box(b, night ? '#594d63' : '#b3afa8', x, y + h + 0.06, z - 0.55, w - 0.12, 0.05, 1.06);
    box(b, stone, x + w * 0.21, y + h + 0.14, z - 0.66, 0.32, 0.14, 0.46);
  }
  if (roof) {
    b.add(G.prism(1.35, 0.4, w + 0.08), roof, { at: [x, y + h + 0.05, z - 0.55], rot: [0, Math.PI / 2, 0] });
    box(b, c, x + w * 0.31, y + h + 0.38, z - 0.62, 0.17, 0.54, 0.18);
  }
}
export function blocks(b, colours, roof, night = false) {
  const random = mulberry(132);
  for (let i = -10; i <= 10; i++) {
    const x = 6.5 + i * 1.9;
    house(b, x, -5.6, 1.88, 1.15 + random() * 1.22, colours[(i + 12) % colours.length], roof, night);
    if (Math.abs(i) > 3) house(b, x, -1.65, 1.88, 1.55 + random() * 1.48, colours[(i + 13) % colours.length], roof, night);
  }
}
export function promenade(b, kind = 'round') {
  for (let i = -8; i <= 8; i++) {
    const x = 6.5 + 2.1 * i;
    if (i !== 0 && i !== -1) PROPS.lamp(b, x + 0.85, -0.43, { y: PAVE_H, h: 0.88 });
    if (Math.abs(i) > 2 || kind === 'palm') PROPS.tree(b, x, -0.93, { y: PAVE_H, scale: kind === 'palm' ? 0.73 : 1.05, kind });
    if (i % 2) PROPS.bench(b, x - 0.53, -0.57, { y: PAVE_H, color: '#296857' });
  }
}
export function horizon(hills, snow = false) {
  return (c, { sx, sy, h, unit }) => {
    const rand = mulberry(23);
    for (let layer = 0; layer < 2; layer++) {
      for (let x = -40; x < 55; x += hills ? 0.8 : 0.45) {
        const px = sx(x),
          peak = sy((hills ? 2.45 : 1.72) - layer * 0.81 + rand() * 0.9 + (hills ? 0.58 * Math.sin(x * 1.48) : 0));
        c.fillStyle = hills ? hills[layer] : ['#8b8ea955', '#63728366'][layer];
        if (!hills) {
          c.fillRect(px, peak, unit * 0.5, h - peak);
          c.beginPath();
          c.moveTo(px, peak);
          c.lineTo(px + unit * 0.22, peak - unit * rand() * 0.56);
          c.lineTo(px + unit * 0.5, peak);
          c.fill();
          continue;
        }
        c.beginPath();
        c.moveTo(px - unit * 5, h);
        c.lineTo(px - unit * 1.36, peak + unit * 0.87);
        if (!snow) c.quadraticCurveTo(px, peak - unit * 0.38, px + unit, peak + unit * 0.51);
        else c.lineTo(px, peak);
        c.lineTo(px + unit * 4, h);
        c.fill();
        c.fillStyle = '#ffffff19';
        c.beginPath();
        c.moveTo(px, peak);
        c.lineTo(px + unit * 0.54, peak + unit * 1.8);
        c.lineTo(px + unit * 1.5, peak + unit * 1.18);
        c.fill();
        if (snow && !layer) {
          c.fillStyle = '#f4fbff';
          c.beginPath();
          c.moveTo(px, peak);
          c.lineTo(px + unit * 0.47, peak + unit * 0.42);
          c.lineTo(px, peak + unit * 0.21);
          c.lineTo(px - unit * 0.48, peak + unit * 0.42);
          c.fill();
        }
      }
    }
  };
}

// Fade the upper part of a piece of street furniture when either walker
// passes behind it. Each prop needs its own opacity, leaving kit materials alone.
export function walkThrough(b, { game, field }, overlaps) {
  const object = b.build();
  for (const mesh of object.children) {
    mesh.material = mesh.material.clone();
    mesh.material.transparent = true;
  }
  const covers = ({ col, row }) => overlaps(field.x(col), field.z(row));
  let opacity = 1;
  return {
    object,
    update(t, dt) {
      const p = game.player;
      const occupied =
        !game.demo &&
        (covers(p) ||
          (p.hop > 0 && overlaps(field.x(p.fc), field.z(p.fr))) ||
          (game.team && covers(game.team.waiting.position)));
      const next = occupied ? 0.09 : Math.min(1, opacity + dt * 5);
      if (next === opacity) return;
      opacity = next;
      for (const mesh of object.children) {
        mesh.material.opacity = next;
        mesh.material.depthWrite = next === 1;
        mesh.castShadow = next === 1 && !mesh.material.isMeshBasicMaterial;
      }
    },
  };
}

// Timber bridge decks shared by Amsterdam and Belgrade.
export function crossing(f, { x0, x1, z0, z1 }, { bake: b, city }) {
  const canal = city.id === 'amsterdam';
  const x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    d = z1 - z0,
    w = x1 - x0;
  const rail = '#282931';
  const count = Math.round(d * 8);
  box(b, '#634634', x, PAVE_H - 0.1, z, w, 0.18, d);
  for (let i = 0; i < count; i++) {
    box(
      b,
      (canal ? ['#bd8065', '#c48a70', '#cb9376'] : ['#9e8978', '#ad9982', '#b4a18e'])[i % 3],
      x,
      PAVE_H - 0.009,
      z0 + ((i + 0.5) * d) / count,
      w - 0.06,
      0.018,
      d / count - 0.009
    );
  }
  for (const side of [-1, 1]) {
    const u = x + side * (w / 2 - 0.045);
    box(b, canal ? '#f3cdad' : '#839c7d', u, 0.109, z, 0.098, 0.095, d);
    if (!canal) continue;
    for (const h of [0.235, 0.345]) beam(b, rail, [u, h, z0], [u, h, z1], h === 0.345 ? 0.022 : 0.016);
    for (let i = 0; i <= 4; i++) {
      const v = z0 + (i * d) / 4;
      drum(b, rail, u, 0.095, v, 0.035, 0.275, 0.029, 8);
      if (i === 0 || i === 4) {
        box(b, ink, u, 0.233, v, 0.126, 0.35, 0.126);
        box(b, stone, u, 0.409, v, 0.14, 0.046, 0.14);
        drum(b, '#e9b563', u, 0.433, v, 0.053, 0.045, 0.02);
      }
    }
  }
  return true;
}

function hull(b, x, z, w, d, c) {
  const y = WATER_H;
  // Overhanging gunwale, sheer sides and a fine waterline.
  for (const [r, dy, col] of [
    [1, 0.09, c],
    [0.98, 0.168, '#f7cf89'],
    [0.92, 0.191, c],
  ]) {
    b.add(G.cyl(0.5, 0.45, dy === 0.09 ? 0.17 : 0.037, 14), col, { at: [x, y + dy, z], scale: [w * r, 1, d * r] });
  }
}
function houseboat(b, x, z, style) {
  hull(b, x, z, 2.12, 0.79, style ? '#254339' : '#76382d');
  const y = WATER_H + 0.18;
  const c = style ? '#c64a26' : '#ffe0a1';
  box(b, c, x, y + 0.169, z, 1.46, 0.33, 0.484, stone);
  for (let k = -2; k <= 2; k++) {
    const u = x + k * 0.262;
    box(b, stone, u, y + 0.165, z + 0.244, 0.208, 0.24, 0.036);
    box(b, ink, u, y + 0.166, z + 0.264, 0.159, 0.187, 0.014);
    box(b, stone, u, y + 0.166, z + 0.273, 0.017, 0.187, 0.012);
    box(b, stone, u, y + 0.193, z + 0.273, 0.16, 0.013, 0.012);
  }
  box(b, style ? '#566059' : '#4a5a61', x, y + 0.357, z, 1.58, 0.062, 0.565);
  for (let i = -3; i <= 3; i++) box(b, '#89938e', x + 0.2 * i, y + 0.39, z, 0.018, 0.012, 0.55);
  drum(b, ink, x - 0.61, y + 0.39, z, 0.062, 0.135);
  drum(b, stone, x - 0.61, y + 0.52, z, 0.077, 0.029);
  for (const offset of [-0.24, 0.31]) {
    box(b, '#a46332', x + offset, y + 0.42, z, 0.414, 0.076, 0.21);
    for (let j = -2; j <= 2; j++) {
      const u = x + offset + j * 0.076;
      b.add(G.ico(0.082, 0), '#447639', { at: [u, y + 0.49, z + 0.04 * Math.sin(j)] });
      b.add(G.ico(0.048, 0), offset > 0 ? '#ffbc17' : '#fb3468', { at: [u, y + 0.55, z + 0.068 * Math.cos(j)] });
    }
  }
  for (const s of [-1, 1]) {
    drum(b, ink, x + s * 0.839, y, z, 0.026, 0.22);
    drum(b, stone, x + s * 0.839, y + 0.22, z, 0.049, 0.041);
    b.add(G.torus(0.092, 0.025, 5, 12), '#222839', { at: [x + s * 0.659, y - 0.009, z + 0.31] });
  }
}
function barge(b, x, z, style) {
  const y = WATER_H + 0.19;
  hull(b, x, z, 2.19, 0.63, style === 2 ? '#973922' : '#293d47');
  box(b, '#665840', x, y, z, 1.77, 0.077, 0.48);
  box(b, stone, x + 0.676, y + 0.15, z, 0.394, 0.288, 0.408);
  box(b, '#475868', x + 0.676, y + 0.2, z + 0.21, 0.322, 0.092, 0.019);
  box(b, ink, x + 0.676, y + 0.31, z, 0.456, 0.05, 0.466);
  drum(b, '#ae4232', x + 0.505, y + 0.34, z, 0.05, 0.184);
  for (let k = -1; k <= 1; k++) {
    const u = x - 0.221 + k * 0.409;
    if (style === 2) b.add(G.cyl(0.169, 0.169, 0.396, 12), stone, { at: [u, y + 0.128, z], rot: [0, 0, Math.PI / 2] });
    else if (style === 1) b.add(G.pyramid(0.474, 0.212, 0.44), '#ca9958', { at: [u, y + 0.129, z] });
    else {
      box(b, k ? '#496b7f' : '#b15136', u, y + 0.143, z, 0.39, 0.264, 0.393);
      for (let n = -2; n <= 2; n++) box(b, '#634b46', u + n * 0.065, y + 0.144, z + 0.2, 0.014, 0.215, 0.017);
    }
  }
}
export function boats(ctx) {
  const { bake: b, game, field, city } = ctx;
  const canal = city.id === 'amsterdam';
  for (const row of new Set(game.features.map((f) => f.r0))) {
    const spans = game.features.filter((f) => f.r0 === row).map(ctx.box);
    const middle = field.z(row) + field.d * 0.5;
    const limit = field.near + 5;
    // Fill the gaps between bridges first, even on a nine-column field.
    const banks = [{ x1: 6.5 - limit }, ...spans, { x0: 6.5 + limit }];
    for (let i = 1; i < banks.length; i++) {
      const start = banks[i - 1].x1,
        end = banks[i].x0;
      const count = Math.max(1, Math.floor((end - start) / 2.87));
      const width = (end - start) / count;
      for (let j = 0; j < count; j++) {
        if (width < 1.24) continue;
        const x = start + (j + 0.5) * width,
          z = middle + Math.sin(3 * i + j + row) * 0.111;
        const style = (i + j + row) % 3;
        if (width < 2.34 || (canal && count > 1 && j % 2 === 1)) {
          hull(b, x, z, 1.103, 0.48, style ? '#bb5127' : '#2a5d8c');
          b.add(G.cyl(0.39, 0.39, 0.026, 12), stone, { at: [x, WATER_H + 0.214, z], scale: [1.23, 1, 0.476] });
          for (let k = -1; k <= 1; k++)
            box(b, style ? '#bc4d27' : '#284b64', x + k * 0.21, WATER_H + 0.243, z, 0.148, 0.035, 0.243);
        } else if (canal) houseboat(b, x, z, style === 2);
        else barge(b, x, z, style);
      }
    }
  }
}
export function tracks({ game, bake: b, field }) {
  const row = game.rows.findIndex((r) => r.lane?.surface === 'rail'),
    z = field.z(row);
  box(b, '#ac9c91', 6.5, 0.007, z, 60, 0.012, field.d);
  for (let i = -75; i <= 75; i++) box(b, '#796559', 6.5 + i * 0.32, 0.017, z, 0.12, 0.01, 0.69);
  for (const side of [-1, 1]) {
    box(b, '#454343', 6.5, 0.026, z + side * 0.23, 60, 0.02, 0.09);
    box(b, '#d9d5cc', 6.5, 0.038, z + side * 0.23, 60, 0.01, 0.043);
    box(b, '#fff1a9', 6.5, 0.025, z + side * (field.d / 2 - 0.05), 60, 0.01, 0.055);
  }
}

// Cast-iron lamp post with a square lantern.
export function lantern(b, x, z) {
  const iron = '#30343a';
  b.add(G.cyl(0.045, 0.06, 0.1, 8, { base: true }), iron, { at: [x, 0, z] });
  b.add(G.cyl(0.018, 0.028, 0.78, 8, { base: true }), iron, { at: [x, 0, z] });
  b.add(G.box(0.13, 0.025, 0.13), iron, { at: [x, 0.785, z] });
  b.add(G.box(0.1, 0.14, 0.1), '#ffe9b8', { at: [x, 0.865, z], mat: 'glow' });
  for (const s of [-1, 1]) for (const r of [-1, 1]) b.add(G.box(0.014, 0.15, 0.014), iron, { at: [x + s * 0.052, 0.865, z + r * 0.052] });
  b.add(G.pyramid(0.17, 0.08), iron, { at: [x, 0.94, z] });
  b.add(G.sphere(0.018, 6, 5), iron, { at: [x, 1.03, z] });
}

// A stroller about a quarter of a unit tall, for the pavements of 3D skylines.
const COATS = ['#d5322c', '#2c5aa0', '#e8862e', '#2f3c55', '#c9a13a', '#8d2f3f'];
export function person(b, x, y, z, rand, coats = COATS) {
  const coat = coats[Math.floor(rand() * coats.length)],
    s = 0.92 + rand() * 0.16;
  for (const e of [-1, 1]) b.add(G.box(0.022, 0.1, 0.028, { base: true }), '#27324a', { at: [x + e * 0.016, y, z + e * 0.012] });
  b.add(G.cyl(0.026, 0.038, 0.105 * s, 7, { base: true }), coat, { at: [x, y + 0.095, z] });
  for (const e of [-1, 1]) b.add(G.box(0.014, 0.085, 0.018), coat, { at: [x + e * 0.042, y + 0.15, z], rot: [0, 0, e * 0.18] });
  b.add(G.sphere(0.026, 7, 6), '#e9b48c', { at: [x, y + 0.226 * s, z] });
  b.add(G.sphere(0.028, 7, 4), ['#3a2a20', '#7a4c28', '#1f1d22'][Math.floor(rand() * 3)], { at: [x, y + 0.236 * s, z - 0.006] });
}
