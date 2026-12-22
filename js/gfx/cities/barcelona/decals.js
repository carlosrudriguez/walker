/**
 * The painted decals of La Rambla and the pavements: Miró's mosaic, tree grilles
 * and their dappled shade, plane leaves, the outlines of flower stalls and
 * kiosks, chalk drawings, panot tiles and manhole covers, all on one atlas. The
 * two stall labels follow the chosen language. decal() lays one on the ground.
 * Uses three.js and canvasTex() from ../../kit.js and the texts of ../../../i18n.js.
 */
import { language, t } from '../../../i18n.js';
import { THREE, canvasTex, mulberry } from '../../kit.js';

const TAU = Math.PI * 2;
const FAT = 512;
const FREG = {
  miro: [0, 0, 256, 256],
  dapple: [256, 0, 256, 256],
  grille: [0, 256, 128, 128],
  leaves: [128, 256, 128, 128],
  stall: [256, 256, 256, 64],
  kiosk: [256, 320, 256, 64],
  chalk: [0, 384, 128, 128],
  panot: [128, 384, 128, 128],
  manhole: [256, 384, 128, 128],
  hop: [384, 384, 128, 128],
};

function freg(name) {
  const [x, y, w, h] = FREG[name];
  const e = 1;
  return [(x + e) / FAT, (x + w - e) / FAT, 1 - (y + h - e) / FAT, 1 - (y + e) / FAT];
}

// Stretch whatever UVs a geometry has over an atlas rect.
function fitUV(geo, rect) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const uv = g.attributes.uv;
  let mu = Infinity;
  let Mu = -Infinity;
  let mv = Infinity;
  let Mv = -Infinity;
  for (let i = 0; i < uv.count; i++) {
    mu = Math.min(mu, uv.getX(i));
    Mu = Math.max(Mu, uv.getX(i));
    mv = Math.min(mv, uv.getY(i));
    Mv = Math.max(Mv, uv.getY(i));
  }
  const su = (rect[1] - rect[0]) / Math.max(1e-6, Mu - mu);
  const sv = (rect[3] - rect[2]) / Math.max(1e-6, Mv - mv);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, rect[0] + (uv.getX(i) - mu) * su, rect[2] + (uv.getY(i) - mv) * sv);
  return g;
}

let fieldTexCache = null;
let fieldTexLanguage;
export function fieldTex() {
  if (fieldTexCache && fieldTexLanguage === language.locale) return fieldTexCache;
  fieldTexLanguage = language.locale;
  fieldTexCache = canvasTex(FAT, FAT, (c) => {
    c.clearRect(0, 0, FAT, FAT);
    const rng = mulberry(1992);
    const region = (name, fn) => {
      const [x, y, w, h] = FREG[name];
      c.save();
      c.translate(x, y);
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      fn(w, h);
      c.restore();
    };
    // Miro's mosaic in the middle of La Rambla
    region('miro', (w) => {
      const R = w / 2 - 3;
      const m = w / 2;
      c.fillStyle = '#efe9dc';
      c.beginPath();
      c.arc(m, m, R, 0, TAU);
      c.fill();
      c.save();
      c.beginPath();
      c.arc(m, m, R - 6, 0, TAU);
      c.clip();
      const blob = (x, y, rx, ry, a, col) => {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(x, y, rx, ry, a, 0, TAU);
        c.fill();
      };
      blob(m - 40, m - 30, 46, 34, 0.4, '#2f5fb4');
      blob(m + 46, m + 10, 30, 42, -0.3, '#d8302a');
      blob(m - 20, m + 50, 34, 20, 0.2, '#f2c230');
      blob(m + 30, m - 58, 18, 18, 0, '#f2c230');
      blob(m - 70, m + 30, 14, 22, 0.5, '#3a8f4a');
      blob(m + 75, m - 45, 12, 12, 0, '#d8302a');
      c.strokeStyle = '#1d1d1f';
      c.lineWidth = 9;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(m - 95, m - 10);
      c.bezierCurveTo(m - 40, m - 90, m + 30, m + 80, m + 95, m - 5);
      c.stroke();
      c.lineWidth = 6;
      c.beginPath();
      c.arc(m + 46, m + 10, 30, 0.5, 3.8);
      c.stroke();
      c.beginPath();
      c.moveTo(m - 30, m + 40);
      c.lineTo(m - 10, m + 80);
      c.moveTo(m - 60, m - 70);
      c.lineTo(m - 30, m - 50);
      c.stroke();
      blob(m - 10, m - 6, 9, 9, 0, '#1d1d1f');
      // tesserae
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = 1;
      for (let i = -m; i < m; i += 7) {
        c.beginPath();
        c.moveTo(0, m + i);
        c.lineTo(w, m + i);
        c.moveTo(m + i, 0);
        c.lineTo(m + i, w);
        c.stroke();
      }
      c.restore();
      c.strokeStyle = '#8f8a80';
      c.lineWidth = 6;
      c.beginPath();
      c.arc(m, m, R - 3, 0, TAU);
      c.stroke();
    });
    // dappled shade of a plane tree's crown
    region('dapple', (w, h) => {
      // a soft round pool of shade, broken by small sunflecks
      const g0 = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.48);
      g0.addColorStop(0, 'rgba(40,52,44,0.3)');
      g0.addColorStop(0.6, 'rgba(40,52,44,0.22)');
      g0.addColorStop(1, 'rgba(40,52,44,0)');
      c.fillStyle = g0;
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 46; i++) {
        const a = rng() * TAU;
        const r = Math.sqrt(rng()) * w * 0.4;
        const x = w / 2 + Math.cos(a) * r;
        const y = h / 2 + Math.sin(a) * r;
        const s = 4 + rng() * 9;
        const g = c.createRadialGradient(x, y, 0, x, y, s);
        g.addColorStop(0, 'rgba(0,0,0,0.85)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(x - s, y - s, s * 2, s * 2);
      }
      c.globalCompositeOperation = 'source-over';
    });
    // an iron tree grille round a bed of earth
    region('grille', (w) => {
      const m = w / 2;
      c.fillStyle = '#b9ad98';
      c.fillRect(6, 6, w - 12, w - 12);
      c.fillStyle = '#7a6a58';
      c.beginPath();
      c.arc(m, m, 54, 0, TAU);
      c.fill();
      c.strokeStyle = '#4a4440';
      c.lineWidth = 4;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU;
        c.beginPath();
        c.moveTo(m + Math.cos(a) * 20, m + Math.sin(a) * 20);
        c.lineTo(m + Math.cos(a) * 52, m + Math.sin(a) * 52);
        c.stroke();
      }
      for (const r of [20, 36, 52]) {
        c.beginPath();
        c.arc(m, m, r, 0, TAU);
        c.stroke();
      }
      c.fillStyle = '#4a3a2c';
      c.beginPath();
      c.arc(m, m, 17, 0, TAU);
      c.fill();
      c.fillStyle = '#6b5440';
      c.beginPath();
      c.arc(m, m, 11, 0, TAU);
      c.fill();
    });
    // fallen plane leaves
    region('leaves', (w, h) => {
      for (let i = 0; i < 22; i++) {
        const x = 10 + rng() * (w - 20);
        const y = 10 + rng() * (h - 20);
        const s = 5 + rng() * 4;
        c.save();
        c.translate(x, y);
        c.rotate(rng() * TAU);
        c.fillStyle = ['#c98a2e', '#d9a640', '#a8642a', '#b9a03a', '#8a9a3a'][Math.floor(rng() * 5)];
        c.beginPath();
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * TAU;
          c.lineTo(Math.cos(a) * s, Math.sin(a) * s);
          c.lineTo(Math.cos(a + 0.6) * s * 0.45, Math.sin(a + 0.6) * s * 0.45);
        }
        c.fill();
        c.restore();
      }
    });
    // painted outlines where the flower stalls and kiosks stand
    const outline = (w, h, label, icon, tint) => {
      c.fillStyle = tint;
      c.fillRect(4, 4, w - 8, h - 8);
      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.lineWidth = 5;
      c.setLineDash([12, 6]);
      c.strokeRect(4, 4, w - 8, h - 8);
      c.setLineDash([]);
      c.fillStyle = 'rgba(255,255,255,0.95)';
      c.font = 'bold 26px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(label, w / 2, h / 2 + 1, w - 80);
      icon(26, h / 2);
      icon(w - 26, h / 2);
    };
    region('stall', (w, h) => outline(w, h, t('flowers'), (x, y) => {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        c.fillStyle = 'rgba(240,120,150,0.85)';
        c.beginPath();
        c.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 5, 0, TAU);
        c.fill();
      }
      c.fillStyle = 'rgba(250,210,70,0.95)';
      c.beginPath();
      c.arc(x, y, 4, 0, TAU);
      c.fill();
    }, 'rgba(90,160,70,0.45)'));
    region('kiosk', (w, h) => outline(w, h, t('kiosk'), (x, y) => {
      c.fillStyle = 'rgba(255,255,255,0.8)';
      c.fillRect(x - 9, y - 11, 18, 22);
      c.fillStyle = 'rgba(80,90,110,0.7)';
      for (let i = 0; i < 4; i++) c.fillRect(x - 6, y - 7 + i * 5, 12, 2);
    }, 'rgba(60,110,170,0.42)'));
    // chalk drawing: the sun and Sant Jordi's dragon
    region('chalk', (w) => {
      c.lineCap = 'round';
      c.lineWidth = 3.5;
      c.strokeStyle = 'rgba(250,215,80,0.85)';
      c.beginPath();
      c.arc(40, 40, 16, 0, TAU);
      c.stroke();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        c.beginPath();
        c.moveTo(40 + Math.cos(a) * 21, 40 + Math.sin(a) * 21);
        c.lineTo(40 + Math.cos(a) * 29, 40 + Math.sin(a) * 29);
        c.stroke();
      }
      c.strokeStyle = 'rgba(110,200,120,0.85)';
      c.beginPath();
      c.moveTo(20, 100);
      c.bezierCurveTo(40, 70, 60, 120, 80, 90);
      c.bezierCurveTo(95, 70, 110, 80, 112, 64);
      c.stroke();
      c.strokeStyle = 'rgba(240,90,80,0.85)';
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.moveTo(34 + i * 14, 92 - (i % 2) * 6);
        c.lineTo(40 + i * 14, 80 - (i % 2) * 6);
        c.lineTo(46 + i * 14, 92 - (i % 2) * 6);
        c.stroke();
      }
      c.strokeStyle = 'rgba(120,180,240,0.85)';
      c.beginPath();
      c.arc(108, 62, 6, 0, TAU);
      c.stroke();
      void w;
    });
    // a patch of panots: the flower tiles of Barcelona's pavements
    region('panot', (w) => {
      const n = 4;
      const s = w / n;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const x = i * s;
          const y = j * s;
          c.fillStyle = 'rgba(150,140,128,0.55)';
          c.fillRect(x + 1, y + 1, s - 2, s - 2);
          c.fillStyle = 'rgba(205,196,182,0.9)';
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * TAU + Math.PI / 4;
            c.beginPath();
            c.ellipse(x + s / 2 + Math.cos(a) * s * 0.2, y + s / 2 + Math.sin(a) * s * 0.2, s * 0.17, s * 0.1, a, 0, TAU);
            c.fill();
          }
          c.beginPath();
          c.arc(x + s / 2, y + s / 2, s * 0.08, 0, TAU);
          c.fill();
          for (const [cx, cy] of [[x, y], [x + s, y], [x, y + s], [x + s, y + s]]) {
            c.beginPath();
            c.arc(cx, cy, s * 0.12, 0, TAU);
            c.fill();
          }
        }
      }
    });
    // a cast-iron manhole cover with the city's name
    region('manhole', (w) => {
      const m = w / 2;
      c.fillStyle = '#4e5156';
      c.beginPath();
      c.arc(m, m, m - 6, 0, TAU);
      c.fill();
      c.strokeStyle = '#6e7278';
      c.lineWidth = 3;
      for (const r of [m - 10, m - 26]) {
        c.beginPath();
        c.arc(m, m, r, 0, TAU);
        c.stroke();
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        c.beginPath();
        c.moveTo(m + Math.cos(a) * (m - 26), m + Math.sin(a) * (m - 26));
        c.lineTo(m + Math.cos(a) * (m - 10), m + Math.sin(a) * (m - 10));
        c.stroke();
      }
      c.fillStyle = '#7a7e84';
      c.font = 'bold 20px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('BCN', m, m);
    });
    // hopscotch in pink and blue chalk
    region('hop', (w, h) => {
      c.strokeStyle = 'rgba(245,160,200,0.85)';
      c.lineWidth = 3;
      const s = 22;
      const cells = [[0, 0], [0, 1], [-0.5, 2], [0.5, 2], [0, 3], [-0.5, 4], [0.5, 4]];
      for (const [i, j] of cells) c.strokeRect(w / 2 + i * s - s / 2, h - 12 - (j + 1) * s * 0.98, s, s * 0.98);
      c.strokeStyle = 'rgba(140,190,250,0.85)';
      c.beginPath();
      c.arc(w / 2, h - 12 - 5.4 * s, s * 0.5, Math.PI, 0);
      c.stroke();
    });
  });
  return fieldTexCache;
}

// A flat decal on the ground, w along x and dp along z, turned by `rot`.
export function decal(list, name, x, z, w, dp, rot, y) {
  const g = new THREE.PlaneGeometry(w, dp);
  g.rotateX(-Math.PI / 2);
  const f = fitUV(g, freg(name));
  if (rot) f.rotateY(rot);
  f.translate(x, y, z);
  for (const k of Object.keys(f.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') f.deleteAttribute(k);
  list.push(f);
}
