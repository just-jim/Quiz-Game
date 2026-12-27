# Zoomed Photos and Surprise Types Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the Zoomed photo category type (players see a close-up of part of a photo and say what it shows; the answer screen shows the whole photo with that part outlined), with a free-shape crop tool and Claude-placed crops, and make Surprise me draw every category's type at random, filling its pictures itself.

**Architecture:** Step 5 of the design's build order, plus the host's 2026-12-28 changes. The helper finds photos of at least 600 px, asks Claude (which can look at a picture file) to place a crop or logo covers, draws Surprise types at random and fills Surprise picture categories before saving. The page gains the `zoom` type, a crop view of the shared `pictureFrame` that never blows a close-up up past a set factor, a crop tool in the picture panel (move, resize freely, zoom slider), and Claude-placed crops for automatic picks.

**Tech Stack:** `index.html` (single page, inline JS/CSS), `quiz-server.py` (Python 3 standard library), `unittest` tests in `tests/`, browser preview for page checks.

**Spec:** `docs/superpowers/specs/2026-12-27-picture-and-theme-categories-design.md` (step 5 of "Build order"; Types, Data in a set, Finding pictures, Suggestions, Editor tools → Zoomed photo, Saving, Game screens, Questions nobody has checked yet; and "Zoomed photos and Surprise me (host's changes, 2026-12-28)", which overrides the older Surprise me rule).

## Global Constraints

- New type value `zoom`, label `🔍 Zoomed photo`, badge `🔍 zoomed photos`, icon `🔍`, default prompt `What is this?`, editor fields `Answer` / `Host hint (optional)`. `PICTURE_TYPES` in the helper already lists `zoom`; in the page, adding `zoom` to `PICTURE_PROMPTS` turns on the shared picture paths.
- `img.crop`: one box `{x, y, w, h}`, fractions 0–1 of the picture, any shape (`clean_img`/`cleanImg` already keep it). Each side at least `CROP_MIN = 0.05`, neither side over `CROP_MAX = 0.8`, inside the picture. Fallback crop when nothing better is known: `{x: 0.375, y: 0.375, w: 0.25, h: 0.25}`.
- Question screen: only the crop, fitted inside the picture area but never shown larger than `ZOOM_UPSCALE = 3` times its own pixel size (measured in the page's 1080p reference pixels, so scaled with `--k`); a small photo gives a smaller close-up, centred. Answer screen: the whole photo with the crop outlined. No plate or covers for zoom.
- Zoom candidates need at least `ZOOM_MIN_SIDE = 600` pixels on their longer side. Zoomed photos are saved as JPEG; like logos, a failed new download never falls back to the old file.
- Claude-placed pictures: `POST /api/images/auto {type: "zoom" | "logo", url}` → `{crop}` for zoom (Claude chooses the shape and place that make the close-up interesting and challenging, not giving the answer away at once) or `{cover: [...]}` for logo (boxes over any lettering naming the brand). Runs `claude -p` with the `Read` tool on the cached picture file, model sonnet, effort low, timeout 180; the answer is cleaned with the same rules as `clean_img` and clamped to the crop limits.
- Surprise me type weights per category: questions (no type) 40, `music` 10, `theme` 10, `ballpark` 10, `still` 10, `logo` 10, `zoom` 10; at most one `ballpark` (a second draw becomes questions). The draws are given to Claude as the type of each category; when the host's extra instructions name category types, the instructions win.
- Surprise picture categories are filled by the helper before saving: per question the first good candidate (`msdb` for stills), plus a Claude-placed crop (zoom) or covers (logo); `checked` stays false so the save note lists them. A question with no picture found keeps none (the save note names it).
- Category ideas without instructions: at most 2 zoom ideas, and at most 3 typed picture/theme ideas (`theme`, `still`, `logo`, `zoom`) together.
- "Pure answer" rule: `a` is only what the photo shows; context goes in `h`.
- Mouse-only host; no instructions on the shared screen. No layout jumps. Code comments: short one-line descriptions only. Python standard library only. Skills under `.claude/skills` are edited with the Edit tool only.
- Tests: `python3 -m unittest discover -s tests`; page parse check `node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const js=h.slice(h.lastIndexOf('<script>')+8,h.lastIndexOf('</script>'));new Function(js);console.log('ok')"`; page checks in the `static` preview (port 8777) with `/api/` stubbed. Never leave files in `question-sets/`; never use the page's local-save path in checks (it downloads files).

## Review Focus

1. A 600×400 photo with a small crop: the close-up is shown at most 3× its pixel size, centred, not stretched to fill the screen; a 3000 px photo with a large crop fills the picture area without distortion. Check in Task 5.
2. Claude's crop answer is missing, malformed, covers the whole picture or lies outside it: it is clamped or replaced by the fallback crop; the question still gets a picture. Test in Task 2.
3. A Surprise set whose draw has picture categories, with some searches failing: the set is still saved, the failed questions are named in the note, and no single picture failure fails the whole Surprise. Test in Task 4.
4. The host picks another candidate after placing the crop: the crop resets for the new picture (Claude places a new one in the background; the fallback crop until it answers). Check in Task 6.
5. A question taken from a suggestion and then cropped: the suggestion's own picture isn't changed (no shared `img` object). Check in Task 6.

---

### Task 1: Zoomed photos in the helper's picture handling

**Files:**
- Modify: `quiz-server.py` (new `image_size`, `ZOOM_MIN_SIDE`, `find_images`, the picture route, the `save_media` fallback rule, `IMAGE_WANTS["zoom"]`)
- Test: `tests/test_quiz_server.py` (`PictureTests`)

**Interfaces:**
- Produces:
  - `image_size(raw: bytes) -> tuple[int, int] | None`: width and height from JPEG (SOF markers), PNG (IHDR), GIF (logical screen) or WebP (VP8/VP8L/VP8X) headers; `None` when unknown.
  - `ZOOM_MIN_SIDE = 600`. For `zoom`, `find_images` skips candidates whose known longer side is under it (unknown size: keep). `GET /api/images/file?url=…&type=zoom` refuses a known-small picture with `ApiError(422, "That picture is too small to zoom into. Pick a larger one.")`.
  - `NO_FALLBACK_TYPES = ("logo", "zoom")`: `save_media` keeps the `was` fallback only for other types.
  - `IMAGE_WANTS["zoom"]`: `a large, sharp photo of "{a}"{context}, with the subject filling most of the picture`.

- [ ] **Step 1: Write the failing tests**

```python
def test_image_size_reads_jpeg_and_png_headers(self):
    self.assertEqual(qs.image_size(STILL_JPEG), (96, 64))
    self.assertEqual(qs.image_size(make_png(800, 500)), (800, 500))  # zlib+struct helper, noisy, >= 8 KB
    self.assertIsNone(qs.image_size(b"not a picture"))

def test_zoom_candidates_smaller_than_600px_are_skipped(self):
    # fake_fetch serves make_png(800, 500) for https://img.example/a.jpg and the 96x64 STILL_JPEG for b and c
    out = self.app.find_images({"type": "zoom", "a": "Eiffel Tower"})
    self.assertEqual(out["images"], ["https://img.example/a.jpg"])

def test_a_small_pasted_zoom_link_is_refused(self):
    ...  # the picture route with type=zoom answers 422 "That picture is too small to zoom into. Pick a larger one."

def test_a_dead_zoom_link_drops_the_old_file(self):
    ...  # like test_a_dead_logo_link_drops_the_old_file, for "zoom"; img keeps its crop

def test_zoom_search_asks_for_a_large_photo_with_the_hint(self):
    ...  # stub run_claude; prompt contains 'a large, sharp photo of "Eiffel Tower" (Paris landmark)'
```

- [ ] **Step 2: Run them to verify they fail**

Run: `python3 -m unittest tests.test_quiz_server -k "zoom or image_size" -v`
Expected: FAIL.

- [ ] **Step 3: Implement** the interfaces above.

- [ ] **Step 4: Run the whole suite** — `python3 -m unittest discover -s tests` → OK.

- [ ] **Step 5: Commit**

```bash
git add quiz-server.py tests/test_quiz_server.py
git commit -m "Find photos for zoomed-photo categories and keep crops with their picture"
```

---

### Task 2: Claude places crops and logo covers

**Files:**
- Modify: `quiz-server.py` (new `CROP_MIN`, `CROP_MAX`, `FALLBACK_CROP`, `fit_crop`, `App.auto_picture`, route `POST images/auto`), `tests/fake_claude.py`
- Test: `tests/test_quiz_server.py`

**Interfaces:**
- Consumes: `cached_image(url) -> Path`, `clean_img`'s box rule (`_box`).
- Produces:
  - `CROP_MIN = 0.05`, `CROP_MAX = 0.8`, `FALLBACK_CROP = {"x": 0.375, "y": 0.375, "w": 0.25, "h": 0.25}`.
  - `fit_crop(box) -> dict`: clamps `w`/`h` to `[CROP_MIN, CROP_MAX]`, then `x`/`y` so the box stays inside 0–1; `FALLBACK_CROP` for anything `_box` rejects.
  - `App.auto_picture(req) -> dict`: `req = {type, url, a?}`; caches the picture, runs `claude -p` (prompt starting `TASK: crop` or `TASK: covers`, tools `["Read"]`, the cached file's absolute path in the prompt, model sonnet, effort low, timeout 180, `JSON_SYSTEM`). Zoom answer `{"crop": {x, y, w, h}}` → `{"crop": fit_crop(...)}`; logo answer `{"cover": [...]}` → `{"cover": [boxes kept by _box, at most 8]}`. On a Claude failure or a bad answer: `{"crop": FALLBACK_CROP}` / `{"cover": []}` (never an error, so automatic picks always get something). Other types → `ApiError(400, …)`.
  - Route `POST /api/images/auto` → `auto_picture`.
  - `fake_claude.py` answers `TASK: crop` with `{"crop": {"x": 0.2, "y": 0.3, "w": 0.15, "h": 0.4}}` and `TASK: covers` with `{"cover": [{"x": 0.1, "y": 0.7, "w": 0.8, "h": 0.2}]}`.

- [ ] **Step 1: Write the failing tests**

```python
def test_claude_places_a_zoom_crop(self):
    out = self.app.auto_picture({"type": "zoom", "url": "https://img.example/a.jpg", "a": "Eiffel Tower"})
    self.assertEqual(out, {"crop": {"x": 0.2, "y": 0.3, "w": 0.15, "h": 0.4}})

def test_a_bad_crop_answer_is_clamped_or_replaced(self):
    # stub run_claude: '{"crop": {"x": 0.9, "y": 0.9, "w": 1, "h": 0.01}}' → w 0.8, h 0.05, x 0.2, y 0.9 (inside 0–1)
    # stub run_claude: 'nonsense' → FALLBACK_CROP; run_claude raising ApiError → FALLBACK_CROP
    ...

def test_claude_places_logo_covers(self):
    out = self.app.auto_picture({"type": "logo", "url": "https://img.example/a.jpg"})
    self.assertEqual(out, {"cover": [{"x": 0.1, "y": 0.7, "w": 0.8, "h": 0.2}]})

def test_the_crop_prompt_points_claude_at_the_cached_file(self):
    ...  # the prompt contains the absolute path of cached_image(url) and run_claude got tools ["Read"]
```

- [ ] **Step 2: Run them to verify they fail** — `python3 -m unittest tests.test_quiz_server -k "crop or covers" -v` → FAIL.

- [ ] **Step 3: Implement** the interfaces. The crop prompt asks for the part of the photo that makes the close-up interesting and challenging but fair (recognisable with thought, not a blank area, not the whole subject), any shape, as fractions; the covers prompt asks for boxes over any letters or words that name the brand.

- [ ] **Step 4: Run the whole suite** → OK.

- [ ] **Step 5: Commit**

```bash
git add quiz-server.py tests/test_quiz_server.py tests/fake_claude.py
git commit -m "Let Claude place zoom crops and logo covers"
```

---

### Task 3: Claude suggests zoomed photos

**Files:**
- Modify: `quiz-server.py` (`IDEA_TYPES`, new `ZOOM_NOTE`, `ai_alternatives`, `_suggest`, `ai_categories`, `question_shape`), `.claude/skills/change-questions/SKILL.md` (Edit tool only)
- Test: `tests/test_quiz_server.py` (`ClaudeTests`)

**Interfaces:**
- Produces:
  - `IDEA_TYPES` gains `"zoom"`.
  - `ZOOM_NOTE`: subjects recognisable from a close-up of a photo (everyday objects, foods, animals, landmarks, famous artworks, textures), easy at 200 and harder at 1000; only what the photo shows as the answer; the hint gives context (for example "Paris landmark"); no question text. Added in `ai_alternatives` and `_suggest` like `LOGO_NOTE`.
  - `ai_categories` without a wish: up to 2 zoom ideas (`"type": "zoom"`); the typed-idea limit counts `theme`, `still`, `logo`, `zoom` together, at most 3. The shape string lists `zoom`.
  - `question_shape` lists `"zoom"` among the types and in "omit for …".
  - The skill gets a Zoomed photo bullet next to the Logos one and `zoom` in its wish line.

- [ ] **Step 1: Write the failing tests**

```python
def test_zoom_suggestions_are_answers_with_a_hint(self):
    ...  # like test_logo_suggestions_are_brand_names_with_a_hint: a "Eiffel Tower", h "Paris landmark", no q, "zoom" in the prompt body

def test_category_ideas_may_be_zoomed_photos(self):
    ...  # 3 zoom, 1 logo, 1 still among 20 without a wish → at most 2 zoom, at most 3 typed in total

def test_question_shape_offers_zoom(self):
    self.assertIn('"zoom"', qs.question_shape(6))
```

Change `test_category_instructions_give_only_types_the_page_offers` to use `"figure"`.

- [ ] **Step 2: Run them to verify they fail** — `python3 -m unittest tests.test_quiz_server -k zoom -v` → FAIL.

- [ ] **Step 3: Implement** the above.

- [ ] **Step 4: Run the whole suite** → OK.

- [ ] **Step 5: Commit**

```bash
git add quiz-server.py tests/test_quiz_server.py .claude/skills/change-questions/SKILL.md
git commit -m "Let Claude suggest zoomed-photo categories"
```

---

### Task 4: Surprise me draws its types and fills its pictures

**Files:**
- Modify: `quiz-server.py` (new `SURPRISE_WEIGHTS`, `surprise_types`, `App.fill_pictures`, `App.ai_surprise`), `.claude/skills/change-questions/SKILL.md` (Edit tool only: the surprise-mode leave-out rule becomes the random draw)
- Test: `tests/test_quiz_server.py`

**Interfaces:**
- Consumes: Task 2's `auto_picture`, `find_images`.
- Produces:
  - `SURPRISE_WEIGHTS = {None: 40, "music": 10, "theme": 10, "ballpark": 10, "still": 10, "logo": 10, "zoom": 10}`.
  - `surprise_types(count: int, rng=random) -> list[str | None]`: one weighted draw per category; a second `ballpark` becomes `None`.
  - `App.ai_surprise` draws the types, tells Claude the type of each category in order ("category 1: normal questions, category 2: song clips, …"; extra instructions that name types win), drops the old leave-out sentence, then runs `fill_pictures` on the result before `save_set`.
  - `App.fill_pictures(data) -> None`: for every picture question without `img`, `find_images({type, a, h})` (stills: `source: "msdb"`), takes the first link, and for zoom/logo adds `auto_picture`'s crop/cover; at most 3 questions at a time (`ThreadPoolExecutor(max_workers=3)`); a failure leaves that question without `img`. The save note then names it as usual.

- [ ] **Step 1: Write the failing tests**

```python
def test_surprise_types_follow_the_weights_and_allow_one_closest_wins(self):
    rng = random.Random(7)
    draws = [qs.surprise_types(8, rng) for _ in range(500)]
    flat = [t for d in draws for t in d]
    self.assertTrue(0.33 < flat.count(None) / len(flat) < 0.5)
    self.assertTrue(all(d.count("ballpark") <= 1 for d in draws))
    self.assertTrue({"music", "theme", "still", "logo", "zoom"} <= set(flat))

def test_surprise_tells_claude_each_categorys_type(self):
    # patch qs.surprise_types to return [None, "zoom", "logo", None, "music", None]; capture the body given to _ask
    ...  # body names "zoomed photo" for category 2 and "logo" for category 3; no "Leave out" sentence

def test_surprise_fills_its_picture_categories_before_saving(self):
    # _ask returns a set with a zoom and a logo category (5 questions each, no img); fake searches give links
    ...  # saved questions have img.url, zoom ones img.crop, logo ones img.cover, none has checked

def test_a_failed_surprise_picture_only_affects_that_question(self):
    ...  # one search raises ApiError → that question has no img, the set is saved, the note names it
```

- [ ] **Step 2: Run them to verify they fail** — `python3 -m unittest tests.test_quiz_server -k surprise -v` → FAIL.

- [ ] **Step 3: Implement** the above; edit the skill with the Edit tool (Surprise mode: types drawn at random, nothing left out on purpose).

- [ ] **Step 4: Run the whole suite** → OK.

- [ ] **Step 5: Commit**

```bash
git add quiz-server.py tests/test_quiz_server.py .claude/skills/change-questions/SKILL.md
git commit -m "Draw Surprise me's category types at random and fill its pictures"
```

---

### Task 5: Zoomed photos on the game screens

**Files:**
- Modify: `index.html` (`CAT_TYPES`, `typeBadge`, `PICTURE_PROMPTS`, `PICTURE_FIELDS`, `PICTURE_ICONS`, new `CROP_MIN`/`CROP_MAX`/`FALLBACK_CROP`/`ZOOM_UPSCALE`/`fitCrop`, `pictureFrame`, `pictureHtml`, rules PDF, CSS)

**Interfaces:**
- Produces:
  - `CAT_TYPES` gains `['zoom', '🔍 Zoomed photo']` (after Logos); `typeBadge('zoom')` is `🔍 zoomed photos`; `PICTURE_PROMPTS.zoom = 'What is this?'`; `PICTURE_FIELDS.zoom = ['Answer', 'Host hint (optional)']`; `PICTURE_ICONS.zoom = '🔍'`.
  - `CROP_MIN = 0.05`, `CROP_MAX = 0.8`, `FALLBACK_CROP = { x: 0.375, y: 0.375, w: 0.25, h: 0.25 }`, `ZOOM_UPSCALE = 3`; `fitCrop(box) -> box` with the same rule as the helper's `fit_crop`.
  - `pictureFrame` gains `crop` (show only that box: a frame with the crop's pixel aspect, `w * naturalWidth / (h * naturalHeight)`, fitted inside the box and no larger than `ZOOM_UPSCALE` × the crop's pixel size in 1080p reference pixels times the page's `--k` scale; the image sized `100 / w` % wide and offset by `-x / w`, `-y / h`; until the picture's size is known the image stays hidden) and `outline` (the crop drawn as an outline over the whole picture). It needs the natural size, so `picLoaded` also records `naturalWidth`/`naturalHeight` per src.
  - `pictureHtml` for `zoom`: question step `crop` (the question's `img.crop` or `FALLBACK_CROP`, through `fitCrop`); answer step `outline`.
  - Rules PDF bullet when a set has a zoom category: **Zoomed photos:** a close-up of part of a photo. Say what it shows.

- [ ] **Step 1: Implement** the above. Stills and logos look exactly as before.

- [ ] **Step 2: Parse check** — `ok`.

- [ ] **Step 3: Verify in the preview (stubbed helper)**
  - A wide 3000 px photo with a wide crop and a tall photo with a tall narrow crop: the question screen shows exactly the crop's part, undistorted, at 1920×1080 and 2560×1440; the answer screen shows the whole photo with the outline in the same place.
  - A 600×400 photo with a 0.2 × 0.2 crop: the close-up is at most 3× its pixel size, centred, smaller than the picture area.
  - The rules PDF lists the Zoomed photos bullet; grid, questions list and game history show `🔍`.
  - Other categories look as before. No console errors.

- [ ] **Step 4: Commit**

```bash
git add index.html
git commit -m "Show zoomed photos as a close-up and reveal the whole photo"
```

---

### Task 6: The crop tool and Claude-placed crops in the editor

**Files:**
- Modify: `index.html` (`picturePanelHtml`, the panel's pointer handlers, `picThumb`, `giveFirst`, `choosePicture`, `useSuggestion`, the `pic-link` check, `scheduleAutosave`/`picRender` guards, CSS)

**Interfaces:**
- Consumes: Task 2's `POST images/auto`; Task 5's `fitCrop`, `FALLBACK_CROP`, `pictureFrame({ crop, outline })`; Task 1's `type=zoom` on `GET images/file`.
- Produces:
  - Picture panel for a `zoom` question: the chosen picture large with the crop drawn over it (darkened outside). Dragging inside the box moves it; dragging its edges or corners resizes it freely in any shape; a slider (`input type="range"`, `data-panel="zoom"`) scales the box around its centre keeping its shape. Pointer capture as for the cover tool (`lostpointercapture` cancels); the DOM follows the pointer and the crop is committed on pointerup. Everything goes through `fitCrop`. Beside it, a small live preview of the question screen (`pictureFrame` with `crop`). A `↺ Let Claude choose` button (`data-act="pic-autocrop"`, helper only) asks `images/auto` again. One-line `ed-note`: `Drag the box to the part players will see; drag its edges to change its shape.`
  - Moving, resizing or scaling the crop sets `q.img.checked = true`, writes a new `q.img` object (`{ ...q.img, crop }`, never mutating the old one) and calls `keepEditor()`. `scheduleAutosave` and `picRender` wait during a drag.
  - Automatic picks (`giveFirst`) and newly picked pictures (`choosePicture` with a new url) for `zoom` get `FALLBACK_CROP` at once and, with the helper, ask `POST images/auto {type: "zoom", url, a}` in the background (at most 2 at a time, like picture searches); the answer replaces the crop only if the question still has that url and the host hasn't moved the crop since.
  - `useSuggestion` deep-copies the suggestion's `img` so the question and the suggestion never share an object.
  - Row thumbnails of zoom questions show the crop; suggestion thumbnails show the whole photo.
  - The pasted-link check sends `type=zoom` for zoom questions and shows the helper's "too small" message.
  - Reload restore keeps the panel and the crop; a pending Claude crop is asked again.

- [ ] **Step 1: Implement** the above. Logo and still panels look and work as before.

- [ ] **Step 2: Parse check** — `ok`.

- [ ] **Step 3: Verify in the preview (stubbed helper, `images/auto` answering after a delay)**
  - Add a Zoomed photo category to a saved set; rows get first pictures with the fallback crop, then Claude's crop; `check` badges stay.
  - In the panel: move the box, resize it from an edge to a tall narrow shape and from a corner, scale it with the slider; it stops at the picture's edges and at `CROP_MIN`/`CROP_MAX`; the preview, the row thumbnail and the question screen show the same part; autosave sends `img.crop`.
  - Moving the crop before Claude answers keeps the host's crop.
  - Picking another candidate resets the crop and asks Claude again.
  - A suggestion taken into the quiz and cropped leaves the suggestion's `img` unchanged.
  - A small pasted link shows "That picture is too small to zoom into. Pick a larger one."
  - Reload with the panel open: it comes back with the crop. No console errors.

- [ ] **Step 4: Commit**

```bash
git add index.html
git commit -m "Add the free crop tool and Claude-placed crops for zoomed photos"
```
