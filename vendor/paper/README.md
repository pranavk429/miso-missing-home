# Crumpled paper — vendor notes

Local copy of the paper mechanic used by `site/src/paper-notes.js`.

## Credit

The WebGL2 paper renderer, its shaders, the generated crease-field approach
and the precomputed `assets/crumple.bin` keyframes are adapted from the free
**CrumpledPaper Reveal** component by **Matthias Ölschlegel (Mattoel)**:

<https://mattoel.com/components/crumpledpaper-reveal>

The adaptation removes the React/Framer runtime, shares one WebGL2 scene
across cards, and adds our letter artwork, note-deck layout, copy, flat
fallback and accessibility. Check the component's current terms before
redistributing it. Keep this attribution with the engine and data.

## Files

```
crumple-engine.js      WebGL2 renderer + CRP1 parser (Mattoel-derived)
crumple-paper.js       card wrapper: shared scene, animation, fallback, a11y
letter-art.js          original 1024 x 1280 note textures + tiny motifs
paper-audio.js         optional synthesized crinkles (unused by the deck)
note-deck.css          scoped deck/tag/fallback styles used by paper-notes.js
assets/crumple.bin     precomputed crumple data (CRP1)
```

## Data path

`crumple-paper.js` resolves the data beside the module:

```js
new URL("./assets/crumple.bin", import.meta.url).href
```

That means it works from `/lost`, `/404.html`, `/deep/lost/page` and
`/dev/paper.html` without a page-relative `./assets` path. The old root-level
`crumple.bin` was moved to `assets/crumple.bin`; keep it there.

The `assetBase` option in `createNoteDeck` accepts an absolute prefix
(`/vendor/paper` or a full URL) and then appends `/assets/crumple.bin`.
Relative values deliberately fall back to the module-relative URL so a page
at `/deep/lost/page` cannot break the fetch.

## Fonts

The deck CSS loads **Caveat** and **Special Elite** from the site's shared
font folder:

```css
@font-face {
  font-family: "Caveat";
  src: url("/assets/fonts/caveat-500.woff2") format("woff2");
}
@font-face {
  font-family: "Special Elite";
  src: url("/assets/fonts/special-elite-400.woff2") format("woff2");
}
```

Both are self-hosted (OFL). No third-party runtime requests.

## Wrapper API

`createCrumplePaper(stage, options)` returns
`{ root, ready, open(), close(), toggle(), isOpen, progress, destroy() }`.
`progress` is **1 = crumpled ball, 0 = flat sheet**. `isOpen` is a boolean
getter; the old reference demo's `open` getter shadowed the `open()` method,
so this copy exposes `isOpen` instead.

Extra options used by the deck:

- `ariaLabel` / `ariaLabelOpen` — exact button labels for the two states.
- `badge` — the tiny stamp shown when the sheet is open.
- `dataUrl` — override the CRP1 fetch URL (module-relative by default).
- `reducedMotion` — boolean override, useful for testing.
- `creaseSeed` — a per-card crease texture seed.

The wrapper catches WebGL2/data failures and adds `.is-fallback`; the deck
puts a real text sheet inside every card so the fallback remains readable and
accessible even before/without the engine.
