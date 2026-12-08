#!/usr/bin/env bash
# Builds assets/showcase/mocassin-ouvert/three.r149.min.js: three.js r149 (the
# version of the design export) reduced to the classes in three-entry.js.
# Usage: scripts/mocassin-ouvert/build-three.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="$here/../../assets/showcase/mocassin-ouvert/three.r149.min.js"
cd "$here"
npm install --no-audit --no-fund --silent
banner='/* three.js r149 (subset: scripts/mocassin-ouvert/three-entry.js) | Copyright 2010-2023 Three.js Authors | SPDX-License-Identifier: MIT */'
npx esbuild three-entry.js --bundle --minify --format=iife --global-name=THREE \
  --target=es2018 --legal-comments=none --banner:js="$banner" --outfile="$out"
echo "$out  $(du -k "$out" | cut -f1) KB, $(gzip -9c "$out" | wc -c) bytes gzipped"
