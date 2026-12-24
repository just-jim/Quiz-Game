# Jeopardy party game adaptation

A Jeopardy-style quiz game for a group of friends, played on a TV or laptop screen. Teams take turns choosing a category and a value from 200 to 1000. The host reads the question, runs the timer and scores the answers, all with the mouse.

## What you need

| To… | You need |
|---|---|
| Play the game | A web browser. Chrome or Edge is best. |
| Make or change question sets by hand | Nothing more. In Chrome or Edge changes are saved straight into the project folder; other browsers download the changed files for you to move there. |
| Have Claude write questions or make new themes | A Mac with **Python 3** (macOS offers to install it the first time it's needed), and [Claude Code](https://claude.com/claude-code) installed and signed in. |
| Print the rules for the players | Nothing more for the included sets: their rules are ready as PDFs. A new set gets its rules PDF the next time you start `start-quiz.command`. |

## Play the game

1. Clone or download this repository.
2. Open `quiz-game.html` in your browser (double-click it).
3. Type the team names, choose who goes first and set the timer.
4. Press **Start game**.

Everything for playing works this way, with no setup.

### Settings

The ⚙️ button in the top right corner of the setup screen has:

- **Quiz name**: the title shown on the screen and on the rules.
- **Question sets**: choose the set to play, view its questions and answers, edit it, or add a new one.
- **Power-ups**: see or move the squares that hide a power-up. Keep the screen away from the guests when you open this.
- **Themes**: switch the look of the game (Christmas, New Year's Eve, Generic).

To print the rules for the players, open **Question sets** and click **📄 Rules** on the set you're playing.

### Song clips

The "Name That Tune" category plays short song clips from the `songs` folder, named after their points: `200.mp3`, `400.mp3`, `600.mp3`, `800.mp3` and `1000.mp3`. The clips for the Christmas Dinner set are included. For a set with other songs, replace these five files. Without them, the host can play the songs from a phone instead.

## Make questions and themes with Claude

1. Install [Claude Code](https://claude.com/claude-code) and sign in.
2. Double-click `start-quiz.command`. The first time, macOS may ask for permission: right-click the file, choose **Open**, then confirm.
   On other systems, run `python3 quiz-server.py` from the project folder instead.
3. The game opens in your browser. Keep the small window that started it open while you use it.
4. In ⚙️ → **Question sets** → **Set**, choose:
   - **Build it together**: Claude suggests categories, you choose 6, then review and swap any question.
   - **Surprise me**: Claude writes the whole quiz without showing you, so you can play too.
   - **Write it yourself**: type all the questions and answers.
5. In ⚙️ → **Themes**, describe a new look and press **Make theme**.

Claude can take a few minutes to make a quiz or a theme.

You can also ask Claude Code directly in this folder, for example "change the questions" or "make a Halloween theme". The project includes instructions for both.
