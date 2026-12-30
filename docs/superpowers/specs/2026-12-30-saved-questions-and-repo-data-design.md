# Saved questions and repo data

## Why

The host wants to collect good questions over time and reuse them in later sets, for any category type. Anyone who opens the game for the first time, on GitHub Pages or from a fresh clone, should start on a clean slate. They get the repo's sets and saved questions, but no teams, players or game history. The host's own data stays in the repo, so they can restore it on demand. The app calls the bank **Saved questions** everywhere.

## Part 1: repo data and user data

### Today

Everything is one copy, and every copy is tracked by git:
- `question-sets/index.js` lists the sets.
- `question-sets/settings.js` holds the theme, the active set and the quiz name.
- `question-sets/<id>/` holds each set.
- `save_file.js` holds teams, players and games.

The helper writes all of these. That makes the host's play data part of the repo.

### New layout: default data and private data

The repo holds the **default data**. The app only reads it, except for **Store** (below).

| What | Default data (tracked in git) | Private data (git-ignored `my-data/`) |
|---|---|---|
| Sets | `question-sets/<id>/`, listed in `question-sets/index.js` | `my-data/sets/<id>/`, listed in `my-data/sets/index.js` |
| Saved questions | `saved-questions/questions.js` and `saved-questions/media/` | `my-data/saved-questions.js` and `my-data/saved-media/` |
| Teams, players, games | `default-data/save.js` | `my-data/save.js` |
| Settings (theme, active set, quiz name) | `question-sets/settings.js` | `my-data/settings.js` |

**Every set in the app's lists is a private set.** The app reads and writes only private data. Editing, deleting and saving never need to ask where a set came from.

### First run

When there's no `my-data/` folder, or this browser has no storage on the web:
- Every default set is copied into the private sets.
- The default saved questions are copied into the private saved questions.
- There are no teams, players or games.
- The settings come from the defaults.

On the web, the private copy lives in this browser's storage, as browser sets do today. Each set's song and picture files are still read from the site's `question-sets/<id>/` folder rather than copied into the browser. *My call:* on the computer, the helper serves the page's `question-sets/…` addresses from `my-data/sets/…`. That way the page uses one address for set files everywhere.

### ☰ → 📦 Default data (its own window)

**Restore**, each part with its own button. When a part finishes, the window says what changed, for example "2 sets restored".
- **Sets:** a checklist of the default sets. One that already exists in the private sets says "replaces your copy" and asks for a confirmation.
- **Saved questions:** adds back every default saved question that is missing, by id.
- **Teams, players and game history:** adds the default ones. Items with the same id are skipped.

**Store** is only available on the computer with the helper, since it writes into the repo files. It asks for a confirmation, then reports what it wrote.
- **Sets:** a checklist of the private sets. A set that already exists in the default data is overwritten by the private copy, with your edits.
- **Saved questions:** the private list replaces the default list. Questions still waiting for review are left out.
- **Teams, players and game history:** the private ones replace the default ones.

After a Store, the window says the repo files changed and need committing.

### Clear all data

Clear all data removes the private teams, players, games and sets. Saved questions stay. Their used counts drop to zero by themselves (see Part 2). Default sets can be brought back from 📦 Default data.

The Saved questions window also has **🗑 Clear saved questions**, which asks for a confirmation first.

### Migration of this computer

This is a one-off that I do by hand:
- Every current set goes to `my-data/sets/`, including jim-test with your uncommitted edits and pokemon.
- `save_file.js` goes to `my-data/save.js` and also to `default-data/save.js`.
- `settings.js` goes to `my-data/settings.js`, and the tracked file goes back to the committed defaults.
- The default sets in the repo become christmas-dinner and new-years-s-eve. jim-test is removed from the repo; your copy stays private.
- `save_file.js` is removed from the repo. Its data lives on in `default-data/save.js`.

## Part 2: saved questions

### A saved question

```
{ id, type, q, a, h, choices, pin, img: {url|file}, clip: {url, start, len, rev}, points, tags: [], added, review: true }
```

- `type` is one of the category types (`""`, choice, music, theme, ballpark, still, logo, zoom, figure, map).
- `points` is the suggested level.
- Images keep their link. A picture that only exists as a local upload is copied into the saved-media folder.
- Songs keep their preview link and the chosen part, so no audio is copied.
- `review: true` marks an import that the host hasn't checked yet.

### Used count

Used is counted live and never stored. It's the number of the user's visible sets that contain the question. A set question remembers `bank: <id>` when it comes from the bank, and a same-text match counts too. Deleting a set lowers the count, which is what the host wants.

### Saved questions window (☰ → 🗃️ Saved questions, desktop size)

- **Tabs:** All, and To review (N).
- **Toolbar:**
  - a search box, with a "Fuzzy" toggle. It searches the question, answer, extra details and tags.
  - a type filter
  - tag chips to filter by
  - a sort: newest, most used, least used, type
- **Each row:**
  - the type icon
  - the question in white and the answer in gold, as on the idea lines
  - its tags
  - "used in N sets"
  - ✎ edit, 🏷 Auto-tag (AI helper: 3–5 short tags) and 🗑 delete
- **+ New question:**
  1. pick a category type
  2. write it, using the same field panels the set editor uses for that type (map pin and photo, song search, picture panel)
  3. add tags
- **💡 Suggestions:** only when pressed, never on its own. It works like the editor's ideas: an optional steer box and ↻ More. Each suggestion can be saved, and a saved one is marked reviewed.
- **🗑 Clear saved questions** sits in the footer. Restoring the defaults is done from 📦 Default data.

### To review: one question at a time, swipe style

- One big card shows the question, the answer, details, tags and the photo, pin or clip.
- **Keep** clears the review flag. It's ✓, → or a swipe right.
- **Reject** deletes the question. It's ✗, ← or a swipe left.
- The card flies off with a tilt, and the next one slides in.
- ✎ edits the card before deciding, and ↶ undoes the last decision.
- A counter shows "4 of 23". At the end it shows "All reviewed 🎉".

### In the set editor

- The Ideas column gets a third tab, **🗃️ Saved**, next to From Jeopardy and Ideas. Inside it:
  - sub-tabs **All** and **Only <category type>**
  - the same search with the fuzzy toggle
  - a **Show used** toggle. It's off by default, so used questions are hidden.
  - With it on, each used question shows "used in N sets".
- Clicking a saved question uses it, just like an idea. A question of another type is adapted where the fields match: the answer and details always, the question text when the category has one.
- A **💾** icon on idea rows and on picked question rows saves that question to the bank. It's small and quiet. Once saved, it turns into a filled 💾 that can't be pressed.

### Imports by Claude Code

A new project skill, `.claude/skills/save-questions/SKILL.md`, explains:
- the file format
- writing to `my-data/saved-questions.js` with `review: true`
- never touching the repo file unless asked

That way, "extract these and save them" always lands in To review.

### The helper (server)

New endpoints:
- read and write the user's saved questions (the same atomic write as sets)
- **ideas for a type, on demand:** this reuses the ideas prompt per type, without a set
- **auto-tag one question**
- **first-run copy**
- **Default data restore and store**

The tests use mocked banks and sets only.

## Not in scope

- Syncing between computers.
- Tags shared between users.
- Media de-duplication.

## Approaches considered

1. **Default data copied to private data on first run (chosen, the host's idea).** Every set the app shows is private. The defaults are only touched by Restore and Store.
2. **Repo sets shown in place, with a private copy made on the first edit.** This was dropped because it needs special cases for every edit and delete. Also rejected: **one layer with a "from repo" flag per item**. This is simpler at first, but every save rewrites tracked files. That's the problem we have today.
3. **Git-ignore the current files.** This loses the host's data from the repo, which the host doesn't want.
