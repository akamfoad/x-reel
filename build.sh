#!/bin/sh
# Build the Chrome and Firefox extensions from one source tree.
set -eu

root=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
dist="$root/dist"

rm -rf "$dist"

for target in chrome firefox; do
  out="$dist/$target"
  mkdir -p "$out"
  cp -R "$root/src/." "$out/"
  rm -f "$out/manifest.chrome.json" "$out/manifest.firefox.json"
  cp "$root/src/manifest.$target.json" "$out/manifest.json"
  python3 -c 'import json, sys; json.load(open(sys.argv[1]))' "$out/manifest.json"
  (cd "$out" && zip -qr "../x-reel-$target.zip" .)
  echo "built dist/$target and dist/x-reel-$target.zip"
done
