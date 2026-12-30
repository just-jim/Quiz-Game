# Saved Questions and Default Data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The app keeps its data in two places:
- The repo holds the **default data**, which the app only reads, except through 📦 Default data → Store.
- **Private data** lives in a git-ignored `my-data/` folder on the computer, or in this browser's storage on the web.

On top of that comes a Saved questions bank: a list window, a swipe review, a Saved tab in the editor and a 💾 save button.

**Architecture:**
- **Helper (server):**
  - `Store` moves to `my-data/sets`.
  - The helper serves the page's `question-sets/…` and `save_file.js` addresses from `my-data/`.
  - On first run it copies the default sets and saved questions into `my-data/`.
  - New `App` methods handle saved questions, Default data restore and store, and AI tags.
- **Page:**
  - Without the helper, the page always uses the web model: private data in this browser.
  - Default sets become references that load the repo file until they're edited.
  - The used counts are worked out live from the private sets.

**Tech Stack:** Python 3 standard library (`quiz-server.py`, `unittest`), and the single-page `index.html` with inline JS and CSS.

**Spec:** `docs/superpowers/specs/2026-12-30-saved-questions-and-repo-data-design.md`

## Global Constraints

- **Name:** the app says "Saved questions" (never "bank"), and the menu item is "📦 Default data".
- **Folders:**
  - private: `my-data/` (git-ignored), with `my-data/sets/<id>/`, `my-data/sets/index.js`, `my-data/sets/settings.js`, `my-data/save.js` and `my-data/saved-questions.js`
  - default: `question-sets/`, `saved-questions/questions.js`, `saved-questions/media/` and `default-data/save.js`
- **What the app writes:** nothing outside `my-data/`, except Store. Tests and checks never write into the real `question-sets/`, `saved-questions/`, `default-data/` or `my-data/`. They use temp folders and mocked sets and saved questions.
- **First run:**
  - default sets and default saved questions are copied
  - there are no teams, players or games
  - settings come from `question-sets/settings.js`
- **Store:**
  - only on the computer, with the helper
  - a private set overwrites the default one with the same id
  - questions with `review: true` are left out
- **Clear all data:** removes private teams, players, games and sets. Saved questions stay.
- **Used count:** live, never stored. It's the number of private finished sets with a question whose `bank` equals the saved id, or whose question key matches.
- **Saved question fields:**
  - `{ id, type, q, a, h, choices, pin, img, clip, points, tags, added, review }`
  - `id` matches `s-[a-z0-9]{6,20}`
  - `type` is in `TYPES`, with `""` for plain questions
  - `tags` holds at most 8 lowercase strings of up to 24 characters each
- **Images:** `img.url` is either an http(s) link, `upload:<hex16>` (computer), `data:image/…` (web), or `saved:<file>` for a file in `saved-questions/media/`.
- **Writing rules:**
  - Code comments are short one-liners.
  - No README changes.
  - Say "AI helper", never "Claude", in the UI.
  - Editor windows are desktop-sized.
  - Phone-only CSS goes under `html.phone`.
  - No layout jumps.
- **Process:** I don't commit until the user asks. The plan's commit steps become a checkpoint where the tests run.

## Review Focus

1. **Helper with an empty or partial `my-data/`** (for example, sets copied but no `saved-questions.js`): the first run must complete the missing parts only, never re-copy sets the user deleted. Use a `my-data/.seeded` marker.
2. **A default set that's edited, then restored from Default data:** it replaces the private copy only after the user confirms. A set id that isn't among the defaults gets a 400 error.
3. **Store when a private set has song or picture files:** the folder is copied whole. A stale folder in `question-sets/<id>` is replaced, not merged.
4. **On the web, a default set kept only as a reference and then deleted on the site:** the reference shows "That question set wasn't found" when opened, rather than crashing.
5. **A saved question used in a set and then edited in the set:** it still counts as used through `bank: <id>`.

---

### Task 1: Private folder, first-run copy and serving (helper)

**Files:**
- Modify: `quiz-server.py`
  - `App.__init__` (about line 2185)
  - `Handler.translate_path` (new)
  - `_served`
  - `write_save`
  - `played_sets`
  - `SERVED_FOLDERS`
- Modify: `.gitignore` (add `my-data/`)
- Test: `tests/test_quiz_server.py`. The existing `self.dir / "question-sets"` paths become `self.dir / "my-data" / "sets"`. New class `PrivateDataTests`.

**Interfaces:**
- Produces:
  - `PRIVATE = "my-data"`
  - `App.private`, a `Path`
  - `App.defaults`, a `Store` on `root/"question-sets"` that is only read
  - `App.seed()`, which returns a `dict` of counts and runs from `__init__`
  - `App.save_path`, which is `my-data/save.js`
  - `App.bank_path`, which is `my-data/saved-questions.js`
  - `Handler` maps `/question-sets/...` to `my-data/sets/...` and `/save_file.js` to `my-data/save.js`
  - `SERVED_FOLDERS` gains `"saved-questions"`

- [ ] **Step 1: Write the failing tests.**

```python
class PrivateDataTests(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        sets = self.dir / "question-sets"
        qs.Store(sets).save_set(mock_set("Mock One"))   # helper builds a valid 3-category set
        (sets / "settings.js").write_text('window.QUIZ_SETTINGS = {"theme": "generic"};\n')
        (self.dir / "saved-questions").mkdir()
        (self.dir / "saved-questions" / "questions.js").write_text('window.QUIZ_SAVED = [{"id": "s-abc123", "type": "", "q": "Q?", "a": "A", "tags": []}];\n')

    def test_first_run_copies_defaults(self):
        app = qs.App(self.dir)
        self.assertEqual([s["id"] for s in app.store.list_sets()], ["mock-one"])
        self.assertTrue((self.dir / "my-data" / "sets" / "settings.js").exists())
        self.assertEqual([q["id"] for q in app.saved()["questions"]], ["s-abc123"])
        self.assertFalse((self.dir / "my-data" / "save.js").exists())

    def test_seed_runs_once(self):
        app = qs.App(self.dir)
        app.delete_set("mock-one")
        app = qs.App(self.dir)
        self.assertEqual(app.store.list_sets(), [])

    def test_save_goes_to_private(self):
        app = qs.App(self.dir)
        app.write_save({"players": [], "teams": [], "games": []})
        self.assertTrue((self.dir / "my-data" / "save.js").exists())
        self.assertFalse((self.dir / "save_file.js").exists())

    def test_served_paths_map_to_private(self):
        self.assertEqual(qs.private_path("/question-sets/x/set.js"), "my-data/sets/x/set.js")
        self.assertEqual(qs.private_path("/save_file.js?v=1"), "my-data/save.js")
        self.assertIsNone(qs.private_path("/themes/a.js"))
```

- [ ] **Step 2: Run** `python3 -m unittest tests.test_quiz_server.PrivateDataTests`.
  Expected: FAIL. `App.saved` and `private_path` are missing.

- [ ] **Step 3: Implement.**
  - `private_path(url_path) -> str | None` is a module function. It drops the query and maps the two prefixes.
  - `Handler.translate_path` uses it. `_served` accepts `my-data/sets/*` and `my-data/save.js` once they're mapped.
  - `seed()` writes `my-data/.seeded` after copying:
    - every default set folder, through `shutil.copytree`
    - `settings.js`
    - `saved-questions/questions.js`, written as `my-data/saved-questions.js`

    It runs only when `.seeded` is missing, and it fills only what's missing.
  - `played_sets` and `write_save` read and write `self.save_path`. The uploads folder becomes `my-data/sets/uploads`.
  - Update the 39 test paths with sed.
  - `saved()` comes in Task 2. For now, add a minimal `saved()` that reads `bank_path` and returns `{"questions": [...]}`.

- [ ] **Step 4: Run the full suite.** `python3 -m unittest discover -s tests`
  Expected: every test passes.

- [ ] **Step 5: Checkpoint.** No commit; the user commits when they ask.

### Task 2: Saved questions storage and AI tags (helper)

**Files:**
- Modify: `quiz-server.py`
  - new `clean_saved(q) -> dict | None`
  - `App.saved()`, `App.write_saved(list)`, `App.ai_tags(req)`
  - the `_api` routes `GET saved`, `PUT saved` and `POST ai/tags`
- Test: `SavedQuestionTests`

**Interfaces:**
- Consumes: `App.bank_path` (Task 1), `clean_question(q, kind)`, `self._ask(task, body, shape)`
- Produces:
  - `GET /api/saved` → `{"questions": [...]}`
  - `PUT /api/saved` `{"questions": [...]}` → `{"ok": true, "questions": cleaned}`
  - `POST /api/ai/tags` `{"question": {...}, "tags": [known]}` → `{"tags": [3..5 str]}`
  - The file format is `window.QUIZ_SAVED = [...];\n`

- [ ] **Step 1: Write the failing tests.**

```python
class SavedQuestionTests(unittest.TestCase):
    def test_clean_saved(self):
        q = qs.clean_saved({"id": "s-abc123", "type": "map", "a": "Paris", "pin": {"lat": 48.86, "lon": 2.35}, "tags": ["Cities", "cities", "x" * 40], "review": True, "junk": 1})
        self.assertEqual(q["tags"], ["cities"])
        self.assertTrue(q["review"]); self.assertNotIn("junk", q)
        self.assertIsNone(qs.clean_saved({"id": "bad id", "a": "x"}))
        self.assertIsNone(qs.clean_saved({"id": "s-abc123", "type": "nope", "a": "x"}))
        clip = qs.clean_saved({"id": "s-abc124", "type": "music", "a": "Song", "h": "Artist", "clip": {"url": "https://audio-ssl.itunes.apple.com/a.m4a", "start": 3, "rev": True}})
        self.assertTrue(clip["clip"]["rev"])

    def test_write_and_read(self):
        app = qs.App(Path(tempfile.mkdtemp()))
        out = app.write_saved([{"id": "s-abc123", "type": "", "q": "Q?", "a": "A"}, {"id": "s-abc123", "type": "", "q": "dup", "a": "B"}])
        self.assertEqual(len(out["questions"]), 1)
        self.assertEqual(app.saved()["questions"][0]["a"], "A")

    def test_ai_tags(self):
        app = qs.App(Path(tempfile.mkdtemp()))
        app._ask = lambda task, body, shape, **k: {"tags": ["Geography", "europe", "capitals", "a", "b", "c", "d"]}
        self.assertEqual(app.ai_tags({"question": {"type": "map", "a": "Paris"}})["tags"], ["geography", "europe", "capitals", "a", "b"])
```

- [ ] **Step 2: Run.** Expected: FAIL, because the names are missing.

- [ ] **Step 3: Implement.**
  - `clean_saved` keeps the fields in the Global Constraints. It runs `clean_question(q, type)` for q, a, h, pin, img and clip, then adds the rest:
    - `choices`, through the existing choice cleaner
    - `points`, only when it's one of `VALUES`
    - `tags`
    - `added`, an ISO string
    - `review: True`
  - `write_saved` drops invalid entries and duplicate ids, then writes atomically through a temp file and `os.replace`.
  - `ai_tags` asks for 3 to 5 short tags, lowercases them and caps them at 5.
  - Add `saved:` image urls to `clean_img`. `cached_image` reads `saved:<file>` from `root/saved-questions/media/` when the name matches `[a-z0-9-]+\.(jpg|png)`.

- [ ] **Step 4: Run the full suite.** Expected: it passes.

### Task 3: Default data restore and store (helper)

**Files:**
- Modify: `quiz-server.py`
  - `App.defaults_info()`, `App.restore(req)`, `App.store_defaults(req)`
  - the routes `GET defaults`, `POST defaults/restore`, `POST defaults/store`
- Test: `DefaultDataTests`

**Interfaces:**
- Consumes: Task 1's `App.defaults`, `App.store`, `App.save_path`. Task 2's `saved()` and `write_saved()`.
- Produces:
  - `GET /api/defaults` → `{"sets": [{id, name, mine: bool}], "saved": n, "teams": n, "players": n, "games": n, "mine": {"sets": [{id, name, inDefaults}], "saved": n}}`
  - `POST /api/defaults/restore` `{"part": "sets", "ids": [...]}` | `{"part": "saved"}` | `{"part": "people"}` → `{"done": "2 sets restored"}`
  - `POST /api/defaults/store` `{"part": "sets", "ids": [...]}` | `{"part": "saved"}` | `{"part": "people"}` → `{"done": "..."}`

- [ ] **Step 1: Write the failing tests.**

```python
class DefaultDataTests(unittest.TestCase):
    # setUp as PrivateDataTests, plus default-data/save.js with one team, one player, one game
    def test_restore_set_after_delete(self):
        app = qs.App(self.dir); app.delete_set("mock-one")
        out = app.restore({"part": "sets", "ids": ["mock-one"]})
        self.assertIn("1 set restored", out["done"])
        self.assertEqual([s["id"] for s in app.store.list_sets()], ["mock-one"])

    def test_restore_unknown_set_refused(self):
        app = qs.App(self.dir)
        with self.assertRaises(qs.ApiError):
            app.restore({"part": "sets", "ids": ["nope"]})

    def test_restore_people_skips_same_ids(self):
        app = qs.App(self.dir)
        app.write_save({"players": [{"id": "p-1", "name": "Mine"}], "teams": [], "games": []})
        app.restore({"part": "people"})
        save = app.read_save()
        self.assertEqual([p["name"] for p in save["players"]], ["Mine"])   # same id kept
        self.assertEqual(len(save["teams"]), 1)

    def test_restore_saved_adds_missing(self):
        app = qs.App(self.dir); app.write_saved([])
        app.restore({"part": "saved"})
        self.assertEqual(len(app.saved()["questions"]), 1)

    def test_store_overwrites_and_skips_review(self):
        app = qs.App(self.dir)
        data = app.store.get_set("mock-one"); data["name"] = "Mock Edited"; app.store.save_set(data, "mock-one")
        app.store_defaults({"part": "sets", "ids": ["mock-one"]})
        self.assertEqual(qs.Store(self.dir / "question-sets").get_set("mock-one")["name"], "Mock Edited")
        app.write_saved([{"id": "s-new111", "type": "", "q": "Q", "a": "A", "review": True}, {"id": "s-ok2222", "type": "", "q": "Q2", "a": "B"}])
        app.store_defaults({"part": "saved"})
        text = (self.dir / "saved-questions" / "questions.js").read_text()
        self.assertIn("s-ok2222", text); self.assertNotIn("s-new111", text)
```

- [ ] **Step 2: Run.** Expected: FAIL.

- [ ] **Step 3: Implement.**
  - Restoring sets uses `copytree` from defaults into private after removing the private folder.
  - Storing sets does the same in the other direction, then calls `self.defaults.write_index()`.
  - `people`:
    - Restore merges by `id` into `my-data/save.js`.
    - Store writes `default-data/save.js` from the private save.
  - Storing saved questions copies each `upload:` image into `saved-questions/media/<id>.<ext>` and rewrites its url to `saved:<file>`.
  - `read_save()` returns the private save, or empty lists.

- [ ] **Step 4: Run the full suite.** Expected: it passes.

### Task 4: Page data layer — web model without the helper, default references, Default data window

**Files:**
- Modify: `index.html`:
  - `webMode`, `webSets`, `webIndex`, `loadSet`, `deleteWebSet`
  - the Clear all data handlers
  - the menu in `renderSetup`
  - a new `defaultsHtml()` and its handlers
- Check: a `tmp/defaults.mjs` browser check against a temp site

**Interfaces:**
- Consumes: Task 3's endpoints
- Produces:
  - `webMode = () => !HELPER`
  - a web set entry `{ ref: true, updated }`, which loads `question-sets/<id>/set.js`, or `{ set, updated, copyOf }` as today
  - `webSeed()` runs once under the key `dinnerQuiz.seeded`. It adds references for every default set and copies the default saved questions.
  - `DEFAULTS` holds the window state, and `handlers['defaults-open']` opens it

- [ ] **Step 1: Write the browser check `defaults.mjs`.** On a fresh web storage it confirms:
  - the sets list equals the defaults
  - deleting a set removes it, and Default data → Sets restores it after confirmation, with the message "1 set restored"
  - Clear all data empties the sets and keeps the saved questions
  - Store isn't shown on the web
- [ ] **Step 2: Run the check.** Expected: it fails, because there's no Default data menu item.
- [ ] **Step 3: Implement.**
  - The window shows Restore (Sets checklist, Saved questions, Teams/players/games) and Store, the last on the computer only.
  - Every action has a confirm step and then a "done" line.
- [ ] **Step 4: Run the check.** Expected: it passes, with no console errors.

### Task 5: Saved questions window (page)

**Files:**
- Modify: `index.html`:
  - `SAVED` state, `savedLoad()`, `savedWrite(list)` (helper `PUT /api/saved`, else browser storage `dinnerQuiz.saved`)
  - `usedCounts() -> Promise<{id: n}>`
  - `savedHtml()` and its handlers
  - `fuzzyScore(text, query) -> number`
- Check: `tmp/saved.mjs`

**Interfaces:**
- Produces:
  - `SAVED = { list, tab: 'all'|'review', q, fuzzy, type, tags: [], sort: 'new'|'used'|'unused'|'type' }`
  - `savedAdd(q) -> id`
  - `savedMatch(item, query, fuzzy) -> bool`. It searches q, a, h and tags.
  - `usedCounts()`
  - `questionToSaved(cat, q) -> saved item`
  - `savedToQuestion(item, cat) -> q`
  - In the menu: "🗃️ Saved questions"

- [ ] **Step 1: Write the check.** With 4 mocked saved questions and 2 mocked sets, one of which uses one saved question by `bank` id:
  - the list shows 4
  - fuzzy "parsi" finds "Paris", and exact search doesn't
  - the tag chip filter works
  - sorting by most used puts the used one first, showing "used in 1 set"
  - delete asks first
  - Clear saved questions empties the list
  - 🏷 Auto-tag shows only with the AI helper
- [ ] **Step 2: Run.** Expected: it fails.
- [ ] **Step 3: Implement.** The window has:
  - the toolbar and rows described in the spec
  - **+ New question:** pick a type, then reuse the matching editor panel in "bank mode" (`ED`-free). Map types use the place panel, songs the song panel, pictures a link field, and others the edit fields. Tags are typed in a box, separated by commas.
  - **💡 Suggestions**, only on press: `POST ai/suggestions` with `{category: {name: <type label>, type}, count: 10, avoid: saved answers, steer}`, plus ↻ More and 💾 on each suggestion.
- [ ] **Step 4: Run the check.** Expected: it passes.

### Task 6: To review — one card at a time (page)

**Files:**
- Modify: `index.html`: `reviewHtml()`, pointer swipe handling, the keys ← and →, and ↶ undo
- Check: `tmp/review.mjs`

**Interfaces:**
- Consumes: Task 5's `SAVED`, `savedWrite`
- Produces: `REVIEW = { undo: [{item, index, kept}] }`

- [ ] **Step 1: Write the check.** With 3 mocked imports marked `review: true`:
  - → keeps the first (its review flag is gone)
  - ← deletes the second
  - ↶ brings the second back
  - a swipe right of 160 px keeps
  - the end shows "All reviewed 🎉"
  - the tab count drops to 0
- [ ] **Step 2: Run.** Expected: it fails.
- [ ] **Step 3: Implement.** The card flies off with a tilt over 250 ms, and the next one slides in.
- [ ] **Step 4: Run the check.** Expected: it passes.

### Task 7: Editor Saved tab and 💾 (page)

**Files:**
- Modify: `index.html`:
  - the ideas column in the questions step (the `bt-ptabs` with jeo and ai, about line 3311)
  - idea rows and picked rows
  - `cleanSet` keeps `bank`
- Modify: `quiz-server.py`: `clean_question` keeps `bank`, when it matches the id pattern
- Test: `test_clean_question_keeps_bank`. Check: `tmp/savedtab.mjs`

**Interfaces:**
- Consumes: `savedAdd`, `usedCounts`, `savedToQuestion`, `savedMatch`
- Produces:
  - `ED.stab[c] = 'saved'`
  - `ED.savedOnly` (true is "Only <type>")
  - `ED.showUsed`
  - `handlers['bt-saved-use']` and `handlers['save-q']`

- [ ] **Step 1: Write the server test and the check.**
  - Server test: `clean_question({"q": "Q", "a": "A", "bank": "s-abc123"})["bank"] == "s-abc123"`, and a bad id is dropped.
  - The check covers:
    - the tab shows saved questions of all types under All, and only this type under "Only <type>"
    - used questions are hidden until Show used is on, and then show "used in 1 set"
    - clicking a row fills the slot with `bank` set
    - 💾 on an idea adds it, and the icon becomes filled and disabled
- [ ] **Step 2: Run both.** Expected: they fail.
- [ ] **Step 3: Implement.** The fuzzy toggle and search box are shared with Task 5's `savedMatch`.
- [ ] **Step 4: Run the full suite and the check.** Expected: they pass.

### Task 8: Skills, migration of this computer, final checks

**Files:**
- Create: `.claude/skills/save-questions/SKILL.md`. It covers the format and the rules for writing `my-data/saved-questions.js` with `review: true`.
- Modify: `.claude/skills/change-questions/SKILL.md` and `.claude/skills/change-theme/SKILL.md`. Their paths change from `question-sets/` to `my-data/sets/`, and the settings path to `my-data/sets/settings.js`.
- The migration is a one-off, through shell commands, done on the user's project:
  - copy every current set into `my-data/sets/`
  - `save_file.js` → `my-data/save.js` and `default-data/save.js`
  - `question-sets/settings.js` → `my-data/sets/settings.js`
  - write `my-data/.seeded`
  - empty `my-data/saved-questions.js`
  - The repo side becomes christmas-dinner and new-years-s-eve only. jim-test and `save_file.js` are untracked with `git rm --cached` when the user commits, and the folder stays on disk in `my-data`.

- [ ] **Step 1:** Run the full suite and every browser check.
- [ ] **Step 2:** Before migrating, back up to `backups/pre-my-data/`.
- [ ] **Step 3:** Migrate, then start the helper on a spare port. Confirm that the sets list matches the sets the host had before.
- [ ] **Step 4:** Final review of the whole change.
