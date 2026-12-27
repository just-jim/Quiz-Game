# Jeopardy party game adaptation

A Jeopardy-style quiz game for a group of friends, played on a TV or laptop screen. Teams take turns choosing a category and a value from 200 to 1000. The host reads the question, runs the timer and scores the answers, all with the mouse.

## What you need

| To… | You need |
|---|---|
| Play the game | A web browser. Chrome or Edge is best. |
| Make or change question sets by hand | Nothing more. In Chrome or Edge changes are saved straight into the project folder; other browsers download the changed files for you to move there. |
| Have the AI helper write questions or make new themes | A Mac with **Python 3** (macOS offers to install it the first time it's needed), and one of [Claude Code](https://claude.com/claude-code), [ChatGPT's Codex CLI](https://github.com/openai/codex), [GitHub Copilot CLI](https://github.com/github/copilot-cli) or [Gemini CLI](https://github.com/google-gemini/gemini-cli) installed and signed in. |
| Print the rules for the players | Nothing more. The game makes the rules PDF when you ask for it. |
| Keep teams, players and game history | Chrome or Edge. They're saved in `save_file.js` in the project folder; other browsers keep them in the browser only. |
| Play from a website, such as GitHub Pages | Nothing more. The repository's question sets are there to play; sets you make or edit by hand, the quiz name, theme, teams, players and history are kept in that browser only (marked 💻 in this browser; ↺ Original brings back a set you changed). Without the helper there is no AI helper and no song clips. |

## Play the game

1. Clone or download this repository.
2. Open `index.html` in your browser (double-click it).
3. Type a team name, or pick a saved team from the list that appears. Add players under each team if you like, again by typing a new name or picking a saved player. Then choose who plays first (or press **🎲 Randomize** to spin a wheel), the categories to play and the timer.
4. Press **Start game**.

Everything for playing works this way, with no setup.

### Settings

The ⚙️ button in the top right corner of the setup screen has:

- **Quiz name**: the title shown on the screen and on the rules.
- **Question sets**: choose the set to play, view its questions and answers, edit it, add a new one, or delete them all with 🗑 Delete all.
- **Themes**: switch the look of the game (Christmas, New Year's Eve, Generic).
- **Teams & players**: rename teams and players, add or remove players from teams, delete them, or delete all teams and players with 🗑 Delete all.
- **Statistics**: wins, points and right answers for every player and team.
- **Game history**: every finished game; open one to replay it question by question, or delete it with 🗑; 🗑 Delete all empties the history.
- **AI helper**: shown only when the quiz helper is running and no AI helper was found; it says which ones to install.
- **Clear all data**: deletes every team, player, game in the history and question set; the quiz name, theme and TMDB key stay.

The **🎁 Place power-ups** button in the Power-ups section of the setup screen shows or moves the squares that hide a power-up. Keep the screen away from the guests when you open it.

To print the rules for the players, click **📄 Rules** next to **Start game** on the setup screen. They follow the current setup: the quiz name, the teams, the chosen categories and the timer. The rules open as a PDF in a new tab, where you can print or download them.

### The save file

Teams, players and every finished game are kept in `save_file.js`, which is part of the repository. The first time the game saves, Chrome or Edge asks you to choose that file and allow editing it. After that it saves on its own. Commit the file to keep the history with the project.

### Song clips

Song categories play a 2-second clip of each song. When you save a set with the helper running (on a Mac), it cuts each clip from the song's 30-second Apple preview and saves it in the set's folder, `question-sets/<set>/<category>/`, next to the set's questions in `set.js`. Clips are named after their points (`200.wav` to `1000.wav`). A set can have more than one song category; each gets its own folder. Theme tune categories work the same way with 5-second clips.

To fine-tune them, open ⚙️ → Question sets and click **✂ Audio clipping** on the set, or click it on a song or theme tune category in the question editor. Each song shows its preview as a waveform with the clip as a highlighted window: drag the window to move it, drag its edges to make it shorter or longer (1 to 10 seconds), or click anywhere in the waveform to move it there. It plays each time you let go; **Save clips** cuts the new clips.

In the question editor each song also shows its clip: ▶ plays the 2 seconds, ‹ and › move them half a second earlier or later, and ↻ jumps to another lively part of the song. The helper's first pick skips the opening seconds, but it can't hear the lyrics, so listen to each clip and move it if it gives the song away or sings the title. A song without a clip has no Play clip button in the game; the host can play it from a phone instead.

The players hear the clip once, and the timer starts when it ends. The host can play it again without affecting the timer.

## Make questions and themes with the AI helper

1. Install one of Claude Code, ChatGPT's Codex CLI, GitHub Copilot CLI or Gemini CLI and sign in. The helper uses the first one it finds, in that order. GitHub Copilot CLI can't search the web, so with it pictures come only from MovieStillsDB, TMDB or a pasted link.
2. Double-click `start-quiz.command`. The first time, macOS may ask for permission: right-click the file, choose **Open**, then confirm.
   On other systems, run `python3 quiz-server.py` from the project folder instead.
3. The game opens in your browser. Keep the small window that started it open while you use it.
4. In ⚙️ → **Question sets** → **Set**, choose:
   - **Build from scratch**: works with or without the AI helper. Choose or add your own categories and write or review every question. The chosen categories fill the slots at the top: click one to take it out, or click the first empty slot to add your own. Below, **🎯 Jeopardy** suggests categories from the real Jeopardy questions in `jeopardy_real_questions.json` and, when the AI helper is available, **💡 AI ideas** has its own ideas. With the AI helper it picks Jeopardy categories that suit the players, drafts the questions and offers 10 suggestions at each difficulty to swap in, with more whenever you like.
   - **Surprise me**: the AI helper writes the whole quiz without showing you, so you can play too.
5. In ⚙️ → **Themes**, describe a new look and press **Make theme**.

The AI helper can take a few minutes to make a quiz or a theme.

Give the set a name on the first step. While the set is unfinished, **✎ Rename** next to its title changes the name.

With the helper running, **⧉ Copy to…** on a category copies it, with its clips and pictures, to another finished or unfinished set.

A **🔢 Multiple choice** category has questions with a few written options (one of 3 or one of 4). Second guess can't be played on its squares.

You can also ask Claude Code directly in this folder, for example "change the questions" or "make a Halloween theme". The project includes instructions for both.
