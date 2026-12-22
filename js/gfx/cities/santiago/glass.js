/**
 * Curtain walls for the towers of Santiago. Every pane mirrors its own slightly
 * shifted piece of one picture: the winter sky, the snowy range and the dark
 * line of the city. Mullions, spandrels and fins are drawn over it, one style
 * per tower. The painters return functions for Atlas.cell() in ./atlas.js.
 */
import { mulberry } from '../../kit.js';

// What a wall of glass faces, `horizon` of the way up the front.
function scenery(w, h, { horizon = 0.3, sky = ['#3f86cc', '#8cc4ee', '#e2f3ff'], city = '#274a68', seed = 1 }) {
  const cv = document.createElement('canvas'),
    rand = mulberry(seed * 31 + 7);
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d'),
    line = h * (1 - horizon),
    g = c.createLinearGradient(0, 0, 0, line);
  g.addColorStop(0, sky[0]);
  g.addColorStop(0.55, sky[1]);
  g.addColorStop(1, sky[2]);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // drifts of thin cloud
  for (let i = 0; i < 7; i++) {
    const y = rand() * line * 0.75,
      t = h * (0.008 + rand() * 0.022),
      s = c.createLinearGradient(0, y - t, 0, y + t);
    s.addColorStop(0, 'rgba(255,255,255,0)');
    s.addColorStop(0.5, 'rgba(255,255,255,0.5)');
    s.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = s;
    c.fillRect(0, y - t, w, 2 * t);
  }
  // the range: blue flanks under snow
  const crest = [];
  for (let x = -10; x <= w + 10; x += 6) crest.push([x, line - h * (0.05 + 0.05 * Math.abs(Math.sin(x * 0.021 + seed)) + 0.018 * rand())]);
  const slope = (drop, colour) => {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(-10, h);
    crest.forEach(([x, y], i) => c.lineTo(x, y + drop * (0.7 + 0.6 * ((i * 0.618) % 1))));
    c.lineTo(w + 10, h);
    c.fill();
  };
  slope(0, '#ffffff');
  slope(h * 0.03, '#a9c4e6');
  slope(h * 0.055, '#6f8fbd');
  // roofs and towers opposite, darker towards the street
  const d = c.createLinearGradient(0, line, 0, h);
  d.addColorStop(0, city);
  d.addColorStop(1, '#16293c');
  c.fillStyle = d;
  c.fillRect(0, line + h * 0.012, w, h);
  for (let x = -6; x < w; ) {
    const t = 7 + rand() * 22;
    c.fillRect(x, line - h * 0.035 * rand(), t, h * 0.06);
    x += t * (0.7 + rand() * 0.7);
  }
  return cv;
}

/**
 * A curtain wall `floors` high and `bays` wide.
 * style: 'fine' silver lines on every pane, 'ribbon' white bands between dark
 * strips, 'fins' close vertical blades, 'grid' an even aluminium frame.
 */
export const curtain = ({ floors, bays, style = 'fine', frame = '#e6eff6', shift = 1, plant = [], ...view }) => (c, W, H) => {
  const rand = mulberry((view.seed || 1) * 97 + floors),
    pic = scenery(Math.round(W * 1.12), Math.round(H * 1.03), view),
    dx = W / bays,
    dy = H / floors;
  c.fillStyle = frame;
  c.fillRect(-8, -8, W + 16, H + 16);
  for (let i = 0; i < floors; i++)
    for (let j = 0; j < bays; j++) {
      const x = j * dx,
        y = i * dy,
        u = Math.max(0, Math.min(pic.width - dx, x + W * 0.06 + (rand() - 0.5) * dx * 0.8 * shift)),
        v = Math.max(0, Math.min(pic.height - dy, y + H * 0.015 + (rand() - 0.5) * dy * 1.5 * shift));
      c.drawImage(pic, u, v, dx, dy, x, y, dx + 0.6, dy + 0.6);
      const k = rand();
      c.fillStyle = k < 0.5 ? `rgba(16,40,70,${0.03 + k * 0.26})` : `rgba(255,255,255,${(k - 0.5) * 0.2})`;
      c.fillRect(x, y, dx + 0.6, dy + 0.6);
      if (i > floors * 0.55 && rand() < 0.05) {
        // an office with its lights on
        c.fillStyle = 'rgba(255,226,160,0.5)';
        c.fillRect(x, y + dy * 0.3, dx, dy * 0.5);
      }
    }
  const line = (colour, x, y, w, h) => {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  };
  if (style === 'fine') {
    for (let i = 0; i <= floors; i++) {
      line('rgba(20,52,84,0.4)', 0, i * dy + dy * 0.12, W, Math.max(1.4, dy * 0.1));
      line(frame, 0, i * dy - dy * 0.06, W, Math.max(1.6, dy * 0.16));
    }
    for (let j = 0; j <= bays; j++) line(j % 4 ? 'rgba(232,242,250,0.6)' : frame, j * dx - 0.9, 0, j % 4 ? 1.5 : 2.4, H);
  } else if (style === 'ribbon') {
    for (let i = 0; i < floors; i++) {
      line(frame, 0, i * dy, W, dy * 0.4);
      line('rgba(255,255,255,0.75)', 0, i * dy, W, dy * 0.07);
      line('rgba(24,40,60,0.45)', 0, i * dy + dy * 0.4, W, dy * 0.09);
      line('rgba(30,50,74,0.16)', 0, i * dy + dy * 0.3, W, dy * 0.1);
    }
    for (let j = 0; j <= bays; j++) {
      line('rgba(210,222,232,0.85)', j * dx - 0.8, 0, 1.6, H);
      for (let i = 0; i < floors; i++) line('rgba(110,126,146,0.3)', j * dx - 0.6, i * dy, 1.2, dy * 0.4);
    }
    for (let i = 0; i < floors; i++) line(frame, 0, i * dy, W, dy * 0.34);
  } else if (style === 'fins') {
    for (let i = 0; i <= floors; i++) line('rgba(196,216,234,0.7)', 0, i * dy - 0.9, W, 1.8);
    for (let j = 0; j <= bays; j++) {
      line('rgba(8,26,48,0.45)', j * dx + dx * 0.12, 0, dx * 0.2, H);
      line(frame, j * dx - dx * 0.14, 0, dx * 0.28, H);
      line('rgba(255,255,255,0.8)', j * dx - dx * 0.14, 0, dx * 0.08, H);
    }
  } else {
    for (let i = 0; i <= floors; i++) {
      line(frame, 0, i * dy - dy * 0.11, W, dy * 0.22);
      line('rgba(20,40,60,0.3)', 0, i * dy + dy * 0.11, W, dy * 0.06);
    }
    for (let j = 0; j <= bays; j++) {
      line(frame, j * dx - dx * 0.08, 0, dx * 0.16, H);
      line('rgba(255,255,255,0.55)', j * dx - dx * 0.08, 0, dx * 0.04, H);
      if (j < bays) line('rgba(214,226,234,0.8)', (j + 0.5) * dx - 0.6, 0, 1.2, H);
    }
  }
  // plant floors: dark louvres right across
  for (const at of plant) {
    const y = H * (1 - at);
    line('#2c3c4c', 0, y, W, dy * 1.5);
    for (let k = 0; k < 4; k++) line('#6d8296', 0, y + (k + 0.3) * dy * 0.38, W, dy * 0.1);
  }
};

// A lobby: tall clear panes, warm light and people behind them.
export const lobby = (seed = 1) => (c, W, H) => {
  const rand = mulberry(seed),
    g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#5c7488');
  g.addColorStop(0.5, '#a48c6c');
  g.addColorStop(1, '#3a4654');
  c.fillStyle = g;
  c.fillRect(-8, -8, W + 16, H + 16);
  for (let x = W * 0.03; x < W; x += H * (0.2 + rand() * 0.5)) {
    c.fillStyle = ['#2c3646', '#54443a', '#7c3c34', '#38506a'][Math.floor(rand() * 4)];
    c.fillRect(x, H * 0.52, H * 0.11, H * 0.48);
    c.fillStyle = '#d8a884';
    c.fillRect(x + H * 0.025, H * 0.4, H * 0.06, H * 0.1);
  }
  const n = Math.max(3, Math.round(W / (H * 0.55)));
  for (let j = 0; j <= n; j++) {
    c.fillStyle = '#eef3f7';
    c.fillRect((j * W) / n - 2, 0, 4, H);
    c.fillStyle = 'rgba(255,255,255,0.18)';
    c.beginPath();
    c.moveTo((j * W) / n + 6, 0);
    c.lineTo(((j + 0.5) * W) / n, 0);
    c.lineTo(((j + 0.2) * W) / n, H);
    c.lineTo((j * W) / n + 4, H);
    c.fill();
  }
  c.fillStyle = '#dfe8ee';
  c.fillRect(0, H * 0.28, W, 2.5);
};
