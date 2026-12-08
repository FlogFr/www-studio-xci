#!/usr/bin/env bash
# Social card of the showcase (assets/img/og/mocassin-ouvert.jpg, 1200 x 630):
# the IV Web raw capture (2560 x 1600, scripts/web/out/mocassin-ouvert.png)
# without the studio header, cut to 1.91:1. Run scripts/web/make-shots.sh
# mocassin-ouvert first.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
src="$here/../web/out/mocassin-ouvert.png"
out="$here/../../assets/img/og/mocassin-ouvert.jpg"
# header: 77 px at 2x = 154 px; 2560 x 1344 is 1200 x 630 scaled
convert "$src" -crop 2560x1344+0+154 +repage -resize 1200x630 -strip -quality 85 "$out"
echo "$out  $(identify -format '%wx%h' "$out")  $(du -k "$out" | cut -f1) KB"
