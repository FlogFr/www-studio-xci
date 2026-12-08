// Captures the IV Web reference screenshots: the top of each site's home page,
// as a visitor sees it on a 1280 x 800 desktop window, at 2x for a sharp resize.
// Usage: node shoot.js sites.json <out-dir> [slug ...]
// Uses the pre-installed Playwright + Chromium (require('playwright')).
// STUDIO_ORIGIN=http://localhost:4000 captures the studio-xci.fr pages (the
// showcases) from a local build, e.g. before their first deploy.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const [sitesFile, outDir, ...only] = process.argv.slice(2);
  if (!sitesFile || !outDir) {
    console.error('usage: node shoot.js sites.json <out-dir> [slug ...]');
    process.exit(2);
  }
  const sites = JSON.parse(fs.readFileSync(sitesFile, 'utf8'))
    .filter(s => only.length === 0 || only.includes(s.slug));
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch();
  let failures = 0;
  for (const site of sites) {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 2,
      locale: 'fr-FR',
      colorScheme: 'light',
    });
    // Pre-set storage keys (e.g. "dialog already dismissed") before any page script runs.
    if (site.localStorage) {
      await ctx.addInitScript(entries => {
        try {
          for (const [k, v] of Object.entries(entries)) {
            localStorage.setItem(k, v === 'now' ? String(Date.now()) : v);
          }
        } catch (e) { /* storage blocked: ignore */ }
      }, site.localStorage);
    }
    const page = await ctx.newPage();
    try {
      fs.rmSync(path.join(outDir, `${site.slug}.png`), { force: true });
      const url = process.env.STUDIO_ORIGIN ? site.url.replace('https://studio-xci.fr', process.env.STUDIO_ORIGIN) : site.url;
      const res = await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 })
        .catch(e => { if (!/Timeout/.test(e.message)) throw e; }); // long-polling pages never go idle
      // Never publish an error page (e.g. a proxy's "upstream request failed").
      if (res && res.status() >= 400) throw new Error(`HTTP ${res.status()} for ${url}`);
      await page.evaluate(() => document.fonts.ready);
      if (site.waitFor) await page.waitForSelector(site.waitFor, { state: 'attached', timeout: 60000 }); // e.g. a 3D view's first frame
      await page.waitForTimeout(site.wait || 2500); // let entrance animations finish
      const file = path.join(outDir, `${site.slug}.png`);
      await page.screenshot({ path: file });
      console.log(`ok   ${site.slug}  ${file}`);
    } catch (e) {
      failures++;
      console.log(`FAIL ${site.slug}  ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }
  await browser.close();
  process.exit(failures ? 1 : 0);
})();
