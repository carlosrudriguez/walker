/**
 * The Danube in front of the painted shore: a sheet of water that climbs a
 * little towards the horizon, painted with the reflection of the woods, long
 * currents and the sun's path; glints that shimmer on it; a cargo barge under
 * way, sailing boats, moored rowing boats and the reeds of the near bank.
 * Uses kit.js and the streets and water of ../shared/.
 */
import { THREE, Bake, G, canvasTex, mulberry } from '../../kit.js';
import { box } from '../shared/streets.js';
import { SHORE_Z } from '../shared/front.js';
import { sailboat } from '../shared/water.js';
import { LEFT, WIDTH } from './shore.js';
import { SUN } from './danube.js';

const NEAR = -12.6, // the near bank
  RISE = 1.5;
export const level = (z) => 0.02 + (RISE * (NEAR - z)) / (NEAR - SHORE_Z);

function paint(c, w, h) {
  const rand = mulberry(29),
    U = w / WIDTH,
    X = (x) => (x - LEFT) * U;
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#8fb4f6');
  g.addColorStop(0.35, '#76a3f2');
  g.addColorStop(1, '#5485e2');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // wide currents, lighter and darker
  for (let i = 0; i < 60; i++) {
    const y = rand() * h,
      x = rand() * w,
      l = U * (3 + rand() * 9),
      t = 3 + (y / h) * 16 * rand();
    c.fillStyle = i % 2 ? 'rgba(214,226,255,0.16)' : 'rgba(36,84,176,0.13)';
    c.beginPath();
    c.ellipse(x, y, l, t, 0, 0, 7);
    c.fill();
  }
  // the wooded bank upside down, breaking up towards the viewer
  for (let i = 0; i < 9000; i++) {
    const x = rand() * w,
      wood = 0.13 + 0.05 * Math.sin(x * 0.012) + 0.03 * Math.sin(x * 0.047),
      k = Math.pow(rand(), 1.5);
    c.globalAlpha = 0.62 * (1 - k);
    c.fillStyle = ['#4f8a78', '#6d9f78', '#3f7480', '#8fae7c'][i % 4];
    c.fillRect(x, k * wood * h * 2, U * (0.05 + rand() * 0.3), 1.5 + rand() * 3);
  }
  // pink from the clouds and the pale blocks
  for (let i = 0; i < 2600; i++) {
    const y = rand() * h;
    c.globalAlpha = 0.1 + rand() * 0.2;
    c.fillStyle = i % 3 ? '#ffc9cf' : '#ffe2cf';
    c.fillRect(rand() * w, y, U * (0.1 + rand() * 0.9), 1 + (y / h) * 3);
  }
  // ripples: a light crest over a dark trough
  for (let i = 0; i < 9000; i++) {
    const y = rand() * h,
      x = rand() * w,
      l = U * (0.06 + rand() * (0.16 + (0.5 * y) / h));
    c.globalAlpha = 0.16 + rand() * 0.3;
    c.fillStyle = '#e4eeff';
    c.fillRect(x, y, l, 1 + (1.6 * y) / h);
    c.fillStyle = '#2f62bd';
    c.fillRect(x + l * 0.2, y + 2 + (2 * y) / h, l, 1 + (1.4 * y) / h);
  }
  // the sun's path
  for (let i = 0; i < 2200; i++) {
    const k = rand(),
      off = (rand() + rand() + rand() - 1.5) * (1.5 + k * 1.6);
    c.globalAlpha = 0.3 + rand() * 0.5;
    c.fillStyle = i % 3 ? '#ffe6b8' : '#fff8dc';
    c.fillRect(X(SUN - 1.0 - 2.6 * k + off), k * h, U * (0.1 + rand() * 0.5), 1.4 + k * 2.6);
  }
  c.globalAlpha = 1;
}

function water() {
  const map = canvasTex(4096, 512, paint);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(WIDTH, Math.hypot(RISE, NEAR - SHORE_Z)), new THREE.MeshStandardMaterial({ map, color: '#c4d2d6', roughness: 0.95 }));
  sheet.rotation.x = Math.atan(RISE / (NEAR - SHORE_Z)) - Math.PI / 2;
  sheet.position.set(LEFT + WIDTH / 2, 0.02 + RISE / 2, (NEAR + SHORE_Z) / 2);
  return sheet;
}

function glints() {
  const b = new Bake(),
    rand = mulberry(6);
  for (let i = 0; i < 220; i++) {
    const k = rand(),
      z = -13.2 - k * 6.4;
    b.add(G.plane(0.12 + rand() * 0.42, 0.045), i % 3 ? '#ffe9c4' : '#fffbe6', { at: [SUN - 3.4 + 2.2 * k + (rand() + rand() - 1) * (2.2 - k * 0.8), level(z) + 0.014, z], rot: [-Math.PI / 2, 0, 0], mat: 'glow' });
  }
  return b.build();
}

// A cargo barge with open holds of gravel, a wheelhouse and its wake.
function barge() {
  const b = new Bake(),
    rand = mulberry(4),
    hull = [[-1.9, 0.02], [1.6, 0.02], [2.05, 0.3], [1.5, 0.24], [-1.95, 0.24]];
  b.add(G.extrude(hull, 0.62), '#5c3038', { to: '#a8504a' });
  b.add(G.extrude(hull.map(([x, y]) => [x * 1.005, y * 0.35]), 0.63), '#33343f');
  box(b, '#e8dccb', -0.1, 0.25, 0, 3.6, 0.03, 0.66);
  for (let i = 0; i < 3; i++) {
    const x = -0.55 + i * 0.68;
    box(b, '#8c5a44', x, 0.31, 0, 0.62, 0.12, 0.5, '#c07a58');
    b.add(G.ico(1, 1), ['#c9a878', '#a89a92', '#c9a878'][i], { at: [x, 0.35, 0], scale: [0.28, 0.13, 0.2], to: '#f0d4a4' });
  }
  box(b, '#d9cfc4', -1.45, 0.42, 0, 0.62, 0.32, 0.46, '#fff6e6');
  box(b, '#d9cfc4', -1.5, 0.67, 0, 0.36, 0.2, 0.36, '#fff6e6');
  box(b, '#3c4a62', -1.5, 0.69, 0, 0.37, 0.09, 0.37);
  box(b, '#a8504a', -1.5, 0.78, 0, 0.44, 0.03, 0.44);
  for (let i = 0; i < 3; i++) box(b, '#3c4a62', -1.66 + i * 0.2, 0.44, 0.232, 0.1, 0.1, 0.01);
  b.add(G.cyl(0.012, 0.016, 0.5, 5, { base: true }), '#e8e0d4', { at: [-1.62, 0.78, 0] });
  b.add(G.cyl(0.05, 0.06, 0.2, 8, { base: true }), '#33343f', { at: [-1.78, 0.58, 0.1] });
  b.add(G.cyl(0.01, 0.014, 0.42, 5, { base: true }), '#e8e0d4', { at: [1.5, 0.26, 0] });
  for (let i = 0; i < 26; i++) {
    const k = rand();
    b.add(G.plane(0.2 + rand() * 0.5, 0.025), '#eef4ff', { at: [-2 - k * 2.6, 0.02, (rand() - 0.5) * (0.4 + k)], rot: [-Math.PI / 2, 0, 0], mat: 'glow' });
  }
  return b.build({ castShadow: false });
}

// Rushes, a jetty and rowing boats along the near bank; added to the skyline.
export function nearBank(b) {
  const rand = mulberry(52);
  for (let i = 0; i < 210; i++) {
    const x = 2.4 + rand() * 32;
    if (Math.sin(x * 1.7) < -0.35) continue;
    const s = 0.16 + rand() * 0.2;
    b.add(G.cone(0.02, s, 3), ['#5f7f3a', '#7f9444', '#a8a050'][i % 3], { at: [x, level(-12.7) + s / 2, -12.62 - rand() * 0.35], rot: [0, rand() * 3, (rand() - 0.5) * 0.4], to: '#d0cc74' });
  }
  for (const x of [8.9, 13.4, 24.6]) {
    box(b, '#8c6a50', x, 0.14, -13.1, 0.16, 0.02, 1.0, '#c09a74');
    for (const z of [-12.8, -13.2, -13.55]) box(b, '#6b4c3a', x + 0.08, 0.1, z, 0.03, 0.22, 0.03);
    for (const [dx, tone] of [[0.36, '#c8584a'], [-0.34, '#3f6c9c'], [0.8, '#e0b45c']]) {
      b.add(G.sphere(1, 10, 5), tone, { at: [x + dx, 0.14, -13.15 + dx * 0.3], scale: [0.11, 0.07, 0.3], to: '#fff0dc' });
      box(b, '#7a5640', x + dx, 0.2, -13.15 + dx * 0.3, 0.13, 0.015, 0.06);
    }
  }
}

const SAILS = [[-1.5, -14.2, 0.5], [10.6, -15.6, 0.46], [15.4, -14.0, 0.5], [-10.5, -15.2, 0.46], [27, -14.8, 0.5]];
export function danube() {
  const group = new THREE.Group(),
    shine = glints(),
    ship = barge(),
    sails = SAILS.map(([x, z, s]) => {
      const boat = sailboat();
      boat.position.set(x, level(z), z);
      boat.scale.setScalar(s);
      boat.traverse((part) => (part.castShadow = false));
      return boat;
    });
  ship.position.set(0, level(-16.6), -16.6);
  ship.scale.setScalar(0.62);
  group.add(water(), shine, ship, ...sails);
  return {
    object: group,
    update(t) {
      sails.forEach((boat, i) => {
        boat.position.x = SAILS[i][0] + 1.4 * Math.sin(0.07 * t + i * 1.7);
        boat.rotation.z = 0.04 * Math.sin(1.1 * t + i);
      });
      shine.position.x = 0.09 * Math.sin(0.9 * t);
      // downstream, out of sight, and round again
      ship.position.x = LEFT - 4 + ((36 + 0.22 * t) % (WIDTH + 8));
    },
  };
}
