# Still sources, loading signs, Build from scratch and the type pill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Movie-still pictures come from source tabs (MovieStillsDB default, TMDB, Web) loaded on demand; suggestion loading is visible on category and difficulty tabs; "Build it together" and "Write it yourself" become one "Build from scratch" flow that works without Claude, with a ? help popup; every category shows its type as a pill with a floating menu.

**Architecture:** The helper's picture search gains a `source` for stills, with a new MovieStillsDB reader (search API + the JSON embedded in the film page). The page keeps still candidates per source and shows tabs in the picture panel. The rest is page-only: loading marks driven by the existing per-category suggestion state, a shared type pill and floating menu replacing the type dropdowns, and the mode/categories/draft steps given a no-Claude path.

**Tech Stack:** `index.html` (single page, inline JS/CSS), `quiz-server.py` (Python 3 standard library), `unittest` tests in `tests/`, browser preview for page checks.

**Spec:** `docs/superpowers/specs/2026-12-28-still-sources-scratch-flow-design.md`

## Global Constraints

- Sources: `msdb` (tab label `MovieStillsDB`, default and first), `tmdb` (`TMDB`), `web` (`Web`). Only Movie still (`still`) questions get tabs; other picture types keep today's search and ignore `source`.
- A tab searches only the first time it is opened for a question; nothing is searched for tabs the host never opened. Automatic picks (`fillPictures`) and suggestion thumbnails (`fillSuggestionPictures`) use `msdb` only.
- MovieStillsDB: search `GET https://www.moviestillsdb.com/api/search?query=<title>` (JSON list of `{url, name, image, meta}`, `meta` like `"1975 - 274 pictures"`); film page `https://www.moviestillsdb.com<url>?page=<n>` carries the attribute `:initial-items="<HTML-escaped JSON list>"` with 25 items per page; each item has `preview.path` (`https://www.moviestillsdb.com/i/500x/<file>/<slug>-lg.jpg`, 600 px wide), `category.name`, `has_nudity`. Use `preview.path`; skip items with `has_nudity` true and items whose category name contains `lobby`, `poster` or `wallpaper` (case-insensitive; those carry the title). Send a browser-like `User-Agent`.
- MovieStillsDB errors: unreachable/refused → `ApiError(502, "MovieStillsDB didn't answer. Try the TMDB or Web tab.")`; no matching film or no usable stills → `ApiError(502, "MovieStillsDB has no stills for this film. Try the TMDB or Web tab.")`.
- Mode screen labels: `🛠️ Build from scratch` (hint under it: `With Claude available, it suggests categories and questions for you.`) and `🎁 Surprise me`; the help button is a round `?`.
- Type pill text: the type's `CAT_TYPES` label followed by ` ▾`; the normal type's label becomes `📝 Questions`.
- No layout jumps: idea cards, category tabs and difficulty sub-tabs never change size when a type is picked or a loading mark appears or goes.
- Existing rules keep working: picture download checks (`cached_image`), the TMDB key never leaves the helper, autosave, reload restore of the editor state (open menus/popups included), ✕ back navigation, one closest-wins category per set, `SET_CAT_MIN`/`SET_CAT_MAX`.
- Mouse-only host. Code comments: short one-line descriptions only. Python standard library only.
- Tests: `python3 -m unittest discover -s tests`; page parse check `node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const js=h.slice(h.lastIndexOf('<script>')+8,h.lastIndexOf('</script>'));new Function(js);console.log('ok')"`; page checks in the `static` preview (port 8777) with `/api/` stubbed in the page. Never leave test files in `question-sets/`.

## Review Focus

1. MovieStillsDB refuses the helper (HTTP 403) or is offline: the MovieStillsDB tab shows its error and the TMDB/Web tabs still work; automatic picks show "No picture" instead of hanging. Test in Task 1; check in Task 2.
2. A film title that matches several films (Jaws, Jaws 2, …) or a remake: the year in the hint picks the right one; without a year the exact name wins over a longer one. Test in Task 1.
3. Reload with the picture panel open on the TMDB tab while it searches: the panel comes back on TMDB and the search runs again. Check in Task 2.
4. Build from scratch without Claude, with an old "Write it yourself" draft saved before the change: the draft still opens on the questions page; a new set can be made end to end without Claude. Check in Task 5.
5. The type menu near the right or bottom edge of the window, and a reload with the menu open: it stays inside the window and comes back open. Check in Task 4.

---

### Task 1: MovieStillsDB and per-source still search in the helper

**Files:**
- Modify: `quiz-server.py` (new `MSDB`, `msdb_items`, `msdb_stills`; `App.find_images`)
- Test: `tests/test_quiz_server.py` (`PictureTests`, `fake_fetch`)

**Interfaces:**
- Produces:
  - `MSDB = "https://www.moviestillsdb.com"`.
  - `msdb_items(page_html: str) -> list[dict]`: parses the `:initial-items="…"` attribute (`html.unescape` then `json.loads`); `[]` when missing or broken.
  - `msdb_stills(title: str, year: str | None = None, page: int = 1) -> list[str]`: searches, picks the film (year match first — the 4-digit number at the start of `meta`; then exact case-insensitive name; then the first result), reads that page of the film, filters as in Global Constraints, returns `preview.path` links. Raises the two `ApiError`s from Global Constraints.
  - `App.find_images(req)` accepts `source` for `still` (default `"msdb"`): `msdb` → `msdb_stills` (page `1 + len(skip) // 25`, then the next page once that page's links are all in `skip`, at most 4 pages); `tmdb` → TMDB only, `ApiError(400, "Add a TMDB key in ⚙️ → 🔑 TMDB key to search TMDB.")` without a key; `web` → Claude web search only. No mixing between sources. Result: `{"images": [...up to 6], "source": <source>}`; links still go through the existing parallel `cached_image` checks. Other types ignore `source`.

- [ ] **Step 1: Write the failing tests**

```python
MSDB_ITEMS = [{"preview": {"path": f"https://www.moviestillsdb.com/i/500x/f{i}/jaws-lg.jpg"},
               "category": {"name": "Publicity still"}, "has_nudity": False} for i in range(8)]
MSDB_ITEMS[1]["category"]["name"] = "Lobby card"
MSDB_ITEMS[2]["has_nudity"] = True
# fake_fetch: /api/search?query=Jaws → [{"url": "/movies/jaws-2-i77766", "name": "Jaws 2", "meta": "1978 - 98 pictures"},
#                                       {"url": "/movies/jaws-i73195", "name": "Jaws", "meta": "1975 - 274 pictures"}]
#             /movies/jaws-i73195?page=1 → '<div :initial-items="' + html.escape(json.dumps(MSDB_ITEMS)) + '"></div>'
#             i/500x links → STILL_JPEG; record every URL and header asked for

def test_stills_default_to_moviestillsdb(self):
    out = self.app.find_images({"type": "still", "a": "Jaws", "h": "1975"})
    self.assertEqual(out["source"], "msdb")
    self.assertEqual(out["images"][0], "https://www.moviestillsdb.com/i/500x/f0/jaws-lg.jpg")
    self.assertNotIn("https://www.moviestillsdb.com/i/500x/f1/jaws-lg.jpg", out["images"])  # lobby card
    self.assertNotIn("https://www.moviestillsdb.com/i/500x/f2/jaws-lg.jpg", out["images"])  # nudity
    # the User-Agent header starts with "Mozilla/5.0"

def test_moviestillsdb_picks_the_film_by_year_then_exact_name(self):
    ...  # h "1978" asks for /movies/jaws-2-i77766; no hint asks for /movies/jaws-i73195

def test_moviestillsdb_refusing_gives_a_clear_error(self):
    # fake_fetch raises ApiError for the search URL (as a 403 would)
    with self.assertRaises(qs.ApiError) as e:
        self.app.find_images({"type": "still", "a": "Jaws"})
    self.assertIn("MovieStillsDB didn't answer", e.exception.message)

def test_moviestillsdb_without_the_film_says_so(self):
    ...  # search returns [] → "MovieStillsDB has no stills for this film."

def test_more_from_moviestillsdb_reads_the_next_page(self):
    ...  # skip = all usable page-1 links → asks for ?page=2 and returns its links

def test_each_source_only_searches_itself(self):
    # with a TMDB key: source "tmdb" returns only image.tmdb.org links and never runs Claude;
    # source "web" returns only the fake_claude links and never calls TMDB or MovieStillsDB
    ...

def test_tmdb_without_a_key_asks_for_one(self):
    ...  # source "tmdb", no key → ApiError 400 naming the TMDB key

def test_msdb_items_ignores_a_page_without_items(self):
    self.assertEqual(qs.msdb_items("<html></html>"), [])
```

Update existing still tests that relied on the TMDB-then-web mix (`test_stills_come_from_tmdb_with_a_key`, `test_without_a_key_claude_searches_the_web`, `test_more_goes_to_the_web_once_tmdb_links_are_shown`, `test_a_wrong_year_still_finds_the_film`, `test_still_search_still_sends_only_the_year`) to pass an explicit `source`, keeping what each one proves.

- [ ] **Step 2: Run them to verify they fail**

Run: `python3 -m unittest tests.test_quiz_server -k "moviestillsdb or source or msdb" -v`
Expected: FAIL (`msdb_items` not defined; still search ignores `source`).

- [ ] **Step 3: Implement** the interfaces above.

- [ ] **Step 4: Run the whole suite**

Run: `python3 -m unittest discover -s tests`
Expected: OK.

- [ ] **Step 5: Commit**

```bash
git add quiz-server.py tests/test_quiz_server.py
git commit -m "Search movie stills per source, with MovieStillsDB first"
```

---

### Task 2: Source tabs in the picture panel

**Files:**
- Modify: `index.html` (`picTerm`, `findPictures`, `giveFirst`, `fillPictures`, `fillSuggestionPictures`, `panelPictures`, `picturePanelHtml`, `pic-open`/`pic-more`/`pic-pick` handlers, `restoreUi`, CSS)

**Interfaces:**
- Consumes: Task 1's `source` in `POST images/find` and `source` in its answer.
- Produces:
  - `STILL_SOURCES = [['msdb', 'MovieStillsDB'], ['tmdb', 'TMDB'], ['web', 'Web']]`.
  - `picTerm(cat, q, source)` includes the source; `findPictures(cat, q, skip, wait, source)` sends it (stills only).
  - Still questions keep candidates per source in `q.imgsBy = { msdb?: [...], tmdb?: [...], web?: [...] }` (editor-only, never saved, carried over wherever `q.imgs` is carried today); other picture types keep `q.imgs`.
  - Panel state `ED.panel.src` (default `'msdb'`) and per-source errors `ED.panel.errors[source]`. Tab buttons `data-act="pic-src" data-src="<source>"` above the candidates; the open tab is marked. Opening a tab with no results for it starts its search (TMDB without a key shows the existing TMDB note instead of searching). ↻ More uses the open tab. The TMDB note appears only on the TMDB tab.
  - Automatic picks and suggestion thumbnails search `msdb` only; a failure there gives the existing "No picture" placeholder (no other source is tried).
  - Reload restore keeps `ED.panel.src` and re-runs a search that was in progress for that tab.

- [ ] **Step 1: Implement** the above. Logos keep their current panel (no tabs).

- [ ] **Step 2: Parse check** — Expected: `ok`.

- [ ] **Step 3: Verify in the preview (stubbed helper answering per `source`)**
  - A still question's panel opens on MovieStillsDB and searches only `msdb`; opening TMDB then Web searches each once; switching back shows the kept results without a new request.
  - A stubbed 502 for `msdb` shows its message in the MovieStillsDB tab; the other tabs still work; the row thumbnail shows "No picture".
  - ↻ More on a tab sends that tab's shown links as `skip` with the same `source`.
  - Reload with the panel open on TMDB during a search: it reopens on TMDB and searches again.
  - Suggestion thumbnails request `source: "msdb"` only. Logo panels look as before.

- [ ] **Step 4: Commit**

```bash
git add index.html
git commit -m "Add source tabs for movie stills in the picture panel"
```

---

### Task 3: Loading marks on category and difficulty tabs

**Files:**
- Modify: `index.html` (`btHtml` category tabs and `bt-ptab` sub-tabs, the `bt-wait` line, CSS)

**Interfaces:**
- Consumes: `suggState(c)` (`loading`, `asked`, `error`, `pending: {count, points}`), `fillSuggestions`' rule for which categories get automatic suggestions (`AI_OK()` and `ED.mode === 'together' || ED.editId`).
- Produces:
  - `loadMark(state) -> string`: always returns a fixed-size `<span class="ld-mark ld-<state>">` (`state`: `run` spinner, `wait` faint dot, `fail` small ⚠, `''` empty) so tabs never change width.
  - Category tab: `run` while `loading`; `wait` while it will get automatic suggestions but isn't asked yet; `fail` when its last request failed (until the next request); else empty.
  - Sub-tab: `run` while the category is loading and `pending.points` is unset or equals that sub-tab's points; else empty.
  - The "Claude is thinking of suggestions…" line moves to the top of the suggestions list.

- [ ] **Step 1: Implement** the above. The spinner is a CSS animation, subtle and readable at TV size; respects `prefers-reduced-motion` (static mark).

- [ ] **Step 2: Parse check** — Expected: `ok`.

- [ ] **Step 3: Verify in the preview (stubbed `ai/suggestions` with a delay)**
  - A new set with 4 categories: the first tab spins, the others show the waiting dot, each switches to spinning in turn and clears when done; all five sub-tabs spin during the first load.
  - "More suggestions" on 600 spins only the 600 sub-tab.
  - A stubbed failure shows ⚠ on that category tab until "↻ Suggestions" is pressed.
  - Tab widths are identical before, during and after loading (measure `getBoundingClientRect`).

- [ ] **Step 4: Commit**

```bash
git add index.html
git commit -m "Show which category and difficulty tabs are loading suggestions"
```

---

### Task 4: The type pill and its floating menu

**Files:**
- Modify: `index.html` (`CAT_TYPES` label for `''`, new `typePill`/`typeMenuHtml`, the categories step's idea cards and own-category row, the saved-set `newcat` panel, `ed-pick`, handlers, `uiSnapshot`/`restoreUi`, CSS)

**Interfaces:**
- Produces:
  - `CAT_TYPES[0]` becomes `['', '📝 Questions']`.
  - `typePill(target: string, type: string) -> string`: `<button class="type-pill" data-act="type-menu" data-target="<target>">` with the label and ` ▾`. Targets: `idea:<i>`, `own`, `newcat`.
  - `ED.typeMenu = { target } | null`; `typeMenuHtml()` renders the menu as a fixed-position layer over the editor (not in the grid), placed under its pill and kept inside the window, listing every `CAT_TYPES` entry with a ✓ on the current one: `data-act="type-pick" data-type="<value>"`. Picking sets the type (`idea.type`, `ED.ownType`, or the newcat panel's type) and closes the menu; an outside click or Escape closes it. A closest-wins pick on an idea when another chosen idea is closest-wins is refused with the existing toast.
  - Idea cards: a fixed box holding the `ed-pick` button (name and example) and, always present at the bottom, the pill (outside the `ed-pick` button — no nested buttons). The `typeBadge` on cards and the dropdown under chosen cards go. Choosing/unchoosing never changes the card's size.
  - The own-category row and the `newcat` panel use `typePill` instead of `typeSelect`. `ed-cat-new` reads the newcat type from editor state instead of a select.
  - `ED.typeMenu` survives reload (comes back open, placed under its pill).

- [ ] **Step 1: Implement** the above.

- [ ] **Step 2: Parse check** — Expected: `ok`.

- [ ] **Step 3: Verify in the preview (stubbed `ai/categories`)**
  - 20 ideas: every card shows its pill from the start; card rects are identical before and after choosing, unchoosing and changing a type.
  - The menu opens over the grid, ✓ on the current type; picking changes the pill; outside click and Escape close it; a pill in the last column and in the last row opens a menu fully inside the window at 1920×1080 and 1280×800.
  - A second closest-wins choice is refused with the toast.
  - The own-category row and a saved set's + Add category panel use the pill; the added category gets the picked type.
  - Reload with the menu open: it comes back open under its pill.

- [ ] **Step 4: Commit**

```bash
git add index.html
git commit -m "Show every category's type as a pill with a floating menu"
```

---

### Task 5: Build from scratch and the ? help popup

**Files:**
- Modify: `index.html` (`newEditor`, the mode step, `ed-start`, the categories step, `ed-draft`, `continueDraft`, the `names` step and its handlers, `helperNote`, `uiSnapshot`/`restoreUi`, CSS)
- Modify: `README.md` lines 61–63 (the two modes become one `Build from scratch` bullet: works with or without Claude; with Claude it suggests categories and questions), `.claude/skills/change-questions/SKILL.md` line 107 (`+ Set → ✍️ Write it yourself` becomes `+ Set → 🛠️ Build from scratch`; Edit tool only, the Bash sandbox blocks writes there)

**Interfaces:**
- Consumes: Task 4's `typePill` in the own-category row.
- Produces:
  - Mode step: two cards, `🛠️ Build from scratch` (mode value stays `'together'`, never disabled, with the hint from Global Constraints) and `🎁 Surprise me` (disabled without Claude), plus the `?` button `data-act="ai-help"` opening `ED.aiHelp = true`. Without Claude the Who is playing / Extra Instructions / Language fields are hidden; the start button reads `Suggest categories ▶` with Claude, `Choose categories ▶` without.
  - `aiHelpHtml()`: a small popup with ✕ (`data-act="ai-help-close"`; outside click closes too), content by status: Claude ready → `Claude is ready: it will suggest categories and questions.`; no helper → start it by double-clicking `start-quiz.command` in the quiz folder, keep its window open, then reload this page; helper but no Claude → Claude Code must be installed and signed in on this computer (`claude` in a terminal), then close the helper's window and start `start-quiz.command` again. `ED.aiHelp` survives reload.
  - `ed-start` for `'together'` without Claude goes to the categories step with no ideas (no ai call). The categories step without Claude hides the wish row, "↻ Suggest" and "More ideas"; the own-category row adds chosen cards (removable by unchoosing).
  - `ed-draft` without Claude builds the chosen categories with blank questions (`blankCat()` with name and type) and goes to the questions step; with Claude it works as today.
  - The `'manual'` mode button, the `names` step and its handlers (`ed-cat-add`, `ed-cat-remove`, `ed-names-done`, `data-cat-name`, `data-cat-type`) are removed. A saved editor state or draft with `mode: 'manual'` or `step: 'names'` opens on the questions step with its categories.

- [ ] **Step 1: Implement** the above.

- [ ] **Step 2: Parse check** — Expected: `ok`.

- [ ] **Step 3: Verify in the preview**
  - With the helper stubbed as Claude-ready: Build from scratch works as Build it together did (ideas, draft, automatic suggestions); the ? popup says Claude is ready.
  - Without the helper (no stub, `/api/status` fails): only Build from scratch is enabled; the ? popup explains `start-quiz.command`; adding 3 own categories with types and drafting gives blank questions; a question can be written and the set saved locally.
  - With the helper stubbed as `claude: false`: the ? popup explains installing and signing in to Claude Code.
  - A stored draft with `mode: 'manual', step: 'names'` opens on the questions page.
  - Reload with the ? popup open: it comes back open.

- [ ] **Step 4: Commit**

```bash
git add index.html README.md .claude/skills/change-questions/SKILL.md
git commit -m "Merge the set-making flows into Build from scratch with an AI help popup"
```
