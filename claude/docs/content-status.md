# Content status

## Pages

| URL | Status | Missing |
|-----|--------|---------|
| `/` | live | — |
| `/son/` | live | — |
| `/son/meredsp206/` | live, full user guide (v1.0.0: release packages, direct network cable, demo video) | licence, bug/contact channel, Google Play link once published, French-language Android screenshots, the demo video's facts (title, date, what it shows) for a better caption and a `VideoObject` |
| `/son/sound-system/` | live | photo of the two stacks, anecdote of how/when it was acquired, current crossover frequencies and slopes, confirmation of the output numbering (open question 8) |
| `/son/pavillon-directivite-constante/` | live, design documented (need, Keele, driver + price, OS-SE profile, BEM simulation, plan, renders, 800 Hz vs 1.2 kHz crossover, level budget and 12″ compatibility, STL, DSP starting points) | prototype photos, measured polars, measured crossover / delay / EQ, ME-12/300 and APA1000 specs, the head cabinet design |
| `/logiciel/` | live | free-software / Linux / infra projects to list |
| `/logiciel/bosun/` | live, user and admin guide (why, how it works, install in the cluster or next to it, Keycloak, Google, kubectl login, bastion hardening, configuration reference, troubleshooting) | licence, screenshots or a short demo if Florian wants one |
| `/logiciel/the-art-of-kubernetes/` | live | real cover image (`cover:`), the personal trigger, writing organisation, a quote from the book |
| `/motion/` | live, empty gallery | every render (thumbnail 16:9, video link, software, year) |
| `/web/` | live, six references with home-page captures, then the Mocassin ouvert showcase and the Météo glisse dashboard | year and stack of each site (only studio-xci.fr and the pages hosted here have one), hydrocamp.fr capture (the site answered HTTP 502 to the capture machine), the dashboard's capture (the forecast API refused the capture machine: free quota used up), any other site made for friends or associations |
| `/web/mocassin-ouvert/` | live showcase: the design export's 3D product page (gender, carousel of the three foot shapes with the neighbours as sketches, size, views, order button in demo mode) | the price (the mockup's `[PRIX] €`), the friend's brand name if it should replace « Mocassin ouvert » |
| `/web/meteo/` | live dashboard: Nantes today vs normals and last year, wind tomorrow at Mazerolles and Saint-Brevin, surf tomorrow at Saint-Gilles | Florian's check of the spots and of the surf grid (open question 12), its capture and social card (live data only) |
| `/others/` | live | — |
| `/others/shaper/` | live | materials actually used, process details, photos |

`<!-- TODO: … -->` comments in the Markdown mark where each missing fact goes.

## Open questions for Florian

1. MereDSP206: which licence? Where should users report bugs (GitHub issues,
   e-mail)? Link the Google Play page once published. The demo video
   (https://youtu.be/og2okyIQpkQ): its title, upload date, and whether it shows
   Linux, Android or both (YouTube is unreachable from the build machine, so
   the page only says « Démo de MereDSP206 »).
2. "Mere pour Ardour 9" (VST / LV2) appears in the MereDSP206 mockup as a
   related article: is it a real project to document in I Son?
3. IV Web: year and stack (generator, hosting) of each site. Is hydrocamp.fr
   online? It answered HTTP 502 to the capture machine, so its card has no
   screenshot yet. Settled: emrire.fr and pouleup.org are sites Florian made
   for others; the four own sites are his projects too.
4. Other friends' / associations' sites to list publicly?
5. Free-software / Linux / infrastructure projects for II Logiciel: names and links.
6. Public contact (e-mail, LinkedIn URL) to add to the footer and to the
   Person JSON-LD `sameAs`.
7. Motion: where are the renders hosted (YouTube, PeerTube, Vimeo, files)?
8. Sound system: the output table of `/son/sound-system/` (OUT 1 · 2 grave,
   3 · 4 bas-médium, 5 · 6 haut, from the mockup) disagrees with the channel
   names in the MereDSP206 phone captures (Out1 SubL, Out2 LowMidL, Out3
   HighMidL, Out4 SubR, Out5 LowMidR: one side per three outputs). Which one
   is the current wiring? The sound-system page is unchanged until answered.
9. Horn: is the B&C DE750TN choice confirmed, and are its M6 holes threaded
   (bolts from the horn side)? Datasheet of the Eminence ME-12/300
   (sensitivity, usable range: can they play cleanly to 2.4 kHz for a 1.2 kHz
   crossover?) and the Ecler APA1000 power at 8 Ω and 4 Ω (the article's
   level budget needs 110 W / 8 Ω for the driver and 600 W / 4 Ω for the
   pair). Settled: 220 × 220 × 220 mm printer bed; the two 12″ can be stacked
   vertically.
10. Mocassin ouvert: which price goes before « Je souhaite précommander »
    (set `price:` in `web/mocassin-ouvert.html`)? Should the friend's brand
    name replace « Mocassin ouvert », and can the card name her? Settled: a
    concept for a friend, listed last in IV Web; the brand position shows
    « Mocassin ouvert »; the order button stays in demo mode.
11. Bosun: which licence? The README calls it open source, but the
    repository has no `LICENSE` file, so the page only says the code is on
    GitHub. Should the page say more about other OpenID Connect providers
    (the configuration accepts them, only Keycloak and Google are documented)?

12. Météo glisse: is the Mazerolles point right (47.364 N, 1.494 W, halfway
    between Sucé-sur-Erdre and Petit-Mars; the geocoder has no Mazerolles on
    the Erdre)? Should Saint-Brevin use a beach point instead of the commune's
    coordinates? Which Saint-Gilles spot, and is the offshore wind from the
    ENE (60°) right for it? Are the surf grid's thresholds (0.5 / 0.8 / 2.5 /
    3.5 m, 7 / 10 s, wind limits) the ones Florian surfs by, and should the
    tide count?

## Sources of the facts already published

- Mockups (`design/11`, `12`, `21`) — texts written with Florian: MereDSP206
  story, sound-system composition (Master Sound, Paris, W-bin 415 / RCF
  L15-554K, 2 × Eminence ME-12/300, JBL 2482, 2 × Celestion HF50, rack: DSP 206,
  Crest CPX 2600, 2 × Ecler APA1000, Inter-M M700 spare, `sonorisation.dsp206.rst`),
  book chapters and facts.
- MereDSP206 repository (https://github.com/FlogFr/meredsp206: README,
  `claude/docs/*.md`, GTK and Android source, `strings.xml` for the French UI
  labels) — every feature, range, command, requirement and install step on the
  page. Version 0.1.0 from `Cargo.toml` / `build.gradle.kts`. Requirement
  "GTK 4.14 + libadwaita 1.6" from the `gtk4` / `libadwaita` crate features.
- MereDSP206 v1.0 — the GitHub release `v1.0` (three files, checked by their
  download links), the repository's README (*Install*, *Direct network
  cable*), `claude/docs/release.md`, `connection.md` §4–5 (router vs direct
  cable), `PRIVACY.md` and the Play listing texts (no data collected, no
  account). Demo video URL from Florian.
- MereDSP206 screenshots — Android: five captures supplied by Florian (demo
  mode / offline, English UI) and three from his phone during the demo video
  (his sound system's program, offline: channel names SubL, LowMidL,
  HighMidL, SubR, LowMidR; presets U01 Full Stacks, U02 Test Muted, U03
  Without Subs, U04 One Stack Only); Linux: captured from the GTK app's demo mode
  (see deployment.md). Icon: `android/store/icon-512.png` of the repository.
- theartofkubernetes.com — 350 pages, Kindle, Amazon.fr link, free chapter,
  English edition in progress.
- infratelier.com — Infratelier SASU, Nantes, tagline, trainings.
- hydrocamp.fr — « Atelier Amateur de Shape Nantais », boards and accessories, MPCNC.
- emrire.fr and pouleup.org — Florian's brief (he made both). Client, kind
  and contents from their home pages (title, menu, footer, JSON-LD): Ém. Rire,
  animal communication and kinesiology in Nantes; Association POULE UP,
  Nantes, yearly music festival and parties, ticketing on HelloAsso.
- IV Web screenshots — real captures of each home page by `scripts/web/`.
- Bosun — the repository https://github.com/FlogFr/bosun (README, `docs/`
  user and admin guides, `decisions/` ADRs 0003–0009, Helm chart) for every
  feature, command, configuration key and error message; the example values
  (`example.com`, `203.0.113.x`, `alice`, `acme`) are the docs' own. Release
  `v0.1.0` (tag on the 21 December 2026 commit) checked by its download links
  (chart, two archives, `SHA256SUMS`). Logo: `docs/assets/logo.svg`. Florian's
  brief: why Bosun, install in the cluster or next to it as a bastion,
  Keycloak and Google for now, « En espérant que cela améliore la sécurité de
  vos clusters ».
- Mocassin ouvert — the design export Florian sent (`design/mocassin-ouvert/`:
  texts, foot shapes and their descriptions, size ranges, colours, geometry,
  viewer) and his answers: a concept for a friend, brand shown as « Mocassin
  ouvert », card at the end of the list.
- Florian's brief — XCI = 91, the five universes, Thomann's agreement, horn
  targets (80° H × 40° V, 800 Hz or 1 kHz).
- Horn article: Keele's rule of thumb (mouth ≈ 25 400 / (angle × f)) and
  Molloy's Q formula are general acoustics knowledge, presented as orders of
  magnitude. Every chart, dimension and STL comes from `scripts/pavillon/`
  (BEM with bempp-cl; results in `scripts/pavillon/results/`). Driver data:
  B&C's DE750TN-8 page (throat, impedance, power, sensitivity, band,
  recommended crossover, voice coil, mounting, size, weight) and retailer
  listings for the compared drivers; prices found in November 2026 (Thomann
  259 €, SonoVente 261 € for the DE750TN; DE950TN 418 € out of stock at
  SonoVente; HF201 ≈ 315 € at Masori; N314T-8 ≈ 239 € at Tout le haut-parleur).
  JBL 2482: JBL spec sheet (10.5 kg magnet structure). The woofer directivity
  (`scripts/pavillon/woofers.py`) is a piston model: 26 cm cones in an
  infinite baffle, two stacked at 33 cm centres. Crossover comparison
  drivers: DE780TN-16 (1.4″, 1.2 kHz minimum, 109 dB, Thomann 192.44 € excl.
  VAT, SonoVente 238 €; 110 W from an 8 Ω listing), DE250-8 (1″, 1.6 kHz,
  108.5 dB, 60 W, Thomann BE 92 €, Muziker 99 €). 12″ candidates: B&C
  12NDL76-8 (100 dB, 50 Hz – 2 kHz, 400 W / 800 W program, Thomann 199 €),
  FaitalPRO 12PR320-8 (97 dB, 45 Hz – 5 kHz, 300 W, Masori 193 € promo /
  229 €, Soundimports 234.95 €). No public datasheet found for the
  ME-12/300.
- Florian's answers (horn): print on a 220 × 220 × 220 mm bed; the two 12″
  can be stacked; the goal is to replace the 2482 + tweeters + passive filter
  by one simpler, high-output, quality top section; asked whether a 1.2 kHz
  crossover would help (documented: it is a DSP setting, recommended as the
  starting point).
- Météo glisse — Open-Meteo's documentation (forecast, marine and historical
  APIs: parameter names, best-match models for France, ERA5-Seamless), its
  terms (non-commercial use, 10 000 calls a day per IP) and licence (CC BY
  4.0, link next to the data); coordinates of Nantes, Saint-Brevin-les-Pins,
  Saint-Gilles-Croix-de-Vie, Sucé-sur-Erdre and Petit-Mars from its
  geocoding API (GeoNames); the marine API's answer for Saint-Gilles
  (variables available, grid point); the normals from `scripts/meteo/`
  (ERA5-Land and ERA5 on Open-Meteo's open data). The spots are Florian's
  brief (Nantes, Mazerolles, Saint-Brevin-les-Pins, Saint-Gilles-Croix-de-Vie);
  the surf grid and the offshore direction are working assumptions until he
  confirms them (open question 12).
