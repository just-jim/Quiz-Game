# Draft question sets in the repo

## Why

The host wants unfinished question sets kept in the git repo, so that after cloning the project on another machine they can continue a set where they left off. Today the one unfinished set lives only in the browser (`localStorage` key `dinnerQuiz.draft`), and each saved set's suggestions live only in the browser too (`dinnerQuiz.sugg.<id>`).

## Goals

- An unfinished new set is a question set folder, `question-sets/<id>/set.js`, listed in `question-sets/index.js`, like a finished set.
- Every set file says whether it is a draft or finished.
- Any number of drafts can exist at once.
- A draft keeps everything needed to continue: the step, the players' description and other editor choices, the categories and questions so far, each category's suggestions and steering notes.
- Finished sets keep their suggestions in their file too, so editing one on another machine keeps the suggestion tabs.

## Non-goals and anti-goals

- A draft is never played: no "Use" for drafts, the game never picks one at startup, and the helper refuses to make one the active set.
- Pictures and song clips are not downloaded or cut for drafts; that happens when the set is finished, as today.
- Surprise me is not drafted (it builds and saves in one go, as today).
- No merging of a draft edited on two machines at once; git handles that.

## Approaches

1. **Drafts as normal set folders with a `draft` property** (chosen). Matches the host's request for a property on the set, keeps one list and one folder layout, and moves with the repo.
2. A separate `question-sets/drafts/` folder. Rejected: the draft/finished difference would be where the file is, not a property of the set, and it needs a second listing.
3. Drafts kept in the browser only, as now. Rejected: doesn't survive a clone.

## Design

### Set file

- A draft's file has `"draft": true`. A finished set saved from now on has `"draft": false`. A set without the property (every set saved before this change, and sets written by the change-questions skill) counts as finished.
- A draft may be incomplete: no name yet, fewer categories, categories without names, questions without a question or answer. It still holds at most `MAX_CATS` categories and 5 questions per category, and its fields are cleaned like a finished set's (unknown fields dropped).
- A draft's file also has `"editor"`: the editor's own state needed to continue (step, mode, players' description, language, chosen tab and the other fields the page keeps in today's browser draft), without the passing state (open panel, busy, errors, menus).
- Draft and finished files both have `"suggestions"`: the same list the page stores today under `dinnerQuiz.sugg.<id>` (per category name: list, hidden, steer). The game ignores it.
- The index entry of a draft has `"draft": true`.

### Helper

- Reading: a finished set must pass today's checks to be read for play. A draft is read with the looser draft checks. Both appear in the set list; drafts with `"draft": true`.
- Saving a draft: `POST /api/sets` or `PUT /api/sets/<id>` with `"draft": true` in the body. Loose checks, no picture downloads, no clip cutting.
- Finishing: saving with `"draft": false` (or no `draft`) runs today's full checks, downloads pictures, cuts clips and writes `"draft": false`. A failed check leaves the draft as it was.
- When a draft is finished its folder is renamed to the slug of its final name if that name's folder is free, so finished sets don't keep a placeholder id. (Builder's call: drafts are never played, so nothing in the game history points at a draft id.)
- A new draft with no name yet gets the id `unfinished-set` (then `-2`, `-3`…).
- `PUT /api/settings/set` refuses a draft. Deleting a draft removes its folder for good. "Keep at least one question set" counts finished sets only. Renaming works for drafts.

### Page

- The editor writes a new set as a draft file a moment after each change (the same short wait the auto-save uses), once there is anything to keep (today's rule: past the first step, or a players' description typed). The first write gets the id from the helper; later writes go to that id.
- "+ Set" always starts a new draft; it no longer asks to discard the old one.
- The question sets list shows each draft as a 📝 row (as today's single draft row) with ▶ Continue, ✎ Rename and 🗑 Delete, and no "Use". Finished sets are unchanged.
- ▶ Continue opens the draft where it was left, from its file (also without the helper, since the file is loaded like any set file).
- Save set finishes the draft (see Helper). Until then nothing changes for finished sets: Save set still checks every question first.
- The game never plays a draft: loading a set for play refuses a draft, and the startup pick skips drafts.
- Editing a finished set: its suggestions are saved into its file with the set (auto-save and Save set), and read from the file when editing starts; the old browser copy is used only when the file has none.
- Without the helper, a draft can't be written to a file. The page keeps it in the browser (any number, each under its own key) and writes each to a file the next time it finds the helper, then drops the browser copy. Today's single browser draft (`dinnerQuiz.draft`) is moved the same way.
- After a reload while saving, today's "was it saved?" check still works: a finished set of that name means the draft was finished.

### Skill and docs

- The change-questions skill writes finished sets; it gets a line saying sets with `"draft": true` are someone's unfinished work and are left alone.
- README: not changed unless the host asks.

## Left to the builder

- Exact names of the new functions and the shape of the page's pending-draft keys.
- How the editor tracks the draft's id (a field on the editor state).
- Where in the list drafts sit (above the finished sets, newest first, as today's draft row sits above).
