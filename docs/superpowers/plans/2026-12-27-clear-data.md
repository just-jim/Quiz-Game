# Clear Data and Sets-Only Questions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Questions come only from question sets (no built-in questions); with no set in use the game can't start and says why; ⚙️ → 🗑 Clear all data deletes teams, players, game history and question sets after a confirmation listing them; each window has its own 🗑 Delete all.

**Architecture:** The helper drops the "keep at least one set" rule and gets `DELETE /api/sets` to delete every set. The page loses `BUILTIN_CATS` and its Christmas fallbacks, plays only the set marked with Use, shows a no-set message on the setup screen, and gains the Clear all data popup and the per-window Delete all buttons.

**Tech Stack:** Python 3 stdlib helper with `unittest`; single-file page with inline JS.

**Spec (agreed with the host in chat, 2026-12-27):**
1. No built-in questions: remove `BUILTIN_CATS` and every fallback to the `christmas-dinner` set (clip path, picture path, the delete fallback, the startup pick). Christmas Dinner is an ordinary set that can be deleted. Update the change-questions skill line that says to keep `BUILTIN_CATS`.
2. The game plays only the set marked with Use (`QUIZ_SETTINGS.set`, else the browser's last used set `dinnerQuiz.set`, when that is a finished set in the index). It never picks a set by itself. With no set in use the setup screen shows, in place of the categories, either "No question set yet. Make one in ⚙️ → 📋 Question sets." (no finished sets at all) or "No question set in use. Choose one with Use in ⚙️ → 📋 Question sets." (finished sets exist), and Start game, 📄 Rules, 🎁 Place power-ups and 🔀 Shuffle power-ups are disabled. Drafts never count. Deleting the set in use leaves no set in use (no automatic replacement). The "Keep at least one question set." rule goes from the page and the helper.
3. ⚙️ → 🗑 Clear all data (new settings menu entry, last): a popup listing what will be deleted with counts, e.g. "3 teams · 9 players · 12 games in the history · 4 question sets (1 unfinished)", with 🗑 Delete everything and Keep. Quiz name, theme and TMDB key stay. The history is cleared (and written) before the sets are deleted, so set folders are removed for good.
4. 🗑 Delete all in each window, each with an inline confirmation (the button is replaced in place by "Delete all …?" + 🗑 Delete + Keep, like the existing deletes):
   - 👥 Teams & players: all teams and players (replaces today's 🗑 Clear all there, which also cleared games). The history keeps the names it has.
   - 📜 Game history: all finished games (the statistics follow).
   - 📋 Question sets: every set, drafts and browser-only draft copies included; sets the history uses are hidden and kept, as with a single delete.
5. Deleting question sets (Delete all, and the sets part of Clear all data) needs the helper: without it those buttons are disabled with a short note in the window (editor UI, not the TV).

## Global Constraints

- Code comments: short one-liners like the existing ones, no reasoning in comments.
- Host UI rules: mouse only; no explanatory text on the shared game screen beyond the two no-set messages above; clicked buttons stay in place; no layout jumps; no new scrollbars.
- README: update only the lines that describe these menus and the built-in questions.
- Never touch `question-sets/jim-test/` or the uncommitted change in `question-sets/index.js`, never stage them, never write into `question-sets/` or `save_file.js` from tests or checks, never use the page's local-save path (saveSetLocally, deleteSetLocally, showDirectoryPicker, downloads). Skills under `.claude/skills` can only be edited with the Edit tool.
- Checks: `python3 -m unittest discover -s tests` and `node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const js=h.slice(h.lastIndexOf('<script>')+8,h.lastIndexOf('</script>'));new Function(js);console.log('ok')"`.
- Preview checks: Browser tools, `preview_start {name: 'static'}` (port 8777, no real helper), open your own tab, stub `/api/` by wrapping `window.fetch` and stub `QUIZ_SET_INDEX`/`QUIZ_SAVE`/`loadScript`/`writeSave` in the page; back up localStorage before loading the page and restore it exactly afterwards; close your tab.
- Commit by path on branch `clear-data`; end commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. A saved game in progress (`dinnerQuiz.v1`) whose set no longer exists: the page loads to the setup screen with the no-set message, no errors.
2. Deleting the set in play while other finished sets exist: no set in use, the message asks to choose one, and Use on another set starts it.
3. Clear all data with the history using some sets: every set folder is removed (history cleared first).
4. Old `settings.js` pointing at a set that no longer exists: no set in use, no error.
5. Delete all question sets while an unfinished set is open in another browser copy: the browser copies are removed too, so they don't come back on the next flush.

---

### Task 1: Helper — no minimum, delete every set

**Files:** `quiz-server.py` (`Store.delete` ~548, `Handler._api` sets routes), `tests/test_quiz_server.py`

**Interfaces — produces:**
- `Store.delete` no longer raises "Keep at least one question set."
- `App.delete_all_sets() -> {"deleted": int, "kept": int}`: every set in `Store.list_sets()` (drafts included) through `App.delete_set`; `kept` counts sets kept for the history.
- `DELETE /api/sets` (no id) → `App.delete_all_sets()`.

- [ ] Tests first: `test_last_set_can_be_deleted` (only one finished set → `delete_set` succeeds, index empty, `settings.set` removed); `test_delete_all_sets_removes_drafts_and_unplayed_sets` (two finished + one draft, no save file → `{"deleted": 3, "kept": 0}`, no set folders left); `test_delete_all_sets_keeps_sets_the_history_uses` (save_file.js in the tmp root with a game whose `set.id` is one of them → that one kept with `deleted: true`, `kept: 1`); `test_delete_all_sets_over_http`. Update any existing test that asserts the old minimum.
- [ ] Implement, run the suite, commit "Allow deleting every question set".

### Task 2: Page — sets only, no-set state

**Files:** `index.html` (`BUILTIN_CATS` 719-762 and `SET_CATS`/`CATS` init 765; clip path ~1070 and its comment ~1069; picture path ~1890; `'set-delete-yes'` fallback ~3999; `deleteSetLocally` minimum ~4395; `boot` pick ~5455; setup screen categories/Rules/Start/power-up buttons ~1240-1300; `catProblem` 846; `useGameCats` 852), `.claude/skills/change-questions/SKILL.md` line 95, `README.md` lines that mention the built-in questions (if any).

**Interfaces — produces:** `ACTIVE` is `null` and `SET_CATS`/`CATS` are `[]` when no set is in use; `noSetMessage() -> string` ('' when a set is in use) used by the setup screen.

- [ ] Remove `BUILTIN_CATS` and the Christmas fallbacks; `ACTIVE ? ACTIVE.id : 'christmas-dinner'` paths take `ACTIVE.id` (they only run with a set in use).
- [ ] `boot` picks only from `QUIZ_SETTINGS.set` and `localStorage dinnerQuiz.set`, each only if it is a finished set in the index; otherwise no set in use and a game in progress becomes a fresh setup.
- [ ] Deleting the set in use (single delete) leaves no set in use: `ACTIVE = null`, `SET_CATS = []`, fresh setup, `dinnerQuiz.set` removed (the helper already drops `settings.set`).
- [ ] Setup screen: with `noSetMessage()` non-empty, show it in place of the category picker (same box, no layout jump of the sections around it), and disable Start game, 📄 Rules, 🎁 Place power-ups, 🔀 Shuffle power-ups. Guard every path that reads `CATS[...]` from the setup screen and `restoreUi` so nothing throws with `CATS = []`.
- [ ] `deleteSetLocally` drops the minimum.
- [ ] Skill line 95: replace the "Leave `christmas-dinner/set.js` and the `BUILTIN_CATS` array …" sentence with: the page plays only the set chosen with Use; with no set in use the game can't start.
- [ ] Preview checks: (1) index with no finished sets → "No question set yet…" message, Start/Rules/power-up buttons disabled, no console errors; (2) finished sets but `QUIZ_SETTINGS.set` and `dinnerQuiz.set` pointing nowhere → "No question set in use…"; (3) a stored game in progress whose set is gone → setup with the message, no errors; (4) with a set in use the setup screen is as before.
- [ ] Parse check, suite, commit "Play only question sets and say when none is in use".

### Task 3: Page — Clear all data and Delete all

**Files:** `index.html` (settings menu ~1289, `peopleHtml` actions row, `historyHtml`, `setsHtml`, handlers near `'save-clear'` ~3964 and the set handlers, `uiSnapshot`/`restoreUi` for the new popup state), `README.md` menu lines.

**Interfaces — consumes:** Task 1's `DELETE /api/sets`; Task 2's no-set state (`ACTIVE = null` etc.) and the draft helpers `pendingDrafts`, `PENDING_PREFIX`.

- [ ] Settings menu: `🗑 Clear all data` as the last entry, opening a popup (state `CLEAR`, kept across reloads like the other popups): title "🗑 Clear all data", the counts line (players/teams/games from `SAVE`, sets from the index: finished + unfinished, browser-only draft copies counted as unfinished), the note "The quiz name, theme and TMDB key stay." and 🗑 Delete everything (danger) + Keep. Without the helper, when there are sets to delete, the button is disabled and the popup says "Start the quiz helper to delete question sets." Delete everything: clear `SAVE` to `emptySave()`, clear setup teams' links/players, `writeSave()`, then `DELETE /api/sets`, remove every `dinnerQuiz.draft.*` copy and `dinnerQuiz.sugg.*` key, leave no set in use, reload the index, close the popup, toast "All data deleted".
- [ ] 👥 Teams & players: the bottom button becomes `🗑 Delete all` → inline "Delete all teams and players?" + 🗑 Delete + Keep; deletes `SAVE.teams` and `SAVE.players` only, clears setup teams' `teamId`/`players`, `writeSave()`. Disabled when there are none.
- [ ] 📜 Game history: a bottom `🗑 Delete all` → inline "Delete all games in the history?" + 🗑 Delete + Keep; empties `SAVE.games`, `writeSave()`. Disabled when there are none.
- [ ] 📋 Question sets: a `🗑 Delete all` next to "+ Set" → inline "Delete all question sets?" + 🗑 Delete + Keep; `DELETE /api/sets`, remove draft copies, no set in use if the set in use went, reload the list; note "Kept for the game history: N" via the existing done line when `kept > 0`. Disabled without the helper (title/note "Start the quiz helper to delete question sets.") or when the list is empty.
- [ ] README: Teams & players line (Delete all instead of Clear all), Game history and Question sets lines mention 🗑 Delete all, and a Clear all data line.
- [ ] Preview checks with stubs (never let writes reach disk): each Delete all shows its confirm in place and Keep restores the button; confirming sends the right requests/`SAVE` change; Clear all data lists the right counts, sends `DELETE /api/sets` after the save write, and leaves the no-set message; disabled states without the helper.
- [ ] Parse check, suite, commit "Add Clear all data and Delete all for each list".
