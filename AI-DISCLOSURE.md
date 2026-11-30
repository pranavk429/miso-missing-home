# AI & asset disclosure

## AI tools

| Who | What they did |
|---|---|
| The team | The idea, creative direction, world, story, character, copy voice, interaction concept, final decisions and testing |
| DeepSeek V4.1 Flash via OpenCode | Execution: code, asset conversion, deployment, performance tuning and QA |
| Gemini Hydrogen | Execution support: code, QA and copy checks |

The creative direction and final decisions were not delegated to a model. Every generated change was reviewed and tested before it shipped.

No AI-generated images are used. The cat artwork and CatTools assets were supplied for the project. The paper engine is adapted from an existing open-source component (credited below); the letter art, story, copy, page layout and interactions are original.

## Assets and licences

- **Crumpled paper engine:** adapted from the free [CrumpledPaper Reveal](https://mattoel.com/components/crumpledpaper-reveal) component by Matthias Ölschlegel (Mattoel). The wrapper, letter art, scratch interaction and page are original.
- **Eraser interaction:** studied from [Overthinking](https://www.bubbbly.com/overthinking) by Ann Nguyen. No assets or code were copied.
- **Cat & palette:** CatTools asset pack. Cat GIFs supplied for this project.
- **Font:** Lovely Jackie by UICreative / 1001fonts. The free demo is for personal, non-commercial use; commercial use requires a licence from uicreative.net. Only this font ships; other glyphs use the system fallback.
- **Paper sound:** “CRUMPING PAPER” by Liecio via Pixabay (Pixabay Content License). Trimmed to 1.18 s to match the paper unfold; a reversed cut plays when a note folds back.
- **Icons and decoration:** CatTools asset pack, resized and converted to WebP for performance.

## Content and safety

- No trackers, crypto miners, pop-ups, malware or third-party runtime requests. The optional lost mailbox uses our own Cloudflare Worker + KV.
- Audio never autoplays. Paper sound plays only after a click, and the footer toggle mutes it.
- The page is kind to the visitor: it explains the miss and always offers a visible way home.
- No gory, hateful or explicit content.
