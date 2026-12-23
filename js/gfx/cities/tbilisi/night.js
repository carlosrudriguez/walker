/**
 * Tbilisi's lamplight. Every lamp and floodlight is registered once in a Night;
 * kindle() then works out how much of that light falls on each vertex of the
 * finished skyline and lets the ordinary materials glow by that amount, so stone,
 * leaves, streets and people all brighten near a lamp at no cost per frame. The
 * visible halos and the pools on the ground are one instanced mesh.
 * Uses kit.js; the models live in the other files of this folder.
 */
import { THREE, G, canvasTex, col } from '../../kit.js';

export const AMBER = '#ffa848';

export class Night {
  constructor() {
    this.lamps = [];
    this.marks = [];
    this.frame = new THREE.Matrix4();
  }

  // A light at a point: how bright it is, and how far it reaches.
  lamp(x, y, z, reach = 1.6, power = 1, colour = AMBER) {
    const at = new THREE.Vector3(x, y, z).applyMatrix4(this.frame),
      c = col(colour);
    this.lamps.push([at.x, at.y, at.z, reach * this.frame.getMaxScaleOnAxis(), c.r * power, c.g * power, c.b * power]);
  }

  // A glow in the air round a lamp, facing the viewer.
  halo(x, y, z, size, colour = AMBER, k = 0.6) {
    this.mark(x, y, z, size, size, colour, k, false);
  }

  // A pool of light lying on the ground.
  pool(x, y, z, w, d, colour = AMBER, k = 0.45) {
    this.mark(x, y, z, w, d, colour, k, true);
  }

  mark(x, y, z, w, h, colour, k, flat) {
    const at = new THREE.Vector3(x, y, z).applyMatrix4(this.frame),
      s = this.frame.getMaxScaleOnAxis();
    this.marks.push([at, w * s, h * s, col(colour).clone().multiplyScalar(k), flat]);
  }

  glow() {
    const map = canvasTex(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, '#ffffffff');
      g.addColorStop(0.2, '#ffffff80');
      g.addColorStop(0.55, '#ffffff24');
      g.addColorStop(1, '#ffffff00');
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    });
    const mesh = new THREE.InstancedMesh(
      G.plane(1, 1),
      new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }),
      this.marks.length
    );
    const spot = new THREE.Object3D();
    this.marks.forEach(([at, w, h, colour, flat], i) => {
      spot.position.copy(at);
      spot.rotation.x = flat ? -Math.PI / 2 : 0;
      spot.scale.set(w, h, 1);
      spot.updateMatrix();
      mesh.setMatrixAt(i, spot.matrix);
      mesh.setColorAt(i, colour);
    });
    mesh.name = 'lamplight';
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    return mesh;
  }
}

// Build a part in its own frame, with its lamps: place(b, night, { at, rot, scale }, (p, n) => ...).
export function place(b, night, o, draw) {
  const { at = [0, 0, 0], rot = [0, 0, 0], scale = 1 } = o,
    before = night.frame.clone(),
    s = typeof scale === 'number' ? [scale, scale, scale] : scale;
  night.frame.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...s)));
  b.sub(o, (p) => draw(p, night));
  night.frame.copy(before);
}

function lamplit(material) {
  const m = material.clone();
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute vec3 lamp;\nvarying vec3 vLamp;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvLamp = lamp;');
    shader.fragmentShader = 'varying vec3 vLamp;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vLamp * diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'tbilisi-lamplit';
  return m;
}

// Light the still models with the lamps. Surfaces turned away from a lamp stay
// dark; unlit parts (windows, bulbs) are left as they are.
const cellKey = (i, k) => i * 1024 + k;
export function kindle(meshes, night) {
  const cells = new Map();
  for (const lamp of night.lamps) {
    const [x, , z, reach] = lamp;
    for (let i = Math.floor(x - reach); i <= Math.floor(x + reach); i++)
      for (let k = Math.floor(z - reach); k <= Math.floor(z + reach); k++) {
        const key = cellKey(i, k);
        (cells.get(key) || cells.set(key, []).get(key)).push(lamp);
      }
  }
  for (const mesh of meshes) {
    if (mesh.material.isMeshBasicMaterial) continue;
    const p = mesh.geometry.attributes.position.array,
      n = mesh.geometry.attributes.normal.array,
      out = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) {
      const near = cells.get(cellKey(Math.floor(p[i]), Math.floor(p[i + 2])));
      if (!near) continue;
      for (let q = 0; q < near.length; q++) {
        const lamp = near[q],
          reach = lamp[3],
          u = lamp[0] - p[i],
          v = lamp[1] - p[i + 1],
          w = lamp[2] - p[i + 2],
          d2 = (u * u + v * v + w * w) / (reach * reach);
        if (d2 >= 1) continue;
        const d = Math.sqrt(d2) * reach || 1e-3,
          facing = (u * n[i] + v * n[i + 1] + w * n[i + 2]) / d;
        const k = ((1 - d2) * (1 - d2) * Math.max(0, facing * 0.85 + 0.15)) / (1 + 3 * d2);
        out[i] += lamp[4] * k;
        out[i + 1] += lamp[5] * k;
        out[i + 2] += lamp[6] * k;
      }
    }
    mesh.geometry.setAttribute('lamp', new THREE.BufferAttribute(out, 3));
    mesh.material = lamplit(mesh.material);
  }
}
