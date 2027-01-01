---
name: change-questions
description: Replace the quiz categories and questions. Either run a sparring session with the user (suggest many categories, draft questions for the ones they choose, offer 10 suggestions at each difficulty to swap in) or, in surprise mode, pick everything yourself without showing the user any questions. Then update the game and the players' rules PDF. Use when the user wants new questions, new categories, or a quiz for a different group or event.
---

# Change the quiz questions

The game is a Jeopardy-style quiz in `index.html`: categories of 5 questions worth 200, 400, 600, 800 and 1000 points. A set has 1 to 12 categories (6 unless the user asks for another number). The host picks how many to play, 1 to 8, and which ones, on the setup screen. Teams write answers on paper, so every answer must be short.

Work through the steps below as a conversation. Ask one thing at a time, keep messages scannable, and never move to the next step until the user has chosen.

## 0. Choose the mode

Ask the user which way they want to do it:

- **Build it together** (recommended when the host wants control): follow steps 1 to 6.
- **Surprise me**: you choose the categories and all 30 questions, and the user never sees them. This suits a host who wants to play along. Follow the "Surprise mode" section, then steps 5 and 6.

## Surprise mode

1. Do step 1 (understand the group) and ask which language to use. Ask nothing about the content itself.
2. **Draw each category's type at random, leaving nothing out on purpose.** Each category is normal questions with a 38% chance (40 of 105), song clips with 14% (15 of 105), and closest wins (ballpark), movie frame, logo, zoomed photo or silhouette with 10% each (10 of 105). Have at most one closest-wins category: draw a second one again as normal questions. If the user chose how many categories of each type they want, use exactly those instead of the draw. If the user's instructions name types, they win over the draw. Don't ask the host to check the clips or pictures, since that would reveal the answers.
3. Pick 6 varied categories that suit the group, mixing classic trivia with other kinds as described in step 2. Write all 30 questions to the quality rules in step 3. Logos must not show the brand's name or any word that gives it away, since nobody covers it. Name the set last, to fit what you wrote.
4. Check your own work before applying:
   - every fact is correct
   - every answer is short
   - difficulty rises from 200 to 1000
   - no two questions overlap
   - every question has exactly one right answer
5. **Never reveal the content.** Don't put questions, answers or extra details in your messages, in summaries or in output you print while editing and verifying. Don't paste parts of `index.html`.
6. Tell the user only the 6 category names, which they will see on the board anyway, unless they ask for a full surprise.
7. Remind the user that the answers now sit in the set's `set.js` in `my-data/sets/<id>/`, so they shouldn't open it or choose 👁 View before the game.

## 1. Understand the group

Unless the user already said it, ask one short question about who is playing: how many people, ages, language, how competitive, and anything they all share (work, a hobby, an occasion). The answer decides which categories will land.

## 2. Suggest categories

- Offer **at least 20 categories**, grouped by kind (for example words and language, guessing and logic, pop culture, everyday mysteries, light-hearted, music). Give each one a single example question with its answer.
- Mix in categories that are not classic trivia, so people who are not trivia fans still get their moment.
- Eight category types have special handling in the game, listed below. Always include a music category as **Name That Tune** and an estimation category as **Ballpark It** in the list; the user decides whether to pick them:
  - **Music** (`type: 'music'`): the host plays a short clip and teams name the song and the artist. The song scores the points and the artist +50, even on its own (the artist alone gives only the 50). A team playing Second guess gives two song and artist pairs and the better one counts. Difficulty comes from how well-known the song is. Film and series theme tunes are song clips too: the title is the answer and the film or series with its year goes in `h`.
  - **Movie frame** (`type: 'still'`): the host shows a frame from a film and teams name the title. Pick popular films most of the table has seen or heard of, never obscure ones, with an iconic scene, place or object that can be recognised without seeing the stars' faces, well known at 200 and harder at 1000. The answer is the title followed by its release year in brackets, like "Frozen (2013)", with no extra details (no `h`) and no question text. Offer at most 2 of them, and at most 3 movie frame, logo, zoomed photo and silhouette categories together.
  - **Logos** (`type: 'logo'`): the host shows a brand's logo with its name covered and teams name the brand. Pick brands people see in everyday life whose logo is visually interesting and a fun challenge to name (a symbol, mascot, shape, colours or lettering style), well known at 200 and harder at 1000. Logos made of the brand's name are fine when their look is distinctive, since the host crops and covers what gives it away. The answer is the brand name only, with no extra details (no `h`) and no question text. Offer at most 2 of them, and at most 3 movie frame, logo, zoomed photo and silhouette categories together.
  - **Zoomed photo** (`type: 'zoom'`): the host shows a close-up crop of a photo and teams name what it shows. Pick things everyone knows that look surprising and a little confusing up close (the texture, pattern or detail of an everyday object, food, animal, landmark or artwork), that teams still have a real chance of naming, easy at 200 and harder at 1000. The answer is only what the photo shows, the context (for example "Paris landmark") goes in the extra details, and there is no question text. Offer at most 2 of them, and at most 3 movie frame, logo, zoomed photo and silhouette categories together.
  - **Silhouette** (`type: 'figure'`): the host shows a character or object as a black outline and teams name it. Pick characters, animals and objects whose outline alone is fun to guess and has telling details (ears, hair, tails, hats, poses), such as famous cartoon and game characters, animals with an unmistakable profile and landmarks, never shapes that are a plain blob or look like many others, easy at 200 and harder at 1000. The answer is the name only, the franchise or kind (for example "Pokémon") goes in the extra details, and there is no question text. Offer at most 2 of them, and at most 3 movie frame, logo, zoomed photo and silhouette categories together.
  - **Multiple choice** (`type: 'choice'`, shown as `🔢 Multiple choice`): every question lists 3 or 4 written options in the question text and the answer is one of them. Second guess can't be played on these squares. Offer at most 2 of them.
  - **Estimation** (`type: 'ballpark'`): teams write a number and only the closest team scores, with +100 for an exact answer. No points are lost. A team playing Second guess gives two numbers and the closer one counts.
- **If the user says which categories they want** (for example "only music categories, each from a different decade"), every suggestion must follow that, instead of the usual mix and Name That Tune and Ballpark It. Song and theme tune categories still get `type: 'music'`, movie frame ones `type: 'still'`, logo ones `type: 'logo'`, zoomed photo ones `type: 'zoom'`, silhouette ones `type: 'figure'` and estimation ones `type: 'ballpark'`, with at most one estimation category in a set.
- End with your 3 recommended picks and why, then let the user choose 6 (or another number from 1 to 12 if they want). They can also name categories of their own. If they keep some and want more ideas, give new options they have not seen yet.

## 3. Draft the questions

For each chosen category show a table with the points, the question and the answer.

- **Short answers**: a word, a name, a number or a short phrase that fits on paper.
- **The answer is only the answer.** No alternatives ("accept …", "also …", "or …"), no exclusions ("not …"), no explanations and nothing in brackets. Leave alternatives out altogether, even from the extra details; exclusions and explanations go in the extra details, for example answer "Venus", extra details "Not Mercury: Venus's thick atmosphere traps the heat".
- **No 50/50.** Never write a true or false, this or that, yes or no or any other two-option question or category. A question that lists options (type `choice`) lists 3 or 4.
- **Rising difficulty** from 200 to 1000.
- **Correct facts only.** Use facts you are confident about, word questions so they have exactly one right answer (for example "closest star *system*"), and flag anything disputed. Put a one-line explanation in the extra details.
- **Write from your own knowledge.** Don't search the web or open other sources for questions; it makes the user wait.
- **The standard to aim for** is the best trivia apps and pub quizzes, such as Quizoid, QI and r/trivia, and the pub quiz writing advice on pubquizzes.org:
  - **Write for the room, not for yourself.** Pick subjects an ordinary table has a chance at, not your own favourite topics. A table of people who aren't quiz fans should have a fair chance at most questions.
  - **Pitch each value.** 200 is one nearly every team gets, 400 most teams, 600 about half, 800 a few, and 1000 only the strongest team. Across a category the best team should get about 4 of 5 and a casual team about 2. A category nobody can answer is as dull as one everybody gets.
  - **One question, one answer.** Try to argue with each question. If a second answer could be defended, tighten the wording: "the largest *hot* desert" (Antarctica counts as a desert), "the biggest city *by population*". Be careful with "who invented" and "the first" questions, where the credit is disputed (Bell or Meucci for the telephone). Say what form the answer takes ("full name", "in what year").
  - **Know why the answer is right.** Use only facts you are sure of, and put the reasoning in the extra details, so the host can settle an argument.
  - **Give it a hook.** A small detail in the question (a date, a number, a place, or a few options to choose from) lets a team reason its way to the answer instead of simply knowing it or not. "Which of these three chillies is the hottest?" starts a debate at the table; "Name the hottest chilli" doesn't. The best questions make the table go "oh!" when the answer is read out.
  - **Mix it up.** Challenging facts with fun and curious ones, and different angles (who, what, where, how many, what links them), topics, places and eras.
  - **Easy to read aloud.** One short sentence in a noisy room: no long two-part questions, nothing that depends on spelling, and no names that are hard to say.
  - **Avoid** pure recall with nothing to reason from (such as "What is the 47th element?"), more than one trick question per quiz, questions about the host's own life unless the group all knows it, anything that could upset someone, and records ("tallest", "fastest", "oldest") or "currently" facts that may have changed since.
- Music: list the songs with the artist, ordered from most to least well-known.
- Estimation: give approximate answers with `~`.
- **No repeats:** read every set in `my-data/sets/` first and don't reuse any of their questions (or songs), even reworded. The same goes for surprise mode. The suggestions skip this check so they come quickly.
- **Other languages:** write the questions in the chosen language, but keep names in their original language and spelling instead of translating or transliterating them: people, characters, fictional places and things (Hogwarts, Middle-earth, Gandalf), titles of films, books and songs, brands, spells and breeds. Use the local word only for real places and things that have a well-known local name, such as countries, planets or stars.

## 4. Revise

- Work one category at a time. Next to its 5 questions, give **10 numbered suggestions at each difficulty** (200 to 1000) for that category, grouped by points and all different from anything already shown. Make about a third of them fit the group; make the rest anything that suits the category and would be a great question at the party, beyond what the user mentioned.
- The user swaps suggestions in, like "put 7 in at 600". A question that is swapped out joins the suggestions. Drop any suggestion they don't want, and never offer it again. Give 10 more suggestions whenever they ask.
- Follow the standard in step 3, and come up with them yourself without searching.
- Accept their own questions or rewording, and repeat until they are happy.
- Before changing any files, show the complete final list of all 30 questions and answers and get a clear yes.

## 5. Apply the changes

1. **Question set** — each set has its own folder in `my-data/sets/` (this computer's own sets, kept out of git; the repo's `question-sets/` holds the default sets and is only written from ☰ → 📦 Default data → Store), holding its script file `set.js`, its song clips and its pictures. The page loads these files directly, so they work with or without the helper.
   - Save the new set as `my-data/sets/<id>/set.js`, where `<id>` is a short lowercase name with dashes, for example `office-party`. The file assigns one JSON object:

     ```js
     (window.QUIZ_SETS = window.QUIZ_SETS || {})["office-party"] = { "name": "Office Party Quiz", "categories": [...] };
     ```

   - Add the set to `my-data/sets/index.js`, which lists every set: `window.QUIZ_SET_INDEX = [{ "id": "office-party", "name": "Office Party Quiz", "updated": "2026-12-24T20:00:00" }, ...];`
   - Sets whose file has `"draft": true` are the host's unfinished work: leave them, and their index entries, as they are.
   - The host picks the set to play from ☰ → ❓ Questions → 📋 Question sets… on the setup screen. The page plays only the set chosen with Use; with no set in use the game can't start.
   - The categories follow these rules:
   - Each category is `{ name, type?, qs: [...] }` with exactly 5 questions in point order.
   - A question is `{ q, a, h?, closest? }` where `h` is optional extra details shown with the answer. Movie frame and logo questions never have `h`.
   - Add `closest: true` to any question outside the estimation category whose answer is a year or a big number, such as "In what year did the Titanic sink?". The question then follows the estimation rules: the closest team wins, ties all score, an exact answer earns +100 and no points are lost. The screen also shows "🎯 Closest answer wins". Tell the user which questions you marked.
   - Music entries leave out `q`. Their `a` is the song and `h` is the artist.
   - Keep category names short enough for the board headers (about 25 characters at most).
   - Keep 1 to 12 categories, 6 unless the user asked for another number.
   - **Special categories are switched on only by their `type`.** If no category has `type: 'music'`, none of the song features are used: clip playback, the play counter, the Song and Artist buttons and the artist points. Likewise, without `type: 'ballpark'` nothing uses closest-team-wins, the missing penalty or the exact-answer bonus. **Never remove that code.** Only leave the type out of the set, so the features can come back later.
2. **Song clips** — nothing to cut by hand. When the set is saved with the helper running (`start-quiz.command`), the helper cuts a 2-second clip of each song from its Apple preview into `my-data/sets/<set id>/<category>/<points>.wav`, one folder per song category. Tell the user to open the set in the question editor and listen to each clip: the automatic pick can't hear the lyrics, so they should move any clip that gives the song away or sings the title. A song without a clip has no Play clip button in the game, and the host plays it from a phone.
3. **Pictures** — movie frame, logo, zoomed photo and silhouette questions leave out `q` and have `img: { url, checked?, crop?, cover? }`. `url` is a direct link to the picture file, or an `upload:` link for a picture from this computer, which the helper keeps in `my-data/sets/uploads/`. When the set is saved with the helper running, it downloads each picture into `my-data/sets/<set id>/<folder>/<points>.jpg` (`.png` for logos and silhouettes), one folder per picture category, and writes the folder into the category's `media` and the file into the question's `img.file`. Leave `media` and `file` out of a new set; the helper fills them in. A zoomed photo shows only its `crop` (`{ x, y, w, h }` as fractions of the picture, sides 0.05 to 0.8; a small box in the middle when there is none). A logo's `cover` is up to 8 such boxes hidden over any lettering that names the brand. `checked: true` means the host has looked at the picture. Tell the user to open the set in the question editor and check each picture, crop and covers there: unchecked pictures are listed when the set is saved and marked "check" in the editor.
4. **Rules PDF** — nothing to build. The PDF button (rules icon) next to Start game on the setup screen draws the players' rules in the page (`rulesPdfLayout()` in `index.html`) and opens them as a PDF in a new tab. It uses the current setup: the quiz name, the teams, the categories chosen for the game and the timer. It reads the category names and special categories by itself:
   - It shows the song bullet only when there is a music category, and the estimation bullet only when there is an estimation category.
   - It shows the "Year questions" bullet when any question has `closest`, without naming the categories.
   - Keep the rules short: say only what isn't obvious. Power-ups work in every kind of question, so the rules don't mention them there.
5. **Saved games** — the browser keeps game progress in `localStorage` under `dinnerQuiz.v1`. `my-data/sets/settings.js` holds the default set, theme and quiz name; each user's own choices are kept with that user in `my-data/save.js`. Teams, players and finished games are in `my-data/save.js`. Choosing a different set starts a new game.
6. **From the page** — with the helper running (`start-quiz.command`), the host can do all of this without Claude Code: ☰ → ❓ Questions → 📋 Question sets… → + Create new Question Set. The helper (`quiz-server.py`) follows this skill's quality rules through the AI helper, whichever of Claude, ChatGPT (Codex), Copilot or Gemini is installed, and it writes the set file and the index itself. Without the helper, the host can still make a set by hand (+ Create new Question Set → 🛠️ Build from scratch) or edit, rename or delete an existing one (✎ Edit, the ✎ next to its name, 🗑 Delete in the set's row). Without the helper the browser keeps those sets itself.

## 6. Verify

Open `index.html` in the browser preview at 1920×1080 and start a new game. Then:

- Open several questions, including the longest one, through question, timer and answer. Check that nothing overlaps or runs off screen. Questions over 60 characters automatically get a slightly smaller font.
- Check there are no console errors.
- In surprise mode, check the fit by measuring rather than by screenshots, and don't show the user any question or answer screens.
- Clear the test game afterwards.

## Don't

- Don't change the scoring rules, power-ups, timer or theme unless the user asks.
- Don't commit or push unless the user asks.
