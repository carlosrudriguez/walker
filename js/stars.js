import { CENTER } from './world.js';

// A visit belongs to the city attempt, across lives, resizes and team turns.
export function savedStars(ids, cities) {
  return cities.map(c => c.id).filter(id => Array.isArray(ids) && ids.includes(id));
}

export class Visit {
  constructor(id, stars, random = Math.random) {
    this.id = id;
    this.stars = stars;
    this.age = -2 - random() * 4;
    this.position = random();
    this.visible = false;
  }

  update(dt, active) {
    if (active) this.age += dt;
    this.visible = active && this.age >= 0 && this.age < 3 && !this.stars.includes(this.id);
  }

  collect() {
    if (!this.visible) return false;
    this.visible = false;
    this.stars.push(this.id);
    return true;
  }
}

// A City Star may stand on any walkable ground in view: pavements, medians,
// quays, islands, bridges, footbridges and Rome's alleys. Never on a photo spot,
// a zebra kerb, a cycle ramp, a checkpoint or the walker's starting place.
export function standingSpot(game, position) {
  const spots = [];
  for (let row = 0; row <= game.last; row++) {
    const limit = game.half[row] - 1;
    for (let col = CENTER - limit; col <= CENTER + limit; col++) {
      const cell = game.cellAt(col, row);
      if (cell.k !== 'walk' || cell.spot || cell.zebraKerb || cell.ramp) continue;
      if (row === game.last && Math.abs(col - CENTER) < 2) continue;
      if (game.team?.atStop({col, row})) continue;
      spots.push({col, row});
    }
  }
  // Keep clear of both walkers when the City Star appears.
  const clear = spots.filter(({col, row}) => [game.player, game.team?.waiting.position].every(p =>
    !p || Math.abs(p.row - row) >= 2 || Math.abs(p.col - col) >= 2));
  const choices = clear.length ? clear : spots;
  return choices[Math.floor(position * choices.length)];
}
