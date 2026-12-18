import { Visit } from './stars.js';
import { visitor, star } from './gfx/visitors.js';
import { CENTER } from './world.js';

export function badge(id, stars) {
  return stars.includes(id) ? `<span class="guest-badge">${visitor(id)}${star}</span>` : '';
}

export function cityStars(stage, stars, reward) {
  const guest = document.getElementById('guest');
  const status = document.getElementById('guest-status');
  let visit, top, x, y;

  function start(city) {
    visit = new Visit(city.id, stars);
    guest.dataset.city = city.id;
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
    if (guest.hidden) {
      status.textContent = `${guest.firstChild.getAttribute('aria-label')} appeared. Press C for a star.`;
      top = document.getElementById('hud').offsetHeight;
    }
    // Use the projected standing height of the 0.77-cell rig, from shoe to hat brim.
    const foot = stage.cellToScreen(CENTER, game.last + 0.5 + 0.12 / stage.view.d);
    const head = stage.cellToScreen(CENTER, game.last + 0.5 - 0.18 / stage.view.d, 0.77);
    const height = Math.max(1, foot.y - head.y);
    const edge = stage.cellToScreen(CENTER, 0).y - 6;
    const margin = Math.max(26, height);
    x = margin + visit.position * (stage.width - 2 * margin);
    y = top + (edge - top) * 0.55;
    guest.style.cssText = `left:${x}px;top:${y}px;font-size:${height}px`;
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
    status.textContent = 'City star collected';
    reward(x, y);
  }
  return { start, hide, update, hit, collect };
}
