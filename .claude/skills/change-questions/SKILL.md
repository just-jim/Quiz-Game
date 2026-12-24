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
7. Remind the user that the answers now sit in `quiz-game.html`, so they shouldn't open that file before the game.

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

## 4. Revise

- Ask which questions the user wants to change. They will name them like "Trivia 200 and 600".
- For **each** question they name, give **10 numbered options** with short answers, all different from anything already shown.
- Accept their own questions or rewording, and repeat until they are happy.
- Before changing any files, show the complete final list of all 30 questions and answers and get a clear yes.

## 5. Apply the changes

1. **Game** — edit the `CATS` array near the top of the script in `quiz-game.html`:
   - Each category is `{ name, type?, qs: [...] }` with exactly 5 questions in point order.
   - A question is `{ q, a, h?, closest? }` where `h` is an optional hint shown to the host with the answer.
   - Add `closest: true` to any question outside the estimation category whose answer is a year or a big number, such as "In what year did the Titanic sink?". The question then follows the estimation rules: the closest team wins, ties all score, no points are lost and cards can't be used. The screen also shows "🎯 Closest answer wins". Tell the user which questions you marked, and keep the "Year questions" bullet in the rules PDF in line with them.
   - Music entries leave out `q`. Their `a` is the song and `h` is the artist.
   - Keep category names short enough for the board headers (about 25 characters at most).
   - Keep exactly 6 categories.
   - **Special categories are switched on only by their `type`.** If no category has `type: 'music'`, none of the song features are used: clip playback, the play counter, the Song + artist button and the artist bonus. Likewise, without `type: 'ballpark'` nothing uses closest-team-wins, the missing penalty or the card restriction. **Never remove that code.** Only leave the type out of `CATS`, so the features can come back later.
2. **Song clips** — if there is a music category, tell the user to put the clips in `songs/` as `200.mp3`, `400.mp3`, `600.mp3`, `800.mp3` and `1000.mp3`, each about 2 seconds long. Without the files the game tells the host to play the clip from a phone. Song files are ignored by git because they are copyrighted.
3. **Rules PDF** — in `tools/rules-pdf.swift`:
   - Update the `cats` array, which draws the category boxes.
   - Update the "Special categories" bullets: keep a bullet only for the music and estimation categories that still exist, using their new names. If neither exists, remove the whole "Special categories" section.
   - Remove the other rule text for a missing special category:
     - Without music, drop "(or plays the song)" from the "Each question" timer bullet.
     - Without estimation, drop "Cards can't be used in Ballpark It." from the Power-ups section.
     - Rename "Ballpark It" anywhere it appears if the estimation category has a new name.
   - Rebuild the PDF and check it still fits on one page. The build prints `content ends at y=…`, which must stay below `801.89`. If it doesn't fit, tighten spacing rather than shrinking the text.

   ```bash
   mkdir -p "$TMPDIR/mc"
   swiftc -module-cache-path "$TMPDIR/mc" tools/rules-pdf.swift -o "$TMPDIR/rules-pdf"
   "$TMPDIR/rules-pdf" "Dinner Quiz - Rules for Players.pdf"
   swiftc -module-cache-path "$TMPDIR/mc" tools/render-pdf.swift -o "$TMPDIR/render-pdf"
   "$TMPDIR/render-pdf" "Dinner Quiz - Rules for Players.pdf" "$TMPDIR"
   ```

   Then look at `$TMPDIR/page1.png`.
4. **Saved games** — the browser keeps game progress in `localStorage` under `dinnerQuiz.v1`. Tell the user to press **New game** after the change.

## 6. Verify

Open `quiz-game.html` in the browser preview at 1920×1080 and start a new game. Then:

- Open several questions, including the longest one, through question, timer and answer. Check that nothing overlaps or runs off screen. Questions over 60 characters automatically get a slightly smaller font.
- Check there are no console errors.
- In surprise mode, check the fit by measuring rather than by screenshots, and don't show the user any question or answer screens.
- Clear the test game afterwards.

## Don't

- Don't change the scoring rules, power-ups, timer or theme unless the user asks.
- Don't commit or push unless the user asks.
