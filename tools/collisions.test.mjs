import assert from 'node:assert/strict';
import test from 'node:test';
import { CITIES } from '../js/cities.js';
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

const lima = CITIES.find((c) => c.id === 'lima');

test('cyclists hit a walker who has stepped off the bridge and waits on the cycle path', () => {
  const [bridge] = new Game(lima).features.filter((f) => f.type === 'deck');
  for (const [from, dir, ramp] of [[bridge.r1, 'down', bridge.r1 + 1], [bridge.r0, 'up', bridge.r0 - 1]]) {
    let crossed = 0;
    for (let t = 0; t < 20; t += 0.9) {
      const game = new Game(lima);
      game.t = t;
      game.timeLeft = 1000;
      const p = Object.assign(game.player, { col: bridge.c0, fc: bridge.c0, row: from, fr: from });
      game.input(dir);
      for (let i = 0; i < 14; i++) game.update(1 / 120);
      if (p.state === 'dead') continue; // a bike arrived during the hop itself
      assert.equal(p.row, ramp);
      for (let i = 0; i < 120 * 20 && p.state !== 'dead'; i++) game.update(1 / 120);
      assert.equal(p.cause, 'hit');
      crossed += 1;
    }
    assert.ok(crossed > 0);
  }
});

test('a pick-up kept on a resize can still be reached', () => {
  // Rome: this stretch of street joins the rest only outside the wider screen.
  const rome = CITIES.find((c) => c.id === 'rome');
  for (let half = 8; half <= 26; half++) {
    const view = { half: Array.from({ length: rome.rows.length + 2 }, (_, r) => Math.min(28, half + Math.max(0, 11 - r))) };
    const field = new Game(rome, { view });
    const places = new Set(field.itemPlaces().map(String));
    const items = [];
    for (let row = 1; row < field.last; row++) {
      for (let col = 0; col < 61; col++) items.push({ kind: 'souvenir', col, row });
    }
    const game = new Game(rome, { view, carry: { ...field.snapshot(), items } });
    for (const { col, row } of game.items) assert.ok(places.has(String([col, row])), `half ${half}: ${col}, ${row}`);
  }
});
