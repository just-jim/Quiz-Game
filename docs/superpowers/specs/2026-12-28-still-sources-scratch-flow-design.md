# Still sources, loading signs, Build from scratch and the type pill

## Intent

Four editor improvements the host asked for after using the picture categories:

1. **Movie stills come from better sources.** TMDB's backdrops are often not good frames for a "Which film is this?" question. The host wants MovieStillsDB as the main source, with TMDB and a general web search as alternatives, each in its own tab.
2. **Loading is visible.** When Claude is writing suggestions for a category, the host sees nothing: the list shows the question already in the quiz (looks like "1 suggestion"), and the real suggestions appear about a minute later. Category tabs and difficulty sub-tabs must show that they are loading.
3. **One way to build a set by hand or with Claude.** "Build it together" and "Write it yourself" do the same thing (they save the same set and share the questions page); the only difference is that today "Build it together" needs Claude. They become one flow, **Build from scratch**, that works with or without Claude.
4. **Choosing a category's type feels solid.** Today the type dropdown appears under an idea only after it is chosen, which grows the card and shifts the whole grid. Every category shows its type from the start, and changing it never resizes anything.

## Goals

- Picture panel for **Movie still** questions has source tabs: **MovieStillsDB** (default, first), **TMDB**, **Web**. A tab searches only the first time it is opened for that question; its results are kept per tab while editing.
- Pictures filled in without the host (a question's first automatic pick, suggestion thumbnails) use MovieStillsDB only.
- Every category tab, and every difficulty sub-tab (200…1000), shows a loading sign while Claude's suggestions for it are on their way, and a waiting sign while the category is queued.
- The mode screen has two cards: **🛠️ Build from scratch** and **🎁 Surprise me**. Build from scratch carries a short hint that, when Claude is available, it suggests categories and questions automatically. A **?** button explains how to make Claude available.
- Build from scratch without Claude: the categories step has no ideas, the host adds their own categories (name and type), and "Draft the questions" makes blank questions. With Claude it works as Build it together does today.
- Every category idea (and every own category) shows its type as a **type pill** from the moment it appears; clicking the pill opens a floating menu of types over the grid (the host's choice, option 1 of the three shown).

## Non-goals

- MovieStillsDB accounts, logins or full-size downloads (the free stills are at most 600 px wide; the host accepted 600 px).
- Source tabs for logos, zoomed photos or silhouettes (they keep today's web search; the tabs are built so other types could get them later).
- Changing how suggestions are generated (counts, models, prompts).
- Changing Surprise me, other than the mode screen layout.

## Anti-goals

- A tab that silently shows nothing: if MovieStillsDB refuses the helper (it refused one automated request during research with HTTP 403) or has no stills, the tab says so and points to the other tabs.
- Background traffic to TMDB or the web for tabs the host never opened.
- A layout that jumps: no card, grid or tab bar may change size when a type is picked or a loading sign appears or goes.
- Host instructions on the shared TV screen (all of this is in the editor, which is fine).

## Constraints

- One page (`index.html`, inline JS/CSS) and the helper (`quiz-server.py`, Python standard library only). Mouse-only host. Scaled with `--k` for 2K/4K.
- Existing rules: public-address picture downloads with a 25 MB cap and checked redirects (`cached_image`, `check_public`); the TMDB key never leaves the helper; "pure answer" rule; autosave, reload restore (including open popups/menus where they are part of the editor state), ✕ goes back to the previous window.
- Without the helper, picture categories still play from saved files; Movie still searching needs the helper.

## What MovieStillsDB offers (found during research, 2026-12-28)

- Search: `GET https://www.moviestillsdb.com/api/search?query=<title>` returns JSON: `[{"url": "/movies/jaws-i73195", "name": "Jaws", "image": "<poster>", "meta": "1975 - 274 pictures"}, …]`. The number after `-i` is the IMDb id without `tt`.
- A film's page `https://www.moviestillsdb.com/movies/<slug>-i<id>` is server-rendered HTML with 25 pictures per page. Each picture's thumbnail is a CSS background `https://www.moviestillsdb.com/i/160x/<code>/<slug>-sm.jpg`; the largest free size is `https://www.moviestillsdb.com/i/500x/<code>/<slug>-lg.jpg` (600 px wide in practice). Larger sizes return errors.
- Pictures are labelled by category (Publicity still, Lobby card, Wallpaper, and on some films screenshots). The site also has a cookie banner, which doesn't matter to the helper.
- The site refused WebFetch (403) but served a normal browser. Whether it accepts the helper's requests (with a browser-like User-Agent) is not yet known; the build must handle a refusal.

## Approaches considered

### Type pill (the host picked 1)

1. **Type pill with a floating menu (chosen).** A pill at the bottom of every card (`📝 Questions ▾`, `🎬 Movie still ▾`, …). Clicking the pill opens a small menu floating over the grid, with every type and a ✓ on the current one; picking closes it; clicking outside closes it. Clicking the rest of the card still chooses or unchooses the category. Cards never change size; labels stay readable; room for future types.
2. Row of type icons on every card: one click, but six bare icons are hard to tell apart and eight won't fit.
3. The native dropdown always shown on every card: simplest, but still a dropdown, and it clutters twenty cards.

### Source tabs

- **Chosen:** the helper's picture search takes a `source` (`msdb`, `tmdb`, `web`); the page keeps candidates per source and asks only for the open tab.
- Rejected: one mixed list (today's behaviour), because the host can't tell the sources apart or pick the good one.
- Rejected: Claude searching MovieStillsDB through web fetch, because it was refused (403) and is slow; the helper reads the site directly.

### Build from scratch

- **Chosen:** keep the Build it together steps (mode → categories → questions) and give each step a no-Claude path.
- Rejected: keep Write it yourself's "names" step for the no-Claude path; two category screens for the same job is what the host wants gone.

## Design

### Movie still sources (helper)

- `POST /api/images/find` accepts `source`: `"msdb" | "tmdb" | "web"`. For `still` the default is `msdb`. Other picture types ignore `source` and keep today's behaviour.
- **msdb:** search MovieStillsDB by title; choose the result whose name matches the answer and whose year (from the hint) matches when given, else the first result; read the film page; return up to 6 working picture links at the free large size (`/i/500x/…-lg.jpg`), skipping ones already shown (`skip`), checked through `cached_image` as today. ↻ More reads the next page of the film (25 pictures per page) once the first page's pictures are used up.
- **tmdb:** today's TMDB backdrops only (no web fallback inside this source). Without a key, it answers with the "add a TMDB key" error.
- **web:** today's Claude web search only.
- Results report their source. Errors are per source: MovieStillsDB refusing, being unreachable or having no film/stills each give a clear message, for example "MovieStillsDB has no stills for this film." / "MovieStillsDB didn't answer. Try the TMDB or Web tab."
- The helper sends a browser-like User-Agent to MovieStillsDB, keeps to its public pages, and uses the same download checks as other pictures.

### Movie still sources (page)

- The picture panel for a Movie still shows the tabs `MovieStillsDB · TMDB · Web` above the candidates. MovieStillsDB is open by default. Opening a tab the first time starts its search; its candidates are kept on the question per source (editor-only, not saved, like today's `imgs`). ↻ More applies to the open tab. The chosen picture can come from any tab.
- The "Stills come from TMDB once you add its key in ⚙️ → 🔑 TMDB key." note moves to the TMDB tab, shown when there is no key.
- Automatic first picks (`fillPictures`) and suggestion thumbnails (`fillSuggestionPictures`) search MovieStillsDB only. When MovieStillsDB gives nothing, they show the existing "No picture" placeholder; the host opens the panel to try other tabs.
- The search cache key includes the source. Reload restore keeps the open tab and re-runs a search that was in progress.

### Loading signs

- A category tab shows a small spinner while its suggestions are being written, and a faint waiting mark while it is queued behind another category (only categories that will get automatic suggestions). Both go when its suggestions arrive or fail; a failure shows a small warning mark until the host retries.
- Difficulty sub-tabs show the spinner too while their difficulty is being written (all five during a first load; only the open one for "More suggestions" on one difficulty). The count beside each sub-tab keeps showing what is there.
- The existing "Claude is thinking of suggestions…" line moves to the top of the list, so it is seen.
- Signs take a fixed space (no width change when they appear or go).

### Build from scratch

- Mode screen: **🛠️ Build from scratch** and **🎁 Surprise me**, side by side. Under Build from scratch a muted hint: "With Claude available, it suggests categories and questions for you." Beside the cards a round **?** button opens a small popup:
  - When Claude is available: a line saying it is ready.
  - When the helper isn't running: how to start it (double-click `start-quiz.command` in the quiz folder, keep its window open, reload this page).
  - When the helper runs but Claude Code isn't found: that Claude Code must be installed and signed in on this computer (`claude` in a terminal), then the helper restarted.
  The popup closes with ✕ or outside click, and comes back after a reload if it was open.
- Without Claude, Surprise me stays disabled, and the Who is playing / Extra Instructions / Language fields are hidden (they only steer Claude).
- Categories step without Claude: no ideas and no "Suggest"/"More ideas"; the own-category row (name + type pill + Add) is the way to add categories, with the existing one-closest-wins rule and the category count limits. Added categories appear as chosen cards that can be removed.
- "Draft the questions" without Claude makes blank questions for the chosen categories and goes to the questions page, which works as today (Edit, Write one, Add a song, picture tools).
- With Claude, everything works as Build it together does now, including automatic suggestions.
- "Write it yourself", its names step and its button are removed. Drafts saved by the old flow still open on the questions page.

### Type pill

- Every idea card shows its type pill from the start: normal categories show `📝 Questions`; Claude's ideas come with their type, as today. The badge that shows the type today is replaced by the pill.
- The pill opens a floating menu (positioned over the grid, not in the layout) listing `CAT_TYPES` with their icons and a ✓ on the current type. Picking a type sets it and closes the menu; an outside click or Escape closes it too. Picking a second closest-wins type follows the existing one-closest-wins rule (refused with the existing toast).
- The own-category row and the saved-set "+ Add category" panel use the same pill instead of a dropdown.
- Clicking the card outside the pill chooses or unchooses it, as today. The card's size doesn't change when it is chosen.

## Left to the builder

- How the msdb result is matched (name normalisation) and how many pages to read before giving up.
- Exact spinner/waiting/warning marks and their animation (subtle, readable on a TV).
- The floating menu's exact look and placement near the screen edges.
- The wording of the ? popup, within the content above.
