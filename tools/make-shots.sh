#!/usr/bin/env bash
# Regenerate screenshots/ from shots.json: serve game/, render each staged scene in Chromium with the make.fun
# judge-check (fails on any console error, failed load or network request), then save each as a JPEG under
# the gate's 256 KiB cap.  usage: tools/make-shots.sh
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
mapfile -t names < <(node -e 'for (const s of JSON.parse(require("fs").readFileSync("shots.json","utf8"))) console.log(s.name)')
mapfile -t queries < <(node -e 'for (const s of JSON.parse(require("fs").readFileSync("shots.json","utf8"))) console.log("/" + s.query)')
node ~/.makefun/judge-check.mjs game "${queries[@]}" --shots "$tmp" --wait 1200
rm -f screenshots/*
for i in "${!names[@]}"; do
  src="$tmp/$(printf '%02d' $((i + 1))).png"
  python3 -I -c '
import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
img = Image.open(src).convert("RGB")
for q in (92, 88, 84, 80, 75, 70):
    img.save(dst, "JPEG", quality=q, optimize=True, progressive=True)
    import os
    if os.path.getsize(dst) <= 250 * 1024:
        break
print(dst, img.size, os.path.getsize(dst), "bytes, quality", q)
' "$src" "screenshots/${names[$i]}"
done
rm -rf "$tmp"
