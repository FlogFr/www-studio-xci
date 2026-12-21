# Bosun — images

Images of the II · Logiciel article `/logiciel/bosun/` (`_logiciel/bosun.md`).
Excluded from the Jekyll build (`scripts/` is in `exclude`).

| File | Role |
|------|------|
| `assets/img/bosun/logo.svg` | the project's logo, copied unchanged from `docs/assets/logo.svg` of https://github.com/FlogFr/bosun (app icon above the kicker, and inside the hero diagram) |
| `og-card.sh` | writes `assets/img/bosun/logo-512.png` (JSON-LD `image`) and the social card `assets/img/og/bosun.png` (1200 × 630, II · Logiciel colours) from that SVG |

## Command

```
scripts/bosun/og-card.sh
```

Needs `rsvg-convert` (`apt install librsvg2-bin`: the ImageMagick build of the
cloud sessions does not read SVG) and ImageMagick. Rerun it after the logo
changes upstream (copy the new `logo.svg` first) or after a change of the
Logiciel colours.
