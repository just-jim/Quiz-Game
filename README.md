# Jeopardy party game adaptation

A Jeopardy-style quiz for a group of friends, played on a TV or laptop screen. Teams take turns choosing a category and a value from 200 to 1000. The host reads the question, runs the timer and scores the answers, all with the mouse.

## What you need

- **To play:** a web browser. Chrome or Edge is best.
- **For song clips, image search, Jeopardy ideas and keeping your sets and history in the project folder:** the quiz helper. It needs a Mac with **Python 3**; macOS offers to install Python the first time it's needed.
- **To have an AI write questions or make themes (optional):** the quiz helper plus one of these, installed and signed in:
  - [Claude Code](https://claude.com/claude-code)
  - [ChatGPT's Codex CLI](https://github.com/openai/codex)
  - [GitHub Copilot CLI](https://github.com/github/copilot-cli)
  - [Gemini CLI](https://github.com/google-gemini/gemini-cli)
- **For movie frames from TMDB (optional):** a free TMDB key. The game shows how to get one in ☰ → Settings → TMDB key.

## Run it

1. Clone or download this repository.
2. Double-click `start-quiz.command`. The first time, macOS may ask for permission: right-click the file, choose **Open**, then confirm. On other systems, run `python3 quiz-server.py` in the project folder.
3. The game opens in your browser. Keep the small window that started it open while you play.

You can also just open `index.html` in a browser. Everything for playing works that way, but making sets is more limited: no AI, no image search and no song clips.

## Play

1. Choose a question set in ☰ → **Question sets** with **Use**.
2. Set up the teams and players, who plays first (🎲 spins a wheel), the categories and the answer timer.
3. Place the power-ups with **🎁 Place power-ups**, keeping the screen away from the guests, or press **🔀 Shuffle power-ups**.
4. Press **Start game**.

**PDF** next to Start game makes a one-page rules sheet for the players. Double-click the quiz name to rename it.

## Make a question set

In ☰ → **Question sets** → **+ Set**, choose:
- **Build from scratch:** pick categories, then choose questions from ideas, or write your own. Ideas come from the AI helper and from real Jeopardy questions. **Choose the questions for me** has the AI helper fill the categories you picked.
- **Surprise me:** the AI writes the whole quiz without showing you, so you can play too.

The editor saves as you go, so you can close it and continue later. Editing a saved set works on a copy until you save it.

To share a set, use **Export** on its row to download a `.json` file. **Import** at the top of the list opens such a file as a new set.

Besides normal questions, categories can be:
- multiple choice
- song clips or theme tunes
- closest answer wins
- movie frames, logos, zoomed photos or silhouettes

## Themes

Switch the look in ☰ → **Themes**, or describe a new one with **+ New theme** (needs the AI helper).

## Your data

- **Teams, players and game history:** kept in `save_file.js`.
- **Question sets:** kept in `question-sets/`.
- **Quiz name and theme:** kept in `question-sets/settings.js`.

Commit these files to keep them with the project. When the game is played from a website, such as GitHub Pages, everything stays in that browser instead.

You can also ask Claude Code in this folder to "change the questions" or "make a Halloween theme".

## Credits

Sound effects by [Kenney](https://www.kenney.nl) (CC0), and the clock ticks from ["Tick and Tock"](https://opengameart.org/content/tick-and-tock) by cemkalyoncu (CC0).
