# Saved-set categories and theme tunes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the host add and remove categories when editing a saved set, and add a Theme tune category type (5 seconds of a film's or series' theme, prepared like song clips).

**Architecture:** Steps 1 and 2 of the design's build order. Theme tunes reuse the song clip pipeline end to end (Apple preview search, cutting in `save_clips`, the editor's clip tools, the ✂ Song clips page, clip playback in the game); a small set of type helpers decides where a theme behaves like a song and where it doesn't. Adding and removing categories happens in the saved-set editor's questions step and flows through the existing autosave.

**Tech Stack:** `index.html` (single page, inline JS/CSS), `quiz-server.py` (Python 3 standard library), `unittest` tests in `tests/`, browser preview for page checks.

**Spec:** `docs/superpowers/specs/2026-12-27-picture-and-theme-categories-design.md` (steps 1 and 2 of "Build order"; later steps get their own plans).

## Global Constraints

- New type value: `theme`, label `🎼 Theme tune`.
- Theme clip default length: 5 seconds (songs stay 2). Clip length limits for both: 1 to 10 seconds (`CLIP_MAX` rises from 6 to 10).
- Theme answers: `a` is the film or series title only ("pure answer" rule); `h` says what it is, for example `TV series, 1994`. No `q`.
- Category count stays 3 to 12 (`SET_CAT_MIN`/`SET_CAT_MAX`, `MIN_CATS`/`MAX_CATS`).
- Files go in `question-sets/<set>/<category folder>/<points>.<ext>`, the category folder in `clips`.
- Code comments: short one-line descriptions only (project rule).
- Run tests with `python3 -m unittest discover -s tests`. Page checks use the `static` preview server in `.claude/launch.json` with a stubbed helper (the sandbox has no network).
- Don't commit unless the user asks.

## Review Focus

1. Removing a category in a saved set keeps every other category's suggestions with that category (they are keyed by position in memory). Test in Task 2.
2. Removing a category that the game in progress is playing would break the board; the remove button must be disabled for those. Test in Task 2.
3. A theme trimmed to exactly 2 seconds stays 2 seconds after save and reload (the default differs from songs). Test in Task 3.
4. A theme with no Apple preview saves without a clip and the game shows no Play button, as songs do. Test in Task 3.
5. Add category is disabled at 12 categories and remove at 3. Test in Task 2.

---

### Task 1: Clip type helpers and the `theme` type in the helper

**Files:**
- Modify: `quiz-server.py` (`TYPES`, `CLIP_MAX`, `clean_clip`, `clean_set`, `clean_question`, `answer_only` callers, `save_clips`, `list_sets`, `clip_owners`, the `"music"` checks)
- Test: `tests/test_quiz_server.py`

**Interfaces:**
- Produces:
  - `CLIP_TYPES = ("music", "theme")`
  - `THEME_SECONDS = 5.0`
  - `clip_seconds(kind) -> float`: 5.0 for `theme`, else `CLIP_SECONDS`
  - `clean_clip(clip, kind=None) -> dict | None`: `len` omitted only when it equals `clip_seconds(kind)`
  - `search_term(q, kind) -> str`: `"<a> <h>"` for songs, `"<a> theme"` for themes
  - Category type `theme` accepted by `validate_set`, kept by `clean_set` (with its `clips` folder), questions without `q` like songs.

- [ ] **Step 1: Write the failing tests**

```python
def test_theme_categories_get_five_second_clips(self):
    import wave
    data = sample_set("Themes")
    data["categories"][0]["type"] = "theme"
    sid = self.app.save_set(data)["id"]
    cat = self.app.store.get_set(sid)["categories"][0]
    self.assertEqual((cat["type"], cat["clips"]), ("theme", "name-that-tune"))
    with wave.open(str(self.dir / "question-sets" / sid / "name-that-tune" / "200.wav")) as w:
        self.assertAlmostEqual(w.getnframes() / w.getframerate(), 5.0, places=2)

def test_a_theme_trimmed_to_two_seconds_stays_two(self):
    self.assertEqual(qs.clean_clip({"url": "https://a.apple.com/x", "start": 1, "len": 2}, "theme")["len"], 2.0)
    self.assertNotIn("len", qs.clean_clip({"url": "https://a.apple.com/x", "start": 1, "len": 5}, "theme"))
    self.assertNotIn("len", qs.clean_clip({"url": "https://a.apple.com/x", "start": 1, "len": 2}, "music"))

def test_themes_are_searched_as_themes(self):
    self.assertEqual(qs.search_term({"a": "Friends", "h": "TV series, 1994"}, "theme"), "Friends theme")
    self.assertEqual(qs.search_term({"a": "Toxic", "h": "Britney Spears"}, "music"), "Toxic Britney Spears")

def test_theme_answers_keep_their_brackets(self):
    self.assertEqual(qs.answer_only({"a": "Star Wars (A New Hope)"}, "theme")["a"], "Star Wars (A New Hope)")

def test_a_theme_without_a_preview_has_no_clip(self):
    data = sample_set("No preview")
    data["categories"][0]["type"] = "theme"
    find = qs.find_preview
    qs.find_preview = lambda term: (_ for _ in ()).throw(qs.ApiError(404, "none"))
    try:
        out = self.app.save_set(data)
    finally:
        qs.find_preview = find
    self.assertIn("No clip could be saved", out["note"])
    self.assertNotIn("file", self.app.store.get_set(out["id"])["categories"][0]["qs"][0].get("clip") or {})
```

The clip-limit test `test_clip_length_stays_within_limits` changes its expected maximum to the new `qs.CLIP_MAX` (10.0) automatically; check it still passes.

- [ ] **Step 2: Run them to verify they fail**

Run: `python3 -m unittest tests.test_quiz_server -k theme -v`
Expected: FAIL (`theme` rejected by `validate_set`, `search_term`/`clip_seconds` not defined).

- [ ] **Step 3: Implement in `quiz-server.py`**

Add the constants and helpers above. Every existing `"music"` check that is about clips (folder, cutting, `clean_clip`, `clip_owners`, the `songs` flag in `list_sets`, no `q` in `clean_question`, `answer_only` keeping brackets) uses `kind in CLIP_TYPES`. `save_clips` uses `search_term(q, kind)` for `find_preview` and `clip.get("len", clip_seconds(kind))` for `cut_clip`. Prompt text that speaks of songs and artists stays music-only.

- [ ] **Step 4: Run the whole suite**

Run: `python3 -m unittest discover -s tests`
Expected: OK.

---

### Task 2: Add and remove categories in the saved-set editor

**Files:**
- Modify: `index.html` (`btHtml` tab bar, the editor's side panel, handlers, `refreshActiveSet` caller check, CSS)

**Interfaces:**
- Consumes: `CAT_TYPES`, `blankCat()`, `ED.sugg` (keyed by category position), `keepEditor()`/autosave, `ACTIVE`, `CATS`, `S.phase`.
- Produces:
  - A `+` button at the end of the category tabs when `ED.editId` and `ED.cats.length < SET_CAT_MAX`; it opens a side panel `{ kind: 'newcat' }` with a name field and a type select from `CAT_TYPES`, and "Add category" (`ed-cat-new`).
  - `🗑 Remove` in the category heading (`ed-cat-del`), with an inline "Remove this category and its questions?" confirmation (`ed-cat-del-yes`), disabled when `ED.cats.length <= SET_CAT_MIN`, or when `ED.editId === ACTIVE.id`, `S.phase !== 'setup'` and the category's name is among `CATS` names (title: "In the game being played").
  - `removeCategory(c: number): void` — splices `ED.cats`, rebuilds `ED.sugg` so every later index moves down by one, sets `ED.tab` to a valid tab.

- [ ] **Step 1: Implement `removeCategory` and the add panel**

The new category is `{ ...blankCat(), name, ...(type ? { type } : {}) }` pushed to `ED.cats`, opened as the current tab; `fillSuggestions()` then asks for its suggestions like any category not asked yet. A name already used in the set is refused with "Give every category a different name."

- [ ] **Step 2: Verify in the preview (stubbed helper)**

Open a saved set with 6 categories and give categories 3 and 5 distinct suggestion lists. Remove category 4 (index 3). Check:
- `ED.cats.length === 5`, and the suggestions shown on the old category 5 (now index 3) are its own list.
- Add a category "Theme tunes" of type `theme`: it opens as the last tab with 5 empty rows; the status says "Not saved yet: every question needs…" until filled.
- With 12 categories the `+` is gone; with 3 the remove button is disabled.
- With `ACTIVE.id === ED.editId` and `S.phase = 'board'`, the remove button of a category in `CATS` is disabled with the title "In the game being played"; a category not in play can be removed and `refreshActiveSet` keeps the game (scores unchanged).

---

### Task 3: Theme tunes in the page

**Files:**
- Modify: `index.html` (`CAT_TYPES`, `typeBadge`, clip helpers, editor clip tools and Add a song panel, the ✂ Song clips page, game overlay, answer screen, history, rules PDF, category ideas)

**Interfaces:**
- Consumes: Task 1's `theme` type and clip defaults.
- Produces:
  - `isClips(cat) -> boolean`: `music` or `theme`
  - `clipDefault(type) -> number`: 5 for `theme`, else 2
  - `trimLen(cl, type) -> number`: `(cl && cl.len) || clipDefault(type)`
  - `songTerm(q, type) -> string`: as the helper's `search_term`
  - `TRIM_MAX = 10`

- [ ] **Step 1: Implement**

Every `type === 'music'` check about clips (prepareClip and Play clip, `fillClips`, clip tools, `cleanClip`/`cleanSet`, the Song clips page's `trimSongs`/`trimCats`, the editor's ✂ Song clips button, `listChosen`/`unfiled`, the editor heading's badge) uses `isClips(cat)`. Song-only things stay `music`: the Song/Artist buttons and artist bonus, "🎵 Name that tune!", "Write the song and the artist", the artist hint label in the editor. For themes:
- the question screen says `🎼 Name the film or series!` and scores with Right/Wrong/Blank;
- the editor rows show `🎼 <title>` with the hint below, and the Add a song panel is titled "Add a theme" and searches `"<title> theme"`;
- `typeBadge('theme')` is `🎼 theme tune`; `CAT_TYPES` gains `['theme', '🎼 Theme tune']`;
- on the new-set categories step, each chosen idea shows a type select from `CAT_TYPES` (default: the idea's own type), and the "Your own category" row gets one too; `ed-draft` sends the chosen types;
- the rules PDF gets the bullet: **Theme tunes:** a 5-second clip of a film or series theme, played **once**. Name the film or series.

- [ ] **Step 2: Verify in the preview (stubbed helper)**

- A theme category's clip fills with a 5-second window; ✂ Song clips shows it with "5.0s", and trimming to 2.0s, saving and reopening shows 2.0s.
- In a game, a theme question plays its clip once, then starts the timer; the answer screen shows Right/Wrong/Blank and no artist bonus.
- The rules PDF lists the theme bullet when a theme category is chosen.
- Songs still behave exactly as before (2-second clips, Song/Artist buttons, +50 artist).

---

### Task 4: Claude suggests theme tunes

**Files:**
- Modify: `quiz-server.py` (`ai_categories`, `_suggest`, `ai_alternatives`, `question_shape`, `ai_surprise` prompt)
- Modify: `.claude/skills/change-questions/SKILL.md` (with the Edit tool; describe the theme type next to music)
- Test: `tests/test_quiz_server.py`, `tests/fake_claude.py`

**Interfaces:**
- Produces: theme suggestions with `a` (title only) and `h` (what it is), no `q`.

- [ ] **Step 1: Write the failing tests**

```python
def test_theme_suggestions_are_titles_with_what_they_are(self):
    prompts = []
    run = self.app._ask
    self.app._ask = lambda task, body, shape, quality=None: prompts.append(body) or {"options": [{"a": "Friends (TV)", "h": "TV series, 1994", "points": 200}]}
    out = self.app.ai_suggestions({"category": {"name": "TV themes", "type": "theme"}, "count": 1, "points": 200})["options"][0]
    self.assertEqual((out["a"], out["h"]), ("Friends (TV)", "TV series, 1994"))
    self.assertNotIn("q", out)
    self.assertIn("theme", prompts[0].lower())

def test_category_ideas_may_be_theme_tunes(self):
    self.app._ask = lambda task, body, shape, quality=None: {"categories": [{"name": f"Idea {i}", "example": {"q": "", "a": ""}} for i in range(19)] + [{"name": "TV Themes", "type": "theme", "example": {"q": "A clip plays", "a": "Friends"}}]}
    out = self.app.ai_categories({"group": "friends"})["categories"]
    self.assertIn(("TV Themes", "theme"), [(c["name"], c.get("type")) for c in out])
```

- [ ] **Step 2: Run them to verify they fail**

Run: `python3 -m unittest tests.test_quiz_server -k theme -v`
Expected: FAIL (typed ideas are dropped without instructions; no theme brief).

- [ ] **Step 3: Implement**

The suggestion prompt for a theme category says: give films or series whose main theme is well known, the title as the answer and what it is (film or TV series and year) as the hint, with no question text. `ai_categories` without instructions keeps ideas whose type is `theme` (up to 2), still dropping `music` and `ballpark` ones, since Name That Tune and Ballpark It are the fixed ideas. `ai_surprise` leaves themes out unless the extra instructions ask for them.

- [ ] **Step 4: Run the whole suite**

Run: `python3 -m unittest discover -s tests`
Expected: OK.
