/**
 * Painted surfaces that only México City wears, added to the table in
 * ../shared/skins.js: the maiolica of the Bellas Artes domes, tezontle, the
 * blood-red volcanic stone of the old town, and two kinds of façade for the
 * buildings farther back. clad() tints them with the colour of each part.
 */
import { mulberry } from '../../kit.js';
import { SKINS } from '../shared/skins.js';

const rect = (c, tone, x, y, w, h) => {
  c.fillStyle = tone;
  c.fillRect(x, y, w, h);
};

// One panel between two ribs: glazed scales, flame orange in the middle and
// yellow by the ribs. The foot of the dome is at the bottom.
function maiolica(c, w, h) {
  const g = c.createLinearGradient(0, 0, w, 0);
  for (const [k, tone] of [[0, '#ffd84a'], [0.14, '#ffc21a'], [0.3, '#ff8c0a'], [0.42, '#ea4a08'], [0.58, '#ea4a08'], [0.7, '#ff8c0a'], [0.86, '#ffc21a'], [1, '#ffd84a']]) g.addColorStop(k, tone);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const rand = mulberry(3),
    n = 26,
    s = h / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 8; j++) {
      const x = ((j + (i % 2) / 2) * w) / 8;
      c.fillStyle = ['rgba(255,250,200,.1)', 'rgba(150,40,0,.07)', 'rgba(255,220,120,.08)'][Math.floor(rand() * 3)];
      c.beginPath();
      c.arc(x + w / 16, i * s + s * 0.3, w / 17, 0, 7);
      c.fill();
      c.strokeStyle = 'rgba(140,50,0,.32)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x + w / 16, i * s + s * 0.2, w / 16, 0, Math.PI);
      c.stroke();
    }
  const foot = c.createLinearGradient(0, h * 0.55, 0, h);
  foot.addColorStop(0, 'rgba(255,196,40,0)');
  foot.addColorStop(1, 'rgba(255,206,50,.6)');
  c.fillStyle = foot;
  c.fillRect(0, h * 0.55, w, h * 0.45);
}

// Rough blocks with fine pale joints, pitted like the lava it was cut from.
function tezontle(c, w, h) {
  rect(c, '#d8c4bc', 0, 0, w, h);
  const rand = mulberry(8),
    rows = 16,
    s = h / rows;
  for (let i = 0; i < rows; i++)
    for (let j = -1; j < 12; j++) {
      const u = ((j + (i % 2) * 0.5) * w) / 12,
        t = 176 + rand() * 72;
      c.fillStyle = `rgb(${t},${t * 0.95},${t * 0.95})`;
      c.fillRect(u + 1.5, i * s + 1.5, w / 12 - 3, s - 3);
      if (j === 11 && i % 2) c.fillRect(u - w + 1.5, i * s + 1.5, w / 12 - 3, s - 3);
    }
  for (let i = 0; i < 2600; i++) rect(c, rand() < 0.6 ? 'rgba(40,8,6,.2)' : 'rgba(255,230,220,.2)', rand() * w, rand() * h, 1 + rand() * 4, 1 + rand() * 3);
}

// Dressed stone in even courses with fine joints, quieter than the shared ashlar.
function sillar(c, w, h) {
  rect(c, '#b4aaa2', 0, 0, w, h);
  const rand = mulberry(31),
    rows = 24,
    dy = h / rows;
  for (let i = 0; i < rows; i++) {
    let x = 0;
    while (x < w) {
      let l = dy * (1.3 + rand() * 1.5);
      if (w - x - l < dy) l = w - x;
      const t = 214 + rand() * 36,
        k = rand();
      c.fillStyle = k < 0.1 ? `rgb(${t},${t * 0.95},${t * 0.87})` : k > 0.9 ? `rgb(${t * 0.93},${t * 0.94},${t * 0.95})` : `rgb(${t},${t * 0.985},${t * 0.96})`;
      c.fillRect(x + 1, i * dy + 1, l - 2, dy - 2);
      rect(c, 'rgba(255,255,255,.4)', x + 1, i * dy + 1, l - 2, 2);
      rect(c, 'rgba(70,56,50,.2)', x + 1, (i + 1) * dy - 3, l - 2, 2);
      x += l;
    }
  }
  for (let i = 0; i < 900; i++) rect(c, rand() < 0.6 ? 'rgba(80,64,56,.08)' : 'rgba(255,255,255,.12)', rand() * w, rand() * h, 3 + rand() * 26, 2 + rand() * 6);
}

// Four bays by four floors of an old stone front, cornices between the floors.
function fachada(c, w, h) {
  rect(c, '#eee8e0', 0, 0, w, h);
  const rand = mulberry(17),
    s = w / 4;
  for (let i = 0; i < 700; i++) rect(c, rand() < 0.5 ? 'rgba(120,100,84,.08)' : 'rgba(255,255,255,.16)', rand() * w, rand() * h, 8 + rand() * 40, 2 + rand() * 7);
  for (let r = 0; r < 4; r++) {
    for (let k = 0; k < 4; k++) {
      const x = k * s,
        y = r * s,
        lit = rand() < 0.26,
        arch = r % 2 === 1;
      rect(c, '#ffffff', x + s * 0.24, y + s * 0.15, s * 0.52, s * 0.68);
      rect(c, 'rgba(90,70,60,.4)', x + s * 0.24, y + s * 0.83, s * 0.52, s * 0.02);
      const g = c.createLinearGradient(0, y + s * 0.2, 0, y + s * 0.8);
      g.addColorStop(0, lit ? '#fff0a8' : '#8d98b8');
      g.addColorStop(1, lit ? '#ffb440' : '#323c54');
      c.fillStyle = '#5a4a40';
      c.fillRect(x + s * 0.29, y + s * 0.2, s * 0.42, s * 0.6);
      c.fillStyle = g;
      for (const u of [0.31, 0.515]) for (const v of arch ? [0.22, 0.42, 0.62] : [0.22, 0.52]) c.fillRect(x + s * u, y + s * v, s * 0.175, s * (arch ? 0.17 : 0.27));
      if (rand() < 0.4) rect(c, 'rgba(255,244,224,.7)', x + s * 0.31, y + s * 0.22, s * 0.175, s * (0.1 + rand() * 0.3));
      rect(c, '#fffaf0', x + s * 0.2, y + s * 0.1, s * 0.6, s * 0.05);
      rect(c, 'rgba(90,70,60,.3)', x + s * 0.2, y + s * 0.15, s * 0.6, s * 0.012);
      if (arch) {
        // an iron balcony
        rect(c, '#2e3038', x + s * 0.2, y + s * 0.62, s * 0.6, s * 0.018);
        rect(c, '#2e3038', x + s * 0.18, y + s * 0.82, s * 0.64, s * 0.03);
        for (let i = 0; i <= 12; i++) rect(c, '#2e3038', x + s * (0.2 + i * 0.049), y + s * 0.62, s * 0.01, s * 0.2);
      }
    }
    rect(c, '#ffffff', 0, r * s + s * 0.93, w, s * 0.045);
    rect(c, 'rgba(80,60,50,.42)', 0, r * s + s * 0.975, w, s * 0.02);
  }
}

// Eight by eight panes of curtain wall that mirror the evening, a few lit.
function cristal(c, w, h) {
  const rand = mulberry(23),
    s = w / 8;
  rect(c, '#d8dce4', 0, 0, w, h);
  for (let r = 0; r < 8; r++)
    for (let k = 0; k < 8; k++) {
      const x = k * s,
        y = r * s,
        lit = rand() < 0.17,
        t = 0.55 + rand() * 0.35,
        g = c.createLinearGradient(x, y, x + s * 0.4, y + s);
      g.addColorStop(0, lit ? '#fff2b4' : `rgb(${150 * t},${176 * t},${214 * t})`);
      g.addColorStop(1, lit ? '#ffc050' : `rgb(${72 * t},${92 * t},${130 * t})`);
      c.fillStyle = g;
      c.fillRect(x + s * 0.045, y + s * 0.06, s * 0.91, s * 0.68);
      if (!lit && rand() < 0.3) rect(c, 'rgba(240,236,226,.35)', x + s * 0.045, y + s * 0.06, s * 0.91, s * (0.1 + rand() * 0.3));
      rect(c, '#58657e', x + s * 0.045, y + s * 0.78, s * 0.91, s * 0.17);
    }
}

Object.assign(SKINS, {
  sillar: [sillar, 1024, 1.55, 1.12, true],
  maiolica: [maiolica, 512, 1, 1.18, true],
  tezontle: [tezontle, 1024, 1.6, 1.2, true],
  fachada: [fachada, 1024, 1, 1.14, true],
  cristal: [cristal, 1024, 1, 1.14, true],
});
