import { cityText, t } from './i18n.js';

// Keep the two seats fixed even when player two starts.
export function setupTeam(start, cancel) {
  const form = document.getElementById('team-form');
  const options = (name, labels, selected) => labels.map((label, i) =>
    `<label><input type="radio" name="${name}" value="${i}" ${i === selected ? 'checked' : ''}><span>${label}</span></label>`
  ).join('');
  const characters = ['Man', 'Woman', 'Non-binary'];
  const player = i => t('player', { n: i + 1 });
  const seats = [0, 1];
  const previous = new FormData(form);
  form.querySelector('.choices').innerHTML = seats.map(i =>
    `<fieldset><legend><b class="seat seat-${i}">${i + 1}</b> ${player(i)}</legend>
      <div class="segments">${options('seat' + i, characters.map(key => t(key)), Number(previous.get('seat' + i) ?? i))}</div></fieldset>`
  ).join('') + `<fieldset><legend>${t('first')}</legend>
    <div class="segments">${options('starter', seats.map(player), Number(previous.get('starter')))}</div></fieldset>`;
  form.onsubmit = e => {
    e.preventDefault();
    const data = new FormData(form);
    start({ characters: seats.map(i => characters[data.get('seat' + i)]), starter: Number(data.get('starter')) });
  };
  document.getElementById('team-back').onclick = cancel;
}

export function handoff(game) {
  const { active, leg, turn, players } = game.team;
  document.getElementById('turn-label').textContent = t('turn', { city: cityText(game.city).name, n: turn + 1 });
  document.getElementById('turn-player').textContent = t('player', { n: active + 1 });
  document.getElementById('turn-detail').textContent = t(game.lives === 1 ? 'oneLife' : 'manyLives', {
    character: t(players[active].character), lives: game.lives, time: Math.ceil(game.timeLeft),
  });
  document.getElementById('turn-goal').textContent = t(leg === 1 ? 'diamondGoal' : 'cameraGoal');
}
