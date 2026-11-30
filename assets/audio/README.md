# Paper crumble SFX

Source: **“CRUMPING PAPER” by Liecio** — Pixabay sound effect 109585.
<https://pixabay.com/sound-effects/crumping-paper-109585/>
Used under the **Pixabay Content License**. Original download:
`liecio-crumping-paper-109585.mp3` (6.97 s, supplied by the project owner).

## Files

| File | Length | Use |
|---|---|---|
| `paper-open.mp3` | 1.18 s | Plays when a crumpled note unfolds. Trimmed from 5.55 s into the source, with short fades. |
| `paper-close.mp3` | 1.18 s | Same 1.18 s cut reversed, so folding the note back feels like the sound contracting. |

The 1.18 s length matches the paper engine's 1180 ms open/close animation. The
engine passes its actual duration to `site/src/paper-sound.js`; if the paper
timing changes, the sound is clamped to the animation instead of running past it.
The footer `sound: on / off` button is the mute control.
