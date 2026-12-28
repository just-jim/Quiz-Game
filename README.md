# Jeopardy party game adaptation

A Jeopardy-style quiz game for a group of friends, played on a TV or laptop screen. Teams take turns choosing a category and a value from 200 to 1000. The host reads the question, runs the timer and scores the answers, all with the mouse.

## What you need

| To… | You need |
|---|---|
| Play the game | A web browser. Chrome or Edge is best. |
| Make or change question sets by hand | Nothing more. In Chrome or Edge changes are saved straight into the project folder; other browsers download the changed files for you to move there. |
| Cut song clips, find pictures, get Jeopardy suggestions, copy categories or delete sets | The quiz helper: a Mac with **Python 3** (macOS offers to install it the first time it's needed) running `start-quiz.command`. |
| Have the AI helper write questions or make new themes | The quiz helper, and one of [Claude Code](https://claude.com/claude-code), [ChatGPT's Codex CLI](https://github.com/openai/codex), [GitHub Copilot CLI](https://github.com/github/copilot-cli) or [Gemini CLI](https://github.com/google-gemini/gemini-cli) installed and signed in. |
| Print the rules for the players | Nothing more. The game makes the rules PDF when you ask for it. |
| Keep teams, players and game history | The quiz helper, or Chrome or Edge. They're saved in `save_file.js` in the project folder; other browsers keep them in the browser only. |
| Play from a website, such as GitHub Pages | Nothing more. The repository's question sets are there to play, and 🎯 Jeopardy suggestions work. Sets and unfinished sets you make or edit, the quiz name, theme, teams, players and history are kept in that browser only, with no file prompts (marked 💻 in this browser; ↺ Original brings back a set you changed). Without the helper there is no AI helper, no picture search and no song clip or theme tune categories; pictures come from a pasted link or 📁 From this computer. |

## Play the game

1. Clone or download this repository.
2. Open `index.html` in your browser (double-click it).
3. The game has no built-in questions: it plays the question set in use. If none is in use the setup screen says so; choose one with **Use** in ☰ → 📋 Question sets.
4. Type a team name, or pick a saved team from the list that appears. Add players under each team if you like, again by typing a new name or picking a saved player. Then choose who plays first (or press **🎲 Randomize** to spin a wheel), the categories to play and the timer.
5. Press **Start game**.

Everything for playing works this way, with no setup.

### Settings

To rename the quiz, double-click its name at the top of the setup screen (a ✎ shows on hover). The name is also used on the rules.

The ☰ menu in the top right corner of the setup screen has:

- **Teams & players**: rename teams and players, add players, add or remove players from teams, delete them, or delete all teams and players with 🗑 Delete all.
- **Question sets**: unfinished sets at the top, then the saved ones. Choose the set to play with **Use**, view its questions and answers, edit it, rename it with the ✎ next to its name (or by double-clicking the name), look over its images with **🖼 Choose images**, fine-tune its clips with **✂ Audio clipping**, delete it, or add a new one with **+ Set**. **🗑 Delete all** deletes every set; it needs the quiz helper, and on a website deletes only the sets kept in that browser.
- **Game history**: every finished game; open one to see its score graph and every question. Each game in the list has a **PDF** download and 🗑 to delete it; 🗑 Delete all empties the history.
- **Player statistics**: games, wins, points, best score, right answers and power-ups for every player and team, with a **PDF** download at the bottom.
- **Themes**: switch the look of the game (Christmas, New Year's Eve, 90s Arcade Night, Generic), or describe a new one with **+ New theme**.
- **Settings**: shown when the quiz helper is running, with:
  - **TMDB key**: a TMDB key adds TMDB as a source of movie frames. Without a key it lists the steps to get one; with a key set, **Replace key** changes it.
  - **AI helper**: shown only when no AI helper was found; it says which ones to install.
  - **Clear all data**: deletes every team, player, game in the history and question set, unfinished ones too; the quiz name, theme and TMDB key stay. Deleting question sets needs the quiz helper; on a website only what that browser keeps goes.

Without the quiz helper, **Clear all data** is in the menu itself.

The **🎁 Place power-ups** button in the Power-ups section of the setup screen shows or moves the squares that hide a power-up, and **🔀 Shuffle power-ups** places them again at random. Keep the screen away from the guests when you open it.

To print the rules for the players, click **PDF** (with the rules icon) next to **Start game** on the setup screen. They follow the current setup: the quiz name, the teams, the chosen categories and the timer. The rules open as a one-page PDF in a new tab, where you can print or download them.

### The save file

Teams, players and every finished game are kept in `save_file.js`, which is part of the repository. With the quiz helper running the game saves there on its own. Without it, the first time the game saves, Chrome or Edge asks you to choose that file and allow editing it; after that it saves on its own. Commit the file to keep the history with the project.

### Category types

A category can be 📝 Questions, 🔢 Multiple choice, 🎵 Song clips, 🎼 Theme tune, 🎯 Closest wins, 🎬 Movie frame, 🏷️ Logos, 🔍 Zoomed photo or 👤 Silhouette. A **🔢 Multiple choice** category has questions with a few written options (one of 3 or one of 4); Second guess can't be played on its squares. In a 🎯 Closest wins category, and on any question marked **Closest answer wins**, the nearest answer wins and the exact one earns 100 more.

### Song clips

Song categories play a 2-second clip of each song. When you save a set with the helper running (on a Mac), it cuts each clip from the song's 30-second Apple preview and saves it in the set's folder, `question-sets/<set>/<category>/`, next to the set's questions in `set.js`. Clips are named after their points (`200.wav` to `1000.wav`). A set can have more than one song category; each gets its own folder. Theme tune categories work the same way with 5-second clips.

To fine-tune them, open ☰ → Question sets and click **✂ Audio clipping** on the set, or click it on a song or theme tune category in the question editor. Each song shows its preview as a waveform with the clip as a highlighted window: drag the window to move it, drag its edges to make it shorter or longer (1 to 10 seconds), or click anywhere in the waveform to move it there. It plays each time you let go, and ▶ turns into ❚❚ to stop it. ✕ deselects a song, so the editor shows that question needs another. Every change is kept with your edits; the clips are cut when the set is saved.

In the question editor each song also shows its clip: ▶ plays the 2 seconds, ‹ and › move them half a second earlier or later, and ↻ jumps to another lively part of the song. A song whose clip couldn't be found has **↻ Try again**. The helper's first pick skips the opening seconds, but it can't hear the lyrics, so listen to each clip and move it if it gives the song away or sings the title. A song without a clip has no Play clip button in the game; the host can play it from a phone instead.

The players hear the clip once, and the timer starts when it ends. The host can play it again without affecting the timer.

### Pictures

Movie frame, logo, zoomed photo and silhouette categories show an image for each question. A movie frame's answer is the title with its year in brackets, like "Frozen (2013)". In the question editor, clicking a question's image (or **✎ Edit**) opens the image panel: the image and the question's text on the left, the images found on the right under the **MovieStillsDB / TMDB / Web** tabs, with **↻ New images** and **Load more**. With the helper running it finds images: movie frames from MovieStillsDB, TMDB (with a key in ☰ → 🔑 TMDB key) or the web, the other types from the web through the AI helper. Logos are looked up on Wikipedia and Wikimedia Commons first. You can also paste an image URL or press **Upload**; with the helper running, images from this computer are kept in `question-sets/uploads/`. Hover over a thumbnail, or the 🔍 on an image the grid cuts, to see it whole, and press **↻ Try again** when a search fails. When MovieStillsDB is busy, the search tries again by itself a little later. An image found for you shows **Needs review** until you open it, then ✓.

For a logo, drag over any lettering that names the brand to cover it. For a zoomed photo, drag the box to the part players will see. A silhouette needs a picture with a transparent background. When the set is saved, the helper keeps each picture in the set's folder, `question-sets/<set>/<category>/`.

**🖼 Choose images** on a set in ☰ → Question sets shows each image category's five images as the players see them; click one, or **Change**, to pick another, and drag a row by its handle to change its points. Every change is kept as you make it; **Done** closes the window.

## Make questions and themes with the AI helper

1. Install one of Claude Code, ChatGPT's Codex CLI, GitHub Copilot CLI or Gemini CLI and sign in. The helper uses the first one it finds, in that order. GitHub Copilot CLI can't search the web, so with it pictures come only from MovieStillsDB, TMDB, a pasted link or this computer.
2. Double-click `start-quiz.command`. The first time, macOS may ask for permission: right-click the file, choose **Open**, then confirm.
   On other systems, run `python3 quiz-server.py` from the project folder instead.
3. The game opens in your browser. Keep the small window that started it open while you use it.
4. In ☰ → **Question sets** → **+ Set**, give the set a name and choose:
   - **Build from scratch**: works with or without the AI helper. Choose or add your own categories and write or review every question. The chosen categories fill the slots at the top: click one to take it out, or click the first empty slot to add your own. Below, **🎯 Jeopardy** suggests categories from the real Jeopardy questions in `jeopardy_real_questions.json` (with the helper running or on a website) and, when the AI helper is available, **💡 AI ideas** has its own ideas. With the AI helper, 🎯 Jeopardy picks the categories that suit the players. Up to six slots show at first, and one more each time they are all taken. On the questions step every question starts empty, and each category offers 10 **ideas** at each points level to choose from, with more whenever you like: from the AI helper, and for a Jeopardy category also from the real questions on its own 🎯 Jeopardy tab, where a **🇺🇸 US** pill marks a question mostly known in the US. You can write your own ideas too. The language is chosen from a list you can search by typing.
   - **Surprise me**: the AI helper writes the whole quiz without showing you, so you can play too.
5. In ☰ → **Themes** → **+ New theme**, describe a new look and press **Make theme**.

The AI helper can take a few minutes to make a quiz or a theme.

An unfinished set is kept as you work, as its own file in `question-sets/` (marked `"draft": true`) with the helper running, or in the browser. You can have several; each is listed at the top of ☰ → Question sets with **▶ Continue**, a ✎ to rename it and **🗑 Delete**. While the set is unfinished, the ✎ next to its title (or double-clicking the title) also changes the name. A bar of stages at the top (Start, Categories, Questions, Review & save) shows where you are; click a stage, or **← Back** and **Next ▶** at the bottom, to go back or on. On the categories stage, **Suggest** finds new ideas when the instructions changed and **Suggest more** adds more of the same; next to the questions stage's direction box it works the same way, for the open points level. On the questions stage every place starts **Not selected yet**: click an idea to use it (when its place already has a question, you're asked whether to replace it or put the idea in an empty place), ✎ Edit to write your own (it joins the ideas too) and ✕ to deselect one. Host hints show when you hover over an answer. ☆ marks an idea as a good one, highlighted so it's easy to find again (★ unmarks it), and you can drag an idea onto any question's place. **✂ Audio clipping** and **🖼 Choose images** for the whole set sit at the bottom, and **+ Add category** next to the category tabs goes back to the categories stage. The last stage sums up the set before you save it. When the browser's storage is full, the editor says so.

Editing a saved set works on a draft copy, so the set itself stays as it was until you save. It has the same Categories, Questions and Review & save stages as a new set, so you can add categories with 🎯 Jeopardy and 💡 AI ideas, or remove one by clicking its slot. Your changes are kept as you go, even after a reload. Save them from the **Review & save** stage, or when you close the editor, which asks whether to save them to the set, keep editing later or discard them. A set with changes waiting shows **▶ Continue editing** in ☰ → Question sets.

With the helper running, **⧉ Copy to…** on a category copies it, with its clips and pictures, to another finished or unfinished set.

You can also ask Claude Code directly in this folder, for example "change the questions" or "make a Halloween theme". The project includes instructions for both.
