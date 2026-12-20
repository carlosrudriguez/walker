// Run against the local Walker server in an isolated browser profile.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-rasterization'],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'es-MX', hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  // Keep transitions under test control.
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
  const toggle = page.locator('#language');
  const list = page.getByRole('listbox');
  const option = name => list.getByRole('option', { name, exact: true });
  const key = name => page.keyboard.press(name);
  const focused = locator => locator.evaluate(el => el === document.activeElement);
  const last = list.getByRole('option').last();
  const checkOpenList = async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => {
      const list = document.getElementById('language-list');
      const box = list.getBoundingClientRect();
      const active = document.activeElement.getBoundingClientRect();
      return list.contains(document.activeElement)
        && box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight
        && active.top >= box.top && active.bottom <= box.bottom;
    }, null, { timeout: 15000 });
  };
  const checkLanguage = async locale => {
    assert.equal(await page.getAttribute('html', 'lang'), locale);
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('#language-list [aria-selected="true"]').getAttribute('lang'), locale);
    assert.equal(await text('language-code'), locale.slice(0, 2).toUpperCase());
    assert.equal(await page.title(), 'Walker');
  };

  await page.goto((process.argv[2] || 'http://127.0.0.1:3000') + '/?debug');
  await ready();
  await checkLanguage('en-GB');
  assert.equal(await text('btn-play-label'), 'Continue in Geneve');
  const save = await page.evaluate(() => localStorage.getItem('walker.save.v1'));
  await click('#btn-encounters');
  await toggle.focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter'); // ignore auto-repeat while the focus moves
  await page.keyboard.up('Enter');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  assert.ok(await focused(option('English')));
  assert.equal(await option('English').getAttribute('aria-selected'), 'true');
  await key('e');
  assert.ok(await focused(option('Español')));
  await key('e');
  assert.ok(await focused(option('English')));
  await key('ArrowUp');
  assert.ok(await focused(last));
  await key('ArrowDown');
  assert.ok(await focused(option('English')));
  await key('End');
  await checkOpenList(568, 270);
  assert.ok(await focused(last));
  await key('Home');
  await checkOpenList(390, 844);
  assert.ok(await focused(option('English')));
  await key('p');
  assert.ok(await focused(option('Português')));
  assert.equal(await option('English').getAttribute('aria-selected'), 'true');
  await key('m');
  await key('Escape');
  await checkLanguage('en-GB');
  assert.ok(await focused(toggle));
  assert.equal(await page.evaluate(() => localStorage.getItem('walker.language')), null);
  await key('ArrowDown');
  await key('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'btn-how');
  await toggle.tap();
  await page.locator('.logo').tap();
  assert.equal(await list.isVisible(), false);
  await toggle.tap();
  await option('Español').tap();
  await checkLanguage('es-MX');
  assert.equal(await toggle.getAttribute('aria-label'), 'Idioma, Español');
  assert.ok(await focused(toggle));
  assert.equal(await page.evaluate(() => localStorage.getItem('walker.save.v1')), save);
  assert.equal(await text('btn-play-label'), 'Continuar en Ginebra');
  assert.equal(await page.getAttribute('#btn-settings', 'aria-label'), 'Ajustes');
  await click('#btn-settings');
  assert.equal(await page.isChecked('#music'), false); // old muted save
  assert.equal(await page.isChecked('#sound'), false);
  await click('#music');
  await click('#settings [value="Woman"]');
  await click('#settings button');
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
  await click('#btn-settings');
  assert.equal(await page.isChecked('#music'), true);
  assert.equal(await page.isChecked('#sound'), false);
  assert.equal(await page.isChecked('#settings [value="Woman"]'), true);
  await click('#settings button');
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
  // Exercise every new catalogue offline, including restored preferences and the
  // labels on the menu, in both albums, and on the two-player setup form.
  for (const [locale, name, city, portrait, treat, player, first] of [
    ['fr-FR', 'Français', 'Genève', 'La Petite Sirène', 'Biscuits au beurre', 'Joueur 1', 'Qui commence'],
    ['it-IT', 'Italiano', 'Ginevra', 'La Sirenetta', 'Biscotti al burro', 'Giocatore 1', 'Chi inizia'],
    ['pt-BR', 'Português', 'Genebra', 'A Pequena Sereia', 'Biscoitos de manteiga', 'Jogador 1', 'Quem começa'],
  ]) {
    await click('#two');
    await click('#btn-play');
    await click('[name="seat0"][value="2"]');
    await click('#team-back');
    await click('#btn-encounters');
    await toggle.click();
    await option(name).click();
    await checkLanguage(locale);
    assert.equal(await page.getAttribute('#btn-encounters', 'aria-pressed'), 'true');
    assert.equal(await page.isChecked('#two'), true);
    assert.equal(await page.getAttribute('link[rel="manifest"]', 'href'), 'manifest.' + locale + '.webmanifest');
    assert.ok((await text('btn-play-label')).includes(city));
    await click('.owned');
    assert.equal(await text('keepsake-name'), portrait);
    await click('#keepsake button');
    await click('#btn-treats');
    await click('.owned');
    assert.equal(await text('keepsake-name'), treat);
    await click('#keepsake button');
    await click('#btn-play');
    assert.ok((await text('team-form')).includes(first));
    assert.ok((await text('team-form')).includes(player));
    assert.ok(await page.isChecked('[name="seat0"][value="2"]'));
    await click('#team-back');
    await page.reload();
    await ready();
    await checkLanguage(locale);
    assert.equal(await text('menu-stamps'), '1 / 15');
  }
  await click('#two');
  await toggle.focus();
  await key('Space');
  await key('Home');
  await key('Enter');
  assert.match(await text('menu-intro'), /Share one device/);
  await page.reload();
  await ready();
  await checkLanguage('en-GB');
  assert.equal(await text('menu-stamps'), '1 / 15');
  assert.deepEqual(errors, []);
  console.log('Keyboard and touch language selection, progress, offline reload, albums, team setup and results passed');
} finally {
  await browser.close();
}
