// Exercise real touch coordinates after rotation. Locator.tap() would scroll a
// clipped button back into view and hide the bug on short landscape screens.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const portrait = { width: 390, height: 844 };
  const landscape = { width: 844, height: 274 };
  const page = await browser.newPage({ viewport: portrait, hasTouch: true, isMobile: true });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // Hold the simulation clock while the browser continues to lay out the UI.
  await page.addInitScript(blockNative => {
    Object.defineProperty(navigator, 'standalone', { value: true });
    const raf = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => callback.name === 'frame' ? 0 : raf(callback);
    if (!blockNative) return;
    // Movement still gets pointer events when the touch/click path fails.
    for (const type of ['touchstart', 'touchmove', 'touchend']) {
      window.addEventListener(type, e => e.stopImmediatePropagation(), true);
    }
    // Reproduce missing compatibility clicks in the installed app. A
    // programmatic activation still runs the control's normal click handler.
    document.addEventListener('click', event => {
      if (event.isTrusted && event.detail > 0) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
  }, !process.argv.includes('--native'));
  await page.goto((process.argv.slice(2).find(arg => !arg.startsWith('--')) || 'http://127.0.0.1:3000') + '/?debug');
  await page.waitForFunction(() => window.walker && !document.getElementById('app').inert);
  const rotate = async size => {
    await page.setViewportSize(size);
    await page.waitForFunction(({ width, height }) => {
      const stage = document.getElementById('stage');
      const fx = document.getElementById('fx');
      return stage.clientWidth === width && stage.clientHeight === height
        && fx.width === width && fx.height === height;
    }, size);
    // Keep the entire surface fixed. Pinning only the HUD brought back
    // the top-edge blur in the installed iPhone app.
    assert.equal(await page.locator('#app').evaluate(el => getComputedStyle(el).position), 'fixed');
    assert.equal(await page.locator('#hud').evaluate(el => getComputedStyle(el).position), 'absolute');
    assert.equal((await page.locator('#hud').boundingBox()).y, 0);
  };
  async function tap(selector, miss = false) {
    const box = await page.locator(selector).boundingBox();
    assert.ok(box, selector);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    // Simulate a stale hit-test layer: the control is painted at the
    // right coordinates but the touch goes to the surface behind it.
    const style = miss && await page.addStyleTag({ content:
      selector + ', ' + selector + ' * { pointer-events: none !important; }' });
    assert.equal(await page.locator(selector).evaluate((el, [x, y]) =>
      el.contains(document.elementFromPoint(x, y)), [x, y]), !miss, selector);
    await page.touchscreen.tap(x, y);
    if (style) await style.evaluate(el => el.remove());
  }
  await rotate(landscape);
  await tap('#btn-settings', true);
  await page.waitForSelector('#settings[open]', { timeout: 10000 });
  await rotate(portrait);
  await tap('#music');
  assert.equal(await page.isChecked('#music'), false);
  await rotate(landscape);
  await tap('#settings [data-i18n="Woman"]');
  assert.equal(await page.evaluate(() => walker.save.character), 'Woman');
  await tap('#settings button');
  await rotate(portrait);
  await tap('#btn-play');
  await page.waitForFunction(() => walker.mode === 'intro');
  await tap('#btn-intro');
  await page.waitForFunction(() => walker.mode === 'play');
  // Start a gesture in portrait and make sure the old canvas capture is
  // released before asking a different control to handle a landscape tap.
  const session = await page.context().newCDPSession(page);
  await page.evaluate(() => document.getElementById('game').addEventListener('pointerdown', event => {
    window.dragId = event.pointerId;
  }, { once: true }));
  const captured = () => page.evaluate(() => document.getElementById('game').hasPointerCapture(window.dragId));
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 500 }] });
  assert.equal(await captured(), true);
  await rotate(landscape);
  assert.equal(await captured(), false);
  await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await tap('#btn-pause', true);
  await page.waitForFunction(() => walker.mode === 'pause');
  await rotate(portrait);
  await tap('#btn-settings', true);
  await page.waitForSelector('#settings[open]', { timeout: 10000 });
  await tap('#settings button');
  await tap('#btn-resume');
  assert.equal(await page.evaluate(() => walker.mode), 'play');
  await rotate({ width: 844, height: 390 });
  await tap('#btn-settings');
  await page.waitForSelector('#settings[open]', { timeout: 10000 });
  await rotate(portrait);
  await tap('#settings button');
  await tap('#btn-pause', true);
  assert.equal(await page.evaluate(() => walker.mode), 'pause');
  await tap('#btn-resume', true);
  assert.equal(await page.evaluate(() => walker.mode), 'play');
  assert.deepEqual(errors, []);
  console.log('Menu, settings and in-game taps passed after repeated rotations');
} finally {
  await browser.close();
}
