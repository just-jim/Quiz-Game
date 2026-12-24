---
name: change-questions
description: Replace the quiz categories and questions. Either run a sparring session with the user (suggest many categories, draft questions for the six they choose, offer 10 alternatives for every question they want to change) or, in surprise mode, pick everything yourself without showing the user any questions. Then update the game and the players' rules PDF. Use when the user wants new questions, new categories, or a quiz for a different group or event.
---

# Change the quiz questions

The game is a Jeopardy-style quiz in `quiz-game.html`: 6 categories × 5 questions worth 200, 400, 600, 800 and 1000 points. Teams write answers on paper, so every answer must be short.

Work through the steps below as a conversation. Ask one thing at a time, keep messages scannable, and never move to the next step until the user has chosen.

## 0. Choose the mode

Ask the user which way they want to do it:

- **Build it together** (recommended when the host wants control): follow steps 1 to 6.
- **Surprise me**: you choose the categories and all 30 questions, and the user never sees them. This suits a host who wants to play along. Follow the "Surprise mode" section, then steps 5 and 6.

## Surprise mode

1. Do step 1 (understand the group) and ask which language to use. Ask nothing about the content itself.
2. **Leave out the music category unless the user asks for it.** It needs the host to prepare song clips, which would reveal the songs. If they do want it, tell them they will see the song titles when they prepare the clips.
3. Pick 6 varied categories that suit the group, mixing classic trivia with other kinds as described in step 2. Write all 30 questions to the quality rules in step 3.
4. Check your own work before applying:
   - every fact is correct
   - every answer is short
   - difficulty rises from 200 to 1000
   - no two questions overlap
   - every question has exactly one right answer
5. **Never reveal the content.** Don't put questions, answers or hints in your messages, in summaries or in output you print while editing and verifying. Don't paste parts of `quiz-game.html`.
6. Tell the user only the 6 category names, which they will see on the board anyway, unless they ask for a full surprise.
7. Remind the user that the answers now sit in the set's file in `question-sets/`, so they shouldn't open it or choose 👁 View before the game.

## 1. Understand the group

Unless the user already said it, ask one short question about who is playing: how many people, ages, language, how competitive, and anything they all share (work, a hobby, an occasion). The answer decides which categories will land.

## 2. Suggest categories

- Offer **at least 20 categories**, grouped by kind (for example words and language, guessing and logic, pop culture, everyday mysteries, light-hearted, music). Give each one a single example question with its answer.
- Mix in categories that are not classic trivia, so people who are not trivia fans still get their moment.
- Two categories have special handling in the game. Both are optional, so offer them when they fit:
  - **Music** (`type: 'music'`): the host plays a short clip and teams name the song, with 50 extra points for the artist. Difficulty comes from how well-known the song is.
  - **Estimation** (`type: 'ballpark'`): teams write a number and only the closest team scores. No points are lost and power-up cards can't be used.
- End with your 3 recommended picks and why, then let the user choose 6. If they keep some and want more ideas, give new options they have not seen yet.

## 3. Draft the questions

For each chosen category show a table with the points, the question and the answer.

- **Short answers**: a word, a name, a number or a short phrase that fits on paper.
- **Rising difficulty** from 200 to 1000.
- **Correct facts only.** Use facts you are confident about, word questions so they have exactly one right answer (for example "closest star *system*"), and flag anything disputed. Put accepted alternatives or a one-line explanation in the host hint.
- Music: list the songs with the artist as the hint, ordered from most to least well-known.
- Estimation: give approximate answers with `~`.
- **No repeats:** read every set in `question-sets/` first and don't reuse any of their questions (or songs), even reworded. The same goes for the 10 alternatives and for surprise mode.
- **Other languages:** write the questions in the chosen language, but keep names in their original language and spelling instead of translating or transliterating them: people, characters, fictional places and things (Hogwarts, Middle-earth, Gandalf), titles of films, books and songs, brands, spells and breeds. Use the local word only for real places and things that have a well-known local name, such as countries, planets or stars.

## 4. Revise

- Ask which questions the user wants to change. They will name them like "Trivia 200 and 600".
- For **each** question they name, give **10 numbered options** with short answers, all different from anything already shown.
- Accept their own questions or rewording, and repeat until they are happy.
- Before changing any files, show the complete final list of all 30 questions and answers and get a clear yes.

## 5. Apply the changes

1. **Question set** — each set is its own script file in `question-sets/`. The page loads these files directly, so they work with or without the helper.
   - Save the new set as `question-sets/<id>.js`, where `<id>` is a short lowercase name with dashes, for example `office-party`. The file assigns one JSON object:

     ```js
     (window.QUIZ_SETS = window.QUIZ_SETS || {})["office-party"] = { "name": "Office Party Quiz", "categories": [...] };
     ```

   - Add the set to `question-sets/index.js`, which lists every set: `window.QUIZ_SET_INDEX = [{ "id": "office-party", "name": "Office Party Quiz", "updated": "2026-12-24T20:00:00" }, ...];`
   - The host picks the set to play from ⚙️ → 📋 Question sets… on the setup screen. Leave `christmas-dinner.js` and the `BUILTIN_CATS` array in `quiz-game.html` as they are. The page only uses `BUILTIN_CATS` if no set file can be loaded.
   - The categories follow these rules:
   - Each category is `{ name, type?, qs: [...] }` with exactly 5 questions in point order.
   - A question is `{ q, a, h?, closest? }` where `h` is an optional hint shown to the host with the answer.
   - Add `closest: true` to any question outside the estimation category whose answer is a year or a big number, such as "In what year did the Titanic sink?". The question then follows the estimation rules: the closest team wins, ties all score, no points are lost and cards can't be used. The screen also shows "🎯 Closest answer wins". Tell the user which questions you marked, and keep the "Year questions" bullet in the rules PDF in line with them.
   - Music entries leave out `q`. Their `a` is the song and `h` is the artist.
   - Keep category names short enough for the board headers (about 25 characters at most).
   - Keep exactly 6 categories.
   - **Special categories are switched on only by their `type`.** If no category has `type: 'music'`, none of the song features are used: clip playback, the play counter, the Song + artist button and the artist bonus. Likewise, without `type: 'ballpark'` nothing uses closest-team-wins, the missing penalty or the card restriction. **Never remove that code.** Only leave the type out of the set, so the features can come back later.
2. **Song clips** — if there is a music category, tell the user to put the clips in `songs/` as `200.mp3`, `400.mp3`, `600.mp3`, `800.mp3` and `1000.mp3`, each about 2 seconds long. Without the files the game tells the host to play the clip from a phone. Song files are ignored by git because they are copyrighted.
3. **Rules PDF** — every set has its own rules PDF next to it, `question-sets/<id>.pdf`, which the 📄 Rules button opens. Build it from the set file. `tools/rules-pdf.swift` reads the category names and special categories from the set by itself:
   - It shows the song bullet and "(or plays the song)" only when there is a music category.
   - It shows the estimation bullet and the card restriction only when there is an estimation category or `closest` questions.
   - It shows the "Year questions" bullet naming the categories with `closest` questions.

   Pass the quiz name with `--title`: the `name` in `question-sets/settings.js`, or the page `<title>` if there is no settings file. The build prints `content ends at y=…`, which must stay below `801.89`. If it doesn't fit, tighten spacing in the script rather than shrinking the text.

   ```bash
   mkdir -p "$TMPDIR/mc"
   swiftc -module-cache-path "$TMPDIR/mc" tools/rules-pdf.swift -o "$TMPDIR/rules-pdf"
   "$TMPDIR/rules-pdf" question-sets/<id>.pdf --set question-sets/<id>.js --title "<quiz title>"
   swiftc -module-cache-path "$TMPDIR/mc" tools/render-pdf.swift -o "$TMPDIR/render-pdf"
   "$TMPDIR/render-pdf" question-sets/<id>.pdf "$TMPDIR"
   ```

   Then look at `$TMPDIR/page1.png`.
4. **Saved games** — the browser keeps game progress in `localStorage` under `dinnerQuiz.v1`, and the chosen set under `dinnerQuiz.set`. Choosing a different set starts a new game.
5. **From the page** — with the helper running (`start-quiz.command`), the host can do all of this without Claude Code: ⚙️ → 📋 Question sets… → + Set. The helper (`quiz-server.py`) follows this skill's quality rules through `claude -p`, and it writes the set file, the index and the rules PDF itself. Without the helper, the host can still make a set by hand (+ Set → ✍️ Write it yourself) or edit, rename or delete an existing one (👁 View → ✎ Edit this set, ✎ Rename, 🗑 Delete). Chrome and Edge save it straight into `question-sets/`; other browsers download the files to move there. A hand-made set can have at most one song-clip category and one closest-wins category. The helper rebuilds any rules PDF that is older than its set when it starts.

## 6. Verify

Open `quiz-game.html` in the browser preview at 1920×1080 and start a new game. Then:

- Open several questions, including the longest one, through question, timer and answer. Check that nothing overlaps or runs off screen. Questions over 60 characters automatically get a slightly smaller font.
- Check there are no console errors.
- In surprise mode, check the fit by measuring rather than by screenshots, and don't show the user any question or answer screens.
- Clear the test game afterwards.

## Don't

- Don't change the scoring rules, power-ups, timer or theme unless the user asks.
- Don't commit or push unless the user asks.
