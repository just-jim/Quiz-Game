# Jeopardy party game adaptation

A Jeopardy-style quiz for a group of friends, played on a TV or laptop screen. Teams take turns choosing a category and a value from 200 to 1000. The host reads the question, runs the timer and scores the answers.

## What you need

- **To play:** a web browser. Chrome or Edge is best.
- **For image search, Jeopardy ideas, song clips saved as files and keeping your sets and history in the project folder:** the quiz helper. It needs **Python 3**.
- **To have an AI write questions or make themes (optional):** the quiz helper plus one of these, installed and signed in: [Claude Code](https://claude.com/claude-code), [ChatGPT's Codex CLI](https://github.com/openai/codex), [GitHub Copilot CLI](https://github.com/github/copilot-cli), [Gemini CLI](https://github.com/google-gemini/gemini-cli).

## Run it

1. Clone or download this repository.
2. Double-click `start-quiz.command`. The first time, macOS may ask for permission: right-click the file, choose **Open**, then confirm. On other systems, run `python3 quiz-server.py` in the project folder.
3. The game opens in your browser. Keep the small window that started it open while you play.

You can also just open `index.html` in a browser. Everything for playing works that way, but making sets is more limited: no AI and no image search.

## Play

1. Choose a question set in ☰ → **Question sets** with **Use**.
2. Set up the teams and players, who plays first (🎲 spins a wheel), the categories and the answer timer.
3. Press **🔀 Shuffle power-ups**.
4. Press **Start game**.

**PDF** next to Start game makes a one-page rules sheet for the players.

## Make a question set

In ☰ → **Question sets** → **+ Create new Question Set**, choose:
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
