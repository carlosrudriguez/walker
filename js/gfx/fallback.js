// Plain stand-in models. The stage falls back to these if a real model module
// fails to load or throws, so one broken file never takes the whole game down.

import { THREE, Bake, G } from './kit.js';
import { VTYPES } from '../world.js';

export function createVehicle(v, theme) {
  const b = new Bake();
  const w = VTYPES[v.type].h * 0.92;
  const h = ['bus', 'artic', 'tram', 'longTram', 'truck'].includes(v.type) ? 0.9 : v.type === 'bike' || v.type === 'moto' || v.type === 'cargo' ? 0.6 : 0.5;
  const colour = (v.type === 'tram' || v.type === 'longTram') ? theme.tram : v.type === 'taxi' ? theme.taxi.body : v.type === 'bus' || v.type === 'artic' ? theme.bus.body : theme.cars[(v.variant * theme.cars.length) | 0];
  b.add(G.rbox(v.len, h, w, 0.08, { base: true }), colour, { at: [0, 0.06, 0], mat: 'paint' });
  return b.build();
}

const YAW = { up: Math.PI, down: 0, left: -Math.PI / 2, right: Math.PI / 2 };

export function createWalker() {
  const b = new Bake();
  b.add(G.cyl(0.16, 0.18, 0.45, 12, { base: true }), '#e4572e', { at: [0, 0.1, 0] });
  b.add(G.sphere(0.15), '#f1c9a5', { at: [0, 0.68, 0] });
  b.add(G.cyl(0.24, 0.24, 0.03, 16, { base: true }), '#eccf7c', { at: [0, 0.76, 0] });
  const object = b.build();
  return {
    object,
    update(s) {
      if (s.state === 'dead') {
        const k = 1 - s.stateT / 1.15;
        object.position.set(s.deadX + s.knock * Math.min(1, k * 2.4) * 0.8, s.deadY + Math.sin(Math.min(1, k * 2) * Math.PI) * 0.6, s.deadZ);
        object.rotation.set(0, 0, k * 12);
        object.scale.setScalar(k > 0.75 ? Math.max(0.01, (1 - k) / 0.25) : 1);
        return;
      }
      object.scale.setScalar(1);
      object.rotation.set(0, YAW[s.state === 'photo' ? 'up' : s.face], 0);
      object.position.set(s.x, s.y + (s.hopping ? Math.sin(s.k * Math.PI) * 0.22 : 0), s.z);
    },
  };
}

export function createSpot() {
  const b = new Bake();
  b.add(G.cyl(0.36, 0.36, 0.02, 24, { base: true }), '#f2b632', { mat: 'glow' });
  const object = b.build();
  const done = new Bake().add(G.box(0.3, 0.36, 0.04, { base: true }), '#fdfcf7', { at: [0, 0.2, 0] }).build();
  object.add(done);
  return {
    object,
    update(t, taken) {
      done.visible = taken;
    },
  };
}

export function createItem(kind) {
  const b = new Bake();
  b.add(G.cyl(0.22, 0.22, 0.05, 20), kind === 'heart' ? '#e8384f' : '#f2b632', { rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  const inner = b.build();
  const object = new THREE.Group();
  object.add(inner);
  return {
    object,
    update(t) {
      inner.position.y = 0.42 + Math.sin(t * 3) * 0.05;
      inner.rotation.y = t * 2;
    },
  };
}

export function createWarning() {
  const b = new Bake();
  b.add(G.cone(0.26, 0.4, 3, { base: true }), '#ffd23c', { at: [0, 0.5, 0], mat: 'glow' });
  b.add(G.cyl(0.02, 0.02, 0.5, 6, { base: true }), '#2f3640');
  const object = b.build();
  return {
    object,
    update(t, strength) {
      object.visible = strength > 0;
    },
  };
}
