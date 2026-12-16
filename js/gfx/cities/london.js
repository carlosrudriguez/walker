// London: a moody, drizzly afternoon on the Thames. Elizabeth Tower and the
// Palace of Westminster, the London Eye and Tower Bridge stand on a granite
// embankment terrace behind the far pavement; the river runs back towards a
// hazy City skyline painted on the sky wall.

import { THREE, Bake, G, PROPS, canvasTex, flag, mulberry } from '../kit.js';
import { PAVE_H } from '../ground.js';
import { mergeGeometries } from '../../../vendor/BufferGeometryUtils.js';

// ---------- layout ----------

const T = 0.46; // top of the embankment terrace
const WATER = 0.17; // river level
const RX0 = 8.4; // the Thames channel runs from the sky wall to the front wall
const RX1 = 13.6;
const ZF = -0.55; // front edge of the terrace
const ZB = -7.5; // sky wall

const C = {
  stone: '#c2a46c', stoneHi: '#e4cd9b', stoneLo: '#a1854f', stoneDk: '#6d5a38',
  slate: '#434e5b', slateHi: '#6a7683',
  gold: '#e6bb4c',
  granite: '#7c8083', graniteHi: '#aeb0ad', cope: '#cdccc4',
  tb: '#aa9d85', tbHi: '#d6ccb6', tbDk: '#857a66',
  blue: '#6fabd0', blueHi: '#a9d6ee', white: '#eef1f3',
  iron: '#1b1f24', red: '#c5161d', redDk: '#8e0f14',
  portland: '#cfccc2', portlandHi: '#ecebe4', lead: '#7f8b94', leadHi: '#b3bdc4',
  brick: '#9a8361', brickRed: '#8b5644',
  lawn: '#5c8a50', lawn2: '#699a5a', hedge: '#3f6b3c',
  leaf: '#4f7a48', leaf2: '#8fae68', bark: '#8d8778',
  warm: '#ffd98e', lamp: '#ffe9b8', dark: '#22252b',
};

// ---------- small helpers ----------

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _d = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _one = new THREE.Vector3(1, 1, 1);
const _q = new THREE.Quaternion();
const _m = new THREE.Matrix4();

// a thin round bar between two points
function strut(b, p0, p1, r, color, o = {}) {
  _a.set(p0[0], p0[1], p0[2]);
  _b.set(p1[0], p1[1], p1[2]);
  const len = _a.distanceTo(_b);
  if (len < 1e-5) return;
  const g = new THREE.CylinderGeometry(o.r1 === undefined ? r : o.r1, r, len, o.seg || 5, 1, true);
  _d.subVectors(_b, _a).normalize();
  _q.setFromUnitVectors(_up, _d);
  _m.compose(_a.add(_b).multiplyScalar(0.5), _q, _one);
  g.applyMatrix4(_m);
  b.add(g, color, o);
}

// square (or rectangular) tapering roof, sitting on y = 0
function frustum(top, bottom, h, zScale = 1) {
  const g = new THREE.CylinderGeometry(top * Math.SQRT1_2, bottom * Math.SQRT1_2, h, 4, 1);
  g.rotateY(Math.PI / 4);
  g.scale(1, 1, zScale);
  g.translate(0, h / 2, 0);
  return g;
}

// pointed (Gothic) arch outline, feet on y = 0
function archPts(w, h, n = 6) {
  const pts = [[-w / 2, 0], [w / 2, 0]];
  const spring = h * 0.45;
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    pts.push([(w / 2) * Math.cos((k * Math.PI) / 2) ** 0.8, spring + (h - spring) * Math.sin((k * Math.PI) / 2)]);
  }
  for (let i = n - 1; i >= 0; i--) {
    const k = i / n;
    pts.push([-(w / 2) * Math.cos((k * Math.PI) / 2) ** 0.8, spring + (h - spring) * Math.sin((k * Math.PI) / 2)]);
  }
  return pts;
}

// Textured geometry collector: everything that shares one texture becomes one mesh.
class Skin {
  constructor() {
    this.list = [];
  }

  // vertical wall from (x0, z0) to (x1, z1), left to right as seen from outside
  wall(x0, z0, x1, z1, y, h, u0, u1, v0, v1) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const g = new THREE.PlaneGeometry(Math.hypot(dx, dz), h);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    g.rotateY(Math.atan2(-dz, dx));
    g.translate((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2);
    this.list.push(g);
  }

  // the four walls of a box. o: bay (world width of one texture column), cols (columns in the texture), v0, v1, u
  box(cx, y, cz, w, h, d, o) {
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const z0 = cz - d / 2;
    const z1 = cz + d / 2;
    const u = o.u || 0;
    const nu = (len) => Math.max(1, Math.round(len / o.bay)) / o.cols;
    this.wall(x0, z1, x1, z1, y, h, u, u + nu(w), o.v0, o.v1);
    this.wall(x1, z1, x1, z0, y, h, u + 0.25, u + 0.25 + nu(d), o.v0, o.v1);
    this.wall(x1, z0, x0, z0, y, h, u + 0.5, u + 0.5 + nu(w), o.v0, o.v1);
    this.wall(x0, z0, x0, z1, y, h, u + 0.75, u + 0.75 + nu(d), o.v0, o.v1);
  }

  // horizontal quad with world-scaled UVs
  floor(x0, x1, z0, z1, y, s = 0.5) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * s, -p.getZ(i) * s);
    this.list.push(g);
  }

  // square sprite lying on the ground (tilt 0) or leaning towards the camera
  sprite(x, y, z, size, tilt = 0) {
    const g = new THREE.PlaneGeometry(size, size);
    g.rotateX(-Math.PI / 2 + tilt);
    g.translate(x, y, z);
    this.list.push(g);
  }

  mesh(material, shadows = true) {
    if (!this.list.length) return new THREE.Group();
    const mesh = new THREE.Mesh(mergeGeometries(this.list, false), material);
    for (const g of this.list) g.dispose();
    this.list = [];
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    return mesh;
  }
}

// ---------- textures ----------

const GOTH = { cols: 4, rows: 3 };

// Honey-coloured Perpendicular Gothic stonework: lancet windows between ribs.
function gothicTex() {
  const cw = 64;
  const ch = 128;
  const W = cw * GOTH.cols;
  const H = ch * GOTH.rows;
  const rng = mulberry(771);
  const lit = [];
  for (let i = 0; i < GOTH.cols * GOTH.rows; i++) lit.push(rng() < 0.34);
  const lancet = (c, x, y, hw, top, spring, bottom) => {
    c.beginPath();
    c.moveTo(x - hw, y + bottom);
    c.lineTo(x - hw, y + spring);
    c.quadraticCurveTo(x - hw, y + top + 6, x, y + top);
    c.quadraticCurveTo(x + hw, y + top + 6, x + hw, y + spring);
    c.lineTo(x + hw, y + bottom);
    c.closePath();
  };
  const paint = (c, emissive) => {
    c.fillStyle = emissive ? '#000' : '#cdb078';
    c.fillRect(0, 0, W, H);
    for (let r = 0; r < GOTH.rows; r++) {
      for (let k = 0; k < GOTH.cols; k++) {
        const x = k * cw;
        const y = r * ch;
        const on = lit[r * GOTH.cols + k];
        const xc = x + cw / 2 + 3;
        if (emissive) {
          if (on) {
            c.fillStyle = '#ffc56a';
            lancet(c, xc, y, 12, 22, 46, 100);
            c.fill();
          }
          continue;
        }
        // stone, slightly different on every panel
        const v = rng();
        c.fillStyle = v > 0.5 ? `rgba(255,240,200,${(v - 0.5) * 0.22})` : `rgba(90,60,10,${(0.5 - v) * 0.2})`;
        c.fillRect(x, y, cw, ch);
        // blind tracery above and below the window
        c.strokeStyle = 'rgba(96,70,26,0.42)';
        c.lineWidth = 2;
        lancet(c, xc, y, 19, 10, 44, 108);
        c.stroke();
        c.strokeRect(x + 14, y + 108, 17, 9);
        c.strokeRect(x + 37, y + 108, 17, 9);
        // the window
        lancet(c, xc, y, 12, 22, 46, 100);
        const g = c.createLinearGradient(0, y + 22, 0, y + 100);
        if (on) {
          g.addColorStop(0, '#fff0b8');
          g.addColorStop(1, '#f7b452');
        } else {
          g.addColorStop(0, '#59677a');
          g.addColorStop(1, '#2d3643');
        }
        c.fillStyle = g;
        c.fill();
        c.strokeStyle = '#ead7a6';
        c.lineWidth = 2.5;
        c.stroke();
        c.fillStyle = on ? 'rgba(120,80,20,0.75)' : '#cdb078';
        c.fillRect(xc - 1, y + 26, 2, 74);
        c.fillRect(xc - 12, y + 62, 24, 2);
        // rib between the bays
        c.fillStyle = '#ecd9a9';
        c.fillRect(x, y, 6, ch);
        c.fillStyle = 'rgba(70,48,12,0.5)';
        c.fillRect(x + 6, y, 2.5, ch);
        c.fillStyle = 'rgba(70,48,12,0.25)';
        c.fillRect(x - 1.5, y, 1.5, ch);
      }
      if (!emissive) {
        // string course
        c.fillStyle = '#efdcae';
        c.fillRect(0, r * ch + ch - 8, W, 5);
        c.fillStyle = 'rgba(70,48,12,0.55)';
        c.fillRect(0, r * ch + ch - 3, W, 3);
      }
    }
  };
  const o = { repeat: [1, 1] };
  return { map: canvasTex(W, H, (c) => paint(c, false), o), emissiveMap: canvasTex(W, H, (c) => paint(c, true), o) };
}

// Three London terrace facades stacked in one texture (each tiles horizontally):
// 0 yellow stock brick, 1 red brick, 2 cream stucco.
const TERR = { cols: 4, rows: 4, kinds: 3 };

function terraceTex() {
  const cs = 64;
  const W = cs * TERR.cols;
  const HK = cs * TERR.rows;
  const H = HK * TERR.kinds;
  const walls = ['#a48c68', '#8e5846', '#ddd7c8'];
  const doors = ['#1f2a44', '#7a1a1a', '#1d3b2a', '#16181c'];
  const rng = mulberry(4242);
  const lit = [];
  for (let i = 0; i < TERR.kinds * TERR.cols * TERR.rows; i++) lit.push(rng() < 0.36);
  const paint = (c, emissive) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    for (let kind = 0; kind < TERR.kinds; kind++) {
      const y0 = kind * HK;
      if (!emissive) {
        c.fillStyle = walls[kind];
        c.fillRect(0, y0, W, HK);
        // brick courses or stucco joints
        c.fillStyle = kind === 2 ? 'rgba(90,80,60,0.10)' : 'rgba(40,20,10,0.16)';
        for (let y = 0; y < HK - cs; y += kind === 2 ? 16 : 5) c.fillRect(0, y0 + y, W, 1.2);
        for (let i = 0; i < 260; i++) {
          c.fillStyle = rng() > 0.5 ? 'rgba(255,240,220,0.07)' : 'rgba(30,15,5,0.09)';
          c.fillRect(rng() * W, y0 + rng() * (HK - cs), 7, 3);
        }
        // stucco ground floor with channelled joints
        c.fillStyle = kind === 2 ? '#cfc8b6' : '#e2dccd';
        c.fillRect(0, y0 + HK - cs, W, cs);
        c.fillStyle = 'rgba(80,70,55,0.22)';
        for (let y = 8; y < cs; y += 11) c.fillRect(0, y0 + HK - cs + y, W, 1.5);
        // cornice and first-floor band
        c.fillStyle = '#efeadc';
        c.fillRect(0, y0, W, 7);
        c.fillRect(0, y0 + HK - cs - 3, W, 5);
        c.fillStyle = 'rgba(40,30,20,0.35)';
        c.fillRect(0, y0 + 7, W, 2);
        c.fillRect(0, y0 + HK - cs + 2, W, 2);
      }
      for (let r = 0; r < TERR.rows; r++) {
        for (let k = 0; k < TERR.cols; k++) {
          const on = lit[(kind * TERR.rows + r) * TERR.cols + k];
          const x = k * cs;
          const y = y0 + r * cs;
          const ground = r === TERR.rows - 1;
          const ww = 26;
          const wh = r === 0 ? 30 : ground ? 38 : 42;
          const wx = x + (cs - ww) / 2;
          const wy = y + (ground ? 12 : r === 0 ? 20 : 12);
          if (ground && k === 1) {
            // front door with a fanlight
            if (emissive) {
              c.fillStyle = '#ffcf80';
              c.beginPath();
              c.arc(x + cs / 2, y + 22, 11, Math.PI, 0);
              c.fill();
              continue;
            }
            c.fillStyle = '#f3efe4';
            c.fillRect(x + 15, y + 8, 34, 56);
            c.fillStyle = doors[(kind * 2 + 1) % doors.length];
            c.fillRect(x + 21, y + 24, 22, 40);
            c.fillStyle = '#ffd995';
            c.beginPath();
            c.arc(x + cs / 2, y + 22, 11, Math.PI, 0);
            c.fill();
            c.fillStyle = '#d8b24a';
            c.fillRect(x + 38, y + 44, 3, 3);
            continue;
          }
          if (emissive) {
            if (on) {
              c.fillStyle = '#ffc878';
              c.fillRect(wx, wy, ww, wh);
            }
            continue;
          }
          c.fillStyle = '#f4f1e8';
          c.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
          const g = c.createLinearGradient(0, wy, 0, wy + wh);
          if (on) {
            g.addColorStop(0, '#ffeab0');
            g.addColorStop(1, '#f6b758');
          } else {
            g.addColorStop(0, '#5d6c7e');
            g.addColorStop(1, '#333d4a');
          }
          c.fillStyle = g;
          c.fillRect(wx, wy, ww, wh);
          // sash bars
          c.fillStyle = on ? 'rgba(255,250,235,0.9)' : '#e9e6dc';
          c.fillRect(wx, wy + wh / 2 - 1, ww, 2.2);
          c.fillRect(wx + ww / 2 - 0.8, wy, 1.6, wh);
          // sill
          c.fillStyle = '#efeadc';
          c.fillRect(wx - 5, wy + wh + 3, ww + 10, 3.5);
          c.fillStyle = 'rgba(30,20,10,0.3)';
          c.fillRect(wx - 5, wy + wh + 6.5, ww + 10, 1.5);
        }
      }
    }
  };
  const o = { repeat: [1, 1] };
  return { map: canvasTex(W, H, (c) => paint(c, false), o), emissiveMap: canvasTex(W, H, (c) => paint(c, true), o) };
}

// The Great Clock: cream opal dial in a gilded square frame.
function clockTex() {
  return canvasTex(256, 256, (c, w) => {
    const m = w / 2;
    c.fillStyle = '#1c2230';
    c.fillRect(0, 0, w, w);
    c.strokeStyle = '#e2b94e';
    c.lineWidth = 9;
    c.strokeRect(6, 6, w - 12, w - 12);
    c.lineWidth = 2;
    c.strokeRect(17, 17, w - 34, w - 34);
    // gilded quatrefoils in the corners
    c.fillStyle = '#e2b94e';
    for (const [qx, qy] of [[34, 34], [w - 34, 34], [34, w - 34], [w - 34, w - 34]]) {
      for (const [ox, oy] of [[-6, 0], [6, 0], [0, -6], [0, 6]]) {
        c.beginPath();
        c.arc(qx + ox, qy + oy, 5.5, 0, Math.PI * 2);
        c.fill();
      }
    }
    // dial
    c.beginPath();
    c.arc(m, m, 108, 0, Math.PI * 2);
    c.fillStyle = '#e2b94e';
    c.fill();
    const g = c.createRadialGradient(m, m, 10, m, m, 102);
    g.addColorStop(0, '#fffdf0');
    g.addColorStop(0.75, '#fdf4d2');
    g.addColorStop(1, '#f1dfae');
    c.beginPath();
    c.arc(m, m, 102, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = '#20232a';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(m, m, 99, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.arc(m, m, 72, 0, Math.PI * 2);
    c.stroke();
    // iron tracery of the dial
    c.strokeStyle = 'rgba(40,36,30,0.35)';
    c.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
      c.beginPath();
      c.moveTo(m + Math.cos(a) * 16, m + Math.sin(a) * 16);
      c.lineTo(m + Math.cos(a) * 71, m + Math.sin(a) * 71);
      c.stroke();
    }
    c.beginPath();
    c.arc(m, m, 40, 0, Math.PI * 2);
    c.stroke();
    // hour marks
    c.strokeStyle = '#20232a';
    c.lineCap = 'butt';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const hour = i % 5 === 0;
      c.lineWidth = hour ? 8 : 1.6;
      c.beginPath();
      c.moveTo(m + Math.cos(a) * (hour ? 75 : 90), m + Math.sin(a) * (hour ? 75 : 90));
      c.lineTo(m + Math.cos(a) * 96, m + Math.sin(a) * 96);
      c.stroke();
    }
    // hands: ten past ten
    const hand = (a, len, lw) => {
      c.strokeStyle = '#191b20';
      c.lineWidth = lw;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(m - Math.sin(a) * -12, m + Math.cos(a) * -12 * -1);
      c.moveTo(m - Math.sin(a) * 14, m + Math.cos(a) * 14);
      c.lineTo(m + Math.sin(a) * len, m - Math.cos(a) * len);
      c.stroke();
    };
    hand((-58 / 180) * Math.PI, 58, 11);
    hand((62 / 180) * Math.PI, 88, 7);
    c.beginPath();
    c.arc(m, m, 10, 0, Math.PI * 2);
    c.fillStyle = '#e2b94e';
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = '#191b20';
    c.stroke();
  });
}

function waterTex() {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#6c8480';
    c.fillRect(0, 0, w, h);
    const rng = mulberry(88);
    for (let i = 0; i < 420; i++) {
      const light = rng() > 0.45;
      c.fillStyle = light ? `rgba(222,234,232,${0.05 + rng() * 0.16})` : `rgba(28,48,50,${0.05 + rng() * 0.16})`;
      const x = rng() * w;
      const y = rng() * h;
      const len = 10 + rng() * 46;
      const t = 1 + rng() * 2.4;
      c.beginPath();
      c.ellipse(x, y, len / 2, t / 2, 0, 0, Math.PI * 2);
      c.fill();
      if (x + len / 2 > w) {
        c.beginPath();
        c.ellipse(x - w, y, len / 2, t / 2, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
  }, { repeat: [1, 1] });
}

// rain-dark York stone flags for the terrace
function flagTex() {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#9c9b94';
    c.fillRect(0, 0, w, h);
    const rng = mulberry(31);
    const rowsN = 6;
    const rh = h / rowsN;
    for (let j = 0; j < rowsN; j++) {
      let x = j % 2 ? -30 : 0;
      while (x < w) {
        const sw = 40 + Math.floor(rng() * 3) * 22;
        const v = rng();
        c.fillStyle = v > 0.5 ? `rgba(255,250,235,${(v - 0.5) * 0.24})` : `rgba(30,34,40,${(0.5 - v) * 0.26})`;
        c.fillRect(x, j * rh, sw, rh);
        c.fillStyle = 'rgba(40,42,46,0.4)';
        c.fillRect(x, j * rh, 1.5, rh);
        x += sw;
      }
      c.fillStyle = 'rgba(40,42,46,0.4)';
      c.fillRect(0, j * rh, w, 1.5);
    }
    // puddle sheen
    for (let i = 0; i < 9; i++) {
      c.fillStyle = `rgba(214,224,232,${0.06 + rng() * 0.08})`;
      c.beginPath();
      c.ellipse(rng() * w, rng() * h, 18 + rng() * 26, 8 + rng() * 10, rng() * 3, 0, Math.PI * 2);
      c.fill();
    }
  }, { repeat: [1, 1] });
}

function glowTex() {
  return canvasTex(128, 128, (c, w) => {
    c.clearRect(0, 0, w, w);
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
}

function unionJack(c, w, h) {
  c.fillStyle = '#0b2a78';
  c.fillRect(0, 0, w, h);
  c.lineCap = 'butt';
  c.strokeStyle = '#ffffff';
  c.lineWidth = h * 0.22;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(w, h);
  c.moveTo(w, 0);
  c.lineTo(0, h);
  c.stroke();
  c.strokeStyle = '#cf142b';
  c.lineWidth = h * 0.08;
  c.stroke();
  c.fillStyle = '#ffffff';
  c.fillRect(w / 2 - h * 0.17, 0, h * 0.34, h);
  c.fillRect(0, h * 0.33, w, h * 0.34);
  c.fillStyle = '#cf142b';
  c.fillRect(w / 2 - h * 0.1, 0, h * 0.2, h);
  c.fillRect(0, h * 0.4, w, h * 0.2);
}

// ---------- street furniture ----------

function lampPost(b, pools, x, y, z, h = 1.22) {
  b.add(G.cyl(0.034, 0.05, 0.14, 8, { base: true }), C.iron, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.015, 0.022, h - 0.3, 6, { base: true }), C.iron, { at: [x, y + 0.12, z], mat: 'metal' });
  b.add(G.sphere(0.03, 8, 6), C.iron, { at: [x, y + 0.42, z], mat: 'metal' });
  b.add(G.box(0.2, 0.014, 0.014), C.iron, { at: [x, y + h - 0.24, z], mat: 'metal' });
  b.add(G.cyl(0.03, 0.018, 0.05, 6, { base: true }), C.iron, { at: [x, y + h - 0.2, z], mat: 'metal' });
  // the lantern: tapering glass with an iron cap
  b.add(G.cyl(0.07, 0.04, 0.14, 6, { base: true }), C.lamp, { at: [x, y + h - 0.15, z], mat: 'glow' });
  b.add(G.cone(0.092, 0.06, 6, { base: true }), C.iron, { at: [x, y + h - 0.01, z], mat: 'metal' });
  b.add(G.sphere(0.016, 6, 5), C.iron, { at: [x, y + h + 0.06, z], mat: 'metal' });
  pools.push([x, y, z, 1.9, h - 0.08]);
}

// the cast-iron globe standards of the Embankment wall
function globeLamp(b, pools, x, y, z) {
  b.add(G.cyl(0.03, 0.045, 0.07, 8, { base: true }), C.iron, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.013, 0.02, 0.3, 6, { base: true }), C.iron, { at: [x, y + 0.06, z], mat: 'metal' });
  b.add(G.sphere(0.028, 6, 5), C.iron, { at: [x, y + 0.2, z], mat: 'metal' });
  b.add(G.sphere(0.058, 10, 8), C.lamp, { at: [x, y + 0.41, z], mat: 'glow' });
  b.add(G.cone(0.03, 0.04, 6, { base: true }), C.iron, { at: [x, y + 0.46, z], mat: 'metal' });
  pools.push([x, y, z, 1.2, 0.41]);
}

function phoneBox(b, x, y, z, rot = 0) {
  const s = Math.sin(rot);
  const co = Math.cos(rot);
  b.add(G.box(0.34, 0.04, 0.34, { base: true }), C.redDk, { at: [x, y, z], rot: [0, rot, 0], mat: 'paint' });
  b.add(G.rbox(0.3, 0.84, 0.3, 0.025, { base: true }), C.red, { at: [x, y + 0.03, z], rot: [0, rot, 0], mat: 'paint' });
  // glazed sides with a warm lit interior and red glazing bars
  for (let i = 0; i < 4; i++) {
    const a = rot + (i * Math.PI) / 2;
    const nx = Math.sin(a);
    const nz = Math.cos(a);
    b.add(G.box(0.2, 0.5, 0.012), i === 2 ? '#3a1a1c' : '#f3d9a2', { at: [x + nx * 0.148, y + 0.4, z + nz * 0.148], rot: [0, a, 0], mat: i === 2 ? 'paint' : 'glow' });
    for (let k = 0; k < 4; k++) {
      b.add(G.box(0.2, 0.014, 0.02), C.red, { at: [x + nx * 0.15, y + 0.21 + k * 0.127, z + nz * 0.15], rot: [0, a, 0], mat: 'paint' });
    }
    b.add(G.box(0.014, 0.5, 0.02), C.red, { at: [x + nx * 0.15, y + 0.4, z + nz * 0.15], rot: [0, a, 0], mat: 'paint' });
    // TELEPHONE sign
    b.add(G.box(0.2, 0.05, 0.012), '#fff6dc', { at: [x + nx * 0.15, y + 0.76, z + nz * 0.15], rot: [0, a, 0], mat: 'glow' });
  }
  // shallow domed roof
  b.add(G.sphere(0.205, 12, 6), C.red, { at: [x, y + 0.85, z], scale: [1, 0.3, 1], mat: 'paint' });
  b.add(G.box(0.31, 0.03, 0.31, { base: true }), C.redDk, { at: [x + s * 0, y + 0.855, z + co * 0], rot: [0, rot, 0], mat: 'paint' });
}

function pillarBox(b, x, y, z) {
  b.add(G.cyl(0.092, 0.1, 0.07, 12, { base: true }), C.iron, { at: [x, y, z], mat: 'paint' });
  b.add(G.cyl(0.082, 0.082, 0.34, 12, { base: true }), C.red, { at: [x, y + 0.07, z], mat: 'paint' });
  b.add(G.cyl(0.1, 0.1, 0.035, 12, { base: true }), C.redDk, { at: [x, y + 0.4, z], mat: 'paint' });
  b.add(G.sphere(0.092, 12, 6), C.red, { at: [x, y + 0.432, z], scale: [1, 0.42, 1], mat: 'paint' });
  b.add(G.box(0.085, 0.016, 0.01), C.dark, { at: [x, y + 0.34, z + 0.082] });
  b.add(G.box(0.06, 0.07, 0.008), '#f4efe0', { at: [x, y + 0.24, z + 0.083] });
}

// black and white pole with an amber globe, at the ends of the crossing
function belisha(b, x, y, z) {
  for (let i = 0; i < 6; i++) {
    b.add(G.cyl(0.02, 0.02, 0.14, 8, { base: true }), i % 2 ? '#f3f3f0' : C.iron, { at: [x, y + i * 0.14, z], mat: 'paint' });
  }
  b.add(G.sphere(0.075, 12, 8), '#ffab2e', { at: [x, y + 0.9, z], mat: 'glow' });
}

function roundel(b, x, y, z) {
  b.add(G.cyl(0.016, 0.02, 0.86, 6, { base: true }), '#d9dcdf', { at: [x, y, z], mat: 'metal' });
  b.add(G.torus(0.13, 0.036, 6, 20), C.red, { at: [x, y + 0.98, z], mat: 'paint' });
  b.add(G.cyl(0.1, 0.1, 0.02, 20), '#f6f6f2', { at: [x, y + 0.98, z], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
  b.add(G.box(0.4, 0.075, 0.05), '#0b2f8f', { at: [x, y + 0.98, z], mat: 'paint' });
}

function planeTree(b, x, z, s = 1.5, y = T) {
  PROPS.tree(b, x, z, { y, scale: s, leaf: C.leaf, leaf2: C.leaf2, trunk: C.bark });
}

// rows of small windows baked on a wall facing +z (dir 0), +x (1), -z (2) or -x (3)
function windowRow(b, cx, y, cz, dir, n, pitch, w, h, rng, litChance = 0.3, off = 0.004) {
  const a = (dir * Math.PI) / 2;
  const nx = Math.sin(a);
  const nz = Math.cos(a);
  for (let i = 0; i < n; i++) {
    const t = (i - (n - 1) / 2) * pitch;
    const on = rng() < litChance;
    b.add(G.box(w, h, 0.012), on ? C.warm : '#2b323c', {
      at: [cx + nx * off + nz * t, y, cz + nz * off - nx * t],
      rot: [0, a, 0],
      mat: on ? 'glow' : 'glass',
    });
  }
}

// ---------- the heroes ----------

function elizabethTower(b, skin, clocks, cx, cz) {
  const y0 = T;
  const w = 0.72;
  // plinth and base
  b.add(G.box(0.98, 0.07, 0.98, { base: true }), C.stoneLo, { at: [cx, y0, cz] });
  b.add(G.box(0.88, 0.12, 0.88, { base: true }), C.stoneLo, { at: [cx, y0 + 0.06, cz], to: C.stone });
  // shaft: six storeys of blind tracery
  const sy = y0 + 0.16;
  const sh = 2.1;
  skin.box(cx, sy, cz, w, sh, w, { bay: w / 3, cols: GOTH.cols, v0: 0, v1: 2 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.add(G.cyl(0.062, 0.07, sh + 0.06, 8, { base: true }), C.stone, { at: [cx + sx * (w / 2 - 0.01), sy, cz + sz * (w / 2 - 0.01)], to: C.stoneHi });
    }
  }
  for (const k of [0.33, 0.66]) b.add(G.box(w + 0.05, 0.03, w + 0.05), C.stoneHi, { at: [cx, sy + sh * k, cz] });
  // corbelled cornice under the clock stage
  let y = sy + sh;
  b.add(G.box(0.8, 0.045, 0.8, { base: true }), C.stoneLo, { at: [cx, y, cz] });
  b.add(G.box(0.9, 0.055, 0.9, { base: true }), C.stoneHi, { at: [cx, y + 0.045, cz] });
  y += 0.1;
  // clock stage
  const cw = 0.86;
  const chh = 0.78;
  b.add(G.box(cw, chh, cw, { base: true }), C.stone, { at: [cx, y, cz], to: C.stoneHi });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const nx = Math.sin(a);
    const nz = Math.cos(a);
    clocks.push([cx + nx * (cw / 2 + 0.012), y + chh / 2, cz + nz * (cw / 2 + 0.012), a]);
    // gilded frame
    b.add(G.box(0.74, 0.74, 0.016), C.gold, { at: [cx + nx * (cw / 2 + 0.002), y + chh / 2, cz + nz * (cw / 2 + 0.002)], rot: [0, a, 0], mat: 'metal' });
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = cx + sx * (cw / 2 - 0.005);
      const pz = cz + sz * (cw / 2 - 0.005);
      b.add(G.cyl(0.058, 0.058, chh + 0.12, 8, { base: true }), C.stone, { at: [px, y - 0.02, pz], to: C.stoneHi });
      b.add(G.cone(0.062, 0.2, 8, { base: true }), C.stoneHi, { at: [px, y + chh + 0.1, pz] });
      b.add(G.sphere(0.02, 6, 5), C.gold, { at: [px, y + chh + 0.31, pz], mat: 'metal' });
    }
  }
  y += chh;
  b.add(G.box(0.96, 0.05, 0.96, { base: true }), C.stoneHi, { at: [cx, y, cz] });
  y += 0.05;
  // belfry with louvred openings, softly lit
  const bw = 0.8;
  b.add(G.box(bw, 0.27, bw, { base: true }), C.stoneLo, { at: [cx, y, cz], to: C.stone });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const nx = Math.sin(a);
    const nz = Math.cos(a);
    for (let k = -3; k <= 3; k++) {
      b.add(G.box(0.062, 0.18, 0.012), k % 2 ? '#3b2f1c' : '#5d4420', {
        at: [cx + nx * (bw / 2 + 0.002) + nz * k * 0.1, y + 0.13, cz + nz * (bw / 2 + 0.002) - nx * k * 0.1],
        rot: [0, a, 0],
      });
    }
  }
  y += 0.27;
  b.add(G.box(0.9, 0.045, 0.9, { base: true }), C.stoneHi, { at: [cx, y, cz] });
  y += 0.045;
  // lower roof with gilded dormers
  b.add(frustum(0.5, 0.84, 0.48), C.slate, { at: [cx, y, cz], to: C.slateHi, mat: 'flat' });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const nx = Math.sin(a);
    const nz = Math.cos(a);
    for (const k of [-1, 0, 1]) {
      const r = 0.345;
      b.add(G.box(0.07, 0.12, 0.07), C.stoneHi, { at: [cx + nx * r + nz * k * 0.17, y + 0.17, cz + nz * r - nx * k * 0.17], rot: [0, a, 0] });
      b.add(G.box(0.045, 0.05, 0.012), C.warm, { at: [cx + nx * (r + 0.036) + nz * k * 0.17, y + 0.17, cz + nz * (r + 0.036) - nx * k * 0.17], rot: [0, a, 0], mat: 'glow' });
      b.add(G.pyramid(0.085, 0.07), C.gold, { at: [cx + nx * r + nz * k * 0.17, y + 0.23, cz + nz * r - nx * k * 0.17], rot: [0, a, 0], mat: 'metal' });
    }
  }
  y += 0.48;
  // the lantern (the Ayrton Light)
  b.add(G.box(0.54, 0.04, 0.54, { base: true }), C.stoneHi, { at: [cx, y, cz] });
  y += 0.04;
  b.add(G.box(0.4, 0.2, 0.4, { base: true }), C.stoneLo, { at: [cx, y, cz] });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const nx = Math.sin(a);
    const nz = Math.cos(a);
    for (const k of [-1, 0, 1]) {
      b.add(G.box(0.085, 0.13, 0.012), '#ffe6a8', { at: [cx + nx * 0.203 + nz * k * 0.115, y + 0.1, cz + nz * 0.203 - nx * k * 0.115], rot: [0, a, 0], mat: 'glow' });
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(G.box(0.05, 0.22, 0.05, { base: true }), C.stoneHi, { at: [cx + sx * 0.2, y, cz + sz * 0.2] });
  y += 0.2;
  b.add(G.box(0.5, 0.035, 0.5, { base: true }), C.stoneHi, { at: [cx, y, cz] });
  y += 0.035;
  // spire, crown and finial
  b.add(frustum(0.03, 0.44, 0.6), C.slate, { at: [cx, y, cz], to: C.slateHi, mat: 'flat' });
  b.add(G.box(0.2, 0.03, 0.2), C.gold, { at: [cx, y + 0.34, cz], mat: 'metal' });
  y += 0.6;
  b.add(G.cyl(0.012, 0.018, 0.16, 6, { base: true }), C.gold, { at: [cx, y - 0.02, cz], mat: 'metal' });
  b.add(G.sphere(0.034, 8, 6), C.gold, { at: [cx, y + 0.04, cz], mat: 'metal' });
  b.add(G.cone(0.02, 0.09, 6, { base: true }), C.gold, { at: [cx, y + 0.1, cz], mat: 'metal' });
}

function victoriaTower(b, skin, cx, cz) {
  const y0 = T;
  const w = 1.02;
  const h = 3.3;
  b.add(G.box(w + 0.2, 0.1, w + 0.2, { base: true }), C.stoneLo, { at: [cx, y0, cz] });
  skin.box(cx, y0 + 0.08, cz, w, h, w, { bay: w / 4, cols: GOTH.cols, v0: 0, v1: 7 / 3, u: 0.25 });
  // the Sovereign's Entrance
  b.add(G.extrude(archPts(0.46, 0.78), 0.03), C.stoneHi, { at: [cx, y0 + 0.08, cz + w / 2 + 0.005] });
  b.add(G.extrude(archPts(0.36, 0.68), 0.04), '#2a2622', { at: [cx, y0 + 0.08, cz + w / 2 + 0.01] });
  b.add(G.extrude(archPts(0.2, 0.42), 0.05), '#f2b65c', { at: [cx, y0 + 0.08, cz + w / 2 + 0.012], mat: 'glow' });
  // octagonal corner turrets with crocketed caps
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = cx + sx * (w / 2 - 0.01);
      const pz = cz + sz * (w / 2 - 0.01);
      b.add(G.cyl(0.115, 0.125, h + 0.3, 8, { base: true }), C.stone, { at: [px, y0, pz], to: C.stoneHi });
      b.add(G.cyl(0.135, 0.135, 0.035, 8), C.stoneHi, { at: [px, y0 + h + 0.3, pz] });
      for (const k of [0.3, 0.55, 0.8]) b.add(G.cyl(0.13, 0.13, 0.025, 8), C.stoneHi, { at: [px, y0 + h * k, pz] });
      b.add(G.cone(0.12, 0.36, 8, { base: true }), C.stoneHi, { at: [px, y0 + h + 0.31, pz], to: '#f1e0b6' });
      b.add(G.sphere(0.026, 6, 5), C.gold, { at: [px, y0 + h + 0.68, pz], mat: 'metal' });
    }
  }
  // pierced parapet and a low leaded roof
  const yt = y0 + 0.08 + h;
  b.add(G.box(w + 0.06, 0.05, w + 0.06, { base: true }), C.stoneHi, { at: [cx, yt, cz] });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const nx = Math.sin(a);
    const nz = Math.cos(a);
    for (let k = -3; k <= 3; k++) {
      b.add(G.box(0.07, 0.12, 0.04, { base: true }), C.stoneHi, { at: [cx + nx * (w / 2) + nz * k * 0.12, yt + 0.04, cz + nz * (w / 2) - nx * k * 0.12], rot: [0, a, 0] });
    }
  }
  b.add(frustum(0.24, 0.94, 0.2), C.slate, { at: [cx, yt + 0.03, cz], to: C.slateHi, mat: 'flat' });
  b.add(G.box(0.26, 0.04, 0.26, { base: true }), C.stoneHi, { at: [cx, yt + 0.22, cz] });
  return yt + 0.24;
}

function palace(b, skin, x0, x1, cz) {
  const y0 = T;
  const len = x1 - x0;
  const cx = (x0 + x1) / 2;
  const d = 0.86;
  const zf = cz + d / 2;
  const hw = 1.3;
  const rng = mulberry(19);
  b.add(G.box(len + 0.1, 0.09, d + 0.12, { base: true }), C.stoneLo, { at: [cx, y0, cz] });
  skin.box(cx, y0 + 0.08, cz, len, hw, d, { bay: 0.2, cols: GOTH.cols, v0: 0, v1: 1 });
  const yt = y0 + 0.08 + hw;
  // parapet
  b.add(G.box(len + 0.05, 0.07, d + 0.05, { base: true }), C.stoneHi, { at: [cx, yt, cz] });
  // buttresses with pinnacles, front and back
  const n = Math.round(len / 0.4);
  for (let i = 0; i <= n; i++) {
    const x = x0 + (len * i) / n;
    for (const z of [zf + 0.012, cz - d / 2 - 0.012]) {
      b.add(G.box(0.05, hw + 0.16, 0.06, { base: true }), C.stone, { at: [x, y0 + 0.06, z], to: C.stoneHi });
      b.add(G.cone(0.04, 0.2, 4, { base: true }), C.stoneHi, { at: [x, yt + 0.14, z], rot: [0, Math.PI / 4, 0], mat: 'flat' });
      b.add(G.sphere(0.014, 5, 4), C.gold, { at: [x, yt + 0.35, z], mat: 'metal' });
    }
  }
  // slate roof with a lead ridge and ventilator spirelets
  b.add(G.prism(d - 0.08, 0.3, len - 0.04), C.slate, { at: [cx, yt + 0.05, cz], rot: [0, Math.PI / 2, 0], to: C.slateHi, mat: 'flat' });
  b.add(G.box(len - 0.06, 0.025, 0.04), C.leadHi, { at: [cx, yt + 0.355, cz] });
  for (const k of [0.3, 0.7]) {
    const x = x0 + len * k;
    b.add(G.cyl(0.05, 0.055, 0.2, 8, { base: true }), C.stone, { at: [x, yt + 0.3, cz], to: C.stoneHi });
    b.add(G.cone(0.065, 0.34, 8, { base: true }), C.slate, { at: [x, yt + 0.5, cz], to: C.slateHi });
    b.add(G.sphere(0.018, 6, 5), C.gold, { at: [x, yt + 0.85, cz], mat: 'metal' });
  }
  // dormers along the roof
  for (let i = 0; i < n; i++) {
    const x = x0 + (len * (i + 0.5)) / n;
    b.add(G.box(0.08, 0.1, 0.08), C.stoneHi, { at: [x, yt + 0.15, zf - 0.19] });
    b.add(G.box(0.045, 0.05, 0.01), rng() < 0.5 ? C.warm : '#39424e', { at: [x, yt + 0.15, zf - 0.148], mat: 'glow' });
    b.add(G.pyramid(0.1, 0.07), C.slateHi, { at: [x, yt + 0.2, zf - 0.19], mat: 'flat' });
  }
  // end pavilions with steep roofs and corner turrets
  for (const px of [x0 + 0.27, x1 - 0.27]) {
    const pw = 0.56;
    const ph = hw + 0.42;
    const pd = d + 0.14;
    skin.box(px, y0 + 0.08, cz, pw, ph, pd, { bay: pw / 2, cols: GOTH.cols, v0: 0, v1: 4 / 3, u: 0.5 });
    b.add(G.box(pw + 0.05, 0.06, pd + 0.05, { base: true }), C.stoneHi, { at: [px, y0 + 0.08 + ph, cz] });
    b.add(frustum(0.16, pw - 0.04, 0.5, (pd - 0.04) / (pw - 0.04)), C.slate, { at: [px, y0 + 0.13 + ph, cz], to: C.slateHi, mat: 'flat' });
    b.add(G.box(0.2, 0.03, 0.34), C.gold, { at: [px, y0 + 0.64 + ph, cz], mat: 'metal' });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tx = px + sx * (pw / 2);
        const tz = cz + sz * (pd / 2);
        b.add(G.cyl(0.048, 0.052, ph + 0.22, 8, { base: true }), C.stone, { at: [tx, y0, tz], to: C.stoneHi });
        b.add(G.cone(0.055, 0.22, 8, { base: true }), C.stoneHi, { at: [tx, y0 + ph + 0.22, tz] });
        b.add(G.sphere(0.016, 5, 4), C.gold, { at: [tx, y0 + ph + 0.45, tz], mat: 'metal' });
      }
    }
  }
  // the Central Tower: octagonal lantern and stone spire behind the range
  const tz = cz - 0.62;
  b.add(G.box(0.62, hw + 0.25, 0.5, { base: true }), C.stoneLo, { at: [cx, y0, tz], to: C.stone });
  b.add(G.cyl(0.24, 0.26, 0.5, 8, { base: true }), C.stone, { at: [cx, y0 + hw + 0.25, tz], to: C.stoneHi });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    b.add(G.box(0.07, 0.3, 0.012), i % 3 ? '#3c4552' : C.warm, {
      at: [cx + Math.sin(a) * 0.236, y0 + hw + 0.5, tz + Math.cos(a) * 0.236],
      rot: [0, a, 0],
      mat: i % 3 ? 'glass' : 'glow',
    });
    const a2 = (i / 8) * Math.PI * 2;
    b.add(G.cone(0.03, 0.2, 5, { base: true }), C.stoneHi, { at: [cx + Math.sin(a2) * 0.25, y0 + hw + 0.75, tz + Math.cos(a2) * 0.25] });
  }
  b.add(G.cyl(0.27, 0.27, 0.04, 8), C.stoneHi, { at: [cx, y0 + hw + 0.76, tz] });
  b.add(G.cone(0.22, 0.95, 8, { base: true }), C.stone, { at: [cx, y0 + hw + 0.78, tz], to: '#efdcae', mat: 'flat' });
  b.add(G.sphere(0.028, 6, 5), C.gold, { at: [cx, y0 + hw + 1.75, tz], mat: 'metal' });
}

function londonEye(b, pools, cx, cz) {
  const hubY = T + 1.87;
  const R = 1.6;
  const white = C.white;
  const wheel = new THREE.Group();
  const wb = new Bake();
  // triangular truss rim
  wb.add(G.torus(R, 0.021, 5, 80), white, { at: [0, 0, 0.055], mat: 'paint' });
  wb.add(G.torus(R, 0.021, 5, 80), white, { at: [0, 0, -0.055], mat: 'paint' });
  wb.add(G.torus(R - 0.115, 0.017, 5, 80), white, { mat: 'paint' });
  const N = 32;
  for (let i = 0; i < N * 2; i++) {
    const a0 = (i / (N * 2)) * Math.PI * 2;
    const a1 = ((i + 1) / (N * 2)) * Math.PI * 2;
    const inner = [Math.cos(a0) * (R - 0.115), Math.sin(a0) * (R - 0.115), 0];
    const z = i % 2 ? 0.055 : -0.055;
    strut(wb, inner, [Math.cos(a0) * R, Math.sin(a0) * R, 0.055], 0.008, white, { mat: 'paint', seg: 4 });
    strut(wb, inner, [Math.cos(a0) * R, Math.sin(a0) * R, -0.055], 0.008, white, { mat: 'paint', seg: 4 });
    strut(wb, inner, [Math.cos(a1) * R, Math.sin(a1) * R, z], 0.007, white, { mat: 'paint', seg: 4 });
  }
  // cable spokes, laced to both ends of the hub like a bicycle wheel
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * Math.PI * 2;
    const rim = [Math.cos(a) * (R - 0.115), Math.sin(a) * (R - 0.115), 0];
    strut(wb, [Math.cos(a) * 0.07, Math.sin(a) * 0.07, i % 2 ? 0.2 : -0.2], rim, 0.0075, '#dfe5ea', { mat: 'paint', seg: 4 });
  }
  // capsules in their ring mounts
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const px = Math.cos(a) * (R + 0.115);
    const py = Math.sin(a) * (R + 0.115);
    wb.add(G.sphere(0.082, 10, 8), '#9fd0e6', { at: [px, py, 0], scale: [1, 1, 1.4], mat: 'glass' });
    wb.add(G.torus(0.088, 0.013, 4, 14), white, { at: [px, py, 0.045], mat: 'paint' });
    wb.add(G.torus(0.088, 0.013, 4, 14), white, { at: [px, py, -0.045], mat: 'paint' });
    wb.add(G.sphere(0.03, 6, 4), '#fff0c4', { at: [px, py, 0.0], scale: [1.6, 0.6, 2.6], mat: 'glow' });
  }
  // hub
  wb.add(G.cyl(0.1, 0.1, 0.52, 14), white, { rot: [Math.PI / 2, 0, 0], mat: 'paint' });
  wb.add(G.cyl(0.15, 0.15, 0.03, 16), white, { at: [0, 0, 0.21], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
  wb.add(G.cyl(0.15, 0.15, 0.03, 16), white, { at: [0, 0, -0.21], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
  wb.add(G.sphere(0.06, 10, 6), '#d7dde2', { at: [0, 0, 0.26], scale: [1, 1, 0.5], mat: 'paint' });
  wheel.add(wb.build());
  wheel.position.set(cx, hubY, cz);

  // the A-frame leans in from behind and carries the wheel on a cantilevered spindle
  const apex = [cx, hubY, cz - 0.42];
  for (const s of [-1, 1]) {
    strut(b, [cx + s * 1.05, T, cz - 1.25], [cx + s * 0.05, hubY + 0.02, cz - 0.42], 0.062, white, { mat: 'paint', seg: 10, r1: 0.04 });
    b.add(G.cyl(0.1, 0.12, 0.06, 10, { base: true }), '#b9bfc4', { at: [cx + s * 1.05, T, cz - 1.25] });
    // backstay cables
    strut(b, [cx + s * 0.06, hubY + 0.04, cz - 0.45], [cx + s * 0.3, T, cz - 2.2], 0.011, '#dfe5ea', { mat: 'paint', seg: 4 });
    strut(b, [cx + s * 0.06, hubY + 0.04, cz - 0.45], [cx + s * 0.55, T, cz - 2.2], 0.011, '#dfe5ea', { mat: 'paint', seg: 4 });
  }
  b.add(G.box(0.5, 0.07, 0.2, { base: true }), '#b9bfc4', { at: [cx, T, cz - 2.2] });
  b.add(G.cyl(0.075, 0.075, 0.5, 12), white, { at: [apex[0], apex[1], cz - 0.2], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
  b.add(G.sphere(0.1, 10, 8), white, { at: apex, mat: 'paint' });
  // boarding platform with glazed pavilions
  b.add(G.rbox(2.9, 0.07, 0.6, 0.03, { base: true }), '#c9cdd0', { at: [cx, T, cz + 0.02] });
  b.add(G.box(2.7, 0.012, 0.04), '#f2c230', { at: [cx, T + 0.072, cz + 0.27] });
  for (const s of [-1, 1]) {
    b.add(G.rbox(0.62, 0.2, 0.34, 0.04, { base: true }), '#a9d0de', { at: [cx + s * 1.08, T + 0.06, cz + 0.02], mat: 'glass' });
    b.add(G.rbox(0.7, 0.035, 0.42, 0.015, { base: true }), white, { at: [cx + s * 1.08, T + 0.26, cz + 0.02], mat: 'paint' });
    b.add(G.box(0.5, 0.09, 0.012), C.warm, { at: [cx + s * 1.08, T + 0.15, cz + 0.195], mat: 'glow' });
  }
  pools.push([cx - 1.08, T + 0.06, cz + 0.3, 1.0, 0.1], [cx + 1.08, T + 0.06, cz + 0.3, 1.0, 0.1]);
  return wheel;
}

function towerBridge(b, cx, cz) {
  const deck = 0.9; // top of the roadway
  const rng = mulberry(77);
  const half = 1.07; // tower centres either side of cx
  const tw = 0.64;
  const xa = [RX0 + 0.04, RX1 - 0.04]; // abutments
  const yEave = deck + 1.66;

  for (const s of [-1, 1]) {
    const tx = cx + s * half;
    // river pier with pointed cutwaters
    b.add(G.cyl(0.47, 0.52, deck - WATER - 0.02, 8, { base: true }), C.tbDk, { at: [tx, WATER - 0.04, cz], scale: [1, 1, 1.75], to: C.tb });
    b.add(G.cyl(0.5, 0.5, 0.05, 8), C.tbHi, { at: [tx, deck - 0.05, cz], scale: [1, 1, 1.7] });
    // tower body
    b.add(G.box(tw, yEave - deck + 0.04, tw, { base: true }), C.tb, { at: [tx, deck - 0.04, cz], to: C.tbHi });
    // road portal (through, along the bridge) and the tall arched bays on the river faces
    b.add(G.extrude(archPts(0.3, 0.46), tw + 0.012), '#25262a', { at: [tx, deck, cz], rot: [0, Math.PI / 2, 0] });
    for (const sz of [-1, 1]) {
      b.add(G.extrude(archPts(0.3, 0.86), 0.02), C.tbDk, { at: [tx, deck + 0.52, cz + sz * (tw / 2 + 0.002)] });
      b.add(G.extrude(archPts(0.2, 0.34), 0.03), rng() < 0.7 ? C.warm : '#2b323c', { at: [tx, deck + 0.98, cz + sz * (tw / 2 + 0.004)], mat: 'glow' });
      b.add(G.extrude(archPts(0.2, 0.3), 0.03), '#2b323c', { at: [tx, deck + 0.58, cz + sz * (tw / 2 + 0.004)], mat: 'glass' });
      windowRow(b, tx, deck + 0.3, cz + sz * (tw / 2), sz > 0 ? 0 : 2, 3, 0.13, 0.06, 0.13, rng, 0.4);
      windowRow(b, tx, deck + 1.5, cz + sz * (tw / 2), sz > 0 ? 0 : 2, 3, 0.13, 0.06, 0.11, rng, 0.4);
    }
    for (const sx of [-1, 1]) {
      windowRow(b, tx + sx * (tw / 2), deck + 0.75, cz, sx > 0 ? 1 : 3, 3, 0.13, 0.06, 0.13, rng, 0.4);
      windowRow(b, tx + sx * (tw / 2), deck + 1.5, cz, sx > 0 ? 1 : 3, 3, 0.13, 0.06, 0.11, rng, 0.4);
    }
    // string courses and cornice
    for (const k of [0.5, 1.2]) b.add(G.box(tw + 0.04, 0.03, tw + 0.04), C.tbHi, { at: [tx, deck + k, cz] });
    b.add(G.box(tw + 0.1, 0.055, tw + 0.1, { base: true }), C.tbHi, { at: [tx, yEave, cz] });
    // octagonal corner turrets with slate caps
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = tx + sx * (tw / 2 - 0.005);
        const pz = cz + sz * (tw / 2 - 0.005);
        b.add(G.cyl(0.085, 0.092, yEave - deck + 0.32, 8, { base: true }), C.tb, { at: [px, deck - 0.06, pz], to: C.tbHi });
        b.add(G.cyl(0.1, 0.1, 0.03, 8), C.tbHi, { at: [px, yEave + 0.25, pz] });
        b.add(G.cyl(0.1, 0.1, 0.025, 8), C.tbHi, { at: [px, deck + 0.5, pz] });
        b.add(G.cone(0.095, 0.3, 8, { base: true }), C.slate, { at: [px, yEave + 0.26, pz], to: C.slateHi });
        b.add(G.sphere(0.02, 6, 5), C.gold, { at: [px, yEave + 0.58, pz], mat: 'metal' });
      }
    }
    // steep slate roof with gablets, cresting and gilded finial
    b.add(frustum(0.14, tw - 0.06, 0.62), C.slate, { at: [tx, yEave + 0.05, cz], to: C.slateHi, mat: 'flat' });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const nx = Math.sin(a);
      const nz = Math.cos(a);
      b.add(G.box(0.13, 0.17, 0.06), C.tbHi, { at: [tx + nx * 0.25, yEave + 0.14, cz + nz * 0.25], rot: [0, a, 0] });
      b.add(G.box(0.06, 0.08, 0.012), C.warm, { at: [tx + nx * 0.283, yEave + 0.14, cz + nz * 0.283], rot: [0, a, 0], mat: 'glow' });
      b.add(G.prism(0.15, 0.09, 0.08), C.slateHi, { at: [tx + nx * 0.25, yEave + 0.225, cz + nz * 0.25], rot: [0, a, 0], mat: 'flat' });
    }
    b.add(G.box(0.17, 0.035, 0.17, { base: true }), C.gold, { at: [tx, yEave + 0.67, cz], mat: 'metal' });
    b.add(G.cyl(0.01, 0.014, 0.2, 6, { base: true }), C.gold, { at: [tx, yEave + 0.7, cz], mat: 'metal' });
    b.add(G.sphere(0.028, 8, 6), C.gold, { at: [tx, yEave + 0.9, cz], mat: 'metal' });
  }

  // the two high-level walkways: pale blue lattice girders
  const wx0 = cx - half + tw / 2;
  const wx1 = cx + half - tw / 2;
  const wl = wx1 - wx0;
  const wy = deck + 1.24;
  for (const sz of [-1, 1]) {
    const z = cz + sz * 0.19;
    b.add(G.box(wl, 0.15, 0.1), C.blue, { at: [cx, wy, z], to: C.blueHi, mat: 'paint' });
    b.add(G.box(wl, 0.028, 0.125), C.white, { at: [cx, wy + 0.085, z], mat: 'paint' });
    b.add(G.box(wl, 0.028, 0.125), C.white, { at: [cx, wy - 0.085, z], mat: 'paint' });
    const nseg = 9;
    for (let i = 0; i < nseg; i++) {
      const xa0 = wx0 + (wl * i) / nseg;
      const xa1 = wx0 + (wl * (i + 1)) / nseg;
      strut(b, [xa0, wy - 0.07, z + sz * 0.054], [xa1, wy + 0.07, z + sz * 0.054], 0.0075, C.white, { mat: 'paint', seg: 4 });
      strut(b, [xa0, wy + 0.07, z + sz * 0.054], [xa1, wy - 0.07, z + sz * 0.054], 0.0075, C.white, { mat: 'paint', seg: 4 });
    }
    // curved brackets where the walkway meets the tower
    for (const s of [-1, 1]) {
      const ex = s < 0 ? wx0 : wx1;
      b.add(G.tube([[ex, wy - 0.42, z], [ex - s * 0.05, wy - 0.22, z], [ex - s * 0.3, wy - 0.09, z]], 0.018, 8, 5), C.blue, { mat: 'paint' });
    }
  }

  // roadway: the two bascules between the towers, and the suspended side spans
  const road = (x0, x1) => {
    const l = x1 - x0;
    const mx = (x0 + x1) / 2;
    b.add(G.box(l, 0.07, 0.52), '#565a60', { at: [mx, deck - 0.035, cz] });
    b.add(G.box(l, 0.012, 0.03), '#e9e6da', { at: [mx, deck + 0.004, cz] });
    for (const sz of [-1, 1]) {
      b.add(G.box(l, 0.13, 0.035), C.blue, { at: [mx, deck - 0.015, cz + sz * 0.275], to: C.blueHi, mat: 'paint' });
      b.add(G.box(l, 0.02, 0.045), C.white, { at: [mx, deck + 0.055, cz + sz * 0.275], mat: 'paint' });
    }
  };
  road(cx - half + tw / 2, cx - 0.012);
  road(cx + 0.012, cx + half - tw / 2);
  // bascule girders: deeper towards the piers
  for (const s of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p0 = cx + s * (half - tw / 2);
      b.add(G.extrude([[0, 0], [s * -0.72, 0], [s * -0.72, -0.05], [0, -0.26]], 0.03), C.blue, { at: [p0, deck - 0.08, cz + sz * 0.275], to: C.blueHi, mat: 'paint' });
    }
  }
  for (const s of [-1, 1]) {
    const xT = cx + s * (half + tw / 2);
    const xA = s < 0 ? xa[0] : xa[1];
    road(Math.min(xT, xA), Math.max(xT, xA));
    // suspension chains: two curved chords tied by a lattice, in pale blue
    for (const sz of [-1, 1]) {
      const z = cz + sz * 0.285;
      const up = [];
      const lo = [];
      const n = 8;
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        const q = (1 - k) * (1 - k);
        const x = xT + (xA - xT) * k;
        up.push([x, deck + 0.4 + 0.86 * q, z]);
        lo.push([x, deck + 0.13 + 0.62 * q + 0.14 * k * k, z]);
      }
      b.add(G.tube(up, 0.024, 24, 6), C.blue, { to: C.blueHi, mat: 'paint' });
      b.add(G.tube(lo, 0.024, 24, 6), C.blue, { to: C.blueHi, mat: 'paint' });
      for (let i = 0; i < n; i++) {
        strut(b, up[i], lo[i + 1], 0.009, C.blueHi, { mat: 'paint', seg: 4 });
        strut(b, lo[i], up[i + 1], 0.009, C.blueHi, { mat: 'paint', seg: 4 });
        if (i > 0) strut(b, lo[i], [lo[i][0], deck + 0.05, z], 0.008, C.white, { mat: 'paint', seg: 4 });
      }
    }
    // abutment gatehouse on the bank
    const ax = xA + s * 0.2;
    b.add(G.box(0.46, deck - T + 0.02, 0.84, { base: true }), C.tbDk, { at: [ax, T, cz], to: C.tb });
    b.add(G.box(0.4, 0.5, 0.72, { base: true }), C.tb, { at: [ax, deck, cz], to: C.tbHi });
    b.add(G.extrude(archPts(0.28, 0.4), 0.412), '#25262a', { at: [ax, deck, cz], rot: [0, Math.PI / 2, 0] });
    b.add(G.box(0.46, 0.045, 0.78, { base: true }), C.tbHi, { at: [ax, deck + 0.5, cz] });
    b.add(frustum(0.1, 0.4, 0.26, 1.75), C.slate, { at: [ax, deck + 0.54, cz], to: C.slateHi, mat: 'flat' });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.add(G.cyl(0.05, 0.055, 0.72, 8, { base: true }), C.tb, { at: [ax + sx * 0.2, deck - 0.04, cz + sz * 0.36], to: C.tbHi });
        b.add(G.cone(0.058, 0.17, 8, { base: true }), C.slate, { at: [ax + sx * 0.2, deck + 0.68, cz + sz * 0.36], to: C.slateHi });
      }
    }
    // approach ramp down to the terrace
    b.add(G.extrude([[0, 0], [s * 1.5, 0], [0, deck - T]], 0.56), C.tbDk, { at: [ax + s * 0.23, T, cz], to: C.tb });
    b.add(G.extrude([[0, 0], [s * 1.5, 0], [0, deck - T]], 0.4), '#565a60', { at: [ax + s * 0.23, T + 0.012, cz] });
    for (const sz of [-1, 1]) {
      b.add(G.extrude([[0, 0], [s * 1.5, 0], [s * 1.5, 0.1], [0, deck - T + 0.1]], 0.05), C.tbHi, { at: [ax + s * 0.23, T, cz + sz * 0.28] });
    }
  }
}

// ---------- supporting buildings ----------

// A London terrace: textured walls, cornice, slate roof, chimney stacks with pots.
function terrace(b, skin, x0, x1, cz, d, floors, kind, rng, o = {}) {
  const y0 = T;
  const len = x1 - x0;
  const cx = (x0 + x1) / 2;
  const fh = o.fh || 0.36;
  const h = floors * fh;
  const vTop = 1 - kind / TERR.kinds;
  const vBot = vTop - 1 / TERR.kinds;
  skin.box(cx, y0, cz, len, h, d, { bay: 0.3, cols: TERR.cols, v0: vBot, v1: vBot + ((vTop - vBot) * floors) / TERR.rows, u: Math.floor(rng() * 4) / 4 });
  b.add(G.box(len + 0.06, 0.05, d + 0.06, { base: true }), '#e9e5d8', { at: [cx, y0 + h, cz] });
  b.add(G.box(len + 0.02, 0.07, d + 0.02, { base: true }), kind === 2 ? '#d5cfbf' : kind === 1 ? C.brickRed : C.brick, { at: [cx, y0 + h + 0.05, cz] });
  if (o.mansard) {
    b.add(frustum(1, 1, 0.26), C.slate, { at: [cx, y0 + h + 0.1, cz], scale: [len - 0.04, 1, d - 0.04], to: C.slateHi, mat: 'flat' });
    const g = frustum(0.86, 1, 0.26);
    b.add(g, C.slate, { at: [cx, y0 + h + 0.1, cz], scale: [len - 0.04, 1, d - 0.04], to: C.slateHi, mat: 'flat' });
    b.add(G.box(len * 0.86, 0.02, d * 0.82), C.lead, { at: [cx, y0 + h + 0.365, cz] });
    const nd = Math.max(2, Math.round(len / 0.45));
    for (let i = 0; i < nd; i++) {
      const x = x0 + (len * (i + 0.5)) / nd;
      b.add(G.box(0.12, 0.13, 0.1), '#e9e5d8', { at: [x, y0 + h + 0.2, cz + d / 2 - 0.06] });
      b.add(G.box(0.07, 0.08, 0.012), rng() < 0.45 ? C.warm : '#333c48', { at: [x, y0 + h + 0.2, cz + d / 2 - 0.008], mat: 'glow' });
    }
  } else {
    b.add(G.prism(d - 0.06, 0.26, len - 0.04), C.slate, { at: [cx, y0 + h + 0.1, cz], rot: [0, Math.PI / 2, 0], to: C.slateHi, mat: 'flat' });
  }
  // chimney stacks with terracotta pots
  const nc = Math.max(1, Math.round(len / 1.1));
  for (let i = 0; i <= nc; i++) {
    const x = x0 + 0.1 + ((len - 0.2) * i) / nc;
    b.add(G.box(0.13, 0.34, 0.34, { base: true }), kind === 1 ? '#7d4c3d' : '#8f7957', { at: [x, y0 + h + 0.12, cz], to: kind === 1 ? '#9a6351' : '#ab946e' });
    b.add(G.box(0.16, 0.03, 0.37), '#d9d4c6', { at: [x, y0 + h + 0.47, cz] });
    for (const dz of [-0.1, 0, 0.1]) b.add(G.cyl(0.022, 0.026, 0.08, 6, { base: true }), '#b9683f', { at: [x, y0 + h + 0.48, cz + dz] });
  }
  return y0 + h;
}

// St Paul's Cathedral, far left behind the terraces
function stPauls(b, cx, cz) {
  const y0 = T;
  const rng = mulberry(5);
  b.add(G.box(2.0, 0.08, 1.3, { base: true }), C.portland, { at: [cx, y0, cz] });
  b.add(G.box(1.8, 0.72, 1.1, { base: true }), C.portland, { at: [cx, y0 + 0.06, cz], to: C.portlandHi });
  for (const yy of [0.3, 0.6]) windowRow(b, cx, y0 + yy, cz + 0.55, 0, 9, 0.19, 0.07, 0.15, rng, 0.25);
  for (let i = 0; i <= 9; i++) b.add(G.box(0.035, 0.7, 0.03, { base: true }), C.portlandHi, { at: [cx - 0.86 + i * 0.191, y0 + 0.07, cz + 0.56] });
  b.add(G.box(1.86, 0.05, 1.16, { base: true }), C.portlandHi, { at: [cx, y0 + 0.78, cz] });
  b.add(G.prism(1.06, 0.16, 1.76), C.lead, { at: [cx, y0 + 0.83, cz], rot: [0, Math.PI / 2, 0], to: C.leadHi, mat: 'flat' });
  // west towers
  for (const s of [-1, 1]) {
    const tx = cx + s * 0.72;
    const tz = cz + 0.45;
    b.add(G.box(0.3, 1.0, 0.3, { base: true }), C.portland, { at: [tx, y0 + 0.06, tz], to: C.portlandHi });
    b.add(G.cyl(0.11, 0.13, 0.26, 8, { base: true }), C.portlandHi, { at: [tx, y0 + 1.06, tz] });
    b.add(G.sphere(0.115, 10, 6), C.lead, { at: [tx, y0 + 1.32, tz], scale: [1, 0.9, 1], to: C.leadHi });
    b.add(G.cone(0.03, 0.12, 6, { base: true }), C.gold, { at: [tx, y0 + 1.4, tz], mat: 'metal' });
  }
  // drum, colonnade, dome and lantern
  let y = y0 + 0.83;
  b.add(G.cyl(0.5, 0.52, 0.12, 20, { base: true }), C.portland, { at: [cx, y, cz] });
  y += 0.12;
  b.add(G.cyl(0.4, 0.4, 0.36, 20, { base: true }), '#aeb0ab', { at: [cx, y, cz], to: C.portland });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    b.add(G.cyl(0.022, 0.024, 0.34, 6, { base: true }), C.portlandHi, { at: [cx + Math.sin(a) * 0.455, y, cz + Math.cos(a) * 0.455] });
  }
  y += 0.34;
  b.add(G.cyl(0.5, 0.5, 0.05, 20, { base: true }), C.portlandHi, { at: [cx, y, cz] });
  y += 0.05;
  b.add(G.cyl(0.4, 0.42, 0.14, 20, { base: true }), C.portland, { at: [cx, y, cz], to: C.portlandHi });
  y += 0.14;
  b.add(G.dome(0.4, 20, 8), C.lead, { at: [cx, y, cz], scale: [1, 1.12, 1], to: C.leadHi });
  y += 0.43;
  b.add(G.cyl(0.07, 0.085, 0.2, 8, { base: true }), C.portlandHi, { at: [cx, y, cz] });
  b.add(G.sphere(0.075, 8, 6), C.lead, { at: [cx, y + 0.2, cz], to: C.leadHi });
  b.add(G.sphere(0.035, 8, 6), C.gold, { at: [cx, y + 0.31, cz], mat: 'metal' });
  b.add(G.box(0.014, 0.12, 0.014), C.gold, { at: [cx, y + 0.4, cz], mat: 'metal' });
  b.add(G.box(0.07, 0.014, 0.014), C.gold, { at: [cx, y + 0.41, cz], mat: 'metal' });
}

// Westminster Abbey's twin west towers and nave, behind the palace
function abbey(b, skin, cx, cz) {
  const y0 = T;
  skin.box(cx + 0.75, y0, cz, 1.7, 0.75, 0.6, { bay: 0.2, cols: GOTH.cols, v0: 1 / 3, v1: 1, u: 0.25 });
  b.add(G.box(1.74, 0.04, 0.64, { base: true }), C.stoneHi, { at: [cx + 0.75, y0 + 0.75, cz] });
  b.add(G.prism(0.58, 0.42, 1.68), C.slate, { at: [cx + 0.75, y0 + 0.79, cz], rot: [0, Math.PI / 2, 0], to: C.slateHi, mat: 'flat' });
  for (let i = 0; i < 7; i++) {
    const x = cx + 0.05 + i * 0.26;
    for (const sz of [-1, 1]) {
      b.add(G.box(0.045, 0.82, 0.07, { base: true }), C.stone, { at: [x, y0, cz + sz * 0.32], to: C.stoneHi });
      b.add(G.cone(0.035, 0.14, 4, { base: true }), C.stoneHi, { at: [x, y0 + 0.82, cz + sz * 0.32], rot: [0, Math.PI / 4, 0], mat: 'flat' });
    }
  }
  for (const sz of [-1, 1]) {
    const tz = cz + sz * 0.21;
    const tx = cx - 0.2;
    skin.box(tx, y0, tz, 0.36, 1.5, 0.36, { bay: 0.18, cols: GOTH.cols, v0: 0, v1: 1, u: 0.5 });
    b.add(G.box(0.4, 0.04, 0.4, { base: true }), C.stoneHi, { at: [tx, y0 + 1.5, tz] });
    for (const ax of [-1, 1]) {
      for (const az of [-1, 1]) {
        b.add(G.cyl(0.03, 0.034, 1.56, 6, { base: true }), C.stone, { at: [tx + ax * 0.18, y0, tz + az * 0.18], to: C.stoneHi });
        b.add(G.cone(0.036, 0.2, 6, { base: true }), C.stoneHi, { at: [tx + ax * 0.18, y0 + 1.56, tz + az * 0.18] });
      }
    }
  }
}

// The White Tower of the Tower of London, on the far bank beside the bridge
function whiteTower(b, pools, cx, cz) {
  const y0 = T;
  const rng = mulberry(11);
  const w = 1.25;
  const d = 1.05;
  const h = 0.95;
  const cream = '#cbc5b4';
  const creamHi = '#e9e5d6';
  // inner green
  b.add(G.box(3.5, 0.03, 2.9, { base: true }), C.lawn, { at: [cx + 0.1, y0, cz + 0.1] });
  b.add(G.box(w + 0.14, 0.1, d + 0.14, { base: true }), '#aaa493', { at: [cx, y0, cz] });
  b.add(G.box(w, h, d, { base: true }), cream, { at: [cx, y0 + 0.08, cz], to: creamHi });
  for (let i = 0; i <= 5; i++) {
    b.add(G.box(0.07, h, 0.035, { base: true }), creamHi, { at: [cx - w / 2 + 0.12 + (i * (w - 0.24)) / 5, y0 + 0.08, cz + d / 2 + 0.012] });
  }
  for (let i = 0; i <= 4; i++) {
    for (const s of [-1, 1]) b.add(G.box(0.035, h, 0.07, { base: true }), creamHi, { at: [cx + s * (w / 2 + 0.012), y0 + 0.08, cz - d / 2 + 0.12 + (i * (d - 0.24)) / 4] });
  }
  for (const yy of [0.42, 0.72]) {
    windowRow(b, cx, y0 + yy, cz + d / 2, 0, 5, (w - 0.24) / 5, 0.06, 0.13, rng, 0.35);
    windowRow(b, cx - w / 2, y0 + yy, cz, 3, 4, (d - 0.24) / 4, 0.06, 0.13, rng, 0.35);
  }
  // battlements
  const yt = y0 + 0.08 + h;
  b.add(G.box(w + 0.04, 0.04, d + 0.04, { base: true }), creamHi, { at: [cx, yt, cz] });
  for (let i = 0; i < 9; i++) {
    const x = cx - w / 2 + 0.07 + (i * (w - 0.14)) / 8;
    for (const s of [-1, 1]) b.add(G.box(0.08, 0.08, 0.05, { base: true }), creamHi, { at: [x, yt + 0.04, cz + s * (d / 2)] });
  }
  for (let i = 0; i < 7; i++) {
    const z = cz - d / 2 + 0.07 + (i * (d - 0.14)) / 6;
    for (const s of [-1, 1]) b.add(G.box(0.05, 0.08, 0.08, { base: true }), creamHi, { at: [cx + s * (w / 2), yt + 0.04, z] });
  }
  b.add(G.box(w - 0.08, 0.03, d - 0.08, { base: true }), '#8f9596', { at: [cx, yt, cz] });
  // four corner turrets with lead ogee caps and gilded vanes
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = cx + sx * (w / 2 - 0.02);
      const pz = cz + sz * (d / 2 - 0.02);
      const round = sx > 0 && sz < 0;
      const th = h + 0.42;
      if (round) b.add(G.cyl(0.16, 0.16, th, 12, { base: true }), cream, { at: [px, y0 + 0.08, pz], to: creamHi });
      else b.add(G.box(0.27, th, 0.27, { base: true }), cream, { at: [px, y0 + 0.08, pz], to: creamHi });
      b.add(G.cyl(0.18, 0.18, 0.035, round ? 12 : 4), creamHi, { at: [px, y0 + 0.08 + th, pz], rot: [0, Math.PI / 4, 0] });
      b.add(G.lathe([[0.15, 0], [0.16, 0.05], [0.12, 0.12], [0.05, 0.17], [0.02, 0.24], [0, 0.3]], 10), C.lead, { at: [px, y0 + 0.1 + th, pz], to: C.leadHi });
      b.add(G.cyl(0.006, 0.006, 0.14, 4, { base: true }), C.gold, { at: [px, y0 + 0.4 + th, pz], mat: 'metal' });
      b.add(G.box(0.07, 0.035, 0.008), C.gold, { at: [px + 0.03, y0 + 0.5 + th, pz], mat: 'metal' });
    }
  }
  // curtain wall with drum towers
  const wallC = '#b3ad9c';
  const run = (xa, za, xb, zb) => {
    const l = Math.hypot(xb - xa, zb - za);
    const alongX = Math.abs(xb - xa) > Math.abs(zb - za);
    b.add(G.box(alongX ? l : 0.12, 0.36, alongX ? 0.12 : l, { base: true }), '#9c9686', { at: [(xa + xb) / 2, y0, (za + zb) / 2], to: wallC });
    const n = Math.round(l / 0.16);
    for (let i = 0; i < n; i++) {
      if (i % 2) continue;
      const k = (i + 0.5) / n;
      b.add(G.box(alongX ? 0.09 : 0.13, 0.07, alongX ? 0.13 : 0.09, { base: true }), creamHi, { at: [xa + (xb - xa) * k, y0 + 0.36, za + (zb - za) * k] });
    }
  };
  const x0 = cx - 1.7;
  const x1 = cx + 1.9;
  const z0 = cz - 1.4;
  const z1 = cz + 1.5;
  run(x0, z1, x1, z1);
  run(x0, z0, x1, z0);
  run(x0, z0, x0, z1);
  run(x1, z0, x1, z1);
  for (const [px, pz] of [[x0, z1], [x1, z1], [x0, z0], [x1, z0], [(x0 + x1) / 2 - 0.5, z1], [(x0 + x1) / 2 + 0.7, z1], [x0, (z0 + z1) / 2]]) {
    b.add(G.cyl(0.2, 0.22, 0.52, 12, { base: true }), '#a59f8e', { at: [px, y0, pz], to: creamHi });
    b.add(G.cyl(0.23, 0.23, 0.04, 12), creamHi, { at: [px, y0 + 0.53, pz] });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.add(G.box(0.07, 0.06, 0.05, { base: true }), creamHi, { at: [px + Math.sin(a) * 0.2, y0 + 0.55, pz + Math.cos(a) * 0.2], rot: [0, a, 0] });
    }
    b.add(G.box(0.05, 0.12, 0.012), rng() < 0.6 ? C.warm : '#2b323c', { at: [px, y0 + 0.34, pz + 0.215], mat: 'glow' });
  }
  planeTree(b, cx - 1.1, cz + 0.95, 1.1);
  planeTree(b, cx + 1.25, cz + 0.8, 1.25);
  planeTree(b, cx + 1.3, cz - 0.7, 1.2);
  pools.push([cx - 0.3, y0 + 0.03, cz + 0.9, 1.6, 0.2]);
}

// a Thames river boat
function riverBoat() {
  const b = new Bake();
  const hull = [[-0.62, 0], [0.5, 0], [0.74, 0.12], [0.5, 0.17], [-0.62, 0.17]];
  b.add(G.extrude(hull, 0.3, { bevel: 0.03 }), '#27405f', { at: [0, -0.03, 0], mat: 'paint' });
  b.add(G.box(1.18, 0.03, 0.3), '#f3f3ee', { at: [-0.03, 0.15, 0], mat: 'paint' });
  b.add(G.rbox(0.82, 0.15, 0.25, 0.03, { base: true }), '#f3f3ee', { at: [-0.12, 0.16, 0], mat: 'paint' });
  for (const s of [-1, 1]) b.add(G.box(0.7, 0.07, 0.01), C.warm, { at: [-0.12, 0.245, s * 0.127], mat: 'glow' });
  b.add(G.rbox(0.9, 0.025, 0.28, 0.01, { base: true }), '#c5161d', { at: [-0.12, 0.31, 0], mat: 'paint' });
  b.add(G.box(0.2, 0.09, 0.2, { base: true }), '#f3f3ee', { at: [0.2, 0.33, 0], mat: 'paint' });
  b.add(G.box(0.012, 0.07, 0.17), '#39485a', { at: [0.302, 0.385, 0], mat: 'glass' });
  b.add(G.cyl(0.006, 0.006, 0.2, 4, { base: true }), '#e8e8e8', { at: [0.2, 0.42, 0], mat: 'metal' });
  return b.build();
}

// ---------- the city ----------

export default {
  env: {
    skyTop: '#76879b',
    skyBottom: '#c3ccd3',
    sun: { color: '#eef1f6', intensity: 1.55, dir: [-0.5, 1, 0.55] },
    hemi: { sky: '#dbe5f1', ground: '#8f918d', intensity: 1.65 },
    fog: { color: '#b9c3cb', amount: 0.62 },
    exposure: 1.02,
    night: 0.3,
    wet: 0.85,
    rain: 0.5,
    ground: '#8d918f',
  },

  backdrop(c, o) {
    const { sx, sy, unit, w, h } = o;
    const rng = mulberry(2026);
    const puff = (x, y, rx, ry, rgb, a) => {
      c.save();
      c.translate(sx(x), sy(y));
      c.scale(1, ry / rx);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, rx * unit);
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, rx * unit, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };
    // a weak sun behind the overcast
    puff(-1, 9.2, 9, 6.5, '255,250,236', 0.5);
    puff(-1, 9.2, 3.2, 2.6, '255,252,244', 0.55);
    // layered cloud: dark heavy masses high up, paler billows lower down
    const layers = [
      { y: 19, n: 26, rx: [5, 9], ry: [2.2, 3.6], col: '88,100,116', a: 0.55 },
      { y: 15.5, n: 30, rx: [4, 8], ry: [1.8, 3], col: '104,116,131', a: 0.5 },
      { y: 12.5, n: 34, rx: [3.5, 7], ry: [1.4, 2.4], col: '128,139,152', a: 0.5 },
      { y: 9.8, n: 36, rx: [3, 6], ry: [1.1, 2], col: '150,160,171', a: 0.5 },
      { y: 7.2, n: 40, rx: [2.6, 5.5], ry: [0.9, 1.6], col: '172,181,190', a: 0.5 },
      { y: 5.0, n: 44, rx: [2.4, 5], ry: [0.7, 1.2], col: '196,203,209', a: 0.5 },
      { y: 3.3, n: 44, rx: [2.2, 4.5], ry: [0.5, 0.9], col: '214,219,222', a: 0.45 },
    ];
    for (const L of layers) {
      for (let i = 0; i < L.n; i++) {
        const x = -40 + rng() * 96;
        const y = L.y + (rng() - 0.5) * 2.2;
        const rx = L.rx[0] + rng() * (L.rx[1] - L.rx[0]);
        const ry = L.ry[0] + rng() * (L.ry[1] - L.ry[0]);
        puff(x, y, rx, ry, L.col, L.a);
        // soft lit crest, towards the sun
        puff(x - rx * 0.25, y + ry * 0.45, rx * 0.6, ry * 0.45, '236,240,243', 0.2);
        // darker belly
        puff(x + rx * 0.15, y - ry * 0.5, rx * 0.7, ry * 0.4, '70,82,98', 0.16);
      }
    }
    // a few bright rents in the cloud
    for (let i = 0; i < 9; i++) puff(-30 + rng() * 76, 6 + rng() * 9, 2 + rng() * 3, 0.5 + rng() * 0.6, '244,246,247', 0.26);

    // distant City skyline, two hazy layers
    const tower = (x, wd, ht, col) => {
      c.fillStyle = col;
      c.fillRect(sx(x - wd / 2), sy(ht), wd * unit, ht * unit + 2);
    };
    const far = '#a7b3be';
    const mid = '#8f9dab';
    for (let x = -42; x < 56; ) {
      const wd = 0.35 + rng() * 0.9;
      tower(x + wd / 2, wd, 0.45 + rng() * 0.75, far);
      x += wd + rng() * 0.15;
    }
    // the City cluster, behind the river
    const poly = (pts, col) => {
      c.fillStyle = col;
      c.beginPath();
      pts.forEach(([px, py], i) => (i ? c.lineTo(sx(px), sy(py)) : c.moveTo(sx(px), sy(py))));
      c.closePath();
      c.fill();
    };
    const city = (x0) => {
      // 22 Bishopsgate and neighbours
      tower(x0 + 0.5, 0.62, 1.72, far);
      tower(x0 + 1.25, 0.4, 1.35, far);
      // the Cheesegrater
      poly([[x0 - 0.3, 0], [x0 - 0.3, 1.5], [x0 - 0.18, 1.5], [x0 + 0.22, 0]], mid);
      // the Gherkin
      c.fillStyle = mid;
      c.beginPath();
      c.moveTo(sx(x0 + 1.72), sy(0));
      c.bezierCurveTo(sx(x0 + 1.56), sy(0.9), sx(x0 + 1.78), sy(1.32), sx(x0 + 1.95), sy(1.38));
      c.bezierCurveTo(sx(x0 + 2.12), sy(1.32), sx(x0 + 2.34), sy(0.9), sx(x0 + 2.18), sy(0));
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(210,220,228,0.35)';
      c.lineWidth = 1;
      for (let i = -3; i <= 3; i++) {
        c.beginPath();
        c.moveTo(sx(x0 + 1.95 + i * 0.07), sy(0));
        c.quadraticCurveTo(sx(x0 + 1.95 + i * 0.09), sy(0.9), sx(x0 + 1.95), sy(1.38));
        c.stroke();
      }
      // the Walkie-Talkie
      poly([[x0 + 2.75, 0], [x0 + 2.66, 1.02], [x0 + 2.74, 1.12], [x0 + 3.26, 1.12], [x0 + 3.34, 1.02], [x0 + 3.22, 0]], mid);
      // the Shard
      poly([[x0 + 4.05, 0], [x0 + 4.3, 2.02], [x0 + 4.34, 1.9], [x0 + 4.38, 2.06], [x0 + 4.68, 0]], mid);
      poly([[x0 + 4.36, 0], [x0 + 4.36, 2.0], [x0 + 4.68, 0]], 'rgba(190,202,212,0.35)');
    };
    city(9.2);
    for (let x = -42; x < 56; ) {
      const wd = 0.3 + rng() * 0.7;
      if (x < 8 || x > 15) tower(x + wd / 2, wd, 0.3 + rng() * 0.5, mid);
      else tower(x + wd / 2, wd, 0.2 + rng() * 0.3, mid);
      x += wd + rng() * 0.5;
    }
    // lit windows twinkle through the haze
    for (let i = 0; i < 520; i++) {
      c.fillStyle = `rgba(255,222,160,${0.25 + rng() * 0.4})`;
      c.fillRect(sx(-40 + rng() * 94), sy(0.1 + rng() * 0.75), 2, 2);
    }
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(255,226,170,${0.25 + rng() * 0.35})`;
      c.fillRect(sx(9 + rng() * 5), sy(0.2 + rng() * 1.1), 2, 2);
    }
    // haze rising from the river
    const hz = c.createLinearGradient(0, sy(0), 0, sy(3.2));
    hz.addColorStop(0, 'rgba(196,205,212,0.78)');
    hz.addColorStop(0.35, 'rgba(196,205,212,0.38)');
    hz.addColorStop(1, 'rgba(196,205,212,0)');
    c.fillStyle = hz;
    c.fillRect(0, sy(3.2), w, h - sy(3.2));
  },

  build(ctx) {
    const { game } = ctx;
    const b = new Bake();
    const gothic = new Skin();
    const terr = new Skin();
    const clocks = [];
    const pools = [];
    const object = new THREE.Group();
    const rng = mulberry(303);

    // ----- embankment terrace and the river -----
    const tw = T - PAVE_H;
    b.add(G.box(RX0 + 40, tw, ZF - ZB + 1, { base: true }), C.granite, { at: [(RX0 - 40) / 2, PAVE_H, (ZF + ZB - 1) / 2], to: C.graniteHi });
    b.add(G.box(53 - RX1, tw, ZF - ZB + 1, { base: true }), C.granite, { at: [(RX1 + 53) / 2, PAVE_H, (ZF + ZB - 1) / 2], to: C.graniteHi });
    const paving = new Skin();
    paving.floor(-40, RX0, ZB - 1, ZF, T + 0.003);
    paving.floor(RX1, 53, ZB - 1, ZF, T + 0.003);
    const paveMesh = paving.mesh(new THREE.MeshStandardMaterial({ map: flagTex(), roughness: 0.42, metalness: 0.12 }));
    paveMesh.castShadow = false;
    object.add(paveMesh);

    const water = new Skin();
    water.floor(RX0, RX1, ZB - 1, ZF - 0.1, WATER, 0.5);
    const waterTexture = waterTex();
    const waterMesh = water.mesh(new THREE.MeshStandardMaterial({ map: waterTexture, roughness: 0.16, metalness: 0.55 }));
    waterMesh.castShadow = false;
    object.add(waterMesh);

    // parapet runs with piers and globe lamps; the front run opens at the photo spots
    const spotCols = game.spots.map((s) => s.col);
    const parapetX = (x0, x1, z) => {
      if (x1 - x0 < 0.2) return;
      b.add(G.box(x1 - x0, 0.13, 0.09, { base: true }), C.graniteHi, { at: [(x0 + x1) / 2, T, z] });
      b.add(G.box(x1 - x0 + 0.02, 0.035, 0.13, { base: true }), C.cope, { at: [(x0 + x1) / 2, T + 0.13, z] });
    };
    const pier = (x, z, lamp) => {
      b.add(G.box(0.17, T - PAVE_H + 0.2, 0.17, { base: true }), C.granite, { at: [x, PAVE_H, z], to: C.graniteHi });
      b.add(G.box(0.21, 0.04, 0.21, { base: true }), C.cope, { at: [x, T + 0.2, z] });
      if (lamp) globeLamp(b, pools, x, T + 0.24, z);
    };
    const zp = ZF - 0.06;
    const breaks = [];
    for (const col of spotCols) if (col + 0.5 < RX0 - 0.6 || col + 0.5 > RX1 + 0.6) breaks.push(col + 0.5);
    const frontRun = (x0, x1) => {
      const cuts = breaks.filter((x) => x > x0 && x < x1).sort((p, q) => p - q);
      let s = x0;
      let lampNext = true;
      for (const cx of [...cuts, null]) {
        const e = cx === null ? x1 : cx - 0.48;
        parapetX(s, e, zp);
        for (let x = s; x <= e + 0.01; x += Math.max(0.6, (e - s) / Math.max(1, Math.round((e - s) / 1.5)))) {
          pier(x, zp, lampNext);
          lampNext = !lampNext;
          if (e - s < 0.6) break;
        }
        if (cx !== null) {
          // steps up from the photo spot
          for (let i = 0; i < 3; i++) {
            b.add(G.box(0.9, (tw * (3 - i)) / 3, 0.11, { base: true }), i % 2 ? C.cope : C.graniteHi, { at: [cx, PAVE_H, ZF + 0.055 + i * 0.11] });
          }
          s = cx + 0.48;
        }
      }
    };
    frontRun(-12, RX0);
    frontRun(RX1, 26);
    // river walls
    const riverWallTop = T + 0.13;
    b.add(G.box(RX1 - RX0, riverWallTop - PAVE_H, 0.16, { base: true }), C.granite, { at: [(RX0 + RX1) / 2, PAVE_H, ZF - 0.08], to: C.graniteHi });
    b.add(G.box(RX1 - RX0 + 0.1, 0.035, 0.2, { base: true }), C.cope, { at: [(RX0 + RX1) / 2, riverWallTop, ZF - 0.08] });
    for (let x = RX0 + 0.65; x < RX1; x += 1.3) pier(x, ZF - 0.08, Math.round((x - RX0) / 1.3) % 2 === 0);
    for (const [x, s] of [[RX0, -1], [RX1, 1]]) {
      const xw = x + s * 0.05;
      b.add(G.box(0.09, 0.13, ZF - ZB, { base: true }), C.graniteHi, { at: [xw, T, (ZF + ZB) / 2] });
      b.add(G.box(0.13, 0.035, ZF - ZB, { base: true }), C.cope, { at: [xw, T + 0.13, (ZF + ZB) / 2] });
      // tide-stained foot of the wall
      b.add(G.box(0.03, 0.12, ZF - ZB, { base: true }), '#5d665f', { at: [x - s * 0.012, WATER - 0.02, (ZF + ZB) / 2] });
      for (let z = -1.5; z > -7; z -= 1.35) {
        if (Math.abs(z + 2.5) < 0.7) continue;
        pier(xw, z, true);
      }
    }
    b.add(G.box(RX1 - RX0, 0.12, 0.03, { base: true }), '#5d665f', { at: [(RX0 + RX1) / 2, WATER - 0.02, ZF - 0.17] });

    // ----- Westminster -----
    const flagBase = victoriaTower(b, gothic, 0.6, -2.55);
    palace(b, gothic, 1.2, 3.62, -2.6);
    // link to the clock tower
    gothic.box(3.78, T + 0.08, -2.6, 0.36, 1.0, 0.7, { bay: 0.18, cols: GOTH.cols, v0: 1 / 3, v1: 1 });
    b.add(G.box(0.4, 0.05, 0.74, { base: true }), C.stoneHi, { at: [3.78, T + 1.08, -2.6] });
    b.add(G.prism(0.66, 0.22, 0.36), C.slate, { at: [3.78, T + 1.13, -2.6], rot: [0, Math.PI / 2, 0], to: C.slateHi, mat: 'flat' });
    elizabethTower(b, gothic, clocks, 4.2, -2.1);
    abbey(b, gothic, 1.0, -5.1);

    // lawns in front of the palace (Parliament's green), mown in stripes
    for (let i = 0; i < 10; i++) {
      b.add(G.box(0.31, 0.025, 0.72, { base: true }), i % 2 ? C.lawn : C.lawn2, { at: [0.36 + i * 0.31, T, -1.42] });
    }
    b.add(G.box(3.2, 0.05, 0.05, { base: true }), C.hedge, { at: [1.75, T, -1.03] });
    b.add(G.box(3.2, 0.05, 0.05, { base: true }), C.hedge, { at: [1.75, T, -1.81] });
    // a bronze statesman on a granite plinth
    b.add(G.box(0.26, 0.26, 0.22, { base: true }), C.graniteHi, { at: [1.9, T, -1.42] });
    b.add(G.box(0.3, 0.03, 0.26, { base: true }), C.cope, { at: [1.9, T + 0.26, -1.42] });
    b.add(G.cyl(0.035, 0.06, 0.26, 8, { base: true }), '#3d4a44', { at: [1.9, T + 0.29, -1.42], mat: 'metal' });
    b.add(G.sphere(0.04, 8, 6), '#3d4a44', { at: [1.9, T + 0.58, -1.42], mat: 'metal' });

    // ----- the London Eye -----
    const wheel = londonEye(b, pools, 6.45, -4.35);
    object.add(wheel);
    // riverside promenade trees
    for (const [x, z, s] of [[5.15, -1.55, 1.25], [7.55, -1.4, 1.35], [7.75, -3.3, 1.2], [5.0, -3.4, 1.1], [7.8, -5.6, 1.3], [5.1, -5.9, 1.2]]) planeTree(b, x, z, s);
    // phone boxes and pillar box by the steps
    phoneBox(b, 5.75, T, -1.05, 0);
    phoneBox(b, 6.15, T, -1.05, 0);
    pillarBox(b, 6.62, T, -1.0);
    PROPS.bench(b, 7.2, -1.1, { y: T, color: '#5a4632' });
    lampPost(b, pools, 4.9, T, -1.0, 1.15);
    lampPost(b, pools, 7.85, T, -1.0, 1.15);

    // ----- Tower Bridge -----
    towerBridge(b, 11, -2.55);

    // ----- the Tower of London and the east bank -----
    whiteTower(b, pools, 16.6, -3.2);
    terrace(b, terr, 19.2, 22.4, -2.2, 0.95, 4, 0, rng);
    terrace(b, terr, 14.3, 17.4, -6.4, 0.9, 4, 1, rng, { mansard: true });
    terrace(b, terr, 17.8, 22.5, -6.5, 0.9, 4, 0, rng);
    terrace(b, terr, 19.4, 22.6, -4.3, 0.9, 3, 2, rng, { mansard: true });
    phoneBox(b, 14.55, T, -1.05, 0);
    lampPost(b, pools, 15.2, T, -1.0, 1.15);
    lampPost(b, pools, 18.6, T, -1.0, 1.15);
    planeTree(b, 18.75, -1.7, 1.4);
    planeTree(b, 18.85, -5.3, 1.3);

    // ----- the west side: terraces, St Paul's, back streets -----
    terrace(b, terr, -4.9, -0.75, -2.25, 0.95, 4, 0, rng);
    terrace(b, terr, -9.6, -5.5, -2.35, 0.95, 4, 2, rng, { mansard: true });
    stPauls(b, -3.4, -4.9);
    terrace(b, terr, -9.8, -5.6, -5.2, 0.9, 4, 1, rng);
    terrace(b, terr, -9.5, -4.2, -6.75, 0.8, 4, 2, rng, { mansard: true });
    terrace(b, terr, -1.6, 1.6, -6.75, 0.8, 4, 1, rng, { mansard: true });
    terrace(b, terr, 2.0, 4.4, -6.7, 0.8, 3, 0, rng);
    // County Hall behind the wheel
    terrace(b, terr, 4.75, 8.2, -6.75, 0.8, 4, 2, rng, { mansard: true, fh: 0.34 });
    b.add(G.cyl(0.1, 0.12, 0.3, 8, { base: true }), C.portlandHi, { at: [6.47, T + 1.7, -6.75] });
    b.add(G.cone(0.12, 0.4, 8, { base: true }), C.lead, { at: [6.47, T + 2.0, -6.75], to: C.leadHi });
    for (const [x, z, s] of [[-0.35, -1.5, 1.35], [-5.2, -1.25, 1.2], [-0.4, -3.9, 1.3], [-1.6, -3.9, 1.15], [-5.3, -3.8, 1.3], [-6.7, -3.75, 1.2], [3.2, -4.3, 1.25], [4.3, -4.7, 1.1], [-1.2, -5.6, 1.2], [3.4, -5.7, 1.15], [-8.4, -3.8, 1.3]]) planeTree(b, x, z, s);
    lampPost(b, pools, -0.95, T, -1.0, 1.15);
    lampPost(b, pools, -3.9, T, -1.0, 1.15);
    lampPost(b, pools, -6.9, T, -1.0, 1.15);
    phoneBox(b, -2.3, T, -1.05, 0);
    pillarBox(b, -2.75, T, -1.0);

    // ----- street dressing on the pavements and medians, outside the play area -----
    const rowsArr = game.rows;
    let nth = 0;
    for (let r = 1; r < rowsArr.length; r++) {
      const row = rowsArr[r];
      if (!row || (row.kind !== 'safe' && row.kind !== 'start')) continue;
      if (row.kind === 'safe' && row.style === 'grass') continue;
      const y = PAVE_H;
      const start = row.kind === 'start';
      const z = r + 0.5;
      for (const s of [-1, 1]) {
        const edge = s < 0 ? -1 : 14;
        const X = (dist) => edge + s * dist;
        belisha(b, X(0.32), y, start ? r + 0.3 : z);
        for (const dd of [0.85, 1.4, 4.3, 4.85, 7.6, 8.15]) PROPS.bollard(b, X(dd), start ? r + 0.22 : z + 0.3, { y, color: C.iron });
        lampPost(b, pools, X(2.1), y, start ? r + 0.5 : z, 1.2);
        lampPost(b, pools, X(6.2), y, start ? r + 0.5 : z, 1.2);
        const pick = (nth + (s > 0 ? 1 : 0)) % 3;
        if (pick === 0) {
          phoneBox(b, X(3.0), y, z + (start ? 0.15 : 0), 0);
          if (start) phoneBox(b, X(3.42), y, z + 0.15, 0);
        } else if (pick === 1) {
          pillarBox(b, X(2.9), y, z);
          PROPS.bench(b, X(3.55), z - 0.05, { y, color: '#5a4632' });
        } else {
          roundel(b, X(3.0), y, z);
          PROPS.bench(b, X(3.7), z - 0.05, { y, color: '#5a4632' });
        }
      }
      nth++;
    }

    // ----- assemble -----
    object.add(b.build());
    const gt = gothicTex();
    object.add(gothic.mesh(new THREE.MeshStandardMaterial({ map: gt.map, emissiveMap: gt.emissiveMap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.2, roughness: 0.86 })));
    const tt = terraceTex();
    object.add(terr.mesh(new THREE.MeshStandardMaterial({ map: tt.map, emissiveMap: tt.emissiveMap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.25, roughness: 0.88 })));

    // illuminated clock faces
    const clockSkin = new Skin();
    for (const [x, y, z, a] of clocks) {
      const g = new THREE.PlaneGeometry(0.7, 0.7);
      g.rotateY(a);
      g.translate(x, y, z);
      clockSkin.list.push(g);
    }
    const ct = clockTex();
    const clockMesh = clockSkin.mesh(new THREE.MeshStandardMaterial({ map: ct, emissiveMap: ct, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.62, roughness: 0.5 }), false);
    object.add(clockMesh);

    // warm pools of lamplight on the wet ground, and soft halos round the lanterns
    const glow = new Skin();
    for (const [x, y, z, size, lh] of pools) {
      glow.sprite(x, y + 0.012, z, size);
      glow.sprite(x, y + lh, z + 0.02, size * 0.42, 0.75);
    }
    const glowMesh = glow.mesh(
      new THREE.MeshBasicMaterial({ map: glowTex(), color: '#ffb45e', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }),
      false,
    );
    glowMesh.renderOrder = 2;
    object.add(glowMesh);

    // Union Jack over the Victoria Tower
    const jack = flag(unionJack, { h: 1.05, w: 0.66 });
    jack.position.set(0.6, flagBase, -2.55);
    object.add(jack);

    // river boat
    const boat = riverBoat();
    boat.rotation.y = Math.PI / 2;
    boat.position.set(12.0, WATER, -4.9);
    object.add(boat);

    return {
      object,
      update(t) {
        wheel.rotation.z = -t * 0.06;
        jack.userData.update(t);
        waterTexture.offset.set(Math.sin(t * 0.13) * 0.04, t * 0.018);
        boat.position.z = -4.9 + Math.sin(t * 0.16) * 0.9;
        boat.position.y = WATER + Math.sin(t * 1.3) * 0.008;
        boat.rotation.z = Math.sin(t * 0.9) * 0.02;
      },
    };
  },
};
