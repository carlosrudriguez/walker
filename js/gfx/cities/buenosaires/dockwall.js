/**
 * The painted surfaces of Puerto Madero's dock in the playing field: the brick
 * and granite face of its wall, with weed at the waterline and iron mooring
 * rings, and the worn setts of the quays. One texture holds both, two units
 * wide. Uses canvasTex from kit.js; ./dock.js lays it out.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';

const PI = Math.PI;

// Puerto Madero's dock, two units wide, in one texture. Top half: the face of
// the dock wall, as tall as the drop from the quay to below the water:
// courses of old red brick between granite piers, a granite plinth stained
// green at the waterline, and an iron mooring ring with its rust streak.
// Bottom half: the paving of a quay, one row deep: worn brick setts between
// bands of granite along both edges.
let DOCK_WALL = null;
export function dockWallTex() {
  if (DOCK_WALL) return DOCK_WALL;
  DOCK_WALL = canvasTex(512, 256, (c, w) => {
    const h = 128;
    const rng = mulberry(77);
    quayPaving(c, w, rng);
    c.fillStyle = '#d6cfc4';
    c.fillRect(0, 0, w, h);
    // brick, English bond, darker and damper towards the water
    const top = 6;
    const plinth = 96;
    const ch = 9;
    for (let j = 0; top + j * ch < plinth; j++) {
      const y = top + j * ch;
      const bw = j % 2 ? 22 : 11;
      for (let x = -(j % 3) * 4; x < w; x += bw) {
        const v = rng();
        const damp = (y / plinth) * 0.25;
        const r = 168 - v * 40 - damp * 120;
        const g = 76 - v * 22 - damp * 50;
        const bl = 52 - v * 16 - damp * 30;
        c.fillStyle = `rgb(${r | 0},${g | 0},${bl | 0})`;
        c.fillRect(x + 1, y + 1, bw - 2, ch - 2);
        if (rng() < 0.15) {
          c.fillStyle = 'rgba(40,15,10,0.25)';
          c.fillRect(x + 1, y + 1, bw - 2, 2);
        }
      }
    }
    // granite piers every two units, and a capping course under the coping
    const granite = (x, y, gw, gh, k) => {
      const v = 150 + rng() * 30 - k;
      c.fillStyle = `rgb(${v | 0},${(v - 3) | 0},${(v - 8) | 0})`;
      c.fillRect(x + 1, y + 1, gw - 2, gh - 2);
      c.fillStyle = 'rgba(255,255,255,0.12)';
      c.fillRect(x + 1, y + 1, gw - 2, 2);
    };
    for (let i = 0; i < 6; i++) granite(-12, top + i * 15, 24 + (i % 2) * 8, 15, 0);
    for (let i = 0; i < 6; i++) granite(500 - (i % 2) * 8, top + i * 15, 24, 15, 0);
    for (let x = 0; x < w; x += 32) granite(x, 0, 32, top + 2, -10);
    // the granite plinth, wet and weedy at the waterline
    for (let x = -10; x < w; x += 40) granite(x, plinth, 40, 16, 20);
    for (let x = 6; x < w; x += 40) granite(x, plinth + 16, 40, 16, 50);
    const g = c.createLinearGradient(0, plinth + 6, 0, h);
    g.addColorStop(0, 'rgba(40,70,50,0)');
    g.addColorStop(0.45, 'rgba(46,82,52,0.55)');
    g.addColorStop(1, 'rgba(20,40,36,0.85)');
    c.fillStyle = g;
    c.fillRect(0, plinth, w, h - plinth);
    // weep holes with their stains
    for (const x of [140, 380]) {
      c.fillStyle = 'rgba(30,20,15,0.8)';
      c.fillRect(x, 70, 8, 6);
      c.fillStyle = 'rgba(60,70,50,0.25)';
      c.fillRect(x + 1, 76, 6, 20);
    }
    // mooring rings: an iron plate, the ring hanging from its eye, and rust below
    for (const x of [64, 320]) {
      c.fillStyle = 'rgba(120,60,30,0.3)';
      c.fillRect(x - 4, 30, 8, 60);
      c.fillStyle = '#2a2d31';
      c.fillRect(x - 9, 14, 18, 14);
      c.strokeStyle = '#1d2024';
      c.lineWidth = 3.5;
      c.beginPath();
      c.arc(x, 38, 11, 0, PI * 2);
      c.stroke();
      c.strokeStyle = 'rgba(200,200,200,0.35)';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, 38, 11, PI * 1.1, PI * 1.6);
      c.stroke();
    }
  });
  DOCK_WALL.wrapS = THREE.RepeatWrapping;
  return DOCK_WALL;
}

function quayPaving(c, w, rng) {
  c.save();
  c.translate(0, 128);
  c.fillStyle = '#9c7f70';
  c.fillRect(0, 0, w, 128);
  // brick setts in stretcher bond, running along the quay
  for (let j = 0; j < 13; j++) {
    const y = 15 + j * 7.6;
    for (let x = -(j % 2) * 9; x < w; x += 18) {
      const v = rng();
      const r = 184 - v * 34;
      const g = 140 - v * 30;
      const bl = 120 - v * 26;
      c.fillStyle = `rgb(${r | 0},${g | 0},${bl | 0})`;
      c.fillRect(x + 1, y + 0.8, 16, 6);
    }
  }
  // granite bands along both edges
  for (const y of [0, 114]) {
    for (let x = (y ? 10 : 0) - 20; x < w; x += 26) {
      const v = 168 + rng() * 26;
      c.fillStyle = `rgb(${v | 0},${(v - 4) | 0},${(v - 9) | 0})`;
      c.fillRect(x + 1, y + 1, 24, 12);
    }
  }
  // wear and stains
  for (let i = 0; i < 260; i++) {
    c.fillStyle = rng() > 0.5 ? 'rgba(255,240,225,0.08)' : 'rgba(60,35,25,0.08)';
    c.beginPath();
    c.arc(rng() * w, 14 + rng() * 100, 2 + rng() * 6, 0, PI * 2);
    c.fill();
  }
  c.restore();
}
