# Real Jeopardy suggestions in Build from scratch

Agreed with the host in chat, 2026-12-27. *(call)* marks choices made for the host and stated to them.

## The file

- `jeopardy_real_questions.json` (project root, committed): `{ "<CATEGORY>": { "200": [ {q, a, "us-specific"?: true}, … ], …, "1000": […] } }`. 778 categories, about 6,700 questions; some categories have few questions or miss a points level.
- A one-off pass removes questions that are obviously US-only (NFL/MLB/NBA, specific presidents' lesser facts, governors, state trivia, US-only TV, brands, laws) and marks `"us-specific": true` on US-flavoured ones people outside America may still know. Categories left with no questions are removed.
- Questions stay in English, word for word, whatever the set's language.

## Choosing categories (step `cats`)

- A **slots row** at the top: the chosen categories in order, then empty slots up to `SET_CAT_MAX` (12); at least `SET_CAT_MIN` (3) needed. Clicking a filled slot removes it. Clicking an empty slot opens an inline name field with the type pill, for a custom category (replaces today's "Your own category" row).
- Below, separated, the **suggestions** with two tabs:
  - 🎯 **Jeopardy**: about 12 category names from the file that the AI helper picks for the players' description and the extra instructions; ↻ More gives new ones, never repeating those shown. Without the AI helper: a random 12 from the file.
  - 💡 **AI ideas**: today's suggestions, unchanged.
- Each tab loads only when first opened and shows the loading mark while it loads *(call)*. Clicking a suggestion fills the next free slot (again to free it). The one-closest-wins rule still applies.
- Jeopardy categories show their name in the file's style (as in the file) with no type (normal questions), and the 🎯 mark; the host can retype them with the pill *(call)*.

## Choosing questions (step `questions`)

- A category is linked to the file when it was picked from the Jeopardy tab (it keeps `jeopardy: "<file category name>"`, kept through renames and in drafts) or its name matches a file category exactly, case-insensitive *(call)*.
- Linked categories get two tabs in the suggestions column: 🎯 **Jeopardy** and 💡 **AI ideas** (today's). Unlinked categories have no tabs, as today.
- Jeopardy tab: per difficulty, up to 10 of that category's questions at that points level, picked by the AI helper for the players and instructions; all of them when there are 10 or fewer, or without the AI helper. A level with none says "None at this level." Flagged questions show 🇺🇸 with the title "US-specific: check it suits the players". Questions already used in a saved set are left out (the existing no-repeat rule).
- Choosing, swapping and dragging work as with AI suggestions.

## Helper

- Reads the file once (cached by modification time); missing file → the Jeopardy tabs don't appear.
- The AI helper gets only the category names (for picking categories) or one category's questions (for picking questions), never the whole file. Small-tier model, low effort *(call)*.
