// Field rows count from the cameras at the far edge. Rome uses its alleys
// and piazzas. Lima's bridge users must step clear of the cycle path.
const ROW = {
  copenhagen: 6, geneve: 6, paris: 6, amsterdam: 8, london: 6,
  barcelona: 5, berlin: 5, buenosaires: 9, mexico: 6, belgrade: 6,
  rome: 8, tbilisi: 5, rio: 4, santiago: 5, lima: 6,
};

export function teamLayout(city) {
  if (city.id !== 'lima') return city;
  const rows = city.rows.slice();
  rows[ROW.lima - 1] = { kind: 'safe', style: 'pave' };
  return { ...city, rows };
}

// Generated blocks in Rome can leave isolated pockets of paving. Never
// mark one as a stop or move a parked player there on a screen rotation.
function accessibleCells(game) {
  const pending = [game.player];
  const seen = new Set();
  while (pending.length) {
    const { col, row } = pending.pop();
    const cell = game.cellAt(col, row);
    if (cell.spot || seen.has(cell)) continue;
    seen.add(cell);
    for (const [x, y] of [[col + 1, row], [col - 1, row], [col, row + 1], [col, row - 1]]) {
      if (game.canMove(col, row, x, y)) pending.push({ col: x, row: y });
    }
  }
  return seen;
}

export class Team {
  constructor(game, { characters, starter }) {
    this.starter = starter;
    this.turn = 0;
    this.ready = false;
    this.players = characters.map(character => ({
      character, position: { ...game.player }, lives: 3, timeLeft: game.city.time,
    }));
    this.stops = [];
    const row = ROW[game.city.id];
    const reachable = accessibleCells(game);
    const rows = game.city.id === 'rome' ? [6, 7, row] : game.city.id === 'lima' ? [1, row] : [row];
    for (const r of rows) {
      game.cells[r].forEach((cell, col) => {
        if (reachable.has(cell) && cell.k === 'walk' && !cell.deck) {
          this.stops.push({ col, row: r });
        }
      });
    }
  }

  get active() { return (this.starter + this.turn) % 2; }
  get leg() { return this.turn < 2 ? 1 : 2; }
  get waiting() { return this.players[1 - this.active]; }
  atStop({ col, row }) { return this.stops.some(s => s.col === col && s.row === row); }

  // The game holds the live position and clock. Only parked players need
  // snapshots. Neither a retry nor walking past a stop on leg two swaps turns.
  pass(game) {
    Object.assign(this.players[this.active], {
      position: { ...game.player, state: 'idle', stateT: 0 },
      lives: game.lives, timeLeft: game.timeLeft,
    });
    this.turn++;
    const next = this.players[this.active];
    game.player = { ...next.position };
    game.lives = next.lives;
    game.timeLeft = next.timeLeft;
    game.minRow = game.player.row;
    game.buffer = null;
    this.ready = true;
    game.emit('handoff', { active: this.active, leg: this.leg });
  }

  // Reproject parked walkers onto safe cells after a screen rotation.
  refit(game, old) {
    this.turn = old.team.turn;
    this.ready = old.team.ready;
    this.players = old.team.players;
    const place = (p, choices) => {
      const distance = s => Math.abs(s.row - p.row) + Math.abs(s.col - p.col);
      const best = choices.reduce((a, b) => distance(a) <= distance(b) ? a : b);
      p.fc = p.col = best.col;
      p.fr = p.row = best.row;
    };
    if (this.turn) place(this.waiting.position, this.turn === 3 ? game.spots : this.stops);
    game.timeLeft = old.timeLeft;
    game.player = { ...old.player };
    const p = game.player;
    if (p.state === 'photo') place(p, game.spots);
    else if (p.state !== 'dead') {
      // A bridge or a zebra can move sideways and leave them in the traffic.
      const was = old.cellAt(p.col, p.row);
      const now = game.cellAt(p.col, p.row);
      if (old.team.atStop(p) && !p.hop) place(p, this.stops);
      else if (!game.inView(p.col, p.row) || now.k !== was.k || !now.zebra !== !was.zebra ||
               old.city.id === 'rome' || p.hop) {
        game.respawn(false);
      }
    }
  }
}
