#!/usr/bin/env bash
# Bosun images, from the project's logo (assets/img/bosun/logo.svg, copied
# unchanged from the repository's docs/assets/logo.svg):
#   assets/img/bosun/logo-512.png  raster logo for the JSON-LD `image`
#   assets/img/og/bosun.png        1200 x 630 social card, II · Logiciel colours
# Needs rsvg-convert (librsvg2-bin) and ImageMagick. Fonts: override
# FONT_BOLD / FONT_MONO when they live elsewhere.
set -euo pipefail
cd "$(dirname "$0")/../.."

FONT_BOLD=${FONT_BOLD:-/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf}
FONT_MONO=${FONT_MONO:-/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Medium.ttf}

svg=assets/img/bosun/logo.svg
tmp=$(mktemp --suffix=.png)
trap 'rm -f "$tmp"' EXIT

rsvg-convert -w 512 -h 512 "$svg" | convert - -strip assets/img/bosun/logo-512.png
rsvg-convert -w 280 -h 280 "$svg" -o "$tmp"

# Same layout as the I · Son project card (scripts/make-images.sh), in the
# II · Logiciel tokens: white, ink #0f172a, muted #64748b, cobalt #2448c9.
convert -size 1200x630 xc:'#ffffff' "$tmp" -geometry +80+150 -composite \
  -fill '#0f172a' -font "$FONT_BOLD" -pointsize 96 -gravity northwest -annotate +420+186 'Bosun' \
  -fill '#2448c9' -font "$FONT_MONO" -pointsize 30 -annotate +424+318 'SSO Keycloak · Google' \
  -fill '#2448c9' -font "$FONT_MONO" -pointsize 30 -annotate +424+362 'pour Kubernetes' \
  -fill '#64748b' -font "$FONT_MONO" -pointsize 26 -annotate +70+56 'studio-xci.fr · II — Logiciel' \
  -fill none -stroke '#0f172a' -strokewidth 3 -draw 'rectangle 1030,520 1130,574' \
  -stroke none -fill '#0f172a' -font "$FONT_MONO" -pointsize 30 -gravity southeast -annotate +86+64 'XCI' \
  -strip assets/img/og/bosun.png

for f in assets/img/bosun/logo-512.png assets/img/og/bosun.png; do
  echo "$f  $(identify -format '%wx%h' "$f")  $(du -k "$f" | cut -f1) KB"
done
