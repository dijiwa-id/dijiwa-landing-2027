#!/usr/bin/env bash
# KTX2 / Basis Universal pipeline (TDD §03, §07). Requires `toktx` (KTX-Software): https://github.com/KhronosGroup/KTX-Software
# Converts public/media/*.webp → public/media/*.ktx2 (UASTC + zstd, mipmaps). The engine auto-falls back to WebP if a .ktx2 is missing.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v toktx >/dev/null || { echo "toktx not found — install KTX-Software. Skipping (WebP fallback will be used)."; exit 0; }
command -v convert >/dev/null || command -v magick >/dev/null || { echo "ImageMagick needed to decode webp→png"; exit 1; }
IM=$(command -v magick || command -v convert)
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
for f in public/media/*.webp; do
  n=$(basename "$f" .webp)
  $IM "$f" "$tmp/$n.png"
  toktx --t2 --encode uastc --uastc_quality 2 --zcmp 18 --genmipmap --assign_oetf srgb "public/media/$n.ktx2" "$tmp/$n.png"
  echo "ktx2 ✓ $n"
done
# manifest tells the engine which slugs have a .ktx2 (avoids 404 probing)
ls public/media/*.ktx2 2>/dev/null | xargs -n1 basename | sed 's/\.ktx2$//' | node -e "const s=require('fs').readFileSync(0,'utf8').split('\n').filter(Boolean);require('fs').writeFileSync('public/media/ktx2-manifest.json',JSON.stringify(s))"
