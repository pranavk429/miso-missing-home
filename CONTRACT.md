# MISO'S MISSING HOME — build contract

## Current revision — 30 November 2026

The 404 page is now **one floating scene**, not a postal card:

- Miso is the hero (roughly 700 px wide on desktop), with no frame, tape, stamp card, or bounding box. Her voice is a first-person **cloudy thought** attached to her head with animated puff trails. No narrator copy about being hungry/sleepy/lost.
- The top bar and its Home / Back / Skip controls are gone. The only exits (`home, right now`, `back`) sit **after** the three-note experience, in the bottom "the way home is always open" section.
- The three crumpled notes float directly on the page with a 3D perspective; the enclosing cream panel/card is gone. Their visible labels (`a snack`, `a nap`, `home`) are hidden. The three sheets use the palette papers: apricot, parcel paper, and wax stamp. They still open into a large floating page and reveal fish / moon / key.
- The display/hand font is **Lovely Jackie** (UICreative, personal/non-commercial demo; commercial use requires a license). Special Elite remains the stamp/type face. Attribution is in the footer and credits.
- The old "hungry / sleepy / snack / nap" copy is replaced with short memory fragments. The chip row under the cat is gone; the only progress signal is the notes themselves and the final `go home together` CTA. Note reveals keep Miso in the curious pose and speak one memory line; the old eating/sleeping state beats are retired from the main flow.
- Paper sound: the 6.97s Pixabay crinkle by Liecio is trimmed to **1.18s** so it ends with the **1180ms** paper unfold. The same cut reversed plays when a note folds back. All three notes share the cue, and the footer `sound: on/off` control is the mute. See `site/src/paper-sound.js`, `site/assets/audio/`, and `site/assets/audio/README.md`.

Where this revision conflicts with the original build notes below, **this revision wins**.

---

**Page:** `site/404.html` (also previewed at `/lost` via `site/server.mjs`)
**Home:** `site/index.html` (200)
**Local preview:** `node site/server.mjs` → `http://127.0.0.1:4175/lost`
**True 404:** unknown paths return `404.html` with status 404; assets return 200.

---

## 0. The one-sentence story

You and a tiny cat are both stuck on a missing page. Open three crumpled notes, scratch off the ink to find a snack, a nap, and the key home — then go home together.

**Crumple = the open gesture. Eraser = the solve gesture.** Each note is opened (crumple), then its ink smudge is erased (scratch) to reveal fish / moon / key. When all three needs are lit, a "Go home together" CTA appears. Final GIF: a human hand opens the door, the cat is home. Then navigate to `/`.

---

## 1. Design tokens

```css
--paper: #FFF1CB;       /* parcel paper */
--apricot: #F8C9BA;     /* counter / lamp / cheeks */
--ink: #592A35;         /* strawberry ink — body text, outlines */
--wax: #B87579;         /* wax stamp — seals, accents */
--cream: #FFF4D8;       /* cat cream */
--pink: #F4A7B9;        /* cat pink */
--moss: #7E9B6B;        /* one tiny plant accent only */
--paper-deep: #F6E3B8;  /* shadowed paper */
--paper-white: #FFF9E9; /* note card */
```

- Fonts: **Caveat** (handwriting/notes/cat lines), **Special Elite** (stamps/labels/404 header), system sans (UI/explanation). Local woff2 in `site/assets/fonts/`.
- Texture: paper grain, soft shadows, torn edges, washi tape, wax seals. No neon, no glassmorphism, no generic SaaS cards.
- Layout: paper diorama. Max width 1180px. Copy → Miso's cloudy thought → note deck → way home. Miso sits directly on the page inside a soft cloud scene (no photo frame, tape, caption, or postage-stamp card). 360px must work.
- Motion: paper unfolds, cat GIFs, eraser cursor, wax stamp. Respect reduced motion.
- Aesthetic: cozy, tactile, warm, slightly melancholy. Cute but not cluttered. One focal point per zone.

---

## 2. File ownership

| Path | Owner | Purpose |
|---|---|---|
| `site/index.html`, `site/404.html`, `site/styles.css`, `site/app.js` | lead | shell, scene, integration, state machine, a11y |
| `site/src/scratch-note.js`, `site/src/scratch-note.css` | scratch agent | reusable scratch/erase canvas |
| `site/src/paper-notes.js` | paper agent | three crumple cards + custom copy |
| `site/src/miso.js` | cat agent | GIF state machine + speech/loading |
| `site/assets/cattools/*` | lead | copied CatTools assets |
| `site/assets/gifs/*` | cat agent | cleaned/transparent/optimized GIFs |
| `site/assets/original/*` | lead | original GIFs (do not overwrite) |
| `site/vendor/paper/*` | paper agent | crumple engine copy |
| `site/dev/*.html` | respective agent | standalone module demos |

Do not edit another owner's files. If you need a shell change, note it in your final message.

---

## 3. Module APIs

### 3.1 `site/src/scratch-note.js`

```js
import { createScratchNote } from "./src/scratch-note.js";

const scratch = createScratchNote(container, {
  kind: "fish" | "moon" | "key",
  label: "Scratch the ink to find the snack",
  width: 320,          // optional; default fills container
  height: 190,
  reducedMotion: false,
  onProgress(p) {},    // 0..1
  onReveal() {},
  onSound(kind, amount) {},
});

scratch.el          // the root element
scratch.reset()
scratch.reveal()    // instant, accessible
scratch.destroy()
scratch.progress
```

Requirements:
- A `<canvas>` scratch cover (dark ink/charcoal texture + a smudged word: `hungry`, `sleepy`, `lost`).
- Under it, a cute palette-correct illustration of a fish / crescent moon + cushion / key.
- Pointer + touch drag erases the cover. Use a brush radius ~26–34 px (larger on touch).
- The eraser cursor is `site/assets/cattools/eraser-standing.png` or a CSS eraser; at minimum a visible eraser image follows the pointer over the canvas. Hide the native cursor while over the canvas.
- Keyboard: a real `<button>` labelled "Reveal the ink" that calls `reveal()`; also support focus + Space/Enter. Announce the reveal in a live region ("You found a fish").
- On reveal at ~65% progress, call `onReveal()` once; fire `onProgress` throttled.
- Responsive canvas with DPR; no console errors; destroy cleans listeners/RAF.
- Fallback: if canvas fails, show the illustration and a Reveal button.
- Reduced motion: reveal button works; no auto animation.
- Include a standalone `site/dev/scratch.html` demo with all three kinds side by side.

### 3.2 `site/src/paper-notes.js`

```js
import { createNoteDeck } from "./src/paper-notes.js";

const deck = createNoteDeck(container, {
  assetBase: "./vendor/paper",
  notes: [
    { id: "fish", variant: "blue", label: "...", caption: "...", letter: {...} },
    { id: "moon", variant: "hand", ... },
    { id: "key",  variant: "memo", ... },
  ],
  onOpen(id, cardEl) {},
  onClose(id) {},
  onReady() {},
});

deck.open("fish")
deck.close()
deck.reset()
deck.destroy()
```

Requirements:
- Wrap `createCrumplePaper` from `site/vendor/paper/crumple-paper.js`. Copy the vendor files/fonts/bin into `site/vendor/paper/` (already copied; verify paths).
- Three cards in a row (CSS class `note-deck`, card class `note-card`); use the existing `cp` mechanics. Open one at a time; opening another closes the previous.
- Custom letter copy per note (short; use the copy in `hack404/SIMPLE-STORY.md`). Use variants `blue`, `hand`, `memo`.
- The card's visible label should be a tiny paper tag: "a snack", "a nap", "home" (or "open me" + a number). The card's `aria-label` includes the note's purpose.
- Expose `onOpen(id, cardEl)` so the shell can position the scratch tray. Do not build the scratch mechanic yourself.
- Fallback if WebGL2 fails: flat paper cards with the note text and a "Scratch" button; still accessible.
- Include `site/dev/paper.html` demo with the three cards.

### 3.3 `site/src/miso.js`

```js
import { createMiso } from "./src/miso.js";

const miso = createMiso(container, {
  assetBase: "./assets/cat",
  states: {
    idle: "miso-sad.gif",
    curious: "miso-curious.gif",
    eating: "miso-eating.gif",
    sleeping: "miso-sleeping.gif",
    excited: "miso-excited.gif",
    home: "miso-home.gif",
  },
  onSpeak(text) {},
});

miso.setState("eating")
miso.say("Oh. That's better.")
miso.setLoading(2) // optional tiny "home-o-meter"
miso.destroy()
```

Requirements:
- Copy/clean the provided GIFs into `site/assets/cat/` with clean names:
  - `Sad Cat Sigh Loop Animation.gif` → `miso-sad.gif` (already transparent)
  - `Kawaii Cat Animation Frames.gif` → `miso-curious.gif` (remove baked checkerboard background; make transparent APNG/WebP or GIF)
  - `Chibi Cat’s Fish Feast Animation.gif` → `miso-eating.gif` (remove brown background; transparent if possible)
  - `Sleeping Cat’s Cozy Dream Loop.gif` → `miso-sleeping.gif` (remove white background; transparent if possible)
  - `Kawaii Cat’s Excited Room Romp.gif` → `miso-excited.gif` (keep room background; wide postcard)
  - `Kitty’s Heartwarming Doorway Greeting.gif` → `miso-home.gif` (keep room background; wide postcard)
- Keep originals in `site/assets/original/`. Create static PNG posters (`miso-sad.png`, etc.) from the first frame for reduced motion/fallback.
- `createMiso` renders an `<img>`/`<picture>` in a frame (the shell styles the frame) and a speech bubble. It preloads `idle`; lazy-loads others on state change. One-shots should restart from frame 0 when replayed. Handle load errors by keeping the previous state.
- `say(text)` updates a polite `aria-live` bubble; no screen-reader spam for every GIF.
- Expose `onStateChange` if useful.
- Include `site/dev/miso.html` demo with buttons for each state.
- **Visual framing:** the shell places the cat directly on the page with a soft cloud backdrop and a separate cloudy thought bubble. The cat module should not impose a background; it should render the transparent GIF with `object-fit: contain`. The wide `home` state is used only inside the home overlay.

---

## 4. Story state machine (shell)

State: `{ fish: false, moon: false, key: false, openNote: null }`

- Open note → `miso.setState("curious")`, show the scratch tray for that note.
- Scratch reveal:
  - fish → `fish=true`; `miso.setState("eating")`; say the snack line; light the fish need chip.
  - moon → `moon=true`; `miso.setState("sleeping")`; say the nap line; light the moon need chip.
  - key → `key=true`; say the key line; light the key need chip.
- All three → the note panel reveals the final CTA "Go home together →"; `miso.setState("curious")` and say the key completion line.
- Final CTA → `miso.setState("home")` (wide doorway GIF) and open the home overlay; closing the overlay returns the inline cat to the transparent curious state.
- Home/Back/Skip always visible. The game is optional.

---

## 5. Copy

Always-visible 404:

> **This page doesn't exist.**
> You asked for `/[path]`. Miso is stuck here too — hungry, sleepy, and missing her door. Open the three notes, scratch off the ink, and help her home. Or leave now.

Cat:
- idle: "I'm hungry, sleepy, and lost. Three notes. One of them has to be home."
- curious: "Oh! That one's crumpled. Go on — open it."
- fish: "Oh. That's a fish. I'm not going to cry. I'm just going to eat it very fast."
- moon: "Just five minutes. Okay. Five more."
- key: "That's it. That's the door. You go first. No — together."
- too early: "Not yet. I'm still hungry." / "Not yet. I'm too sleepy."
- final: "We can both go home now."

Notes:
- Fish: "I haven't eaten since the page went missing. I think I left a fish in here somewhere. Scratch gently. The paper is old."
- Nap: "I've been guarding this 404 for hours. My eyes are doing the sleepy thing. There was a warm spot here once. Maybe it's still under the ink."
- Home: "I remember a little door. It was red. Or maybe it was home. If you find the key, don't let me sleep through it."

---

## 6. A11y / perf / 404

- 404 explanation is visible immediately. The Home/Back exits live in the bottom "the way home is always open" section, after the three-note experience; there is no top nav.
- Home is a real `<a href="/">`; Back uses `history.back()` only if history exists, else `/`.
- Every note is a button; every scratch has a keyboard reveal; live regions for cat/scratch.
- `prefers-reduced-motion`: static cat PNGs, instant paper, no idle loops, no paper-sound cue on the instant transition; scratch reveal button.
- 360px: single column; no horizontal scroll; 44px targets.
- True 404: `site/server.mjs` serves `404.html` with status 404 for unknown paths; assets 200. Production README for Cloudflare/Netlify.
- Lazy-load non-idle GIFs and the crumple engine after first paint; flat fallback.
- No third-party runtime requests; no trackers. Credits/AI disclosure (including the Pixabay paper SFX) in footer/modal. The paper sound is on by default and has a footer mute.

---

## 7. Local server

`node site/server.mjs` → `http://127.0.0.1:4175/`
- `/` → `index.html` 200
- `/lost`, `/ghost`, `/deep/lost/page` → `404.html` 404
- `/assets/...`, `/src/...`, `/vendor/...` → 200
- `/404.html` → 404 page 404 (for direct preview)

Verify:
```bash
curl -sI http://127.0.0.1:4175/ghost | head -1        # 404
curl -sI http://127.0.0.1:4175/deep/lost/page | head -1 # 404
curl -sI http://127.0.0.1:4175/ | head -1              # 200
curl -sI http://127.0.0.1:4175/assets/cattools/cat-sitting.png | head -1 # 200
```
