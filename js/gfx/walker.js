// PLACEHOLDER walker (a capsule). To be replaced with the real character.
//
// Contract: createWalker() returns { object, update(s) } where s is
//   { t, dt, x, y, z, k, hopping, face, state, stateT, cause, knock, deadX, deadY, deadZ }
//   x/z: position in cells (centre of the walker), y: ground height under them
//   k: 0..1 progress through the current hop, hopping: true while in the air
//   face: 'up' | 'down' | 'left' | 'right' ('up' is away from the camera, -z)
//   state: 'idle' | 'hop' | 'photo' | 'dead'; stateT counts down in seconds
//   (dead lasts 1.15 s, photo 1.0 s); cause: 'hit' | 'time'; knock: -1 | 0 | 1,
//   the x direction of the vehicle that hit them; deadX/deadY/deadZ: where it happened.

export { createWalker } from './fallback.js';
