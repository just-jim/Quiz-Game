# Silhouettes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the Silhouette category type ("Who's that Pokémon?"): players see a character or object as a black shape and name it; the answer screen shows it in colour.

**Architecture:** Step 6, the last of the design's build order, on top of the shared picture plumbing. The helper prefers pictures with a transparent background (it reads the alpha channel from the file header), uses only such pictures for Surprise me, and saves silhouettes as PNG (already set). The page gains the `figure` type, a silhouette view of the shared `pictureFrame` (a black shape on the white plate), a silhouette preview in the picture panel and a warning when a picture has no transparent background.

**Tech Stack:** `index.html` (single page, inline JS/CSS), `quiz-server.py` (Python 3 standard library), `unittest` tests in `tests/`, browser preview for page checks.

**Spec:** `docs/superpowers/specs/2026-12-27-picture-and-theme-categories-design.md` (step 6 of "Build order"; Types, Finding pictures, Suggestions, Editor tools → Silhouette, Saving, Game screens, and "Zoomed photos and Surprise me (host's changes, 2026-12-28)" for Surprise).

## Global Constraints

- New type value `figure`, label `👤 Silhouette`, badge `👤 silhouettes`, icon `👤`, default prompt `Who is this?`, editor fields `Name` / `Host hint (optional)`. `PICTURE_TYPES` and `PNG_TYPES` in the helper already list `figure`.
- Question screen: the picture as a black shape (CSS `filter: brightness(0)` on the image) on the white plate used by logos, so it stands out on the dark TV themes. Answer screen: the same picture in colour on the plate. No crop or covers.
- A picture counts as transparent when its file has an alpha channel: PNG colour type 4 or 6, or a `tRNS` chunk; WebP with the VP8X alpha flag or VP8L; GIF is treated as not transparent. In the page, a picture is checked by drawing it on a canvas and reading the four corner pixels: transparent when every corner's alpha is below 16.
- Silhouette candidates: transparent ones first (in their found order), then the others. Surprise me uses only transparent candidates; a question with none gets no picture (counted in `noPicture`). The `was` fallback stays on for silhouettes (no crop or covers depend on the picture).
- The editor warns under the picture, when it isn't transparent: `This picture has no transparent background, so players would see a black rectangle. Pick another.`
- Surprise me: `figure` joins `SURPRISE_WEIGHTS` with weight 10 (questions stay at 40). Category ideas without instructions: at most 2 figure ideas, and at most 3 typed picture/theme ideas (`theme`, `still`, `logo`, `zoom`, `figure`) together.
- "Pure answer" rule: `a` is the name only; context (franchise, kind of thing) goes in `h`.
- Mouse-only host; no instructions on the shared screen. No layout jumps. Code comments: short one-line descriptions only. Python standard library only. Skills under `.claude/skills` are edited with the Edit tool only.
- Tests: `python3 -m unittest discover -s tests`; page parse check `node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const js=h.slice(h.lastIndexOf('<script>')+8,h.lastIndexOf('</script>'));new Function(js);console.log('ok')"`; page checks in the `static` preview (port 8777) with `/api/` stubbed, in a new tab of your own. Never leave files in `question-sets/` (`question-sets/jim-test/` and a modified `question-sets/index.js` are the host's own; don't touch or commit them); never use the page's local-save path in checks.

## Review Focus

1. A JPEG or a PNG without transparency as a silhouette: never chosen first when a transparent candidate exists; if the host picks it, the editor warns; Surprise never uses it. Tests in Task 1; check in Task 4.
2. A transparent PNG whose corners are transparent but which has a white box around the character (fake transparency drawn into the pixels): the corner check catches it as not transparent. Check in Task 4.
3. A dark-coloured character on the dark game theme: the black shape on the white plate is clearly visible; the colour answer is readable. Check in Task 3.
4. The question screen must never show the colours, not even for a moment while the picture loads. Check in Task 3.
5. A Surprise silhouette category where no search finds a transparent picture: those questions get no picture and are counted, the set still saves. Test in Task 2.

---

### Task 1: Silhouette pictures in the helper

**Files:**
- Modify: `quiz-server.py` (new `has_alpha`, `find_images` ordering for `figure`, `IMAGE_WANTS["figure"]`, `fill_pictures` paths)
- Test: `tests/test_quiz_server.py` (`PictureTests`)

**Interfaces:**
- Produces:
  - `has_alpha(raw: bytes) -> bool`: per Global Constraints (PNG colour type 4/6 or a `tRNS` chunk before `IDAT`; WebP VP8X alpha flag or VP8L; otherwise False).
  - `find_images` for `figure`: candidates that pass the usual checks are ordered transparent first, keeping their order within each group; the result gains `"alpha": [bool, …]` aligned with `images` (for every type; the page may ignore it).
  - `IMAGE_WANTS["figure"]`: `a picture of "{a}"{context} on a transparent background (a PNG cut-out of the whole character or object)`.
  - `fill_pictures`: `figure` gets its own path — the first transparent link, with no covers or crop; no transparent link → no picture. The covers path runs for `logo` only; any other picture type gets the first link as before.

- [ ] **Step 1: Write the failing tests**

```python
def test_has_alpha_reads_png_and_webp_headers(self):
    self.assertTrue(qs.has_alpha(make_png(800, 500, alpha=True)))   # colour type 6
    self.assertFalse(qs.has_alpha(make_png(800, 500)))              # colour type 2
    self.assertFalse(qs.has_alpha(STILL_JPEG))
    # a PNG with a tRNS chunk → True; a VP8L WebP header → True; VP8X without the alpha flag → False

def test_silhouette_candidates_put_transparent_pictures_first(self):
    # fake_fetch: https://img.example/a.jpg → opaque PNG, b → transparent PNG, c → STILL_JPEG
    out = self.app.find_images({"type": "figure", "a": "Pikachu"})
    self.assertEqual(out["images"][0], "https://img.example/b.jpg")
    self.assertEqual(out["alpha"][0], True)
    self.assertEqual(out["alpha"][1:], [False, False])

def test_surprise_silhouettes_use_only_transparent_pictures(self):
    ...  # fill_pictures on a figure category: questions get the transparent link; when the search gives only opaque ones, no img

def test_a_figure_category_in_surprise_does_not_ask_for_covers(self):
    ...  # run_claude is never called with "TASK: covers" for figure questions
```

Extend the test module's `make_png` with an `alpha` option (colour type 6, RGBA noise). Keep every other test's fixtures unchanged.

- [ ] **Step 2: Run them to verify they fail**

Run: `python3 -m unittest tests.test_quiz_server -k "alpha or silhouette or figure" -v`
Expected: FAIL.

- [ ] **Step 3: Implement** the interfaces above.

- [ ] **Step 4: Run the whole suite** — `python3 -m unittest discover -s tests` → OK.

- [ ] **Step 5: Commit**

```bash
git add quiz-server.py tests/test_quiz_server.py
git commit -m "Prefer transparent pictures for silhouettes"
```

---

### Task 2: Claude suggests silhouettes, and Surprise draws them

**Files:**
- Modify: `quiz-server.py` (`IDEA_TYPES`, new `FIGURE_NOTE`, `ai_alternatives`, `_suggest`, `ai_categories`, `question_shape`, `SURPRISE_WEIGHTS`, the Surprise per-category type wording), `.claude/skills/change-questions/SKILL.md` (Edit tool only)
- Test: `tests/test_quiz_server.py` (`ClaudeTests`)

**Interfaces:**
- Produces:
  - `IDEA_TYPES` gains `"figure"`; `SURPRISE_WEIGHTS` gains `"figure": 10`.
  - `FIGURE_NOTE`: characters or objects with a distinctive shape that can be recognised from their outline alone (cartoon and game characters such as Pokémon, famous animals, landmarks, everyday objects), easy at 200 and harder at 1000; the name only as the answer; the hint gives the franchise or kind (for example "Pokémon"); no question text. Added in `ai_alternatives` and `_suggest` like `ZOOM_NOTE`.
  - `ai_categories` without a wish: up to 2 figure ideas; the typed-idea limit counts `theme`, `still`, `logo`, `zoom`, `figure` together, at most 3. Shape string and `question_shape` list `figure`. The Surprise prompt names `figure` as "silhouettes (type "figure")".
  - The skill gets a Silhouette bullet next to the Zoomed photo one, `figure` in its wish line, and the Surprise draw's list of types and percentages updated.

- [ ] **Step 1: Write the failing tests**

```python
def test_figure_suggestions_are_names_with_a_hint(self):
    ...  # like the zoom one: a "Pikachu", h "Pokémon", no q, the figure note in the prompt body

def test_category_ideas_may_be_silhouettes(self):
    ...  # 3 figure, 1 zoom, 1 logo among 20 without a wish → at most 2 figure, at most 3 typed in total

def test_surprise_can_draw_silhouettes(self):
    rng = random.Random(7)
    flat = [t for _ in range(500) for t in qs.surprise_types(8, rng)]
    self.assertIn("figure", flat)
```

Change `test_category_instructions_give_only_types_the_page_offers` to use a type the page doesn't offer (`"weird"`).

- [ ] **Step 2: Run them to verify they fail** — `python3 -m unittest tests.test_quiz_server -k "figure or silhouette" -v` → FAIL.

- [ ] **Step 3: Implement** the above; edit the skill with the Edit tool.

- [ ] **Step 4: Run the whole suite** → OK.

- [ ] **Step 5: Commit**

```bash
git add quiz-server.py tests/test_quiz_server.py .claude/skills/change-questions/SKILL.md
git commit -m "Let Claude suggest silhouettes and draw them in Surprise me"
```

---

### Task 3: Silhouettes on the game screens

**Files:**
- Modify: `index.html` (`CAT_TYPES`, `typeBadge`, `PICTURE_PROMPTS`, `PICTURE_FIELDS`, `PICTURE_ICONS`, `pictureFrame`, `pictureHtml`, rules PDF, CSS)

**Interfaces:**
- Produces:
  - `CAT_TYPES` gains `['figure', '👤 Silhouette']` (after Zoomed photo); `typeBadge('figure')` is `👤 silhouettes`; `PICTURE_PROMPTS.figure = 'Who is this?'`; `PICTURE_FIELDS.figure = ['Name', 'Host hint (optional)']`; `PICTURE_ICONS.figure = '👤'`.
  - `pictureFrame` gains `shape` (the image drawn black with `filter: brightness(0)`; the filter is part of the image's own markup, so no colour frame is ever painted before it applies).
  - `pictureHtml` for `figure`: plate on both steps; `shape` on the question step only.
  - Rules PDF bullet when a set has a figure category: **Silhouettes:** the shape of a character or object. Name it.

- [ ] **Step 1: Implement** the above. Stills, logos and zoomed photos look exactly as before.

- [ ] **Step 2: Parse check** — `ok`.

- [ ] **Step 3: Verify in the preview (stubbed helper)**
  - A figure category with transparent PNGs (one dark character, one light): the question screen shows a clean black shape on the white plate at 1920×1080 and 2560×1440; the answer screen shows it in colour on the plate, with the answer and hint.
  - Reloading on the question step never shows colours (check the image's computed filter from first paint).
  - Rules PDF lists the Silhouettes bullet; grid, questions list and history show `👤`.
  - Other categories look as before. No console errors.

- [ ] **Step 4: Commit**

```bash
git add index.html
git commit -m "Show silhouettes as a black shape and reveal them in colour"
```

---

### Task 4: The silhouette preview and transparency check in the editor

**Files:**
- Modify: `index.html` (`picturePanelHtml`, `picThumb`, new `PIC_ALPHA`/`checkAlpha`, candidate grid, CSS)

**Interfaces:**
- Consumes: Task 1's `alpha` list in `images/find` answers; Task 3's `pictureFrame({ plate, shape })`.
- Produces:
  - `PIC_ALPHA = {}` (src → `true | false`) and `checkAlpha(src) -> Promise<boolean>`: draws the picture (same-origin: the helper proxy or the saved file) on a canvas and reads the four corner pixels (Global Constraints); a canvas error counts as unknown (no warning). Results are cached; a finished check re-renders the panel.
  - Picture panel for a `figure` question: the chosen picture large in colour on the plate, and beside it a silhouette preview (`pictureFrame` with `plate` and `shape`) labelled `Players see`; under it the warning from Global Constraints when `PIC_ALPHA[src] === false`.
  - Candidate grid for figure questions: candidates the helper or the corner check knows are not transparent get a small `no transparency` tag (the grid layout doesn't change).
  - Row thumbnails of figure questions show the silhouette (what players see); a row whose picture is known not to be transparent also gets the `check` badge until the host opens the panel.

- [ ] **Step 1: Implement** the above. Logo, still and zoom panels look and work as before.

- [ ] **Step 2: Parse check** — `ok`.

- [ ] **Step 3: Verify in the preview (stubbed helper)**
  - Add a Silhouette category to a saved set; rows get first pictures (transparent first) shown as silhouettes.
  - The panel shows colour and the `Players see` silhouette side by side; an opaque JPEG candidate is tagged `no transparency` and, when picked, shows the warning; a PNG with a white box drawn around the character also warns; a real cut-out doesn't.
  - Reload with the panel open: it comes back. No console errors.

- [ ] **Step 4: Commit**

```bash
git add index.html
git commit -m "Add the silhouette preview and transparency warning to the picture panel"
```
