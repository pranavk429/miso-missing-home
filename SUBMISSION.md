# Submission copy — Miso's Missing Home

Use this for the haX.baby workspace form. Keep it short; the page does the rest.

## Live site

- Home: https://miso-missing-home-pages.pages.dev/
- 404 demo: https://miso-missing-home-pages.pages.dev/lost
- Nested 404 demo: https://miso-missing-home-pages.pages.dev/deep/lost/page
- Repository: https://github.com/pranavk429/miso-missing-home

## Short project story

**World:** Cute — a paper-craft lost-and-found, not a haunted house or a terminal.

**The lost destination:** A missing URL is a missing address, so the page is a very small lost-and-found. Miso the cat is the one who is lost this time. The visitor is lost too. The page opens with “you're lost too. me too.” and asks for help finding her home.

**The interaction:** Three crumpled notes float on the page. Each one has a memory under the ink — a fish, a warm spot by the door, the key. Open a note, rub the ink away, and Miso remembers a fragment. Find all three and the two of you go home together. The notes are optional: a visible home/back escape sits on the first screen, and a larger “you don't have to play to leave” section waits below.

**How it was built:** Plain HTML/CSS/ES modules and a tiny Node preview server. The crumpled paper is a WebGL2 engine adapted from Mattoel's CrumpledPaper Reveal; the eraser is a Canvas 2D scratch-off with a keyboard reveal. The cat artwork is CatTools / supplied GIFs cleaned to animated WebP, with a static WebP hero for slow connections. A service worker precaches the shell, artwork, paper engine and audio so the 404 survives offline. Everything is self-hosted; there are no third-party runtime requests or trackers. The optional mailbox uses our own Cloudflare Worker + KV.

## The 404 verification

```bash
curl -sI https://miso-missing-home-pages.pages.dev/this-does-not-exist | head -1
# HTTP/2 404
curl -sI https://miso-missing-home-pages.pages.dev/a/b/c | head -1
# HTTP/2 404
curl -sI https://miso-missing-home-pages.pages.dev/ | head -1
# HTTP/2 200
```

The custom page is the response body, not a redirect. `wrangler.jsonc` uses `not_found_handling: "404-page"`.

## AI disclosure

- **The team:** the idea, creative direction, world, story, character, copy voice, interaction concept and final decisions.
- **Execution:** DeepSeek V4.1 Flash via OpenCode and Gemini Hydrogen — code, asset conversion, deployment, performance tuning and QA.

Every generated change was reviewed and tested by the team. No AI-generated images. Full asset credits are in `AI-DISCLOSURE.md` and in the in-page credits dialog.

## Optional side quests covered

- It knows the way back — a home-like broken URL gets a “that looks like the way home” hint.
- Sound, with a mute — paper foley only after a click; visible footer toggle.
- Works offline — service worker + cached 404; still returns 404 when offline.
- A secret for the curious — click the 404 stamp five times.
- Lost in three languages — Spanish, Hindi and Japanese “lost?” routes home in the exit section.
- Guestbook of the lost — the lost mailbox on the cottage roof, backed by Cloudflare KV. Short notes are shared with the next visitor.

## 60-second walkthrough script (optional)

1. Open `/lost`; read the H1 and the visible home/back links.
2. Open each of the three crumpled notes, rub one ink patch, press the keyboard reveal on another.
3. Show the “go home together” CTA and the home overlay.
4. Open DevTools → Network → Doc, reload a missing URL, show `404`.
5. Switch Network to Offline, open another missing path, show the page still appearing.
