---
name: change-theme
description: Make a new visual theme for the quiz (birthday, Halloween, New Year, summer party and so on), or a clean modern look, as its own file in themes/. Covers colours, decorations, icons and sounds, and keeps the game readable on a big TV. Use when the user wants the quiz restyled or a new theme.
---

# Make a quiz theme

The game is `index.html`. It is shown on a 65" TV and read from about 2.5 m away, and the host controls it with a mouse.

Each theme is its own file, `themes/<id>.js`, listed in `themes/index.js`. The page loads the theme the current user chose, else the one named in `my-data/sets/settings.js` (`"theme": "<id>"`), or `cozy-green` (Flags) when none is set, and falls back to its own plain look if the file can't be loaded. **Don't edit `index.html` to make a theme.** Write a new theme file instead.

## 1. Agree on the theme

Ask one question at a time:

1. Which theme they want: an occasion (birthday, Halloween, New Year's Eve, summer, a sports night…) or a clean, modern look.
2. Whether the quiz name should change too. Its default is `"name"` in `my-data/sets/settings.js`; a name the host gives it on the setup screen is kept for that user. The host changes it by double-clicking the name on the setup screen, and the rules PDF uses it. Don't put the name in the theme file.

Then propose the look in a few lines: the palette with its background, squares, accent and power-up colours, the decorations, and the icons. Wait for a yes before writing. If the user leaves it to you, say what you picked.

A **clean, modern look** means:

- A calm palette: a deep slate or ink background with one strong accent, or a light version if the user prefers.
- Flat or very subtle gradient squares with soft shadows.
- No falling particles and no light string.
- Neutral icons: 🏆 for the winner.
- Nothing decorative that loops in the background.

There is no clean, modern theme in the repo to copy, so build that look from the list above.

## 2. The theme file

Read `themes/christmas.js` first: it is the reference for every part below. A theme file looks like this:

```js
(window.QUIZ_THEMES = window.QUIZ_THEMES || {})["<id>"] = {
  name: "Short name shown in the theme list",
  css: `/* CSS added after the page's own styles */`,
  icons: { title: "🎄", winner: "🎅", tie: "🎄" },
  confetti: ["#c8323a", "#ffd166", "#ffffff"],
  sounds: {
    powerup({ tone, bell }) { /* plays when a power-up is found */ },
    fanfare({ tone, bell }) { /* plays on the winner screen */ },
  },
  egg: {
    hint: "Exactly how to open the secret page, shown only to the Just_Jim user",
    riddle: "A short riddle that points at the trick without spelling it out, shown in ☰ → Easter eggs",
    art: "<svg …>…</svg>",           // the big main element in the middle of the secret page: SVG or CSS, never a big emoji
    colors: ["#ff4d4d", "#ffd166"], // --c of the items on its hanging strings, in turn
    item: (i, string) => "",        // optional: what each item holds
    symbols: ["🎄", "🎅", "⛄", "🎁", "🔔", "⭐"], // six small emoji for the page's games and toys
    drop: "🎁",                     // what falls or gets collected in the games
    artifact: { icon: "🔔", name: "The golden bell" }, // the treasure won by solving the page's five hidden games
    actions: [                      // exactly five tricks; clicking art plays one of them at random
      { fx: "rain", items: ["❄️", "🎁", "⭐"] },
      { fx: "tune", sound: "bell", notes: [[659, 0], [659, 0.22], [784, 0.44]] }, // [frequency, start in seconds], at most 3 s
      { fx: "supernova" }, { fx: "orbit", items: ["🔔", "⭐"] }, { fx: "confetti" },
    ],
    lures: ["🦌", "🐧", "⛄", "🧝", "🐿️", "🦉"], // six creatures or objects that live in the scene and hide the games
    words: ["snow", "gift", "tree", "star", "bell", "elf", "candy", "reindeer", "sleigh", "holly"], // ten themed words for the word games
    ground: ["#a9bfd4", "#eef5fb"], // the back and front hills of the landscape; the front one is usually the darker
    scene: { kind: "pines", orb: "moon", glow: "#9cc8ff" }, // the landscape: kind is pines, woods, meadow, palms, city or hills; orb is moon, sun or retro; glow lights the sky
  },
  decorate({ back, top, egg }) { /* draws decorations and sets up the egg's trick; return { resize } to redraw on window resize */ },
};
```

Every field except `name` and `css` is optional; a missing one keeps the page's plain version.

| Field | What it changes |
|---|---|
| `css` → `:root` | `--bg1`/`--bg2` page background, `--cell1`/`--cell2` setup grid squares, `--gold` numbers and accents, `--ink` text, `--muted`, `--ok`, `--bad`, `--pu` power-up colour, `--panel` popups and the settings menu, `--panel-2` the editor side panel, `--veil` busy cover, `--veil-strong` power-up banner |
| `css` → selectors | `.cell` board squares (a game usually has 1 to 8 columns, so style a column with `[data-col="0"]` to `[data-col="5"]`, which repeat after 6, never with `nth-child`), `.cat` category headers (keep the 5px `border-top`, change only its colour, and set `--cat-edge` to the same colour for the round type badge on it), `#overlay` question screen background, `@keyframes flash` time-up flash, `.top-space` gap above the board, `.setup { padding-top }` and `.settings { top }` to make room for a top decoration, and `html[data-phase="setup"]` for decorations shown on the main menu only (`themes/christmas.js` hangs its side light strings this way) |
| `icons` | `title` before the quiz name (empty for none), `winner` and `tie` on the winner screen. Power-up icons are the same in every theme (gold coins with two cards for Second guess, 🐷 for Piggy-back and ×2 for Double points; 🎁 for power-ups in general), so a theme doesn't set them |
| `confetti` | colours of the winner-screen confetti |
| `sounds` | `tone(freq, start, dur, type, vol)` and `bell(freq, start, dur)` are the page's synth helpers |
| `decorate` | `back` is a fixed layer behind the game (falling snow), `top` a fixed layer above it (the light string). Both sit outside `#app`, so clicks don't restart their animations. Style their children in `css` (`#decor-back i`, `#decor-top …`). `egg` is the easter egg kit, below. |
| `egg` | The theme's easter egg: a secret page with `art` big in the middle and four strings of items hanging around it, which swing with gravity and a phone's tilt. Tapping `art` plays one of its five `actions` at random, never the same one twice in a row, and the Exit door in the top right corner asks to go back. Style the page in `css`: `#egg` (background, `--egg-cord` for the strings' colour), `.egg-art`, and `#egg .egg-side i` for the items (each has `--c`, `--d` for a staggered animation, `--a` its angle along the string, and the class `even` or `odd`). |

## 3. Rules for the new theme

- **Keep everything inside the theme object.** The page loads a theme file again after it changes, so a top-level `const` or `let` would fail the second time.
- **Only write `themes/<id>.js`.** Don't change `index.html`, the questions, scoring, power-up rules, the timer or the quiz name.
- **Draw decorations once in `decorate`** and redraw only from `resize`.
- **Cozy only when the occasion is.** Warm, gathering occasions (Christmas, New Year's Eve, a garden party, a birthday dinner) get a cozy look: warm palettes, soft glows low in the sky, candle-lit windows, gentle slow movement. Energetic or stylised themes (an arcade night, neon, sports, sci-fi) stay bold and lively instead: sharp neon, contrast and snappy effects, never soft and warm. A clean, modern look stays calm and plain.
- **A landscape only when the theme has a place.** Themes set outdoors or in a season (snowy pines, a garden at dusk, a city skyline at midnight, a grassy route) can draw one along the bottom with `window.QUIZ_LANDSCAPE(back, { kind, sky, ground: [back, front], glow, height, seed, snow, houseX })` from `themes/lib/landscape.js`: `kind` is `'pines'`, `'meadow'`, `'route'`, `'ridges'` or `'synth'`. Load the file the way `themes/christmas.js` does and call its `redraw()` from `resize`. Abstract, neon, arcade and clean modern themes get no landscape. The landscape hides itself during the game on phones. With a landscape, give `.team` a solid background so the scenery doesn't show through the team cards.
- **The secret room matches the theme**: set `egg.scene`, `egg.ground` and `egg.colors` to the theme's own scenery and palette, and style `#egg` (its background, `.egg-cloud b`, `.eg-glowwin`) in the theme's `css` so the room looks like the rest of the theme.
- **A string with things hanging from it** (lights, flags) across the top can be grabbed and stretched with `window.QUIZ_ROPE` (`themes/lib/rope.js`). On the main menu, also hang two strings of the same items down the left and right edges with `window.QUIZ_ROPE_HANG`. Each one starts exactly where the top string crosses the screen's edge, so the three look like one string, and is shown only under `html[data-phase="setup"]`. `themes/christmas.js` (lights) and `themes/cozy-green.js` (flags) do this.
- **Give the theme an easter egg** with its own clever trick to open it, set up in `decorate` with the `egg` kit: `egg.open()` opens the page, `egg.on(type, fn, options)` listens on the document until the theme changes, and `egg.free(event)` tells whether a press landed on the page's background rather than on a button, field, window or map. Tie the trick to the theme's own decoration: Christmas and Cozy Green open it when the top string is pulled to the bottom 5% of the screen (`onPull: egg.open` in the `QUIZ_ROPE` options), Pokémon when a floating ball is grabbed and swirled twice, 90s Arcade when its three space invaders are clicked within ten seconds, New Year's Eve when an empty spot is held through a ten-second countdown, and Generic when the four corners are clicked clockwise. Write the trick in `egg.hint` in one or two plain sentences, and a riddle about it in `egg.riddle`: a little cryptic, so it hints at the trick without describing it, but not too hard. Draw `egg.art` as SVG or CSS so it stays sharp on a big TV. The page itself comes from `themes/lib/egg-toys.js`: strings all across it, 10 toys and 5 hidden games picked for the theme by its id, each game behind one of the `lures` living in the scene, and the `artifact` for solving all five. Pick the five `actions` to suit the theme, each with the theme's own `items` (emoji) where it takes them. The tricks are `spin`, `supernova`, `rain` (items), `fireworks`, `orbit` (items), `quake`, `tune` (notes, and `sound`: `bell`, `glass`, `piano` or `chip`), `confetti`, `vortex` (items) and `disco`; items default to `symbols`. Use a public-domain melody or an original motif for a tune. A trick can also be the theme's own function, `(f) => ms`, given `f.art`, `f.fx` (a layer above the page to draw into), `f.cx`/`f.cy` (the art's centre), `f.colors`, `f.items`, `f.sound(name)`, `f.burst(n, big)`, `f.ring()`, `f.later(ms, fn)`, `f.rand`, `f.pick` and `f.el(tag, class, html)`; it returns how long it runs. A theme gives every `egg` field above, all of them filled in, so its page works fully; a theme without `actions` gets five tricks chosen for it. It must never get in the way of the game, and must work with a mouse and on a phone.
- **On phones** (`html.phone`) don't hang strings down the sides of the main menu: they cover the buttons.
- **If there is a top decoration**, give it room with `.top-space`, `.setup { padding-top }` and `.settings { top }` as `themes/christmas.js` does. Without one, leave them alone.
- **Keep the text sizes.** They are tuned for the TV with `clamp()`. Don't override `font-size`.
- **Write sizes in `px` in `css`.** The page multiplies every `px` value in the theme's `css` by `var(--k)`, which grows on screens larger than 1920 × 1080 (2 on a 4K screen). Pixel sizes that `decorate` writes into inline styles aren't rewritten, so write them as `calc(<n>px * var(--k))`, as `themes/christmas.js` does for its snowflakes and bulbs. That includes custom properties that hold a length, such as `--r:calc(120px * var(--k))`. Measured sizes like `clientWidth` already include the scale, so multiply a fixed pixel spacing by `--k` (read with `getComputedStyle`) before dividing by it, as `themes/christmas.js` does for the bulb spacing.
- **Keep the font**: Futura, with Avenir Next filling in the letters Futura lacks, such as Greek. Only change it if the user asks. Any other font must already be installed on the computer, and must still be followed by `"Avenir Next"` in the font list so Greek question sets keep working.
- **Never allow scrollbars.** Don't add `overflow: auto`, and don't add anything that makes the page taller or wider than the window.
- **Keep the contrast high.** Point values, scores and answers must stand out from their backgrounds.
- **Prefer a gradient background.** The host likes backgrounds with gradient colours. The page already fades from `--bg2` at the top to `--bg1` (a radial gradient), so pick two clearly different but related shades for them, or set your own `body { background: … fixed; }` with a richer gradient, such as two or three colours or a soft diagonal sweep. Do the same for `#overlay`, the question screen. Use a flat or near-flat background only when the theme calls for one, such as deep space, a retro arcade or a plain modern look. Keep the text contrast high across the whole gradient.
- **Sounds:** use only public-domain melodies or simple original motifs.
- **No network:** no web fonts, images or scripts from the internet. Use CSS, SVG and emoji.

Then add the theme to `themes/index.js` (`[{ "id": "<id>", "name": "…" }]`, sorted by name). To make it the default for new users, set `"theme": "<id>"` in `my-data/sets/settings.js`, keeping the other keys. The host can also switch from ☰ → 🎨 Themes….

## 4. Verify

The browser preview can't load the theme file by itself. Read the file's text, run it in the page, then call `applyTheme('<id>', window.QUIZ_THEMES['<id>'])` and `render()`. Check each screen at 1920×1080:

- **Setup:** the ☰ menu and the power-up popup, and that Start game is visible.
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

## From the page

The host can also make a theme without Claude Code: ☰ → 🎨 Themes… → + New theme, with the helper (`start-quiz.command`) running. The helper runs this skill through the AI helper, whichever of Claude, ChatGPT (Codex), Copilot or Gemini is installed, and tells it to write only the new theme file. Only Claude is held to that file; the others are allowed to write anywhere in the project, so still write nothing else. The helper then adds the theme to `themes/index.js` and switches to it. A theme file that comes back incomplete is removed. **✎ Modify** on a theme's row works the same way on an existing theme: the host says what to change, the AI helper rewrites only that theme's file, and the old file comes back if the new one is incomplete. When run that way there is no back-and-forth, so pick the palette, decorations, icons and sounds yourself from the theme description.

## Don't

- Don't commit or push unless the user asks.
