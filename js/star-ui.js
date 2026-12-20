import { t } from './i18n.js';
import { Visit, standingSpot } from './stars.js';
import { visitor, star } from './gfx/visitors.js';
import { cellTop } from './gfx/ground.js';

export function badge(id, stars) {
  return stars.includes(id) ? `<span class="guest-badge">${visitor(id)}${star}</span>` : '';
}

export function cityStars(stage, stars, reward) {
  const guest = document.getElementById('guest');
  const status = document.getElementById('guest-status');
  let visit, spot, field, x, y;
  let announced = false; // the live region says once per visit that the star is here

  function start(city) {
    visit = new Visit(city.id, stars);
    field = null;
    announced = false;
    guest.innerHTML = visitor(city.id) + star;
    status.textContent = '';
  }

  function hide() {
    guest.hidden = true;
    if (visit) visit.update(0, false);
  }

  function update(game, dt) {
    const active = ['idle', 'hop'].includes(game.player.state);
    visit.update(dt, active);
    if (!visit.visible) {
      guest.hidden = true;
      return;
    }
    // Keep the same spot through pauses and handoffs. Refit on a new grid.
    if (field !== game) {
      field = game;
      spot = standingSpot(game, visit.position);
    }
    if (!spot) return hide();
    if (guest.hidden && !announced) {
      announced = true;
      status.textContent = t('starAppeared', { name: guest.firstChild.getAttribute('aria-label') });
    }
    const {col, row} = spot;
    const ground = cellTop(game, col, row);
    // Stand at the back of a median so traffic in the nearer lane passes in front.
    const z = row + (game.cellAt(col, row + 1)?.k === 'road' ? 0.3 : 0.75);
    const foot = stage.cellToScreen(col + 0.5, z, ground);
    const head = stage.cellToScreen(col + 0.5, z - 0.30 / stage.view.d, ground + 0.77);
    const height = Math.max(1, foot.y - head.y);
    x = foot.x;
    y = foot.y - height * 0.86;
    guest.style.cssText = `left:${x}px;top:${foot.y}px;font-size:${height}px`;
    // Fade when a walker comes close, so the City Star never hides them.
    guest.classList.toggle('near', [game.player, game.team?.waiting.position].some(p => p
      && [[p.col, p.row], [p.fc ?? p.col, p.fr ?? p.row]].some(([c, r]) => Math.abs(c - col) <= 1 && Math.abs(r - row) <= 1)));
    guest.hidden = false;
  }

  function hit(e) {
    if (guest.hidden) return false;
    const r = guest.getBoundingClientRect();
    return Math.abs(e.clientX - x) <= Math.max(24, r.width / 2)
      && Math.abs(e.clientY - y) <= Math.max(24, r.height / 2);
  }

  function collect() {
    if (guest.hidden || !visit.collect()) return;
    hide();
    status.textContent = t('goldStar');
    reward(x, y);
  }
  return { start, hide, update, hit, collect };
}
