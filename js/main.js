// Game loop, input, menus and saved progress.

import { visitor, visitorName, visitorNote, star } from './gfx/visitors.js';
import { savedStars } from './stars.js';
import { cityStars, badge } from './star-ui.js';
import { setupTeam, handoff } from './team-ui.js';
import { CITIES } from './cities.js';
import { Game, SOUVENIR_COST, expressWarning, CENTER } from './world.js';
import { Stage, loadParts } from './gfx/stage.js';
import { loadCity } from './gfx/cities/index.js';
import { cellTop } from './gfx/ground.js';
import { Fx } from './fx2d.js';
import { routeProgress, nextStop } from './progress.js';
import { Sfx } from './audio.js';

const SAVE_KEY = 'walker.save.v1';
const $ = (id) => document.getElementById(id);

function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY)) || {};
    return {
      ...routeProgress(s, CITIES),
      souvenirs: CITIES.filter(c => Array.isArray(s.souvenirs) && s.souvenirs.includes(c.id)).map(c => c.id),
      best: s.best | 0,
      stars: savedStars(s.stars, CITIES),
      sound: s.sound !== false,
    };
  } catch {
    return { ...routeProgress({}, CITIES), best: 0, stars: [], souvenirs: [], sound: true };
  }
}

function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // private browsing: progress simply is not kept
  }
}

const save = loadSave();
const params = new URLSearchParams(location.search);
const stage = new Stage($('game'));
const fx = new Fx($('fx'));
const sfx = new Sfx();
sfx.enabled = save.sound;

let party = null;
let mode = 'menu';
let game = null;
let cityIndex = 0;
let startScore = 0;
let introT = 0;
let clock = 0;
let lastTick = 0;
let sirenOn = false;
let held = null;
let holdT = 0;

const SCREENS = ['menu', 'setup', 'ready', 'intro', 'pause', 'clear', 'over', 'win'];

// The button a screen leads with: Enter and Space press it.
const PRIMARY = { ready: 'btn-ready', menu: 'btn-play', clear: 'btn-next', over: 'btn-retry', win: 'btn-win-menu', pause: 'btn-resume' };

function show(name) {
  for (const s of SCREENS) $(`screen-${s}`).classList.toggle('hidden', s !== name);
  document.body.classList.toggle('in-game', mode !== 'menu' && mode !== 'setup');
  document.body.dataset.mode = mode; // the stylesheet shows and hides HUD parts by mode
  const pause = $('btn-pause');
  pause.style.visibility = mode === 'play' || mode === 'pause' ? 'visible' : 'hidden';
  pause.setAttribute('aria-label', mode === 'pause' ? 'Resume' : 'Pause');
  placeSoundButton();
  // after a result or a pause, put the keyboard on the screen's main button
  if (name && name !== 'menu' && PRIMARY[name]) $(PRIMARY[name]).focus({ preventScroll: true });
}

const bonus = cityStars(stage, save.stars, (x, y) => {
  persist();
  fx.burst(x, y, ['#ffb600', '#fff09c', '#ffdc42'], 26);
  fx.text(x, y, 'Star collected!', '#ffe170');
  sfx.play('souvenir');
});

function setMode(m) {
  bonus.hide();
  drag = null;
  if (game?.team) held = null;
  if (m === 'ready') handoff(game);
  if (m !== 'play') $('reward').replaceChildren();
  mode = m;
  show(m === 'play' ? null : m);
}

// ---------- menu ----------

// Three-letter city codes for stamps and the boarding pass.
const CODES = {
  copenhagen: 'CPH', geneve: 'GVA', paris: 'PAR', amsterdam: 'AMS', london: 'LON',
  barcelona: 'BCN', berlin: 'BER', buenosaires: 'BUE', mexico: 'MEX', belgrade: 'BEG',
  rome: 'ROM', tbilisi: 'TBS', rio: 'RIO', santiago: 'SCL', lima: 'LIM',
};
const codeOf = (city) => CODES[city.id] || city.name.replace(/\s/g, '').slice(0, 3).toUpperCase();
const fmt = (n) => n.toLocaleString('en-GB');
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;

// Passport stamps are drawn as SVG: one of four frames, the city round the
// rim, its code in the middle, all pressed through a worn-ink filter.
const STAMP_TILT = [-8, 6, -4, 10, -11, 5, -6, 9, -3, 7];
const OCTAGON = Array.from({ length: 8 }, (_, k) => {
  const a = ((k + 0.5) * Math.PI) / 4;
  return `${(60 + 58 * Math.cos(a)).toFixed(1)},${(60 + 58 * Math.sin(a)).toFixed(1)}`;
}).join(' ');
const STAMP_FRAMES = [
  '<circle cx="60" cy="60" r="56" stroke-width="3.2"/><circle cx="60" cy="60" r="51.5" stroke-width="1"/>',
  '<rect x="3.6" y="3.6" width="112.8" height="112.8" rx="23" stroke-width="3.2"/><circle cx="60" cy="60" r="51.5" stroke-width="1"/>',
  `<polygon points="${OCTAGON}" stroke-width="3.2" stroke-linejoin="round"/><circle cx="60" cy="60" r="51.5" stroke-width="1"/>`,
  '<circle cx="60" cy="60" r="56" stroke-width="3.6" stroke-dasharray="0.1 6.42" stroke-linecap="round"/><circle cx="60" cy="60" r="51" stroke-width="1.8"/>',
];
const tiltOf = (i) => `${STAMP_TILT[i % STAMP_TILT.length]}deg`;

function stampSvg(city, i) {
  const no = String(i + 1).padStart(2, '0');
  return `<svg class="stamp-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><g filter="url(#ink)">`
    + `<g fill="none" stroke="currentColor">${STAMP_FRAMES[i % STAMP_FRAMES.length]}<circle class="ring-inner" cx="60" cy="60" r="35.5" stroke-width="1.3"/></g>`
    + `<g fill="currentColor" text-anchor="middle">`
    + `<text class="t-name"><textPath href="#arc-top" startOffset="50%">${city.name.toUpperCase()}</textPath></text>`
    + `<text class="t-country"><textPath href="#arc-bot" startOffset="50%">${city.country.toUpperCase()}</textPath></text>`
    + `<text class="t-small" x="60" y="44.5">No. ${no}</text>`
    + `<text class="t-code" x="60" y="71">${codeOf(city)}</text>`
    + `<text class="t-small" x="60" y="84">ARRIVED</text>`
    + `</g></g></svg>`;
}

const collected = city => save.souvenirs.includes(city.id);

// The strip is rendered from 24 views of the same model. Frame zero is the icon.
function miniature(city) {
  return `<span aria-hidden="true" class="miniature" style="background-image:url('assets/souvenirs/${city.id}.webp')"></span>`;
}

// New art on every opening replays its entrance: the treat spins once, the City Star steps in.
function inspectKeepsake(city, name, art, note) {
  $('keepsake-city').textContent = city.name;
  $('keepsake-name').textContent = name;
  $('keepsake-art').innerHTML = art;
  $('keepsake-note').textContent = note;
  $('keepsake').showModal();
}

let rewardTimer;
function revealTreat(city) {
  const reward = $('reward');
  reward.innerHTML = `${miniature(city)}<div><span>Treat collected</span><strong>${city.treatName}</strong></div>`;
  clearTimeout(rewardTimer);
  rewardTimer = setTimeout(() => reward.replaceChildren(), 2600);
}

function buildPicker(view = 'route') {
  const inventory = view !== 'route';
  const encounters = view === 'encounters';
  for (const tab of ['route', 'treats', 'encounters']) {
    $('btn-' + tab).setAttribute('aria-pressed', String(tab === view));
  }
  $('encounter-count').textContent = save.stars.length + ' / ' + CITIES.length;
  $('treat-count').textContent = save.souvenirs.length + ' / ' + CITIES.length;
  const picker = $('city-picker');
  picker.innerHTML = '';
  picker.classList.toggle('inventory', inventory);
  picker.setAttribute('aria-label', encounters ? 'Encounter collection' : inventory ? 'Treat collection' : 'Choose a city');
  let stamps = 0;
  CITIES.forEach((city, i) => {
    const open = i <= save.unlocked;
    const done = save.stamps.includes(city.id);
    if (done) stamps += 1;
    const b = document.createElement('button');
    b.type = 'button';
    b.disabled = !open;
    let select = () => chooseCity(i);
    if (inventory) {
      const owned = encounters ? save.stars.includes(city.id) : collected(city);
      const name = encounters ? visitorName(city.id) : city.treatName;
      const art = encounters ? visitor(city.id) : miniature(city);
      const action = encounters ? 'View portrait' : 'View treat';
      b.disabled = !owned && !open;
      b.className = 'dest ' + (owned ? 'owned' : 'missing');
      b.innerHTML = `<span class="dest-mark" aria-hidden="true">${art}</span>
        <span class="dest-name">${name}</span><span class="dest-name">${city.name}</span>`;
      b.setAttribute('aria-label', `${city.name}, ${name}, ${owned ? 'collected' : 'missing'}. ${owned ? action : open ? 'Play' : 'City locked'}`);
      if (owned) select = () => encounters
        ? inspectKeepsake(city, name, `<span class="portrait">${art}</span><span class="portrait-star">${star}</span>`, visitorNote(city.id))
        : inspectKeepsake(city, name, art, city.treatNote);
    } else {
      b.className = `dest ${done ? 'is-done' : open ? 'is-next' : 'is-locked'}`;
      b.style.setProperty('--c', city.stamp);
      b.style.setProperty('--r', tiltOf(i));
      const mark = done ? stampSvg(city, i) : open ? `<span class="dest-code">${codeOf(city)}</span>` : icon('lock');
      b.innerHTML = `<span class="dest-mark">${mark}</span>${badge(city.id, save.stars)}<span class="dest-name">${city.name}</span>`;
      b.setAttribute('aria-label', done ? `${city.name}, stamped. Play it again` : open ? `Start in ${city.name}` : `${city.name}, locked`);
      if (save.stars.includes(city.id)) b.setAttribute('aria-label', b.getAttribute('aria-label') + ', star collected');
    }
    b.addEventListener('click', select);
    picker.appendChild(b);
  });
  $('menu-best').textContent = save.best ? fmt(save.best) : '\u2013';
  $('menu-stamps').textContent = `${stamps} / ${CITIES.length}`;
  const albumNote = save.souvenirs.length
    ? 'Select a gold treat to see it up close'
    : `Collect ${SOUVENIR_COST} coins in one city attempt to keep its treat`;
  $('route-note').textContent = encounters
    ? (save.stars.length ? 'Select a gold portrait to see it up close' : 'Tap a City Star or press C to collect a portrait')
    : inventory ? albumNote
    : `★ ${save.stars.length} / ${CITIES.length} stars`;
  $('btn-play-label').textContent = save.unlocked > 0 ? `Continue in ${CITIES[nextStop(save, CITIES)].name}` : 'Start in Copenhagen';
}

// The how-to-play panel swaps places with the title panel.
let howOpen = false;
function setHow(open) {
  if (open === howOpen) return;
  howOpen = open;
  $('screen-menu').classList.toggle('show-how', open);
  $('how').hidden = !open;
  $('btn-how').setAttribute('aria-expanded', String(open));
  placeSoundButton();
  (open ? $('btn-how-close') : $('btn-how')).focus({ preventScroll: true });
}

// Every game is built for the screen as it is now: the field fills it.
function makeGame(city, opts = {}) {
  return new Game(city, { ...opts, view: stage.viewFor(city.rows.length + 2) });
}

function setGame(g) {
  drag = null;
  game = g;
  document.body.classList.toggle('team', !!game.team);
  stage.setGame(g);
  hudCache = {};
  const a = stage.cellToScreen(CENTER, g.last + 0.5);
  const b = stage.cellToScreen(CENTER + 1, g.last + 0.5);
  fx.resize(window.innerWidth, window.innerHeight, b.x - a.x);
}

// When the window changes shape the field must change with it. The city is
// rebuilt for the new screen and play carries on from the start pavement with
// the same score, lives and photos.
function refit() {
  if (!game) return;
  const view = stage.viewFor(game.R);
  const same = view.half.length === game.half.length && view.half.every((h, i) => h === game.half[i]) && Math.abs(view.d - (game.view.d || 1)) < 0.01;
  if (same) {
    stage.fit();
    return;
  }
  const old = game;
  const g = new Game(old.city, { view, team: old.team && party, demo: old.demo, carry: old.demo ? null : old.snapshot() });
  g.done = old.done;
  g.clearBonus = old.clearBonus;
  if (old.team) g.team.refit(g, old);
  else if (!old.demo) g.timeLeft = old.city.time;
  setGame(g);
}

function toMenu() {
  party = null;
  setGame(makeGame(CITIES[nextStop(save, CITIES)], { demo: true }));
  buildPicker();
  if (howOpen) {
    howOpen = false;
    $('screen-menu').classList.remove('show-how');
    $('how').hidden = true;
    $('btn-how').setAttribute('aria-expanded', 'false');
  }
  setMode('menu');
}

// ---------- flow ----------

function chooseCity(i) {
  if (!$('two').checked) return startCity(i, 0);
  cityIndex = i;
  $('team-city').textContent = CITIES[i].name + ' · Two players';
  setMode('setup');
  $('team-form').querySelector('input:checked').focus();
}

function closeSetup() {
  setMode('menu');
  $('btn-play').focus();
}

function describeMode() {
  $('menu-intro').textContent = $('two').checked
    ? 'Share one device. Take turns crossing the city and earn a passport stamp together.'
    : 'Get your tourist across the road, snap every landmark and collect all 15 passport stamps.';
}
$('mode-choice').addEventListener('change', describeMode);

setupTeam(options => {
  party = options;
  startCity(cityIndex, 0);
}, closeSetup);

function startCity(i, score) {
  cityIndex = i;
  startScore = score;
  const city = CITIES[i];
  bonus.start(city);
  setGame(makeGame(city, { score, team: party }));
  fx.clear();
  held = null;
  sirenOn = false;
  $('intro-count').textContent = `City ${i + 1} of ${CITIES.length}`;
  $('intro-name').textContent = city.name;
  $('intro-country').textContent = city.country;
  $('intro-tip').textContent = city.tip;
  $('intro-from').textContent = i > 0 ? codeOf(CITIES[i - 1]) : 'HOME';
  $('intro-code').textContent = codeOf(city);
  $('intro-goal').textContent = collected(city) ? 'Collected' : `Get ${SOUVENIR_COST} coins`;
  $('intro-treat').innerHTML = miniature(city);
  $('intro-name').style.setProperty('--len', Math.max(7, city.name.length)); // long names shrink to fit
  introT = 2.3;
  setMode('intro');
  // restart the entrance animation
  const card = document.querySelector('.intro-card');
  card.style.setProperty('--c', city.stamp);
  card.style.animation = 'none';
  void card.offsetWidth;
  card.style.animation = '';
  sfx.play('start');
}

// Roll a number up to its final value (the score on the result page).
let countRaf = 0;
function countUp(el, from, to, delay) {
  cancelAnimationFrame(countRaf);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || from === to) {
    el.textContent = fmt(to);
    return;
  }
  el.textContent = fmt(from);
  const t0 = performance.now() + delay;
  const tick = (now) => {
    const k = Math.max(0, Math.min(1, (now - t0) / 800));
    el.textContent = fmt(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
    if (k < 1) countRaf = requestAnimationFrame(tick);
  };
  countRaf = requestAnimationFrame(tick);
}

const field = (label, value) => `<div class="field"><span class="label">${label}</span><span class="value">${value}</span></div>`;

let followingCity;
function onClear() {
  const city = game.city;
  if (!game.team) save.best = Math.max(save.best, game.score);
  const fresh = !save.stamps.includes(city.id);
  if (fresh) save.stamps.push(city.id);
  save.unlocked = Math.max(save.unlocked, Math.min(CITIES.length - 1, cityIndex + 1));
  save.finished = save.stamps.length === CITIES.length;
  persist();
  if (save.finished && (fresh || cityIndex === CITIES.length - 1)) {
    sfx.play('win');
    const pageSize = Math.ceil(CITIES.length / 2);
    $('win-passport').innerHTML = [0, pageSize].map((first) => `<div class="pp-page">${
      CITIES.slice(first, first + pageSize).map((c, k) => {
        const i = first + k;
        return `<div class="pp-stamp" style="--c:${c.stamp};--r:${tiltOf(i)};--i:${i}"><div class="mark">${stampSvg(c, i)}</div>${badge(c.id, save.stars)}<span class="dest-name">${c.name}</span></div>`;
      }).join('')}</div>`).join('');
    $('win-score').innerHTML = field('Final score', fmt(game.score)) + field(game.team ? 'Solo best' : 'Best', fmt(save.best));
    setMode('win');
    return;
  }
  followingCity = cityIndex + 1;
  if (followingCity === CITIES.length || (fresh && save.stamps.includes(CITIES[followingCity].id))) {
    followingCity = nextStop(save, CITIES);
  }
  sfx.play('clear');
  const stamp = $('clear-stamp');
  stamp.style.setProperty('--c', city.stamp);
  stamp.style.setProperty('--r', tiltOf(cityIndex));
  stamp.innerHTML = stampSvg(city, cityIndex);
  stamp.style.animation = 'none';
  void stamp.offsetWidth;
  stamp.style.animation = '';
  const remaining = game.lives + (game.team?.waiting.lives ?? 0);
  const lives = remaining * 200;
  const road = Math.max(0, game.score - startScore - 500 - lives);
  $('clear-title').textContent = game.team ? 'Both across!' : `${city.name}, stamped!`;
  $('clear-tally').innerHTML = `
    <dt style="--i:0">${miniature(city)} ${city.treatName}</dt><dd style="--i:0">${collected(city) ? 'Collected' : `${game.coins}/${SOUVENIR_COST} coins`}</dd>
    <dt style="--i:0">On the road</dt><dd style="--i:0">+${fmt(road)}</dd>
    <dt style="--i:1">City bonus</dt><dd style="--i:1">+500</dd>
    <dt style="--i:2">Lives left (${remaining} × 200)</dt><dd style="--i:2">+${lives}</dd>
    <dt class="total" style="--i:3">Score</dt><dd class="total" style="--i:3" id="clear-total">${fmt(game.score)}</dd>`;
  $('btn-next-label').textContent = `Next: ${CITIES[followingCity].name}`;
  setMode('clear');
  countUp($('clear-total'), startScore, game.score, 1400);
}

function onOver() {
  if (!game.team) save.best = Math.max(save.best, game.score);
  persist();
  sfx.play('over');
  $('over-stamp').innerHTML = `<span class="dest-code">${codeOf(game.city)}</span><small>Not stamped<br>yet</small>`;
  $('over-title').textContent = `${game.city.name} wins this round`;
  $('over-text').textContent = game.team ? `Player ${game.team.active + 1} ran out of lives. Retry together with three lives each.` : `You scored ${fmt(game.score)}. Try the city again with fresh lives and the score you arrived with.`;
  setMode('over');
}

function togglePause() {
  if (mode === 'play') {
    held = null;
    if (game.team) game.buffer = null;
    setMode('pause');
  } else if (mode === 'pause') {
    setMode('play');
  }
}

// Keep the same toggle when moving between the compact menu and the HUD.
const compactMenu = matchMedia('(max-width: 620px), (max-height: 520px)');
function placeSoundButton() {
  const sound = $('btn-sound');
  if (mode === 'menu' && compactMenu.matches) {
    if (howOpen) $('btn-how-close').before(sound);
    else $('btn-how').after(sound);
  } else if (sound.nextElementSibling !== $('btn-pause')) {
    $('btn-pause').before(sound);
  }
}
compactMenu.addEventListener('change', placeSoundButton);

function toggleSound() {
  save.sound = !save.sound;
  sfx.enabled = save.sound;
  persist();
  syncSoundButton();
}

function syncSoundButton() {
  const b = $('btn-sound');
  b.classList.toggle('off', !save.sound);
  b.setAttribute('aria-pressed', String(save.sound));
}

// ---------- events from the simulation ----------

// Screen position of the middle of a cell, for the 2D effects.
function cellScreen(col, row, lift = 0.4) {
  return stage.cellToScreen(col + 0.5, row + 0.5, cellTop(game, col, row) + lift);
}

function handleEvents() {
  for (const e of game.events) {
    switch (e.type) {
      case 'handoff':
        setMode('ready');
        break;
      case 'hop':
        sfx.play('hop');
        break;
      case 'bump':
        sfx.play('bump');
        break;
      case 'souvenir': {
        const city = game.city;
        if (e.coins === SOUVENIR_COST && !collected(city)) {
          save.souvenirs.push(city.id);
          persist();
          revealTreat(city);
        }
        sfx.play('souvenir');
        const s = cellScreen(e.col, e.row);
        fx.burst(s.x, s.y, ['#ffd84a', '#fff', '#f2b632'], 12);
        fx.text(s.x, s.y - 10, '+100', '#ffd84a');
        break;
      }
      case 'heart': {
        sfx.play('heart');
        const s = cellScreen(e.col, e.row);
        fx.burst(s.x, s.y, ['#ff4f64', '#fff', '#ff9aa8'], 16);
        fx.text(s.x, s.y - 10, 'EXTRA LIFE', '#ff8a98');
        break;
      }
      case 'close': {
        sfx.play('close');
        const s = cellScreen(e.col, e.row, 0.7);
        fx.text(s.x, s.y, 'CLOSE CALL +50', '#7fe3ff');
        break;
      }
      case 'die':
        drag = null;
        if (e.cause === 'hit') {
          sfx.play('die');
          fx.shake = 1;
          const s = stage.cellToScreen(e.x, e.y, 0.4);
          fx.burst(s.x, s.y, ['#fff', '#ffd84a', '#ff5a4a'], 18, 220);
        } else {
          sfx.play('timeout');
          const s = stage.cellToScreen(e.x, e.y, 0.9);
          fx.text(s.x, s.y, "TIME'S UP", '#fff');
        }
        break;
      case 'photo': {
        drag = null;
        sfx.play('photo');
        fx.flash = 0.85;
        const s = cellScreen(e.col, e.row, 0.9);
        fx.burst(s.x, s.y, ['#fff', '#ffd84a', '#7fe3ff'], 20, 200);
        fx.text(s.x, s.y + 10, `PHOTO +${e.bonus}`, '#fff');
        break;
      }
    }
  }
  game.events.length = 0;
}

// ---------- HUD ----------

let hudCache = {};
function setText(id, value) {
  if (hudCache[id] === value) return;
  hudCache[id] = value;
  $(id).textContent = value;
}

function updateHud() {
  if (mode === 'menu' || mode === 'setup') return;
  const city = game.city;
  setText('hud-count', `${String(city.index + 1).padStart(2, '0')}/${CITIES.length}`);
  setText('hud-city', city.name);
  const team = game.team;
  setText('hud-score', team ? `P${team.active + 1} · ${team.leg === 1 ? '◆' : 'Photo'}` : String(game.score).padStart(5, '0'));
  if (team) {
    [...$('team-lives').children].forEach((el, i) => {
      const active = i === team.active;
      const lives = active ? game.lives : team.waiting.lives;
      const label = `P${i + 1} ♥${lives}`;
      if (el.textContent !== label) el.textContent = label;
      el.classList.toggle('current', active);
    });
  }
  const owned = collected(city);
  if (!owned) setText('hud-coins', game.coins + '/' + SOUVENIR_COST);
  if (hudCache.owned !== owned) {
    hudCache.owned = owned;
    if (owned) $('hud-coins').innerHTML = miniature(city) + ' ✓';
    $('hud-coins').classList.toggle('collected', owned);
    $('hud-coins').title = city.treatName + (owned ? ' collected' : ` — collect ${SOUVENIR_COST} gold coins`);
  }
  if (hudCache.lives !== game.lives) {
    hudCache.lives = game.lives;
    [...$('hud-lives').children].forEach((el, i) => el.classList.toggle('lost', i >= game.lives));
    $('hud-lives').setAttribute('aria-label', `Lives: ${game.lives} of 3`);
  }
  setText('hud-time', String(Math.ceil(Math.max(0, game.timeLeft))));
  const frac = Math.max(0, game.timeLeft / city.time);
  const fill = $('hud-timer-fill');
  fill.style.transform = `scaleX(${frac.toFixed(4)})`;
  const level = frac > 0.5 ? 'ok' : frac > 0.25 ? 'warn' : 'low';
  if (hudCache.level !== level) {
    hudCache.level = level;
    fill.dataset.level = level;
    $('hud-clock').dataset.level = level;
  }
}

// ---------- input ----------

const KEY_DIR = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
};

function move(dir) {
  if (mode === 'play') game.input(dir);
  else if (mode === 'intro') introT = Math.min(introT, 0.05);
}

function confirm() {
  if (mode === 'intro') introT = 0;
  else if (mode === 'menu' && howOpen) setHow(false);
  else if (PRIMARY[mode]) $(PRIMARY[mode]).click();
}

window.addEventListener('keydown', (e) => {
  if ($('app').inert || $('keepsake').open) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  sfx.unlock();
  if (mode === 'setup' || (mode === 'menu' && e.target.type === 'radio')) {
    if (e.key === 'Escape' && mode === 'setup') closeSetup();
    else if (e.key === 'Enter' && mode === 'menu') {
      // Focus moves into the form. Do not also submit it with this key.
      e.preventDefault();
      confirm();
    }
    return;
  }
  if (e.repeat && mode === 'ready') { e.preventDefault(); return; }
  if (mode === 'play' && e.key.toLowerCase() === 'c' && !e.repeat) bonus.collect();
  const dir = KEY_DIR[e.key];
  if (dir) {
    e.preventDefault();
    if (e.repeat) return;
    held = dir;
    holdT = 0;
    move(dir);
    return;
  }
  if (e.key === 'Enter' || e.key === ' ') {
    if (document.activeElement && document.activeElement.tagName === 'BUTTON' && mode !== 'play') return;
    e.preventDefault();
    if (!e.repeat) confirm();
  } else if (e.key === 'Escape' && mode === 'menu') {
    setHow(false);
  } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
    togglePause();
  } else if (e.key === 'm' || e.key === 'M') {
    toggleSound();
  }
});

window.addEventListener('keyup', (e) => {
  if (KEY_DIR[e.key] === held) held = null;
});

// Drag steps are sampled only while idle. Never queue a step behind a hop.
let drag = null;
const canvas = $('game');
canvas.addEventListener('pointerdown', (e) => {
  sfx.unlock();
  if (drag || !e.isPrimary || e.button !== 0) return;
  if (mode !== 'play' || !['idle', 'hop'].includes(game.player.state)) return;
  const tap = bonus.hit(e);
  const mouse = e.pointerType === 'mouse';
  if (mouse && !tap) return;
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId, tap, mouse };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== drag?.id) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) >= 10) drag.tap = false;
  if (drag.mouse) return;
  if (game.player.state === 'idle') {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  }
  if (drag.tap) return;
  drag.x = e.clientX;
  drag.y = e.clientY;
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(event, (e) => {
    if (e.pointerId !== drag?.id) return;
    if (event === 'pointerup' && drag.tap && bonus.hit(e)
        && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) bonus.collect();
    drag = null;
  });
}

$('btn-route').addEventListener('click', () => buildPicker());
$('btn-treats').addEventListener('click', () => buildPicker('treats'));
$('btn-encounters').addEventListener('click', () => buildPicker('encounters'));
$('btn-play').addEventListener('click', () => chooseCity(nextStop(save, CITIES)));
$('btn-ready').addEventListener('click', () => {
  game.team.ready = false;
  setMode('play');
});
$('ready-quit').addEventListener('click', toMenu);
$('btn-next').addEventListener('click', () => startCity(followingCity, game.score));
$('btn-retry').addEventListener('click', () => startCity(cityIndex, startScore));
$('btn-over-menu').addEventListener('click', toMenu);
$('btn-win-menu').addEventListener('click', toMenu);
$('btn-resume').addEventListener('click', togglePause);
$('btn-quit').addEventListener('click', toMenu);
$('btn-pause').addEventListener('click', togglePause);
$('btn-how').addEventListener('click', () => setHow(true));
$('btn-how-close').addEventListener('click', () => setHow(false));
$('btn-sound').addEventListener('click', () => {
  sfx.unlock();
  toggleSound();
});
window.addEventListener('blur', () => {
  held = null;
  // A touch gesture can briefly blur the window while the game stays visible.
  if (mode === 'play' && !drag && !window.matchMedia('(pointer: coarse)').matches) togglePause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') togglePause();
});
document.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- loop ----------

function step(dt) {
  clock += dt;
  fx.update(dt);
  if (mode === 'menu' || mode === 'setup') {
    game.update(dt);
    return;
  }
  if (mode === 'pause' || mode === 'ready') return;
  if (mode === 'intro') {
    game.t += dt;
    introT -= dt;
    if (introT <= 0) {
      if (game.team) game.team.ready = true;
      setMode(game.team ? 'ready' : 'play');
    }
    return;
  }
  if (mode !== 'play') {
    game.t += dt; // keep the traffic flowing behind the result cards
    return;
  }
  if (held) {
    holdT += dt;
    if (holdT > 0.2) {
      holdT -= 0.11;
      game.input(held);
    }
  }
  const SUB = 1 / 120;
  let left = dt;
  while (left > 1e-6 && !game.done) {
    const d = Math.min(SUB, left);
    game.update(d);
    left -= d;
  }
  handleEvents();
  if (mode === 'ready') return;
  // sounds driven by the state of the road
  let warn = false;
  for (const st of game.streams) {
    if (!st.express || st.row < 0) continue;
    const h = game.half[st.row];
    if (expressWarning(st, game.t, CENTER - h - 1, CENTER + h + 2) > 0) warn = true;
  }
  if (warn && !sirenOn) sfx.play('siren');
  sirenOn = warn;
  if (game.timeLeft < 8 && game.player.state !== 'dead' && game.player.state !== 'photo') {
    const sec = Math.ceil(game.timeLeft);
    if (sec !== lastTick) {
      lastTick = sec;
      sfx.play('tick');
    }
  }
  if (game.done === 'clear') onClear();
  else if (game.done === 'over') onOver();
}

const pins = document.querySelectorAll('.pin');
let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  step(dt);
  stage.shake = fx.shake;
  stage.update(clock, mode === 'pause' || mode === 'ready' ? 0 : dt);
  pins.forEach((pin, i) => {
    pin.hidden = !game.team || mode !== 'play' || (i === game.team.active && game.player.state === 'dead');
    if (pin.hidden) return;
    const { x, y } = stage.labels[i];
    pin.style.left = x + 'px';
    pin.style.top = y + 'px';
    pin.classList.toggle('current', i === game.team.active);
  });
  if (mode === 'play') {
    bonus.update(game, dt);
    if (drag && $('guest').hidden) drag.tap = false;
  }
  stage.render();
  fx.draw();
  updateHud();
  requestAnimationFrame(frame);
}

// The scene keeps the landmarks clear of the HUD; below that, the field runs
// to the bottom and both sides of the screen.
let refitTimer = 0;
function layout() {
  bonus.hide();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const top = $('hud').offsetHeight || 56;
  stage.resize(w, h, { top, bottom: 0 });
  clearTimeout(refitTimer);
  refitTimer = setTimeout(refit, 120); // wait for the resize to settle
}
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', layout);
syncSoundButton();
await Promise.all([loadParts(), ...CITIES.map((c) => loadCity(c.id))]);
// Measure the screen first, so the menu's city is built for its real shape.
layout();
toMenu();
if (params.has('city')) {
  // developer shortcut: ?city=7 jumps straight to the seventh city
  const i = Math.max(1, Math.min(CITIES.length, parseInt(params.get('city'), 10) || 1)) - 1;
  startCity(i, 0);
}
if (params.has('debug')) window.walker = { get game() { return game; }, get mode() { return mode; }, save };
requestAnimationFrame(frame);
