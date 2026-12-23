// The 3D stage: renderer, camera, lights, sky, and everything that moves.
// The simulation in world.js knows nothing about this; the stage reads the
// game state every frame and mirrors it.

import { language } from '../i18n.js';
import { THREE, MAT, Bake, canvasTex } from './kit.js';
import { buildGround, cellTop, deckY, FAR_Z, PAVE_H, sceneX, pruneTextures } from './ground.js';
import * as fallback from './fallback.js';
import { CITY_GFX } from './cities/index.js';
import { CENTER, MIN_HALF, streamOffset, vehiclePose, expressWarning } from '../world.js';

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
  water: null, // colour of rivers and docks in the playing field
};

// A vehicle model's body in its own frame (x along travel, z across), measured
// before it is placed. Ground decals (shadow, headlight pool, police flash) draw
// with renderOrder 1 and are left out: a headlight pool reaches over a metre
// ahead, and pick-ups would fall before the bumper reached them.
function bodyBounds(obj) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3();
  obj.traverse((m) => {
    if (m.isMesh && m.renderOrder !== 1) box.expandByObject(m);
  });
  return box;
}

const WALL_W = 96;
const WALL_H = 24;
const SKY_PX_W = 4096;
const SKY_PX_H = 1024;
const CAM_PITCH = (47 * Math.PI) / 180;
const CAM_FOV = 30;
// The landmark band leans back by this much about the far
// kerb, so the camera sees it from 17° above the horizon instead of 47°.
const FRONT_TILT = (30 * Math.PI) / 180;
// The camera always keeps this point (a landmark top) on screen.
export const TOP_Y = 5.4;
export const TOP_Z = -2.6;
const CX = 6.5; // scene x of the middle of the field
const ROW_D_MAX = 1.7; // on tall screens rows are stretched at most this much
// On upright screens the skyline is as large as fits below the HUD: this height
// and depth in the landmark band is that of its tallest landmarks.
const TALLEST = { y: 5.75, z: -3 };
const SKYLINE_MAX = 1.2;

// The model modules are loaded defensively: if one fails to load, or one of its
// factories throws, the plain stand-in from fallback.js is used instead.
const parts = { ...fallback };
const PLAIN = {}; // the art of a city whose module failed to load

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
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 2.5;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.band = new THREE.Group(); // sky wall and landmark band of the current city
    this.scene.add(this.band);
    this.world = new THREE.Group(); // the playing field and everything on it; rebuilt when the screen changes shape
    this.scene.add(this.world);
    this.bandCity = null;
    this.sunDir = new THREE.Vector3(-0.5, 1, 0.4).normalize();
    this.game = null;
    this.env = DEFAULT_ENV;
    this.width = 1;
    this.height = 1;
    this.insets = { top: 0, bottom: 0 };
    this.shake = 0;
    this.camBase = new THREE.Vector3();
    this.view = { d: 1, R: 12, half: [] };
    this._v = new THREE.Vector3();
    this._v2 = new THREE.Vector2();
    this._m = new THREE.Matrix4();
    this._ray = new THREE.Raycaster();
    this._pose = {}; // reused for every vehicle every frame
    this.span = { x0: -20, x1: 33, z0: FAR_Z, z1: 16 };
    this.viewOverride = null;
    this.quality = 1; // lowered automatically on slow devices
    this.drawn = false; // whether the current game has had its first frame
    // A phone may drop the WebGL context and give it back. three.js uploads the
    // models and pictures again (its own listener runs first), but the reflections
    // were drawn on the graphics card and must be drawn again.
    canvas.addEventListener('webglcontextrestored', () => {
      this.pmrem = new THREE.PMREMGenerator(this.renderer);
      if (this.game) this.reflect();
    });
  }

  // ---------- building a city ----------

  setCharacter(character) {
    this.character = character;
    if (!this.game || this.game.team || this.game.demo) return;
    const old = this.walkers[0].object;
    this.world.remove(old);
    this.retire(old);
    this.walkers[0] = parts.createWalker(character);
    this.world.add(this.walkers[0].object);
  }

  setGame(game) {
    const gfx = CITY_GFX[game.city.id] || PLAIN;
    const signsChanged = this.bandLanguage !== language.locale
      && (gfx.localisedSigns || game.rows.some(row => row.lane?.surface === 'bus'));
    if (this.game === game && !signsChanged) return;
    this.game = game;
    this.drawn = false;
    // The old scene is freed only after the new one has drawn its first frame,
    // keeping whatever the two share (cached models, materials, textures and
    // their shader programs) on the graphics card.
    this.retire(this.world);
    this.rain = null;
    this.featureParts = null;
    const view0 = game.view.d ? game.view : { ...game.view, d: 1, R: game.R };
    // The sky, the light and the landmark band belong to the city, not to the
    // shape of the field, so they are built once and kept while the city stays,
    // unless its art had failed to load and is here now.
    // Some cities also stand differently on upright screens.
    const turned = gfx.upright?.rearranged && this.bandUpright !== this.upright;
    const newCity = this.bandCity !== game.city.id || this.gfx !== gfx || turned;
    this.gfx = gfx;
    // Only the field has translated words, so a change of language keeps the band.
    if (newCity) this.buildBand(game, gfx);
    this.bandLanguage = language.locale;
    const env = this.env;
    this.sun.target.position.set(CX, 0, (view0.R * view0.d) / 2);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 60);

    const view = (this.view = game.view.d ? game.view : { ...game.view, d: 1, R: game.R });
    const d = view.d;
    const X = sceneX;
    const Z = (z) => z * d;

    // what a city's art module is told about the field
    const ctx = {
      game, env, city: game.city, theme: game.city.theme,
      field: {
        d, rows: game.R, half: game.half, near: game.near,
        x: (col) => X(col + 0.5), // scene x of the centre of a column
        z: (row) => Z(row + 0.5), // scene z of the centre of a row
        x0: X(CENTER - game.near), x1: X(CENTER + game.near + 1), // playable width at the near row
        z1: Z(game.R), // the bottom edge of the field
      },
    };
    // footprint of a feature in scene units, and one baker shared by all the
    // city's field art, so that many small models cost only a few draw calls
    ctx.box = (f) => ({ x0: X(f.c0), x1: X(f.c1 + 1), z0: Z(f.r0), z1: Z(f.r1 + 1) });
    ctx.bake = new Bake();
    // a city may supply its own model for any named feature; the plain one is then left out
    const skip = new Set();
    if (gfx.feature) {
      for (const f of game.features) {
        try {
          const obj = gfx.feature(f, ctx.box(f), ctx);
          if (obj) {
            // `true` means "I drew it into ctx.bake"
            if (obj !== true) this.world.add(obj.object || obj);
            if (obj.update) (this.featureParts || (this.featureParts = [])).push(obj);
            skip.add(f.id);
          }
        } catch (err) {
          console.error(`Feature ${f.id} failed`, err);
        }
      }
    }
    this.world.add(buildGround(game, env, view, skip, gfx.plain || {}));

    // the city's own detail for the field (paint, manholes, things on cells the walker cannot use)
    this.fieldPart = null;
    if (gfx.field) {
      try {
        this.fieldPart = gfx.field(ctx);
        if (this.fieldPart && this.fieldPart.object) this.world.add(this.fieldPart.object);
      } catch (err) {
        console.error(`Field art for ${game.city.id} failed`, err);
        this.fieldPart = null;
      }
    }
    this.world.add(ctx.bake.build());

    // traffic: enough copies of every vehicle to carry its stream across the whole view
    this.fit();
    const deckOf = new Map();
    for (const f of game.features) if (f.type === 'deck') for (const st of f.streams) deckOf.set(st, f);
    this.traffic = [];
    for (const st of game.streams) {
      const range = this.streamRange(st);
      const copiesNeeded = Math.ceil((range[1] - range[0] + 5) / st.L) + 1;
      for (const v of st.vehicles) {
        const copies = [];
        let box = null; // the model's bounds in its own frame, for knocking over pick-ups
        for (let i = 0; i < copiesNeeded; i++) {
          const obj = parts.createVehicle(v, game.city.theme, env);
          if (!box) box = bodyBounds(obj);
          obj.visible = false;
          this.world.add(obj);
          copies.push(obj);
        }
        this.traffic.push({ st, v, copies, range, deck: deckOf.get(st) || null, box });
      }
    }

    this.spots = game.spots.map((spot) => {
      const sp = parts.createSpot(game.city);
      sp.object.position.set(X(spot.col + 0.5), cellTop(game, spot.col, spot.row), Z(spot.row + 0.5));
      this.world.add(sp.object);
      return { spot, prop: sp };
    });
    this.items = new Map();
    this._push = { x: 0, z: 0 };
    this.warnings = game.streams.filter((st) => st.express && st.row >= 0).map((st) => {
      const w = parts.createWarning();
      const h = game.half[st.row];
      w.object.position.set(X(st.dir > 0 ? CENTER - h - 0.25 : CENTER + h + 1.25), 0, Z(st.row + 0.5));
      this.world.add(w.object);
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(140, d * 0.98),
        new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: 0, depthWrite: false }),
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(6.5, 0.012, Z(st.row + 0.5));
      this.world.add(glow);
      return { st, prop: w, glow, s0: CENTER - h - 1, s1: CENTER + h + 2 };
    });
    this.walkers = game.team
      ? game.team.players.map((p, i) => parts.createWalker(p.character, i))
      : [parts.createWalker(this.character)];
    for (const walker of this.walkers) {
      walker.object.visible = !game.demo;
      this.world.add(walker.object);
    }
    if (game.team) {
      this.labels = [];
      this.stops = new THREE.Group();
      // Two draw calls even on wide fields and in Rome's winding alleys.
      const tile = new THREE.Object3D();
      tile.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
      for (const [colour, size, lift] of [[0x352647, 0.4, 0.015], [0xffc028, 0.29, 0.024]]) {
        const marks = new THREE.InstancedMesh(
          new THREE.PlaneGeometry(size, size),
          new THREE.MeshBasicMaterial({ color: colour, toneMapped: false }),
          game.team.stops.length,
        );
        game.team.stops.forEach(({ col, row }, i) => {
          tile.position.set(X(col + 0.5), cellTop(game, col, row) + lift, Z(row + 0.5));
          tile.updateMatrix();
          marks.setMatrixAt(i, tile.matrix);
        });
        this.stops.add(marks);
      }
      this.world.add(this.stops);
    }

    if (env.rain > 0) this.makeRain(env.rain);

    // On a new city, unused ground textures go too, when the old scene is freed.
    if (newCity) this.pruneDue = true;
    // Building stalls a frame or two: do not count that against the device.
    this.lastFrame = 0;
    this.frameAvg = 0;
    this.frameCount = 0;
  }

  // Take a group's contents out of the scene, to be freed by releaseRetired().
  retire(group) {
    (this.retired || (this.retired = [])).push(...group.children);
    group.clear();
  }

  // Free the graphics memory of retired objects, except what is still in use.
  releaseRetired() {
    if (!this.retired) return;
    const live = inUse(this.scene);
    for (const root of this.retired) release(root, live);
    this.retired = null;
    if (this.pruneDue) pruneTextures(live);
    this.pruneDue = false;
  }

  // Sky wall, light, fog, reflections and the city's landmark band.
  buildBand(game, gfx) {
    this.retire(this.band);
    this.bandCity = game.city.id;
    this.bandUpright = this.upright;
    const env = (this.env = mergeEnv(DEFAULT_ENV, gfx.env || {}));
    this.scene.background = new THREE.Color(env.skyTop);
    const skyTex = canvasTex(SKY_PX_W, SKY_PX_H, (c, w, h) => {
      const g = c.createLinearGradient(0, h, 0, 0);
      g.addColorStop(0, env.skyBottom);
      g.addColorStop(0.62, env.skyTop);
      g.addColorStop(1, env.skyTop);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      if (gfx.backdrop) {
        const sx = (x) => ((x - (CX - WALL_W / 2)) / WALL_W) * w;
        const sy = (y) => h - (y / WALL_H) * h;
        gfx.backdrop(c, { w, h, sx, sy, unit: w / WALL_W, env });
      }
    });
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(WALL_W, WALL_H),
      new THREE.MeshBasicMaterial({ map: skyTex, fog: false, toneMapped: false }),
    );
    const wallZ = gfx.wallZ || FAR_Z;
    wall.position.set(CX, WALL_H / 2, wallZ);
    this.band.add(wall);
    // the ground from the far pavement to the wall
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(WALL_W * 1.5, 2 - wallZ),
      new THREE.MeshStandardMaterial({ color: env.ground || game.city.theme.plaza, roughness: 0.95 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(CX, PAVE_H - 0.002, wallZ / 2 - 1);
    ground.receiveShadow = true;
    this.band.add(ground);

    this.hemi.color.set(env.hemi.sky);
    this.hemi.groundColor.set(env.hemi.ground);
    this.hemi.intensity = env.hemi.intensity;
    this.sun.color.set(env.sun.color);
    this.sun.intensity = env.sun.intensity;
    this.sunDir = new THREE.Vector3(...env.sun.dir).normalize();
    this.renderer.toneMappingExposure = env.exposure;

    this.reflect();

    this.cityPart = null;
    if (gfx.build) {
      try {
        this.cityPart = gfx.build({ game, env, city: game.city, theme: game.city.theme, upright: this.upright });
        if (this.cityPart && this.cityPart.object) this.band.add(this.cityPart.object);
      } catch (err) {
        console.error(`Building ${game.city.id} failed`, err);
        this.cityPart = null;
      }
    }
  }

  // What shiny surfaces reflect: the city's sky above, its ground below.
  reflect() {
    const env = this.env;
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

  get upright() {
    return this.height > this.width;
  }

  resize(width, height, insets) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (insets) this.insets = insets;
    this.applyPixelRatio();
    this.fit();
    // A new size clears the canvas after this frame was drawn: draw it again,
    // or the picture goes black while the window is being resized. Not before the
    // first frame of a city: its moving parts are not in place until update().
    if (this.drawn) this.renderer.render(this.scene, this.camera);
  }

  place(dist, tz) {
    const cam = this.camera;
    cam.position.set(CX, Math.sin(CAM_PITCH) * dist, tz + Math.cos(CAM_PITCH) * dist);
    cam.lookAt(CX, 0, tz);
    cam.updateMatrixWorld();
  }

  ndc(x, y, z) {
    return this._v.set(x, y, z).project(this.camera);
  }

  // Half the width of ground visible at scene depth z, with the camera as placed.
  halfWidthAt(z) {
    const y = this.ndc(CX, 0, z).y;
    this._ray.setFromCamera(this._v2.set(1, y), this.camera);
    const o = this._ray.ray.origin;
    const dir = this._ray.ray.direction;
    return o.x + dir.x * (-o.y / dir.y) - CX;
  }

  // Slide the view along z until the near edge of the field sits on the bottom of the screen.
  anchor(dist, zNear) {
    const botLim = -1 + (2 * this.insets.bottom) / this.height;
    let lo = -60;
    let hi = 120;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      this.place(dist, mid);
      if (this.ndc(CX, 0, zNear).y > botLim) hi = mid;
      else lo = mid;
    }
    this.place(dist, (lo + hi) / 2);
  }

  // The lower edge of the HUD and `gap` pixels more, in the units of ndc().
  hudLine(gap) {
    return 1 - (2 * (this.insets.top + gap)) / this.height;
  }

  // Closest camera at which the field reaches the bottom of the screen and the
  // landmarks still fit under the HUD.
  distToFill(zNear) {
    const topLim = this.hudLine(8);
    let lo = 6;
    let hi = 240;
    for (let i = 0; i < 28; i++) {
      const mid = (lo + hi) / 2;
      this.anchor(mid, zNear);
      if (this.ndc(CX, TOP_Y, TOP_Z).y <= topLim) hi = mid;
      else lo = mid;
    }
    return hi;
  }

  // Closest camera at which `need` units either side of the centre show at the near edge.
  distForWidth(zNear, need) {
    let lo = 6;
    let hi = 400;
    for (let i = 0; i < 28; i++) {
      const mid = (lo + hi) / 2;
      this.anchor(mid, zNear);
      if (this.halfWidthAt(zNear) >= need) hi = mid;
      else lo = mid;
    }
    return hi;
  }

  // Works out the playing field for this screen: how deep a row is (`d`) and
  // how many columns either side of the centre are visible, and so playable,
  // in each row. The field always reaches the bottom and both sides of the
  // screen; the landmarks take the band above it.
  viewFor(R) {
    const cam = this.camera;
    cam.aspect = this.width / this.height;
    cam.updateProjectionMatrix();
    const need = MIN_HALF + 0.5 + 0.06;
    let d = 1;
    let dist = this.distToFill(R * d);
    this.anchor(dist, R * d);
    if (this.halfWidthAt(R * d) < need) {
      // A tall screen: fix the width at the narrowest field, then deepen the rows
      // for as long as a landmark at full size still fits under the HUD.
      const fits = (dd) => {
        dist = this.distForWidth(R * dd, need);
        this.anchor(dist, R * dd);
        return this.ndc(CX, TOP_Y, TOP_Z).y <= this.hudLine(8);
      };
      if (fits(1)) {
        let lo = 1;
        let hi = ROW_D_MAX;
        for (let i = 0; i < 18; i++) {
          const mid = (lo + hi) / 2;
          if (fits(mid)) lo = mid;
          else hi = mid;
        }
        d = lo;
      }
      fits(d);
    }
    const half = [];
    for (let r = 0; r < R; r++) {
      const hw = this.halfWidthAt((r + 1) * d);
      half.push(Math.max(MIN_HALF, Math.min(28, Math.floor(hw - 0.5 - 0.02))));
    }
    const view = { R, d, dist, half };
    this.fit();
    return view;
  }

  // Point the camera at the current game's field.
  fit() {
    const cam = this.camera;
    cam.aspect = this.width / this.height;
    cam.updateProjectionMatrix();
    const view = this.view;
    if (this.viewOverride) {
      const o = this.viewOverride;
      cam.position.set(...o.pos);
      cam.lookAt(...o.look);
      cam.updateMatrixWorld();
      this.camBase.copy(cam.position);
      this.frameBand(1);
      this.span = { x0: CX - 34, x1: CX + 34, z0: FAR_Z, z1: view.R * view.d + 4 };
      this.fitShadow();
      return;
    }
    const zNear = view.R * view.d;
    const dist = view.dist || this.distToFill(zNear);
    this.dist = dist;
    this.anchor(dist, zNear);
    this.camBase.copy(cam.position);
    this.frameSkyline();
    const fog = this.env.fog;
    this.scene.fog = new THREE.Fog(fog.color, dist * (1.25 - fog.amount * 0.5), dist * (4.2 - fog.amount * 2.6));
    // the stretch of ground on screen, for drawing traffic and fitting the shadows
    const hw = this.halfWidthAt(FAR_Z) + 3;
    this.span = { x0: CX - hw, x1: CX + hw, z0: FAR_Z, z1: zNear + 2 };
    this.fitShadow();
  }

  // Size the skyline for this screen. A city names the `span` that shows all its
  // landmarks. Where that is too wide, the skyline is scaled down as one piece to
  // fit it; but on an upright screen that would leave it tiny under a tall sky.
  // There it fills the height below the HUD instead, and `upright` says which
  // part to show: `x` to the right of the middle, and at least `width` of it.
  frameSkyline() {
    const { span, upright } = this.gfx || PLAIN;
    const wide = 2 * this.halfWidthAt(0);
    if (!span || !upright || !this.upright || wide >= span) {
      this.frameBand(span ? Math.min(1, wide / span) : 1);
      return;
    }
    const line = this.hudLine(6);
    let lo = 0.3;
    let hi = Math.min(SKYLINE_MAX, wide / upright.width);
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      this.frameBand(mid);
      this._v.set(CX, TALLEST.y, TALLEST.z).applyMatrix4(this.band.matrixWorld).project(this.camera);
      if (this._v.y <= line) lo = mid;
      else hi = mid;
    }
    this.frameBand(lo, upright.x);
  }

  // Lean and scale the landmark band about the middle of the far kerb, and slide
  // it so that the point `x` to the right of its middle is centred.
  frameBand(scale, x = 0) {
    const band = this.band;
    band.rotation.x = -FRONT_TILT;
    band.scale.setScalar(scale);
    const pivot = this._v.set(CX, PAVE_H, 0);
    band.position.copy(pivot).sub(pivot.multiplyScalar(scale).applyEuler(band.rotation));
    band.position.x -= x * scale;
    band.updateMatrixWorld(true);
  }

  // Fit the sun's shadow box round what is on screen.
  fitShadow() {
    const sun = this.sun;
    sun.updateMatrixWorld();
    sun.target.updateMatrixWorld();
    const sc = sun.shadow.camera;
    sc.position.copy(sun.position);
    sc.lookAt(sun.target.position);
    sc.updateMatrixWorld();
    const inv = this._m.copy(sc.matrixWorld).invert();
    const { x0, x1, z0, z1 } = this.span;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const x of [x0, x1]) for (const y of [0, 7]) for (const z of [z0, z1]) {
      const p = this._v.set(x, y, z);
      if (z === z0) p.applyMatrix4(this.band.matrixWorld);
      p.applyMatrix4(inv);
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
    }
    sc.left = minX; sc.right = maxX; sc.bottom = minY; sc.top = maxY;
    sc.near = Math.max(0.5, -maxZ - 2);
    sc.far = -minZ + 2;
    sc.updateProjectionMatrix();
  }

  // The stretch of a stream's path that can be on screen, as distances along it.
  streamRange(st) {
    const { x0, x1, z0, z1 } = this.span;
    const d = this.view.d;
    if (st.path.kind === 'row') return [x0 - sceneX(0), x1 - sceneX(0)];
    if (st.path.kind === 'col') return [z0 / d, z1 / d];
    return [-(x1 - x0), st.path.len + (x1 - x0)];
  }

  // Scene position to CSS pixels, for the 2D effects layer.
  toScreen(x, y, z) {
    const v = this.ndc(x, y, z);
    return { x: (v.x * 0.5 + 0.5) * this.width, y: (-v.y * 0.5 + 0.5) * this.height };
  }

  // Game cell position (x, z in cells, y in scene units) to CSS pixels.
  cellToScreen(x, z, y = 0) {
    return this.toScreen(sceneX(x), y, z * this.view.d);
  }

  // ---------- pick-ups knocked over by traffic ----------

  // The direction of travel of a vehicle whose body touches the pick-up at
  // `pos`, or null. Reads the vehicles as placed this frame and each model's
  // bounds in its own frame (x along travel, z across), widened by the pick-up's
  // radius. A vehicle up on a raised deck passes over without touching it.
  pushAt(pos) {
    const R = 0.22;
    for (const { copies, box } of this.traffic) {
      for (const obj of copies) {
        if (!obj.visible) break; // the copies in use come first
        if (obj.position.y > 0.6) continue;
        const { tx, tz } = obj.userData;
        const dx = pos.x - obj.position.x;
        const dz = pos.z - obj.position.z;
        const along = dx * tx + dz * tz;
        const across = -dx * tz + dz * tx;
        if (along < box.min.x - R || along > box.max.x + R) continue;
        if (across < box.min.z - R || across > box.max.z + R) continue;
        this._push.x = tx;
        this._push.z = tz;
        return this._push;
      }
    }
    return null;
  }

  // ---------- per frame ----------

  update(t, dt) {
    const game = this.game;
    if (!game) return;
    const d = this.view.d;
    for (const tr of this.traffic) {
      const { st, v, copies, range, deck } = tr;
      const off = streamOffset(st, game.t);
      // work in the stream's own direction of travel
      const uMin = st.dir > 0 ? range[0] : -range[1];
      const uMax = st.dir > 0 ? range[1] : -range[0];
      const pos = v.x0 + off;
      let rear = uMin - (((uMin - pos) % st.L) + st.L) % st.L;
      let used = 0;
      for (; rear < uMax && used < copies.length; rear += st.L) {
        if (rear + v.len < uMin) continue;
        const obj = copies[used++];
        const mid = rear + v.len / 2;
        const { x, z, tx, tz } = vehiclePose(st, mid, v.len, d, this._pose);
        obj.visible = true;
        obj.position.set(sceneX(x) - tz * st.lat, deck ? deckY(deck, z) : 0, z * d + tx * st.lat);
        obj.rotation.y = Math.atan2(-tz, tx);
        obj.userData.tx = tx; // its heading, for pushAt()
        obj.userData.tz = tz;
        if (obj.userData.update) obj.userData.update(t, st.speed);
      }
      for (; used < copies.length; used++) copies[used].visible = false;
    }

    for (const s of this.spots) s.prop.update(t, s.spot.taken);

    for (const it of game.items) {
      if (!this.items.has(it)) {
        const prop = parts.createItem(it.kind, game.city);
        prop.object.position.set(sceneX(it.col + 0.5), cellTop(game, it.col, it.row), (it.row + 0.5) * d);
        this.world.add(prop.object);
        this.items.set(it, prop);
      }
    }
    for (const [it, prop] of this.items) {
      if (!game.items.includes(it)) {
        this.world.remove(prop.object);
        this.items.delete(it);
        release(prop.object, inUse(this.scene));
      } else {
        prop.update(t, dt, this.pushAt(prop.object.position));
      }
    }

    for (const w of this.warnings) {
      const k = expressWarning(w.st, game.t, w.s0, w.s1);
      w.prop.update(t, k);
      w.glow.visible = k > 0;
      w.glow.material.opacity = k > 0 ? (0.1 + 0.14 * (0.5 + 0.5 * Math.sin(t * 22))) * k : 0;
    }

    const p = game.player;
    if (!game.demo) {
      const pos = game.playerPos();
      const yFrom = cellTop(game, p.fc, p.fr);
      const yTo = cellTop(game, p.col, p.row);
      const active = game.team?.active ?? 0;
      if (game.team) {
        this.stops.visible = game.team.leg === 1;
        const q = game.team.waiting.position;
        const y = cellTop(game, q.col, q.row);
        // Separate coincident walkers visually only, leaving hitboxes intact.
        const apart = Math.max(0, 1 - Math.hypot(pos.x - q.col - 0.5, pos.y - q.row - 0.5));
        const offset = (active ? 0.29 : -0.29) * apart;
        pos.x += offset;
        const x = q.col + 0.5 - offset;
        this.walkers[1 - active].update({
          t, dt, x: sceneX(x), z: (q.row + 0.5) * d, y, face: 'down',
          state: 'idle', stateT: 0, k: 1, hopping: false,
        });
        this.labels[1 - active] = this.cellToScreen(x, q.row + 0.5, y + 0.85);
        this.labels[active] = this.cellToScreen(pos.x, pos.y, yTo + 0.85);
        const [a, b] = this.labels;
        if (Math.abs(a.y - b.y) < 21 && Math.abs(a.x - b.x) < 23) {
          const middle = Math.max(24, Math.min(this.width - 24, (a.x + b.x) / 2));
          a.x = middle - 12;
          b.x = middle + 12;
        }
      }
      this.walkers[active].update({
        t, dt,
        x: sceneX(pos.x), z: pos.y * d, y: yFrom + (yTo - yFrom) * pos.k,
        k: pos.k, hopping: p.hop > 0, face: p.face,
        state: p.state, stateT: p.stateT, cause: p.cause, knock: p.knock,
        deadX: sceneX(p.deadX || 0), deadZ: (p.deadY || 0) * d, deadY: cellTop(game, p.col, p.row),
      });
    }

    if (this.cityPart && this.cityPart.update) this.cityPart.update(t, dt);
    if (this.fieldPart && this.fieldPart.update) this.fieldPart.update(t, dt);
    if (this.featureParts) for (const f of this.featureParts) f.update(t, dt);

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
    this.watchFrameRate(); // first, as a change of resolution clears the canvas
    // After a build, start every shader before the first draw, so that the
    // graphics card prepares them side by side and none is left for mid-play.
    if (this.retired) this.renderer.compile(this.scene, this.camera);
    this.renderer.render(this.scene, this.camera);
    this.drawn = true;
    this.releaseRetired();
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

const SHARED_MATS = new Set(Object.values(MAT));
const materialsOf = (o) => (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []);
function texturesOf(m, out) {
  for (const k in m) {
    const v = m[k];
    if (v && v.isTexture) out.push(v);
  }
  return out;
}

// Every geometry and texture drawn under root.
function inUse(root) {
  const live = new Set();
  root.traverse((o) => {
    if (o.geometry) live.add(o.geometry);
    if (o.userData.geometries) for (const g of o.userData.geometries) live.add(g);
    for (const m of materialsOf(o)) for (const t of texturesOf(m, [])) live.add(t);
  });
  if (root.environment) live.add(root.environment);
  return live;
}

// Free the graphics memory held by root, except anything in `live` and the shared kit materials.
// Materials are not disposed of: they hold no memory there but their shader programs, which
// the next city, retry or coin would only have to compile again. There are about a hundred.
function release(root, live) {
  root.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry && !live.has(o.geometry)) o.geometry.dispose();
    if (o.userData.geometries) for (const g of o.userData.geometries) if (!live.has(g)) g.dispose();
    for (const m of materialsOf(o)) {
      if (SHARED_MATS.has(m)) continue;
      for (const t of texturesOf(m, [])) if (!live.has(t)) t.dispose();
    }
  });
}

function mergeEnv(base, over) {
  const out = { ...base, ...over };
  out.sun = { ...base.sun, ...(over.sun || {}) };
  out.hemi = { ...base.hemi, ...(over.hemi || {}) };
  out.fog = { ...base.fog, ...(over.fog || {}) };
  if (!over.fog || !over.fog.color) out.fog.color = out.skyBottom;
  return out;
}
