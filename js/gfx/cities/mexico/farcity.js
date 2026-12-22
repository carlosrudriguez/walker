/**
 * The city that fills the valley, seen from above the rooftops: rows of small
 * houses, blocks of flats, office towers, church domes and trees, each row
 * hazier than the one before it, with the first windows lit. Painted on the
 * panels of ./volcanoes.js. Uses kit.js.
 */
import { mulberry } from '../../kit.js';
import { mix } from '../shared/shapes.js';

const [FROM, TO] = [-30, 43],
  AIR = '#f6b08c';
const WALLS = ['#d8a08a', '#e8c0a0', '#b87888', '#f0d4b8', '#a87090', '#c88874', '#8f7098', '#e0a890'],
  GLASS = ['#7c78a8', '#9088b0', '#6a6c9c', '#a898b8'];
const css = (c) => '#' + c.getHexString();

function row(p, { seed, y, haze, low, high, wide, towers }) {
  const { c, X, Y, U } = p,
    rand = mulberry(seed),
    tone = (t, k = haze) => css(mix(t, AIR, k)),
    rect = (x, v, w, h, t, k) => {
      c.fillStyle = tone(t, k);
      c.fillRect(X(x), Y(v + h), w * U, h * U);
    };
  for (let x = FROM; x < TO; ) {
    const roll = rand(),
      tall = roll < towers,
      w = wide * (tall ? 0.55 + rand() * 0.4 : 0.6 + rand() * 0.9),
      h = tall ? high * (0.6 + rand() * 0.7) : low * (0.6 + rand() * 0.8),
      wall = (tall ? GLASS : WALLS)[Math.floor(rand() * (tall ? 4 : 8))],
      lights = rand() < 0.75;
    if (X(x + w) > -9 && X(x) < p.w + 9) {
      rect(x, y - 1, w, h + 1, wall);
      rect(x + w * 0.68, y - 1, w * 0.32, h + 1, css(mix(wall, '#ffb890', 0.45)));
      if (tall) {
        const top = Math.floor(rand() * 3);
        if (top === 0) rect(x + w * 0.25, y + h, w * 0.5, 0.06, wall);
        if (top === 1) rect(x + w * 0.48, y + h, 0.014, 0.2, '#6c5c88');
        rect(x, y + h - 0.02, w, 0.02, '#fbdcc4');
      } else if (roll > 0.96) {
        // a parish church: dome, lantern and tower
        c.fillStyle = tone('#d8925c');
        c.beginPath();
        c.arc(X(x + w / 2), Y(y + h), w * 0.24 * U, Math.PI, 0);
        c.fill();
        rect(x + w * 0.46, y + h + w * 0.22, w * 0.08, 0.07, '#f4dcc0');
        rect(x + w * 0.82, y + h, w * 0.15, 0.16, '#e8c8b0');
      } else {
        // flat roofs with water tanks, and a parapet
        rect(x, y + h - 0.016, w, 0.016, '#fbdcc4');
        rect(x + w * (0.15 + rand() * 0.5), y + h, 0.045, 0.05, '#4c4260');
        if (rand() < 0.5) rect(x + w * 0.62, y + h, 0.1, 0.06, wall);
      }
      const dy = tall ? 0.065 : 0.085,
        dx = tall ? 0.062 : 0.09;
      for (let v = y + h - 0.075; v > y - 0.15; v -= dy)
        for (let u = x + 0.035; u < x + w - 0.045; u += dx) {
          const on = lights && rand() < 0.2;
          rect(u, v, dx * 0.48, dy * 0.5, on ? '#ffe894' : '#5c5484', on ? haze * 0.35 : haze + 0.12);
        }
    }
    x += w + (rand() < 0.18 ? 0.08 : 0.004);
  }
}

function trees(p, { seed, y, haze, n, size }) {
  const { c, X, Y, U } = p,
    rand = mulberry(seed);
  for (let i = 0; i < n; i++) {
    const x = FROM + rand() * (TO - FROM),
      s = size * (0.6 + rand() * 0.8),
      violet = rand() < 0.14;
    if (X(x) < -40 || X(x) > p.w + 40) continue;
    for (let k = 0; k < 13; k++) {
      c.fillStyle = css(mix((violet ? ['#7a58a8', '#a884d0', '#d0b0ec'] : ['#4c6050', '#66794e', '#98995c'])[Math.min(2, Math.floor(k / 5))], AIR, haze));
      const a = rand() * 6.3,
        r = Math.sqrt(rand()) * s * 0.7;
      c.beginPath();
      c.arc(X(x + r * Math.cos(a)), Y(y + s * 0.6 + r * 0.6 * Math.sin(a) + k * 0.004), s * 0.3 * U, 0, 7);
      c.fill();
    }
  }
}

export function farCity(p) {
  const veil = (y0, y1, alpha) => {
    const g = p.c.createLinearGradient(0, p.Y(y0), 0, p.Y(y1));
    g.addColorStop(0, `rgba(255,190,140,${alpha})`);
    g.addColorStop(1, 'rgba(255,180,140,0)');
    p.c.fillStyle = g;
    p.c.fillRect(0, p.Y(y1), p.w, (y1 - y0) * p.U);
  };
  veil(0.6, 1.7, 0.6);
  row(p, { seed: 3, y: 1.0, haze: 0.66, low: 0.12, high: 0.42, wide: 0.24, towers: 0.12 });
  trees(p, { seed: 13, y: 0.96, haze: 0.62, n: 120, size: 0.09 });
  veil(0.8, 1.5, 0.45);
  row(p, { seed: 5, y: 0.72, haze: 0.5, low: 0.17, high: 0.6, wide: 0.32, towers: 0.14 });
  trees(p, { seed: 15, y: 0.68, haze: 0.44, n: 130, size: 0.12 });
  veil(0.5, 1.2, 0.35);
  row(p, { seed: 7, y: 0.36, haze: 0.34, low: 0.24, high: 0.7, wide: 0.42, towers: 0.1 });
  trees(p, { seed: 17, y: 0.34, haze: 0.28, n: 130, size: 0.16 });
  row(p, { seed: 9, y: 0.0, haze: 0.22, low: 0.28, high: 0.5, wide: 0.5, towers: 0.05 });
  veil(0, 0.7, 0.3);
}
