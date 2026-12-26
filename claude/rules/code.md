# Code rules

- Stay inside what the GitHub Pages Jekyll build supports: Jekyll 3.x, Liquid
  4, kramdown (GFM) and the whitelisted plugins only. No custom Ruby plugins
  and no extra build step: `.github/workflows/pages.yml` only runs the official
  `actions/jekyll-build-pages` and deploys. Change that workflow only when the
  user asks.
- No JavaScript unless a feature cannot work without it. Pages must be fully
  readable with JS off (a 3D view falls back to a still render of itself).
- Pages with their own assets (`layout: showcase`) are the one exception to
  one-CSS / no-JS: showcases (IV Web pages built in someone else's design)
  and the Météo glisse dashboard (live forecasts cannot work without JS).
  Their CSS, JS and data live in `assets/showcase/<slug>/`, are loaded by that
  page only (front matter `styles`, `scripts`, `preload`, `preconnect`,
  `fonts`), and their CSS is scoped to the page's root class. No framework:
  port a React export to plain JS.
- Live data is fetched by the visitor's browser from a free, keyless, CORS
  API (Open-Meteo), never at build time: the Pages workflow has no schedule.
  Keep its licence link next to the data, ask for every point in one request
  where the API allows it, and show a readable error per card when a request
  fails (the cloud sessions' shared IP often hits the free quota).
- Data a live page compares with (e.g. the Nantes normals) is precomputed by
  a script under `scripts/<project>/` from the same source as the live
  request, so both sides of a comparison use the same model.
- A new design export of a showcase replaces the previous one in
  `design/<slug>/` and its reference captures; port its changes by hand into
  `assets/showcase/<slug>/` (never ship the export's React runtime).
- 3D in a showcase: keep the three.js version of the design export (a newer
  one changes the lighting), bundle only the classes in use
  (`scripts/<slug>/build-three.sh`), build heavy geometry in a Web Worker
  before three.js has loaded, redraw only when something moved, show a still
  render until the first frame, and check it on a phone viewport.
- CSS lives in `assets/css/main.css`. Colours, fonts and type treatment come
  from the universe tokens (`[data-universe="…"]` custom properties). Never
  hard-code a universe colour in a component: use `var(--accent)` etc.
- Add a universe-specific rule only for a deliberate identity difference, and
  group it under that universe's section of the CSS file.
- Reusable blocks are includes in `_includes/` fed by front matter
  (`{% include features.html items=page.features %}`); keep the Markdown
  readable by the user.
- Accessibility: semantic landmarks, visible focus, colour contrast ≥ 4.5:1 for
  text, decorative visuals `aria-hidden="true"`, honour `prefers-reduced-motion`.
- Layout must work from 320 px wide, with no horizontal scroll.
- Front-matter URLs go into `href` through `_includes/href.html`, never
  straight through `relative_url`: it turns `#installer` into `/#installer`,
  the home page.
- Includes print front-matter text as raw HTML: no `<placeholder>` in it
  (`bosun-<version>.tgz` opened a tag that swallowed the rest of the page);
  reword, or write the HTML entity.
- Videos: YouTube only, through `_includes/video.html` (lazy
  youtube-nocookie.com iframe, link to YouTube in the caption). No player API
  or other video JS on our pages.
- Generated assets (charts, plans, renders, STL) come from scripts under
  `scripts/<project>/` and are never edited by hand: change the script or its
  parameters, rerun it, and commit the script, its inputs/results and the
  outputs together. Charts are static WebP images, never JS on the page.
