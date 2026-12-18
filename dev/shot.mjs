// Screenshot helper for the 3D viewer and the game itself.
//
//   node dev/shot.mjs "<path and query>" <out.png> [width] [height] [waitMs]
//
// Examples:
//   node dev/shot.mjs "dev/view.html?city=paris" /tmp/paris.png
//   node dev/shot.mjs "dev/view.html?city=paris&view=close" /tmp/paris-close.png 1280 800
//   node dev/shot.mjs "index.html?city=2" /tmp/game.png 1280 800 3500
//
// It starts its own static server on a free port, so several can run at once.

import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
const [, , target = 'dev/view.html', out = 'shot.png', w = '1280', h = '800', wait = '0'] = process.argv;

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
let failed = false;
page.on('pageerror', (e) => { failed = true; console.log('PAGE ERROR:', e.message); });
page.on('console', (m) => { if (m.type() === 'error') console.log('console error:', m.text()); });
await page.goto(`http://localhost:${port}/${target.replace(/^\//, '')}`);
if (target.includes('dev/view.html')) {
  await page.waitForFunction(() => document.title === 'ready', null, { timeout: 240000 }).catch(() => console.log('viewer did not become ready'));
}
await page.waitForTimeout(+wait || 300);
await page.screenshot({ path: out, timeout: 180000 });
await browser.close();
server.close();
console.log(failed ? 'done (with errors)' : 'ok', out);
