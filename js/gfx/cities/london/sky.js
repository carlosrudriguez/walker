/**
 * London's sky, the `backdrop` painted on the sky wall: layered overcast that is
 * slate above and pearl towards the horizon, billows with lit crests and dark
 * bellies, a weak sun behind it on the left, rents of brighter cloud, and veils
 * of rain falling in the distance. Uses kit.js.
 */
import { mulberry } from '../../kit.js';

export function paintSky(c, { w, h, sx, sy, unit }) {
  const rand = mulberry(2026);
  const base = c.createLinearGradient(0, sy(1), 0, sy(14));
  for (const [k, tone] of [[0, '#d3dade'], [0.14, '#c0cad1'], [0.3, '#aab6c1'], [0.55, '#95a3b1'], [1, '#8292a4']]) base.addColorStop(k, tone);
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  const puff = (x, y, rx, ry, rgb, a) => {
    c.save();
    c.translate(sx(x), sy(y));
    c.scale(1, ry / rx);
    const r = rx * unit,
      g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(0.5, 'rgba(' + rgb + ',' + a * 0.62 + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = g;
    c.fillRect(-r, -r, 2 * r, 2 * r);
    c.restore();
  };
  // the weak sun
  puff(-2, 6.4, 8, 3.6, '255,248,230', 0.5);
  puff(-2, 6.2, 2.6, 1.5, '255,252,242', 0.5);
  // a bank of cloud: small overlapping puffs under a humped outline
  const bank = (x, y, l, t, lo, hi, n, a) => {
    const humps = Array.from({ length: 6 }, () => [rand() * 1.7 - 0.85, 0.45 + rand() * 0.55, 0.13 + rand() * 0.22]);
    const lift = (k) => Math.max(0.16, ...humps.map(([m, p, s]) => p * Math.exp(-(((k - m) / s) ** 2)))) * Math.sqrt(Math.max(0, 1 - k * k));
    for (let i = 0; i < n; i++) {
      const k = rand() * 2 - 1,
        top = lift(k),
        v = rand(),
        r = t * (0.14 + 0.32 * top) * (0.7 + rand() * 0.5),
        crest = v > 0.62;
      puff(x + k * l, y + top * t * (crest ? 0.7 + rand() * 0.35 : v * 1.2), r * 1.5, r * 0.8, crest ? hi : lo, a * (crest ? 0.9 : 0.75));
    }
    // a soft shaded belly, one broad stroke rather than many
    puff(x, y + t * 0.02, l * 1.05, t * 0.26, lo, 0.3);
  };
  // [height, half-length, thickness, drift, shaded side, lit side]
  const rows = [
    [17.5, 9, 4.4, 2.4, '128,141,156', '206,214,221'], [13.6, 8, 3.9, 2.2, '126,139,154', '212,219,225'],
    [10.4, 6.6, 3.0, 1.8, '128,141,156', '218,225,230'], [7.9, 5.4, 2.1, 1.3, '134,147,161', '226,232,236'],
    [6.0, 4.4, 1.45, 0.9, '142,154,167', '234,238,241'], [4.6, 3.8, 0.95, 0.6, '156,167,178', '240,243,245'],
    [3.6, 3.4, 0.6, 0.4, '172,182,190', '242,244,245'],
  ];
  rows.forEach(([y, l, t, drift, lo, hi], j) => {
    for (let x = -42 + ((j * 5.3) % 7); x < 58; x += l * (1.1 + rand() * 0.9)) bank(x, y + (rand() - 0.5) * drift, l * (0.45 + rand() * 0.75), t * (0.65 + rand() * 0.6), lo, hi, 150, 0.36);
  });
  // long bright rents between the banks
  for (let i = 0; i < 16; i++) puff(-34 + rand() * 84, 3.6 + rand() * 6, 1.8 + rand() * 3.4, 0.1 + rand() * 0.16, '250,250,246', 0.34);
  // rain falling from the darker bellies, slanting to the right
  for (let i = 0; i < 9; i++) {
    const x = -34 + i * 9.6 + rand() * 4,
      wide = 2.4 + rand() * 2.4;
    for (let k = 0; k < 80; k++) {
      const u = x + (rand() - 0.5) * wide,
        g = c.createLinearGradient(0, sy(5.4), 0, sy(1.4));
      g.addColorStop(0, 'rgba(96,110,126,0)');
      g.addColorStop(0.4, 'rgba(96,110,126,0.035)');
      g.addColorStop(1, 'rgba(120,132,146,0)');
      c.strokeStyle = g;
      c.lineWidth = unit * (0.05 + rand() * 0.16);
      c.beginPath();
      c.moveTo(sx(u - 0.4), sy(5.4));
      c.lineTo(sx(u + 0.5), sy(1.4));
      c.stroke();
    }
  }
}
