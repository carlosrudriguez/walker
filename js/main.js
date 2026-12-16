// Game loop, input, menus and saved progress.

import { CITIES } from './cities.js';
import { Game, expressWarning } from './world.js';
import { Stage, loadParts } from './gfx/stage.js';
import { loadCity } from './gfx/cities/index.js';
import { rowHeight } from './gfx/ground.js';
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

function show(name) {
  for (const s of SCREENS) $(`screen-${s}`).classList.toggle('hidden', s !== name);
  document.body.classList.toggle('playing', mode === 'play' || mode === 'intro');
  document.body.classList.toggle('in-game', mode !== 'menu');
  $('btn-pause').style.visibility = mode === 'play' || mode === 'pause' ? 'visible' : 'hidden';
}

function setMode(m) {
  mode = m;
  show(m === 'play' ? null : m);
}

// ---------- menu ----------

function buildPicker() {
  const picker = $('city-picker');
  picker.innerHTML = '';
  CITIES.forEach((city, i) => {
    const b = document.createElement('button');
    b.className = 'chip';
    const open = i <= save.unlocked;
    if (i < save.unlocked || save.finished) b.classList.add('done');
    b.disabled = !open;
    b.innerHTML = `<span class="n">${open ? i + 1 : '🔒'}</span>${city.name}`;
    b.setAttribute('aria-label', open ? `Start in ${city.name}` : `${city.name} (locked)`);
    b.addEventListener('click', () => startCity(i, 0));
    picker.appendChild(b);
  });
  $('menu-best').textContent = save.best ? `Best score: ${save.best.toLocaleString('en-GB')}` : '';
  $('btn-play').textContent = save.unlocked > 0 ? `Continue in ${CITIES[save.unlocked].name}` : 'Start in Copenhagen';
}

function setGame(g) {
  game = g;
  stage.setGame(g);
  hudCache = {};
}

function toMenu() {
  setGame(new Game(CITIES[save.unlocked], { demo: true }));
  buildPicker();
  setMode('menu');
}

// ---------- flow ----------

function startCity(i, score) {
  cityIndex = i;
  startScore = score;
  const city = CITIES[i];
  setGame(new Game(city, { score }));
  fx.clear();
  held = null;
  sirenOn = false;
  $('intro-count').textContent = `City ${i + 1} of ${CITIES.length}`;
  $('intro-name').textContent = city.name;
  $('intro-country').textContent = city.country;
  $('intro-tip').textContent = city.tip;
  introT = 2.3;
  setMode('intro');
  // restart the entrance animation
  const card = document.querySelector('.intro-card');
  card.style.animation = 'none';
  void card.offsetWidth;
  card.style.animation = '';
  sfx.play('start');
}

function stampHtml(city, small) {
  return `<div class="stamp" style="--c:${city.stamp}"><div><small>${small}</small><b>${city.name}</b><small>${city.country}</small></div></div>`;
}

function onClear() {
  const city = game.city;
  save.best = Math.max(save.best, game.score);
  if (cityIndex === CITIES.length - 1) {
    save.finished = true;
    persist();
    sfx.play('win');
    $('win-passport').innerHTML = CITIES.map((c, i) => {
      const html = stampHtml(c, '✓');
      return html.replace('class="stamp"', `class="stamp" data-i="${i}"`).replace('style="', `style="animation-delay:${0.1 + i * 0.09}s;`);
    }).join('');
    $('win-score').textContent = `Final score: ${game.score.toLocaleString('en-GB')}  ·  Best: ${save.best.toLocaleString('en-GB')}`;
    setMode('win');
    return;
  }
  save.unlocked = Math.max(save.unlocked, cityIndex + 1);
  persist();
  sfx.play('clear');
  const stamp = $('clear-stamp');
  stamp.style.setProperty('--c', city.stamp);
  stamp.innerHTML = `<div><small>Arrived</small><b>${city.name}</b><small>${city.country}</small></div>`;
  stamp.style.animation = 'none';
  void stamp.offsetWidth;
  stamp.style.animation = '';
  $('clear-tally').innerHTML = `
    <dt>City bonus</dt><dd>+500</dd>
    <dt>Lives left (${game.lives} × 200)</dt><dd>+${game.lives * 200}</dd>
    <dt class="total">Score</dt><dd class="total">${game.score.toLocaleString('en-GB')}</dd>`;
  $('btn-next').textContent = `Next: ${CITIES[cityIndex + 1].name}`;
  setMode('clear');
}

function onOver() {
  save.best = Math.max(save.best, game.score);
  persist();
  sfx.play('over');
  $('over-title').textContent = `${game.city.name} wins this round`;
  $('over-text').textContent = `You scored ${game.score.toLocaleString('en-GB')}. Try the city again with fresh lives and the score you arrived with.`;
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
  $('btn-sound').textContent = save.sound ? '🔊' : '🔇';
  $('btn-sound').classList.toggle('off', !save.sound);
}

// ---------- events from the simulation ----------

// Screen position of the middle of a cell, for the 2D effects.
function cellScreen(col, row, lift = 0.4) {
  return stage.toScreen(col + 0.5, rowHeight(game, row) + lift, row + 0.5);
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
          const s = stage.toScreen(e.x, 0.4, e.y);
          fx.burst(s.x, s.y, ['#fff', '#ffd84a', '#ff5a4a'], 18, 220);
        } else {
          sfx.play('timeout');
          const s = stage.toScreen(e.x, 0.9, e.y);
          fx.text(s.x, s.y, "TIME'S UP", '#fff');
        }
        break;
      case 'photo': {
        sfx.play('photo');
        fx.flash = 0.85;
        const s = cellScreen(e.col, 0, 0.9);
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
  setText('hud-count', `${city.index + 1}/${CITIES.length}`);
  setText('hud-city', city.name);
  setText('hud-score', String(game.score).padStart(5, '0'));
  if (hudCache.lives !== game.lives) {
    hudCache.lives = game.lives;
    [...$('hud-lives').children].forEach((el, i) => el.classList.toggle('lost', i >= game.lives));
  }
  const frac = Math.max(0, game.timeLeft / city.time);
  const fill = $('hud-timer-fill');
  fill.style.transform = `scaleX(${frac.toFixed(4)})`;
  const level = frac > 0.5 ? 'ok' : frac > 0.25 ? 'warn' : 'low';
  if (hudCache.level !== level) {
    hudCache.level = level;
    fill.dataset.level = level;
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
  const map = { menu: 'btn-play', clear: 'btn-next', over: 'btn-retry', win: 'btn-win-menu', pause: 'btn-resume' };
  if (mode === 'intro') introT = 0;
  else if (map[mode]) $(map[mode]).click();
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
  for (const lane of game.lanes) if (lane.express && expressWarning(lane, game.t) > 0) warn = true;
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

// Space the scene must leave free: the HUD on top and, on a phone held
// upright, the touch pad underneath.
function layout() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const touch = document.body.classList.contains('touch');
  const upright = w / h < 0.75;
  document.body.classList.toggle('upright', upright);
  stage.resize(w, h, { top: 58, bottom: touch && upright ? 214 : 0 });
  const a = stage.toScreen(0, 0, 11);
  const b = stage.toScreen(1, 0, 11);
  fx.resize(w, h, b.x - a.x);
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
