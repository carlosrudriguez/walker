// Interactive props: photo spots, collectables and the express-lane warning.
//
// Contracts:
//   createSpot(city)  -> { object, update(t, taken) }   photo spot, origin at the cell centre on the ground
//   createItem(kind, city) -> { object, update(t, dt, push) }  kind: 'souvenir' | 'heart';
//                              push: a touching vehicle's direction { x, z } or null
//   createWarning()   -> { object, update(t, strength) } roadside warning for an express lane, strength 0..1
//
// Each prop is at most four draw calls: a decal on the ground, one or two
// models and a sparkle. Textures, geometry and materials are cached per colour, so making a new item mid-game is cheap.

import { THREE, Bake, G, canvasTex } from './kit.js';
import { mergeGeometries, mergeVertices } from '../../vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../../vendor/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;
const AX = [Math.PI / 2, 0, 0]; // lays a cylinder along z, its top to the front
// rounded box with a chosen number of corner segments (the kit's has three)
const rb = (w, h, d, r, s = 1) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2, h / 2, d / 2));

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => x * x * (3 - 2 * x);
const outBack = (x) => {
  const y = clamp01(x) - 1;
  return 1 + 2.7 * y * y * y + 1.7 * y * y;
};

const cache = new Map();
function cached(key, make) {
  let t = cache.get(key);
  if (!t) {
    t = make();
    cache.set(key, t);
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

// the glow under every coin and heart: one quad shared by all of them
const itemQuad = () => cached('quad:1.05', () => groundQuad(1.05));

function decalMat(map, additive) {
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false });
  if (additive) m.blending = THREE.AdditiveBlending;
  m.polygonOffset = true;
  m.polygonOffsetFactor = -3;
  m.polygonOffsetUnits = -4;
  return m;
}

// the merged geometry of a Bake that only used the default material
const geoOf = (bake) => bake.build().children[0].geometry;

// A shine that sweeps across coins and hearts: one clock for all of them.
const shineU = { value: 9 };
function setShine(t) {
  const c = (t % 2.4) / 0.62;
  shineU.value = c < 1 ? -0.95 + 1.9 * c : 9;
}

// A vehicle that reaches a coin or heart knocks it flat on the road in its
// direction of travel. It stays down while anything covers it, then springs
// back upright with a wobble. `push` is the touching vehicle's unit direction
// { x, z } in scene space, or null. It runs on dt, so it holds still whenever
// the game is frozen. Returns apply(dt, push), called after the item has
// posed itself for the frame.
const KNOCK = { fall: 0.2, wait: 0.12, rise: 0.9, slide: 0.14, floor: 0.05 };
function knockDown(float, spinner, star) {
  const restX = float.rotation.x;
  float.rotation.order = 'YXZ'; // turn to face the push first, then tip over
  let state = 'up';
  let k = 0; // seconds in the current state
  let clear = 0; // seconds since nothing covered it
  let a = 0; // 0 upright .. 1 flat; below 0 while it wobbles past upright
  let from = 0;
  let yaw = 0; // the push it is falling or lying along
  let shownYaw = 0; // the turn actually shown this frame
  let shownHop = 0;
  let fromYaw = 0;
  let fromHop = 0;
  return (dt, push) => {
    k += dt;
    if (push && (state === 'up' || state === 'rising')) {
      // a second knock mid-wobble starts from the pose it shows, so it never
      // snaps: the lean, the turn (by the shorter way round) and the hop
      state = 'falling';
      k = 0;
      from = a;
      fromYaw = shownYaw;
      fromHop = shownHop;
      yaw = Math.atan2(push.x, push.z);
      yaw = fromYaw + Math.atan2(Math.sin(yaw - fromYaw), Math.cos(yaw - fromYaw));
    }
    if (state === 'flat') {
      clear = push ? 0 : clear + dt;
      if (clear > KNOCK.wait) {
        state = 'rising';
        k = 0;
      }
    }
    let hop = 0;
    let turn = yaw;
    if (state === 'falling') {
      const f = Math.min(1, k / KNOCK.fall);
      a = from + (1 - from) * f * f; // gravity: slow start, fast finish
      turn = fromYaw + (yaw - fromYaw) * ease(f);
      hop = fromHop * (1 - f);
      if (f >= 1) {
        state = 'flat';
        clear = 0;
        yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); // same pose; unwinds the short way when it rises
      }
    } else if (state === 'flat') {
      a = 1;
    } else if (state === 'rising') {
      const f = Math.min(1, k / KNOCK.rise);
      a = Math.exp(-5 * f) * Math.cos(f * Math.PI * 3.5); // a damped spring
      const air = Math.min(1, f / 0.35); // it turns back to face the player during the hop
      hop = Math.sin(air * Math.PI) * 0.22;
      turn = yaw * (1 - ease(air));
      if (f >= 1) state = 'up';
    }
    shownYaw = turn;
    shownHop = hop;
    if (state === 'up') {
      a = 0;
      shownYaw = shownHop = 0;
      float.rotation.set(restX, 0, 0);
      float.position.x = float.position.z = 0;
      return;
    }
    const down = clamp01(a);
    float.rotation.set(restX + (Math.PI / 2 - restX) * a, turn, 0);
    spinner.rotation.y *= 1 - down;
    float.position.y += (KNOCK.floor - float.position.y) * down + hop;
    float.position.x = Math.sin(turn) * KNOCK.slide * down;
    float.position.z = Math.cos(turn) * KNOCK.slide * down;
    star.material.opacity *= 1 - down;
  };
}

// Lit toy material for the prop models: takes its colour from vertex colours
// (or a map), keeps `self` of it at dusk, and can carry the sweeping shine.
function toyMat(key, o = {}) {
  return cached(`mat:${key}`, () => {
    const m = new THREE.MeshStandardMaterial({
      vertexColors: !o.map, map: o.map || null, roughness: o.roughness ?? 0.45, metalness: o.metalness ?? 0.05,
    });
    const self = (o.self ?? 0.3).toFixed(3);
    const shine = (o.shine || 0).toFixed(3);
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uShine = shineU;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vSweep;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSweep = (position.x + position.y) * 1.8;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uShine;\nvarying float vSweep;')
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          {
            float pRim = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
            float pBand = 1.0 - smoothstep(0.0, 0.17, abs(vSweep - uShine));
            totalEmissiveRadiance += diffuseColor.rgb * (${self} + 0.25 * pRim) + vec3(1.0, 0.97, 0.84) * pBand * pBand * ${shine};
          }`,
        );
    };
    m.customProgramCacheKey = () => `prop-toy:${self}:${shine}`;
    return m;
  });
}

// soft round glow
function glowTex(color) {
  return cached(`glow:${color}`, () =>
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
    }),
  );
}

// The mark under a collectable: a contact shadow, a soft halo and a crisp
// ring with a dark edge. Drawn with ordinary blending, so it shows on pale
// travertine as well as on asphalt at dusk.
function haloTex(color, pale) {
  return cached(`halo:${color}`, () =>
    canvasTex(128, 128, (c, w) => {
      const r = w / 2;
      c.clearRect(0, 0, w, w);
      let g = c.createRadialGradient(r, r, r * 0.3, r, r, r);
      g.addColorStop(0, rgba(color, 0));
      g.addColorStop(0.42, rgba(color, 0.5));
      g.addColorStop(1, rgba(color, 0));
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
      g = c.createRadialGradient(r, r, 0, r, r, r * 0.5);
      g.addColorStop(0, 'rgba(10,14,26,0.55)');
      g.addColorStop(0.6, 'rgba(10,14,26,0.3)');
      g.addColorStop(1, 'rgba(10,14,26,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
      const ring = (lw, style) => {
        c.strokeStyle = style;
        c.lineWidth = w * lw;
        c.beginPath();
        c.arc(r, r, r * 0.62, 0, TAU);
        c.stroke();
      };
      ring(0.085, 'rgba(24,18,30,0.4)');
      ring(0.052, color);
      ring(0.02, pale);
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
      g.addColorStop(0, 'rgba(255,205,60,0.6)');
      g.addColorStop(1, 'rgba(255,205,60,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
      // golden disc with a dark edge
      c.fillStyle = 'rgba(70,40,0,0.4)';
      c.beginPath();
      c.arc(r, r, r * 0.775, 0, TAU);
      c.fill();
      g = c.createRadialGradient(r, r, 0, r, r, r * 0.74);
      g.addColorStop(0, '#fff6c9');
      g.addColorStop(0.7, '#ffd84a');
      g.addColorStop(1, '#f6b21e');
      c.fillStyle = g;
      c.beginPath();
      c.arc(r, r, r * 0.74, 0, TAU);
      c.fill();
      // accent ring, a white line inside it, then a dashed target
      c.strokeStyle = accent;
      c.lineWidth = w * 0.05;
      c.beginPath();
      c.arc(r, r, r * 0.69, 0, TAU);
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.lineWidth = w * 0.018;
      c.beginPath();
      c.arc(r, r, r * 0.6, 0, TAU);
      c.stroke();
      c.strokeStyle = rgba(accent, 0.55);
      c.lineWidth = w * 0.014;
      c.setLineDash([w * 0.03, w * 0.035]);
      c.beginPath();
      c.arc(r, r, r * 0.5, 0, TAU);
      c.stroke();
      c.setLineDash([]);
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

// the ring that spreads out from the pad, in the city's colour with a white core
function pulseTex(accent) {
  return cached(`pulse:${accent}`, () =>
    canvasTex(128, 128, (c, w) => {
      const r = w / 2;
      c.clearRect(0, 0, w, w);
      const g = c.createRadialGradient(r, r, r * 0.6, r, r, r * 0.98);
      g.addColorStop(0, 'rgba(255,225,110,0)');
      g.addColorStop(0.7, 'rgba(255,225,110,0.75)');
      g.addColorStop(1, 'rgba(255,225,110,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
      c.strokeStyle = rgba(accent, 0.9);
      c.lineWidth = w * 0.06;
      c.beginPath();
      c.arc(r, r, r * 0.86, 0, TAU);
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.lineWidth = w * 0.024;
      c.beginPath();
      c.arc(r, r, r * 0.86, 0, TAU);
      c.stroke();
    }),
  );
}

function doneTex(accent) {
  return cached(`done:${accent}`, () =>
    canvasTex(128, 128, (c, w) => {
      const r = w / 2;
      c.clearRect(0, 0, w, w);
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.beginPath();
      c.arc(r, r, r * 0.7, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(20,70,40,0.35)';
      c.lineWidth = w * 0.09;
      c.beginPath();
      c.arc(r, r, r * 0.7, 0, TAU);
      c.stroke();
      c.strokeStyle = '#2fc063';
      c.lineWidth = w * 0.06;
      c.beginPath();
      c.arc(r, r, r * 0.7, 0, TAU);
      c.stroke();
      c.strokeStyle = rgba(accent, 0.55);
      c.lineWidth = w * 0.022;
      c.setLineDash([w * 0.05, w * 0.05]);
      c.beginPath();
      c.arc(r, r, r * 0.52, 0, TAU);
      c.stroke();
    }),
  );
}

// The holiday snap on the easel, white border and all: the sights in the
// city's colour and a small tourist in a straw hat in front of them.
function snapTex(accent) {
  return cached(`snap:${accent}`, () =>
    canvasTex(128, 152, (c, w, h) => {
      c.fillStyle = '#fffdf6';
      c.fillRect(0, 0, w, h);
      const x0 = 9;
      const y0 = 9;
      const pw = w - 18;
      const ph = 106;
      c.save();
      c.beginPath();
      c.rect(x0, y0, pw, ph);
      c.clip();
      c.translate(x0, y0);
      const sky = c.createLinearGradient(0, 0, 0, ph);
      sky.addColorStop(0, '#4eaef2');
      sky.addColorStop(0.75, '#d9f1ff');
      c.fillStyle = sky;
      c.fillRect(0, 0, pw, ph);
      c.fillStyle = '#fff3a6';
      c.beginPath();
      c.arc(pw * 0.82, ph * 0.2, pw * 0.1, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.92)';
      c.beginPath();
      c.ellipse(pw * 0.26, ph * 0.2, pw * 0.16, ph * 0.06, 0, 0, TAU);
      c.ellipse(pw * 0.38, ph * 0.15, pw * 0.1, ph * 0.06, 0, 0, TAU);
      c.fill();
      // the sights: a tower, a dome and some roofs
      c.fillStyle = accent;
      c.fillRect(pw * 0.06, ph * 0.5, pw * 0.2, ph * 0.4);
      c.fillRect(pw * 0.64, ph * 0.46, pw * 0.3, ph * 0.4);
      c.beginPath();
      c.arc(pw * 0.79, ph * 0.46, pw * 0.11, Math.PI, 0);
      c.fill();
      c.beginPath();
      c.moveTo(pw * 0.3, ph * 0.9);
      c.lineTo(pw * 0.42, ph * 0.1);
      c.lineTo(pw * 0.54, ph * 0.9);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 3; i++) {
        c.fillRect(pw * (0.09 + i * 0.055), ph * 0.57, pw * 0.03, ph * 0.07);
        c.fillRect(pw * (0.68 + i * 0.08), ph * 0.56, pw * 0.04, ph * 0.07);
      }
      c.fillStyle = '#6cbf5a';
      c.beginPath();
      c.ellipse(pw * 0.5, ph * 1.08, pw * 0.8, ph * 0.3, 0, 0, TAU);
      c.fill();
      // the tourist, waving
      const tx = pw * 0.36;
      const ty = ph * 0.8;
      c.strokeStyle = '#cc1f22';
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(tx + 10, ty + 8);
      c.lineTo(tx + 21, ty - 6);
      c.stroke();
      c.fillStyle = '#cc1f22';
      c.beginPath();
      c.ellipse(tx, ty + 18, 13, 16, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#f3bd92';
      c.beginPath();
      c.arc(tx, ty - 4, 10, 0, TAU);
      c.arc(tx + 22, ty - 8, 3.4, 0, TAU);
      c.fill();
      c.fillStyle = '#2b1f1a';
      c.beginPath();
      c.arc(tx - 3.6, ty - 4, 1.5, 0, TAU);
      c.arc(tx + 3.6, ty - 4, 1.5, 0, TAU);
      c.fill();
      c.strokeStyle = '#2b1f1a';
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(tx, ty - 2, 4.4, 0.25, Math.PI - 0.25);
      c.stroke();
      c.fillStyle = '#dba63c';
      c.beginPath();
      c.ellipse(tx, ty - 11, 16, 4.4, 0, 0, TAU);
      c.fill();
      c.beginPath();
      c.ellipse(tx, ty - 15, 9, 5.5, 0, Math.PI, 0);
      c.fill();
      c.fillStyle = '#d5150f';
      c.fillRect(tx - 9, ty - 15, 18, 3);
      c.restore();
      c.strokeStyle = 'rgba(60,50,40,0.25)';
      c.lineWidth = 1;
      c.strokeRect(x0 + 0.5, y0 + 0.5, pw - 1, ph - 1);
      // a stripe of the city's colour where the caption goes
      c.fillStyle = rgba(accent, 0.85);
      c.fillRect(w * 0.26, h - 24, w * 0.48, 5);
      c.fillStyle = rgba(accent, 0.4);
      c.fillRect(w * 0.36, h - 14, w * 0.28, 3);
    }),
  );
}

// A chunky camera in the city's colour on a little tripod, its big lens
// tilted up at the player. One mesh.
function tripodGeometry(accent) {
  return cached(`tripod:${accent}`, () => {
    const hi = `#${new THREE.Color(accent).lerp(new THREE.Color('#ffffff'), 0.28).getHexString()}`;
    const b = new Bake();
    const hub = 0.33;
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (i * TAU) / 3;
      const cx = Math.cos(a);
      const cz = Math.sin(a);
      b.add(G.tube([[cx * 0.022, hub, cz * 0.022], [cx * 0.2, 0.014, cz * 0.2]], 0.0155, 1, 6), '#3d4654');
      b.add(G.sphere(0.026, 6, 4), accent, { at: [cx * 0.116, hub * 0.48, cz * 0.116] });
      b.add(G.sphere(0.028, 6, 4), '#1d2128', { at: [cx * 0.2, 0.016, cz * 0.2], scale: [1, 0.6, 1] });
    }
    b.add(G.cyl(0.03, 0.038, 0.055, 8, { base: true }), '#2b313b', { at: [0, hub - 0.025, 0] });
    b.add(G.cyl(0.015, 0.015, 0.08, 6, { base: true }), '#cfd6e0', { at: [0, hub + 0.03, 0] });
    b.add(G.cyl(0.055, 0.042, 0.024, 10, { base: true }), '#2b313b', { at: [0, hub + 0.1, 0] });
    const legs = geoOf(b);

    const h = new Bake();
    h.add(rb(0.3, 0.19, 0.13, 0.04, 2), accent, { to: hi });
    h.add(rb(0.305, 0.06, 0.135, 0.028, 2), '#ffffff', { at: [0, 0.072, 0] });
    h.add(rb(0.1, 0.05, 0.09, 0.02), '#ffffff', { at: [-0.07, 0.116, 0] });
    h.add(G.cyl(0.024, 0.024, 0.03, 10), '#ffcf33', { at: [0.1, 0.114, 0] });
    h.add(G.box(0.05, 0.1, 0.02), '#20242b', { at: [0.118, -0.03, 0.06] });
    // lens
    h.add(G.cyl(0.08, 0.09, 0.075, 18, { open: true }), '#2a2f38', { at: [0.012, -0.022, 0.092], rot: AX });
    h.add(G.cyl(0.086, 0.086, 0.016, 18, { open: true }), '#d5dae2', { at: [0.012, -0.022, 0.108], rot: AX });
    h.add(new THREE.CircleGeometry(0.08, 18), '#20242b', { at: [0.012, -0.022, 0.1295] });
    h.add(new THREE.CircleGeometry(0.064, 18), '#bfeaff', { at: [0.012, -0.022, 0.1305] });
    h.add(new THREE.CircleGeometry(0.042, 14), '#2b6fd9', { at: [0.012, -0.022, 0.1315] });
    h.add(new THREE.CircleGeometry(0.02, 10), '#0f2f6a', { at: [0.012, -0.022, 0.1325] });
    h.add(G.sphere(0.016, 6, 4), '#ffffff', { at: [0.036, 0.002, 0.134] });
    // flash window
    h.add(G.box(0.058, 0.034, 0.012), '#fff3b0', { at: [-0.098, 0.03, 0.066] });
    const head = geoOf(h);
    head.scale(1.2, 1.2, 1.2);
    head.rotateX(-0.5);
    head.translate(0, hub + 0.124 + 0.118, 0.015);
    return mergeGeometries([legs, head], false);
  });
}

// The easel with the snapshot's backing card and the green tick. One mesh.
function easelGeometry() {
  return cached('easel', () => {
    const b = new Bake();
    const wood = '#b9793f';
    const woodDark = '#8c5527';
    // an A-frame with a back leg and a ledge
    for (const sx of [-1, 1]) {
      b.add(rb(0.032, 0.64, 0.032, 0.011), wood, { at: [sx * 0.125, 0.31, 0.045], rot: [-0.2, 0, sx * -0.19], to: '#d59a58' });
    }
    b.add(rb(0.032, 0.6, 0.032, 0.011), woodDark, { at: [0, 0.29, -0.12], rot: [0.36, 0, 0] });
    b.add(rb(0.38, 0.032, 0.066, 0.011), wood, { at: [0, 0.17, 0.092], rot: [-0.2, 0, 0] });
    b.add(rb(0.1, 0.032, 0.036, 0.011), woodDark, { at: [0, 0.6, -0.014], rot: [-0.2, 0, 0] });
    // the card behind the picture
    const tilt = [-0.2, 0, 0];
    b.add(rb(0.318, 0.376, 0.02, 0.008), '#f2ead8', { at: [0, 0.385, 0.062], rot: tilt });
    return geoOf(b);
  });
}

// green tick badge, modelled flat on z = 0 and facing +z
function tickGeometry() {
  return cached('tick', () => {
    const b = new Bake();
    b.add(G.cyl(0.104, 0.104, 0.02, 20), '#ffffff', { rot: AX });
    b.add(G.cyl(0.088, 0.088, 0.026, 20), '#1fb556', { rot: AX });
    b.add(rb(0.028, 0.066, 0.012, 0.005), '#ffffff', { at: [-0.03, -0.016, 0.014], rot: [0, 0, 0.78] });
    b.add(rb(0.028, 0.116, 0.012, 0.005), '#ffffff', { at: [0.018, 0.004, 0.014], rot: [0, 0, -0.62] });
    return geoOf(b);
  });
}

export function createSpot(city) {
  const accent = (city && city.stamp) || '#e4572e';
  const object = new THREE.Group();
  const model = toyMat('model');

  // --- waiting: glowing pad, spreading ring, a camera on a tripod, its flash
  const open = new THREE.Group();
  const padMat = decalMat(padTex(accent));
  const pad = new THREE.Mesh(groundQuad(0.98), padMat);
  pad.position.y = 0.014;
  pad.renderOrder = 1;
  const pulseMat = decalMat(pulseTex(accent));
  const pulse = new THREE.Mesh(groundQuad(1), pulseMat);
  pulse.position.y = 0.018;
  pulse.renderOrder = 1;
  const tripod = new THREE.Mesh(tripodGeometry(accent), model);
  tripod.castShadow = true;
  const glint = sparkle(0.4);
  glint.position.set(-0.12, 0.64, 0.12);
  open.add(pad, pulse, tripod, glint);
  object.add(open);

  // --- taken: an easel with the snapshot and a green tick
  const done = new THREE.Group();
  const doneMat = decalMat(doneTex(accent));
  const donePad = new THREE.Mesh(groundQuad(0.9), doneMat);
  donePad.position.y = 0.014;
  donePad.renderOrder = 1;
  const stand = new THREE.Group();
  const easel = new THREE.Mesh(easelGeometry(), model);
  easel.castShadow = true;
  const snap = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.356),
    cached(`snapmat:${accent}`, () =>
      new THREE.MeshStandardMaterial({ map: snapTex(accent), roughness: 0.5, emissive: 0xffffff, emissiveMap: snapTex(accent), emissiveIntensity: 0.34 })),
  );
  snap.position.set(0, 0.3874, 0.0728);
  snap.rotation.x = -0.2;
  const tick = new THREE.Mesh(tickGeometry(), model);
  tick.position.set(0.15, 0.545, 0.05);
  tick.rotation.x = -0.2;
  stand.add(easel, snap, tick);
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
        pulse.scale.setScalar(0.5 + 0.72 * p);
        pulseMat.opacity = (1 - p) * (1 - p * p);
        const beat = 0.5 + 0.5 * Math.sin(t * 5);
        pad.scale.setScalar(0.94 + 0.06 * beat);
        padMat.opacity = 0.88 + 0.12 * beat;
        // the camera pans round looking for a subject, with a little bounce
        const hopk = Math.max(0, Math.sin(t * 2.5));
        tripod.rotation.y = Math.sin(t * 1.3) * 0.34;
        tripod.scale.set(1 - 0.03 * hopk, 1 + 0.06 * hopk, 1 - 0.03 * hopk);
        // and its flash goes off now and then
        const tw = (t * 0.7) % 1;
        const f = tw < 0.22 ? Math.sin((tw / 0.22) * Math.PI) : 0;
        glint.visible = f > 0.01;
        glint.material.opacity = f;
        glint.material.rotation = t * 1.5;
        glint.scale.setScalar(0.2 + 0.24 * f);
        glint.position.x = -0.12 * Math.cos(tripod.rotation.y) + 0.1 * Math.sin(tripod.rotation.y);
      } else {
        const k = clamp01((t - since) / 0.45);
        const s = since < 0 ? 1 : outBack(k);
        stand.scale.set(s, s, s);
        stand.rotation.z = Math.sin(t * 1.7) * 0.012;
        // the tick stamps itself on a moment after the picture appears
        const tk = since < 0 ? 1 : outBack(clamp01((t - since - 0.25) / 0.35));
        tick.scale.setScalar(Math.max(0.001, tk));
        doneMat.opacity = 0.92;
      }
    },
  };
}

// ---------------------------------------------------------------- collectables

// The gold coin has a raised star. The city reward appears after three coins.
function coinFaceTex() {
  return cached('coin:star', () =>
    canvasTex(256, 256, (c, w) => {
      const r = w / 2;
      c.clearRect(0, 0, w, w);
      const g = c.createRadialGradient(r * 0.75, r * 0.65, 0, r, r, r);
      g.addColorStop(0, '#fff6c4');
      g.addColorStop(0.55, '#ffd967');
      g.addColorStop(1, '#eda51c');
      c.fillStyle = g;
      c.beginPath();
      c.arc(r, r, r, 0, TAU);
      c.fill();
      // recessed field with a bright lower lip
      c.strokeStyle = 'rgba(150,84,0,0.55)';
      c.lineWidth = w * 0.022;
      c.beginPath();
      c.arc(r, r, r * 0.93, 0, TAU);
      c.stroke();
      c.strokeStyle = 'rgba(255,252,220,0.8)';
      c.lineWidth = w * 0.012;
      c.beginPath();
      c.arc(r, r + w * 0.006, r * 0.9, 0.15, Math.PI - 0.15);
      c.stroke();
      // beads
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TAU;
        const x = r + Math.cos(a) * r * 0.82;
        const y = r + Math.sin(a) * r * 0.82;
        c.fillStyle = 'rgba(150,84,0,0.6)';
        c.beginPath();
        c.arc(x + w * 0.004, y + w * 0.006, w * 0.013, 0, TAU);
        c.fill();
        c.fillStyle = '#fff3b4';
        c.beginPath();
        c.arc(x, y, w * 0.012, 0, TAU);
        c.fill();
      }
      const relief = (draw) => {
        // the shape once, then its silhouette in shadow and in light
        const scratch = (tint) => {
          const cv = document.createElement('canvas');
          cv.width = cv.height = w;
          const s = cv.getContext('2d');
          draw(s);
          if (tint) {
            s.globalCompositeOperation = 'source-in';
            s.fillStyle = tint;
            s.fillRect(0, 0, w, w);
          }
          return cv;
        };
        c.drawImage(scratch('rgba(116,60,0,0.75)'), w * 0.012, w * 0.018);
        c.drawImage(scratch('rgba(255,253,225,0.95)'), -w * 0.01, -w * 0.014);
        c.drawImage(scratch(null), 0, 0);
      };
      relief((s) => {
        s.translate(r, r + w * 0.02);
        s.fillStyle = '#eda51c';
        s.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const rr = (i % 2 ? 0.25 : 0.58) * r;
          s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
        }
        s.closePath();
        s.fill();
      });
    }),
  );
}

// the coin's body: a milled edge and a raised rim on either face
function coinBodyGeometry() {
  return cached('coinBody', () => {
    const b = new Bake();
    b.add(G.cyl(0.2, 0.2, 0.05, 32, { open: true }), '#d98b10', { rot: AX });
    const n = 40;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      b.add(G.box(0.012, 0.0165, 0.054), i % 2 ? '#ffe9a0' : '#f0a81e', { at: [Math.cos(a) * 0.198, Math.sin(a) * 0.198, 0], rot: [0, 0, a] });
    }
    for (const sz of [-1, 1]) {
      b.add(G.torus(0.185, 0.019, 6, 32), '#f7b92c', { at: [0, 0, sz * 0.02], to: '#ffe88f' });
    }
    return geoOf(b);
  });
}

function coinFaceGeometry() {
  return cached('coinFace', () => {
    const front = new THREE.CircleGeometry(0.172, 32);
    front.translate(0, 0, 0.0225);
    const back = new THREE.CircleGeometry(0.172, 32);
    back.rotateY(Math.PI);
    back.translate(0, 0, -0.0225);
    return mergeGeometries([front, back], false);
  });
}

function createCoin() {
  const object = new THREE.Group();
  const glowMat = decalMat(haloTex('#ffc21f', '#fff6c8'));
  const glow = new THREE.Mesh(itemQuad(), glowMat);
  glow.position.y = 0.014;
  glow.renderOrder = 1;
  object.add(glow);

  const tilt = new THREE.Group();
  tilt.rotation.x = -0.3;
  const coin = new THREE.Group();
  const body = new THREE.Mesh(coinBodyGeometry(), toyMat('coin', { roughness: 0.26, metalness: 0.5, self: 0.42, shine: 1.1 }));
  body.castShadow = true;
  const faces = new THREE.Mesh(
    coinFaceGeometry(),
    toyMat('coinFace', { map: coinFaceTex(), roughness: 0.34, metalness: 0.3, self: 0.5, shine: 1.1 }),
  );
  coin.add(body, faces);
  tilt.add(coin);
  object.add(tilt);

  const star = sparkle(0.24);
  object.add(star);
  const knock = knockDown(tilt, coin, star);

  return {
    object,
    update(t, dt = 0, push = null) {
      setShine(t);
      tilt.position.y = 0.4 + Math.sin(t * 3) * 0.05;
      // a lazy turn to and fro, and now and then a full flip
      const c = t % 3.2;
      coin.rotation.y = Math.sin(t * 1.7) * 0.55 + (c < 0.6 ? ease(c / 0.6) * TAU : 0);
      const p = 0.5 + 0.5 * Math.sin(t * 4);
      glow.scale.setScalar(0.86 + 0.14 * p);
      glowMat.opacity = 0.75 + 0.25 * p;
      // a twinkle that hops round the rim
      const n = Math.floor(t * 1.6);
      const tw = t * 1.6 - n;
      const a = n * 2.4;
      star.position.set(Math.cos(a) * 0.19, tilt.position.y + Math.sin(a) * 0.17 + 0.03, 0.1);
      star.material.opacity = tw < 0.45 ? Math.sin((tw / 0.45) * Math.PI) : 0;
      star.material.rotation = t * 2;
      knock(dt, push);
    },
  };
}

// a plump heart with its own dark outline and gloss, in one mesh
function heartGeometry() {
  return cached('heart', () => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.44);
    s.bezierCurveTo(-0.1, -0.32, -0.5, -0.04, -0.5, 0.22);
    s.bezierCurveTo(-0.5, 0.4, -0.37, 0.5, -0.25, 0.5);
    s.bezierCurveTo(-0.12, 0.5, -0.03, 0.42, 0, 0.3);
    s.bezierCurveTo(0.03, 0.42, 0.12, 0.5, 0.25, 0.5);
    s.bezierCurveTo(0.37, 0.5, 0.5, 0.4, 0.5, 0.22);
    s.bezierCurveTo(0.5, -0.04, 0.1, -0.32, 0, -0.44);
    let g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.17, bevelSize: 0.13, bevelSegments: 4, curveSegments: 9 });
    g.translate(0, 0, -0.05);
    g.deleteAttribute('uv');
    g.deleteAttribute('normal');
    g = mergeVertices(g, 1e-4);
    g.computeVertexNormals();
    g.scale(0.34, 0.34, 0.34);
    const b = new Bake();
    b.add(g, '#e80c36', { to: '#ff3b5c' });
    // a darker, larger heart behind: the outline
    b.add(g, '#8e0626', { at: [0, 0.004, -0.045], scale: [1.13, 1.13, 0.5] });
    // cartoon gloss
    b.add(G.sphere(0.05, 10, 6), '#ffffff', { at: [-0.085, 0.085, 0.078], scale: [1.25, 0.72, 0.3], rot: [0, 0, 0.6] });
    b.add(G.sphere(0.018, 6, 4), '#ffffff', { at: [-0.125, 0.03, 0.07], scale: [1, 1, 0.3] });
    b.add(G.sphere(0.022, 6, 4), '#ff8ea2', { at: [0.1, -0.03, 0.075], scale: [1.5, 0.8, 0.3], rot: [0, 0, 0.9] });
    return geoOf(b);
  });
}

function createHeart() {
  const object = new THREE.Group();
  const glowMat = decalMat(haloTex('#ff3d66', '#ffe1e8'));
  const glow = new THREE.Mesh(itemQuad(), glowMat);
  glow.position.y = 0.014;
  glow.renderOrder = 1;
  object.add(glow);

  const tilt = new THREE.Group();
  tilt.rotation.x = -0.28;
  const heart = new THREE.Mesh(heartGeometry(), toyMat('heart', { roughness: 0.18, metalness: 0.05, self: 0.5, shine: 0.75 }));
  heart.castShadow = true;
  tilt.add(heart);
  object.add(tilt);

  const star = sparkle(0.22);
  object.add(star);
  const knock = knockDown(tilt, heart, star);

  return {
    object,
    update(t, dt = 0, push = null) {
      setShine(t);
      // lub-dub
      const ph = (t * 1.25) % 1;
      const beat = Math.exp(-ph * 9) * Math.sin(ph * 26) * 0.9 + Math.exp(-Math.abs(ph - 0.3) * 14) * 0.5;
      const s = 1 + 0.16 * beat;
      heart.scale.set(s, s, s);
      heart.rotation.y = Math.sin(t * 1.7) * 0.6;
      tilt.position.y = 0.42 + Math.sin(t * 2.6) * 0.04;
      glow.scale.setScalar(0.86 + 0.2 * beat);
      glowMat.opacity = 0.75 + 0.25 * clamp01(beat);
      const n = Math.floor(t * 1.3);
      const tw = t * 1.3 - n;
      const a = n * 2.1 + 0.6;
      star.position.set(Math.cos(a) * 0.17, tilt.position.y + Math.sin(a) * 0.15 + 0.03, 0.12);
      star.material.opacity = tw < 0.4 ? Math.sin((tw / 0.4) * Math.PI) : 0;
      knock(dt, push);
    },
  };
}

export function createItem(kind, city) {
  return kind === 'heart' ? createHeart() : createCoin();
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

// the beacon's glare: a soft glow with four rays
function beaconTex() {
  return cached('beacon', () =>
    canvasTex(128, 128, (c, w) => {
      const r = w / 2;
      c.clearRect(0, 0, w, w);
      const g = c.createRadialGradient(r, r, 0, r, r, r);
      g.addColorStop(0, 'rgba(255,244,200,1)');
      g.addColorStop(0.2, 'rgba(255,190,40,0.85)');
      g.addColorStop(0.5, 'rgba(255,150,20,0.3)');
      g.addColorStop(1, 'rgba(255,140,10,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(r, r);
        c.rotate((i * Math.PI) / 4);
        const len = i % 2 ? r * 0.55 : r;
        const s = c.createLinearGradient(-len, 0, len, 0);
        s.addColorStop(0, 'rgba(255,200,80,0)');
        s.addColorStop(0.5, 'rgba(255,236,170,0.95)');
        s.addColorStop(1, 'rgba(255,200,80,0)');
        c.fillStyle = s;
        c.beginPath();
        c.moveTo(-len, 0);
        c.quadraticCurveTo(0, -r * 0.08, len, 0);
        c.quadraticCurveTo(0, r * 0.08, -len, 0);
        c.fill();
        c.restore();
      }
    }),
  );
}

// post, sign and beacon housing in one mesh
function signGeometry() {
  return cached('sign', () => {
    const b = new Bake();
    const black = '#191c22';
    b.add(G.cyl(0.09, 0.11, 0.045, 14, { base: true }), '#2b3038');
    b.add(G.cyl(0.05, 0.062, 0.03, 12, { base: true }), '#3a414b', { at: [0, 0.045, 0] });
    const stripes = 6;
    const ph = 0.42;
    for (let i = 0; i < stripes; i++) {
      b.add(G.cyl(0.031, 0.031, ph / stripes, 10, { base: true, open: i < stripes - 1 }), i % 2 ? black : '#ffcf1f', { at: [0, 0.07 + (i * ph) / stripes, 0] });
    }
    // the sign: white keyline, black border, yellow face, a bold black "!"
    const cy = 0.63;
    const tilt = [-0.16, 0, 0];
    b.add(triangle(0.58, 0.075, 0.02), '#ffffff', { at: [0, cy, 0.004], rot: tilt });
    b.add(triangle(0.53, 0.06, 0.03), black, { at: [0, cy, 0.014], rot: tilt });
    b.add(triangle(0.4, 0.035, 0.012), '#ffd61f', { at: [0, cy - 0.003, 0.032], rot: tilt });
    b.add(rb(0.056, 0.135, 0.014, 0.007), black, { at: [0, cy + 0.04, 0.036], rot: tilt });
    b.add(G.cyl(0.031, 0.031, 0.014, 12), black, { at: [0, cy - 0.074, 0.054], rot: [Math.PI / 2 - 0.16, 0, 0] });
    // reflectors on the corners of the border
    for (const [x, y] of [[-0.215, -0.118], [0.215, -0.118], [0, 0.25]]) {
      b.add(G.sphere(0.014, 6, 4), '#ff5a36', { at: [x, cy + y, 0.032 - y * 0.16], scale: [1, 1, 0.5] });
    }
    // beacon housing with a hood
    b.add(G.cyl(0.022, 0.022, 0.09, 8, { base: true }), black, { at: [0, 0.84, -0.035] });
    b.add(G.cyl(0.074, 0.084, 0.04, 14, { base: true }), '#2b3038', { at: [0, 0.915, -0.035] });
    b.add(G.cyl(0.082, 0.082, 0.012, 14, { base: true }), '#ffcf1f', { at: [0, 0.946, -0.035] });
    b.add(G.cyl(0.03, 0.05, 0.016, 10, { base: true }), '#2b3038', { at: [0, 1.024, -0.035] });
    return geoOf(b);
  });
}

export function createWarning() {
  const object = new THREE.Group();
  // The stage puts the origin on the centre line of the express lane, just
  // outside the crossing; the sign itself stands on the lane's far edge so
  // traffic never drives through it.
  const sign = new THREE.Group();
  sign.position.set(0, 0, -0.47);
  object.add(sign);

  const post = new THREE.Mesh(signGeometry(), toyMat('model'));
  post.castShadow = true;
  sign.add(post);

  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffb000, toneMapped: false, fog: false });
  const lamp = new THREE.Mesh(cached('lamp', () => new THREE.SphereGeometry(0.07, 14, 8, 0, TAU, 0, Math.PI * 0.6)), lampMat);
  lamp.position.set(0, 0.96, -0.035);
  sign.add(lamp);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: beaconTex(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false }),
  );
  halo.position.set(0, 0.99, -0.035);
  sign.add(halo);
  const poolMat = decalMat(glowTex('#ff9a1a'), true);
  const pool = new THREE.Mesh(groundQuad(1.5), poolMat);
  pool.position.set(0, 0.014, 0.1);
  sign.add(pool);

  const dim = new THREE.Color(0x7a4200);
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
      halo.scale.setScalar(0.3 + 0.8 * power);
      halo.material.opacity = power;
      halo.material.rotation = phase * 0.08;
      pool.scale.setScalar(0.6 + 0.4 * power);
      poolMat.opacity = 0.6 * power;
    },
  };
}
