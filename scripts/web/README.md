# IV Web — reference screenshots

The captures shown on the `/web/` reference cards (`_data/web.yml` → `image:`).
Excluded from the Jekyll build (`scripts/` is in `exclude`).

| File | Role |
|------|------|
| `sites.json` | one entry per site: `slug` (output name), `url`, optional `wait` (ms, default 2500, counted after `waitFor`), `waitFor` (a selector to wait for first) and `localStorage` (keys set before the page loads, `"now"` = current timestamp) |
| `shoot.js` | Playwright + Chromium: 1280 × 800 window at 2×, French locale, light scheme, top of the home page, error pages rejected |
| `make-shots.sh` | runs `shoot.js`, then resizes each capture to `assets/img/web/<slug>.webp` (1280 × 800, quality 82) |
| `out/` | raw 2560 × 1600 PNG captures (git-ignored) |

## Commands

```
scripts/web/make-shots.sh               # every site
scripts/web/make-shots.sh pouleup emrire # only these
STUDIO_ORIGIN=http://localhost:4000 scripts/web/make-shots.sh mocassin-ouvert  # a showcase, from the local build
```

Needs the pre-installed Playwright (`require('playwright')`), ImageMagick and
network access to every site. A site that answers with an HTTP error is
reported as `FAIL` and its image is left as it was.

## Per-site notes

- infratelier.com opens a book dialog on the first visit: `sites.json` presets
  its "already closed" key (`infratelier:book-dialog:closed-at`).
- pouleup.org types its tagline in a loop (`wait` lets a word finish). Its
  background is a YouTube video; when youtube.com is not reachable from the
  capture machine, the capture shows the still photo behind it.
- mocassin-ouvert (a showcase hosted on studio-xci.fr): `waitFor` the page's
  `data-mo3d-sketches="ready"` flag (the chosen foot and both sketches beside
  it are in), then 1.2 s for the still image to fade out; the slow turn only
  starts 5 s after the first frame. Capture it
  from the local build (`STUDIO_ORIGIN`) until it is deployed.
- meteo (the dashboard hosted on studio-xci.fr): `waitFor` the page's
  `data-meteo="ready"` flag, set once the forecasts are drawn. When Open-Meteo
  refuses the capture machine (free quota used up), the flag never comes and
  the capture fails: the dashboard is never captured with mocked data.
