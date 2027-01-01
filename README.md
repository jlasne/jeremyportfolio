# jeremylasne.com

I'm building a mobile app portfolio, and I share what I learn growing it twice
a week. This repository is the site behind that, plus everything else I keep
in public.

The site is laid out after [joncphillips.com](https://joncphillips.com/): a 900px column with
hairline sides over the ocean, Figtree for the words and Geist Mono for the section heads.
Navy ink and pale blue-grey as the two bases, electric pink as the one accent. Light by day,
dark from 7 pm to 7 am, or the theme a visitor picked, remembered. Every page has the nav:
Personal on the left, Jeremy·Lasne (home) on the right, and a one-line foot
with the theme switch. `site.css` holds the rules for every page.

- **`/` · home.** One screen: "Jeremy / Lasne" as big as the window allows (60 px and up),
  the photo coin, one line of bio and Contact me. My orange glasses rest on the two "e".
  Through the lenses the page shows in its other theme: dark by day, amber by night.
  They arrive from the top right and land on the name in 0.7 s. They follow the mouse or a finger, then go home.
  A tap on the coin flips it, and one lens frames it. The theme button puts the glasses on:
  the page passes through a lens and comes out in the other theme. Contact me opens inside a lens,
  with the address, Copy and Close.
  Everything is in `index.html` (48 KB, 0 library): one WebGL shader draws the frame and the lenses,
  springs move them, and the loop stops at rest (0 frames). With reduced motion the glasses stay
  on the name. Without WebGL or JavaScript a flat SVG pair takes their place
- **`/personal` · Personal.** Wellness (`/wellness`), Workout (`/workout`),
  Knowledge (`/knowledge`) and Claude Portfolio (claudeportfolio.com, "World-Investment
  Management Intelligence."), four cells in two rows
- **`/workout` · Workout.** My 12-week strength program, in the look of the home
  page: the total and the 3 sessions (pull, push, legs) as 4 colour tiles, the 5 maxes,
  then 3 lines that unfold (the 12 weeks, athletic, stretching). The top sets
  I give in a Claude Code chat go into `workout/record.js`; each max is the best Epley
  estimate, weight x (1 + reps / 30), with my 85 kg body in the load of pull-ups and dips
- **`/workout/v2` · the app after the 12 weeks.** The day first: one line per exercise,
  its target, easy, right or hard. The road plan, the maxes and the runs unfold. It saves
  on the phone; `workout/v2/plan.js` holds the lines given in chat. Both pages share
  `workout/program.js` (lifts, sessions, maths), `scenes.js` (the characters) and `workout.css`
- `/creators` redirects (308) to creatormatch.app

### The newsletter

The form in `apps/index.html` carries `data-endpoint=""`. Put the mailcheap.ai
sign-up URL there and `site.js` posts the address as the form field `email`,
then shows "You're in." Until it is set, the button opens a mail to
hey@jeremylasne.com with the address inside, so no sign-up is lost.

## The ocean

`ocean.js`, one canvas fixed behind the page. 4 animals on a computer (2
sharks, one a hammerhead, and 2 narwhals), 3 on a phone, seen from above and
laid every frame on a grid of square cells that grows with the screen (6px
on a phone, 8px at 1440px, 11px from 1980px), 25 frames a second, drawn at most at 1.5x
the pixel density, and started once the page has loaded. The night glow is drawn 6 times
smaller, then stretched back. They stay
small and faint in the background: half their old size, at 50% opacity in
the dark theme and 45% in the light one. It runs
behind `/wellness` and `/wellness/details` as well.

- Each animal is a spine of 24 points that follows its head, so the body bends
  along its path; a wave runs down to the tail (the narwhal barely sways, its
  flukes beat instead). Body widths and fins are tables in `KINDS`
- A body cell gets a fill and a character that stays with the body: the
  narwhal's spots, the shark's gills and the blue ridge down its back. Fins are
  strokes (- \ | /) in the direction they point; the narwhal's tusk is ivory
  with its spiral in strokes; the eyes are an "o"
- Sharks come to the cursor and circle it; narwhals swim off. A tap on the
  water sends a ripple and scatters whoever is near
- Text marked `data-ocean` fades the cells under it (to `data-fade`, 0 hides
  them; the home text uses 0); `data-ocean="avoid"` also steers the animals
  away (the home text and each page's heading)
- The animals cross from one page to the next: their places are kept for the
  tab on the way out and picked up by the next page, which also crossfades in
  browsers that can
- Light by day, dark from 7 pm to 7 am (the script in each page head), or the theme a
  visitor picked, remembered; the page fires `themechange` and the ocean takes the
  theme's colours. At night the animals are neon, glow and leave a trail of light. Less motion: one still frame

## Stack

Hand-written HTML, one page per folder (`index.html`, `apps/`, `personal/`),
with `site.css`, `site.js` and `ocean.js` shared. The nav and the foot are
written out in each page: change them in all three. No build step,
no framework, no bundler. Open it and edit it.

- Figtree (a free look-alike of Soleil, the font of joncphillips.com) and Geist
  Mono from Google Fonts, dark ink, one blue accent, the greys of ice between. `/wellness` keeps its system
  font and takes the ocean as its background; the ridge photo stays for
  `/wellness/exp0` only
- The CreatorMatch, Knowledge, Kaught and Claude Portfolio logos are in `media/logos`, with my face in `media/avatar.webp`
- `og-image.png` is generated, not hand-drawn: the home page rendered at
  1200×630 with larger text and screenshotted by `scripts/og-image.cjs`. Rerun it
  when the hello changes, and bump `?v=` in the meta tags

## Pages

| Path | What it is |
| --- | --- |
| `/` | home: the name, the glasses, the bio and the contact on one screen |
| `/apps` | redirects to `/#apps` |
| `/personal` | Personal: Wellness, Knowledge, Claude Portfolio |
| `/knowledge` | **Knowledge** · the built app from `jlasne/brain` (its `app/` folder), copied here. To update it: `npm run build` in brain, then copy `app/` (all but `README.md`) into `knowledge/`. Routes in `vercel.json`: `/knowledge` is `home.html`, `/knowledge/chat`, `/about`, `/doc` their `.html`, and the 2 MCP routes go to Convex |
| `/wealth` | **Moved** to [claudeportfolio.com/wealth](https://www.claudeportfolio.com/wealth). `/wealth` and every path under it redirect there (308, `vercel.json`, before the filesystem). Numbers saved in the browser here cannot cross domains: the old page and its backup tool are gone, so they stay in that browser's storage for jeremylasne.com |
| `/wellness` | **Wellness** · the charts and as little text as possible: my sleep and my sport, logged every day since 1 October 2026 (Phase 0, normal, before any habit is tested; the Exp 0 nights of October count from day one). **Night by night**: last night's **night score** as one big number with the normal under it and a meter (0 to 100: the average of sleep score, HRV, RHR, readiness and time asleep, each set against the last 30 days, 100 being the best of the month), then the score of the last 30 nights as columns, the sport of the day before under each. **Sport by day**: the last session's load as one big number with the average under it, then the load of each day stacked by sport (each session's minutes times its effort; effort mixes the average and peak heart rate as a share of the heart rate reserve with the level felt, 1 to 5, weighted by the session's target: cardio 50/20/30, speed 20/50/30, strength 20/20/60). A line over each chart reads the column under the finger or the cursor. **What changes my nights**: the average night after a rest day, after a sport day, with my girlfriend, cold (window open all night) and dark (shutters closed), in five columns, a column needing 3 nights. Links to the details page; the footer links Exp 0. The **Log** button top left opens the log in a panel centred over the page, nearly full screen on a phone; one passphrase writes. Each night has three toggles in the log: with my girlfriend (`gf`), cold (`cold`) and dark (`dark`). A Gym session holds any exercises, each with a name, reps and weight. Once unlocked, the log exports every day as a CSV (one row per session, the night beside it). A day the server cannot take (offline) is kept on the device and sent up the next time it answers. Its look: the landing's shell (the 900px column with hairline sides, the same nav and one-line foot, Figtree and Geist Mono), the headline "Wellness. My sleep and my sport, logged every day since 1 October 2026.", the ocean behind, round buttons and chips, and rounded bars in the charts. Rules in `wellness/spec.js`, data and the scores in `wellness/data.js`, charts in `wellness/charts.js`, styles in `wellness/wellness.css`; days in the `days` table of wellness-api. Linked from /personal. A new field such as `dark` needs `cd wellness-api && npx convex deploy`; until then the page keeps those days on the device and sends them up once the server knows the field |
| `/wellness/details` | **Details** · the AI analysis as one table: factor, what it impacts, the change, and signal strength (strong or early, with the nights behind it; on a phone each row is a short card); each measure (night score, sleep score, HRV, RHR, readiness, time asleep, bedtime, wake-up): last night, the last 7 nights, normal, best and worst of 30 days. Then one measure at a time night by night, and the last 30 nights from bed to wake, each with its times, hours asleep and night score. Last, the full sport log: my max (the heaviest weight of each Gym exercise with its reps, and the fastest 1, 5 and 10 km from runs at least that long at their average pace, each with its day, found by themselves), a calendar of the days and every session with its measure, effort and form |
| `/wellness/exp0` | **Exp 0 · Learn and get better** · October 2026, 31 days: intake, sport, sleep and the watch logged daily, then two grids of what moved recovery, sleep, weight, HRV and resting HR. `/bio` redirects here. Not linked from the landing |
| `/projects` | **Projects** · two views, with a switch at the top. **Tree**: who owns what, drawn as a tree. **City** (`/projects/#city`): an animated 3D town. Each project is a floating island with its flag, its streets and one building for each thing it runs, and the people are the buddies of the home page. The city is edited on the page itself (the + button). Its files are in `projects/city/`, with Three.js in `three.js`, and load when the view opens. This repo is public, so the page holds no name and no number: they live in the private R2 bucket (objects `projects` and `city`, JSON; the city before the last change is in `city.before`), and `cloudflare/projects.js` gives them only with the code (secret `MUSIC_CODE`, the same as the songs, same 20 tries an hour). `noindex`, linked from nowhere |
| `/games` | **Games** · Sudoku, Minesweeper and 2048 for one player, then Power of 4, Naval battle, and Thin ice for two on one screen, one turn each, and The bridge, alone or in a team of two. The address picks the game (`/games/#sudoku`, `#minesweeper`, `#2048`, `#power-of-4`, `#naval-battle`, `#thin-ice`, `#the-bridge`). `games/rules.js` holds the rules (each function name there is used once: two alike break a game), `games/games.js` the page, `games/boards.js` runs the first 5 games, `games/duo.js` Thin ice, and `games/bridge.js` The bridge. Each game is a floating world in 3D with a menu. `games/grid.js` holds what the 5 boards share (tiles on springs, digits, sparks), and each has its own file: `garden.js` (Sudoku: a water garden, a block that is full blooms; spring, autumn and winter by level), `meadow.js` (Minesweeper: a meadow, a beach or the moon by level), `roof.js` (2048: a rooftop, from morning to night as the best friend grows), `fair.js` (Power of 4: a funfair with a big wheel), `fleet.js` (Naval battle: two seas, a cannon, 5 ships each). After a change to one of them, change `V` in `boards.js`. Sudoku: 3 levels, Hard, Expert and Master (50, 53 and 56 empty squares), one solution each, and squares or digits with a single place left are never enough to solve them. The 9 digits always show; a wrong one counts as a mistake. Minesweeper: 10 by 10, sleepers in place of the mines (16, 20 or 24), the first square always opens an area, and logic alone clears every grid. A long press, a right click, F or the Flag button sets a flag. 2048: 4 by 4, a swipe or the arrows, 12 characters with their own glasses, and two rows of seats for the ones already met. Naval battle: 10 by 10, 5 ships, and a screen that hides one player's ships from the other. A hit gives another shot, water passes the turn. Thin ice: a floating piece of arctic sea in 3D, 7 by 9 squares, in 5 shapes that look the same from both ends (`FLOES` in `rules.js`). One step in any of 8 ways, then one square breaks; the first one stuck falls in. `games/duo.js` runs the game, `games/floe.js` draws it with the stage of `world.js`; after a change to `world.js`, change its `?v=` in every file that loads it, to the same number. The bridge: 5 floating worlds in 3D, each with its own shape on 9 by 12 squares (`MAPS` in `rules.js`), 3 to 6 friends to bring from the tent to the flag, one piece each turn. Wood holds 2 friends or 1 big one; land and rocks hold all. After each piece the world moves: River (still), Canyon (loose wood drifts down and falls off the edge), Swamp (crocodiles bite wood), Volcano (wood burns on a countdown), Storm (lightning on marked squares). Levels Easy, Medium and Hard: a simulated player who makes mistakes wins 9 games in 10, 5 to 7 in 10, and 1 to 3 in 10. `games/bridge.js` runs the game, `games/world.js` draws it with the 3D library and the shapes of the city (`projects/city/three.js`, `kit.js`), loaded when the game opens; its `?v=` is in `bridge.js`. `games/rivers.js` keeps the rivers; `scripts/rivers.cjs` finds them, wins each one first, and sets the number of pieces from how often the simulated player wins. After a change to the bridge in `rules.js`, run it again (`find`, `join`, `check`). The "?" button opens the rules of the game, 3 to 5 points with a drawing each (`games/help.js`). `games/fx.js` draws the effects on one canvas (shell, splash, confetti), skipped with reduced motion. The game under way, the wins and the grids solved stay in the browser (`localStorage`, key `games`). Change `?v=` in `games/index.html` with each edit |
| `/timer` | **Timer** · a clock, music and a bell. Set the hour to stop, then focus and rest follow each other on their own, with one button to stop. A tap on the hour shows the rounds ahead, without their lengths. `timer/plan.js` cuts the session into work (20 to 45 min, about 40, 13 rounds at most, and 3 breaks at least from 2 h 20) and breaks, each length drawn on a bell curve, and the last round ends at the hour set. The alarm loops until Snooze is pressed. What is left is never shown. Music files, added on the page, stay in the browser. With a code, they also go to a private R2 bucket (`cloudflare/music.js`) and play on every device: no song sits in this repo. **Sleep mode** (a switch at the top left, away during a session, on by itself from 21:00 to 05:00, or `/timer/#sleep`): set the hour to wake up, breathe with the buddies for 3 to 5 min, a soft voice saying "breathe in" and "breathe out" (`timer/breathe-*.mp3`, recorded once with Kokoro, Apache 2.0), then the music fades out after 15 to 40 min, on a black screen with no hour. A touch at night offers to go back to sleep, or to get up when the hour is close. The last 10 min bring the light, then a soft bell loops until "I'm up". The page has to stay open and the phone plugged in |

**Exp 0** keeps its numbers in the wellness-api Convex deployment behind a
passphrase; see [`wellness/exp0/README.md`](wellness/exp0/README.md).

## Sitemap

`sitemap.xml` is built by `scripts/sitemap.mjs` on every deploy (run by `scripts/cloudflare.mjs`):
every `index.html` with a canonical and no `noindex` is in,
at its canonical URL. Dates come from git, or
from the committed sitemap on the host, whose clone is too shallow for dates. `robots.txt` points to it; submit
`https://www.jeremylasne.com/sitemap.xml` in Google Search Console once.

Run `node scripts/sitemap.mjs` before a commit to see the result.

## Run locally

Open `index.html` in a browser, or:

```bash
python -m http.server 8000
# → http://localhost:8000
```

## Deploy

Cloudflare Workers with static assets, Free plan, since 10 December 2026 (Vercel before).
A push to `main` builds and deploys in about 1 minute (Workers Builds, Worker `jeremyportfolio`).
Only `main` builds.

- `wrangler.jsonc`: the repo's files at `www.jeremylasne.com/*`, auto trailing slash
  (`/about` redirects to `/about/`, `/knowledge/chat.html` to `/knowledge/chat`).
- `vercel.json` stays the single source for redirects and rewrites. At each build,
  `scripts/cloudflare.mjs` turns it into `_redirects`, `_headers` and `cloudflare/routes.gen.json`.
  A rule it cannot convert stops the build. Limits: 2,000 redirects, 100 header rules.
- `cloudflare/worker.js` runs first on 4 paths only: the 2 Knowledge MCP addresses (proxied to
  Convex, cookies removed), `/knowledge/octopus` and `/knowledge/squidgy` (redirects that keep the
  visitor's query), and every `.mp4` (byte ranges, so iPhones play the videos).
  Every other request is a static file.
- `.assetsignore`: files that return 404 (`CLAUDE.md`, every `README.md`, `scripts/`, `wellness-api/`).
- Cloudflare zone settings: `jeremylasne.com` redirects to `www` (308, query kept), HTTPS only,
  HSTS `max-age=63072000`, SSL Full (strict), TLS 1.2 minimum.
  Every DNS record but `www` and the apex is "DNS only", email included.

Test locally: `npx wrangler dev`, then open http://localhost:8787. A change to `cloudflare/worker.js`
needs a restart of `wrangler dev`.
