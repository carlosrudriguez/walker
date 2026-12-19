// Run with Walker served locally. Uses an isolated browser profile and debug mode.
// node tools/collection.mjs [port]
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(120000);
  const url = `http://127.0.0.1:${Number(process.argv[2] || 3000)}/?debug`;
  // Start with a pre-inventory save.
  await page.addInitScript(() => {
    if (!localStorage.getItem('walker.save.v1')) {
      localStorage.setItem('walker.save.v1', JSON.stringify({ unlocked: 1, best: 750, stars: ['copenhagen'] }));
    }
  });
  async function start() {
    await page.waitForFunction(() => window.walker?.mode === 'intro');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.walker.mode === 'play');
  }
  // Exercise land() and the normal event loop without relying on random placement.
  async function pickup() {
    await page.evaluate(() => {
      const g = window.walker.game;
      const { col, row } = g.items.find(item => item.kind === 'souvenir');
      Object.assign(g.player, { col, row });
      g.land();
      g.respawn(false);
    });
  }
  await page.goto(url + '&city=3');
  await start();
  await pickup();
  await pickup();
  await page.waitForFunction(() => document.querySelector('#hud-coins').textContent === '2/3');
  assert.deepEqual(await page.evaluate(() => window.walker.save.souvenirs), []);
  await page.evaluate(() => window.walker.game.respawn(true));
  await pickup();
  await page.waitForFunction(() => window.walker.save.souvenirs.length === 1);
  assert.equal(await page.locator('#reward .miniature').count(), 1);
  await page.goto(url);
  await page.click('#btn-treats');
  assert.equal(await page.locator('.owned').count(), 1);
  assert.equal((await page.locator('.owned').textContent()).replaceAll(/\s/g, ''), 'CroissantParis');
  assert.equal(await page.locator('#menu-stamps').textContent(), '1 / 15');
  assert.equal(await page.evaluate(() => window.walker.save.best), 750);
  assert.deepEqual(await page.evaluate(() => window.walker.save.stars), ['copenhagen']);
  await page.click('.owned');
  assert.equal(await page.textContent('#keepsake-name'), 'Croissant');
  assert.match(await page.textContent('#keepsake-note'), /crescent/);
  assert.equal(await page.locator('#keepsake button:not([aria-label="Close"])').count(), 0);
  await page.keyboard.press('Escape');
  await page.click('#btn-route');
  await page.click('.dest[aria-label^="Start in Paris"]');
  await start();
  await pickup();
  await pickup();
  await pickup();
  await page.waitForFunction(() => window.walker.game.events.length === 0);
  assert.deepEqual(await page.evaluate(() => window.walker.save.souvenirs), ['paris']);
  assert.deepEqual(errors, []);
  console.log('PASS: old save, third coin, reload, inventory and close-up');
} finally {
  await browser.close();
}
