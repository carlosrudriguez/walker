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

// Open rails keep the walker visible. The widths and depths vary with the viewport.
export function crossing(f, { x0, x1, z0, z1 }, { bake: b, city }) {
  const canal = city.id === 'amsterdam',
    x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    d = z1 - z0;
  const colour = canal ? ink : '#548778',
    top = canal ? 0.32 : 0.44;
  box(b, canal ? '#b47663' : '#c7b8a1', x, PAVE_H - 0.09, z, x1 - x0, 0.18, d);
  for (let i = 0; i < 12; i++) box(b, '#896859', x, PAVE_H + 0.002, z0 + (i * d) / 12, x1 - x0, 0.005, 0.014);
  for (const u of [x0 + 0.04, x1 - 0.04]) {
    box(b, colour, u, top, z, 0.048, 0.05, d);
    box(b, stone, u, 0.1, z, 0.09, 0.1, d);
    for (let i = 0; i <= 8; i++) {
      const v = z0 + (d * i) / 8;
      box(b, colour, u, (top + 0.12) / 2, v, 0.04, top - 0.1, 0.04);
      if (!canal && i < 8) beam(b, colour, [u, i % 2 ? top : 0.14, v], [u, i % 2 ? 0.14 : top, v + d / 8], 0.025);
      if (i % 8 === 0) drum(b, '#ffd682', u, top, v, 0.048, 0.06);
    }
  }
  return true;
}
export function boats(ctx) {
  const { bake: b, game, field, city } = ctx;
  const canal = city.id === 'amsterdam';
  for (const row of new Set(game.features.map((f) => f.r0))) {
    const spans = game.features.filter((f) => f.r0 === row).map(ctx.box);
    const middle = field.z(row) + field.d * 0.5;
    for (let i = -7; i <= 7; i++) {
      const x = 6.5 + i * 3.3 + Math.sin(row * 2 + i) * 0.53;
      const z = middle + 0.29 * Math.cos(i * 2 + row);
      const variant = Math.abs(i + row) % 3;
      if (spans.some((s) => x + 1 > s.x0 && x - 1 < s.x1)) continue;
      if (variant === 1) {
        b.add(G.rbox(1.16, 0.19, 0.42, 0.085), stone, { at: [x, WATER_H + 0.12, z] });
        box(b, canal ? '#a54029' : '#2b667d', x, WATER_H + 0.22, z, 0.86, 0.05, 0.33);
        box(b, stone, x + 0.17, WATER_H + 0.29, z, 0.09, 0.13, 0.35);
        continue;
      }
      const hull = canal ? '#183c41' : '#813524';
      const y = WATER_H + 0.09;
      b.add(G.rbox(1.73, 0.2, 0.55, 0.09), hull, { at: [x, y, z] });
      box(b, stone, x, y + 0.13, z, 1.55, 0.07, 0.5);
      if (canal) {
        box(b, variant ? '#c46441' : '#e4c08a', x, y + 0.26, z, 1.24, 0.23, 0.42);
        for (let k = -2; k <= 2; k++) box(b, ink, x + k * 0.23, y + 0.27, z + 0.215, 0.16, 0.14, 0.02);
        box(b, variant ? '#5c696b' : '#6d5844', x, y + 0.4, z, 1.36, 0.05, 0.53);
        for (let k = -2; k < 2; k++) b.add(G.ico(0.08, 0), k % 2 ? '#f47973' : '#79a742', { at: [x + 0.18 * k, y + 0.49, z] });
      } else {
        box(b, stone, x + 0.53, y + 0.25, z, 0.26, 0.22, 0.39);
        box(b, ink, x + 0.53, y + 0.29, z + 0.2, 0.21, 0.09, 0.02);
        for (let k = -2; k <= 0; k++) box(b, k % 2 ? '#426985' : '#c97236', x + k * 0.29, y + 0.24, z, 0.27, 0.19, 0.39);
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
