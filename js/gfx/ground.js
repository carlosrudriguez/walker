// Builds the road itself: asphalt lanes, raised pavements and medians, kerbs,
// lane markings, hedges around the photo spots.

import { THREE, Bake, G, canvasTex, mulberry } from './kit.js';
import { COLS, ROWS } from '../world.js';

export const PAVE_H = 0.12; // pavements sit this far above the asphalt
export const X_MIN = -60;
export const X_MAX = COLS + 60;
export const FAR_Z = -7.5; // where the painted sky wall stands
export const NEAR_Z = ROWS + 40; // foreground pavement runs to here

export function rowHeight(game, row) {
  const r = game.rows[row];
  return r && r.kind === 'lane' ? 0 : PAVE_H;
}

// A flat quad on the ground with world-scaled UVs.
function quad(x0, x1, z0, z1, y, uv = 1) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array([x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0]);
  const nor = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]);
  const uvs = new Float32Array([x0 * uv, z0 * uv, x0 * uv, z1 * uv, x1 * uv, z1 * uv, x0 * uv, z0 * uv, x1 * uv, z1 * uv, x1 * uv, z0 * uv]);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return g;
}

function mergeQuads(list) {
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const size = name === 'uv' ? 2 : 3;
    const out = new Float32Array(list.length * 6 * size);
    list.forEach((q, i) => out.set(q.attributes[name].array, i * 6 * size));
    g.setAttribute(name, new THREE.BufferAttribute(out, size));
  }
  return g;
}

function shade(hex, k) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
}

function asphaltTex(color) {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    const rng = mulberry(5);
    for (let i = 0; i < 2600; i++) {
      const v = rng();
      c.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.02 + rng() * 0.05})` : `rgba(0,0,0,${0.04 + rng() * 0.1})`;
      c.fillRect(rng() * w, rng() * h, 1 + rng() * 2, 1 + rng() * 2);
    }
    // faint patches and cracks
    for (let i = 0; i < 5; i++) {
      c.fillStyle = `rgba(0,0,0,${0.03 + rng() * 0.04})`;
      c.fillRect(rng() * w, rng() * h, 30 + rng() * 60, 14 + rng() * 26);
    }
    c.strokeStyle = 'rgba(0,0,0,0.12)';
    c.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      let x = rng() * w;
      let y = rng() * h;
      c.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (rng() - 0.5) * 50;
        y += (rng() - 0.5) * 50;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  }, { repeat: [1, 1] });
}

function paveTex(color, line) {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    const rng = mulberry(9);
    const n = 4;
    const s = w / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const off = j % 2 ? s / 2 : 0;
        const v = (rng() - 0.5) * 0.08;
        c.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
        c.fillRect(i * s + off, j * s, s, s);
        if (off) c.fillRect(i * s + off - w, j * s, s, s);
      }
    }
    c.strokeStyle = line;
    c.lineWidth = 2;
    for (let j = 0; j <= n; j++) {
      c.beginPath();
      c.moveTo(0, j * s);
      c.lineTo(w, j * s);
      c.stroke();
      const off = j % 2 ? s / 2 : 0;
      for (let i = 0; i <= n; i++) {
        c.beginPath();
        c.moveTo(i * s + off, j * s);
        c.lineTo(i * s + off, (j + 1) * s);
        c.stroke();
      }
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = `rgba(0,0,0,${rng() * 0.05})`;
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, { repeat: [1, 1] });
}

function grassTex(color) {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    const rng = mulberry(13);
    for (let i = 0; i < 1800; i++) {
      const v = rng();
      c.strokeStyle = v > 0.5 ? `rgba(255,255,200,${0.05 + rng() * 0.1})` : `rgba(0,50,0,${0.06 + rng() * 0.14})`;
      c.lineWidth = 1.5;
      const x = rng() * w;
      const y = rng() * h;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (rng() - 0.5) * 4, y - 3 - rng() * 5);
      c.stroke();
    }
  }, { repeat: [1, 1] });
}

function decalTex(kind) {
  return canvasTex(256, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = 'rgba(255,255,255,0.9)';
    if (kind === 'bus') {
      c.font = '900 92px system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('BUS', w / 2, h / 2 + 6);
      return;
    }
    c.lineWidth = 9;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.arc(74, 84, 28, 0, Math.PI * 2);
    c.moveTo(210, 84);
    c.arc(182, 84, 28, 0, Math.PI * 2);
    c.moveTo(74, 84);
    c.lineTo(108, 36);
    c.lineTo(160, 36);
    c.lineTo(182, 84);
    c.moveTo(108, 36);
    c.lineTo(128, 84);
    c.lineTo(74, 84);
    c.moveTo(152, 22);
    c.lineTo(170, 22);
    c.stroke();
  });
}

function arrowGeo(x, z, dir, y) {
  const s = new THREE.Shape();
  const pts = [[-0.32, -0.045], [0.08, -0.045], [0.08, -0.14], [0.34, 0], [0.08, 0.14], [0.08, 0.045], [-0.32, 0.045]];
  pts.forEach(([px, pz], i) => (i ? s.lineTo(px * dir, pz) : s.moveTo(px * dir, pz)));
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  g.translate(x, y, z);
  return g;
}

export function buildGround(game, env) {
  const city = game.city;
  const th = city.theme;
  const group = new THREE.Group();
  const wet = env.wet || 0;
  const surfaces = { road: [], bike: [], bus: [], pave: [], grass: [], plaza: [] };
  const b = new Bake();
  const decals = { bike: [], bus: [] };
  const kerb = '#e9e3d6';
  const kerbSide = '#bdb6a6';
  const line = '#f2f0e8';
  const yLine = 0.006;

  for (let row = 0; row < ROWS; row++) {
    const r = game.rows[row];
    const z0 = row;
    const z1 = row + 1;
    const above = row > 0 ? game.rows[row - 1] : null;
    const below = row < ROWS - 1 ? game.rows[row + 1] : null;
    if (r.kind === 'lane') {
      const lane = r.lane;
      surfaces[lane.surface === 'bike' ? 'bike' : lane.surface === 'bus' ? 'bus' : 'road'].push(quad(X_MIN, X_MAX, z0, z1, 0, 0.5));
      if (above && above.kind === 'lane') {
        if (above.lane.dir === lane.dir) {
          for (let x = X_MIN; x < X_MAX; x += 0.74) b.add(quad(x, x + 0.4, z0 - 0.025, z0 + 0.025, yLine), line);
        } else {
          b.add(quad(X_MIN, X_MAX, z0 - 0.065, z0 - 0.025, yLine), '#e8c94f');
          b.add(quad(X_MIN, X_MAX, z0 + 0.025, z0 + 0.065, yLine), '#e8c94f');
        }
      }
      // dotted edge of the crossing
      for (const x of [0, COLS]) {
        for (let z = z0 + 0.08; z < z1; z += 0.25) b.add(quad(x - 0.03, x + 0.03, z, z + 0.1, yLine), '#d9d6cc');
      }
      if (lane.surface === 'bike' || lane.surface === 'bus') {
        for (let x = -12.5; x < COLS + 14; x += 5) decals[lane.surface].push(quad(x - 0.42, x + 0.42, z0 + 0.29, z1 - 0.29, yLine + 0.002));
      } else if (lane.express) {
        for (let x = X_MIN; x < X_MAX; x += 1) {
          b.add(quad(x, x + 0.5, z0 + 0.05, z0 + 0.13, yLine), '#f2c230');
          b.add(quad(x + 0.5, x + 1, z1 - 0.13, z1 - 0.05, yLine), '#f2c230');
        }
      } else {
        for (let x = -14.5; x < COLS + 16; x += 6) b.add(arrowGeo(x, z0 + 0.5, lane.dir, yLine), '#c9c7c0');
      }
      continue;
    }
    // raised pavement, median or plaza
    const style = r.kind === 'goal' ? 'plaza' : r.kind === 'safe' && r.style === 'grass' ? 'grass' : 'pave';
    const nearEdge = r.kind === 'start' ? NEAR_Z : z1;
    const inset = style === 'grass' ? 0.1 : 0;
    surfaces[style].push(quad(X_MIN, X_MAX, z0 + inset, nearEdge - (r.kind === 'start' ? 0 : inset), PAVE_H, 0.5));
    if (style === 'grass') {
      b.add(quad(X_MIN, X_MAX, z0, z0 + inset, PAVE_H), kerb);
      b.add(quad(X_MIN, X_MAX, z1 - inset, z1, PAVE_H), kerb);
    }
    // kerb faces
    if (above && above.kind === 'lane') {
      b.add(G.box(X_MAX - X_MIN, PAVE_H, 0.02), kerbSide, { at: [(X_MIN + X_MAX) / 2, PAVE_H / 2, z0 + 0.01] });
      if (style !== 'grass') b.add(quad(X_MIN, X_MAX, z0, z0 + 0.09, PAVE_H + 0.001), kerb);
    }
    if (below && below.kind === 'lane') {
      b.add(G.box(X_MAX - X_MIN, PAVE_H, 0.02), kerbSide, { at: [(X_MIN + X_MAX) / 2, PAVE_H / 2, z1 - 0.01] });
      if (style !== 'grass') b.add(quad(X_MIN, X_MAX, z1 - 0.09, z1, PAVE_H + 0.001), kerb);
    }
    if (r.kind === 'goal') {
      // hedges fence off everything except the photo spots
      const open = new Set(game.spots.map((s) => s.col));
      const rng = mulberry(city.seed);
      let start = null;
      for (let c = -6; c <= COLS + 6; c++) {
        const blocked = c < COLS + 6 && !open.has(c);
        if (blocked && start === null) start = c;
        if (!blocked && start !== null) {
          const w = c - start - 0.16;
          const cx = (start + c) / 2;
          b.add(G.rbox(w, 0.46, 0.62, 0.16, { base: true }), '#2f6a36', { at: [cx, PAVE_H, 0.5], to: '#5fa850' });
          for (let i = 0; i < w * 5; i++) {
            const fc = rng() > 0.6 ? city.stamp : rng() > 0.5 ? '#fff6c8' : '#ffffff';
            b.add(G.ico(0.035, 0), fc, {
              at: [cx - w / 2 + 0.15 + rng() * (w - 0.3), PAVE_H + 0.44 + rng() * 0.03, 0.26 + rng() * 0.48],
              mat: 'flat',
            });
          }
          start = null;
        }
      }
    }
  }

  // ground beyond the far pavement, up to the sky wall
  const far = new THREE.Mesh(
    quad(X_MIN - 40, X_MAX + 40, FAR_Z - 2, 0, PAVE_H - 0.002, 0.5),
    new THREE.MeshStandardMaterial({ color: env.ground || th.plaza, roughness: 0.95 }),
  );
  far.receiveShadow = true;
  group.add(far);

  const mats = {
    road: new THREE.MeshStandardMaterial({ map: asphaltTex(th.road), roughness: 0.92 - wet * 0.72, metalness: wet * 0.25 }),
    bike: new THREE.MeshStandardMaterial({ map: asphaltTex('#3f6c9c'), roughness: 0.9 - wet * 0.7, metalness: wet * 0.25 }),
    bus: new THREE.MeshStandardMaterial({ map: asphaltTex('#8a4d46'), roughness: 0.9 - wet * 0.7, metalness: wet * 0.25 }),
    pave: new THREE.MeshStandardMaterial({ map: paveTex(th.pave, shade(th.pave, 0.84)), roughness: 0.95 - wet * 0.5 }),
    plaza: new THREE.MeshStandardMaterial({ map: paveTex(th.plaza, shade(th.plaza, 0.86)), roughness: 0.95 - wet * 0.5 }),
    grass: new THREE.MeshStandardMaterial({ map: grassTex(th.grass), roughness: 1 }),
  };
  for (const [name, list] of Object.entries(surfaces)) {
    if (!list.length) continue;
    const mesh = new THREE.Mesh(mergeQuads(list), mats[name]);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  for (const [name, list] of Object.entries(decals)) {
    if (!list.length) continue;
    // decal UVs: one full texture per quad
    const g = mergeQuads(list);
    const uv = g.attributes.uv;
    for (let i = 0; i < list.length; i++) {
      const base = i * 6;
      const set = [[0, 1], [0, 0], [1, 0], [0, 1], [1, 0], [1, 1]];
      set.forEach(([u, v], k) => uv.setXY(base + k, u, v));
    }
    const mesh = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ map: decalTex(name), transparent: true, opacity: 0.55, roughness: 0.9, depthWrite: false }),
    );
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  const details = b.build({ castShadow: true });
  group.add(details);
  return group;
}
