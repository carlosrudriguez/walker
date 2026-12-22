/**
 * Surfaces that only Barcelona has: the bell towers and lantern towers of the
 * Sagrada Família, trencadís (mosaic of broken tiles), flowered panot paving, and the limestone
 * of La Pedrera, which leaves its shadow to a plain block behind it. `bcnLeaf` is the shared foliage without one.
 * They join the table of ../shared/skins.js, so that clad() and peel() work with
 * them. Every painter draws pale stone or glaze that vertex colours tint. Uses
 * mulberry() from kit.js and the blotches of ../shared/surfaces.js.
 */
import { mulberry } from '../../kit.js';
import { SKINS } from '../shared/skins.js';
import { blotches, grey, leaf, marble } from '../shared/surfaces.js';

const BAYS = 4; // bays across one tile of either tower

function stoneBase(c, w, h, rand) {
  c.fillStyle = grey(0.95);
  c.fillRect(0, 0, w, h);
  for (let y = 0, i = 0; y < h; y += 17, i++)
    for (let x = (i % 2) * -24; x < w; x += 44) {
      c.fillStyle = grey(0.84 + rand() * 0.16);
      c.fillRect(x + 1, y + 1, 42, 15);
    }
  blotches(c, w, h, rand, 30, 'rgba(150,110,70,0.16)', 30, 120);
}

// Ribs, and between them slots with sloping stone louvres that throw the sound
// of the bells down. The tile is as high as the whole tower.
function belfry(c, w, h) {
  const rand = mulberry(5),
    d = w / BAYS;
  stoneBase(c, w, h, rand);
  for (let j = 0; j < BAYS; j++) {
    const x = j * d;
    let g = c.createLinearGradient(x, 0, x + d, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.13, 'rgba(255,255,255,0.1)');
    g.addColorStop(0.2, 'rgba(96,64,34,0.5)');
    g.addColorStop(0.3, 'rgba(96,64,34,0)');
    g.addColorStop(0.72, 'rgba(96,64,34,0)');
    g.addColorStop(0.84, 'rgba(96,64,34,0.42)');
    g.addColorStop(1, 'rgba(255,255,255,0.3)');
    c.fillStyle = g;
    c.fillRect(x, 0, d, h);
    let n = 0;
    for (let y = h * 0.93; y > h * 0.13; y -= 25) {
      n++;
      if (n % 7 === 0) {
        // a tie of solid stone with a little moulding
        c.fillStyle = 'rgba(110,76,42,0.5)';
        c.fillRect(x + d * 0.18, y + 18, d * 0.66, 4);
        c.fillStyle = 'rgba(255,255,255,0.6)';
        c.fillRect(x + d * 0.18, y + 2, d * 0.66, 4);
        continue;
      }
      const u = x + d * 0.22,
        v = d * 0.58;
      g = c.createLinearGradient(0, y, 0, y + 17);
      g.addColorStop(0, '#2c1c12');
      g.addColorStop(1, '#5c4028');
      c.fillStyle = g;
      c.beginPath();
      c.roundRect(u, y, v, 17, 5);
      c.fill();
      // the louvre, lit along its lip
      c.fillStyle = 'rgba(255,238,206,0.92)';
      c.fillRect(u + 1, y + 16, v - 2, 5);
      c.fillStyle = 'rgba(150,108,66,0.6)';
      c.fillRect(u + 1, y + 21, v - 2, 2.4);
    }
    // glazed tiles under the pinnacle, a plain course at the foot
    for (let i = 0; i < 5; i++)
      for (let k = 0; k < 6; k++) {
        c.fillStyle = ['#d8452f', '#f0b92c', '#fff6e2', '#4a9660', '#fff6e2', '#e07a2c'][(i * 2 + k + j) % 6];
        c.fillRect(x + d * 0.2 + k * d * 0.1, h * 0.035 + i * 14, d * 0.08, 11);
      }
    c.fillStyle = 'rgba(110,76,42,0.4)';
    c.fillRect(x, h * 0.945, d, 5);
    c.fillRect(x, h * 0.115, d, 5);
  }
}

// The later towers: tall facets of pale stone pierced by triangular lights that
// point up and down in turn, set in lines like seams of leading.
function lantern(c, w, h) {
  const rand = mulberry(9),
    d = w / BAYS;
  stoneBase(c, w, h, rand);
  for (let j = 0; j < BAYS; j++) {
    const x = j * d;
    const g = c.createLinearGradient(x, 0, x + d, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.1, 'rgba(255,255,255,0.2)');
    g.addColorStop(0.17, 'rgba(120,88,56,0.4)');
    g.addColorStop(0.3, 'rgba(120,88,56,0)');
    g.addColorStop(0.75, 'rgba(120,88,56,0)');
    g.addColorStop(0.92, 'rgba(120,88,56,0.34)');
    g.addColorStop(1, 'rgba(255,255,255,0.5)');
    c.fillStyle = g;
    c.fillRect(x, 0, d, h);
    const m = x + d * 0.53,
      step = 68;
    for (let k = 0; k * step < h * 0.84; k++) {
      const y = h * 0.93 - k * step,
        up = k % 2 === 0,
        r = d * 0.25;
      const tri = (s, tone) => {
        c.fillStyle = tone;
        c.beginPath();
        c.moveTo(m - r * s, up ? y + 4 * s : y - 46 * s);
        c.lineTo(m + r * s, up ? y + 4 * s : y - 46 * s);
        c.lineTo(m, up ? y - 50 * s : y + 8 * s);
        c.fill();
      };
      tri(1.22, 'rgba(255,253,246,0.95)');
      tri(0.98, '#3a3a48');
      c.fillStyle = ['rgba(120,170,220,0.55)', 'rgba(236,180,90,0.5)', 'rgba(140,196,170,0.5)'][(k + j) % 3];
      c.fillRect(m - r * 0.5, y - 26, r, 5);
      c.fillStyle = 'rgba(130,98,64,0.34)';
      c.fillRect(x + d * 0.14, y + 15, d * 0.78, 2.5);
    }
  }
}

// Broken glazed tiles set in pale mortar.
function trencadis(c, w, h) {
  const rand = mulberry(1900);
  c.fillStyle = grey(0.66);
  c.fillRect(0, 0, w, h);
  const n = 30,
    s = w / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = (i + 0.5 + (rand() - 0.5) * 0.3) * s,
        y = (j + 0.5 + (rand() - 0.5) * 0.3) * s,
        k = 4 + Math.floor(rand() * 3),
        a = rand() * 6.3,
        roll = rand(),
        tone = roll < 0.72 ? grey(0.86 + rand() * 0.14) : roll < 0.84 ? '#d9b184' : roll < 0.93 ? '#9fc2dc' : '#e4c878';
      for (const u of [x - w, x, x + w])
        for (const v of [y - h, y, y + h]) {
          if (u < -s || u > w + s || v < -s || v > h + s) continue;
          c.fillStyle = tone;
          c.beginPath();
          for (let q = 0; q < k; q++) {
            const r = s * (0.5 + 0.12 * Math.sin(a * 7 + q * 5));
            c.lineTo(u + r * Math.cos(a + (q / k) * 6.283), v + r * Math.sin(a + (q / k) * 6.283));
          }
          c.fill();
          c.fillStyle = 'rgba(255,255,255,0.5)';
          c.fillRect(u - s * 0.2, v - s * 0.26, s * 0.28, s * 0.08);
        }
    }
}

// The city's pavement: hexagons with a flower or a spiral in relief.
function panot(c, w, h) {
  const rand = mulberry(77),
    n = 8,
    s = w / n;
  c.fillStyle = grey(0.7);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = i * s,
        y = j * s;
      c.fillStyle = grey(0.86 + rand() * 0.13);
      c.fillRect(x + 1.5, y + 1.5, s - 3, s - 3);
      c.strokeStyle = 'rgba(120,108,96,0.32)';
      c.lineWidth = 2.5;
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + Math.PI / 4;
        c.beginPath();
        c.ellipse(x + s / 2 + Math.cos(a) * s * 0.2, y + s / 2 + Math.sin(a) * s * 0.2, s * 0.17, s * 0.1, a, 0, 7);
        c.stroke();
      }
      c.beginPath();
      c.arc(x + s / 2, y + s / 2, s * 0.07, 0, 7);
      c.stroke();
    }
  blotches(c, w, h, rand, 24, 'rgba(120,104,90,0.14)', 30, 110);
}

// [painter, pixels, scene units across one tile, brightness, casts a shadow]
Object.assign(SKINS, {
  bcnBelfry: [belfry, 1024, 1, 1.14, true],
  bcnLantern: [lantern, 1024, 1, 1.14, true],
  bcnTrencadis: [trencadis, 512, 0.7, 1.12, false],
  bcnLime: [marble, 1024, 2.1, 1.02, false],
  bcnLeaf: [leaf, 512, 0.5, 1.5, false],
  bcnPanot: [panot, 512, 1.7, 1.08, false],
});
export const TOWER_BAYS = BAYS;
