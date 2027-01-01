# Jeopardy party game adaptation

A Jeopardy-style quiz for a group of friends, played on a TV or laptop screen. Teams take turns choosing a category and a value from 200 to 1000. The host reads the question, runs the timer and scores the answers.

## What you need

- **To play:** a web browser. Chrome or Edge is best.
- **For image search, Jeopardy ideas, song clips saved as files, the Extractor and keeping your sets and history in the project folder:** the quiz helper. It needs **Python 3**.
- **To have an AI write questions, extract them or make themes (optional):** the quiz helper plus one of these, installed and signed in: [Claude Code](https://claude.com/claude-code), [ChatGPT's Codex CLI](https://github.com/openai/codex), [GitHub Copilot CLI](https://github.com/github/copilot-cli), [Gemini CLI](https://github.com/google-gemini/gemini-cli).
- **To extract questions from videos (optional):** yt-dlp and ffmpeg. The Extractor can install yt-dlp, and numpy for faster close-ups.

## Run it

1. Clone or download this repository.
2. Double-click `start-quiz.command`. The first time, macOS may ask for permission: right-click the file, choose **Open**, then confirm. On other systems, run `python3 quiz-server.py` in the project folder.
3. The game opens in your browser. Keep the small window that started it open while you play.

You can also open `index.html` in a browser, or play it from a website such as GitHub Pages. Everything for playing works that way, but making sets is more limited: no AI, no image search and no Extractor.

## Play

1. Choose a question set in the **Choose Quiz:** list on the main screen, or in ☰ → **Questions** → **Question sets** with **Play**.
2. Set up the teams and players, who plays first (🎲 spins a wheel), the categories and the answer timer.
3. Press **🔀 Shuffle power-ups**.
4. Press **Start game**.

**PDF** next to Start game makes a one-page rules sheet for the players. During the game, the board's ☰ menu has Undo last question, the answer time, the themes and Exit game.

For **Find on Map** questions, players pin their guesses on their phones: ☰ → **Helpers** → **Point on map** shows the QR code to open it.

## Make a question set

In ☰ → **Questions** → **Question sets** → **+ Create new Question Set**, choose:
- **Build from scratch:** pick categories, then choose questions from ideas, or write your own. Ideas come from the AI helper, from real Jeopardy questions and from your saved and extracted questions. **Choose the questions for me** has the AI helper fill the categories you picked.
- **Surprise me:** the AI writes the whole quiz without showing you, so you can play too.

The editor saves as you go, so you can close it and continue later. Editing a saved set works on a copy until you save it.

To share a set, use **Export** on its row to download a `.json` file. **Import** at the top of the list opens such a file as a new set.

Besides normal questions, categories can be:
- multiple choice
- song clips or theme tunes, cut on their waveform and playable backwards
- closest answer wins
- movie frames, logos, zoomed photos or silhouettes
- Find on Map, where the closest pin wins

## Saved questions and the Extractor

- ☰ → **Questions** → **Saved questions** keeps questions for later: the ones you save with 💾 in the set editor, and the ones you extract and keep.
- ☰ → **Helpers** → **Extractor** reads questions from a video or web page link, up to three at a time. New questions wait in its **To review** deck, where you keep, edit or reject each one.

## Themes and easter eggs

Switch the look in ☰ → **Themes**; each user keeps their own, and a new one starts with **Flags**. Describe a new theme with **+ New theme**, or change one with **✎ Modify** (both need the AI helper).

Every theme hides a secret room with toys and five mini games. ☰ → **Easter eggs** has a riddle for the current theme and a showcase of what each user found.

## Users

Each user has their own teams, players and game history. Switch or add users from the top of the ☰ menu.

## Your data

- **Your own sets, saved and extracted questions, teams, players and game history:** kept in `my-data/`, which git ignores. When the game is played from a website, everything stays in that browser instead.
- **The defaults that come with the project:** `question-sets/`, `saved-questions/` and `default-data/`. A first run starts from them.
- ☰ → **Settings** → **Default data** restores the defaults or stores your own data into them, showing the differences first. **Clear all data** starts over.
