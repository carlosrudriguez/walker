// Renders dev/cover.html to the README cover image.
//
//   node dev/cover.mjs [out.jpg]
//
// Default output: documentation/images/cover.jpg at 2560 × 1280
// (a 1280 × 640 layout at device scale 2), small enough to double as the
// repository's social preview. It starts its own static server.

import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] || path.join(root, 'documentation/images/cover.jpg');
const types = { '.html': 'text/html', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp' };

const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  fs.readFile(path.join(root, p), (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(0, r));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 2 });
let failed = false;
page.on('pageerror', (e) => { failed = true; console.log('PAGE ERROR:', e.message); });
page.on('requestfailed', (r) => { failed = true; console.log('missing:', r.url()); });
page.on('response', (r) => { if (r.status() >= 400) { failed = true; console.log('missing:', r.url()); } });
await page.goto(`http://localhost:${server.address().port}/dev/cover.html`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
fs.mkdirSync(path.dirname(out), { recursive: true });
await page.locator('#cover').screenshot({ path: out, type: 'jpeg', quality: 90 });
await browser.close();
server.close();
console.log(failed ? 'done (with errors)' : 'ok', out);
if (failed) process.exitCode = 1;
