/**
 * The surfaces that belong to Paris: dressed limestone, standing-seam zinc, a
 * sheet of shop signs and posters with generic words, and wrought iron cut out
 * of a transparent sheet. The first three join the table of ../shared/skins.js,
 * so clad() and peel() work with them. thin() keeps flat trim out of the shadow
 * pass, where nobody would miss it. Call unpick() before the Bake is built.
 */
import { THREE, MAT, canvasTex, mulberry } from '../../kit.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';
import { SKINS, clad } from '../shared/skins.js';
import { blotches, grey } from '../shared/surfaces.js';

// Smooth ashlar with fine joints, a little soot under the ledges.
function limestone(c, w, h) {
  const rand = mulberry(75),
    rows = 20,
    dy = h / rows;
  c.fillStyle = grey(0.97);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++) {
    const n = 7;
    for (let j = 0; j < n; j++) {
      const l = w / n,
        x = (j + (i % 2) * 0.5) * l,
        v = 0.92 + rand() * 0.08,
        tone = rand();
      for (const u of [x, x - w]) {
        c.fillStyle = tone < 0.1 ? '#f6e6cc' : tone > 0.92 ? '#e4e4e0' : grey(v);
        c.fillRect(u + 1, i * dy + 1, l - 2, dy - 2);
        c.fillStyle = 'rgba(132,104,74,0.42)';
        c.fillRect(u, i * dy, 1.6, dy);
      }
    }
    c.fillStyle = 'rgba(132,104,74,0.46)';
    c.fillRect(0, i * dy, w, 1.8);
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.fillRect(0, i * dy + 1.8, w, 1.6);
  }
  blotches(c, w, h, rand, 30, 'rgba(150,120,90,0.12)', 40, 150);
  for (let i = 0; i < 90; i++) {
    const y = rand() * h,
      l = 30 + rand() * 120,
      g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, 'rgba(96,78,64,0.14)');
    g.addColorStop(1, 'rgba(96,78,64,0)');
    c.fillStyle = g;
    c.fillRect(rand() * w, y, 2 + rand() * 7, l);
  }
}

// Six sheets of zinc to a tile, folded over battens.
function zinc(c, w, h) {
  const rand = mulberry(76),
    n = 6;
  c.fillStyle = grey(0.9);
  c.fillRect(0, 0, w, h);
  for (let j = 0; j < n; j++) {
    const x = (j * w) / n;
    c.fillStyle = grey(0.82 + rand() * 0.16);
    c.fillRect(x, 0, w / n, h);
    for (let k = 0; k < 2; k++) {
      const y = ((k + (j % 2) * 0.5) * h) / 2;
      c.fillStyle = 'rgba(52,62,80,0.42)';
      c.fillRect(x, y, w / n, 3);
      c.fillStyle = 'rgba(255,255,255,0.4)';
      c.fillRect(x, y + 3, w / n, 2);
    }
  }
  blotches(c, w, h, rand, 24, 'rgba(255,255,255,0.3)', 14, 70);
  blotches(c, w, h, rand, 16, 'rgba(70,84,108,0.16)', 20, 80);
  for (let j = 0; j < n; j++) {
    const x = (j * w) / n;
    c.fillStyle = 'rgba(40,50,70,0.55)';
    c.fillRect(x + 8, 0, 5, h);
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.fillRect(x, 0, 8, h);
  }
}

// ---------- words and posters ----------
// Generic trades only. Two columns of boards above two rows of posters.
const TRADES = [
  ['BOULANGERIE', '#7a2f22', '#ffe2a6'], ['CAFÉ', '#1f3f34', '#ffe6b4'], ['LIBRAIRIE', '#22375c', '#fff0cc'], ['FLEURISTE', '#4c6a3a', '#fff6dc'],
  ['BRASSERIE', '#5a1820', '#ffd98a'], ['FROMAGERIE', '#d9a83e', '#4a2c14'], ['PHARMACIE', '#1d5a40', '#f2fff0'], ['PÂTISSERIE', '#e4b9b4', '#6a2430'],
  ['CHOCOLATIER', '#3c241a', '#f0c88a'], ['BISTROT', '#8a2420', '#fff0d0'], ['ANTIQUITÉS', '#2a2c34', '#e4c67a'], ['ÉPICERIE', '#28566a', '#fff2d2'],
  ['HÔTEL', '#2b2f4c', '#ffe3a0'], ['CHAPELIER', '#6a4a7a', '#fff0e0'], ['PRESSE', '#1d4634', '#f0d890'], ['VINS', '#54203a', '#ffe2c0'],
  ['METROPOLITAIN', '#e8cf7c', '#2f5a3c'], ['MOULIN ROUGE', '#7c1512', '#ffe9a0'], ['GLACES', '#bfe0dc', '#7a2c48'], ['LIVRES', '#24503c', '#f4e2b0'],
];
const ROWS = 16;
function signs(c, w, h) {
  const dy = h / ROWS;
  TRADES.forEach(([word, ground, ink], i) => {
    const x = ((i % 2) * w) / 2,
      y = Math.floor(i / 2) * dy;
    c.fillStyle = ground;
    c.fillRect(x, y, w / 2, dy);
    c.strokeStyle = ink;
    c.lineWidth = 2;
    c.strokeRect(x + 7, y + 7, w / 2 - 14, dy - 14);
    c.fillStyle = ink;
    c.font = '700 ' + Math.round(dy * 0.66) + 'px Georgia, "Times New Roman", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(word, x + w / 4, y + dy * 0.55, w / 2 - 44);
  });
  posters(c, w, h);
}

const BILLS = [['CIRQUE', '#f2c24a', '#c2372c'], ['BAL', '#c8372e', '#ffe7b0'], ['OPÉRA', '#1f3a66', '#f2cf7a'], ['THÉÂTRE', '#f4e6c6', '#2f5a4a'], ['CONCERT', '#2f6a5c', '#ffe0a0'], ['CABARET', '#e8803a', '#2a1c2c'], ['EXPOSITION', '#efe3cc', '#3c5c96'], ['DANSE', '#e6b4b0', '#7a2038']];
function posters(c, w, h) {
  const top = (h * 10) / ROWS,
    dx = w / 8,
    dy = (h - top) / 2,
    rand = mulberry(9);
  for (let i = 0; i < 16; i++) {
    const [word, ground, ink] = BILLS[(i * 3 + (i >> 3)) % 8],
      x = (i % 8) * dx,
      y = top + (i >> 3) * dy,
      u = x + dx / 2;
    c.fillStyle = '#fff6e2';
    c.fillRect(x, y, dx, dy);
    c.fillStyle = ground;
    c.fillRect(x + 5, y + 5, dx - 10, dy - 10);
    c.fillStyle = ink;
    c.font = '700 ' + Math.round(dx * 0.24) + 'px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(word, u, y + dy * (i % 2 ? 0.14 : 0.87), dx - 20);
    const v = y + dy * (i % 2 ? 0.6 : 0.42);
    if (i % 4 === 0) {
      // a dancer with a wide skirt
      c.beginPath();
      c.moveTo(u, v - dy * 0.12);
      c.lineTo(u + dx * 0.38, v + dy * 0.16);
      c.quadraticCurveTo(u, v + dy * 0.28, u - dx * 0.38, v + dy * 0.16);
      c.fill();
      c.beginPath();
      c.arc(u, v - dy * 0.2, dx * 0.09, 0, 7);
      c.fill();
      c.fillRect(u - dx * 0.05, v - dy * 0.14, dx * 0.1, dy * 0.12);
    } else if (i % 4 === 1) {
      // a rising sun
      for (let k = 0; k < 9; k++) {
        const a = Math.PI + (k / 8) * Math.PI;
        c.beginPath();
        c.moveTo(u, v + dy * 0.16);
        c.arc(u, v + dy * 0.16, dx * 0.42, a - 0.1, a + 0.1);
        c.fill();
      }
      c.beginPath();
      c.arc(u, v + dy * 0.16, dx * 0.18, Math.PI, 0);
      c.fill();
    } else if (i % 4 === 2) {
      // a top hat and a bow tie
      c.fillRect(u - dx * 0.17, v - dy * 0.16, dx * 0.34, dy * 0.2);
      c.fillRect(u - dx * 0.3, v + dy * 0.03, dx * 0.6, dy * 0.035);
      c.beginPath();
      c.moveTo(u - dx * 0.2, v + dy * 0.12);
      c.lineTo(u + dx * 0.2, v + dy * 0.22);
      c.lineTo(u + dx * 0.2, v + dy * 0.12);
      c.lineTo(u - dx * 0.2, v + dy * 0.22);
      c.fill();
    } else
      for (let k = 0; k < 14; k++) {
        c.globalAlpha = 0.5 + rand() * 0.5;
        c.beginPath();
        c.arc(u + (rand() - 0.5) * dx * 0.7, v + (rand() - 0.5) * dy * 0.42, dx * (0.03 + rand() * 0.09), 0, 7);
        c.fill();
        c.globalAlpha = 1;
      }
  }
}

// Show one rectangle of the sheet on a flat shape `w` by `h`, facing +z.
function shown(b, u0, v0, u1, v1, w, h, at, rot) {
  const g = new THREE.PlaneGeometry(w, h),
    uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + (u1 - u0) * uv.getX(k), v0 + (v1 - v0) * uv.getY(k));
  clad(b, 'parisSigns', g, '#ffffff', { at, rot, wrap: [1, 1] });
}
export function sign(b, word, w, h, at, rot) {
  const i = TRADES.findIndex(([name]) => name === word),
    row = Math.floor(i / 2);
  shown(b, (i % 2) / 2 + 0.004, 1 - (row + 1) / ROWS + 0.002, ((i % 2) + 1) / 2 - 0.004, 1 - row / ROWS - 0.002, w, h, at, rot);
}
export function poster(b, i, w, h, at, rot) {
  const v = 1 - 10 / ROWS,
    k = i % 16;
  shown(b, (k % 8) / 8, v * (k < 8 ? 0.5 : 0), ((k % 8) + 1) / 8, v * (k < 8 ? 1 : 0.5), w, h, at, rot);
}

Object.assign(SKINS, {
  parisStone: [limestone, 1024, 2.2, 1.06, true],
  parisZinc: [zinc, 512, 1.0, 1.2, true],
  parisSigns: [signs, 1024, 1, 1.12, false],
});

// ---------- wrought iron ----------
// Four strips, from the top: scrolled balcony, plain bars with rings, window
// guard with a cartouche, and a latticed gallery. Each repeats sideways.
function ironwork(c, w, h) {
  const dy = h / 4;
  c.clearRect(0, 0, w, h);
  c.strokeStyle = c.fillStyle = '#fff';
  c.lineCap = 'round';
  const n = 8,
    dx = w / n;
  for (let i = 0; i < 4; i++) {
    const y = i * dy;
    c.fillRect(0, y + 4, w, 12);
    c.fillRect(0, y + dy - 14, w, 10);
    c.lineWidth = 7;
    for (let k = 0; k <= n; k++) {
      const x = k * dx;
      if (i === 0) {
        c.fillRect(x - 4, y, 8, dy);
        c.beginPath();
        c.arc(x + dx * 0.36, y + dy * 0.42, dx * 0.19, 0.6, 5.6);
        c.stroke();
        c.beginPath();
        c.arc(x + dx * 0.64, y + dy * 0.66, dx * 0.19, 3.7, 8.8);
        c.stroke();
      } else if (i === 1) {
        for (const e of [0, 0.5]) c.fillRect(x + e * dx - 4, y, 8, dy);
        for (const e of [0.25, 0.75]) {
          c.beginPath();
          c.arc(x + e * dx, y + dy * 0.28, dx * 0.14, 0, 7);
          c.stroke();
        }
      } else if (i === 2) {
        c.beginPath();
        c.ellipse(x + dx / 2, y + dy / 2, dx * 0.24, dy * 0.32, 0, 0, 7);
        c.stroke();
        c.fillRect(x - 4, y, 8, dy);
        c.beginPath();
        c.moveTo(x, y + dy * 0.5);
        c.lineTo(x + dx * 0.26, y + dy * 0.5);
        c.moveTo(x + dx * 0.74, y + dy * 0.5);
        c.lineTo(x + dx, y + dy * 0.5);
        c.stroke();
      } else {
        c.fillRect(x - 3, y, 6, dy);
        c.beginPath();
        c.moveTo(x, y + 8);
        c.lineTo(x + dx, y + dy - 8);
        c.moveTo(x + dx, y + 8);
        c.lineTo(x, y + dy - 8);
        c.stroke();
      }
    }
  }
}
/** A flat iron railing `w` wide and `h` high standing on `at`, facing +z. */
export function railing(b, w, h, at, { kind = 0, rot = [0, 0, 0], tone = '#2b303a', bay = 0.1 } = {}) {
  const g = new THREE.PlaneGeometry(w, h);
  g.translate(0, h / 2, 0);
  return iron(b, g, Math.max(1, Math.round(w / bay)) / 8, at, { kind, rot, tone });
}
/** The same for any sheet whose own uv runs along the railing. */
export function iron(b, sheet, repeats, at = [0, 0, 0], { kind = 0, rot = [0, 0, 0], tone = '#2b303a' } = {}) {
  const g = sheet.index ? sheet.toNonIndexed() : sheet,
    uv = g.attributes.uv,
    c = new THREE.Color(tone),
    colours = new Float32Array(uv.count * 3);
  for (let k = 0; k < uv.count; k++) {
    uv.setXY(k, uv.getX(k) * repeats, 1 - (kind + 1 - uv.getY(k) * 0.98 - 0.01) / 4);
    c.toArray(colours, k * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
  (b.parts.parisIron || (b.parts.parisIron = [])).push(g);
}

/** Flat trim: Bake.add() without a shadow of its own. */
export const thin = (b, geometry, colour, o = {}) => b.add(geometry, colour, { ...o, mat: 'parisThin' });

/** Take the iron and the trim out of a Bake, one mesh each. */
export function unpick(b) {
  const { parisIron, parisThin } = b.parts;
  delete b.parts.parisIron;
  delete b.parts.parisThin;
  const trim = new THREE.Mesh(mergeGeometries(parisThin, false), MAT.matte),
    map = canvasTex(512, 512, ironwork);
  map.wrapS = THREE.RepeatWrapping;
  const rails = new THREE.Mesh(mergeGeometries(parisIron, false), new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.35, transparent: false, roughness: 0.7 }));
  for (const g of [...parisIron, ...parisThin]) g.dispose();
  trim.receiveShadow = true;
  return [trim, rails];
}
