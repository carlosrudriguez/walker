// Mexico City: Paseo de la Reforma at sunset.
// El Angel de la Independencia in the centre, the Palacio de Bellas Artes on
// the left, the Torre Latinoamericana on the right, the volcanoes behind.

import { THREE, Bake, G, PROPS, canvasTex, flag, mulberry } from '../kit.js';
import { PAVE_H } from '../ground.js';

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

function jacaranda(b, x, z, s, rng, y = Y0) {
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
    const r = (0.15 + rng() * 0.5) * s;
    b.add(G.cyl(0.035, 0.035, 0.006, 5, { base: true }), i % 2 ? '#b58ae6' : '#9a6fd4', { at: [x + Math.cos(a) * r, y + 0.002, z + Math.sin(a) * r * 0.8] });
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
  b.add(G.rbox(0.12, 0.17, 0.08, 0.03, { base: true }), shirt, { at: [x, y + 0.15, z], rot: [0, rot, 0] });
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

function angel(b, x, z, rng) {
  const y = Y0;
  const st = '#c9b793';
  const hi = '#f1e3c3';
  // the glorieta: kerb, lawn, flower ring
  b.add(G.cyl(1.36, 1.38, 0.05, 40, { base: true }), '#cfc4ad', { at: [x, y, z] });
  b.add(G.cyl(1.3, 1.3, 0.07, 40, { base: true }), '#4f8c44', { at: [x, y, z] });
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * TAU;
    const r = 1.16 + (i % 2) * 0.07;
    const colr = Math.floor(i / 8) % 2 ? '#f59a1c' : '#e0388a';
    b.add(G.ico(0.045, 0), colr, { at: [x + Math.cos(a) * r, y + 0.09, z + Math.sin(a) * r], rot: [a, a * 2, 0], mat: 'flat', to: i % 3 ? '#ffd24a' : '#ff8ac0' });
  }
  b.add(G.cyl(1.04, 1.06, 0.09, 40, { base: true }), '#d9ccb2', { at: [x, y, z] });
  // circular steps
  let yy = y + 0.09;
  for (const r of [0.96, 0.86, 0.76]) {
    b.add(G.cyl(r, r + 0.01, 0.075, 36, { base: true }), st, { at: [x, yy, z], to: hi });
    yy += 0.075;
  }
  // four lamp standards on the terrace
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    lampPost(b, x + Math.cos(a) * 0.94, z + Math.sin(a) * 0.94, { y: y + 0.09, h: 0.8 });
  }
  // square plinths
  b.add(G.rbox(1.0, 0.13, 1.0, 0.02, { base: true }), st, { at: [x, yy, z], to: hi });
  yy += 0.13;
  b.add(G.box(0.84, 0.1, 0.84, { base: true }), st, { at: [x, yy, z], to: hi });
  yy += 0.1;
  const py = yy; // top of the plinth
  // pedestal
  b.add(G.box(0.58, 0.56, 0.58, { base: true }), '#bfad8a', { at: [x, py, z], to: hi });
  b.add(G.box(0.66, 0.045, 0.66, { base: true }), hi, { at: [x, py + 0.52, z] });
  b.add(G.box(0.74, 0.05, 0.74, { base: true }), '#f6ead0', { at: [x, py + 0.565, z] });
  b.add(G.box(0.5, 0.12, 0.5, { base: true }), st, { at: [x, py + 0.615, z], to: hi });
  b.add(G.box(0.56, 0.035, 0.56, { base: true }), hi, { at: [x, py + 0.735, z] });
  // bronze plaques with gilt wreaths
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const dx = Math.sin(a) * 0.292;
    const dz = Math.cos(a) * 0.292;
    b.add(G.box(0.32, 0.24, 0.012), BRONZE, { at: [x + dx, py + 0.3, z + dz], rot: [0, a, 0], mat: 'metal', to: '#7b6b4b' });
    b.add(G.torus(0.05, 0.012, 5, 12), GOLD, { at: [x + dx * 1.03, py + 0.33, z + dz * 1.03], rot: [0, a, 0], mat: 'metal' });
  }
  // corner piers with the seated bronzes: Law, Justice, War and Peace
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const dx = Math.sin(a) * 0.5;
    const dz = Math.cos(a) * 0.5;
    b.add(G.box(0.2, 0.36, 0.2, { base: true }), '#bfad8a', { at: [x + dx, py, z + dz], to: hi });
    b.add(G.box(0.24, 0.035, 0.24, { base: true }), '#f6ead0', { at: [x + dx, py + 0.36, z + dz] });
    seated(b, x + dx, py + 0.395, z + dz, a);
  }
  // marble group in front of the column, bronze lion below
  b.add(G.box(0.3, 0.3, 0.14, { base: true }), '#d9c9a8', { at: [x, py, z + 0.36], to: hi });
  for (const [dx, h] of [[0, 0.24], [-0.1, 0.17], [0.1, 0.17]]) {
    b.add(G.cyl(0.025, 0.04, h, 6, { base: true }), MARBLE, { at: [x + dx, py + 0.3, z + 0.37] });
    b.add(G.sphere(0.026, 6, 5), MARBLE, { at: [x + dx, py + 0.3 + h + 0.015, z + 0.37] });
  }
  b.add(G.rbox(0.09, 0.09, 0.2, 0.03, { base: true }), BRONZE, { at: [x, py - 0.1, z + 0.56], mat: 'metal', to: '#8a7a58' });
  b.add(G.sphere(0.05, 8, 6), '#6a5c42', { at: [x, py + 0.01, z + 0.66], mat: 'metal' });
  // front stairs
  for (let i = 0; i < 3; i++) b.add(G.box(0.4, 0.075, 0.12, { base: true }), hi, { at: [x, y + 0.09 + i * 0.075, z + 1.0 - i * 0.1] });

  // column
  const cy = py + 0.77;
  b.add(G.lathe([[0.001, 0], [0.26, 0], [0.26, 0.04], [0.22, 0.06], [0.235, 0.09], [0.2, 0.12], [0.185, 0.15], [0.18, 0.17]], 20), '#d9c8a4', { at: [x, cy, z], to: hi });
  const sh = 2.52;
  const prof = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    prof.push([0.178 - 0.04 * t - 0.012 * Math.sin(t * Math.PI) * -1 * 0.6, t * sh]);
  }
  b.add(G.lathe(prof, 20), '#c8b48c', { at: [x, cy + 0.17, z], to: '#f6e8c8' });
  // carved rings and garlands
  for (const [t, colr] of [[0.2, hi], [0.48, hi], [0.76, hi]]) {
    const r = 0.178 - 0.04 * t + 0.012;
    b.add(G.cyl(r + 0.012, r + 0.012, 0.07, 20), colr, { at: [x, cy + 0.17 + t * sh, z] });
    b.add(G.torus(r + 0.014, 0.012, 5, 20), GOLD, { at: [x, cy + 0.17 + t * sh, z], rot: [Math.PI / 2, 0, 0], mat: 'metal', to: GOLD_HI });
  }
  // capital
  const ky = cy + 0.17 + sh;
  b.add(G.lathe([[0.138, 0], [0.16, 0.02], [0.145, 0.045], [0.16, 0.1], [0.215, 0.2], [0.255, 0.235], [0.255, 0.25]], 20), '#e0cfa9', { at: [x, ky, z], to: '#fbf1d6' });
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    b.add(G.sphere(0.045, 8, 6), '#f3e6c6', { at: [x + Math.cos(a) * 0.25, ky + 0.2, z + Math.sin(a) * 0.25] });
  }
  b.add(G.rbox(0.56, 0.07, 0.56, 0.02, { base: true }), '#f6ead0', { at: [x, ky + 0.25, z] });
  b.add(G.cyl(0.17, 0.2, 0.07, 16, { base: true }), '#e3d3ae', { at: [x, ky + 0.32, z] });
  b.add(G.dome(0.14, 14, 5), '#efe1c0', { at: [x, ky + 0.39, z], scale: [1, 0.55, 1] });
  victory(b, x, ky + 0.45, z, 1.2);
  return ky + 0.45;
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

function torreLatino(b, W, rng, x, z) {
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
    [1.6, 1.46, 10, 8, 7],
    [1.2, 1.1, 10, 6, 6],
    [0.84, 0.8, 7, 4, 4],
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
  const mh = 5.3 - my;
  b.add(G.cyl(0.014, 0.05, mh, 6, { base: true }), '#e6ecef', { at: [x, my, z], mat: 'metal' });
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    b.add(G.cyl(0.07 - t * 0.04, 0.07 - t * 0.04, 0.015, 8), '#e85a3a', { at: [x, my + mh * t, z] });
  }
  return { top: my + mh };
}

// ---------------------------------------------------------------- a colonial church

function church(b, x, z, rng) {
  const y = Y0;
  const st = '#b99f7c';
  const hi = '#e9d6b0';
  // nave
  b.add(G.box(1.5, 1.2, 2.0, { base: true }), TEZONTLE, { at: [x, y, z], to: '#b8614c' });
  b.add(G.box(1.58, 0.05, 2.08, { base: true }), hi, { at: [x, y + 1.2, z] });
  // carved stone front
  b.add(G.extrude([[-0.42, 0], [0.42, 0], [0.42, 1.25], [0.2, 1.45], [0, 1.62], [-0.2, 1.45], [-0.42, 1.25]], 0.1), st, { at: [x, y, z + 1.02], to: hi });
  b.add(G.extrude([[-0.14, 0], [0.14, 0], [0.14, 0.36], [0, 0.5], [-0.14, 0.36]], 0.03), '#4a3324', { at: [x, y, z + 1.08] });
  b.add(G.cyl(0.1, 0.1, 0.03, 10), '#ffc470', { at: [x, y + 0.95, z + 1.075], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  for (const dx of [-0.26, 0.26]) b.add(G.cyl(0.035, 0.04, 1.1, 8, { base: true }), hi, { at: [x + dx, y, z + 1.09] });
  // twin bell towers
  for (const s of [-1, 1]) {
    const tx = x + s * 0.7;
    const tz = z + 0.78;
    b.add(G.box(0.5, 1.35, 0.5, { base: true }), TEZONTLE, { at: [tx, y, tz], to: '#b8614c' });
    b.add(G.box(0.56, 0.05, 0.56, { base: true }), hi, { at: [tx, y + 1.35, tz] });
    b.add(G.box(0.42, 0.46, 0.42, { base: true }), st, { at: [tx, y + 1.4, tz], to: hi });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      b.add(G.box(0.14, 0.26, 0.02), '#2e2622', { at: [tx + Math.sin(a) * 0.212, y + 1.62, tz + Math.cos(a) * 0.212], rot: [0, a, 0] });
    }
    b.add(G.box(0.48, 0.04, 0.48, { base: true }), hi, { at: [tx, y + 1.86, tz] });
    b.add(G.box(0.3, 0.2, 0.3, { base: true }), st, { at: [tx, y + 1.9, tz], to: hi });
    b.add(G.dome(0.17, 10, 5), '#e2a22c', { at: [tx, y + 2.1, tz], to: '#f7d660', mat: 'paint' });
    b.add(G.cyl(0.008, 0.008, 0.2, 4, { base: true }), IRON, { at: [tx, y + 2.27, tz] });
    b.add(G.box(0.09, 0.012, 0.012), IRON, { at: [tx, y + 2.4, tz] });
  }
  // tiled crossing dome
  b.add(G.cyl(0.52, 0.54, 0.3, 8, { base: true }), st, { at: [x, y + 1.25, z - 0.35], to: hi, mat: 'flat' });
  b.add(G.lathe([[0.56, 0], [0.54, 0.1], [0.44, 0.3], [0.26, 0.45], [0.06, 0.5], [0.05, 0.6], [0, 0.62]], 16), '#d9892a', { at: [x, y + 1.55, z - 0.35], to: '#f7d660', mat: 'paint' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    b.add(G.torus(0.52, 0.018, 4, 8, Math.PI / 2), '#2f77a8', { at: [x, y + 1.55, z - 0.35], rot: [0, a, 0] });
  }
  b.add(G.sphere(0.04, 6, 5), GOLD, { at: [x, y + 2.2, z - 0.35], mat: 'metal' });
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

function build(ctx) {
  const rng = mulberry(606);
  const b = new Bake();
  const atlas = makeAtlas();
  const W = new Walls(atlas.idx);
  const object = new THREE.Group();
  const domes = [];

  // ---- heroes
  bellasArtes(b, W, rng, 2.5, -3.35, domes);
  angel(b, 6.5, -2.05, rng);
  const torre = torreLatino(b, W, rng, 10.95, -2.75);

  // ---- older stone buildings
  stoneBlock(b, W, rng, { x: -1.4, z: -3.2, w: 2.3, d: 1.8, floors: 4, k: 'cr', pediment: true });
  stoneBlock(b, W, rng, { x: -4.2, z: -3.3, w: 2.7, d: 1.8, floors: 5, k: 'tz', turret: 1 });
  stoneBlock(b, W, rng, { x: -7.2, z: -3.2, w: 2.7, d: 1.8, floors: 4, k: 'oc' });
  stoneBlock(b, W, rng, { x: -10.2, z: -3.3, w: 2.8, d: 1.8, floors: 5, k: 'cr' });
  stoneBlock(b, W, rng, { x: 13.4, z: -3.3, w: 2.3, d: 1.8, floors: 4, k: 'tz', turret: -1 });
  church(b, 16.5, -3.4, rng);
  stoneBlock(b, W, rng, { x: 19.6, z: -3.3, w: 2.6, d: 1.8, floors: 5, k: 'cr', pediment: true });
  stoneBlock(b, W, rng, { x: 22.6, z: -3.3, w: 2.6, d: 1.8, floors: 4, k: 'oc' });
  // behind the Angel and in the gaps
  stoneBlock(b, W, rng, { x: 6.45, z: -5.2, w: 2.9, d: 1.4, floors: 4, k: 'tz', awnings: false });
  stoneBlock(b, W, rng, { x: 9.05, z: -4.7, w: 1.9, d: 1.4, floors: 3, k: 'oc' });
  // low back row
  for (const [x, w, f, k] of [[0.6, 2.2, 2, 'oc'], [3.0, 2.2, 3, 'cr'], [9.6, 2.4, 2, 'cr'], [12.0, 2.0, 3, 'tz']]) {
    stoneBlock(b, W, rng, { x, z: -6.6, w, d: 1.2, floors: f, k, awnings: false, tanks: 2 });
  }

  // ---- Reforma towers
  const towers = [
    [-11.0, -6.0, 1.6, 1.4, 2.9, 'ga', 0], [-8.9, -5.7, 1.5, 1.3, 3.3, 'gb', 1], [-6.9, -6.1, 1.7, 1.4, 2.6, 'gc', 2],
    [-4.9, -5.8, 1.5, 1.3, 3.2, 'ga', 1], [-2.9, -6.1, 1.6, 1.4, 2.7, 'gb', 0], [-1.0, -5.9, 1.4, 1.3, 2.3, 'gc', 2],
    [13.9, -5.9, 1.5, 1.3, 2.9, 'gb', 1], [15.9, -6.1, 1.7, 1.4, 2.5, 'ga', 2], [17.9, -5.8, 1.5, 1.3, 3.2, 'gc', 0],
    [19.9, -6.1, 1.6, 1.4, 2.7, 'gb', 1], [21.9, -5.9, 1.6, 1.3, 3.1, 'ga', 0], [23.9, -6.1, 1.6, 1.4, 2.6, 'gc', 2],
  ];
  for (const [x, z, w, d, h, k, crown] of towers) glassTower(b, W, rng, { x, z, w, d, h, k, crown });

  // ---- trees
  for (const [x, z, s] of [[-5.3, -1.0, 1.25], [-0.55, -1.15, 1.3], [8.35, -1.9, 1.15], [12.45, -0.95, 1.2], [17.6, -1.0, 1.3], [-8, -1.2, 1.2], [4.9, -4.3, 1.2], [21, -1.2, 1.2]]) jacaranda(b, x, z, s, rng);
  for (const [x, z, s] of [[-3.0, -1.3, 1.25], [-7.0, -1.5, 1.2], [14.6, -1.2, 1.3], [19.4, -1.4, 1.25], [9.9, -3.6, 1.1], [8.0, -3.7, 1.0], [5.2, -6.2, 1.2], [8.0, -6.3, 1.1], [-0.2, -4.9, 1.2], [12.3, -5.0, 1.2]]) ash(b, x, z, s, rng);

  // ---- street dressing behind the far pavement
  tacoStand(b, 9.35, -1.05);
  PROPS.bench(b, 1.3, -0.95, { y: Y0 });
  PROPS.bench(b, 3.7, -0.95, { y: Y0 });
  PROPS.bench(b, 11.3, -0.95, { y: Y0 });
  PROPS.bench(b, -2.2, -0.95, { y: Y0 });
  PROPS.bench(b, 15.8, -0.95, { y: Y0 });

  const lamps = [];
  const papel = papelTexture();
  const buntings = [];
  // line A: along the back of the far pavement, strung from lamp to lamp
  {
    const z = -0.68;
    const bt = new Bunting(Y0 + 0.98, z);
    const groups = [[-8.5, -6.3, -4.1, -1.9, 0.3, 2.5, 4.7], [8.3, 10.4, 12.6, 14.8, 17.0, 19.2, 21.4]];
    for (const xs of groups) {
      xs.forEach((x, i) => {
        lampPost(b, x, z, { h: 1.1 });
        lamps.push([x, z, Y0, 0.62]);
        if (i) bt.span(xs[i - 1] + 0.02, x - 0.02, 0.2, rng);
      });
    }
    buntings.push(bt);
  }
  // lines B, C: on the medians, outside the crossing
  const rows = ctx.game.rows;
  for (let r = 1; r < rows.length - 1; r++) {
    if (rows[r].kind !== 'safe') continue;
    const z = r + 0.5;
    const bt = new Bunting(PAVE_H + 1.12, z);
    for (const xs of [[-8.6, -6.15, -3.7, -1.3], [14.3, 16.7, 19.15, 21.6]]) {
      xs.forEach((x, i) => {
        pole(b, x, z, 1.12, PAVE_H);
        if (i) bt.span(xs[i - 1], x, 0.24, rng);
      });
    }
    buntings.push(bt);
    if (rows[r].style === 'grass') {
      for (const x of [-7.4, -4.9, -2.5, 15.5, 17.9, 20.4]) jacaranda(b, x, z, 0.92, rng, PAVE_H);
      for (let i = 0; i < 40; i++) {
        const x = i < 20 ? -9 + rng() * 7.6 : 14.4 + rng() * 7.6;
        b.add(G.ico(0.035, 0), i % 2 ? '#f59a1c' : '#e0388a', { at: [x, PAVE_H + 0.03, z + (rng() - 0.5) * 0.6], mat: 'flat' });
      }
    } else {
      for (const x of [-4.9, 17.9]) {
        b.add(G.rbox(0.9, 0.16, 0.36, 0.04, { base: true }), '#b9a98c', { at: [x, PAVE_H, z], to: '#e6d9bd' });
        for (let i = 0; i < 5; i++) b.add(G.ico(0.1, 0), '#3f8a44', { at: [x - 0.3 + i * 0.15, PAVE_H + 0.2, z + (i % 2) * 0.06 - 0.03], mat: 'flat', to: i % 2 ? '#e0388a' : '#8fc45a' });
      }
      for (const x of [-7.4, -2.5, 15.5, 20.4]) {
        lampPost(b, x, z, { y: PAVE_H, h: 1.05 });
        lamps.push([x, z, PAVE_H, 0.46]);
      }
    }
  }
  // line D: near pavement, either side of the start
  {
    const z = 13.1;
    const bt = new Bunting(PAVE_H + 1.15, z);
    for (const xs of [[-9, -6.7, -4.4, -2.15], [15.15, 17.4, 19.7, 22]]) {
      xs.forEach((x, i) => {
        lampPost(b, x, z, { y: PAVE_H, h: 1.2 });
        lamps.push([x, z, PAVE_H, 0.6]);
        if (i) bt.span(xs[i - 1] + 0.02, x - 0.02, 0.22, rng);
      });
    }
    buntings.push(bt);
    for (const x of [-5.5, 18.6]) jacaranda(b, x, 13.9, 1.3, rng, PAVE_H);
    for (const x of [-3.2, 16.2]) PROPS.bench(b, x, 13.6, { y: PAVE_H, rot: Math.PI });
    // low planters in front of the walker's pavement
    for (const x of [0.5, 4.5, 8.5, 12.5]) {
      b.add(G.rbox(1.5, 0.14, 0.34, 0.04, { base: true }), '#b9a98c', { at: [x, PAVE_H, 13.75], to: '#e6d9bd' });
      for (let i = 0; i < 9; i++) b.add(G.ico(0.085, 0), '#3f8a44', { at: [x - 0.6 + i * 0.15, PAVE_H + 0.17, 13.75 + (i % 2) * 0.06 - 0.03], mat: 'flat', to: i % 3 === 0 ? '#f59a1c' : i % 3 === 1 ? '#e0388a' : '#8fc45a' });
    }
  }

  // ---- assemble
  object.add(b.build());
  object.add(W.build(atlas));

  // tiled domes of Bellas Artes
  const domeTex = domeTexture();
  const domeMesh = new THREE.Mesh(
    mergeGeo(domes),
    new THREE.MeshStandardMaterial({ map: domeTex, emissiveMap: domeTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.38, roughness: 0.28, metalness: 0.25 }),
  );
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  object.add(domeMesh);

  // papel picado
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
      const yy = y + 0.012;
      pos.push(x - r, yy, z - r, x - r, yy, z + r, x + r, yy, z + r, x - r, yy, z - r, x + r, yy, z + r, x + r, yy, z - r);
      uv.push(0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    const tex = canvasTex(64, 64, (c) => {
      const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,214,140,1)');
      gr.addColorStop(0.4, 'rgba(255,190,110,0.45)');
      gr.addColorStop(1, 'rgba(255,170,90,0)');
      c.fillStyle = gr;
      c.fillRect(0, 0, 64, 64);
    });
    const pools = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    pools.renderOrder = 2;
    object.add(pools);
  }

  // the flag
  const fl = flag(mexFlag, { h: 2.5, w: 0.95 });
  fl.position.set(12.75, Y0 + 0.12, -1.55);
  object.add(fl);
  {
    const fb = new Bake();
    fb.add(G.cyl(0.16, 0.2, 0.07, 12, { base: true }), '#cfc4ad', { at: [12.75, Y0, -1.55] });
    fb.add(G.cyl(0.09, 0.11, 0.07, 12, { base: true }), '#e6dcc6', { at: [12.75, Y0 + 0.06, -1.55] });
    object.add(fb.build());
  }

  // the aircraft warning light on the Torre's mast
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3b2a', toneMapped: false, fog: false }));
  beacon.position.set(10.95, torre.top + 0.03, -2.75);
  object.add(beacon);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff5a3a', transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending }));
  halo.position.copy(beacon.position);
  object.add(halo);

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
    fl.userData.update(t);
    const k = (t * 0.7) % 1;
    const on = k < 0.55 ? 1 : 0.25;
    beacon.scale.setScalar(on);
    halo.scale.setScalar(0.6 + on * 0.9);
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

export default {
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
};
