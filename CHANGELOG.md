# Changelog

The main features added between the tagged versions. Smaller fixes and visual polish are left out.

## v1.33 (2026-12-31)

- **Clip length on the play button:** a song question's button says how long the clip is, like ▶ Play 2 sec.
- **A cozier New Year's Eve theme:** warm plum and champagne colours, a city skyline with lit windows, soft lights and gold glitter, and a drawn firework before the quiz name. A gold bead string across the top holds mirror balls, stars and the new year in foil numbers; grab and stretch it, and pull it right down to send up fireworks.

## v1.32 (2026-12-31)

- **A first-time tour of making a set:** Manual mode (no AI) and Enhanced mode (AI suggestions), then the three steps. 📖 How it works opens it again.
- **Choose Quiz and Create your own Quiz** buttons in the Categories section of the main screen.
- **Search real Jeopardy questions:** a 🔎 Jeopardy tab beside Ideas, Saved and Extracted finds them by any words.
- **Clear ideas** removes the open difficulty's ideas, keeping the starred ones, and **Suggest more** only adds to the open difficulty.
- **Backwards songs in clipping:** a song played backwards shows its waveform reversed, so its part is chosen as it sounds, and every song has its own ⏪/⏩ switch there.
- **Your own theme order:** drag the themes into the order you like and star favourites to keep them first.
- **No internet, no AI helper:** the editor, Extractor and Themes say so when the computer is offline.
- **Set rows:** Play, Modify and Delete, with View and Export as icons that open on hover.

## v1.31 (2026-12-31)

- **Logos from videos:** extracted logo questions keep the video's changed logo for the question and the real logo from the reveal as their answer photo.
- **Saved and extracted questions apart:** the questions you save and the extracted ones are now two lists. The set editor's ideas have a Saved and an Extracted tab, and Default data stores and restores each list on its own.
- **Several extractions at once:** up to 3 run side by side from the Extract tab, each in its own block with its progress, Stop and Review them.
- **Points on the review card:** a dropdown on each card sets its difficulty without opening the edit window.
- **See the differences** before restoring or storing a question set in Default data.
- **Undo in the game menu:** Undo last question moved into the board's ☰ menu.
- **Secret room tricks:** clicking the room's centrepiece plays one of five tricks of its own theme (fireworks, a tune, a quake, a vortex and more), and an Exit door in the top right corner leads out. New themes come with their five.
- **Pictures in the game history:** each question shows its picture from its set: a logo or silhouette with a before/after line to drag, a zoomed photo with its part outlined, the map around a place's pin. The game's PDF has small thumbnails, split corner to corner for pictures with two looks.
- **Sound effects on or off,** and **Full screen** for the TV, as two toggles at the top of the ☰ menu.
- **Zoomed photos reveal themselves:** the answer starts on the part players saw and zooms out to the whole photo. Their previews show that part under the whole photo.
- **Real Jeopardy questions are marked** with a J! badge in the set editor and the set view.
- **Saved and Extracted ideas like the others:** in the set editor they look like the ideas, songs with ▶ Listen first, and a Hide used switch leaves out the questions already used.

## v1.28 (2026-12-31)

- **Songs in review:** a song card's edit window has its waveform ready, to choose the part, hear it and play it backwards.
- **Crop on the card:** a zoomed photo's crop box moves and resizes on the review card itself.
- **Places from videos:** extracted Find on Map questions keep the place's photo from the video and get their answer pin. The Extractor also has a type choice, Automatic by default, to make every question one type, for example a landmarks video as Find on Map.

## v1.27 (2026-12-31)

- **The Extractor:** its own window under ☰ → Helpers, with an Extract tab that shows each step on a timeline and a progress bar while it runs, and the To review deck moved out of Saved questions.
- **A tidier menu:** Question sets and Saved questions sit under Questions, and Game history and Numbers (the player statistics) under Statistics.
- **Songs and theme tunes from videos:** extracted song rounds get their clip from Apple's previews, the same way the set editor finds them, never from the video's own sound.
- **Review by type:** tabs above the deck show only the cards of one category type.
- **Hide used** in Saved questions shows only the questions no set uses yet.
- **Point on map opens normally:** no full screen and no forced landscape; a disqualification shows for 2 hours, and every one is kept in its own list.
- **Snake on phones:** swipe on the board to turn, or use the cross of arrows.
- **Settings on phones too:** Default data, Clear all data and the Changelog sit under Settings everywhere.
- **Rename a theme** from the Themes window: a pencil on hover, or a double click.

## v1.25 (2026-12-31)

- **Shape masks on logos:** besides rectangles, a cover can be drawn point by point around odd-shaped parts of a logo.
- **Point on map watches restarts:** a history of when it was opened, started and restarted, and a team that restarts within a minute of the time running out is disqualified, locked for a minute and marked on that phone.
- **Saved questions:** each one edits in the set editor's own window for its type, and the questions you extract and keep get their own Extracted tab, apart from My selections.
- **A new review deck:** cards stacked like a deck that tilt as you drag them, stamps and a tint that grow with the drag, a quick flick to decide, round ✕ and ✓ buttons, a progress bar and an undo that flies the card back.
- **Review at your own pace:** move back and forth between cards without deciding, edit a card on top of the deck, and set any saved question's points.
- **Reviewing imports shows what matters for each type:** the crop's frame and what players see for close-ups, the silhouette next to the picture, both versions of a logo, the map or the clip, and where the question was extracted from, with its link.
- **Logos can have an answer photo:** a second photo shown at the answer reveal instead of the first one.
- **Silhouettes can use their own photo or pixels:** a silhouette photo players see instead of the black shape, or the picture pixelated as much as you like.
- **Faster on phones:** the main menu and board do almost no work at rest, the light strings respond at once, and the secret room is much lighter and pauses the page beneath it.
- **More windows come back after a refresh:** Saved questions with its tab and filters, Default data, Users, Easter eggs, the Changelog and a secret room.
- **Extract questions from a link:** 📥 Extract questions in Saved questions takes a video or web page link.
  - The helper finds every question and chooses each one's type.
  - For videos it cuts the pictures out of the frames, and finds where each zoom close-up sits in its photo.
  - Song and theme tune questions take their title and artist from the video, and their clip from Apple's previews, as in the set editor. The video's own sound is never downloaded.
  - New questions wait in To review, with their source and a link to their moment in the video.
  - The progress shows in the same loading strip as the set editor's, and the extraction can be stopped.
  - Videos need yt-dlp and ffmpeg. yt-dlp and numpy (for faster, more precise close-ups) can be installed from the window.

## v1.17 (2026-12-30)

- **Saved questions:**
  - keep questions of any category type for later, with tags, search (with typo-tolerant fuzzy search), filters and sorting
  - used counts are worked out from your sets
  - AI helper suggestions and auto-tags, both only on demand
  - imports wait in a swipe-style To review tab
  - a Saved tab and a 💾 save button in the set editor
- **Default data:**
  - the repo holds the default sets, saved questions, teams and games
  - your own data is kept privately in `my-data/` (in the browser on the website)
  - a first run starts clean with the default sets and saved questions
  - ☰ → 📦 Default data restores the defaults, and stores your data into them
- **Find on Map:**
  - Second guess gives a team two pins
  - an optional photo on map questions
  - the reveal zooms to fit the guesses and the answer
  - a landscape layout for phones
- **Song clips** can be played backwards.
- **Up to 6 teams**, and a new −/+ control you can hold down or type into.
- **Users:** each user has their own teams, players and game history, managed from ☰ in their own window. Just_Jim comes with the quiz.
- **Pictures on text questions**, found from the answer on demand. Saved questions can also be dragged into a set, and only into categories of the right type.
- **Point on map** has a zoom slider.
- **The game history chart** shows the power-ups played and found.
- **An easter egg in every theme:** a secret room full of swinging strings and toys, where creatures hide five mini games. Solving all five wins the room's artifact. ☰ → 🥚 Easter eggs shows a riddle and a showcase of each user's finds.
- **📰 Changelog** in the menu.
- **The board** shows every power-up still hidden, dimming each one as it is found.
- **A new winner screen** with a podium, and a button to see all the questions.
- **Up to 9 categories** in a game.
- **A more detailed world map**, with borders and country names when the answer is revealed.
- **Surprise me** sometimes includes a real Jeopardy category.
- **Category icons** on the board and the question screen show each category's type.
- **The host can zoom maps up to 60×**, to see distances clearly on the reveal.

## v1.14 (2026-12-30)

- **Find on Map**, a new category type:
  - players pin a country, city or event on a world map, and the closest pin wins
  - the host places the team pins on the TV before the answer pin drops in
  - auto-placement for countries and cities
- **Point on map**, a full-screen phone page for the players, with its own timer, reached by a QR code.
- **A QR code for the rules**, with a PDF download on phones.
- A Helpers group in the menu.

## v1.0 (2026-12-29)

- **Picture categories:**
  - movie frames (MovieStillsDB, TMDB, web search)
  - logos with movable covers and cropping
  - zoomed photos with free crops
  - silhouettes
  - the AI helper suggests images, crops and covers
- **Theme tune** categories, and a song clip page to trim each clip on its waveform. Clips also play without the helper, straight from Apple's previews.
- **Multiple choice** categories, and copying categories between sets.
- **Real Jeopardy questions**, as an extra source of ideas.
- **Surprise me:** the AI helper builds a whole set, choosing the category types.
- **Unfinished sets:** saved drafts, and a loading strip that shows the jobs in progress.
- **Clear all data**, and a Delete all for each list.
- **The website version** (GitHub Pages): sets, images and game history are kept in the browser.
- **A phone layout:** one scrolling column, full-screen popups and touch-sized controls.
- **More themes** (Generic, Cozy Green), and an in-game menu with Exit and Resume.
- **Power-up squares** with a menu for each square, and a new statistics page.

## v0.3 (2026-12-26)

- **New power-ups** (Second guess, Piggy-back, Double points), with a power-up check before each answer.
- **Game history and player statistics**, kept in a save file with the teams and players.
- **Choosable categories** for each game, and sets of 3 to 12 categories.
- **A "Who plays first?" wheel**, and an in-game timer setting.
- Scaling up on screens larger than 1920 × 1080.

## v0.2 (2026-12-25)

- **Question sets**, and the quiz helper (`start-quiz.command`) that runs the AI helper.
- **A settings menu, a set editor and theme switching**, with saved themes.
- Song clips included with the sets.

## v0.1 (2026-12-24)

- **The first Christmas Dinner Quiz:** the board, teams, scores and the timer.
- A rules PDF for the players, and Claude Code skills for new questions and themes.
- Closest-answer questions.
