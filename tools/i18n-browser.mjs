// Run against the local Walker server in an isolated browser profile.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-rasterization'],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'es-MX', reducedMotion: 'reduce' });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  // Keep transitions under test control, including the brief arrival card.
  await page.addInitScript(() => {
    if (!localStorage.getItem('walker.save.v1')) {
      localStorage.setItem('walker.save.v1', JSON.stringify({
        best: 12345, sound: false, unlocked: 1, stamps: ['copenhagen'], stars: ['copenhagen'], souvenirs: ['copenhagen'],
      }));
    }
    const frames = [];
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => callback.name === 'frame' ? frames.push(callback) : raf(callback);
    window.advance = () => frames.splice(0).forEach(callback => callback(performance.now()));
  });
  const ready = () => page.waitForFunction(() => window.walker && !document.getElementById('app').inert, null, { polling: 100 });
  const click = selector => page.evaluate(selector => document.querySelector(selector).click(), selector);
  const advance = () => page.evaluate(() => window.advance());
  const text = id => page.textContent('#' + id);
  const checkLanguage = async locale => {
    assert.equal(await page.getAttribute('html', 'lang'), locale);
    assert.equal(await page.inputValue('#language'), locale);
    assert.equal(await page.title(), 'Walker');
  };

  await page.goto((process.argv[2] || 'http://127.0.0.1:3000') + '/?debug');
  await ready();
  await checkLanguage('en-GB');
  assert.equal(await text('btn-play-label'), 'Continue in Geneve');
  const save = await page.evaluate(() => localStorage.getItem('walker.save.v1'));
  await click('#btn-encounters');
  await page.selectOption('#language', { label: 'Español' });
  await checkLanguage('es-MX');
  assert.equal(await page.evaluate(() => localStorage.getItem('walker.save.v1')), save);
  assert.equal(await text('btn-play-label'), 'Continuar en Ginebra');
  assert.equal(await page.getAttribute('#btn-sound', 'aria-label'), 'Sonido');
  assert.equal(await page.getAttribute('#btn-encounters', 'aria-pressed'), 'true');
  await click('.owned');
  assert.equal(await text('keepsake-name'), 'La Sirenita');
  assert.match(await text('keepsake-note'), /cuento de Andersen/);
  await click('#keepsake button');
  await click('#btn-treats');
  await click('.owned');
  assert.equal(await text('keepsake-name'), 'Galletas danesas');
  await click('#keepsake button');
  await click('#btn-how');
  assert.match(await text('how'), /desliza el dedo/);
  assert.equal(await page.locator('#how .keys kbd').count(), 8);
  await click('#btn-how-close');

  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  await ready();
  await checkLanguage('es-MX');
  assert.equal(await text('menu-stamps'), '1 / 15');
  assert.equal(await page.locator('.dest').count(), 15);
  assert.equal(await page.locator('.dest-name').nth(8).textContent(), 'Ciudad de México');
  await click('#two');
  await click('#btn-play');
  assert.match(await text('team-form'), /¿Quién empieza\?/);
  await click('[name="seat0"][value="2"]');
  await click('#team-form [type="submit"]');
  assert.equal(await text('intro-country'), 'Suiza');
  assert.equal(await text('intro-count'), 'Ciudad 2 de 15');
  assert.match(await text('intro-tip'), /tranvía/);
  await page.keyboard.press('Enter');
  await advance();
  assert.equal(await text('turn-player'), 'Jugador 1');
  assert.match(await text('turn-detail'), /No binario · 3 vidas/);
  assert.equal(await page.evaluate(() => walker.game.team.players[0].character), 'Non-binary');
  await click('#btn-ready');
  await page.keyboard.press('p');
  assert.equal(await page.getAttribute('#btn-pause', 'aria-label'), 'Continuar');
  await click('#btn-resume');
  await page.evaluate(() => { walker.game.done = 'over'; });
  await advance();
  assert.match(await text('over-text'), /jugador 1 se quedó sin vidas/);
  await click('#btn-over-menu');
  await page.selectOption('#language', 'en-GB');
  assert.match(await text('menu-intro'), /Share one device/);
  await page.reload();
  await ready();
  await checkLanguage('en-GB');
  assert.equal(await text('menu-stamps'), '1 / 15');
  assert.deepEqual(errors, []);
  console.log('Language switching, progress, offline reload, albums, team setup and results passed');
} finally {
  await browser.close();
}
