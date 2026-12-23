/**
 * The full-screen wait for a city whose art is still arriving: a pedestrian
 * light over a zebra crossing. The stripes fill as files land, and the light
 * turns green for the last second so that the walk overlaps the wait.
 *
 * Depends on i18n.js for the text and on #loading in index.html. main.js
 * decides when to wait and what opens afterwards.
 */
import { t, cityText } from './i18n.js';

const ART_FILES = 367; // every file in js/gfx/cities; tools/installation.test.mjs checks it
const TYPICAL = 0.85; // the share of those files by which the city being waited for is usually here
const APPEAR = 300; // ms: a shorter wait shows nothing
const RED = 300; // ms: long enough to see the light change
const WALK = 1000; // ms: one crossing, as long as the crossing animation in style.css

const $ = (id) => document.getElementById(id);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// import() reports no progress, so count the art files as the browser lists
// them. An observer sees them all; the browser's own list stops at 250.
const arrived = new Set();
let since = 0;
new PerformanceObserver((list) => {
  for (const { name, responseEnd } of list.getEntries()) {
    if (!name.includes('/js/gfx/cities/')) continue;
    if (!arrived.size) since = responseEnd;
    arrived.add(name);
  }
}).observe({ type: 'resource', buffered: true });

// The cities arrive together, so the pace of all of them predicts any one.
// This is an estimate: the walk goes on if it is early, and still finishes if
// it is late.
const share = () => Math.min(1, arrived.size / ART_FILES);
const timeLeft = () => (performance.now() - since) * (TYPICAL / share() - 1);

function fill(part) {
  const percent = Math.round(part * 100);
  $('loading-bar').style.setProperty('--filled', percent + '%');
  $('loading-bar').setAttribute('aria-valuenow', percent);
}

function open(city) {
  if (!$('crosser').firstChild) $('crosser').append(document.querySelector('.green g').cloneNode(true));
  $('loading').hidden = false;
  $('loading-text').textContent = t('loadingCity', { city: cityText(city).name });
}

function fail(city) {
  $('loading').classList.remove('go');
  $('loading').classList.add('failed');
  $('loading-text').textContent = t('cityFailed', { city: cityText(city).name });
  $('btn-reload').addEventListener('click', () => location.reload());
  $('btn-reload').focus();
}

// Resolves to true once the city may open; the screen stays up until
// closeLoading(). After a failed download it asks for a reload and resolves to
// false. `art` is the promise from loadCity().
export async function waitForCity(city, art) {
  let ready = null;
  const settled = art.then((ok) => { ready = ok; });
  await Promise.race([settled, pause(APPEAR)]);
  if (ready) return true;

  open(city);
  const shown = performance.now();
  while (ready === null && (performance.now() - shown < RED || timeLeft() > WALK)) {
    fill(share());
    await Promise.race([settled, pause(100)]);
  }
  if (ready !== false) {
    $('loading').classList.add('go');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const walk = pause(still ? 0 : WALK);
    while (ready === null) {
      fill(share());
      await Promise.race([settled, pause(100)]);
    }
    if (ready) {
      fill(1);
      await walk;
      return true;
    }
  }
  fail(city);
  return false;
}

export function closeLoading() {
  $('loading').hidden = true;
  $('loading').classList.remove('go');
}
