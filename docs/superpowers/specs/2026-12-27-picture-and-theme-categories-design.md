# Picture and theme tune categories

## Intent

The quiz has three kinds of category: normal questions, song clips and closest wins. The host wants five more, so the Christmas and New Year's games feel varied for a table of non-trivia fans:

| Type | Players see or hear | They answer |
|------|---------------------|-------------|
| **Logos** | A brand's logo, with any lettering that names the brand covered | The brand |
| **Zoomed photo** | A small, zoomed-in part of a photo | What the photo shows |
| **Movie still** | A frame from a film | The film |
| **Theme tune** | 5 seconds of a film's or series' theme music | The film or series |
| **Silhouette** | A character or object as a black shape ("Who's that Pokémon?") | Who or what it is |

The answer screen reveals the full thing: the whole photo, the silhouette in colour, the logo uncovered, the still with the title.

This is a game for personal use at home. The host has decided that pictures may come from anywhere on the internet, regardless of copyright.

## Goals

- **Type is chosen with the category.** When the host picks a category idea, adds their own, or names one in Write it yourself, they choose its type. Claude's category ideas can also suggest these types, and then come with the type already set. Each idea on the categories step has a type select.
- **Saved sets too.** The editor for a saved set gains + Add category (with a name and a type) and removing a category, so the new types can be added to the Christmas and New Year's sets. Autosave, the stored suggestions (kept per category), the clip and picture folders and the ✂ Song clips page all follow the change; a category's suggestions move with it, and the helper's existing clean-up removes the files of a removed category.
- **Suggestions follow the type.** Claude's suggestions for a Logos category are brands, for Movie still they are films, and so on, each with what that type needs.
- **Pictures arrive on demand.** Suggestions come as text as fast as today. Claude searches the web for pictures only for the open difficulty tab's suggestions, and for questions put into the quiz.
- **A tool for each type.** The editor gives each question the tool its type needs (below), the way song categories have clip tools and the Song clips page.
- **Saved locally.** Pictures are only links while editing. When the set is saved, the helper downloads the chosen pictures into the set's folder, so the game works offline at the party.
- **Movie stills from TMDB.** Stills come from TMDB, which needs an API key. The host pastes it once in the page; it is kept in a file git ignores.

## Non-goals

- Video clips.
- Removing a picture's background. Silhouettes need a picture that already has a transparent background.
- Changing the type of a category that already has questions. The type is chosen when the category is created (in a saved set, remove it and add a new one).
- Picture categories without the helper. Finding pictures needs the helper and Claude; without the helper these types can't be suggested or prepared. A set that has them still plays from the files saved in its folder.

## Anti-goals (a failure even if it works)

- **The picture gives the answer away:** a logo showing the brand name, a movie still with its title, a zoomed photo where the zoom is too wide. The tools exist to prevent this.
- **A broken picture at the party:** the game must show a saved local file, never depend on a link.
- **Slow suggestions:** text suggestions must stay as fast as today; pictures load in the background.
- **Secrets in git or chat:** the TMDB key must never be committed or pasted into the conversation.

## Constraints

- Everything existing keeps working: the three current types, saved sets, the autosave, reload restore, ✕ navigation, the rules PDF, game history, the "pure answer" rule (answers are only the answer; extras go in the host hint).
- One page (`index.html`) with inline JS and CSS, and the Python helper (`quiz-server.py`), standard library only. macOS tools are available to the helper (`afconvert`, `sips`).
- Mouse-only host; shown on a 65" TV at 2K/4K, scaled with `--k`.
- New files for a set go in its folder, like song clips: `question-sets/<set>/<category folder>/<points>.<ext>`.

## Approaches considered

1. **Pictures on demand (chosen by the host).** Text suggestions as now; Claude finds pictures for the open tab and for chosen questions; links until save, files after.
2. **Every suggestion with a picture from the start.** Rejected: each batch of suggestions would take minutes, with more broken links.
3. **Only known picture sources (Wikipedia, PokéAPI).** Rejected by the host for everything except movie stills: Claude searching the web covers any brand, subject or character.

## Design

### Types

New category `type` values, next to `music` and `ballpark`:

| `type` | Label in the page |
|--------|-------------------|
| `logo` | 🏷️ Logos |
| `zoom` | 🔍 Zoomed photo |
| `still` | 🎬 Movie still |
| `theme` | 🎼 Theme tune |
| `figure` | 👤 Silhouette |

They join `CAT_TYPES` in the page and `TYPES` in the helper, and every place that checks a type (validation, cleaning, the rules PDF, the game screens).

### Data in a set

- **Theme tune** questions are like song questions: `a` is the title, `h` says what it is (for example "TV series, 1994"), and `clip` is the same object as for songs, with a default length of 5 seconds. The category's folder is in `clips`.
- **Picture** questions (`logo`, `zoom`, `still`, `figure`) have `a`, an optional `q` (a short prompt; each type has a default such as "Which brand is this?"), an optional `h`, and `img`:
  - `url`: where the picture came from
  - `file`: the saved file in the category's folder, set by the helper on save
  - `crop` (zoom only): the part players see, as fractions of the picture `{x, y, w, h}`
  - `cover` (logo only): boxes hidden on the question screen, as fractions
  - `was`: the previous file, kept in case a new download fails, as with clips
- The category's folder for pictures is in `media`, like `clips` for songs.
- Candidate pictures shown in the editor are kept only while editing, like a song's clip starts.

### Finding pictures

- **Logos, zoomed photos, silhouettes:** the helper runs `claude -p` with web search and web fetch allowed, asking for direct links to pictures of the answer: a logo, ideally without lettering; a clear, high-resolution photo; a picture with a transparent background. The helper checks each link (it downloads, is an image, isn't tiny) before returning up to 6 candidates. ↻ asks for more, skipping ones already seen.
- **Movie stills:** the helper searches TMDB for the film and returns its backdrops without text (TMDB's language-neutral images), largest first. When there is no TMDB key, or TMDB has no good stills for the film, Claude searches the web instead (sites such as FILMGRAB collect real frames). IMDb was considered and ruled out: it has no usable API.
- **Theme tunes:** the helper searches Apple's music previews for the film or series' theme or soundtrack, as songs do today.
- The editor shows candidates through the helper (a proxy route), which also caches them, so the page can show, crop and inspect them.

### Suggestions

Claude's suggestion and question prompts get a short brief per type: brands with well-known logos; subjects recognisable from a close-up; films with memorable scenes; films and series with famous themes; characters or objects with distinctive shapes. Difficulty rises from 200 to 1000 as now; the "pure answer" rule applies; `h` carries useful context (year, franchise).

### Editor tools

In the questions step, each question row of a picture category shows a thumbnail. ✎ opens the picture panel for that question:

- **All picture types:** the candidates in a grid, ↻ for more, a field to paste a picture link, and the chosen picture large.
- **Zoomed photo:** drag a box over the picture to choose the part players see; a zoom slider changes its size.
- **Logos:** draw boxes over lettering to cover it; each box can be removed.
- **Silhouette:** a silhouette preview; a note when the picture has no transparent background (the silhouette would be a black rectangle).
- **Movie still:** the candidates are the film's stills from TMDB.

The suggestions column shows thumbnails for the open tab as they arrive. Picking a suggestion keeps its picture.

**Theme tunes** use the song tools: ▶, ‹ ›, ↻ in the row, and the ✂ Song clips page (which then covers theme categories too, with 5 seconds as the default length).

### Saving

`save_set` gains a `save_media` step, like `save_clips`: for each picture question it downloads the chosen picture into `question-sets/<set>/<category folder>/<points>.<ext>`, resizing very large pictures with `sips` (longest side at most 2560 px; PNG kept for silhouettes, for transparency). Unchanged files are kept; files of removed or moved questions are cleaned up; ownership checks like the clips' (a file is reused only for the question it belongs to). A failed download keeps the previous file, and the save note names the questions that have no picture.

### Game screens

- **Question screen:** the picture fills the space under the prompt. Zoomed photo shows only the crop, scaled up; Logos shows the covers; Silhouette shows the picture as a black shape (a CSS filter on the transparent PNG).
- **Answer screen:** the full picture: whole photo (with the crop outlined), uncovered logo, silhouette in colour, the still. The answer and hint as today.
- **Theme tune:** plays like a song clip: once, then the timer starts.
- **Rules PDF:** a short bullet for each new type in use.

### TMDB key

A "🔑 TMDB key" item in the setup screen's ⚙️ menu opens a small popup to paste the key (the "API Read Access Token"). The helper stores it in `tmdb-key.txt` in the project folder, which is added to `.gitignore`, and reports in its status whether a key is set. Without a key, Movie still categories can't get stills, and the editor says how to add one.

### Questions nobody has checked yet (my call)

Questions Claude drafts in bulk, and suggestions the host puts in, get their picture automatically: the first candidate that passes the helper's checks. A zoomed photo starts with a small centred crop (a quarter of the width); a logo starts with no covers. The row shows a "check" badge until the host has opened that question's panel, and the save note lists the questions not checked yet, so nothing unchecked slips into the game unnoticed. Saving is never blocked.

### Category ideas and Surprise me (my call)

- **Category ideas:** without extra instructions, Claude may suggest up to a few typed ideas among the 20, each with its type set; Name That Tune and Ballpark It stay the fixed ideas. With extra instructions, Claude follows them, including asking only for picture types. The host can change the type of any idea before drafting.
- **Surprise me:** ~~the new types are left out unless the extra instructions ask for them~~. Changed by the host on 2026-12-28: Surprise me leaves nothing out on purpose. Each category's type is drawn at random, with normal questions more likely than the others; see "Zoomed photos and Surprise me (2026-12-28)" below.

### Zoomed photos and Surprise me (host's changes, 2026-12-28)

- **Small photos are fine.** The close-up players see doesn't have to fill the screen: a lower-resolution photo gives a smaller close-up. Candidates need only 600 px on their longer side.
- **Free crop shape.** The host can crop any shape, not a fixed 16:9 box. When Claude places a crop itself (automatic picks, Surprise me), it picks the shape and place that make the close-up interesting and challenging for that photo.
- **Surprise me draws its types at random.** Every type the page offers can appear; each category gets a type by chance, with normal questions more likely, so a set may or may not have songs, stills, logos or zoomed photos. Picture categories in a Surprise set get their pictures from the helper before saving (first good candidate; Claude places zoom crops and logo covers itself), since nobody checks them.

### Build order

Each step ships on its own:

1. Adding and removing categories in saved sets.
2. Theme tunes (reuses the song pipeline).
3. Shared picture plumbing (types, `img`, proxy, finding, save_media, game display) with Movie stills and the TMDB key.
4. Logos (cover tool).
5. Zoomed photos (crop tool).
6. Silhouettes (preview).

## Left to the builder

- Exact prompts for the picture search and the suggestion briefs.
- Thumbnail sizes, the panel layout, and how many candidate pictures load at once.
- How to detect a transparent background (for example, checking the corner pixels on a canvas).
- Default prompt texts for each type.
