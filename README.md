# Miso's Missing Home

A 404 page for the [404 Hackathon](https://hax.baby/hack404) — one small cat, three crumpled notes, and a true HTTP 404.

**Live:** https://miso-missing-home-pages.pages.dev
**Home:** https://miso-missing-home-pages.pages.dev/
**World:** Cute / paper-craft

## The idea

You are lost. So is Miso. The page opens with *“you're lost too. me too.”* and asks the visitor to help her find her home. Three crumpled notes hide a fish, a warm spot, and a key. Open a note, rub the ink away, and Miso remembers a fragment. Find all three and you can go home together.

The story is optional. A visible **home** and **back** link sits in the first screen, and a larger “you don't have to play to leave” exit sits after the notes. Both work in a fresh tab with zero history.

## Stack

- Plain HTML, CSS and ES modules. No framework, no build step required to run.
- A WebGL2 crumpled-paper deck adapted from [Mattoel's CrumpledPaper Reveal](https://mattoel.com/components/crumpledpaper-reveal).
- A Canvas 2D scratch-off reveal with an eraser cursor.
- Animated WebP cat states (GIF sources kept for fallback) and a static hero poster.
- Self-hosted fonts and audio. No third-party runtime requests and no trackers.
- A service worker with a precached offline shell.

## Run locally

```bash
node server.mjs
```

Open <http://127.0.0.1:4175/> for the home page or <http://127.0.0.1:4175/lost> for the 404 experience.

`server.mjs` serves `index.html` for `/`, and `404.html` with a real **404** status for every unknown path (shallow and nested). Assets are served with 200.

### Verify the 404

```bash
curl -sI http://127.0.0.1:4175/this-route-does-not-exist | head -1   # HTTP/1.1 404 Not Found
curl -sI http://127.0.0.1:4175/deep/lost/page | head -1                # HTTP/1.1 404 Not Found
curl -sI http://127.0.0.1:4175/ | head -1                              # HTTP/1.1 200 OK
```

On the live host:

```bash
curl -sI https://miso-missing-home-pages.pages.dev/ghost | head -1
curl -sI https://miso-missing-home-pages.pages.dev/deep/lost/page | head -1
```

## Deployment

The site is a static directory published on Cloudflare Pages. The output root contains `404.html`, so every unmatched shallow or nested route returns that page with a real 404 status — no SPA catch-all and no redirect to a 200 page. `_headers` sets long-lived caching for assets and security headers.

```bash
./build.sh
npx wrangler pages deploy dist --project-name=miso-missing-home-pages
```

`build.sh` copies only the files the site uses into `dist/` and minifies CSS/JS. The source stays readable in this repository.

## The lost mailbox

The cottage-roof mailbox is a small shared guestbook for the next lost person. It posts to the Worker in `guestbook/` (Cloudflare KV). Deploy it with:

```bash
cd guestbook
npx wrangler deploy
```

The page calls it only when the mailbox is opened. Change `MAILBOX_API` in `app.js` if you fork the project. If the API is offline, the rest of the 404 still works.

## Offline

After the first visit, `sw.js` precaches the page shell, fonts, cat artwork, paper engine and audio. Missing routes visited while offline are answered from the cached 404 with a 404 status. The footer shows the offline cache state.

Test it: load the page once, switch DevTools → Network → Offline, then open any missing path.

## Performance notes

- The hero uses a 17 KB static WebP instead of the 137 KB animated idle loop. The cat’s animated states load only when the story needs them.
- The paper engine (≈340 KB) and scratch canvas load after `load`/idle or on first intent, not on the critical path.
- Background WebP: 150 KB → 45 KB per breakpoint.
- Decorative CatTools PNGs converted to WebP and right-sized (eraser 236 KB → 4 KB, icon row 49 KB → 6 KB, favicon 29 KB → 9 KB).
- One font ships (Lovely Jackie, subset). Arrows and stars use the system fallback.
- `prefers-reduced-motion` is respected; the instructions do not depend on sound or animation.
- A visible **Reveal it for me** button means the notes can be solved without dragging, on a keyboard or with reduced motion.

Measured on a throttled Slow 3G profile with 4× CPU slowdown against the live site: ~156 KB transfer, ~3.2 s largest contentful paint, ~4.3 s load, no JavaScript errors, and the 404 status verified. Cloudflare's Brotli compression does a lot of the rest.

## Accessibility

- The 404 explanation is visible immediately and in plain language.
- Every note is a button; the scratch canvas has a keyboard “Reveal the ink” control and a live region.
- Home is a real `<a href="/">`; Back falls back to `/` when there is no history.
- Focus is trapped in the note reader and home dialog, and returned on close.
- 360 px layout is single-column with no horizontal scroll; touch targets are at least 44 px.
- `prefers-reduced-motion` swaps animation for static posters and instant transitions.

## Small extras

- Click the **404 · PAGE NOT FOUND** stamp five times for Miso's first draft.
- A home-like broken URL (for example `/home`) gets a “that looks like the way home” hint.
- The exit section offers home in English, Spanish, Hindi and Japanese.
- **The lost mailbox:** a shared guestbook on the cottage roof, backed by Cloudflare KV. Visitors can leave a short note for the next lost person. It is the one network request the page makes, only when the mailbox is opened.

## Credits

See [AI-DISCLOSURE.md](AI-DISCLOSURE.md) for the full tool and asset disclosure.

- Crumpled paper engine adapted from the free CrumpledPaper Reveal component by Matthias Ölschlegel (Mattoel).
- Eraser interaction inspired by *Overthinking* by Ann Nguyen. No assets or code copied.
- CatTools asset pack and cat GIFs supplied for this project.
- Lovely Jackie by UICreative / 1001fonts — free demo, personal non-commercial use; commercial use requires a license.
- “CRUMPING PAPER” by Liecio via Pixabay (Pixabay Content License), trimmed to 1.18 s.

No trackers. No third-party runtime requests. The optional lost mailbox talks only to our own Cloudflare Worker (KV-backed guestbook).
