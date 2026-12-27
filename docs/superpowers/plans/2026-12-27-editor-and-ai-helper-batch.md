# Editor and AI Helper Batch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The 15 items in the spec: picture scouting (hover preview, bigger panel, kept scroll, no repeats, retry), category rules (no 50/50, multiple choice type, no "accept X"), set name from the start, copying categories between sets, audio clipping for theme tunes, and an AI helper that works with Claude, ChatGPT (codex), Copilot or Gemini.

**Architecture:** The helper's `run_claude` becomes `run_ai`, which builds the command for the first installed tool and asks for abstract capabilities (`web`, `read`, `write`) and a model tier (`small`, `mid`, `strong`) instead of Claude flags. Everything else is page work in `index.html` plus prompt/cleaning changes and one new copy endpoint in `quiz-server.py`.

**Tech Stack:** Python 3 stdlib helper with `unittest`; single-file page with inline JS.

**Spec:** `docs/superpowers/specs/2026-12-27-editor-and-ai-helper-batch-design.md`
**CLI research (official docs, Dec 2026):** `.superpowers/research/ai-cli-research.json` — read it for exact flags.

## Global Constraints

- Code comments: short one-liners like the existing ones, no reasoning.
- Host UI rules: mouse only; no explanatory text on the shared game screen; clicked buttons stay in place; no layout jumps; no new scrollbars except in lists.
- Wording: say "AI helper" in UI and messages, never "Claude" (except when naming the tool to install).
- README: update only lines about these features and the setup requirement.
- Never touch `question-sets/jim-test/` or the uncommitted change in `question-sets/index.js`, never stage them, never write into `question-sets/` or `save_file.js` from tests or checks, never use the page's local-save path. Skills under `.claude/skills` can only be edited with the Edit tool.
- No network in this sandbox and no AI CLI may be run for real: tests use fake executables on a temporary `PATH` (or the env overrides below) that record their arguments and print canned output.
- Checks: `python3 -m unittest discover -s tests` and the parse check `node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const js=h.slice(h.lastIndexOf('<script>')+8,h.lastIndexOf('</script>'));new Function(js);console.log('ok')"`.
- Preview checks: Browser tools, `preview_start {name: 'static'}` (port 8777, no real helper), your own tab, stub `/api/` by wrapping `window.fetch`, stub `QUIZ_SET_INDEX`/`QUIZ_SETS`/`loadScript` in the page; back up localStorage and sessionStorage first and restore them exactly; close your tab.
- Commit by path on branch `editor-ai-batch`; end commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. No AI tool installed: status says so, every AI button is disabled with the AI-helper wording, the ⚙️ 🤖 AI helper entry appears only then and only with the helper running.
2. A tool that lacks a capability (e.g. Copilot has no web search): the web picture tab and Claude-placed crops/covers are unavailable with a note, no request is sent that would fail.
3. Model fallback retries once without the model, never loops, and a real error (not a model problem) is reported once.
4. Clicking anything in the picture panel keeps its scroll position; the hover preview never shifts layout or stays stuck after the pointer leaves.
5. Copying a category to a set that already has a category of that name, or whose pictures/clips folder name is taken, keeps both intact.

---

### Task 1: The AI tool layer in the helper

**Files:** `quiz-server.py` (`claude_cmd`, `MODELS`, `run_claude` ~1077-1130, every `run_claude(` call site, `App.status` ~1266, all user-facing "Claude" messages), `tests/test_quiz_server.py`

**Interfaces — produces:**
- `AI_TOOLS = ("claude", "codex", "copilot", "gemini")`, `AI_NAMES = {"claude": "Claude", "codex": "ChatGPT", "copilot": "Copilot", "gemini": "Gemini"}`.
- `find_ai() -> str | None`: the first tool in order whose command exists and answers `--version` (exit 0); cached for the helper's life with a re-check when it was `None` and 60 s passed. Overrides: env `QUIZ_AI_CMD` (JSON list) with `QUIZ_AI` naming the tool; the old `QUIZ_CLAUDE_CMD` still means claude.
- `AI_CAN = {"claude": {"web", "read", "write"}, "codex": {"web", "read", "write"}, "copilot": {"read", "write"}, "gemini": {"web", "read", "write"}}`.
- `run_ai(prompt, need=(), timeout=300, cwd=ROOT, dirs=(), images=(), tier=None, effort=None, system=None) -> str` — `need` ⊆ {"web", "read", "write"}; raises `ApiError(503, "No AI helper was found on this computer.")` when none, `ApiError(501, "<Name> can't <search the web|look at pictures|write files> here.")` when the tool lacks a need. Per tool (exact flags from the research file):
  - claude: as today (`-p`, `--output-format json`, `--strict-mcp-config`, `--setting-sources project,local`, `--no-session-persistence`, `--system-prompt`, `--tools`/`--allowedTools` from needs: web → WebSearch,WebFetch; read → Read + `--add-dir` for each dir; write → Write,Edit + `--permission-mode acceptEdits`), tiers small/mid/strong → haiku/sonnet/opus, `--effort`.
  - codex: `codex exec --skip-git-repo-check --ephemeral --sandbox read-only|workspace-write (write) -o <tmpfile>`; web → `--search`; images → `-i <path>` each; tiers → no model flag (tool default); effort → `-c model_reasoning_effort="<effort>"`; system prompt prepended to the prompt; answer read from the `-o` file.
  - copilot: `copilot -p <prompt> -s --no-ask-user`; read → `--attachment <path>` each + `--add-dir`; write → `--allow-tool=write --add-dir <cwd>`; tiers → `--model auto`; system prompt prepended; answer is stdout.
  - gemini: `gemini -p <prompt> -o json`; tiers small/mid/strong → flash-lite/flash/pro; read → `@<path>` references in the prompt + `--include-directories <dir>`; write and web → `--approval-mode yolo` (else default); system prompt prepended; answer is the JSON `response` field.
- Model fallback: when a run fails (non-zero exit, `is_error`, or JSON error) with a model or tier flag, and the error text matches `model` (case-insensitive) or `not available|not supported|no access|does not have access|unknown model|invalid model|model_not_found`, run once more without the model/tier and effort flags. Never more than one retry.
- All helper messages say "AI helper" instead of "Claude" (e.g. "The AI helper took too long to answer. Please try again.", "The AI helper did not answer in the expected format. Please try again.").
- `App.status()` → `{"ok": True, "ai": tool|None, "ai_name": name|None, "can": [sorted needs], "tmdb": bool}`. The `"claude"` key is removed.
- Call sites keep their current model choices as tiers: categories mid/low; suggestions, alternatives, questions, surprise strong/low; picture crops/covers mid/low with need read; web images **small/low** with need web; theme generation keeps its current settings mapped to need write.

- [ ] Tests first (fake executables in a temp dir put first on `PATH`; each prints canned output and writes its argv to a file): `test_find_ai_prefers_claude_then_codex_copilot_gemini`; `test_run_ai_builds_each_tools_command` (one assertion block per tool: needs, tier, system prompt placement, image/dir flags, answer extraction); `test_run_ai_without_tool_is_503`; `test_run_ai_missing_capability_is_501` (copilot + web); `test_model_fallback_retries_once_without_model`; `test_other_errors_do_not_retry`; `test_status_reports_ai_and_capabilities`; `test_web_images_uses_the_small_tier`. Update existing tests that patch `run_claude` or read the `claude` status key.
- [ ] Implement, run the suite, commit "Run the AI helper with Claude, ChatGPT, Copilot or Gemini".

### Task 2: Helper content rules and copying categories

**Files:** `quiz-server.py` (`TYPES`/`IDEA_TYPES` ~38-45, `validate_set`, `QUALITY`/`skill_rules` ~1145-1215, `answer_only` ~280, `web_images`/`find_images` ~1290-1380, sets routes), `.claude/skills/change-questions/SKILL.md` (Edit tool), `tests/test_quiz_server.py`

**Interfaces — produces:**
- Type `choice` in `TYPES` and `IDEA_TYPES` (needs `q` like a normal question). Quality text: a choice question lists its 3 or 4 options in `q` and the answer is one of them.
- 50/50 rule in the quality text and category prompts: never true/false, this-or-that, yes/no or any two-option question or category.
- `answer_only`: alternative tails ("accept…", "also…", "or…", "aka…", Greek equivalents) are dropped, not moved to the hint; explanations still move to the hint. Hints must not contain "accept" phrasing either: drop a hint segment that starts with an `EXTRA_WORDS` word. Applied to every AI answer path (questions, suggestions, alternatives, surprise) — find and cover any path that skips it.
- `find_images` / `web_images` accept `seen` (list of up to 100 URLs): the prompt lists them as already shown and the result drops any of them.
- `App.copy_category(to_sid, from_sid, index) -> {"id": to_sid, "name": new_name}` and route `POST /api/sets/<to>/copy-category` body `{"from": sid, "cat": index}`: reads the source with `read_set` (draft or finished), refuses when the target already has `MAX_CATS` categories (400 "That question set is full."), renames on a name clash as "<name> (2)", "(3)"…, copies the category's `clips`/`media` folder from the source set folder to a free folder name in the target and points the copy at it, appends to the target and saves it with `save_draft` or `save_set` by the target's kind (a finished target with an incomplete source category → 400 "That category isn't finished yet.").
- SKILL.md: bullets for the 50/50 rule and the `choice` type (`🔢 Multiple choice`, no Second guess).

- [ ] Tests first: `test_choice_type_is_valid_and_needs_a_question`; `test_quality_forbids_fifty_fifty`; `test_answer_only_drops_accept_tails_and_accept_hints`; `test_every_ai_answer_path_cleans_answers`; `test_web_images_skip_seen_links`; `test_copy_category_between_draft_and_finished_sets` (with a media folder copied, name clash, full target, unfinished into finished refused); `test_copy_category_over_http`.
- [ ] Implement, run the suite, commit "Add multiple choice, drop 50/50 and accept tails, skip seen pictures, copy categories".

### Task 3: Page — AI helper wording, capabilities, multiple choice in play

**Files:** `index.html` (`CLAUDE_OK` ~732, `AI_OK` ~1483, `aiNoteHtml`/`aiHelpHtml` ~1547, notes ~1297/2970, every "Claude" string, boot status ~5522, settings menu ~1289, `CAT_TYPES` ~1484, the power-up buttons on the question screen ~3166, rules PDF ~4602), `README.md`

**Interfaces — consumes:** Task 1's status `{ai, ai_name, can}`; Task 2's `choice` type.
**Produces:** `AI = { tool, name, can: Set }`, `AI_OK()` (helper running and a tool found), `AI_CAN(need) -> bool`.

- [ ] Replace every "Claude" in page text with "AI helper" wording (e.g. "The AI helper is ready.", "The AI helper isn't available: the quiz helper isn't running.", "No AI helper was found on this computer."). Gate the web picture tab, "↺ Let the AI helper choose" crops/covers and theme making on `AI_CAN('web'|'read'|'write')`, with a short note when the tool can't.
- [ ] ⚙️ → 🤖 AI helper menu entry only when `HELPER && !AI.tool`: a popup naming the four supported tools (Claude Code, ChatGPT's Codex CLI, GitHub Copilot CLI, Gemini CLI), saying to install and sign in to one, then close the helper window and start `start-quiz.command` again. The "?" help popup uses the same list.
- [ ] `CAT_TYPES` gets `['choice', '🔢 Multiple choice']`. On the question screen the Second guess button is disabled on a `choice` square (title "Second guess can't be played on multiple choice"); the rules PDF says so in one line when a chosen category is multiple choice.
- [ ] README: setup line lists the four tools; mention multiple choice.
- [ ] Preview checks: status with no AI → menu entry and popup, AI buttons disabled; status with copilot (`can` without web) → web tab disabled with note; a `choice` square disables Second guess; parse check, suite, commit "Say AI helper, follow the tool's capabilities and add multiple choice".

### Task 4: Page — scouting pictures

**Files:** `index.html` (picture panel `picPanelHtml` ~2120-2160 and CSS ~359-370, thumbnails in `btHtml` rows ~1690-1720, `findPictures`/`panelPictures`, `picRender`, row "No picture" ~1811/1964/2057)

- [ ] Hover preview: one floating preview element (fixed position, pointer-events none, above everything, sized up to ~40vw × 40vh scaled by `--k`, near the pointer, kept inside the window) shown on `mouseover` of any editor thumbnail or picture candidate and hidden on `mouseout`/scroll/render. Silhouettes preview in colour. No layout change.
- [ ] Picture panel larger (e.g. width min(1400px, 94vw), grid 5 columns at that width); every re-render of the panel keeps the scroll position of its scrolling element(s), including after "↻ More", source tabs, picking a candidate, crop/cover edits.
- [ ] "↻ More" on the web tab sends `seen` (the links already listed for that question) to `POST /api/images/find`.
- [ ] A suggestion or question row showing "No picture" gets `↻ Try again` that asks for pictures again for that row (same request as the first fill, clearing the row's failure).
- [ ] Preview checks with stubbed pictures (data: URLs or local files): hover shows/hides the preview with no layout shift; scroll kept after each button; More sends `seen`; retry re-requests; parse check, suite, commit "Make picture scouting easier".

### Task 5: Page — set name, copy category, audio clipping

**Files:** `index.html` (first step of the editor `step: 'mode'`, editor header/name, draft name, category heading ~1688, set list row ~2910, trim page ~2654-2740 and `isClips`/theme handling), `README.md`

**Interfaces — consumes:** Task 2's `POST /api/sets/<to>/copy-category`.

- [ ] First step has a "Set name" field (stored in `ED.name`, so it reaches the draft file and the draft row). The editor shows the name with ✎ Rename at all times for a new set (draft); saving keeps it (the save step pre-fills it).
- [ ] Each category heading gets `⧉ Copy to…` (helper only): an inline list of the other sets (finished and drafts, from the index plus browser-only drafts excluded), each a button; sets at `SET_CAT_MAX` categories disabled; click sends the copy request and shows "Copied to “<set>”." Copying from an unsaved new set first writes its draft so the source exists.
- [ ] Theme tune categories: find why the clipping page or its button isn't offered for them and make it work like songs (5-second clips, `CLIP_MAX`). Rename every "✂ Song clips" label (editor heading, set list, page title) to "✂ Audio clipping"; the button shows for any category with audio (`isClips`).
- [ ] Preview checks with stubs: name field at the start lands in the draft body; rename in the editor; Copy to lists sets and sends the right body; a theme category shows ✂ Audio clipping and opens the page with its tunes; parse check, suite, commit "Name sets from the start, copy categories and clip theme tunes".
