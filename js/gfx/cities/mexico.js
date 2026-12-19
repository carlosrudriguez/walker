// Mexico City at sunset.
// The band, west to east as in the city: Chapultepec Castle on its wooded hill
// above the lake, Torre Reforma and Torre BBVA, the Palacio de Bellas Artes,
// the Torre Latinoamericana and the Zocalo with its giant flag, the Cathedral
// and the Palacio Nacional, then the Monumento a la Revolucion on the Plaza de
// la Republica; the volcanoes behind.
// The field is Paseo de la Reforma: jacarandas in bloom along the far pavement,
// green cycle lanes, garden walks, the Metrobus lane and the planted central
// reservation, crossed only at the glorietas of the Diana, the Angel and the Palma.

import { THREE, Bake, G, PROPS, canvasTex, flag, mulberry } from '../kit.js';
import { PAVE_H } from '../ground.js';
import { CENTER } from '../../world.js';
import { language, t } from '../../i18n.js';

const Y0 = PAVE_H;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- palette

const MARBLE = '#f4eee0';
const MARBLE_LO = '#cdbfa6';
const CANTERA = '#d8c39c'; // warm grey-pink building stone
const CANTERA_HI = '#f0e0bf';
const TEZONTLE = '#96483c'; // dark red volcanic stone of the old centre
const ROOF_RED = '#a9553e'; // red waterproofed flat roofs
const BRONZE = '#4f4636';
const GOLD = '#e8a624';
const GOLD_HI = '#ffe58c';
const IRON = '#27303a';
const PAPEL = ['#e6398b', '#f6c81f', '#2fa7d8', '#3fae5a', '#f07f2a', '#8a5bd1', '#e8423a'];

// ---------------------------------------------------------------- facade atlas
// One texture holds every kind of window cell. Walls are built one quad per
// window, so every facade in the city shares a single material.

const CELL = 128;
const AC = 8;
const AR = 8;

function winPath(c, x0, x1, y0, y1, rise) {
  c.beginPath();
  c.moveTo(x0, y1);
  c.lineTo(x0, y0 + rise);
  c.quadraticCurveTo((x0 + x1) / 2, y0 - rise * 0.55, x1, y0 + rise);
  c.lineTo(x1, y1);
  c.closePath();
}

function glassFill(c, y0, y1, lit, glass, warm) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  if (lit) {
    g.addColorStop(0, warm || '#ffe2a0');
    g.addColorStop(1, '#f7a94e');
  } else {
    g.addColorStop(0, glass[1]);
    g.addColorStop(1, glass[0]);
  }
  return g;
}

function stoneBg(c, p) {
  c.fillStyle = p.wall;
  c.fillRect(0, 0, CELL, CELL);
  const g = c.createLinearGradient(0, 0, 0, CELL);
  g.addColorStop(0, 'rgba(255,255,255,0.07)');
  g.addColorStop(1, 'rgba(0,0,0,0.07)');
  c.fillStyle = g;
  c.fillRect(0, 0, CELL, CELL);
  c.fillStyle = p.joint;
  for (let k = 0; k < 4; k++) {
    c.fillRect(0, 10 + k * 30, CELL, 2);
    for (let x = (k % 2) * 16; x < CELL; x += 32) c.fillRect(x, 10 + k * 30, 2, 30);
  }
  // floor band
  c.fillStyle = p.trim;
  c.fillRect(0, 0, CELL, 8);
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.fillRect(0, 8, CELL, 3);
}

function stoneWin(p, lit) {
  return (c, e) => {
    if (!e) {
      stoneBg(c, p);
      c.fillStyle = 'rgba(0,0,0,0.18)';
      winPath(c, 33, 99, 24, 108, 14);
      c.fill();
      c.fillStyle = p.trim;
      winPath(c, 30, 96, 22, 106, 14);
      c.fill();
      c.fillRect(56, 14, 14, 14); // keystone
    }
    if (!e || lit) {
      c.fillStyle = glassFill(c, 28, 104, lit, p.glass);
      winPath(c, 38, 88, 30, 104, 11);
      c.fill();
    }
    if (lit && !e) {
      c.fillStyle = 'rgba(190,90,60,0.35)'; // a curtain
      c.fillRect(38, 40, 13, 64);
    }
    c.fillStyle = e ? '#000' : p.frame;
    c.fillRect(61, 30, 4, 74);
    c.fillRect(38, 58, 50, 3);
    // little iron balcony
    c.fillStyle = e ? '#000' : p.trim;
    c.fillRect(22, 106, 82, 7);
    c.fillStyle = e ? '#000' : '#2a2422';
    c.fillRect(24, 84, 78, 3);
    for (let x = 25; x < 102; x += 7) c.fillRect(x, 84, 2, 22);
  };
}

function stoneDoor(p, shop, awn) {
  return (c, e) => {
    if (!e) {
      stoneBg(c, p);
      c.fillStyle = p.base;
      c.fillRect(0, 108, CELL, 20);
    }
    if (shop) {
      if (!e) {
        c.fillStyle = p.trim;
        c.fillRect(10, 34, 108, 86);
      }
      const g = c.createLinearGradient(0, 40, 0, 118);
      g.addColorStop(0, '#ffd98a');
      g.addColorStop(1, '#f09a48');
      c.fillStyle = g;
      c.fillRect(16, 40, 96, 78);
      c.fillStyle = e ? '#000' : '#3a2c26';
      c.fillRect(62, 40, 4, 78);
      c.fillRect(16, 98, 96, 4);
      c.fillStyle = e ? 'rgba(0,0,0,0.5)' : 'rgba(60,30,20,0.45)';
      c.fillRect(24, 70, 30, 28); // goods in the window
      c.fillRect(74, 78, 28, 20);
      if (!e) {
        for (let k = 0; k < 9; k++) {
          c.fillStyle = k % 2 ? '#f6efe0' : awn;
          c.fillRect(6 + k * 13, 22, 13, 22);
        }
        c.fillStyle = 'rgba(0,0,0,0.25)';
        c.fillRect(6, 44, 117, 4);
      } else {
        c.fillStyle = '#000';
        c.fillRect(6, 22, 117, 26);
      }
    } else {
      if (!e) {
        c.fillStyle = p.trim;
        winPath(c, 28, 100, 22, 128, 26);
        c.fill();
        c.fillStyle = '#3d2a20';
        winPath(c, 36, 92, 30, 128, 22);
        c.fill();
        c.fillStyle = '#58402e';
        c.fillRect(40, 64, 22, 60);
        c.fillRect(66, 64, 22, 60);
      }
      // fanlight
      c.fillStyle = '#f5b560';
      winPath(c, 40, 88, 34, 58, 16);
      c.fill();
      c.fillStyle = e ? '#000' : '#3d2a20';
      c.fillRect(62, 30, 4, 30);
    }
  };
}

function glassCell(p, litL, litR) {
  return (c, e) => {
    if (!e) {
      c.fillStyle = p.mullion;
      c.fillRect(0, 0, CELL, CELL);
      c.fillStyle = p.spandrel;
      c.fillRect(0, 96, CELL, 32);
      c.fillStyle = 'rgba(255,255,255,0.12)';
      c.fillRect(0, 96, CELL, 3);
    }
    for (let k = 0; k < 2; k++) {
      const lit = k ? litR : litL;
      if (e && !lit) continue;
      c.fillStyle = glassFill(c, 6, 92, lit, p.glass, '#fff0c0');
      c.fillRect(5 + k * 64, 6, 54, 86);
      if (!e && !lit) {
        c.fillStyle = 'rgba(255,255,255,0.10)';
        c.beginPath();
        c.moveTo(5 + k * 64, 6);
        c.lineTo(40 + k * 64, 6);
        c.lineTo(5 + k * 64, 60);
        c.fill();
      }
    }
  };
}

// Torre Latinoamericana: aluminium spandrel bands under blue glass
function latinoCell(lit) {
  return (c, e) => {
    if (!e) {
      const g = c.createLinearGradient(0, 70, 0, 128);
      g.addColorStop(0, '#eef2f4');
      g.addColorStop(0.5, '#c2ccd3');
      g.addColorStop(1, '#98a5af');
      c.fillStyle = g;
      c.fillRect(0, 0, CELL, CELL);
      c.fillStyle = 'rgba(40,60,80,0.35)';
      c.fillRect(0, 124, CELL, 4);
    }
    for (let k = 0; k < 2; k++) {
      const on = lit === 3 || lit === k + 1;
      if (e && !on) continue;
      c.fillStyle = glassFill(c, 4, 72, on, ['#2f5f86', '#6fa3c4'], '#fff3cf');
      c.fillRect(5 + k * 64, 5, 54, 66);
    }
    if (!e) {
      c.fillStyle = 'rgba(255,255,255,0.75)';
      c.fillRect(0, 0, 4, 76);
      c.fillRect(60, 0, 8, 76);
      c.fillRect(124, 0, 4, 76);
    }
  };
}

function marbleCell(lit, small) {
  return (c, e) => {
    if (!e) {
      c.fillStyle = '#efe7d6';
      c.fillRect(0, 0, CELL, CELL);
      c.fillStyle = 'rgba(120,100,70,0.10)';
      for (let y = 20; y < CELL; y += 27) c.fillRect(0, y, CELL, 2);
      c.fillStyle = '#fbf7ec';
      c.fillRect(0, 0, CELL, 9);
      c.fillStyle = 'rgba(90,70,40,0.25)';
      c.fillRect(0, 9, CELL, 3);
      c.fillStyle = '#d9cfba';
      if (small) c.fillRect(34, 32, 60, 68);
      else {
        winPath(c, 30, 98, 22, 120, 30);
        c.fill();
      }
    }
    if (!e || lit) {
      c.fillStyle = glassFill(c, 30, 116, lit, ['#2b3a3a', '#54686a']);
      if (small) c.fillRect(40, 38, 48, 56);
      else {
        winPath(c, 37, 91, 30, 116, 26);
        c.fill();
      }
    }
    c.fillStyle = e ? '#000' : '#6c5a38';
    c.fillRect(62, small ? 38 : 26, 4, small ? 56 : 90);
    if (!small) {
      c.fillRect(37, 52, 54, 3);
      c.fillRect(37, 84, 54, 3);
    } else c.fillRect(40, 64, 48, 3);
  };
}

const STONE_PAL = {
  cr: { wall: '#dcc9a4', trim: '#f3e6c8', joint: 'rgba(110,80,40,0.10)', glass: ['#35404e', '#5d6f84'], frame: '#efe6d2', base: '#b3a283' },
  tz: { wall: '#9b4a3d', trim: '#dccbb0', joint: 'rgba(40,10,10,0.16)', glass: ['#2e3644', '#55667c'], frame: '#e9dcc4', base: '#8b8171' },
  oc: { wall: '#e0a568', trim: '#f6e7c9', joint: 'rgba(110,60,20,0.12)', glass: ['#35404e', '#5d6f84'], frame: '#f3ead6', base: '#b08f6a' },
};
const GLASS_PAL = {
  ga: { mullion: '#27384a', spandrel: '#22455e', glass: ['#2f6482', '#8cc0cf'] },
  gb: { mullion: '#3b2f33', spandrel: '#5b3d3a', glass: ['#6e4a52', '#f0a274'] }, // glass that mirrors the sunset
  gc: { mullion: '#2a2f3d', spandrel: '#2f3554', glass: ['#3d4a80', '#b890b8'] },
};

function makeAtlas() {
  const defs = [];
  const idx = {};
  const reg = (name, draw) => {
    idx[name] = defs.length;
    defs.push(draw);
  };
  for (const [k, p] of Object.entries(STONE_PAL)) {
    reg(`${k}0`, stoneWin(p, false));
    reg(`${k}1`, stoneWin(p, true));
    reg(`${k}d`, stoneDoor(p, false));
    reg(`${k}s`, stoneDoor(p, true, '#d6453a'));
    reg(`${k}t`, stoneDoor(p, true, '#2f9c8a'));
  }
  for (const [k, p] of Object.entries(GLASS_PAL)) {
    reg(`${k}0`, glassCell(p, false, false));
    reg(`${k}1`, glassCell(p, true, false));
    reg(`${k}2`, glassCell(p, false, true));
    reg(`${k}3`, glassCell(p, true, true));
  }
  for (let k = 0; k < 4; k++) reg(`la${k}`, latinoCell(k));
  reg('ma0', marbleCell(false, false));
  reg('ma1', marbleCell(true, false));
  reg('mb0', marbleCell(false, true));
  reg('mb1', marbleCell(true, true));
  const paint = (c, e) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, CELL * AC, CELL * AR);
    defs.forEach((draw, i) => {
      c.save();
      c.translate((i % AC) * CELL, Math.floor(i / AC) * CELL);
      c.beginPath();
      c.rect(0, 0, CELL, CELL);
      c.clip();
      draw(c, e);
      c.restore();
    });
  };
  const map = canvasTex(CELL * AC, CELL * AR, (c) => paint(c, false));
  const emissiveMap = canvasTex(CELL * AC, CELL * AR, (c) => paint(c, true));
  return { map, emissiveMap, idx };
}

// Collects textured wall quads.
class Walls {
  constructor(idx) {
    this.idx = idx;
    this.pos = [];
    this.nor = [];
    this.uv = [];
  }

  quad(ax, ay, az, bx, by, bz, h, nx, nz, name) {
    const f = this.xf; // optional uniform scale and move, for scaled-down heroes
    if (f) {
      ax = f.x + ax * f.s; ay = f.y + ay * f.s; az = f.z + az * f.s;
      bx = f.x + bx * f.s; by = f.y + by * f.s; bz = f.z + bz * f.s;
      h *= f.s;
    }
    const i = this.idx[name] || 0;
    const m = 0.035;
    const u0 = ((i % AC) + m) / AC;
    const u1 = ((i % AC) + 1 - m) / AC;
    const v1 = 1 - (Math.floor(i / AC) + m) / AR;
    const v0 = 1 - (Math.floor(i / AC) + 1 - m) / AR;
    this.pos.push(ax, ay, az, bx, by, bz, bx, by + h, bz, ax, ay, az, bx, by + h, bz, ax, ay + h, az);
    for (let k = 0; k < 6; k++) this.nor.push(nx, 0, nz);
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }

  // Front, left and right walls of a box standing on y. rows: floor heights
  // from the ground up. pick(face, i, j) names the cell for column i, floor j.
  box(cx, y, cz, w, d, rows, nu, nd, pick, faces = 'flr') {
    const xl = cx - w / 2;
    const xr = cx + w / 2;
    const zf = cz + d / 2;
    const zb = cz - d / 2;
    const cw = w / nu;
    const cd = d / nd;
    let yy = y;
    rows.forEach((h, j) => {
      if (faces.includes('f')) for (let i = 0; i < nu; i++) this.quad(xl + i * cw, yy, zf, xl + (i + 1) * cw, yy, zf, h, 0, 1, pick('f', i, j));
      if (faces.includes('r')) for (let i = 0; i < nd; i++) this.quad(xr, yy, zf - i * cd, xr, yy, zf - (i + 1) * cd, h, 1, 0, pick('r', i, j));
      if (faces.includes('l')) for (let i = 0; i < nd; i++) this.quad(xl, yy, zb + i * cd, xl, yy, zb + (i + 1) * cd, h, -1, 0, pick('l', i, j));
      yy += h;
    });
  }

  build(atlas) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    const mat = new THREE.MeshStandardMaterial({
      map: atlas.map,
      emissiveMap: atlas.emissiveMap,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 1.35,
      roughness: 0.82,
      metalness: 0.02,
    });
    mat.shadowSide = THREE.DoubleSide;
    const mesh = new THREE.Mesh(g, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// ---------------------------------------------------------------- small props

// black rooftop water tank, the signature of the Mexico City skyline
function waterTank(b, x, y, z, s = 1) {
  b.add(G.box(0.15 * s, 0.05 * s, 0.15 * s, { base: true }), '#8d877c', { at: [x, y, z] });
  b.add(G.cyl(0.062 * s, 0.07 * s, 0.13 * s, 10, { base: true }), '#1f2226', { at: [x, y + 0.05 * s, z], to: '#3a3f46' });
  b.add(G.dome(0.062 * s, 10, 4), '#33383f', { at: [x, y + 0.18 * s, z], scale: [1, 0.55, 1] });
  b.add(G.cyl(0.02 * s, 0.02 * s, 0.02 * s, 6, { base: true }), '#15171a', { at: [x, y + 0.21 * s, z] });
}

function roofClutter(b, rng, x, y, z, w, d, o = {}) {
  const n = o.tanks === undefined ? 1 + Math.floor(rng() * 3) : o.tanks;
  for (let i = 0; i < n; i++) {
    waterTank(b, x + (rng() - 0.5) * (w - 0.4), y, z + (rng() - 0.5) * (d - 0.4), 0.9 + rng() * 0.35);
  }
  // stair bulkhead
  const bx = x + (rng() - 0.5) * (w - 0.7);
  const bz = z - d * 0.18 + (rng() - 0.5) * 0.2;
  b.add(G.box(0.34, 0.22, 0.3, { base: true }), o.wall || CANTERA, { at: [bx, y, bz], to: o.wallHi || CANTERA_HI });
  b.add(G.box(0.38, 0.03, 0.34, { base: true }), '#8f4835', { at: [bx, y + 0.22, bz] });
  b.add(G.box(0.08, 0.14, 0.01), '#4a3a30', { at: [bx - 0.05, y + 0.08, bz + 0.151] });
  // washing line with a few bright cloths
  if (rng() < 0.6 && w > 1.2) {
    const lx = x + (rng() - 0.5) * (w - 1.1);
    const lz = z + d * 0.22;
    for (const dx of [-0.32, 0.32]) b.add(G.cyl(0.008, 0.008, 0.22, 4, { base: true }), '#3a3a3a', { at: [lx + dx, y, lz] });
    b.add(G.box(0.64, 0.005, 0.005), '#3a3a3a', { at: [lx, y + 0.21, lz] });
    for (let k = 0; k < 4; k++) {
      b.add(G.box(0.09, 0.1, 0.008), ['#f4f1ea', PAPEL[2], PAPEL[0], '#f4f1ea', PAPEL[1]][Math.floor(rng() * 5)], { at: [lx - 0.22 + k * 0.15, y + 0.155, lz] });
    }
  }
  // satellite dish
  if (rng() < 0.55) {
    const sx = x + (rng() - 0.5) * (w - 0.3);
    const sz = z + (rng() - 0.5) * (d - 0.3);
    b.add(G.cyl(0.008, 0.008, 0.1, 4, { base: true }), '#555a60', { at: [sx, y, sz] });
    b.add(G.dome(0.06, 8, 3), '#d9dcdc', { at: [sx, y + 0.12, sz], rot: [1.9, 0.6, 0], scale: [1, 0.45, 1] });
  }
}

// An older stone building with shops, balconies, cornice and a red flat roof.
function stoneBlock(b, W, rng, o) {
  const { x, z, w, d, floors, k } = o;
  const p = STONE_PAL[k];
  const lit = o.lit === undefined ? 0.34 : o.lit;
  const gh = 0.4;
  const fh = 0.33;
  const nu = Math.max(2, Math.round(w / 0.3));
  const nd = Math.max(2, Math.round(d / 0.3));
  const rows = [gh];
  for (let i = 0; i < floors; i++) rows.push(fh);
  const H = gh + floors * fh;
  const y = Y0 + 0.05;
  b.add(G.box(w + 0.09, 0.07, d + 0.09, { base: true }), p.base, { at: [x, Y0, z] });
  b.add(G.box(w - 0.03, H, d - 0.03, { base: true }), p.wall, { at: [x, y, z] });
  W.box(x, y, z, w, d, rows, nu, nd, (face, i, j) => {
    if (j === 0) {
      if (face === 'f') return rng() < 0.6 ? (rng() < 0.5 ? `${k}s` : `${k}t`) : `${k}d`;
      return rng() < 0.3 ? `${k}s` : `${k}d`;
    }
    return rng() < lit ? `${k}1` : `${k}0`;
  });
  const top = y + H;
  // string course over the shops, quoins, cornice
  b.add(G.box(w + 0.06, 0.035, d + 0.06), p.trim, { at: [x, y + gh, z] });
  for (const sx of [-1, 1]) {
    b.add(G.box(0.07, H, 0.07, { base: true }), p.trim, { at: [x + sx * (w / 2 - 0.02), y, z + d / 2 - 0.02] });
  }
  b.add(G.box(w + 0.08, 0.04, d + 0.08, { base: true }), p.frame, { at: [x, top - 0.02, z] });
  b.add(G.box(w + 0.17, 0.05, d + 0.17, { base: true }), p.trim, { at: [x, top + 0.02, z] });
  // parapet and roof
  const ph = 0.1;
  const py = top + 0.07;
  b.add(G.box(w, ph, 0.05, { base: true }), p.wall, { at: [x, py, z + d / 2 - 0.025], to: p.trim });
  b.add(G.box(w, ph, 0.05, { base: true }), p.wall, { at: [x, py, z - d / 2 + 0.025], to: p.trim });
  b.add(G.box(0.05, ph, d - 0.1, { base: true }), p.wall, { at: [x - w / 2 + 0.025, py, z], to: p.trim });
  b.add(G.box(0.05, ph, d - 0.1, { base: true }), p.wall, { at: [x + w / 2 - 0.025, py, z], to: p.trim });
  b.add(G.box(w - 0.08, 0.03, d - 0.08, { base: true }), ROOF_RED, { at: [x, py, z] });
  const ry = py + 0.03;
  if (o.pediment) {
    b.add(G.extrude([[-0.5, 0], [0.5, 0], [0.5, 0.06], [0, 0.3], [-0.5, 0.06]], 0.08), p.trim, { at: [x, py, z + d / 2 - 0.02] });
    b.add(G.cyl(0.07, 0.07, 0.02, 12), '#3b3f46', { at: [x, py + 0.14, z + d / 2 + 0.025], rot: [Math.PI / 2, 0, 0] });
  }
  if (o.turret) {
    const tx = x + o.turret * (w / 2 - 0.22);
    const tz = z + d / 2 - 0.22;
    b.add(G.cyl(0.2, 0.2, 0.22, 10, { base: true }), p.trim, { at: [tx, py, tz], to: '#fff6e0' });
    b.add(G.lathe([[0.22, 0], [0.2, 0.06], [0.13, 0.2], [0.04, 0.28], [0.03, 0.34], [0, 0.36]], 10), '#3f4a52', { at: [tx, py + 0.22, tz], to: '#74858e' });
    b.add(G.sphere(0.03, 8, 6), GOLD, { at: [tx, py + 0.6, tz], mat: 'metal' });
  }
  roofClutter(b, rng, x, ry, z, w, d, { wall: p.wall, wallHi: p.trim, tanks: o.tanks });
  // awnings over a couple of shop fronts
  if (o.awnings !== false) {
    const cw = w / nu;
    for (let i = 0; i < nu; i++) {
      if (rng() < 0.4) {
        b.add(G.box(cw * 0.86, 0.02, 0.16), [PAPEL[0], '#f1e6cf', PAPEL[4], '#2f9c8a'][Math.floor(rng() * 4)], {
          at: [x - w / 2 + (i + 0.5) * cw, y + gh - 0.1, z + d / 2 + 0.07],
          rot: [0.5, 0, 0],
        });
      }
    }
  }
  return top;
}

// A modern Reforma tower.
function glassTower(b, W, rng, o) {
  const { x, z, w, d, h, k } = o;
  const p = GLASS_PAL[k];
  const lit = o.lit === undefined ? 0.3 : o.lit;
  const ch = 0.19;
  const nv = Math.round(h / ch);
  const nu = Math.max(2, Math.round(w / 0.27));
  const nd = Math.max(2, Math.round(d / 0.27));
  const y = Y0 + 0.3;
  const stone = '#b9b2a6';
  // podium
  b.add(G.box(w + 0.16, 0.3, d + 0.16, { base: true }), '#8b8780', { at: [x, Y0, z], to: stone });
  b.add(G.box(w + 0.22, 0.03, d + 0.22, { base: true }), '#d8d2c6', { at: [x, Y0 + 0.3, z] });
  b.add(G.box(w * 0.5, 0.2, 0.02), '#ffcf86', { at: [x, Y0 + 0.14, z + d / 2 + 0.085], mat: 'glow' });
  b.add(G.box(w - 0.03, nv * ch, d - 0.03, { base: true }), p.mullion, { at: [x, y, z] });
  const rows = [];
  for (let i = 0; i < nv; i++) rows.push(ch);
  W.box(x, y, z, w, d, rows, nu, nd, () => {
    const r = rng();
    return r < lit * 0.4 ? `${k}3` : r < lit * 0.7 ? `${k}1` : r < lit ? `${k}2` : `${k}0`;
  });
  const top = y + nv * ch;
  // corner fins
  for (const sx of [-1, 1]) {
    b.add(G.box(0.04, nv * ch + 0.08, 0.04, { base: true }), '#cfd6da', { at: [x + sx * (w / 2), y, z + d / 2], mat: 'metal' });
  }
  // crown
  b.add(G.box(w + 0.05, 0.07, d + 0.05, { base: true }), '#dfe4e6', { at: [x, top, z], mat: 'metal' });
  const style = o.crown || 0;
  if (style === 0) {
    b.add(G.box(w * 0.6, 0.2, d * 0.6, { base: true }), '#59636e', { at: [x, top + 0.07, z], to: '#8c98a3' });
    b.add(G.box(w * 0.66, 0.025, d * 0.66, { base: true }), '#dfe4e6', { at: [x, top + 0.27, z], mat: 'metal' });
    b.add(G.cyl(0.008, 0.016, 0.5, 5, { base: true }), '#d5dade', { at: [x + w * 0.15, top + 0.29, z], mat: 'metal' });
    b.add(G.sphere(0.03, 6, 5), '#ff4a3a', { at: [x + w * 0.15, top + 0.8, z], mat: 'glow' });
  } else if (style === 1) {
    // sloped glass crown
    b.add(G.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, 0.14], [-w / 2, 0.5]], d), p.glass[0], { at: [x, top + 0.07, z], mat: 'glass', to: p.glass[1] });
    b.add(G.box(0.03, 0.03, d + 0.03), '#dfe4e6', { at: [x - w / 2, top + 0.57, z], mat: 'metal' });
  } else {
    // helipad and plant
    b.add(G.cyl(w * 0.34, w * 0.34, 0.04, 16, { base: true }), '#4c535b', { at: [x - w * 0.08, top + 0.1, z] });
    b.add(G.torus(w * 0.26, 0.012, 4, 16), '#f6c81f', { at: [x - w * 0.08, top + 0.142, z], rot: [Math.PI / 2, 0, 0] });
    b.add(G.box(w * 0.26, 0.16, d * 0.4, { base: true }), '#707a84', { at: [x + w * 0.33, top + 0.07, z - d * 0.2] });
    waterTank(b, x + w * 0.33, top + 0.07, z + d * 0.28, 1.2);
  }
  return top;
}

// A jacaranda in bloom. `fall` keeps the fallen blossom to a bed:
// { rx, rz, y } is the half size of the bed and the height of its top.
function jacaranda(b, x, z, s, rng, y = Y0, fall = null) {
  const trunk = '#4b3a31';
  b.add(G.cyl(0.04 * s, 0.065 * s, 0.6 * s, 6, { base: true }), trunk, { at: [x, y, z], rot: [0, 0, 0.05] });
  b.add(G.cyl(0.02 * s, 0.035 * s, 0.4 * s, 5, { base: true }), trunk, { at: [x, y + 0.42 * s, z], rot: [0, 0, 0.75] });
  b.add(G.cyl(0.02 * s, 0.035 * s, 0.4 * s, 5, { base: true }), trunk, { at: [x, y + 0.45 * s, z], rot: [0.3, 0, -0.7] });
  const blobs = [
    [0, 0.98, 0, 0.4, 0],
    [-0.36, 0.84, 0.05, 0.3, 1],
    [0.36, 0.86, -0.04, 0.31, 2],
    [0.08, 0.86, 0.3, 0.27, 1],
    [-0.06, 0.88, -0.3, 0.27, 2],
    [0.22, 1.08, 0.1, 0.22, 0],
  ];
  const lo = ['#6f47ad', '#7d52bb', '#6a45a6'];
  const hi = ['#c9a4f2', '#d7b4f7', '#b98fe6'];
  for (const [dx, dy, dz, r, c] of blobs) {
    b.add(G.ico(r * s, 1), lo[c], {
      at: [x + dx * s, y + dy * s, z + dz * s],
      rot: [rng() * 3, rng() * 3, 0],
      scale: [1, 0.66, 1],
      to: hi[c],
      mat: 'flat',
    });
  }
  // fallen blossom
  for (let i = 0; i < 9; i++) {
    const a = rng() * TAU;
    if (fall) {
      const k = 0.2 + rng() * 0.8;
      b.add(G.cyl(0.03, 0.03, 0.006, 4, { base: true }), i % 2 ? '#b58ae6' : '#9a6fd4', { at: [x + Math.cos(a) * k * fall.rx, fall.y, z + Math.sin(a) * k * fall.rz] });
      continue;
    }
    const r = (0.15 + rng() * 0.5) * s;
    b.add(G.cyl(0.035, 0.035, 0.006, 5, { base: true }), i % 2 ? '#b58ae6' : '#9a6fd4', { at: [x + Math.cos(a) * r, y + 0.002, z + Math.sin(a) * r * 0.8] });
  }
}

// A young jacaranda of the central reservation, its crown kept low and round
// so that the lanes behind stay in view: none of it is more than 0.4 above the
// pavement. A few of its petals lie on the bed.
function youngJacaranda(b, x, y, z, rng, fall) {
  const top = PAVE_H + 0.4;
  const cy = Math.min(y + 0.25, top - 0.1);
  b.add(G.cyl(0.014, 0.022, cy - y, 5, { base: true }), '#4b3a31', { at: [x, y, z], rot: [0, 0, 0.04] });
  // a wide, flat crown that spreads over the hedges either side
  const blobs = [[0, 0.01, 0, 0.17, 0], [-0.16, -0.02, 0.03, 0.12, 1], [0.16, -0.01, -0.03, 0.12, 2], [0.04, -0.02, 0.12, 0.11, 1], [-0.04, -0.02, -0.12, 0.11, 2]];
  const lo = ['#5f3c9e', '#6c45ad', '#5a3a96'];
  const hi = ['#bb93ee', '#c9a2f4', '#ab84e0'];
  for (const [dx, dy, dz, r, c] of blobs) {
    // turned about the upright only, so that the squashed crown stays low
    b.add(G.ico(r, 0), lo[c], { at: [x + dx, cy + dy, z + dz], rot: [0, rng() * 3, 0], scale: [1, 0.52, 1], to: hi[c], mat: 'flat' });
  }
  for (let i = 0; i < 6; i++) {
    const a = rng() * TAU;
    const k = 0.3 + rng() * 0.7;
    b.add(G.cyl(0.025, 0.025, 0.005, 4, { base: true }), i % 2 ? '#b58ae6' : '#9a6fd4', { at: [x + Math.cos(a) * k * fall.rx, fall.y, z + Math.sin(a) * k * fall.rz] });
  }
}

function ash(b, x, z, s, rng, y = Y0) {
  b.add(G.cyl(0.04 * s, 0.07 * s, 0.7 * s, 6, { base: true }), '#5a4333', { at: [x, y, z] });
  const blobs = [
    [0, 1.02, 0, 0.42],
    [-0.26, 0.82, 0.08, 0.3],
    [0.27, 0.86, -0.05, 0.31],
    [0.03, 0.8, 0.26, 0.26],
    [0.05, 1.3, 0.02, 0.26],
  ];
  for (const [dx, dy, dz, r] of blobs) {
    b.add(G.ico(r * s, 1), '#2f6b3d', { at: [x + dx * s, y + dy * s, z + dz * s], rot: [rng() * 3, rng() * 3, 0], scale: [1, 0.9, 1], to: '#9cc257', mat: 'flat' });
  }
}

// Reforma's cast-iron lamp standard: fluted post, scrolled arms, three globes.
function lampPost(b, x, z, o = {}) {
  const y = o.y === undefined ? Y0 : o.y;
  const h = o.h || 1.08;
  const c = '#2a3138';
  b.add(G.cyl(0.05, 0.075, 0.07, 8, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.032, 0.045, 0.16, 8, { base: true }), c, { at: [x, y + 0.07, z], mat: 'metal' });
  b.add(G.sphere(0.04, 8, 6), c, { at: [x, y + 0.25, z], mat: 'metal', scale: [1, 0.6, 1] });
  b.add(G.cyl(0.016, 0.024, h - 0.25, 6, { base: true }), c, { at: [x, y + 0.25, z], mat: 'metal' });
  b.add(G.sphere(0.03, 8, 6), c, { at: [x, y + h - 0.2, z], mat: 'metal' });
  for (const sx of [-1, 1]) {
    b.add(G.torus(0.075, 0.011, 5, 10, Math.PI), c, { at: [x + sx * 0.075, y + h - 0.2, z], rot: [Math.PI, 0, 0], mat: 'metal' });
    b.add(G.cyl(0.03, 0.018, 0.03, 6, { base: true }), c, { at: [x + sx * 0.15, y + h - 0.2, z], mat: 'metal' });
    b.add(G.sphere(0.052, 10, 8), '#ffe9b0', { at: [x + sx * 0.15, y + h - 0.125, z], mat: 'glow' });
  }
  b.add(G.cyl(0.03, 0.018, 0.03, 6, { base: true }), c, { at: [x, y + h, z], mat: 'metal' });
  b.add(G.sphere(0.06, 10, 8), '#fff2c8', { at: [x, y + h + 0.085, z], mat: 'glow' });
  b.add(G.cone(0.014, 0.05, 5, { base: true }), c, { at: [x, y + h + 0.14, z], mat: 'metal' });
}

function person(b, x, z, shirt, skin = '#c98e62', rot = 0, y = Y0) {
  b.add(G.cyl(0.045, 0.05, 0.16, 6, { base: true }), '#3a3f52', { at: [x, y, z] });
  b.add(G.cyl(0.052, 0.062, 0.17, 6, { base: true }), shirt, { at: [x, y + 0.15, z], rot: [0, rot, 0], scale: [1, 1, 0.72] });
  b.add(G.sphere(0.045, 8, 6), skin, { at: [x, y + 0.37, z] });
  b.add(G.sphere(0.047, 8, 6), '#2a211c', { at: [x, y + 0.385, z - 0.008], scale: [1, 0.8, 1] });
}

function tacoStand(b, x, z) {
  const y = Y0;
  // cart
  b.add(G.rbox(0.84, 0.3, 0.4, 0.03, { base: true }), '#f3eee2', { at: [x, y + 0.1, z], to: '#ffffff', mat: 'paint' });
  b.add(G.box(0.845, 0.08, 0.405), PAPEL[0], { at: [x, y + 0.2, z], mat: 'paint' });
  b.add(G.box(0.9, 0.03, 0.46, { base: true }), '#c9ced2', { at: [x, y + 0.4, z], mat: 'metal' });
  for (const sx of [-0.3, 0.3]) {
    b.add(G.cyl(0.085, 0.085, 0.04, 12), '#22252a', { at: [x + sx, y + 0.085, z + 0.21], rot: [Math.PI / 2, 0, 0] });
    b.add(G.cyl(0.035, 0.035, 0.045, 8), '#c9ced2', { at: [x + sx, y + 0.085, z + 0.215], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  }
  // posts and striped awning
  for (const sx of [-0.42, 0.42]) {
    for (const sz of [-0.2, 0.2]) b.add(G.cyl(0.012, 0.012, 0.52, 5, { base: true }), '#d9dde0', { at: [x + sx, y + 0.43, z + sz], mat: 'metal' });
  }
  const n = 8;
  const aw = 1.04;
  for (let i = 0; i < n; i++) {
    const cx = x - aw / 2 + (i + 0.5) * (aw / n);
    const colr = i % 2 ? '#fbf6ea' : '#d8362f';
    b.add(G.box(aw / n, 0.02, 0.5), colr, { at: [cx, y + 1.0, z + 0.14], rot: [0.42, 0, 0] });
    b.add(G.box(aw / n, 0.02, 0.36), colr, { at: [cx, y + 1.035, z - 0.2], rot: [-0.3, 0, 0] });
    // scalloped valance
    b.add(G.cyl(aw / n / 2, aw / n / 2, 0.012, 8, { base: false }), colr, { at: [cx, y + 0.885, z + 0.37], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.9] });
  }
  // trompo al pastor with its burner
  b.add(G.cyl(0.006, 0.006, 0.3, 4, { base: true }), '#9aa0a6', { at: [x - 0.24, y + 0.43, z - 0.03], mat: 'metal' });
  b.add(G.lathe([[0.02, 0], [0.065, 0.03], [0.07, 0.1], [0.045, 0.19], [0.02, 0.21]], 8), '#8f3d1e', { at: [x - 0.24, y + 0.46, z - 0.03], to: '#d9772c' });
  b.add(G.sphere(0.025, 6, 5), '#f2d24a', { at: [x - 0.24, y + 0.69, z - 0.03] });
  b.add(G.box(0.03, 0.2, 0.12), '#ff7a2a', { at: [x - 0.35, y + 0.55, z - 0.03], mat: 'glow' });
  // griddle, salsas, tortillas
  b.add(G.box(0.3, 0.02, 0.24, { base: true }), '#2b2e33', { at: [x + 0.05, y + 0.43, z - 0.02] });
  for (const [dx, colr] of [[0.28, '#3f9a3c'], [0.345, '#c8301e'], [0.41, '#f1e9d0']]) {
    b.add(G.cyl(0.028, 0.022, 0.03, 8, { base: true }), '#b0643a', { at: [x + dx - 0.02, y + 0.43, z + 0.14] });
    b.add(G.cyl(0.023, 0.023, 0.006, 8, { base: true }), colr, { at: [x + dx - 0.02, y + 0.46, z + 0.14] });
  }
  for (let i = 0; i < 3; i++) b.add(G.cyl(0.035, 0.035, 0.008, 8, { base: true }), '#ecd9a0', { at: [x - 0.02 + i * 0.075, y + 0.452, z + 0.04] });
  // hanging bulbs and a sign
  for (const sx of [-0.25, 0.05, 0.3]) b.add(G.sphere(0.028, 6, 5), '#fff0b8', { at: [x + sx, y + 0.9, z + 0.2], mat: 'glow' });
  b.add(G.rbox(0.5, 0.13, 0.03, 0.02), '#f6c81f', { at: [x, y + 1.17, z - 0.02], mat: 'paint' });
  b.add(G.box(0.36, 0.04, 0.035), '#c8301e', { at: [x, y + 1.17, z - 0.02] });
  // stools, vendor and customers
  for (const sx of [-0.3, 0.02, 0.34]) {
    b.add(G.cyl(0.01, 0.01, 0.17, 4, { base: true }), '#9aa0a6', { at: [x + sx, y, z + 0.47], mat: 'metal' });
    b.add(G.cyl(0.055, 0.055, 0.03, 10, { base: true }), '#d8362f', { at: [x + sx, y + 0.17, z + 0.47], mat: 'paint' });
  }
  person(b, x + 0.08, z - 0.34, '#f4f1ea');
  person(b, x + 0.62, z + 0.3, PAPEL[2], '#b97c52');
  person(b, x - 0.62, z + 0.36, PAPEL[1], '#d19a6c');
}

// ---------------------------------------------------------------- El Angel

function victory(b, x, y, z, s) {
  const A = (g, at, o = {}) => {
    const sc = o.scale ? o.scale.map((v) => v * s) : s;
    b.add(g, o.c || GOLD, { at: [x + at[0] * s, y + at[1] * s, z + at[2] * s], rot: o.rot, scale: sc, mat: 'metal', to: o.to || GOLD_HI });
  };
  // robed figure
  A(G.lathe([[0.001, 0], [0.1, 0], [0.108, 0.03], [0.088, 0.12], [0.078, 0.24], [0.072, 0.32], [0.056, 0.39], [0.068, 0.46], [0.07, 0.51], [0.05, 0.555], [0.026, 0.57], [0.022, 0.61]], 12), [0, 0, 0], { scale: [1, 1, 0.78] });
  A(G.cone(0.085, 0.34, 8), [0, 0.17, -0.09], { rot: [-0.85, 0, 0], scale: [1, 1, 0.45] }); // drapery streaming behind
  A(G.sphere(0.048, 10, 8), [0, 0.65, 0.006]);
  A(G.sphere(0.03, 8, 6), [0, 0.665, -0.04]);
  // wings
  const wing = [[0, 0.02], [0.07, 0.17], [0.2, 0.3], [0.36, 0.36], [0.5, 0.31], [0.47, 0.2], [0.4, 0.11], [0.35, 0.0], [0.29, 0.03], [0.26, -0.09], [0.2, -0.05], [0.16, -0.18], [0.1, -0.13], [0.06, -0.25], [0, -0.2]];
  const wg = G.extrude(wing, 0.03, { bevel: 0.008, bevelSegments: 1 });
  A(wg, [0.02, 0.47, -0.05], { rot: [0, 0.42, 0.3] });
  A(wg, [-0.02, 0.47, -0.05], { rot: [0, Math.PI - 0.42, 0.3] });
  // raised arm with the laurel wreath
  A(G.tube([[-0.06, 0.51, 0], [-0.12, 0.61, 0.05], [-0.15, 0.76, 0.1]], 0.017, 8, 5), [0, 0, 0]);
  A(G.torus(0.055, 0.016, 6, 14), [-0.155, 0.83, 0.11], { rot: [0.25, 0.5, 0] });
  // lowered arm with the broken chain
  A(G.tube([[0.06, 0.51, 0], [0.12, 0.41, 0.03], [0.14, 0.31, 0.07]], 0.017, 8, 5), [0, 0, 0]);
  A(G.tube([[0.14, 0.31, 0.07], [0.15, 0.24, 0.08], [0.13, 0.18, 0.07]], 0.008, 6, 4), [0, 0, 0]);
}

function seated(b, x, y, z, ry) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  const P = (dx, dy, dz) => [x + dx * c + dz * s, y + dy, z - dx * s + dz * c];
  b.add(G.rbox(0.1, 0.13, 0.09, 0.03, { base: true }), BRONZE, { at: P(0, 0.05, 0), rot: [0, ry, 0], mat: 'metal', to: '#8a7a58' });
  b.add(G.rbox(0.1, 0.06, 0.13, 0.025, { base: true }), BRONZE, { at: P(0, 0, 0.03), rot: [0, ry, 0], mat: 'metal', to: '#7a6a4c' });
  b.add(G.sphere(0.034, 8, 6), '#6a5c42', { at: P(0, 0.215, 0.005), mat: 'metal' });
}

// ---------------------------------------------------------------- Bellas Artes

function domeTexture() {
  return canvasTex(256, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, '#d2461a');
    g.addColorStop(0.35, '#ee7a1e');
    g.addColorStop(0.7, '#f9ad2c');
    g.addColorStop(1, '#ffe067');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // glazed tile scales
    for (let r = 0; r < 20; r++) {
      const y = h - r * 13;
      for (let k = 0; k < 24; k++) {
        const x = k * (w / 24) + (r % 2) * (w / 48);
        c.strokeStyle = 'rgba(120,40,0,0.35)';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(x + w / 48, y - 13, w / 48, 0, Math.PI);
        c.stroke();
        c.fillStyle = 'rgba(255,240,170,0.16)';
        c.fillRect(x + 2, y - 11, 3, 4);
      }
    }
    // ribs and rings
    for (let k = 0; k < 12; k++) {
      const x = (k + 0.5) * (w / 12);
      c.fillStyle = '#7a4a1e';
      c.fillRect(x - 3.5, 0, 7, h);
      c.fillStyle = '#e9b84a';
      c.fillRect(x - 1.5, 0, 3, h);
    }
    c.fillStyle = '#8a4a1a';
    c.fillRect(0, h - 10, w, 10);
    c.fillStyle = '#e9b84a';
    c.fillRect(0, h - 7, w, 3);
    c.fillRect(0, 22, w, 4);
  });
}

function domeGeo(r, h, x, y, z) {
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * r * (1 + 0.04 * Math.sin(a * 2))), Math.sin(a) * h));
  }
  const g = new THREE.LatheGeometry(pts, 24).toNonIndexed();
  g.translate(x, y, z);
  return g;
}

function mergeGeo(list) {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const size = name === 'uv' ? 2 : 3;
    let n = 0;
    for (const g of list) n += g.attributes[name].array.length;
    const arr = new Float32Array(n);
    let o = 0;
    for (const g of list) {
      arr.set(g.attributes[name].array, o);
      o += g.attributes[name].array.length;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  return out;
}

function pegasus(b, x, y, z, dir) {
  b.add(G.box(0.2, 0.34, 0.2, { base: true }), MARBLE_LO, { at: [x, y, z], to: MARBLE });
  b.add(G.box(0.25, 0.035, 0.25, { base: true }), MARBLE, { at: [x, y + 0.34, z] });
  const by = y + 0.375;
  b.add(G.rbox(0.19, 0.08, 0.07, 0.03), BRONZE, { at: [x, by + 0.12, z], rot: [0, 0, dir * 0.45], mat: 'metal', to: '#8a7a58' });
  b.add(G.cyl(0.02, 0.03, 0.11, 5, { base: true }), BRONZE, { at: [x + dir * 0.08, by + 0.15, z], rot: [0, 0, -dir * 0.5], mat: 'metal' });
  b.add(G.rbox(0.075, 0.04, 0.04, 0.015), '#6a5c42', { at: [x + dir * 0.15, by + 0.26, z], rot: [0, 0, -dir * 0.3], mat: 'metal' });
  for (const sz of [-1, 1]) {
    b.add(G.extrude([[0, 0], [0.04, 0.16], [-0.1, 0.2], [-0.16, 0.12], [-0.08, 0.02]], 0.012), '#7a6a4c', {
      at: [x - dir * 0.0, by + 0.14, z + sz * 0.04],
      rot: [sz * 0.5, dir > 0 ? 0 : Math.PI, 0],
      mat: 'metal',
    });
    b.add(G.cyl(0.012, 0.012, 0.11, 4, { base: true }), BRONZE, { at: [x - dir * 0.06, by, z + sz * 0.025], mat: 'metal' });
    b.add(G.cyl(0.012, 0.012, 0.09, 4), BRONZE, { at: [x + dir * 0.1, by + 0.1, z + sz * 0.025], rot: [0, 0, -dir * 1.0], mat: 'metal' });
  }
}

function bellasArtes(b, W, rng, x, z, domes) {
  const y = Y0;
  const wT = 4.7; // total width
  const dT = 1.9;
  const zf = z + dT / 2; // front of the wings
  // stepped marble platform
  b.add(G.rbox(5.3, 0.07, 2.9, 0.02, { base: true }), '#d2c7b0', { at: [x, y, z + 0.2] });
  b.add(G.box(5.05, 0.06, 2.6, { base: true }), '#e6dcc6', { at: [x, y + 0.07, z + 0.15] });
  const by = y + 0.13;
  const hw = 1.14; // wing height
  // main block
  b.add(G.box(wT - 0.03, hw, dT - 0.03, { base: true }), MARBLE_LO, { at: [x, by, z], to: MARBLE });
  const pick = (face, i, j) => (j === 0 ? (rng() < 0.6 ? 'ma1' : 'ma0') : rng() < 0.4 ? 'mb1' : 'mb0');
  // wing walls, with a base course under and an entablature over
  const baseH = 0.12;
  const rows = [0.56, 0.3];
  W.box(x, by + baseH, z, wT, dT, rows, 14, 6, pick);
  b.add(G.box(wT + 0.04, baseH, dT + 0.04, { base: true }), '#d9cfba', { at: [x, by, z], to: '#efe7d6' });
  const ey = by + baseH + 0.86;
  b.add(G.box(wT + 0.03, hw - baseH - 0.86, dT + 0.03, { base: true }), '#e9e0cc', { at: [x, ey, z], to: MARBLE });
  // colonnades in front of the wings
  const colZ = zf + 0.11;
  for (const side of [-1, 1]) {
    const x0 = x + side * 0.82;
    const x1 = x + side * 1.98;
    const cx = (x0 + x1) / 2;
    b.add(G.box(1.26, baseH + 0.02, 0.2, { base: true }), '#e3d9c4', { at: [cx, by, zf + 0.08], to: MARBLE });
    for (let i = 0; i < 5; i++) {
      const px = x0 + ((x1 - x0) * i) / 4;
      b.add(G.box(0.085, 0.04, 0.085, { base: true }), MARBLE, { at: [px, by + baseH + 0.02, colZ] });
      b.add(G.cyl(0.03, 0.036, 0.76, 10, { base: true }), '#e2d8c2', { at: [px, by + baseH + 0.06, colZ], to: '#fffaf0' });
      b.add(G.box(0.095, 0.045, 0.095, { base: true }), '#fffaf0', { at: [px, by + baseH + 0.82, colZ] });
    }
    b.add(G.box(1.3, 0.1, 0.24, { base: true }), '#efe7d6', { at: [cx, ey + 0.005, zf + 0.08], to: '#fffaf0' });
    b.add(G.box(1.34, 0.035, 0.28, { base: true }), '#fffaf0', { at: [cx, ey + 0.105, zf + 0.08] });
    // end pavilion
    const ex = x + side * 2.16;
    b.add(G.box(0.5, hw + 0.1, 0.34, { base: true }), MARBLE_LO, { at: [ex, by, zf + 0.02], to: MARBLE });
    W.box(ex, by + baseH + 0.1, zf + 0.02, 0.5, 0.34, [0.62], 1, 1, () => (rng() < 0.7 ? 'ma1' : 'ma0'), 'f');
    b.add(G.box(0.58, 0.04, 0.42, { base: true }), '#fffaf0', { at: [ex, by + hw + 0.1, zf + 0.02] });
    b.add(G.extrude([[-0.24, 0], [0.24, 0], [0.16, 0.09], [0, 0.13], [-0.16, 0.09]], 0.3, { curveSegments: 4 }), MARBLE, { at: [ex, by + hw + 0.14, zf + 0.02] });
    b.add(G.sphere(0.04, 8, 6), MARBLE, { at: [ex, by + hw + 0.3, zf + 0.06] });
  }
  // cornice and roof balustrade
  b.add(G.box(wT + 0.14, 0.045, dT + 0.14, { base: true }), '#fffaf0', { at: [x, by + hw, z] });
  const ry = by + hw + 0.045;
  b.add(G.box(wT, 0.09, 0.04, { base: true }), '#e9e0cc', { at: [x, ry, zf - 0.03], to: MARBLE });
  b.add(G.box(0.04, 0.09, dT - 0.06, { base: true }), '#e9e0cc', { at: [x - wT / 2 + 0.03, ry, z], to: MARBLE });
  b.add(G.box(0.04, 0.09, dT - 0.06, { base: true }), '#e9e0cc', { at: [x + wT / 2 - 0.03, ry, z], to: MARBLE });
  b.add(G.box(wT - 0.1, 0.02, dT - 0.1, { base: true }), '#cfc6b4', { at: [x, ry, z] });

  // central pavilion with the great arch
  const pw = 1.5;
  const ph = 1.56;
  const pz = zf + 0.36; // its front
  b.add(G.box(pw, ph, 0.5, { base: true }), MARBLE_LO, { at: [x, by, pz - 0.31], to: MARBLE });
  const aw = 0.33; // arch half width
  const ah = 0.68; // spring height
  const hole = [[-aw, 0.001], [aw, 0.001], [aw, ah]];
  for (let i = 1; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    hole.push([Math.cos(a) * aw, ah + Math.sin(a) * aw]);
  }
  b.add(G.extrude([[-pw / 2, 0], [pw / 2, 0], [pw / 2, ph], [-pw / 2, ph]], 0.12, { holes: [hole] }), '#e3d9c4', { at: [x, by, pz - 0.06], to: '#fffaf0' });
  // glowing foyer behind the arch
  b.add(G.box(aw * 2, ah + aw, 0.02, { base: true }), '#ffb85c', { at: [x, by, pz - 0.2], mat: 'glow' });
  b.add(G.box(aw * 2, 0.34, 0.03, { base: true }), '#5a3a22', { at: [x, by, pz - 0.185] });
  for (const dx of [-0.11, 0.11]) b.add(G.box(0.03, 0.34, 0.035, { base: true }), '#ffcf7a', { at: [x + dx, by, pz - 0.18], mat: 'glow' });
  for (let i = 1; i < 6; i++) {
    const a = (i / 6) * Math.PI;
    b.add(G.box(0.014, aw, 0.02, { base: true }), '#5e4a2a', { at: [x, by + ah, pz - 0.17], rot: [0, 0, a - Math.PI / 2] });
  }
  b.add(G.box(aw * 2, 0.025, 0.03), '#5e4a2a', { at: [x, by + ah, pz - 0.17] });
  b.add(G.box(aw * 2, 0.02, 0.03), '#5e4a2a', { at: [x, by + 0.36, pz - 0.17] });
  // archivolt
  b.add(G.torus(aw + 0.035, 0.03, 5, 16, Math.PI), '#fffaf0', { at: [x, by + ah, pz + 0.005] });
  b.add(G.box(0.1, 0.12, 0.08), '#fffaf0', { at: [x, by + ah + aw + 0.05, pz + 0.01] });
  // paired columns on pedestals
  for (const dx of [-0.66, -0.48, 0.48, 0.66]) {
    b.add(G.box(0.12, 0.2, 0.13, { base: true }), '#e3d9c4', { at: [x + dx, by, pz + 0.07], to: MARBLE });
    b.add(G.cyl(0.04, 0.048, 0.92, 10, { base: true }), '#e2d8c2', { at: [x + dx, by + 0.2, pz + 0.07], to: '#fffaf0' });
    b.add(G.box(0.12, 0.06, 0.12, { base: true }), '#fffaf0', { at: [x + dx, by + 1.12, pz + 0.07] });
  }
  // entablature and segmental pediment with sculpture
  b.add(G.box(pw + 0.1, 0.1, 0.34, { base: true }), '#efe7d6', { at: [x, by + 1.18, pz - 0.03], to: '#fffaf0' });
  b.add(G.box(pw + 0.18, 0.04, 0.4, { base: true }), '#fffaf0', { at: [x, by + 1.28, pz - 0.03] });
  b.add(G.box(pw + 0.06, ph - 1.32 + 0.02, 0.5, { base: true }), '#e9e0cc', { at: [x, by + 1.32, pz - 0.3], to: MARBLE });
  b.add(G.box(pw + 0.16, 0.04, 0.6, { base: true }), '#fffaf0', { at: [x, by + ph, pz - 0.3] });
  const ped = [[-0.62, 0]];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI - (i / 12) * Math.PI;
    ped.push([Math.cos(a) * 0.62, Math.sin(a) * 0.26]);
  }
  b.add(G.extrude(ped, 0.18, { bevel: 0.015, bevelSegments: 1 }), '#efe7d6', { at: [x, by + ph + 0.04, pz - 0.12], to: '#fffaf0' });
  for (const [dx, hh] of [[0, 0.16], [-0.14, 0.11], [0.14, 0.11], [-0.3, 0.07], [0.3, 0.07]]) {
    b.add(G.cyl(0.025, 0.045, hh, 6, { base: true }), '#fffaf0', { at: [x + dx, by + ph + 0.04 + Math.sqrt(Math.max(0, 1 - (dx / 0.62) ** 2)) * 0.26, pz - 0.1] });
    b.add(G.sphere(0.028, 6, 5), '#fffaf0', { at: [x + dx, by + ph + 0.06 + hh + Math.sqrt(Math.max(0, 1 - (dx / 0.62) ** 2)) * 0.26, pz - 0.1] });
  }
  // steps up to the door
  for (let i = 0; i < 3; i++) b.add(G.box(1.3 - i * 0.12, 0.045, 0.14, { base: true }), '#efe7d6', { at: [x, y + i * 0.045, pz + 0.3 - i * 0.1] });

  // the great dome on its drum
  const dz = z - 0.05;
  const dy = by + hw + 0.045;
  b.add(G.box(1.7, 0.22, 1.5, { base: true }), '#e3d9c4', { at: [x, dy, dz], to: MARBLE });
  b.add(G.box(1.78, 0.035, 1.58, { base: true }), '#fffaf0', { at: [x, dy + 0.22, dz] });
  b.add(G.cyl(0.74, 0.76, 0.2, 24, { base: true }), '#e3d9c4', { at: [x, dy + 0.255, dz], to: '#fffaf0' });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    b.add(G.box(0.1, 0.1, 0.02), '#ffc470', { at: [x + Math.sin(a) * 0.752, dy + 0.355, dz + Math.cos(a) * 0.752], rot: [0, a, 0], mat: 'glow' });
  }
  b.add(G.cyl(0.78, 0.78, 0.035, 24, { base: true }), '#fffaf0', { at: [x, dy + 0.455, dz] });
  domes.push(domeGeo(0.72, 0.74, x, dy + 0.49, dz));
  const ty = dy + 0.49 + 0.74;
  b.add(G.cyl(0.1, 0.13, 0.05, 12, { base: true }), '#8a5a22', { at: [x, ty - 0.03, dz], mat: 'metal' });
  b.add(G.cyl(0.07, 0.08, 0.1, 10, { base: true }), '#ffd67a', { at: [x, ty + 0.02, dz], mat: 'glow' });
  b.add(G.dome(0.09, 10, 4), '#b9812e', { at: [x, ty + 0.12, dz], mat: 'metal', to: GOLD_HI });
  // the bronze eagle on top
  b.add(G.sphere(0.05, 8, 6), '#8a6a2e', { at: [x, ty + 0.25, dz], mat: 'metal', scale: [0.9, 1.1, 0.9] });
  for (const s of [-1, 1]) {
    b.add(G.extrude([[0, 0], [0.16, 0.1], [0.14, 0.02], [0.08, -0.03]], 0.02), '#9a7a36', { at: [x + s * 0.02, ty + 0.26, dz], rot: [0, s > 0 ? 0 : Math.PI, 0.15], mat: 'metal' });
  }
  // side domes
  for (const s of [-1, 1]) {
    const sx = x + s * 1.42;
    b.add(G.cyl(0.4, 0.42, 0.1, 20, { base: true }), '#e3d9c4', { at: [sx, dy, dz], to: '#fffaf0' });
    b.add(G.cyl(0.43, 0.43, 0.03, 20, { base: true }), '#fffaf0', { at: [sx, dy + 0.1, dz] });
    domes.push(domeGeo(0.38, 0.36, sx, dy + 0.13, dz));
    b.add(G.cyl(0.04, 0.06, 0.06, 8, { base: true }), '#b9812e', { at: [sx, dy + 0.47, dz], mat: 'metal' });
    b.add(G.sphere(0.035, 8, 6), GOLD, { at: [sx, dy + 0.56, dz], mat: 'metal' });
  }
  // forecourt: lawns, flower borders, the Pegasus bronzes
  for (const s of [-1, 1]) {
    b.add(G.rbox(1.5, 0.05, 0.62, 0.02, { base: true }), '#4f8c44', { at: [x + s * 1.62, y + 0.13, zf + 0.62], to: '#6fae52' });
    for (let i = 0; i < 12; i++) {
      b.add(G.ico(0.04, 0), i % 2 ? '#e0388a' : '#f59a1c', { at: [x + s * (0.95 + i * 0.122), y + 0.2, zf + 0.9], mat: 'flat', to: '#ffd24a' });
    }
    pegasus(b, x + s * 1.02, y + 0.13, pz + 0.22, -s);
  }
}

// ---------------------------------------------------------------- Torre Latinoamericana

function torreLatino(b, W, rng, x, z, floors = [10, 10, 7], topY = 5.3) {
  const y = Y0;
  const alu = '#dfe6ea';
  const pick = () => {
    const r = rng();
    return r < 0.08 ? 'la3' : r < 0.2 ? 'la1' : r < 0.32 ? 'la2' : 'la0';
  };
  // street level: dark stone podium with a lit lobby and canopy
  b.add(G.box(1.72, 0.3, 1.6, { base: true }), '#4a4c52', { at: [x, y, z], to: '#6c6f76' });
  b.add(G.box(1.2, 0.18, 0.02), '#ffd08a', { at: [x, y + 0.14, z + 0.805], mat: 'glow' });
  for (let i = -2; i <= 2; i++) b.add(G.box(0.03, 0.2, 0.03), '#3a3c42', { at: [x + i * 0.24, y + 0.14, z + 0.815] });
  b.add(G.box(1.86, 0.045, 1.74, { base: true }), alu, { at: [x, y + 0.3, z], mat: 'metal' });
  let yy = y + 0.345;
  const tiers = [
    [1.6, 1.46, floors[0], 8, 7],
    [1.2, 1.1, floors[1], 6, 6],
    [0.84, 0.8, floors[2], 4, 4],
  ];
  const ch = 0.142;
  tiers.forEach(([w, d, n, nu, nd], ti) => {
    const h = n * ch;
    b.add(G.box(w - 0.02, h, d - 0.02, { base: true }), '#3d6a8c', { at: [x, yy, z] });
    const rows = [];
    for (let i = 0; i < n; i++) rows.push(ch);
    W.box(x, yy, z, w, d, rows, nu, nd, pick);
    // aluminium corner piers
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) b.add(G.box(0.06, h, 0.06, { base: true }), alu, { at: [x + sx * (w / 2), yy, z + sz * (d / 2)], mat: 'metal', to: '#ffffff' });
    }
    yy += h;
    // setback terrace with a rail
    b.add(G.box(w + 0.1, 0.05, d + 0.1, { base: true }), alu, { at: [x, yy, z], mat: 'metal' });
    b.add(G.box(w + 0.02, 0.07, d + 0.02, { base: true }), '#aab4bb', { at: [x, yy + 0.05, z] });
    yy += ti < 2 ? 0.05 : 0.12;
  });
  // observation deck and crown
  b.add(G.box(0.56, 0.2, 0.54, { base: true }), '#35566f', { at: [x, yy, z], mat: 'glass', to: '#7fb0cc' });
  for (let i = -2; i <= 2; i++) b.add(G.box(0.02, 0.2, 0.02, { base: true }), alu, { at: [x + i * 0.14, yy, z + 0.275], mat: 'metal' });
  b.add(G.box(0.64, 0.04, 0.62, { base: true }), alu, { at: [x, yy + 0.2, z], mat: 'metal' });
  b.add(G.box(0.36, 0.16, 0.36, { base: true }), '#aab4bb', { at: [x, yy + 0.24, z], to: alu });
  b.add(G.box(0.42, 0.03, 0.42, { base: true }), alu, { at: [x, yy + 0.4, z], mat: 'metal' });
  b.add(G.cyl(0.1, 0.13, 0.1, 10, { base: true }), '#aab4bb', { at: [x, yy + 0.43, z] });
  // the mast
  const my = yy + 0.53;
  const mh = topY - my;
  b.add(G.cyl(0.014, 0.05, mh, 6, { base: true }), '#e6ecef', { at: [x, my, z], mat: 'metal' });
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    b.add(G.cyl(0.07 - t * 0.04, 0.07 - t * 0.04, 0.015, 8), '#e85a3a', { at: [x, my + mh * t, z] });
  }
  return { top: my + mh };
}

// ---------------------------------------------------------------- the Monumento a la Revolucion

// One face of the arch block above the springing: the spandrels and the attic
// over a round arch of radius a, hw wide either side of the centre, h tall.
function archFace(hw, a, h, n = 14) {
  const pts = hw > a + 1e-4 ? [[-hw, 0], [-a, 0]] : [[-a, 0]];
  for (let i = 1; i < n; i++) {
    const t = Math.PI - (i / n) * Math.PI;
    pts.push([Math.cos(t) * a, Math.sin(t) * a]);
  }
  pts.push([a, 0]);
  if (hw > a + 1e-4) pts.push([hw, 0]);
  pts.push([hw, h], [-hw, h]);
  return pts;
}

// a thin band following a round arch, from radius r0 to r1
function arcBand(r0, r1, n = 14) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = Math.PI - (i / n) * Math.PI;
    pts.push([Math.cos(t) * r1, Math.sin(t) * r1]);
  }
  for (let i = n; i >= 0; i--) {
    const t = Math.PI - (i / n) * Math.PI;
    pts.push([Math.cos(t) * r0, Math.sin(t) * r0]);
  }
  return pts;
}

// one of the four groups of figures on the corners of the attic
function cornerGroup(b, x, y, z, ry, rng) {
  const st = '#c9c6bf';
  const hi = '#ebe9e3';
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  const P = (dx, dy, dz) => [x + dx * c + dz * s, y + dy, z - dx * s + dz * c];
  b.add(G.box(0.34, 0.08, 0.34, { base: true }), '#a9a59d', { at: P(0, 0, 0), rot: [0, ry, 0], to: st });
  // a standing figure in the middle with an arm raised, two seated ones either side
  b.add(G.lathe([[0.001, 0], [0.055, 0], [0.05, 0.1], [0.04, 0.2], [0.03, 0.24], [0.001, 0.25]], 7), st, { at: P(0, 0.08, 0), to: hi });
  b.add(G.sphere(0.03, 7, 5), hi, { at: P(0, 0.36, 0) });
  aim(b, G.cyl(0.012, 0.014, 1, 4), P(0.02, 0.3, 0), P(0.06 + rng() * 0.03, 0.44, 0.02), st, { to: hi });
  for (const sd of [-1, 1]) {
    b.add(G.box(0.085, 0.11, 0.08, { base: true }), st, { at: P(sd * 0.11, 0.08, 0.04), rot: [0, ry + sd * 0.4, 0], to: hi });
    b.add(G.box(0.085, 0.05, 0.11, { base: true }), st, { at: P(sd * 0.11, 0.08, 0.08), rot: [0, ry + sd * 0.4, 0] });
    b.add(G.sphere(0.026, 7, 5), hi, { at: P(sd * 0.115, 0.215, 0.045) });
  }
}

// The Monumento a la Revolucion on the Plaza de la Republica: four great piers of
// pale grey chiluca stone joined by arches, with black volcanic stone at their
// feet and on their corners, the attic with its corner groups, and the
// copper dome, green with patina, with its dark bronze ribs and lantern. Lit
// red-orange inside at dusk. Built a little larger than the rest of the band so that it
// reads from the game camera. Returns its top and pools of floodlight.
function revolucion(b, x, z, rng, k = 1.15) {
  let out = null;
  b.sub({ at: [x, Y0 * (1 - k), z], scale: k }, (q) => {
    out = monumentBody(q, 0, 0, rng);
  });
  return {
    top: Y0 + (out.top - Y0) * k,
    pools: out.pools.map(([px, pz, py, r]) => [x + px * k, z + pz * k, py, r * k]),
  };
}

function monumentBody(b, x, z, rng) {
  const y = Y0;
  const S = 2.1; // the square of the four piers
  const p = 0.56; // a pier
  const a = (S - 2 * p) / 2; // arch radius
  const hs = 1.0; // springing of the arches
  const H1 = 1.86; // top of the arch block
  const stone = '#9a9b98'; // chiluca, the pale grey quarried stone of the cladding
  const stoneHi = '#bcbcb8';
  const band = '#d3d3cf'; // its lighter courses and mouldings
  const black = '#2c2b2a'; // piedra negra, the black volcanic stone
  const blackHi = '#44413e';
  const inner = ['#c8562a', '#3a2420']; // floodlight from the floor, fading upwards

  // the plinth: two low steps of black volcanic stone
  b.add(G.box(S + 0.36, 0.04, S + 0.36, { base: true }), black, { at: [x, y, z] });
  b.add(G.box(S + 0.18, 0.05, S + 0.18, { base: true }), blackHi, { at: [x, y + 0.04, z] });
  const by = y + 0.09;
  // the floor between the piers, lit from within
  b.add(G.box(2 * a + 0.02, 0.004, 2 * a + 0.02, { base: true }), '#5e2014', { at: [x, by, z], mat: 'glow' });
  ['#74261a', '#8c2e1a', '#a63a1e', '#c04a22', '#d85e2a', '#ec7636'].forEach((colr, i) => {
    b.add(G.cyl(a * (1 - i * 0.15), a * (1 - i * 0.15), 0.004, 20, { base: true }), colr, { at: [x, by + 0.001 + i * 0.0006, z], mat: 'glow' });
  });

  // the four piers
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = x + sx * (S / 2 - p / 2);
      const pz = z + sz * (S / 2 - p / 2);
      b.add(G.box(p + 0.06, 0.18, p + 0.06, { base: true }), black, { at: [px, by, pz], to: blackHi });
      b.add(G.box(p, hs, p, { base: true }), stone, { at: [px, by, pz], to: stoneHi });
      // the black stone on the outer corner, from the foot to the springing
      const kx = px + sx * (p / 2 - 0.035);
      const kz = pz + sz * (p / 2 - 0.035);
      b.add(G.box(0.085, hs, 0.085, { base: true }), black, { at: [kx, by, kz], to: blackHi });
      // lighter courses across the stone, and a recessed panel on the outer faces
      for (const yy of [0.36, 0.56, 0.76]) b.add(G.box(p + 0.012, 0.025, p + 0.012, { base: true }), band, { at: [px, by + yy, pz] });
      b.add(G.box(p * 0.42, hs - 0.36, 0.012, { base: true }), '#8f8c86', { at: [px - sx * 0.03, by + 0.24, pz + sz * (p / 2 + 0.004)], to: '#b3b0aa' });
      b.add(G.box(0.012, hs - 0.36, p * 0.42, { base: true }), '#8f8c86', { at: [px + sx * (p / 2 + 0.004), by + 0.24, pz - sz * 0.03], to: '#b3b0aa' });
      // the impost at the springing
      b.add(G.box(p + 0.05, 0.05, p + 0.05, { base: true }), band, { at: [px, by + hs - 0.05, pz] });
      // the inner faces glow red: the monument is lit so at night
      b.add(G.box(0.006, hs - 0.05, p - 0.04, { base: true }), inner[0], { at: [px - sx * (p / 2 + 0.004), by, pz], mat: 'glow', to: inner[1] });
      b.add(G.box(p - 0.04, hs - 0.05, 0.006, { base: true }), inner[0], { at: [px, by, pz - sz * (p / 2 + 0.004)], mat: 'glow', to: inner[1] });
      // a floodlight at the foot of each outer face
      b.add(G.box(0.14, 0.05, 0.06, { base: true }), '#2b2a2a', { at: [px, y + 0.09, pz + sz * (p / 2 + 0.1)] });
      b.add(G.box(0.12, 0.012, 0.04, { base: true }), '#ffe2a0', { at: [px, y + 0.14, pz + sz * (p / 2 + 0.1)], mat: 'glow' });
    }
  }

  // the arches and the block over them, front and back, then the sides between
  const ah = H1 - hs;
  const front = G.extrude(archFace(S / 2, a, ah), p);
  const side = G.extrude(archFace(a, a, ah), p);
  for (const sz of [-1, 1]) b.add(front, stone, { at: [x, by + hs, z + sz * (S / 2 - p / 2)], to: stoneHi });
  for (const sx of [-1, 1]) b.add(side, stone, { at: [x + sx * (S / 2 - p / 2), by + hs, z], rot: [0, Math.PI / 2, 0], to: stoneHi });
  // archivolts: a pale moulding round each arch, glowing on its inner edge
  const ring = G.extrude(arcBand(a - 0.004, a + 0.05), 0.03);
  const glowRing = G.extrude(arcBand(a - 0.02, a - 0.004), p - 0.02);
  for (let i = 0; i < 4; i++) {
    const ry = (i * Math.PI) / 2;
    const ox = Math.sin(ry);
    const oz = Math.cos(ry);
    b.add(ring, band, { at: [x + ox * (S / 2 + 0.012), by + hs, z + oz * (S / 2 + 0.012)], rot: [0, ry, 0] });
    b.add(glowRing, '#8e4228', { at: [x + ox * (S / 2 - p / 2), by + hs, z + oz * (S / 2 - p / 2)], rot: [0, ry, 0], mat: 'glow' });
    // the keystone
    b.add(G.box(0.1, 0.14, 0.04), band, { at: [x + ox * (S / 2 + 0.02), by + hs + a + 0.04, z + oz * (S / 2 + 0.02)], rot: [0, ry, 0] });
  }
  // the frieze over the arches and the heavy cornice
  for (const yy of [hs + a + 0.13]) b.add(G.box(S + 0.02, 0.035, S + 0.02, { base: true }), band, { at: [x, by + yy, z] });
  b.add(G.box(S + 0.1, 0.06, S + 0.1, { base: true }), band, { at: [x, by + H1, z], to: '#f0eee8' });
  b.add(G.box(S + 0.04, 0.04, S + 0.04, { base: true }), '#8a8a86', { at: [x, by + H1 + 0.06, z], to: stoneHi });
  const ty = by + H1 + 0.1;

  // the corner groups
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) cornerGroup(b, x + sx * (S / 2 - 0.2), ty, z + sz * (S / 2 - 0.2), Math.atan2(sx, sz), rng);
  }

  // the attic under the dome: a square base with rounded corners, then the drum
  b.add(G.rbox(1.46, 0.24, 1.46, 0.12, { base: true }), stone, { at: [x, ty, z], to: stoneHi });
  b.add(G.box(1.5, 0.035, 1.5, { base: true }), band, { at: [x, ty + 0.24, z] });
  const dy = ty + 0.275;
  b.add(G.cyl(0.64, 0.66, 0.14, 20, { base: true }), stone, { at: [x, dy, z], to: stoneHi });
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * TAU;
    b.add(G.cyl(0.04, 0.04, 0.02, 8), '#ffb34a', { at: [x + Math.sin(t) * 0.655, dy + 0.07, z + Math.cos(t) * 0.655], rot: [Math.PI / 2, 0, -t], mat: 'glow' });
  }
  b.add(G.cyl(0.68, 0.68, 0.03, 20, { base: true }), band, { at: [x, dy + 0.14, z] });

  // the double dome: the inner shell shows as a band, the copper outer one above
  const oy = dy + 0.17;
  const prof = [[0.62, 0], [0.615, 0.1], [0.59, 0.22], [0.54, 0.36], [0.46, 0.5], [0.35, 0.62], [0.22, 0.71], [0.1, 0.76], [0.001, 0.775]];
  b.add(G.lathe(prof, 20), '#3a7a6c', { at: [x, oy, z], to: '#90c8b4', mat: 'paint' });
  // bronze ribs following the curve
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * TAU + Math.PI / 8;
    const pts = prof.slice(0, 8).map(([r, h]) => [x + Math.sin(t) * (r + 0.012), oy + h, z + Math.cos(t) * (r + 0.012)]);
    b.add(G.tube(pts, 0.016, 10, 4), '#3e3020', { mat: 'metal', to: '#6a5232' });
  }
  b.add(G.torus(0.6, 0.016, 4, 20), '#4a3a26', { at: [x, oy + 0.16, z], rot: [Math.PI / 2, 0, 0], mat: 'metal' });

  // the lantern, the mirador at the top
  const ly = oy + 0.75;
  b.add(G.cyl(0.14, 0.16, 0.04, 12, { base: true }), '#4a3a26', { at: [x, ly, z], mat: 'metal' });
  b.add(G.cyl(0.11, 0.11, 0.16, 12, { base: true }), '#ffd27a', { at: [x, ly + 0.04, z], mat: 'glow' });
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * TAU;
    b.add(G.box(0.022, 0.16, 0.022, { base: true }), '#5a4630', { at: [x + Math.sin(t) * 0.115, ly + 0.04, z + Math.cos(t) * 0.115], mat: 'metal' });
  }
  b.add(G.cyl(0.15, 0.15, 0.03, 12, { base: true }), '#4a3a26', { at: [x, ly + 0.2, z], mat: 'metal' });
  b.add(G.dome(0.12, 12, 4), '#3f7c68', { at: [x, ly + 0.23, z], scale: [1, 0.8, 1], to: '#8cc4ac', mat: 'paint' });
  b.add(G.cyl(0.006, 0.014, 0.16, 5, { base: true }), '#e0b060', { at: [x, ly + 0.32, z], mat: 'metal' });
  b.add(G.sphere(0.025, 8, 6), GOLD, { at: [x, ly + 0.38, z], mat: 'metal' });
  return { top: ly + 0.48, pools: [[x, z, y + 0.09, 0.62], [x - 0.6, z + S / 2 + 0.25, y + 0.09, 0.42], [x + 0.6, z + S / 2 + 0.25, y + 0.09, 0.42]] };
}

// The Plaza de la Republica round the monument: pale paving, rows of fountain jets
// set flush in the floor, a few people about.
function plazaRepublica(b, x, z, rng) {
  const y = Y0;
  const x0 = x - 1.55;
  const x1 = x + 1.55;
  const z0 = z - 1.5;
  const z1 = -1.28;
  b.add(G.box(x1 - x0, 0.014, z1 - z0, { base: true }), '#c4b296', { at: [(x0 + x1) / 2, y, (z0 + z1) / 2] });
  for (let xx = x0 + 0.35; xx < x1; xx += 0.35) b.add(G.box(0.012, 0.004, z1 - z0, { base: true }), '#a8977c', { at: [xx, y + 0.014, (z0 + z1) / 2] });
  for (let zz = z0 + 0.35; zz < z1; zz += 0.35) b.add(G.box(x1 - x0, 0.004, 0.012, { base: true }), '#a8977c', { at: [(x0 + x1) / 2, y + 0.014, zz] });
  b.add(G.box(x1 - x0 + 0.06, 0.03, 0.05, { base: true }), '#e0d2b6', { at: [(x0 + x1) / 2, y, z1 + 0.02] });
  // the floor fountains: two fields of jets in front, on wet dark stone
  const zf = z + 1.5; // in front of the monument's plinth
  const fz = (zf + z1) / 2;
  for (const sx of [-1, 1]) {
    const fx = x + sx * 0.88;
    b.add(G.box(0.9, 0.004, 0.46, { base: true }), '#6e6458', { at: [fx, y + 0.014, fz], mat: 'paint' });
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 2; k++) {
        const jx = fx - 0.3 + i * 0.2;
        const jz = fz - 0.1 + k * 0.2;
        const h = 0.1 + ((i + k) % 2) * 0.06 + rng() * 0.03;
        b.add(G.cyl(0.03, 0.03, 0.003, 6, { base: true }), '#cfeaf2', { at: [jx, y + 0.018, jz], mat: 'glow' });
        b.add(G.cone(0.016, h, 5, { base: true }), '#e8f6ff', { at: [jx, y + 0.018, jz], mat: 'glow' });
      }
    }
  }
  for (let i = 0; i < 9; i++) {
    const px = x0 + 0.2 + rng() * (x1 - x0 - 0.4);
    const pz = zf + rng() * (z1 - zf);
    if (Math.abs(Math.abs(px - x) - 0.88) < 0.5) continue;
    person(b, px, pz, PAPEL[(i * 3) % PAPEL.length], i % 2 ? '#c98e62' : '#a87450', rng() * 3, y + 0.014);
  }
}

// ---------------------------------------------------------------- papel picado

function papelTexture() {
  return canvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 96, h);
    c.fillRect(104, 0, 24, h); // solid strip for the strings
    c.globalCompositeOperation = 'destination-out';
    // scalloped lower edge
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(i * 24, h);
      c.lineTo(i * 24 + 12, h - 16);
      c.lineTo(i * 24 + 24, h);
      c.fill();
    }
    // cut-outs
    const hole = (x, y, r) => {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    };
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      hole(48 + Math.cos(a) * 17, 54 + Math.sin(a) * 17, 7);
    }
    hole(48, 54, 6);
    for (const [x, y] of [[14, 22], [82, 22], [14, 88], [82, 88]]) {
      c.beginPath();
      c.moveTo(x, y - 9);
      c.lineTo(x + 8, y);
      c.lineTo(x, y + 9);
      c.lineTo(x - 8, y);
      c.fill();
    }
    for (let x = 30; x < 70; x += 12) c.fillRect(x, 94, 6, 8);
    for (let x = 30; x < 70; x += 12) c.fillRect(x, 12, 6, 6);
    c.globalCompositeOperation = 'source-over';
  });
}

// Strings of paper flags hung between poles along x. All strings in one
// Bunting share an axis, so the whole line can swing gently in the wind.
class Bunting {
  constructor(yTop, z) {
    this.yTop = yTop;
    this.z = z;
    this.pos = [];
    this.uv = [];
    this.col = [];
    this.n = 0;
  }

  quad(x0, y0, x1, y1, h, u0, u1, colr) {
    this.pos.push(x0, y0 - h, 0, x1, y1 - h, 0, x1, y1, 0, x0, y0 - h, 0, x1, y1, 0, x0, y0, 0);
    this.uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
    for (let k = 0; k < 6; k++) this.col.push(colr.r, colr.g, colr.b);
  }

  span(x0, x1, sag, rng) {
    const yAt = (x) => {
      const t = (x - x0) / (x1 - x0);
      return -sag * 4 * t * (1 - t);
    };
    const dark = new THREE.Color('#4a3a36');
    const segs = 10;
    for (let i = 0; i < segs; i++) {
      const a = x0 + ((x1 - x0) * i) / segs;
      const bb = x0 + ((x1 - x0) * (i + 1)) / segs;
      this.quad(a, yAt(a) + 0.006, bb, yAt(bb) + 0.006, 0.012, 0.86, 0.95, dark);
    }
    const fw = 0.155;
    const gap = 0.035;
    const count = Math.floor((x1 - x0 - 0.1) / (fw + gap));
    const start = (x0 + x1) / 2 - (count * (fw + gap) - gap) / 2;
    let ci = Math.floor(rng() * PAPEL.length);
    for (let i = 0; i < count; i++) {
      const a = start + i * (fw + gap);
      ci = (ci + 1 + Math.floor(rng() * 2)) % PAPEL.length;
      this.quad(a, yAt(a), a + fw, yAt(a + fw), 0.125, 0.01, 0.74, new THREE.Color(PAPEL[ci]));
    }
  }

  build(tex) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.col), 3));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, Bunting.material(tex));
    mesh.castShadow = true;
    mesh.position.set(0, this.yTop, this.z);
    return mesh;
  }

  static material(tex) {
    if (!Bunting._mat || Bunting._tex !== tex) {
      Bunting._tex = tex;
      Bunting._mat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
    }
    return Bunting._mat;
  }
}

function pole(b, x, z, h, y = Y0) {
  b.add(G.cyl(0.03, 0.045, 0.06, 6, { base: true }), '#3b3f46', { at: [x, y, z] });
  b.add(G.cyl(0.014, 0.02, h, 6, { base: true }), '#4f8a5a', { at: [x, y, z], to: '#7fb884' });
  b.add(G.sphere(0.03, 6, 5), GOLD, { at: [x, y + h + 0.02, z], mat: 'metal' });
}

// ---------------------------------------------------------------- backdrop

function cloud(c, o, x, y, w, h, seed, top, under) {
  const rng = mulberry(seed);
  const u = o.unit;
  const n = 7 + Math.floor(rng() * 5);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const px = o.sx(x + (t - 0.5) * w + (rng() - 0.5) * w * 0.08);
      const hh = h * (0.45 + 0.55 * Math.sin(t * Math.PI)) * (0.7 + rng() * 0.5);
      const py = o.sy(y + (rng() - 0.5) * h * 0.2 + (pass ? -h * 0.16 : 0));
      const rx = (w / n) * (0.9 + rng() * 0.7) * u;
      const g = c.createRadialGradient(px, py, 0, px, py, rx);
      g.addColorStop(0, pass ? under : top);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.save();
      c.translate(px, py);
      c.scale(1, (hh * u) / rx);
      c.translate(-px, -py);
      c.beginPath();
      c.arc(px, py, rx, 0, TAU);
      c.fill();
      c.restore();
    }
  }
}

function paintBackdrop(c, o) {
  const { w, h, sx, sy, unit: u } = o;
  // the sky opposite the setting sun
  const g = c.createLinearGradient(0, sy(0), 0, sy(24));
  g.addColorStop(0, '#ffc888');
  g.addColorStop(0.045, '#ffab6c');
  g.addColorStop(0.1, '#f98c74');
  g.addColorStop(0.19, '#e16a8b');
  g.addColorStop(0.31, '#a85aa4');
  g.addColorStop(0.47, '#63479a');
  g.addColorStop(0.68, '#37347f');
  g.addColorStop(1, '#22235c');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // first stars
  const rng = mulberry(77);
  for (let i = 0; i < 260; i++) {
    const x = rng() * w;
    const yy = 10.5 + rng() * 13;
    const a = Math.min(1, (yy - 10) / 6) * (0.25 + rng() * 0.6);
    c.fillStyle = `rgba(255,244,225,${a})`;
    const r = 1 + rng() * 1.8;
    c.beginPath();
    c.arc(x, sy(yy), r, 0, TAU);
    c.fill();
  }
  // a thin moon
  c.fillStyle = 'rgba(255,246,224,0.9)';
  c.beginPath();
  c.arc(sx(3.2), sy(15.2), 0.42 * u, 0, TAU);
  c.fill();
  c.fillStyle = '#4b3f8f';
  c.beginPath();
  c.arc(sx(3.36), sy(15.32), 0.39 * u, 0, TAU);
  c.fill();

  // high streaks
  for (const [x, y, ww, hh, s] of [[-14, 10.5, 16, 0.5, 1], [4, 11.8, 14, 0.45, 2], [20, 9.6, 18, 0.5, 3], [10, 8.2, 12, 0.4, 4], [-4, 7.4, 11, 0.4, 5], [30, 12.5, 16, 0.5, 6]]) {
    cloud(c, o, x, y, ww, hh, s, 'rgba(120,84,150,0.5)', 'rgba(255,140,130,0.55)');
  }
  // sunset cumulus, violet above and burning underneath
  for (const [x, y, ww, hh, s] of [[-9, 5.6, 9, 1.0, 11], [1.5, 6.3, 7.5, 0.9, 12], [11.5, 5.4, 8.5, 1.1, 13], [21, 6.2, 10, 1.0, 14], [6.4, 9.3, 6, 0.7, 15], [-18, 6.8, 9, 0.9, 16], [31, 5.2, 9, 1.0, 17], [15.5, 3.9, 6, 0.55, 18], [-3.5, 3.7, 6.5, 0.5, 19]]) {
    cloud(c, o, x, y, ww, hh, s, 'rgba(126,84,140,0.75)', 'rgba(255,170,96,0.9)');
    cloud(c, o, x + ww * 0.05, y - hh * 0.3, ww * 0.7, hh * 0.35, s + 40, 'rgba(255,196,120,0.6)', 'rgba(255,222,150,0.75)');
  }

  // distant sierra
  const ridge = (pts, fill) => {
    c.beginPath();
    c.moveTo(sx(pts[0][0]), sy(0));
    for (const [x, y] of pts) c.lineTo(sx(x), sy(y));
    c.lineTo(sx(pts[pts.length - 1][0]), sy(0));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };
  const far = [];
  const r2 = mulberry(5);
  for (let x = -44; x <= 58; x += 1.5) far.push([x, 0.55 + Math.sin(x * 0.31) * 0.2 + Math.sin(x * 0.83 + 1) * 0.12 + r2() * 0.1]);
  let mg = c.createLinearGradient(0, sy(1), 0, sy(0));
  mg.addColorStop(0, '#b77a9e');
  mg.addColorStop(1, '#f0a888');
  ridge(far, mg);

  // Iztaccihuatl, the sleeping woman
  const izta = [[-7.5, 0], [-6.2, 0.45], [-5.0, 0.8], [-4.2, 1.28], [-3.7, 1.5], [-3.3, 1.42], [-2.8, 1.12], [-2.2, 1.25], [-1.5, 1.62], [-0.6, 1.92], [0.1, 2.02], [0.7, 1.9], [1.3, 1.62], [1.9, 1.7], [2.5, 1.84], [3.0, 1.7], [3.5, 1.38], [4.1, 1.45], [4.6, 1.3], [5.2, 0.95], [6.0, 0.62], [7.0, 0.4], [8.5, 0]];
  mg = c.createLinearGradient(0, sy(2), 0, sy(0));
  mg.addColorStop(0, '#7a5a98');
  mg.addColorStop(0.55, '#a8709c');
  mg.addColorStop(1, '#e79c8a');
  ridge(izta, mg);
  // sunlit right-hand slopes
  c.save();
  c.beginPath();
  c.moveTo(sx(izta[0][0]), sy(0));
  for (const [x, y] of izta) c.lineTo(sx(x), sy(y));
  c.lineTo(sx(8.5), sy(0));
  c.clip();
  for (const [px, py, ww] of [[-3.7, 1.5, 1.2], [0.1, 2.02, 1.8], [2.5, 1.84, 1.2], [4.1, 1.45, 1.0]]) {
    c.fillStyle = 'rgba(255,170,130,0.42)';
    c.beginPath();
    c.moveTo(sx(px), sy(py + 0.05));
    c.lineTo(sx(px + ww), sy(0));
    c.lineTo(sx(px + ww * 0.25), sy(0));
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(70,50,120,0.25)';
    c.beginPath();
    c.moveTo(sx(px), sy(py + 0.05));
    c.lineTo(sx(px - ww * 0.3), sy(0));
    c.lineTo(sx(px - ww * 1.1), sy(0));
    c.closePath();
    c.fill();
  }
  // snow fields
  const snow = (pts, fill) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(sx(x), sy(y)) : c.moveTo(sx(x), sy(y))));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };
  snow([[-4.25, 1.26], [-3.7, 1.5], [-3.3, 1.42], [-2.95, 1.2], [-3.3, 1.26], [-3.55, 1.1], [-3.8, 1.3], [-4.0, 1.16]], '#ffe4d6');
  snow([[-1.9, 1.42], [-1.5, 1.62], [-0.6, 1.92], [0.1, 2.02], [0.7, 1.9], [1.3, 1.62], [1.9, 1.7], [2.5, 1.84], [3.0, 1.7], [3.4, 1.42], [3.0, 1.5], [2.7, 1.28], [2.3, 1.58], [1.9, 1.34], [1.4, 1.46], [1.0, 1.2], [0.5, 1.6], [0.0, 1.3], [-0.4, 1.62], [-0.9, 1.36], [-1.3, 1.5]], '#ffe4d6');
  snow([[0.1, 2.02], [0.7, 1.9], [1.3, 1.62], [1.0, 1.2], [0.5, 1.6], [0.3, 1.5]], 'rgba(255,196,160,0.75)');
  snow([[-1.9, 1.42], [-1.5, 1.62], [-0.6, 1.92], [-0.4, 1.62], [-0.9, 1.36], [-1.3, 1.5]], 'rgba(190,170,225,0.6)');
  snow([[3.7, 1.36], [4.1, 1.45], [4.6, 1.3], [4.9, 1.1], [4.5, 1.16], [4.2, 1.04], [4.0, 1.24]], '#ffdccc');
  c.restore();

  // Popocatepetl
  const px = 8.75;
  const pk = 2.16;
  c.beginPath();
  c.moveTo(sx(px - 4.6), sy(0));
  c.bezierCurveTo(sx(px - 2.6), sy(0.5), sx(px - 1.1), sy(1.3), sx(px - 0.3), sy(pk));
  c.lineTo(sx(px - 0.1), sy(pk - 0.07));
  c.lineTo(sx(px + 0.12), sy(pk - 0.03));
  c.lineTo(sx(px + 0.3), sy(pk - 0.1));
  c.bezierCurveTo(sx(px + 1.2), sy(1.25), sx(px + 2.8), sy(0.5), sx(px + 5), sy(0));
  c.closePath();
  mg = c.createLinearGradient(0, sy(pk), 0, sy(0));
  mg.addColorStop(0, '#6f5494');
  mg.addColorStop(0.5, '#9a6a9c');
  mg.addColorStop(1, '#e79c8a');
  c.fillStyle = mg;
  c.fill();
  c.save();
  c.clip();
  // lit flank
  c.fillStyle = 'rgba(255,160,120,0.45)';
  c.beginPath();
  c.moveTo(sx(px + 0.05), sy(pk));
  c.lineTo(sx(px + 5.2), sy(0));
  c.lineTo(sx(px + 0.9), sy(0));
  c.closePath();
  c.fill();
  // ravines
  c.strokeStyle = 'rgba(70,40,110,0.22)';
  c.lineWidth = 0.05 * u;
  for (const k of [-2.2, -1.3, -0.5, 0.6, 1.5, 2.6]) {
    c.beginPath();
    c.moveTo(sx(px + k * 0.14), sy(pk - 0.5));
    c.quadraticCurveTo(sx(px + k * 0.6), sy(0.9), sx(px + k * 1.25), sy(0));
    c.stroke();
  }
  // snow cap with ragged lower edge
  snow([[px - 0.9, 1.25], [px - 0.3, pk], [px - 0.1, pk - 0.07], [px + 0.12, pk - 0.03], [px + 0.3, pk - 0.1], [px + 0.95, 1.3], [px + 0.72, 1.36], [px + 0.55, 1.12], [px + 0.36, 1.42], [px + 0.14, 1.16], [px - 0.06, 1.46], [px - 0.26, 1.2], [px - 0.44, 1.44], [px - 0.62, 1.22]], '#ffe8dc');
  snow([[px - 0.9, 1.25], [px - 0.3, pk], [px - 0.1, pk - 0.07], [px - 0.06, 1.46], [px - 0.26, 1.2], [px - 0.44, 1.44], [px - 0.62, 1.22]], 'rgba(186,166,226,0.7)');
  snow([[px + 0.12, pk - 0.03], [px + 0.3, pk - 0.1], [px + 0.95, 1.3], [px + 0.72, 1.36], [px + 0.55, 1.12], [px + 0.36, 1.42]], 'rgba(255,190,150,0.65)');
  c.restore();
  // the fumarole: a plume leaning with the wind
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const cx = px + 0.05 + t * t * 4.2 + t * 0.8;
    const cy = pk + 0.05 + t * 2.3 - t * t * 0.5;
    const r = (0.12 + t * 0.75) * u;
    const gg = c.createRadialGradient(sx(cx), sy(cy), 0, sx(cx), sy(cy), r);
    const a = 0.5 * (1 - t) + 0.05;
    gg.addColorStop(0, `rgba(255,214,190,${a})`);
    gg.addColorStop(0.6, `rgba(214,150,170,${a * 0.6})`);
    gg.addColorStop(1, 'rgba(200,140,170,0)');
    c.fillStyle = gg;
    c.beginPath();
    c.arc(sx(cx), sy(cy), r, 0, TAU);
    c.fill();
  }

  // the city's far edge, sunk in haze, with the first lights
  const r3 = mulberry(31);
  for (let x = -44; x < 58; ) {
    const bw = 0.35 + r3() * 0.7;
    const bh = 0.12 + r3() * r3() * 0.5;
    c.fillStyle = `rgba(${150 + r3() * 30},${98 + r3() * 20},${128 + r3() * 20},0.55)`;
    c.fillRect(sx(x), sy(bh), bw * u, bh * u);
    if (r3() < 0.6) {
      c.fillStyle = 'rgba(255,226,150,0.8)';
      for (let k = 0; k < 3; k++) c.fillRect(sx(x + r3() * bw), sy(bh * r3()), 2, 2);
    }
    x += bw + r3() * 0.1;
  }
  const hz = c.createLinearGradient(0, sy(0), 0, sy(1.7));
  hz.addColorStop(0, 'rgba(255,190,130,0.85)');
  hz.addColorStop(0.45, 'rgba(255,170,120,0.35)');
  hz.addColorStop(1, 'rgba(255,160,120,0)');
  c.fillStyle = hz;
  c.fillRect(0, sy(1.7), w, 1.7 * u);
}

// ---------------------------------------------------------------- the city

function mexFlag(c, w, h) {
  c.fillStyle = '#0b6b47';
  c.fillRect(0, 0, w / 3, h);
  c.fillStyle = '#f7f4ec';
  c.fillRect(w / 3, 0, w / 3, h);
  c.fillStyle = '#c8232c';
  c.fillRect((w * 2) / 3, 0, w / 3 + 1, h);
  c.fillStyle = '#8a5a2a';
  c.beginPath();
  c.ellipse(w / 2, h / 2 - 2, 9, 8, 0, 0, TAU);
  c.fill();
  c.strokeStyle = '#3f8a3a';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(w / 2, h / 2, 13, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();
}

// ---------------------------------------------------------------- shared little helpers

const OCT = (r) => new THREE.OctahedronGeometry(r, 0);
const FLOWERS = ['#e0388a', '#f59a1c', '#f6c81f', '#fff3e0', '#c83a6a', '#ff7a2a'];

// Lays geometry whose length runs along +y (height 1, centred) between two points.
const _up = new THREE.Vector3(0, 1, 0);
const _dv = new THREE.Vector3();
const _qa = new THREE.Quaternion();
const _ea = new THREE.Euler();
function aim(b, geo, from, to, color, o = {}) {
  _dv.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const len = _dv.length();
  _dv.multiplyScalar(1 / len);
  _qa.setFromUnitVectors(_up, _dv);
  _ea.setFromQuaternion(_qa);
  const w = o.w || [1, 1];
  b.add(geo, color, { mat: o.mat, to: o.to, at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], rot: [_ea.x, _ea.y, _ea.z], scale: [w[0], len, w[1]] });
}

// points of an ellipse (or a capsule when hx > hz) in the XY plane
function capsule(hx, hz, n = 10) {
  const pts = [];
  const r = Math.min(hx, hz);
  const s = hx - r;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI;
    pts.push([s + Math.cos(a) * r, Math.sin(a) * hz]);
  }
  for (let i = 0; i <= n; i++) {
    const a = Math.PI / 2 + (i / n) * Math.PI;
    pts.push([-s + Math.cos(a) * r, Math.sin(a) * hz]);
  }
  return pts;
}
function ellipse(rx, rz, n = 28) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    pts.push([Math.cos(a) * rx, Math.sin(a) * rz]);
  }
  return pts;
}
// a flat slab from an outline in plan (x, z), top at y
function slab(b, pts, y, h, color, o = {}) {
  const g = G.extrude(pts.map(([x, z]) => [x, -z]), h, o.holes ? { holes: o.holes.map((hp) => hp.map(([x, z]) => [x, -z])) } : {});
  b.add(g, color, { at: [o.x || 0, y - h / 2, o.z || 0], rot: [-Math.PI / 2, 0, 0], mat: o.mat, to: o.to });
}

// ---------------------------------------------------------------- Chapultepec

const HILL = [[1, 0], [0.97, 0.18], [0.86, 0.42], [0.68, 0.66], [0.47, 0.85], [0.3, 0.96], [0, 1]];
function hillAt(k) {
  const t = Math.min(0.999, Math.max(0, k)) * (HILL.length - 1);
  const i = Math.floor(t);
  const f = t - i;
  return [HILL[i][0] + (HILL[i + 1][0] - HILL[i][0]) * f, HILL[i][1] + (HILL[i + 1][1] - HILL[i][1]) * f];
}

function castleFlag(b, x, y, z) {
  b.add(G.cyl(0.007, 0.009, 0.34, 4, { base: true }), '#e8e8e8', { at: [x, y, z], mat: 'metal' });
  for (const [k, c] of [[0, '#0b6b47'], [1, '#f7f4ec'], [2, '#c8232c']]) b.add(G.box(0.05, 0.1, 0.006), c, { at: [x + 0.03 + k * 0.05, y + 0.28, z] });
}

function chapultepec(b, W, rng, x, z) {
  const y = Y0;
  const SX = 1.95;
  const SY = 1.02;
  const SZ = 1.2;
  // the hill of the grasshopper: rock under a cloak of trees
  b.add(G.lathe(HILL, 16), '#34502c', { at: [x, y, z], scale: [SX, SY, SZ], to: '#7d8a4c', mat: 'flat' });
  const P = (a, k, out = 1) => {
    const [r, h] = hillAt(k);
    return [x + Math.cos(a) * r * SX * out, y + h * SY, z + Math.sin(a) * r * SZ * out];
  };
  // grey crags on the steep front
  for (let i = 0; i < 5; i++) {
    const a = 0.5 + (i / 4) * 2.1;
    const p = P(a, 0.42 + rng() * 0.25, 0.98);
    b.add(G.ico(0.17 + rng() * 0.08, 0), '#8c8273', { at: p, scale: [1.4, 0.8, 0.9], rot: [rng(), rng() * 3, rng()], to: '#b9ae9b', mat: 'flat' });
  }
  // the woods of the Bosque, thicker low down
  const greens = [['#2c5530', '#5f8f45'], ['#34603a', '#79a653'], ['#3d5f2c', '#8aa84e']];
  for (let i = 0; i < 46; i++) {
    const a = rng() * TAU;
    let k = Math.pow(rng(), 1.3) * 0.72;
    if (Math.sin(a) > -0.2) k = Math.min(k, 0.5); // keep the summit clear in front of the castle
    const p = P(a, k, 1.02);
    const r = 0.2 + rng() * 0.12 - k * 0.06;
    const g = greens[i % 3];
    b.add(G.ico(r, 0), g[0], { at: [p[0], p[1] + r * 0.45, p[2]], rot: [rng() * 3, rng() * 3, 0], scale: [1.15, 0.85, 1.1], to: g[1], mat: 'flat' });
  }
  // a few jacarandas in bloom on the lower slopes
  for (const a of [0.7, 1.9, 2.6]) {
    const p = P(a, 0.1, 1.04);
    b.add(G.ico(0.22, 0), '#7d52bb', { at: [p[0], p[1] + 0.2, p[2]], scale: [1.2, 0.75, 1.1], to: '#d7b4f7', mat: 'flat' });
  }
  // the path winding up
  for (let i = 0; i < 6; i++) {
    const p = P(1.25 + (i % 2 ? 0.5 : -0.4), 0.15 + i * 0.12, 1.0);
    b.add(G.box(0.28, 0.02, 0.06), '#d8c7a2', { at: p, rot: [0, i % 2 ? 0.5 : -0.5, 0.18] });
  }

  // the castle on the summit, a little larger than the hill would hold
  const cy = y + SY * 0.93;
  const cz = z + 0.05;
  const S = 1.3;
  W.xf = { s: S, x: x * (1 - S), y: cy * (1 - S), z: cz * (1 - S) };
  b.sub({ at: [x * (1 - S), cy * (1 - S), cz * (1 - S)], scale: S }, (p) => castle(p, W, rng, x, cy, cz));
  W.xf = null;
}

function castle(b, W, rng, x, cy, cz) {
  const cream = '#eadcbc';
  const creamHi = '#fbf3e0';
  const trim = '#c9b48e';
  // terrace walls of grey stone
  b.add(G.box(2.55, 0.2, 1.05, { base: true }), '#857a68', { at: [x, cy - 0.12, cz], to: '#b3a88f' });
  for (let i = 0; i < 9; i++) b.add(G.box(0.06, 0.2, 0.06, { base: true }), '#9b8f79', { at: [x - 1.2 + i * 0.3, cy - 0.12, cz + 0.53] });
  b.add(G.box(2.6, 0.03, 1.1, { base: true }), '#d6cab0', { at: [x, cy + 0.08, cz] });
  const by = cy + 0.11;
  // the long palace wing with arched windows
  const ww = 2.2;
  b.add(G.box(ww - 0.03, 0.36, 0.56, { base: true }), cream, { at: [x, by, cz - 0.12], to: creamHi });
  W.box(x, by, cz - 0.12, ww, 0.56, [0.36], 11, 3, () => (rng() < 0.45 ? 'ma1' : 'ma0'));
  b.add(G.box(ww + 0.06, 0.035, 0.62, { base: true }), creamHi, { at: [x, by + 0.36, cz - 0.12] });
  // the open arcade of the terrace in front, with its balustrade
  const az = cz + 0.3;
  b.add(G.box(ww - 0.1, 0.02, 0.2, { base: true }), '#e9dfc9', { at: [x, by, az - 0.02] });
  for (let i = 0; i < 15; i++) b.add(G.cyl(0.014, 0.016, 0.22, 5, { base: true }), creamHi, { at: [x - ww / 2 + 0.12 + i * ((ww - 0.24) / 14), by, az + 0.06] });
  b.add(G.box(ww - 0.06, 0.05, 0.14, { base: true }), trim, { at: [x, by + 0.22, az + 0.02], to: creamHi });
  b.add(G.box(ww - 0.06, 0.012, 0.012), '#f6eedc', { at: [x, by + 0.31, az + 0.08] });
  for (let i = 0; i < 22; i++) b.add(G.box(0.012, 0.04, 0.012, { base: true }), '#f6eedc', { at: [x - ww / 2 + 0.06 + i * ((ww - 0.12) / 21), by + 0.27, az + 0.08] });
  // upper storey on the east half, and the Alcazar's balustraded roofs
  b.add(G.box(1.05, 0.27, 0.42, { base: true }), cream, { at: [x + 0.45, by + 0.395, cz - 0.18], to: creamHi });
  W.box(x + 0.45, by + 0.395, cz - 0.18, 1.05, 0.42, [0.27], 6, 2, () => (rng() < 0.5 ? 'mb1' : 'mb0'));
  b.add(G.box(1.11, 0.03, 0.48, { base: true }), creamHi, { at: [x + 0.45, by + 0.665, cz - 0.18] });
  for (let i = 0; i < 12; i++) b.add(G.box(0.014, 0.04, 0.014, { base: true }), '#f6eedc', { at: [x - 0.07 + i * 0.094, by + 0.695, cz + 0.04] });
  // the stained-glass gallery glowing on the west end
  b.add(G.box(0.62, 0.16, 0.02), '#ffb35a', { at: [x - 0.72, by + 0.24, cz + 0.165], mat: 'glow' });
  for (let i = 0; i < 6; i++) b.add(G.box(0.014, 0.17, 0.025), trim, { at: [x - 1.0 + i * 0.11, by + 0.24, cz + 0.168] });
  // the Caballero Alto, the watch tower, with its little pavilion and flag
  const tx = x - 0.18;
  const tz = cz - 0.2;
  b.add(G.box(0.34, 0.62, 0.32, { base: true }), cream, { at: [tx, by + 0.36, tz], to: creamHi });
  W.box(tx, by + 0.45, tz, 0.34, 0.32, [0.24, 0.22], 2, 2, () => (rng() < 0.4 ? 'mb1' : 'mb0'));
  b.add(G.box(0.4, 0.035, 0.38, { base: true }), creamHi, { at: [tx, by + 0.98, tz] });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(G.sphere(0.022, 6, 4), creamHi, { at: [tx + sx * 0.18, by + 1.04, tz + sz * 0.17] });
  b.add(G.box(0.16, 0.12, 0.16, { base: true }), cream, { at: [tx, by + 1.015, tz] });
  b.add(G.dome(0.1, 10, 4), '#c9b48e', { at: [tx, by + 1.135, tz], scale: [1, 0.7, 1] });
  castleFlag(b, tx, by + 1.2, tz);
  // the round keep at the east end, crenellated
  const kx = x + 1.08;
  b.add(G.cyl(0.18, 0.19, 0.56, 12, { base: true }), cream, { at: [kx, by, cz - 0.02], to: creamHi });
  b.add(G.cyl(0.21, 0.21, 0.04, 12, { base: true }), creamHi, { at: [kx, by + 0.56, cz - 0.02] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    b.add(G.box(0.06, 0.06, 0.04, { base: true }), cream, { at: [kx + Math.cos(a) * 0.19, by + 0.6, cz - 0.02 + Math.sin(a) * 0.19], rot: [0, -a, 0] });
  }
  for (let i = 0; i < 3; i++) b.add(G.box(0.05, 0.1, 0.012), '#ffcf86', { at: [kx - 0.08 + i * 0.08, by + 0.32, cz + 0.17], mat: 'glow' });
}

function lake(b, x, z, rx, rz, rng) {
  const y = Y0;
  slab(b, ellipse(rx + 0.12, rz + 0.1), y + 0.03, 0.03, '#cdbf9f', { x, z, holes: [ellipse(rx, rz)] });
  slab(b, ellipse(rx + 0.02, rz + 0.02), y + 0.005, 0.02, '#3c4f3e', { x, z });
  slab(b, ellipse(rx, rz), y + 0.012, 0.01, '#2d6c82', { x, z, mat: 'paint' });
  // lily pads and reeds by the banks
  for (let i = 0; i < 14; i++) {
    const a = rng() * TAU;
    const k = 0.78 + rng() * 0.16;
    b.add(G.cyl(0.05, 0.05, 0.006, 7, { base: true }), '#4f8c44', { at: [x + Math.cos(a) * rx * k, y + 0.014, z + Math.sin(a) * rz * k], to: '#7fb85e' });
  }
  for (let i = 0; i < 10; i++) {
    const a = Math.PI + 0.3 + rng() * 2.6;
    b.add(G.cone(0.03, 0.18, 4, { base: true }), '#5f7f3a', { at: [x + Math.cos(a) * rx * 0.97, y + 0.01, z + Math.sin(a) * rz * 0.97], to: '#a9b85e', mat: 'flat' });
  }
  // the jet in the lake
  b.add(G.cyl(0.07, 0.08, 0.03, 8, { base: true }), '#cdbf9f', { at: [x + rx * 0.45, y + 0.01, z - rz * 0.2] });
  b.add(G.cone(0.035, 0.42, 6, { base: true }), '#e8f6ff', { at: [x + rx * 0.45, y + 0.03, z - rz * 0.2], mat: 'glow' });
  b.add(G.cyl(0.11, 0.11, 0.004, 10, { base: true }), '#cfeaf2', { at: [x + rx * 0.45, y + 0.018, z - rz * 0.2], mat: 'glow' });
  // a landing stage with a kiosk renting the boats
  const lx = x - rx * 0.62;
  const lz = z - rz * 0.72;
  b.add(G.box(0.5, 0.03, 0.2, { base: true }), '#8a6440', { at: [lx, y + 0.015, lz + 0.05] });
  b.add(G.box(0.3, 0.2, 0.18, { base: true }), '#e9dcc0', { at: [lx - 0.1, y, lz - 0.12] });
  b.add(G.prism(0.36, 0.1, 0.24), '#b0473a', { at: [lx - 0.1, y + 0.2, lz - 0.12], rot: [0, Math.PI / 2, 0] });
}

// Hired rowing boats on the lake. One small group that drifts as a whole.
function rowingBoats(x, z, rx, rz) {
  const b = new Bake();
  const hull = [[-0.16, -0.05], [0.08, -0.06], [0.19, 0], [0.08, 0.06], [-0.16, 0.05]];
  const colours = ['#e8473a', '#2f8fd0', '#f2b630', '#3aa060', '#e0598b', '#f07f2a', '#f4f1ea'];
  const spots = [[-0.55, 0.15, 0.4], [-0.1, -0.3, 2.2], [0.35, 0.35, -0.6], [0.7, -0.1, 3.4], [-0.95, -0.25, 1.3], [0.05, 0.05, 5.0], [-0.4, 0.45, 2.9]];
  spots.forEach(([u, v, rot], i) => {
    const bx = x + u * rx;
    const bz = z + v * rz;
    b.sub({ at: [bx, Y0 + 0.018, bz], rot: [0, rot, 0] }, (p) => {
      slab(p, hull, 0.045, 0.045, colours[i], { mat: 'paint' });
      slab(p, hull.map(([a, c]) => [a * 0.82, c * 0.7]), 0.05, 0.01, '#f2ead8');
      p.add(G.box(0.02, 0.012, 0.1), '#8a6440', { at: [0.02, 0.05, 0] });
      // the rower, and a passenger under a sunshade now and then
      p.add(G.cyl(0.022, 0.028, 0.07, 5, { base: true }), ['#f4f1ea', '#2f9c8a', '#d6453a'][i % 3], { at: [-0.02, 0.05, 0] });
      p.add(G.sphere(0.02, 6, 4), '#c98e62', { at: [-0.02, 0.14, 0] });
      for (const s of [-1, 1]) p.add(G.box(0.012, 0.006, 0.2), '#d8c7a2', { at: [-0.0, 0.07, s * 0.1], rot: [s * 0.25, 0.4 * s, 0] });
      if (i % 2) {
        p.add(G.sphere(0.018, 6, 4), '#b97c52', { at: [0.1, 0.1, 0] });
        p.add(G.cyl(0.002, 0.002, 0.12, 3, { base: true }), '#555', { at: [0.1, 0.05, 0] });
        p.add(G.cone(0.07, 0.04, 8, { base: true }), colours[(i + 3) % colours.length], { at: [0.1, 0.16, 0] });
      }
    });
  });
  const g = b.build();
  g.name = 'mexico-boats';
  return g;
}

// ---------------------------------------------------------------- Torre Reforma and Torre BBVA

function torreReforma(b, rng, x, z, h) {
  const conc = '#b4aa9d';
  const concHi = '#ddd4c6';
  b.add(G.box(1.25, 0.06, 1.25, { base: true }), '#8f877b', { at: [x, Y0, z] });
  b.sub({ at: [x, Y0 + 0.06, z], rot: [0, -0.6, 0] }, (p) => {
    const lo = 0.26 * h;
    // the body: concrete flanks, a vertical front low down, then the long slope
    const prof = [[-0.45, 0], [0.45, 0], [0.45, h], [0.02, h], [-0.45, lo]];
    p.add(G.extrude(prof, 0.8), conc, { rot: [0, Math.PI / 2, 0], to: concHi });
    // glass on the front: vertical, then sloping back
    const glass = '#4b5568';
    const glassHi = '#e8a08a';
    p.add(G.box(0.74, lo, 0.02, { base: true }), glass, { at: [0, 0, 0.455], to: '#6a6f86', mat: 'paint' });
    const run = h - lo;
    const back = 0.43;
    const L = Math.hypot(run, back);
    const al = Math.atan2(back, run);
    p.sub({ at: [0, lo, 0.455], rot: [-al, 0, 0] }, (q) => {
      q.add(G.box(0.74, L, 0.02, { base: true }), '#55607a', { to: glassHi, mat: 'paint' });
      for (let yy = 0.16; yy < L; yy += 0.16) q.add(G.box(0.76, 0.012, 0.012), '#d8cfc2', { at: [0, yy, 0.014], mat: 'metal' });
      for (const xx of [-0.25, 0, 0.25]) q.add(G.box(0.01, L, 0.012, { base: true }), '#d8cfc2', { at: [xx, 0, 0.014], mat: 'metal' });
    });
    for (let yy = 0.13; yy < lo; yy += 0.13) p.add(G.box(0.76, 0.012, 0.012), '#d8cfc2', { at: [0, yy, 0.47], mat: 'metal' });
    // the concrete flank: rows of slot windows that shift every few floors
    const fl = 0.13;
    for (let j = 1; j * fl < h - 0.12; j++) {
      const yy = j * fl;
      const front = yy < lo ? 0.42 : 0.42 - ((yy - lo) / run) * 0.43;
      const shift = Math.floor(j / 3) % 3;
      for (let k = 0; k < 3; k++) {
        const zc = -0.33 + k * 0.26 + shift * 0.07;
        if (zc + 0.07 > front - 0.04) continue;
        p.add(G.box(0.012, 0.045, 0.14), (j * 7 + k) % 5 === 0 ? '#ffd59a' : '#3b3540', { at: [0.405, yy, zc], mat: (j * 7 + k) % 5 === 0 ? 'glow' : 'matte' });
      }
    }
    // a lobby glowing at the foot
    p.add(G.box(0.5, 0.16, 0.02, { base: true }), '#ffcf86', { at: [0, 0, 0.47], mat: 'glow' });
  });
}

const _latTex = { t: null };
function latticeTex() {
  if (_latTex.t) return _latTex.t;
  _latTex.t = canvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const line = (x0, y0, x1, y1) => {
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    };
    const X = (off, col, lw) => {
      c.strokeStyle = col;
      c.lineWidth = lw;
      for (const dx of [-w, 0, w]) {
        line(dx + off, off, dx + w + off, h + off);
        line(dx + w + off, off, dx + off, h + off);
      }
    };
    X(5, '#6d665c', 30);
    X(0, '#e3ddd1', 26);
    X(-3, '#fbf8f2', 8);
  });
  _latTex.t.wrapS = _latTex.t.wrapT = THREE.RepeatWrapping;
  return _latTex.t;
}

// Textured quads (the BBVA tower's sunshade lattice).
class Quads {
  constructor() {
    this.pos = [];
    this.uv = [];
    this.nor = [];
  }

  // a vertical quad from (ax, az) to (bx, bz), y0 to y1, with u running 0..nu and v 0..nv
  wall(ax, az, bx, bz, y0, y1, nu, nv, nx, nz) {
    this.pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
    this.uv.push(0, 0, nu, 0, nu, nv, 0, 0, nu, nv, 0, nv);
    for (let k = 0; k < 6; k++) this.nor.push(nx, 0, nz);
  }

  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    return new THREE.Mesh(g, material);
  }
}

function torreBBVA(b, Q, x, z, h) {
  const s = 0.46; // half width of the lattice
  const y = Y0 + 0.22;
  b.add(G.box(1.3, 0.22, 1.2, { base: true }), '#5c5a58', { at: [x, Y0, z], to: '#8a8783' });
  b.add(G.box(0.9, 0.14, 0.02), '#ffcf86', { at: [x, Y0 + 0.1, z + 0.605], mat: 'glow' });
  // the glazed core, opened twice by sky gardens
  const gaps = [0.36, 0.7];
  let y0 = y;
  for (const g of [...gaps, 1.0]) {
    const y1 = y + g * h - (g < 1 ? 0.06 : 0.02);
    b.add(G.box(0.8, y1 - y0, 0.8, { base: true }), '#2c3c4c', { at: [x, y0, z], to: '#5e7e94', mat: 'paint' });
    for (let yy = y0 + 0.12; yy < y1; yy += 0.12) b.add(G.box(0.81, 0.008, 0.81), '#9fb2be', { at: [x, yy, z] });
    if (g < 1) {
      // a garden two floors high: planting, a lit room behind
      b.add(G.box(0.86, 0.02, 0.86, { base: true }), '#cfc8bb', { at: [x, y1, z] });
      b.add(G.box(0.4, 0.12, 0.4, { base: true }), '#ffd08a', { at: [x, y1 + 0.02, z], mat: 'glow' });
      for (let i = 0; i < 7; i++) b.add(G.ico(0.07, 0), '#3f7d3c', { at: [x - 0.3 + i * 0.1, y1 + 0.06, z + 0.3], to: '#7fb85e', mat: 'flat' });
      y0 = y1 + 0.12;
    }
  }
  // the sunshade lattice on the four faces
  const top = y + h + 0.12;
  const nu = 3;
  const nv = Math.round(((top - y) / (2 * s)) * nu);
  Q.wall(x - s, z + s, x + s, z + s, y, top, nu, nv, 0, 1);
  Q.wall(x + s, z + s, x + s, z - s, y, top, nu, nv, 1, 0);
  Q.wall(x - s, z - s, x - s, z + s, y, top, nu, nv, -1, 0);
  Q.wall(x + s, z - s, x - s, z - s, y, top, nu, nv, 0, -1);
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) b.add(G.box(0.04, top - y, 0.04, { base: true }), '#e8e2d6', { at: [x + sx * s, y, z + sz * s] });
  b.add(G.box(2 * s + 0.04, 0.035, 2 * s + 0.04, { base: true }), '#e8e2d6', { at: [x, top, z] });
  b.add(G.box(0.4, 0.1, 0.3, { base: true }), '#707a84', { at: [x + 0.1, y + h, z - 0.1] });
  b.add(G.cyl(0.006, 0.01, 0.3, 4, { base: true }), '#d5dade', { at: [x - 0.25, top, z], mat: 'metal' });
  b.add(G.sphere(0.025, 6, 4), '#ff4a3a', { at: [x - 0.25, top + 0.31, z], mat: 'glow' });
}

// ---------------------------------------------------------------- the Zocalo

function cathedral(b, rng, x, z) {
  const y = Y0;
  const st = '#b3a58f';
  const hi = '#e2d6bf';
  const dk = '#8c806c';
  // the atrium with its railing
  b.add(G.box(2.75, 0.05, 2.1, { base: true }), '#a99d89', { at: [x + 0.2, y, z + 0.05] });
  for (let i = 0; i <= 26; i++) b.add(G.box(0.015, 0.1, 0.015, { base: true }), '#3a3530', { at: [x - 1.15 + i * 0.1, y + 0.05, z + 1.07] });
  b.add(G.box(2.65, 0.014, 0.014), '#3a3530', { at: [x + 0.15, y + 0.15, z + 1.07] });
  const by = y + 0.05;
  // nave, aisles and chapels
  b.add(G.box(2.05, 0.72, 1.6, { base: true }), dk, { at: [x, by, z - 0.15], to: st });
  b.add(G.box(1.2, 0.98, 1.65, { base: true }), st, { at: [x, by, z - 0.15], to: hi });
  b.add(G.box(1.26, 0.03, 1.7, { base: true }), hi, { at: [x, by + 0.98, z - 0.15] });
  b.add(G.box(2.1, 0.03, 1.64, { base: true }), hi, { at: [x, by + 0.72, z - 0.15] });
  for (let i = 0; i < 6; i++) b.add(G.box(0.05, 0.12, 0.05, { base: true }), hi, { at: [x - 0.95 + (i % 3) * 0.12 + (i > 2 ? 1.66 : 0), by + 0.75, z + 0.55] });
  // the central facade: three portals, two orders of columns, the clock and the virtues
  const fz = z + 0.67;
  b.add(G.extrude([[-0.56, 0], [0.56, 0], [0.56, 1.08], [0.3, 1.08], [0.3, 1.24], [0.13, 1.24], [0.13, 1.42], [-0.13, 1.42], [-0.13, 1.24], [-0.3, 1.24], [-0.3, 1.08], [-0.56, 1.08]], 0.12), st, { at: [x, by, fz], to: hi });
  const door = (dx, w, hh) => {
    const pts = [[-w, 0], [w, 0], [w, hh]];
    for (let i = 1; i <= 6; i++) pts.push([Math.cos((i / 6) * Math.PI) * w, hh + Math.sin((i / 6) * Math.PI) * w]);
    b.add(G.extrude(pts, 0.02), '#3c2a20', { at: [x + dx, by, fz + 0.065] });
  };
  door(0, 0.09, 0.26);
  door(-0.34, 0.065, 0.2);
  door(0.34, 0.065, 0.2);
  b.add(G.box(0.08, 0.05, 0.01), '#ffcf86', { at: [x, by + 0.3, fz + 0.077], mat: 'glow' });
  for (const lv of [[0, 0.5], [0.52, 0.42]]) {
    for (const dx of [-0.48, -0.2, 0.2, 0.48]) b.add(G.cyl(0.018, 0.02, lv[1], 6, { base: true }), hi, { at: [x + dx, by + lv[0], fz + 0.08] });
    b.add(G.box(1.12, 0.03, 0.05), hi, { at: [x, by + lv[0] + lv[1] + 0.015, fz + 0.075] });
  }
  b.add(G.cyl(0.07, 0.07, 0.015, 12), '#f3ead6', { at: [x, by + 1.17, fz + 0.07], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.05, 0.05, 0.016, 12), '#2f3438', { at: [x, by + 1.17, fz + 0.072], rot: [Math.PI / 2, 0, 0] });
  for (const dx of [-0.08, 0, 0.08]) {
    b.add(G.cyl(0.014, 0.02, 0.08, 5, { base: true }), hi, { at: [x + dx, by + 1.42, fz] });
    b.add(G.sphere(0.014, 5, 4), hi, { at: [x + dx, by + 1.51, fz] });
  }
  // the twin bell towers with their bell-shaped caps
  for (const s of [-1, 1]) {
    const tx = x + s * 0.82;
    const tz = z + 0.55;
    b.add(G.box(0.52, 1.08, 0.52, { base: true }), st, { at: [tx, by, tz], to: hi });
    for (const dx of [-0.2, 0.2]) b.add(G.box(0.04, 1.0, 0.03, { base: true }), hi, { at: [tx + dx, by, tz + 0.265] });
    b.add(G.box(0.58, 0.045, 0.58, { base: true }), hi, { at: [tx, by + 1.08, tz] });
    const bel = by + 1.125;
    b.add(G.box(0.44, 0.42, 0.44, { base: true }), st, { at: [tx, bel, tz], to: hi });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      for (const off of [-0.1, 0.1]) {
        b.add(G.box(0.08, 0.22, 0.02), '#2e2622', { at: [tx + Math.sin(a) * 0.222 + Math.cos(a) * off, bel + 0.2, tz + Math.cos(a) * 0.222 - Math.sin(a) * off], rot: [0, a, 0] });
      }
    }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(G.cyl(0.022, 0.022, 0.42, 5, { base: true }), hi, { at: [tx + sx * 0.22, bel, tz + sz * 0.22] });
    b.add(G.box(0.5, 0.04, 0.5, { base: true }), hi, { at: [tx, bel + 0.42, tz] });
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(G.sphere(0.026, 6, 4), hi, { at: [tx + sx * 0.22, bel + 0.5, tz + sz * 0.22] });
    b.add(G.lathe([[0.19, 0], [0.19, 0.04], [0.16, 0.1], [0.1, 0.2], [0.115, 0.25], [0.065, 0.31], [0.025, 0.35], [0.001, 0.36]], 12), '#a39886', { at: [tx, bel + 0.46, tz], to: '#ddd3c2' });
    b.add(G.sphere(0.025, 6, 4), GOLD, { at: [tx, bel + 0.84, tz], mat: 'metal' });
    b.add(G.box(0.01, 0.1, 0.01, { base: true }), IRON, { at: [tx, bel + 0.86, tz] });
    b.add(G.box(0.05, 0.01, 0.01), IRON, { at: [tx, bel + 0.93, tz] });
  }
  // the dome over the crossing
  const dz = z - 0.45;
  b.add(G.cyl(0.3, 0.32, 0.24, 8, { base: true }), st, { at: [x, by + 0.98, dz], to: hi, mat: 'flat' });
  b.add(G.lathe([[0.34, 0], [0.33, 0.06], [0.27, 0.2], [0.16, 0.3], [0.05, 0.34], [0.05, 0.42], [0.001, 0.44]], 12), '#b8ae9c', { at: [x, by + 1.22, dz], to: '#efe6d4' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    b.add(G.box(0.03, 0.3, 0.02), hi, { at: [x + Math.sin(a) * 0.27, by + 1.31, dz + Math.cos(a) * 0.27], rot: [-0.7 * Math.cos(a), a, 0.7 * Math.sin(a) * 0] });
  }
  b.add(G.sphere(0.03, 6, 4), GOLD, { at: [x, by + 1.7, dz], mat: 'metal' });
  // the Sagrario: red tezontle and a lacework of carved stone
  const sx = x + 1.42;
  b.add(G.box(0.74, 0.74, 1.1, { base: true }), TEZONTLE, { at: [sx, by, z - 0.05], to: '#b8614c' });
  b.add(G.box(0.8, 0.03, 1.16, { base: true }), hi, { at: [sx, by + 0.74, z - 0.05] });
  b.add(G.extrude([[-0.24, 0], [0.24, 0], [0.24, 0.78], [0.16, 0.86], [0.08, 0.84], [0, 0.98], [-0.08, 0.84], [-0.16, 0.86], [-0.24, 0.78]], 0.06), '#e6d2a6', { at: [sx, by, z + 0.52], to: '#fbefcf' });
  for (let i = 0; i < 4; i++) b.add(G.box(0.03, 0.66, 0.02, { base: true }), '#cdb78a', { at: [sx - 0.15 + i * 0.1, by + 0.04, z + 0.56] });
  b.add(G.extrude([[-0.06, 0], [0.06, 0], [0.06, 0.16], [0, 0.22], [-0.06, 0.16]], 0.02), '#3c2a20', { at: [sx, by, z + 0.56] });
  b.add(G.cyl(0.14, 0.15, 0.1, 8, { base: true }), hi, { at: [sx, by + 0.77, z - 0.2] });
  b.add(G.dome(0.14, 10, 4), '#d9892a', { at: [sx, by + 0.87, z - 0.2], to: '#f7d660', mat: 'paint' });
}

function palacioNacional(b, W, rng, x, z, w) {
  const y = Y0;
  const d = 1.0;
  const hi = '#e6d6b6';
  b.add(G.box(w + 0.08, 0.06, d + 0.08, { base: true }), '#8f877b', { at: [x, y, z] });
  const by = y + 0.06;
  const rows = [0.36, 0.3, 0.28];
  const H = 0.94;
  b.add(G.box(w - 0.03, H, d - 0.03, { base: true }), TEZONTLE, { at: [x, by, z] });
  W.box(x, by, z, w, d, rows, Math.round(w / 0.27), 3, (face, i, j) => (j === 0 ? (rng() < 0.25 ? 'tzs' : 'tzd') : rng() < 0.32 ? 'tz1' : 'tz0'));
  for (const yy of [0.36, 0.66]) b.add(G.box(w + 0.04, 0.025, d + 0.04), hi, { at: [x, by + yy, z] });
  b.add(G.box(w + 0.1, 0.045, d + 0.1, { base: true }), hi, { at: [x, by + H, z] });
  // the parapet with merlons all along the top
  b.add(G.box(w, 0.06, 0.04, { base: true }), TEZONTLE, { at: [x, by + H + 0.045, z + d / 2 - 0.02], to: '#b8614c' });
  for (let i = 0; i <= Math.round(w / 0.18); i++) b.add(G.box(0.05, 0.06, 0.05, { base: true }), hi, { at: [x - w / 2 + i * (w / Math.round(w / 0.18)), by + H + 0.1, z + d / 2 - 0.02] });
  // corner towers
  for (const s of [-1, 1]) {
    const tx = x + s * (w / 2 - 0.22);
    b.add(G.box(0.46, H + 0.18, d + 0.06, { base: true }), '#a5513f', { at: [tx, by, z + 0.02], to: '#bd6a52' });
    W.box(tx, by + 0.36, z + 0.02, 0.46, d + 0.06, [0.3, 0.28], 2, 3, () => (rng() < 0.3 ? 'tz1' : 'tz0'), 'f');
    b.add(G.box(0.52, 0.045, d + 0.12, { base: true }), hi, { at: [tx, by + H + 0.18, z + 0.02] });
    for (const dx of [-0.2, 0, 0.2]) b.add(G.box(0.05, 0.07, 0.05, { base: true }), hi, { at: [tx + dx, by + H + 0.225, z + d / 2 + 0.03] });
  }
  // the central portal with the bell of Dolores above
  const pw = 0.78;
  b.add(G.box(pw, H + 0.3, d + 0.12, { base: true }), '#a5513f', { at: [x, by, z + 0.04], to: '#bd6a52' });
  b.add(G.extrude([[-0.3, 0], [0.3, 0], [0.3, 0.92], [-0.3, 0.92]], 0.06), hi, { at: [x, by, z + d / 2 + 0.11], to: '#f6ead0' });
  b.add(G.extrude([[-0.1, 0], [0.1, 0], [0.1, 0.24], [0, 0.32], [-0.1, 0.24]], 0.02), '#3c2a20', { at: [x, by, z + d / 2 + 0.145] });
  b.add(G.box(0.14, 0.18, 0.012), '#ffcf86', { at: [x, by + 0.1, z + d / 2 + 0.152], mat: 'glow' });
  for (const dx of [-0.2, 0.2]) b.add(G.cyl(0.02, 0.022, 0.86, 6, { base: true }), '#f6ead0', { at: [x + dx, by, z + d / 2 + 0.16] });
  b.add(G.box(0.12, 0.08, 0.02), '#f6ead0', { at: [x, by + 0.56, z + d / 2 + 0.15] });
  b.add(G.box(pw + 0.06, 0.04, d + 0.18, { base: true }), hi, { at: [x, by + H + 0.3, z + 0.04] });
  const ty = by + H + 0.34;
  b.add(G.extrude([[-0.2, 0], [0.2, 0], [0.2, 0.3], [0, 0.42], [-0.2, 0.3]], 0.12, { holes: [[[-0.09, 0.03], [0.09, 0.03], [0.09, 0.2], [0, 0.28], [-0.09, 0.2]]] }), hi, { at: [x, ty, z + d / 2 + 0.05] });
  b.add(G.lathe([[0.001, 0], [0.06, 0], [0.055, 0.02], [0.04, 0.08], [0.025, 0.12], [0.001, 0.13]], 10), '#8a6a2e', { at: [x, ty + 0.07, z + d / 2 + 0.05], mat: 'metal' });
  b.add(G.cyl(0.035, 0.035, 0.01, 10), '#f3ead6', { at: [x, ty + 0.36, z + d / 2 + 0.115], rot: [Math.PI / 2, 0, 0] });
  // side portals
  for (const s of [-1, 1]) {
    const px = x + s * w * 0.27;
    b.add(G.box(0.36, 0.5, 0.04, { base: true }), hi, { at: [px, by, z + d / 2 + 0.02] });
    b.add(G.box(0.14, 0.26, 0.012), '#ffcf86', { at: [px, by + 0.13, z + d / 2 + 0.045], mat: 'glow' });
  }
}

function giantFlagBase(b, x, z) {
  b.add(G.cyl(0.32, 0.36, 0.05, 8, { base: true }), '#b9ad98', { at: [x, Y0, z], rot: [0, Math.PI / 8, 0] });
  b.add(G.cyl(0.22, 0.25, 0.07, 8, { base: true }), '#d8ccb4', { at: [x, Y0 + 0.05, z], rot: [0, Math.PI / 8, 0] });
  b.add(G.cyl(0.07, 0.09, 0.08, 8, { base: true }), '#d8ccb4', { at: [x, Y0 + 0.12, z] });
}

// ---------------------------------------------------------------- the city: the landmark band

function build(ctx) {
  const rng = mulberry(606);
  const b = new Bake();
  const atlas = makeAtlas();
  const W = new Walls(atlas.idx);
  const Q = new Quads();
  const object = new THREE.Group();
  object.name = 'mexico-band';
  const domes = [];
  const anim = [];

  // ---- Chapultepec: the castle on its wooded hill, the lake and its boats below
  const LX = 1.8;
  const LZ = -1.72;
  const LRX = 1.95;
  const LRZ = 0.68;
  chapultepec(b, W, rng, 1.9, -3.95);
  // the park round the lake and up to the woods
  slab(b, ellipse(2.75, 1.75, 32), Y0 + 0.006, 0.006, '#5b8a44', { x: 1.85, z: -2.75, to: '#6f9c4f' });
  slab(b, ellipse(2.6, 1.6, 32), Y0 + 0.009, 0.004, '#6a9a4c', { x: 1.85, z: -2.8 });
  for (const [px, pz, rot] of [[-0.55, -1.25, 0.5], [4.05, -1.3, -0.4]]) b.add(G.box(1.2, 0.012, 0.16, { base: true }), '#dccaa6', { at: [px, Y0, pz], rot: [0, rot, 0] });
  lake(b, LX, LZ, LRX, LRZ, rng);
  const boats = rowingBoats(LX, LZ, LRX, LRZ);
  object.add(boats);
  anim.push((t) => {
    boats.position.x = Math.sin(t * 0.11) * 0.12;
    boats.position.z = Math.sin(t * 0.07 + 1) * 0.04;
  });

  // ---- the towers of Reforma
  torreReforma(b, rng, 3.95, -5.35, 3.15);
  torreBBVA(b, Q, 5.4, -5.95, 2.6);

  // ---- the Palacio de Bellas Artes, a little smaller than life
  {
    const s = 0.76;
    const at = [6.15, Y0 * (1 - s), -2.75];
    const n0 = domes.length;
    W.xf = { s, x: at[0], y: at[1], z: at[2] };
    b.sub({ at, scale: s }, (p) => bellasArtes(p, W, rng, 0, 0, domes));
    W.xf = null;
    const m = new THREE.Matrix4().makeScale(s, s, s).setPosition(at[0], at[1], at[2]);
    for (let i = n0; i < domes.length; i++) domes[i].applyMatrix4(m);
  }

  // ---- the Torre Latinoamericana
  const TLX = 8.45;
  const TLZ = -4.3;
  const torre = torreLatino(b, W, rng, TLX, TLZ, [7, 7, 4], 4.0);

  // ---- the Zocalo: the great square, the flag, the Cathedral and the Palacio Nacional
  const ZX0 = 8.9;
  const ZX1 = 16.9;
  const ZZ0 = -2.75;
  const ZZ1 = -0.95;
  b.add(G.box(ZX1 - ZX0, 0.012, ZZ1 - ZZ0, { base: true }), '#b8ad9c', { at: [(ZX0 + ZX1) / 2, Y0, (ZZ0 + ZZ1) / 2] });
  for (let xx = ZX0 + 0.5; xx < ZX1; xx += 0.5) b.add(G.box(0.02, 0.004, ZZ1 - ZZ0, { base: true }), '#a3988a', { at: [xx, Y0 + 0.012, (ZZ0 + ZZ1) / 2] });
  for (let zz = ZZ0 + 0.45; zz < ZZ1; zz += 0.45) b.add(G.box(ZX1 - ZX0, 0.004, 0.02, { base: true }), '#a3988a', { at: [(ZX0 + ZX1) / 2, Y0 + 0.012, zz] });
  b.add(G.box(ZX1 - ZX0 + 0.1, 0.03, 0.06, { base: true }), '#d8ccb4', { at: [(ZX0 + ZX1) / 2, Y0, ZZ1 + 0.03] });
  const FX = 11.0;
  const FZ = -1.75;
  giantFlagBase(b, FX, FZ);
  cathedral(b, rng, 10.25, -3.95);
  palacioNacional(b, W, rng, 14.75, -3.35, 4.3);
  for (let i = 0; i < 26; i++) {
    const px = ZX0 + 0.2 + rng() * (ZX1 - ZX0 - 0.4);
    const pz = ZZ0 + 0.15 + rng() * (ZZ1 - ZZ0 - 0.3);
    if (Math.hypot(px - FX, pz - FZ) < 0.45) continue;
    person(b, px, pz, PAPEL[i % PAPEL.length], i % 2 ? '#c98e62' : '#a87450', rng() * 3, Y0 + 0.012);
  }

  // ---- older stone buildings and Reforma towers on the wings
  const MRX = 18.6;
  const MRZ = -3.45;
  stoneBlock(b, W, rng, { x: -3.6, z: -3.0, w: 2.2, d: 1.7, floors: 4, k: 'cr', pediment: true });
  stoneBlock(b, W, rng, { x: -6.3, z: -3.1, w: 2.6, d: 1.7, floors: 5, k: 'tz', turret: 1 });
  stoneBlock(b, W, rng, { x: -9.3, z: -3.0, w: 2.7, d: 1.7, floors: 4, k: 'oc' });
  // the Monumento a la Revolucion on its plaza
  plazaRepublica(b, MRX, MRZ, rng);
  const monu = revolucion(b, MRX, MRZ, rng);
  stoneBlock(b, W, rng, { x: 21.6, z: -3.2, w: 2.6, d: 1.8, floors: 5, k: 'cr', pediment: true });
  stoneBlock(b, W, rng, { x: 24.5, z: -3.2, w: 2.6, d: 1.8, floors: 4, k: 'oc' });
  for (const [x, w, f, k] of [[0.4, 2.0, 2, 'oc'], [2.6, 2.2, 3, 'cr'], [7.2, 2.0, 3, 'tz'], [11.2, 2.4, 2, 'cr'], [13.6, 2.0, 3, 'oc'], [18.4, 2.6, 3, 'cr']]) {
    stoneBlock(b, W, rng, { x, z: -6.55, w, d: 1.1, floors: f, k, awnings: false, tanks: 2 });
  }
  const towers = [
    [-10.6, -5.9, 1.5, 1.3, 2.0, 'ga', 0], [-8.6, -5.6, 1.5, 1.3, 2.2, 'gb', 1], [-6.6, -6.0, 1.6, 1.3, 1.8, 'gc', 2],
    [-4.6, -5.7, 1.5, 1.3, 2.1, 'ga', 1], [-2.6, -6.0, 1.5, 1.3, 1.8, 'gb', 0], [-0.7, -5.7, 1.3, 1.2, 1.6, 'gc', 2],
    [16.0, -5.8, 1.5, 1.3, 2.1, 'gb', 1], [20.6, -5.7, 1.5, 1.3, 2.2, 'gc', 0],
    [22.2, -6.0, 1.6, 1.3, 1.9, 'gb', 1], [24.2, -5.8, 1.6, 1.3, 2.1, 'ga', 0],
  ];
  for (const [x, z, w, d, h, k, crown] of towers) glassTower(b, W, rng, { x, z, w, d, h, k, crown });

  // ---- trees: the Bosque round the hill, jacarandas along the promenade
  for (const [x, z, s] of [[-1.3, -2.6, 1.2], [-1.9, -4.1, 1.25], [-0.9, -4.9, 1.1], [3.95, -3.5, 0.95], [-1.5, -1.6, 1.0], [7.95, -6.0, 1.0]]) ash(b, x, z, s, rng);
  for (const [x, z, s] of [[-2.4, -1.05, 1.15], [-4.9, -1.0, 1.2], [-7.6, -1.05, 1.2], [-10.2, -1.0, 1.15], [16.75, -1.05, 1.2], [20.45, -1.0, 1.15], [22.7, -1.05, 1.15], [-0.35, -3.3, 1.0]]) jacaranda(b, x, z, s, rng);

  // ---- the promenade: lamps, papel picado, the taco stand, benches and people
  tacoStand(b, 8.45, -1.1);
  for (const bx of [-3.7, -6.3, 18.7, 21.3]) PROPS.bench(b, bx, -0.85, { y: Y0 });
  for (let i = 0; i < 18; i++) {
    const px = rng() < 0.5 ? -10 + rng() * 9.4 : 17 + rng() * 6;
    person(b, px, -0.65 - rng() * 0.45, PAPEL[i % PAPEL.length], i % 2 ? '#c98e62' : '#b97c52', rng() * 3);
  }
  const lamps = [];
  const papel = papelTexture();
  const buntings = [];
  {
    const z = -0.68;
    const bt = new Bunting(Y0 + 0.98, z);
    for (const xs of [[-10.6, -8.4, -6.2, -4.0, -1.8], [ZX0 + 0.2, 10.55, 12.9], [14.9, 17.0, 19.2, 21.4, 23.6]]) {
      xs.forEach((x, i) => {
        lampPost(b, x, z, { h: 1.1 });
        lamps.push([x, z, Y0, 0.6]);
        if (i) bt.span(xs[i - 1] + 0.02, x - 0.02, 0.2, rng);
      });
    }
    buntings.push(bt);
  }
  for (const lx of [-0.45, 4.6]) {
    lampPost(b, lx, -0.72, { h: 1.0 });
    lamps.push([lx, -0.72, Y0, 0.5]);
  }
  // the floodlights on the Monumento
  for (const pl of monu.pools) lamps.push(pl);

  // ---- assemble
  object.add(b.build());
  object.add(W.build(atlas));

  const domeTex = domeTexture();
  const domeMesh = new THREE.Mesh(
    mergeGeo(domes),
    new THREE.MeshStandardMaterial({ map: domeTex, emissiveMap: domeTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.38, roughness: 0.28, metalness: 0.25 }),
  );
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  object.add(domeMesh);

  // the BBVA's sunshade lattice
  const lattice = Q.mesh(new THREE.MeshStandardMaterial({ map: latticeTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 }));
  lattice.castShadow = true;
  lattice.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: latticeTex(), alphaTest: 0.5 });
  object.add(lattice);

  const strings = buntings.map((bt) => {
    const m = bt.build(papel);
    object.add(m);
    return m;
  });

  // warm pools of lamplight
  {
    const pos = [];
    const uv = [];
    for (const [x, z, y, r] of lamps) {
      // the pools stop short of the field
      const yy = y + 0.014;
      const zn = Math.min(z + r, -0.52);
      const vn = (zn - (z - r)) / (2 * r);
      pos.push(x - r, yy, z - r, x - r, yy, zn, x + r, yy, zn, x - r, yy, z - r, x + r, yy, zn, x + r, yy, z - r);
      uv.push(0, 0, 0, vn, 1, vn, 0, 0, 1, vn, 1, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    const pools = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    pools.renderOrder = 2;
    object.add(pools);
  }

  // the monumental flag of the Zocalo
  const fl = flag(mexFlag, { h: 2.55, w: 1.25, fh: 0.72 });
  fl.position.set(FX, Y0 + 0.2, FZ);
  object.add(fl);
  anim.push((t) => fl.userData.update(t * 0.8));

  // the aircraft warning light on the Torre Latino's mast
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3b2a', toneMapped: false, fog: false }));
  beacon.position.set(TLX, torre.top + 0.03, TLZ);
  object.add(beacon);

  // Popocatepetl's drifting smoke
  const puffTex = canvasTex(64, 64, (c) => {
    const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.4)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr;
    c.fillRect(0, 0, 64, 64);
  });
  const NP = 7;
  const puffs = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: puffTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }),
    NP,
  );
  puffs.frustumCulled = false;
  object.add(puffs);
  const pm = new THREE.Matrix4();
  const pc = new THREE.Color();
  const smoke = new THREE.Color('#d8937e');

  const update = (t) => {
    for (let i = 0; i < strings.length; i++) strings[i].rotation.x = Math.sin(t * 1.4 + i * 1.7) * 0.16 + Math.sin(t * 3.1 + i) * 0.04;
    for (let i = 0; i < anim.length; i++) anim[i](t);
    const k = (t * 0.7) % 1;
    beacon.scale.setScalar(k < 0.55 ? 1 : 0.3);
    for (let i = 0; i < NP; i++) {
      const u = (t * 0.035 + i / NP) % 1;
      const s = 0.3 + u * 1.5;
      pm.makeScale(s, s * 0.8, 1);
      pm.setPosition(8.8 + u * u * 3.4 + u * 0.7, 2.25 + u * 2.2 - u * u * 0.5, -7.44 + i * 0.002);
      puffs.setMatrixAt(i, pm);
      const a = Math.sin(u * Math.PI) * 0.55;
      puffs.setColorAt(i, pc.copy(smoke).multiplyScalar(a));
    }
    puffs.instanceMatrix.needsUpdate = true;
    if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true;
  };
  update(0);
  return { object, update };
}

const _glow = { t: null };
function glowTex() {
  if (!_glow.t) {
    _glow.t = canvasTex(64, 64, (c) => {
      const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,214,140,1)');
      gr.addColorStop(0.4, 'rgba(255,190,110,0.45)');
      gr.addColorStop(1, 'rgba(255,170,90,0)');
      c.fillStyle = gr;
      c.fillRect(0, 0, 64, 64);
    });
  }
  return _glow.t;
}

// ---------------------------------------------------------------- the glorietas of Reforma (in the field)

const PH = PAVE_H;

function roundBed(b, x, z, r, rng, n = 20) {
  b.add(G.cyl(r + 0.035, r + 0.045, 0.06, 20, { base: true }), '#d9cdb4', { at: [x, PH, z], to: '#efe4cc' });
  b.add(G.cyl(r, r, 0.065, 20, { base: true }), '#4a8640', { at: [x, PH, z], to: '#5f9c48' });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rng() * 0.1;
    const rr = r - 0.06 - (i % 2) * 0.05;
    b.add(OCT(0.032), FLOWERS[(i >> 1) % 3], { at: [x + Math.cos(a) * rr, PH + 0.085, z + Math.sin(a) * rr], mat: 'flat' });
  }
}

function angelMonument(b, x, z, rng) {
  const st = '#cdbb96';
  const hi = '#f1e3c3';
  roundBed(b, x, z, 0.42, rng, 24);
  let y = PH + 0.065;
  for (const r of [0.32, 0.28, 0.24]) {
    b.add(G.cyl(r, r + 0.01, 0.035, 20, { base: true }), st, { at: [x, y, z], to: hi });
    y += 0.035;
  }
  b.add(G.box(0.34, 0.035, 0.34, { base: true }), hi, { at: [x, y, z] });
  y += 0.035;
  // the pedestal with its plaques, and the four seated bronzes at the corners
  b.add(G.box(0.24, 0.17, 0.24, { base: true }), '#bfad8a', { at: [x, y, z], to: hi });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    b.add(G.box(0.13, 0.09, 0.006), BRONZE, { at: [x + Math.sin(a) * 0.122, y + 0.09, z + Math.cos(a) * 0.122], rot: [0, a, 0], mat: 'metal', to: '#7b6b4b' });
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const dx = Math.sin(a) * 0.205;
    const dz = Math.cos(a) * 0.205;
    b.add(G.box(0.08, 0.08, 0.08, { base: true }), '#bfad8a', { at: [x + dx, y - 0.035, z + dz], to: hi });
    // a seated bronze: body, lap, head
    b.add(G.box(0.045, 0.06, 0.04, { base: true }), BRONZE, { at: [x + dx, y + 0.07, z + dz], rot: [0, a, 0], mat: 'metal', to: '#8a7a58' });
    b.add(G.box(0.045, 0.025, 0.06, { base: true }), BRONZE, { at: [x + dx + Math.sin(a) * 0.012, y + 0.045, z + dz + Math.cos(a) * 0.012], rot: [0, a, 0], mat: 'metal' });
    b.add(OCT(0.02), '#6a5c42', { at: [x + dx, y + 0.15, z + dz], mat: 'metal' });
  }
  // the bronze lion led by a child, in front
  b.add(G.box(0.05, 0.05, 0.11, { base: true }), BRONZE, { at: [x, y - 0.035, z + 0.2], mat: 'metal', to: '#8a7a58' });
  b.add(G.sphere(0.03, 6, 4), '#6a5c42', { at: [x, y + 0.03, z + 0.255], mat: 'metal' });
  y += 0.17;
  b.add(G.box(0.29, 0.025, 0.29, { base: true }), hi, { at: [x, y, z] });
  b.add(G.box(0.2, 0.06, 0.2, { base: true }), st, { at: [x, y + 0.025, z], to: hi });
  y += 0.085;
  // the column with its garlands
  b.add(G.lathe([[0.001, 0], [0.085, 0], [0.085, 0.02], [0.07, 0.035], [0.075, 0.05], [0.06, 0.07]], 12), '#d9c8a4', { at: [x, y, z], to: hi });
  y += 0.07;
  const sh = 1.38;
  b.add(G.lathe([[0.058, 0], [0.054, sh * 0.5], [0.046, sh]], 12), '#c8b48c', { at: [x, y, z], to: '#f6e8c8' });
  for (const t of [0.22, 0.5, 0.78]) {
    const r = 0.058 - 0.012 * t + 0.004;
    b.add(G.cyl(r + 0.004, r + 0.004, 0.035, 12), hi, { at: [x, y + t * sh, z] });
    b.add(G.torus(r + 0.006, 0.005, 4, 12), GOLD, { at: [x, y + t * sh, z], rot: [Math.PI / 2, 0, 0], mat: 'metal', to: GOLD_HI });
  }
  y += sh;
  b.add(G.lathe([[0.046, 0], [0.052, 0.01], [0.05, 0.025], [0.07, 0.06], [0.085, 0.075]], 12), '#e0cfa9', { at: [x, y, z], to: '#fbf1d6' });
  b.add(G.box(0.17, 0.025, 0.17, { base: true }), '#f6ead0', { at: [x, y + 0.075, z] });
  b.add(G.cyl(0.05, 0.06, 0.035, 10, { base: true }), '#e3d3ae', { at: [x, y + 0.1, z] });
  // the gilded Victory
  victory(b, x, y + 0.135, z, 0.4);
}

// The Diana Cazadora: the huntress drawing her bow above a round fountain.
function dianaMonument(b, x, z, rng) {
  const st = '#d8cdb6';
  const hi = '#f1e8d6';
  // basin, water and rim
  b.add(G.lathe([[0.001, 0], [0.43, 0], [0.43, 0.08], [0.4, 0.1], [0.38, 0.1], [0.38, 0.03], [0.001, 0.03]], 20), st, { at: [x, PH, z], to: hi });
  b.add(G.cyl(0.38, 0.38, 0.01, 20, { base: true }), '#4f9fc0', { at: [x, PH + 0.075, z], mat: 'paint', to: '#7cc3dc' });
  // the stepped octagonal pedestal
  b.add(G.lathe([[0.18, 0], [0.18, 0.05], [0.15, 0.07], [0.12, 0.08], [0.11, 0.24], [0.14, 0.27], [0.14, 0.3], [0.09, 0.32], [0.08, 0.36], [0.001, 0.36]], 8), st, { at: [x, PH + 0.06, z], to: hi, mat: 'flat' });
  // spouts and arcs of water falling into the basin
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    b.add(G.sphere(0.025, 6, 4), BRONZE, { at: [x + c * 0.12, PH + 0.26, z + s * 0.12], mat: 'metal' });
    b.add(G.tube([[x + c * 0.14, PH + 0.26, z + s * 0.14], [x + c * 0.25, PH + 0.27, z + s * 0.25], [x + c * 0.32, PH + 0.09, z + s * 0.32]], 0.008, 6, 3), '#e3f4fb', { mat: 'glow' });
    b.add(G.cyl(0.04, 0.04, 0.004, 8, { base: true }), '#e3f4fb', { at: [x + c * 0.32, PH + 0.086, z + s * 0.32], mat: 'glow' });
  }
  // the huntress, in profile, facing west along the avenue, the bow just loosed
  const DB = '#4a3d2a';
  const DH = '#b09460';
  const k = 1.85;
  const y0 = PH + 0.42;
  const P = (px, py, pz) => [x + px * k, y0 + py * k, z + pz * k];
  const limb = (pts, r) => b.add(G.tube(pts.map((p) => P(...p)), r * k, 8, 6), DB, { mat: 'metal', to: DH });
  const blob = (at, r, sc = [1, 1, 1]) => b.add(G.sphere(r * k, 10, 8), DB, { at: P(...at), scale: sc, mat: 'metal', to: DH });
  b.add(G.ico(0.045, 0), '#5a4c36', { at: [x + 0.01, y0 + 0.01, z], scale: [1.3, 0.6, 1], mat: 'metal' });
  limb([[0, 0.01, 0.012], [0.0, 0.1, 0.014], [0.022, 0.2, 0.014]], 0.019); // the leg she stands on
  limb([[0.03, 0.2, -0.014], [0.1, 0.135, -0.016], [0.19, 0.17, -0.016]], 0.018); // the leg kicked up behind
  blob([0.026, 0.205, 0], 0.036, [1.15, 0.9, 0.95]);
  blob([0.014, 0.252, 0], 0.03, [0.9, 1.1, 0.85]);
  blob([0.0, 0.3, 0], 0.037, [0.95, 1.05, 1.0]);
  blob([-0.006, 0.34, 0], 0.016);
  blob([-0.014, 0.37, 0], 0.026);
  blob([0.01, 0.378, 0], 0.015);
  limb([[-0.004, 0.325, 0.026], [-0.075, 0.37, 0.03], [-0.145, 0.415, 0.03]], 0.0125); // the bow arm, outstretched
  limb([[0.0, 0.325, -0.026], [0.06, 0.345, -0.03], [0.115, 0.395, -0.03]], 0.0125); // the drawing arm, flung back
  // the bow and its string
  const bowR = 0.13;
  const arc = 1.75;
  b.add(G.torus(bowR * k, 0.0065 * k, 4, 14, arc), '#3c3222', { at: P(-0.145 + bowR, 0.415, 0.03), rot: [0, 0, Math.PI - arc / 2], mat: 'metal' });
  const ex = -0.145 + bowR - Math.cos(arc / 2) * bowR;
  const ey = Math.sin(arc / 2) * bowR;
  b.add(G.cyl(0.002, 0.002, 2 * ey * k, 3), '#e8e0c8', { at: P(ex, 0.415, 0.03) });
}

// The original Palma: a tall Canary palm in a round planted bed.
function palmaMonument(b, x, z, rng) {
  roundBed(b, x, z, 0.42, rng, 26);
  // a ring of low agaves and box round the trunk
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    b.add(G.ico(0.07, 0), '#3f7a3a', { at: [x + Math.cos(a) * 0.22, PH + 0.1, z + Math.sin(a) * 0.22], scale: [1.2, 0.7, 1.2], to: '#7fb85e', mat: 'flat' });
  }
  const H = 1.5;
  b.add(G.lathe([[0.062, 0], [0.05, 0.12], [0.045, 0.6], [0.049, 1.1], [0.056, H - 0.05], [0.04, H]], 9), '#6f5640', { at: [x, PH + 0.06, z], to: '#a58260', mat: 'flat' });
  for (let i = 1; i < 12; i++) b.add(G.torus(0.05, 0.006, 3, 9), '#5b4634', { at: [x, PH + 0.06 + i * 0.12, z], rot: [Math.PI / 2, 0, i * 0.4] });
  const ty = PH + 0.06 + H;
  b.add(G.ico(0.085, 1), '#8a6a3a', { at: [x, ty, z], scale: [1, 0.9, 1], to: '#b08a4a', mat: 'flat' });
  // the crown of fronds: rising, spreading and drooping
  const tiers = [[9, 0.45, 0.36, 0.5], [10, 1.05, 0.42, 0.7], [8, 1.6, 0.36, 0.6]];
  tiers.forEach(([n, pitch, len, droop], ti) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ti * 0.35 + rng() * 0.2;
      b.sub({ at: [x, ty + 0.03, z], rot: [0, -a, 0] }, (p) => {
        const p1 = pitch + (rng() - 0.5) * 0.15;
        const l1 = len * 0.55;
        const l2 = len * 0.5;
        const m = [Math.sin(p1) * l1, Math.cos(p1) * l1, 0];
        const t = [m[0] + Math.sin(p1 + droop) * l2, m[1] + Math.cos(p1 + droop) * l2, 0];
        const leaf = ti === 2 ? '#5e7a36' : '#3d7a36';
        const leafHi = ti === 2 ? '#a7b25a' : '#8cc05a';
        aim(p, G.cyl(0.055, 0.02, 1, 4), [0, 0, 0], m, leaf, { w: [0.25, 1], to: leafHi, mat: 'flat' });
        aim(p, G.cone(0.055, 1, 4), m, t, leaf, { w: [0.25, 1], to: leafHi, mat: 'flat' });
      });
    }
  });
}

const MONUMENTS = { angel: angelMonument, diana: dianaMonument, palma: palmaMonument };

// Columns of the barrier taken by an island. On a narrow field the island is a
// single walkable cell, so the glorieta takes the barrier cell beside it too
// and the monument stands there, on a cell the walker cannot use.
function monumentCol(f) {
  if (f.width >= 3) return f.c0 + ((f.width - 1) >> 1);
  return f.c0 + ((f.at || 0) > 0 ? 1 : -1);
}
function islandSpan(f) {
  if (f.width >= 3) return [f.c0, f.c1];
  const m = monumentCol(f);
  return [Math.min(m, f.c0), Math.max(m, f.c1)];
}

function glorieta(f, box, ctx) {
  const b = ctx.bake;
  const F = ctx.field;
  const rng = mulberry(606 + f.c0 * 13);
  const [s0, s1] = islandSpan(f);
  const x0 = F.x(s0) - 0.5;
  const x1 = F.x(s1) + 0.5;
  const cx = (x0 + x1) / 2;
  const cz = (box.z0 + box.z1) / 2;
  const hx = (x1 - x0) / 2 - 0.03;
  const hz = (box.z1 - box.z0) / 2 - 0.05;
  // lawn in the corners outside the ring, then the kerb ring, then a band of darker setts
  const rect = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
  const ring = capsule(hx, hz, 12);
  slab(b, rect, PH + 0.018, 0.018, '#5f9a48', { x: cx, z: cz, holes: [ring] });
  slab(b, ring, PH + 0.04, 0.04, '#e9e1cf', { x: cx, z: cz, holes: [capsule(hx - 0.06, hz - 0.06, 12)] });
  slab(b, capsule(hx - 0.07, hz - 0.07, 12), PH + 0.008, 0.008, '#b3a68f', { x: cx, z: cz, holes: [capsule(hx - 0.16, hz - 0.16, 12)] });
  const mx = F.x(monumentCol(f));
  (MONUMENTS[f.id] || angelMonument)(b, mx, cz, rng);
  return true;
}

// ---------------------------------------------------------------- flat paint for the field

const ATW = 1024;
const ATH = 512;
const REG = {
  lane: [0, 0, 256, 128],
  bike: [256, 0, 384, 128],
  arrow: [384, 0, 512, 64],
  dock: [0, 128, 512, 256],
  stripe: [512, 128, 576, 256],
  path: [576, 128, 704, 256],
  mb: [0, 256, 512, 320],
};

function drawFieldAtlas(c) {
  c.clearRect(0, 0, ATW, ATH);
  const rng = mulberry(4242);
  // green cycle-lane paint, worn where the wheels run
  {
    const [x0, y0, x1, y1] = REG.lane;
    c.fillStyle = '#3f8f4f';
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let i = 0; i < 900; i++) {
      const v = rng();
      c.fillStyle = v < 0.5 ? 'rgba(20,50,25,0.25)' : 'rgba(170,220,170,0.18)';
      c.fillRect(x0 + rng() * 256, y0 + rng() * 128, 2, 2);
    }
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.42, 'rgba(60,60,60,0.22)');
    g.addColorStop(0.5, 'rgba(70,70,70,0.3)');
    g.addColorStop(0.58, 'rgba(60,60,60,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x0, y0, 256, 128);
  }
  // a white bicycle, facing right
  {
    const [x0, y0] = REG.bike;
    c.save();
    c.translate(x0, y0);
    c.strokeStyle = 'rgba(250,250,245,0.95)';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(34, 80, 22, 0, TAU);
    c.moveTo(116, 80);
    c.arc(94, 80, 22, 0, TAU);
    c.stroke();
    c.beginPath();
    c.moveTo(34, 80);
    c.lineTo(58, 48);
    c.lineTo(88, 48);
    c.lineTo(64, 80);
    c.lineTo(34, 80);
    c.moveTo(64, 80);
    c.lineTo(54, 38);
    c.moveTo(46, 38);
    c.lineTo(62, 38);
    c.moveTo(88, 48);
    c.lineTo(94, 80);
    c.moveTo(88, 48);
    c.lineTo(84, 34);
    c.lineTo(96, 32);
    c.stroke();
    c.restore();
  }
  // an arrow, pointing right
  {
    const [x0, y0] = REG.arrow;
    c.fillStyle = 'rgba(250,250,245,0.92)';
    c.beginPath();
    c.moveTo(x0 + 8, y0 + 26);
    c.lineTo(x0 + 84, y0 + 26);
    c.lineTo(x0 + 84, y0 + 12);
    c.lineTo(x0 + 120, y0 + 32);
    c.lineTo(x0 + 84, y0 + 52);
    c.lineTo(x0 + 84, y0 + 38);
    c.lineTo(x0 + 8, y0 + 38);
    c.fill();
  }
  // an Ecobici dock painted on the paving: the rail, ten numbered bays
  {
    const [x0, y0, x1, y1] = REG.dock;
    c.fillStyle = 'rgba(214,210,200,0.95)';
    c.fillRect(x0 + 8, y0 + 8, x1 - x0 - 16, 112);
    c.strokeStyle = 'rgba(255,255,255,0.95)';
    c.lineWidth = 4;
    c.strokeRect(x0 + 10, y0 + 10, x1 - x0 - 20, 108);
    c.fillStyle = '#d6303a';
    c.fillRect(x0 + 14, y0 + 22, x1 - x0 - 28, 12);
    c.fillStyle = 'rgba(70,70,74,0.9)';
    c.font = 'bold 14px sans-serif';
    for (let i = 0; i < 10; i++) {
      const bx = x0 + 30 + i * 46;
      c.fillStyle = 'rgba(255,255,255,0.95)';
      c.fillRect(bx, y0 + 34, 3, 76);
      c.fillRect(bx + 40, y0 + 34, 3, 76);
      c.fillStyle = 'rgba(70,70,74,0.9)';
      c.fillText(String(i + 1), bx + 12, y0 + 104);
      c.strokeStyle = 'rgba(214,48,58,0.9)';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(bx + 22, y0 + 50, 9, 0, TAU);
      c.stroke();
      c.beginPath();
      c.arc(bx + 22, y0 + 86, 9, 0, TAU);
      c.stroke();
      c.beginPath();
      c.moveTo(bx + 22, y0 + 50);
      c.lineTo(bx + 22, y0 + 86);
      c.stroke();
    }
  }
  // a crossing stripe, worn
  {
    const [x0, y0, x1, y1] = REG.stripe;
    c.fillStyle = 'rgba(248,246,238,0.85)';
    c.fillRect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4);
    for (let i = 0; i < 160; i++) {
      c.clearRect(x0 + rng() * 64, y0 + rng() * 128, 2 + rng() * 3, 2 + rng() * 3);
    }
  }
  // paving for the walkway through the gardens
  {
    const [x0, y0] = REG.path;
    c.fillStyle = '#d9cdb4';
    c.fillRect(x0, y0, 128, 128);
    c.fillStyle = 'rgba(120,100,70,0.28)';
    for (let k = 0; k < 4; k++) {
      c.fillRect(x0, y0 + k * 32, 128, 2);
      for (let x = (k % 2) * 21; x < 128; x += 42) c.fillRect(x0 + x, y0 + k * 32, 2, 32);
    }
    for (let i = 0; i < 300; i++) {
      c.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(90,70,40,0.1)';
      c.fillRect(x0 + rng() * 128, y0 + rng() * 128, 2, 2);
    }
  }
  // The Metrobús lane marking
  {
    const [x0, y0, x1, y1] = REG.mb;
    c.fillStyle = 'rgba(250,250,245,0.88)';
    c.font = 'bold 44px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(t('metrobusOnly'), (x0 + x1) / 2, (y0 + y1) / 2 + 2, x1 - x0 - 16);
  }
}

const _paint = { mat: null };
function paintMaterial() {
  if (_paint.locale !== language.locale) {
    const tex = canvasTex(ATW, ATH, drawFieldAtlas);
    _paint.mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    _paint.locale = language.locale;
  }
  return _paint.mat;
}

// Flat quads laid on the ground, each showing one region of the paint atlas.
class Paint {
  constructor() {
    this.pos = [];
    this.uv = [];
  }

  put(key, cx, cz, w, h, y, rot = 0, flipU = false) {
    const [px0, py0, px1, py1] = REG[key];
    let u0 = px0 / ATW;
    let u1 = px1 / ATW;
    if (flipU) [u0, u1] = [u1, u0];
    const vT = 1 - py0 / ATH;
    const vB = 1 - py1 / ATH;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const P = (lx, lz) => [cx + lx * c - lz * s, y, cz + lx * s + lz * c];
    const a = P(-w / 2, -h / 2); // far left
    const bb = P(w / 2, -h / 2); // far right
    const cc = P(w / 2, h / 2); // near right
    const dd = P(-w / 2, h / 2); // near left
    this.pos.push(...dd, ...cc, ...bb, ...dd, ...bb, ...a);
    this.uv.push(u0, vB, u1, vB, u1, vT, u0, vB, u1, vT, u0, vT);
  }

  mesh() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    const n = new Float32Array(this.pos.length);
    for (let i = 1; i < n.length; i += 3) n[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    const m = new THREE.Mesh(g, paintMaterial());
    m.receiveShadow = true;
    m.renderOrder = 1;
    m.name = 'mexico-paint';
    return m;
  }
}

// a slim lamp standard of the central reservation: post, two lanterns
function slimLamp(b, x, z, y = PH) {
  const c = '#2a3138';
  b.add(G.cyl(0.03, 0.04, 0.06, 6, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.012, 0.018, 0.96, 5, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.box(0.12, 0.012, 0.012), c, { at: [x, y + 0.9, z], mat: 'metal' });
  for (const s of [-1, 1]) {
    b.add(G.cyl(0.018, 0.012, 0.02, 6, { base: true }), c, { at: [x + s * 0.055, y + 0.88, z], mat: 'metal' });
    b.add(G.sphere(0.03, 6, 4), '#ffe9b0', { at: [x + s * 0.055, y + 0.86, z], mat: 'glow' });
  }
  b.add(G.sphere(0.035, 6, 4), '#fff2c8', { at: [x, y + 1.0, z], mat: 'glow' });
}

// The far pavement between the photo spots: low clipped hedges in stone-edged
// beds, broken by jacarandas in bloom standing in their own tree pits. Only the
// landmark band lies behind this row, so the trees hide no lane. A full-grown
// tree stands only where a hedge is on either side, clear of the photo spots; on
// a narrow screen, where single hedges sit between the spots, a smaller one whose
// crown keeps to its own cell.
function farPavement(b, F, game, cA, cB) {
  const row = game.cells[0];
  const zc = F.z(0);
  const dep = Math.min(0.62, F.d * 0.62);
  const hedge = (c) => !!row[c] && row[c].style === 'hedge';
  const spot = (c) => !!row[c] && row[c].style === 'spot';
  const tree = (c) => {
    if (!hedge(c)) return 0;
    if (hedge(c - 1) && hedge(c + 1)) return (((c - CENTER) % 2) + 2) % 2 ? 0 : 1;
    return spot(c - 1) && spot(c + 1) ? 0.74 : 0;
  };
  const hh = 0.2;
  const kerb = (x0, x1) => {
    b.add(G.box(x1 - x0 + 0.1, 0.05, dep + 0.1, { base: true }), '#d2c8b4', { at: [(x0 + x1) / 2, PH, zc], to: '#ebe3d2' });
    b.add(G.box(x1 - x0 + 0.02, 0.012, dep + 0.02, { base: true }), '#4b3a2c', { at: [(x0 + x1) / 2, PH + 0.05, zc] });
  };
  const bed = (c0, c1) => {
    const rng = mulberry(7070 + c0 * 31);
    const x0 = F.x(c0) - 0.5 + 0.08;
    const x1 = F.x(c1) + 0.5 - 0.08;
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    kerb(x0, x1);
    b.add(G.box(w - 0.04, hh - 0.04, dep - 0.06, { base: true }), '#24532b', { at: [cx, PH + 0.05, zc], to: '#4a8e40' });
    b.add(G.box(w - 0.1, 0.04, dep - 0.12, { base: true }), '#4a8e40', { at: [cx, PH + 0.01 + hh, zc], to: '#5a9c48' });
    for (let i = 0; i < w * 2.4; i++) {
      b.add(G.ico(0.09 + rng() * 0.04, 0), '#3f7d3c', { at: [x0 + 0.14 + rng() * (w - 0.28), PH + 0.05 + hh - 0.01, zc + (rng() - 0.5) * dep * 0.5], scale: [1.4, 0.42, 1.1], rot: [0, rng() * 3, 0], to: '#68a64e', mat: 'flat' });
    }
    for (let i = 0; i < w * 4; i++) {
      b.add(OCT(0.028), FLOWERS[(rng() * 4) | 0], { at: [x0 + 0.12 + rng() * (w - 0.24), PH + 0.05 + hh + 0.03, zc + (rng() - 0.5) * dep * 0.7], mat: 'flat' });
    }
  };
  // hedges are cut into lengths so that they look built, and opened round each tree
  let start = null;
  for (let c = cA - 1; c <= cB + 2; c++) {
    const on = c <= cB + 1 && hedge(c) && !tree(c);
    if (start !== null && (!on || c % 6 === 0)) {
      bed(start, c - 1);
      start = null;
    }
    if (on && start === null) start = c;
  }
  for (let c = cA - 1; c <= cB + 1; c++) {
    const s = tree(c);
    if (!s) continue;
    const rng = mulberry(7171 + c * 37);
    const x = F.x(c);
    // the tree pit: a kerb, dark soil, a ring of low planting, blossom on the ground
    kerb(x - 0.42, x + 0.42);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + rng() * 0.3;
      b.add(G.ico(0.07, 0), '#2f6a36', { at: [x + Math.cos(a) * 0.3, PH + 0.08, zc + Math.sin(a) * dep * 0.36], scale: [1.3, 0.6, 1.1], rot: [0, rng() * 3, 0], to: '#5e9c48', mat: 'flat' });
    }
    jacaranda(b, x + (rng() - 0.5) * 0.08 * s, zc, s, rng, PH + 0.062, { rx: 0.3, rz: dep * 0.32, y: PH + 0.063 });
  }
}

// Reforma's planted central reservation, between two runs of columns
function reservation(b, F, r, ca, cb, rng) {
  const d = F.d;
  const zc = F.z(r);
  const x0 = F.x(ca) - 0.5 + 0.05;
  const x1 = F.x(cb) + 0.5 - 0.05;
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const dep = Math.min(0.86, d * 0.8);
  b.add(G.box(w, 0.06, dep, { base: true }), '#d3c9b6', { at: [cx, PH, zc], to: '#ebe3d2' });
  b.add(G.box(w - 0.06, 0.012, dep - 0.06, { base: true }), '#4b3a2c', { at: [cx, PH + 0.06, zc] });
  // clipped box hedges along both kerbs, cut into lengths
  for (const s of [-1, 1]) {
    const hz = zc + s * (dep / 2 - 0.1);
    for (let c = ca; c <= cb; c++) {
      const hx0 = Math.max(x0 + 0.05, F.x(c) - 0.47);
      const hx1 = Math.min(x1 - 0.05, F.x(c) + 0.47);
      b.add(G.box(hx1 - hx0, 0.13, 0.13, { base: true }), '#24532b', { at: [(hx0 + hx1) / 2, PH + 0.06, hz], to: '#3d7a3a' });
      b.add(G.box(hx1 - hx0 - 0.03, 0.04, 0.1, { base: true }), '#3f7d3c', { at: [(hx0 + hx1) / 2, PH + 0.19, hz], to: '#68a64e' });
    }
  }
  // the bed between: bedding plants in flower, agaves, a clipped ball, a lamp now and then
  const inner = dep - 0.42;
  for (let c = ca; c <= cb; c++) {
    const x = F.x(c);
    for (let i = 0; i < 3; i++) {
      const gx = x - 0.32 + i * 0.32 + (rng() - 0.5) * 0.1;
      if (gx < x0 + 0.08 || gx > x1 - 0.08) continue;
      b.add(G.ico(0.1, 0), '#2f6a36', { at: [gx, PH + 0.07, zc + (rng() - 0.5) * inner * 0.5], scale: [1.5, 0.55, inner * 4], rot: [0, rng(), 0], to: '#5e9c48', mat: 'flat' });
    }
    const tint = FLOWERS[(c * 7 + r) % 3];
    for (let i = 0; i < 6; i++) {
      const fx = x - 0.42 + rng() * 0.84;
      if (fx < x0 + 0.06 || fx > x1 - 0.06) continue;
      b.add(OCT(0.032 + rng() * 0.012), rng() < 0.7 ? tint : '#fff3e0', { at: [fx, PH + 0.13 + rng() * 0.02, zc + (rng() - 0.5) * inner], mat: 'flat' });
    }
    if (c % 3 === 2) youngJacaranda(b, x, PH + 0.072, zc, rng, { rx: 0.3, rz: inner * 0.45, y: PH + 0.072 });
    if (c % 3 === 1 && c > ca && c < cb) {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU;
        aim(b, G.cone(0.03, 1, 4), [x + 0.25, PH + 0.07, zc], [x + 0.25 + Math.cos(a) * 0.12, PH + 0.26, zc + Math.sin(a) * 0.1], '#5f8f7a', { to: '#a9c8a8', mat: 'flat', w: [1, 0.35] });
      }
    }
    if (c % 3 === 0 && c > ca && c < cb) slimLamp(b, x, zc);
  }
}

function field(ctx) {
  const { game, field: F } = ctx;
  const b = ctx.bake;
  const d = F.d;
  const R = game.R;
  const paint = new Paint();
  const maxHalf = Math.max(...F.half);
  const cA = Math.max(0, CENTER - maxHalf - 4);
  const cB = Math.min(game.cells[0].length - 1, CENTER + maxHalf + 4);

  // the columns of the barrier taken by the glorietas
  const taken = new Set();
  for (const f of game.features) {
    if (f.type !== 'island') continue;
    const [s0, s1] = islandSpan(f);
    for (let c = s0; c <= s1; c++) taken.add(c);
  }
  const grass = [];
  game.rows.forEach((info, r) => {
    if (info.kind === 'safe' && info.style === 'grass') grass.push(r);
  });
  const gA = grass.length ? grass[0] : -1;
  const gB = grass.length ? grass[grass.length - 1] : -1;

  farPavement(b, F, game, cA, cB);

  for (let r = 0; r < R; r++) {
    const info = game.rows[r];
    const zc = F.z(r);
    const z0 = r * d;
    const lane = info.lane;
    if (info.kind === 'barrier') {
      const rng = mulberry(9000 + r);
      let start = -1;
      for (let c = cA; c <= cB + 1; c++) {
        const free = c <= cB && !taken.has(c);
        if (free && start < 0) start = c;
        // runs are cut into lengths of six so that the reservation looks built
        if (start >= 0 && (!free || c - start >= 6)) {
          reservation(b, F, r, start, c - 1, rng);
          start = free ? c : -1;
        }
      }
    } else if (info.kind === 'lane' && lane && lane.surface === 'bike') {
      // the Ecobici lane: green paint, a bicycle and an arrow every few cells
      for (let c = cA; c <= cB; c++) paint.put('lane', F.x(c), zc, 1.004, d - 0.17, 0.006);
      for (let c = cA; c <= cB; c++) {
        if ((c + r) % 5) continue;
        paint.put('bike', F.x(c), zc, 0.46, 0.46, 0.008, 0, lane.dir < 0);
        paint.put('arrow', F.x(c) + lane.dir * 0.62, zc, 0.42, 0.21, 0.008, 0, lane.dir < 0);
      }
    } else if (info.kind === 'safe' && info.style === 'grass') {
      // a paved walk along the middle, an Ecobici dock or two
      const pw = Math.min(0.3, d * 0.26);
      for (let c = cA; c <= cB; c++) paint.put('path', F.x(c), zc, 1.004, pw, PH + 0.006);
      for (const side of [-1, 1]) {
        const c = CENTER + side * Math.max(2, Math.round(F.near * 0.5)) + (r % 2 ? 1 : -1);
        const x = F.x(c) + 0.5;
        const dz = zc + (r === gA ? -1 : 1) * Math.min(0.25, d * 0.2);
        b.add(G.box(2.5, 0.014, 0.6, { base: true }), '#e2dccf', { at: [x, PH, dz] });
        paint.put('dock', x, dz, 2.4, 0.56, PH + 0.016);
      }
    }
    // worn crossings over the main carriageway at each glorieta
    if (info.kind === 'lane' && lane && r > gA && r < gB && lane.surface !== 'bike') {
      for (const f of game.features) {
        if (f.type !== 'island') continue;
        const x0 = F.x(f.c0) - 0.5 + 0.08;
        const x1 = F.x(f.c1) + 0.5 - 0.08;
        const n = Math.max(3, Math.floor(d / 0.27));
        for (let i = 0; i < n; i++) {
          const z = z0 + ((i + 0.5) / n) * d;
          paint.put('stripe', (x0 + x1) / 2, z, x1 - x0, Math.min(0.13, (d / n) * 0.5), 0.005, 0);
        }
      }
    }
  }

  const object = new THREE.Group();
  object.name = 'mexico-field';
  object.add(paint.mesh());
  return { object };
}

export default {
  localisedSigns: true,
  env: {
    skyTop: '#2a2a6c',
    skyBottom: '#ffb070',
    sun: { color: '#ffb46a', intensity: 3.3, dir: [0.5, 0.5, 0.7] },
    hemi: { sky: '#a89ae0', ground: '#d89a6c', intensity: 0.95 },
    fog: { color: '#f2a67c', amount: 0.42 },
    exposure: 1.0,
    night: 0.35,
    wet: 0,
    rain: 0,
    ground: '#d8c6a6',
  },
  backdrop: paintBackdrop,
  build,
  field,
  feature(f, box, ctx) {
    if (f.type !== 'island') return undefined;
    return glorieta(f, box, ctx);
  },
  plain: { planter: false, hedge: false },
};
