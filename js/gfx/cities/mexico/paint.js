/**
 * Flat paint for México City's field, drawn on one texture: the green cycle
 * lanes with their bicycles and arrows, the Ecobici docks, worn crossings, the
 * garden walk and the Metrobús marking, which follows the player's language.
 * Paint collects the quads and returns one mesh. Uses kit.js and i18n.js.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { language, t } from '../../../i18n.js';

const TAU = Math.PI * 2;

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
    const [x0, y0, x1] = REG.dock;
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
export class Paint {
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
