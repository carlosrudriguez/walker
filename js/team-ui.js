// Keep the two seats fixed even when player two starts.
export function setupTeam(start, cancel) {
  const form = document.getElementById('team-form');
  const options = (name, labels, selected) => labels.map((label, i) =>
    `<label><input type="radio" name="${name}" value="${i}" ${i === selected ? 'checked' : ''}><span>${label}</span></label>`
  ).join('');
  const characters = ['Man', 'Woman', 'Non-binary'];
  form.querySelector('.choices').innerHTML = [0, 1].map(i =>
    `<fieldset><legend><b class="seat seat-${i}">${i + 1}</b> Player ${i + 1}</legend>
      <div class="segments">${options('seat' + i, characters, i)}</div></fieldset>`
  ).join('') + `<fieldset><legend>Who goes first?</legend>
    <div class="segments">${options('starter', ['Player 1', 'Player 2'], 0)}</div></fieldset>`;
  form.onsubmit = e => {
    e.preventDefault();
    const data = new FormData(form);
    start({ characters: [0, 1].map(i => characters[data.get('seat' + i)]), starter: Number(data.get('starter')) });
  };
  document.getElementById('team-back').onclick = cancel;
}

export function handoff(game) {
  const { active, leg, turn, players } = game.team;
  document.getElementById('turn-label').textContent = `${game.city.name} · Turn ${turn + 1} of 4`;
  document.getElementById('turn-player').textContent = `Player ${active + 1}`;
  document.getElementById('turn-detail').textContent =
    `${players[active].character} · ${game.lives} ${game.lives === 1 ? 'life' : 'lives'} · ${Math.ceil(game.timeLeft)}s left`;
  document.getElementById('turn-goal').textContent = leg === 1
    ? 'Reach a gold diamond, then pass the device.'
    : 'Reach any camera. You can both use the same one.';
}
