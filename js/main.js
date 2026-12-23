// Game loop, input, menus and saved progress.

import { language, t, cityText } from './i18n.js';
import { setupLanguagePicker } from './language-ui.js';
import { visitor, visitorName, visitorNote, star } from './gfx/visitors.js';
import { savedStars } from './stars.js';
import { cityStars, badge } from './star-ui.js';
import { setupTeam, handoff } from './team-ui.js';
import { CITIES } from './cities.js';
import { Game, SOUVENIR_COST, expressWarning, CENTER } from './world.js';
import { Stage, loadParts } from './gfx/stage.js';
import { CITY_GFX, loadCity } from './gfx/cities/index.js';
import { waitForCity, closeLoading } from './loading.js';
import { cellTop } from './gfx/ground.js';
import { Fx } from './fx2d.js';
import { routeProgress, nextStop } from './progress.js';
import { Music } from './music.js';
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
      music: (s.music ?? s.sound) !== false, // respect old muted saves
      character: ['Woman', 'Non-binary'].includes(s.character) ? s.character : 'Man',
    };
  } catch {
    return { ...routeProgress({}, CITIES), best: 0, stars: [], souvenirs: [], sound: true, music: true, character: 'Man' };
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
stage.setCharacter(save.character);
const music = new Music();
const settings = $('settings');
const sfx = new Sfx();

let party = null;
let mode = 'menu';
let game = null;
let cityIndex = 0;
let startScore = 0;
let clock = 0;
let lastTick = 0;
let sirenOn = false;
let held = null;
let holdT = 0;

const SCREENS = ['menu', 'setup', 'ready', 'intro', 'pause', 'clear', 'over', 'win'];

// The button a screen leads with: Enter and Space press it.
const PRIMARY = { intro: 'btn-intro', ready: 'btn-ready', menu: 'btn-play', clear: 'btn-next', over: 'btn-retry', win: 'btn-win-menu', pause: 'btn-resume' };

function show(name) {
  for (const s of SCREENS) $(`screen-${s}`).classList.toggle('hidden', s !== name);
  document.body.classList.toggle('in-game', mode !== 'menu' && mode !== 'setup');
  document.body.dataset.mode = mode; // the stylesheet shows and hides HUD parts by mode
  const pause = $('btn-pause');
  pause.style.visibility = mode === 'play' || mode === 'pause' ? 'visible' : 'hidden';
  const label = t(mode === 'pause' ? 'resume' : 'pause');
  pause.setAttribute('aria-label', label);
  pause.title = label + ' (P)';
  placeSettingsButton();
  // after a result or a pause, put the keyboard on the screen's main button
  if (name && name !== 'menu' && PRIMARY[name]) $(PRIMARY[name]).focus({ preventScroll: true });
}

const bonus = cityStars(stage, save.stars, (x, y) => {
  persist();
  fx.burst(x, y, ['#ffb600', '#fff09c', '#ffdc42'], 26);
  fx.text(x, y, t('starReward'), '#ffe170');
  sfx.play('souvenir');
});

function setMode(m) {
  bonus.hide();
  drag = null;
  if (game?.team) held = null;
  if (m === 'ready') handoff(game);
  if (m !== 'play') $('reward').replaceChildren();
  mode = m;
  syncMusic();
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
const fmt = (n) => n.toLocaleString(language.locale);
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
  const { name, country } = cityText(city);
  return `<svg class="stamp-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><g filter="url(#ink)">`
    + `<g fill="none" stroke="currentColor">${STAMP_FRAMES[i % STAMP_FRAMES.length]}<circle class="ring-inner" cx="60" cy="60" r="35.5" stroke-width="1.3"/></g>`
    + `<g fill="currentColor" text-anchor="middle">`
    + `<text class="t-name"><textPath href="#arc-top" startOffset="50%">${name.toLocaleUpperCase(language.locale)}</textPath></text>`
    + `<text class="t-country"><textPath href="#arc-bot" startOffset="50%">${country.toLocaleUpperCase(language.locale)}</textPath></text>`
    + `<text class="t-small" x="60" y="44.5">${t('stampNumber', { n: no })}</text>`
    + `<text class="t-code" x="60" y="71">${codeOf(city)}</text>`
    + `<text class="t-small" x="60" y="84">${t('arrived')}</text>`
    + `</g></g></svg>`;
}

const collected = city => save.souvenirs.includes(city.id);

// The strip is rendered from 24 views of the same model. Frame zero is the icon.
function miniature(city) {
  return `<span aria-hidden="true" class="miniature" style="background-image:url('assets/souvenirs/${city.id}.webp')"></span>`;
}

// New art on every opening replays its entrance: the treat spins once, the City Star steps in.
function inspectKeepsake(city, name, art, note) {
  $('keepsake-city').textContent = cityText(city).name;
  $('keepsake-name').textContent = name;
  $('keepsake-art').innerHTML = art;
  $('keepsake-note').textContent = note;
  $('keepsake').showModal();
}

let rewardTimer;
function revealTreat(city) {
  const reward = $('reward');
  reward.innerHTML = `${miniature(city)}<div><span>${t('treatReward')}</span><strong>${cityText(city).treatName}</strong></div>`;
  clearTimeout(rewardTimer);
  rewardTimer = setTimeout(() => reward.replaceChildren(), 2600);
}

let pickerView;
function buildPicker(view = 'route') {
  pickerView = view;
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
  picker.setAttribute('aria-label', t(encounters ? 'encounterCollection' : inventory ? 'treatCollection' : 'chooseCity'));
  let stamps = 0;
  CITIES.forEach((city, i) => {
    const { name: cityName, treatName, treatNote } = cityText(city);
    const open = i <= save.unlocked;
    const done = save.stamps.includes(city.id);
    if (done) stamps += 1;
    const b = document.createElement('button');
    b.type = 'button';
    b.disabled = !open;
    let select = () => chooseCity(i);
    if (inventory) {
      const owned = encounters ? save.stars.includes(city.id) : collected(city);
      const name = encounters ? visitorName(city.id) : treatName;
      const art = encounters ? visitor(city.id) : miniature(city);
      const action = owned ? t(encounters ? 'portrait' : 'viewTreat') : t(open ? 'play' : 'cityLocked');
      b.disabled = !owned && !open;
      b.className = 'dest ' + (owned ? 'owned' : 'missing');
      b.innerHTML = `<span class="dest-mark" aria-hidden="true">${art}</span>
        <span class="dest-name">${name}</span><span class="dest-name">${cityName}</span>`;
      b.setAttribute('aria-label', t(owned ? 'owned' : 'missing', { city: cityName, name, action }));
      if (owned) select = () => encounters
        ? inspectKeepsake(city, name, `<span class="portrait">${art}</span><span class="portrait-star">${star}</span>`, visitorNote(city.id))
        : inspectKeepsake(city, name, art, treatNote);
    } else {
      b.className = `dest ${done ? 'is-done' : open ? 'is-next' : 'is-locked'}`;
      b.style.setProperty('--c', city.stamp);
      b.style.setProperty('--r', tiltOf(i));
      const mark = done ? stampSvg(city, i) : open ? `<span class="dest-code">${codeOf(city)}</span>` : icon('lock');
      b.innerHTML = `<span class="dest-mark">${mark}</span>${badge(city.id, save.stars)}<span class="dest-name">${cityName}</span>`;
      const label = t(done ? 'stamped' : open ? 'start' : 'locked', { city: cityName });
      b.setAttribute('aria-label', save.stars.includes(city.id) ? t('hasStar', { label }) : label);
    }
    b.addEventListener('click', select);
    picker.appendChild(b);
  });
  $('menu-best').textContent = save.best ? fmt(save.best) : '\u2013';
  $('menu-stamps').textContent = `${stamps} / ${CITIES.length}`;
  $('route-note').textContent = encounters
    ? t(save.stars.length ? 'portraitHint' : 'starHint')
    : inventory ? t(save.souvenirs.length ? 'treatHint' : 'coinHint', { cost: SOUVENIR_COST })
    : t('stars', { count: save.stars.length, total: CITIES.length });
  const next = CITIES[nextStop(save, CITIES)];
  $('btn-play-label').textContent = t(save.unlocked > 0 ? 'continue' : 'start', { city: cityText(next).name });
}

// The how-to-play panel swaps places with the title panel.
let howOpen = false;
function setHow(open) {
  if (open === howOpen) return;
  howOpen = open;
  $('screen-menu').classList.toggle('show-how', open);
  $('how').hidden = !open;
  $('btn-how').setAttribute('aria-expanded', String(open));
  placeSettingsButton();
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
  fitFx();
}

// The effects canvas matches the window and scales its text to one cell.
function fitFx() {
  const a = stage.cellToScreen(CENTER, game.last + 0.5);
  const b = stage.cellToScreen(CENTER + 1, game.last + 0.5);
  fx.resize(stage.width, stage.height, b.x - a.x);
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
    fitFx();
    return;
  }
  // A solo walker taking a photo or falling is not carried over: wait until
  // that ends, or the last photo or the last life would be lost.
  const state = game.player.state;
  if (!game.team && !game.demo && !game.done && (state === 'photo' || state === 'dead')) {
    stage.fit();
    fitFx();
    clearTimeout(refitTimer);
    refitTimer = setTimeout(refit, 200);
    return;
  }
  const old = game;
  const g = new Game(old.city, { view, team: old.team && party, demo: old.demo, carry: old.demo ? null : old.snapshot() });
  g.done = old.done;
  if (old.team) g.team.refit(g, old);
  setGame(g);
}

// Most cities' art arrives behind the menu. If the player is quicker, the
// loading screen covers the game, which takes no input until the art is here.
// After a failed download that screen stays and asks for a reload.
async function withArt(city, go) {
  if (CITY_GFX[city.id]) return go();
  $('app').inert = true;
  if (!await waitForCity(city, loadCity(city.id))) return;
  $('app').inert = false;
  go();
  closeLoading();
}

function toMenu() {
  withArt(CITIES[nextStop(save, CITIES)], showMenu);
}

function showMenu() {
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
  $('team-city').textContent = cityText(CITIES[i]).name + ' · ' + t('two');
  setMode('setup');
  $('team-form').querySelector('input:checked').focus();
}

function closeSetup() {
  setMode('menu');
  $('btn-play').focus();
}

function describeMode() {
  $('menu-intro').textContent = t($('two').checked ? 'teamIntro' : 'soloIntro');
}
$('mode-choice').addEventListener('change', describeMode);

function refreshLanguage() {
  describeMode();
  setupTeam(options => {
    party = options;
    startCity(cityIndex, 0);
  }, closeSetup);
}

refreshLanguage();
setupLanguagePicker(() => {
  refreshLanguage();
  buildPicker(pickerView);
  stage.setGame(game); // refresh the demo only if it has translated signs
});

function startCity(i, score) {
  withArt(CITIES[i], () => arrive(i, score));
}

function arrive(i, score) {
  cityIndex = i;
  startScore = score;
  const city = CITIES[i];
  music.select(i);
  bonus.start(city);
  setGame(makeGame(city, { score, team: party }));
  fx.clear();
  held = null;
  sirenOn = false;
  $('intro-count').textContent = t('cityCount', { n: i + 1, total: CITIES.length });
  const { name, country, tip } = cityText(city);
  $('intro-name').textContent = name;
  $('intro-country').textContent = country;
  $('intro-tip').textContent = tip;
  $('intro-from').textContent = i > 0 ? codeOf(CITIES[i - 1]) : t('home');
  $('intro-code').textContent = codeOf(city);
  $('intro-goal').textContent = collected(city) ? t('collected') : t('getCoins', { cost: SOUVENIR_COST });
  $('intro-treat').innerHTML = miniature(city);
  $('intro-name').style.setProperty('--len', Math.max(7, name.length)); // long names shrink to fit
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
        return `<div class="pp-stamp" style="--c:${c.stamp};--r:${tiltOf(i)};--i:${i}"><div class="mark">${stampSvg(c, i)}</div>${badge(c.id, save.stars)}<span class="dest-name">${cityText(c).name}</span></div>`;
      }).join('')}</div>`).join('');
    $('win-score').innerHTML = field(t('finalScore'), fmt(game.score)) + field(t(game.team ? 'soloBest' : 'best'), fmt(save.best));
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
  $('clear-title').textContent = game.team ? t('both') : t('clear', { city: cityText(city).name });
  $('clear-tally').innerHTML = `
    <dt style="--i:0">${miniature(city)} ${cityText(city).treatName}</dt><dd style="--i:0">${collected(city) ? t('collected') : t('coins', { count: game.coins, cost: SOUVENIR_COST })}</dd>
    <dt style="--i:0">${t('road')}</dt><dd style="--i:0">+${fmt(road)}</dd>
    <dt style="--i:1">${t('bonus')}</dt><dd style="--i:1">+500</dd>
    <dt style="--i:2">${t('remaining', { count: remaining })}</dt><dd style="--i:2">+${fmt(lives)}</dd>
    <dt class="total" style="--i:3">${t('score')}</dt><dd class="total" style="--i:3" id="clear-total">${fmt(game.score)}</dd>`;
  $('btn-next-label').textContent = t('next', { city: cityText(CITIES[followingCity]).name });
  setMode('clear');
  countUp($('clear-total'), startScore, game.score, 1400);
}

function onOver() {
  if (!game.team) save.best = Math.max(save.best, game.score);
  persist();
  sfx.play('over');
  $('over-stamp').innerHTML = `<span class="dest-code">${codeOf(game.city)}</span><small>${t('blank')}</small>`;
  $('over-title').textContent = t('lost', { city: cityText(game.city).name });
  $('over-text').textContent = game.team
    ? t('teamLoss', { player: game.team.active + 1 })
    : t('soloLoss', { score: fmt(game.score) });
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

// Keep the same button when moving between the compact menu and the HUD.
const compactMenu = matchMedia('(max-width: 620px), (max-height: 520px)');
function placeSettingsButton() {
  const button = $('btn-settings');
  if (mode === 'menu' && compactMenu.matches) {
    if (howOpen) $('btn-how-close').before(button);
    else $('btn-how').after(button);
  } else if (button.nextElementSibling !== $('btn-pause')) {
    $('btn-pause').before(button);
  }
}
compactMenu.addEventListener('change', placeSettingsButton);

function syncMusic() {
  if (save.music && mode === 'play') music.play(sfx.ctx);
  else music.stop();
}

function applyAudio() {
  $('sound').checked = sfx.enabled = save.sound;
  $('music').checked = save.music;
  syncMusic();
}

let beforeMute;
function toggleSound() {
  if (save.sound || save.music) {
    beforeMute = { sound: save.sound, music: save.music };
    save.sound = save.music = false;
  } else {
    Object.assign(save, beforeMute ?? { sound: true, music: true });
  }
  applyAudio();
  persist();
}

// The game can pause behind the dialog, when the page is hidden.
settings.addEventListener('close', () => {
  if (mode === 'pause') $(PRIMARY.pause).focus({ preventScroll: true });
});

settings.addEventListener('change', ({ target }) => {
  if (target.name === 'character') {
    save.character = target.value;
    stage.setCharacter(save.character);
  } else {
    beforeMute = null;
    save.sound = $('sound').checked;
    save.music = $('music').checked;
    applyAudio();
  }
  persist();
});

// ---------- events from the simulation ----------

// Screen position of the middle of a cell, for the 2D effects.
function cellScreen(col, row, lift = 0.4) {
  return stage.cellToScreen(col + 0.5, row + 0.5, cellTop(game, col, row) + lift);
}

function handleEvents() {
  for (const e of game.events) {
    switch (e.type) {
      case 'handoff':
        lastTick = 0; // the next player's clock counts down afresh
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
        fx.text(s.x, s.y - 10, t('extraLife'), '#ff8a98');
        break;
      }
      case 'close': {
        sfx.play('close');
        const s = cellScreen(e.col, e.row, 0.7);
        fx.text(s.x, s.y, t('closeCall'), '#7fe3ff');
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
          fx.text(s.x, s.y, t('timeout'), '#fff');
        }
        break;
      case 'photo': {
        drag = null;
        sfx.play('photo');
        fx.flash = 0.85;
        const s = cellScreen(e.col, e.row, 0.9);
        fx.burst(s.x, s.y, ['#fff', '#ffd84a', '#7fe3ff'], 20, 200);
        fx.text(s.x, s.y + 10, t('photoBonus', { bonus: e.bonus }), '#fff');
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
  setText('hud-city', cityText(city).name);
  const team = game.team;
  setText('hud-score', team ? `${t('playerShort', { n: team.active + 1 })} · ${team.leg === 1 ? '◆' : t('photo')}` : String(game.score).padStart(5, '0'));
  if (team) {
    [...$('team-lives').children].forEach((el, i) => {
      const active = i === team.active;
      const lives = active ? game.lives : team.waiting.lives;
      const label = `${t('playerShort', { n: i + 1 })} ♥${lives}`;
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
    $('hud-coins').title = t(owned ? 'gotTreat' : 'needCoins', { name: cityText(city).treatName, cost: SOUVENIR_COST });
  }
  if (hudCache.lives !== game.lives) {
    hudCache.lives = game.lives;
    [...$('hud-lives').children].forEach((el, i) => el.classList.toggle('lost', i >= game.lives));
    $('hud-lives').setAttribute('aria-label', t('lifeCount', { n: game.lives }));
  }
  setText('hud-time', String(Math.ceil(Math.max(0, game.timeLeft))));
  const frac = Math.max(0, game.timeLeft / city.time);
  const fill = $('hud-timer-fill');
  const scale = `scaleX(${frac.toFixed(4)})`;
  if (hudCache.scale !== scale) {
    hudCache.scale = scale;
    fill.style.transform = scale;
  }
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

const MODIFIER_ONLY = new Set(['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'Fn', 'FnLock', 'OS']);

function move(dir) {
  if (mode === 'play') game.input(dir);
}

function confirm() {
  if (mode === 'menu' && howOpen) setHow(false);
  else if (PRIMARY[mode]) $(PRIMARY[mode]).click();
}

// Any click may start or wake the sound: it can be suspended while the game is
// paused, and the first city's jingle plays straight after the first click.
document.addEventListener('click', () => sfx.unlock(), true);

function dismissIntro() {
  if (game.team) game.team.ready = true;
  setMode(game.team ? 'ready' : 'play');
}

$('screen-intro').addEventListener('click', dismissIntro);

window.addEventListener('keydown', (e) => {
  // Holding Enter must not press a focused button again and again.
  if (e.repeat && e.key === 'Enter') e.preventDefault();
  if ($('app').inert || $('keepsake').open || settings.open) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (mode === 'intro') {
    // A modifier on its own or a function key (F5, F11, F12) is not a press to start.
    if (MODIFIER_ONLY.has(e.key) || /^F\d+$/.test(e.key)) return;
    e.preventDefault();
    sfx.unlock();
    if (!e.repeat) dismissIntro();
    return;
  }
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
  if (e.repeat && (mode === 'ready' || mode === 'play')) { e.preventDefault(); return; }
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
    if (document.activeElement && document.activeElement.tagName === 'BUTTON' && (mode !== 'play' || [$('btn-settings'), $('btn-pause')].includes(e.target))) return;
    e.preventDefault();
    if (!e.repeat) confirm();
  } else if (e.key === 'Escape' && mode === 'menu') {
    setHow(false);
  } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
    togglePause();
  } else if (e.key === 'm' || e.key === 'M') {
    if (!e.repeat) toggleSound();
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

// Use the same pointer stream as the walker in installed apps. Button taps
// must work even if no cancellable touchend or compatibility click arrives.
if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) {
  let tap = null;
  let suppressClickUntil = 0;
  // WebKit can keep an old hit-test layer after rotation. Check the live
  // control bounds even when a tap lands on the canvas or menu behind it.
  function controlAt({ clientX: x, clientY: y, target }) {
    if ($('app').inert) return null;
    const modal = document.querySelector('dialog[open]');
    if (!modal && mode === 'intro') return $('screen-intro');
    const root = modal || $('app');
    const direct = target.closest?.('button, label');
    if (direct && root.contains(direct)) return direct;
    // A fixed surface can report a stale origin after rotation. Its
    // children still have the correct distances from that origin.
    if (!modal) {
      const origin = root.getBoundingClientRect();
      x += origin.left;
      y += origin.top;
    }
    const contains = el => {
      const r = el.getBoundingClientRect();
      return x >= r.left && x < r.right && y >= r.top && y < r.bottom
        && getComputedStyle(el).visibility === 'visible';
    };
    const list = $('language-list');
    for (const el of root.querySelectorAll('button, label')) {
      // A language scrolled out of the open list has bounds but is not on screen.
      if (contains(el) && (!list.contains(el) || contains(list))) return el;
    }
    return null;
  }
  document.addEventListener('pointerdown', e => {
    suppressClickUntil = 0;
    tap = null;
    if (e.pointerType !== 'touch' || !e.isPrimary) return;
    const control = controlAt(e);
    if (!control) return;
    tap = { control, id: e.pointerId, x: e.clientX, y: e.clientY };
    // A tap recovered over the game canvas must never start a drag.
    if (e.target === canvas) e.stopPropagation();
  }, true);
  const moved = e => Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10;
  document.addEventListener('pointermove', e => {
    if (tap?.id === e.pointerId && moved(e)) tap = null;
  }, true);
  document.addEventListener('pointercancel', () => { tap = null; }, true);
  window.addEventListener('resize', () => { tap = null; });
  document.addEventListener('pointerup', e => {
    if (tap?.id !== e.pointerId) return;
    const { control } = tap;
    const activate = !moved(e) && control.isConnected;
    tap = null;
    if (!activate) return;
    suppressClickUntil = performance.now() + 700;
    control.click();
  }, true);
  // A native click may follow pointerup, even on the newly opened screen.
  // Another pointerdown clears the guard; keyboard and scripted clicks pass.
  document.addEventListener('click', e => {
    if (e.isTrusted && e.detail > 0 && performance.now() < suppressClickUntil) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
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
$('btn-pause').addEventListener('click', (e) => {
  togglePause();
  if (e.detail) e.currentTarget.blur(); // after a mouse click, Space must not pause again
});
$('btn-how').addEventListener('click', () => setHow(true));
$('btn-how-close').addEventListener('click', () => setHow(false));
$('btn-settings').addEventListener('click', () => {
  held = drag = null;
  if (game) game.buffer = null;
  settings.showModal();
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

function isFrozen() {
  return settings.open || mode === 'intro' || mode === 'pause' || mode === 'ready';
}

function step(dt) {
  clock += dt;
  fx.update(dt);
  if (mode === 'menu' || mode === 'setup') {
    game.update(dt);
    return;
  }
  if (isFrozen()) return;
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
  if (game.timeLeft >= 8) lastTick = 0; // the clock was reset: tick again from the first second
  else if (game.player.state !== 'dead' && game.player.state !== 'photo') {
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
  // Ask for the next frame first, so one faulty frame cannot stop the game.
  requestAnimationFrame(frame);
  // never backwards: a frame is stamped with its start, which can be before `prev`
  const dt = Math.max(0, Math.min(0.05, (now - prev) / 1000));
  prev = now;
  step(dt);
  stage.shake = fx.shake;
  stage.update(clock, isFrozen() ? 0 : dt);
  pins.forEach((pin, i) => {
    const hidden = !game.team || mode !== 'play' || (i === game.team.active && game.player.state === 'dead');
    if (pin.hidden !== hidden) pin.hidden = hidden;
    if (hidden) return;
    const { x, y } = stage.labels[i];
    const left = x + 'px';
    const top = y + 'px';
    if (pin.style.left !== left) pin.style.left = left;
    if (pin.style.top !== top) pin.style.top = top;
    pin.classList.toggle('current', i === game.team.active);
  });
  if (mode === 'play' && !settings.open) {
    bonus.update(game, dt);
    if (drag && $('guest').hidden) drag.tap = false;
  }
  stage.render();
  fx.draw();
  updateHud();
}

// The scene keeps the landmarks clear of the HUD; below that, the field runs
// to the bottom and both sides of the screen.
let refitTimer = 0;
function layout() {
  const w = $('stage').clientWidth;
  const h = $('stage').clientHeight;
  const top = $('hud').offsetHeight || 56;
  if (stage.width === w && stage.height === h && stage.insets.top === top) return;
  // A drag begun before rotation belongs to the previous playfield.
  if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
  drag = null;
  bonus.hide();
  stage.resize(w, h, { top, bottom: 0 });
  clearTimeout(refitTimer);
  refitTimer = setTimeout(refit, 120); // wait for the resize to settle
}
// On mobile, orientationchange can fire before the new viewport and safe
// areas settle. Measure the same boxes the browser uses for hit testing.
if (window.ResizeObserver) {
  const observer = new ResizeObserver(layout);
  observer.observe($('stage'));
  observer.observe($('hud'), { box: 'border-box' });
} else {
  window.addEventListener('resize', layout);
}
applyAudio();
settings.querySelector('input[value="' + save.character + '"]').checked = true;
// developer shortcut: ?city=7 jumps straight to the seventh city
const direct = params.has('city') ? Math.max(1, Math.min(CITIES.length, parseInt(params.get('city'), 10) || 1)) - 1 : null;
const first = CITIES[direct ?? nextStop(save, CITIES)];
const [, firstLoaded] = await Promise.all([loadParts(), loadCity(first.id)]);
// The splash shows this and offers a reload.
if (!firstLoaded) throw new Error(t('cityFailed', { city: cityText(first).name }));
// Measure the screen first, so the menu's city is built for its real shape.
layout();
showMenu();
if (direct !== null) arrive(direct, 0);
if (params.has('debug')) window.walker = { get game() { return game; }, get mode() { return mode; }, get stage() { return stage; }, save };
requestAnimationFrame(frame);

// The other cities arrive behind the menu. index.html waits for them before it
// makes the offline copy.
export const artLoaded = Promise.all(CITIES.map((c) => loadCity(c.id)));
