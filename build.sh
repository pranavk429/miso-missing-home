#!/usr/bin/env bash
# Build the deployable static site. Source stays readable in the repo; dist/ is
# only what Cloudflare Pages uploads. No framework, no bundling: modules keep
# their absolute import paths so the 404 page can be served from any route.
set -euo pipefail
cd "$(dirname "$0")"

rm -rf dist
mkdir -p dist/src dist/vendor/paper/assets
mkdir -p dist/assets/audio dist/assets/background dist/assets/cat
mkdir -p dist/assets/cattools dist/assets/fonts dist/assets/original

cp 404.html index.html styles.css app.js sw.js _headers README.md AI-DISCLOSURE.md dist/
cp src/*.js src/*.css dist/src/
cp vendor/paper/*.css vendor/paper/*.js vendor/paper/README.md dist/vendor/paper/
cp vendor/paper/assets/crumple.bin dist/vendor/paper/assets/

# Only the artwork the page can actually request.
cp assets/background/blossom-home-*.webp assets/background/blossom-home-*.png dist/assets/background/
cp assets/cat/miso-*.webp assets/cat/miso-sad.png dist/assets/cat/
cp assets/cat/cat-sitting.png assets/cat/cat-sleeping.png dist/assets/cat/ 2>/dev/null || true
cp assets/cattools/pixel-cat-head.png assets/cattools/icon-row.webp \
   assets/cattools/eraser-standing.webp assets/cattools/bow-large.png \
   assets/cattools/paw.webp assets/cattools/heart.webp \
   assets/cattools/garden-banner.webp assets/cattools/cottage.webp \
   assets/cattools/cat-laptop.webp assets/cattools/strawberry.webp \
   assets/cattools/background-sparkle-clouds-cutout.png \
   assets/cattools/cat-sitting.png assets/cattools/cat-sleeping.png dist/assets/cattools/
cp assets/fonts/lovely-jackie.woff2 dist/assets/fonts/
cp assets/audio/paper-open.mp3 assets/audio/paper-close.mp3 dist/assets/audio/
# Fallback artwork referenced by app.js when a WebP cannot be decoded.
cp "assets/original/Sad Cat Sigh Loop Animation.gif" dist/assets/original/ 2>/dev/null || true
cp "assets/original/Kitty’s Heartwarming Doorway Greeting.gif" dist/assets/original/ 2>/dev/null || true

# Minify CSS and JS. HTML stays readable and compresses well over the wire.
for file in dist/styles.css dist/app.js dist/sw.js dist/src/*.css dist/src/*.js \
  dist/vendor/paper/*.css dist/vendor/paper/*.js; do
  npx --yes esbuild "$file" --minify --target=es2020 --outfile="$file.min" --log-level=error
  mv "$file.min" "$file"
done

echo "Built dist/ ($(du -sh dist | cut -f1))"
