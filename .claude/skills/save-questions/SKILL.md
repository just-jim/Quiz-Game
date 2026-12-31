---
name: save-questions
description: Extract quiz questions from text, files, links or an existing set and add them to the host's Saved questions, marked for review. Use when the user asks to save, import, extract or collect questions for later.
---

# Save questions for later

The quiz keeps a list of **Saved questions** that the host can reuse when making sets. Questions you import wait in ☰ → 🗃️ Saved questions → **To review**. There the host keeps or rejects them one card at a time: a kept one moves to the **Extracted** tab (it gets `"extracted": true`), apart from the host's own **My selections**, and a rejected one is deleted.

## Where they go

- Add them to `my-data/saved-questions.js`. That file is this computer's own list, and git ignores it. If it doesn't exist yet, start the helper once (`start-quiz.command`) so it creates the folder, or create the file yourself.
- **Never** write `saved-questions/questions.js` or anything in `saved-questions/media/` unless the user asks. Those hold the repo's default data, which only ☰ → 📦 Default data → Store writes.
- If the helper is running, the user should close and reopen the Saved questions window afterwards so it reads the file again.

The file assigns one JSON list:

```js
window.QUIZ_SAVED = [
  { "id": "s-k3x9a7q2", "type": "", "q": "Which planet has the most moons?", "a": "Saturn", "h": "Over 140 known", "points": 600, "tags": ["space", "science"], "added": "2026-12-30T18:00:00", "review": true }
];
```

Keep every question that's already in the file. Add the new ones at the start.

## Fields

- `id`: `s-` followed by 6 to 20 lowercase letters and digits. It must be unique in the file.
- `type` is the category type:
  - `""` for plain questions
  - `choice`: put the 3 or 4 options in `q`
  - `ballpark`: a closest-wins number in `a`
  - `music`: the song in `a`, the artist in `h`, no `q`
  - `theme`: the film or series in `a`
  - `still`: the film, written "Title (year)"
  - `logo`: the brand
  - `zoom`: what the close-up shows
  - `figure`: the person or character
  - `map`: a place or event in `a`, with `pin`
- `q` is the question. Leave it out for `music`, `theme` and the picture types.
- `a` is the answer, kept short.
- `h` is optional extra details, shown with the answer.
- `points` is optional: 200, 400, 600, 800 or 1000, from "most of the table knows" up to "only the sharpest".
- `pin` is for `map` questions only: `{ "lat": 48.86, "lon": 2.29 }` with 2 decimals.
- `img` is for picture types, and optional for `map`: `{ "url": "https://…" }`, a direct link to the image file.
- `clip` is for songs, and optional: `{ "url": "<Apple preview link>", "start": 12.5 }`. Without it, the editor finds a clip when the question is used in a set.
- `tags`: 2 to 5 short lowercase tags (topic, era, place) so the host can find it later.
- `added` is the time, as `YYYY-MM-DDTHH:MM:SS`.
- `review: true` is always set on imports.

## Rules

- Check facts. An answer must be clearly right, and a question must have only one fair answer.
- Don't add a question the file already has, even reworded.
- Say how many questions you added and of which types, and remind the user to review them in ☰ → 🗃️ Saved questions → To review.
- Don't commit or push unless the user asks.
