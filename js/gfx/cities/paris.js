// Paris at golden hour, strung along the Seine: the Eiffel Tower on the Champ
// de Mars, the Arc de Triomphe on its cobbled star, the Louvre round its
// courtyard and glass pyramid, Notre-Dame with its towers, spire and flying
// buttresses, Sacre-Coeur on the Montmartre mound, and Haussmann boulevards
// with zinc mansards, corner domes, chimney pots and cafe awnings.
//
// In the playing field the Seine is crossed by three bridges (Pont Alexandre
// III, Pont Neuf and the Pont des Arts) with river boats passing under them.

import { THREE, Bake, G, canvasTex, flag, mulberry, col } from '../kit.js';
import { PAVE_H, WATER_H } from '../ground.js';
import { CENTER } from '../../world.js';

const TAU = Math.PI * 2;
const Y0 = PAVE_H;
const lerp = (a, b, k) => a + (b - a) * k;
const _ca = new THREE.Color();
const _cb = new THREE.Color();
const mix = (a, b, k) => `#${_ca.set(a).lerp(_cb.set(b), k).getHexString()}`;

// Palette
const STONE = '#e3d0ab';
const STONE_HI = '#f6ead0';
const STONE_LO = '#c9b48d';
const TRIM = '#fbf2dd';
const ZINC = '#66788c';
const ZINC_HI = '#9aabbd';
const IRON = '#2a2e33';
const POT = '#c96d42';
const GREEN = '#24493a'; // Parisian street-furniture green
const AWNING = '#b5302a';
const EIFFEL_LO = '#5e4029';
const EIFFEL_HI = '#a87c50';
const SACRE = '#efe8da';
const SACRE_HI = '#fffaf0';
const SACRE_LO = '#cfc5b2';
const LEAF = '#5c8a42';
const LEAF_HI = '#b9c869';
const LAMP = '#ffe3a6';

// ---------- small geometry helpers ----------

// Collects textured, vertex-coloured quads into one geometry.
class Quads {
  constructor() {
    this.p = [];
    this.u = [];
    this.c = [];
    this.M = null; // an optional Matrix4 applied to every point added
  }

  vert(p, u, v, c) {
    if (this.M) {
      _va.set(p[0], p[1], p[2]).applyMatrix4(this.M);
      this.p.push(_va.x, _va.y, _va.z);
    } else this.p.push(p[0], p[1], p[2]);
    this.u.push(u, v);
    this.c.push(c.r, c.g, c.b);
  }

  // a bottom-left, b bottom-right, c top-right, d top-left
  quad(a, b, c, d, u0, v0, u1, v1, lo = '#ffffff', hi = lo) {
    const cl = col(lo);
    const ch = col(hi);
    this.vert(a, u0, v0, cl);
    this.vert(b, u1, v0, cl);
    this.vert(c, u1, v1, ch);
    this.vert(a, u0, v0, cl);
    this.vert(c, u1, v1, ch);
    this.vert(d, u0, v1, ch);
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    g.computeVertexNormals();
    return g;
  }
}

// A box that tapers: bottom w0 x d0 on y = 0, top w1 x d1 at y = h (top centre may be shifted).
function frustum(w0, d0, w1, d1, h, ox = 0, oz = 0) {
  const A = [[-w0 / 2, 0, d0 / 2], [w0 / 2, 0, d0 / 2], [w0 / 2, 0, -d0 / 2], [-w0 / 2, 0, -d0 / 2]];
  const B = [[ox - w1 / 2, h, oz + d1 / 2], [ox + w1 / 2, h, oz + d1 / 2], [ox + w1 / 2, h, oz - d1 / 2], [ox - w1 / 2, h, oz - d1 / 2]];
  const p = [];
  const quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(A[i], A[j], B[j], B[i]);
  }
  quad(B[0], B[1], B[2], B[3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  g.computeVertexNormals();
  return g;
}

// A flat polygon [[x, z], ...] lying on y = 0, facing up.
function flat(pts) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))));
  g.rotateX(-Math.PI / 2);
  return g;
}

// Elongated (egg-shaped) dome as a surface of revolution, base on y = 0.
function ovoid(R, H, seg = 16, n = 8, pow = 1) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI / 2;
    pts.push([Math.max(0.002, R * Math.cos(a)), H * Math.pow(Math.sin(a), pow)]);
  }
  return G.lathe(pts, seg);
}

// Outline of a wall w x h with round-headed openings cut up from the base line.
// openings: [[centreX, width, springHeight], ...] sorted by x.
function arcadeOutline(w, h, openings, seg = 10) {
  const pts = [[-w / 2, 0]];
  for (const [cx, ow, sp] of openings) {
    pts.push([cx - ow / 2, 0]);
    for (let i = 0; i <= seg; i++) {
      const a = Math.PI - (i / seg) * Math.PI;
      pts.push([cx + Math.cos(a) * ow / 2, sp + Math.sin(a) * ow / 2]);
    }
    pts.push([cx + ow / 2, 0]);
  }
  pts.push([w / 2, 0], [w / 2, h], [-w / 2, h]);
  return pts;
}

// A half-ring (arch band) in the XY plane, springing from y = 0.
function archBand(a0, b0, a1, b1, seg = 14) {
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI;
    pts.push([Math.cos(a) * a1, Math.sin(a) * b1]);
  }
  for (let i = seg; i >= 0; i--) {
    const a = (i / seg) * Math.PI;
    pts.push([Math.cos(a) * a0, Math.sin(a) * b0]);
  }
  return pts;
}

function shearZ(geo, k, z0) {
  geo.applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, -k, 1, z0, 0, 0, 0, 1));
  return geo;
}


const _m4 = new THREE.Matrix4();
const _q4 = new THREE.Quaternion();
const _e4 = new THREE.Euler();
const _p4 = new THREE.Vector3();
const _s4 = new THREE.Vector3();
const _va = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const ZERO = [0, 0, 0];
const ONE = [1, 1, 1];

// A frame of its own inside a baker. Returns add(geo, colour, o), which works
// like Bake.add but places the part relative to (x, y, z), turned by ry and
// scaled by s. add.M is the frame's matrix, add.pt() converts a point.
function placer(b, x, y, z, ry = 0, s = 1) {
  const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(_up, ry), new THREE.Vector3(s, s, s));
  const add = (geo, color, o = {}) => {
    const at = o.at || ZERO;
    const rot = o.rot || ZERO;
    const sc = o.scale === undefined ? ONE : typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : o.scale;
    geo.applyMatrix4(_m4.compose(_p4.set(at[0], at[1], at[2]), _q4.setFromEuler(_e4.set(rot[0], rot[1], rot[2])), _s4.set(sc[0], sc[1], sc[2])));
    geo.applyMatrix4(M);
    b.add(geo, color, { mat: o.mat, to: o.to });
  };
  add.M = M;
  add.pt = (px, py, pz) => {
    _p4.set(px, py, pz).applyMatrix4(M);
    return [_p4.x, _p4.y, _p4.z];
  };
  return add;
}

// Outline of a pointed (Gothic) arch w wide and h tall, standing on y = 0.
function pointed(w, h, seg = 5) {
  const sp = Math.max(0, h - w * 0.866);
  const pts = [[-w / 2, 0]];
  for (let i = 0; i <= seg; i++) {
    const a = Math.PI - (i / seg) * (Math.PI / 3);
    pts.push([w / 2 + Math.cos(a) * w, sp + Math.sin(a) * w]);
  }
  for (let i = 1; i <= seg; i++) {
    const a = Math.PI / 3 - (i / seg) * (Math.PI / 3);
    pts.push([-w / 2 + Math.cos(a) * w, sp + Math.sin(a) * w]);
  }
  pts.push([w / 2, 0]);
  return pts;
}

// A plan outline [[x, z], ...] raised into a slab h thick, sitting on y = 0.
function slab(pts, h) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}

// A thin bar from p0 to p1.
function bar(p0, p1, r, seg = 4) {
  _va.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
  const len = _va.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
  g.applyQuaternion(_q4.setFromUnitVectors(_up, _va.normalize()));
  g.translate((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2);
  return g;
}

// Outline of a wall w x h standing on y = 0 with arched openings cut up from
// the base line. openings: [[centreX, width, springHeight, rise], ...] by x.
function arcade(w, h, openings, seg = 10) {
  const pts = [[-w / 2, 0]];
  for (const [cx, ow, sp, rise] of openings) {
    pts.push([cx - ow / 2, 0]);
    for (let i = 0; i <= seg; i++) {
      const a = Math.PI - (i / seg) * Math.PI;
      pts.push([cx + (Math.cos(a) * ow) / 2, sp + Math.sin(a) * rise]);
    }
    pts.push([cx + ow / 2, 0]);
  }
  pts.push([w / 2, 0], [w / 2, h], [-w / 2, h]);
  return pts;
}

// A run of n textured bays along a wall from (ax, az) to (bx, bz), as seen
// from outside with a on the left. uOf(i) gives [u0, u1] for bay i.
function wallBays(fac, ax, az, bx, bz, y0, y1, n, uOf, v0, v1, lo = '#ffffff', hi = lo) {
  for (let i = 0; i < n; i++) {
    const k0 = i / n;
    const k1 = (i + 1) / n;
    const [u0, u1] = uOf(i);
    fac.quad(
      [lerp(ax, bx, k0), y0, lerp(az, bz, k0)], [lerp(ax, bx, k1), y0, lerp(az, bz, k1)],
      [lerp(ax, bx, k1), y1, lerp(az, bz, k1)], [lerp(ax, bx, k0), y1, lerp(az, bz, k0)],
      u0, v0, u1, v1, lo, hi,
    );
  }
}

// ---------- textures ----------

// One atlas, 1024 x 1024, carries every window wall in the band:
//   top half     Haussmann facade, eight bays wide and six storeys tall
//                (shops, entresol, the "noble" floor with its long balcony,
//                two plain floors, the top balcony floor); tiles sideways
//   third strip  the Louvre: eight bays of arcade, tall windows and attic
//   bottom strip Notre-Dame: a clerestory bay and an aisle bay
const FLOORS = [[0, 100], [100, 176], [176, 268], [268, 350], [350, 430], [430, 512]];
const V_BALCONY_2 = 176 / 512;
const V_BALCONY_5 = 430 / 512;
const HV0 = 0.502; // v range of the Haussmann half
const LV0 = 0.253; // v range of the Louvre strip
const LV1 = 0.497;
const NV0 = 0.003; // v range of the Gothic strip
const NV1 = 0.247;

function paintHaussmann(c, em) {
  const W = 1024;
  const H = 512;
  const BW = 128;
  const Y = (y) => H - y;
  const rng = mulberry(4242);
  const lit = [];
  for (let i = 0; i < 48; i++) lit.push(rng() < 0.2);
  const winH = [0, 44, 66, 56, 54, 50];
  if (!em) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#f7ecd6');
    g.addColorStop(1, '#e4d3b4');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // rusticated lower storeys
    c.fillStyle = 'rgba(120,92,58,0.17)';
    for (let y = 8; y < 176; y += 12) c.fillRect(0, Y(y), W, 2);
    // faint pilaster shading between bays
    for (let k = 0; k < 8; k++) {
      c.fillStyle = 'rgba(255,250,235,0.35)';
      c.fillRect(k * BW - 7, 0, 14, Y(176));
      c.fillStyle = 'rgba(110,85,55,0.12)';
      c.fillRect(k * BW + 7, 0, 2, Y(176));
    }
  }
  // windows
  for (let f = 1; f < 6; f++) {
    for (let k = 0; k < 8; k++) {
      const y0 = FLOORS[f][0];
      const cx = k * BW + BW / 2;
      const ww = 50;
      const wh = winH[f];
      const by = y0 + (f === 2 || f === 5 ? 6 : 12);
      const on = lit[f * 8 + k];
      const top = Y(by + wh);
      if (em) {
        if (on) {
          c.fillStyle = '#ffc169';
          c.fillRect(cx - ww / 2, top, ww, wh);
        }
        continue;
      }
      c.fillStyle = 'rgba(105,80,50,0.38)';
      c.fillRect(cx - ww / 2 - 8, top - 10, ww + 16, 3);
      c.fillStyle = '#fdf6e6';
      c.fillRect(cx - ww / 2 - 7, top - 7, ww + 14, wh + 9);
      const g = c.createLinearGradient(0, top, 0, top + wh);
      if (on) {
        g.addColorStop(0, '#ffe2a0');
        g.addColorStop(1, '#f2a851');
      } else {
        g.addColorStop(0, '#6d7f99');
        g.addColorStop(0.5, '#3c485b');
        g.addColorStop(1, '#2d3644');
      }
      c.fillStyle = g;
      c.fillRect(cx - ww / 2, top, ww, wh);
      c.fillStyle = on ? 'rgba(120,70,30,0.7)' : 'rgba(236,228,212,0.9)';
      c.fillRect(cx - 1.5, top, 3, wh);
      c.fillRect(cx - ww / 2, top + wh * 0.28, ww, 2.5);
      // shutters folded back on some of the plain floors
      if ((f === 3 || f === 4) && (k * 3 + f) % 4 === 0) {
        c.fillStyle = 'rgba(150,160,170,0.75)';
        c.fillRect(cx - ww / 2 - 7, top, 6, wh);
        c.fillRect(cx + ww / 2 + 1, top, 6, wh);
      }
    }
  }
  if (em) {
    // warm shop glass on the ground floor
    c.fillStyle = '#c98232';
    c.fillRect(14, Y(72), 228, 60);
    c.fillStyle = '#5d4423';
    c.fillRect(398, Y(72), 100, 60);
    c.fillStyle = '#d99a3c';
    c.fillRect(526, Y(72), 100, 60);
    c.fillStyle = '#b8742c';
    c.fillRect(782, Y(72), 228, 60);
    return;
  }
  // string courses
  for (let f = 1; f < 6; f++) {
    const y = FLOORS[f][0];
    c.fillStyle = '#fff9ea';
    c.fillRect(0, Y(y) - 3, W, 5);
    c.fillStyle = 'rgba(95,72,45,0.42)';
    c.fillRect(0, Y(y) + 2, W, 2.5);
  }
  // wrought-iron balconies: continuous on floors 2 and 5, single on 3 and 4
  const rail = (x, y, w, hh) => {
    c.fillStyle = 'rgba(28,30,36,0.5)';
    c.fillRect(x, Y(y + hh), w, hh);
    c.fillStyle = 'rgba(24,26,32,0.95)';
    c.fillRect(x, Y(y + hh), w, 3);
    c.fillRect(x, Y(y + 2), w, 2.5);
    for (let i = 0; i < w; i += 7) c.fillRect(x + i, Y(y + hh), 2, hh);
  };
  rail(0, FLOORS[2][0] + 2, W, 22);
  rail(0, FLOORS[5][0] + 2, W, 18);
  for (const f of [3, 4]) for (let k = 0; k < 8; k++) rail(k * BW + BW / 2 - 33, FLOORS[f][0] + 9, 66, 15);
  // ground floor: a cafe, a carriage door, a shop, a bakery, a door, a brasserie
  const shop = (x, w, frame, glassA, glassB, sign) => {
    c.fillStyle = frame;
    c.fillRect(x, Y(94), w, 94);
    const g = c.createLinearGradient(0, Y(72), 0, Y(10));
    g.addColorStop(0, glassA);
    g.addColorStop(1, glassB);
    c.fillStyle = g;
    c.fillRect(x + 6, Y(72), w - 12, 62);
    c.fillStyle = frame;
    const n = Math.round(w / 56);
    for (let i = 1; i < n; i++) c.fillRect(x + (i * w) / n - 2, Y(72), 4, 62);
    c.fillStyle = sign;
    c.fillRect(x + 14, Y(88), w - 28, 8);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(x, Y(10), w, 10);
  };
  const door = (dx, leaf) => {
    c.fillStyle = '#fbf3e0';
    c.beginPath();
    c.moveTo(dx - 40, Y(0));
    c.lineTo(dx - 40, Y(60));
    c.arc(dx, Y(60), 40, Math.PI, 0);
    c.lineTo(dx + 40, Y(0));
    c.fill();
    c.fillStyle = leaf;
    c.beginPath();
    c.moveTo(dx - 31, Y(0));
    c.lineTo(dx - 31, Y(58));
    c.arc(dx, Y(58), 31, Math.PI, 0);
    c.lineTo(dx + 31, Y(0));
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.14)';
    c.fillRect(dx - 24, Y(50), 20, 40);
    c.fillRect(dx + 4, Y(50), 20, 40);
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.fillRect(dx - 1, Y(88), 2, 88);
  };
  shop(8, 240, '#6b1f26', '#f0b45e', '#9a5a2a', '#e8c873');
  door(320, '#2f4d66');
  shop(392, 112, '#234a3a', '#7d6a4a', '#3b3a36', '#d9c98f');
  shop(520, 112, '#a8782a', '#f6d28a', '#b9772f', '#fff3cf');
  door(704, '#2f4a3a');
  shop(776, 240, '#22262b', '#e9b060', '#8a5226', '#d9b25a');
  // grime at the foot, shade under the cornice
  let g = c.createLinearGradient(0, Y(0), 0, Y(26));
  g.addColorStop(0, 'rgba(80,60,40,0.28)');
  g.addColorStop(1, 'rgba(80,60,40,0)');
  c.fillStyle = g;
  c.fillRect(0, Y(26), W, 26);
  g = c.createLinearGradient(0, 0, 0, 16);
  g.addColorStop(0, 'rgba(70,50,35,0.4)');
  g.addColorStop(1, 'rgba(70,50,35,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, 16);
}

// The Louvre: rusticated arcade, a tall pedimented window between engaged
// columns, and an attic with carved reliefs. 256 px tall, eight bays.
function paintLouvre(c, em) {
  const H = 256;
  const Y = (y) => H - y;
  const rng = mulberry(1190);
  if (!em) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#f8eed6');
    g.addColorStop(1, '#e2d2b0');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, H);
  }
  for (let k = 0; k < 8; k++) {
    const x = k * 128;
    const cx = x + 64;
    const arch = (r, y0, sp) => {
      c.beginPath();
      c.moveTo(cx - r, Y(y0));
      c.lineTo(cx - r, Y(sp));
      c.arc(cx, Y(sp), r, Math.PI, 0);
      c.lineTo(cx + r, Y(y0));
      c.fill();
    };
    if (em) {
      if (k % 3 === 1) {
        c.fillStyle = '#c98a3e';
        arch(27, 0, 52);
      }
      if (k % 4 === 2) {
        c.fillStyle = '#e0a455';
        c.fillRect(cx - 20, Y(176), 40, 58);
      }
      continue;
    }
    // ground arcade
    c.fillStyle = 'rgba(120,95,60,0.15)';
    for (let y = 10; y < 100; y += 13) c.fillRect(x, Y(y), 128, 2);
    c.fillStyle = '#fdf5e1';
    arch(36, 0, 52);
    let g = c.createLinearGradient(0, Y(80), 0, Y(0));
    g.addColorStop(0, '#6a7688');
    g.addColorStop(1, '#2c3440');
    c.fillStyle = g;
    arch(27, 0, 52);
    c.fillStyle = 'rgba(240,232,214,0.85)';
    c.fillRect(cx - 1.5, Y(79), 3, 79);
    c.fillRect(cx - 27, Y(52), 54, 2.5);
    c.fillStyle = '#fffaf0';
    c.fillRect(cx - 6, Y(96), 12, 12);
    // first cornice
    c.fillStyle = '#fff9e8';
    c.fillRect(x, Y(108), 128, 7);
    c.fillStyle = 'rgba(95,72,45,0.42)';
    c.fillRect(x, Y(101), 128, 3);
    // tall window with a pediment, triangular and curved by turns
    c.fillStyle = 'rgba(105,80,50,0.3)';
    c.fillRect(cx - 30, Y(116), 60, 3);
    c.fillStyle = '#fdf6e4';
    c.fillRect(cx - 27, Y(180), 54, 66);
    g = c.createLinearGradient(0, Y(176), 0, Y(118));
    g.addColorStop(0, '#75839a');
    g.addColorStop(1, '#313a48');
    c.fillStyle = g;
    c.fillRect(cx - 20, Y(176), 40, 58);
    c.fillStyle = 'rgba(240,232,214,0.9)';
    c.fillRect(cx - 1.5, Y(176), 3, 58);
    c.fillRect(cx - 20, Y(158), 40, 2.5);
    c.fillStyle = '#fffaf0';
    c.beginPath();
    if (k % 2) {
      c.moveTo(cx - 33, Y(182));
      c.lineTo(cx, Y(196));
      c.lineTo(cx + 33, Y(182));
    } else {
      c.moveTo(cx - 33, Y(182));
      c.quadraticCurveTo(cx, Y(204), cx + 33, Y(182));
    }
    c.fill();
    c.fillStyle = 'rgba(95,72,45,0.35)';
    c.fillRect(cx - 33, Y(182), 66, 2);
    // engaged columns on the bay lines
    for (const px of [x, x + 116]) {
      c.fillStyle = 'rgba(255,252,240,0.7)';
      c.fillRect(px, Y(196), 12, 88);
      c.fillStyle = 'rgba(110,85,55,0.22)';
      c.fillRect(px + 9, Y(196), 3, 88);
      c.fillStyle = '#fffaf0';
      c.fillRect(px - 2, Y(198), 16, 6);
    }
    // second cornice and attic with reliefs
    c.fillStyle = '#fff9e8';
    c.fillRect(x, Y(206), 128, 7);
    c.fillStyle = 'rgba(95,72,45,0.42)';
    c.fillRect(x, Y(199), 128, 3);
    c.fillStyle = 'rgba(125,98,62,0.3)';
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.arc(x + 10 + rng() * 108, Y(214 + rng() * 26), 2.5 + rng() * 3.5, 0, TAU);
      c.fill();
    }
    c.fillStyle = '#fdf6e4';
    c.fillRect(cx - 19, Y(240), 38, 30);
    c.fillStyle = '#3a4352';
    c.fillRect(cx - 15, Y(237), 30, 24);
    // crowning cornice
    c.fillStyle = '#fffaf0';
    c.fillRect(x, 0, 128, 8);
    c.fillStyle = 'rgba(80,60,40,0.4)';
    c.fillRect(x, 8, 128, 4);
  }
  if (em) return;
  const g = c.createLinearGradient(0, Y(0), 0, Y(20));
  g.addColorStop(0, 'rgba(80,60,40,0.25)');
  g.addColorStop(1, 'rgba(80,60,40,0)');
  c.fillStyle = g;
  c.fillRect(0, Y(20), 1024, 20);
}

// Notre-Dame: a clerestory bay (x 0..128) and an aisle bay (x 128..256).
function paintGothic(c, em) {
  const H = 256;
  const Y = (y) => H - y;
  const rng = mulberry(1163);
  const lancet = (cx, y0, w, h) => {
    const ys = Y(y0 + h - w * 0.866);
    c.beginPath();
    c.moveTo(cx - w / 2, Y(y0));
    c.lineTo(cx - w / 2, ys);
    c.arc(cx + w / 2, ys, w, Math.PI, (Math.PI * 4) / 3);
    c.arc(cx - w / 2, ys, w, (Math.PI * 5) / 3, TAU);
    c.lineTo(cx + w / 2, Y(y0));
    c.closePath();
  };
  const glass = (cx, y0, w, h) => {
    if (em) {
      c.fillStyle = '#5a4526';
      lancet(cx, y0, w, h);
      c.fill();
      return;
    }
    c.fillStyle = '#fbf4e2';
    lancet(cx, y0 - 6, w + 16, h + 14);
    c.fill();
    const g = c.createLinearGradient(0, Y(y0 + h), 0, Y(y0));
    g.addColorStop(0, '#53659c');
    g.addColorStop(1, '#27304f');
    c.fillStyle = g;
    lancet(cx, y0, w, h);
    c.fill();
    c.save();
    lancet(cx, y0, w, h);
    c.clip();
    const tones = ['rgba(214,70,58,0.55)', 'rgba(236,186,70,0.5)', 'rgba(86,140,222,0.6)', 'rgba(150,90,190,0.45)'];
    for (let i = 0; i < 26; i++) {
      c.fillStyle = tones[(rng() * tones.length) | 0];
      c.fillRect(cx - w / 2 + rng() * w, Y(y0 + rng() * h), 5 + rng() * 5, 5 + rng() * 6);
    }
    // stone tracery: a mullion, two heads and an oculus
    c.strokeStyle = c.fillStyle = 'rgba(248,240,222,0.95)';
    c.fillRect(cx - 2, Y(y0 + h * 0.62), 4, h * 0.62);
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(cx, Y(y0 + h * 0.72), w * 0.2, 0, TAU);
    c.stroke();
    c.beginPath();
    c.arc(cx - w / 4, Y(y0 + h * 0.52), w / 4, Math.PI, 0);
    c.arc(cx + w / 4, Y(y0 + h * 0.52), w / 4, Math.PI, 0);
    c.stroke();
    c.restore();
  };
  if (!em) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#f6eeda');
    g.addColorStop(1, '#dfd2b6');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, H);
    for (const x of [0, 128]) {
      c.fillStyle = 'rgba(110,85,55,0.16)';
      c.fillRect(x, 0, 9, H);
      c.fillRect(x + 119, 0, 9, H);
      c.fillStyle = 'rgba(110,85,55,0.12)';
      for (let y = 22; y < H; y += 26) c.fillRect(x, y, 128, 1.5);
    }
  }
  glass(64, 24, 70, 200);
  glass(192, 34, 78, 150);
  if (em) return;
  // a little gable over the aisle window, and a base course
  c.strokeStyle = 'rgba(250,244,228,0.95)';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(140, Y(196));
  c.lineTo(192, Y(244));
  c.lineTo(244, Y(196));
  c.stroke();
  c.fillStyle = '#fbf4e2';
  c.fillRect(128, Y(24), 128, 6);
  c.fillRect(0, Y(14), 128, 6);
}

let _atlas = null;
function atlasTex() {
  if (_atlas) return _atlas;
  const paint = (c, em) => {
    c.fillStyle = em ? '#000' : '#e9dcc0';
    c.fillRect(0, 0, 1024, 1024);
    paintHaussmann(c, em);
    c.save();
    c.translate(0, 512);
    paintLouvre(c, em);
    c.restore();
    c.save();
    c.translate(0, 768);
    paintGothic(c, em);
    c.restore();
  };
  const map = canvasTex(1024, 1024, (c) => paint(c, false));
  const emissiveMap = canvasTex(1024, 1024, (c) => paint(c, true));
  map.wrapS = emissiveMap.wrapS = THREE.RepeatWrapping;
  _atlas = { map, emissiveMap };
  return _atlas;
}

// Iron lattice: one X-braced panel with chords, on a transparent ground.
function latticeTex() {
  const t = canvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = '#fff';
    c.fillRect(0, 0, 11, h);
    c.fillRect(w - 11, 0, 11, h);
    c.fillRect(0, 0, w, 6);
    c.fillRect(0, h - 6, w, 6);
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(4, 4);
    c.lineTo(w - 4, h - 4);
    c.moveTo(w - 4, 4);
    c.lineTo(4, h - 4);
    c.stroke();
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(w / 2, 0);
    c.lineTo(w, h / 2);
    c.lineTo(w / 2, h);
    c.lineTo(0, h / 2);
    c.closePath();
    c.stroke();
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ---------- the Eiffel Tower ----------

function eiffel(K, cx, cz) {
  const { b, lat } = K;
  const P1 = 0.95;
  const P2 = 1.92;
  const P3 = 4.58;
  const MERGE = 3.0;
  const outer = (y) => (y <= P1 ? lerp(1.04, 0.545, y / P1) : y <= P2 ? lerp(0.545, 0.31, (y - P1) / (P2 - P1)) : 0.08 + 0.23 * Math.pow((P3 - y) / (P3 - P2), 1.7));
  const inner = (y) => (y <= P1 ? lerp(0.63, 0.29, y / P1) : y <= P2 ? lerp(0.29, 0.14, (y - P1) / (P2 - P1)) : Math.max(0, 0.14 * (1 - (y - P2) / (MERGE - P2))));
  const tone = (y) => mix(EIFFEL_LO, EIFFEL_HI, Math.min(1, y / 4.8));
  const W = (x, y, z) => [cx + x, Y0 + y, cz + z];

  // four lattice legs
  const legLevels = [0.05, 0.34, 0.63, 0.9, null, 1.04, 1.33, 1.61, 1.88, null, 1.98, 2.3, 2.64, MERGE];
  for (let i = 0; i < legLevels.length - 1; i++) {
    const y0 = legLevels[i];
    const y1 = legLevels[i + 1];
    if (y0 === null || y1 === null) continue;
    const o0 = outer(y0);
    const o1 = outer(y1);
    const i0 = inner(y0);
    const i1 = inner(y1);
    const c0 = tone(y0);
    const c1 = tone(y1);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        lat.quad(W(sx * i0, y0, sz * o0), W(sx * o0, y0, sz * o0), W(sx * o1, y1, sz * o1), W(sx * i1, y1, sz * o1), 0, 0, 1, 1, c0, c1);
        lat.quad(W(sx * o0, y0, sz * i0), W(sx * o0, y0, sz * o0), W(sx * o1, y1, sz * o1), W(sx * o1, y1, sz * i1), 0, 0, 1, 1, c0, c1);
        if (i0 > 0.02) {
          lat.quad(W(sx * i0, y0, sz * i0), W(sx * o0, y0, sz * i0), W(sx * o1, y1, sz * i1), W(sx * i1, y1, sz * i1), 0, 0, 1, 1, c0, c1);
          lat.quad(W(sx * i0, y0, sz * i0), W(sx * i0, y0, sz * o0), W(sx * i1, y1, sz * o1), W(sx * i1, y1, sz * i1), 0, 0, 1, 1, c0, c1);
        }
      }
    }
  }
  // the single tapering shaft above the point where the legs merge
  const shaft = [MERGE, 3.3, 3.57, 3.81, 4.02, 4.21, 4.38, 4.54];
  for (let i = 0; i < shaft.length - 1; i++) {
    const y0 = shaft[i];
    const y1 = shaft[i + 1];
    const o0 = outer(y0);
    const o1 = outer(y1);
    const c0 = tone(y0);
    const c1 = tone(y1);
    for (const s of [-1, 1]) {
      lat.quad(W(-o0, y0, s * o0), W(o0, y0, s * o0), W(o1, y1, s * o1), W(-o1, y1, s * o1), 0, 0, 1, 1, c0, c1);
      lat.quad(W(s * o0, y0, -o0), W(s * o0, y0, o0), W(s * o1, y1, o1), W(s * o1, y1, -o1), 0, 0, 1, 1, c0, c1);
    }
  }

  // the great arches and the lattice spandrels above them, one per side
  const slope = (1.04 - 0.545) / P1;
  const AY = 0.34;
  const archA = 0.56;
  const archB = 0.53;
  const eY = (x) => AY + archB * Math.sqrt(Math.max(0, 1 - (x / archA) * (x / archA)));
  const rot = (i, x, z) => (i === 0 ? [x, z] : i === 1 ? [z, -x] : i === 2 ? [-x, -z] : [-z, x]);
  for (let side = 0; side < 4; side++) {
    const ring = shearZ(G.extrude(archBand(0.475, 0.455, archA, archB, 16), 0.05), slope, 1.04 - slope * 0 + 0.0);
    ring.translate(0, AY, -slope * AY);
    b.add(ring, '#6b4a30', { at: [cx, Y0, cz], rot: [0, (side * Math.PI) / 2, 0], to: '#8a6542' });
    const n = 14;
    const top = 0.9;
    for (let k = 0; k < n; k++) {
      const xa = -archA + (k / n) * archA * 2;
      const xb = -archA + ((k + 1) / n) * archA * 2;
      const legTop = (x) => Math.min(top, (P1 * (0.63 - Math.abs(x))) / (0.63 - 0.29));
      const ya0 = eY(xa);
      const yb0 = eY(xb);
      const ya1 = Math.max(ya0, legTop(xa));
      const yb1 = Math.max(yb0, legTop(xb));
      if (ya1 - ya0 < 0.01 && yb1 - yb0 < 0.01) continue;
      const P = (x, y) => {
        const [rx, rz] = rot(side, x, outer(y) - 0.01);
        return W(rx, y, rz);
      };
      const us = 4.2;
      const q = lat;
      const cl = col(tone(0.6));
      q.vert(P(xa, ya0), xa * us, ya0 * us, cl);
      q.vert(P(xb, yb0), xb * us, yb0 * us, cl);
      q.vert(P(xb, yb1), xb * us, yb1 * us, cl);
      q.vert(P(xa, ya0), xa * us, ya0 * us, cl);
      q.vert(P(xb, yb1), xb * us, yb1 * us, cl);
      q.vert(P(xa, ya1), xa * us, ya1 * us, cl);
    }
  }

  // masonry feet
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.add(frustum(0.56, 0.56, 0.46, 0.46, 0.1, -sx * 0.03, -sz * 0.03), '#cdbb9b', { at: [cx + sx * 0.84, Y0, cz + sz * 0.84], to: '#eadcc0' });
    }
  }

  // platforms
  const deck = '#553a26';
  const deckHi = '#7a593c';
  const gold = '#ffd896';
  const platform = (y, hw, th, lights) => {
    b.add(G.box(hw * 2 - 0.04, th * 0.45, hw * 2 - 0.04, { base: true }), deck, { at: [cx, Y0 + y, cz] });
    b.add(G.box(hw * 2 + 0.06, th * 0.3, hw * 2 + 0.06, { base: true }), deckHi, { at: [cx, Y0 + y + th * 0.45, cz] });
    b.add(G.box(hw * 2, th * 0.5, hw * 2, { base: true }), deck, { at: [cx, Y0 + y + th * 0.75, cz], to: deckHi });
    if (lights) {
      for (let i = 0; i < 4; i++) {
        const [dx, dz] = rot(i, 0, hw + 0.004);
        b.add(G.box(hw * 1.7, th * 0.12, 0.006), gold, { at: [cx + dx, Y0 + y + th * 0.98, cz + dz], rot: [0, (i * Math.PI) / 2, 0], mat: 'glow' });
      }
    }
  };
  platform(0.89, 0.6, 0.16, true);
  platform(1.87, 0.345, 0.12, true);
  platform(2.97, 0.185, 0.05, false);
  // third platform, cupola and antenna
  b.add(G.box(0.2, 0.05, 0.2, { base: true }), deck, { at: [cx, Y0 + 4.52, cz] });
  b.add(G.box(0.26, 0.11, 0.26, { base: true }), deckHi, { at: [cx, Y0 + 4.57, cz], to: '#8f6c49' });
  b.add(G.box(0.24, 0.02, 0.24), gold, { at: [cx, Y0 + 4.63, cz], mat: 'glow' });
  b.add(frustum(0.3, 0.3, 0.15, 0.15, 0.05), deck, { at: [cx, Y0 + 4.68, cz] });
  b.add(G.box(0.14, 0.12, 0.14, { base: true }), deckHi, { at: [cx, Y0 + 4.73, cz] });
  b.add(ovoid(0.085, 0.13, 8, 4), deck, { at: [cx, Y0 + 4.85, cz], to: deckHi });
  b.add(G.cyl(0.008, 0.022, 0.5, 6, { base: true }), deck, { at: [cx, Y0 + 4.95, cz], to: '#8f6c49' });
  b.add(G.sphere(0.028, 8, 6), '#ffb07a', { at: [cx, Y0 + 5.46, cz], mat: 'glow' });
  return { topY: Y0 + 5.46 };
}

// ---------- the Arc de Triomphe ----------

function arcDeTriomphe(K, cx, cz) {
  const { b, rng } = K;
  const W = 2.04;
  const D = 1.0;
  const OW = 0.66;
  const SP = 0.98;
  const BODY = 1.5;
  const pierW = (W - OW) / 2;
  let y = Y0;
  b.add(G.box(W + 0.22, 0.04, D + 0.22, { base: true }), '#c4b08b', { at: [cx, y, cz] });
  b.add(G.box(W + 0.1, 0.05, D + 0.1, { base: true }), '#d6c4a0', { at: [cx, y + 0.04, cz] });
  y += 0.09;
  const base = y;
  b.add(G.extrude(arcadeOutline(W, BODY, [[0, OW, SP]], 14), D, { bevel: 0.012 }), STONE, { at: [cx, base, cz], to: STONE_HI });
  // archivolt and keystone, front and back
  b.add(G.extrude(archBand(OW / 2 - 0.002, OW / 2 - 0.002, OW / 2 + 0.075, OW / 2 + 0.075, 16), D + 0.05), TRIM, { at: [cx, base + SP, cz] });
  b.add(G.box(0.1, 0.16, D + 0.08), TRIM, { at: [cx, base + SP + OW / 2 + 0.07, cz] });
  for (const s of [-1, 1]) {
    const px = cx + s * (OW / 2 + pierW / 2);
    // plinth and impost mouldings on each pier
    b.add(G.box(pierW + 0.06, 0.16, D + 0.06, { base: true }), STONE_LO, { at: [px, base, cz], to: STONE });
    b.add(G.box(pierW + 0.05, 0.04, D + 0.05), TRIM, { at: [px, base + SP, cz] });
    for (const f of [-1, 1]) {
      const fz = cz + f * (D / 2);
      // high-relief sculpture group on its pedestal
      b.add(G.box(0.44, 0.1, 0.1, { base: true }), TRIM, { at: [px, base + 0.16, fz + f * 0.03] });
      const blobs = [[0, 0.42, 0.13, 1.5], [-0.09, 0.36, 0.1, 1.3], [0.1, 0.38, 0.1, 1.4], [0.02, 0.62, 0.09, 1.3], [-0.06, 0.7, 0.07, 1.2], [0.08, 0.76, 0.06, 1.5]];
      for (const [dx, dy, r, sy] of blobs) {
        b.add(G.ico(r, 1), '#f7edd8', { at: [px + dx * s, base + dy, fz + f * 0.035], scale: [1, sy, 0.55], mat: 'flat', to: '#fffaf0' });
      }
      // framed relief panel above
      b.add(G.box(0.5, 0.3, 0.03), TRIM, { at: [px, base + SP + 0.25, fz + f * 0.008] });
      b.add(G.box(0.42, 0.22, 0.03), '#cdb992', { at: [px, base + SP + 0.25, fz + f * 0.016] });
      for (let i = 0; i < 4; i++) {
        b.add(G.ico(0.05, 0), '#eadbb9', { at: [px - 0.14 + i * 0.095, base + SP + 0.22 + (i % 2) * 0.03, fz + f * 0.03], scale: [0.9, 1.5, 0.4], mat: 'flat' });
      }
    }
    // the smaller transverse arch, suggested on each flank
    const sideX = cx + s * (W / 2 + 0.002);
    const shape = arcadeOutline(0.4, 0.86, [], 4);
    void shape;
    const pts = [[-0.19, 0]];
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI - (i / 10) * Math.PI;
      pts.push([Math.cos(a) * 0.19, 0.6 + Math.sin(a) * 0.19]);
    }
    pts.push([0.19, 0]);
    b.add(G.extrude(pts, 0.03), '#8a7452', { at: [sideX, base + 0.02, cz], rot: [0, Math.PI / 2, 0], to: '#6d5a40' });
    b.add(G.extrude(archBand(0.19, 0.19, 0.235, 0.235, 10), 0.05), TRIM, { at: [sideX, base + 0.62, cz], rot: [0, Math.PI / 2, 0] });
  }
  // entablature
  y = base + BODY;
  b.add(G.box(W + 0.05, 0.045, D + 0.05, { base: true }), TRIM, { at: [cx, y, cz] });
  y += 0.045;
  b.add(G.box(W + 0.01, 0.15, D + 0.01, { base: true }), '#d4c19b', { at: [cx, y, cz], to: STONE });
  for (const f of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      b.add(G.box(0.045, 0.085 + rng() * 0.03, 0.02), '#f1e4c8', { at: [cx - W / 2 + 0.08 + i * ((W - 0.16) / 21), y + 0.07, cz + f * (D / 2 + 0.008)] });
    }
  }
  y += 0.15;
  b.add(G.box(W + 0.12, 0.035, D + 0.12, { base: true }), STONE_HI, { at: [cx, y, cz] });
  b.add(G.box(W + 0.24, 0.04, D + 0.24, { base: true }), TRIM, { at: [cx, y + 0.035, cz] });
  y += 0.075;
  // attic with its row of shields
  const AT = 0.42;
  b.add(G.box(W - 0.06, AT, D - 0.06, { base: true }), STONE, { at: [cx, y, cz], to: STONE_HI });
  for (const f of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = cx - W / 2 + 0.16 + i * ((W - 0.32) / 8);
      b.add(G.cyl(0.055, 0.055, 0.03, 10), '#f9efd9', { at: [x, y + AT * 0.52, cz + f * (D / 2 - 0.022)], rot: [Math.PI / 2, 0, 0] });
      if (i < 8) b.add(G.box(0.03, AT * 0.8, 0.025), '#d2bf98', { at: [x + (W - 0.32) / 16, y + AT * 0.5, cz + f * (D / 2 - 0.022)] });
    }
  }
  y += AT;
  b.add(G.box(W + 0.06, 0.05, D + 0.06, { base: true }), TRIM, { at: [cx, y, cz] });
  y += 0.05;
  b.add(G.box(W - 0.1, 0.05, D - 0.1, { base: true }), '#d9c8a4', { at: [cx, y, cz] });
  b.add(G.box(W - 0.3, 0.012, D - 0.3, { base: true }), '#b9a988', { at: [cx, y + 0.05, cz] });
  return { base, SP, OW, top: y + 0.06 };
}


// ---------- Sacre-Coeur on the Montmartre mound ----------

function sacreCoeur(K, cx, cz) {
  const { b, rng } = K;
  const MH = 0.45;
  const S = 0.84;
  // the mound
  const prof = [[1.8, 0], [1.66, 0.1], [1.45, 0.3], [1.3, 0.41], [1.18, 0.445], [0.5, MH], [0.002, MH]];
  b.add(G.lathe(prof, 28), '#557f3f', { at: [cx, Y0, cz], to: '#93b866', mat: 'flat' });
  const hillY = (r) => {
    for (let i = 0; i < prof.length - 1; i++) {
      if (r <= prof[i][0] && r >= prof[i + 1][0]) return lerp(prof[i][1], prof[i + 1][1], (prof[i][0] - r) / (prof[i][0] - prof[i + 1][0]));
    }
    return r > 1.8 ? 0 : MH;
  };
  // the basilica is modelled at full size and set on the mound a little smaller
  const L = placer(b, cx, Y0 + MH, cz - 0.05, 0, S);
  const A = (geo, color, x, yy, z, o = {}) => L(geo, color, { ...o, at: [x, yy, z] });

  // terrace
  A(G.cyl(1.36, 1.4, 0.05, 28, { base: true }), '#e2d9c6', 0, 0, 0.05);
  A(G.box(1.7, 0.07, 1.9, { base: true }), '#e9e1d0', 0, 0.03, 0.1);
  const f0 = 0.1; // floor of the church
  // nave block
  A(G.box(1.3, 0.82, 1.46, { base: true }), SACRE_LO, 0, f0, 0, { to: SACRE });
  A(G.box(1.36, 0.045, 1.52, { base: true }), SACRE_HI, 0, f0 + 0.82, 0);
  A(frustum(1.3, 1.46, 0.7, 0.8, 0.1), '#d8d2c6', 0, f0 + 0.865, 0, { to: '#ece7dc' });
  // side windows
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      A(G.box(0.012, 0.3, 0.1), '#5b6470', s * 0.652, f0 + 0.45, -0.5 + i * 0.33);
      A(G.cyl(0.05, 0.05, 0.012, 10), '#5b6470', s * 0.652, f0 + 0.6, -0.5 + i * 0.33, { rot: [0, 0, Math.PI / 2] });
    }
  }
  // portico: three round arches, balustrade, the two bronze horsemen
  const pz = 0.73 + 0.14;
  A(G.extrude(arcadeOutline(0.98, 0.6, [[-0.3, 0.2, 0.3], [0, 0.2, 0.3], [0.3, 0.2, 0.3]], 8), 0.28, { bevel: 0.008 }), SACRE, 0, f0, pz, { to: SACRE_HI });
  A(G.box(0.9, 0.5, 0.02), '#6a6258', 0, f0 + 0.25, pz - 0.12);
  A(G.box(1.04, 0.04, 0.34, { base: true }), SACRE_HI, 0, f0 + 0.6, pz);
  A(G.box(0.98, 0.06, 0.02, { base: true }), SACRE, 0, f0 + 0.64, pz + 0.14);
  for (const s of [-1, 1]) {
    A(G.box(0.14, 0.12, 0.2, { base: true }), SACRE_HI, s * 0.42, f0 + 0.64, pz + 0.02);
    A(G.ico(0.07, 1), '#5e9a86', s * 0.42, f0 + 0.83, pz + 0.02, { scale: [0.7, 0.9, 1.5], mat: 'flat', to: '#8fc3ae' });
    A(G.ico(0.04, 0), '#5e9a86', s * 0.42, f0 + 0.94, pz, { scale: [0.8, 1.6, 0.8], mat: 'flat', to: '#8fc3ae' });
  }
  // front gable with its niche and statue
  A(G.box(0.56, 0.42, 0.12, { base: true }), SACRE, 0, f0 + 0.64, 0.7, { to: SACRE_HI });
  A(G.prism(0.66, 0.2, 0.16), SACRE_HI, 0, f0 + 1.06, 0.7);
  A(G.box(0.12, 0.2, 0.02), '#6a6258', 0, f0 + 0.86, 0.765);
  A(G.cyl(0.06, 0.06, 0.02, 10), '#6a6258', 0, f0 + 0.96, 0.765, { rot: [Math.PI / 2, 0, 0] });
  A(G.ico(0.035, 0), SACRE_HI, 0, f0 + 0.84, 0.78, { scale: [0.8, 2, 0.6], mat: 'flat' });
  A(G.cyl(0.006, 0.006, 0.12, 4, { base: true }), '#d9c070', 0, f0 + 1.26, 0.7, { mat: 'metal' });
  A(G.box(0.07, 0.012, 0.012), '#d9c070', 0, f0 + 1.34, 0.7, { mat: 'metal' });

  // the great elongated dome on its colonnaded drum
  const domeAt = (x, z, yb, R, drumH, domeH, cols) => {
    A(G.cyl(R * 1.08, R * 1.12, drumH * 0.2, 16, { base: true }), SACRE, x, yb, z);
    A(G.cyl(R * 0.9, R * 0.9, drumH, 16, { base: true }), '#b9b0a0', x, yb, z, { to: '#d9d2c4' });
    for (let i = 0; i < cols; i++) {
      const a = ((i + 0.5) / cols) * TAU;
      A(G.cyl(R * 0.075, R * 0.075, drumH * 0.8, 6, { base: true }), SACRE_HI, x + Math.cos(a) * R * 0.99, yb + drumH * 0.2, z + Math.sin(a) * R * 0.99);
    }
    A(G.cyl(R * 1.12, R * 1.08, drumH * 0.14, 16, { base: true }), SACRE_HI, x, yb + drumH, z);
    A(ovoid(R, domeH, 16, 9, 0.92), SACRE_LO, x, yb + drumH * 1.14, z, { to: SACRE_HI });
    // lantern
    const ly = yb + drumH * 1.14 + domeH * 0.97;
    A(G.cyl(R * 0.2, R * 0.24, R * 0.5, 8, { base: true }), SACRE, x, ly, z);
    A(ovoid(R * 0.24, R * 0.5, 8, 4), SACRE_HI, x, ly + R * 0.5, z);
    A(G.cyl(0.006, 0.006, R * 0.5, 4, { base: true }), '#d9c070', x, ly + R * 0.95, z, { mat: 'metal' });
    return ly + R * 1.45;
  };
  const topDome = domeAt(0, -0.05, f0 + 0.92, 0.37, 0.46, 0.86, 16);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) domeAt(sx * 0.47, -0.05 + sz * 0.5, f0 + 0.865, 0.16, 0.2, 0.36, 8);

  // the bell tower behind
  const tz = -0.98;
  A(G.box(0.4, 2.0, 0.4, { base: true }), SACRE_LO, 0, f0, tz, { to: SACRE_HI });
  for (const [dx, dz, ry] of [[0, 1, 0], [1, 0, Math.PI / 2], [-1, 0, Math.PI / 2]]) {
    for (const o of [-0.09, 0.09]) {
      A(G.box(0.09, 0.4, 0.012), '#565e68', dx * 0.202 + (ry ? 0 : o), f0 + 1.62, tz + dz * 0.202 + (ry ? o : 0), { rot: [0, ry, 0] });
      A(G.cyl(0.045, 0.045, 0.012, 8), '#565e68', dx * 0.202 + (ry ? 0 : o), f0 + 1.82, tz + dz * 0.202 + (ry ? o : 0), { rot: ry ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0] });
    }
    A(G.box(0.07, 0.5, 0.012), '#8d8a84', dx * 0.202, f0 + 0.9, tz + dz * 0.202, { rot: [0, ry, 0] });
  }
  A(G.box(0.46, 0.05, 0.46, { base: true }), SACRE_HI, 0, f0 + 1.38, tz);
  A(G.box(0.48, 0.06, 0.48, { base: true }), SACRE_HI, 0, f0 + 2.0, tz);
  A(G.cyl(0.19, 0.21, 0.12, 8, { base: true }), SACRE, 0, f0 + 2.06, tz);
  A(ovoid(0.19, 0.4, 8, 6, 0.92), SACRE_LO, 0, f0 + 2.18, tz, { to: SACRE_HI });
  A(G.cyl(0.006, 0.006, 0.14, 4, { base: true }), '#d9c070', 0, f0 + 2.56, tz, { mat: 'metal' });

  // the flight of steps down the hill, with balustrades and lanterns
  const steps = 8;
  const zTop = 1.14;
  const zBot = 1.84;
  for (let i = 0; i < steps; i++) {
    const k = i / (steps - 1);
    b.add(G.box(0.5, 0.08, 0.1), i % 3 === 2 ? '#efe7d6' : '#e2d8c4', { at: [cx, Y0 + lerp(MH - 0.02, 0, k), cz + lerp(zTop, zBot, k)] });
  }
  const run = Math.hypot(zBot - zTop, MH);
  const ang = Math.atan2(MH, zBot - zTop);
  for (const s of [-1, 1]) {
    b.add(G.box(0.06, 0.08, run + 0.08), SACRE_HI, { at: [cx + s * 0.29, Y0 + MH / 2 + 0.05, cz + (zTop + zBot) / 2], rot: [ang, 0, 0] });
    for (const k of [0.02, 0.98]) parisLamp(b, cx + s * 0.29, cz + lerp(zTop, zBot, k), { y: Y0 + lerp(MH, 0, k) + 0.07, h: 0.4 });
  }
  // lawns: trees on the slopes
  for (let i = 0; i < 22; i++) {
    const a = rng() * TAU;
    const r = 1.3 + rng() * 0.5;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.abs(x) < 0.5 && z > 0) continue;
    const back = z < -0.4;
    planeTree(b, cx + x, cz + z, { y: Y0 + hillY(r) - 0.03, s: back ? 0.9 + rng() * 0.3 : 0.5 + rng() * 0.25, dark: back, lite: true });
  }
  // a dark belt of trees behind the basilica so the white stone stands out
  for (let i = 0; i < 6; i++) {
    b.add(G.ico(0.42 + rng() * 0.15, 1), '#3f6a3a', { at: [cx - 1.4 + i * 0.56, Y0 + 0.7 + rng() * 0.3, cz - 1.5 - rng() * 0.12], scale: [1, 1.1, 0.75], mat: 'flat', to: '#7da355' });
  }
  return { top: Y0 + MH + topDome * S };
}

// ---------- Haussmann apartment blocks ----------

const TINTS = ['#ffffff', '#fbf1e0', '#f3e6d0', '#fff6e6', '#efe6d8', '#f6ead8'];
const FULL_H = 1.85;
const AWNINGS = { red: AWNING, green: '#2f5a45', navy: '#2a4263', ochre: '#c98f2e' };
// mansard low, mansard high, ridge, flat roof low, flat roof high
const ROOFS = {
  zinc: [ZINC, ZINC_HI, '#55667a', '#8fa0b3', '#b4c1cf'],
  slate: ['#4a5666', '#77869a', '#3c4654', '#69788c', '#8c9aad'],
};

// o: floors (5 or 6), hs (height scale), roof ('zinc' | 'slate'), tall (a
// two-tier mansard), endL / endR (an exposed end), awning (a kind, front row
// only), lite (0 full detail, 1 back rows, 2 roofs only).
function haussmann(K, x, z, w, d, o = {}) {
  const { b, fac, rng } = K;
  const lite = o.lite || 0;
  const vf = (o.floors || 6) === 6 ? 1 : V_BALCONY_5;
  const hs = o.hs || 1;
  const h = FULL_H * hs * vf;
  const tint = o.tint || TINTS[(rng() * TINTS.length) | 0];
  const [rLo, rHi, rRidge, rTopLo, rTopHi] = ROOFS[o.roof || 'zinc'];
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const zb = z - d / 2;
  const zf = z + d / 2;
  const top = Y0 + h;
  const bays = Math.max(2, Math.round(w / 0.3));
  const off = (rng() * 8) | 0;
  const v1 = HV0 + (1 - HV0) * vf;
  // plain core (also fills party walls where a neighbour is lower)
  b.add(G.box(w, h, d - 0.012, { base: true }), '#d9c8a8', { at: [x, Y0, z], to: '#eadcc0' });
  fac.quad([x0, Y0, zf], [x1, Y0, zf], [x1, top, zf], [x0, top, zf], off / 8, HV0, (off + bays) / 8, v1, tint);
  const sb = Math.max(2, Math.round(d / 0.3));
  if (o.endR) fac.quad([x1 + 0.004, Y0, zf], [x1 + 0.004, Y0, zb], [x1 + 0.004, top, zb], [x1 + 0.004, top, zf], (off + 2) / 8, HV0, (off + 2 + sb) / 8, v1, tint);
  if (o.endL) fac.quad([x0 - 0.004, Y0, zb], [x0 - 0.004, Y0, zf], [x0 - 0.004, top, zf], [x0 - 0.004, top, zb], (off + 5) / 8, HV0, (off + 5 + sb) / 8, v1, tint);

  // balcony slabs with iron rails, window boxes, and the cornice
  const exL = o.endL ? 0.045 : 0;
  const exR = o.endR ? 0.045 : 0;
  const lw = w + exL + exR;
  const lx = x + (exR - exL) / 2;
  const bw = w / bays;
  if (lite < 2) {
    for (const v of vf === 1 ? [V_BALCONY_2, V_BALCONY_5] : [V_BALCONY_2]) {
      const yy = Y0 + FULL_H * hs * v;
      b.add(G.box(lw, 0.016, 0.05), TRIM, { at: [lx, yy, zf + 0.025] });
      b.add(G.box(lw, 0.05, 0.007), IRON, { at: [lx, yy + 0.033, zf + 0.046] });
      if (o.endR) {
        b.add(G.box(0.05, 0.016, d), TRIM, { at: [x1 + 0.025, yy, z] });
        b.add(G.box(0.007, 0.05, d), IRON, { at: [x1 + 0.046, yy + 0.033, z] });
      }
      if (o.endL) {
        b.add(G.box(0.05, 0.016, d), TRIM, { at: [x0 - 0.025, yy, z] });
        b.add(G.box(0.007, 0.05, d), IRON, { at: [x0 - 0.046, yy + 0.033, z] });
      }
      if (!lite && v === V_BALCONY_2) {
        for (let i = 0; i < bays; i++) {
          if (rng() < 0.35) b.add(G.box(bw * 0.5, 0.028, 0.03), rng() < 0.5 ? '#c8433d' : rng() < 0.5 ? '#e07a9a' : '#5f9a4a', { at: [x0 + (i + 0.5) * bw, yy + 0.028, zf + 0.036] });
        }
      }
    }
  }
  b.add(G.box(lw + (o.endL ? 0.03 : 0) + (o.endR ? 0.03 : 0), 0.05, d + 0.12, { base: true }), TRIM, { at: [lx, top, z] });

  // mansard
  const ry = top + 0.05;
  const tall = !!o.tall;
  const hr = o.roofH || (tall ? 0.42 : 0.26);
  const m = tall ? 0.17 : 0.13;
  const mL = o.endL ? m : 0;
  const mR = o.endR ? m : 0;
  const w1 = w - mL - mR;
  const d1 = d - m * 2;
  const ox = (mL - mR) / 2;
  b.add(frustum(w, d + 0.03, w1, d1, hr, ox, 0), rLo, { at: [x, ry, z], to: rHi });
  b.add(G.box(w1 + 0.02, 0.02, d1 + 0.03, { base: true }), rRidge, { at: [x + ox, ry + hr, z] });
  b.add(frustum(w1, d1, w1 - (mL ? 0.3 : 0) - (mR ? 0.3 : 0), d1 * 0.12, 0.09, (mL ? 0.15 : 0) - (mR ? 0.15 : 0), 0), rTopLo, { at: [x + ox, ry + hr + 0.02, z], to: rTopHi });

  // dormer windows along the front (and on exposed ends)
  const dormer = (px, pz, rotY, yy = 0.085, sc = 1) => {
    const lit = rng() < 0.22;
    const fx = Math.sin(rotY);
    const fz = Math.cos(rotY);
    b.add(G.box(0.105 * sc, 0.15 * sc, 0.15), TRIM, { at: [px - fx * 0.075, ry + yy, pz - fz * 0.075], rot: [0, rotY, 0] });
    b.add(G.prism(0.135 * sc, 0.05 * sc, 0.17), rRidge, { at: [px - fx * 0.075, ry + yy + 0.075 * sc, pz - fz * 0.075], rot: [0, rotY, 0] });
    b.add(G.box(0.062 * sc, 0.095 * sc, 0.008), lit ? '#ffd27c' : '#3a4656', { at: [px + fx * 0.002, ry + yy, pz + fz * 0.002], rot: [0, rotY, 0], mat: lit ? 'glow' : 'matte' });
  };
  for (let i = 0; i < bays; i++) {
    const px = x0 + (i + 0.5) * bw;
    if (px < x0 + mL + 0.06 || px > x1 - mR - 0.06) continue;
    if (rng() < 0.12) continue;
    dormer(px, zf - 0.015, 0);
    if (tall && lite < 2) dormer(px, zf - 0.015 - m * 0.62, 0, 0.3, 0.7);
  }
  if (lite < 2) {
    if (o.endR) for (let i = 1; i < sb - 1; i++) dormer(x1 - 0.015, zb + (i + 0.5) * (d / sb), Math.PI / 2);
    if (o.endL) for (let i = 1; i < sb - 1; i++) dormer(x0 + 0.015, zb + (i + 0.5) * (d / sb), -Math.PI / 2);
  }

  // chimney walls on the party lines, with rows of terracotta pots
  const stack = (px) => {
    const len = d1 * (0.5 + rng() * 0.25);
    const cz2 = z + (rng() - 0.5) * (d1 - len) * 0.8;
    const sh = hr + 0.2 + rng() * 0.08;
    b.add(G.box(0.075, sh, len, { base: true }), '#cdb894', { at: [px, ry, cz2], to: '#eadbbd' });
    b.add(G.box(0.1, 0.022, len + 0.03, { base: true }), '#b9a583', { at: [px, ry + sh, cz2] });
    const n = Math.max(3, Math.round(len / (lite ? 0.14 : 0.085)));
    for (let i = 0; i < n; i++) {
      b.add(G.cyl(0.015, 0.02, 0.06 + rng() * 0.03, 5, { base: true }), rng() < 0.8 ? POT : '#b25a36', { at: [px, ry + sh + 0.02, cz2 - len / 2 + (i + 0.5) * (len / n)] });
    }
  };
  if (!o.endL) stack(x0);
  else stack(x0 + mL + 0.25);
  if (o.endR) stack(x1 - mR - 0.25);
  if (w > 1.7) stack(x + (rng() - 0.5) * 0.3);
  // a roof terrace or a skylight on the flat of some roofs
  if (lite < 2 && rng() < 0.4) {
    const tx = x + ox + (rng() - 0.5) * w1 * 0.4;
    if (rng() < 0.5) {
      b.add(G.box(0.26, 0.05, d1 * 0.3, { base: true }), '#bcd3de', { at: [tx, ry + hr + 0.06, z], mat: 'glass' });
    } else {
      b.add(G.box(0.34, 0.03, d1 * 0.3, { base: true }), '#9a7a58', { at: [tx, ry + hr + 0.07, z] });
      for (let i = 0; i < 3; i++) b.add(G.ico(0.05, 0), '#5f9a4a', { at: [tx - 0.12 + i * 0.12, ry + hr + 0.13, z - d1 * 0.12], mat: 'flat' });
    }
  }

  // awning over the pavement, with terrace tables and bistro chairs
  if (o.awning && !lite) {
    const aw = w * (0.56 + rng() * 0.3);
    const ax = x0 + aw / 2 + 0.06 + rng() * (w - aw - 0.12);
    const kind = o.awning;
    const n = Math.max(4, Math.round(aw / 0.085));
    const sw = aw / n;
    for (let i = 0; i < n; i++) {
      const c = kind === 'stripe' ? (i % 2 ? '#f4ead6' : AWNING) : AWNINGS[kind] || AWNING;
      if (kind !== 'stripe' && i > 0) break;
      const pw = kind === 'stripe' ? sw : aw;
      const px = kind === 'stripe' ? ax - aw / 2 + (i + 0.5) * sw : ax;
      b.add(G.box(pw, 0.012, 0.23), c, { at: [px, Y0 + 0.315, zf + 0.105], rot: [0.42, 0, 0] });
      b.add(G.box(pw, 0.04, 0.008), c, { at: [px, Y0 + 0.25, zf + 0.212] });
    }
    const tables = Math.min(4, Math.max(2, Math.round(aw / 0.3)));
    for (let i = 0; i < tables; i++) cafeTable(b, ax - aw / 2 + (i + 0.5) * (aw / tables), zf + 0.2 + (i % 2) * 0.13, { rng });
    // a green pharmacy cross now and then
    if (rng() < 0.2) {
      b.add(G.box(0.09, 0.03, 0.02), '#52e07a', { at: [x1 - 0.12, Y0 + 0.5, zf + 0.05], mat: 'glow' });
      b.add(G.box(0.03, 0.09, 0.02), '#52e07a', { at: [x1 - 0.12, Y0 + 0.5, zf + 0.05], mat: 'glow' });
    }
  }
  return { top: ry + hr };
}

// A domed corner rotunda, the hinge of a Haussmann block at a street corner.
function rotunda(K, cx, cz, r, o = {}) {
  const { b, fac, rng } = K;
  const h = FULL_H * (o.hs || 1.02);
  const top = Y0 + h;
  const tint = TINTS[(rng() * TINTS.length) | 0];
  const [rLo, rHi] = ROOFS[o.roof || 'slate'];
  const n = 10;
  b.add(G.cyl(r - 0.008, r - 0.008, h, n, { base: true }), '#d9c8a8', { at: [cx, Y0, cz], rot: [0, Math.PI / n, 0] });
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU;
    const a1 = ((i + 1) / n) * TAU;
    const p0 = [cx + Math.sin(a0) * r, cz + Math.cos(a0) * r];
    const p1 = [cx + Math.sin(a1) * r, cz + Math.cos(a1) * r];
    const k = (i * 3 + 2) % 8;
    fac.quad([p0[0], Y0, p0[1]], [p1[0], Y0, p1[1]], [p1[0], top, p1[1]], [p0[0], top, p0[1]], (k + 0.12) / 8, HV0, (k + 0.88) / 8, 1, tint);
  }
  for (const v of [V_BALCONY_2, V_BALCONY_5]) {
    b.add(G.cyl(r + 0.045, r + 0.045, 0.016, 14), TRIM, { at: [cx, Y0 + h * v, cz] });
    b.add(G.cyl(r + 0.046, r + 0.046, 0.05, 14, { open: true }), IRON, { at: [cx, Y0 + h * v + 0.033, cz] });
  }
  b.add(G.cyl(r + 0.07, r + 0.04, 0.05, 14, { base: true }), TRIM, { at: [cx, top, cz] });
  b.add(G.cyl(r * 0.84, r * 0.9, 0.12, 14, { base: true }), '#e6d8ba', { at: [cx, top + 0.05, cz], to: '#f6ecd4' });
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * TAU;
    b.add(G.cyl(0.035, 0.035, 0.02, 8), '#3a4656', { at: [cx + Math.sin(a) * r * 0.87, top + 0.11, cz + Math.cos(a) * r * 0.87], rot: [Math.PI / 2, 0, -a] });
  }
  b.add(G.cyl(r * 0.9, r * 0.86, 0.03, 14, { base: true }), TRIM, { at: [cx, top + 0.17, cz] });
  b.add(ovoid(r * 0.84, r * 1.2, 14, 7, 0.9), rLo, { at: [cx, top + 0.2, cz], to: rHi });
  const ly = top + 0.2 + r * 1.17;
  b.add(G.cyl(r * 0.17, r * 0.21, 0.1, 8, { base: true }), TRIM, { at: [cx, ly, cz] });
  b.add(ovoid(r * 0.2, 0.08, 8, 4), rLo, { at: [cx, ly + 0.1, cz], to: rHi });
  b.add(G.cyl(0.006, 0.012, 0.16, 5, { base: true }), '#d9b860', { at: [cx, ly + 0.17, cz], mat: 'metal' });
  return { top: ly + 0.33 };
}

// A terrace of buildings from xa to xb with their front faces on zf.
// o: cafes (awnings and tables), domeL / domeR (a corner rotunda), lite.
function terrace(K, xa, xb, zf, depth, o = {}) {
  const { rng } = K;
  const R = 0.38;
  let x = xa;
  let end = xb;
  if (o.domeL) {
    rotunda(K, xa + R, zf - R, R, { roof: rng() < 0.5 ? 'slate' : 'zinc' });
    x = xa + R * 1.5;
  }
  if (o.domeR) {
    rotunda(K, xb - R, zf - R, R, { roof: rng() < 0.5 ? 'slate' : 'zinc' });
    end = xb - R * 1.5;
  }
  const kinds = ['red', 'stripe', 'green', 'navy', 'ochre', 'red', 'stripe'];
  let first = true;
  while (x < end - 0.05) {
    let w = 1.15 + rng() * 0.95;
    if (end - (x + w) < 1.05) w = end - x;
    const last = x + w >= end - 0.05;
    const floors = o.floors || (rng() < 0.3 ? 5 : 6);
    haussmann(K, x + w / 2, zf - depth / 2, w, depth, {
      floors,
      hs: 0.97 + rng() * 0.1,
      roof: rng() < 0.3 ? 'slate' : 'zinc',
      tall: floors === 6 && rng() < 0.3,
      endL: first,
      endR: last,
      awning: o.cafes && rng() < 0.8 ? kinds[(rng() * kinds.length) | 0] : null,
      lite: o.lite || 0,
    });
    x += w;
    first = false;
  }
}

// ---------- Notre-Dame de Paris ----------

// Modelled with the west front facing +z at the origin and the nave running
// back along -z, then turned by ry so that the front and the south flank,
// with its flying buttresses and rose window, both face the camera.
function notreDame(K, cx, cz, ry, s = 1) {
  const { b, fac, rng } = K;
  const A = placer(b, cx, Y0, cz, ry, s);
  const ST = '#e2d6bd';
  const ST_HI = '#f9f1de';
  const ST_LO = '#cbbfa4';
  const LEAD = '#66788a';
  const LEAD_HI = '#a4b3c0';
  const GLASS = '#333d68';
  const SHADE = '#40404c';
  const W = 1.5;
  const TW = 0.54;
  const TD = 0.5;
  const H1 = 0.6;
  const H2 = 0.71;
  const H3 = 1.24;
  const H4 = 1.48;
  const HT = 2.34;
  const zF = -0.035;

  // the parvis
  A(G.box(1.9, 0.02, 3.4, { base: true }), '#ece2cc', { at: [0, 0, -1.25] });
  A(G.box(1.6, 0.024, 0.36, { base: true }), '#f5eedc', { at: [0, 0, 0.26] });

  // the portal storey: three deep pointed doorways
  const hole = (px, w, h) => pointed(w, h).map(([x, y]) => [x + px, y]);
  const portals = [[-0.48, 0.24, 0.42], [0, 0.28, 0.48], [0.48, 0.24, 0.42]];
  A(G.extrude([[-W / 2, 0], [W / 2, 0], [W / 2, H1], [-W / 2, H1]], 0.075, { holes: portals.map((p) => hole(...p)) }), ST, { at: [0, 0, 0.0025], to: ST_HI });
  A(G.box(W - 0.1, H1 - 0.04, 0.01, { base: true }), '#4d4038', { at: [0, 0, -0.03] });
  for (const [px, w, h] of portals) {
    A(G.extrude(pointed(w + 0.07, h + 0.045), 0.02, { holes: [pointed(w, h)] }), ST_HI, { at: [px, 0, 0.045] });
    A(G.box(w * 0.66, h * 0.58, 0.012, { base: true }), '#7d3d2c', { at: [px, 0, -0.02], to: '#96503a' });
    A(G.box(0.014, h * 0.6, 0.02, { base: true }), ST_HI, { at: [px, 0, -0.01] });
    A(G.box(w * 0.7, 0.02, 0.02), '#d9b860', { at: [px, h * 0.6, -0.012] });
  }
  // the body of the west block, and the four great buttresses of the front
  A(G.box(W, H3, TD, { base: true }), ST_LO, { at: [0, 0, zF - TD / 2], to: ST });
  for (const x of [-0.75, -0.21, 0.21, 0.75]) {
    A(G.box(0.08, H3, 0.085, { base: true }), ST_HI, { at: [x, 0, zF + 0.035] });
    A(G.box(0.06, H4 - H3, 0.06, { base: true }), ST_HI, { at: [x, H3, zF + 0.02] });
  }
  // the Gallery of Kings
  A(G.box(W + 0.02, H2 - H1, 0.04, { base: true }), ST_HI, { at: [0, H1, zF + 0.02] });
  for (let i = 0; i < 28; i++) {
    const x = -0.7 + i * (1.4 / 27);
    if (Math.abs(Math.abs(x) - 0.21) < 0.045) continue;
    A(G.box(0.022, 0.07, 0.02, { base: true }), '#b9ab8f', { at: [x, H1 + 0.02, zF + 0.045] });
  }
  // the west rose between its two pairs of lancets
  const rose = (x, y, z, r, rot) => {
    A(G.cyl(r, r, 0.02, 20), GLASS, { at: [x, y, z], rot: rot ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0] });
    const ring = rot ? [0, Math.PI / 2, 0] : ZERO;
    A(G.torus(r, r * 0.11, 5, 20), ST_HI, { at: [x, y, z], rot: ring });
    A(G.torus(r * 0.5, r * 0.07, 4, 14), ST_HI, { at: [x, y, z], rot: ring });
    const tones = ['#b23a34', '#3560b4', '#d0a236'];
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * TAU;
      const dx = Math.cos(a) * r * 0.74;
      const dy = Math.sin(a) * r * 0.74;
      const at = rot ? [x + Math.sign(x) * 0.012, y + dy, z + dx] : [x + dx, y + dy, z + 0.012];
      A(G.box(r * 0.15, r * 0.15, r * 0.08), tones[i % 3], { at, mat: 'glow' });
      if (i < 6) A(G.box(rot ? 0.012 : r * 2, 0.012, rot ? r * 2 : 0.012), ST_HI, { at: [x + (rot ? Math.sign(x) * 0.008 : 0), y, z + (rot ? 0 : 0.008)], rot: rot ? [(i / 6) * Math.PI, 0, 0] : [0, 0, (i / 6) * Math.PI] });
    }
  };
  rose(0, 0.98, zF + 0.012, 0.18, false);
  for (const sx of [-0.48, 0.48]) {
    for (const dx of [-0.075, 0.075]) A(G.extrude(pointed(0.1, 0.36), 0.02), GLASS, { at: [sx + dx, 0.79, zF + 0.004] });
    A(G.cyl(0.035, 0.035, 0.02, 10), GLASS, { at: [sx, 1.18, zF + 0.004], rot: [Math.PI / 2, 0, 0] });
  }
  // the open gallery of slender colonnettes
  A(G.box(W + 0.04, 0.03, 0.07), ST_HI, { at: [0, H3 + 0.015, zF + 0.02] });
  for (let i = 0; i < 34; i++) A(G.box(0.014, H4 - H3 - 0.05, 0.014, { base: true }), ST_HI, { at: [-0.74 + i * (1.48 / 33), H3 + 0.03, zF + 0.04] });
  A(G.box(W + 0.06, 0.035, 0.08), ST_HI, { at: [0, H4 - 0.005, zF + 0.02] });
  // the twin towers
  for (const s of [-1, 1]) {
    const tx = s * 0.48;
    const tz = zF - TD / 2;
    A(G.box(TW, HT - H3, TD, { base: true }), ST, { at: [tx, H3, tz], to: ST_HI });
    for (const dx of [-0.125, 0.125]) {
      A(G.extrude(pointed(0.13, 0.68), 0.02), SHADE, { at: [tx + dx, H4 + 0.07, zF + 0.004] });
      A(G.box(0.014, 0.6, 0.014, { base: true }), ST_HI, { at: [tx + dx, H4 + 0.07, zF + 0.016] });
      for (const ly of [0.2, 0.36, 0.52]) A(G.box(0.1, 0.012, 0.01), '#5a5a66', { at: [tx + dx, H4 + 0.07 + ly, zF + 0.016] });
      for (const side of [-1, 1]) A(G.extrude(pointed(0.12, 0.68), 0.02), SHADE, { at: [tx + side * (TW / 2 + 0.004), H4 + 0.07, tz + dx * 0.9], rot: [0, (side * Math.PI) / 2, 0] });
    }
    for (const ex of [-1, 1]) for (const ez of [-1, 1]) {
      A(G.box(0.065, HT - H3, 0.065, { base: true }), ST_HI, { at: [tx + ex * (TW / 2 - 0.012), H3, tz + ez * (TD / 2 - 0.012)] });
      A(G.cone(0.035, 0.13, 4, { base: true }), ST_HI, { at: [tx + ex * (TW / 2 - 0.012), HT + 0.1, tz + ez * (TD / 2 - 0.012)], rot: [0, Math.PI / 4, 0] });
    }
    A(G.box(TW + 0.07, 0.045, TD + 0.07, { base: true }), ST_HI, { at: [tx, HT, tz] });
    for (const e of [-1, 1]) {
      A(G.box(TW + 0.03, 0.06, 0.02, { base: true }), ST_HI, { at: [tx, HT + 0.045, tz + e * (TD / 2 + 0.005)] });
      A(G.box(0.02, 0.06, TD + 0.03, { base: true }), ST_HI, { at: [tx + e * (TW / 2 + 0.005), HT + 0.045, tz] });
    }
    A(G.box(TW - 0.04, 0.02, TD - 0.04, { base: true }), LEAD, { at: [tx, HT + 0.05, tz] });
  }

  // nave and aisles
  const NZ0 = zF - TD;
  const NZ1 = -2.05;
  const NL = NZ0 - NZ1;
  const zc = (NZ0 + NZ1) / 2;
  const NH = 1.2;
  const TZ = -1.42; // the transept
  A(G.box(0.56, NH, NL, { base: true }), ST_LO, { at: [0, 0, zc], to: ST });
  A(G.prism(0.62, 0.42, NL + 0.06), LEAD, { at: [0, NH, zc], to: LEAD_HI });
  A(G.box(0.03, 0.03, NL + 0.06), '#55667a', { at: [0, NH + 0.42, zc] });
  for (const s of [-1, 1]) {
    A(G.box(0.42, 0.6, NL, { base: true }), ST_LO, { at: [s * 0.49, 0, zc], to: ST });
    A(G.extrude([[0, 0], [s * 0.44, 0], [0, 0.16]], NL), LEAD, { at: [s * 0.28, 0.6, zc], to: LEAD_HI });
  }
  fac.M = A.M;
  const bays = 6;
  const bl = NL / bays;
  const tileA = () => [0.002, 0.123];
  const tileB = () => [0.127, 0.248];
  wallBays(fac, 0.283, NZ0, 0.283, NZ1, 0.77, 1.19, bays, tileA, NV0, NV1);
  wallBays(fac, -0.283, NZ1, -0.283, NZ0, 0.77, 1.19, bays, tileA, NV0, NV1);
  wallBays(fac, 0.703, NZ0, 0.703, NZ1, 0.04, 0.58, bays, tileB, NV0, NV1);
  wallBays(fac, -0.703, NZ1, -0.703, NZ0, 0.04, 0.58, bays, tileB, NV0, NV1);
  // pier buttresses with pinnacles, and the flying buttresses over the aisles
  const flyer = (s) => {
    const pts = [];
    for (let k = 0; k <= 6; k++) {
      const a = (k / 6) * (Math.PI / 2);
      pts.push([s * (0.28 + 0.45 * Math.cos(a)), 0.7 + 0.38 * Math.sin(a)]);
    }
    pts.push([s * 0.28, 1.17], [s * 0.76, 0.9]);
    return G.extrude(pts, 0.035);
  };
  for (let i = 0; i <= bays; i++) {
    const z = NZ0 - i * bl;
    if (Math.abs(z - TZ) < 0.3) continue;
    for (const s of [-1, 1]) {
      A(G.box(0.11, 0.86, 0.055, { base: true }), ST_HI, { at: [s * 0.75, 0, z], to: '#fffaf0' });
      A(G.cone(0.04, 0.17, 4, { base: true }), ST_HI, { at: [s * 0.75, 0.86, z], rot: [0, Math.PI / 4, 0] });
      A(flyer(s), ST_HI, { at: [0, 0, z] });
    }
  }
  // transept, its gables and the south and north roses
  A(G.box(1.52, NH, 0.5, { base: true }), ST_LO, { at: [0, 0, TZ], to: ST });
  A(G.prism(0.56, 0.42, 1.56), LEAD, { at: [0, NH, TZ], rot: [0, Math.PI / 2, 0], to: LEAD_HI });
  for (const s of [-1, 1]) {
    A(G.extrude([[-0.28, 0], [0.28, 0], [0, 0.44]], 0.03), ST_HI, { at: [s * 0.77, NH, TZ], rot: [0, Math.PI / 2, 0] });
    rose(s * 0.765, 0.84, TZ, 0.15, true);
    A(G.extrude(pointed(0.17, 0.38), 0.02), '#4d4038', { at: [s * 0.765, 0, TZ], rot: [0, (s * Math.PI) / 2, 0] });
    A(G.box(0.03, 0.03, 0.56), ST_HI, { at: [s * 0.77, 0.6, TZ] });
    for (const e of [-1, 1]) {
      A(G.box(0.07, NH + 0.12, 0.07, { base: true }), ST_HI, { at: [s * 0.75, 0, TZ + e * 0.25] });
      A(G.cone(0.04, 0.16, 4, { base: true }), ST_HI, { at: [s * 0.75, NH + 0.12, TZ + e * 0.25], rot: [0, Math.PI / 4, 0] });
    }
  }
  // the spire over the crossing, with the copper apostles at its foot
  A(G.cyl(0.07, 0.09, 0.22, 8, { base: true }), LEAD, { at: [0, NH + 0.36, TZ] });
  A(G.cyl(0.085, 0.085, 0.025, 8, { base: true }), LEAD_HI, { at: [0, NH + 0.58, TZ] });
  A(G.cone(0.075, 1.2, 8, { base: true }), '#5b6c7c', { at: [0, NH + 0.6, TZ], to: LEAD_HI });
  A(G.sphere(0.02, 6, 5), '#e2bb55', { at: [0, NH + 1.81, TZ], mat: 'metal' });
  for (const ex of [-1, 1]) for (const ez of [-1, 1]) A(G.box(0.03, 0.08, 0.03, { base: true }), '#7fae98', { at: [ex * 0.1, NH + 0.3, TZ + ez * 0.1] });
  // the chevet: apse, ambulatory and their ring of flying buttresses
  A(G.cyl(0.28, 0.28, NH, 14, { base: true }), ST_LO, { at: [0, 0, NZ1], to: ST });
  A(G.cone(0.31, 0.42, 14, { base: true }), LEAD, { at: [0, NH, NZ1], to: LEAD_HI });
  A(G.cyl(0.7, 0.7, 0.6, 18, { base: true }), ST_LO, { at: [0, 0, NZ1], to: ST });
  A(G.lathe([[0.72, 0.6], [0.28, 0.76]], 18), LEAD, { at: [0, 0, NZ1], to: LEAD_HI });
  for (let k = 0; k < 5; k++) {
    const phi = (-0.4 + k * 0.2) * Math.PI;
    const th = Math.PI / 2 - phi;
    A(G.box(0.11, 0.86, 0.055, { base: true }), ST_HI, { at: [0.75 * Math.sin(phi), 0, NZ1 - 0.75 * Math.cos(phi)], rot: [0, th, 0], to: '#fffaf0' });
    A(G.cone(0.04, 0.17, 4, { base: true }), ST_HI, { at: [0.75 * Math.sin(phi), 0.86, NZ1 - 0.75 * Math.cos(phi)] });
    A(flyer(1), ST_HI, { at: [0, 0, NZ1], rot: [0, th, 0] });
    for (const dp of [-0.1, 0.1]) {
      const p2 = phi + dp * Math.PI;
      A(G.extrude(pointed(0.1, 0.3), 0.02), GLASS, { at: [0.7 * Math.sin(p2), 0.14, NZ1 - 0.7 * Math.cos(p2)], rot: [0, Math.PI - p2, 0] });
    }
  }
  fac.M = null;

  // Charlemagne on the parvis, lamps, and the garden behind the apse
  const sp = A.pt(0.68, 0, 0.27);
  b.add(G.box(0.12, 0.2, 0.2, { base: true }), '#e8dec8', { at: sp });
  b.add(G.ico(0.07, 0), '#4f6f62', { at: [sp[0], sp[1] + 0.29, sp[2]], scale: [0.6, 0.9, 1.5], mat: 'flat' });
  b.add(G.ico(0.04, 0), '#4f6f62', { at: [sp[0], sp[1] + 0.4, sp[2]], scale: [0.8, 1.5, 0.8], mat: 'flat' });
  for (const [lx, lz] of [[-0.9, 0.38], [0.3, 0.4]]) {
    const p = A.pt(lx, 0, lz);
    parisLamp(b, p[0], p[2], { y: p[1], h: 0.7 });
  }
  for (const [tx, tz, ts] of [[-0.55, -3.0, 0.8], [0.15, -3.15, 0.95], [0.85, -2.95, 0.75], [1.2, -2.3, 0.7], [1.2, -1.0, 0.6]]) {
    const p = A.pt(tx, 0, tz);
    planeTree(b, p[0], p[2], { s: ts + rng() * 0.1, lite: true, noGrate: true });
  }
}

// ---------- the Louvre ----------

// The courtyard opens towards +z; the origin is the middle of its mouth.
function louvre(K, cx, cz, s = 1) {
  const { b, fac, rng } = K;
  const A = placer(b, cx, Y0, cz, 0, s);
  fac.M = A.M;
  const ST = '#e3d6b8';
  const ST_HI = '#f9f1dd';
  const SL = '#4c596a';
  const SL_HI = '#7e8c9e';
  const WH = 0.6;
  let seed = 0;
  const faces = (x0, x1, zB, zF, h, bay) => {
    const s0 = seed;
    const tile = (i) => {
      const k = (i * 3 + s0) % 8;
      return [(k + 0.01) / 8, (k + 0.99) / 8];
    };
    const nx = Math.max(1, Math.round((x1 - x0) / bay));
    const nz = Math.max(1, Math.round((zF - zB) / bay));
    wallBays(fac, x0, zF, x1, zF, 0, h, nx, tile, LV0, LV1);
    wallBays(fac, x1, zF, x1, zB, 0, h, nz, tile, LV0, LV1);
    wallBays(fac, x0, zB, x0, zF, 0, h, nz, tile, LV0, LV1);
    seed += 3;
  };
  const wing = (x0, x1, zB, zF) => {
    const w = x1 - x0;
    const d = zF - zB;
    const mx = (x0 + x1) / 2;
    const mz = (zB + zF) / 2;
    A(G.box(w - 0.012, WH, d - 0.012, { base: true }), ST, { at: [mx, 0, mz] });
    faces(x0, x1, zB, zF, WH, 0.2);
    A(G.box(w + 0.05, 0.03, d + 0.05, { base: true }), ST_HI, { at: [mx, WH, mz] });
    A(frustum(w, d, w - 0.26, d - 0.26, 0.17), SL, { at: [mx, WH + 0.03, mz], to: SL_HI });
    A(G.box(w - 0.26, 0.015, d - 0.26, { base: true }), '#3f4a59', { at: [mx, WH + 0.2, mz] });
    // chimneys and dormers along the roof
    const long = Math.max(w, d);
    const n = Math.round(long / 0.42);
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n - 0.5;
      const px = w > d ? mx + k * w : mx;
      const pz = w > d ? mz : mz + k * d;
      if (i % 2) A(G.box(w > d ? 0.05 : 0.14, 0.14, w > d ? 0.14 : 0.05, { base: true }), ST_HI, { at: [px, WH + 0.14, pz] });
      else {
        for (const e of [-1, 1]) {
          A(G.box(0.07, 0.07, 0.07), ST_HI, { at: [px + (w > d ? 0 : e * (w / 2 - 0.07)), WH + 0.1, pz + (w > d ? e * (d / 2 - 0.07) : 0)] });
        }
      }
    }
  };
  const pavilion = (px, pz, w, h, rh) => {
    A(G.box(w - 0.012, h, w - 0.012, { base: true }), ST, { at: [px, 0, pz] });
    faces(px - w / 2, px + w / 2, pz - w / 2, pz + w / 2, h, w / 3);
    A(G.box(w + 0.07, 0.035, w + 0.07, { base: true }), ST_HI, { at: [px, h, pz] });
    A(G.extrude([[-w * 0.3, 0], [w * 0.3, 0], [0, 0.11]], 0.03), ST_HI, { at: [px, h + 0.03, pz + w / 2 + 0.01] });
    if (!rh) return;
    A(frustum(w + 0.02, w + 0.02, w * 0.4, w * 0.4, rh), SL, { at: [px, h + 0.035, pz], to: SL_HI });
    A(G.box(w * 0.44, 0.025, w * 0.44, { base: true }), '#aab4bf', { at: [px, h + 0.035 + rh, pz] });
    for (const e of [-1, 1]) A(G.box(0.06, rh + 0.1, 0.12, { base: true }), ST_HI, { at: [px + e * w * 0.34, h + 0.035, pz] });
  };
  wing(-2.2, -1.7, -2.4, 0);
  wing(1.7, 2.2, -2.4, 0);
  wing(-1.7, 1.7, -2.4, -1.9);
  for (const s of [-1, 1]) {
    pavilion(s * 1.95, -0.3, 0.62, 0.8, 0.3);
    pavilion(s * 1.95, -1.25, 0.6, 0.76, 0.26);
    pavilion(s * 1.95, -2.12, 0.64, 0.8, 0.3);
    pavilion(s * 0.95, -2.14, 0.56, 0.72, 0.22);
  }
  // the Pavillon de l'Horloge with its square dome
  const PZ = -2.12;
  pavilion(0, PZ, 0.86, 0.9, 0);
  A(G.lathe([[0.6, 0], [0.575, 0.14], [0.47, 0.27], [0.3, 0.35], [0.12, 0.38]], 4), SL, { at: [0, 0.935, PZ], rot: [0, Math.PI / 4, 0], to: SL_HI, mat: 'flat' });
  A(G.box(0.2, 0.1, 0.2, { base: true }), ST_HI, { at: [0, 1.3, PZ] });
  A(G.pyramid(0.24, 0.1), SL, { at: [0, 1.4, PZ] });
  A(G.cyl(0.075, 0.075, 0.02, 14), '#2b3b55', { at: [0, 0.74, PZ + 0.438], rot: [Math.PI / 2, 0, 0] });
  A(G.torus(0.075, 0.012, 4, 14), '#d9b860', { at: [0, 0.74, PZ + 0.44], mat: 'metal' });

  // Cour Napoleon: paving, the glass pyramid, its three small sisters and the pools
  A(G.box(3.4, 0.012, 2.05, { base: true }), '#f0e7d2', { at: [0, 0, -0.875] });
  A(G.box(3.1, 0.014, 1.75, { base: true }), '#e4d9c0', { at: [0, 0, -0.875] });
  const QZ = -0.95;
  const PB = 0.92;
  const PH = 0.57;
  A(G.box(PB + 0.5, 0.018, PB + 0.5, { base: true }), '#f3ecda', { at: [0, 0, QZ], rot: [0, Math.PI / 4, 0] });
  A(G.pyramid(PB, PH), '#ffd9a0', { at: [0, 0.018, QZ], to: '#9fd2ea', mat: 'glass' });
  const edge = '#eef3f2';
  for (const ex of [-1, 1]) for (const ez of [-1, 1]) A(bar([(ex * PB) / 2, 0.018, (ez * PB) / 2], [0, PH + 0.018, 0], 0.008), edge, { at: [0, 0, QZ] });
  for (let i = 1; i < 6; i++) {
    const k = i / 6;
    const hw = (PB / 2) * (1 - k) + 0.004;
    const y = 0.018 + PH * k;
    for (const e of [-1, 1]) {
      A(G.box(hw * 2, 0.006, 0.006), edge, { at: [0, y, QZ + e * hw] });
      A(G.box(0.006, 0.006, hw * 2), edge, { at: [e * hw, y, QZ] });
    }
  }
  for (let i = 1; i < 5; i++) {
    const t = -PB / 2 + (i / 5) * PB;
    for (const e of [-1, 1]) {
      A(bar([t, 0.018, (e * PB) / 2], [0, PH + 0.018, 0], 0.004), edge, { at: [0, 0, QZ] });
      A(bar([(e * PB) / 2, 0.018, t], [0, PH + 0.018, 0], 0.004), edge, { at: [0, 0, QZ] });
    }
  }
  for (const [px, pz] of [[-0.88, QZ], [0.88, QZ], [0, QZ - 0.72]]) A(G.pyramid(0.2, 0.125), '#ffe2b0', { at: [px, 0.014, pz], to: '#a9d6ea', mat: 'glass' });
  for (const ex of [-1, 1]) for (const ez of [-1, 1]) {
    A(flat([[ex * 0.56, QZ + ez * 0.2], [ex * 1.3, QZ + ez * 0.2], [ex * 0.2, QZ + ez * 0.86]]), '#7ea3b4', { at: [0, 0.017, 0], mat: 'glass' });
  }
  // visitors queueing in the courtyard
  for (let i = 0; i < 30; i++) {
    const a = rng() * TAU;
    const r = 0.75 + rng() * 0.7;
    const p = A.pt(Math.cos(a) * r * 1.2, 0.016, QZ + Math.sin(a) * r * 0.62 + 0.25);
    folk(b, p[0], p[2], rng, p[1], 0.8);
  }
  for (const [lx, lz] of [[-1.5, -0.05], [1.5, -0.05], [-1.5, -1.72], [1.5, -1.72], [-0.6, 0.08], [0.6, 0.08]]) {
    const p = A.pt(lx, 0.014, lz);
    bridgeLamp(b, p[0], p[1], p[2], 0.3, '#27352f');
  }
  fac.M = null;
  return { flagAt: A.pt(0, 1.5, PZ) };
}

// ---------- smaller Parisian things ----------

// The Moulin Rouge at the foot of Montmartre. Returns the sails, to be turned.
function moulinRouge(b, cx, cz) {
  const RED = '#b82f2a';
  const RED_HI = '#d8483c';
  b.add(G.box(1.1, 0.5, 0.6, { base: true }), RED, { at: [cx, Y0, cz], to: RED_HI });
  b.add(G.box(1.16, 0.04, 0.66, { base: true }), '#f6ead2', { at: [cx, Y0 + 0.5, cz] });
  b.add(G.box(1.0, 0.16, 0.5, { base: true }), '#8f2420', { at: [cx, Y0 + 0.54, cz] });
  b.add(G.box(0.86, 0.11, 0.02), '#ffe9a8', { at: [cx - 0.05, Y0 + 0.62, cz + 0.26], mat: 'glow' });
  b.add(G.box(0.9, 0.15, 0.015), '#6d1a17', { at: [cx - 0.05, Y0 + 0.62, cz + 0.252] });
  for (let i = 0; i < 4; i++) {
    b.add(G.box(0.16, 0.24, 0.012), '#ffd27c', { at: [cx - 0.36 + i * 0.24, Y0 + 0.19, cz + 0.305], mat: 'glow' });
    b.add(G.box(0.2, 0.012, 0.16), i % 2 ? '#f6ead2' : RED_HI, { at: [cx - 0.36 + i * 0.24, Y0 + 0.35, cz + 0.37], rot: [0.4, 0, 0] });
  }
  // the mill on the roof
  const mx = cx + 0.22;
  const mz = cz - 0.04;
  b.add(G.cyl(0.13, 0.2, 0.62, 8, { base: true }), RED, { at: [mx, Y0 + 0.7, mz], to: RED_HI });
  b.add(G.cyl(0.21, 0.21, 0.03, 8, { base: true }), '#f6ead2', { at: [mx, Y0 + 0.7, mz] });
  b.add(G.cone(0.17, 0.2, 8, { base: true }), '#7d201c', { at: [mx, Y0 + 1.32, mz] });
  b.add(G.box(0.06, 0.1, 0.012), '#ffd27c', { at: [mx, Y0 + 0.95, mz + 0.165], mat: 'glow' });
  const sails = new Bake();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    const dir = [Math.cos(a), Math.sin(a)];
    const P = (r, off) => [dir[0] * r - dir[1] * off, dir[1] * r + dir[0] * off, 0];
    sails.add(bar(P(0, 0), P(0.56, 0), 0.012), '#f6ead2');
    sails.add(bar(P(0.14, 0.11), P(0.56, 0.11), 0.008), RED_HI);
    for (let k = 0; k < 5; k++) {
      sails.add(bar(P(0.14 + k * 0.105, 0), P(0.14 + k * 0.105, 0.11), 0.007), RED_HI);
      sails.add(G.box(0.022, 0.022, 0.022), '#ffe9a8', { at: P(0.16 + k * 0.1, 0.125), mat: 'glow' });
    }
  }
  sails.add(G.cyl(0.035, 0.035, 0.05, 8), '#f6ead2', { rot: [Math.PI / 2, 0, 0] });
  const g = sails.build();
  g.position.set(mx, Y0 + 1.12, mz + 0.2);
  return g;
}

// A Guimard Metro entrance: green iron railings round the stairwell, two
// lily-stalk lamps and the sign between them.
function metro(b, x, z) {
  const c = '#2f5a45';
  b.add(G.box(0.36, 0.006, 0.5, { base: true }), '#3a3a3e', { at: [x, Y0 + 0.002, z] });
  for (let i = 0; i < 4; i++) b.add(G.box(0.34, 0.012, 0.09), '#8d8778', { at: [x, Y0 - 0.002 + i * 0.004, z - 0.18 + i * 0.1] });
  for (const s of [-1, 1]) {
    b.add(G.box(0.014, 0.012, 0.52), c, { at: [x + s * 0.19, Y0 + 0.15, z] });
    for (let i = 0; i < 7; i++) b.add(G.box(0.012, 0.15, 0.012, { base: true }), c, { at: [x + s * 0.19, Y0, z - 0.25 + i * 0.083] });
    // the lily stalk and its amber lamp
    b.add(bar([x + s * 0.19, Y0, z + 0.26], [x + s * 0.21, Y0 + 0.5, z + 0.26], 0.012, 5), c);
    b.add(bar([x + s * 0.21, Y0 + 0.5, z + 0.26], [x + s * 0.15, Y0 + 0.58, z + 0.26], 0.01, 5), c);
    b.add(G.sphere(0.035, 8, 6), '#ff9a4a', { at: [x + s * 0.14, Y0 + 0.56, z + 0.26], scale: [1, 1.3, 1], mat: 'glow' });
  }
  b.add(G.box(0.4, 0.012, 0.014), c, { at: [x, Y0 + 0.15, z - 0.26] });
  for (let i = 0; i < 5; i++) b.add(G.box(0.012, 0.15, 0.012, { base: true }), c, { at: [x - 0.17 + i * 0.085, Y0, z - 0.26] });
  b.add(G.box(0.3, 0.085, 0.014), '#f2e3a0', { at: [x, Y0 + 0.47, z + 0.26] });
  b.add(G.box(0.32, 0.105, 0.01), c, { at: [x, Y0 + 0.47, z + 0.256] });
}

// A passer-by, about a sixth of a unit tall.
const COATS = ['#c2483e', '#3f68bb', '#e8c057', '#f1ece0', '#3d4a45', '#d88a4a', '#7a5a8a', '#2f6a5a', '#b9c4cf'];
const SKINS = ['#f0cfae', '#d9a47c', '#a8754f', '#f6dcc2'];
function folk(b, x, z, rng, y = Y0, s = 1) {
  b.add(G.box(0.036 * s, 0.075 * s, 0.03 * s, { base: true }), COATS[(rng() * COATS.length) | 0], { at: [x, y, z], rot: [0, rng() * 3, 0] });
  b.add(G.ico(0.019 * s, 0), SKINS[(rng() * SKINS.length) | 0], { at: [x, y + 0.092 * s, z] });
}

// A small car seen from far off, heading along angle a.
function tinyCar(b, x, z, a, color) {
  b.add(G.box(0.25, 0.06, 0.12, { base: true }), color, { at: [x, Y0 + 0.03, z], rot: [0, a, 0], mat: 'paint' });
  b.add(G.box(0.13, 0.05, 0.105, { base: true }), '#2c3440', { at: [x, Y0 + 0.085, z], rot: [0, a, 0], mat: 'paint' });
  b.add(G.box(0.2, 0.03, 0.125, { base: true }), '#1d1f23', { at: [x, Y0 + 0.012, z], rot: [0, a, 0] });
}

// Stone setts for the ground of the band.
let _paving = null;
function pavingTex() {
  if (_paving) return _paving;
  _paving = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#dccdb1';
    c.fillRect(0, 0, w, h);
    const rng = mulberry(52);
    const n = 8;
    const sz = w / n;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const v = (rng() - 0.5) * 0.11;
        c.fillStyle = v > 0 ? `rgba(255,250,235,${v})` : `rgba(90,70,45,${-v})`;
        const off = j % 2 ? sz / 2 : 0;
        c.fillRect(i * sz + off, j * sz, sz, sz);
        if (off && i === n - 1) c.fillRect(-sz / 2, j * sz, sz, sz);
      }
    }
    c.fillStyle = 'rgba(120,98,70,0.2)';
    for (let j = 0; j < n; j++) {
      c.fillRect(0, j * sz, w, 1.5);
      for (let i = 0; i < n; i++) c.fillRect(i * sz + (j % 2 ? sz / 2 : 0), j * sz, 1.5, sz);
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = `rgba(90,70,45,${rng() * 0.06})`;
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
  });
  _paving.wrapS = _paving.wrapT = THREE.RepeatWrapping;
  _paving.repeat.set(30, 3.45);
  return _paving;
}

function bollard(b, x, z, color = '#8f8676') {
  b.add(G.cyl(0.035, 0.05, 0.24, 6, { base: true }), color, { at: [x, Y0, z] });
  b.add(G.cone(0.045, 0.05, 6, { base: true }), color, { at: [x, Y0 + 0.24, z] });
}

// ---------- street furniture ----------

function parisLamp(b, x, z, o = {}) {
  const y = o.y === undefined ? Y0 : o.y;
  const h = o.h || 1.0;
  const c = o.color || '#27352f';
  const mat = o.mat || 'metal';
  b.add(G.cyl(0.03, 0.045, h * 0.1, 8, { base: true }), c, { at: [x, y, z], mat });
  b.add(G.cyl(0.02, 0.03, h * 0.08, 8, { base: true }), c, { at: [x, y + h * 0.1, z], mat });
  b.add(G.cyl(0.012, 0.018, h * 0.82, 6, { base: true }), c, { at: [x, y + h * 0.18, z], mat });
  const heads = o.double ? [-0.14, 0.14] : [0];
  if (o.double) {
    b.add(G.box(0.3, 0.014, 0.014), c, { at: [x, y + h * 0.9, z], mat });
    b.add(G.sphere(0.022, 6, 5), c, { at: [x, y + h + 0.02, z], mat });
  }
  for (const dx of heads) {
    const ly = y + (o.double ? h * 0.9 : h);
    b.add(G.cyl(0.03, 0.022, 0.02, 6, { base: true }), c, { at: [x + dx, ly, z], mat });
    b.add(G.cyl(0.05, 0.03, 0.085, 6, { base: true }), LAMP, { at: [x + dx, ly + 0.02, z], mat: 'glow' });
    b.add(G.cone(0.062, 0.045, 6, { base: true }), c, { at: [x + dx, ly + 0.105, z], mat });
    b.add(G.sphere(0.012, 6, 4), c, { at: [x + dx, ly + 0.155, z], mat });
  }
}

// Pollarded plane tree: pale mottled trunk, knuckled limbs, a tight clipped crown.
function planeTree(b, x, z, o = {}) {
  const s = o.s || 1;
  const y = o.y === undefined ? Y0 : o.y;
  const lo = o.dark ? '#44703c' : LEAF;
  const hi = o.dark ? '#86aa58' : LEAF_HI;
  const th = 0.52 * s;
  b.add(G.cyl(0.03 * s, 0.05 * s, th, 6, { base: true }), '#9c8c72', { at: [x, y, z], to: '#b9ab90' });
  // o.lite: a lighter model for trees that are small on screen
  for (let i = 0; i < (o.lite ? 0 : 3); i++) {
    const a = (i / 3) * TAU + x * 3;
    b.add(G.cyl(0.018 * s, 0.026 * s, 0.26 * s, 5, { base: true }), '#a59679', { at: [x, y + th - 0.04 * s, z], rot: [Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7] });
  }
  b.add(G.ico(0.34 * s, 1), lo, { at: [x, y + th + 0.3 * s, z], scale: [1, 0.86, 1], to: hi, mat: 'flat' });
  b.add(G.ico(0.23 * s, o.lite ? 0 : 1), lo, { at: [x + 0.2 * s, y + th + 0.2 * s, z + 0.08 * s], to: hi, mat: 'flat' });
  b.add(G.ico(0.22 * s, o.lite ? 0 : 1), lo, { at: [x - 0.19 * s, y + th + 0.22 * s, z - 0.06 * s], to: hi, mat: 'flat' });
  if (!o.noGrate) b.add(G.cyl(0.11 * s, 0.11 * s, 0.006, 8, { base: true }), '#7b6f5c', { at: [x, y + 0.002, z] });
}

function cafeTable(b, x, z, o = {}) {
  const y = o.y === undefined ? Y0 : o.y;
  const rng = o.rng || Math.random;
  b.add(G.cyl(0.008, 0.008, 0.12, 5, { base: true }), '#3a3f45', { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.055, 0.055, 0.012, 10, { base: true }), '#f3ede0', { at: [x, y + 0.12, z] });
  for (const s of [-1, 1]) {
    const c = rng() < 0.5 ? '#b23a30' : '#c9a25e';
    b.add(G.box(0.05, 0.012, 0.05), c, { at: [x + s * 0.085, y + 0.075, z] });
    b.add(G.box(0.008, 0.075, 0.05), c, { at: [x + s * 0.11, y + 0.12, z] });
    b.add(G.box(0.04, 0.07, 0.04, { base: true }), '#4a4e55', { at: [x + s * 0.085, y, z], mat: 'metal', scale: [0.3, 1, 0.3] });
  }
}

// Colonne Morris: the green advertising column with its domed cap.
function morrisColumn(b, x, z, o = {}) {
  const y = o.y === undefined ? Y0 : o.y;
  const s = o.s || 1;
  const posters = ['#f2e2b6', '#c7402f', '#f0c64a', '#2f5f8f', '#efe9dc', '#d9722e', '#3f7f6a', '#f6f0e2'];
  b.add(G.cyl(0.115 * s, 0.125 * s, 0.07 * s, 12, { base: true }), GREEN, { at: [x, y, z] });
  b.add(G.cyl(0.1 * s, 0.1 * s, 0.52 * s, 12, { base: true }), '#e9e2d0', { at: [x, y + 0.07 * s, z] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    b.add(G.box(0.07 * s, (0.2 + (i % 3) * 0.05) * s, 0.008 * s), posters[i], {
      at: [x + Math.sin(a) * 0.101 * s, y + (0.2 + ((i * 5) % 3) * 0.1) * s, z + Math.cos(a) * 0.101 * s],
      rot: [0, a, 0],
    });
  }
  b.add(G.cyl(0.125 * s, 0.11 * s, 0.05 * s, 12, { base: true }), GREEN, { at: [x, y + 0.59 * s, z] });
  b.add(G.cyl(0.15 * s, 0.125 * s, 0.03 * s, 6, { base: true }), '#2f5a47', { at: [x, y + 0.64 * s, z] });
  b.add(ovoid(0.12 * s, 0.13 * s, 12, 5), GREEN, { at: [x, y + 0.67 * s, z], to: '#3c6e58' });
  b.add(G.cyl(0.008 * s, 0.02 * s, 0.1 * s, 6, { base: true }), GREEN, { at: [x, y + 0.79 * s, z] });
  b.add(G.sphere(0.018 * s, 6, 5), '#d9b860', { at: [x, y + 0.9 * s, z], mat: 'metal' });
}

// The green newspaper kiosk with its scalloped canopy and little dome.
function kiosk(b, x, z, o = {}) {
  const y = o.y === undefined ? Y0 : o.y;
  const r = o.rot || 0;
  const P = (dx, dy, dz) => [x + dx * Math.cos(r) + dz * Math.sin(r), y + dy, z - dx * Math.sin(r) + dz * Math.cos(r)];
  b.add(G.box(0.62, 0.06, 0.46, { base: true }), '#1d3a2e', { at: P(0, 0, 0), rot: [0, r, 0] });
  b.add(G.box(0.56, 0.5, 0.4, { base: true }), GREEN, { at: P(0, 0.06, 0), rot: [0, r, 0], to: '#34614c' });
  // open counter with racks of magazines
  b.add(G.box(0.44, 0.3, 0.02), '#1a2a24', { at: P(0, 0.36, 0.2), rot: [0, r, 0] });
  const mags = ['#e8d9b0', '#c9402f', '#3f6fa8', '#f0c64a', '#efe9dc', '#d9722e', '#6fae8a', '#b84f7c'];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 6; i++) {
      b.add(G.box(0.055, 0.07, 0.012), mags[(i + row * 3) % mags.length], { at: P(-0.175 + i * 0.07, 0.27 + row * 0.085, 0.212), rot: [0, r, 0] });
    }
  }
  b.add(G.box(0.5, 0.05, 0.1), '#2f5a47', { at: P(0, 0.19, 0.24), rot: [0, r, 0] });
  // canopy, frieze and dome
  b.add(G.box(0.76, 0.03, 0.62, { base: true }), '#2f5a47', { at: P(0, 0.56, 0.02), rot: [0, r, 0] });
  for (let i = 0; i < 9; i++) b.add(G.cyl(0.04, 0.04, 0.01, 8), i % 2 ? '#e9dfc6' : GREEN, { at: P(-0.32 + i * 0.08, 0.555, 0.33), rot: [Math.PI / 2, r, 0] });
  b.add(G.box(0.6, 0.07, 0.44, { base: true }), GREEN, { at: P(0, 0.59, 0), rot: [0, r, 0] });
  b.add(G.box(0.5, 0.035, 0.012), '#e9c873', { at: P(0, 0.625, 0.222), rot: [0, r, 0] });
  b.add(frustum(0.62, 0.46, 0.3, 0.22, 0.08), '#2f5a47', { at: P(0, 0.66, 0), rot: [0, r, 0], to: '#427a60' });
  b.add(ovoid(0.14, 0.14, 10, 5), GREEN, { at: P(0, 0.74, 0), to: '#427a60' });
  b.add(G.cyl(0.008, 0.016, 0.1, 6, { base: true }), GREEN, { at: P(0, 0.87, 0) });
  b.add(G.sphere(0.02, 6, 5), '#d9b860', { at: P(0, 0.98, 0), mat: 'metal' });
  b.add(G.box(0.3, 0.02, 0.012), LAMP, { at: P(0, 0.535, 0.2), rot: [0, r, 0], mat: 'glow' });
}

// Wallace fountain: small dark-green cast-iron drinking fountain.
function wallace(b, x, z) {
  b.add(G.cyl(0.07, 0.085, 0.05, 8, { base: true }), GREEN, { at: [x, Y0, z] });
  b.add(G.cyl(0.045, 0.06, 0.2, 8, { base: true }), GREEN, { at: [x, Y0 + 0.05, z], to: '#3c6e58' });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    b.add(G.cyl(0.01, 0.012, 0.16, 5, { base: true }), '#3c6e58', { at: [x + Math.cos(a) * 0.04, Y0 + 0.25, z + Math.sin(a) * 0.04] });
  }
  b.add(ovoid(0.075, 0.09, 8, 4), GREEN, { at: [x, Y0 + 0.41, z], to: '#3c6e58' });
  b.add(G.sphere(0.014, 6, 4), '#3c6e58', { at: [x, Y0 + 0.51, z] });
}

const tricolore = (c, w, h) => {
  c.fillStyle = '#21409a';
  c.fillRect(0, 0, w / 3 + 1, h);
  c.fillStyle = '#f7f5ef';
  c.fillRect(w / 3, 0, w / 3 + 1, h);
  c.fillStyle = '#d7313a';
  c.fillRect((2 * w) / 3, 0, w / 3 + 1, h);
};

// ---------- backdrop painting helpers ----------

function paintCloud(c, x, y, len, thick, rng, litCol, shadeCol, alpha) {
  const n = Math.round(len / thick) * 5 + 6;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) {
      const k = rng();
      const env = Math.sin(k * Math.PI);
      const bx = x + (k - 0.5) * len;
      const by = y + (rng() - 0.5) * thick * 0.5 * env + (pass ? -thick * 0.14 : thick * 0.12);
      const r = thick * (0.28 + rng() * 0.5) * (0.4 + env * 0.6);
      const g = c.createRadialGradient(bx, by, 0, bx, by, r);
      const cc = pass ? litCol : shadeCol;
      g.addColorStop(0, `rgba(${cc},${alpha})`);
      g.addColorStop(0.6, `rgba(${cc},${alpha * 0.5})`);
      g.addColorStop(1, `rgba(${cc},0)`);
      c.fillStyle = g;
      c.save();
      c.translate(bx, by);
      c.scale(2.6, 1);
      c.translate(-bx, -by);
      c.beginPath();
      c.arc(bx, by, r, 0, TAU);
      c.fill();
      c.restore();
    }
  }
}

function paintRoofline(c, o, rng, yBase, yVar, color, lights) {
  const { sx, sy, unit } = o;
  c.fillStyle = color;
  let x = -44;
  while (x < 58) {
    const w = 0.7 + rng() * 1.5;
    const h = yBase + rng() * yVar;
    const X = sx(x);
    const Wp = w * unit;
    const top = sy(h);
    c.beginPath();
    c.moveTo(X, sy(0));
    c.lineTo(X, top + 0.2 * unit);
    c.lineTo(X + 0.1 * unit, top);
    c.lineTo(X + Wp - 0.1 * unit, top);
    c.lineTo(X + Wp, top + 0.2 * unit);
    c.lineTo(X + Wp, sy(0));
    c.fill();
    // chimney stacks
    const n = 1 + ((rng() * 3) | 0);
    for (let i = 0; i < n; i++) c.fillRect(X + rng() * (Wp - 0.2 * unit), top - (0.08 + rng() * 0.12) * unit, 0.12 * unit, 0.24 * unit);
    if (lights) {
      const save = c.fillStyle;
      c.fillStyle = 'rgba(255,214,140,0.75)';
      for (let i = 0; i < 3; i++) {
        if (rng() < 0.5) c.fillRect(X + (0.15 + rng() * (w - 0.4)) * unit, top + (0.3 + rng() * 0.8) * unit, 0.07 * unit, 0.1 * unit);
      }
      c.fillStyle = save;
    }
    x += w;
  }
}


// ---------- the Seine: three bridges ----------
//
// A bridge is modelled round the flat walkway that ground.js lays at PAVE_H
// over the box. Everything tall is slender; railings and parapets are low.

const P = PAVE_H;
const WY = WATER_H;
const BR_STONE = '#d6c9ad';
const BR_STONE_HI = '#f2e9d4';
const GOLD = '#f0b93a';
const IRON_G = '#2c3b38';

const dims = (box) => ({ cx: (box.x0 + box.x1) / 2, cz: (box.z0 + box.z1) / 2, W: box.x1 - box.x0, L: box.z1 - box.z0 });

// The dark under the deck, seen through the arches.
function underside(b, box) {
  const { cz, L } = dims(box);
  for (const s of [-1, 1]) b.add(G.box(0.006, P - WY, L), '#243238', { at: [s < 0 ? box.x0 - 0.015 : box.x1 + 0.015, (P + WY) / 2 - 0.004, cz] });
}

// A side elevation: an outline in (along the bridge, height above the water)
// stood on the outside of the box on side s.
function fascia(b, box, s, pts, th, color, to) {
  const { cz } = dims(box);
  b.add(G.extrude(pts, th), color, { at: [s < 0 ? box.x0 - 0.019 - th / 2 : box.x1 + 0.019 + th / 2, WY, cz], rot: [0, Math.PI / 2, 0], to });
}

function bridgeLamp(b, x, y, z, h, color = IRON_G) {
  b.add(G.cyl(0.008, 0.013, h, 5, { base: true }), color, { at: [x, y, z] });
  b.add(G.cyl(0.03, 0.02, 0.055, 6, { base: true }), LAMP, { at: [x, y + h, z], mat: 'glow' });
  b.add(G.cone(0.04, 0.035, 6, { base: true }), color, { at: [x, y + h + 0.055, z] });
}

// Pont Alexandre III: one low steel arch hung with gilded garlands, a stone
// balustrade lined with candelabra, and four pylons carrying gilded Fames.
function pontAlexandre(b, box) {
  const { cx, cz, W, L } = dims(box);
  const H = P - WY - 0.02;
  const a = L / 2 - 0.03;
  const yc = H - 0.11;
  const N = 18;
  const arch = (i) => {
    const f = (i / N) * Math.PI;
    return [-a * Math.cos(f), yc * Math.pow(Math.sin(f), 0.75)];
  };
  const pts = [[-L / 2, 0]];
  for (let i = 0; i <= N; i++) pts.push(arch(i));
  pts.push([L / 2, 0], [L / 2, H], [-L / 2, H]);
  underside(b, box);
  for (const s of [-1, 1]) {
    const xs = s < 0 ? box.x0 : box.x1;
    fascia(b, box, s, pts, 0.05, '#c2cac8', '#e6eae4');
    const fx = xs + s * 0.075;
    // the rib of the arch and the uprights of the spandrel
    for (let i = 0; i < N; i++) {
      const p = arch(i);
      const q = arch(i + 1);
      b.add(bar([fx, WY + p[1], cz + p[0]], [fx, WY + q[1], cz + q[0]], 0.014), '#98a4a3');
    }
    for (let i = 1; i < N; i++) {
      const p = arch(i);
      if (H - p[1] > 0.03) b.add(G.box(0.012, H - p[1], 0.01), '#a9b3b1', { at: [fx - s * 0.004, WY + (H + p[1]) / 2, cz + p[0]] });
    }
    // cornice, gilded garlands and the cartouche at the crown
    b.add(G.box(0.1, 0.03, L), '#f3ecd9', { at: [xs + s * 0.035, P - 0.015, cz] });
    const ng = Math.max(8, Math.round(L / 0.16));
    for (let i = 0; i < ng; i++) {
      const z = box.z0 + ((i + 0.5) / ng) * L;
      b.add(G.ico(0.03, 0), GOLD, { at: [xs + s * 0.085, P - 0.06, z], scale: [0.6, 0.7, 1.6], mat: 'metal' });
    }
    b.add(G.ico(0.055, 0), GOLD, { at: [xs + s * 0.09, P - 0.045, cz], scale: [0.6, 1.2, 1.1], mat: 'metal' });
    for (const e of [-1, 1]) b.add(G.ico(0.05, 0), '#efe6d2', { at: [xs + s * 0.1, P - 0.07, cz + e * 0.13], scale: [0.7, 0.9, 1.4] });
    // stone balustrade
    const bx = xs - s * 0.04;
    b.add(G.box(0.05, 0.02, L), BR_STONE_HI, { at: [bx, P + 0.01, cz] });
    b.add(G.box(0.055, 0.022, L), BR_STONE_HI, { at: [bx, P + 0.119, cz] });
    const nb = Math.round(L / 0.075);
    for (let i = 0; i < nb; i++) b.add(G.box(0.024, 0.09, 0.024, { base: true }), '#e9dfc8', { at: [bx, P + 0.02, box.z0 + ((i + 0.5) / nb) * L] });
    // candelabra on pedestals
    const nl = Math.max(4, Math.round(L / 0.5));
    for (let i = 0; i < nl; i++) {
      const z = box.z0 + ((i + 0.5) / nl) * L;
      b.add(G.box(0.07, 0.15, 0.07, { base: true }), BR_STONE_HI, { at: [bx, P, z] });
      b.add(G.cyl(0.009, 0.014, 0.25, 5, { base: true }), '#c99a34', { at: [bx, P + 0.15, z], mat: 'metal' });
      b.add(G.box(0.012, 0.012, 0.12), '#c99a34', { at: [bx, P + 0.33, z], mat: 'metal' });
      b.add(G.ico(0.046, 0), '#fff3cf', { at: [bx, P + 0.44, z], mat: 'glow' });
      for (const e of [-1, 1]) b.add(G.ico(0.036, 0), '#fff3cf', { at: [bx, P + 0.36, z + e * 0.058], mat: 'glow' });
      b.add(G.box(0.078, 0.014, 0.078), GOLD, { at: [bx, P + 0.155, z], mat: 'metal' });
    }
    // pylons at the two ends
    for (const pz of [box.z0 + 0.1, box.z1 - 0.1]) {
      const px = xs + s * 0.08;
      b.add(G.box(0.15, P - WY, 0.18), BR_STONE, { at: [px, (P + WY) / 2, pz], to: BR_STONE_HI });
      b.add(G.box(0.118, 0.1, 0.118, { base: true }), BR_STONE_HI, { at: [px, P, pz] });
      b.add(G.box(0.092, 0.44, 0.092, { base: true }), '#e6dcc4', { at: [px, P + 0.1, pz], to: '#fbf5e6' });
      for (const ex of [-1, 1]) for (const ez of [-1, 1]) b.add(G.cyl(0.012, 0.012, 0.4, 5, { base: true }), '#fbf5e6', { at: [px + ex * 0.046, P + 0.12, pz + ez * 0.046] });
      b.add(G.box(0.118, 0.03, 0.118, { base: true }), BR_STONE_HI, { at: [px, P + 0.54, pz] });
      // gilded Fame reining in Pegasus
      b.add(G.ico(0.042, 0), GOLD, { at: [px, P + 0.62, pz], scale: [0.75, 1, 1.25], mat: 'metal' });
      b.add(G.ico(0.024, 0), GOLD, { at: [px, P + 0.7, pz + 0.02], scale: [0.8, 1.4, 0.8], mat: 'metal' });
      for (const e of [-1, 1]) b.add(G.box(0.012, 0.1, 0.05), GOLD, { at: [px + e * 0.034, P + 0.69, pz - 0.015], rot: [0.3, 0, -e * 0.5], mat: 'metal' });
    }
    // granite footway with its kerb
    b.add(G.box(0.26, 0.005, L), '#efe8d8', { at: [xs - s * 0.195, P + 0.0025, cz] });
    b.add(G.box(0.03, 0.007, L), '#fbf7ec', { at: [xs - s * 0.335, P + 0.0035, cz] });
  }
  // the carriageway: grey setts with lighter bands across
  const cw = W - 0.7;
  b.add(G.box(cw, 0.004, L), '#8d8a8c', { at: [cx, P + 0.002, cz] });
  const nj = Math.round(L / 0.33);
  for (let i = 0; i <= nj; i++) b.add(G.box(cw, 0.005, 0.03), '#a7a4a3', { at: [cx, P + 0.0025, box.z0 + 0.015 + (i / nj) * (L - 0.03)] });
  b.add(G.box(0.03, 0.005, L), '#a7a4a3', { at: [cx, P + 0.0025, cz] });
}

// Pont Neuf: short stone arches, a half-round bastion over every pier, the
// cornice with its row of mascarons, and Henri IV on horseback mid-stream.
function pontNeuf(b, box) {
  const { cx, cz, W, L } = dims(box);
  const H = P - WY - 0.02;
  const n = 4;
  const sp = L / n;
  const ow = sp - 0.15;
  const rise = Math.min(0.25, ow * 0.6);
  const ops = [];
  for (let i = 0; i < n; i++) ops.push([-L / 2 + (i + 0.5) * sp, ow, 0.03, rise]);
  const wall = arcade(L, H, ops, 10);
  underside(b, box);
  for (const s of [-1, 1]) {
    const xs = s < 0 ? box.x0 : box.x1;
    fascia(b, box, s, wall, 0.07, BR_STONE, BR_STONE_HI);
    // keystones, cornice and mascarons
    for (const [oz] of ops) b.add(G.box(0.03, 0.06, 0.05), '#f6eedb', { at: [xs + s * 0.095, WY + 0.03 + rise, cz + oz] });
    b.add(G.box(0.13, 0.035, L), '#f6eedb', { at: [xs + s * 0.05, P - 0.017, cz] });
    const nm = Math.round(L / 0.11);
    for (let i = 0; i < nm; i++) {
      const z = box.z0 + ((i + 0.5) / nm) * L;
      b.add(G.box(0.035, 0.045, 0.04), i % 2 ? '#a99878' : '#c4b391', { at: [xs + s * 0.1, P - 0.058, z] });
    }
    // piers: cutwater, corbelled bastion, parapet blocks, lantern
    const gaps = [];
    for (let k = 1; k < n; k++) {
      const z = box.z0 + k * sp;
      const bxc = xs + s * 0.06;
      gaps.push(z);
      b.add(G.cyl(0.1, 0.13, 0.26, 6, { base: true }), BR_STONE, { at: [xs + s * 0.17, WY - 0.02, z], scale: [1.5, 1, 0.75], to: BR_STONE_HI });
      b.add(G.cyl(0.25, 0.12, 0.15, 12, { base: true }), BR_STONE, { at: [bxc, WY + 0.22, z], to: BR_STONE_HI });
      b.add(G.cyl(0.25, 0.25, 0.03, 12, { base: true }), '#efe6d2', { at: [bxc, P - 0.033, z] });
      for (let j = 0; j < 9; j++) {
        const phi = (-0.44 + (j / 8) * 0.88) * Math.PI;
        b.add(G.box(0.092, 0.13, 0.045, { base: true }), j % 2 ? BR_STONE_HI : '#e6dbc2', {
          at: [bxc + s * Math.cos(phi) * 0.23, P - 0.003, z + Math.sin(phi) * 0.23],
          rot: [0, Math.atan2(s * Math.cos(phi), Math.sin(phi)), 0],
        });
      }
      b.add(G.torus(0.14, 0.02, 4, 10, Math.PI), '#cdbf9f', { at: [bxc, P + 0.03, z], rot: [Math.PI / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2] });
      if (s < 0 && k === n >> 1) {
        // Henri IV, the Vert-Galant, in bronze
        const hx = bxc - 0.04;
        b.add(G.box(0.1, 0.2, 0.2, { base: true }), '#efe6d2', { at: [hx, P, z] });
        b.add(G.box(0.115, 0.02, 0.215, { base: true }), '#fbf5e6', { at: [hx, P + 0.2, z] });
        const BZ = '#46685a';
        b.add(G.ico(0.05, 0), BZ, { at: [hx, P + 0.31, z], scale: [0.55, 0.75, 1.7], to: '#6f9a86' });
        for (const e of [-1, 1]) b.add(G.box(0.012, 0.07, 0.012, { base: true }), BZ, { at: [hx, P + 0.22, z + e * 0.06] });
        b.add(G.ico(0.026, 0), BZ, { at: [hx, P + 0.37, z + 0.085], scale: [0.7, 1.2, 1] });
        b.add(G.box(0.03, 0.08, 0.035, { base: true }), BZ, { at: [hx, P + 0.33, z - 0.005], to: '#6f9a86' });
        b.add(G.ico(0.018, 0), BZ, { at: [hx, P + 0.425, z - 0.005] });
      } else {
        bridgeLamp(b, bxc + s * 0.23, P + 0.127, z, 0.3);
      }
    }
    // straight parapets between the bastions, and end piers
    const cuts = [box.z0, ...gaps, box.z1];
    for (let i = 0; i < cuts.length - 1; i++) {
      const za = cuts[i] + (i === 0 ? 0 : 0.22);
      const ze = cuts[i + 1] - (i === cuts.length - 2 ? 0 : 0.22);
      b.add(G.box(0.06, 0.13, ze - za, { base: true }), '#e6dbc2', { at: [xs - s * 0.032, P, (za + ze) / 2], to: BR_STONE_HI });
      b.add(G.box(0.075, 0.016, ze - za, { base: true }), BR_STONE_HI, { at: [xs - s * 0.032, P + 0.13, (za + ze) / 2] });
    }
    for (const z of [box.z0 + 0.05, box.z1 - 0.05]) b.add(G.box(0.09, 0.18, 0.09, { base: true }), BR_STONE_HI, { at: [xs - s * 0.032, P, z] });
    // gutters along the footways
    b.add(G.box(0.03, 0.006, L), '#f3ecd9', { at: [xs - s * 0.3, P + 0.003, cz] });
  }
  // the roadway: warm cobbles laid in bands
  const cw = W - 0.63;
  const rngc = mulberry(1607);
  const nrow = Math.round(L / 0.11);
  for (let i = 0; i < nrow; i++) {
    b.add(G.box(cw, 0.004, L / nrow - 0.012), ['#b3a58a', '#a89a80', '#bcae93', '#ad9f86'][(rngc() * 4) | 0], { at: [cx, P + 0.002, box.z0 + ((i + 0.5) / nrow) * L] });
  }
}

// Pont des Arts: a slim iron footbridge on thin arches, with ringed
// spandrels, open railings and a deck of timber boards.
function pontDesArts(b, box) {
  const { cx, cz, W, L } = dims(box);
  const n = 4;
  const sp = L / n;
  const IRON_HI = '#536862';
  const rng = mulberry(1804);
  underside(b, box);
  // stone piers with rounded noses
  for (let k = 0; k <= n; k++) {
    const z = k === 0 ? box.z0 + 0.04 : k === n ? box.z1 - 0.04 : box.z0 + k * sp;
    const hh = P - 0.07 - WY + 0.02;
    b.add(G.box(W + 0.2, hh, 0.08), BR_STONE, { at: [cx, WY - 0.02 + hh / 2, z], to: BR_STONE_HI });
    for (const s of [-1, 1]) b.add(G.cyl(0.04, 0.045, hh, 6, { base: true }), BR_STONE, { at: [cx + s * (W / 2 + 0.1), WY - 0.02, z], to: BR_STONE_HI });
    b.add(G.box(W + 0.3, 0.02, 0.1), '#f6eedb', { at: [cx, P - 0.075, z] });
  }
  for (const s of [-1, 1]) {
    const xs = s < 0 ? box.x0 : box.x1;
    const fx = xs + s * 0.035;
    // deck beam, arches and the rings in the spandrels
    b.add(G.box(0.03, 0.05, L), IRON_G, { at: [fx, P - 0.025, cz], to: IRON_HI });
    for (let i = 0; i < n; i++) {
      const zc = box.z0 + (i + 0.5) * sp;
      const ar = sp / 2 - 0.045;
      b.add(G.extrude(archBand(ar - 0.028, 0.265, ar, 0.295, 12), 0.022), IRON_G, { at: [fx, WY, zc], rot: [0, Math.PI / 2, 0], to: IRON_HI });
      for (const e of [-1, 1]) {
        b.add(G.torus(0.055, 0.009, 3, 9), IRON_HI, { at: [fx, WY + 0.275, zc + e * (ar - 0.075)], rot: [0, Math.PI / 2, 0] });
        b.add(G.torus(0.036, 0.008, 3, 8), IRON_HI, { at: [fx, WY + 0.315, zc + e * (ar - 0.19)], rot: [0, Math.PI / 2, 0] });
      }
    }
    // open railings
    const rx = xs - s * 0.04;
    b.add(G.box(0.02, 0.014, L), IRON_G, { at: [rx, P + 0.153, cz] });
    b.add(G.box(0.01, 0.01, L), IRON_G, { at: [rx, P + 0.085, cz] });
    b.add(G.box(0.01, 0.01, L), IRON_G, { at: [rx, P + 0.028, cz] });
    const np = Math.round(L / 0.16);
    for (let i = 0; i <= np; i++) b.add(G.box(0.014, 0.15, 0.014, { base: true }), IRON_G, { at: [rx, P, box.z0 + 0.01 + (i / np) * (L - 0.02)] });
    for (const k of [0.125, 0.5, 0.875]) bridgeLamp(b, rx, P + 0.15, box.z0 + k * L, 0.26);
    b.add(G.box(0.035, 0.012, L), '#4a3a2c', { at: [xs - s * 0.075, P + 0.006, cz] });
  }
  // timber boards
  const boards = ['#a8845c', '#9a7650', '#b38f66', '#a08a70', '#94704c'];
  const nb = Math.round(L / 0.085);
  const pitch = L / nb;
  for (let i = 0; i < nb; i++) {
    b.add(G.box(W - 0.18, 0.006, pitch - 0.012), boards[(rng() * boards.length) | 0], { at: [cx, P + 0.003, box.z0 + (i + 0.5) * pitch] });
  }
}

const BRIDGES = { alexandre: pontAlexandre, neuf: pontNeuf, arts: pontDesArts };

// ---------- boats ----------
//
// Each is built in its own frame: bow towards +x, the waterline on y = 0.
// They ride in the river trench, so their tops stay below the quays.

const HULL_LONG = [[-1.1, -0.13], [-1.05, -0.17], [0.6, -0.17], [0.95, -0.1], [1.12, 0], [0.95, 0.1], [0.6, 0.17], [-1.05, 0.17], [-1.1, 0.13]];
const HULL_SHORT = [[-0.34, -0.09], [-0.3, -0.12], [0.12, -0.12], [0.3, -0.07], [0.38, 0], [0.3, 0.07], [0.12, 0.12], [-0.3, 0.12], [-0.34, 0.09]];

function wake(A, x, hw, len) {
  for (const e of [-1, 1]) {
    A(flat([[x, e * hw * 0.7], [x - len * 0.8, e * (hw + len * 0.1)], [x - len * 0.62, e * hw * 0.75]]), '#a9cdcc', { at: [0, 0.012, 0] });
  }
  A(flat([[x, -hw * 0.45], [x - len * 0.4, 0], [x, hw * 0.45]]), '#c6dedb', { at: [0, 0.013, 0] });
}

// A bateau-mouche: glazed saloon below, open deck of sightseers above.
function bateauMouche(A, k) {
  const rng = mulberry(31 + k * 7);
  const white = '#f6f2e8';
  A(slab(HULL_LONG, 0.05), '#27405f', { at: [0, -0.02, 0] });
  A(slab(HULL_LONG, 0.075), white, { at: [0, 0.03, 0], scale: [0.99, 1, 0.95] });
  A(slab(HULL_LONG, 0.008), '#c9a777', { at: [0, 0.105, 0], scale: [0.96, 1, 0.86] });
  A(G.box(1.46, 0.075, 0.25, { base: true }), '#456a86', { at: [-0.22, 0.11, 0], to: '#8fb4c8' });
  for (let i = 0; i < 11; i++) A(G.box(0.014, 0.075, 0.262, { base: true }), white, { at: [-0.93 + i * 0.142, 0.11, 0] });
  A(G.box(1.54, 0.014, 0.29, { base: true }), '#fdfaf2', { at: [-0.22, 0.185, 0] });
  for (const e of [-1, 1]) A(G.box(1.5, 0.008, 0.008), white, { at: [-0.22, 0.24, e * 0.14] });
  for (let i = 0; i < 9; i++) {
    A(G.box(0.045, 0.02, 0.21), '#e0763a', { at: [-0.86 + i * 0.15, 0.21, 0] });
    for (let j = 0; j < 2; j++) {
      if (rng() < 0.75) A(G.box(0.03, 0.045, 0.03, { base: true }), ['#c2483e', '#3f68bb', '#f1ece0', '#e8c057', '#3d4a45'][(rng() * 5) | 0], { at: [-0.83 + i * 0.15, 0.215, (rng() - 0.5) * 0.18] });
    }
  }
  // wheelhouse and the tricolore at the stern
  A(G.box(0.2, 0.1, 0.21, { base: true }), white, { at: [0.66, 0.108, 0] });
  A(G.box(0.205, 0.04, 0.215), '#2f3f55', { at: [0.66, 0.17, 0] });
  A(G.box(0.006, 0.14, 0.006, { base: true }), '#d9d9d9', { at: [-1.04, 0.105, 0] });
  ['#21409a', '#f7f5ef', '#d7313a'].forEach((c, i) => A(G.box(0.03, 0.055, 0.006), c, { at: [-1.085 - i * 0.03, 0.215, 0] }));
  wake(A, -1.08, 0.15, 1.0);
}

// A working barge: black hull, sand in the hold, the wheelhouse aft.
function barge(A, k) {
  A(slab(HULL_LONG, 0.085), '#2a2e33', { at: [0, -0.02, 0], scale: [0.86, 1, 0.94] });
  A(slab(HULL_LONG, 0.012), k % 2 ? '#a8402f' : '#2f6a5a', { at: [0, 0.065, 0], scale: [0.86, 1, 0.94] });
  A(slab(HULL_LONG, 0.008), '#5b4a3c', { at: [0, 0.077, 0], scale: [0.83, 1, 0.8] });
  A(G.ico(0.13, 1), '#d9b97a', { at: [0.38, 0.08, 0], scale: [1.7, 0.5, 0.82], to: '#ecd49c' });
  for (let i = 0; i < 2; i++) A(G.box(0.36, 0.03, 0.22, { base: true }), '#73876e', { at: [-0.34 + i * 0.4 - 0.2, 0.082, 0], to: '#9db093' });
  A(G.box(0.2, 0.12, 0.22, { base: true }), '#f1ece0', { at: [-0.78, 0.082, 0] });
  A(G.box(0.205, 0.04, 0.225), '#2f3f55', { at: [-0.78, 0.165, 0] });
  A(G.box(0.25, 0.015, 0.26, { base: true }), k % 2 ? '#a8402f' : '#2f6a5a', { at: [-0.78, 0.202, 0] });
  A(G.box(0.1, 0.04, 0.06, { base: true }), '#c2483e', { at: [-0.58, 0.085, 0.03] });
  wake(A, -0.92, 0.14, 0.8);
}

// A varnished launch.
function launch(A, k) {
  A(slab(HULL_SHORT, 0.06), '#8a5a35', { at: [0, -0.01, 0] });
  A(slab(HULL_SHORT, 0.01), '#f6f2e8', { at: [0, 0.05, 0], scale: [0.93, 1, 0.85] });
  A(G.box(0.03, 0.05, 0.16), '#3a5068', { at: [0.1, 0.085, 0], rot: [0, 0, 0.5] });
  A(G.box(0.2, 0.03, 0.16, { base: true }), k % 2 ? '#c2483e' : '#2f6a8a', { at: [-0.16, 0.055, 0] });
  for (const e of [-1, 1]) A(G.box(0.03, 0.05, 0.03, { base: true }), e < 0 ? '#f1ece0' : '#e8c057', { at: [-0.02, 0.06, e * 0.04] });
  wake(A, -0.33, 0.09, 0.55);
}

// A houseboat moored under the quay wall.
function houseboat(A, k) {
  const hull = ['#2f4a3f', '#27405f', '#7a2f2a', '#3a3f45'][k % 4];
  A(slab(HULL_LONG, 0.08), hull, { at: [0, -0.02, 0], scale: [0.7, 1, 0.82] });
  A(slab(HULL_LONG, 0.01), '#b08a5e', { at: [0, 0.06, 0], scale: [0.67, 1, 0.72] });
  A(G.box(0.74, 0.085, 0.19, { base: true }), '#efe6d0', { at: [-0.14, 0.07, 0], to: '#fbf5e6' });
  A(G.box(0.78, 0.014, 0.21, { base: true }), k % 2 ? '#8a9a8a' : '#a85a48', { at: [-0.14, 0.155, 0] });
  for (let i = 0; i < 5; i++) A(G.box(0.07, 0.04, 0.01), i % 3 === 1 ? '#ffd27c' : '#3a4a5c', { at: [-0.42 + i * 0.14, 0.115, 0.096], mat: i % 3 === 1 ? 'glow' : 'matte' });
  for (let i = 0; i < 3; i++) A(G.ico(0.035, 0), i % 2 ? '#c8433d' : '#5f9a4a', { at: [-0.4 + i * 0.22, 0.185, -0.03] });
  A(G.cyl(0.04, 0.04, 0.01, 8, { base: true }), '#f1ece0', { at: [0.42, 0.11, 0] });
  A(G.cyl(0.006, 0.006, 0.04, 4, { base: true }), '#3a3f45', { at: [0.42, 0.07, 0] });
  for (const e of [-1, 1]) A(G.box(0.03, 0.03, 0.03, { base: true }), '#c2483e', { at: [0.42 + e * 0.07, 0.07, 0] });
  A(G.box(0.012, 0.012, 0.012), '#d9d9d9', { at: [0.72, 0.09, 0] });
}

// Golden-hour glitter on the water: short bright dashes, drifting.
let _glitter = null;
function glitterTex() {
  if (_glitter) return _glitter;
  _glitter = canvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const rng = mulberry(77);
    for (let i = 0; i < 170; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const l = 5 + rng() * 20;
      c.fillStyle = `rgba(255,${(214 + rng() * 36) | 0},${(160 + rng() * 60) | 0},${0.2 + rng() * 0.6})`;
      c.fillRect(x, y, l, 1.6);
      if (x + l > w) c.fillRect(x - w, y, l, 1.6);
    }
  });
  _glitter.wrapS = _glitter.wrapT = THREE.RepeatWrapping;
  return _glitter;
}

// ---------- the city ----------

export default {
  env: {
    skyTop: '#7ea2d4',
    skyBottom: '#ffd3a8',
    sun: { color: '#ffc68c', intensity: 3.5, dir: [0.62, 0.62, 0.6] },
    hemi: { sky: '#cdd8f4', ground: '#c9a082', intensity: 0.95 },
    fog: { color: '#f8d2b0', amount: 0.4 },
    exposure: 1.0,
    night: 0.15,
    wet: 0,
    rain: 0,
    ground: '#dccdb1',
    water: '#4e8087',
  },

  backdrop(c, o) {
    const { w, sx, sy, unit } = o;
    const rng = mulberry(1889);
    // peach and rose bands low in the sky (the glow opposite a low sun)
    let g = c.createLinearGradient(0, sy(11), 0, sy(0));
    g.addColorStop(0, 'rgba(255,196,160,0)');
    g.addColorStop(0.45, 'rgba(255,188,158,0.45)');
    g.addColorStop(0.78, 'rgba(255,200,150,0.8)');
    g.addColorStop(1, 'rgba(255,222,170,0.95)');
    c.fillStyle = g;
    c.fillRect(0, sy(11), w, sy(0) - sy(11));
    // soft sun glow low on the right
    const gx = sx(15.5);
    const gy = sy(2.6);
    g = c.createRadialGradient(gx, gy, 0, gx, gy, 14 * unit);
    g.addColorStop(0, 'rgba(255,244,200,0.95)');
    g.addColorStop(0.12, 'rgba(255,226,160,0.7)');
    g.addColorStop(0.45, 'rgba(255,190,130,0.28)');
    g.addColorStop(1, 'rgba(255,180,130,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, sy(0));
    // high, thin cirrus streaks
    for (let i = 0; i < 16; i++) {
      paintCloud(c, sx(-30 + rng() * 76), sy(11 + rng() * 9), (5 + rng() * 9) * unit, (0.35 + rng() * 0.4) * unit, rng, '255,232,214', '214,190,214', 0.1);
    }
    // sunset cumulus, gold on top and mauve beneath
    for (let i = 0; i < 22; i++) {
      const y = 3.6 + rng() * 7.5;
      const big = 0.7 + rng() * 0.9;
      paintCloud(c, sx(-34 + rng() * 82), sy(y), (3.5 + rng() * 6) * unit * big, (0.7 + rng() * 0.6) * unit * big, rng, '255,226,190', '201,150,170', 0.16);
    }
    // long low bars of cloud near the horizon
    for (let i = 0; i < 10; i++) {
      paintCloud(c, sx(-36 + rng() * 86), sy(2.3 + rng() * 1.3), (6 + rng() * 9) * unit, (0.22 + rng() * 0.2) * unit, rng, '255,214,170', '214,150,150', 0.2);
    }
    // hazy distant rooftops, three receding layers
    paintRoofline(c, o, rng, 2.0, 0.5, 'rgba(226,170,150,0.55)', false);
    // far landmarks as faint silhouettes
    c.fillStyle = 'rgba(205,150,140,0.6)';
    const dome = (x, y, r, drum) => {
      c.fillRect(sx(x - r * 1.6), sy(y), r * 3.2 * unit, y * unit);
      c.fillRect(sx(x - r), sy(y + drum), r * 2 * unit, drum * unit);
      c.beginPath();
      c.ellipse(sx(x), sy(y + drum), r * unit, r * 1.35 * unit, 0, Math.PI, 0);
      c.fill();
      c.fillRect(sx(x) - 0.04 * unit, sy(y + drum + r * 1.7), 0.08 * unit, r * 0.5 * unit);
    };
    dome(-3.2, 2.2, 0.42, 0.3); // Pantheon
    dome(16.4, 2.3, 0.36, 0.35); // Invalides
    c.fillRect(sx(7.3), sy(3.5), 0.5 * unit, 3.5 * unit); // Tour Montparnasse
    for (const [tx, th] of [[21.5, 3.3], [22.3, 3.9], [23, 3.1], [24, 3.6]]) c.fillRect(sx(tx), sy(th), 0.45 * unit, th * unit); // La Defense
    paintRoofline(c, o, rng, 1.55, 0.5, 'rgba(206,150,138,0.75)', true);
    paintRoofline(c, o, rng, 1.0, 0.45, 'rgba(176,128,124,0.9)', true);
    // horizon haze over the roofs
    g = c.createLinearGradient(0, sy(3.4), 0, sy(0));
    g.addColorStop(0, 'rgba(255,206,165,0)');
    g.addColorStop(1, 'rgba(255,206,165,0.5)');
    c.fillStyle = g;
    c.fillRect(0, sy(3.4), w, sy(0) - sy(3.4));
  },

  // The landmark band. Heroes stand within x 1.5 to 12 so that an upright
  // phone shows them all; Haussmann quarters dress the wings for wide screens.
  build() {
    const b = new Bake();
    const fac = new Quads();
    const lat = new Quads();
    const rng = mulberry(20250714);
    const K = { b, fac, lat, rng };
    const object = new THREE.Group();
    object.name = 'paris-band';
    const animated = [];

    const EX = 6.5;
    const EZ = -2.5;
    const AX = 3.2;
    const AZ = -5.55;

    // ----- heroes -----
    eiffel(K, EX, EZ);
    const arc = arcDeTriomphe(K, AX, AZ);
    const lv = louvre(K, 3.15, -1.1, 0.95);
    notreDame(K, 8.75, -1.55, -0.6, 1.12);
    sacreCoeur(K, 10.95, -5.8);

    // lights coming on along the legs of the tower
    for (let i = 0; i < 44; i++) {
      const y = 0.2 + rng() * 4.2;
      const o = y <= 0.95 ? lerp(1.04, 0.545, y / 0.95) : y <= 1.92 ? lerp(0.545, 0.31, (y - 0.95) / 0.97) : 0.08 + 0.23 * Math.pow((4.58 - y) / 2.66, 1.7);
      b.add(G.box(0.022, 0.022, 0.022), '#fff0c0', { at: [EX + (rng() < 0.5 ? -1 : 1) * o, Y0 + y, EZ + o + 0.01], mat: 'glow' });
    }

    // ----- ground dressing -----
    // Place de l'Etoile: cobbled disc with a twelve-pointed star
    const ER = 1.3;
    b.add(G.cyl(ER + 0.05, ER + 0.05, 0.012, 40, { base: true }), '#b9ab93', { at: [AX, Y0, AZ] });
    b.add(G.cyl(ER, ER, 0.016, 40, { base: true }), '#cfc2a8', { at: [AX, Y0, AZ] });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const Pt = (ang, r) => [AX + Math.cos(ang) * r, AZ + Math.sin(ang) * r];
      b.add(flat([Pt(a - TAU / 24, 0.76), Pt(a, ER - 0.04), Pt(a + TAU / 24, 0.76)]), i % 2 ? '#a3957e' : '#e9dfc8', { at: [0, Y0 + 0.018, 0] });
    }
    b.add(G.torus(0.76, 0.02, 4, 36), '#a3957e', { at: [AX, Y0 + 0.012, AZ], rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      bollard(b, AX + Math.cos(a) * ER, AZ + Math.sin(a) * ER);
    }

    // Champ de Mars: gravel, lawns and clipped alleys running back from the tower
    b.add(G.box(2.5, 0.016, 2.5, { base: true }), '#eadfc8', { at: [EX, Y0, EZ] });
    b.add(G.box(2.2, 0.02, 2.2, { base: true }), '#d9ccb2', { at: [EX, Y0, EZ] });
    const lawn = (x0, x1, z0, z1) => {
      b.add(G.box(x1 - x0 + 0.08, 0.02, z1 - z0 + 0.08, { base: true }), '#efe6d2', { at: [(x0 + x1) / 2, Y0, (z0 + z1) / 2] });
      b.add(G.box(x1 - x0, 0.03, z1 - z0, { base: true }), '#6f9c4c', { at: [(x0 + x1) / 2, Y0, (z0 + z1) / 2], to: '#86b05c' });
    };
    lawn(5.85, 7.15, -5.05, -3.95);
    lawn(5.85, 7.15, -6.3, -5.25);
    for (let i = 0; i < 4; i++) {
      for (const tx of [5.5, 7.5]) planeTree(b, tx, -4.1 - i * 0.62, { s: 0.82, y: Y0, noGrate: true, lite: true });
    }
    for (const fx of [5.9, 7.1]) {
      b.add(G.cyl(0.26, 0.28, 0.05, 12, { base: true }), '#4f8440', { at: [fx, Y0, -0.86], scale: [1.5, 1, 0.55], to: '#7fae58' });
      for (let i = 0; i < 14; i++) {
        const a = rng() * TAU;
        const r = Math.sqrt(rng()) * 0.22;
        b.add(G.ico(0.028, 0), rng() < 0.5 ? '#d9433f' : rng() < 0.5 ? '#f3d9e0' : '#f0b540', { at: [fx + Math.cos(a) * r * 1.5, Y0 + 0.06, -0.86 + Math.sin(a) * r * 0.55], mat: 'flat' });
      }
    }

    // ----- Haussmann quarters on the wings -----
    // west: two blocks on the boulevard, parted by an avenue
    terrace(K, -11.2, -3.75, -1.3, 1.5, { cafes: true, domeR: true });
    terrace(K, -2.3, 0.3, -1.3, 1.5, { cafes: true, domeL: true, domeR: true });
    terrace(K, -11.5, 0.2, -4.55, 1.3, { lite: 1, domeR: true });
    terrace(K, -11.8, 0.3, -6.35, 0.95, { lite: 2 });
    // east
    terrace(K, 13.75, 17.0, -1.3, 1.5, { cafes: true, domeR: true });
    terrace(K, 17.95, 23.2, -1.3, 1.5, { cafes: true, domeL: true });
    terrace(K, 12.85, 23.5, -4.55, 1.3, { lite: 1, domeL: true });
    terrace(K, 12.7, 23.8, -6.35, 0.95, { lite: 2 });
    // behind the Champ de Mars
    terrace(K, 5.3, 8.55, -6.5, 0.8, { lite: 2, floors: 5 });
    // the avenues between the blocks
    const road = (x0, x1, z0, z1) => {
      b.add(G.box(x1 - x0, 0.008, z1 - z0, { base: true }), '#5b5c63', { at: [(x0 + x1) / 2, Y0, (z0 + z1) / 2] });
      const long = x1 - x0 > z1 - z0;
      const n = Math.round((long ? x1 - x0 : z1 - z0) / 0.5);
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n;
        b.add(G.box(long ? 0.22 : 0.03, 0.004, long ? 0.03 : 0.22, { base: true }), '#e9e4d6', { at: [long ? lerp(x0, x1, k) : (x0 + x1) / 2, Y0 + 0.008, long ? (z0 + z1) / 2 : lerp(z0, z1, k)] });
      }
    };
    road(-3.6, -2.45, -4.4, -1.25);
    road(17.1, 17.85, -4.4, -1.25);
    road(-12, 0.4, -4.35, -3.15);
    road(12.6, 24, -4.35, -3.15);
    for (const [x0, x1] of [[-3.6, -2.45], [17.1, 17.85]]) {
      for (let i = 0; i < 5; i++) b.add(G.box(0.1, 0.004, 0.3, { base: true }), '#f1ecde', { at: [lerp(x0 + 0.1, x1 - 0.1, i / 4), Y0 + 0.009, -1.45] });
    }

    // ----- the promenade along the far pavement -----
    for (let x = -10.6; x < 0; x += 1.75) if (Math.abs(x + 3.05) > 0.7) planeTree(b, x, -0.82, { s: 0.74, lite: true });
    for (let x = 14.3; x < 23; x += 1.75) if (Math.abs(x - 17.5) > 0.6) planeTree(b, x, -0.82, { s: 0.74, lite: true });
    for (let x = -9.7; x < 0; x += 3.5) parisLamp(b, x, -0.7, { h: 0.9 });
    for (let x = 15.2; x < 23; x += 3.5) parisLamp(b, x, -0.7, { h: 0.9 });
    for (const lx of [0.8, 5.42, 8.5, 11.75]) parisLamp(b, lx, -0.72, { h: 0.95 });
    metro(b, 8.0, -1.05);
    morrisColumn(b, 0.72, -1.0, { s: 0.95 });
    kiosk(b, 12.05, -1.05, { rot: -0.3 });
    wallace(b, 11.5, -1.4);
    // the promenade's paving and kerb
    b.add(G.box(44, 0.006, 0.66, { base: true }), '#e9dfca', { at: [6.5, Y0, -0.83] });
    b.add(G.box(44, 0.008, 0.04, { base: true }), '#f8f2e2', { at: [6.5, Y0, -1.17] });
    morrisColumn(b, -3.9, -0.95, { s: 0.9 });
    kiosk(b, 17.5, -0.95);
    for (const [bx, bz] of [[11.2, -0.62], [-5.6, -0.62], [15.6, -0.62]]) {
      b.add(G.box(0.6, 0.035, 0.17), '#2f5a47', { at: [bx, Y0 + 0.19, bz] });
      b.add(G.box(0.6, 0.13, 0.025), '#2f5a47', { at: [bx, Y0 + 0.3, bz - 0.085] });
      for (const e of [-1, 1]) b.add(G.box(0.03, 0.19, 0.17, { base: true }), '#22352d', { at: [bx + e * 0.26, Y0, bz] });
    }

    // ----- Parisians and visitors -----
    for (let i = 0; i < 46; i++) folk(b, -9 + rng() * 31, -0.62 - rng() * 0.45, rng);
    for (let i = 0; i < 16; i++) {
      const a = rng() * TAU;
      const r = 0.2 + rng() * 0.75;
      folk(b, EX + Math.cos(a) * r, EZ + Math.sin(a) * r, rng, Y0 + 0.02);
    }
    for (let i = 0; i < 12; i++) folk(b, 5.9 + rng() * 1.2, -4.1 - rng() * 2.1, rng, Y0 + 0.03, 0.9);
    for (let i = 0; i < 12; i++) folk(b, 8.0 + rng() * 1.5, -1.05 - rng() * 0.35 + (rng() < 0.5 ? 0 : -0.1), rng, Y0 + 0.02);
    // traffic circling the Etoile, and a few cars in the avenues
    const paints = ['#c2483e', '#f1ece0', '#2f3f55', '#e8c057', '#23272e', '#9aa5b0', '#2f6a5a'];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + rng() * 0.3;
      tinyCar(b, AX + Math.cos(a) * 1.05, AZ + Math.sin(a) * 1.05, -a + Math.PI / 2, paints[i % paints.length]);
    }
    for (let i = 0; i < 4; i++) {
      tinyCar(b, -3.3 + (i % 2) * 0.55, -1.8 - i * 0.6, Math.PI / 2, paints[(i + 2) % paints.length]);
      tinyCar(b, 17.3 + (i % 2) * 0.35, -1.7 - i * 0.62, Math.PI / 2, paints[(i + 4) % paints.length]);
    }
    for (let i = 0; i < 12; i++) tinyCar(b, (i < 6 ? -11 : 13) + (i % 6) * 2.05 + rng() * 0.6, i % 2 ? -3.45 : -4.0, 0, paints[i % paints.length]);

    // ----- the Moulin Rouge, sails turning -----
    const sails = moulinRouge(b, 12.9, -1.9);
    object.add(sails);
    animated.push((t) => {
      sails.rotation.z = -t * 0.45;
    });

    // ----- assemble -----
    object.add(b.build());

    // setts under everything, from the far pavement back to the sky wall
    const setts = new THREE.Mesh(new THREE.PlaneGeometry(64, 6.9), new THREE.MeshStandardMaterial({ map: pavingTex(), roughness: 0.95 }));
    setts.rotation.x = -Math.PI / 2;
    setts.position.set(6.5, Y0 + 0.0015, -3.95);
    setts.receiveShadow = true;
    object.add(setts);

    const ft = atlasTex();
    const facade = new THREE.Mesh(
      fac.geometry(),
      new THREE.MeshStandardMaterial({
        map: ft.map,
        emissiveMap: ft.emissiveMap,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 1.25,
        vertexColors: true,
        roughness: 0.92,
      }),
    );
    facade.castShadow = false;
    facade.receiveShadow = true;
    object.add(facade);

    const lt = latticeTex();
    const lattice = new THREE.Mesh(
      lat.geometry(),
      new THREE.MeshStandardMaterial({
        map: lt,
        vertexColors: true,
        transparent: true,
        alphaTest: 0.04,
        depthWrite: false,
        side: THREE.DoubleSide,
        roughness: 0.75,
        metalness: 0.1,
      }),
    );
    lattice.castShadow = true;
    lattice.receiveShadow = false;
    lattice.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: lt, alphaTest: 0.5, side: THREE.DoubleSide });
    lattice.renderOrder = 2;
    object.add(lattice);

    // the great tricolore hanging under the vault of the Arc
    const fw = 0.44;
    const fh = 0.86;
    const fgeo = new THREE.PlaneGeometry(fw, fh, 6, 10);
    fgeo.translate(0, -fh / 2, 0);
    const fbase = fgeo.attributes.position.array.slice();
    const banner = new THREE.Mesh(fgeo, new THREE.MeshStandardMaterial({ map: canvasTex(96, 128, tricolore), side: THREE.DoubleSide, roughness: 0.85 }));
    banner.position.set(AX, arc.base + arc.SP + arc.OW / 2 - 0.03, AZ);
    banner.castShadow = true;
    object.add(banner);
    animated.push((t) => {
      const p = fgeo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const yy = -fbase[i * 3 + 1] / fh;
        const xx = fbase[i * 3] / fw;
        p.setZ(i, Math.sin(yy * 5 - t * 2.2 + xx * 1.5) * 0.05 * yy);
      }
      p.needsUpdate = true;
    });

    // a tricolore flying over the Pavillon de l'Horloge
    const f1 = flag(tricolore, { h: 0.55, w: 0.34 });
    f1.position.set(lv.flagAt[0], lv.flagAt[1], lv.flagAt[2]);
    object.add(f1);
    animated.push((t) => f1.userData.update(t));

    return {
      object,
      update(t) {
        for (let i = 0; i < animated.length; i++) animated[i](t);
      },
    };
  },

  // The three bridges. Each is one small baked model round the walkway.
  feature(f, box) {
    const make = f.type === 'bridge' && BRIDGES[f.id];
    if (!make) return undefined;
    const b = new Bake();
    make(b, box);
    const object = b.build();
    object.name = `paris-bridge-${f.id}`;
    return object;
  },

  // Detail for the playing field. Nothing here stands on a cell the walker can
  // use: lamp posts rise out of the hedge, and the rest is on or in the river.
  field(ctx) {
    const { game, field: F } = ctx;
    const d = F.d;
    const object = new THREE.Group();
    object.name = 'paris-field';
    const b = new Bake();
    const anim = [];
    const maxHalf = Math.max(...F.half);
    const xL = F.x(CENTER - maxHalf) - 3.5;
    const xR = F.x(CENTER + maxHalf) + 3.5;

    // lamp posts standing in the hedge, clear of the photo spots
    const far = game.cells[0];
    for (let c = CENTER - F.half[0] - 2; c <= CENTER + F.half[0] + 2; c++) {
      if (!far[c] || far[c].style !== 'hedge') continue;
      if ((far[c - 1] && far[c - 1].style !== 'hedge') || (far[c + 1] && far[c + 1].style !== 'hedge')) continue;
      if ((((c - CENTER) % 3) + 3) % 3 !== 1) continue;
      parisLamp(b, F.x(c), F.z(0), { h: 0.95, mat: 'matte' });
    }

    // the river: every run of water rows
    let w0 = -1;
    let w1 = -1;
    game.rows.forEach((r, i) => {
      if (r.kind !== 'water') return;
      if (w0 < 0) w0 = i;
      w1 = i;
    });
    if (w0 >= 0) {
      const zA = w0 * d;
      const zB = (w1 + 1) * d;
      const len = zB - zA;
      // stretches of open water between the bridges
      const spans = game.features.filter((f) => f.type === 'bridge').map((f) => [F.x(f.c0) - 0.5, F.x(f.c1) + 0.5]).sort((p, q) => p[0] - q[0]);
      const open = [];
      let x = xL;
      for (const [a, e] of spans) {
        if (a > x) open.push([x, a]);
        x = Math.max(x, e);
      }
      if (xR > x) open.push([x, xR]);
      // the far quay wall in pale limestone, with courses, weed and mooring rings
      let k = 0;
      for (const [a, e] of open) {
        const w = e - a - 0.04;
        const mx = (a + e) / 2;
        b.add(G.box(w, P - WY, 0.012), '#c6b999', { at: [mx, (P + WY) / 2, zA + 0.017], to: '#e8dec6' });
        for (const y of [0.13, 0.26]) b.add(G.box(w, 0.006, 0.004), '#ad9f80', { at: [mx, WY + y, zA + 0.024] });
        b.add(G.box(w, 0.05, 0.004), '#66735a', { at: [mx, WY + 0.025, zA + 0.024] });
        for (let rx = a + 0.75; rx < e - 0.3; rx += 1.5) b.add(G.torus(0.035, 0.009, 4, 8), '#2b2f33', { at: [rx, WY + 0.2, zA + 0.03] });
        // houseboats moored along it
        if (e - a > 3) {
          for (let hx = a + 1.5; hx < e - 1.3; hx += 4.4) houseboat(placer(b, hx, WY, zA + 0.2, k % 2 ? Math.PI : 0, 1), k++);
        }
      }
      // boats under way: downstream on the far side, upstream on the near side.
      // Each lane is one baked mesh that slides and wraps by its own period.
      const sb = 1 + (0.25 * (d - 1)) / 0.7;
      const period = 17;
      const n = Math.ceil((xR - xL) / period) + 1;
      const laneA = new Bake();
      const laneB = new Bake();
      const zLA = zA + len * 0.375;
      const zLB = zA + len * 0.625;
      for (let i = 0; i < n; i++) {
        const x0 = xL + i * period;
        bateauMouche(placer(laneA, x0 + 1.5, WY, zLA, 0, sb), i);
        launch(placer(laneA, x0 + 10.5, WY, zLA, 0, sb), i);
        barge(placer(laneB, x0 + 4, WY, zLB, Math.PI, sb), i);
        launch(placer(laneB, x0 + 12.5, WY, zLB, Math.PI, sb), i + 1);
      }
      const gA = laneA.build();
      const gB = laneB.build();
      gA.name = 'paris-boats-a';
      gB.name = 'paris-boats-b';
      object.add(gA, gB);
      anim.push((t) => {
        gA.position.x = ((t * 0.22) % period) - period;
        gB.position.x = -((t * 0.16) % period);
      });
      // glitter
      const tex = glitterTex();
      tex.repeat.set((xR - xL) / 3.4, len / 1.5);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(xR - xL, len - 0.06), mat);
      gl.rotation.x = -Math.PI / 2;
      gl.position.set((xL + xR) / 2, WY + 0.006, (zA + zB) / 2);
      gl.name = 'paris-glitter';
      object.add(gl);
      anim.push((t) => {
        tex.offset.x = t * 0.025;
        mat.opacity = 0.62 + 0.14 * Math.sin(t * 1.7);
      });
    }

    object.add(b.build());
    return {
      object,
      update(t) {
        for (let i = 0; i < anim.length; i++) anim[i](t);
      },
    };
  },
};
