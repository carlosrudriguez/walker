// Paris at golden hour: the Eiffel Tower on the Champ de Mars, the Arc de
// Triomphe on its cobbled star, Sacre-Coeur on the Montmartre mound, and
// Haussmann boulevards with zinc mansards, chimney pots and red cafe awnings.

import { THREE, Bake, G, PROPS, canvasTex, flag, mulberry, col } from '../kit.js';
import { PAVE_H } from '../ground.js';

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
  }

  vert(p, u, v, c) {
    this.p.push(p[0], p[1], p[2]);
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

// ---------- textures ----------

// Haussmann facade: four bays wide, six storeys tall (shops, entresol, the
// "noble" floor with its long balcony, two plain floors, top balcony floor).
const FLOORS = [[0, 100], [100, 176], [176, 268], [268, 350], [350, 430], [430, 512]];
const V_BALCONY_2 = 176 / 512;
const V_BALCONY_5 = 430 / 512;

function haussmannTex() {
  const W = 512;
  const H = 512;
  const BW = 128;
  const rng = mulberry(4242);
  const lit = [];
  for (let i = 0; i < 24; i++) lit.push(rng() < 0.2);
  const winH = [0, 44, 66, 56, 54, 50];
  const paint = (c, em) => {
    const Y = (y) => H - y;
    if (em) {
      c.fillStyle = '#000';
      c.fillRect(0, 0, W, H);
    } else {
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#f7ecd6');
      g.addColorStop(1, '#e4d3b4');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      // rusticated lower storeys
      c.fillStyle = 'rgba(120,92,58,0.17)';
      for (let y = 8; y < 176; y += 12) c.fillRect(0, Y(y), W, 2);
      // faint pilaster shading between bays
      for (let k = 0; k < 4; k++) {
        c.fillStyle = 'rgba(255,250,235,0.35)';
        c.fillRect(k * BW - 7, 0, 14, Y(176));
        c.fillStyle = 'rgba(110,85,55,0.12)';
        c.fillRect(k * BW + 7, 0, 2, Y(176));
      }
    }
    // windows
    for (let f = 1; f < 6; f++) {
      for (let k = 0; k < 4; k++) {
        const y0 = FLOORS[f][0];
        const cx = k * BW + BW / 2;
        const ww = 50;
        const wh = winH[f];
        const by = y0 + (f === 2 || f === 5 ? 6 : 12);
        const on = lit[f * 4 + k];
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
      }
    }
    if (em) {
      // warm cafe glass on the ground floor
      c.fillStyle = '#c98232';
      c.fillRect(14, Y(72), 228, 60);
      c.fillStyle = '#5d4423';
      c.fillRect(394, Y(72), 108, 60);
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
    for (const f of [3, 4]) for (let k = 0; k < 4; k++) rail(k * BW + BW / 2 - 33, FLOORS[f][0] + 9, 66, 15);
    // ground floor: a cafe across bays 0-1, a carriage door, a shop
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
    shop(8, 240, '#6b1f26', '#f0b45e', '#9a5a2a', '#e8c873');
    shop(392, 112, '#234a3a', '#7d6a4a', '#3b3a36', '#d9c98f');
    // carriage door
    const dx = 256 + 64;
    c.fillStyle = '#fbf3e0';
    c.beginPath();
    c.moveTo(dx - 40, Y(0));
    c.lineTo(dx - 40, Y(60));
    c.arc(dx, Y(60), 40, Math.PI, 0);
    c.lineTo(dx + 40, Y(0));
    c.fill();
    c.fillStyle = '#2f4d66';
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
  };
  const map = canvasTex(W, H, (c) => paint(c, false));
  const emissiveMap = canvasTex(W, H, (c) => paint(c, true));
  map.wrapS = emissiveMap.wrapS = THREE.RepeatWrapping;
  return { map, emissiveMap };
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
  const MH = 0.8;
  // the mound
  const mound = G.lathe([[2.55, 0], [2.3, 0.14], [1.95, 0.45], [1.62, 0.7], [1.38, 0.79], [0.6, MH], [0.002, MH]], 28);
  b.add(mound, '#557f3f', { at: [cx, Y0, cz], to: '#93b866', mat: 'flat' });
  const hillY = (r) => (r < 1.38 ? MH : r < 1.62 ? lerp(0.79, 0.7, (r - 1.38) / 0.24) : r < 1.95 ? lerp(0.7, 0.45, (r - 1.62) / 0.33) : r < 2.3 ? lerp(0.45, 0.14, (r - 1.95) / 0.35) : lerp(0.14, 0, Math.min(1, (r - 2.3) / 0.25)));
  const by = Y0 + MH;
  const bz = cz - 0.05;
  const A = (geo, color, x, yy, z, o = {}) => b.add(geo, color, { ...o, at: [cx + x, by + yy, bz + z] });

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

  // the long flight of steps down the hill, with balustrades and lanterns
  const steps = 11;
  const zTop = 1.36;
  const zBot = 2.5;
  for (let i = 0; i < steps; i++) {
    const k = i / (steps - 1);
    const z = lerp(zTop, zBot, k);
    const yy = lerp(MH - 0.02, 0.0, k);
    b.add(G.box(0.62, 0.09, 0.125), i % 4 === 3 ? '#efe7d6' : '#e2d8c4', { at: [cx, Y0 + yy, cz + z] });
  }
  const run = Math.hypot(zBot - zTop, MH);
  const ang = Math.atan2(MH, zBot - zTop);
  for (const s of [-1, 1]) {
    b.add(G.box(0.07, 0.1, run + 0.1), SACRE_HI, { at: [cx + s * 0.36, Y0 + MH / 2 + 0.06, cz + (zTop + zBot) / 2], rot: [ang, 0, 0] });
    for (const k of [0.02, 0.5, 0.98]) {
      parisLamp(b, cx + s * 0.36, cz + lerp(zTop, zBot, k), { y: Y0 + lerp(MH, 0, k) + 0.08, h: 0.42 });
    }
  }
  // lawns terraces: low hedges and trees on the slopes
  for (let i = 0; i < 26; i++) {
    const a = rng() * TAU;
    const r = 1.55 + rng() * 0.8;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.abs(x) < 0.6 && z > 0) continue;
    if (z > 1.2 && rng() < 0.5) continue;
    const back = z < -0.6;
    planeTree(b, cx + x, cz + z, { y: Y0 + hillY(r) - 0.03, s: back ? 1.0 + rng() * 0.35 : 0.55 + rng() * 0.3, dark: back });
  }
  // a dark belt of trees behind the basilica so the white stone stands out
  for (let i = 0; i < 9; i++) {
    const x = -2.2 + i * 0.55 + rng() * 0.2;
    b.add(G.ico(0.5 + rng() * 0.2, 1), '#3f6a3a', { at: [cx + x, Y0 + 0.9 + rng() * 0.5, cz - 2.2 - rng() * 0.2], scale: [1, 1.1, 0.8], mat: 'flat', to: '#7da355' });
  }
  return { top: by + topDome };
}

// ---------- Haussmann apartment blocks ----------

const TINTS = ['#ffffff', '#fbf1e0', '#f3e6d0', '#fff6e6', '#efe6d8'];

function haussmann(K, x, z, w, d, o = {}) {
  const { b, fac, rng } = K;
  const h = o.h || 1.85;
  const tint = o.tint || TINTS[(rng() * TINTS.length) | 0];
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const zb = z - d / 2;
  const zf = z + d / 2;
  const top = Y0 + h;
  const bays = Math.max(2, Math.round(w / 0.3));
  const off = (rng() * 4) | 0;
  // plain core (also fills party walls where a neighbour is lower)
  b.add(G.box(w, h, d - 0.012, { base: true }), '#d9c8a8', { at: [x, Y0, z], to: '#eadcc0' });
  fac.quad([x0, Y0, zf], [x1, Y0, zf], [x1, top, zf], [x0, top, zf], off / 4, 0, (off + bays) / 4, 1, tint);
  const sb = Math.max(2, Math.round(d / 0.3));
  if (o.endR) fac.quad([x1 + 0.004, Y0, zf], [x1 + 0.004, Y0, zb], [x1 + 0.004, top, zb], [x1 + 0.004, top, zf], (off + 1) / 4, 0, (off + 1 + sb) / 4, 1, tint);
  if (o.endL) fac.quad([x0 - 0.004, Y0, zb], [x0 - 0.004, Y0, zf], [x0 - 0.004, top, zf], [x0 - 0.004, top, zb], (off + 2) / 4, 0, (off + 2 + sb) / 4, 1, tint);

  // balcony slabs with iron rails, and the cornice
  const exL = o.endL ? 0.045 : 0;
  const exR = o.endR ? 0.045 : 0;
  const lw = w + exL + exR;
  const lx = x + (exR - exL) / 2;
  for (const v of [V_BALCONY_2, V_BALCONY_5]) {
    const yy = Y0 + h * v;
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
  }
  b.add(G.box(lw + (o.endL ? 0.03 : 0) + (o.endR ? 0.03 : 0), 0.05, d + 0.12, { base: true }), TRIM, { at: [lx, top, z] });

  // zinc mansard
  const ry = top + 0.05;
  const hr = o.roofH || 0.27;
  const m = 0.13;
  const mL = o.endL ? m : 0;
  const mR = o.endR ? m : 0;
  const w1 = w - mL - mR;
  const d1 = d - m * 2;
  const ox = (mL - mR) / 2;
  b.add(frustum(w, d + 0.03, w1, d1, hr, ox, 0), ZINC, { at: [x, ry, z], to: ZINC_HI });
  b.add(G.box(w1 + 0.02, 0.02, d1 + 0.03, { base: true }), '#55667a', { at: [x + ox, ry + hr, z] });
  b.add(frustum(w1, d1, w1 - (mL ? 0.3 : 0) - (mR ? 0.3 : 0), d1 * 0.12, 0.09, (mL ? 0.15 : 0) - (mR ? 0.15 : 0), 0), '#8fa0b3', { at: [x + ox, ry + hr + 0.02, z], to: '#b4c1cf' });

  // dormer windows along the front (and on exposed ends)
  const dormer = (px, pz, rotY) => {
    const lit = rng() < 0.22;
    const fx = Math.sin(rotY);
    const fz = Math.cos(rotY);
    b.add(G.box(0.105, 0.15, 0.15), TRIM, { at: [px - fx * 0.075, ry + 0.085, pz - fz * 0.075], rot: [0, rotY, 0] });
    b.add(G.prism(0.135, 0.05, 0.17), '#55667a', { at: [px - fx * 0.075, ry + 0.16, pz - fz * 0.075], rot: [0, rotY, 0] });
    b.add(G.box(0.062, 0.095, 0.008), lit ? '#ffd27c' : '#3a4656', { at: [px + fx * 0.002, ry + 0.085, pz + fz * 0.002], rot: [0, rotY, 0], mat: lit ? 'glow' : 'matte' });
  };
  const bw = w / bays;
  for (let i = 0; i < bays; i++) {
    const px = x0 + (i + 0.5) * bw;
    if (px < x0 + mL + 0.06 || px > x1 - mR - 0.06) continue;
    if (rng() < 0.12) continue;
    dormer(px, zf - 0.015, 0);
  }
  if (o.endR) for (let i = 1; i < sb - 1; i++) dormer(x1 - 0.015, zb + (i + 0.5) * (d / sb), Math.PI / 2);
  if (o.endL) for (let i = 1; i < sb - 1; i++) dormer(x0 + 0.015, zb + (i + 0.5) * (d / sb), -Math.PI / 2);

  // chimney walls on the party lines, with rows of terracotta pots
  const stack = (px) => {
    const len = d1 * (0.5 + rng() * 0.25);
    const cz2 = z + (rng() - 0.5) * (d1 - len) * 0.8;
    const sh = hr + 0.2 + rng() * 0.08;
    b.add(G.box(0.075, sh, len, { base: true }), '#cdb894', { at: [px, ry, cz2], to: '#eadbbd' });
    b.add(G.box(0.1, 0.022, len + 0.03, { base: true }), '#b9a583', { at: [px, ry + sh, cz2] });
    const n = Math.max(3, Math.round(len / 0.085));
    for (let i = 0; i < n; i++) {
      b.add(G.cyl(0.015, 0.02, 0.06 + rng() * 0.03, 6, { base: true }), rng() < 0.8 ? POT : '#b25a36', { at: [px, ry + sh + 0.02, cz2 - len / 2 + (i + 0.5) * (len / n)] });
    }
  };
  if (!o.endL) stack(x0);
  else stack(x0 + mL + 0.25);
  if (o.endR) stack(x1 - mR - 0.25);
  if (w > 1.7) stack(x + (rng() - 0.5) * 0.3);

  // cafe awning over the pavement
  if (o.awning) {
    const aw = w * (0.56 + rng() * 0.3);
    const ax = x0 + aw / 2 + 0.06 + rng() * (w - aw - 0.12);
    const kind = o.awning;
    const n = Math.max(4, Math.round(aw / 0.085));
    const sw = aw / n;
    for (let i = 0; i < n; i++) {
      const c = kind === 'stripe' ? (i % 2 ? '#f4ead6' : AWNING) : kind === 'green' ? '#2f5a45' : AWNING;
      if (kind !== 'stripe' && i > 0) break;
      const pw = kind === 'stripe' ? sw : aw;
      const px = kind === 'stripe' ? ax - aw / 2 + (i + 0.5) * sw : ax;
      b.add(G.box(pw, 0.012, 0.23), c, { at: [px, Y0 + 0.315, zf + 0.105], rot: [0.42, 0, 0] });
      b.add(G.box(pw, 0.04, 0.008), c, { at: [px, Y0 + 0.25, zf + 0.212] });
    }
    // terrace tables and bistro chairs
    const tables = Math.max(2, Math.round(aw / 0.26));
    for (let i = 0; i < tables; i++) {
      cafeTable(b, ax - aw / 2 + (i + 0.5) * (aw / tables), zf + 0.2 + (i % 2) * 0.13, { rng });
    }
  }
  return { top: ry + hr };
}

// A terrace of buildings from xa to xb with their front faces on zf.
function terrace(K, xa, xb, zf, depth, o = {}) {
  const { rng } = K;
  let x = xa;
  let first = true;
  while (x < xb - 0.05) {
    let w = 1.25 + rng() * 0.85;
    if (xb - (x + w) < 1.1) w = xb - x;
    const last = x + w >= xb - 0.05;
    const aw = o.cafes ? (rng() < 0.75 ? (rng() < 0.4 ? 'stripe' : rng() < 0.85 ? 'red' : 'green') : null) : null;
    haussmann(K, x + w / 2, zf - depth / 2, w, depth, {
      h: (o.h || 1.85) + (rng() - 0.5) * 0.16,
      endL: first,
      endR: last,
      awning: aw,
    });
    x += w;
    first = false;
  }
}

// ---------- street furniture ----------

function parisLamp(b, x, z, o = {}) {
  const y = o.y === undefined ? Y0 : o.y;
  const h = o.h || 1.0;
  const c = o.color || '#27352f';
  b.add(G.cyl(0.03, 0.045, h * 0.1, 8, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.02, 0.03, h * 0.08, 8, { base: true }), c, { at: [x, y + h * 0.1, z], mat: 'metal' });
  b.add(G.cyl(0.012, 0.018, h * 0.82, 6, { base: true }), c, { at: [x, y + h * 0.18, z], mat: 'metal' });
  const heads = o.double ? [-0.14, 0.14] : [0];
  if (o.double) {
    b.add(G.box(0.3, 0.014, 0.014), c, { at: [x, y + h * 0.9, z], mat: 'metal' });
    b.add(G.sphere(0.022, 6, 5), c, { at: [x, y + h + 0.02, z], mat: 'metal' });
  }
  for (const dx of heads) {
    const ly = y + (o.double ? h * 0.9 : h);
    b.add(G.cyl(0.03, 0.022, 0.02, 6, { base: true }), c, { at: [x + dx, ly, z], mat: 'metal' });
    b.add(G.cyl(0.05, 0.03, 0.085, 6, { base: true }), LAMP, { at: [x + dx, ly + 0.02, z], mat: 'glow' });
    b.add(G.cone(0.062, 0.045, 6, { base: true }), c, { at: [x + dx, ly + 0.105, z], mat: 'metal' });
    b.add(G.sphere(0.012, 6, 4), c, { at: [x + dx, ly + 0.155, z], mat: 'metal' });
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
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + x * 3;
    b.add(G.cyl(0.018 * s, 0.026 * s, 0.26 * s, 5, { base: true }), '#a59679', { at: [x, y + th - 0.04 * s, z], rot: [Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7] });
  }
  b.add(G.ico(0.34 * s, 1), lo, { at: [x, y + th + 0.3 * s, z], scale: [1, 0.86, 1], to: hi, mat: 'flat' });
  b.add(G.ico(0.23 * s, 1), lo, { at: [x + 0.2 * s, y + th + 0.2 * s, z + 0.08 * s], to: hi, mat: 'flat' });
  b.add(G.ico(0.22 * s, 1), lo, { at: [x - 0.19 * s, y + th + 0.22 * s, z - 0.06 * s], to: hi, mat: 'flat' });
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
    c.fillRect(sx(4.1), sy(3.5), 0.5 * unit, 3.5 * unit); // Tour Montparnasse
    for (const tx of [-9.4, -8.7]) c.fillRect(sx(tx), sy(3.0), 0.42 * unit, 3 * unit); // Notre-Dame towers
    c.fillRect(sx(-9.4), sy(2.4), 2.4 * unit, 2.4 * unit);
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

  build(ctx) {
    const b = new Bake();
    const fac = new Quads();
    const lat = new Quads();
    const rng = mulberry(20250714);
    const K = { b, fac, lat, rng };
    const object = new THREE.Group();
    const animated = [];

    const EX = 6.5;
    const EZ = -2.45;
    const AX = 2.45;
    const AZ = -2.2;
    const SX = 10.7;
    const SZ = -4.6;

    // ----- heroes -----
    eiffel(K, EX, EZ);
    const arc = arcDeTriomphe(K, AX, AZ);
    sacreCoeur(K, SX, SZ);

    // ----- ground dressing -----
    // Place de l'Etoile: cobbled disc with a twelve-pointed star
    b.add(G.cyl(1.56, 1.56, 0.012, 48, { base: true }), '#b9ab93', { at: [AX, Y0, AZ] });
    b.add(G.cyl(1.5, 1.5, 0.016, 48, { base: true }), '#cfc2a8', { at: [AX, Y0, AZ] });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const a0 = a - TAU / 24;
      const a1 = a + TAU / 24;
      const P = (ang, r) => [AX + Math.cos(ang) * r, AZ + Math.sin(ang) * r];
      b.add(flat([P(a0, 0.86), P(a, 1.46), P(a1, 0.86)]), i % 2 ? '#a3957e' : '#e9dfc8', { at: [0, Y0 + 0.018, 0] });
    }
    b.add(G.torus(0.86, 0.02, 4, 40), '#a3957e', { at: [AX, Y0 + 0.012, AZ], rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU;
      PROPS.bollard(b, AX + Math.cos(a) * 1.5, AZ + Math.sin(a) * 1.5, { y: Y0, color: '#8f8676' });
    }

    // Champ de Mars: lawns, gravel paths, clipped tree alleys
    b.add(G.box(2.6, 0.016, 2.6, { base: true }), '#eadfc8', { at: [EX, Y0, EZ] });
    b.add(G.box(2.2, 0.02, 2.2, { base: true }), '#d9ccb2', { at: [EX, Y0, EZ] });
    const lawn = (x0, x1, z0, z1) => {
      b.add(G.box(x1 - x0 + 0.08, 0.02, z1 - z0 + 0.08, { base: true }), '#efe6d2', { at: [(x0 + x1) / 2, Y0, (z0 + z1) / 2] });
      b.add(G.box(x1 - x0, 0.03, z1 - z0, { base: true }), '#6f9c4c', { at: [(x0 + x1) / 2, Y0, (z0 + z1) / 2] });
    };
    lawn(5.75, 7.25, -5.3, -4.05);
    lawn(4.55, 5.25, -5.3, -1.05);
    lawn(7.75, 8.45, -5.3, -3.4);
    for (let i = 0; i < 6; i++) {
      const z = -1.4 - i * 0.74;
      planeTree(b, 4.9, z, { s: 0.92, y: Y0 + 0.03, noGrate: true });
      if (i >= 3) planeTree(b, 8.1, z, { s: 0.92, y: Y0 + 0.03, noGrate: true });
    }
    // flower parterres in front of the tower
    for (const fx of [5.9, 7.1]) {
      b.add(G.cyl(0.26, 0.28, 0.05, 14, { base: true }), '#4f8440', { at: [fx, Y0, -0.82], scale: [1.5, 1, 0.6], to: '#7fae58' });
      for (let i = 0; i < 16; i++) {
        const a = rng() * TAU;
        const r = Math.sqrt(rng()) * 0.22;
        b.add(G.ico(0.028, 0), rng() < 0.5 ? '#d9433f' : rng() < 0.5 ? '#f3d9e0' : '#f0b540', { at: [fx + Math.cos(a) * r * 1.5, Y0 + 0.06, -0.82 + Math.sin(a) * r * 0.6], mat: 'flat' });
      }
    }

    // ----- Haussmann boulevards -----
    terrace(K, -17.5, 0.35, -1.5, 1.5, { cafes: true });
    terrace(K, 13.7, 30.5, -1.5, 1.5, { cafes: true });
    terrace(K, -19, 8.05, -5.55, 1.45, { h: 1.9 });
    terrace(K, 13.35, 32, -5.55, 1.45, { h: 1.9 });

    // ----- front strip: lamps, trees, street furniture -----
    for (const lx of [0.75, 4.2, 8.8, 12.9]) parisLamp(b, lx, -0.72, { h: 1.0 });
    for (let x = -15.2; x < 0; x += 1.9) planeTree(b, x, -0.78, { s: 0.8 });
    for (let x = 14.6; x < 29; x += 1.9) planeTree(b, x, -0.78, { s: 0.8 });
    for (let x = -14.25; x < 0; x += 3.8) parisLamp(b, x, -0.7, { h: 0.95 });
    for (let x = 15.55; x < 29; x += 3.8) parisLamp(b, x, -0.7, { h: 0.95 });
    morrisColumn(b, 4.25, -1.25);
    wallace(b, 8.95, -1.2);
    PROPS.bench(b, 9.7, -0.75, { color: '#2f5a47' });
    PROPS.bench(b, 3.4, -0.62, { color: '#2f5a47' });
    // Montmartre foreground: trees flanking the foot of the steps
    planeTree(b, 9.2, -1.75, { s: 0.85 });
    planeTree(b, 12.25, -1.7, { s: 0.9 });
    planeTree(b, 11.7, -0.95, { s: 0.7 });

    // ----- medians and near pavement, outside the crossing -----
    const rows = ctx.game.rows;
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const z = r + 0.5;
      if (row.kind === 'safe' && row.style === 'grass') {
        for (const x of [-1.9, -3.9, -5.9, -7.9, -9.9, 14.9, 16.9, 18.9, 20.9, 22.9]) planeTree(b, x, z, { s: 0.78, noGrate: true });
        for (const x of [-2.9, -6.9, 15.9, 19.9]) parisLamp(b, x, z, { h: 0.9, double: true });
      } else if (row.kind === 'safe') {
        const odd = r % 2;
        for (const x of odd ? [-1.6, -5.4, -9.2, 14.6, 18.4, 22.2] : [-2.6, -6.4, 15.6, 19.4]) parisLamp(b, x, z, { h: 0.95, double: true });
        for (const x of odd ? [-3.5, 16.5] : [-4.5, 17.5]) PROPS.bench(b, x, z, { y: Y0, color: '#2f5a47' });
        if (odd) {
          morrisColumn(b, -2.5, z, { s: 0.95 });
          wallace(b, 15.6, z);
        } else {
          morrisColumn(b, 16.6, z, { s: 0.95 });
        }
        for (const x of odd ? [-1.15, 14.15] : [-1.15, 14.15]) PROPS.bollard(b, x, z, { y: Y0, color: '#3a4a43' });
      } else if (row.kind === 'start') {
        kiosk(b, -2.3, z + 0.35, { rot: 0.5 });
        for (const x of [-4.1, -6.4, 17.3, 19.6]) planeTree(b, x, z + 0.2, { s: 0.85 });
        for (const [x, zz] of [[14.7, 0.1], [15.15, 0.45], [15.7, 0.15], [16.2, 0.5]]) cafeTable(b, x, z + zz, { rng });
        for (const x of [-1.25, 14.2]) parisLamp(b, x, z - 0.3, { h: 0.95 });
        morrisColumn(b, -3.6, z + 0.9, { s: 0.9 });
      }
    }

    // ----- assemble -----
    object.add(b.build());

    const ft = haussmannTex();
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

    // a tricolore on a pole beside the far pavement
    const f1 = flag(tricolore, { h: 1.3, w: 0.5 });
    f1.position.set(-1.45, Y0, -0.62);
    object.add(f1);
    animated.push((t) => f1.userData.update(t));

    return {
      object,
      update(t) {
        for (let i = 0; i < animated.length; i++) animated[i](t);
      },
    };
  },
};
