# Mocassin ouvert — showcase tools

Generated assets of the IV Web showcase `/web/mocassin-ouvert/`
(`web/mocassin-ouvert.html`, `assets/showcase/mocassin-ouvert/`). Excluded from
the Jekyll build (`scripts/` is in `exclude`). The hand-written files are
`mocassin.js` and `mocassin.css`; everything below is generated, never edited.

| File | Role |
|------|------|
| `package.json` | pinned tools: three 0.149.0 (r149, the design export's version), esbuild 0.24.0 |
| `three-entry.js` | the three.js classes `mocassin.js` uses: add one here when the viewer needs it |
| `build-three.sh` | bundles them into `assets/showcase/mocassin-ouvert/three.r149.min.js` (global `THREE`, ~430 KB, ~110 KB gzipped against 608 KB / 150 KB for the full build) |
| `poster.html`, `poster.js` | render the still image shown before the first 3D frame and without WebGL: the page's own viewer, default model alone, without the sketches beside it (woman, Greek foot, size 38, 3/4 view), on a 1264 × 1000 canvas at 2× → `poster-1600.webp` and `poster-800.webp` |
| `og-card.sh` | social card `assets/img/og/mocassin-ouvert.jpg` (1200 × 630) from the IV Web raw capture, studio header cut off |
| `out/` | raw poster render (git-ignored) |

## Commands

```
scripts/mocassin-ouvert/build-three.sh      # after a change of three-entry.js
node scripts/mocassin-ouvert/poster.js      # after a change of the model, materials, lights or camera
STUDIO_ORIGIN=http://localhost:4000 scripts/web/make-shots.sh mocassin-ouvert   # IV Web capture (needs the local server)
scripts/mocassin-ouvert/og-card.sh          # after the capture
```

Needs npm (registry access), the pre-installed Playwright + Chromium and
ImageMagick. `poster.js` serves the repository root itself; the capture needs
`jekyll serve` (or `make serve`) on port 4000.

## Why the poster matches the live view

The camera distance is the larger of a height constraint and a width
constraint (`frameDistance`). At the default view they are equal for an aspect
ratio of 1.264, so a 1264 × 1000 render shown with `object-fit: contain`
scales exactly like the canvas in a wide stage (height-bound) and almost
exactly in a tall one (width-bound, the camera a little further away): the
cross-fade to the live canvas does not jump.
