---
name: change-theme
description: Change the visual theme of the quiz web page from Christmas to another occasion (birthday, Halloween, New Year, summer party and so on), or to no theme with a clean, modern and beautiful look. Covers the title, colours, decorations, icons and sounds, and keeps the game readable on a big TV. Use when the user wants the quiz restyled.
---

# Change the quiz theme

The game is a single file, `quiz-game.html`. It is shown on a 65" TV and read from about 2.5 m away, and the host controls it with a mouse.

## 1. Agree on the theme

Ask one question at a time:

1. Which theme they want: an occasion (birthday, Halloween, New Year's Eve, summer, a sports night…) or **no theme**.
2. The quiz title. The current one is "The Christmas Dinner Quiz". Suggest one that fits the theme.

Then propose the look in a few lines: the palette with its background, squares, accent and power-up colours, the decorations, and the icons. Wait for a yes before editing. If the user leaves it to you, say what you picked.

**No theme** means a modern, visually clean and beautiful page:

- A calm palette: a deep slate or ink background with one strong accent, or a light version if the user prefers.
- Flat or very subtle gradient squares with soft shadows and generous spacing.
- No falling particles and no light string.
- Neutral icons: ⭐ or ⚡ for power-ups and 🏆 for the winner.
- Restrained motion: keep the existing reveal animations, but nothing decorative that loops in the background.

## 2. Where the theme lives in `quiz-game.html`

| Part | Where |
|---|---|
| Title text | `<title>`, the setup `<h1>`, the board `.topbar .title` |
| Base colours | `:root` variables: `--bg1`/`--bg2` background, `--cell1`/`--cell2` setup grid squares, `--pine1`/`--pine2`, `--gold` numbers and accents, `--ink` text, `--muted`, `--ok`, `--bad`, `--pu` power-up |
| Board squares | `.cell` (red velvet radial gradients with a vignette), `.cell.done`, `.cell:hover` |
| Category headers | `.cat` background and its white `border-top` (the snow cap) |
| Question screen | `#overlay` background and the `@keyframes flash` time-up colours |
| Power-up found | `.cell.pu-found`, `.sparkle`, `.pu-banner`, `.team.got-card`, `.mini button.pu` |
| Winner screen | `renderEnd()` confetti colours and the 🎅 / 🎄 lead text |
| Falling snow | `#snow` layer and `startSnow()` |
| Christmas lights | `#lights` layer, `lights()` and `drawLights()` (bulbs on one arched cable at fixed spacing), `.lights-space` spacer on the board, `padding-top` on `.setup` |
| Icons | 🎄 in the titles; 🎁 for power-ups on squares, team cards, the banner, the setup popup and "Used a card?"; ❄️ / ✦ |
| Sounds | `sound.fanfare` plays *We Wish You a Merry Christmas* on start and on the winner screen; `sound.powerup` is sleigh bells |

## 3. Rules for the new theme

- **Decorations go in fixed layers outside `#app`**, like `#snow` and `#lights`. Draw them once and redraw only on window resize. The game re-renders `#app` on every click, so anything inside it restarts its animation.
- **If you remove the light string**, also remove the `.lights-space` row on the board and reduce the setup `padding-top`, so no empty band is left.
- **Keep the text sizes.** They are tuned for the TV with `clamp()`. Don't make anything smaller.
- **Never allow scrollbars.** Don't add `overflow: auto`. The setup screen shrinks to fit with `fitSetup()`.
- **Keep the contrast high.** Point values, scores and answers must stand out from their backgrounds.
- **Sounds:** use only public-domain melodies or simple original motifs built with the existing `tone()` and `bell()` helpers.
- **Leave the rules alone:** don't change questions, scoring, power-up rules or the timer.

## 4. Players' rules PDF

The PDF keeps its own navy and purple colours, because the user prefers them there. Only change it if the user asks. If the title changed, update it in `tools/rules-pdf.swift` and rebuild:

```bash
mkdir -p "$TMPDIR/mc"
swiftc -module-cache-path "$TMPDIR/mc" tools/rules-pdf.swift -o "$TMPDIR/rules-pdf"
"$TMPDIR/rules-pdf" "Dinner Quiz - Rules for Players.pdf"
```

The build prints `content ends at y=…`, which must stay below `801.89` to fit on one page.

## 5. Verify

Open `quiz-game.html` in the browser preview at 1920×1080 and check each screen:

- **Setup:** the power-up popup, and that Start game is visible.
- **Board:** the decorations, and the team cards.
- **A question with a power-up:** the celebration on the board.
- **A question:** the timer, and the time-up flash.
- **An answer:** the scoring panel.
- **Winner screen.**

On every screen confirm:

- there are no console errors
- nothing scrolls (`scrollWidth`/`scrollHeight` of `html`, `body` and `.setup` are no bigger than the window)
- clicking buttons doesn't restart the decorations

Send the user screenshots of the board and a question. Clear the test game afterwards; it's saved in `localStorage` under `dinnerQuiz.v1`.

## Don't

- Don't commit or push unless the user asks.
