/**
 * The evening sky over the Valley of México, painted on the wall behind the
 * skyline: gold at the horizon, rose, then violet; sunset clouds with burning
 * undersides, the first stars, a thin moon, and the plume that drifts from the
 * crater of Popocatépetl. The mountains stand in front of it, in ./volcanoes.js.
 * paintDusk() is the city's `backdrop`. Uses kit.js for repeatable randomness.
 */
import { mulberry } from '../../kit.js';
import { CRATER } from './volcanoes.js';

const puff = (c, x, y, rx, ry, tone, alpha) => {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${tone},${alpha})`);
  g.addColorStop(0.55, `rgba(${tone},${alpha * 0.62})`);
  g.addColorStop(1, `rgba(${tone},0)`);
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  c.fillStyle = g;
  c.fillRect(-rx, -rx, 2 * rx, 2 * rx);
  c.restore();
};

// A bank of cloud: violet body, rosy crowns, and fire along its foot.
function bank(c, x, y, w, h, rand) {
  const humps = Array.from({ length: 6 }, () => [rand() * 1.7 - 0.85, 0.35 + rand() * 0.65, 0.13 + rand() * 0.2]),
    lift = (k) => Math.max(0.1, ...humps.map(([m, t, s]) => t * Math.exp(-(((k - m) / s) ** 2)))) * Math.sqrt(Math.max(0, 1 - k * k));
  for (const [n, tone, from, to, size, alpha] of [[190, '142,92,158', 0, 0.9, 1, 0.2], [190, '236,136,150', 0.45, 1, 0.75, 0.2], [80, '255,206,176', 0.82, 1.06, 0.4, 0.26]])
    for (let i = 0; i < n; i++) {
      const k = rand() * 2 - 1,
        t = lift(k),
        r = h * (0.07 + 0.32 * t) * size;
      puff(c, x + k * w, y - t * h * (from + rand() * (to - from)), r * 1.45, r, tone, alpha);
    }
  for (let i = 0; i < 90; i++) {
    const k = rand() * 2 - 1;
    puff(c, x + k * w * 0.94, y + h * (0.05 + rand() * 0.07), w * (0.03 + rand() * 0.06), h * (0.03 + rand() * 0.05), rand() < 0.5 ? '255,176,96' : '255,224,150', 0.34);
  }
  for (let i = 0; i < 26; i++) puff(c, x + (rand() * 2.8 - 1.4) * w, y + (rand() - 0.6) * h * 0.4, w * (0.15 + rand() * 0.25), h * 0.03, '255,190,150', 0.22);
}

export function paintDusk(c, { w, h, sx, sy, unit: u }) {
  const g = c.createLinearGradient(0, sy(0), 0, sy(24)),
    rand = mulberry(77);
  for (const [y, tone] of [[0, '#ffd292'], [1.6, '#ffc07e'], [2.9, '#ffa676'], [4.2, '#fb8b80'], [5.6, '#ec7690'], [7.2, '#cb689f'], [9.6, '#9057a6'], [13, '#574596'], [18, '#34327a'], [24, '#22235c']]) g.addColorStop(y / 24, tone);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // the glow where the last sun strikes the haze
  for (const [x, y, r, a] of [[31, 1.6, 15, 0.5], [31, 1.4, 6, 0.5]]) puff(c, sx(x), sy(y), r * u, r * 0.42 * u, '255,226,140', a);
  // faint streaks high up
  for (let i = 0; i < 130; i++) puff(c, sx(-44 + rand() * 102), sy(3.4 + rand() * 9), u * (1.5 + rand() * 5), u * (0.03 + rand() * 0.07), rand() < 0.5 ? '255,196,176' : '255,160,150', 0.16);
  for (let i = 0; i < 420; i++) {
    const y = 5.4 + rand() * 18,
      a = Math.min(1, (y - 5) / 7) * (0.3 + rand() * 0.6);
    c.fillStyle = `rgba(255,246,228,${a})`;
    c.beginPath();
    c.arc(rand() * w, sy(y), 0.8 + rand() * 1.5, 0, 7);
    c.fill();
  }
  // a thin moon, open towards the east, with its dark side just showing
  const [mx, my, r] = [sx(19.6), sy(5.15), 0.29 * u];
  puff(c, mx, my, r * 3.4, r * 3.4, '255,236,206', 0.3);
  c.fillStyle = 'rgba(255,214,206,.22)';
  c.beginPath();
  c.arc(mx, my, r, 0, 7);
  c.fill();
  c.fillStyle = '#fff6e2';
  c.beginPath();
  c.arc(mx, my, r, -1.25, 1.95);
  c.bezierCurveTo(mx + r * 0.42, my + r * 0.62, mx + r * 0.72, my - r * 0.42, mx + r * 0.315, my - r * 0.95);
  c.fill();
  for (const [x, y, l, t] of [[-8.6, 4.5, 2.7, 0.62], [1.9, 5.5, 2.1, 0.5], [28.6, 4.55, 3.0, 0.7], [-19, 5.1, 3.4, 0.8], [38, 5.4, 3.2, 0.8], [-13.5, 3.35, 2.0, 0.26], [23.6, 3.5, 1.7, 0.24], [35, 3.2, 2.2, 0.3], [10, 8.2, 3.4, 0.9], [-5, 8.6, 3.2, 0.8], [23, 8.8, 3.6, 0.9], [2.4, 11.6, 3.6, 0.9], [16, 12.4, 3.4, 0.9], [-16, 11, 4, 1], [33, 11.4, 4, 1]]) bank(c, sx(x), sy(y), l * u, t * u, rand);
  // the plume leans with the wind and thins into the evening
  const [px, py] = CRATER;
  for (let i = 0; i < 230; i++) {
    const t = Math.pow(rand(), 0.8),
      wide = 0.05 + t * 0.5,
      x = px + 0.03 + t * 1.0 + t * t * 5.2 + (rand() - 0.5) * wide * 2.2,
      y = py + 0.03 + t * 1.75 - t * t * 0.55 + (rand() - 0.5) * wide,
      lit = rand();
    puff(c, sx(x), sy(y), u * (0.07 + t * 0.52) * (0.6 + rand() * 0.6), u * (0.06 + t * 0.32) * (0.6 + rand() * 0.6), lit < 0.4 ? '206,150,176' : lit < 0.75 ? '255,206,186' : '255,236,214', 0.34 * (1 - t * 0.8));
  }
}
