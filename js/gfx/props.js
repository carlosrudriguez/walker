// Interactive props: photo spots, collectables and the express-lane warning.
//
// Contracts:
//   createSpot(city)  -> { object, update(t, taken) }   photo spot on the far pavement, origin at the cell centre on the ground
//   createItem(kind, city) -> { object, update(t) }     kind: 'souvenir' | 'heart'; city.souvenir is an emoji
//   createWarning()   -> { object, update(t, strength) } roadside warning for an express lane, strength 0..1
//
// Textures are cached per colour / emoji, so making a new item mid-game is cheap.

import { THREE, Bake, G, canvasTex } from './kit.js';
import { mergeGeometries, mergeVertices } from '../../vendor/BufferGeometryUtils.js';

const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const TAU = Math.PI * 2;

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => x * x * (3 - 2 * x);
const outBack = (x) => {
  const y = clamp01(x) - 1;
  return 1 + 2.7 * y * y * y + 1.7 * y * y;
};

const texCache = new Map();
function cached(key, make) {
  let t = texCache.get(key);
  if (!t) {
    t = make();
    texCache.set(key, t);
  }
  return t;
}

function rgba(hex, a) {
  const c = new THREE.Color(hex);
  return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;
}

// flat quad lying on the ground
function groundQuad(size) {
  const g = new THREE.PlaneGeometry(size, size);
  g.rotateX(-Math.PI / 2);
  return g;
}

function decalMat(map, additive) {
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false });
  if (additive) m.blending = THREE.AdditiveBlending;
  m.polygonOffset = true;
  m.polygonOffsetFactor = -2;
  m.polygonOffsetUnits = -2;
  return m;
}

// soft round glow with an optional crisp ring
function glowTex(color, ring) {
  return cached(`glow:${color}:${ring ? 1 : 0}`, () =>
    canvasTex(128, 128, (c, w) => {
      const r = w / 2;
      c.clearRect(0, 0, w, w);
      const g = c.createRadialGradient(r, r, 0, r, r, r);
      g.addColorStop(0, rgba(color, 0.85));
      g.addColorStop(0.35, rgba(color, 0.5));
      g.addColorStop(0.7, rgba(color, 0.16));
      g.addColorStop(1, rgba(color, 0));
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
      if (ring) {
        // a soft bright ring: wide tinted stroke under a thin pale one
        c.strokeStyle = rgba(color, 0.55);
        c.lineWidth = w * 0.075;
        c.beginPath();
        c.arc(r, r, r * 0.6, 0, TAU);
        c.stroke();
        c.strokeStyle = rgba('#fff6dc', 0.6);
        c.lineWidth = w * 0.022;
        c.beginPath();
        c.arc(r, r, r * 0.6, 0, TAU);
        c.stroke();
      }
    }),
  );
}

function sparkleTex() {
  return cached('sparkle', () =>
    canvasTex(64, 64, (c, w) => {
      const r = w / 2;
      c.clearRect(0, 0, w, w);
      const g = c.createRadialGradient(r, r, 0, r, r, r * 0.5);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
      c.fillStyle = 'rgba(255,255,255,0.95)';
      for (let i = 0; i < 2; i++) {
        c.save();
        c.translate(r, r);
        c.rotate((i * Math.PI) / 2);
        c.beginPath();
        c.moveTo(-r, 0);
        c.quadraticCurveTo(0, -r * 0.1, r, 0);
        c.quadraticCurveTo(0, r * 0.1, -r, 0);
        c.fill();
        c.restore();
      }
    }),
  );
}

function sparkle(size) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: sparkleTex(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false }),
  );
  s.scale.setScalar(size);
  return s;
}

// ---------------------------------------------------------------- photo spot

function padTex(accent) {
  return cached(`pad:${accent}`, () =>
    canvasTex(256, 256, (c, w) => {
      const r = w / 2;
      c.clearRect(0, 0, w, w);
      // soft halo
      let g = c.createRadialGradient(r, r, r * 0.55, r, r, r);
      g.addColorStop(0, 'rgba(255,214,74,0.55)');
      g.addColorStop(1, 'rgba(255,214,74,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
      // golden disc
      g = c.createRadialGradient(r, r, 0, r, r, r * 0.74);
      g.addColorStop(0, '#fff6c9');
      g.addColorStop(0.7, '#ffd84a');
      g.addColorStop(1, '#f6b21e');
      c.fillStyle = g;
      c.beginPath();
      c.arc(r, r, r * 0.74, 0, TAU);
      c.fill();
      // accent ring and a white inner line
      c.strokeStyle = accent;
      c.lineWidth = w * 0.045;
      c.beginPath();
      c.arc(r, r, r * 0.7, 0, TAU);
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.lineWidth = w * 0.018;
      c.beginPath();
      c.arc(r, r, r * 0.58, 0, TAU);
      c.stroke();
      // footprints: "stand here"
      c.fillStyle = accent;
      for (const sx of [-1, 1]) {
        c.save();
        c.translate(r + sx * w * 0.075, r + w * 0.01);
        c.rotate(sx * 0.16);
        c.beginPath();
        c.ellipse(0, -w * 0.035, w * 0.042, w * 0.075, 0, 0, TAU);
        c.fill();
        c.beginPath();
        c.ellipse(0, w * 0.075, w * 0.034, w * 0.034, 0, 0, TAU);
        c.fill();
        c.restore();
      }
    }),
  );
}

function pulseTex() {
  return cached('pulse', () =>
    canvasTex(128, 128, (c, w) => {
      const r = w / 2;
      c.clearRect(0, 0, w, w);
      const g = c.createRadialGradient(r, r, r * 0.62, r, r, r * 0.98);
      g.addColorStop(0, 'rgba(255,236,150,0)');
      g.addColorStop(0.6, 'rgba(255,236,150,0.95)');
      g.addColorStop(0.8, 'rgba(255,255,255,0.95)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
    }),
  );
}

function doneTex(accent) {
  return cached(`done:${accent}`, () =>
    canvasTex(128, 128, (c, w) => {
      const r = w / 2;
      c.clearRect(0, 0, w, w);
      c.fillStyle = 'rgba(255,255,255,0.5)';
      c.beginPath();
      c.arc(r, r, r * 0.7, 0, TAU);
      c.fill();
      c.strokeStyle = '#35c466';
      c.lineWidth = w * 0.06;
      c.beginPath();
      c.arc(r, r, r * 0.7, 0, TAU);
      c.stroke();
      c.strokeStyle = rgba(accent, 0.5);
      c.lineWidth = w * 0.02;
      c.setLineDash([w * 0.05, w * 0.05]);
      c.beginPath();
      c.arc(r, r, r * 0.52, 0, TAU);
      c.stroke();
    }),
  );
}

// the little holiday snap on the easel
function snapTex(accent) {
  return cached(`snap:${accent}`, () =>
    canvasTex(128, 128, (c, w, h) => {
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#58b4f5');
      sky.addColorStop(0.7, '#d9f1ff');
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff6b8';
      c.beginPath();
      c.arc(w * 0.78, h * 0.24, w * 0.11, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.beginPath();
      c.ellipse(w * 0.3, h * 0.2, w * 0.16, h * 0.06, 0, 0, TAU);
      c.ellipse(w * 0.4, h * 0.16, w * 0.1, h * 0.06, 0, 0, TAU);
      c.fill();
      // skyline in the city's colour
      c.fillStyle = accent;
      c.fillRect(w * 0.1, h * 0.5, w * 0.16, h * 0.3);
      c.fillRect(w * 0.3, h * 0.4, w * 0.12, h * 0.4);
      c.fillRect(w * 0.62, h * 0.52, w * 0.24, h * 0.3);
      c.beginPath();
      c.moveTo(w * 0.42, h * 0.8);
      c.lineTo(w * 0.52, h * 0.22);
      c.lineTo(w * 0.62, h * 0.8);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 3; i++) {
        c.fillRect(w * (0.13 + i * 0.045), h * 0.56, w * 0.022, h * 0.05);
        c.fillRect(w * (0.66 + i * 0.06), h * 0.58, w * 0.03, h * 0.05);
      }
      c.fillStyle = '#6cbf5a';
      c.beginPath();
      c.ellipse(w * 0.5, h * 1.02, w * 0.75, h * 0.3, 0, 0, TAU);
      c.fill();
    }),
  );
}

// four corner brackets of a viewfinder, in the XY plane
function addBrackets(b, w, h, len, th, color) {
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      b.add(G.box(len, th, th), color, { at: [sx * (w / 2 - len / 2), sy * h / 2, 0], mat: 'glow' });
      b.add(G.box(th, len, th), color, { at: [sx * w / 2, sy * (h / 2 - len / 2), 0], mat: 'glow' });
    }
  }
}

function buildCameraIcon(accent) {
  const b = new Bake();
  b.add(G.rbox(0.32, 0.2, 0.13, 0.045), '#ffffff', { mat: 'paint', to: '#f3f6fb' });
  b.add(G.rbox(0.325, 0.062, 0.135, 0.028), accent, { at: [0, 0.075, 0], mat: 'paint' });
  b.add(G.rbox(0.11, 0.05, 0.1, 0.02), '#ffffff', { at: [-0.06, 0.12, 0], mat: 'paint' });
  b.add(G.cyl(0.024, 0.024, 0.03, 10), '#ffcf33', { at: [0.1, 0.115, 0], mat: 'paint' });
  b.add(G.cyl(0.082, 0.09, 0.07, 20), '#2a2f38', { at: [0.02, -0.018, 0.085], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
  b.add(G.cyl(0.064, 0.064, 0.012, 20), '#bfeaff', { at: [0.02, -0.018, 0.118], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  b.add(G.cyl(0.04, 0.04, 0.012, 16), '#2b6fd9', { at: [0.02, -0.018, 0.121], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  b.add(G.sphere(0.016, 8, 6), '#ffffff', { at: [0.04, 0.004, 0.128], mat: 'glow' });
  b.add(G.rbox(0.05, 0.03, 0.02, 0.008), '#ffe680', { at: [-0.1, 0.03, 0.068], mat: 'glow' });
  return b.build({ receiveShadow: false });
}

function buildEasel() {
  const b = new Bake();
  const wood = '#b9793f';
  const woodDark = '#8c5527';
  // an A-frame with a back leg and a ledge
  for (const sx of [-1, 1]) {
    b.add(G.rbox(0.035, 0.74, 0.035, 0.012), wood, { at: [sx * 0.15, 0.36, 0.05], rot: [-0.2, 0, sx * -0.2], to: '#d59a58' });
  }
  b.add(G.rbox(0.035, 0.7, 0.035, 0.012), woodDark, { at: [0, 0.34, -0.14], rot: [0.36, 0, 0] });
  b.add(G.rbox(0.44, 0.035, 0.07, 0.012), wood, { at: [0, 0.2, 0.1], rot: [-0.2, 0, 0] });
  b.add(G.rbox(0.12, 0.035, 0.04, 0.012), woodDark, { at: [0, 0.69, -0.012], rot: [-0.2, 0, 0] });
  return b.build();
}

function buildPhotoCard() {
  const b = new Bake();
  b.add(G.rbox(0.4, 0.46, 0.022, 0.01), '#fffdf6', { to: '#ffffff' });
  // green tick badge on the corner
  b.add(G.cyl(0.118, 0.118, 0.02, 24), '#ffffff', { at: [0.17, 0.2, 0.02], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  b.add(G.cyl(0.1, 0.1, 0.024, 24), '#22b455', { at: [0.17, 0.2, 0.024], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  b.add(G.rbox(0.03, 0.075, 0.012, 0.005), '#ffffff', { at: [0.137, 0.182, 0.04], rot: [0, 0, 0.78], mat: 'glow' });
  b.add(G.rbox(0.03, 0.13, 0.012, 0.005), '#ffffff', { at: [0.19, 0.204, 0.04], rot: [0, 0, -0.62], mat: 'glow' });
  return b.build();
}

export function createSpot(city) {
  const accent = (city && city.stamp) || '#e4572e';
  const object = new THREE.Group();

  // --- waiting: glowing pad, expanding pulse, floating camera in a viewfinder
  const open = new THREE.Group();
  const padMat = decalMat(padTex(accent));
  const pad = new THREE.Mesh(groundQuad(0.98), padMat);
  pad.position.y = 0.012;
  pad.renderOrder = 1;
  const pulseMat = decalMat(pulseTex());
  const pulse = new THREE.Mesh(groundQuad(1), pulseMat);
  pulse.position.y = 0.016;
  pulse.renderOrder = 1;
  const icon = new THREE.Group();
  icon.rotation.x = -0.42;
  const camIcon = buildCameraIcon(accent);
  const fb = new Bake();
  addBrackets(fb, 0.56, 0.42, 0.13, 0.03, '#fff2a8');
  const frame = fb.build();
  icon.add(camIcon, frame);
  const glint = sparkle(0.26);
  glint.position.set(0.2, 0.14, 0.12);
  icon.add(glint);
  open.add(pad, pulse, icon);
  object.add(open);

  // --- taken: an easel with the snapshot and a green tick
  const done = new THREE.Group();
  const doneMat = decalMat(doneTex(accent));
  const donePad = new THREE.Mesh(groundQuad(0.9), doneMat);
  donePad.position.y = 0.012;
  const stand = new THREE.Group();
  stand.add(buildEasel());
  const card = new THREE.Group();
  card.position.set(0, 0.47, 0.085);
  card.rotation.x = -0.2;
  card.add(buildPhotoCard());
  const snap = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.32),
    new THREE.MeshStandardMaterial({ map: snapTex(accent), roughness: 0.5, emissive: 0xffffff, emissiveMap: snapTex(accent), emissiveIntensity: 0.3 }),
  );
  snap.position.set(0, 0.04, 0.0125);
  card.add(snap);
  stand.add(card);
  done.add(donePad, stand);
  done.visible = false;
  object.add(done);

  let was = null;
  let since = -9;

  return {
    object,
    update(t, taken) {
      taken = !!taken;
      if (was === false && taken) since = t;
      was = taken;
      open.visible = !taken;
      done.visible = taken;
      if (!taken) {
        const p = (t * 0.8) % 1;
        pulse.scale.setScalar(0.55 + 0.62 * p);
        pulseMat.opacity = (1 - p) * (1 - p) * 0.95;
        const beat = 0.5 + 0.5 * Math.sin(t * 5);
        pad.scale.setScalar(0.94 + 0.06 * beat);
        padMat.opacity = 0.86 + 0.14 * beat;
        icon.position.y = 0.5 + Math.sin(t * 2.4) * 0.045;
        camIcon.rotation.y = Math.sin(t * 1.3) * 0.45;
        camIcon.rotation.z = Math.sin(t * 2.4 + 1) * 0.06;
        // the brackets "focus": close in, hold, release
        const f = 0.5 + 0.5 * Math.sin(t * 3.2);
        frame.scale.setScalar(0.96 + 0.14 * f);
        const tw = (t * 0.9) % 1;
        glint.material.opacity = tw < 0.3 ? Math.sin((tw / 0.3) * Math.PI) : 0;
        glint.material.rotation = t * 1.5;
      } else {
        const k = clamp01((t - since) / 0.45);
        const s = since < 0 ? 1 : outBack(k);
        stand.scale.set(s, s, s);
        stand.rotation.z = Math.sin(t * 1.7) * 0.012;
        doneMat.opacity = 0.9;
      }
    },
  };
}

// ---------------------------------------------------------------- collectables

let emojiOk = null;
function emojiWorks(ch) {
  if (emojiOk !== null) return emojiOk;
  try {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 32;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.font = `24px ${EMOJI_FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#000';
    c.fillText(ch, 16, 17);
    const d = c.getImageData(0, 0, 32, 32).data;
    let coloured = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 80 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 36) coloured++;
    }
    emojiOk = coloured > 10;
  } catch (err) {
    emojiOk = false;
  }
  return emojiOk;
}

function coinFaceTex(emoji) {
  return cached(`coin:${emoji}`, () =>
    canvasTex(128, 128, (c, w) => {
      const r = w / 2;
      c.clearRect(0, 0, w, w);
      const g = c.createRadialGradient(r * 0.8, r * 0.7, 0, r, r, r);
      g.addColorStop(0, '#fff8d2');
      g.addColorStop(0.6, '#ffe07a');
      g.addColorStop(1, '#f5b62a');
      c.fillStyle = g;
      c.beginPath();
      c.arc(r, r, r, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(190,120,10,0.55)';
      c.lineWidth = w * 0.03;
      c.beginPath();
      c.arc(r, r, r * 0.9, 0, TAU);
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.7)';
      c.lineWidth = w * 0.014;
      c.beginPath();
      c.arc(r, r, r * 0.84, 0, TAU);
      c.stroke();
      if (emoji && emojiWorks(emoji)) {
        c.font = `${Math.round(w * 0.6)}px ${EMOJI_FONT}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.shadowColor = 'rgba(120,70,0,0.45)';
        c.shadowBlur = w * 0.04;
        c.shadowOffsetY = w * 0.015;
        c.fillStyle = '#000';
        c.fillText(emoji, r, r + w * 0.045);
      } else {
        // no emoji font: an embossed star keeps the coin handsome
        c.save();
        c.translate(r, r + w * 0.02);
        c.fillStyle = '#e39a12';
        c.strokeStyle = 'rgba(255,255,255,0.85)';
        c.lineWidth = w * 0.02;
        c.lineJoin = 'round';
        c.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const rr = (i % 2 ? 0.25 : 0.56) * r;
          c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
        }
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }
    }),
  );
}

let coinBodyGeo = null;
let coinFaceGeo = null;
function coinGeometry() {
  if (!coinBodyGeo) {
    const b = new Bake();
    b.add(G.cyl(0.196, 0.196, 0.04, 28), '#f3a91c', { rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    b.add(G.torus(0.198, 0.026, 8, 32), '#ffc93a', { mat: 'paint', to: '#ffe58a' });
    // milled edge
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      b.add(G.sphere(0.012, 6, 4), '#fff1b0', { at: [Math.cos(a) * 0.198, Math.sin(a) * 0.198, 0], scale: [1, 1, 2.6], mat: 'paint' });
    }
    coinBodyGeo = b.build().children[0].geometry;
    const front = new THREE.CircleGeometry(0.176, 28);
    front.translate(0, 0, 0.0215);
    const back = new THREE.CircleGeometry(0.176, 28);
    back.rotateY(Math.PI);
    back.translate(0, 0, -0.0215);
    coinFaceGeo = mergeGeometries([front, back], false);
  }
}

let coinBodyMat = null;
function coinMaterial() {
  if (!coinBodyMat) {
    coinBodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.55, emissive: 0xb86a00, emissiveIntensity: 0.55 });
  }
  return coinBodyMat;
}

function createSouvenir(city) {
  coinGeometry();
  const object = new THREE.Group();
  const glowMat = decalMat(glowTex('#ffcf40', true), true);
  const glow = new THREE.Mesh(groundQuad(1.05), glowMat);
  glow.position.y = 0.014;
  glow.renderOrder = 1;
  object.add(glow);

  const tilt = new THREE.Group();
  tilt.rotation.x = -0.3;
  const coin = new THREE.Group();
  const body = new THREE.Mesh(coinBodyGeo, coinMaterial());
  body.castShadow = true;
  const tex = coinFaceTex(city && city.souvenir);
  const faces = new THREE.Mesh(
    coinFaceGeo,
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.15, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.5 }),
  );
  coin.add(body, faces);
  tilt.add(coin);
  object.add(tilt);

  const star = sparkle(0.24);
  object.add(star);

  return {
    object,
    update(t) {
      tilt.position.y = 0.4 + Math.sin(t * 3) * 0.05;
      coin.rotation.y = t * 2.6;
      const p = 0.5 + 0.5 * Math.sin(t * 4);
      glow.scale.setScalar(0.85 + 0.15 * p);
      glowMat.opacity = 0.6 + 0.35 * p;
      // a twinkle that hops round the rim
      const n = Math.floor(t * 1.6);
      const tw = t * 1.6 - n;
      const a = n * 2.4;
      star.position.set(Math.cos(a) * 0.19, tilt.position.y + Math.sin(a) * 0.17 + 0.03, 0.1);
      star.material.opacity = tw < 0.45 ? Math.sin((tw / 0.45) * Math.PI) : 0;
      star.material.rotation = t * 2;
    },
  };
}

let heartGeo = null;
function heartGeometry() {
  if (heartGeo) return heartGeo;
  const s = new THREE.Shape();
  s.moveTo(0, -0.44);
  s.bezierCurveTo(-0.1, -0.32, -0.5, -0.04, -0.5, 0.22);
  s.bezierCurveTo(-0.5, 0.4, -0.37, 0.5, -0.25, 0.5);
  s.bezierCurveTo(-0.12, 0.5, -0.03, 0.42, 0, 0.3);
  s.bezierCurveTo(0.03, 0.42, 0.12, 0.5, 0.25, 0.5);
  s.bezierCurveTo(0.37, 0.5, 0.5, 0.4, 0.5, 0.22);
  s.bezierCurveTo(0.5, -0.04, 0.1, -0.32, 0, -0.44);
  let g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.17, bevelSize: 0.13, bevelSegments: 6, curveSegments: 14 });
  g.translate(0, 0, -0.05);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-4);
  g.computeVertexNormals();
  g.scale(0.34, 0.34, 0.34);
  heartGeo = g;
  return g;
}

function createHeart() {
  const object = new THREE.Group();
  const glowMat = decalMat(glowTex('#ff5a7a', true), true);
  const glow = new THREE.Mesh(groundQuad(1.05), glowMat);
  glow.position.y = 0.014;
  glow.renderOrder = 1;
  object.add(glow);

  const tilt = new THREE.Group();
  tilt.rotation.x = -0.28;
  const heart = new THREE.Mesh(
    heartGeometry(),
    new THREE.MeshStandardMaterial({ color: 0xff1f44, roughness: 0.16, metalness: 0.05, emissive: 0xd40028, emissiveIntensity: 0.55 }),
  );
  heart.castShadow = true;
  // cartoon gloss highlights
  const b = new Bake();
  b.add(G.sphere(0.05, 10, 8), '#ffffff', { at: [-0.085, 0.085, 0.078], scale: [1.25, 0.72, 0.3], rot: [0, 0, 0.6], mat: 'glow' });
  b.add(G.sphere(0.018, 8, 6), '#ffffff', { at: [-0.125, 0.03, 0.07], scale: [1, 1, 0.3], mat: 'glow' });
  const gloss = b.build();
  heart.add(gloss);
  tilt.add(heart);
  object.add(tilt);

  const star = sparkle(0.2);
  object.add(star);

  return {
    object,
    update(t) {
      // lub-dub
      const ph = (t * 1.25) % 1;
      const beat = Math.exp(-ph * 9) * Math.sin(ph * 26) * 0.9 + Math.exp(-Math.abs(ph - 0.3) * 14) * 0.5;
      const s = 1 + 0.16 * beat;
      heart.scale.set(s, s, s);
      heart.rotation.y = Math.sin(t * 1.7) * 0.6;
      tilt.position.y = 0.42 + Math.sin(t * 2.6) * 0.04;
      glow.scale.setScalar(0.85 + 0.2 * beat);
      glowMat.opacity = 0.65 + 0.35 * clamp01(beat);
      const n = Math.floor(t * 1.3);
      const tw = t * 1.3 - n;
      const a = n * 2.1 + 0.6;
      star.position.set(Math.cos(a) * 0.17, tilt.position.y + Math.sin(a) * 0.15 + 0.03, 0.12);
      star.material.opacity = tw < 0.4 ? Math.sin((tw / 0.4) * Math.PI) : 0;
    },
  };
}

export function createItem(kind, city) {
  return kind === 'heart' ? createHeart() : createSouvenir(city);
}

// ---------------------------------------------------------------- express-lane warning

function triangle(side, round, depth) {
  const h = (side * Math.sqrt(3)) / 2;
  const pts = [[-side / 2, -h / 3], [side / 2, -h / 3], [0, (h * 2) / 3]];
  const s = new THREE.Shape();
  // rounded corners
  for (let i = 0; i < 3; i++) {
    const p = pts[i];
    const a = pts[(i + 2) % 3];
    const n = pts[(i + 1) % 3];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]);
    const ln = Math.hypot(n[0] - p[0], n[1] - p[1]);
    const from = [p[0] + ((a[0] - p[0]) / la) * round, p[1] + ((a[1] - p[1]) / la) * round];
    const to = [p[0] + ((n[0] - p[0]) / ln) * round, p[1] + ((n[1] - p[1]) / ln) * round];
    if (i === 0) s.moveTo(from[0], from[1]);
    else s.lineTo(from[0], from[1]);
    s.quadraticCurveTo(p[0], p[1], to[0], to[1]);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function createWarning() {
  const object = new THREE.Group();
  // The stage puts the origin on the centre line of the express lane, just
  // outside the crossing; the sign itself stands on the lane's far edge so
  // traffic never drives through it.
  const sign = new THREE.Group();
  sign.position.set(0, 0, -0.47);
  object.add(sign);

  const b = new Bake();
  b.add(G.cyl(0.085, 0.105, 0.045, 14, { base: true }), '#2b3038');
  b.add(G.cyl(0.05, 0.06, 0.03, 12, { base: true }), '#3a414b', { at: [0, 0.045, 0] });
  const stripes = 6;
  const ph = 0.46;
  for (let i = 0; i < stripes; i++) {
    b.add(G.cyl(0.03, 0.03, ph / stripes, 10, { base: true }), i % 2 ? '#20242b' : '#ffcf1f', { at: [0, 0.07 + (i * ph) / stripes, 0] });
  }
  // sign: black back plate, yellow face, black "!"
  const cy = 0.66;
  b.add(triangle(0.5, 0.06, 0.03), '#1b1e24', { at: [0, cy, 0.012], rot: [-0.16, 0, 0] });
  b.add(triangle(0.39, 0.04, 0.012), '#ffd21f', { at: [0, cy - 0.004, 0.03], rot: [-0.16, 0, 0], mat: 'glow' });
  b.add(G.rbox(0.05, 0.13, 0.012, 0.006), '#1b1e24', { at: [0, cy + 0.035, 0.036], rot: [-0.16, 0, 0], mat: 'glow' });
  b.add(G.cyl(0.028, 0.028, 0.012, 12), '#1b1e24', { at: [0, cy - 0.075, 0.054], rot: [Math.PI / 2 - 0.16, 0, 0], mat: 'glow' });
  // beacon housing above the sign
  b.add(G.cyl(0.02, 0.02, 0.1, 8, { base: true }), '#20242b', { at: [0, 0.86, -0.03] });
  b.add(G.cyl(0.062, 0.07, 0.035, 14, { base: true }), '#2b3038', { at: [0, 0.95, -0.03] });
  sign.add(b.build());

  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffb000, toneMapped: false, fog: false });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 8, 0, TAU, 0, Math.PI * 0.62), lampMat);
  lamp.position.set(0, 0.985, -0.03);
  sign.add(lamp);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex('#ffb21a', false), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false }),
  );
  halo.position.set(0, 1.0, -0.03);
  sign.add(halo);
  const poolMat = decalMat(glowTex('#ff9a1a', false), true);
  const pool = new THREE.Mesh(groundQuad(1.5), poolMat);
  pool.position.set(0, 0.014, 0.1);
  sign.add(pool);

  const dim = new THREE.Color(0x6b3a00);
  const lit = new THREE.Color(0xffc21a);
  const hot = new THREE.Color(0xfff3c4);
  let phase = 0;
  let last = null;
  object.visible = false;

  return {
    object,
    update(t, strength) {
      const k = clamp01(strength || 0);
      object.visible = k > 0;
      const rate = (2.2 + 5.8 * k) * TAU;
      if (last === null) phase = t * rate;
      if (last === null || t < last || t - last > 0.5) last = t;
      phase += (t - last) * rate;
      last = t;
      if (!object.visible) return;
      // rises out of the road as the danger builds
      const up = outBack(k * 5);
      sign.scale.set(0.6 + 0.4 * up, Math.max(0.01, up), 0.6 + 0.4 * up);
      const on = ease(clamp01(Math.sin(phase) * 2.2 + 0.5));
      const power = on * (0.45 + 0.55 * k);
      lampMat.color.copy(dim).lerp(lit, clamp01(power * 1.6)).lerp(hot, clamp01(power - 0.55));
      halo.scale.setScalar(0.25 + 0.85 * power);
      halo.material.opacity = power;
      pool.scale.setScalar(0.6 + 0.4 * power);
      poolMat.opacity = 0.55 * power;
    },
  };
}
