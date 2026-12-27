# Picture plumbing and movie stills Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the shared picture handling every picture category needs, and the first picture type with it: Movie still (a frame from a film; teams name the film), with stills from TMDB and Claude's web search as the fallback.

**Architecture:** Step 3 of the design's build order. Picture questions carry `img` (a link while editing, a file in the set's folder once saved). The helper finds candidate pictures (TMDB for stills; Claude with web tools otherwise), checks and caches them, and serves them to the page; on save it downloads the chosen ones into the category's folder, resized with `sips`. The page shows them on the game screens and gives the editor a picture panel, thumbnails, automatic first picks with a "check" badge, and on-demand pictures for suggestions. Logos, zoomed photos and silhouettes (steps 4–6) reuse all of this and add only their own tool.

**Tech Stack:** `index.html` (single page, inline JS/CSS), `quiz-server.py` (Python 3 standard library, macOS `sips`), `unittest` tests in `tests/`, browser preview for page checks.

**Spec:** `docs/superpowers/specs/2026-12-27-picture-and-theme-categories-design.md` (step 3 of "Build order"; sections Types, Data in a set, Finding pictures, Suggestions, Editor tools, Saving, Game screens, TMDB key, Questions nobody has checked yet).

## Global Constraints

- New type value: `still`, label `🎬 Movie still`. Picture types are `logo`, `zoom`, `still`, `figure`; this plan adds only `still` to the lists users can pick, but every check about pictures uses one constant `PICTURE_TYPES = ("logo", "zoom", "still", "figure")` (helper) / `isPictures(cat)` (page), so later plans only add labels and tools.
- Picture question: `a` (answer only, "pure answer" rule), optional `q` (default prompt for stills: `Which film is this?`), optional `h` (for stills: the year), and `img`: `{ url, file?, was?, checked?, crop?, cover? }` (`crop`/`cover` belong to later plans; keep them through cleaning if present but don't use them).
- The category's picture folder is in `media`, like `clips` for songs: `question-sets/<set>/<category folder>/<points>.<ext>`.
- Saved pictures: longest side at most 2560 px (`sips -Z 2560`); stills saved as JPEG.
- The TMDB key lives in `tmdb-key.txt` in the project folder, added to `.gitignore`; never logged, never sent to the page.
- Text suggestions must stay as fast as today; pictures load afterwards, only for the open difficulty tab, at most 2 searches at a time.
- Without the helper, picture categories still play from their saved files; finding and saving pictures needs the helper.
- Code comments: short one-line descriptions only (project rule).
- Tests: `python3 -m unittest discover -s tests`; page checks in the `static` preview with a stubbed helper (no network in the sandbox).

## Review Focus

1. A chosen picture whose link is dead at save time: the previous file stays (`was`), and the save note names the question. Test in Task 1.
2. No TMDB key, or TMDB has nothing for the film: Claude's web search is used instead, and the editor says how to add a key. Tests in Task 2; page check in Task 4.
3. A link that isn't a picture (an HTML page, a tiny icon): it never becomes a candidate. Test in Task 2.
4. The host switches difficulty tabs quickly: picture searches for the old tab stop being queued, and no more than 2 run at once. Check in Task 4.
5. A page reload while a picture search runs: the search runs again after the reload (reload restore). Check in Task 4.

---

### Task 1: Pictures in the helper's data and saving

**Files:**
- Modify: `quiz-server.py` (`TYPES`, `validate_set`, `clean_set`, `clean_question`, new `clean_img`, new `save_media`, `App.save_set`, `list_sets`)
- Test: `tests/test_quiz_server.py`

**Interfaces:**
- Produces:
  - `PICTURE_TYPES = ("logo", "zoom", "still", "figure")`; `TYPES` gains them.
  - `clean_img(img) -> dict | None`: keeps `url` (http/https), `file`/`was` matching `[0-9]+\.(jpg|png)`, `checked` (true only), `crop` (dict of 4 numbers 0–1), `cover` (list of such dicts, at most 8).
  - `clean_set` keeps a picture category's `media` folder name (same rule as `clips`); `clean_question` keeps `q` (optional) and `img` for picture types.
  - `IMAGE_CACHE = Path(tempfile.gettempdir()) / "quiz-helper" / "images"`; `cached_image(url) -> Path` downloads once (via `fetch`), checks it is an image (JPEG/PNG/WebP/GIF magic bytes, at least 8 KB) and returns the cached file; raises `ApiError(502, "That picture couldn't be loaded.")` otherwise.
  - `save_picture(src: Path, out: Path, kind) -> None`: `sips -Z 2560` and convert to JPEG (PNG for `figure`).
  - `App.save_media(sid) -> list[str]`: like `save_clips` — per picture category a folder named after the category slug, files `<points>.jpg`; keeps unchanged files (ownership check like `clip_owners`, keyed by answer), cuts new ones from `img.url`, falls back to `was` on failure; removes stale files and folders; returns the answers that have no picture. `App.save_set` runs it after `save_clips` and adds its names to the note ("No picture could be saved for …"). Questions without `img.checked` are listed in the note as "Pictures not checked yet: …".

- [ ] **Step 1: Write the failing tests**

```python
def test_a_still_category_saves_its_pictures(self):
    data = sample_set("Films")
    data["categories"][1] = {"name": "Movie stills", "type": "still",
                             "qs": [{"a": f"Film {i}", "img": {"url": f"https://image.tmdb.org/t/p/original/f{i}.jpg", "checked": True}} for i in range(5)]}
    sid = self.app.save_set(data)["id"]
    cat = self.app.store.get_set(sid)["categories"][1]
    self.assertEqual(cat["media"], "movie-stills")
    self.assertEqual([q["img"]["file"] for q in cat["qs"]], ["200.jpg", "400.jpg", "600.jpg", "800.jpg", "1000.jpg"])
    self.assertTrue((self.dir / "question-sets" / sid / "movie-stills" / "200.jpg").read_bytes().startswith(b"\xff\xd8"))

def test_a_dead_picture_link_keeps_the_old_file(self):
    # save once, then point question 0 at a link the stubbed fetch refuses, with was = its file
    ...  # assert the old bytes are still in 200.jpg and the note names "Film 0"

def test_unchecked_pictures_are_named_in_the_note(self):
    # one question without checked
    ...  # assert "Pictures not checked yet: Film 3" in out["note"]

def test_not_a_picture_is_refused(self):
    # stubbed fetch returns b"<html>..." for the url
    with self.assertRaises(qs.ApiError):
        qs.cached_image("https://example.com/page.html")

def test_removing_a_still_category_removes_its_pictures(self):
    ...  # save with a still category, save again without it, assert its folder is gone
```

Test setup: stub `qs.fetch` at module level (next to the existing `find_preview`/`preview_wav` stubs) to return a small real JPEG for `https://image.tmdb.org/...` URLs (make one with `sips` from a generated PNG once per test run, or embed a minimal valid JPEG as bytes), `b"<html>"` for `.html`, and to raise `ApiError` for URLs containing `dead`.

- [ ] **Step 2: Run them to verify they fail**

Run: `python3 -m unittest tests.test_quiz_server -k picture -v` (and `-k still`)
Expected: FAIL (`still` rejected; `cached_image`/`save_media` not defined).

- [ ] **Step 3: Implement** the interfaces above. `save_media` mirrors `save_clips`' two passes (read kept and `was` files first, then write), so a renamed category can take another's folder safely.

- [ ] **Step 4: Run the whole suite**

Run: `python3 -m unittest discover -s tests`
Expected: OK.

---

### Task 2: Finding pictures, the proxy and the TMDB key

**Files:**
- Modify: `quiz-server.py` (new functions, `App.status`, routes in `Handler._api`), `.gitignore`, `tests/fake_claude.py`
- Test: `tests/test_quiz_server.py`

**Interfaces:**
- Consumes: Task 1's `cached_image`, `PICTURE_TYPES`.
- Produces:
  - `TMDB_KEY_FILE = ROOT / "tmdb-key.txt"`; `App.tmdb_key() -> str` ("" when missing); `App.set_tmdb_key(key: str) -> dict` writes it (strips, refuses empty or over 500 chars) and returns `{"ok": True}`; `App.status()` adds `"tmdb": bool`.
  - `tmdb_stills(key, title, year=None) -> list[str]`: `GET https://api.themoviedb.org/3/search/movie?query=…&year=…`, first result's `GET /3/movie/{id}/images?include_image_language=null`, backdrops sorted by width descending, as `https://image.tmdb.org/t/p/w1280<file_path>`, at most 12. A key starting with `eyJ` is sent as `Authorization: Bearer <key>`, any other as `api_key=<key>`. `fetch` gains an optional `headers` argument for this.
  - `App.find_images(req) -> dict`: `req = {type, a, h?, skip?: [urls]}`; for `still` with a key, TMDB first; if that gives fewer than 3 candidates (or no key), asks Claude (`run_claude` with tools `["WebSearch", "WebFetch"]`, model sonnet, effort low, timeout 180) for direct picture links: for stills, real frames from the film without titles or text (sites such as FILMGRAB). Every candidate goes through `cached_image`; failures are skipped; `skip` URLs are left out. Returns `{"images": [url, …up to 6], "source": "tmdb" | "web"}`; raises `ApiError(502, "No pictures found. Try again or paste a link.")` when none pass.
  - Routes: `POST /api/images/find` → `find_images`; `GET /api/images/file?url=` → the cached file (served like the preview audio route, with the right image content type); `PUT /api/tmdb-key` → `set_tmdb_key`.
  - `.gitignore` gains `tmdb-key.txt`.

- [ ] **Step 1: Write the failing tests**

```python
def test_stills_come_from_tmdb_with_a_key(self):
    # stub qs.fetch: search returns {"results": [{"id": 7}]}, images returns two backdrops (widths 1920, 3840)
    self.app.set_tmdb_key("eyJ.test")
    out = self.app.find_images({"type": "still", "a": "Jaws", "h": "1975"})
    self.assertEqual(out["source"], "tmdb")
    self.assertEqual(out["images"][0], "https://image.tmdb.org/t/p/w1280/big.jpg")
    # assert the Bearer header was sent and the year was in the search query

def test_without_a_key_claude_searches_the_web(self):
    out = self.app.find_images({"type": "still", "a": "Jaws"})
    self.assertEqual(out["source"], "web")  # fake_claude answers TASK: images with links the stubbed fetch serves as JPEG

def test_skipped_and_broken_links_are_left_out(self):
    ...  # fake links include one "dead" and one in skip; assert neither is returned

def test_the_key_is_kept_out_of_git_and_status_tells_if_it_is_set(self):
    self.assertFalse(self.app.status()["tmdb"])
    self.app.set_tmdb_key("abc123")
    self.assertTrue(self.app.status()["tmdb"])
    self.assertIn("tmdb-key.txt", (qs.ROOT / ".gitignore").read_text())

def test_the_picture_route_serves_the_cached_file(self):
    ...  # like test_preview_audio_route_gives_the_wav, for /api/images/file?url=
```

`fake_claude.py` gains a branch for `"TASK: images"` returning `{"images": [ ... ]}` with URLs the stubbed fetch serves. Tests set `TMDB_KEY_FILE` to a temporary path.

- [ ] **Step 2: Run them to verify they fail**

Run: `python3 -m unittest tests.test_quiz_server -k "tmdb or images or picture" -v`
Expected: FAIL (functions not defined).

- [ ] **Step 3: Implement** the interfaces above. The web prompt asks for JSON `{"images": ["https://…", …]}` only, at most 10 links, direct image files (not pages).

- [ ] **Step 4: Run the whole suite**

Run: `python3 -m unittest discover -s tests`
Expected: OK.

---

### Task 3: Pictures on the game screens

**Files:**
- Modify: `index.html` (`CAT_TYPES`, `typeBadge`, new `isPictures`, `cleanSet`/`cleanImg`, `validCats`, `renderOverlay` question and answer steps, history view, rules PDF, CSS)

**Interfaces:**
- Consumes: the `img` data from Task 1.
- Produces:
  - `isPictures(cat) -> boolean`; `PICTURE_PROMPTS = { still: 'Which film is this?' }`.
  - `pictureSrc(cat, q, setId) -> string`: `question-sets/<setId>/<cat.media>/<img.file>` when saved, else `/api/images/file?url=…` (helper) or the raw `img.url`.
  - `cleanImg(img)` in the page, matching the helper's `clean_img`.
  - `CAT_TYPES` gains `['still', '🎬 Movie still']`; `typeBadge('still')` is `🎬 movie stills`.

- [ ] **Step 1: Implement**
  - Question screen: the prompt (`q` or the type's default) above the picture, which fills the space down to the timer (`object-fit: contain`, no cropping), and the timer as usual. Answer screen: the same picture smaller, the answer and hint below, as for other questions.
  - A picture question without a picture shows the prompt only, with a muted "No picture" in its place.
  - History view and history PDF: `🎬 <answer>` like songs show `🎵 <song>`.
  - Rules PDF bullet: **Movie stills:** a frame from a film. Name the film.
  - `validCats`: picture questions need `a` only (`q` optional).

- [ ] **Step 2: Verify in the preview (stubbed helper)**
  - A set with a still category whose questions have saved files plays: the question screen shows the picture at full height without overlap at 1920×1080 and on a 2560×1440 window; the answer screen shows picture, answer and year.
  - A question with an unsaved `img.url` shows through `/api/images/file` (stubbed).
  - Songs, themes, closest-wins and normal categories look exactly as before.

---

### Task 4: Picture tools in the editor and the TMDB key popup

**Files:**
- Modify: `index.html` (`btHtml` rows and suggestions, side panel kind `picture`, new `fillPictures`, suggestion pictures, `mergeSavedClips` sibling, settings menu, new popup, `uiSnapshot`/`restoreUi`, CSS)

**Interfaces:**
- Consumes: Task 2's routes, Task 3's `isPictures`/`pictureSrc`.
- Produces:
  - Row of a picture question: a thumbnail (the picture or a placeholder), the answer and hint, a `check` badge when `!img.checked`, and ✎ opening panel `{ kind: 'picture', c, r }`.
  - Picture panel: the chosen picture large; candidates in a grid (from `POST images/find`, kept on the question as editor-only `imgs`, not saved); ↻ More (sends shown ones as `skip`); a field to paste a picture link, checked by loading it through `GET images/file?url=` (the helper caches it and refuses anything that isn't a picture, so an error there shows "That link isn't a picture."); clicking a candidate sets `img = { url, checked: true }` (keeping `was` from an old `file`); opening the panel sets `checked: true`. When the source was `web` and there is no TMDB key, the panel shows "Stills come from TMDB once you add its key in ⚙️ → 🔑 TMDB key."
  - `fillPictures()`: like `fillClips`, one question at a time, gives each picture question without `img` its first candidate (`checked` left false).
  - Suggestions: for the open difficulty tab only, each suggestion without `imgs` gets a search, at most 2 at a time, newest tab first; switching tabs drops the queued ones for the old tab. Suggestion rows show the first candidate as a thumbnail; picking a suggestion keeps its `img`/`imgs`.
  - `mergeSavedMedia(ed, saved)`: after an autosave, copies saved `img.file` back by answer, like `mergeSavedClips` (helper's PUT already returns the saved set).
  - ⚙️ menu item `🔑 TMDB key` (helper only) opening a popup: a password-type field, "Save key", a link to themoviedb.org's API settings page, and the note "The key is kept in tmdb-key.txt on this computer." It calls `PUT /api/tmdb-key` and refreshes the status.
  - Reload restore: a picture panel or a suggestion search in progress comes back and searches again (like song searches).

- [ ] **Step 1: Implement** the above.

- [ ] **Step 2: Verify in the preview (stubbed helper)**
  - Add a Movie still category to a saved set; its rows get first pictures one by one with `check` badges; opening a row's panel shows candidates, ↻ More adds new ones, choosing one replaces the picture and the badge goes away.
  - The suggestions tab shows thumbnails as they arrive; switching tabs quickly never runs more than 2 searches and stops the old tab's queue.
  - A pasted link that isn't a picture shows an error; a picture link is accepted.
  - The TMDB key popup saves (stubbed PUT), and the status says a key is set.
  - Reload with the picture panel open: it comes back and its search runs again.

---

### Task 5: Claude suggests movie stills

**Files:**
- Modify: `quiz-server.py` (`_suggest`, `ai_alternatives`, `ai_categories`, `question_shape`, `ai_surprise`), `.claude/skills/change-questions/SKILL.md` (Edit tool only)
- Test: `tests/test_quiz_server.py`

**Interfaces:**
- Produces: still suggestions with `a` (the film's title only), `h` (the year), and no `q`; picture types pass the option filters like clip types; category ideas without instructions may include up to 2 `still` ideas (together with themes, at most 3 typed ideas in total); Surprise me leaves stills out unless asked.

- [ ] **Step 1: Write the failing tests**

```python
def test_still_suggestions_are_titles_with_the_year(self):
    self.app._ask = lambda task, body, shape, quality=None: {"options": [{"a": "Jaws", "h": "1975", "points": 200}]}
    out = self.app.ai_suggestions({"category": {"name": "Films", "type": "still"}, "count": 1, "points": 200})["options"][0]
    self.assertEqual((out["a"], out["h"]), ("Jaws", "1975"))
    self.assertNotIn("q", out)

def test_category_ideas_keep_at_most_three_typed_ideas(self):
    # Claude returns 3 still and 2 theme ideas among 20; at most 3 typed ideas survive
    ...
```

- [ ] **Step 2: Run them to verify they fail**

Run: `python3 -m unittest tests.test_quiz_server -k still -v`
Expected: FAIL.

- [ ] **Step 3: Implement.** The still brief: films with a memorable, recognisable scene; well-known at 200, harder at 1000; the title as the answer and the year as the hint; no question text. The skill gets a Movie still bullet next to the theme tune one.

- [ ] **Step 4: Run the whole suite**

Run: `python3 -m unittest discover -s tests`
Expected: OK.
