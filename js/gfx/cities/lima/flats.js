/**
 * Flat layers of Lima's playing field: the atlas with the cycle lanes, puddles,
 * worn bus stop boxes and soft light, its materials, and the quads that use it.
 * The bus stop label follows the player's language, so the materials are made
 * again when it changes. Uses kit.js and the translations in i18n.js.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { language, t } from '../../../i18n.js';

const PITCH = (47 * Math.PI) / 180; // the camera looks down on the field at this angle
const CU = Math.cos(PITCH);
const SU = Math.sin(PITCH);
const _tint = new THREE.Color();

// Quads with uv, normal and rgba colour, for the field's few textured meshes.
export class FQ {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
  }

  quad(a, b, c, d, uv, color = '#ffffff', alpha = 1, k = 1) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    _tint.set(color);
    const [u0, v0, u1, v1] = uv;
    const vs = [a, b, c, a, c, d];
    const ts = [u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1];
    for (let i = 0; i < 6; i++) {
      this.p.push(vs[i][0], vs[i][1], vs[i][2]);
      this.n.push(nx, ny, nz);
      this.u.push(ts[i * 2], ts[i * 2 + 1]);
      this.c.push(_tint.r * k, _tint.g * k, _tint.b * k, alpha);
    }
  }

  // lying flat at height y, centred on (x, z), w across and h deep
  flat(x, y, z, w, h, uv, color, alpha, k) {
    this.quad([x - w / 2, y, z + h / 2], [x + w / 2, y, z + h / 2], [x + w / 2, y, z - h / 2], [x - w / 2, y, z - h / 2], uv, color, alpha, k);
  }

  // standing up and facing the game camera
  sheet(x, y, z, r, uv, color, alpha, k) {
    this.quad([x - r, y - r * CU, z + r * SU], [x + r, y - r * CU, z + r * SU], [x + r, y + r * CU, z - r * SU], [x - r, y + r * CU, z - r * SU], uv, color, alpha, k);
  }

  build(material, order = 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 4));
    const mesh = new THREE.Mesh(g, material);
    mesh.renderOrder = order;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// One atlas for everything flat in the field: the deck's cycle lanes, puddles,
// worn combi-stop boxes and soft light.
const FA = 512;
export const FREG = {
  lane: [0, 0, 128, 256],
  laneSym: [128, 0, 128, 256],
  ramp: [256, 0, 128, 256],
  puddleA: [384, 0, 128, 64],
  puddleB: [384, 64, 128, 64],
  streak: [384, 128, 64, 128],
  stop: [0, 256, 256, 96],
  glow: [256, 256, 128, 128],
};
export const fuv = ([x, y, w, h], pad = 1) => [(x + pad) / FA, 1 - (y + h - pad) / FA, (x + w - pad) / FA, 1 - (y + pad) / FA];
const _fieldMat = {};

function paintLane(c, X, Y, W, H, kind) {
  const rng = mulberry(55 + X);
  const g = c.createLinearGradient(X, 0, X + W, 0);
  g.addColorStop(0, '#7e3a30');
  g.addColorStop(1, '#8c4436');
  c.fillStyle = g;
  c.fillRect(X, Y, W, H);
  // anti-slip grit and wear
  for (let i = 0; i < 900; i++) {
    c.fillStyle = rng() < 0.5 ? 'rgba(255,220,200,0.08)' : 'rgba(30,10,8,0.12)';
    c.fillRect(X + rng() * W, Y + rng() * H, 1 + rng() * 2, 1 + rng() * 2);
  }
  // tyre polish down the middle
  c.fillStyle = 'rgba(40,16,12,0.18)';
  c.fillRect(X + W * 0.4, Y, W * 0.2, H);
  c.fillStyle = '#efe9dc';
  c.fillRect(X + 5, Y, 6, H); // outer edge line
  if (kind === 'ramp') {
    for (let y = Y + 10; y < Y + H; y += 64) c.fillRect(X + W - 5, y, 5, 34); // half of the dashed centre line
  } else {
    c.fillRect(X + W - 9, Y, 6, H); // the line along the glass
  }
  if (kind === 'sym') {
    // a bicycle and an arrow pointing up the canvas
    const bx = X + W / 2, by = Y + H * 0.62;
    c.strokeStyle = '#efe9dc';
    c.lineWidth = 5;
    for (const dy of [-22, 22]) {
      c.beginPath();
      c.arc(bx, by + dy, 15, 0, Math.PI * 2);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(bx, by + 22);
    c.lineTo(bx + 4, by);
    c.lineTo(bx, by - 22);
    c.moveTo(bx + 4, by);
    c.lineTo(bx - 10, by - 8);
    c.lineTo(bx, by - 22);
    c.moveTo(bx - 12, by - 14);
    c.lineTo(bx + 12, by - 14);
    c.stroke();
    c.fillStyle = '#efe9dc';
    c.beginPath();
    c.moveTo(bx, Y + H * 0.12);
    c.lineTo(bx + 22, Y + H * 0.26);
    c.lineTo(bx + 8, Y + H * 0.26);
    c.lineTo(bx + 8, Y + H * 0.36);
    c.lineTo(bx - 8, Y + H * 0.36);
    c.lineTo(bx - 8, Y + H * 0.26);
    c.lineTo(bx - 22, Y + H * 0.26);
    c.closePath();
    c.fill();
    // worn away where the wheels run
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(126,58,48,0.35)';
    c.fillRect(X + W * 0.42, Y, W * 0.16, H);
    c.globalCompositeOperation = 'source-over';
  }
}

function fieldTex() {
  const texture = canvasTex(FA, FA, (c) => {
    c.clearRect(0, 0, FA, FA);
    paintLane(c, ...FREG.lane, 'plain');
    paintLane(c, ...FREG.laneSym, 'sym');
    paintLane(c, ...FREG.ramp, 'ramp');
    // puddles: dark wet asphalt with the sodium lights caught in them
    for (const [key, seed] of [['puddleA', 3], ['puddleB', 8]]) {
      const [X, Y, W, H] = FREG[key];
      const rng = mulberry(seed);
      c.save();
      c.beginPath();
      c.rect(X, Y, W, H);
      c.clip();
      for (let i = 0; i < 7; i++) {
        const x = X + W * (0.25 + rng() * 0.5), y = Y + H * (0.35 + rng() * 0.3), r = W * (0.12 + rng() * 0.14);
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(18,20,28,0.85)');
        g.addColorStop(0.7, 'rgba(22,24,32,0.65)');
        g.addColorStop(1, 'rgba(22,24,32,0)');
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(x, y, r * 1.4, r * 0.8, 0, 0, Math.PI * 2);
        c.fill();
      }
      for (let i = 0; i < 3; i++) {
        c.fillStyle = `rgba(255,190,110,${0.25 + rng() * 0.25})`;
        c.fillRect(X + W * (0.3 + rng() * 0.4), Y + H * 0.3, 2 + rng() * 3, H * 0.4);
      }
      c.restore();
    }
    // a long soft reflection of a lamp in the wet road
    {
      const [X, Y, W, H] = FREG.streak;
      const g = c.createLinearGradient(0, Y, 0, Y + H);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.25, 'rgba(255,255,255,0.8)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      for (let i = 0; i < W / 2; i++) {
        const k = 1 - Math.abs(i - W / 4) / (W / 4);
        c.globalAlpha = k * k;
        c.fillStyle = g;
        c.fillRect(X + W / 4 + (i - W / 4) * 1, Y, 1, H);
      }
      c.globalAlpha = 1;
    }
    // A worn combi stop with a yellow box, hatching and a label.
    {
      const [X, Y, W, H] = FREG.stop;
      c.save();
      c.beginPath();
      c.rect(X, Y, W, H);
      c.clip();
      c.strokeStyle = '#f2c21a';
      c.lineWidth = 6;
      c.strokeRect(X + 5, Y + 5, W - 10, H - 10);
      c.lineWidth = 4;
      for (let x = X - H; x < X + W; x += 22) {
        c.beginPath();
        c.moveTo(x, Y + H - 5);
        c.lineTo(x + H * 0.5, Y + H * 0.55);
        c.stroke();
      }
      c.fillStyle = '#f2c21a';
      c.font = 'bold 34px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(t('busStop'), X + W / 2, Y + H * 0.33, W - 24);
      c.globalCompositeOperation = 'destination-out';
      const rng = mulberry(17);
      for (let i = 0; i < 420; i++) {
        c.fillStyle = `rgba(0,0,0,${0.3 + rng() * 0.6})`;
        c.fillRect(X + rng() * W, Y + rng() * H, 2 + rng() * 9, 1 + rng() * 4);
      }
      c.restore();
    }
    // soft light
    {
      const [X, Y, W] = FREG.glow;
      const g = c.createRadialGradient(X + W / 2, Y + W / 2, 0, X + W / 2, Y + W / 2, W / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.2, 'rgba(255,255,255,0.55)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.16)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(X, Y, W, W);
    }
  });
  texture.anisotropy = 8;
  return texture;
}

export function fieldMats() {
  if (_fieldMat.locale === language.locale) return _fieldMat;
  const map = fieldTex();
  _fieldMat.locale = language.locale;
  _fieldMat.deck = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.42, metalness: 0.05 });
  _fieldMat.decal = new THREE.MeshStandardMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.3, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  _fieldMat.glow = new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
  _fieldMat.glass = new THREE.MeshStandardMaterial({ color: '#cfeef6', transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.4, depthWrite: false, side: THREE.DoubleSide });
  return _fieldMat;
}

// The field art's shared flat layers: the bridge adds to them, field() builds them.
const SHARED = new WeakMap();
export function shared(ctx) {
  let s = SHARED.get(ctx);
  if (!s) SHARED.set(ctx, (s = { glow: new FQ(), dec: new FQ() }));
  return s;
}
