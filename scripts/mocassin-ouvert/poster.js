// Renders the still image shown before the 3D view starts (and without WebGL):
// poster.html through a small static server on the repository root, then
// ImageMagick flattens it on the page background and writes two WebP widths.
// Usage: node scripts/mocassin-ouvert/poster.js
const fs = require('fs');
const http = require('http');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const outDir = path.join(__dirname, 'out');
const dest = path.join(root, 'assets/showcase/mocassin-ouvert');
const types = { '.html': 'text/html', '.js': 'text/javascript' };

const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/scripts/mocassin-ouvert/poster.html`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1264, height: 1000 } });
  page.on('pageerror', e => console.error('pageerror:', e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.posterReady || window.posterError, null, { timeout: 120000 });
  const png = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
  await browser.close();
  server.close();

  fs.mkdirSync(outDir, { recursive: true });
  const raw = path.join(outDir, 'poster.png');
  fs.writeFileSync(raw, Buffer.from(png.split(',')[1], 'base64'));
  for (const w of [1600, 800]) {
    const out = path.join(dest, `poster-${w}.webp`);
    execFileSync('convert', [raw, '-background', '#eeedea', '-flatten', '-resize', `${w}x`, '-strip', '-quality', '80', out]);
    console.log(out, execFileSync('identify', ['-format', '%wx%h', out]).toString(), `${Math.round(fs.statSync(out).size / 1024)} KB`);
  }
})();
