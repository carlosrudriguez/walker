// The 3D stage: renderer, camera, lights, sky, and everything that moves.
// The simulation in world.js knows nothing about this; the stage reads the
// game state every frame and mirrors it.

import { THREE, MAT, canvasTex } from './kit.js';
import { buildGround, rowHeight, PAVE_H, FAR_Z } from './ground.js';
import * as fallback from './fallback.js';
import { CITY_GFX } from './cities/index.js';
import { COLS, ROWS, laneOffset, vehicleX, expressWarning } from '../world.js';

export const DEFAULT_ENV = {
  skyTop: '#4f9be0',
  skyBottom: '#d4e9f6',
  sun: { color: '#fff3dc', intensity: 3.0, dir: [-0.55, 1, 0.45] },
  hemi: { sky: '#d6e8ff', ground: '#9a8f80', intensity: 1.1 },
  fog: { color: '#d4e9f6', amount: 0.5 },
  exposure: 1.0,
  night: 0, // 0 day .. 1 night: headlights, lit windows
  wet: 0, // 0 dry .. 1 soaked: glossy road
  rain: 0, // 0 none .. 1 heavy
  ground: null, // colour of the ground behind the far pavement (defaults to the plaza colour)
};

const WALL_W = 96;
const WALL_H = 24;
const SKY_PX_W = 4096;
const SKY_PX_H = 1024;
const CAM_PITCH = (47 * Math.PI) / 180;
const CAM_FOV = 30;
// The camera always keeps this point (a landmark top) on screen.
export const TOP_Y = 5.4;
export const TOP_Z = -2.6;

// The model modules are loaded defensively: if one fails to load, or one of its
// factories throws, the plain stand-in from fallback.js is used instead.
const parts = { ...fallback };

export async function loadParts() {
  const wanted = {
    './vehicles.js': ['createVehicle'],
    './walker.js': ['createWalker'],
    './props.js': ['createSpot', 'createItem', 'createWarning'],
  };
  for (const [file, names] of Object.entries(wanted)) {
    try {
      const mod = await import(file);
      for (const name of names) {
        const real = mod[name];
        if (typeof real !== 'function') continue;
        parts[name] = (...args) => {
          try {
            return real(...args);
          } catch (err) {
            console.error(`${name} failed`, err);
            return fallback[name](...args);
          }
        };
      }
    } catch (err) {
      console.error(`${file} failed to load`, err);
    }
  }
}

export class Stage {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(CAM_FOV, 1, 1, 400);
    this.pmrem = new THREE.PMREMGenerator(this.renderer);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    this.sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -24;
    sc.right = 24;
    sc.top = 22;
    sc.bottom = -22;
    sc.near = 1;
    sc.far = 120;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 2.5;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.world = new THREE.Group(); // everything that belongs to the current city
    this.scene.add(this.world);
    this.game = null;
    this.env = DEFAULT_ENV;
    this.width = 1;
    this.height = 1;
    this.insets = { top: 0, bottom: 0 };
    this.shake = 0;
    this.camBase = new THREE.Vector3();
    this.visX = [-10, COLS + 10];
    this._v = new THREE.Vector3();
    this.viewOverride = null;
    this.quality = 1; // lowered automatically on slow devices
  }

  // ---------- building a city ----------

  setGame(game) {
    if (this.game === game) return;
    this.game = game;
    this.disposeWorld();
    const gfx = CITY_GFX[game.city.id] || {};
    const env = (this.env = mergeEnv(DEFAULT_ENV, gfx.env || {}));
    this.gfx = gfx;

    // sky wall, lights, fog, reflections
    this.scene.background = new THREE.Color(env.skyTop);
    const skyTex = canvasTex(SKY_PX_W, SKY_PX_H, (c, w, h) => {
      const g = c.createLinearGradient(0, h, 0, 0);
      g.addColorStop(0, env.skyBottom);
      g.addColorStop(0.62, env.skyTop);
      g.addColorStop(1, env.skyTop);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      if (gfx.backdrop) {
        const sx = (x) => ((x - (COLS / 2 - WALL_W / 2)) / WALL_W) * w;
        const sy = (y) => h - (y / WALL_H) * h;
        gfx.backdrop(c, { w, h, sx, sy, unit: w / WALL_W, env });
      }
    });
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(WALL_W, WALL_H),
      new THREE.MeshBasicMaterial({ map: skyTex, fog: false, toneMapped: false }),
    );
    wall.position.set(COLS / 2, WALL_H / 2, FAR_Z);
    this.world.add(wall);

    this.hemi.color.set(env.hemi.sky);
    this.hemi.groundColor.set(env.hemi.ground);
    this.hemi.intensity = env.hemi.intensity;
    this.sun.color.set(env.sun.color);
    this.sun.intensity = env.sun.intensity;
    const d = new THREE.Vector3(...env.sun.dir).normalize();
    this.sun.target.position.set(COLS / 2, 0, 2);
    this.sun.position.copy(this.sun.target.position).addScaledVector(d, 60);
    this.renderer.toneMappingExposure = env.exposure;

    const envTex = canvasTex(64, 32, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, env.skyTop);
      g.addColorStop(0.48, env.skyBottom);
      g.addColorStop(0.52, env.hemi.ground);
      g.addColorStop(1, env.hemi.ground);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    });
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    if (this.envRT) this.envRT.dispose();
    this.envRT = this.pmrem.fromEquirectangular(envTex);
    envTex.dispose();
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.55;

    this.world.add(buildGround(game, env));

    // the city's landmarks and street dressing
    this.cityPart = null;
    if (gfx.build) {
      try {
        this.cityPart = gfx.build({ game, env, city: game.city, theme: game.city.theme });
        if (this.cityPart && this.cityPart.object) this.world.add(this.cityPart.object);
      } catch (err) {
        console.error(`Building ${game.city.id} failed`, err);
        this.cityPart = null;
      }
    }

    // traffic: each vehicle gets a few copies so the pattern continues off-field
    this.traffic = [];
    for (const lane of game.lanes) {
      for (const v of lane.vehicles) {
        const copies = [];
        for (let i = 0; i < 4; i++) {
          const obj = parts.createVehicle(v, game.city.theme, env);
          obj.rotation.y = lane.dir > 0 ? 0 : Math.PI;
          obj.position.z = lane.row + 0.5;
          obj.visible = false;
          this.world.add(obj);
          copies.push(obj);
        }
        this.traffic.push({ lane, v, copies });
      }
    }

    this.spots = game.spots.map((spot) => {
      const s = parts.createSpot(game.city);
      s.object.position.set(spot.col + 0.5, PAVE_H, 0.5);
      this.world.add(s.object);
      return { spot, prop: s };
    });
    this.items = new Map();
    this.warnings = game.lanes.filter((l) => l.express).map((lane) => {
      const w = parts.createWarning();
      w.object.position.set(lane.dir > 0 ? -0.75 : COLS + 0.75, 0, lane.row + 0.5);
      this.world.add(w.object);
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(COLS + 60, 0.98),
        new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: 0, depthWrite: false }),
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(COLS / 2, 0.012, lane.row + 0.5);
      this.world.add(glow);
      return { lane, prop: w, glow };
    });
    this.walker = parts.createWalker();
    this.walker.object.visible = !game.demo;
    this.world.add(this.walker.object);

    if (env.rain > 0) this.makeRain(env.rain);
    this.fit();
  }

  disposeWorld() {
    this.world.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) {
        if (Object.values(MAT).includes(m)) continue;
        for (const k of ['map', 'emissiveMap', 'alphaMap', 'roughnessMap']) if (m[k]) m[k].dispose();
        m.dispose();
      }
    });
    this.world.clear();
    this.rain = null;
  }

  makeRain(amount) {
    const n = Math.round(900 * amount);
    const pos = new Float32Array(n * 6);
    this.rainSeeds = [];
    for (let i = 0; i < n; i++) this.rainSeeds.push([Math.random() * 44 - 15, Math.random() * 14, Math.random() * 30 - 12, 0.7 + Math.random() * 0.6]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xdfe8f0, transparent: true, opacity: 0.35 }));
    this.rain.frustumCulled = false;
    this.world.add(this.rain);
  }

  // ---------- camera ----------

  resize(width, height, insets) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (insets) this.insets = insets;
    this.applyPixelRatio();
    this.fit();
  }

  place(dist, tz) {
    const cam = this.camera;
    cam.position.set(COLS / 2, Math.sin(CAM_PITCH) * dist, tz + Math.cos(CAM_PITCH) * dist);
    cam.lookAt(COLS / 2, 0, tz);
    cam.updateMatrixWorld();
  }

  ndc(x, y, z) {
    return this._v.set(x, y, z).project(this.camera);
  }

  // Pull the camera in as far as possible while keeping the whole crossing,
  // the landmarks behind it and a strip of foreground on screen.
  fit() {
    const cam = this.camera;
    cam.aspect = this.width / this.height;
    cam.updateProjectionMatrix();
    if (this.viewOverride) {
      const o = this.viewOverride;
      cam.position.set(...o.pos);
      cam.lookAt(...o.look);
      cam.updateMatrixWorld();
      this.camBase.copy(cam.position);
      this.visX = [-30, COLS + 30];
      return;
    }
    const topLim = 1 - (2 * (this.insets.top + 8)) / this.height;
    const botLim = -1 + (2 * (this.insets.bottom + 6)) / this.height;
    const topY = (this.gfx && this.gfx.topY) || TOP_Y;
    // slide the view along z until the near kerb sits on the bottom limit
    const solveTz = (dist) => {
      let lo = -40;
      let hi = 60;
      for (let i = 0; i < 28; i++) {
        const mid = (lo + hi) / 2;
        this.place(dist, mid);
        if (this.ndc(COLS / 2, 0, ROWS + 0.8).y > botLim) hi = mid;
        else lo = mid;
      }
      return (lo + hi) / 2;
    };
    const fits = (dist) => {
      this.place(dist, solveTz(dist));
      const top = this.ndc(COLS / 2, topY, TOP_Z).y;
      const side = this.ndc(COLS + 0.55, 0, ROWS).x;
      return top <= topLim && side <= 0.985;
    };
    let lo = 8;
    let hi = 160;
    for (let i = 0; i < 26; i++) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) hi = mid;
      else lo = mid;
    }
    this.dist = hi;
    this.place(hi, solveTz(hi));
    this.camBase.copy(cam.position);
    this.scene.fog = new THREE.Fog(this.env.fog.color, hi * (1.25 - this.env.fog.amount * 0.5), hi * (4.2 - this.env.fog.amount * 2.6));
    // how far the traffic must be drawn either side of the crossing
    const p = this.ndc(COLS / 2, 0, 0);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(1, p.y), cam);
    const t = -ray.ray.origin.y / ray.ray.direction.y;
    const xr = ray.ray.origin.x + ray.ray.direction.x * t;
    const half = Math.max(COLS / 2 + 2, xr - COLS / 2) + 4;
    this.visX = [COLS / 2 - half, COLS / 2 + half];
  }

  // World position to CSS pixels, for the 2D effects layer.
  toScreen(x, y, z) {
    const v = this.ndc(x, y, z);
    return { x: (v.x * 0.5 + 0.5) * this.width, y: (-v.y * 0.5 + 0.5) * this.height };
  }

  // ---------- per frame ----------

  update(t, dt) {
    const game = this.game;
    if (!game) return;
    const [x0, x1] = this.visX;
    for (const tr of this.traffic) {
      const { lane, v, copies } = tr;
      const base = vehicleX(lane, v, laneOffset(lane, game.t));
      let used = 0;
      const kMin = Math.ceil((x0 - v.len - base) / lane.L);
      const kMax = Math.floor((x1 - base) / lane.L);
      for (let k = kMin; k <= kMax && used < copies.length; k++) {
        const obj = copies[used++];
        obj.visible = true;
        obj.position.x = base + k * lane.L + v.len / 2;
        if (obj.userData.update) obj.userData.update(t, lane.speed);
      }
      for (; used < copies.length; used++) copies[used].visible = false;
    }

    for (const s of this.spots) s.prop.update(t, s.spot.taken);

    for (const it of game.items) {
      if (!this.items.has(it)) {
        const prop = parts.createItem(it.kind, game.city);
        prop.object.position.set(it.col + 0.5, rowHeight(game, it.row), it.row + 0.5);
        this.world.add(prop.object);
        this.items.set(it, prop);
      }
    }
    for (const [it, prop] of this.items) {
      if (!game.items.includes(it)) {
        this.world.remove(prop.object);
        this.items.delete(it);
      } else {
        prop.update(t);
      }
    }

    for (const w of this.warnings) {
      const k = expressWarning(w.lane, game.t);
      w.prop.update(t, k);
      w.glow.material.opacity = k > 0 ? (0.1 + 0.14 * (0.5 + 0.5 * Math.sin(t * 22))) * k : 0;
    }

    const p = game.player;
    this.walker.object.visible = !game.demo;
    if (!game.demo) {
      const pos = game.playerPos();
      const yFrom = rowHeight(game, p.fr);
      const yTo = rowHeight(game, p.row);
      this.walker.update({
        t, dt,
        x: pos.x, z: pos.y, y: yFrom + (yTo - yFrom) * pos.k,
        k: pos.k, hopping: p.hop > 0, face: p.face,
        state: p.state, stateT: p.stateT, cause: p.cause, knock: p.knock,
        deadX: p.deadX, deadZ: p.deadY, deadY: rowHeight(game, p.row),
      });
    }

    if (this.cityPart && this.cityPart.update) this.cityPart.update(t, dt);

    if (this.rain) {
      const a = this.rain.geometry.attributes.position;
      for (let i = 0; i < this.rainSeeds.length; i++) {
        const s = this.rainSeeds[i];
        s[1] -= dt * 11 * s[3];
        if (s[1] < 0) s[1] += 14;
        a.setXYZ(i * 2, s[0], s[1], s[2]);
        a.setXYZ(i * 2 + 1, s[0] + 0.03, s[1] + 0.34, s[2]);
      }
      a.needsUpdate = true;
    }

    this.camera.position.copy(this.camBase);
    if (this.shake > 0) {
      const m = this.shake * this.shake * 0.35;
      this.camera.position.x += (Math.random() - 0.5) * m;
      this.camera.position.y += (Math.random() - 0.5) * m;
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
    this.watchFrameRate();
  }

  // If the device cannot keep up, render fewer pixels rather than drop frames.
  watchFrameRate() {
    const now = performance.now();
    const gap = now - (this.lastFrame || now);
    this.lastFrame = now;
    if (gap <= 0 || gap > 250) return; // first frame, or the tab was in the background
    this.frameAvg = this.frameAvg ? this.frameAvg * 0.95 + gap * 0.05 : gap;
    this.frameCount = (this.frameCount || 0) + 1;
    if (this.frameCount < 150) return;
    this.frameCount = 0;
    if (this.frameAvg > 25 && this.quality > 0.55) {
      this.quality = Math.max(0.55, this.quality * 0.8);
      this.applyPixelRatio();
    }
  }

  applyPixelRatio() {
    const small = Math.min(this.width, this.height) < 700;
    const base = Math.min(small ? 2 : 1.75, window.devicePixelRatio || 1);
    this.renderer.setPixelRatio(Math.max(0.6, base * this.quality));
    this.renderer.setSize(this.width, this.height, false);
  }
}

function mergeEnv(base, over) {
  const out = { ...base, ...over };
  out.sun = { ...base.sun, ...(over.sun || {}) };
  out.hemi = { ...base.hemi, ...(over.hemi || {}) };
  out.fog = { ...base.fog, ...(over.fog || {}) };
  if (!over.fog || !over.fog.color) out.fog.color = out.skyBottom;
  return out;
}
