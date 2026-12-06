# Natton's Lab

A 90-second science game for kids: build molecules with **Robo**, your AI lab buddy.
Made for the NATTON SkillX Junior exhibition stall.

## Run it on your computer

You need Node.js 22 or newer.

```bash
npm install
npm run dev     # then open http://localhost:3000
npm test        # game rules, cheat guards and molecule data
```

The dev server serves `public/` and runs the `api/` functions the same way Vercel does,
with the same security headers from `vercel.json`.

Without Supabase keys, the dev server keeps rounds and scores in memory (they reset when it
stops). That is fine for trying things out. To use the real database locally, copy
`.env.example` to `.env.local` and fill it in. `.env.local` is never committed.

## Set up the database (Supabase)

1. Create a Supabase project (region: Mumbai, close to the Vercel server).
2. Open **SQL Editor**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   It is safe to run again after an update: it only adds what is missing.
3. In **Project Settings → API** copy the **Project URL** and the **service_role** secret key.
   The secret key is used only on the server. Never put it in the front end or share it.

## Deploy (Vercel)

1. Push this repo to GitHub.
2. On Vercel choose **Add New → Project** and import the repo. Keep the default settings:
   `vercel.json` already sets the output folder (`public/`) and the Mumbai region (`bom1`).
3. Under **Settings → Environment Variables** add:

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | from Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | from Supabase (secret) |
   | `ADMIN_PASSWORD` | a long password (12+ characters), for the admin page |
   | `SESSION_SECRET` | 32+ random characters (`openssl rand -hex 32`) |

4. Deploy. Every push to `main` redeploys automatically.
5. Check the server side at `/api/health`.

On Vercel production the game refuses to run without Supabase, so scores are never silently lost.

## How the server keeps it fair

The server runs every round (`lib/engine.js`):
- It deals the molecules and keeps the 90-second clock. The clock stops during each celebration.
- MIX sends the atoms; the server checks them and works out the points (level, speed, combo,
  TURBO, Pro hint ×½). The browser only shows what the server says.
- The answers stay on the server (`lib/molecules.js`). In Pro clue mode the browser gets only the
  clue, until Robo gives a hint (which halves the points) or the molecule is built.
- The leaderboard only takes a finished round the server ran, once, within 15 minutes.
- Robot-fast mixes, mixes after time is up, replayed actions, other websites and too many
  rounds from one network are refused.

Tip for the stall laptop: press **F** for full screen.

## How to play

1. Tap or press any key on the start screen.
2. Pick **Junior** (Class 1–5) or **Pro** (Class 6–12).
   - Junior: Robo always shows the recipe. Molecules go up to level 3.
   - Pro: formulas only at the start. From level 3 you get just a clue ("Light up the cooking stove!").
     Asking Robo for a hint halves the points. Boss molecules (level 4) are worth 500.
3. Tap or drag atoms into the flask (it holds 8), then press **MIX!**
4. Score as many points as you can in 90 seconds, then put your name on the board.

## Points

- Level 1 / 2 / 3 / 4 molecules: 100 / 200 / 300 / 500.
- Speed bonus: build it fast for up to ×2.
- Combo: 3 in a row ×1.5, 5 in a row ×2, 8 in a row ×3. A wrong mix or a skip resets it.
- **TURBO TIME:** the last 15 seconds are worth ×2.
- 24 molecules, dealt like cards, so none repeats in a round. They get harder as the round goes on.
- The champ bar shows the score to beat. Junior and Pro have separate leaderboards.

## Keyboard

| Key | Action |
|---|---|
| 1 to 6 | Add H, O, C, N, Na, Cl |
| Space / Enter | MIX |
| Backspace | Take out the last atom |
| S | Skip mission |
| M | Sound on/off |
| F | Full screen |
| J / P | Junior / Pro (on the Meet Robo screen) |
| ← / → | Switch Junior / Pro leaderboard |

## For grown-ups running the stall

- One shared leaderboard (Junior and Pro) on every device, managed from the admin page.

## Admin page

Go to **`/admin`** (it isn't linked anywhere) and sign in with `ADMIN_PASSWORD`. You stay signed
in for 8 hours. After 10 wrong passwords from one network, sign-in pauses for 15 minutes.

- **Stats:** games today, in the last 7 days and all time (Junior and Pro), average and best
  points, scores saved, and games per day for the last 14 days (India time).
- **Molecules:** for each molecule, how often it came up, how often kids built it, skipped it or
  ran out of time, the average build time, wrong mixes and hints. Hardest first.
- **Leaderboards:** Junior and Pro, top 100. Select scores and **Remove** them, **Block** a name
  (removes its scores; anyone who uses it again shows as "Scientist"), **Export CSV**, or
  **Reset board** (type RESET to confirm), e.g. at the start of each exhibition day.
- **Blocked names:** add or unblock names. Rude English words and common Hindi slang are blocked
  automatically; add more in `EXTRA_ANYWHERE` / `EXTRA_WORDS` in [`lib/names.js`](lib/names.js).
- Idle screens return to the start screen by themselves (leaderboard after 30 s).
- Sound starts after the first tap or key press (browsers require this).

## Change the game

- **Add a molecule:** copy an entry in `lib/molecules.js` (server only) and change it. `atoms` and `bonds`
  draw the picture. `level` (1–4) sets when it appears and what it scores.
- **Change what Robo says:** `public/js/data/robo-lines.js`.
- **Round length, points, turbo, cheat limits:** top of `lib/engine.js` (the server decides).
  Hint timing: top of `public/js/game.js`. Level points: `lib/molecules.js` (and the copy shown on
  screen in `public/js/data/molecules.js`).

## Files

```
public/               the game (served as is, no build step)
  index.html          all screens
  css/                base, game and screen styles
  js/art.js           Robo, flask, molecules, icons (inline SVG)
  js/data/            molecules and Robo's lines
  js/game.js          timer, missions, mixing, hints, points
  js/screens.js       drawing the screens
  js/atoms.js         tap and drag (mouse + touch)
  js/reveal.js        the success celebration
  js/sound.js         sounds made in code (no audio files)
  js/board.js         leaderboard (from the server)
  js/api.js           talking to the server, with retries
  js/main.js          wiring, keyboard, idle timers
  assets/             logos and fonts
api/                  Vercel serverless functions: round/[action].js (start, mix, next, skip, hint, end, save),
                      admin/[action].js (sign in, stats, boards), leaderboard
public/admin.html     the admin page (with css/admin.css, js/admin.js)
lib/                  server code: engine.js (the rules), molecules.js (answers), store.js (Supabase),
                      names.js (name filter), admin-auth.js (admin sign-in)
supabase/schema.sql   database tables, paste into Supabase
scripts/dev.mjs       local dev server
tests/                Node tests (npm test)
design/               blueprint and Phase 3 mockups (not deployed)
vercel.json           output folder, region, security and cache headers
```
