# Editor and AI helper improvements (batch, 2026-12-27)

Agreed with the host in chat. Each item is the host's request; lines marked *(call)* are choices made for the host and stated to them.

## Pictures

1. **Hover preview.** Hovering a picture thumbnail anywhere in set creation or editing (suggestion rows, chosen questions, the picture panel's candidates) shows a bigger preview of that picture next to the pointer, without moving anything. All picture types (still, logo, zoom, figure). For a silhouette the preview shows the colour picture *(call)*.
2. **Bigger picture panel, scroll kept.** The panel for choosing a picture (movie stills and the other picture types) is bigger. Clicking a candidate, "↻ More", a source tab or any other button in it never changes its scroll position.
3. **Web "More" without repeats.** The page sends the links it already shows for that question; the helper leaves them out of the web search answer.
4. **Retry for "No picture".** A suggestion or question row that shows "No picture" gets a ↻ Try again button that asks the AI helper for pictures again.
5. **Smallest model for the web picture search.** Only the web image search runs on the smallest, cheapest model (Claude: Haiku, low effort). Placing zoom crops and logo covers stays on Sonnet *(call)*.

## Questions and categories

6. **No 50/50.** The AI helper never suggests 50/50 categories or questions (true or false, this or that, yes or no, two options).
7. **Multiple choice type.** A new category type for questions with a few written options (one of 3 or one of 4). The options stay in the question text. Second guess can't be played on these squares (its button is disabled there). The AI helper uses this type for that kind of category. Icon and label: `🔢 Multiple choice` *(call)*. Type id `choice`.
8. **No "accept X".** Answers lose any "accept …/also …/or …/aka …" tail after the AI helper answers; the removed alternatives go to the host hint *(call)*.
9. **Set name from the start.** The first step of making a set has a name field; the name can be changed in the editor at any time while the set is a draft.
10. **Copy a category to another set.** Each category in the editor has "⧉ Copy to…", listing the other sets (finished and unfinished). The chosen set gets a copy of the category, with its pictures and clips. Sets at the category maximum are disabled. Needs the helper.
11. **Audio clipping for theme tunes.** Theme tune categories get the same clipping page as songs, reachable from the category in the editor; the "✂ Song clips" button is renamed "✂ Audio clipping" everywhere.

## AI helper

12. **"AI helper", not "Claude".** All page text and helper messages say "AI helper" (or name the detected tool where the host must act on it, e.g. install). README setup lists the four supported tools.
13. **Model fallback.** When the AI tool reports the requested model isn't available, the helper retries the same request once with the tool's default model.
14. **Four AI tools.** The helper uses the first one found, in this order: Claude (`claude`), ChatGPT (`codex`), Copilot (`copilot`), Gemini (`gemini`). No chooser. A feature a tool can't do (web search, looking at a picture, writing theme files) is unavailable with that tool and says so in the editor. The commands for codex, copilot and gemini are built from their official docs and can't be tried in this sandbox.
15. **⚙️ → 🤖 AI helper** appears in the settings menu only when the helper is running and none of the four tools is found. It explains how to install one of them.
