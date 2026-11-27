#!/usr/bin/env bash
# IV Web reference screenshots: capture (shoot.js) then resize to the published
# 1280 x 800 WebP in assets/img/web/. Pass slugs to redo only some sites.
# Usage: scripts/web/make-shots.sh [slug ...]
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
dest="$here/../../assets/img/web"
out="$here/out"
mkdir -p "$dest" "$out"

status=0
node "$here/shoot.js" "$here/sites.json" "$out" "$@" || status=$?

for png in "$out"/*.png; do
  [ -e "$png" ] || continue
  slug="$(basename "$png" .png)"
  if [ $# -gt 0 ] && ! printf '%s\n' "$@" | grep -qx "$slug"; then continue; fi
  convert "$png" -resize 1280x800 -strip -quality 82 "$dest/$slug.webp"
  echo "$dest/$slug.webp  $(du -k "$dest/$slug.webp" | cut -f1) KB"
done
exit $status
