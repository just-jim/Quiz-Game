# Jeopardy party game adaptation

A Jeopardy-style quiz game for a group of friends, played on a TV or laptop screen. Teams take turns choosing a category and a value from 200 to 1000. The host reads the question, runs the timer and scores the answers, all with the mouse.

## What you need

| To… | You need |
|---|---|
| Play the game | A web browser. Chrome or Edge is best. |
| Make or change question sets by hand | Nothing more. In Chrome or Edge changes are saved straight into the project folder; other browsers download the changed files for you to move there. |
| Have Claude write questions or make new themes | A Mac with **Python 3** (macOS offers to install it the first time it's needed), and [Claude Code](https://claude.com/claude-code) installed and signed in. |
| Print the rules for the players | Nothing more. The game makes the rules PDF when you ask for it. |
| Keep teams, players and game history | Chrome or Edge. They're saved in `save_file.js` in the project folder; other browsers keep them in the browser only. |

## Play the game

1. Clone or download this repository.
2. Open `index.html` in your browser (double-click it).
3. Type a team name, or pick a saved team from the list that appears. Add players under each team if you like, again by typing a new name or picking a saved player. Then choose who goes first and set the timer.
4. Press **Start game**.

Everything for playing works this way, with no setup.

### Settings

The ⚙️ button in the top right corner of the setup screen has:

- **Quiz name**: the title shown on the screen and on the rules.
- **Question sets**: choose the set to play, view its questions and answers, edit it, or add a new one.
- **Themes**: switch the look of the game (Christmas, New Year's Eve, Generic).
- **Teams & players**: rename teams and players, add or remove players from teams, or delete them.
- **Statistics**: wins, points and right answers for every player and team.
- **Game history**: every finished game; open one to replay it question by question, or delete it with 🗑.
- **Save file**: how many teams, players and games are saved, and a button to clear them all.

The **🎁 Place power-ups** button in the Power-ups section of the setup screen shows or moves the squares that hide a power-up. Keep the screen away from the guests when you open it.

To print the rules for the players, click **📄 Rules** next to **Start game** on the setup screen. They follow the current setup: the quiz name, the teams, the chosen categories and the timer. The rules open as a PDF in a new tab, where you can print or download them.

### The save file

Teams, players and every finished game are kept in `save_file.js`, which is part of the repository. The first time the game saves, Chrome or Edge asks you to choose that file and allow editing it. After that it saves on its own. Commit the file to keep the history with the project.

### Song clips

The "Name That Tune" category plays short song clips from the `songs` folder, named after their points: `200.mp3`, `400.mp3`, `600.mp3`, `800.mp3` and `1000.mp3`. The clips for the Christmas Dinner set are included. For a set with other songs, replace these five files. Without them, the host can play the songs from a phone instead.

## Make questions and themes with Claude

1. Install [Claude Code](https://claude.com/claude-code) and sign in.
2. Double-click `start-quiz.command`. The first time, macOS may ask for permission: right-click the file, choose **Open**, then confirm.
   On other systems, run `python3 quiz-server.py` from the project folder instead.
3. The game opens in your browser. Keep the small window that started it open while you use it.
4. In ⚙️ → **Question sets** → **Set**, choose:
   - **Build it together**: Claude suggests categories, you choose the ones you want or add your own, then swap in questions from 10 suggestions at each difficulty, and ask for more whenever you like.
   - **Surprise me**: Claude writes the whole quiz without showing you, so you can play too.
   - **Write it yourself**: type all the questions and answers.
5. In ⚙️ → **Themes**, describe a new look and press **Make theme**.

Claude can take a few minutes to make a quiz or a theme.

You can also ask Claude Code directly in this folder, for example "change the questions" or "make a Halloween theme". The project includes instructions for both.
