// Keyboard setup, pause, shared handoff, screen rotation and team retry.
// Run against the local Walker server. team.test.mjs covers actual routes.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 360 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.setDefaultTimeout(180000);
  const mode = async name => {
    await page.waitForFunction(m => window.walker?.mode === m, name);
    console.log('Reached', name);
  };
  const key = k => page.keyboard.press(k);
  await page.addInitScript(() => {
    localStorage.setItem('walker.save.v1', JSON.stringify({ unlocked: 9, best: 654, sound: false }));
  });
  await page.goto((process.argv[2] || 'http://127.0.0.1:3000') + '/?debug');
  await mode('menu');
  await page.focus('#mode-choice input:checked');
  await key('ArrowRight');
  await key('Enter');
  await mode('setup');
  await key('ArrowRight');
  await key('Tab');
  await key('Tab');
  await key('Tab');
  await key('Tab');
  await key('Enter');
  await mode('intro');
  await key('Enter');
  await mode('ready');
  assert.deepEqual(await page.evaluate(() => walker.game.team.players.map(p => p.character)), ['Woman', 'Woman']);
  await key('Enter');
  await mode('play');
  await key('p');
  await mode('pause');
  await key('Escape');
  await mode('play');
  await page.keyboard.down('ArrowUp');
  await page.evaluate(() => {
    const g = walker.game;
    Object.assign(g.player, g.team.stops[0], { hop: 0 });
    g.land();
  });
  await mode('ready');
  const t = await page.evaluate(() => walker.game.t);
  await page.setViewportSize({ width: 360, height: 640 });
  await page.waitForFunction(() => walker.game.near === 4);
  assert.equal(await page.evaluate(() => walker.game.t), t);
  assert.ok(await page.evaluate(() => walker.game.team.atStop(walker.game.team.waiting.position)));
  await key('Enter');
  await mode('play');
  await page.waitForFunction(start => walker.game.t > start + .25, t);
  await page.keyboard.up('ArrowUp');
  assert.ok(await page.evaluate(() => walker.game.player.row === walker.game.last));
  await page.evaluate(() => {
    walker.game.lives = 1;
    walker.game.timeLeft = .001;
    walker.game.score = 999;
  });
  await mode('over');
  assert.equal(await page.evaluate(() => walker.save.best), 654);
  await key('Enter');
  await mode('intro');
  assert.deepEqual(await page.evaluate(() => {
    const g = walker.game;
    return [g.team.turn, g.lives, g.team.waiting.lives, g.score];
  }), [0, 3, 3, 0]);
  assert.deepEqual(errors, []);
  console.log('Team setup, handoff, resize, loss and retry passed');
} finally {
  await browser.close();
}
