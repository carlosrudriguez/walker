/**
 * Painted surfaces for the playing field of Rome, made once and kept: house and
 * palazzo fronts, clay tiles and fountain water. fieldState() is what the piazzas
 * and the town share while one field is being built. Uses kit.js and the mesh
 * builders in ./field-mesh.js.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { TAU, TexBake, Solid } from './field-mesh.js';

// Two rows of eight bays, painted nearly white so the wall colour comes from
// the vertex colours. Bottom row: a two-storey house. Top row: a palazzo.
function fieldFacadeTex() {
  return canvasTex(512, 256, (c, W, H) => {
    c.fillStyle = '#ece6da';
    c.fillRect(0, 0, W, H);
    const rng = mulberry(4242);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(90,50,20,0.06)';
      c.fillRect(rng() * W, rng() * H, 14 + rng() * 60, 4 + rng() * 22);
    }
    const SH = ['#5c7a60', '#6b7f5a', '#54707f', '#7c5a44', '#5c7a60'];
    const glass = () => (rng() < 0.16 ? '#f0c27a' : '#3a414d');
    const win = (cx, y, w, h, shut, open) => {
      c.fillStyle = '#fbf7ee';
      c.fillRect(cx - w / 2 - 3, y - 3, w + 6, h + 6);
      if (open) {
        c.fillStyle = glass();
        c.fillRect(cx - w / 2, y, w, h);
        c.fillStyle = 'rgba(255,255,255,0.16)';
        c.fillRect(cx - w / 2, y, w, h * 0.4);
        c.fillStyle = shut;
        c.fillRect(cx - w / 2 - 12, y - 1, 10, h + 2);
        c.fillRect(cx + w / 2 + 2, y - 1, 10, h + 2);
      } else {
        c.fillStyle = shut;
        c.fillRect(cx - w / 2, y, w, h);
        c.fillStyle = 'rgba(0,0,0,0.3)';
        c.fillRect(cx - 1, y, 2, h);
      }
      c.fillStyle = 'rgba(50,25,10,0.3)';
      c.fillRect(cx - w / 2 - 5, y + h + 3, w + 10, 3);
    };
    const arch = (cx, y0, w, h, fill) => {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(cx - w / 2, y0);
      c.lineTo(cx - w / 2, y0 - h + w / 2);
      c.arc(cx, y0 - h + w / 2, w / 2, Math.PI, 0);
      c.lineTo(cx + w / 2, y0);
      c.fill();
    };
    // ----- bottom row (canvas y 128..256): houses -----
    c.fillStyle = 'rgba(70,40,20,0.2)';
    c.fillRect(0, 244, W, 12);
    for (let k = 0; k < 8; k++) {
      const cx = k * 64 + 32;
      const shut = SH[(rng() * SH.length) | 0];
      win(cx, 146, 22, 38, shut, rng() < 0.62);
      const kind = rng();
      if (kind < 0.36) {
        arch(cx, 256, 34, 50, '#fbf7ee');
        arch(cx, 256, 26, 45, k % 2 ? '#5b4030' : '#3f4a3c');
        c.fillStyle = 'rgba(0,0,0,0.3)';
        c.fillRect(cx - 1, 214, 2, 42);
      } else if (kind < 0.6) {
        // a shop under an awning
        c.fillStyle = '#322a28';
        c.fillRect(cx - 24, 214, 48, 42);
        c.fillStyle = 'rgba(255,220,150,0.5)';
        c.fillRect(cx - 20, 220, 40, 22);
        c.fillStyle = ['#b9443a', '#3d7a58', '#e8dcc0', '#c98a3c'][(rng() * 4) | 0];
        c.fillRect(cx - 28, 204, 56, 12);
      } else {
        win(cx, 208, 20, 30, shut, rng() < 0.5);
      }
    }
    c.fillStyle = '#fbf7ee';
    c.fillRect(0, 194, W, 4);
    c.fillStyle = 'rgba(50,25,10,0.25)';
    c.fillRect(0, 198, W, 2);
    let g = c.createLinearGradient(0, 128, 0, 142);
    g.addColorStop(0, 'rgba(50,25,10,0.5)');
    g.addColorStop(1, 'rgba(50,25,10,0)');
    c.fillStyle = g;
    c.fillRect(0, 128, W, 14);
    // ----- top row (canvas y 0..128): a palazzo, rusticated below -----
    c.fillStyle = 'rgba(80,50,25,0.14)';
    c.fillRect(0, 86, W, 42);
    c.fillStyle = 'rgba(60,30,10,0.16)';
    for (let y = 94; y < 128; y += 9) c.fillRect(0, y, W, 2);
    for (let k = 0; k < 8; k++) {
      const cx = k * 64 + 32;
      const shut = SH[(rng() * SH.length) | 0];
      c.fillStyle = '#3a414d';
      c.fillRect(cx - 9, 13, 18, 13);
      win(cx, 40, 22, 34, shut, rng() < 0.7);
      c.fillStyle = '#fbf7ee';
      c.fillRect(cx - 17, 31, 34, 5);
      if (k % 4 === 1) {
        arch(cx, 128, 36, 40, '#fbf7ee');
        arch(cx, 128, 28, 36, '#4a3628');
      } else {
        arch(cx, 124, 24, 30, '#fbf7ee');
        arch(cx, 124, 18, 27, '#39333a');
      }
    }
    c.fillStyle = '#fbf7ee';
    c.fillRect(0, 82, W, 5);
    c.fillStyle = 'rgba(50,25,10,0.28)';
    c.fillRect(0, 87, W, 2);
    g = c.createLinearGradient(0, 0, 0, 12);
    g.addColorStop(0, 'rgba(50,25,10,0.55)');
    g.addColorStop(1, 'rgba(50,25,10,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, 12);
  });
}

// Roman pantiles: four rows of four, every tile its own shade.
function fieldTileTex() {
  return canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#e6ddd2';
    c.fillRect(0, 0, w, h);
    const rng = mulberry(77);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const v = rng();
        c.fillStyle = v > 0.5 ? `rgba(255,250,235,${(v - 0.5) * 0.45})` : `rgba(70,25,5,${(0.5 - v) * 0.32})`;
        c.fillRect(x * 32, y * 32, 32, 32);
      }
    }
    for (let x = 0; x < 4; x++) {
      const g = c.createLinearGradient(x * 32, 0, x * 32 + 32, 0);
      g.addColorStop(0, 'rgba(60,20,0,0.5)');
      g.addColorStop(0.28, 'rgba(255,245,225,0.2)');
      g.addColorStop(0.72, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(60,20,0,0.42)');
      c.fillStyle = g;
      c.fillRect(x * 32, 0, 32, h);
    }
    c.fillStyle = 'rgba(60,20,0,0.3)';
    for (let y = 0; y < 4; y++) c.fillRect(0, y * 32, w, 4);
  }, { repeat: [1, 1] });
}

function fountainWaterTex() {
  return canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#3fc4cc';
    c.fillRect(0, 0, w, h);
    const rng = mulberry(31337);
    for (let i = 0; i < 26; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 6 + rng() * 16;
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
        c.strokeStyle = `rgba(215,250,250,${0.25 + rng() * 0.4})`;
        c.lineWidth = 1.5 + rng() * 2;
        c.beginPath();
        c.ellipse(x + ox, y + oy, r, r * 0.55, rng() * 3, 0, TAU * (0.4 + rng() * 0.5));
        c.stroke();
      }
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(240,255,255,0.75)';
      c.fillRect(rng() * w, rng() * h, 3, 2);
    }
  }, { repeat: [1, 1] });
}

let FIELD_MATS = null;
export function fieldMats() {
  if (!FIELD_MATS) {
    FIELD_MATS = {
      walls: new THREE.MeshStandardMaterial({ map: fieldFacadeTex(), vertexColors: true, roughness: 0.92 }),
      roofs: new THREE.MeshStandardMaterial({ map: fieldTileTex(), vertexColors: true, roughness: 0.86 }),
      water: new THREE.MeshStandardMaterial({ map: fountainWaterTex(), roughness: 0.18, metalness: 0.05, emissive: new THREE.Color('#1f8f9a'), emissiveIntensity: 0.5 }),
    };
    FIELD_MATS.walls.map.wrapS = THREE.RepeatWrapping;
  }
  return FIELD_MATS;
}

// What feature() and field() share while one field is being built.
export function fieldState(ctx) {
  if (!ctx.rome) {
    ctx.rome = { ctx, d: ctx.field.d, solid: new Solid(), walls: new TexBake(), roofs: new TexBake(), water: new TexBake(), taken: new Set() };
  }
  return ctx.rome;
}
