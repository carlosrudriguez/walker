// Advance real game frames at a fixed cadence, rendering only the review frames.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-rasterization'] });
const errors = [];
try {
  for (const team of [false, true]) {
    const page = await browser.newPage({ viewport: team ? {width:420,height:860} : {width:1280,height:800}, hasTouch: team });
    page.on('pageerror', e => { errors.push(e.message); console.error(e); });
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(() => {
      if (!localStorage.length) localStorage.setItem('walker.save.v1', JSON.stringify({best:123, sound:false}));
      const frames = [];
      let time = 10000;
      window.requestAnimationFrame = cb => frames.push(cb);
      window.advance = (n, render) => {
        for (let i = 0; i < n; i++) {
          time += 50;
          window.paint = render && i === n - 1;
          frames.splice(0).forEach(cb => cb(time));
        }
      };
    });
    await page.route('**/gfx/stage.js', async route => {
      const response = await route.fetch();
      await route.fulfill({response, body:(await response.text()).replaceAll('this.renderer.render(', 'if(window.paint) this.renderer.render(')});
    });
    const tick = (n = 1, render = false) => page.evaluate(([n,r]) => advance(n,r), [n,render]);
    const key = k => page.keyboard.press(k);
    const guest = page.locator('#guest');
    const saved = () => page.evaluate(() => walker.save.stars);
    await page.goto((process.argv[2] || 'http://127.0.0.1:3000') + '/?debug');
    await page.waitForFunction(() => window.walker, null, {polling:100});
    if (team) {
      await page.evaluate(() => {
        document.getElementById('two').click();
        document.getElementById('btn-play').click();
        document.getElementById('team-form').requestSubmit();
      });
    } else await key('Enter');
    const arrival = () => page.evaluate(() => [walker.mode, walker.game.t, walker.game.timeLeft, walker.save.sound]);
    const initial = await arrival();
    assert.equal(initial[0], 'intro');
    await tick(100); // Five seconds, well past the former automatic dismissal.
    assert.deepEqual(await arrival(), initial);
    if (team) await page.touchscreen.tap(10, 830);
    else await key('m');
    assert.equal((await arrival())[3], initial[3]);
    if (team) await key('Enter');
    assert.equal(await page.evaluate(() => walker.mode), 'play');
    for (let i=0; i<13 && !await guest.isVisible(); i++) await tick(10);
    assert(await guest.isVisible());
    assert.match(await page.locator('#guest-status').textContent(), /City Star Little Mermaid appeared/);
    await tick(1,true);
    const size = team ? 'phone' : 'desktop';
    await page.screenshot({path:'/tmp/guest-'+size+'.png'});
    const rect = await guest.boundingBox();
    const x = rect.x + rect.width/2, y = rect.y + rect.height/2;
    console.log(size, rect);
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+30,y);
    await page.mouse.move(x,y);
    await page.mouse.up();
    assert.deepEqual(await saved(), []);
    await key('p');
    await tick(80);
    assert(!await guest.isVisible());
    await key('p');
    await tick();
    assert(await guest.isVisible());
    if (team) {
      await page.evaluate(() => {
        const g = walker.game;
        Object.assign(g.player, g.team.stops[0], {hop:0});
        g.land();
      });
      await tick(80);
      assert.equal(await page.evaluate(() => walker.mode), 'ready');
      assert(!await guest.isVisible());
      await key('Enter');
      await tick();
      await page.touchscreen.tap(x,y);
    } else await key('c');
    await key('c');
    assert.deepEqual(await saved(), ['copenhagen']);
    assert.equal(await page.locator('#guest-status').textContent(), 'Gold star collected');
    assert.equal(await page.evaluate(() => walker.game.player.state), 'idle');
    await page.reload();
    await page.waitForFunction(() => window.walker, null, {polling:100});
    assert.deepEqual(await saved(), ['copenhagen']);
    assert.equal(await page.evaluate(() => walker.save.best), 123);
    assert.equal(await page.locator('.guest-badge').count(), 1);
    await tick(1,true);
    await page.screenshot({path:'/tmp/menu-'+size+'.png'});
    const click = selector => page.locator(selector).evaluate(button => button.click());
    await click('#btn-encounters');
    assert.equal(await page.textContent('#encounter-count'), '1 / 15');
    assert.equal(await page.locator('.owned').count(), 1);
    assert.equal(await page.locator('.missing:disabled').count(), 14);
    await page.screenshot({path:'/tmp/encounters-'+size+'.png'});
    await click('.owned');
    assert.equal(await page.textContent('#keepsake-name'), 'Little Mermaid');
    assert(await page.locator('#keepsake-art .portrait svg').isVisible());
    assert.equal(await page.locator('#keepsake-art .portrait-star svg').count(), 1);
    assert.match(await page.textContent('#keepsake-note'), /Andersen/);
    await key('Escape');
    await click('#btn-treats');
    assert.equal(await page.locator('.owned').count(), 0);
    await page.close();
  }
  // Storage access can throw in private browsing. Keep this attempt usable.
  const page = await browser.newPage({viewport:{width:640,height:480}});
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {get() { throw new Error('blocked'); }});
  });
  await page.route('**/gfx/stage.js', async route => {
    const response = await route.fetch();
    await route.fulfill({response, body:(await response.text()).replaceAll('this.renderer.render(', 'if(false) this.renderer.render(')});
  });
  await page.goto((process.argv[2] || 'http://127.0.0.1:3000') + '/?city=3&debug');
  await page.waitForFunction(() => window.walker);
  await page.keyboard.press('Enter');
  const guest = page.locator('#guest');
  await guest.waitFor({state:'visible'});
  const r = await guest.boundingBox();
  await page.mouse.click(r.x+r.width/2,r.y+r.height/2);
  assert.deepEqual(await page.evaluate(() => walker.save.stars), ['paris']);
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
