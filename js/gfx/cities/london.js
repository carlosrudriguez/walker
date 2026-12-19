// London: a moody, drizzly afternoon. Behind the far pavement stand Westminster
// Abbey, the Palace of Westminster with Elizabeth Tower, the London Eye and
// St Paul's, with Trafalgar Square and the West End to the left and the Tower
// of London and the City to the right. The Thames itself runs through the
// playing field and is crossed on Westminster Bridge, the Millennium Bridge
// and Tower Bridge; Abbey Road's zebra crossing lies across the road below.

import { language, t } from '../../i18n.js';
import { THREE, Bake, G, PROPS, canvasTex, flag, mulberry, col } from '../kit.js';
import { PAVE_H, WATER_H } from '../ground.js';
import { CENTER } from '../../world.js';
import { mergeGeometries } from '../../../vendor/BufferGeometryUtils.js';

// ---------- layout ----------

const T = 0.3; // top of the terrace the landmarks stand on
const ZF = -0.55; // front edge of the terrace
const ZB = -7.5; // sky wall

const C = {
  // Parliament's Anston limestone: a soft, pale honey-buff with grey in it, never yellow
  stone: '#c1ab86', stoneHi: '#ddcdad', stoneLo: '#a18e6e', stoneDk: '#685a45',
  parl: '#f0ddb9', // tint that turns the pale Gothic texture into that limestone
  iron: '#1b1f24', ironHi: '#3b424c', // Elizabeth Tower's cast-iron roofs, picked out in gold leaf
  ab: '#bbb6a8', abHi: '#d9d4c7', abLo: '#9f9a8e', abTint: '#ece8de',
  slate: '#434e5b', slateHi: '#6a7683',
  gold: '#e6bb4c',
  granite: '#7c8083', graniteHi: '#aeb0ad', cope: '#cdccc4',
  tb: '#bab7ae', tbHi: '#dedbd3', tbDk: '#8c8981', // Tower Bridge's granite and Portland stone
  blue: '#6fabd0', blueHi: '#a9d6ee', white: '#eef1f3',
  red: '#c5161d', redDk: '#8e0f14',
  portland: '#cfccc2', portlandHi: '#ecebe4', portlandLo: '#b3b0a6', lead: '#7f8b94', leadHi: '#b3bdc4',
  brick: '#9a8361', brickRed: '#8b5644',
  lawn: '#5c8a50', lawn2: '#699a5a', hedge: '#3f6b3c',
  leaf: '#4f7a48', leaf2: '#8fae68', bark: '#8d8778',
  warm: '#ffd98e', lamp: '#ffe9b8', dark: '#22252b',
  road: '#3b3e44', bronze: '#3d4a44',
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

// round-headed arch outline, feet on y = 0
function roundArchPts(w, h, n = 8) {
  const r = w / 2;
  const pts = [[-r, 0], [r, 0]];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    pts.push([r * Math.cos(a), h - r + r * Math.sin(a)]);
  }
  return pts;
}

// Textured geometry collector: everything that shares one texture becomes one
// mesh. `tint` colours what is added next (the material multiplies it into the
// texture); `frame` places what is added next turned about the y axis.
const WHITE = new THREE.Color(1, 1, 1);

class Skin {
  constructor() {
    this.list = [];
    this.tint = null;
    this.m = null;
  }

  frame(x, y, z, rot) {
    this.m = new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, z);
  }

  unframe() {
    this.m = null;
  }

  push(g) {
    if (this.m) g.applyMatrix4(this.m);
    const n = g.attributes.position.count;
    const c = new Float32Array(n * 3);
    const t = this.tint ? col(this.tint) : WHITE;
    for (let i = 0; i < n; i++) {
      c[i * 3] = t.r;
      c[i * 3 + 1] = t.g;
      c[i * 3 + 2] = t.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.list.push(g);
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
    this.push(g);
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
    this.push(g);
  }

  // square sprite lying on the ground (tilt 0) or leaning towards the camera
  sprite(x, y, z, size, tilt = 0) {
    const g = new THREE.PlaneGeometry(size, size);
    g.rotateX(-Math.PI / 2 + tilt);
    g.translate(x, y, z);
    this.push(g);
  }

  // a piece of an atlas laid on the ground, its top edge away from the camera
  decal(x, y, z, w, h, u0, u1, v0, v1, tilt = 0) {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    g.rotateX(-Math.PI / 2 + tilt);
    g.translate(x, y, z);
    this.push(g);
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

// Pale Perpendicular Gothic stonework: in every bay a traceried window of two
// lights under a quatrefoil, a blind arcade above it and cusped panels below,
// between buttress strips. The Abbey uses it as it is; a tint turns it into
// the honey limestone of Parliament.
function gothicTex() {
  const cw = 96;
  const ch = 192;
  const W = cw * GOTH.cols;
  const H = ch * GOTH.rows;
  const rng = mulberry(771);
  const lit = [];
  for (let i = 0; i < GOTH.cols * GOTH.rows; i++) lit.push(rng() < 0.36);
  const arch = (c, x, hw, top, spring, bottom) => {
    c.beginPath();
    c.moveTo(x - hw, bottom);
    c.lineTo(x - hw, spring);
    c.quadraticCurveTo(x - hw, top + (spring - top) * 0.3, x, top);
    c.quadraticCurveTo(x + hw, top + (spring - top) * 0.3, x + hw, spring);
    c.lineTo(x + hw, bottom);
    c.closePath();
  };
  const paint = (c, emissive) => {
    c.fillStyle = emissive ? '#000' : '#dcd6c8';
    c.fillRect(0, 0, W, H);
    const stone = '#f4f0e6';
    const shade = 'rgba(66,57,44,';
    for (let r = 0; r < GOTH.rows; r++) {
      for (let k = 0; k < GOTH.cols; k++) {
        const x = k * cw;
        const y = r * ch;
        const on = lit[r * GOTH.cols + k];
        const xc = x + 54;
        if (emissive) {
          if (on) {
            c.fillStyle = '#ffc56a';
            arch(c, xc, 25, y + 24, y + 62, y + 136);
            c.fill();
          }
          continue;
        }
        const v = rng();
        c.fillStyle = v > 0.5 ? `rgba(255,252,244,${(v - 0.5) * 0.24})` : `${shade}${(0.5 - v) * 0.16})`;
        c.fillRect(x, y, cw, ch);
        // blind arcade over the window
        c.strokeStyle = `${shade}0.4)`;
        c.lineWidth = 1.6;
        for (let i = 0; i < 5; i++) {
          arch(c, x + 20 + i * 17, 6, y + 3, y + 9, y + 17);
          c.stroke();
        }
        // the window
        arch(c, xc, 30, y + 19, y + 60, y + 139);
        c.fillStyle = `${shade}0.3)`;
        c.fill();
        arch(c, xc, 25, y + 24, y + 62, y + 136);
        const g = c.createLinearGradient(0, y + 24, 0, y + 136);
        if (on) {
          g.addColorStop(0, '#fff0b8');
          g.addColorStop(1, '#f5ae4c');
        } else {
          g.addColorStop(0, '#5b697c');
          g.addColorStop(1, '#2a323f');
        }
        c.fillStyle = g;
        c.fill();
        c.strokeStyle = stone;
        c.lineWidth = 3;
        c.stroke();
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(xc, y + 52);
        c.lineTo(xc, y + 136);
        c.stroke();
        for (const s of [-1, 1]) {
          const xl = xc + s * 12.5;
          c.beginPath();
          c.moveTo(xl - 12, y + 74);
          c.quadraticCurveTo(xl - 12, y + 58, xl, y + 52);
          c.quadraticCurveTo(xl + 12, y + 58, xl + 12, y + 74);
          c.stroke();
          c.beginPath();
          c.moveTo(xl - 12, y + 112);
          c.quadraticCurveTo(xl - 11, y + 102, xl, y + 100);
          c.quadraticCurveTo(xl + 11, y + 102, xl + 12, y + 112);
          c.stroke();
        }
        c.beginPath();
        c.arc(xc, y + 41, 8, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = stone;
        for (let i = 0; i < 4; i++) c.fillRect(xc + Math.cos(i * 1.571) * 6 - 1.5, y + 41 + Math.sin(i * 1.571) * 6 - 1.5, 3, 3);
        c.fillRect(xc - 25, y + 97, 50, 3);
        // cusped panels under the sill
        c.strokeStyle = `${shade}0.42)`;
        c.lineWidth = 1.6;
        for (let i = 0; i < 4; i++) {
          const px = x + 16 + i * 19.5;
          c.strokeRect(px, y + 146, 16, 30);
          c.beginPath();
          c.arc(px + 8, y + 157, 5.5, Math.PI, 0);
          c.stroke();
          c.fillStyle = `${shade}0.2)`;
          c.fillRect(px + 3, y + 158, 10, 15);
        }
        // the buttress strip between bays, with its set-offs
        c.fillStyle = stone;
        c.fillRect(x, y, 10, ch);
        c.fillStyle = `${shade}0.45)`;
        c.fillRect(x + 10, y, 3, ch);
        c.fillStyle = `${shade}0.2)`;
        c.fillRect(x - 2, y, 2, ch);
        c.fillStyle = `${shade}0.3)`;
        c.fillRect(x, y + 64, 10, 3);
        c.fillRect(x, y + 140, 10, 3);
      }
      if (!emissive) {
        // string course with carved bosses
        const y = r * ch + ch - 12;
        c.fillStyle = '#f7f3ea';
        c.fillRect(0, y, W, 8);
        c.fillStyle = 'rgba(66,57,44,0.5)';
        c.fillRect(0, y + 8, W, 4);
        c.fillStyle = 'rgba(66,57,44,0.35)';
        for (let i = 0; i < W; i += 12) c.fillRect(i + 4, y + 2, 4, 4);
      }
    }
  };
  const o = { repeat: [1, 1] };
  return { map: canvasTex(W, H, (c) => paint(c, false), o), emissiveMap: canvasTex(W, H, (c) => paint(c, true), o) };
}

// Three London terrace facades stacked in one texture (each tiles horizontally):
// 0 yellow stock brick, 1 red brick, 2 cream stucco.
const TERR = { cols: 4, rows: 4, kinds: 3 };
const TERR_H = 64 * 4 * 3 + 64 * 2; // three kinds of facade, then two strips of shopfronts

function terraceTex() {
  const cs = 64;
  const W = cs * TERR.cols;
  const HK = cs * TERR.rows;
  const H = TERR_H;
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
    shopStrips(c, emissive, HK * TERR.kinds, cs);
  };
  const o = { repeat: [1, 1] };
  return { map: canvasTex(W, H, (c) => paint(c, false), o), emissiveMap: canvasTex(W, H, (c) => paint(c, true), o) };
}

// Shopfronts for the ground floors: two strips of four bays each. The second
// strip starts with the two bays of a pub.
const SHOPS = [
  ['#1f4a3a', 'books'], ['#7a1f24', 'fish'], ['#1d2f55', 'tea'], ['#2b2b2e', 'tailor'],
  ['#14301f', 'crown'], ['#14301f', 'ales'], ['#5b2a5e', 'florist'], ['#8a6a1f', 'bakery'],
];

function shopStrips(c, emissive, y0, cs) {
  for (let i = 0; i < 8; i++) {
    const x = (i % 4) * cs;
    const y = y0 + Math.floor(i / 4) * cs;
    const [paint, name] = SHOPS[i];
    const pub = i === 4 || i === 5;
    if (emissive) {
      c.fillStyle = '#000';
      c.fillRect(x, y, cs, cs);
      c.fillStyle = pub ? '#ffb24a' : '#ffd68c';
      c.fillRect(x + 7, y + 22, pub ? 50 : 36, 30);
      if (!pub) c.fillRect(x + 47, y + 24, 10, 22);
      continue;
    }
    c.fillStyle = pub ? '#1b3a29' : '#d9d3c5';
    c.fillRect(x, y, cs, cs);
    c.fillStyle = '#efeadc';
    c.fillRect(x, y, cs, 4);
    c.fillStyle = paint;
    c.fillRect(x + 2, y + 4, cs - 4, 14);
    c.fillStyle = pub ? '#e8c35a' : '#f4efe2';
    c.font = 'bold 9px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(t(name), x + cs / 2, y + 11.5, cs - 8);
    c.fillStyle = paint;
    c.fillRect(x + 4, y + 19, cs - 8, 45);
    const g = c.createLinearGradient(0, y + 22, 0, y + 52);
    g.addColorStop(0, pub ? '#ffd28a' : '#fff0c0');
    g.addColorStop(1, pub ? '#e89a3c' : '#f3bd62');
    c.fillStyle = g;
    c.fillRect(x + 7, y + 22, pub ? 50 : 36, 30);
    c.fillStyle = paint;
    if (pub) {
      for (const k of [1, 2, 3]) c.fillRect(x + 7 + k * 12.5 - 1, y + 22, 2, 30);
      c.fillRect(x + 7, y + 31, 50, 1.5);
    } else {
      c.fillRect(x + 24, y + 22, 2, 30);
      c.fillStyle = 'rgba(90,50,20,0.45)';
      for (let k = 0; k < 5; k++) c.fillRect(x + 9 + k * 6.6, y + 44 - (k % 3) * 3, 4, 8 + (k % 3) * 3);
      c.fillStyle = g;
      c.fillRect(x + 47, y + 24, 10, 22);
      c.fillStyle = paint;
      c.fillRect(x + 47, y + 46, 10, 18);
    }
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(x, y + 61, cs, 3);
  }
}

// The Great Clock: a white opal-glass dial with black numerals and hands, in a
// gilded frame on dark iron with gilded tracery in the spandrels.
function clockTex() {
  return canvasTex(256, 256, (c, w) => {
    const m = w / 2;
    c.fillStyle = '#1e2126';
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
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.75, '#f9f8f3');
    g.addColorStop(1, '#e9e6dc');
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
    // minute marks round the rim, black Roman numerals inside them
    c.strokeStyle = '#16181c';
    c.lineCap = 'butt';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      c.lineWidth = i % 5 === 0 ? 4 : 1.6;
      c.beginPath();
      c.moveTo(m + Math.cos(a) * 91, m + Math.sin(a) * 91);
      c.lineTo(m + Math.cos(a) * 97, m + Math.sin(a) * 97);
      c.stroke();
    }
    c.fillStyle = '#16181c';
    c.font = 'bold 17px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.save();
      c.translate(m + Math.sin(a) * 81, m - Math.cos(a) * 81);
      c.rotate(a);
      c.fillText(ROMAN[i], 0, 0, 30);
      c.restore();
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
  b.add(G.box(0.34, 0.04, 0.34, { base: true }), C.redDk, { at: [x, y, z], rot: [0, rot, 0], mat: 'paint' });
  b.add(G.box(0.3, 0.84, 0.3, { base: true }), C.red, { at: [x, y + 0.03, z], rot: [0, rot, 0], mat: 'paint' });
  // glazed sides with a warm lit interior and red glazing bars (the back is never seen)
  for (let i = 0; i < 4; i++) {
    if (i === 2) continue;
    const a = rot + (i * Math.PI) / 2;
    const nx = Math.sin(a);
    const nz = Math.cos(a);
    b.add(G.box(0.2, 0.5, 0.012), '#f3d9a2', { at: [x + nx * 0.148, y + 0.4, z + nz * 0.148], rot: [0, a, 0], mat: 'glow' });
    for (let k = 0; k < 4; k++) {
      b.add(G.box(0.2, 0.014, 0.02), C.red, { at: [x + nx * 0.15, y + 0.21 + k * 0.127, z + nz * 0.15], rot: [0, a, 0], mat: 'paint' });
    }
    b.add(G.box(0.014, 0.5, 0.02), C.red, { at: [x + nx * 0.15, y + 0.4, z + nz * 0.15], rot: [0, a, 0], mat: 'paint' });
    b.add(G.box(0.2, 0.05, 0.012), '#fff6dc', { at: [x + nx * 0.15, y + 0.76, z + nz * 0.15], rot: [0, a, 0], mat: 'glow' });
  }
  b.add(G.sphere(0.205, 10, 5), C.red, { at: [x, y + 0.85, z], scale: [1, 0.3, 1], mat: 'paint' });
  b.add(G.box(0.31, 0.03, 0.31, { base: true }), C.redDk, { at: [x, y + 0.855, z], rot: [0, rot, 0], mat: 'paint' });
}

// a red double-decker and a black cab, small, for the streets of the band
function tinyBus(b, x, z, rot = 0, y = T) {
  b.sub({ at: [x, y, z], rot: [0, rot, 0] }, (p) => {
    p.add(G.box(0.48, 0.03, 0.15, { base: true }), '#1c1e22', {});
    p.add(G.box(0.5, 0.25, 0.17, { base: true }), C.red, { at: [0, 0.03, 0], mat: 'paint' });
    p.add(G.box(0.46, 0.012, 0.15, { base: true }), '#e9e6de', { at: [0, 0.28, 0], mat: 'paint' });
    for (const s of [-1, 1]) {
      p.add(G.box(0.44, 0.055, 0.004), '#f6e2a8', { at: [0, 0.215, s * 0.087], mat: 'glow' });
      p.add(G.box(0.4, 0.05, 0.004), '#27303a', { at: [-0.02, 0.115, s * 0.087], mat: 'glass' });
    }
    p.add(G.box(0.004, 0.06, 0.13), '#f6e2a8', { at: [0.252, 0.212, 0], mat: 'glow' });
    p.add(G.box(0.004, 0.07, 0.13), '#27303a', { at: [0.252, 0.115, 0], mat: 'glass' });
    for (const s of [-1, 1]) p.add(G.box(0.006, 0.02, 0.03), '#fff3c8', { at: [0.253, 0.06, s * 0.055], mat: 'glow' });
  });
}

function tinyCab(b, x, z, rot = 0, y = T, paint = '#15171a') {
  b.sub({ at: [x, y, z], rot: [0, rot, 0] }, (p) => {
    p.add(G.box(0.3, 0.02, 0.13, { base: true }), '#111214', {});
    p.add(G.box(0.32, 0.085, 0.145, { base: true }), paint, { at: [0, 0.02, 0], mat: 'paint' });
    p.add(G.box(0.18, 0.07, 0.135, { base: true }), paint, { at: [-0.03, 0.105, 0], mat: 'paint' });
    p.add(G.box(0.16, 0.045, 0.14), '#3a4856', { at: [-0.03, 0.14, 0], mat: 'glass' });
    p.add(G.box(0.04, 0.014, 0.05), '#ffb52e', { at: [0.0, 0.183, 0], mat: 'glow' });
    for (const s of [-1, 1]) p.add(G.box(0.006, 0.02, 0.03), '#fff3c8', { at: [0.161, 0.07, s * 0.05], mat: 'glow' });
  });
}

// a red-roofed London bus shelter with its stop flag
function busShelter(b, x, y, z) {
  for (const s of [-1, 1]) b.add(G.box(0.02, 0.42, 0.02, { base: true }), C.iron, { at: [x + s * 0.3, y, z - 0.08], mat: 'metal' });
  b.add(G.box(0.6, 0.3, 0.008), '#9fc3cf', { at: [x, y + 0.24, z - 0.085], mat: 'glass' });
  b.add(G.box(0.7, 0.03, 0.26), C.red, { at: [x, y + 0.435, z], mat: 'paint' });
  b.add(G.box(0.5, 0.025, 0.08), '#5a4632', { at: [x, y + 0.14, z - 0.05] });
  b.add(G.cyl(0.012, 0.014, 0.6, 5, { base: true }), '#d9dcdf', { at: [x + 0.5, y, z], mat: 'metal' });
  b.add(G.cyl(0.06, 0.06, 0.012, 12), C.red, { at: [x + 0.5, y + 0.64, z], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
  b.add(G.box(0.14, 0.03, 0.016), '#f4f4f0', { at: [x + 0.5, y + 0.64, z], mat: 'paint' });
}

// a passer-by, most of them under an umbrella: London in the drizzle
const BROLLY = ['#1d1f24', '#1d1f24', '#27406b', '#9c2b2b', '#e8c44a', '#2f5a47', '#d9d4c6', '#c5161d'];
const COATS = ['#2b3038', '#4a3f35', '#5b6470', '#7a2c2c', '#34495e', '#b9a98a'];
function folk(b, x, z, rng, y = T) {
  const s = 0.9 + rng() * 0.25;
  b.add(G.cyl(0.018 * s, 0.027 * s, 0.14 * s, 5, { base: true }), COATS[(rng() * COATS.length) | 0], { at: [x, y, z] });
  if (rng() < 0.72) b.add(G.cone(0.078 * s, 0.036 * s, 7, { base: true }), BROLLY[(rng() * BROLLY.length) | 0], { at: [x + 0.01, y + 0.19 * s, z], mat: 'flat' });
  else b.add(G.sphere(0.021 * s, 5, 4), '#d9b99a', { at: [x, y + 0.16 * s, z] });
}

// a bronze figure (or a rider) on a granite plinth
function statue(b, x, y, z, o = {}) {
  const bronze = o.color || C.bronze;
  const ph = o.plinth || 0.24;
  b.add(G.box(0.3, 0.04, 0.26, { base: true }), C.cope, { at: [x, y, z] });
  b.add(G.box(0.22, ph, 0.18, { base: true }), C.graniteHi, { at: [x, y + 0.04, z], to: C.cope });
  b.add(G.box(0.26, 0.025, 0.22, { base: true }), C.cope, { at: [x, y + 0.04 + ph, z] });
  const yb = y + 0.065 + ph;
  if (o.rider) {
    b.add(G.box(0.2, 0.08, 0.07), bronze, { at: [x, yb + 0.12, z], mat: 'metal' });
    for (const [dx, dz] of [[-0.07, -0.02], [-0.07, 0.02], [0.07, -0.02], [0.07, 0.02]]) b.add(G.box(0.02, 0.1, 0.02, { base: true }), bronze, { at: [x + dx, yb, z + dz], mat: 'metal' });
    b.add(G.box(0.05, 0.1, 0.045), bronze, { at: [x + 0.11, yb + 0.19, z], rot: [0, 0, -0.5], mat: 'metal' });
    b.add(G.cyl(0.022, 0.03, 0.12, 6, { base: true }), bronze, { at: [x - 0.01, yb + 0.15, z], mat: 'metal' });
    b.add(G.sphere(0.026, 6, 5), bronze, { at: [x - 0.01, yb + 0.3, z], mat: 'metal' });
    b.add(G.cyl(0.004, 0.004, 0.2, 4), bronze, { at: [x + 0.04, yb + 0.3, z + 0.03], rot: [0, 0, -0.4], mat: 'metal' });
  } else {
    b.add(G.cyl(0.03, 0.05, 0.24, 8, { base: true }), bronze, { at: [x, yb, z], mat: 'metal' });
    b.add(G.sphere(0.036, 8, 6), bronze, { at: [x, yb + 0.27, z], mat: 'metal' });
  }
}

function pillarBox(b, x, y, z) {
  b.add(G.cyl(0.092, 0.1, 0.07, 12, { base: true }), C.iron, { at: [x, y, z], mat: 'paint' });
  b.add(G.cyl(0.082, 0.082, 0.34, 12, { base: true }), C.red, { at: [x, y + 0.07, z], mat: 'paint' });
  b.add(G.cyl(0.1, 0.1, 0.035, 12, { base: true }), C.redDk, { at: [x, y + 0.4, z], mat: 'paint' });
  b.add(G.sphere(0.092, 12, 6), C.red, { at: [x, y + 0.432, z], scale: [1, 0.42, 1], mat: 'paint' });
  b.add(G.box(0.085, 0.016, 0.01), C.dark, { at: [x, y + 0.34, z + 0.082] });
  b.add(G.box(0.06, 0.07, 0.008), '#f4efe0', { at: [x, y + 0.24, z + 0.083] });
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
    // dark iron louvres between gilded colonnettes
    b.add(G.box(0.68, 0.19, 0.012), '#262b31', { at: [cx + nx * (bw / 2 + 0.002), y + 0.13, cz + nz * (bw / 2 + 0.002)], rot: [0, a, 0] });
    for (let k = -3; k <= 3; k++) {
      b.add(G.box(0.016, 0.2, 0.018), C.gold, {
        at: [cx + nx * (bw / 2 + 0.004) + nz * k * 0.1, y + 0.13, cz + nz * (bw / 2 + 0.004) - nx * k * 0.1],
        rot: [0, a, 0],
        mat: 'metal',
      });
    }
  }
  y += 0.27;
  b.add(G.box(0.9, 0.045, 0.9, { base: true }), C.stoneHi, { at: [cx, y, cz] });
  y += 0.045;
  // the cast-iron roof, its hips and frieze picked out in gold leaf, with gilded dormers
  b.add(frustum(0.5, 0.84, 0.48), C.iron, { at: [cx, y, cz], to: C.ironHi, mat: 'flat' });
  b.add(G.box(0.85, 0.025, 0.85), C.gold, { at: [cx, y + 0.03, cz], mat: 'metal' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) strut(b, [cx + sx * 0.42, y, cz + sz * 0.42], [cx + sx * 0.25, y + 0.48, cz + sz * 0.25], 0.013, C.gold, { mat: 'metal', seg: 5 });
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
  b.add(G.box(0.54, 0.04, 0.54, { base: true }), C.gold, { at: [cx, y, cz], mat: 'metal' });
  y += 0.04;
  b.add(G.box(0.4, 0.2, 0.4, { base: true }), C.iron, { at: [cx, y, cz] });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const nx = Math.sin(a);
    const nz = Math.cos(a);
    for (const k of [-1, 0, 1]) {
      b.add(G.box(0.085, 0.13, 0.012), '#ffe6a8', { at: [cx + nx * 0.203 + nz * k * 0.115, y + 0.1, cz + nz * 0.203 - nx * k * 0.115], rot: [0, a, 0], mat: 'glow' });
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(G.box(0.05, 0.22, 0.05, { base: true }), C.gold, { at: [cx + sx * 0.2, y, cz + sz * 0.2], mat: 'metal' });
  y += 0.2;
  b.add(G.box(0.5, 0.035, 0.5, { base: true }), C.gold, { at: [cx, y, cz], mat: 'metal' });
  y += 0.035;
  // spire, crown and finial
  b.add(frustum(0.03, 0.44, 0.6), C.iron, { at: [cx, y, cz], to: C.ironHi, mat: 'flat' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) strut(b, [cx + sx * 0.22, y, cz + sz * 0.22], [cx + sx * 0.015, y + 0.6, cz + sz * 0.015], 0.009, C.gold, { mat: 'metal', seg: 4 });
  for (const [k, h] of [[0.12, 0.025], [0.55, 0.03]]) {
    const r = 0.44 - (0.44 - 0.03) * k;
    b.add(G.box(r + 0.02, h, r + 0.02), C.gold, { at: [cx, y + 0.6 * k, cz], mat: 'metal' });
  }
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
      b.add(G.cone(0.12, 0.36, 8, { base: true }), C.stoneHi, { at: [px, y0 + h + 0.31, pz], to: C.stoneHi });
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
  b.add(G.cone(0.22, 0.95, 8, { base: true }), C.stone, { at: [cx, y0 + hw + 0.78, tz], to: '#e6d9be', mat: 'flat' });
  b.add(G.sphere(0.028, 6, 5), C.gold, { at: [cx, y0 + hw + 1.75, tz], mat: 'metal' });
}

function londonEye(b, pools, cx, cz, R = 1.6) {
  const hubY = T + R + 0.27;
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

// ---------- supporting buildings ----------

const AWN = ['#9c2b2b', '#2f5a47', '#27406b', '#b3862a', '#e9e2d0', '#5b2a5e'];
const tv = (px) => 1 - px / TERR_H; // texture v of a pixel row in the terrace atlas

// A London block whose front faces the camera at z = zf, running from x0 to x1.
// kind: 0 yellow stock brick, 1 red brick, 2 cream stucco.
// o: fh (storey height), mansard, shops (0 or 1: which strip of shopfronts), pub ('L' or 'R': where its sign hangs)
function block(b, skin, x0, x1, zf, d, floors, kind, rng, o = {}) {
  const y0 = T;
  const len = x1 - x0;
  const cx = (x0 + x1) / 2;
  const zb = zf - d;
  const cz = zf - d / 2;
  const fh = o.fh || 0.34;
  const h = floors * fh;
  const bay = 0.3;
  const nx = Math.max(1, Math.round(len / bay));
  const nz = Math.max(1, Math.round(d / bay));
  const kTop = kind * 256;
  const shop = o.shops !== undefined || !!o.pub;
  const upper = shop ? floors - 1 : floors;
  const u = Math.floor(rng() * 4) / 4;
  skin.wall(x0, zf, x1, zf, y0 + (shop ? fh : 0), upper * fh, u, u + nx / 4, tv(kTop + (shop ? 192 : 256)), tv(kTop + (shop ? 192 : 256) - upper * 64));
  if (shop) {
    const strip = o.pub ? 1 : o.shops;
    const us = o.pub ? 0 : Math.floor(rng() * 4) / 4;
    skin.wall(x0, zf, x1, zf, y0, fh, us, us + nx / 4, tv(768 + strip * 64 + 64), tv(768 + strip * 64));
  }
  const vS0 = tv(kTop + 256);
  const vS1 = tv(kTop + 256 - floors * 64);
  skin.wall(x1, zf, x1, zb, y0, h, u + 0.25, u + 0.25 + nz / 4, vS0, vS1);
  skin.wall(x0, zb, x0, zf, y0, h, u + 0.5, u + 0.5 + nz / 4, vS0, vS1);

  const yt = y0 + h;
  const trim = '#e9e5d8';
  b.add(G.box(len + 0.06, 0.045, d + 0.06, { base: true }), trim, { at: [cx, yt, cz] });
  if (o.mansard) {
    b.add(G.extrude([[-d / 2 + 0.02, 0], [d / 2 - 0.02, 0], [d / 2 - 0.14, 0.24], [-d / 2 + 0.14, 0.24]], len - 0.04), C.slate, { at: [cx, yt + 0.045, cz], rot: [0, Math.PI / 2, 0], to: C.slateHi, mat: 'flat' });
    b.add(G.box(len - 0.1, 0.012, d - 0.32), C.lead, { at: [cx, yt + 0.29, cz] });
    const nd = Math.max(2, Math.round(len / 0.45));
    for (let i = 0; i < nd; i++) {
      const x = x0 + (len * (i + 0.5)) / nd;
      b.add(G.box(0.12, 0.13, 0.1), trim, { at: [x, yt + 0.15, zf - 0.07] });
      b.add(G.box(0.07, 0.08, 0.012), rng() < 0.45 ? C.warm : '#333c48', { at: [x, yt + 0.15, zf - 0.018], mat: 'glow' });
      if (i % 2) b.add(G.box(0.14, 0.012, 0.1), '#9fb2bd', { at: [x, yt + 0.3, cz - 0.05], mat: 'glass' });
    }
  } else {
    b.add(G.prism(d - 0.04, 0.27, len - 0.04), C.slate, { at: [cx, yt + 0.045, cz], rot: [0, Math.PI / 2, 0], to: C.slateHi, mat: 'flat' });
  }
  // party walls and chimney stacks with terracotta pots
  const np = Math.max(1, Math.round(len / 0.9));
  const stack = kind === 1 ? '#7d4c3d' : kind === 2 ? '#bdb6a4' : '#8f7957';
  for (let i = 0; i <= np; i++) {
    const x = x0 + 0.07 + ((len - 0.14) * i) / np;
    if (!o.mansard) b.add(G.prism(d + 0.02, 0.31, 0.05), '#d9d4c6', { at: [x, yt + 0.045, cz], rot: [0, Math.PI / 2, 0] });
    b.add(G.box(0.12, 0.3, 0.3, { base: true }), stack, { at: [x, yt + 0.14, cz - 0.02], to: kind === 1 ? '#9a6351' : kind === 2 ? '#d9d3c3' : '#ab946e' });
    b.add(G.box(0.15, 0.025, 0.33), '#d9d4c6', { at: [x, yt + 0.45, cz - 0.02] });
    for (const dz of [-0.09, 0, 0.09]) b.add(G.cyl(0.02, 0.024, 0.08, 5, { base: true }), '#b9683f', { at: [x, yt + 0.46, cz - 0.02 + dz] });
  }
  if (shop) {
    b.add(G.box(len + 0.02, 0.025, 0.05), trim, { at: [cx, y0 + fh, zf + 0.02] });
    for (let i = 0; i < nx; i++) {
      const x = x0 + (len * (i + 0.5)) / nx;
      if (o.pub) {
        // hanging baskets of flowers
        for (const s of [-1, 1]) {
          b.add(G.ico(0.04, 0), '#3f7d3c', { at: [x + s * bay * 0.28, y0 + fh - 0.065, zf + 0.07], mat: 'flat' });
          b.add(G.ico(0.028, 0), rng() < 0.5 ? '#e0527a' : '#e23a2f', { at: [x + s * bay * 0.28 + 0.012, y0 + fh - 0.04, zf + 0.085], mat: 'flat' });
        }
      } else if (rng() < 0.62) {
        b.add(G.box(bay * 0.84, 0.012, 0.17), AWN[(rng() * AWN.length) | 0], { at: [x, y0 + fh * 0.72, zf + 0.08], rot: [0.55, 0, 0] });
      }
    }
    if (o.pub) {
      const sx = o.pub === 'L' ? x0 + 0.03 : x1 - 0.03;
      b.add(G.box(0.012, 0.012, 0.17), C.iron, { at: [sx, y0 + fh + 0.2, zf + 0.085], mat: 'metal' });
      b.add(G.box(0.13, 0.15, 0.014), '#7a1f24', { at: [sx, y0 + fh + 0.11, zf + 0.13], rot: [0, o.pub === 'L' ? 0.7 : -0.7, 0], mat: 'paint' });
      b.add(G.box(0.08, 0.09, 0.018), C.gold, { at: [sx, y0 + fh + 0.11, zf + 0.13], rot: [0, o.pub === 'L' ? 0.7 : -0.7, 0], mat: 'metal' });
      for (const lx of [x0 + 0.1, x1 - 0.1]) b.add(G.sphere(0.028, 6, 5), C.lamp, { at: [lx, y0 + fh + 0.07, zf + 0.06], mat: 'glow' });
    }
  } else {
    // area railings in front of the houses
    b.add(G.box(len - 0.1, 0.07, 0.012, { base: true }), C.iron, { at: [cx, y0, zf + 0.11] });
  }
  return yt;
}

// an Underground station in ox-blood glazed terracotta
function tubeStation(b, pools, x0, x1, zf) {
  const y0 = T;
  const len = x1 - x0;
  const cx = (x0 + x1) / 2;
  const d = 0.75;
  const cz = zf - d / 2;
  const cream = '#e8dcc0';
  b.add(G.box(len, 0.74, d, { base: true }), '#7e2a22', { at: [cx, y0, cz], to: '#a23e31', mat: 'paint' });
  b.add(G.box(len + 0.05, 0.04, d + 0.05, { base: true }), '#5e1e19', { at: [cx, y0 + 0.74, cz], mat: 'paint' });
  b.add(G.box(len - 0.08, 0.02, d - 0.08, { base: true }), '#6f7478', { at: [cx, y0 + 0.78, cz] });
  b.add(G.box(0.3, 0.1, 0.24, { base: true }), '#8d9296', { at: [cx + 0.1, y0 + 0.8, cz - 0.1] });
  const n = Math.max(2, Math.round(len / 0.38));
  for (let i = 0; i < n; i++) {
    const x = x0 + (len * (i + 0.5)) / n;
    b.add(G.extrude(roundArchPts(0.3, 0.3), 0.014), cream, { at: [x, y0 + 0.4, zf + 0.004] });
    b.add(G.extrude(roundArchPts(0.24, 0.26), 0.02), '#ffd68c', { at: [x, y0 + 0.42, zf + 0.008], mat: 'glow' });
    for (const dx of [-0.045, 0.045]) b.add(G.box(0.012, 0.25, 0.012), '#7e2a22', { at: [x + dx, y0 + 0.545, zf + 0.02], mat: 'paint' });
    b.add(G.box(0.26, 0.26, 0.016), i === (n >> 1) ? '#f0bf6a' : '#2a1d1a', { at: [x, y0 + 0.14, zf + 0.004], mat: i === (n >> 1) ? 'glow' : 'matte' });
  }
  b.add(G.box(len * 0.82, 0.075, 0.03), '#1c3f94', { at: [cx, y0 + 0.345, zf + 0.022], mat: 'paint' });
  b.add(G.box(len * 0.62, 0.028, 0.006), '#f4f4f0', { at: [cx, y0 + 0.345, zf + 0.04], mat: 'glow' });
  pools.push([cx, y0, zf + 0.3, 1.5, 0.2]);
}

// County Hall, the long stone range behind the wheel
function countyHall(b, x0, x1, zf, rng) {
  const y0 = T;
  const len = x1 - x0;
  const cx = (x0 + x1) / 2;
  const d = 0.7;
  const cz = zf - d / 2;
  const h = 0.82;
  b.add(G.box(len, h, d, { base: true }), '#c9c3b2', { at: [cx, y0, cz], to: '#e9e4d6' });
  b.add(G.box(len + 0.05, 0.04, d + 0.05, { base: true }), '#efeadc', { at: [cx, y0 + h, cz] });
  for (const [yy, hh] of [[0.2, 0.14], [0.44, 0.14], [0.66, 0.1]]) windowRow(b, cx, y0 + yy, zf, 0, Math.round(len / 0.13), 0.13, 0.055, hh, rng, 0.35);
  b.add(G.extrude([[-d / 2 + 0.03, 0], [d / 2 - 0.03, 0], [0.08, 0.3], [-0.08, 0.3]], len - 0.06), '#93503f', { at: [cx, y0 + h + 0.04, cz], rot: [0, Math.PI / 2, 0], to: '#b76a55', mat: 'flat' });
  b.add(G.cyl(0.34, 0.34, h * 0.92, 14, { base: true }), '#d9d3c3', { at: [cx, y0, zf + 0.02], scale: [1, 1, 0.45], to: '#f0ebde' });
  for (let i = -3; i <= 3; i++) b.add(G.cyl(0.016, 0.018, h * 0.6, 5, { base: true }), '#f3efe4', { at: [cx + i * 0.09, y0 + 0.14, zf + 0.02 + Math.sqrt(1 - (i * 0.09 / 0.36) ** 2) * 0.17] });
  b.add(G.cyl(0.05, 0.07, 0.3, 8, { base: true }), '#d9d3c3', { at: [cx, y0 + h + 0.3, cz] });
  b.add(G.cone(0.075, 0.36, 8, { base: true }), '#6c8f80', { at: [cx, y0 + h + 0.6, cz], to: '#9fc0ae' });
  for (const k of [0.12, 0.3, 0.7, 0.88]) b.add(G.box(0.1, 0.3, 0.16, { base: true }), '#c9c3b2', { at: [x0 + len * k, y0 + h + 0.12, cz] });
}

// St Paul's Cathedral, built in its own frame: the west front faces +z at z = 0
function stPauls(p) {
  const P1 = C.portland;
  const PH = C.portlandHi;
  const PL = C.portlandLo;
  const rng = mulberry(5);
  const Y = 0.1;
  // steps and platform
  for (let i = 0; i < 3; i++) p.add(G.box(1.5 - i * 0.1, 0.034, 0.12, { base: true }), i % 2 ? P1 : PH, { at: [0, i * 0.033, 0.38 - i * 0.1] });
  p.add(G.box(2.06, Y, 3.1, { base: true }), PL, { at: [0, 0, -1.4], to: P1 });
  // nave and choir: two storeys of windows between pilasters
  const L = 2.75;
  const zc = -0.12 - L / 2;
  p.add(G.box(1.1, 0.95, L, { base: true }), P1, { at: [0, Y, zc], to: PH });
  for (const s of [-1, 1]) {
    for (const [yy, hh] of [[0.26, 0.2], [0.72, 0.18]]) windowRow(p, s * 0.55, Y + yy, zc, s > 0 ? 1 : 3, 11, 0.24, 0.085, hh, rng, 0.3);
    for (let i = 0; i <= 11; i++) p.add(G.box(0.035, 0.93, 0.045, { base: true }), PH, { at: [s * 0.56, Y, zc - L / 2 + 0.06 + i * ((L - 0.12) / 11)] });
  }
  p.add(G.box(1.15, 0.03, L + 0.04), PH, { at: [0, Y + 0.5, zc] });
  p.add(G.box(1.18, 0.045, L + 0.06, { base: true }), PH, { at: [0, Y + 0.95, zc] });
  p.add(G.prism(0.94, 0.15, L - 0.1), C.lead, { at: [0, Y + 0.995, zc], to: C.leadHi, mat: 'flat' });
  // apse
  p.add(G.cyl(0.42, 0.42, 0.95, 12, { base: true }), P1, { at: [0, Y, -0.12 - L], to: PH });
  p.add(G.cone(0.44, 0.16, 12, { base: true }), C.lead, { at: [0, Y + 0.97, -0.12 - L], to: C.leadHi });
  // transepts with pedimented ends and round porches
  const zt = -1.55;
  p.add(G.box(2.0, 0.95, 0.72, { base: true }), P1, { at: [0, Y, zt], to: PH });
  p.add(G.box(2.06, 0.045, 0.78, { base: true }), PH, { at: [0, Y + 0.95, zt] });
  p.add(G.prism(0.66, 0.15, 1.96), C.lead, { at: [0, Y + 0.995, zt], rot: [0, Math.PI / 2, 0], to: C.leadHi, mat: 'flat' });
  for (const s of [-1, 1]) {
    p.add(G.prism(0.72, 0.17, 0.05), PH, { at: [s * 1.0, Y + 0.995, zt], rot: [0, Math.PI / 2, 0] });
    p.add(G.cyl(0.22, 0.22, 0.46, 12, { base: true }), PH, { at: [s * 1.0, Y, zt], to: P1 });
    p.add(G.sphere(0.22, 12, 6), C.lead, { at: [s * 1.0, Y + 0.46, zt], scale: [1, 0.45, 1], to: C.leadHi });
    for (let i = 0; i < 6; i++) {
      const a = ((i - 2.5) / 5) * Math.PI * 0.9;
      p.add(G.cyl(0.018, 0.02, 0.42, 5, { base: true }), '#f6f4ee', { at: [s * (1.0 + Math.cos(a) * 0.25), Y, zt + Math.sin(a) * 0.25] });
    }
    windowRow(p, s * 0.72, Y + 0.72, zt + 0.36, 0, 2, 0.2, 0.08, 0.18, rng, 0.3);
    windowRow(p, s * 0.72, Y + 0.26, zt + 0.36, 0, 2, 0.2, 0.08, 0.2, rng, 0.3);
  }
  // the west front: twin towers and a two-storey portico of paired columns
  const zf = -0.12;
  p.add(G.box(1.04, 1.0, 0.3, { base: true }), P1, { at: [0, Y, zf - 0.03], to: PH });
  p.add(G.box(0.9, 0.9, 0.02), '#8f8c83', { at: [0, Y + 0.5, zf + 0.125] });
  p.add(G.extrude(roundArchPts(0.16, 0.34), 0.03), '#3a2f28', { at: [0, Y, zf + 0.13] });
  for (const dx of [-0.26, 0.26]) p.add(G.extrude(roundArchPts(0.1, 0.24), 0.03), '#3a2f28', { at: [dx, Y, zf + 0.13] });
  for (const dx of [-0.2, 0, 0.2]) p.add(G.extrude(roundArchPts(0.09, 0.22), 0.03), dx ? '#39424e' : C.warm, { at: [dx, Y + 0.56, zf + 0.13], mat: 'glow' });
  for (let i = 0; i < 6; i++) {
    const x = -0.45 + i * 0.18 + (i % 2 ? -0.045 : 0.045);
    p.add(G.cyl(0.027, 0.03, 0.44, 6, { base: true }), '#f6f4ee', { at: [x, Y, zf + 0.22] });
  }
  p.add(G.box(1.06, 0.055, 0.2), PH, { at: [0, Y + 0.468, zf + 0.17] });
  for (let i = 0; i < 4; i++) {
    const x = -0.32 + i * 0.213 + (i % 2 ? -0.04 : 0.04);
    p.add(G.cyl(0.024, 0.027, 0.4, 6, { base: true }), '#f6f4ee', { at: [x, Y + 0.5, zf + 0.22] });
  }
  p.add(G.box(0.82, 0.05, 0.2), PH, { at: [0, Y + 0.925, zf + 0.17] });
  p.add(G.prism(0.84, 0.2, 0.2), PH, { at: [0, Y + 0.95, zf + 0.17] });
  p.add(G.prism(0.6, 0.13, 0.02), P1, { at: [0, Y + 0.965, zf + 0.275] });
  for (const dx of [-0.4, 0, 0.4]) p.add(G.cyl(0.016, 0.022, 0.12, 5, { base: true }), '#f6f4ee', { at: [dx, Y + (dx ? 0.97 : 1.15), zf + 0.17] });
  for (const s of [-1, 1]) {
    const tx = s * 0.72;
    const tz = zf - 0.05;
    p.add(G.box(0.42, 1.16, 0.42, { base: true }), P1, { at: [tx, Y, tz], to: PH });
    for (const k of [0.5, 0.95, 1.16]) p.add(G.box(0.47, 0.035, 0.47), PH, { at: [tx, Y + k, tz] });
    p.add(G.extrude(roundArchPts(0.13, 0.26), 0.02), '#39424e', { at: [tx, Y + 0.14, tz + 0.21] });
    p.add(G.extrude(roundArchPts(0.13, 0.24), 0.02), '#39424e', { at: [tx, Y + 0.6, tz + 0.21] });
    for (const cx2 of [-0.19, 0.19]) for (const cz2 of [-0.19, 0.19]) p.add(G.box(0.05, 1.14, 0.05, { base: true }), PH, { at: [tx + cx2, Y, tz + cz2] });
    // the clock stage and the Baroque crown
    p.add(G.cyl(0.07, 0.07, 0.016, 14), s > 0 ? '#1c2230' : '#8f8c83', { at: [tx, Y + 1.06, tz + 0.214], rot: [Math.PI / 2, 0, 0] });
    if (s > 0) p.add(G.torus(0.07, 0.009, 4, 14), C.gold, { at: [tx, Y + 1.06, tz + 0.222], mat: 'metal' });
    p.add(G.cyl(0.135, 0.15, 0.32, 12, { base: true }), PH, { at: [tx, Y + 1.18, tz], to: '#f6f4ee' });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      p.add(G.cyl(0.018, 0.02, 0.3, 5, { base: true }), '#f6f4ee', { at: [tx + Math.sin(a) * 0.18, Y + 1.18, tz + Math.cos(a) * 0.18] });
      p.add(G.box(0.03, 0.09, 0.012), '#39424e', { at: [tx + Math.sin(a + Math.PI / 8) * 0.143, Y + 1.36, tz + Math.cos(a + Math.PI / 8) * 0.143], rot: [0, a + Math.PI / 8, 0] });
    }
    p.add(G.cyl(0.2, 0.2, 0.035, 12, { base: true }), PH, { at: [tx, Y + 1.5, tz] });
    p.add(G.lathe([[0.16, 0], [0.15, 0.07], [0.08, 0.15], [0.05, 0.22], [0.055, 0.27], [0.02, 0.31], [0, 0.34]], 12), C.lead, { at: [tx, Y + 1.535, tz], to: C.leadHi });
    p.add(G.sphere(0.03, 8, 6), C.gold, { at: [tx, Y + 1.9, tz], scale: [1, 1.4, 1], mat: 'metal' });
  }
  // the dome: drum, colonnade, attic, lead dome, lantern, golden ball and cross
  let y = Y + 0.97;
  p.add(G.cyl(0.57, 0.6, 0.15, 24, { base: true }), PL, { at: [0, y, zt], to: P1 });
  y += 0.15;
  p.add(G.cyl(0.44, 0.44, 0.46, 24, { base: true }), '#9d9e99', { at: [0, y, zt], to: P1 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    p.add(G.cyl(0.023, 0.026, 0.45, 5, { base: true }), '#f6f4ee', { at: [Math.sin(a) * 0.52, y, zt + Math.cos(a) * 0.52] });
    if (i % 3 === 0) p.add(G.box(0.06, 0.2, 0.012), i % 2 ? C.warm : '#39424e', { at: [Math.sin(a + 0.13) * 0.443, y + 0.2, zt + Math.cos(a + 0.13) * 0.443], rot: [0, a + 0.13, 0], mat: 'glow' });
  }
  y += 0.45;
  p.add(G.cyl(0.57, 0.57, 0.05, 24, { base: true }), PH, { at: [0, y, zt] });
  p.add(G.torus(0.55, 0.012, 4, 24), '#f6f4ee', { at: [0, y + 0.09, zt], rot: [Math.PI / 2, 0, 0] });
  y += 0.05;
  p.add(G.cyl(0.43, 0.45, 0.2, 24, { base: true }), P1, { at: [0, y, zt], to: PH });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    p.add(G.box(0.05, 0.09, 0.012), '#555e69', { at: [Math.sin(a) * 0.443, y + 0.1, zt + Math.cos(a) * 0.443], rot: [0, a, 0] });
  }
  y += 0.2;
  p.add(G.cyl(0.45, 0.45, 0.025, 24, { base: true }), PH, { at: [0, y, zt] });
  p.add(G.dome(0.43, 24, 10), C.lead, { at: [0, y + 0.02, zt], scale: [1, 1.2, 1], to: C.leadHi });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pts = [];
    for (let k = 0; k <= 6; k++) {
      const t = (k / 6) * (Math.PI / 2) * 0.93;
      pts.push([Math.sin(a) * Math.cos(t) * 0.436, y + 0.02 + Math.sin(t) * 0.436 * 1.2, zt + Math.cos(a) * Math.cos(t) * 0.436]);
    }
    p.add(G.tube(pts, 0.009, 6, 3), '#c9d2d8', {});
  }
  y += 0.02 + 0.43 * 1.2 - 0.03;
  p.add(G.cyl(0.12, 0.14, 0.04, 12, { base: true }), PH, { at: [0, y, zt] });
  p.add(G.cyl(0.075, 0.08, 0.24, 8, { base: true }), '#a9aaa5', { at: [0, y + 0.04, zt], to: PH });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    p.add(G.cyl(0.012, 0.013, 0.22, 4, { base: true }), '#f6f4ee', { at: [Math.sin(a) * 0.1, y + 0.04, zt + Math.cos(a) * 0.1] });
  }
  p.add(G.cyl(0.115, 0.115, 0.025, 12, { base: true }), PH, { at: [0, y + 0.27, zt] });
  p.add(G.sphere(0.085, 10, 6), C.lead, { at: [0, y + 0.3, zt], scale: [1, 0.95, 1], to: C.leadHi });
  p.add(G.sphere(0.04, 8, 6), C.gold, { at: [0, y + 0.41, zt], mat: 'metal' });
  p.add(G.box(0.016, 0.13, 0.016), C.gold, { at: [0, y + 0.5, zt], mat: 'metal' });
  p.add(G.box(0.08, 0.016, 0.016), C.gold, { at: [0, y + 0.52, zt], mat: 'metal' });
}

// Westminster Abbey in its own frame: the west front faces +z at z = 0 and the
// nave runs back along -z. `skin` must already be framed the same way.
function abbey(p, skin) {
  const S = C.ab;
  const SH = C.abHi;
  const SL = C.abLo;
  const LD = '#75838a';
  const LDH = '#a9b6bb';
  const glass = '#2f3946';
  const TW = 0.46;
  const TH = 2.3;
  p.add(G.box(1.62, 0.05, 0.6, { base: true }), SL, { at: [0, 0, -0.22] });
  // ---- the twin west towers ----
  for (const s of [-1, 1]) {
    const tx = s * 0.5;
    const tz = -TW / 2;
    skin.box(tx, 0.04, tz, TW, TH, TW, { bay: TW / 2, cols: GOTH.cols, v0: 0, v1: 4 / 3, u: 0.25 });
    for (const ax of [-1, 1]) {
      for (const az of [-1, 1]) {
        const px = tx + ax * (TW / 2);
        const pz = tz + az * (TW / 2);
        b3(p, px, 0, pz, 0.1, TH * 0.6, S, SH);
        b3(p, px, TH * 0.6, pz, 0.075, TH * 0.4 + 0.06, S, SH);
        p.add(G.cone(0.05, 0.32, 4, { base: true }), SH, { at: [px, TH + 0.06, pz], rot: [0, Math.PI / 4, 0], mat: 'flat' });
        p.add(G.sphere(0.016, 5, 4), SH, { at: [px, TH + 0.39, pz] });
      }
    }
    for (const k of [0.78, 1.36, 1.8]) p.add(G.box(TW + 0.05, 0.03, TW + 0.05), SH, { at: [tx, k, tz] });
    p.add(G.box(TW + 0.07, 0.05, TW + 0.07, { base: true }), SH, { at: [tx, TH + 0.02, tz] });
    for (let i = -1; i <= 1; i++) {
      p.add(G.box(0.07, 0.07, 0.04, { base: true }), SH, { at: [tx + i * 0.13, TH + 0.07, tz + TW / 2] });
      p.add(G.box(0.04, 0.07, 0.07, { base: true }), SH, { at: [tx + s * (TW / 2), TH + 0.07, tz + i * 0.13] });
    }
    p.add(G.pyramid(TW - 0.04, 0.1), LD, { at: [tx, TH + 0.06, tz], to: LDH, mat: 'flat' });
    // belfry louvres, the clock stage beneath them, and a tall lancet below
    for (const [nx, nz, a] of [[0, 1, 0], [s, 0, (s * Math.PI) / 2]]) {
      const fx = tx + nx * (TW / 2 + 0.004);
      const fz = tz + nz * (TW / 2 + 0.004);
      p.add(G.extrude(archPts(0.25, 0.44), 0.016), SH, { at: [fx, 1.83, fz], rot: [0, a, 0] });
      p.add(G.extrude(archPts(0.19, 0.38), 0.022), '#3b4048', { at: [fx, 1.85, fz], rot: [0, a, 0] });
      p.add(G.box(0.012, 0.36, 0.026), SH, { at: [fx, 2.02, fz], rot: [0, a, 0] });
      p.add(G.extrude(archPts(0.2, 0.52), 0.016), SH, { at: [fx, 0.8, fz], rot: [0, a, 0] });
      p.add(G.extrude(archPts(0.14, 0.46), 0.022), glass, { at: [fx, 0.82, fz], rot: [0, a, 0], mat: 'glass' });
      p.add(G.box(0.012, 0.4, 0.026), SH, { at: [fx, 1.0, fz], rot: [0, a, 0] });
    }
    p.add(G.cyl(0.095, 0.095, 0.016, 14), s < 0 ? '#1c2230' : SL, { at: [tx, 1.58, tz + TW / 2 + 0.01], rot: [Math.PI / 2, 0, 0] });
    p.add(G.torus(0.095, 0.011, 4, 14), s < 0 ? C.gold : SH, { at: [tx, 1.58, tz + TW / 2 + 0.018], mat: s < 0 ? 'metal' : 'matte' });
    p.add(G.extrude(archPts(0.13, 0.3), 0.02), '#3a2a22', { at: [tx, 0.05, tz + TW / 2 + 0.004] });
  }
  // ---- the gable between them: the great west window over the west door ----
  const zg = -0.08;
  p.add(G.box(0.56, 1.36, 0.12, { base: true }), S, { at: [0, 0.04, zg], to: SH });
  p.add(G.prism(0.56, 0.42, 0.12), SH, { at: [0, 1.4, zg] });
  p.add(G.box(0.02, 0.14, 0.02, { base: true }), SH, { at: [0, 1.8, zg] });
  p.add(G.box(0.07, 0.02, 0.02), SH, { at: [0, 1.9, zg] });
  const zw = zg + 0.062;
  p.add(G.extrude(archPts(0.44, 0.82), 0.016), SH, { at: [0, 0.58, zw] });
  p.add(G.extrude(archPts(0.37, 0.75), 0.022), '#f0b25a', { at: [0, 0.6, zw], mat: 'glow' });
  for (const [dx, hh] of [[-0.12, 0.5], [-0.06, 0.6], [0, 0.72], [0.06, 0.6], [0.12, 0.5]]) p.add(G.box(0.016, hh, 0.03, { base: true }), SL, { at: [dx, 0.6, zw] });
  for (const dy of [0.2, 0.4]) p.add(G.box(0.36, 0.016, 0.03), SL, { at: [0, 0.6 + dy, zw] });
  p.add(G.torus(0.05, 0.01, 4, 10), SL, { at: [0, 1.15, zw + 0.012] });
  p.add(G.extrude(archPts(0.32, 0.5), 0.016), SH, { at: [0, 0.04, zw] });
  p.add(G.extrude(archPts(0.24, 0.42), 0.022), '#3a2a22', { at: [0, 0.04, zw] });
  p.add(G.extrude(archPts(0.08, 0.3), 0.026), '#f0bf6a', { at: [0, 0.04, zw], mat: 'glow' });
  for (let i = -2; i <= 2; i++) p.add(G.box(0.035, 0.06, 0.02), SL, { at: [i * 0.085, 0.53, zw] });
  // ---- nave: aisles, clerestory, lead roof ----
  const z0 = -TW;
  const z1 = -2.4;
  const LN = z0 - z1;
  const zc = (z0 + z1) / 2;
  skin.box(0, 0.04, zc, 1.2, 0.78, LN, { bay: 0.24, cols: GOTH.cols, v0: 1 / 3, v1: 2 / 3, u: 0.5 });
  skin.box(0, 0.8, zc, 0.6, 0.7, LN, { bay: 0.24, cols: GOTH.cols, v0: 2 / 3, v1: 1, u: 0 });
  for (const s of [-1, 1]) {
    p.add(G.box(0.36, 0.022, LN), LD, { at: [s * 0.45, 0.92, zc], rot: [0, 0, -s * 0.5], to: LDH });
    p.add(G.box(0.05, 0.035, LN + 0.02), SH, { at: [s * 0.61, 0.83, zc] });
    p.add(G.box(0.04, 0.035, LN + 0.02), SH, { at: [s * 0.31, 1.5, zc] });
  }
  p.add(G.prism(0.62, 0.38, LN + 0.02), LD, { at: [0, 1.51, zc], to: LDH, mat: 'flat' });
  p.add(G.box(0.03, 0.03, LN), SH, { at: [0, 1.89, zc] });
  // ---- flying buttresses down both flanks ----
  const zt = -1.78;
  for (let i = 0; i < 8; i++) {
    const z = -0.6 - i * 0.245;
    if (Math.abs(z - zt) < 0.34) continue;
    for (const s of [-1, 1]) {
      p.add(G.box(0.07, 1.0, 0.08, { base: true }), S, { at: [s * 0.66, 0.02, z], to: SH });
      p.add(G.box(0.1, 0.3, 0.1, { base: true }), SL, { at: [s * 0.67, 0.02, z], to: S });
      p.add(G.cone(0.048, 0.28, 4, { base: true }), SH, { at: [s * 0.66, 1.02, z], rot: [0, Math.PI / 4, 0], mat: 'flat' });
      p.add(G.box(0.54, 0.035, 0.045), SH, { at: [s * 0.485, 1.17, z], rot: [0, 0, -s * 0.83] });
      p.add(G.cone(0.03, 0.16, 4, { base: true }), SH, { at: [s * 0.3, 1.5, z], rot: [0, Math.PI / 4, 0], mat: 'flat' });
    }
  }
  // ---- transepts, each with a rose window in its gable end ----
  for (const s of [-1, 1]) {
    skin.box(s * 0.65, 0.04, zt, 0.7, 1.46, 0.5, { bay: 0.25, cols: GOTH.cols, v0: 0, v1: 2 / 3, u: 0.25 });
    p.add(G.prism(0.52, 0.36, 0.74), LD, { at: [s * 0.65, 1.5, zt], rot: [0, Math.PI / 2, 0], to: LDH, mat: 'flat' });
    p.add(G.prism(0.54, 0.4, 0.05), SH, { at: [s * 1.0, 1.5, zt], rot: [0, Math.PI / 2, 0] });
    p.add(G.cyl(0.17, 0.17, 0.02, 16), '#f0b25a', { at: [s * 1.012, 1.08, zt], rot: [0, 0, Math.PI / 2], mat: 'glow' });
    p.add(G.torus(0.17, 0.018, 4, 16), SH, { at: [s * 1.02, 1.08, zt], rot: [0, Math.PI / 2, 0] });
    for (let k = 0; k < 4; k++) p.add(G.box(0.012, 0.33, 0.012), SH, { at: [s * 1.024, 1.08, zt], rot: [(k * Math.PI) / 4, 0, 0] });
    p.add(G.extrude(archPts(0.22, 0.42), 0.03), '#3a2a22', { at: [s * 1.004, 0.04, zt], rot: [0, Math.PI / 2, 0] });
    p.add(G.extrude(archPts(0.3, 0.5), 0.02), SH, { at: [s * 1.002, 0.04, zt], rot: [0, Math.PI / 2, 0] });
    for (const az of [-1, 1]) {
      p.add(G.cyl(0.05, 0.055, 1.62, 6, { base: true }), S, { at: [s * 1.0, 0, zt + az * 0.26], to: SH });
      p.add(G.cone(0.058, 0.26, 6, { base: true }), SH, { at: [s * 1.0, 1.62, zt + az * 0.26] });
    }
  }
  // crossing lantern
  p.add(G.box(0.46, 0.2, 0.46, { base: true }), S, { at: [0, 1.62, zt], to: SH });
  p.add(G.pyramid(0.5, 0.2), LD, { at: [0, 1.82, zt], to: LDH, mat: 'flat' });
  // ---- apse and the Lady Chapel with its little domed turrets ----
  p.add(G.cyl(0.6, 0.6, 0.78, 10, { base: true }), S, { at: [0, 0.04, z1], scale: [1, 1, 0.62], to: SH });
  p.add(G.cyl(0.3, 0.6, 0.2, 10, { base: true }), LD, { at: [0, 0.82, z1], scale: [1, 1, 0.62], to: LDH });
  p.add(G.cyl(0.3, 0.3, 0.7, 10, { base: true }), S, { at: [0, 0.8, z1], scale: [1, 1, 0.62], to: SH });
  p.add(G.cone(0.31, 0.34, 10, { base: true }), LD, { at: [0, 1.5, z1], scale: [1, 1, 0.62], to: LDH });
  skin.box(0, 0.04, -3.0, 0.72, 0.74, 0.56, { bay: 0.18, cols: GOTH.cols, v0: 1 / 3, v1: 2 / 3, u: 0 });
  p.add(G.prism(0.7, 0.2, 0.54), LD, { at: [0, 0.8, -3.0], to: LDH, mat: 'flat' });
  for (const ax of [-1, 1]) {
    for (const k of [-1, 0, 1]) {
      p.add(G.cyl(0.04, 0.045, 0.98, 6, { base: true }), S, { at: [ax * 0.38, 0, -3.0 + k * 0.26], to: SH });
      p.add(G.sphere(0.05, 8, 5), LD, { at: [ax * 0.38, 0.98, -3.0 + k * 0.26], scale: [1, 1.3, 1], to: LDH });
    }
  }
}

// a square stone pier, its foot on y
function b3(p, x, y, z, w, h, c0, c1) {
  p.add(G.box(w, h, w, { base: true }), c0, { at: [x, y, z], to: c1 });
}

// Buckingham Palace at the back of the park, with the Victoria Memorial before it
function buckingham(b, pools, cx, zf, rng) {
  const y0 = T;
  const w = 2.6;
  const d = 0.55;
  const cz = zf - d / 2;
  const st = '#d3ccba';
  const stH = '#efe9da';
  b.add(G.box(w, 0.78, d, { base: true }), st, { at: [cx, y0, cz], to: stH });
  b.add(G.box(w + 0.02, 0.24, d + 0.02, { base: true }), '#c2bba9', { at: [cx, y0, cz] });
  b.add(G.box(w + 0.05, 0.035, d + 0.05, { base: true }), stH, { at: [cx, y0 + 0.78, cz] });
  b.add(G.box(w - 0.06, 0.05, d - 0.06, { base: true }), '#8f9596', { at: [cx, y0 + 0.8, cz] });
  for (const [yy, hh] of [[0.14, 0.11], [0.4, 0.15], [0.64, 0.1]]) windowRow(b, cx, y0 + yy, zf, 0, 21, 0.115, 0.05, hh, rng, 0.4);
  // the central pavilion with its pediment and balcony, and the two end pavilions
  for (const [dx, pw, ph] of [[0, 0.56, 0.9], [-1.14, 0.36, 0.84], [1.14, 0.36, 0.84]]) {
    b.add(G.box(pw, ph, d + 0.08, { base: true }), st, { at: [cx + dx, y0, cz], to: stH });
    b.add(G.box(pw + 0.04, 0.035, d + 0.12, { base: true }), stH, { at: [cx + dx, y0 + ph, cz] });
    const n = dx ? 2 : 4;
    for (let i = 0; i <= n; i++) b.add(G.box(0.03, ph - 0.26, 0.03, { base: true }), '#f6f2e6', { at: [cx + dx - pw / 2 + 0.04 + (i * (pw - 0.08)) / n, y0 + 0.25, zf + 0.05] });
    for (const yy of [0.4, 0.64]) windowRow(b, cx + dx, y0 + yy, zf + 0.04, 0, n, (pw - 0.08) / n, 0.05, 0.13, rng, 0.6);
    if (!dx) {
      b.add(G.prism(pw + 0.04, 0.13, d + 0.1), stH, { at: [cx, y0 + ph + 0.035, cz] });
      b.add(G.box(0.34, 0.03, 0.07), '#f6f2e6', { at: [cx, y0 + 0.31, zf + 0.08] });
      b.add(G.box(0.3, 0.012, 0.012), C.red, { at: [cx, y0 + 0.335, zf + 0.115], mat: 'paint' });
    }
  }
  // the Royal Standard
  b.add(G.cyl(0.006, 0.008, 0.3, 4, { base: true }), '#e8e8e8', { at: [cx, y0 + 1.0, cz], mat: 'metal' });
  b.add(G.box(0.14, 0.08, 0.006), '#c8102e', { at: [cx + 0.075, y0 + 1.25, cz], mat: 'paint' });
  b.add(G.box(0.07, 0.04, 0.008), C.gold, { at: [cx + 0.04, y0 + 1.27, cz], mat: 'paint' });
  b.add(G.box(0.07, 0.04, 0.008), '#1d3f94', { at: [cx + 0.11, y0 + 1.23, cz], mat: 'paint' });
  // forecourt, railings and gates
  b.add(G.box(w + 0.3, 0.008, 0.42, { base: true }), '#b59587', { at: [cx, y0 + 0.004, zf + 0.21] });
  b.add(G.box(w + 0.3, 0.09, 0.012, { base: true }), C.iron, { at: [cx, y0, zf + 0.42] });
  for (let i = 0; i <= 26; i++) b.add(G.box(0.012, 0.02, 0.014), C.gold, { at: [cx - (w + 0.3) / 2 + (i * (w + 0.3)) / 26, y0 + 0.1, zf + 0.42], mat: 'metal' });
  for (const dx of [-1.45, -0.3, 0.3, 1.45]) {
    b.add(G.box(0.07, 0.2, 0.07, { base: true }), stH, { at: [cx + dx, y0, zf + 0.42] });
    b.add(G.sphere(0.03, 6, 5), C.lamp, { at: [cx + dx, y0 + 0.24, zf + 0.42], mat: 'glow' });
  }
  // the Victoria Memorial on its red rond-point
  const mz = zf + 0.82;
  b.add(G.cyl(0.42, 0.42, 0.008, 20, { base: true }), '#a4544a', { at: [cx, y0 + 0.03, mz] });
  b.add(G.cyl(0.25, 0.27, 0.05, 16, { base: true }), '#e9e6de', { at: [cx, y0 + 0.035, mz] });
  b.add(G.cyl(0.16, 0.18, 0.08, 12, { base: true }), '#f4f2ec', { at: [cx, y0 + 0.085, mz] });
  b.add(G.cyl(0.06, 0.08, 0.28, 8, { base: true }), '#f4f2ec', { at: [cx, y0 + 0.165, mz] });
  for (let i = 0; i < 4; i++) b.add(G.sphere(0.04, 6, 5), '#e9e6de', { at: [cx + Math.sin(i * 1.571) * 0.11, y0 + 0.2, mz + Math.cos(i * 1.571) * 0.11] });
  b.add(G.cone(0.035, 0.12, 6, { base: true }), C.gold, { at: [cx, y0 + 0.445, mz], mat: 'metal' });
  b.add(G.sphere(0.022, 6, 5), C.gold, { at: [cx, y0 + 0.58, mz], mat: 'metal' });
  b.add(G.box(0.14, 0.05, 0.012), C.gold, { at: [cx, y0 + 0.54, mz], mat: 'metal' });
  pools.push([cx, y0 + 0.01, zf + 0.5, 2.4, 0.2]);
}

// Trafalgar Square: Nelson's Column and its lions, the fountains, the National Gallery
function trafalgar(b, pools, cx, rng) {
  const y0 = T;
  const st = '#c9c1ac';
  const stH = '#e4decb';
  b.add(G.box(3.7, 0.012, 2.3, { base: true }), '#aeaba2', { at: [cx, y0, -1.85] });
  for (let i = 0; i < 7; i++) b.add(G.box(3.6, 0.004, 0.02), '#8e8c85', { at: [cx, y0 + 0.014, -0.9 - i * 0.3] });
  // the column
  const kx = cx;
  const kz = -1.5;
  b.add(G.box(0.62, 0.05, 0.62, { base: true }), C.cope, { at: [kx, y0, kz] });
  b.add(G.box(0.48, 0.05, 0.48, { base: true }), C.graniteHi, { at: [kx, y0 + 0.05, kz] });
  b.add(G.box(0.3, 0.3, 0.3, { base: true }), '#a9a59a', { at: [kx, y0 + 0.1, kz], to: '#c9c5b9' });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    b.add(G.box(0.2, 0.18, 0.012), '#4a4a40', { at: [kx + Math.sin(a) * 0.152, y0 + 0.25, kz + Math.cos(a) * 0.152], rot: [0, a, 0], mat: 'metal' });
    // a lion couchant on each diagonal
    const d2 = a + Math.PI / 4;
    const lx = kx + Math.sin(d2) * 0.42;
    const lz = kz + Math.cos(d2) * 0.42;
    b.sub({ at: [lx, y0 + 0.05, lz], rot: [0, d2 - Math.PI / 2, 0] }, (p) => {
      p.add(G.box(0.28, 0.07, 0.12, { base: true }), C.graniteHi, {});
      p.add(G.box(0.2, 0.07, 0.085, { base: true }), '#2c2b28', { at: [-0.01, 0.07, 0], mat: 'metal' });
      p.add(G.sphere(0.05, 7, 5), '#2c2b28', { at: [0.1, 0.16, 0], mat: 'metal' });
      p.add(G.box(0.08, 0.03, 0.03), '#2c2b28', { at: [0.13, 0.085, 0.03], mat: 'metal' });
      p.add(G.box(0.08, 0.03, 0.03), '#2c2b28', { at: [0.13, 0.085, -0.03], mat: 'metal' });
    });
  }
  b.add(G.box(0.34, 0.03, 0.34, { base: true }), C.cope, { at: [kx, y0 + 0.4, kz] });
  b.add(G.cyl(0.046, 0.062, 1.86, 10, { base: true }), '#a9a59a', { at: [kx, y0 + 0.43, kz], to: '#d6d2c6', mat: 'flat' });
  b.add(G.cyl(0.085, 0.05, 0.08, 8, { base: true }), '#5a5647', { at: [kx, y0 + 2.29, kz], mat: 'metal' });
  b.add(G.box(0.2, 0.025, 0.2, { base: true }), '#c9c5b9', { at: [kx, y0 + 2.37, kz] });
  b.add(G.cyl(0.035, 0.035, 0.05, 8, { base: true }), '#c9c5b9', { at: [kx, y0 + 2.395, kz] });
  b.add(G.cyl(0.024, 0.036, 0.17, 6, { base: true }), '#8f8a7c', { at: [kx, y0 + 2.445, kz] });
  b.add(G.sphere(0.028, 6, 5), '#8f8a7c', { at: [kx, y0 + 2.64, kz] });
  b.add(G.box(0.08, 0.016, 0.03), '#6f6a5e', { at: [kx, y0 + 2.67, kz] });
  // fountains
  for (const fx of [cx - 1.05, cx + 1.05]) {
    b.add(G.cyl(0.36, 0.38, 0.06, 16, { base: true }), stH, { at: [fx, y0, -2.0] });
    b.add(G.cyl(0.32, 0.32, 0.062, 16, { base: true }), '#7fa6ac', { at: [fx, y0, -2.0], mat: 'paint' });
    b.add(G.cyl(0.045, 0.07, 0.14, 8, { base: true }), stH, { at: [fx, y0 + 0.06, -2.0] });
    b.add(G.cyl(0.15, 0.04, 0.035, 10, { base: true }), stH, { at: [fx, y0 + 0.2, -2.0] });
    b.add(G.cone(0.03, 0.2, 6, { base: true }), '#eef6f8', { at: [fx, y0 + 0.23, -2.0], mat: 'glow' });
  }
  // the north terrace and its balustrade
  b.add(G.box(3.7, 0.07, 0.3, { base: true }), st, { at: [cx, y0, -2.98] });
  b.add(G.box(3.7, 0.05, 0.04, { base: true }), stH, { at: [cx, y0 + 0.07, -2.86] });
  statue(b, cx - 1.6, y0, -0.95, { rider: true });
  statue(b, cx + 1.6, y0, -0.95, { rider: true });
  // the National Gallery
  const zf = -3.25;
  const gw = 3.4;
  const gd = 0.7;
  const gz = zf - gd / 2;
  b.add(G.box(gw, 0.62, gd, { base: true }), st, { at: [cx, y0, gz], to: stH });
  b.add(G.box(gw + 0.04, 0.035, gd + 0.04, { base: true }), stH, { at: [cx, y0 + 0.62, gz] });
  b.add(G.box(gw - 0.1, 0.03, gd - 0.1, { base: true }), '#8f989c', { at: [cx, y0 + 0.655, gz] });
  for (const k of [-1, 1]) b.add(G.box(1.0, 0.05, 0.22, { base: true }), '#b9cdd6', { at: [cx + k * 0.95, y0 + 0.66, gz], mat: 'glass' });
  for (const yy of [0.2, 0.44]) windowRow(b, cx, y0 + yy, zf, 0, 22, 0.145, 0.06, 0.13, rng, 0.35);
  b.add(G.box(1.3, 0.09, 0.34, { base: true }), stH, { at: [cx, y0, zf + 0.13] });
  for (let i = 0; i < 8; i++) b.add(G.cyl(0.028, 0.032, 0.5, 6, { base: true }), '#f6f2e6', { at: [cx - 0.56 + i * 0.16, y0 + 0.09, zf + 0.2] });
  b.add(G.box(1.28, 0.05, 0.3), stH, { at: [cx, y0 + 0.615, zf + 0.12] });
  b.add(G.prism(1.3, 0.18, 0.3), stH, { at: [cx, y0 + 0.64, zf + 0.12] });
  b.add(G.cyl(0.2, 0.21, 0.18, 12, { base: true }), stH, { at: [cx, y0 + 0.66, gz] });
  b.add(G.dome(0.2, 12, 6), C.lead, { at: [cx, y0 + 0.84, gz], to: C.leadHi });
  b.add(G.cyl(0.03, 0.035, 0.08, 6, { base: true }), stH, { at: [cx, y0 + 1.03, gz] });
  for (const k of [-1, 1]) {
    b.add(G.box(0.42, 0.72, gd + 0.06, { base: true }), st, { at: [cx + k * 1.5, y0, gz], to: stH });
    b.add(G.box(0.46, 0.035, gd + 0.1, { base: true }), stH, { at: [cx + k * 1.5, y0 + 0.72, gz] });
    b.add(G.cyl(0.08, 0.085, 0.12, 8, { base: true }), stH, { at: [cx + k * 1.5, y0 + 0.75, gz] });
    b.add(G.dome(0.085, 8, 5), C.lead, { at: [cx + k * 1.5, y0 + 0.87, gz], to: C.leadHi });
  }
  pools.push([cx, y0 + 0.01, zf + 0.5, 2.6, 0.2], [cx, y0 + 0.02, kz, 1.6, 0.1]);
}

// ---------- the City ----------

function sparkle(b, x, y, z, w, h, n, rng) {
  for (let i = 0; i < n; i++) {
    b.add(G.box(0.03 + rng() * 0.05, 0.016, 0.004), rng() < 0.7 ? '#ffe2a6' : '#d9efff', { at: [x + (rng() - 0.5) * w, y + rng() * h, z], mat: 'glow' });
  }
}

function gherkin(b, x, z, h = 2.4) {
  const y0 = T;
  const R = 0.3;
  const rad = (k) => (k < 0.38 ? R * (0.8 + 0.2 * Math.sin((k / 0.38) * (Math.PI / 2))) : R * Math.sqrt(Math.max(0, 1 - ((k - 0.38) / 0.62) ** 2)));
  const prof = [];
  for (let i = 0; i <= 16; i++) prof.push([Math.max(0.001, rad(i / 16)), (i / 16) * h]);
  b.add(G.lathe(prof, 16), '#1f3f4c', { at: [x, y0, z], to: '#6c9aa6', mat: 'glass' });
  for (let j = 0; j < 6; j++) {
    for (const dir of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const k = (i / 14) * 0.97;
        const a = dir * k * Math.PI * 1.9 + (j * Math.PI) / 3;
        pts.push([x + Math.sin(a) * (rad(k) + 0.004), y0 + k * h, z + Math.cos(a) * (rad(k) + 0.004)]);
      }
      b.add(G.tube(pts, 0.007, 28, 3), dir > 0 ? '#e3ecee' : '#9fb9c0', { mat: 'paint' });
    }
  }
  b.add(G.cyl(0.26, 0.28, 0.05, 16, { base: true }), '#d9dcdc', { at: [x, y0, z] });
}

function shard(b, x, z, h = 3.1) {
  const y0 = T;
  const hb = h * 0.93;
  b.add(G.box(0.95, 0.16, 0.8, { base: true }), '#a9b0b3', { at: [x + 0.05, y0, z], to: '#c9d0d2' });
  b.add(frustum(0.1, 0.66, hb), '#6f94b2', { at: [x, y0 + 0.1, z], to: '#e6f2f8', mat: 'paint' });
  for (let i = 1; i < 12; i++) {
    const k = i / 12;
    const w = 0.66 + (0.1 - 0.66) * k + 0.004;
    b.add(G.box(w, 0.007, w), '#587a94', { at: [x, y0 + 0.1 + k * hb, z] });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    b.add(G.cone(0.05, 0.42 + (i % 2) * 0.12, 3, { base: true }), '#d5e6f0', { at: [x + Math.sin(a) * 0.035, y0 + 0.1 + hb - 0.22, z + Math.cos(a) * 0.035], rot: [0, a, 0], mat: 'glass' });
  }
  for (const k of [0.34, 0.52, 0.7, 0.84]) {
    const w = 0.66 + (0.1 - 0.66) * k;
    b.add(G.box(w * 0.7, 0.014, 0.004), '#ffe2a6', { at: [x - w * 0.1, y0 + 0.1 + k * hb + 0.03, z + w / 2 + 0.004], rot: [-0.09, 0, 0], mat: 'glow' });
  }
}

function cheesegrater(b, x, z, h = 2.55) {
  const y0 = T;
  b.add(G.extrude([[-0.22, 0], [0.27, 0], [-0.08, h], [-0.22, h]], 0.44), '#6f93ad', { at: [x, y0, z], rot: [0, -Math.PI / 2, 0], to: '#d6e7f1', mat: 'paint' });
  b.add(G.box(0.34, h * 0.99, 0.1, { base: true }), '#d9a23a', { at: [x, y0, z - 0.27], to: '#efc25c', mat: 'paint' });
  // the megaframe on the raking front
  const ang = Math.atan2(0.35, h);
  for (const dx of [-0.22, 0, 0.22]) strut(b, [x + dx, y0, z + 0.275], [x + dx, y0 + h, z - 0.075], 0.011, '#eef2f4', { mat: 'paint', seg: 4 });
  for (let i = 1; i < 7; i++) {
    const k = i / 7;
    b.add(G.box(0.45, 0.012, 0.012), '#eef2f4', { at: [x, y0 + k * h, z + 0.275 - k * 0.35 + 0.004], rot: [ang, 0, 0], mat: 'paint' });
  }
}

function walkie(b, x, z, h = 1.9, rng) {
  const y0 = T;
  b.add(G.extrude([[-0.24, 0], [0.24, 0], [0.35, h * 0.8], [0.32, h], [-0.32, h], [-0.35, h * 0.8]], 0.46), '#8aa3b5', { at: [x, y0, z], to: '#e2edf2', mat: 'paint' });
  for (let i = -3; i <= 3; i++) b.add(G.box(0.012, h * 0.84, 0.012, { base: true }), '#f1f4f5', { at: [x + i * 0.075, y0 + 0.02, z + 0.232], mat: 'paint' });
  b.add(G.box(0.6, 0.13, 0.47), '#2b3943', { at: [x, y0 + h * 0.9, z], mat: 'glass' });
  b.add(G.box(0.5, 0.02, 0.006), '#ffe2a6', { at: [x, y0 + h * 0.9, z + 0.238], mat: 'glow' });
  sparkle(b, x, y0 + 0.2, z + 0.234, 0.4, h * 0.6, 7, rng);
}

function bishopsgate(b, x, z, h = 2.4, rng) {
  const y0 = T;
  b.add(G.box(0.6, h, 0.5, { base: true }), '#7d9cb5', { at: [x, y0, z], to: '#dcebf4', mat: 'paint' });
  b.add(G.box(0.3, h * 0.93, 0.56, { base: true }), '#6c8ca6', { at: [x - 0.2, y0, z], to: '#cfe0eb', mat: 'paint' });
  b.add(G.box(0.22, h * 0.86, 0.54, { base: true }), '#8eabc1', { at: [x + 0.24, y0, z], to: '#e9f3f8', mat: 'paint' });
  b.add(G.box(0.4, 0.06, 0.3, { base: true }), '#7e8f9b', { at: [x, y0 + h, z] });
  for (let i = 1; i < 9; i++) b.add(G.box(0.61, 0.006, 0.57), '#5f7f99', { at: [x, y0 + (i / 9) * h, z] });
  sparkle(b, x, y0 + 0.2, z + 0.284, 0.5, h * 0.75, 9, rng);
}

function tower42(b, x, z, h = 1.75, rng) {
  const y0 = T;
  b.add(G.cyl(0.19, 0.19, h, 6, { base: true }), '#39424d', { at: [x, y0, z], to: '#6d7884', mat: 'glass' });
  b.add(G.cyl(0.13, 0.13, 0.1, 6, { base: true }), '#2c343d', { at: [x, y0 + h, z] });
  b.add(G.cyl(0.195, 0.195, 0.03, 6, { base: true }), '#ffe2a6', { at: [x, y0 + h - 0.08, z], mat: 'glow' });
  sparkle(b, x, y0 + 0.2, z + 0.168, 0.2, h * 0.7, 5, rng);
}

function btTower(b, x, z) {
  const y0 = T;
  b.add(G.box(0.5, 0.3, 0.4, { base: true }), '#a9a59a', { at: [x, y0, z], to: '#c5c1b6' });
  b.add(G.cyl(0.085, 0.095, 1.36, 12, { base: true }), '#8fa3a8', { at: [x, y0 + 0.3, z], to: '#cfdcdf', mat: 'glass' });
  for (let i = 0; i < 4; i++) b.add(G.cyl(0.15, 0.15, 0.045, 12, { base: true }), '#c9cdc9', { at: [x, y0 + 1.3 + i * 0.085, z] });
  b.add(G.cyl(0.13, 0.13, 0.18, 12, { base: true }), '#6f8289', { at: [x, y0 + 1.64, z], mat: 'glass' });
  b.add(G.cyl(0.135, 0.135, 0.05, 12, { base: true }), '#8fd8ff', { at: [x, y0 + 1.82, z], mat: 'glow' });
  b.add(G.cyl(0.1, 0.12, 0.1, 12, { base: true }), '#c9cdc9', { at: [x, y0 + 1.87, z] });
  b.add(G.cyl(0.008, 0.012, 0.26, 5, { base: true }), '#d9dcdf', { at: [x, y0 + 1.97, z], mat: 'metal' });
  b.add(G.sphere(0.018, 6, 4), '#ff5a4a', { at: [x, y0 + 2.24, z], mat: 'glow' });
}

// ---------- the playing field: bridges, boats, paint ----------

const P = PAVE_H;
const WY = WATER_H;

// small dark or lit windows in a row on a wall facing the camera
function winF(b, cx, y, z, n, pitch, w, h, rng) {
  for (let i = 0; i < n; i++) {
    const on = rng() < 0.5;
    b.add(G.box(w, h, 0.01), on ? C.warm : '#2b323c', { at: [cx + (i - (n - 1) / 2) * pitch, y, z], mat: on ? 'glow' : 'matte' });
  }
}

// the free water either side of a bridge, as far as the next bridge
function bridgeGaps(ctx, f, box) {
  let left = 99;
  let right = 99;
  for (const o of ctx.game.features) {
    if (o === f || o.type !== 'bridge') continue;
    const ob = ctx.box(o);
    if (ob.x1 <= box.x0) left = Math.min(left, box.x0 - ob.x1);
    if (ob.x0 >= box.x1) right = Math.min(right, ob.x0 - box.x1);
  }
  return [left, right];
}
// Tower Bridge, the right way round: the road runs through both towers, which
// stand on piers in the river one behind the other; the high-level walkways
// join their tops along the road, and the pale blue suspension chains sweep
// down from each tower to the bank. Everything stays inside the footprint.

// One Gothic tower in its own frame: the road passes through it along z, the
// deck is at y = 0. X is the half-width, ai the half-width of the archway, tz
// the depth. Low side wings with corner turrets flank a taller middle that
// carries the steep slate roof, so the skyline bristles like the real towers'.
function tbTower(p, X, ai, tz, rng) {
  const HS = 1.2; // eaves of the side wings
  const cw = 0.46; // half-width of the middle
  const HC = 1.46; // eaves of the middle
  const AH = 0.96; // the crown of the archway
  const spring = 0.58;
  const lw = X - ai;
  const zf = tz / 2;
  // the body, with the pointed archway the road passes through
  const arch = [];
  for (let i = 0; i <= 8; i++) {
    const k = i / 8;
    arch.push([-ai * Math.cos((k * Math.PI) / 2) ** 0.8, spring + (AH - spring) * Math.sin((k * Math.PI) / 2)]);
  }
  const outline = [
    [-X, 0], [-ai, 0], ...arch, ...arch.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [ai, 0], [X, 0],
    [X, HS], [cw, HS], [cw, HC], [-cw, HC], [-cw, HS], [-X, HS],
  ];
  p.add(G.extrude(outline, tz, { curveSegments: 4 }), C.tb, { to: C.tbHi });
  // a moulded hood round the archway on the face towards the camera
  const hood = [];
  for (let i = 0; i <= 8; i++) {
    const k = i / 8;
    hood.push([-(ai + 0.04) * Math.cos((k * Math.PI) / 2) ** 0.8, spring + (AH + 0.05 - spring) * Math.sin((k * Math.PI) / 2)]);
  }
  const mirror = (pts) => [...pts, ...pts.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  p.add(G.extrude([...mirror(hood), ...mirror(arch).reverse()], 0.02, { curveSegments: 4 }), C.tbHi, { at: [0, 0, zf + 0.008] });
  for (const s of [-1, 1]) {
    const lx = s * (ai + lw / 2);
    // plinth and string courses on the legs
    p.add(G.box(lw + 0.04, 0.1, tz + 0.04, { base: true }), C.tbDk, { at: [lx, 0, 0], to: C.tb });
    for (const y of [0.4, spring]) p.add(G.box(lw + 0.025, 0.02, tz + 0.025), C.tbHi, { at: [lx, y, 0] });
    // lancet windows on the face towards the camera
    for (const [y, h] of [[0.13, 0.2], [0.66, 0.36]]) {
      const on = rng() < 0.45;
      p.add(G.extrude(archPts(0.07, h), 0.01), on ? C.warm : '#39424e', { at: [lx, y, zf + 0.004], mat: on ? 'glow' : 'matte' });
    }
    // the side wing's roof, and a dormer in it
    const wx = s * (X + cw) / 2;
    p.add(G.box(X - cw + 0.05, 0.045, tz + 0.05, { base: true }), C.tbHi, { at: [wx, HS, 0] });
    p.add(G.prism(tz - 0.02, 0.2, X - cw), C.slate, { at: [wx, HS + 0.045, 0], rot: [0, Math.PI / 2, 0], to: C.slateHi });
    p.add(G.box(X - cw, 0.012, 0.016), C.gold, { at: [wx, HS + 0.25, 0], mat: 'paint' });
  }
  // string course over the archway, and the tall window of the middle
  p.add(G.box(2 * X + 0.03, 0.024, tz + 0.03), C.tbHi, { at: [0, AH + 0.05, 0] });
  for (const x of [-0.24, 0, 0.24]) {
    const on = rng() < 0.5;
    p.add(G.extrude(archPts(0.09, 0.3), 0.01), on ? C.warm : '#39424e', { at: [x, AH + 0.12, zf + 0.004], mat: on ? 'glow' : 'matte' });
  }
  for (const x of [-0.6, 0.6]) {
    const on = rng() < 0.4;
    p.add(G.extrude(archPts(0.07, 0.12), 0.01), on ? C.warm : '#39424e', { at: [x, AH + 0.08, zf + 0.004], mat: on ? 'glow' : 'matte' });
  }
  // the middle's parapet, its steep hipped slate roof and the gilded flèche
  p.add(G.box(2 * cw + 0.05, 0.045, tz + 0.05, { base: true }), C.tbHi, { at: [0, HC, 0] });
  p.add(frustum(0.16, 2 * cw - 0.04, 0.46, (tz - 0.02) / (2 * cw - 0.04)), C.slate, { at: [0, HC + 0.045, 0], to: C.slateHi });
  p.add(G.box(0.18, 0.02, 0.06), C.gold, { at: [0, HC + 0.5, 0], mat: 'paint' });
  p.add(frustum(0.01, 0.1, 0.26), C.slate, { at: [0, HC + 0.51, 0], to: C.slateHi });
  p.add(G.cyl(0.006, 0.01, 0.12, 5, { base: true }), C.gold, { at: [0, HC + 0.76, 0], mat: 'paint' });
  p.add(G.sphere(0.018, 6, 5), C.gold, { at: [0, HC + 0.86, 0], mat: 'paint' });
  // pinnacled turrets: four at the corners, two more flanking the middle
  const turret = (x, z, y0, h, r) => {
    p.add(G.cyl(r, r + 0.008, h, 8, { base: true }), C.tb, { at: [x, y0, z], to: C.tbHi });
    for (const y of [0.4, spring]) if (y > y0) p.add(G.cyl(r + 0.01, r + 0.01, 0.02, 8), C.tbHi, { at: [x, y, z] });
    p.add(G.cyl(r + 0.014, r + 0.014, 0.03, 8), C.tbHi, { at: [x, y0 + h, z] });
    p.add(G.cone(r + 0.006, 0.3, 8, { base: true }), C.slate, { at: [x, y0 + h + 0.015, z], to: C.slateHi });
    p.add(G.cyl(0.004, 0.007, 0.07, 4, { base: true }), C.gold, { at: [x, y0 + h + 0.3, z], mat: 'paint' });
    p.add(G.sphere(0.015, 5, 4), C.gold, { at: [x, y0 + h + 0.37, z], mat: 'paint' });
  };
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) turret(sx * (X - 0.01), sz * (zf - 0.01), 0, HS + 0.16, 0.056);
    turret(sx * cw, zf - 0.01, AH + 0.05, HC - AH + 0.1, 0.042);
  }
}

// A baked group whose materials can fade, so that what stands over the walker
// can be seen through. Only matte, paint and glow are used, to keep the cost to
// three draw calls a group.
function fadeGroup(bake) {
  const object = bake.build();
  const mats = [];
  const meshes = [];
  object.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    o.material.transparent = true;
    mats.push(o.material);
    meshes.push(o);
  });
  return { object, mats, meshes, k: 1, casts: meshes.map((m) => m.castShadow) };
}

function setFade(g, k) {
  if (g.k === k) return;
  g.k = k;
  for (let i = 0; i < g.mats.length; i++) {
    g.mats[i].opacity = k;
    g.mats[i].depthWrite = k > 0.99;
  }
  for (let i = 0; i < g.meshes.length; i++) g.meshes[i].castShadow = g.casts[i] && k > 0.6;
}

const FADE_TO = 0.25;
const FADE_TIME = 0.2;

function towerBridge(b, box, f, game) {
  const { x0, x1, z0, z1 } = box;
  const cx = (x0 + x1) / 2;
  const zc = (z0 + z1) / 2;
  const len = z1 - z0;
  const w = x1 - x0;
  const hw = w / 2;
  const rng = mulberry(77);
  const tar = '#5b5f66';
  const ai = hw + 0.07; // the archways clear the railings
  const X = ai + 0.22;
  const tz = 0.32;
  const zF = z0 + len * 0.27; // the far tower
  const zN = z1 - len * 0.27; // the near tower
  const xs = ai + 0.11; // the plane of the walkways and chains, over the legs
  // ----- what never hides the walker: deck, railings, piers, abutments -----
  // the deck: a strip outside the railings carries the chains' hangers
  b.add(G.box(2 * xs + 0.06, 0.07, len + 0.02), tar, { at: [cx, P - 0.037, zc] });
  for (const s of [-1, 1]) {
    b.add(G.box(0.3, 0.006, len), '#b4b1a8', { at: [cx + s * (hw - 0.15), P + 0.003, zc] });
    b.add(G.box(xs - hw + 0.03, 0.004, len), '#9c9a94', { at: [cx + s * (hw + (xs - hw) / 2), P + 0.002, zc] });
    b.add(G.box(0.04, 0.16, len), C.blue, { at: [cx + s * (xs + 0.03), P - 0.07, zc], to: C.blueHi, mat: 'paint' });
  }
  for (let z = z0 + 0.25; z < z1 - 0.2; z += 0.5) b.add(G.box(0.04, 0.004, 0.24), '#e9e6da', { at: [cx, P + 0.002, z] });
  // the bascules between the towers: a darker deck, with the joint across the middle and at the pivots
  const zb0 = zF + tz / 2;
  const zb1 = zN - tz / 2;
  b.add(G.box(w - 0.6, 0.003, zb1 - zb0), '#50545b', { at: [cx, P + 0.0015, (zb0 + zb1) / 2] });
  for (const z of [zc, zb0 + 0.015, zb1 - 0.015]) b.add(G.box(w + 0.02, 0.006, z === zc ? 0.018 : 0.012), '#25272b', { at: [cx, P + 0.003, z] });
  // blue and white railings, the whole length
  for (const s of [-1, 1]) {
    const x = cx + s * (hw + 0.03);
    b.add(G.box(0.022, 0.02, len), C.white, { at: [x, P + 0.125, zc], mat: 'paint' });
    b.add(G.box(0.016, 0.014, len), C.blue, { at: [x, P + 0.065, zc], mat: 'paint' });
    const n = Math.max(4, Math.round(len / 0.2));
    for (let i = 0; i <= n; i++) b.add(G.box(0.018, 0.125, 0.018, { base: true }), C.blue, { at: [x, P, z0 + (len * i) / n], mat: 'paint' });
  }
  // the river piers with pointed cutwaters, upstream and downstream
  const L = X + 0.32;
  const pd = tz + 0.22;
  const pier = [[-L, 0], [-L + 0.26, -pd / 2], [L - 0.26, -pd / 2], [L, 0], [L - 0.26, pd / 2], [-L + 0.26, pd / 2]];
  const ph = P - 0.08 - (WY - 0.04);
  for (const z of [zF, zN]) {
    b.add(G.extrude(pier, ph), C.tbDk, { at: [cx, WY - 0.04 + ph / 2, z], rot: [-Math.PI / 2, 0, 0], to: C.tb });
    b.add(G.extrude(pier.map(([x, y]) => [x * 1.01, y * 1.06]), 0.03), C.tbHi, { at: [cx, P - 0.08, z], rot: [-Math.PI / 2, 0, 0] });
  }
  // the abutment turrets at either bank, where the chains come down
  for (const z of [z0 + 0.1, z1 - 0.1]) {
    for (const s of [-1, 1]) {
      const ax = cx + s * xs;
      b.add(G.box(0.2, P + 0.28 - WY, 0.18, { base: true }), C.tb, { at: [ax, WY, z], to: C.tbHi });
      b.add(G.box(0.23, 0.03, 0.21, { base: true }), C.tbHi, { at: [ax, P + 0.27, z] });
      b.add(frustum(0.04, 0.2, 0.16, 0.9), C.slate, { at: [ax, P + 0.3, z], to: C.slateHi });
      b.add(G.sphere(0.014, 5, 4), C.gold, { at: [ax, P + 0.475, z], mat: 'paint' });
    }
  }

  // ----- what can stand between the camera and the walker: it fades -----
  const far = new Bake();
  const near = new Bake();
  far.sub({ at: [cx, P, zF] }, (p) => tbTower(p, X, ai, tz, rng));
  near.sub({ at: [cx, P, zN] }, (p) => tbTower(p, X, ai, tz, rng));
  // the two high-level walkways, open lattice girders along the road
  const wy0 = P + 1.08;
  const wy1 = P + 1.26;
  const wl = zb1 - zb0;
  for (const s of [-1, 1]) {
    const x = cx + s * xs;
    near.add(G.box(0.15, 0.02, wl), C.blueHi, { at: [x, wy0, (zb0 + zb1) / 2], mat: 'paint' });
    near.add(G.box(0.16, 0.02, wl), C.blue, { at: [x, wy1, (zb0 + zb1) / 2], mat: 'paint' });
    for (const e of [-1, 1]) {
      const xe = x + e * 0.07;
      near.add(G.box(0.022, 0.026, wl), C.blue, { at: [xe, wy0 + 0.01, (zb0 + zb1) / 2], mat: 'paint' });
      near.add(G.box(0.022, 0.026, wl), C.blue, { at: [xe, wy1 - 0.01, (zb0 + zb1) / 2], mat: 'paint' });
      const n = Math.max(4, Math.round(wl / 0.13));
      for (let i = 0; i < n; i++) {
        const za = zb0 + (wl * i) / n;
        const zb = zb0 + (wl * (i + 1)) / n;
        strut(near, [xe, wy0 + 0.01, za], [xe, wy1 - 0.01, zb], 0.0065, C.white, { mat: 'paint', seg: 4 });
        strut(near, [xe, wy1 - 0.01, za], [xe, wy0 + 0.01, zb], 0.0065, C.white, { mat: 'paint', seg: 4 });
      }
    }
    // curved brackets under the walkways at the tower faces
    for (const [zt, dz] of [[zb0, 1], [zb1, -1]]) {
      near.add(G.tube([[x, wy0 - 0.3, zt], [x, wy0 - 0.12, zt + dz * 0.03], [x, wy0 - 0.01, zt + dz * 0.2]], 0.012, 8, 4), C.blue, { mat: 'paint' });
    }
  }
  // the suspension chains: from each tower down to its bank, with hangers to the deck
  const chain = (bk, zT, zA) => {
    for (const s of [-1, 1]) {
      const x = cx + s * xs;
      const up = [];
      const lo = [];
      const n = 7;
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        const q = (1 - k) ** 1.7;
        const z = zT + (zA - zT) * k;
        up.push([x, P + 0.3 + 0.74 * q, z]);
        lo.push([x, P + 0.2 + 0.58 * q, z]);
      }
      bk.add(G.tube(up, 0.022, 16, 6), C.blue, { to: C.blueHi, mat: 'paint' });
      bk.add(G.tube(lo, 0.016, 16, 5), C.blue, { to: C.blueHi, mat: 'paint' });
      for (let i = 0; i < n; i++) {
        strut(bk, up[i], lo[i + 1], 0.005, C.white, { mat: 'paint', seg: 4 });
        if (i > 0) strut(bk, lo[i], [x, P + 0.02, lo[i][2]], 0.005, C.white, { mat: 'paint', seg: 4 });
      }
    }
  };
  chain(far, zF - tz / 2, z0 + 0.1);
  chain(near, zN + tz / 2, z1 - 0.1);

  const object = new THREE.Group();
  object.name = 'london-tower-bridge';
  const gFar = fadeGroup(far);
  const gNear = fadeGroup(near);
  object.add(gFar.object, gNear.object);

  // which cells put the walker behind a tower or under the walkways
  const inCols = (c) => c >= f.c0 - 1 && c <= f.c1 + 1;
  const hides = (lo, hi) => {
    const p = game.player;
    if (game.demo) return false;
    if (inCols(p.col) && p.row >= lo && p.row <= hi) return true;
    return p.hop > 0 && inCols(p.fc) && p.fr >= lo && p.fr <= hi;
  };
  const ease = (g, want, dt) => {
    if (!(dt > 0)) {
      setFade(g, want);
      return;
    }
    const step = ((1 - FADE_TO) * dt) / FADE_TIME;
    setFade(g, g.k < want ? Math.min(want, g.k + step) : Math.max(want, g.k - step));
  };
  return {
    object,
    update(t, dt) {
      ease(gNear, hides(f.r0 - 1, f.r1) ? FADE_TO : 1, dt);
      ease(gFar, hides(f.r0 - 1, f.r0 - 1) ? FADE_TO : 1, dt);
    },
  };
}

// a slender Gothic lamp standard with three globes
function bridgeLamp(b, x, y, z) {
  b.add(G.cyl(0.012, 0.02, 0.34, 6, { base: true }), '#2c4a33', { at: [x, y, z], mat: 'paint' });
  b.add(G.box(0.15, 0.012, 0.012), '#2c4a33', { at: [x, y + 0.3, z], mat: 'paint' });
  for (const [dx, dy] of [[-0.075, 0.34], [0.075, 0.34], [0, 0.4]]) b.add(G.sphere(0.03, 6, 5), C.lamp, { at: [x + dx, y + dy, z], mat: 'glow' });
}

// Westminster Bridge: low elliptical arches of green-painted iron on granite piers
function westminsterBridge(b, box) {
  const { x0, x1, z0, z1 } = box;
  const cx = (x0 + x1) / 2;
  const zc = (z0 + z1) / 2;
  const len = z1 - z0;
  const w = x1 - x0;
  const G1 = '#3f6e4a';
  const G2 = '#76a876';
  const ST = '#aeaca3';
  const STH = '#d6d3c8';
  b.add(G.box(w + 0.12, 0.05, len + 0.02), '#62666c', { at: [cx, P - 0.027, zc] });
  for (const s of [-1, 1]) {
    b.add(G.box(0.3, 0.006, len), '#c2beb3', { at: [cx + s * (w / 2 - 0.15), P + 0.003, zc] });
    b.add(G.box(0.014, 0.007, len), '#e9e6da', { at: [cx + s * (w / 2 - 0.31), P + 0.0035, zc] });
  }
  for (let z = z0 + 0.25; z < z1 - 0.2; z += 0.5) b.add(G.box(0.04, 0.004, 0.24), '#e9e6da', { at: [cx, P + 0.002, z] });
  const arches = 3;
  const span = len / arches;
  const yS = WY + 0.03 - (P - 0.05); // springing of the arches, below the top of the spandrel
  for (const s of [-1, 1]) {
    const xe = cx + s * (w / 2 + 0.06);
    // open iron parapet
    b.add(G.box(0.11, 0.014, len), G1, { at: [xe - s * 0.045, P + 0.007, zc], mat: 'paint' });
    b.add(G.box(0.05, 0.05, len), G1, { at: [xe - s * 0.03, P + 0.025, zc], mat: 'paint' });
    b.add(G.box(0.055, 0.022, len), G2, { at: [xe - s * 0.03, P + 0.13, zc], mat: 'paint' });
    const n = Math.round(len / 0.2);
    for (let i = 0; i <= n; i++) b.add(G.box(0.022, 0.09, 0.022), G1, { at: [xe - s * 0.03, P + 0.085, z0 + (len * i) / n], mat: 'paint' });
    // the arch ribs and their spandrels
    for (let i = 0; i < arches; i++) {
      const zm = z0 + (i + 0.5) * span;
      const a = span / 2 - 0.09;
      const pts = [[-span / 2 + 0.02, 0], [span / 2 - 0.02, 0], [span / 2 - 0.02, yS], [a, yS]];
      for (let k = 1; k < 10; k++) {
        const t = (k / 10) * Math.PI;
        pts.push([a * Math.cos(t), yS + (-yS - 0.07) * Math.sin(t)]);
      }
      pts.push([-a, yS], [-span / 2 + 0.02, yS]);
      // the plates lean outwards, so that the arches can be seen from above
      const plate = G.extrude(pts, 0.04);
      plate.rotateX(s * 0.62);
      b.add(plate, G1, { at: [xe, P - 0.05, zm], rot: [0, -Math.PI / 2, 0], to: G2, mat: 'paint' });
      for (const e of [-1, 1]) b.add(G.box(0.03, 0.012, 0.06), C.gold, { at: [xe + s * 0.07, P - 0.1, zm + e * (span / 2 - 0.1)], rot: [0, 0, -s * 0.95], mat: 'paint' });
    }
    bridgeLamp(b, xe + s * 0.05, P - 0.02, z0 + 0.06);
    bridgeLamp(b, xe + s * 0.05, P - 0.02, z1 - 0.06);
  }
  // granite piers with pointed cutwaters, each carrying a lamp
  for (let i = 1; i < arches; i++) {
    const z = z0 + i * span;
    const top = P - 0.08;
    const bot = WY - 0.04;
    b.add(G.box(w + 0.2, top - bot, 0.17), ST, { at: [cx, (top + bot) / 2, z], to: STH });
    for (const s of [-1, 1]) {
      const xc = cx + s * (w / 2 + 0.1);
      const hgt = P - 0.02 - bot;
      const tri = s > 0 ? [[0, -0.085], [0.34, 0], [0, 0.085]] : [[0, 0.085], [-0.34, 0], [0, -0.085]];
      b.add(G.extrude(tri, hgt), ST, { at: [xc, bot + hgt / 2, z], rot: [-Math.PI / 2, 0, 0], to: STH });
      b.add(G.cyl(0.07, 0.085, 0.05, 8, { base: true }), STH, { at: [xc + s * 0.08, P - 0.02, z] });
      bridgeLamp(b, xc + s * 0.08, P + 0.03, z);
    }
  }
}

// The Millennium Bridge: a slim blade of steel and aluminium, its cables held
// low beside the deck on two Y-shaped piers. `reach` (0.5 to 1) draws the cable
// wings in when another bridge stands close by.
function millenniumBridge(b, box, reach = 1) {
  const { x0, x1, z0, z1 } = box;
  const cx = (x0 + x1) / 2;
  const zc = (z0 + z1) / 2;
  const len = z1 - z0;
  const w = x1 - x0;
  const AL = '#c9d0d4';
  const ST = '#e6ebee';
  const DK = '#8a949a';
  b.add(G.box(w - 0.04, 0.03, len + 0.02), AL, { at: [cx, P - 0.017, zc], mat: 'paint' });
  for (const s of [-1, 1]) b.add(G.box(0.05, 0.014, len + 0.02), ST, { at: [cx + s * (w / 2 - 0.01), P - 0.012, zc], mat: 'paint' });
  const nl = Math.round(len / 0.125);
  for (let i = 1; i < nl; i++) b.add(G.box(w - 0.16, 0.003, 0.012), DK, { at: [cx, P + 0.0015, z0 + (len * i) / nl] });
  for (const s of [-1, 1]) {
    const x = cx + s * (w / 2 - 0.05);
    b.add(G.box(0.012, 0.012, len), ST, { at: [x, P + 0.11, zc], mat: 'paint' });
    const n = Math.round(len / 0.25);
    for (let i = 0; i <= n; i++) b.add(G.box(0.01, 0.11, 0.01, { base: true }), DK, { at: [x, P, z0 + (len * i) / n] });
  }
  // how high the cables ride above the deck, and how far out they stand, along the bridge
  const A = 0.3;
  const rise = (t) => {
    if (t < A) return 0.02 + 0.2 * (t / A) ** 1.4;
    if (t > 1 - A) return 0.02 + 0.2 * ((1 - t) / A) ** 1.4;
    const m = (t - 0.5) / (0.5 - A);
    return 0.22 - 0.26 * (1 - m * m);
  };
  const out = (t) => (0.1 + 0.22 * ((rise(t) + 0.04) / 0.26)) * reach;
  for (const t of [A, 1 - A]) {
    const z = z0 + len * t;
    const top = P - 0.14;
    b.add(G.cyl(0.07, 0.1, top - WY + 0.04, 10, { base: true }), '#b9bcba', { at: [cx, WY - 0.04, z], scale: [2, 1, 1], to: '#dcdfdd' });
    for (const s of [-1, 1]) strut(b, [cx + s * 0.1, top - 0.02, z], [cx + s * (w / 2 + 0.44 * reach), P + 0.2, z], 0.034, ST, { mat: 'paint', seg: 6, r1: 0.016 });
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const pts = [];
      for (let k = 0; k <= 20; k++) {
        const t = k / 20;
        pts.push([cx + s * (w / 2 + out(t) + i * 0.035 * reach), P + rise(t) - i * 0.012, z0 + len * t]);
      }
      b.add(G.tube(pts, 0.007, 40, 3), ST, { mat: 'paint' });
    }
  }
  const na = Math.round(len / 0.25);
  for (let i = 1; i < na; i++) {
    const t = i / na;
    const z = z0 + len * t;
    for (const s of [-1, 1]) strut(b, [cx + s * (w / 2 - 0.02), P - 0.02, z], [cx + s * (w / 2 + out(t) + 0.11 * reach), P + rise(t) - 0.03, z], 0.006, DK, { mat: 'paint', seg: 4 });
  }
}

// ---- boats, each built in its own frame: bow towards +x, keel on the water ----

function wake(p, x, w) {
  for (const s of [-1, 1]) p.add(G.box(0.5, 0.004, 0.03), '#c9dad6', { at: [x - 0.22, 0.004, s * (w / 2 + 0.05)], rot: [0, s * 0.2, 0], mat: 'paint' });
  p.add(G.box(0.3, 0.004, w * 0.7), '#b3c8c5', { at: [x - 0.14, 0.003, 0], mat: 'paint' });
}

// a Thames river bus
function clipper(p, v) {
  const hull = v % 2 ? '#17335f' : '#1c4d7a';
  const white = '#f1f3f2';
  for (const s of [-1, 1]) p.add(G.extrude([[-0.72, 0], [0.5, 0], [0.8, 0.09], [0.52, 0.1], [-0.72, 0.1]], 0.09), hull, { at: [0, -0.01, s * 0.11], mat: 'paint' });
  p.add(G.box(1.36, 0.03, 0.32), white, { at: [-0.06, 0.1, 0], mat: 'paint' });
  p.add(G.box(0.96, 0.1, 0.28, { base: true }), white, { at: [0, 0.11, 0], mat: 'paint' });
  for (const s of [-1, 1]) p.add(G.box(0.88, 0.05, 0.004), C.warm, { at: [0, 0.165, s * 0.142], mat: 'glow' });
  p.add(G.box(0.004, 0.05, 0.22), '#263445', { at: [0.482, 0.165, 0], mat: 'paint' });
  p.add(G.box(0.98, 0.014, 0.3, { base: true }), hull, { at: [-0.02, 0.21, 0], mat: 'paint' });
  p.add(G.box(0.2, 0.05, 0.2, { base: true }), white, { at: [0.3, 0.222, 0], mat: 'paint' });
  p.add(G.box(0.24, 0.012, 0.26, { base: true }), '#d7261e', { at: [-0.6, 0.115, 0], mat: 'paint' });
  wake(p, -0.75, 0.3);
}

function tug(p) {
  p.add(G.extrude([[-0.26, 0], [0.2, 0], [0.3, 0.1], [0.2, 0.11], [-0.26, 0.11]], 0.2, { bevel: 0.02 }), '#23262b', { at: [0, -0.01, 0], mat: 'paint' });
  p.add(G.box(0.5, 0.02, 0.2), '#a8322a', { at: [-0.02, 0.1, 0], mat: 'paint' });
  p.add(G.box(0.17, 0.1, 0.14, { base: true }), '#e9e2cf', { at: [0.02, 0.11, 0], mat: 'paint' });
  p.add(G.box(0.175, 0.035, 0.145), C.warm, { at: [0.02, 0.175, 0], mat: 'glow' });
  p.add(G.box(0.2, 0.012, 0.16, { base: true }), '#3a3f46', { at: [0.02, 0.21, 0], mat: 'paint' });
  p.add(G.cyl(0.03, 0.035, 0.1, 8, { base: true }), '#a8322a', { at: [-0.1, 0.11, 0], mat: 'paint' });
  p.add(G.cyl(0.032, 0.032, 0.02, 8, { base: true }), '#1b1d21', { at: [-0.1, 0.21, 0], mat: 'paint' });
  wake(p, -0.28, 0.2);
}

// a lighter: the flat Thames barge, laden with containers or gravel
function lighter(p, cargo) {
  p.add(G.extrude([[-0.4, 0], [0.34, 0], [0.42, 0.09], [-0.44, 0.09]], 0.3, { bevel: 0.015 }), '#5d4335', { at: [0, -0.01, 0], mat: 'paint' });
  p.add(G.box(0.74, 0.012, 0.24), '#3b2c25', { at: [0, 0.085, 0], mat: 'paint' });
  if (cargo) {
    for (let i = 0; i < 3; i++) p.add(G.box(0.2, 0.09, 0.2, { base: true }), ['#e2b53a', '#d9a02e', '#2f6f9a'][(i + cargo) % 3], { at: [-0.24 + i * 0.235, 0.085, 0], mat: 'paint' });
  } else {
    p.add(G.box(0.62, 0.05, 0.2, { base: true }), '#9a8f7c', { at: [0, 0.085, 0], mat: 'paint' });
    p.add(G.box(0.4, 0.03, 0.14, { base: true }), '#aba08c', { at: [0.02, 0.135, 0], mat: 'paint' });
  }
}

function launch(p, v) {
  const paint = v % 2 ? '#f1f3f2' : '#e9e2cf';
  p.add(G.extrude([[-0.24, 0], [0.16, 0], [0.3, 0.09], [0.16, 0.1], [-0.24, 0.1]], 0.16, { bevel: 0.02 }), paint, { at: [0, -0.01, 0], mat: 'paint' });
  p.add(G.box(0.48, 0.016, 0.165), v % 2 ? '#1d3f94' : '#7a1f24', { at: [-0.02, 0.085, 0], mat: 'paint' });
  p.add(G.box(0.18, 0.07, 0.12, { base: true }), paint, { at: [-0.02, 0.1, 0], mat: 'paint' });
  p.add(G.box(0.185, 0.03, 0.125), '#2b3a4a', { at: [-0.02, 0.145, 0], mat: 'paint' });
  wake(p, -0.26, 0.16);
}

// HMS Belfast, the museum cruiser moored above Tower Bridge
function belfast(p) {
  const g1 = '#86929a';
  const g2 = '#bcc6cb';
  const dk = '#56616a';
  p.add(G.extrude([[-1.1, 0], [0.9, 0], [1.18, 0.15], [0.92, 0.16], [-1.12, 0.16], [-1.16, 0.1]], 0.26, { bevel: 0.03 }), g1, { at: [0, -0.01, 0], to: g2, mat: 'paint' });
  for (const [x, wd] of [[-0.7, 0.3], [-0.1, 0.24], [0.5, 0.3]]) p.add(G.box(wd, 0.07, 0.004), dk, { at: [x, 0.09, 0.133], rot: [0, 0, 0.3], mat: 'paint' });
  p.add(G.box(2.0, 0.012, 0.22), '#8a7a62', { at: [-0.05, 0.158, 0] });
  p.add(G.box(0.7, 0.1, 0.19, { base: true }), g2, { at: [-0.05, 0.16, 0], mat: 'paint' });
  p.add(G.box(0.26, 0.1, 0.16, { base: true }), g2, { at: [0.22, 0.26, 0], mat: 'paint' });
  p.add(G.box(0.2, 0.06, 0.15, { base: true }), g1, { at: [-0.3, 0.26, 0], mat: 'paint' });
  p.add(G.box(0.27, 0.025, 0.004), C.warm, { at: [0.22, 0.32, 0.082], mat: 'glow' });
  for (const x of [0.0, -0.18]) {
    p.add(G.cyl(0.04, 0.045, 0.16, 8, { base: true }), g1, { at: [x, 0.26, 0], scale: [1.3, 1, 1], mat: 'paint' });
    p.add(G.cyl(0.042, 0.042, 0.02, 8, { base: true }), '#2c3136', { at: [x, 0.42, 0], scale: [1.3, 1, 1] });
  }
  for (const [x, dir, hi] of [[0.64, 1, 0], [0.46, 1, 1], [-0.6, -1, 1], [-0.78, -1, 0]]) {
    const y = hi ? 0.215 : 0.165;
    if (hi) p.add(G.box(0.14, 0.05, 0.16, { base: true }), g1, { at: [x, 0.165, 0], mat: 'paint' });
    p.add(G.box(0.13, 0.055, 0.13, { base: true }), g2, { at: [x, y, 0], mat: 'paint' });
    for (const dz of [-0.035, 0, 0.035]) p.add(G.cyl(0.007, 0.007, 0.13, 4), dk, { at: [x + dir * 0.12, y + 0.035, dz], rot: [0, 0, Math.PI / 2] });
  }
  for (const x of [0.12, -0.34]) {
    p.add(G.cyl(0.006, 0.01, 0.42, 5, { base: true }), dk, { at: [x, 0.3, 0] });
    p.add(G.box(0.012, 0.008, 0.16), dk, { at: [x, 0.6, 0] });
  }
  p.add(G.cyl(0.004, 0.004, 0.14, 4, { base: true }), dk, { at: [-1.12, 0.16, 0] });
  p.add(G.box(0.07, 0.045, 0.004), '#f1f1ee', { at: [-1.08, 0.275, 0] });
  p.add(G.box(0.07, 0.008, 0.006), '#c8102e', { at: [-1.08, 0.275, 0] });
}

// a slender London lamp post for the hedge
function fieldLamp(b, x, y, z) {
  b.add(G.cyl(0.03, 0.04, 0.12, 6, { base: true }), C.iron, { at: [x, y, z], mat: 'paint' });
  b.add(G.cyl(0.013, 0.02, 0.86, 6, { base: true }), C.iron, { at: [x, y + 0.1, z], mat: 'paint' });
  b.add(G.box(0.18, 0.012, 0.012), C.iron, { at: [x, y + 0.84, z], mat: 'paint' });
  b.add(G.cyl(0.06, 0.035, 0.12, 6, { base: true }), C.lamp, { at: [x, y + 0.95, z], mat: 'glow' });
  b.add(G.cone(0.08, 0.055, 6, { base: true }), C.iron, { at: [x, y + 1.07, z], mat: 'paint' });
}

// Road paint and the street nameplate, in one small atlas. Cached: the field is
// rebuilt on every resize.
let PAINT_TEX = null;
let paintTexLanguage;
function paintTex() {
  if (PAINT_TEX && paintTexLanguage === language.locale) return PAINT_TEX;
  paintTexLanguage = language.locale;
  PAINT_TEX = canvasTex(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const worn = (x0, y0, ww, hh, n) => {
      c.globalCompositeOperation = 'destination-out';
      const rng = mulberry(x0 * 7 + y0 + 3);
      for (let i = 0; i < n; i++) {
        c.fillStyle = `rgba(0,0,0,${0.15 + rng() * 0.3})`;
        c.fillRect(x0 + rng() * ww, y0 + rng() * hh, 2 + rng() * 9, 1 + rng() * 2.5);
      }
      c.globalCompositeOperation = 'source-over';
    };
    c.fillStyle = '#f2efe4';
    c.font = 'bold 44px Arial, Helvetica, sans-serif';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillText(t('lookRight'), 4, 34, 196);
    c.textAlign = 'right';
    c.fillText(t('lookLeft'), 508, 34, 190);
    // arrows
    const arrow = (x, dir) => {
      c.beginPath();
      c.moveTo(x, 34);
      c.lineTo(x - dir * 22, 16);
      c.lineTo(x - dir * 22, 27);
      c.lineTo(x - dir * 44, 27);
      c.lineTo(x - dir * 44, 41);
      c.lineTo(x - dir * 22, 41);
      c.lineTo(x - dir * 22, 52);
      c.closePath();
      c.fill();
    };
    arrow(252, 1);
    arrow(260, -1);
    worn(0, 0, 512, 64, 260);
    // the nameplate: white enamel, black letters, the postal district in red
    c.fillStyle = '#1c1d1f';
    c.fillRect(0, 128, 512, 128);
    c.fillStyle = '#f6f4ec';
    c.fillRect(7, 135, 498, 114);
    c.fillStyle = '#1c1d1f';
    c.textAlign = 'left';
    c.font = 'bold 62px Arial, Helvetica, sans-serif';
    c.fillText('ABBEY ROAD', 22, 181, 336);
    c.fillStyle = '#c5161d';
    c.fillText('NW8', 372, 181, 118);
    c.fillStyle = '#1c1d1f';
    c.font = 'bold 25px Arial, Helvetica, sans-serif';
    c.fillText(t('westminster'), 24, 228, 330);
  });
  return PAINT_TEX;
}

// a raft of lighters moored to a buoy in mid-stream
function mooring(p, k) {
  p.sub({ at: [0, 0, -0.17] }, (q) => lighter(q, 1 + (k % 3)));
  p.sub({ at: [0.06, 0, 0.17], rot: [0, Math.PI, 0] }, (q) => lighter(q, k % 2 ? 0 : 2));
  p.add(G.sphere(0.045, 8, 6), '#e8b62c', { at: [0.72, 0.02, 0], mat: 'paint' });
  p.add(G.cyl(0.02, 0.02, 0.03, 6, { base: true }), '#2b2f33', { at: [0.72, 0.05, 0] });
}

// ---------- the city ----------

export default {
  localisedSigns: true,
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
    water: '#5f7673',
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
    // the outline of a tower with a shaped top
    const poly = (pts, col) => {
      c.fillStyle = col;
      c.beginPath();
      pts.forEach(([px, py], i) => (i ? c.lineTo(sx(px), sy(py)) : c.moveTo(sx(px), sy(py))));
      c.closePath();
      c.fill();
    };
    // Canary Wharf on the horizon, far down the river
    const wharf = (x0) => {
      tower(x0 + 0.2, 0.5, 1.25, far);
      tower(x0 + 0.85, 0.42, 1.05, far);
      tower(x0 + 1.6, 0.56, 1.5, mid);
      poly([[x0 + 1.32, 1.5], [x0 + 1.6, 1.82], [x0 + 1.88, 1.5]], mid);
      tower(x0 + 2.35, 0.46, 1.2, mid);
      tower(x0 + 2.95, 0.4, 1.32, far);
      tower(x0 + 3.45, 0.36, 0.95, mid);
      c.fillStyle = 'rgba(255,120,110,0.85)';
      c.fillRect(sx(x0 + 1.6) - 1.5, sy(1.86), 3, 3);
    };
    wharf(7.9);
    for (let x = -42; x < 56; ) {
      const wd = 0.3 + rng() * 0.7;
      if (x < 7.6 || x > 11.6) tower(x + wd / 2, wd, 0.3 + rng() * 0.5, mid);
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
      c.fillRect(sx(7.9 + rng() * 3.6), sy(0.2 + rng() * 1.1), 2, 2);
    }
    // haze rising from the river
    const hz = c.createLinearGradient(0, sy(0), 0, sy(3.2));
    hz.addColorStop(0, 'rgba(196,205,212,0.78)');
    hz.addColorStop(0.35, 'rgba(196,205,212,0.38)');
    hz.addColorStop(1, 'rgba(196,205,212,0)');
    c.fillStyle = hz;
    c.fillRect(0, sy(3.2), w, h - sy(3.2));
  },

  // The landmark band. Low, wide things stand at the front, the tall heroes just
  // behind them and clear of each other, and blocks of the town fill the back.
  build() {
    const b = new Bake();
    const gothic = new Skin();
    const terr = new Skin();
    const clocks = [];
    const pools = [];
    const object = new THREE.Group();
    object.name = 'london-band';
    const rng = mulberry(303);

    // ----- the terrace, its paving and the wall along the far pavement -----
    const tw = T - PAVE_H;
    b.add(G.box(93, tw, ZF - ZB + 1, { base: true }), C.granite, { at: [6.5, PAVE_H, (ZF + ZB - 1) / 2], to: C.graniteHi });
    const paving = new Skin();
    paving.floor(-40, 53, ZB - 1, ZF, T + 0.003);
    const paveMesh = paving.mesh(new THREE.MeshStandardMaterial({ map: flagTex(), roughness: 0.42, metalness: 0.12 }));
    paveMesh.castShadow = false;
    object.add(paveMesh);
    const zp = ZF - 0.06;
    b.add(G.box(44, 0.1, 0.09, { base: true }), C.graniteHi, { at: [6.5, T, zp] });
    b.add(G.box(44, 0.03, 0.13, { base: true }), C.cope, { at: [6.5, T + 0.1, zp] });
    b.add(G.box(44, 0.03, 0.02), '#5f6467', { at: [6.5, PAVE_H + 0.03, ZF + 0.006] });
    for (let i = 0; i <= 30; i++) {
      const x = -14.5 + i * 1.4;
      b.add(G.box(0.17, tw + 0.16, 0.17, { base: true }), C.granite, { at: [x, PAVE_H, zp], to: C.graniteHi });
      b.add(G.box(0.21, 0.035, 0.21, { base: true }), C.cope, { at: [x, T + 0.16, zp] });
      if (i % 2 === 0) globeLamp(b, pools, x, T + 0.195, zp);
    }

    const road = (x0, x1, z0, z1, paint = C.road) => {
      const long = x1 - x0 > z1 - z0;
      b.add(G.box(x1 - x0, 0.008, z1 - z0, { base: true }), paint, { at: [(x0 + x1) / 2, T, (z0 + z1) / 2], mat: 'paint' });
      if (long) for (const z of [z0, z1]) b.add(G.box(x1 - x0, 0.016, 0.03, { base: true }), '#c9c7bf', { at: [(x0 + x1) / 2, T, z] });
      else for (const x of [x0, x1]) b.add(G.box(0.03, 0.016, z1 - z0, { base: true }), '#c9c7bf', { at: [x, T, (z0 + z1) / 2] });
      const n = Math.round((long ? x1 - x0 : z1 - z0) / 0.5);
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n;
        b.add(G.box(long ? 0.22 : 0.025, 0.004, long ? 0.025 : 0.22, { base: true }), '#e9e6da', { at: [long ? x0 + (x1 - x0) * k : (x0 + x1) / 2, T + 0.008, long ? (z0 + z1) / 2 : z0 + (z1 - z0) * k] });
      }
    };
    const lawn = (x0, x1, z0, z1) => {
      const n = Math.max(1, Math.round((x1 - x0) / 0.3));
      const w = (x1 - x0) / n;
      b.add(G.box(x1 - x0 + 0.07, 0.02, z1 - z0 + 0.07, { base: true }), '#c9c7bf', { at: [(x0 + x1) / 2, T - 0.004, (z0 + z1) / 2] });
      for (let i = 0; i < n; i++) b.add(G.box(w, 0.025, z1 - z0, { base: true }), i % 2 ? C.lawn : C.lawn2, { at: [x0 + (i + 0.5) * w, T, (z0 + z1) / 2] });
    };
    const trees = (list) => {
      for (const [x, z, s] of list) planeTree(b, x, z, s);
    };
    const lamps = (list) => {
      for (const [x, z] of list) lampPost(b, pools, x, T, z, 1.02);
    };

    // ----- Westminster Abbey, turned to show its west front and its flank -----
    const AB = [2.0, -2.25, 0.49];
    gothic.tint = C.abTint;
    gothic.frame(AB[0], T, AB[1], AB[2]);
    b.sub({ at: [AB[0], T, AB[1]], rot: [0, AB[2], 0] }, (p) => abbey(p, gothic));
    gothic.unframe();
    // Parliament Square before it
    lawn(0.75, 2.6, -1.62, -0.95);
    statue(b, 1.25, T, -1.3);
    statue(b, 2.1, T, -1.3);
    phoneBox(b, 0.42, T, -1.0);
    pillarBox(b, 2.88, T, -0.92);
    trees([[2.75, -3.5, 1.0], [2.6, -4.35, 1.1], [1.95, -5.25, 1.05], [0.35, -1.9, 0.85]]);

    // ----- the Palace of Westminster -----
    gothic.tint = C.parl;
    const flagBase = victoriaTower(b, gothic, 3.45, -2.05);
    palace(b, gothic, 3.98, 6.28, -2.0);
    elizabethTower(b, gothic, clocks, 6.72, -1.8);
    gothic.tint = null;
    lawn(3.05, 6.15, -1.38, -0.95);
    statue(b, 5.13, T, -1.16, { rider: true });
    b.add(G.box(3.3, 0.08, 0.012, { base: true }), C.iron, { at: [4.6, T, -0.86] });
    for (let i = 0; i <= 22; i++) b.add(G.box(0.02, 0.11, 0.02, { base: true }), C.iron, { at: [2.95 + i * 0.15, T, -0.86] });

    // St James's Park and Buckingham Palace, seen between the towers
    lawn(2.95, 7.0, -5.15, -4.2);
    b.add(G.cyl(0.5, 0.5, 0.012, 18, { base: true }), '#6f8f93', { at: [4.4, T + 0.02, -4.7], scale: [1.7, 1, 0.4], mat: 'paint' });
    trees([[3.1, -4.4, 1.0], [3.6, -5.0, 1.1], [5.55, -4.45, 1.05], [6.2, -4.95, 1.15], [6.85, -4.4, 1.0], [3.0, -5.7, 1.1], [7.05, -5.75, 1.1]]);
    buckingham(b, pools, 5.0, -6.2, rng);
    b.add(G.box(1.75, 0.008, 0.22, { base: true }), '#a4544a', { at: [6.3, T + 0.004, -5.38] });

    // ----- the London Eye, with County Hall behind and a pub and a Tube station before it -----
    const wheel = londonEye(b, pools, 8.8, -3.9, 1.4);
    object.add(wheel);
    countyHall(b, 7.3, 10.3, -6.3, rng);
    lawn(7.45, 10.15, -3.3, -2.4);
    trees([[7.45, -2.2, 0.9], [10.2, -2.25, 0.9], [7.25, -5.3, 1.0], [10.35, -5.3, 1.0]]);
    block(b, terr, 7.4, 8.3, -1.1, 0.8, 3, 1, rng, { pub: 'R' });
    pools.push([7.85, T, -0.85, 1.6, 0.2]);
    phoneBox(b, 8.6, T, -1.2);
    phoneBox(b, 8.95, T, -1.2);
    tubeStation(b, pools, 9.35, 10.15, -1.15);
    roundel(b, 9.2, T, -0.86);

    // ----- St Paul's, turned a little to show the west front and the dome behind it -----
    b.sub({ at: [11.0, T, -2.55], rot: [0, -0.26, 0] }, (p) => stPauls(p));
    b.add(G.box(2.45, 0.012, 1.45, { base: true }), '#b5b2a8', { at: [11.3, T, -1.5] });
    statue(b, 10.95, T, -1.6, { color: '#e9e6de', plinth: 0.3 });
    trees([[10.4, -1.3, 0.85], [12.3, -1.45, 0.9]]);
    busShelter(b, 11.75, T, -0.98);
    pillarBox(b, 10.75, T, -0.92);
    block(b, terr, 10.7, 12.9, -6.3, 0.8, 3, 2, rng, { mansard: true });
    block(b, terr, 0.3, 3.3, -6.3, 0.8, 3, 0, rng, {});

    // ----- the West End on the left: Trafalgar Square, shops, a pub, the BT Tower -----
    trafalgar(b, pools, -1.8, rng);
    block(b, terr, -10.2, -6.9, -1.05, 1.0, 4, 1, rng, { shops: 0, mansard: true });
    road(-6.9, -6.15, -3.4, -0.62);
    block(b, terr, -6.15, -4.75, -1.05, 1.0, 3, 2, rng, { shops: 1 });
    block(b, terr, -4.75, -3.85, -1.05, 1.0, 3, 1, rng, { pub: 'R' });
    pools.push([-4.3, T, -0.8, 1.6, 0.2]);
    road(-14.4, -3.72, -4.12, -3.38);
    block(b, terr, -13.6, -10.55, -1.05, 1.0, 3, 2, rng, { shops: 1 });
    block(b, terr, -13.8, -10.6, -4.2, 0.9, 3, 1, rng, { mansard: true });
    block(b, terr, -14.0, -10.6, -6.25, 0.8, 3, 0, rng, {});
    block(b, terr, -10.2, -7.4, -4.2, 0.9, 4, 0, rng, {});
    block(b, terr, -7.0, -3.9, -4.2, 0.9, 3, 1, rng, { shops: 1, mansard: true });
    block(b, terr, -10.2, -8.0, -6.25, 0.8, 3, 2, rng, { mansard: true });
    btTower(b, -7.45, -6.65);
    block(b, terr, -6.9, -3.7, -6.25, 0.8, 3, 0, rng, {});
    block(b, terr, -3.3, 0.0, -6.25, 0.8, 3, 2, rng, { mansard: true });
    tinyBus(b, -8.9, -3.93, 0);
    tinyCab(b, -7.5, -3.57, Math.PI);
    tinyCab(b, -5.7, -3.93, 0);
    tinyBus(b, -4.7, -3.57, Math.PI);
    tinyCab(b, -6.7, -2.2, Math.PI / 2);
    tinyBus(b, -6.35, -1.5, -Math.PI / 2);
    phoneBox(b, -3.6, T, -0.95);
    phoneBox(b, -9.2, T, -0.9);
    pillarBox(b, -5.95, T, -0.88);
    busShelter(b, -8.2, T, -0.9);
    roundel(b, -7.15, T, -0.84);
    trees([[-2.4, -5.0, 1.1], [-1.2, -5.2, 1.0], [-0.3, -4.7, 1.05], [-3.55, -5.4, 1.0], [-7.2, -5.4, 0.9]]);

    // ----- the Tower of London and the City on the right -----
    road(12.6, 13.12, -4.5, -0.62);
    tinyBus(b, 12.74, -2.4, Math.PI / 2);
    tinyCab(b, 12.98, -1.3, -Math.PI / 2);
    whiteTower(b, pools, 15.0, -2.35);
    gherkin(b, 13.3, -5.3);
    tower42(b, 13.85, -6.6, 1.75, rng);
    cheesegrater(b, 14.25, -6.1);
    bishopsgate(b, 15.1, -6.45, 2.4, rng);
    walkie(b, 16.0, -5.55, 1.9, rng);
    shard(b, 16.95, -5.1);
    // a Wren church and low offices among the towers
    b.add(G.box(0.34, 0.3, 0.5, { base: true }), C.portland, { at: [14.75, T, -5.05], to: C.portlandHi });
    b.add(G.prism(0.34, 0.12, 0.5), C.lead, { at: [14.75, T + 0.3, -5.05], to: C.leadHi, mat: 'flat' });
    b.add(G.box(0.15, 0.55, 0.15, { base: true }), C.portland, { at: [14.75, T, -4.75], to: C.portlandHi });
    b.add(G.cyl(0.05, 0.065, 0.14, 8, { base: true }), C.portlandHi, { at: [14.75, T + 0.55, -4.75] });
    b.add(G.cone(0.05, 0.3, 8, { base: true }), C.portlandHi, { at: [14.75, T + 0.69, -4.75] });
    b.add(G.box(0.6, 0.55, 0.5, { base: true }), '#8a9aa3', { at: [13.95, T, -5.15], to: '#c5d2d9', mat: 'glass' });
    b.add(G.box(0.55, 0.4, 0.45, { base: true }), '#b9b4a6', { at: [15.45, T, -5.0], to: '#d9d5c9' });
    b.add(G.box(0.7, 0.6, 0.5, { base: true }), '#7f909a', { at: [16.05, T, -6.5], to: '#bccad2', mat: 'glass' });
    trees([[13.0, -4.9, 0.9], [14.3, -4.6, 0.85], [15.45, -4.45, 0.9], [16.4, -4.5, 0.85], [17.45, -4.3, 0.9]]);
    block(b, terr, 17.75, 19.7, -1.05, 1.0, 4, 0, rng, { shops: 0 });
    road(19.7, 20.45, -3.4, -0.62);
    block(b, terr, 20.45, 21.35, -1.05, 1.0, 3, 1, rng, { pub: 'L' });
    block(b, terr, 21.35, 23.2, -1.05, 1.0, 3, 2, rng, { shops: 1, mansard: true });
    road(17.6, 27.4, -4.12, -3.38);
    block(b, terr, 23.55, 26.6, -1.05, 1.0, 4, 1, rng, { shops: 0 });
    block(b, terr, 23.6, 26.8, -4.2, 0.9, 3, 2, rng, { mansard: true });
    block(b, terr, 23.6, 27.0, -6.25, 0.8, 3, 0, rng, {});
    block(b, terr, 18.1, 20.3, -4.2, 0.9, 3, 2, rng, { shops: 0, mansard: true });
    block(b, terr, 20.7, 23.2, -4.2, 0.9, 4, 0, rng, {});
    block(b, terr, 17.8, 20.5, -6.25, 0.8, 3, 1, rng, {});
    block(b, terr, 20.9, 23.2, -6.25, 0.8, 3, 2, rng, { mansard: true });
    tinyBus(b, 18.6, -3.93, 0);
    tinyCab(b, 19.9, -3.57, Math.PI);
    tinyBus(b, 21.6, -3.57, Math.PI);
    tinyCab(b, 20.2, -1.9, -Math.PI / 2);
    phoneBox(b, 17.5, T, -0.95);
    phoneBox(b, 13.2, T - 0.0, -0.78);
    pillarBox(b, 19.5, T, -0.88);
    busShelter(b, 18.5, T, -0.9);

    // Londoners and visitors under their umbrellas
    for (let i = 0; i < 84; i++) folk(b, -10.5 + rng() * 34, -0.7 - rng() * 0.13, rng);
    for (let i = 0; i < 22; i++) folk(b, -3.5 + rng() * 3.3, -0.95 - rng() * 1.8, rng);
    for (let i = 0; i < 12; i++) folk(b, 10.2 + rng() * 2.2, -1.0 - rng() * 1.05, rng);
    for (let i = 0; i < 12; i++) folk(b, 7.5 + rng() * 2.6, -3.62 - rng() * 0.1, rng, T + 0.07);
    for (let i = 0; i < 8; i++) folk(b, 4.0 + rng() * 2.0, -5.74 + rng() * 0.2, rng);
    for (let i = 0; i < 8; i++) folk(b, 0.7 + rng() * 2.0, -1.75 - rng() * 0.2, rng);

    // black lamp posts along the front
    lamps([[-9.6, -0.84], [-7.7, -0.84], [-5.4, -0.84], [-3.2, -0.84], [-0.4, -0.84], [0.62, -0.84], [3.0, -1.5], [4.1, -0.84], [6.25, -0.84], [8.75, -0.84], [10.45, -0.84], [12.35, -0.84], [17.3, -0.84], [19.55, -0.84], [21.4, -0.84]]);

    // ----- assemble -----
    object.add(b.build());
    const gt = gothicTex();
    object.add(gothic.mesh(new THREE.MeshStandardMaterial({ map: gt.map, emissiveMap: gt.emissiveMap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.2, roughness: 0.86, vertexColors: true })));
    const tt = terraceTex();
    object.add(terr.mesh(new THREE.MeshStandardMaterial({ map: tt.map, emissiveMap: tt.emissiveMap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.25, roughness: 0.88, vertexColors: true })));

    // illuminated clock faces
    const clockSkin = new Skin();
    for (const [x, y, z, a] of clocks) {
      const g = new THREE.PlaneGeometry(0.7, 0.7);
      g.rotateY(a);
      g.translate(x, y, z);
      clockSkin.push(g);
    }
    const ct = clockTex();
    object.add(clockSkin.mesh(new THREE.MeshStandardMaterial({ map: ct, emissiveMap: ct, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.62, roughness: 0.5 }), false));

    // warm pools of lamplight on the wet ground, and soft halos round the lanterns
    const glow = new Skin();
    for (const [x, y, z, size, lh] of pools) {
      glow.sprite(x, y + 0.014, z, size);
      glow.sprite(x, y + lh, z + 0.02, size * 0.42, 0.75);
    }
    const glowMesh = glow.mesh(
      new THREE.MeshBasicMaterial({ map: glowTex(), color: '#ffb45e', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }),
      false,
    );
    glowMesh.renderOrder = 2;
    object.add(glowMesh);

    // Union Jack over the Victoria Tower
    const jack = flag(unionJack, { h: 1.0, w: 0.62 });
    jack.position.set(3.45, flagBase, -2.05);
    object.add(jack);

    return {
      object,
      update(t) {
        wheel.rotation.z = -t * 0.06;
        jack.userData.update(t);
      },
    };
  },

  // The three bridges go into the field's shared baker.
  feature(f, box, ctx) {
    if (f.type !== 'bridge') return undefined;
    if (f.id === 'tower') return towerBridge(ctx.bake, box, f, ctx.game);
    if (f.id === 'westminster') {
      westminsterBridge(ctx.bake, box);
      return true;
    }
    if (f.id === 'millennium') {
      const [gl, gr] = bridgeGaps(ctx, f, box);
      millenniumBridge(ctx.bake, box, Math.max(0.55, Math.min(1, (Math.min(gl, gr) - 0.62) / 0.5)));
      return true;
    }
    return undefined;
  },

  // Detail for the playing field. Nothing here stands on a cell the walker can
  // use: the lamp posts rise out of the hedge, the boats keep to the river, and
  // the rest is paint.
  field(ctx) {
    const { game, field: F } = ctx;
    const d = F.d;
    const b = ctx.bake;
    const object = new THREE.Group();
    object.name = 'london-field';
    const anim = [];
    const maxHalf = Math.max(...F.half);
    const xL = F.x(CENTER - maxHalf) - 3.5;
    const xR = F.x(CENTER + maxHalf) + 3.5;

    // lamp posts standing in the hedge, clear of the photo spots
    const far = game.cells[0];
    for (let c = CENTER - F.half[0] - 2; c <= CENTER + F.half[0] + 2; c++) {
      if (!far[c] || far[c].style !== 'hedge') continue;
      if ((far[c - 1] && far[c - 1].style !== 'hedge') || (far[c + 1] && far[c + 1].style !== 'hedge')) continue;
      if ((((c - CENTER) % 4) + 4) % 4 !== 2) continue;
      fieldLamp(b, F.x(c), P + 0.03, F.z(0));
    }

    // ----- the Thames -----
    let w0 = -1;
    let w1 = -1;
    game.rows.forEach((r, i) => {
      if (r.kind !== 'water') return;
      if (w0 < 0) w0 = i;
      w1 = i;
    });
    const bridges = game.features.filter((f) => f.type === 'bridge');
    if (w0 >= 0) {
      const zA = w0 * d;
      const zB = (w1 + 1) * d;
      const len = zB - zA;
      const zc = (zA + zB) / 2;
      const sb = 1 + (0.25 * (d - 1)) / 0.7;
      // stretches of open water between the bridges
      const spans = bridges.map((f) => {
        const bx = ctx.box(f);
        const m = f.id === 'tower' ? 0.8 : 0.6; // Tower Bridge's piers reach out into the stream
        return [bx.x0 - m, bx.x1 + m, f.id];
      }).sort((p, q) => p[0] - q[0]);
      const open = [];
      let x = xL;
      for (const [a, e, id] of spans) {
        if (a > x) open.push([x, a, id]);
        x = Math.max(x, e);
      }
      if (xR > x) open.push([x, xR, null]);
      let k = 0;
      for (const [a, e, next] of open) {
        // lion-head mooring rings along the Embankment wall
        for (let rx = a + 0.5; rx < e - 0.3; rx += 1.5) {
          b.add(G.cyl(0.05, 0.05, 0.02, 8), '#55584e', { at: [rx, WY + 0.27, zA + 0.012], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
          b.add(G.torus(0.032, 0.007, 4, 8), '#2b2f33', { at: [rx, WY + 0.215, zA + 0.026] });
        }
        // moored in mid-stream: HMS Belfast above Tower Bridge, rafts of lighters elsewhere
        let room0 = a + 0.2;
        const room1 = e - 0.2;
        if (next === 'tower' && room1 - room0 >= 2.5) {
          b.sub({ at: [room1 - 1.25, WY, zc], scale: 1 }, belfast);
          continue;
        }
        if (room1 - room0 < 2) continue;
        if (room1 - room0 < 5) {
          b.sub({ at: [(room0 + room1) / 2 - 0.1, WY, zc] }, (p) => mooring(p, k++));
          continue;
        }
        for (room0 += 1.6; room0 < room1 - 1.2; room0 += 5.5) {
          const mx = room0;
          b.sub({ at: [mx, WY, zc] }, (p) => mooring(p, k++));
        }
      }
      // boats under way: downstream on the far side, upstream on the near side.
      // Each lane is one baked group that slides and wraps by its own period.
      const period = 16;
      const n = Math.ceil((xR - xL) / period) + 1;
      const laneA = new Bake();
      const laneB = new Bake();
      const zLA = zA + len * 0.16;
      const zLB = zA + len * 0.84;
      for (let i = 0; i < n; i++) {
        const x0 = xL + i * period;
        laneA.sub({ at: [x0 + 1.5, WY, zLA], scale: sb }, (p) => clipper(p, i));
        laneA.sub({ at: [x0 + 9.5, WY, zLA], scale: sb }, (p) => launch(p, i));
        laneB.sub({ at: [x0 + 3, WY, zLB], rot: [0, Math.PI, 0], scale: sb }, (p) => {
          tug(p);
          p.sub({ at: [-0.85, 0, 0] }, (q) => lighter(q, 1 + (i % 3)));
          p.sub({ at: [-1.75, 0, 0] }, (q) => lighter(q, 0));
          p.add(G.box(1.5, 0.006, 0.006), '#2b2f33', { at: [-1.0, 0.09, 0], mat: 'paint' });
        });
        laneB.sub({ at: [x0 + 11.5, WY, zLB], rot: [0, Math.PI, 0], scale: sb }, (p) => clipper(p, i + 1));
      }
      const gA = laneA.build();
      const gB = laneB.build();
      gA.name = 'london-boats-a';
      gB.name = 'london-boats-b';
      object.add(gA, gB);
      anim.push((t) => {
        gA.position.x = ((t * 0.2) % period) - period;
        gB.position.x = -((t * 0.14) % period);
      });
    }

    // ----- paint on the road, and the Abbey Road nameplate -----
    const paint = new Skin();
    const bridgeX = bridges.map((f) => {
      const bx = ctx.box(f);
      return (bx.x0 + bx.x1) / 2;
    });
    for (let r = 1; r < F.rows - 1; r++) {
      const row = game.rows[r];
      const next = game.rows[r + 1];
      if (!row || row.kind !== 'lane' || !row.lane || !next || (next.kind !== 'safe' && next.kind !== 'start')) continue;
      const u0 = row.lane.dir < 0 ? 0 : 0.5; // traffic from the right, or from the left
      const hh = Math.min(0.26, d * 0.23);
      const z = (r + 1) * d - 0.05 - hh / 2;
      const put = (x) => paint.decal(x, 0.012, z, hh * 4, hh, u0, u0 + 0.5, 0.75, 1);
      if (r + 1 === w0 - 1) {
        for (const x of bridgeX) put(x);
        continue;
      }
      const half = F.half[r];
      for (let c = CENTER - half + 1; c < CENTER + half; c++) {
        if ((((c - CENTER) % 6) + 6) % 6 !== 2) continue;
        const cells = game.cells[r];
        if ((cells[c] && cells[c].zebra) || (cells[c - 1] && cells[c - 1].zebra) || (cells[c + 1] && cells[c + 1].zebra)) continue;
        put(F.x(c));
      }
    }
    for (const f of game.features) {
      if (f.type !== 'zebra') continue;
      const bx = ctx.box(f);
      // the street nameplate lies on the near pavement beside the crossing, tipped up a little to be read
      let sx = bx.x0 - 1.0;
      if (sx - 0.8 < F.x0) sx = bx.x1 + 1.0;
      const sz = bx.z1 + Math.min(0.5, d * 0.42);
      paint.decal(sx, P + 0.036, sz, 1.4, 0.35, 0, 1, 0, 0.5, 0.16);
      b.add(G.box(1.44, 0.012, 0.39, { base: true }), '#2a2c2f', { at: [sx, P, sz] });
      b.add(G.box(1.44, 0.05, 0.03, { base: true }), '#2a2c2f', { at: [sx, P, sz - 0.18] });
    }
    const paintMesh = paint.mesh(new THREE.MeshStandardMaterial({ map: paintTex(), transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false);
    paintMesh.receiveShadow = true;
    paintMesh.name = 'london-paint';
    paintMesh.renderOrder = 1;
    object.add(paintMesh);

    return {
      object,
      update(t) {
        for (let i = 0; i < anim.length; i++) anim[i](t);
      },
    };
  },
};
