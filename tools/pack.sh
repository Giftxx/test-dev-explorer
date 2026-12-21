#!/usr/bin/env bash
# Packs the app into one zip to copy to another computer (works offline: open index.html).
#   tools/pack.sh            -> ../TestDevExplorer.zip
# Only lessons listed in catalog.js TDX_READY are shown in the app; the rest are still included.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="$(cd .. && pwd)/TestDevExplorer.zip"
STAGE="${TMPDIR:-/tmp}/tdx-pack.$$"
mkdir -p "$STAGE/TestDevExplorer"
cp index.html style.css engine.js catalog.js "วิธีเปิด.txt" "$STAGE/TestDevExplorer/"
cp -R fonts lessons photos "$STAGE/TestDevExplorer/"
[ -d audio ] && cp -R audio "$STAGE/TestDevExplorer/"
find "$STAGE" -name '*.part' -delete
rm -f "$OUT"
(cd "$STAGE" && zip -qr "$OUT" TestDevExplorer)
rm -r "$STAGE"
echo "$OUT ($(du -h "$OUT" | cut -f1))"
