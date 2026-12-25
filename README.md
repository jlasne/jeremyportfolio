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

- **`/` · home.** One screen: "Hey, I'm", then "Jeremy (my face) / Lasne" as big as the
  screen allows (72, 120 or 168 px), "Design with taste. Decide with data. Build with
  creators." typed out letter by letter ("taste", "data" and "creators" in pink), the 3
  apps as phone icons (Kaught, Fogmate, HealthClass), then the email and CreatorMatch
  (wellness creators). The icons land the way they do when a phone unlocks; a tap opens
  the app from its icon, in the app's colour. A tap on the email copies it and opens a
  popup: "Copied", the address, and "Write an email" for the mail app. The home loads
  about 75 KB: no video, one font, a 256 px face
- **`/lessons` · The lessons.** The archive of the newsletter: one row per issue (date,
  read time, title), newest first. Each issue lives at `/apps/lessons/<slug>/`.
  `/apps` redirects (308) to the home, `/apps/lessons` to `/lessons`.
  Hidden: no menu links to it; the articles' back link and its address reach it
- **`/personal` · Personal.** Wellness (`/wellness`), Workout (`/workout`),
  Knowledge (`/knowledge`) and Claude Portfolio (claudeportfolio.com, "World-Investment
  Management Intelligence."), four cells in two rows
- **`/workout` · Workout.** My strength program: 3 sessions a week (push,
  pull, legs), 11 weeks of 1, 3, 5, 7, 9 reps, a light week, then 9 down to 1,
  to max the pull-up, dip, squat, deadlift, bench and hip thrust. It reads the Gym sessions
  of the wellness log by calendar week (Monday to Sunday from 19 Oct 2026), plus
  the top sets I gave by hand in `workout/record.js`; together they give each max. The goal is the total of the
  6 estimated maxes (Epley, as maximehouel.com/myprogress: weight x (1 + reps / 30),
  pull-up and dips with my 85 kg body in the load, shown as the weight added).
  One chart per lift: the theory line for 1 to 10 reps, the actual best at each
  rep count, and the goals of this week and the next. A goal is the exact theory weight
  for that week's reps from my max today (to 0.05 kg). The page is read only: I give each week's top sets in a
  Claude Code chat and they go into `workout/record.js`.
  The first screen is my estimated total on one elastic line: week 1 falls in, the line throws it up, and this
  week's total lands and bends it. A tap goes to the next week that moved, then back to week 1
- **`/workout/v2` · Workout v2.** The plan after the 11 weeks, from 4 Jan 2027: 3 lifting days that take turns.
  A weight moves with my answer after each lift: easy, right or hard. The first screen asks it for my next squat.
  Each word stands on the line as heavy as it felt, and a tap turns it into the weight of the session after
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
- The first screen of the 2 workout pages is a canvas and 5 files. `workout/land.js` holds the line, the letters and
  the clock; `workout/total.js` and `workout/v2/feel.js` are the 2 scenes, each with its storyboard at the top.
  `workout/land.css` places the small words, and `workout/glyphs.js` has Figtree's outlines for the 23 characters in
  use (`scripts/glyphs.py` writes it). Each page works without them: the scene joins the tool once it has loaded.
  The weight of a letter is the force it puts on the line: thin in the air, black on impact. The clock stops when
  nothing moves. With less motion: the same states, still
- `og-image.png` is generated, not hand-drawn: the home page rendered at
  1200×630 with larger text and screenshotted by `scripts/og-image.cjs`. Rerun it
  when the hello changes, and bump `?v=` in the meta tags

## Pages

| Path | What it is |
| --- | --- |
| `/` | home: the hello on one screen, then The lessons and the mobile app portfolio |
| `/apps` | redirects to `/#apps` |
| `/personal` | Personal: Wellness, Knowledge, Claude Portfolio |
| `/knowledge` | **Knowledge** · the built app from `jlasne/brain` (its `app/` folder), copied here. To update it: `npm run build` in brain, then copy `app/` (all but `README.md`) into `knowledge/`. Routes in `vercel.json`: `/knowledge` is `home.html`, `/knowledge/chat`, `/about`, `/doc` their `.html`, and the 2 MCP routes go to Convex |
| `/apps/lessons/<slug>` | **A lesson** · one issue of the newsletter as a page, listed on `/lessons`. The page: "← The lessons", the date and read time, the title with a marker stroke, the text, my name by hand. First issue: `3-things-around-every-app` (Nov 1, 2026), with a hand-drawn schema of the loop (blog, newsletter, app, users) on dotted paper; its arrows draw themselves the first time it comes on screen. Second: `every-influencer-every-channel` (Nov 3, 2026), with a hand-drawn schema of the outreach rhythm (one DM on Instagram and TikTok, email and WhatsApp on day 0, 3, 7 and 30). Each sketch is static SVG: the strokes were drawn with Rough.js (seeded) and pasted in, the words are plain `<text>` in Caveat, editable by hand. A new lesson: copy the folder, then add its row at the top of `.lessons` in `lessons/index.html` |
| `/wealth` | **Moved** to [claudeportfolio.com/wealth](https://www.claudeportfolio.com/wealth). `/wealth` and every path under it redirect there (308, `vercel.json`, before the filesystem). Numbers saved in the browser here cannot cross domains: the old page and its backup tool are gone, so they stay in that browser's storage for jeremylasne.com |
| `/wellness` | **Wellness** · the charts and as little text as possible: my sleep and my sport, logged every day since 1 October 2026 (Phase 0, normal, before any habit is tested; the Exp 0 nights of October count from day one). **Night by night**: last night's **night score** as one big number with the normal under it and a meter (0 to 100: the average of sleep score, HRV, RHR, readiness and time asleep, each set against the last 30 days, 100 being the best of the month), then the score of the last 30 nights as columns, the sport of the day before under each. **Sport by day**: the last session's load as one big number with the average under it, then the load of each day stacked by sport (each session's minutes times its effort; effort mixes the average and peak heart rate as a share of the heart rate reserve with the level felt, 1 to 5, weighted by the session's target: cardio 50/20/30, speed 20/50/30, strength 20/20/60). A line over each chart reads the column under the finger or the cursor. **What changes my nights**: the average night after a rest day, after a sport day, with my girlfriend, cold (window open all night) and dark (shutters closed), in five columns, a column needing 3 nights. Links to the details page; the footer links Exp 0. The **Log** button top left opens the log in a panel centred over the page, nearly full screen on a phone; one passphrase writes. Each night has three toggles in the log: with my girlfriend (`gf`), cold (`cold`) and dark (`dark`). A Gym session holds any exercises, each with a name, reps and weight. Once unlocked, the log exports every day as a CSV (one row per session, the night beside it). A day the server cannot take (offline) is kept on the device and sent up the next time it answers. Its look: the landing's shell (the 900px column with hairline sides, the same nav and one-line foot, Figtree and Geist Mono), the headline "Wellness. My sleep and my sport, logged every day since 1 October 2026.", the ocean behind, round buttons and chips, and rounded bars in the charts. Rules in `wellness/spec.js`, data and the scores in `wellness/data.js`, charts in `wellness/charts.js`, styles in `wellness/wellness.css`; days in the `days` table of wellness-api. Linked from /personal. A new field such as `dark` needs `cd wellness-api && npx convex deploy`; until then the page keeps those days on the device and sends them up once the server knows the field |
| `/wellness/details` | **Details** · the AI analysis as one table: factor, what it impacts, the change, and signal strength (strong or early, with the nights behind it; on a phone each row is a short card); each measure (night score, sleep score, HRV, RHR, readiness, time asleep, bedtime, wake-up): last night, the last 7 nights, normal, best and worst of 30 days. Then one measure at a time night by night, and the last 30 nights from bed to wake, each with its times, hours asleep and night score. Last, the full sport log: my max (the heaviest weight of each Gym exercise with its reps, and the fastest 1, 5 and 10 km from runs at least that long at their average pace, each with its day, found by themselves), a calendar of the days and every session with its measure, effort and form |
| `/wellness/exp0` | **Exp 0 · Learn and get better** · October 2026, 31 days: intake, sport, sleep and the watch logged daily, then two grids of what moved recovery, sleep, weight, HRV and resting HR. `/bio` redirects here. Not linked from the landing |
| `/games` | **Grid Tycoon** · a turn-based energy and compute business sim in pixel art: build plants, grid links and datacenters, sell to 5 client pools, and finish 40 rounds with the highest share price against 3 bots. The built game sits in `games/` (committed, no build step on the host); the source, spec and design are in `games/grid-tycoon/` (`npm run build` in `games/grid-tycoon/app` publishes to `games/`). Multiplayer code ships offline until a Supabase project is set (see `games/grid-tycoon/supabase/README.md`). `/games/grid-tycoon` redirects to `/games` |
| `/brandmatchapp` | **brandmatch** · a daily feed of Instagram creators ready for a brand deal, ranked by intent and match stars, live at [brandmatch.app](https://brandmatch.app). Apify crawls the profiles, OpenRouter reads them against the brief, and Convex holds a creator pool shared across every campaign. A second Vercel project builds this repo with `brandmatchapp` as its root directory, so the folder stays here even though nothing on the landing links to it. The source is Vite and React under `brandmatchapp/app`; `npm run build` there commits the built app to the folder that project serves. See [`brandmatchapp/README.md`](brandmatchapp/README.md) |

**Exp 0** keeps its numbers in the wellness-api Convex deployment behind a
passphrase; see [`wellness/exp0/README.md`](wellness/exp0/README.md).

## Sitemap and articles

`sitemap.xml` is built by `scripts/sitemap.mjs` on every deploy (run by `scripts/cloudflare.mjs`):
every `index.html` with a canonical and no `noindex` is in,
at its canonical URL. Articles take their date from their JSON-LD; other pages from git, or
from the committed sitemap on the host, whose clone is too shallow for dates. `robots.txt` points to it; submit
`https://www.jeremylasne.com/sitemap.xml` in Google Search Console once.

The same script checks the SEO of every article in `apps/lessons/` (title, description,
canonical, Open Graph, BlogPosting and BreadcrumbList JSON-LD, one h1, alt text) and prints
what to fix, without stopping the deploy. How to publish a newsletter issue as an article:
`CLAUDE.md`. Run `node scripts/sitemap.mjs` before a commit to see the result.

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
