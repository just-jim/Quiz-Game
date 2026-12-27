# Web Mode and Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The quiz works fully from a website (GitHub Pages) with sets kept in the browser, plus seven host fixes: Movie frames rename, local pictures, a 🖼 Pictures window, thinner graph line, shorter people rows, one-page simple rules.

**Architecture:** A page-level `WEB` mode (no helper, served over https or from a non-local host) routes every file write to localStorage. Browser sets live under `dinnerQuiz.webSets` and are merged into the set index. The picture tools gain a local-file source and a per-category picture window that reuses the picture panel.

**Tech Stack:** single-file page `index.html` (inline JS/CSS), Python stdlib helper `quiz-server.py` with `unittest`.

## Spec (agreed with the host in chat, 2026-12-27)

**Web mode** (quiz opened from a website, no helper):
1. No file prompts anywhere (no `showDirectoryPicker`, `showOpenFilePicker` or downloads). Switching set or theme, the quiz name, teams, players and history are kept in the browser.
2. "+ Set" and ✎ Edit work. Sets made there are kept in the browser, listed with the repo sets with a 💻 "in this browser" mark, and have Use, Edit, Rename and Delete. Drafts are kept in the browser too.
3. Editing a repo set saves a browser copy that replaces it in that browser only; "↺ Original" removes the copy. Repo files are never touched.
4. Pictures: found/pasted links are used directly; "📁 From this computer" works and keeps the picture in the browser, downscaled to 1280 px longest side, JPEG (PNG for logo and silhouette). When browser storage is full, say "This browser's storage is full. Delete a browser set or some pictures." and keep the previous state.
5. No AI helper on the web: sets are made by hand. Song and theme tune types are disabled in the type menu with the note "Song clips need the quiz helper." Picture search tabs that need the helper are hidden; pasted links and local files remain.
6. Jeopardy suggestions work on the web, read straight from `jeopardy_real_questions.json` by the page: random categories, and all of a category's questions per level (minus questions already in sets).

**Fixes (everywhere):**
7. "Movie still(s)" becomes "Movie frame(s)" in all text (type label, notes, rules, README, skill, helper prompts and folder default name for new sets). Type id `still` unchanged.
8. "📁 From this computer" in the picture panel for still, logo, zoom and figure. With the helper: uploaded to the helper, cached like a downloaded picture, saved into the set folder on save. Without the helper outside web mode (local file opening): kept in the browser as in web mode.
9. "🖼 Pictures" button on each picture category (editor heading and set list, like ✂ Audio clipping): a window showing the five questions' pictures with crops/covers, each opening the existing picture tools to change it; saving writes the set the same way edits do.
10. Statistics graph line a little thinner (`.gv-chart polyline` stroke-width 3 → 2.4).
11. Teams & players rows shorter: `.prow` padding and gaps reduced so about 40% more rows fit; inputs inside sized to match; no text clipping.
12. Rules PDF: simple, only what a new player needs (how a turn goes, scoring, the power-ups in one line each, the special category types present), no reasoning or host-decision notes, and it always fits on one page (shrink text to fit if needed).

## Global Constraints

- Code comments: short one-liners like the existing ones, no reasoning.
- Host UI rules: mouse only; no host instructions on the TV; clicked buttons stay in place; no layout jumps; no new scrollbars except in lists. Say "AI helper", not "Claude".
- Web mode detection: `WEB = !HELPER && location.protocol !== 'file:' && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)`. Local file opening (`file:`) keeps today's behaviour except where item 8 says otherwise.
- Never write into `question-sets/`, `save_file.js` or `jeopardy_real_questions.json` from tests or checks, never trigger the page's local-save path or downloads in checks, never run a real AI CLI.
- Checks: `python3 -m unittest discover -s tests` and `node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const js=h.slice(h.lastIndexOf('<script>')+8,h.lastIndexOf('</script>'));new Function(js);console.log('ok')"`.
- Preview checks: headless Chrome over CDP with a throwaway /tmp profile against `python3 -m http.server 8777 --bind 127.0.0.1` (start it if not running, stop only what you started). Web mode can be simulated by setting `HELPER = false` and forcing `WEB = true` before boot, or by serving through a `127.0.0.2`/hostname alias; `/api/` stubbed through `window.fetch` when the helper is simulated.
- Commit by path on branch `web-mode`; end commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. README: update only lines about these features.

## Review Focus

1. Web mode never opens a file picker or downloads, for every action in the settings menu, the editor and the game.
2. A browser set survives a reload and plays; a browser copy of a repo set wins over the repo set in that browser and ↺ Original restores it.
3. Storage full while saving a set or a local picture: clear message, nothing half-saved, the set still plays.
4. A set made on the web with local pictures shows them in the game and the picture window.
5. The rules PDF stays one page with 8 categories, all special types and long team names.

---

### Task 1: Small fixes (items 7, 10, 11, 12)

**Files:** `index.html`, `quiz-server.py` (prompt wording, default media folder name), `README.md`, `.claude/skills/change-questions/SKILL.md` (Edit tool only), `tests/test_quiz_server.py` (adjust wording assertions only).

- [ ] Rename to Movie frame(s) everywhere (grep `still` labels and "movie still"); keep the `still` id and existing folders of saved sets.
- [ ] Graph line 2.4; Teams & players rows shorter (verify in the preview with 20 players that more rows fit and nothing clips).
- [ ] Rules: rewrite `rulesPdfLayout` text to the simple version and fit to one page (scale fonts down until it fits). Check with 8 categories including every special type, two power-up kinds and long team names.
- [ ] Suite, parse check, commit "Rename to movie frames, thinner graph line, shorter people rows, one-page rules".

### Task 2: Web mode — no file prompts, browser sets

**Files:** `index.html` (boot/`loadIndex`/`loadSet`/`useSet`, `saveSettings` ~4902, `writeSave` ~5417, `saveSetLocally`/`deleteSetLocally`/`setsFolder` ~4831-4900, drafts `flushDrafts`/`keepDraft`, sets list `setsHtml`, editor save/autosave/`canAutosave`, type menu, Jeopardy loading), `README.md`.

**Interfaces — produces:** `WEB` flag; `WEB_SETS_KEY = 'dinnerQuiz.webSets'` holding `{ [id]: { set, updated, copyOf? } }`; `webSets()`, `saveWebSet(id, set) -> id`, `deleteWebSet(id)`; index entries for browser sets carry `web: true` (and `copyOf` when replacing a repo set); `loadSet` reads browser sets first; `pageJeopardy()` loads `jeopardy_real_questions.json` with `fetch` once.

- [ ] Items 1–3, 5, 6 of the spec. Settings in web mode: `QUIZ_SETTINGS` overlay in localStorage `dinnerQuiz.webSettings`, applied at boot over `settings.js`.
- [ ] Browser set ids: `web-<slug>` (unique); a copy of a repo set uses the repo id with `copyOf` and replaces it in the merged index.
- [ ] Storage-full handling for every browser write (catch `QuotaExceededError`).
- [ ] Preview checks in web mode: every settings action, + Set → save → Use → play a question, edit a repo set → ↺ Original, reload keeps all, no file pickers or downloads (assert `showDirectoryPicker`/`showOpenFilePicker`/`download` never called), Jeopardy tab from the file, song types disabled; parse check, suite, commit "Run the quiz from a website with sets kept in the browser".

### Task 3: Pictures from this computer and the 🖼 Pictures window (items 4, 8, 9)

**Files:** `index.html` (picture panel `picPanelHtml`, `choosePicture`, `pictureSrc`/`edPicSrc`, picture category heading, set list row, game picture rendering), `quiz-server.py` (`POST /api/images/upload`), `tests/test_quiz_server.py`.

**Interfaces — produces:** helper `POST /api/images/upload` body `{data: "<base64>", name}` → `{url: "upload:<sha1-16>"}` stored in the image cache with the right suffix (same checks as downloads: real image, size limits, `IMAGE_MAX_SIDE`); `cached_image("upload:<key>")` returns that file, and `save_media` saves it like a downloaded one. Page: an `img.url` may be `upload:<key>` (helper) or `data:image/...` (browser), shown through the existing proxy/`pictureSrc` paths.

- [ ] Tests first: `test_upload_stores_a_picture_and_save_media_uses_it`, `test_upload_rejects_non_images_and_big_files`, `test_upload_over_http`.
- [ ] "📁 From this computer" button in the picture panel (all four types): file input, downscale in a canvas to 1280 px longest side (JPEG 0.85; PNG for logo/figure so transparency stays), then upload (helper) or keep as data URL (no helper); becomes the chosen picture, checked.
- [ ] 🖼 Pictures window per picture category from the editor heading and the set list (finished and browser sets): five rows with the current picture (crop/covers shown), each with "Change" opening the existing picture panel for that question; Save writes like the editor's save/autosave; Close back where it came from.
- [ ] Preview checks: local file chosen in helper mode sends the upload and shows the picture; web mode keeps a data URL and the game shows it; window lists the five, Change opens the panel, Save persists; parse check, suite, commit "Choose pictures from this computer and review a category's pictures".
