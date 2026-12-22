/**
 * Fretwork for Tbilisi's balconies: railings, cast-iron lace, hanging valances,
 * arcades and the many-paned galleries, painted once in white on clear glass and
 * tinted by the Bake. The same sheet carries the painted ornament of the city:
 * Georgian shop words, the tiles of the blue bath, the clock face and bands of
 * carved stone. It joins the table of ../shared/skins.js, so clad() and peel()
 * work with it; veil() then makes the finished mesh see-through. Uses kit.js.
 */
import { THREE } from '../../kit.js';
import { SKINS, clad } from '../shared/skins.js';

const S = 1024;
// [x, y, width, height] on the sheet. Strips as wide as the sheet repeat.
const CELLS = {
  turned: [0, 0, S, 88],
  fret: [0, 96, S, 88],
  iron: [0, 192, S, 88],
  lace: [0, 288, S, 60],
  arcade: [0, 356, S, 124],
  panes: [0, 488, S, 128],
  tiles: [0, 624, S, 112],
  script: [0, 744, S, 48],
  carved: [0, 800, S, 48],
  clock: [832, 856, 168, 168],
};
// What the shops sell, with no real names: wine, bread, cafe, khinkali,
// khachapuri, pharmacy, books, flowers.
const WORDS = ['ღვინო', 'პური', 'კაფე', 'ხინკალი', 'ხაჭაპური', 'აფთიაქი', 'წიგნები', 'ყვავილები'];
export const SHOPS = WORDS.length;
WORDS.forEach((_, i) => (CELLS['word' + i] = [(i % 4) * 206, 856 + Math.floor(i / 4) * 56, 200, 50]));
export const REPEAT = { turned: 0.9, fret: 1.1, iron: 1.15, lace: 0.95, arcade: 1.5, panes: 1.5, tiles: 1.0, script: 1.6, carved: 1.4 }; // scene units across one sheet

let sheet;
function paint(c, w, h) {
  sheet = c.canvas;
  c.clearRect(0, 0, w, h);
  c.strokeStyle = c.fillStyle = '#ffffff';
  c.lineCap = 'round';
  const at = (name, draw) => {
    const [x, y, cw, ch] = CELLS[name];
    c.save();
    c.beginPath();
    c.rect(x, y, cw, ch);
    c.clip();
    c.translate(x, y);
    draw(cw, ch);
    c.restore();
  };
  const each = (n, cw, draw) => {
    for (let i = 0; i < n; i++) {
      c.save();
      c.translate((i * cw) / n, 0);
      draw(cw / n, i);
      c.restore();
    }
  };
  const rails = (cw, ch, t = 9) => (c.fillRect(0, 2, cw, t), c.fillRect(0, ch - t - 3, cw, t));
  at('turned', (cw, ch) => {
    rails(cw, ch, 11);
    each(16, cw, (u) => {
      c.beginPath();
      for (const [y, r, k] of [[22, 8, 10], [44, 13, 17], [64, 8, 10]]) c.ellipse(u / 2, y, r, k, 0, 0, 7);
      c.fill();
      c.fillRect(u / 2 - 5, 0, 10, ch);
    });
  });
  at('fret', (cw, ch) => {
    rails(cw, ch, 10);
    c.lineWidth = 8;
    each(8, cw, (u) => {
      c.beginPath();
      c.moveTo(4, 12);
      c.lineTo(u - 4, ch - 12);
      c.moveTo(u - 4, 12);
      c.lineTo(4, ch - 12);
      c.stroke();
      c.beginPath();
      c.arc(u / 2, ch / 2, 17, 0, 7);
      c.stroke();
      c.fillRect(-5, 0, 10, ch);
      c.fillRect(u - 5, 0, 10, ch);
    });
  });
  at('iron', (cw, ch) => {
    rails(cw, ch, 6);
    c.lineWidth = 5;
    each(10, cw, (u, i) => {
      c.fillRect(-2.5, 0, 5, ch);
      for (const s of [-1, 1]) {
        c.beginPath();
        c.arc(u / 2 + s * 15, 32, 13, 0, 7);
        c.moveTo(u / 2 + s * 4, 44);
        c.quadraticCurveTo(u / 2 + s * 40, 50, u / 2 + s * 12, ch - 10);
        c.stroke();
      }
      c.beginPath();
      c.arc(u / 2, 58, i % 2 ? 6 : 8, 0, 7);
      c.fill();
    });
  });
  at('lace', (cw, ch) => {
    c.fillRect(0, 0, cw, 16);
    c.globalCompositeOperation = 'source-over';
    each(16, cw, (u) => {
      c.beginPath();
      c.moveTo(0, 14);
      c.lineTo(u, 14);
      c.quadraticCurveTo(u * 0.86, 34, u * 0.5, ch - 4);
      c.quadraticCurveTo(u * 0.14, 34, 0, 14);
      c.fill();
      c.globalCompositeOperation = 'destination-out';
      c.beginPath();
      c.arc(u / 2, 28, 8, 0, 7);
      c.fill();
      c.beginPath();
      c.arc(0, 10, 5, 0, 7);
      c.arc(u, 10, 5, 0, 7);
      c.fill();
      c.globalCompositeOperation = 'source-over';
    });
  });
  // carved arches between the posts, with pierced spandrels
  at('arcade', (cw, ch) => {
    c.fillRect(0, 0, cw, ch);
    c.globalCompositeOperation = 'destination-out';
    each(5, cw, (u) => {
      c.beginPath();
      c.moveTo(12, ch + 4);
      c.lineTo(12, 74);
      c.bezierCurveTo(12, 46, 40, 52, 48, 34);
      c.quadraticCurveTo(u / 2, 6, u - 48, 34);
      c.bezierCurveTo(u - 40, 52, u - 12, 46, u - 12, 74);
      c.lineTo(u - 12, ch + 4);
      c.fill();
      for (const s of [30, u - 30]) {
        c.beginPath();
        c.arc(s, 26, 9, 0, 7);
        c.fill();
      }
    });
    c.globalCompositeOperation = 'source-over';
  });
  at('panes', (cw, ch) => {
    each(8, cw, (u) => {
      c.fillRect(-7, 0, 14, ch);
      c.fillRect(u - 7, 0, 14, ch);
      for (const [y, t] of [[0, 10], [36, 7], [78, 7], [ch - 14, 14]]) c.fillRect(0, y, u, t);
      c.fillRect(u / 2 - 3, 36, 6, ch - 36);
      // fan of small lights under the head
      c.lineWidth = 5;
      c.beginPath();
      c.arc(u / 2, 40, 28, Math.PI, 0);
      for (const a of [0.8, 1.57, 2.34]) c.moveTo(u / 2, 40), c.lineTo(u / 2 + 60 * Math.cos(a), 40 - 40 * Math.sin(a));
      c.stroke();
    });
  });
  // glazed tiles: eight-pointed stars between lozenges
  at('tiles', (cw, ch) => {
    c.fillStyle = '#2f66d8';
    c.fillRect(0, 0, cw, ch);
    each(9, cw, (u) => {
      for (const [x, y] of [[u / 2, ch / 2], [0, 0], [u, 0], [0, ch], [u, ch]])
        for (const [tone, r] of [['#5fe0e4', 42], ['#f2fbff', 30], ['#1f4cb4', 19], ['#ffd257', 8]]) {
          c.fillStyle = tone;
          for (const a of [0, Math.PI / 4]) {
            c.save();
            c.translate(x, y);
            c.rotate(a);
            c.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
            c.restore();
          }
        }
    });
  });
  const words = (text, x, y, wide, size, tone) => {
    c.fillStyle = tone;
    c.font = '700 ' + size + 'px "Noto Sans Georgian", "Helvetica Neue", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, x, y, wide);
  };
  at('script', (cw, ch) => {
    c.fillStyle = '#1b3f9c';
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = '#6fe4e6';
    c.fillRect(0, 0, cw, 4);
    c.fillRect(0, ch - 5, cw, 5);
    each(4, cw, (u) => words('✦ აბანო', u / 2, ch / 2 + 1, u - 14, 32, '#fff6d8'));
  });
  at('carved', (cw, ch) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#8a7466';
    c.lineWidth = 6;
    for (const s of [1, -1]) {
      c.beginPath();
      for (let x = -4; x <= cw + 4; x += 4) c.lineTo(x, ch / 2 + s * 14 * Math.sin((x / cw) * Math.PI * 24));
      c.stroke();
    }
  });
  WORDS.forEach((word, i) => at('word' + i, (cw, ch) => words(word, cw / 2, ch / 2 + 1, cw - 10, 36, '#ffffff')));
  at('clock', (cw) => {
    const r = cw / 2;
    c.translate(r, r);
    for (const [k, tone] of [[0.98, '#e9b23c'], [0.86, '#7a4a20'], [0.82, '#fff4d8']]) c.fillStyle = tone, c.beginPath(), c.arc(0, 0, r * k, 0, 7), c.fill();
    c.fillStyle = '#3a2418';
    for (let i = 0; i < 12; i++) c.save(), c.rotate((i * Math.PI) / 6), c.fillRect(-3, -r * 0.78, 6, i % 3 ? 11 : 20), c.restore();
    c.strokeStyle = '#3a2418';
    for (const [a, l, t] of [[-0.95, 0.42, 9], [0.62, 0.64, 6]]) c.lineWidth = t, c.beginPath(), c.moveTo(0, 0), c.lineTo(r * l * Math.sin(a), -r * l * Math.cos(a)), c.stroke();
  });
}
Object.assign(SKINS, { carving: [paint, S, 1, 1.3, false] });

// After peel(): let the carved sheet show what lies behind it.
export function veil(meshes) {
  const mesh = meshes.find((m) => m.material.map.image === sheet);
  Object.assign(mesh.material, { transparent: true, depthWrite: false });
  mesh.renderOrder = 1;
}

/**
 * A piece of fretwork facing +z, centred on x with its foot on y. Strips repeat to
 * suit the width; `turn` swings it about the vertical, for the ends of a balcony.
 */
export function fretwork(b, name, x, y, z, w, h, tone, { to = tone, turn = 0, tilt = 0 } = {}) {
  const g = new THREE.PlaneGeometry(w, h),
    uv = g.attributes.uv,
    [cx, cy, cw, ch] = CELLS[name],
    n = REPEAT[name] ? Math.max(1, Math.round((w / REPEAT[name]) * 16)) / 16 : 1;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + 1 + uv.getX(i) * (cw * n - 2)) / S, 1 - (cy + 1 + (1 - uv.getY(i)) * (ch - 2)) / S);
  g.translate(0, h / 2, 0);
  clad(b, 'carving', g, tone, { at: [x, y, z], rot: [tilt, turn, 0], to, wrap: [1, 1] });
}
