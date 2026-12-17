// Game loop, input, menus and saved progress.

import { CITIES } from './cities.js';
import { Game, expressWarning, CENTER } from './world.js';
import { Stage, loadParts } from './gfx/stage.js';
import { loadCity } from './gfx/cities/index.js';
import { cellTop } from './gfx/ground.js';
import { Fx } from './fx2d.js';
import { Sfx } from './audio.js';

const SAVE_KEY = 'walker.save.v1';
const $ = (id) => document.getElementById(id);

function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY)) || {};
    return {
      unlocked: Math.max(0, Math.min(CITIES.length - 1, s.unlocked | 0)),
      finished: !!s.finished,
      best: s.best | 0,
      sound: s.sound !== false,
    };
  } catch {
    return { unlocked: 0, finished: false, best: 0, sound: true };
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

const SCREENS = ['menu', 'intro', 'pause', 'clear', 'over', 'win'];

// The button a screen leads with: Enter and Space press it.
const PRIMARY = { menu: 'btn-play', clear: 'btn-next', over: 'btn-retry', win: 'btn-win-menu', pause: 'btn-resume' };

function show(name) {
  for (const s of SCREENS) $(`screen-${s}`).classList.toggle('hidden', s !== name);
  document.body.classList.toggle('playing', mode === 'play' || mode === 'intro');
  document.body.classList.toggle('in-game', mode !== 'menu');
  document.body.dataset.mode = mode; // the stylesheet shows and hides HUD parts by mode
  const pause = $('btn-pause');
  pause.style.visibility = mode === 'play' || mode === 'pause' ? 'visible' : 'hidden';
  pause.setAttribute('aria-label', mode === 'pause' ? 'Resume' : 'Pause');
  // after a result or a pause, put the keyboard on the screen's main button
  if (name && name !== 'menu' && PRIMARY[name]) $(PRIMARY[name]).focus({ preventScroll: true });
}

function setMode(m) {
  mode = m;
  show(m === 'play' ? null : m);
}

// ---------- menu ----------

// Three-letter city codes for stamps and the boarding pass.
const CODES = {
  copenhagen: 'CPH', paris: 'PAR', london: 'LON', barcelona: 'BCN', buenosaires: 'BUE',
  mexico: 'MEX', rome: 'ROM', tbilisi: 'TBS', santiago: 'SCL', lima: 'LIM',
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

function buildPicker() {
  const picker = $('city-picker');
  picker.innerHTML = '';
  let stamps = 0;
  CITIES.forEach((city, i) => {
    const open = i <= save.unlocked;
    const done = i < save.unlocked || save.finished;
    if (done) stamps += 1;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `dest ${done ? 'is-done' : open ? 'is-next' : 'is-locked'}`;
    b.disabled = !open;
    b.style.setProperty('--c', city.stamp);
    b.style.setProperty('--r', tiltOf(i));
    const mark = done ? stampSvg(city, i) : open ? `<span class="dest-code">${codeOf(city)}</span>` : icon('lock');
    b.innerHTML = `<span class="dest-mark">${mark}</span><span class="dest-name">${city.name}</span>`;
    b.setAttribute('aria-label', done ? `${city.name}, stamped. Play it again` : open ? `Start in ${city.name}` : `${city.name}, locked`);
    b.addEventListener('click', () => startCity(i, 0));
    picker.appendChild(b);
  });
  $('menu-best').textContent = save.best ? fmt(save.best) : '\u2013';
  $('menu-stamps').textContent = `${stamps} / ${CITIES.length}`;
  $('route-note').textContent = stamps === CITIES.length ? 'Passport full. Replay any city'
    : stamps ? 'Choose a stamped city to replay it' : 'Ten stamps to collect';
  $('btn-play-label').textContent = save.unlocked > 0 ? `Continue in ${CITIES[save.unlocked].name}` : 'Start in Copenhagen';
}

// The how-to-play panel swaps places with the title panel.
let howOpen = false;
function setHow(open) {
  if (open === howOpen) return;
  howOpen = open;
  $('screen-menu').classList.toggle('show-how', open);
  $('how').hidden = !open;
  $('btn-how').setAttribute('aria-expanded', String(open));
  (open ? $('btn-how-close') : $('btn-how')).focus({ preventScroll: true });
}

// Every game is built for the screen as it is now: the field fills it.
function makeGame(city, opts = {}) {
  return new Game(city, { ...opts, view: stage.viewFor(city.rows.length + 2) });
}

function setGame(g) {
  game = g;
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
  const g = new Game(old.city, { view, demo: old.demo, carry: old.demo ? null : old.snapshot() });
  g.done = old.done;
  g.clearBonus = old.clearBonus;
  if (!old.demo) g.timeLeft = old.city.time;
  setGame(g);
}

function toMenu() {
  setGame(makeGame(CITIES[save.unlocked], { demo: true }));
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

function startCity(i, score) {
  cityIndex = i;
  startScore = score;
  const city = CITIES[i];
  setGame(makeGame(city, { score }));
  fx.clear();
  held = null;
  sirenOn = false;
  $('intro-count').textContent = `City ${i + 1} of ${CITIES.length}`;
  $('intro-name').textContent = city.name;
  $('intro-country').textContent = city.country;
  $('intro-tip').textContent = city.tip;
  $('intro-from').textContent = i > 0 ? codeOf(CITIES[i - 1]) : 'HOME';
  $('intro-code').textContent = codeOf(city);
  $('intro-souvenir').textContent = city.souvenir;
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

function onClear() {
  const city = game.city;
  save.best = Math.max(save.best, game.score);
  if (cityIndex === CITIES.length - 1) {
    save.finished = true;
    persist();
    sfx.play('win');
    // a passport spread: five stamps on each page
    $('win-passport').innerHTML = [0, 5].map((first) => `<div class="pp-page">${
      CITIES.slice(first, first + 5).map((c, k) => {
        const i = first + k;
        return `<div class="pp-stamp" style="--c:${c.stamp};--r:${tiltOf(i)};--i:${i}"><div class="mark">${stampSvg(c, i)}</div><span class="dest-name">${c.name}</span></div>`;
      }).join('')}</div>`).join('');
    $('win-score').innerHTML = field('Final score', fmt(game.score)) + field('Best', fmt(save.best));
    setMode('win');
    return;
  }
  save.unlocked = Math.max(save.unlocked, cityIndex + 1);
  persist();
  sfx.play('clear');
  const stamp = $('clear-stamp');
  stamp.style.setProperty('--c', city.stamp);
  stamp.style.setProperty('--r', tiltOf(cityIndex));
  stamp.innerHTML = stampSvg(city, cityIndex);
  stamp.style.animation = 'none';
  void stamp.offsetWidth;
  stamp.style.animation = '';
  const lives = game.lives * 200;
  const road = Math.max(0, game.score - startScore - 500 - lives);
  $('clear-title').textContent = `${city.name}, stamped!`;
  $('clear-tally').innerHTML = `
    <dt style="--i:0">On the road</dt><dd style="--i:0">+${fmt(road)}</dd>
    <dt style="--i:1">City bonus</dt><dd style="--i:1">+500</dd>
    <dt style="--i:2">Lives left (${game.lives} × 200)</dt><dd style="--i:2">+${lives}</dd>
    <dt class="total" style="--i:3">Score</dt><dd class="total" style="--i:3" id="clear-total">${fmt(game.score)}</dd>`;
  $('btn-next-label').textContent = `Next: ${CITIES[cityIndex + 1].name}`;
  setMode('clear');
  countUp($('clear-total'), startScore, game.score, 1400);
}

function onOver() {
  save.best = Math.max(save.best, game.score);
  persist();
  sfx.play('over');
  $('over-stamp').innerHTML = `<span class="dest-code">${codeOf(game.city)}</span><small>Not stamped<br>yet</small>`;
  $('over-title').textContent = `${game.city.name} wins this round`;
  $('over-text').textContent = `You scored ${fmt(game.score)}. Try the city again with fresh lives and the score you arrived with.`;
  setMode('over');
}

function togglePause() {
  if (mode === 'play') {
    held = null;
    setMode('pause');
  } else if (mode === 'pause') {
    setMode('play');
  }
}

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
      case 'hop':
        sfx.play('hop');
        break;
      case 'bump':
        sfx.play('bump');
        break;
      case 'souvenir': {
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
  if (mode === 'menu') return;
  const city = game.city;
  setText('hud-count', `${String(city.index + 1).padStart(2, '0')}/${CITIES.length}`);
  setText('hud-city', city.name);
  setText('hud-score', String(game.score).padStart(5, '0'));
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
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  sfx.unlock();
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

// swipe to move, tap to step forward
let swipe = null;
const canvas = $('game');
canvas.addEventListener('pointerdown', (e) => {
  sfx.unlock();
  if (e.pointerType === 'mouse') return;
  if (!document.body.classList.contains('touch')) {
    document.body.classList.add('touch');
    layout();
  }
  swipe = { x: e.clientX, y: e.clientY, t: performance.now(), fired: false, id: e.pointerId };
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    // capture is a nicety; swipes still work without it
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (!swipe || e.pointerId !== swipe.id) return;
  const dx = e.clientX - swipe.x;
  const dy = e.clientY - swipe.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
  move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  swipe.x = e.clientX;
  swipe.y = e.clientY;
  swipe.fired = true;
});
const endSwipe = (e) => {
  if (!swipe || e.pointerId !== swipe.id) return;
  if (!swipe.fired && performance.now() - swipe.t < 350 && e.type === 'pointerup') move('up');
  swipe = null;
};
canvas.addEventListener('pointerup', endSwipe);
canvas.addEventListener('pointercancel', endSwipe);

for (const pad of document.querySelectorAll('.pad')) {
  const dir = pad.dataset.dir;
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    sfx.unlock();
    pad.classList.add('active');
    held = dir;
    holdT = 0;
    move(dir);
  });
  const up = () => {
    pad.classList.remove('active');
    if (held === dir) held = null;
  };
  pad.addEventListener('pointerup', up);
  pad.addEventListener('pointercancel', up);
  pad.addEventListener('pointerleave', up);
}
if (window.matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');

$('btn-play').addEventListener('click', () => startCity(save.unlocked, 0));
$('btn-next').addEventListener('click', () => startCity(cityIndex + 1, game.score));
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
  if (mode === 'play') togglePause();
});
document.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- loop ----------

function step(dt) {
  clock += dt;
  fx.update(dt);
  if (mode === 'menu') {
    game.update(dt);
    return;
  }
  if (mode === 'pause') return;
  if (mode === 'intro') {
    game.t += dt;
    introT -= dt;
    if (introT <= 0) setMode('play');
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

let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  step(dt);
  stage.shake = fx.shake;
  stage.update(clock, mode === 'pause' ? 0 : dt);
  stage.render();
  fx.draw();
  updateHud();
  requestAnimationFrame(frame);
}

// The scene keeps the landmarks clear of the HUD; below that, the field runs
// to the bottom and both sides of the screen. The touch pad sits over it.
let refitTimer = 0;
function layout() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  document.body.classList.toggle('upright', w / h < 0.75);
  const top = $('hud').offsetHeight || 56;
  stage.resize(w, h, { top, bottom: 0 });
  clearTimeout(refitTimer);
  refitTimer = setTimeout(refit, 120); // wait for the resize to settle
}
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', layout);
syncSoundButton();
await Promise.all([loadParts(), ...CITIES.map((c) => loadCity(c.id))]);
toMenu();
layout();
if (params.has('city')) {
  // developer shortcut: ?city=7 jumps straight to the seventh city
  const i = Math.max(1, Math.min(CITIES.length, parseInt(params.get('city'), 10) || 1)) - 1;
  startCity(i, 0);
}
if (params.has('debug')) window.walker = { get game() { return game; }, get mode() { return mode; }, save };
requestAnimationFrame(frame);
