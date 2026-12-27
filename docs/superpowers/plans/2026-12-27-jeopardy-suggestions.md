# Jeopardy Suggestions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In Build from scratch, a slots row of chosen categories above two suggestion tabs (🎯 Jeopardy from `jeopardy_real_questions.json`, 💡 AI ideas), and in the questions step a 🎯 Jeopardy / 💡 AI ideas tab pair in the suggestions column for categories linked to the file.

**Architecture:** The helper loads the file (cached by mtime) and serves two endpoints that let the AI helper pick from it (or fall back to random/all without it). The page adds the slots row, the category tabs, and per-category Jeopardy suggestion lists kept beside today's AI lists.

**Tech Stack:** Python 3 stdlib helper with `unittest`; single-file page with inline JS.

**Spec:** `docs/superpowers/specs/2026-12-27-jeopardy-suggestions-design.md` (after the pass: 758 categories, 5,907 questions, 1,603 flagged `"us-specific": true`).

## Global Constraints

- Code comments: short one-liners like the existing ones, no reasoning.
- Host UI rules: mouse only; no explanatory host text on the TV; clicked buttons stay in place; no layout jumps (the slots row has a fixed height; switching tabs doesn't move the slots); no new scrollbars except in lists.
- Say "AI helper", never "Claude".
- Jeopardy questions are used word for word, in English; `us-specific` is shown as 🇺🇸 with title "US-specific: check it suits the players" and never sent to the game (dropped when a question is used, like `points`).
- README: only the Build from scratch lines.
- Never write into `question-sets/`, `save_file.js` or `jeopardy_real_questions.json` from tests or checks; never use the page's local-save path; never run a real AI CLI (tests patch `run_ai`). Skills under `.claude/skills` only with the Edit tool.
- Checks: `python3 -m unittest discover -s tests` and `node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const js=h.slice(h.lastIndexOf('<script>')+8,h.lastIndexOf('</script>'));new Function(js);console.log('ok')"`.
- Preview checks: Browser tools, `preview_start {name: 'static'}` (port 8777, no real helper), your own tab, stub `/api/` by wrapping `window.fetch`; back up localStorage and sessionStorage and restore them exactly; close your tab.
- Commit by path on branch `jeopardy-suggestions`; end commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. File missing or unreadable: no Jeopardy tabs, no errors, the editor works as today.
2. A Jeopardy category renamed by the host still gets its Jeopardy tab (link kept in drafts and after reload).
3. A points level with no file questions: "None at this level.", and the AI ideas tab still works for it.
4. Twelve slots full: suggestions can't be added (disabled look), removing a slot frees one; nothing jumps.
5. The AI helper returning names or questions not in the file: ignored (only exact file entries are shown).

---

### Task 1: Helper — Jeopardy file and endpoints

**Files:** `quiz-server.py` (also `clean_category` keeps a string `jeopardy`), `tests/test_quiz_server.py`

**Interfaces — produces:**
- `JEOPARDY_FILE = ROOT / "jeopardy_real_questions.json"`; `App.jeopardy() -> dict` (cached by mtime; `{}` when missing/invalid; `App(root)` reads `root / "jeopardy_real_questions.json"`).
- `jeopardy_match(name, data) -> str | None`: the file category whose name equals `name` case-insensitively (stripped), else None.
- `POST /api/jeopardy/categories` `{group, wish, language, exclude: [names], count: 12}` → `{"categories": [{"name", "count"}], "ai": bool}`: with an AI tool, the AI helper (tier small, effort low, no tools) gets the full list of file category names (minus `exclude`) and the players/instructions and returns up to `count` names; only names in the file are kept, topped up at random to `count`. Without one, random. `count` = questions in that category. With `{all: true}`: every file category name, no AI, as `{"names": [...]}`.
- `POST /api/jeopardy/questions` `{category, points, group, wish, count: 10, avoid: [q texts]}` → `{"options": [{"q", "a", "points", "us"?: true}], "level": n}` where `level` is how many file questions exist at that points level: the file questions of that category at that level, minus those already in saved sets (`existing_keys`) and minus `avoid`; when more than `count` remain and an AI tool is found, the AI helper (small/low, no tools) picks `count` of them by index for the players; else the first `count` in file order, shuffled. 404 "That category isn't in the Jeopardy questions." when not in the file.
- `GET /api/status` adds `"jeopardy": bool` (file loaded with at least one category).

- [ ] Tests first (temp root with a small fake file; patch `qs.run_ai`): `test_jeopardy_loads_and_matches_names`; `test_jeopardy_missing_file_is_empty`; `test_jeopardy_categories_keeps_only_file_names_and_tops_up`; `test_jeopardy_categories_without_ai_are_random_and_skip_exclude`; `test_jeopardy_questions_by_level_skip_used_and_avoid`; `test_jeopardy_questions_ai_picks_by_index`; `test_jeopardy_questions_unknown_category_is_404`; `test_status_reports_jeopardy`; `test_jeopardy_categories_all_lists_every_name`.
- [ ] Implement, suite, commit "Serve real Jeopardy categories and questions".

### Task 2: Page — slots row and category tabs

**Files:** `index.html` (step `cats` ~1623-1640, `'ed-pick'` ~3810, `'ed-own-add'` ~3781, `'ed-more'` ~3773, `'ed-wish'` ~3765, `upgradeEditor`, `keptCats`, `'ed-draft'`, CSS near `.ed-ideas` ~254), `README.md`

**Interfaces — consumes:** Task 1 endpoints and `status.jeopardy`. **Produces:** `ED.ctab` ('jeo' | 'ai'), `ED.jeo = { list: [{name, count}], loading, error, asked }`, Jeopardy picks carry `jeopardy: <file name>` in `ED.ideas[i]`, copied onto the category as `cat.jeopardy` in `ed-draft`. It is kept in drafts and finished set files (the helper's `clean_category` and the page's `cleanSet` keep a string `jeopardy`) and ignored by the game.

- [ ] Slots row: `SET_CAT_MAX` slots in a fixed-height grid (two rows of 6 at most); filled slot = category name + type icon, click removes it (with the existing ballpark rule untouched); first empty slot clickable → inline name input + type pill + ✓ in that slot (Enter adds, Esc cancels); slots after the first empty one are plain. Replaces the "Your own category" row. The count line becomes part of the row ("3 to 12 · N chosen").
- [ ] Tabs below: 🎯 Jeopardy (only when `status.jeopardy`) and 💡 AI ideas (today's grid, unchanged behaviour). The Jeopardy tab loads on first open with the loading mark; its cards show the name and "N questions"; clicking adds it to the next free slot (or removes it if chosen); ↻ More asks again with `exclude` = names shown so far. With `status.jeopardy`, the step opens on the Jeopardy tab; else AI ideas.
- [ ] Chosen categories from either tab live in `ED.ideas`/`ED.chosen` as today (Jeopardy picks appended to `ideas` with `jeopardy`), so drafts, back/forward and `keptCats` keep working.
- [ ] README Build from scratch lines.
- [ ] Preview checks: slots fill and empty without layout shift; custom slot adds a category with type; Jeopardy tab loads once and More excludes shown; 12 full disables adding; parse check; suite; commit "Choose categories in slots from Jeopardy or AI ideas".

### Task 3: Page — Jeopardy questions tab

**Files:** `index.html` (`btHtml` ~1700-1800 suggestions column and `bt-ptabs`, `suggState`/`fillSuggestions`/`askSuggestions` ~2683-2720, `useSuggestion`, drag code, `suggToStore`/`suggFromStore`, `cleanSet`)

**Interfaces — consumes:** `cat.jeopardy`, the names list, `/api/jeopardy/questions` with `cat.jeopardy || <matched file name>`, `status.jeopardy`.

- [ ] A category is linked when `cat.jeopardy` is set or its name matches a file category case-insensitively; the page learns the names once from `POST /api/jeopardy/categories {all: true}` (Task 1).
- [ ] Linked categories: tabs 🎯 Jeopardy / 💡 AI ideas above the suggestions column (`ED.stab[c]`, default Jeopardy); the Jeopardy tab has the same points tabs and list look as AI suggestions, its own list per points level stored in `ED.sugg[c].jeo = { [points]: { list, level, loading, error } }`, loaded on first view of each level; rows show 🇺🇸 for `us`; "None at this level." when `level` is 0; ↻ More asks again with `avoid`. Using/dragging a Jeopardy suggestion works like an AI one and drops `us`.
- [ ] Unlinked categories: unchanged (no tabs).
- [ ] Jeopardy lists are stored with the other suggestions (draft and finished files) so tabs come back after reload.
- [ ] Preview checks: linked vs unlinked; renamed Jeopardy category keeps the tab; empty level message; 🇺🇸 shown; use and drag; reload keeps lists; parse check; suite; commit "Suggest real Jeopardy questions for linked categories".
