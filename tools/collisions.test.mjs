import assert from 'node:assert/strict';
import test from 'node:test';
import { Game, colPath, polyPath, rowPath } from '../js/world.js';

// Isolate a single vehicle, with its centre five cells along the path.
function hit(path, d, dir, len, deck = null) {
  const game = Object.create(Game.prototype);
  game.view = { d };
  game.streams = [{
    path, dir, deck, L: 20, phase0: 5 * dir - len / 2, speed: 1, delay: 0, lat: 0,
    vehicles: [{ x0: 0, len }],
  }];
  return (x, z, up = !!deck) => !!game.hazard(0, x, z, up);
}

for (const dir of [-1, 1]) {
  test('Lima bike keeps its length across the loop boundary, direction ' + dir, () => {
    const bike = hit(colPath(3), 2, dir, 0.8, { a: 3, b: 7 });
    assert.equal(bike(3.5, 5, false), false);
    for (const sign of [-1, 1]) {
      assert.equal(bike(3.5, 5 + sign * 0.29), true);
      assert.equal(bike(3.5, 5 + sign * 0.31), false);
    }
  });

  test('Rome vertical and horizontal streets, direction ' + dir, () => {
    const street = polyPath([[0, 0], [3, 0], [3, 4], [7, 4]]);
    assert.equal(hit(street, 2, dir, 1.5)(3, 2.46), true);
    assert.equal(hit(street, 2, dir, 1.5)(3, 2.49), false);
    assert.equal(hit(street, 1, dir, 1.5)(3, 2.49), true);
    for (const path of [rowPath(0), polyPath([[0, 0.5], [10, 0.5]])]) {
      const car = hit(path, 2, dir, 1.5);
      assert.equal(car(5.94, 0.5), true);
      assert.equal(car(5.96, 0.5), false);
    }
  });
}
