/**
 * Lake Geneva behind the city: the Jet d'Eau with its drifting veil and spray,
 * and the painted far shore with the snowy Alps, green foothills and villages.
 * The jet is a few transparent sheets with scrolling streaks; paintAlps() draws
 * on the stage's sky wall. Uses kit.js and the clouds and wall depth
 * of ../shared/.
 */
import { THREE, Bake, G, canvasTex, mulberry } from '../../kit.js';
import { cloud } from '../shared/sky.js';
import { SHORE_Z } from '../shared/front.js';

export const NEAR_Z = -9;
const RISE = 1.5;
export const lakeLevel = (z) => 0.02 + (RISE * (NEAR_Z - z)) / (NEAR_Z - SHORE_Z);

// ---------- the Jet d'Eau ----------
const TALL = 4.75,
  WIDE = 2.7;

// Fine vertical threads of water, repeating top to bottom.
function streaks(seed, n, alpha) {
  const rand = mulberry(seed);
  const map = canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#e6f4fd';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const x = rand() * w,
        y = rand() * h,
        l = 40 + rand() * 170,
        t = 1 + rand() * 3;
      for (const o of [0, -h]) {
        const g = c.createLinearGradient(0, y + o, 0, y + o + l);
        const tone = rand() < 0.66 ? '255,255,255' : '196,226,246';
        g.addColorStop(0, 'rgba(' + tone + ',0)');
        g.addColorStop(0.4, 'rgba(' + tone + ',' + alpha + ')');
        g.addColorStop(1, 'rgba(' + tone + ',0)');
        c.fillStyle = g;
        c.fillRect(x, y + o, t, l);
      }
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

// Outline of the falling water: upright on the right, spreading to the left.
function veilMask(seed, reach, strength) {
  const rand = mulberry(seed);
  return canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    const nozzle = w * 0.86;
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 900; i++) {
      const u = Math.pow(rand(), 0.8), // 0 at the jet, 1 at the far edge of the veil
        crest = h * (0.012 + 0.8 * Math.pow(u, 2.5) + 0.06 * rand());
      const x = nozzle - u * w * reach * (0.92 + rand() * 0.12);
      const tone = Math.round(strength * Math.pow(1 - u, 0.9) * (0.5 + rand()));
      const g = c.createLinearGradient(0, crest, 0, h);
      const v = (k) => 'rgb(' + Math.round(tone * k) + ',' + Math.round(tone * k) + ',' + Math.round(tone * k) + ')';
      g.addColorStop(0, v(0));
      g.addColorStop(0.16, v(0.9));
      g.addColorStop(0.6, v(0.8));
      g.addColorStop(1, v(0.7));
      c.fillStyle = g;
      const t = 4 + rand() * 9;
      c.fillRect(x - t / 2 - rand() * w * 0.02, crest, t, h - crest);
    }
  });
}

function sheet(w, h, map, alphaMap, opacity) {
  const mesh = new THREE.Mesh(
    G.plane(w, h),
    new THREE.MeshBasicMaterial({ map, alphaMap, transparent: true, opacity, depthWrite: false, toneMapped: false, fog: false })
  );
  return mesh;
}

function glow(w, h, draw) {
  const map = canvasTex(256, 128, draw);
  const mesh = new THREE.Mesh(G.plane(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  return mesh;
}

export function jet() {
  const group = new THREE.Group(),
    rand = mulberry(36);
  const nozzle = WIDE * 0.36; // the masks put the jet at 0.86 of their width
  const veils = [[5, 0.76, 21, 0.95, 0.35, 150], [8, 0.46, 22, 0.95, 0.52, 190]].map(([seed, reach, strength, opacity, speed, n], i) => {
    const mesh = sheet(WIDE, TALL, streaks(seed, n, 0.8), veilMask(seed + 20, reach, strength), opacity);
    mesh.position.set(-nozzle, TALL / 2, i * 0.05);
    mesh.renderOrder = 3 + i;
    group.add(mesh);
    return { map: mesh.material.map, speed };
  });
  // the rising column
  const coreMask = canvasTex(64, 256, (c, w, h) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const t = 1 - y / h,
        half = w * (0.07 + 0.3 * Math.pow(t, 1.5));
      const g = c.createLinearGradient(w * 0.62 - half * 1.3, 0, w * 0.62 + half * 0.8, 0);
      const k = Math.round(255 * Math.min(1, (1 - t) * 9) * (1 - 0.25 * t));
      g.addColorStop(0, '#000');
      g.addColorStop(0.55, 'rgb(' + k + ',' + k + ',' + k + ')');
      g.addColorStop(1, '#000');
      c.fillStyle = g;
      c.fillRect(0, y, w, 1);
    }
  });
  const core = sheet(0.62, TALL, streaks(3, 170, 0.9), coreMask, 1);
  core.position.set(-0.07, TALL / 2, 0.12);
  core.renderOrder = 6;
  group.add(core);
  // foam where the water lands, and its light on the lake
  const foam = glow(3.0, 0.7, (c, w, h) => {
    for (let i = 0; i < 260; i++) {
      const a = rand() * 6.283,
        r = Math.sqrt(rand()),
        x = w * (0.5 + 0.4 * r * Math.cos(a)),
        y = h * (0.62 + 0.26 * r * Math.sin(a)),
        s = 4 + rand() * 13 * (1 - r * 0.6);
      const g = c.createRadialGradient(x, y, 0, x, y, s);
      g.addColorStop(0, 'rgba(255,255,255,0.42)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(x - s, y - s, 2 * s, 2 * s);
    }
  });
  foam.position.set(-1.0, 0.27, 0.16);
  foam.renderOrder = 7;
  const shine = glow(3.0, 4.4, (c, w, h) => {
    for (let i = 0; i < 210; i++) {
      const y = rand() * h,
        k = 1 - y / h,
        x = w * (0.5 + (rand() - 0.5) * (0.4 + 0.45 * k)),
        l = 5 + rand() * 32;
      c.fillStyle = 'rgba(235,248,255,' + (0.12 + 0.42 * k * rand()) + ')';
      c.fillRect(x - l / 2, y, l, 1 + rand() * 1.4);
    }
  });
  // lies on the lake, which slopes down towards the city
  shine.rotation.x = Math.atan(RISE / (NEAR_Z - SHORE_Z)) - Math.PI / 2;
  shine.position.set(-0.75, 0.03 - (RISE * 2.4) / (NEAR_Z - SHORE_Z), 2.4);
  shine.renderOrder = 2;
  group.add(foam, shine);
  // the crest breaks into drops
  const n = 150,
    positions = new THREE.BufferAttribute(new Float32Array(n * 3), 3),
    drops = Float64Array.from({ length: n * 3 }, rand); // three numbers for each
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', positions);
  const mist = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, color: '#f8ffff', transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false, fog: false }));
  mist.frustumCulled = false;
  mist.renderOrder = 8;
  group.add(mist);
  // stone platform and jetty
  const b = new Bake();
  b.add(G.box(0.72, 0.09, 0.26, { base: true }), '#cdbb99', { at: [0.02, 0, 0.32], to: '#f6e8cc' });
  b.add(G.box(0.62, 0.05, 0.16, { base: true }), '#a38a62', { at: [0.72, 0, 0.32], to: '#dcc394' });
  b.add(G.box(0.2, 0.08, 0.14, { base: true }), '#f3e5c8', { at: [0.18, 0.09, 0.32] });
  group.add(b.build({ castShadow: false }));
  group.userData.update = (t) => {
    for (const { map, speed } of veils) map.offset.y = (t * speed) % 1;
    core.material.map.offset.y = (-t * 1.15) % 1;
    for (let i = 0; i < n; i++) {
      const u = drops[i * 3 + 1],
        v = drops[i * 3 + 2],
        k = (drops[i * 3] + t * (0.2 + 0.1 * v)) % 1;
      // each drop leaves the crest somewhere along its curve, drifts and falls
      const x = -(0.05 + 1.5 * u * u + 0.25 * k),
        crest = 0.975 - 0.7 * Math.pow(Math.min(1, -x / 1.95), 2.5);
      positions.setXYZ(i, x, TALL * Math.max(0.02, crest - (0.05 + 0.6 * v) * k * k), 0.2);
    }
    positions.needsUpdate = true;
  };
  group.userData.update(0);
  return group;
}

// The small fountain of spray to the left of the great jet.
export function splash() {
  const rand = mulberry(9);
  const mesh = glow(0.8, 0.62, (c, w, h) => {
    for (let i = 0; i < 520; i++) {
      const second = rand() < 0.25,
        t = rand(),
        x = w * (second ? 0.24 : 0.6) + (rand() - 0.5) * w * (second ? 0.16 : 0.26) * (1.05 - t),
        y = h * (0.95 - t * (second ? 0.4 : 0.88));
      c.fillStyle = 'rgba(255,255,255,' + 0.5 * (1.1 - t) + ')';
      c.fillRect(x, y, 2, 3 + rand() * 6);
    }
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.fillRect(w * 0.08, h * 0.94, w * 0.84, 3);
  });
  mesh.renderOrder = 2;
  return mesh;
}

// ---------- the painted far shore ----------
const COAST = RISE + 0.22;

// Smooth random height between whole numbers.
function wander(seed) {
  const rand = mulberry(seed),
    v = Array.from({ length: 512 }, () => rand() - 0.5);
  return (x) => {
    const i = Math.floor(x),
      f = x - i,
      k = f * f * (3 - 2 * f);
    return v[i & 511] * (1 - k) + v[(i + 1) & 511] * k;
  };
}

// A chain of mountains from its summits [x, height, half-width]. The sun stands
// on the left: every slope that falls to the right carries blue shade, and the
// snow ends in ragged tongues with bare rock below.
function chain(c, o, { summits, seed, top, foot, shade, snowline }) {
  const { sx, sy } = o,
    rand = mulberry(seed),
    n1 = wander(seed + 1),
    n2 = wander(seed + 2),
    STEP = 0.07;
  const ridge = [];
  for (let x = -46; x <= 60; x += STEP) {
    let y = 0.5;
    for (const [px, tall, half] of summits) {
      const u = Math.abs(x - px) / half;
      if (u < 1) y = Math.max(y, 0.42 + (tall - 0.42) * Math.pow(1 - u, 1.08));
    }
    ridge.push([x, y + 0.24 * n1(x * 1.7) + 0.12 * n2(x * 4.7)]);
  }
  const trace = (points) => {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(sx(x), sy(COAST + y)) : c.moveTo(sx(x), sy(COAST + y))));
    c.closePath();
  };
  const g = c.createLinearGradient(0, sy(COAST + 1.9), 0, sy(COAST + 0.2));
  g.addColorStop(0, top);
  g.addColorStop(1, foot);
  c.save();
  trace([[-46, 0], ...ridge, [60, 0]]);
  c.fillStyle = g;
  c.fill();
  c.clip();
  // snow: down from the ridge, further on the high ground
  const lower = [];
  const n3 = wander(seed + 3),
    n4 = wander(seed + 4);
  for (let i = 0; i < ridge.length; i++) {
    const [x, y] = ridge[i],
      deep = Math.max(0, y - snowline),
      fall = y - ridge[Math.max(0, i - 6)][1]; // tongues lean down the slope
    lower.push([x - THREE.MathUtils.clamp(fall * 5, -1, 1) * deep * 0.3, y - deep * Math.max(0.34, 0.7 + 0.85 * n3(x * 2.6) + 0.7 * n4(x * 7.5))]);
  }
  trace([...ridge, ...lower.reverse()]);
  c.fillStyle = '#ffffff';
  c.fill();
  lower.reverse();
  // shaded faces to the right of each crest
  for (let i = 3; i < ridge.length - 3; i++) {
    const [x, y] = ridge[i];
    if (y < ridge[i - 1][1] || y < ridge[i + 1][1] || y < ridge[i - 3][1]) continue;
    let k = i + 1;
    while (k < ridge.length - 1 && ridge[k + 1][1] <= ridge[k][1] + 0.004) k++;
    const drop = 0.18 + (y - ridge[k][1]) * 1.1,
      run = ridge[k][0] - x;
    c.fillStyle = shade;
    trace([[x, y + 0.01], ...ridge.slice(i, k + 1), [x + run * 1.15, ridge[k][1] - drop * 0.35], [x + run * 0.72, y - drop * 0.72], [x + run * 0.8, y - drop * 1.05], [x + run * 0.35, y - drop * 0.78], [x + run * 0.3, y - drop * 1.2], [x + run * 0.06, y - drop * 0.55]]);
    c.fill();
  }
  // ribs of rock through the snow, and gullies of snow through the rock
  for (let i = 0; i < 520; i++) {
    const k = Math.floor(rand() * ridge.length),
      [x, y] = ridge[k];
    if (y < snowline) continue;
    const rock = i % 5 < 3,
      v = rock ? y - 0.1 - rand() * (y - lower[k][1]) : lower[k][1] - rand() * 0.22,
      l = 0.08 + rand() * 0.2,
      d = (rand() < 0.5 ? -1 : 1) * l;
    c.fillStyle = rock ? top : '#eef6fd';
    trace([[x, v], [x + d * 0.8 + 0.03, v - l * 0.7], [x + d * 1.3, v - l * 1.25], [x + d * 0.45 - 0.02, v - l * 0.66]]);
    c.fill();
  }
  // spurs run down from the crest, bright on the sunny side and blue beyond it
  for (let i = 0; i < 2600; i++) {
    const k = 6 + Math.floor(rand() * (ridge.length - 12)),
      [x, y] = ridge[k],
      fall = THREE.MathUtils.clamp((ridge[k + 5][1] - ridge[k - 5][1]) * 1.6, -0.9, 0.9),
      l = 0.05 + rand() * 0.13;
    if (y < snowline * 0.8) continue;
    let u = x,
      v = y - Math.pow(rand(), 0.8) * (y - 0.2);
    const snow = v > lower[k][1],
      sunny = fall > 0,
      t = 0.014 + rand() * 0.026;
    c.globalAlpha = (snow ? 0.42 : 0.26) + rand() * 0.34;
    c.fillStyle = snow ? (sunny ? '#b4d2ee' : '#7aa6d6') : rand() < 0.45 ? '#dcebf8' : sunny ? '#6d9bcd' : '#33659f';
    const [left, right] = [[], []];
    for (let j = 0; j <= 4; j++) {
      const wide = t * Math.sin(Math.PI * (0.15 + j * 0.2));
      left.push([u - wide, v]);
      right.unshift([u + wide, v]);
      u += -fall * l * 0.7 + (rand() - 0.5) * l * 0.8;
      v -= l * (0.5 + rand() * 0.4);
    }
    trace([...left, ...right]);
    c.fill();
  }
  c.globalAlpha = 1;
  c.restore();
}

function foothills(c, o, { seed, tall, step, top, foot, patches, woods }) {
  const { sx, sy, unit } = o,
    rand = mulberry(seed);
  const phase = rand() * 6;
  const at = (x) => tall * (0.55 + 0.25 * Math.sin(x * step + phase) + 0.15 * Math.sin(x * step * 2.3 + phase * 2) + 0.05 * Math.sin(x * step * 6.1));
  const g = c.createLinearGradient(0, sy(COAST + tall), 0, sy(COAST));
  g.addColorStop(0, top);
  g.addColorStop(1, foot);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(sx(-46), sy(COAST));
  for (let x = -46; x <= 60; x += 0.12) c.lineTo(sx(x), sy(COAST + at(x) + rand() * 0.02));
  c.lineTo(sx(60), sy(COAST));
  c.closePath();
  c.fill();
  c.save();
  c.clip();
  // woods and meadows
  for (let i = 0; i < 1500; i++) {
    const x = -46 + rand() * 106,
      y = at(x) * rand();
    c.fillStyle = patches[Math.floor(rand() * patches.length)];
    c.beginPath();
    c.ellipse(sx(x), sy(COAST + y), unit * (0.1 + rand() * 0.42), unit * (0.02 + rand() * 0.07), (rand() - 0.5) * 0.3, 0, 7);
    c.fill();
  }
  // tree tops, each with its lit side
  for (let i = 0; i < 7000; i++) {
    const x = -46 + rand() * 106,
      y = at(x) * Math.sqrt(rand()),
      s = unit * (0.018 + rand() * 0.024);
    if (Math.sin(x * 2.1 + y * 9) + Math.sin(x * 0.7 + phase) < rand() * 1.6 - 0.9) continue;
    c.fillStyle = woods[0];
    c.fillRect(sx(x) - s, sy(COAST + y) - s, s * 2, s * 1.8);
    c.fillStyle = woods[1];
    c.fillRect(sx(x) - s, sy(COAST + y) - s, s, s * 0.9);
  }
  c.restore();
}

export function paintAlps(c, o) {
  const { w, h, sx, sy, unit } = o;
  const sky = c.createLinearGradient(0, sy(COAST + 0.6), 0, sy(9.5));
  sky.addColorStop(0, '#d9edfc');
  sky.addColorStop(0.3, '#a9d2f6');
  sky.addColorStop(1, '#4693d7');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const rand = mulberry(118);
  for (const [x, y, s] of [[-9, 5.4, 0.62], [-1.5, 4.75, 0.34], [14.2, 5.15, 0.5], [23, 5.5, 0.5], [-20, 5.2, 0.6], [32, 5.1, 0.6], [5, 7.4, 0.9], [18, 8.2, 1]]) cloud(c, sx(x), sy(y), unit * s, rand);
  // a pale row far off, then the great summits
  const far = [];
  for (let x = -45; x < 60; x += 1.4 + rand() * 1.2) far.push([x, 1.05 + rand() * 0.4, 1.8 + rand()]);
  chain(c, o, { summits: far, seed: 71, top: '#86b3dc', foot: '#bcd8ee', shade: '#8fb8e066', snowline: 0.75 });
  const near = [[-10.6, 1.95, 3.4], [-8.5, 1.66, 2.4], [-7.1, 1.8, 2.6], [-5.6, 1.35, 1.9], [-3.5, 1.2, 1.9], [-2.1, 1.5, 2.2], [-1.0, 2.02, 3.2], [0.4, 1.72, 2.6], [5.1, 1.5, 2.8], [6.1, 1.36, 2.0], [8.3, 1.2, 1.9], [10.1, 1.42, 2.3], [11.4, 1.86, 3.2], [12.9, 1.5, 2.4], [18.4, 1.25, 2.3], [20, 1.42, 2.4], [22.6, 1.5, 2.5], [24.6, 1.4, 2.0], [26, 1.88, 3.1], [28.3, 1.6, 2.4]];
  for (let i = 0; i < 12; i++) near.push([-13.4 - i * 2.8, 1.25 + rand() * 0.75, 2.2 + rand()], [31 + i * 2.6, 1.25 + rand() * 0.75, 2.2 + rand()]);
  chain(c, o, { summits: near, seed: 12, top: '#4f83bd', foot: '#8fbadd', shade: '#6f9fd28c', snowline: 0.72 });
  // haze gathers at the feet of the mountains
  const haze = c.createLinearGradient(0, sy(COAST + 1.1), 0, sy(COAST));
  haze.addColorStop(0, 'rgba(178,212,238,0)');
  haze.addColorStop(1, 'rgba(178,212,238,0.85)');
  c.fillStyle = haze;
  c.fillRect(0, sy(COAST + 1.1), w, unit * 1.1);
  foothills(c, o, { seed: 3, tall: 1.05, step: 0.42, top: '#4f8bbd', foot: '#79aeca', patches: ['#467fa238', '#6fa8a03a', '#9ccaa82c'], woods: ['#3d78a02e', '#9cc8d026'] });
  foothills(c, o, { seed: 14, tall: 0.66, step: 0.61, top: '#3f7f8c', foot: '#5f9f93', patches: ['#2f6c784a', '#86b9804c', '#a9cc802e', '#37788050'], woods: ['#1f5f5e52', '#a6d08a4c'] });
  // villages among the trees
  for (let i = 0; i < 900; i++) {
    const x = -44 + rand() * 102,
      dense = Math.sin(x * 0.9) + Math.sin(x * 0.37 + 1);
    if (dense < rand() * 1.4 - 0.5) continue;
    const y = Math.pow(rand(), 2) * 0.3,
      s = unit * (0.035 + rand() * 0.04),
      u = sx(x),
      v = sy(COAST + 0.03 + y);
    c.fillStyle = ['#fff7ea', '#f6e3cc', '#fffdf8', '#ead8c4'][i % 4];
    c.fillRect(u, v - s * 0.8, s * 1.3, s * 0.8);
    c.fillStyle = ['#c08c7a', '#a3949a', '#cfa48c'][i % 3];
    c.fillRect(u - 0.5, v - s * 1.15, s * 1.3 + 1, s * 0.4);
  }
  c.fillStyle = '#e9f1ea';
  c.fillRect(0, sy(COAST + 0.02), w, unit * 0.045);
  c.fillStyle = '#6db4da';
  c.fillRect(0, sy(COAST - 0.02), w, h);
}
