# Find on Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new category type `map` ("🗺️ Find on Map"): teams pin a country or event on a bare world outline, the host copies their pins onto the TV map, reveals the answer pin, and the closest pin wins. A phone page "Point on map" gives each team a 30-second pin.

**Architecture:**
- A one-off generator turns Natural Earth data into `map/world.js`, which holds paths already projected in Equal Earth plus a country table with label points.
- `index.html` gets one small map module that draws, zooms, pans and places pins, as SVG with pins in map coordinates. Three places use it: the editor's place window, the TV pins step and the phone pin pad.
- The server learns the type, its pin field and its helper note.

**Tech Stack:** Vanilla JS/CSS inline in `index.html`, Python 3 `quiz-server.py` with `unittest`, headless Chrome checks in tmp.

**Spec:** `docs/superpowers/specs/2026-12-30-find-on-map-design.md`

## Global Constraints

- Type id `map`, label `🗺️ Find on Map`, badge `🗺️ find on map`.
- Question data for a `map` question:
  - `a` = what the players get, shown on the question screen ("Mongolia", "The fall of the Berlin Wall").
  - `h` = optional details, shown at the reveal.
  - `q` = optional prompt, default `Where is it?`.
  - `pin = { lat, lon }` is required, with lat in −90…90 and lon in −180…180, rounded to 2 decimals.
- A country's centre is the Natural Earth label point (`LABEL_Y`, `LABEL_X`).
- Distance is the haversine great-circle distance with R = 6371 km, rounded to whole km.
- Scoring is closest-wins: `isClosest` is true for `map`. The closest placed team is pre-marked "right", and the host can change it. An unplaced team counts as blank.
- Team pins use `TEAM_COLORS`, for up to 5 teams.
- Players' map: the land outline only, with no borders and no names. Editor map: borders and country names, with no cities.
- Phone pad: Start, then a 30 s countdown, then the pin locks.
- Map files are vendored, with no network at run time. The Natural Earth public-domain note goes in the file header.
- Phone-only CSS goes under `html.phone`. No layout jumps on the TV. Say "AI helper". Short one-line comments.
- Tests use mocked sets only. They never run a real AI CLI and never write to `question-sets/`. Browser checks use the tmp site copy on port 8795 and Chrome on port 9335.

## Review Focus

- Answers with accents or in Greek ("Ελλάδα", "Côte d'Ivoire", "USA", "UK") must find the right country → covered by a Task 2 check.
- Shapes crossing ±180° (Russia, Fiji) must draw without horizontal streaks, and distances across the date line must be right → covered by Task 1 and Task 2 checks.
- A reload in the middle of the pins step restores the pins and the revealed state → covered by a Task 5 check.
- Resizing the TV window keeps the pins on their places, since pins are in SVG map coordinates and not px → covered by a Task 5 check.
- On the phone, pinch and drag on the pad never zoom the page or pull to refresh → covered by a Task 6 check.

---

### Task 1: World map data

**Files:**
- Create: `tools/make-world-map.py`
- Create: `map/world.js` (generated)

**Interfaces:**
- Produces `window.WORLD_MAP`:
  - `W = 1000`, `H = 487`: the viewBox of the Equal Earth projection, scaled so the map spans x 0…1000.
  - `land: string`: SVG path `d` of `ne_110m_land`, the outline only.
  - `countries: [{ n: string, al: string[], lat: number, lon: number, d: string|null }]`:
    - `n` is `NAME`.
    - `al` are aliases: `NAME_LONG`, `ADMIN`, `FORMAL_EN`, `NAME_EN`, `NAME_EL`, `ABBREV` and `ISO_A2`/`ISO_A3`, plus the manual extras `USA`, `America`, `UK`, `Britain`, `England`, `Holland`, `Czechia`, `Ivory Coast`.
    - `lat`/`lon` come from `LABEL_Y`/`LABEL_X`, rounded to 2 decimals.
    - `d` is the 110 m shape path, or `null` for countries that are only in the 50 m table (Malta, Singapore and others).
- Path coordinates use 1 decimal.

- [ ] **Step 1: Write `tools/make-world-map.py`.** It downloads from `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/` the files `ne_110m_land.geojson`, `ne_110m_admin_0_countries.geojson` and `ne_50m_admin_0_countries.geojson` into a temp dir.
  - It projects with Equal Earth (forward formulas, A1=1.340264, A2=−0.081106, A3=0.000893, A4=0.003796) and writes `map/world.js` with a header saying it is made from Natural Earth (public domain) by `tools/make-world-map.py`.
  - The country list is the 50 m table, joined with the 110 m shapes by `ADM0_A3`.
  - It splits any ring segment whose x jumps by more than W/2, so no streaks cross the map.
- [ ] **Step 2: Run** `python3 tools/make-world-map.py`. Expected: `map/world.js` is under 300 KB, has more than 230 countries, and at least 10 of them have `d: null`, including Malta and Singapore.
- [ ] **Step 3: Check in Node** (tmp script).
  - France's lat/lon lies within lat 42…51 and lon −5…8.
  - Every `d` parses with only finite numbers.
  - No path segment has |Δx| > 500.

### Task 2: Map module in the page

**Files:**
- Modify: `index.html` (new block after the `isClosest` helpers near line 1688 for the maths, and a new `// World map` section near the picture helpers for drawing and binding)

**Interfaces:**
- Consumes `window.WORLD_MAP` (Task 1).
- Produces:
  - `loadWorld(): Promise<void>`: calls `loadScript('map/world.js')` once.
  - `eeProject(lat, lon): [x, y]` and `eeInvert(x, y): {lat, lon}` (Newton inverse, 12 iterations), in `WORLD_MAP` units.
  - `kmBetween(a, b): number`: haversine with R 6371, rounded.
  - `normName(s): string`: lower case, accents removed with NFD, punctuation removed and `the` dropped.
  - `findCountry(name): country|null`: compares `normName` with `n` and `al`.
  - `validPin(p): boolean`.
  - `mapSvg({ key, borders, names, pins, answer, lines, winner }): string`:
    - `pins` is `[{ id, lat, lon, color, label }]` and `answer` is `{lat, lon}`.
    - It draws the land, the borders (country paths) and the names (country labels sized by area, hidden below a zoom threshold, and dots for `d: null` countries).
    - Each pin is a `<g class="map-pin" data-pin=id>` in map coordinates, scaled by `1/zoom` so it keeps its screen size.
    - The answer pin is a larger gold star-headed pin with `.map-answer`. The winner pin gets `.map-win`, which pulses and has an animated glow via a CSS keyframes filter.
  - `mapBind(root, key, { onPin(id, {lat, lon}), onTap({lat, lon}), locked() })`:
    - Wheel zooms and drag pans. Two pointers pinch-zoom.
    - Dragging a `[data-pin]` moves it and calls `onPin` on release.
    - A tap on empty map calls `onTap`.
    - The view is kept in `MAP_VIEWS[key] = {x, y, z}`, so a `render()` keeps the zoom. The zoom is clamped to 1…12 and the pan is clamped to the map.
    - Pin moves update the DOM directly and never call `render()` during a drag.

- [ ] **Step 1: Write the tmp browser check** `tmp/mapcheck.mjs`. It loads the page in WEB mode and evaluates:
  - `eeInvert(...eeProject(48.86, 2.35))` comes back within 0.01°.
  - `kmBetween({lat:51.5,lon:-0.13},{lat:48.86,lon:2.35})` is between 340 and 345.
  - `kmBetween({lat:-17.7,lon:178},{lat:-17.7,lon:-178})` is under 450.
  - `findCountry('ελλάδα').n === 'Greece'`, `findCountry("Côte d'Ivoire")` is found, `findCountry('USA').n === 'United States of America'`, `findCountry('the netherlands')` is found, and `findCountry('Berlin Wall') === null`.
- [ ] **Step 2: Run it.** Expected: it fails because `eeProject` is not defined.
- [ ] **Step 3: Implement** the functions above, plus the `.map-*` CSS. Pin and label sizes go in px, which `scalePx` scales.
- [ ] **Step 4: Run it again.** Expected: all pass. Also screenshot a 1920×1080 test div with `mapSvg({borders:true,names:true})` and check that no streaks cross the map.

### Task 3: The type in the page lists, the server and the rules

**Files:**
- Modify: `index.html`:
  - `CAT_TYPES` (line ~2329): add `['map', '🗺️ Find on Map']` after `figure`.
  - `typeBadge` (~2258) and `isClosest` (~1688).
  - The rules PDF special lines (~7047–7104).
  - Every other list that enumerates `'figure'`. Find them with `grep -n "'figure'" index.html` and add `map` where the type is offered. It is not added to the picture lists.
- Modify: `quiz-server.py`:
  - `TYPES`, `IDEA_TYPES`, `SURPRISE_WEIGHTS` (`"map": 10`), `SURPRISE_LABELS` (`"find on map"`), the `set_types` order, `question_shape`, the type lists in the prompts (grep `"figure"`), `TYPE_NOTES["map"]`, `INSPIRE_WORDS["map"] = "geography map rounds"`.
  - New `clean_pin(p)`, plus `clean_question` and `validate_set`.
- Test: `tests/test_quiz_server.py`, new `class MapTests`.

**Interfaces:**
- Produces:
  - Server `clean_pin(p) -> dict|None`: returns `{"lat": round(lat,2), "lon": round(lon,2)}` when both are numbers in range (bool excluded), else `None`.
  - `clean_question(q, "map")` keeps `a`, `h`, `pin`, and `q` only when it is non-empty.
  - `validate_set` adds the error `"{name} question {i}: needs a pin on the map"` for a `map` question without a valid pin.
  - Page: `isMap(cat)`.
  - `TYPE_NOTES["map"]` says: the answer `a` is a well-known country or a historic event with one clear place, easy at 200 and harder at 1000. It gives `pin` as the coordinates of the country's centre or the event's place, with `h` as a short "where and when", and no question text.

- [ ] **Step 1: Write the failing tests** in `MapTests`:
  - `test_clean_pin`: `clean_pin({"lat": 47.123, "lon": 106.9})` returns `{"lat": 47.12, "lon": 106.9}`. It returns None for `{"lat": 91, "lon": 0}`, `{"lat": True, "lon": 0}`, `{"lat": "1", "lon": 2}` and `None`.
  - `test_clean_question_keeps_pin`: `clean_question({"a": "Mongolia", "q": "", "pin": {"lat": 46.8, "lon": 103.1}, "closest": True}, "map")` returns `{"a": "Mongolia", "pin": {"lat": 46.8, "lon": 103.1}}`.
  - `test_validate_needs_pin`: a mocked 3-category set with one `map` category, where question 2 has no pin, gives exactly one error containing `"question 2: needs a pin on the map"`.
  - `test_map_is_offered`: `"map" in IDEA_TYPES and "map" in SURPRISE_WEIGHTS and "pin" in question_shape(3)`.
- [ ] **Step 2: Run** `python3 -m unittest tests.test_quiz_server.MapTests -v`. Expected: FAIL.
- [ ] **Step 3: Implement the server changes.**
- [ ] **Step 4: Run** `python3 -m unittest discover tests`. Expected: all OK (286 + 4).
- [ ] **Step 5: Make the page changes.** The rules PDF line reads: **Find on Map:** point to the place on the map; the closest pin wins. Spot on earns +100 more. No points are lost.
  - The board and lists work through `isMap`.
  - The question-screen text for `map` is `🗺️ ${esc(q.a)}`, with the sub line `Where is it? Point to it on the map` (or `q.q` when it is set).

### Task 4: Editor: placing the answer pin

**Files:**
- Modify: `index.html`:
  - `panelHtml` and the `ed-q` open handler (~5876): for `map`, open `ED.panel = { kind: 'place', c, r, a, h, q, pin }`.
  - New `placePanelHtml(p, cat)`, a desktop-sized window like `picturePanelHtml`.
  - `PANEL_SAVE.place = 'place-apply'`, `panelDirty`, `cleanSet` (keep `pin` via `validPin`).
  - The readiness checks: a new `qDone(cat, q)` replaces `!q.a` at ~2687, 2695, 2700, 4289 and in the save guard.
  - Idea and question lists (~2964): show `🗺️` when a pin is set, and `needs a pin` in `.qa-empty` when it isn't.

**Interfaces:**
- Consumes `mapSvg`, `mapBind`, `findCountry`, `validPin`, `loadWorld` (Task 2) and `isMap` (Task 3).
- Produces:
  - `qDone(cat, q) => !!q.a && (!isMap(cat) || validPin(q.pin))`.
  - `autoPin(cat, q)`: for `map` without a valid pin, it sets `q.pin` to the `findCountry(q.a)` centre when found.
  - It runs wherever questions enter `ED.cats`: helper ideas, picked ideas, a written idea and set load. A helper idea's own valid `pin` is kept and wins over `autoPin`. Every place that copies an idea's fields into a question must also copy `pin`.

- [ ] **Step 1: Write the tmp browser check** `tmp/mapeditor.mjs`. It uses a fake draft in `site/question-sets/fake-draft` with one `map` category whose questions are "Mongolia" (no pin), "Fall of the Berlin Wall" (no pin) and three others with pins.
  - After the editor opens, Mongolia shows 🗺️ and the Berlin Wall shows "needs a pin". The save button is blocked, with the not-ready count at 1.
  - It opens the place window for the Berlin Wall, then clicks on the map at the projected point of 52.52, 13.40 and saves. That question now has a pin within 0.5° of the point, and the set can be saved.
  - Typing "Peru" in the answer field and pressing "🗺️ Country centre" moves the pin to Peru's label point.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement `placePanelHtml`.**
  - On the left are the fields: "Find this" (`a`), "Details shown with the answer" (`h`), "Question (optional)" with the placeholder `Where is it?`, and a button "🗺️ Country centre" that is enabled when `findCountry(a)` matches.
  - On the right is the map with borders and names, wheel zoom and drag. A click places or moves the answer pin, and dragging moves it.
  - The note under the map reads `Click the map to place the answer pin` until a pin exists.
  - Save is refused with `Place the answer pin on the map` while there is no pin.
- [ ] **Step 4: Run it.** Expected: PASS. Take a screenshot at 1920×1080 and at 1366×768 and check that nothing overflows.

### Task 5: TV: pins step, reveal and scoring

**Files:**
- Modify: `index.html`:
  - `showAnswer` (~1829): for `map`, set `step = 'pins'` and `S.current.pins = S.current.pins || {}`.
  - `renderOverlay` (~5239): a new `cur.step === 'pins'` branch.
  - Move the answer step's score-grid rows (~5297–5333) into `scoreRowsHtml(cur, c, r)`, used by both steps.
  - `finishQuestion` (~5395): the log entry gets `pins` and `km` for map questions.
  - Handlers: `pin-reveal`, `pin-unreveal` (the "← Move pins" button) and `cards-back`, which stays as it is.

**Interfaces:**
- Consumes `mapSvg`, `mapBind`, `kmBetween` (Task 2) and `isMap` (Task 3).
- Produces:
  - `S.current.pins: { [teamIndex]: {lat, lon} }` and `S.current.revealed: boolean`, both saved with `save()`.
  - `closestTeams(cur, q): number[]`: the placed teams with the smallest km. Ties give all of them.
  - Log entry fields: `pins: (pin|null)[]` and `km: (number|null)[]`.

- [ ] **Step 1: Write the tmp browser check** `tmp/mappins.mjs`. It sets up a fake 3-category set with a map question whose answer is Mongolia, pinned at 46.8, 103.1, and 3 teams. It opens the question and clicks Show answer.
  - The pins step shows the outline only, with no country paths in the SVG, and 3 tray pins.
  - Drag team 0 to Beijing (39.9, 116.4) and team 1 to Paris. Leave team 2 unplaced.
  - Reload the page. The pins are restored.
  - Click Reveal. `.map-answer` exists, with lines and km labels for 2 teams. Team 0's pin has `.map-win`, and team 0 is marked 🎯 Closest. Team 2 is blank.
  - Resize the window to 1280×720. Team 0's pin centre is still within 3 px of the projected Beijing point.
  - Click Done. `S.log.at(-1).km[0]` is between 1150 and 1300, and `km[2] === null`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Layout: the map fills the overlay body. Before the reveal, the team-pin tray (a coloured pin and the team name per team) sits in a fixed-width column on the right. After the reveal, the same column shows the answer text, the details and `scoreRowsHtml`, so the map never moves.
  - Actions: before the reveal, `← Back` (to the power-up check, or to the question when no cards are in play) and `Reveal answer ▶`. After the reveal, `← Move pins` and `Done ✓`.
  - On reveal: play `sound.reveal()` and mark `closestTeams` right using the same arrays as the `mark` handler. The answer pin drops in with a CSS animation.
  - Pin drags update `S.current.pins` and call `save()` without a full render.
- [ ] **Step 4: Run it.** Expected: PASS. Send the user screenshots of the pins step and the reveal.

### Task 6: Phone page "Point on map"

**Files:**
- Modify: `index.html`:
  - The settings menu (~2127): add `<button class="btn" data-act="pad-open">🗺️ Point on map</button>` after Player statistics.
  - New `PAD` state and `padHtml()`, a full-screen layer.
  - Handlers `pad-open`, `pad-close`, `pad-start`, `pad-again`.
  - The page start opens the pad when `location.hash === '#point'`.
  - `html.phone` CSS for the pad.

**Interfaces:**
- Consumes `mapSvg`, `mapBind` and `loadWorld` (Task 2).
- Produces `PAD = { step: 'ready'|'live'|'locked', pin: {lat, lon}|null, ends: number, menu: boolean }`, which is not saved. `PAD_SECS` defaults to 30, can be set from 5 to 300 in steps of 5, and is kept in localStorage `dinnerQuiz.padSecs`.
- The pad covers the whole screen, with no page header. It asks for the browser's full-screen mode on Start when the browser supports it, and closing leaves full screen.
- Ready stage: a big Start button with the time shown (`30 s`). A small burger in the corner opens a menu with `⏱ Answer time  − 30 s +` (±5 s), styled like the main menu's Answer time control.
- Locked stage: `Show your phone to the host` and two buttons, `↺ Start again` and `☰ Main menu`, which closes the pad.

- [ ] **Step 1: Write the tmp phone check** `tmp/mappad.mjs` with `libphone.mjs` (touch at 390×844, then 844×390).
  - Open the menu, then Point on map. A Start button shows.
  - Tap Start. The outline-only map shows with the 30 s countdown.
  - A tap places a pin, and a drag moves it. A two-finger pinch zooms the map, while `visualViewport.scale` stays 1 and `scrollY` stays 0.
  - Fake the clock past 30 s. The pin no longer moves on drag, and the `Locked 🔒` banner shows.
  - On the ready stage, the burger opens the Answer time stepper. Pressing + makes it 35 s, and the countdown starts from 35 after Start. A reload keeps 35.
  - After the lock, `☰ Main menu` returns to the setup screen.
  - Start again resets the pad. In portrait, a hint `Turn your phone sideways for a bigger map` shows. In landscape it is hidden.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The pad layer uses `touch-action: none`, and the countdown ticks with `setInterval` (1 s).
  - After the lock, the pad shows `Show your phone to the host`.
  - `✕` closes the pad. The pad also works on PCs, where the mouse can drag.
- [ ] **Step 4: Run it.** Expected: PASS. Also run a desktop check that the menu item opens the pad at 1920×1080 with no scrollbars.

### Task 7: Wrap-up

- [ ] **Step 1:** Run `python3 -m unittest discover tests`. Expected: OK.
- [ ] **Step 2:** Rerun every tmp check from Tasks 2–6, then kill the web server and Chrome. Remove `site/question-sets/fake-draft`.
- [ ] **Step 3:** Report to the user and ask before committing. If they agree, the commit includes `index.html`, `quiz-server.py`, `tests/test_quiz_server.py`, `map/world.js`, `tools/make-world-map.py`, the spec and the plan, and never the host's question-set files.
