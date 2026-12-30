# Find on Map: a new category type

## Intent

A party-quiz category where teams point at the world instead of writing an answer. Each question names a country or a historic event ("Mongolia", "The fall of the Berlin Wall"), each team places a pin on a bare world map on one of their phones, and the closest pin wins. It should be fun to watch on the TV: the teams' pins are placed first, then the answer pin is revealed with a flourish and the winner's pin glows.

## Goals

- A new category type `map` labelled "🗺️ Find on Map" alongside the existing types (`CAT_TYPES`, badges, type icons, Surprise me, helper idea types, rules PDF).
- Editor: for each question the host places the answer pin on a world map that shows country borders and country names (no cities). The pin is required: a question without a pin is not ready and the set can't be saved, the same way a missing answer blocks saving today.
- Pin pre-placement:
  - With the helper: the helper returns coordinates for every question (country or event) and the editor pre-places the pin there.
  - Without the helper: if the answer text matches a country name, the pin goes to that country's centre automatically. Otherwise no pin, and the host must place it.
- Game on the TV:
  1. Question screen: the prompt and the timer, as today. The map is not needed yet (the teams use their phones).
  2. When the host moves on (timer done or "Show answer"), a **pin step**: the bare world outline (no borders) fills the screen, with one coloured pin per team waiting outside the map (a tray beside or below it). The host drags each team's pin to where that team pointed. Pins can be moved again freely.
  3. A **"Reveal answer"** button drops the answer pin. It is bigger and more prominent than the team pins (a different shape, for example a large gold star-headed pin). Lines and km labels from each team pin to the answer appear.
  4. The closest team's pin pulses and has an animated glow. The answer text shows, and the usual scoring rows follow, with the closest team pre-marked "🎯 Closest" (the host can change the marks as on any closest-wins question).
- Scoring: exactly as closest-wins (`isClosest`): the closest team gets the question's value, nobody loses points, power-ups work as usual. "⭐ Exact" stays a manual host mark. Distance is the great-circle (haversine) distance in km from the team pin to the answer pin. For a country, the answer pin sits at the country's centre.
- Phone tool "Point on map": a new item in the main-scene ☰ menu, available in WEB mode (GitHub Pages) and locally. It shows a "Start" button. Pressing it shows the bare world outline. The player taps to place a pin, drags it, and can pinch-zoom and pan the map. A 30-second countdown is visible. At 0 the pin locks (no more moving) and a "locked" state shows, so the team holds the phone up to the host. A "Start again" button resets for the next question. It needs no question set, no helper and no network.
- Phones: the map page works in portrait but suggests turning the phone sideways, and supports pinch-zoom and drag everywhere the map shows on a phone.

## Non-goals

- No connection between the phones and the TV. The host copies the pins by eye.
- No cities, no labels, no borders on the players' map.
- No map tiles or online map service.
- No change to how other category types play or score.

## Anti-goals

- The players' map must never reveal borders or names, because some answers are countries.
- No layout jumps on the TV between the pin step, the reveal and the scoring.
- No host instructions on the TV beyond the controls the host needs.
- The PC/TV look of existing screens stays unchanged. Phone-only rules go under `html.phone`.

## Constraints

- Single page `index.html` with inline JS and CSS, served from GitHub Pages and by `quiz-server.py` locally. No build step.
- Map data is vendored into the repo with its licence header. Natural Earth is public domain.
- TV-sized UI. Sizes in px are scaled by `scalePx`.
- Tests use mocked sets only. They never call a real AI CLI and never write into `question-sets/`.
- Say "AI helper", never "Claude".

## Approaches considered

- **A. Bundled Natural Earth data, drawn by the page as SVG (chosen; first Equal Earth, then switched to the classic Mercator projection from 84° N to 58° S without Antarctica at the host's request).** About 100 KB of data, plus a few lines of projection and inverse maths. Works offline, on GitHub Pages and on phones. The look is the nicest of the three.
- B. The same data drawn with d3-geo. The result is identical, with about 50 KB more vendored code for maths we can write in a few lines.
- C. Leaflet with OpenStreetMap tiles. It needs the network and shows cities and borders, which breaks the outline-only rule. Ruled out.

The host picked "the one that looks nicer", which is A. After seeing Equal Earth the host asked for the classic Mercator look and no Antarctica.

## Decided

- Type id `map`, label "🗺️ Find on Map".
- Distance to the country's centre. Centre = the area-weighted middle of the country's main land masses (pieces at least 25% of the largest, measured on an equal-area projection), falling back to the Natural Earth label point when a one-piece country's middle lies outside it. France's centre lies in France, not near French Guiana, and Russia's lies in Siberia.
- Scoring = closest-wins. The closest team is pre-marked automatically, and the host can override.
- The game flow on the TV: question with the timer → pin step (host places team pins) → Reveal answer button → answer pin, distances, glowing winner → scoring rows → finish.
- Answer pin bigger and more prominent than the team pins. The winner's pin pulses with an animated glow.
- Phone tool: ☰ → "Point on map", Start, 30 s then locked, pinch-zoom and pan, turn sideways suggested.

## Data

- `themes/lib/world-110m.js` (or a `map/` folder) sets a global with:
  - the country polygons for the editor (with names) and a merged land outline for the players,
  - a table of every country, including microstates missing from the 110 m shapes, with `{ name, aliases, lat, lon }` taken from Natural Earth label points.
- Question data: the answer stays in `q.a` (the place name shown on reveal). The new field `q.pin = { lat, lon }` is required for `map` categories. `q.h` (details) is optional, as for other types.
- The game log records each team's pin and distance for the history and the statistics.

## Builder's calls (from the review)

- **Flow.** Today's flow is question → power-up check (`cards`) → answer. For `map` questions, "Show answer ▶" on the power-up check opens a new step, `pins`, instead of `answer`.
  - The pins step, the reveal and the scoring are one screen. The map stays in place, and the Reveal button and then the scoring rows appear beside it, so nothing jumps.
  - "← Back" returns to the power-up check, as today.
- **State.** Team pins and the revealed flag live in `S.current` (`pins: { [teamIndex]: {lat, lon} }`, `revealed: true`) and are saved like the rest of the game. A reload restores them.
  - The game log records `pins` and `km` per team.
- **Unplaced team at Reveal.** It gave no answer: no distance, marked blank, and it can't win. Reveal is never blocked.
- **Teams.** The game has up to 5 teams (`TEAM_COLORS` has 5 colours). Team pins use `TEAM_COLORS`, and the tray holds up to 5 pins.
- **Small countries.** The shapes are Natural Earth 110 m. Countries missing from them (Malta, Singapore and others) are drawn as small dots at their centres in the editor, with names, and can be picked by name. The players' outline doesn't need them.
- **Helper pins** are trusted, then shown pre-placed for the host to check. The server drops pins outside lat −90…90 or lon −180…180.
- **Surprise me and ideas** must return a pin for every `map` question. A missing pin falls back to the country centre when the answer is a country. Otherwise the question stays not ready, the same as any other unfinished question.

## Left to the builder

- The exact pin shapes and colours. Team pins use the team colours already used elsewhere, if any, otherwise a fixed palette.
- Where the tray of unplaced team pins sits.
- How the editor map zooms (wheel and drag) and how country names are shown so they stay readable: labels sized by country area, small ones hidden until zoomed.
- The helper prompt wording for coordinates, the server-side validation (lat −90…90, lon −180…180), and the type note for ideas (well-known countries and events with a clear location).
- Country-name matching without the helper: case- and accent-insensitive, plus common aliases ("USA", "UK", "Holland").
- How a `map` question shows in the sets list and the question list (badge, a small map thumbnail or 🗺️).
- A rules PDF line for the type.
