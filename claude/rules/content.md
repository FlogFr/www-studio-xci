# Content rules

- Language: French, first person ("je"), plain and concrete — the voice of the
  design mockups. No marketing superlatives, no emoji in body text.
- Each universe speaks to a different audience; write for it:
  - I Son — DJs, sound engineers, DSP 206 owners. MereDSP206 is promoted to the
    general public: lead with what it does and how to get it.
  - II Logiciel — tech peers and recruiters: precise, factual.
  - III Motion — portfolio: show the result first, the making-of after.
  - IV Web — professional references (LinkedIn, friends, associations): client,
    need, what was delivered, link. Sites made for others come before
    Florian's own, then the pages hosted here last (showcases such as
    Mocassin ouvert, then the Météo glisse dashboard); every reference shows
    a capture of its home page, and the capture links to the site.
  - The Météo glisse dashboard (`/web/meteo/`) is read in one glance, on a
    phone first: each card leads with its number or verdict, details after;
    a phone summary lists the four headlines. Its points live in
    `_data/meteo.yml`; its surf grid is in `meteo.js` and in the method
    table of the page, which must say the same thing.
  - A showcase keeps the studio header to leave it (no footer) and stays
    faithful to its mockup; mockup placeholders (`[Marque]`, `[PRIX]`) are
    replaced by Florian's answer or left out, and a button that cannot work
    on a showcase says so instead of pretending.
  - V Others — personal projects and notes (shaping, composites…).
- No visible placeholders on the live site (`[DATE]`, `[LICENCE]`, "lorem").
  Leave the element out and log the missing fact in
  `claude/docs/content-status.md`. An HTML comment `<!-- TODO: … -->` in the
  Markdown is fine.
- Brands: always keep the MereDSP206 disclaimer ("projet indépendant, non
  affilié à Thomann ; t.racks est une marque de Thomann"). Thomann agreed to
  public distribution; say so, nothing more.
- French typography: « guillemets », capital accents (É, À), "×" for
  multiplication, "–" for ranges (800 Hz – 1 kHz), units with a space (12 m, 300 W).
- One article = one project. Use `##` headings with an explicit id
  (`## Titre {#slug}`): they feed the numbered table of contents.
- Software pages (MereDSP206, Bosun) are user documentation: why, what it
  does, install, connect, then one section per screen (or per setup case)
  with its screenshot or files, a settings reference table, troubleshooting.
  Take every feature, range and command from the project's repository
  (README, docs, code), never from memory.
- Commands, configuration files and their example values (`example.com`,
  `203.0.113.x`, `alice`) are copied from the project's docs, so a reader can
  match the page with the full guide; only the prose around them is French.
- Downloads link to the project's latest GitHub release
  (`/releases/latest`); install steps name the files of that release and come
  from the repository README (*Install*).
- Say about a video only what is known of it (its title, what Florian says
  it shows): it cannot be watched from the build machine, so never guess its
  content or length.
- MereDSP206 screenshots show the demo mode and Florian's own program side by
  side; captions say which is which (« mode démo », « de ma sono »).
- Name UI elements in italics. When the screenshots are in English, give the
  French label first and the English one in parentheses: *Console* (*Mixer*).
- Prices: name the shop, the price and the month it was read, link the
  listing, and say prices move. Never quote a price without a source.
- Figures computed for an article (charts, simulation results, drawings, 3D
  files) state their method and limits next to them, and every number in the
  text matches the published files.
