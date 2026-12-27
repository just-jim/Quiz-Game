# Draft Question Sets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unfinished new question sets are saved as `question-sets/<id>/set.js` files marked `"draft": true`, any number of them, so a clone on another machine can continue them; finished sets keep their suggestions in their file too.

**Architecture:** The helper (`quiz-server.py`) learns a second, looser kind of set: drafts are checked by `validate_draft`, cleaned by `clean_draft`, listed with `"draft": true`, and finished through the existing save path. The page (`index.html`) writes the editor's new set to the helper as a draft a moment after each change, keeps browser copies only while the helper can't be reached, lists every draft, and never plays one.

**Tech Stack:** Python 3 stdlib helper with `unittest`; single-file page with inline JS.

**Spec:** `docs/superpowers/specs/2026-12-27-draft-sets-design.md`

## Global Constraints

- A draft's file has `"draft": true`; a finished set saved from now on has `"draft": false`; a set without the property counts as finished.
- A draft holds at most `MAX_CATS` (12) categories and at most 5 questions per category; anything may be empty.
- A new draft with no name gets the id `unfinished-set` (then `unfinished-set-2`, …).
- Draft and finished files both have `"suggestions"`: a list of `{ "name", "list", "hidden", "steer" }` (the shape `suggToStore()` makes today). The game ignores it.
- Only a draft has `"editor"`: the editor state without `panel`, `busy`, `error`, `result`, `typeMenu`, `aiHelp`, `sugg`, `cats`.
- A draft is never played: no "Use" button, skipped at startup, refused by `loadSet` and by `PUT /api/settings/set`.
- No picture downloads and no clip cutting for drafts.
- Surprise me is not drafted.
- "Keep at least one question set" counts finished sets only.
- Code comments: short one-liners like the existing ones, no reasoning in comments (CLAUDE.md).
- No README changes.
- Tests and checks never write into the real `question-sets/` folder, and never use the page's local-save path (`saveSetLocally`, `deleteSetLocally`, `showDirectoryPicker`, downloads). The user's uncommitted `question-sets/jim-test/` and `question-sets/index.js` change must stay untouched and uncommitted.
- Test command: `python3 -m unittest discover -s tests` (193 OK, 1 skipped before this plan). Page parse check: `node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const js=h.slice(h.lastIndexOf('<script>')+8,h.lastIndexOf('</script>'));new Function(js);console.log('ok')"`.

## Review Focus

1. Two edits close together before the first draft write returns: only one draft folder is created (the second write waits and goes to the id the first returned). Pinned in Task 3's checks.
2. Finishing a draft whose name's folder is already taken by another set: the other set is untouched; the finished set keeps a free id. Pinned by `test_finish_draft_keeps_id_when_name_folder_is_taken` (Task 2).
3. `settings.js` or the browser's last set pointing at a draft (for example after a clone): startup plays a finished set instead. Pinned in Task 4's checks.
4. Only one finished set plus some drafts: deleting a draft works, deleting the last finished set is refused. Pinned by `test_delete_counts_finished_sets_only` (Task 2).
5. Renaming or deleting-with-history an old finished set keeps its suggestions and stays finished. Pinned by `test_rename_keeps_suggestions_and_finished` (Task 1).

---

### Task 1: Drafts in the store

**Files:**
- Modify: `quiz-server.py` (`validate_set` area ~84-130, `Store` ~337-450)
- Test: `tests/test_quiz_server.py` (`StoreTests`)

**Interfaces:**
- Produces:
  - `validate_draft(data) -> list[str]` — problems; empty means a usable draft.
  - `clean_draft(data) -> dict` — `{"name", "draft": True, "categories", "editor", "suggestions"}`.
  - `clean_suggestions(value) -> list` — list of `{"name": str, "list": list, "hidden": list, "steer": str}` (non-dicts and entries without a string name dropped; at most `MAX_CATS` entries; `list`/`hidden` at most 200 items each and only dict items).
  - `clean_set(data)` now also writes `"draft": False` and `"suggestions"` (when the input has any).
  - `Store.read_set(sid) -> dict | None` — any set file (finished must pass `validate_set`, draft must pass `validate_draft`).
  - `Store.get_set(sid) -> dict | None` — finished sets only (unchanged meaning: playable).
  - `Store.get_draft(sid) -> dict | None` — drafts only.
  - `Store.save_draft(data, sid=None) -> str` — writes a draft and the index; returns the id.
  - `Store.list_sets()` entries for drafts carry `"draft": True` and no `songs`/`pictures`.
  - `Store.rename(sid, name)` and `Store.delete(sid, keep=False)` work on drafts (drafts are always removed for good, never kept).

- [ ] **Step 1: Write the failing tests** in `StoreTests`:

```python
def draft(name="", cats=None):
    return {"name": name, "draft": True, "categories": cats if cats is not None else [{"name": "Cat", "qs": [{"q": "", "a": ""}]}],
            "editor": {"step": "questions", "group": "Family", "panel": {"x": 1}}, "suggestions": [{"name": "Cat", "list": [{"q": "Q", "a": "A", "points": 100}], "hidden": [], "steer": "easy"}]}

def test_draft_without_name_is_saved_as_unfinished_set(self):
    sid = self.store.save_draft(draft())
    self.assertEqual(sid, "unfinished-set")
    self.assertEqual(self.store.save_draft(draft()), "unfinished-set-2")
    data = self.store.get_draft(sid)
    self.assertIs(data["draft"], True)
    self.assertEqual(data["editor"]["group"], "Family")
    self.assertNotIn("panel", data["editor"])
    self.assertEqual(data["suggestions"][0]["steer"], "easy")
    self.assertIsNone(self.store.get_set(sid))

def test_draft_rejects_too_many_categories_or_questions(self):
    self.assertTrue(qs.validate_draft(draft(cats=[{"name": "", "qs": []}] * 13)))
    self.assertTrue(qs.validate_draft(draft(cats=[{"name": "C", "qs": [{"a": ""}] * 6}])))
    self.assertFalse(qs.validate_draft(draft(cats=[])))
    self.assertTrue(qs.validate_draft({"draft": True, "name": 5, "categories": []}))

def test_drafts_are_listed_with_the_draft_mark(self):
    self.store.save_set(sample_set("Done"))
    self.store.save_draft(draft("Half"))
    listed = {s["name"]: s for s in self.store.list_sets()}
    self.assertIs(listed["Half"]["draft"], True)
    self.assertNotIn("draft", listed["Done"])
    self.assertIn('"draft": true', (self.dir / "index.js").read_text())

def test_finished_sets_are_marked_and_keep_suggestions(self):
    data = sample_set("Done")
    data["suggestions"] = [{"name": "Cat 0", "list": [], "hidden": [{"q": "x", "a": "y"}], "steer": ""}]
    sid = self.store.save_set(data)
    saved = self.store.get_set(sid)
    self.assertIs(saved["draft"], False)
    self.assertEqual(saved["suggestions"][0]["hidden"][0]["a"], "y")

def test_old_sets_without_draft_mark_are_finished(self):
    sid = self.store.save_set(sample_set("Old"))
    path = self.dir / sid / "set.js"
    path.write_text(path.read_text().replace('"draft": false,', ""))
    self.assertIsNotNone(self.store.get_set(sid))
    self.assertNotIn("draft", next(s for s in self.store.list_sets() if s["id"] == sid))

def test_rename_keeps_suggestions_and_finished(self):
    data = sample_set("Done")
    data["suggestions"] = [{"name": "Cat 0", "list": [], "hidden": [], "steer": "kids"}]
    sid = self.store.save_set(data)
    self.store.rename(sid, "Renamed")
    saved = self.store.get_set(sid)
    self.assertEqual((saved["name"], saved["draft"], saved["suggestions"][0]["steer"]), ("Renamed", False, "kids"))

def test_rename_and_delete_drafts(self):
    self.store.save_set(sample_set("Done"))
    sid = self.store.save_draft(draft("Half"))
    self.store.rename(sid, "Half 2")
    self.assertEqual(self.store.get_draft(sid)["name"], "Half 2")
    self.store.delete(sid, keep=True)
    self.assertFalse((self.dir / sid).exists())
```

- [ ] **Step 2: Run them to see them fail**

Run: `python3 -m unittest tests.test_quiz_server.StoreTests -v`
Expected: the new tests fail with `AttributeError` (`save_draft`, `validate_draft`) or assertion errors.

- [ ] **Step 3: Implement** in `quiz-server.py`:
  - `validate_draft`: `data` a dict with `draft` true; `name` a string (may be empty); `categories` a list of at most `MAX_CATS`; each category a dict whose `name` is a string, `type` missing/empty or in `TYPES`, `qs` a list of at most 5 dicts. `editor` missing or a dict; `suggestions` missing or a list.
  - `clean_draft`: name stripped; each category through the same fields `clean_set` keeps, with questions through a tolerant variant of `clean_question` (missing `q`/`a` become `""`); `editor` with the passing keys from Global Constraints removed; `suggestions` through `clean_suggestions`.
  - `clean_set` adds `"draft": False` after `"name"` and `"suggestions"` when `clean_suggestions(data.get("suggestions"))` is non-empty.
  - `Store`: `read_set` parses like today's `get_set` then picks the check by `data.get("draft") is True`; `get_set` returns `read_set` only for finished sets; `get_draft` only for drafts; `save_draft` validates (400 `ApiError` "The draft is not valid: …"), picks a new id from `slugify(name)` or `unfinished-set` when the name is empty, avoiding taken folders and `RESERVED`, writes the same `window.QUIZ_SETS` wrapper and the index; `list_sets` uses `read_set` and adds `"draft": True` for drafts; `rename` and `delete` use `read_set` and route drafts to `save_draft`/`rmtree` (a draft is never kept).
  - `Store.delete`'s "Keep at least one question set." check counts only finished sets, and applies only when deleting a finished set.

- [ ] **Step 4: Run the tests**

Run: `python3 -m unittest discover -s tests`
Expected: all pass (old tests included).

- [ ] **Step 5: Commit**

```bash
git add quiz-server.py tests/test_quiz_server.py
git commit -m "Store unfinished question sets as draft files"
```

### Task 2: Saving, finishing and using drafts over the helper

**Files:**
- Modify: `quiz-server.py` (`App.save_set` ~1311, `App.set_active_set` ~1784, `App.delete_set` ~1901, `Handler._api` sets routes ~1980)
- Test: `tests/test_quiz_server.py` (`StoreTests` or a new `DraftAppTests` using `qs.App(tmpdir)`, and `HttpTests`)

**Interfaces:**
- Consumes: Task 1's `Store.save_draft`, `get_draft`, `read_set`, `clean_draft`.
- Produces:
  - `POST /api/sets` and `PUT /api/sets/<id>` with `"draft": true` in the body → `App.save_set` saves a draft → `{"id": sid}`. No clips, no pictures.
  - Same routes without `draft: true` → today's full save. When `<id>` is a draft, it is finished: full checks (a failing check leaves the draft file unchanged), then the folder moves to `slugify(name)` (with `-set` for `RESERVED`) if that folder doesn't exist, else the draft id is kept; then clips and pictures as for a new set. Returns `{"id": new_id, "set": saved, "note"?}`.
  - `GET /api/sets/<id>` returns `Store.read_set` (drafts too).
  - `PUT /api/settings/set` with a draft id → 400 "That question set isn't finished yet."
  - `PUT /api/sets/<id>` with `draft: true` on a finished set → 400 "That question set is already finished." (a finished set never goes back to draft).

- [ ] **Step 1: Write the failing tests:**

```python
def test_finish_draft_moves_it_to_its_name(self):          # App-level, tmp root
    sid = self.app.save_set({**draft_body(""), "draft": True})["id"]
    out = self.app.save_set({**sample_set("Office Party"), "suggestions": []}, sid)
    self.assertEqual(out["id"], "office-party")
    self.assertFalse((self.app.store.root / sid).exists())
    self.assertIs(self.app.store.get_set("office-party")["draft"], False)

def test_finish_draft_keeps_id_when_name_folder_is_taken(self):
    self.app.save_set(sample_set("Office Party"))
    before = (self.app.store.root / "office-party" / "set.js").read_text()
    sid = self.app.save_set({**draft_body("Office Party"), "draft": True})["id"]
    out = self.app.save_set(sample_set("Office Party"), sid)
    self.assertEqual(out["id"], sid)
    self.assertEqual((self.app.store.root / "office-party" / "set.js").read_text(), before)

def test_finishing_an_incomplete_draft_leaves_it_a_draft(self):
    sid = self.app.save_set({**draft_body("Half"), "draft": True})["id"]
    with self.assertRaises(qs.ApiError):
        self.app.save_set({"name": "Half", "categories": []}, sid)
    self.assertIsNotNone(self.app.store.get_draft(sid))

def test_finished_set_cannot_become_a_draft(self):
    sid = self.app.save_set(sample_set("Done"))["id"]
    with self.assertRaises(qs.ApiError):
        self.app.save_set({**draft_body("Done"), "draft": True}, sid)

def test_draft_cannot_be_the_active_set(self):
    sid = self.app.save_set({**draft_body("Half"), "draft": True})["id"]
    with self.assertRaises(qs.ApiError):
        self.app.set_active_set({"set": sid})

def test_delete_counts_finished_sets_only(self):
    done = self.app.save_set(sample_set("Done"))["id"]
    sid = self.app.save_set({**draft_body("Half"), "draft": True})["id"]
    with self.assertRaises(qs.ApiError):
        self.app.delete_set(done)
    self.assertEqual(self.app.delete_set(sid), {"ok": True, "kept": False})

# HttpTests
def test_draft_over_http(self):
    status, out = self.call("POST", "/api/sets", {**draft_body("Http Draft"), "draft": True})
    self.assertEqual(status, 200)
    status, data = self.call("GET", f"/api/sets/{out['id']}")
    self.assertIs(data["draft"], True)
    status, _ = self.call("PUT", "/api/settings/set", {"set": out["id"]})
    self.assertEqual(status, 400)
```

`draft_body(name)` is the `draft()` helper from Task 1 without the `draft` key, shared at module level.

- [ ] **Step 2: Run them to see them fail**

Run: `python3 -m unittest discover -s tests`
Expected: the new tests fail.

- [ ] **Step 3: Implement** the Produces list above in `App.save_set` (branch on `data.get("draft") is True` first; for a finished save, look up `self.store.get_draft(sid)` to know it is a finish, and pass `before=None` to the clip/picture owners), `set_active_set` (use `get_set`, and a separate message when `get_draft` finds it), and the GET route (`read_set`). `App.delete_set` keeps using `played_sets` for finished sets; drafts go straight to removal.

- [ ] **Step 4: Run the tests**

Run: `python3 -m unittest discover -s tests`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add quiz-server.py tests/test_quiz_server.py
git commit -m "Save, finish and refuse to play drafts over the helper"
```

### Task 3: The editor writes drafts to files

**Files:**
- Modify: `index.html` (`DRAFT_KEY`/`keepEditor`/`continueDraft` ~2379-2420, `newEditor` ~1544, `'ed-open'`/`'draft-continue'`/`'draft-discard'` ~3396-3402, `'ed-save'` ~3690-3720, `settleInterrupted` ~5270, `boot` ~5288)

**Interfaces:**
- Consumes: Task 2's routes.
- Produces (used by Task 4):
  - Editor fields `ED.draftId` (file id or `null`) and `ED.draftKey` (browser copy key suffix, made once per new set, e.g. `Date.now().toString(36)`).
  - `PENDING_PREFIX = 'dinnerQuiz.draft.'`; browser copies stored at `PENDING_PREFIX + draftKey` as `{ id: draftId|null, body, saved }` where `body` is the draft request body.
  - `draftBody(ed) -> { draft: true, name, categories, editor, suggestions }` (`categories: ed.cats || []`, `editor` = ED without the passing keys, `suggestions` like `suggToStore()` for `ed`).
  - `pendingDrafts() -> [{ key, id, body, saved }]`.
  - `async flushDrafts()` — writes every browser copy to the helper (`PUT sets/<id>` when it has an id, else `POST sets`) and removes the copy on success; also moves the old `dinnerQuiz.draft` value into a browser copy first.
  - `async continueDraft(id, key)` — opens a draft from its browser copy (when one matches `key`, or has `id`) else from its file (`loadScript('question-sets/<id>/set.js')`, `window.QUIZ_SETS[id]`), via `upgradeEditor` as today.
  - `async deleteDraft(id, key)`.

- [ ] **Step 1: Implement draft writing.** `keepEditor` keeps its 300 ms wait and its rule for when there is something to keep; for a new set it now stores the browser copy, then, if `HELPER`, sends the draft: one request at a time (`DRAFTW = { run: null, again: false }`, the same run/again pattern as `autosave`), so a change made while a `POST` is out waits and is then sent with `PUT` to the returned id. After a successful write, set `ed.draftId` and drop the browser copy only if no newer change was made meanwhile. Write failures keep the browser copy and say nothing on screen.
- [ ] **Step 2: Implement opening and starting.** `'ed-open'` starts a new editor with a fresh `draftKey` and no confirm. `continueDraft(id, key)` as above; the editor gets `draftId`/`draftKey` back. `boot` calls `flushDrafts()` once `HELPER` is confirmed.
- [ ] **Step 3: Implement finishing.** `'ed-save'` for a new set sends `PUT sets/<draftId>` (or `POST sets` when there is no draft file yet) with `{ name, categories, suggestions }` and no `draft`; on success removes the browser copy and uses the returned id. Without the helper the current local path stays as it is. `settleInterrupted` matches a finished set (index entry without `draft`) of that name, as today, and drops the browser copy.
- [ ] **Step 4: Check it in the preview** (server `static` from `.claude/launch.json`, port 8777) with `/api/` stubbed in the page (e.g. a `window.fetch` wrapper in `javascript_tool` that answers `status`, `sets` and records request bodies; nothing reaches `question-sets/`). Checks, each by reading recorded requests or `localStorage`:
  1. Typing a players' description, then two more changes within 1 s while the first `POST` is held unanswered: exactly one `POST`, then one `PUT` to the returned id.
  2. With `HELPER` false: a change leaves one `dinnerQuiz.draft.<key>` copy; "+ Set" then a change leaves two copies.
  3. Setting `HELPER` true and calling `flushDrafts()`: both copies are sent and removed; an old `dinnerQuiz.draft` value is sent too.
  4. Save set on a new set sends `PUT sets/<draftId>` without `draft`.
  Then the parse check and `python3 -m unittest discover -s tests`. Remove every stub and test key afterwards.
- [ ] **Step 5: Commit**

```bash
git add index.html
git commit -m "Write unfinished question sets to draft files"
```

### Task 4: Drafts in the list, never played, suggestions in finished files

**Files:**
- Modify: `index.html` (`draftRow`/`setsHtml` ~2783-2830, `'set-rename-save'`/`'set-delete-yes'` ~3808-3835, `loadSet` ~4130, `cleanSet` ~4150, `deleteSetLocally` ~4227, `boot` pick ~5304, `'set-edit'` ~3363, `autosave` ~1365, `'ed-trim'` ~3378)
- Modify: `.claude/skills/change-questions/SKILL.md` (Edit tool only; Bash can't write there)

**Interfaces:**
- Consumes: Task 3's `pendingDrafts`, `continueDraft(id, key)`, `deleteDraft(id, key)`, `draftBody`.

- [ ] **Step 1: List drafts.** `draftRow` becomes one 📝 row per draft: index entries with `draft: true`, plus browser copies whose id isn't in the index; a browser copy with an id in the index replaces that row's time and step. Each row: name (or "Unfinished question set"), "Left while …" and time as today, ▶ Continue, ✎ Rename, 🗑 Delete; no View, Use or Song clips. Newest first, above the finished sets. Finished rows skip index entries with `draft: true`.
- [ ] **Step 2: Rename and delete drafts.** Rename: with the helper, the existing `POST sets/<id>/rename`; without it (or for a browser-only draft), the name changes in the browser copy. Delete: confirm "Delete this unfinished question set?", then `deleteDraft` (helper `DELETE sets/<id>` when it has a file, and the browser copy). `deleteSetLocally`'s "Keep at least one question set." counts entries without `draft`.
- [ ] **Step 3: Never play a draft.** `loadSet` throws "That question set isn't finished yet." for `set.draft === true`. `boot`'s `known` also requires the index entry to have no `draft`. The delete handler's fallback set after deleting the playing set picks a finished one.
- [ ] **Step 4: Suggestions in finished files.** `'set-edit'` reads `set.suggestions` first and falls back to `readStore(suggKey(id))`. The bodies sent by `autosave`, `'ed-save'` and `'ed-trim'` include `suggestions: suggToStore()`. `cleanSet` keeps `suggestions` when given and writes `draft: false`. The browser copies under `suggKey` keep being written as today.
- [ ] **Step 5: Skill line.** In `.claude/skills/change-questions/SKILL.md`, next to the `question-sets/index.js` bullet (~line 93): sets whose file has `"draft": true` are the host's unfinished work: leave them, and their index entries, as they are.
- [ ] **Step 6: Check it in the preview** with the same kind of `/api/` stub and a stubbed `window.QUIZ_SET_INDEX` (nothing written to `question-sets/`):
  1. An index with one finished set and two drafts shows two 📝 rows (no Use) and one finished row.
  2. `loadSet` on a draft rejects with the message above; `boot`'s pick with `QUIZ_SETTINGS.set` set to a draft id chooses the finished set.
  3. Opening ✎ Edit on a finished set whose file has `suggestions` shows them in the tabs; the next auto-save body carries `suggestions`.
  4. Deleting the last finished set while drafts exist is refused; deleting a draft sends `DELETE sets/<id>`.
  Then the parse check and `python3 -m unittest discover -s tests`. Remove every stub afterwards.
- [ ] **Step 7: Commit**

```bash
git add index.html .claude/skills/change-questions/SKILL.md
git commit -m "List drafts, never play them, and keep suggestions in set files"
```
