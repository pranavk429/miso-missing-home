# Miso cat assets

Cleaned from the six GIFs in `site/assets/original/` (originals are untouched).
The module prefers the **animated WebP** files; the GIFs are compatibility
fallbacks and the PNGs are reduced-motion / loading / error posters.

| state | animated (preferred) | GIF fallback | static poster | canvas | frames | frame ms | poster frame |
|---|---|---|---|---|---|---|---|
| idle / sad | `miso-sad.webp` (137 KB) | `miso-sad.gif` (489 KB) | `miso-sad.png` (119 KB) | 480×400 | 8 | 310 | 0 |
| curious | `miso-curious.webp` (85 KB) | `miso-curious.gif` (288 KB) | `miso-curious.png` (134 KB) | 480×400 | 4 | 250 | 0 |
| eating | `miso-eating.webp` (206 KB) | `miso-eating.gif` (475 KB) | `miso-eating.png` (122 KB) | 480×400 | 9 | 200 | 6 |
| sleeping | `miso-sleeping.webp` (182 KB) | `miso-sleeping.gif` (520 KB) | `miso-sleeping.png` (128 KB) | 480×400 | 9 | 330 | 2 |
| excited | `miso-excited.webp` (141 KB) | `miso-excited.gif` (561 KB) | `miso-excited.png` (99 KB) | 587×328 | 8 | 350 | 3 |
| home | `miso-home.webp` (141 KB) | `miso-home.gif` (577 KB) | `miso-home.png` (98 KB) | 587×328 | 8 | 350 | 6 |

All animated files loop forever (`loop=0`); the module decides which states are
one-shots and restarts those by creating a fresh image element.

## What changed

- **sad** — the source already had 1-bit transparency. Cropped to the union of
  all frames, edge-decontaminated (the old transparent RGB was red, which can
  fringe under lossy WebP), and matted with cream `#FFF4D8`. Placed on the
  common cutout canvas.
- **curious** — the source had a baked grey checkerboard. The checker was
  removed with an edge flood-fill plus a neutral/bright chroma test, keeping the
  main cat + heart connected component. A 1 px feather and edge
  decontamination clean up the knife edge; no checkerboard remains.
- **eating** — the source had a brown gradient background. Removed with an edge
  flood-fill (distance tolerance 62 from the border colour), protecting the
  cat / fish / fish-bone components. The soft contact shadow under the paws was
  kept where it reads as a shadow, not a background box.
- **sleeping** — the source had a near-white background. Removed with an edge
  flood-fill (distance tolerance 28), protecting the cat + pink cushion. The
  floating `Zzz` was kept as a separate component.
- **excited** / **home** — the room, door, hand and warm light are the scene, so
  the background was kept. Re-encoded at the native 587×328 (~16:9) postcard
  size. `home` is the final hand-on-the-door, door-open, heart moment.
- Cutouts are normalized onto a **480×400 transparent canvas** (content fitted
  to 440×360, bottom-centred with 20 px breathing room) so swapping poses does
  not jump in scale. Wide scenes keep their native aspect.
- Posters are representative frames, not always frame 0: eating uses frame 6
  (fish bone + heart), sleeping uses frame 2 (Zzz), excited uses frame 3
  (mid-hop, sparkle eyes), home uses frame 6 (door open, hand on handle,
  heart). idle/curious posters are frame 0. This makes reduced motion show the
  emotional beat instead of the wind-up. The **idle** poster (the only poster
  loaded on first paint) is the idle GIF's first frame.

## Formats

- **WebP**: animated, alpha for cutouts, quality 84–86, method 6, loop 0. This is
  what `createMiso` loads by default; it falls back to the GIF, then the PNG.
- **GIF**: 255-colour per-frame palettes + transparent index 255 (cream
  `#FFF4D8`), 1-bit alpha, `disposal=2`. Compatibility fallback only; roughly
  2–3× larger than WebP.
- **PNG**: optimized RGBA (cutouts) / RGB (wide scenes), full canvas size.

## Integration

The module (`site/src/miso.js`) defaults to the `.webp` names above and derives
the `.png` poster by replacing the extension. If you pass the contract's
`.gif` names in `states`, it uses those and still derives the PNG poster; the
GIFs are valid. For the smallest first load, omit `states` or use the defaults.

No third-party runtime requests are made by these assets. Source GIFs are the
provided hackathon assets (CatTools pack / the six supplied animations).
