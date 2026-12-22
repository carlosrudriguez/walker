/**
 * Belgrade's evening sky: a peach sunset left of the Genex Tower with rays and
 * thin streaks of cirrus, and flat clouds lit from below. paintDanube() is the
 * city's `backdrop` on the sky wall; the far bank stands in front of it as its
 * own sharper panels (./shore.js) above the water (./river.js). Uses kit.js.
 */
import { mulberry } from '../../kit.js';
import { COAST } from './shore.js';

export const SUN = 21.6; // where the sun sets

// Long evening clouds: a mauve belly, peach shoulders and torn, wispy ends.
function drift(c, x, y, w, h, rand) {
  const puff = (px, py, r, tone, alpha, flat = 1.7) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(' + tone + ',' + alpha + ')');
    g.addColorStop(0.55, 'rgba(' + tone + ',' + alpha * 0.72 + ')');
    g.addColorStop(1, 'rgba(' + tone + ',0)');
    c.save();
    c.translate(px, py);
    c.scale(flat, 1);
    c.fillStyle = g;
    c.fillRect(-r, -r, 2 * r, 2 * r);
    c.restore();
  };
  const humps = Array.from({ length: 5 }, () => [rand() * 1.5 - 0.75, 0.45 + rand() * 0.55, 0.16 + rand() * 0.2]);
  const lift = (k) => Math.max(0.12, ...humps.map(([m, t, s]) => t * Math.exp(-(((k - m) / s) ** 2)))) * Math.sqrt(Math.max(0, 1 - k * k));
  for (let i = 0; i < 26; i++) {
    const k = rand() * 2.6 - 1.3;
    puff(x + k * w, y + (rand() - 0.6) * h * 0.4, h * (0.1 + rand() * 0.16), '226,160,176', 0.3, 5 + rand() * 6);
  }
  for (let i = 0; i < 190; i++) {
    const k = rand() * 2 - 1,
      t = lift(k),
      v = rand();
    puff(x + k * w, y - t * h * v, h * (0.1 + 0.17 * t), v < 0.4 ? '206,142,170' : '226,158,172', 0.3);
  }
  for (let i = 0; i < 170; i++) {
    const k = rand() * 2 - 1,
      t = lift(k),
      v = 0.5 + rand() * 0.55;
    puff(x + k * w + h * 0.1, y - t * h * v, h * (0.05 + 0.12 * t), v > 0.86 ? '255,232,206' : '255,206,178', 0.34);
  }
}

export function paintDanube(c, o) {
  const { w, h, sx, sy, unit } = o,
    rand = mulberry(91);
  const sky = c.createLinearGradient(0, sy(COAST + 1.2), 0, sy(COAST + 9));
  sky.addColorStop(0, '#ffdaa6');
  sky.addColorStop(0.12, '#ffd0ac');
  sky.addColorStop(0.3, '#fbc2b0');
  sky.addColorStop(0.55, '#f2b0ae');
  sky.addColorStop(1, '#d79aac');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const glow = c.createRadialGradient(sx(SUN), sy(COAST + 1.7), 0, sx(SUN), sy(COAST + 1.7), unit * 8);
  glow.addColorStop(0, 'rgba(255,240,150,0.95)');
  glow.addColorStop(0.25, 'rgba(255,226,140,0.6)');
  glow.addColorStop(1, 'rgba(255,214,140,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, w, sy(COAST));
  // rays, then streaks of cirrus high above
  for (let i = 0; i < 9; i++) {
    const a = -2.7 + i * 0.27 + rand() * 0.08,
      r = unit * (7 + rand() * 5),
      ray = c.createRadialGradient(sx(SUN), sy(COAST + 1.6), unit, sx(SUN), sy(COAST + 1.6), r);
    ray.addColorStop(0, 'rgba(255,244,190,0.09)');
    ray.addColorStop(1, 'rgba(255,236,190,0)');
    c.fillStyle = ray;
    c.beginPath();
    c.moveTo(sx(SUN), sy(COAST + 1.6));
    c.lineTo(sx(SUN) + Math.cos(a) * r, sy(COAST + 1.6) + Math.sin(a) * r);
    c.lineTo(sx(SUN) + Math.cos(a + 0.09) * r, sy(COAST + 1.6) + Math.sin(a + 0.09) * r);
    c.fill();
  }
  for (let i = 0; i < 240; i++) {
    const x = sx(-32 + rand() * 78),
      y = sy(COAST + 2.7 + rand() * 6),
      l = unit * (0.6 + rand() * 2.6);
    const g = c.createLinearGradient(x, 0, x + l, 0);
    g.addColorStop(0, 'rgba(255,226,206,0)');
    g.addColorStop(0.4, 'rgba(255,226,206,' + (0.06 + rand() * 0.14) + ')');
    g.addColorStop(1, 'rgba(255,226,206,0)');
    c.fillStyle = g;
    c.fillRect(x, y, l, 1 + rand() * 2.4);
  }
  for (const [x, y, s, t] of [[-11.6, 2.95, 3.9, 0.42], [-1.2, 3.15, 2.4, 0.42], [3.4, 2.5, 1.7, 0.2], [15.2, 2.8, 2.6, 0.34], [28.5, 2.85, 2.8, 0.3], [-20, 3.3, 2.6, 0.4], [36, 3.2, 3, 0.4], [-5, 5.4, 3, 0.5], [9, 6.2, 3.4, 0.5], [22, 5.6, 2.8, 0.45]]) drift(c, sx(x), sy(COAST + y), unit * s, unit * t * 1.9, rand);
}
