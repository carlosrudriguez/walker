// Run against the local Walker server with touch emulation in Chromium.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 420, height: 860 }, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto((process.argv[2] || 'http://127.0.0.1:3000') + '/?city=1&debug');
  await page.waitForFunction(() => window.walker);
  await page.touchscreen.tap(200, 600);
  await page.waitForFunction(() => walker.mode === 'play');
  const session = await page.context().newCDPSession(page);
  const touch = (type, ...points) => session.send('Input.dispatchTouchEvent', {
    type: 'touch' + type, touchPoints: points.map(([x, y], id) => ({ x, y, id })),
  });
  const position = () => page.evaluate(() => {
    const { col, row } = walker.game.player;
    return [col, row, walker.game.buffer, scrollY];
  });

  const [x, y] = await position();
  const check = async offset => {
    await page.waitForFunction(col => walker.game.player.col === col && walker.game.player.state === 'idle', x + offset);
    assert.deepEqual(await position(), [x + offset, y, null, 0]);
  };
  await page.touchscreen.tap(200, 600);
  await touch('Start', [200, 600]);
  await touch('Move', [207, 606]);
  await check(0);
  await touch('Move', [245, 600]);
  await check(1);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await page.evaluate(() => walker.mode), 'play');
  await touch('Move', [290, 600]);
  await check(2);
  await touch('Move', [250, 600]);
  await check(1);
  await touch('Start', [250, 600], [50, 500]);
  await touch('Move', [250, 600], [100, 500]);
  await touch('Cancel');
  await check(1);
  await touch('Start', [419, 780]);
  await touch('Move', [370, 780]);
  await touch('End');
  await check(0);
  await touch('Start', [200, 600]);
  await touch('Move', [200, 650]);
  await touch('End');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await page.evaluate(() => walker.mode), 'play');
  for (const pause of ['key', 'hidden']) {
    await touch('Start', [200, 600]);
    if (pause === 'key') await page.keyboard.press('p');
    else await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    assert.equal(await page.evaluate(() => walker.mode), 'pause');
    await page.keyboard.press('p');
    await touch('Move', [260, 600]);
    await touch('End');
    await check(0);
  }
  // Deliver a reversal and release within one frame, while the first hop is in progress.
  await touch('Start', [200, 600]);
  await page.evaluate(() => {
    const canvas = document.querySelector('#game');
    canvas.addEventListener('pointermove', e => {
      for (const clientX of [160, 100]) {
        canvas.dispatchEvent(new PointerEvent('pointermove', { pointerId: e.pointerId, clientX, clientY: 600 }));
      }
      if (walker.game.buffer) throw new Error('Drag queued a second hop');
    }, { once: true });
  });
  await touch('Move', [245, 600]);
  await touch('End');
  await check(1);
  await page.keyboard.press('ArrowLeft');
  await check(0);
  await page.keyboard.press('ArrowLeft');
  await check(-1);
  assert.deepEqual(errors, []);
  console.log('Touch emulation and keyboard checks passed');
} finally {
  await browser.close();
}
