/**
 * The Mediterranean at Barcelona: a sheet that runs from pale green at the sand
 * through turquoise to deep blue and climbs to the sky wall, breakers that roll
 * in and fade, yachts that sail round their buoys and gulls that wheel over
 * them. Uses kit.js and the depth of the sky wall in ../shared/front.js.
 */
import { THREE, Bake, G, MAT, canvasTex, mulberry } from '../../kit.js';
import { SHORE_Z } from '../shared/front.js';
import { curve, mix } from '../shared/shapes.js';

export const SURF_Z = -3.05; // where the water meets the sand
export const HORIZON = 1.5;
export const sealine = (z) => 0.015 + (HORIZON * (SURF_Z - z)) / (SURF_Z - SHORE_Z);
export const shoreline = (x) => SURF_Z + 0.11 * Math.sin(x * 0.7) + 0.05 * Math.sin(x * 1.9 + 1);

const [WEST, EAST] = [-44, 3.2];

function sheet() {
  const nx = 60,
    ny = 16,
    g = new THREE.PlaneGeometry(1, 1, nx, ny),
    p = g.attributes.position,
    uv = g.attributes.uv,
    colours = [];
  const depth = curve([[0, 0], [0.012, 0.05], [0.05, 0.25], [0.16, 0.5], [0.45, 0.8], [1, 1]]),
    tones = ['#bff0dc', '#5fdcd8', '#22b4d8', '#1486cc', '#0f62b0'];
  const tone = (k) => {
    const q = Math.min(3.999, k * 4),
      i = Math.floor(q);
    return mix(tones[i], tones[i + 1], q - i);
  };
  for (let i = 0; i < p.count; i++) {
    const x = WEST + (p.getX(i) + 0.5) * (EAST - WEST),
      v = Math.pow(p.getY(i) + 0.5, 2.1),
      near = shoreline(x) + 0.05,
      z = near + v * (SHORE_Z - near);
    p.setXYZ(i, x, sealine(z), z);
    uv.setXY(i, x / 7, -Math.pow(-z, 0.8) / 1.5);
    const c = tone(Math.max(0, Math.min(1, depth(v) + 0.05 * Math.sin(x * 0.9 + z * 0.8) * (v < 0.6 ? 1 : 0))));
    colours.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  const rand = mulberry(8);
  const map = canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = '#e4e8ea';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const [x, y, l] = [rand() * w, rand() * h, 8 + rand() * 34];
      c.fillStyle = ['rgba(255,255,255,0.55)', 'rgba(20,70,130,0.16)', 'rgba(255,255,255,0.3)', 'rgba(10,90,140,0.14)'][i % 4];
      for (const u of [x, x - w]) {
        c.beginPath();
        c.ellipse(u, y, l / 2, 0.8 + rand() * 1.3, 0, 0, 7);
        c.fill();
      }
    }
    // the sun dances on the water
    for (let i = 0; i < 150; i++) {
      c.fillStyle = 'rgba(255,255,255,0.95)';
      c.fillRect(rand() * w, rand() * h, 3 + rand() * 9, 1.6);
    }
  }, { repeat: [1, 1] });
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.5 }));
  mesh.receiveShadow = true;
  mesh.name = 'sea';
  return mesh;
}

// Rows of foam, one strip each, with an edge that is ragged in the texture.
function breakers() {
  const rand = mulberry(31);
  const map = canvasTex(1024, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const lace = (x) => h * (0.42 + 0.13 * Math.sin((x / w) * 25.13) + 0.09 * Math.sin((x / w) * 62.83 + 1) + 0.04 * Math.sin((x / w) * 150.8));
    for (let x = 0; x < w; x += 2) {
      const y = lace(x),
        g = c.createLinearGradient(0, y - 34, 0, h * 0.95);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.3, 'rgba(255,255,255,0.5)');
      g.addColorStop(0.72, 'rgba(255,255,255,1)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(x, y - 34, 2, h);
    }
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 500; i++) {
      c.beginPath();
      c.ellipse(rand() * w, rand() * h * 0.62, 2 + rand() * 8, 1.5 + rand() * 4, 0, 0, 7);
      c.fill();
    }
  }, { repeat: [1, 1] });
  const waves = [0, 1, 2].map((i) => {
    const n = 70,
      g = new THREE.PlaneGeometry(1, 1, n, 1),
      p = g.attributes.position,
      uv = g.attributes.uv;
    for (let k = 0; k < p.count; k++) {
      const x = WEST + (p.getX(k) + 0.5) * (EAST - 2.6 - WEST);
      p.setXYZ(k, x, 0, shoreline(x) - SURF_Z - p.getY(k) * 0.34);
      uv.setX(k, x / 6 + i * 0.37);
    }
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
    mesh.renderOrder = 1 + i;
    return mesh;
  });
  return {
    waves,
    roll(t) {
      waves.forEach((mesh, i) => {
        // each wave rises unseen, runs in, and sinks into the sand
        const k = (t * 0.085 + i / waves.length) % 1,
          z = SURF_Z - 1.35 * (1 - k) * (1 - k * 0.25) + 0.06;
        mesh.position.set(0, sealine(Math.min(SURF_Z, z)) + 0.02, z);
        mesh.scale.z = 0.45 + 0.7 * k;
        mesh.material.opacity = 0.95 * Math.min(1, k * 3) * Math.min(1, (1 - k) * 4);
      });
    },
  };
}

// ---------- yachts and gulls, each one instanced mesh ----------
const one = (b, material) => {
  const mesh = b.build().children[0];
  return new THREE.Mesh(mesh.geometry, material || mesh.material);
};
function instanced(b, n) {
  const { geometry } = one(b);
  const mesh = new THREE.InstancedMesh(geometry, MAT.matte, n);
  mesh.frustumCulled = false;
  return mesh;
}
function yacht() {
  const b = new Bake();
  b.add(G.lathe([[0, 0], [0.13, 0.02], [0.2, 0.1], [0.21, 0.14]], 12), '#ffffff', { scale: [1.75, 1, 0.55], to: '#fffaf0' });
  b.add(G.cyl(0.2, 0.2, 0.014, 12), '#c8905a', { at: [0, 0.14, 0], scale: [1.7, 1, 0.52] });
  b.add(G.box(0.62, 0.014, 0.19), '#2c5c9c', { at: [0, 0.075, 0], scale: [1, 1, 1] });
  b.add(G.box(0.24, 0.07, 0.12), '#ffffff', { at: [0.02, 0.18, 0] });
  b.add(G.box(0.16, 0.025, 0.125), '#2c3c50', { at: [0.02, 0.185, 0] });
  b.add(G.cyl(0.007, 0.01, 1.05, 5, { base: true }), '#d8d4cc', { at: [0.05, 0.14, 0] });
  // bellied sails, both sides drawn
  const sail = (pts, bulge) => {
    const g = new THREE.BufferGeometry(),
      P = [],
      [a, c, d] = pts,
      m = [(a[0] + c[0] + d[0]) / 3, (a[1] + c[1] + d[1]) / 3, bulge];
    for (const [p, q] of [[a, c], [c, d], [d, a]]) P.push(p[0], p[1], 0, q[0], q[1], 0, ...m, q[0], q[1], 0, p[0], p[1], 0, m[0], m[1], m[2] - 0.004);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    return g;
  };
  b.add(sail([[0.04, 0.24], [0.04, 1.16], [-0.36, 0.26]], 0.05), '#e8ecee', { to: '#ffffff' });
  b.add(sail([[0.06, 1.08], [0.07, 0.24], [0.37, 0.2]], 0.045), '#f4e8d0', { to: '#ffffff' });
  b.add(G.box(0.4, 0.012, 0.012), '#d8d4cc', { at: [-0.16, 0.24, 0] });
  b.add(G.box(0.05, 0.025, 0.004), '#d0202c', { at: [0.02, 1.2, 0] });
  for (const x of [-0.16, -0.24]) {
    b.add(G.cone(0.028, 0.09, 5), '#e0563c', { at: [x, 0.2, 0.02] });
    b.add(G.ico(0.02, 0), '#f0c8a0', { at: [x, 0.26, 0.02] });
  }
  return b;
}
// [x, z, reach, breadth, seconds, size, tint, start]
const FLEET = [
  [-5.4, -7.4, 1.0, 0.45, 70, 0.72, '#ffffff', 0.1],
  [-8.6, -10.2, 1.8, 0.6, 95, 0.8, '#ffffff', 0.4],
  [-6.2, -13.6, 1.9, 0.6, 120, 0.82, '#fff4e0', 0.75],
  [-12.8, -8.0, 1.6, 0.5, 88, 0.74, '#ffd9cc', 0.55],
  [-14.8, -14.2, 2.2, 0.7, 130, 0.9, '#ffffff', 0.2],
  [-19.6, -9.6, 1.8, 0.6, 100, 0.8, '#fff0b8', 0.85],
  [-2.5, -12.4, 0.9, 0.4, 90, 0.7, '#ffffff', 0.62],
];

export function sea() {
  const group = new THREE.Group(),
    water = sheet(),
    surf = breakers(),
    yachts = instanced(yacht(), FLEET.length),
    wings = new Bake();
  FLEET.forEach((f, i) => yachts.setColorAt(i, new THREE.Color(f[6])));
  for (const s of [-1, 1]) {
    const g = new THREE.BufferGeometry();
    const [a, c, d, e] = [[0, 0, 0.04], [s * 0.13, 0.05, 0.02], [s * 0.26, 0.012, -0.04], [0, 0, -0.04]];
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, c, e, c, d, e, c, a, e, d, c, e].flat(), 3));
    wings.add(g, '#ffffff');
  }
  wings.add(G.cone(0.02, 0.15, 5), '#f4f4f0', { rot: [Math.PI / 2, 0, 0] });
  const flock = 9,
    gulls = instanced(wings, flock);
  group.add(water, ...surf.waves, yachts, gulls);
  const o = new THREE.Object3D();
  return {
    group,
    update(t) {
      water.material.map.offset.set(t * 0.004, t * 0.011);
      surf.roll(t);
      FLEET.forEach(([x, z, reach, breadth, time, size, , start], i) => {
        // round the buoys, bows along the course
        const a = (t / time + start) * Math.PI * 2,
          w = z + breadth * Math.sin(a);
        o.position.set(x + reach * Math.cos(a), sealine(w) - 0.02, w);
        o.rotation.set(0.05 * Math.sin(t * 1.1 + i), Math.atan2(-breadth * Math.cos(a), -reach * Math.sin(a)), 0.05 * Math.sin(t * 0.9 + i * 2));
        o.scale.setScalar(size);
        o.updateMatrix();
        yachts.setMatrixAt(i, o.matrix);
      });
      yachts.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < flock; i++) {
        const a = t * (0.16 + 0.02 * (i % 3)) + i * 2.1,
          r = 1.3 + 0.35 * (i % 4);
        o.position.set(-6.3 - (i % 3) * 5 + r * Math.cos(a), 1.5 + 0.13 * i + 0.14 * Math.sin(t * 0.6 + i), -5.5 - (i % 2) * 2 + r * 0.7 * Math.sin(a));
        o.rotation.set(0, -a, 0.35);
        o.scale.set(0.8, 0.8 * (0.5 + 1.4 * Math.sin(t * 5 + i * 1.7)), 0.8);
        o.updateMatrix();
        gulls.setMatrixAt(i, o.matrix);
      }
      gulls.instanceMatrix.needsUpdate = true;
    },
  };
}
