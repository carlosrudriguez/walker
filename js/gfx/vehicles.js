// PLACEHOLDER vehicle models (plain boxes). To be replaced with proper models.
//
// Contract: createVehicle(v, theme, env) returns a THREE.Object3D that
//   - faces +x (the stage turns it round for left-moving lanes),
//   - is centred on x and z with its wheels on y = 0,
//   - is v.len long (x) and at most 0.8 wide (z),
//   - may set object.userData.update = (t, speed) => {} for animation.

export { createVehicle } from './fallback.js';
