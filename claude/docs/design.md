# Design

## Reference files (`design/`)

Exported mockups at 2× (2880 px wide = 1440 px layout). Renamed from the
export's broken (mojibake) names; `design/studio-xci.fr-png.zip` is the same
set and is git-ignored.

| File | md5 | Status | Page |
|------|-----|--------|------|
| `00-accueil-hub.png` | `203076044fad91ca5deb966b8742a851` | **blank** (fully transparent) | `/` |
| `01-planche-identite.png` | `0d53f91b65d15de5c00a816121539767` | **blank** | identity board |
| `10-son-liste.png` | `1fc06c4d41061547c2fc00c349fdc13a` | **blank** | `/son/` |
| `11-son-article-meredsp206.png` | `aa305e47e92c5f0dfc3803a2bc102e0f` | ok | `/son/meredsp206/` |
| `12-son-article-sound-system.png` | `56b9c4b19bbb9c7a13354cc17b36aa5f` | ok | `/son/sound-system/` |
| `20-logiciel-liste.png` | `115c97131c6b0249d3ac1560bc24dba8` | **blank** | `/logiciel/` |
| `21-logiciel-article-the-art-of-kubernetes.png` | `93ea7a27f797e957b919f105ad472590` | ok | `/logiciel/the-art-of-kubernetes/` |
| `30-motion-liste.png` | `29a8c4031459d296eab09a37b186e9cc` | **blank** | `/motion/` |
| `40-web-references.png` | `11ef8e8787fd6af3593b7e9a278058a2` | **blank** | `/web/` |
| `50-others.png` | `69ed96214e160008054eeb3c0186e93c` | **blank** | `/others/` |
| `60-web-mocassin-ouvert.png` | `386d39f28437c5b115cee2d75eaf7eb7` | ok (capture of the export, 1440 × 900) | `/web/mocassin-ouvert/` |
| `61-web-mocassin-ouvert-mobile.png` | `7f6c450e53b5f55b081726cd4e44bd41` | ok (capture of the export, 390 × 844) | `/web/mocassin-ouvert/` on phones |

The Mocassin ouvert design came as an interactive export (a live 3D page, not
a PNG), kept in `design/mocassin-ouvert/`: `Main.dc.html` (markup, styles and
logic) and `foot-viewer.js` (geometry and the three.js foot carousel); it
replaced a first export that chose the foot with three buttons in the bottom
bar. Files 60 and 61 are captures of that export at 2× (desktop, and 390 px
wide for its `max-width: 760px` rules), taken so it can be compared like the
other mockups.

The seven blank files were exported empty: those pages were designed in code,
extending the identities of the three article mockups. Re-exported files must
be viewed and this table updated. The horn article
(`/son/pavillon-directivite-constante/`) has no mockup: it reuses the I Son
article components, with a render as hero image. The Météo glisse
dashboard (`/web/meteo/`) has no mockup (see its section below). The Bosun article
(`/logiciel/bosun/`) has no mockup either: it reuses the II Logiciel article
of file 21 (split hero, numbered sections, "En bref" box, blue + outline
buttons, navy callout) and the software-guide components of MereDSP206
(app icon, feature grid, install cards, terminals, tables).

### Viewing a mockup

They are too tall to read in one image. Slice them into the scratchpad:

```
convert design/<file>.png -resize 50% -crop 1440x1100 +repage <scratch>/slice_%02d.png
```

Check a file is not blank: `convert <file> -resize 10% -alpha extract -format "%[fx:maxima]" info:`
(0 = fully transparent).

## Shared chrome (from the mockups)

- Header 76 px, bottom rule: `XCI` square mark (38 px) · `← studio` (mono,
  muted) · universe label `I — SON` in the accent. Right side: page CTA
  (MereDSP206 "Télécharger"), `← tous les articles` on articles, the I–V
  switcher elsewhere.
- Footer: `← I · Son` back link, the five universes, `studio-xci.fr`.
- Layout: 1280 px content, 80 px gutters at 1440 (16 px min on mobile).
  Article = 280 px aside (TOC with 2 px accent top rule + facts box) and a
  760 px text column. Sections numbered `01`, `02`… in the accent colour.
- "À lire ensuite": two surface cards (mono kicker + display title).

## Universe identities

Every value below is a custom property in `assets/css/main.css` §8.

| | Background / surface | Ink / muted | Accent / 2nd | Display · Body · Mono | Type treatment |
|---|---|---|---|---|---|
| Studio (hub) | `#f3f1ec` / `#e8e5de` | `#121212` / `#67635b` | `#121212` / `#c2410c` | Inter 800 · Inter · JetBrains Mono | tight negative tracking |
| I Son | `#121212` / `#1c1c1c` | `#ededed` / `#a4a4a4` | `#ffb000` / `#3ddc84` | Barlow Condensed 800 · Barlow · JetBrains Mono | UPPERCASE condensed |
| II Logiciel | `#ffffff` / `#f3f5f9` | `#0f172a` / `#64748b` | `#2448c9` / `#0f172a` | IBM Plex Sans 700 · IBM Plex Serif · IBM Plex Mono | sentence case, serif body, mono numbers |
| III Motion | `#0d0b14` / `#17131f` | `#f4f0ff` / `#9c93b5` | `#ff4d8d` / `#7b61ff` | Syne 800 · DM Sans · DM Mono | gradient numerals, "SC 01" tags |
| IV Web | `#f5efe4` / `#ebe3d4` | `#1b1a17` / `#6b655b` | `#c2410c` / `#2f5d50` | Fraunces 600 · Inter · JetBrains Mono | italic serif numerals, browser-frame cards |
| V Others | `#e6eeec` / `#d7e4e1` | `#0b2a2f` / `#4c6669` | `#0a6e65` / `#e8552a` | Space Grotesk 700 · Space Grotesk · Space Mono | graph-paper background, outlined numerals |

I Son and II Logiciel come straight from the mockups (sampled colours). Hub,
III, IV and V are code-side designs, pending real mockups.

## Components seen in the mockups

- MereDSP206: split hero with a DSP console (IN A/B amber meters, OUT 1–6
  green meters, GAIN/X-OVER/EQ/DELAY/LIMIT tabs) → `visual-dsp.html`; 2×2
  feature grid; a Linux capture (wide) beside an Android capture (rounded
  phone frame) → `shots.html`; Linux (amber, filled) / Android (green outline)
  install cards + terminal block; disclaimer note.
- Sound system: wide hero photo (replaced by an SVG schematic until a photo
  exists → `visual-stacks.html`); stats box 2/4/3/6; spec tables with accent
  header rule; rack grid; signal-chain figure; amber callout linking MereDSP206.
- The Art Of Kubernetes: split hero with the book cover (typographic stand-in
  `visual-book.html` until `cover:` is set); "Fiche du livre" facts; numbered
  chapter list; quote; blue + outline buttons; dark navy "Aller plus loin" callout.

## Components designed in code

- Screenshots (`shots.html`): phone captures in a 6 px `--surface-2` bezel
  with 26 px radius; desktop captures with a 1 px `--line` border and 10 px
  radius; mono caption. A single phone can float right (250 px, max 38 %)
  beside the text; `h2` clears the float. Rows: phones 150–230 px wide; a
  desktop + phone row is 3.2 fr / 1 fr.
- IV Web reference cards: a browser chrome bar (three dots + host) over a
  16:10 capture of the site's home page as seen in a 1280 × 800 window
  (`object-fit: cover`, top; it links to the site and zooms 2 % on hover),
  then kind, name, text, "Pour :" and stack, and the link ("Voir le site" ↗,
  or "Voir la vitrine" → for a showcase hosted here). The site name shrinks
  on phones and may break before the domain dot (`<wbr>`), never inside a
  word unless nothing else fits. A card without
  `image` shows the chrome bar only.
- Video (`video.html`): the YouTube player in a 16:9 frame with the desktop
  capture's treatment (1 px `--line` border, 10 px radius, `--surface`
  while it loads), full text-column width, mono caption ending with a
  "voir sur YouTube" link.
- App icon above the kicker (88 px, 22 % radius, 1 px `--line` ring); a round
  logo (Bosun) is shown as a circle without the ring.
- Gateway diagram (`visual-gateway.html`, Bosun hero): HTML boxes on a
  `--surface` panel, mono labels. Row 1: *Poste* kubectl + kubelogin ·
  step ① « connexion → » · *SSO* Keycloak / Google; row 2: ② « requête +
  jeton » down to Bosun, a dashed muted line « clés de signature » from the
  SSO; Bosun as a full-width `--accent-2` (navy) bar with its logo and « vérifie
  le jeton · refuse --as · journalise »; ③ « en tant que keycloak:alice@… »
  down to the « API server Kubernetes · RBAC décide » box (ink border). Steps
  are 20 px `--accent` discs, arrows 2 px `--accent` lines with a triangle.
  Under 520 px the labels shrink and the login step stacks; under 400 px the
  word « connexion » goes (the caption says it all in words; the boxes are
  `aria-hidden`).
- Buttons inside the text (`<p class="ctas">`) keep their colours: white on
  the accent for `btn-accent`, ink for `btn-outline`, as in file 21.
- Inline `code` may break inside a long word (`overflow-wrap: break-word`)
  so archive names and URLs never widen a phone page; not `anywhere`, which
  would also squeeze table columns on desktop.
- Under 400 px the universe label of the header shrinks (0.95 rem, tighter
  tracking) so « II — LOGICIEL » fits beside a header button at 320 px.
- `<kbd>` keys: mono, `--surface` fill, 2 px bottom border.
- Install cards can carry a `note` line under the formats.
- Tables are real table boxes (header and body columns aligned, full width);
  under 720 px they become horizontally scrollable blocks.
- Figures (`shots.html`, `kind: figure`): charts, renders and drawings in a
  1 px `--line` frame, mono caption; two figures share a row (one column under
  720 px). A render or photo can be the hero (`hero_visual: image`).
- Charts (horn article) are WebP images drawn by `scripts/pavillon/` in the
  I · Son colours: `#1c1c1c` surface, Barlow labels, JetBrains Mono numbers.
  Data series take the first three slots of the validated dark categorical
  palette (`#3987e5` blue, `#d95926` orange, `#199e70` aqua; the brand amber
  and green fail its lightness band), the site amber marks annotations (the
  800 Hz line), polar maps use a single amber ramp with the −6 dB contour in
  ink. Every chart has its numbers in a table next to it. When a chart mixes
  two sources (horn vs 12″), colour stays the plane (blue horizontal, orange
  vertical) and the line style is the source: solid = simulated / retained,
  dashed = model or compared design.
- Technical drawings follow first-angle projection (ISO E, the French
  convention): front view, side section on its right, top section below.
- 3D renders (three.js, offline): printed parts in light grey, the second
  part type in amber, the driver as a dark schematic cylinder.

## Showcase: Mocassin ouvert (`/web/mocassin-ouvert/`)

Its own identity, not a universe's: `assets/showcase/mocassin-ouvert/mocassin.css`,
scoped to `.mo`, values from `Main.dc.html`.

- Stage `#eeedea`, drawer `#f6f5f2`, ink `#1c1a17`, text `#4a453f` /
  `#5f5a53` / `#6b655e`, inactive icons `#b1aba3`, inactive dots `#bdb8b0`,
  lines `#c9c5be` / `#dedad3`, leather `#6a3820` (hover and focus ring),
  button hover `#3a2418`.
- Bodoni Moda 400 (roman and italic, optical size) for the brand, the
  « Je suis *une femme* » toggle and the shape names; Inter 400/500 for the rest.
- Full-height page: a top line (gender toggle · brand in spaced capitals ·
  *3/4 Profil Dessus*) over the 3D stage, a bottom bar (the size stepper in a
  pill, the black order button), and a drawer whose handle (36 px, chevron)
  opens the three shape descriptions.
- The stage is a carousel of the three foot shapes, Égyptien · Grec · Carré:
  the chosen one large in the centre, in colour; the one before and the one
  after as white translucent sketches cut by the stage edges, to say that
  there is more on either side. A 52 px ring arrow at mid-height on each
  side (32 px from the edge) with the neighbour's name under it (12 px,
  tracked); no arrow past the first or the last shape. Under the stage, the
  chosen shape's name (Bodoni italic 30 px) over three 6 px dots (the current
  one ink and 1.35× larger), overlapping the stage bottom by 46 px.
- 3D: skin `#d6bba3`, leather upper with clear coat, darker piping (leather ×
  0.78), dark sole, soft cast shadow and contact blob on an invisible ground;
  sketches in `#cdc8c1`, 42 % opacity, 84 % size, set back, no shadow.

Differences from the export, and why:

- The studio header stays on top (to leave the showcase); no studio footer.
- Brand: « Mocassin ouvert » instead of `[Marque]`. Price: left out until
  Florian gives it (`price:` front matter). The order button stays and
  answers, at the top of the stage, that this is a demonstration page where
  pre-orders are not open, with the chosen foot shape and size.
- A still render (`poster-*.webp`, the Grec foot alone) holds the place until
  the first frame and replaces the 3D view without WebGL or without
  JavaScript (then the arrows, name, dots and bar are hidden and the shape
  descriptions are shown open). The sketches fade in once built.
- Phones: the export places the neighbours beyond the screen edges (none
  shows at 390 px wide, see file 61); here they move closer in on narrow
  screens so a part of each stays visible, and the arrows (44 px, 12 px from the edge, on
  a translucent fill, labels hidden as in the export) sit over them.
- Phones (≤ 760 px): the export's rules, plus a smaller top line (19 px toggle,
  14 px brand that may wrap: « Mocassin ouvert » is longer than `[Marque]`),
  a tighter bar, and the stage taking whatever height is left instead of a
  fixed 340 px reserve. Phones held sideways (≤ 520 px high) get the name
  and dots on one line under the stage, a one-line bar and no minimum
  height, so nothing is below the fold.
- The drawer opens on hover only with a mouse (`hover: hover`); a tap or a
  click on the handle toggles it, Escape closes it.
- Choosing a foot: the arrows and dots (as in the export), plus a tap on a
  sketch, and ← / → on the focused canvas (Shift + ← / → turns the foot,
  ↑ / ↓ tilts it, Home = 3/4 view). Dragging turns the foot, as in the
  export; it does not swipe to the next one.

## Dashboard: Météo glisse (`/web/meteo/`)

No mockup: designed in code in the IV Web identity (cream page, Fraunces
titles, Inter text, JetBrains Mono labels), with the dataviz method for the
data marks. `assets/showcase/meteo/meteo.css`, scoped to `.mt`.

- Page head: « Météo glisse » (Fraunces, up to 2.9 rem) and one line under
  it; on the right, « Mis à jour à 11 h 06 » (mono, muted) and an outline
  *Actualiser* button. Under 720 px, a summary list comes first (bordered
  rows: mono label, bold value): Nantes min → max · rain, Mazerolles and
  St-Brevin wind range and direction, St-Gilles level and windows. Each row
  links to its card.
- Three cards in a row (`--surface-2`, 1 px `--line`), two then one under
  1080 px (the surf card full width), stacked under 720 px. Card head:
  Fraunces title, the day in accent mono caps, a rule under it. At 1280 ×
  800 the three cards fit above the fold.
- Numbers: Inter 600 (2.25 rem for the stat tiles, 1.9 rem for wind ranges),
  proportional figures; tables in JetBrains Mono 12 px.
- Directions are words (« ouest », « sud-ouest »), not letters: a lone « O »
  reads as a zero. Arrows point where the wind (or swell) goes.
- Data colours (custom properties on `.mt`): today's temperature range in
  `var(--accent)`; rain in blue `#257de0`; normal and last year in the
  context grey `#bdb3a2` (emphasis: today is the only coloured bar); wind
  cells on the dataviz blue ramp by 5-knot class (`#cce3fd` … `#0e3d7e`, ink
  text up to 15–20 kn, white from 20 kn, all ≥ 4.5:1); surf levels in the
  status colours with an icon (✓ good `#0aac23`, wave warning `#fbb315`,
  ✕ critical `#dc3c3d`), ink on green and yellow, white only in the large
  badge on red (3:1 large text).
- Marks: 10 px bars with 4–5 px rounded ends, square at the zero line; 2 px
  gaps between table cells; the current hour of the rain strip is a 1.5 px
  dashed line.
- Surf wind numbers: bold when the wind blows from the land, muted italic
  when it blows from the sea (legend under the table).
- Under 400 px: stat tiles stack, numbers and tables shrink (tables 10.5 px).

## Deliberate differences from the mockups

- Placeholders (`[DATE]`, `[CAPTURE]`, `[LICENCE]`…) are not rendered; the
  missing facts are tracked in `content-status.md`.
- The MereDSP206 related card "Mere pour Ardour 9" is replaced by the horn
  project until that project is confirmed.
- MereDSP206 grew from the mockup's six sections into a full user guide
  (connection, one section per screen, settings table, Linux shortcuts and
  CLI, troubleshooting): same components, more of them. The hero keeps the
  stylised DSP console; real screenshots illustrate the body. The app icon
  sits above the kicker (not in the mockup). The mockup's "Licence" fact is
  omitted until the licence is known. The console, channel and presets
  sections show rows of phones (demo mode next to Florian's own program)
  instead of a single floated capture. A "La démo en vidéo" section (not in
  the mockup) follows "Ce qu'elle fait". The install cards show the real
  release files (`.deb · archive .tar.gz`, `APK · Android 8.0+`) instead of
  the mockup's placeholder formats (AppImage, Flatpak, F-Droid).
- Below 1080 px the aside stacks above the text; below 720 px every grid goes
  single column.
