/**
 * The painted sky over Tbilisi: orange and rose where the sun went down behind
 * the hills, violet and indigo above, long thin clouds that still catch the glow,
 * the first stars, a thin new moon and the hazy far range. The city's
 * `backdrop`; it paints in scene units through sx() and sy(). Uses kit.js alone.
 */
import { mulberry } from '../../kit.js';

const gauss = (x, w) => Math.exp(-((x / w) ** 2));

export function paintDusk(c, { w, h, sx, sy, unit: u }) {
  const rand = mulberry(1808);
  const sky = c.createLinearGradient(0, sy(1.6), 0, sy(11));
  for (const [k, tone] of [[0, '#ffbe6e'], [0.09, '#ff9a5c'], [0.17, '#f47c6c'], [0.27, '#cc6690'], [0.38, '#8c57a4'], [0.52, '#524a9a'], [0.72, '#2e3478'], [1, '#1b2152']]) sky.addColorStop(k, tone);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  // the last glow where the sun went down
  c.save();
  c.translate(sx(1.5), sy(1.8));
  c.scale(2.3, 1);
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, u * 4.6);
  glow.addColorStop(0, 'rgba(255,232,150,0.85)');
  glow.addColorStop(0.35, 'rgba(255,180,100,0.35)');
  glow.addColorStop(1, 'rgba(255,150,100,0)');
  c.fillStyle = glow;
  c.fillRect(-w, -h, 2 * w, 2 * h);
  c.restore();
  for (let i = 0; i < 520; i++) {
    const y = 4 + rand() * 16,
      a = Math.min(1, Math.max(0, (y - 3.8) / 4)) * (0.35 + rand() * 0.65);
    c.fillStyle = 'rgba(' + (rand() > 0.7 ? '255,236,210' : '232,238,255') + ',' + a + ')';
    c.beginPath();
    c.arc(rand() * w, sy(y), rand() < 0.08 ? 2.2 : 0.9 + rand() * 0.7, 0, Math.PI * 2);
    c.fill();
  }
  moon(c, sx(-5.6), sy(4.35), u * 0.36);
  for (let i = 0; i < 24; i++) cloud(c, rand() * w, sy(2.7 + rand() * 3.6), u * (3 + rand() * 6), u * (0.05 + rand() * 0.1));
  // two ranges, paler with distance
  range(c, sx, sy, (x) => 2.0 + 0.4 * Math.sin(x * 0.21 + 1) + 0.16 * Math.sin(x * 0.63) + 0.05 * Math.sin(x * 1.7), 2.6, '#b46e92', '#8a5a94');
  range(c, sx, sy, (x) => 1.55 + 0.42 * gauss(x + 13, 7) + 0.4 * gauss(x - 27, 7) + 0.14 * Math.sin(x * 0.47 + 2) + 0.04 * Math.sin(x * 2.3), 2.0, '#7c5290', '#54417e');
}

function moon(c, x, y, r) {
  c.save();
  c.shadowColor = 'rgba(255,240,210,0.9)';
  c.shadowBlur = 22;
  c.fillStyle = '#fff3d6';
  c.beginPath();
  c.arc(x, y, r, 0.9, 0.9 + Math.PI);
  c.quadraticCurveTo(x - r * 0.62, y + r * 0.5, x + r * Math.cos(0.9), y + r * Math.sin(0.9));
  c.fill();
  c.restore();
}

// A thin cloud: violet above, still lit from below.
function cloud(c, x, y, len, thick) {
  const g = c.createLinearGradient(0, y - thick, 0, y + thick);
  g.addColorStop(0, 'rgba(120,90,150,0)');
  g.addColorStop(0.45, 'rgba(170,96,150,0.4)');
  g.addColorStop(1, 'rgba(255,178,124,0.66)');
  c.fillStyle = g;
  for (const [k, l, t] of [[0, 0.5, 1], [0.2, 0.3, 0.8], [-0.24, 0.26, 0.7]]) {
    c.beginPath();
    c.ellipse(x + len * k, y - thick * (1 - t) * 1.5, len * l, thick * t, 0, 0, Math.PI * 2);
    c.fill();
  }
}

function range(c, sx, sy, top, high, tone, foot) {
  const g = c.createLinearGradient(0, sy(high), 0, sy(0.8));
  g.addColorStop(0, tone);
  g.addColorStop(1, foot);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(sx(-46), sy(-1));
  for (let x = -46; x <= 60; x += 0.2) c.lineTo(sx(x), sy(top(x)));
  c.lineTo(sx(60), sy(-1));
  c.fill();
}
