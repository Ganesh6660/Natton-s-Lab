# Natton's Lab

A 60-second science game for kids: build molecules with **Robo**, your AI lab buddy.
Made by NATTON SkillX Junior. Played online on laptops and phones.

- **Play:** https://nattons-lab.vercel.app
- **Admin:** https://nattons-lab.vercel.app/admin (not linked from the game)

Built with plain HTML, CSS and JavaScript (no build step), Vercel serverless functions and
Supabase (Postgres).

## How to play

1. Tap or press any key on the start screen.
2. Pick **Junior** (Class 1–5) or **Pro** (Class 6–12).
   - Junior: Robo always shows the recipe. Molecules go up to level 3.
   - Pro: formulas only at the start. From level 3 you get just a clue ("Light up the cooking stove!").
     Asking Robo for a hint halves that molecule's points. Boss molecules (level 4) are worth 500.
3. Tap or drag atoms into the flask (it holds 8), then press **MIX!**
4. Score as many points as you can in 60 seconds, then put your name on the board.
5. After each molecule, Robo celebrates and shows a fun fact for 5 seconds (the clock stops). Tap to go on sooner.
6. **Home:** the house button at the top right (or Esc, or the logo) goes back to the start screen from any page.
   In a round it asks first; points from a round you leave aren't saved.
7. **Leaderboard:** the trophy button at the top right, or **See the leaderboard** on the Meet Robo screen, or L.
8. **On a phone:** hold it upright. Sideways, Robo asks you to turn it (the screen is too short to play).

### Points

- Level 1 / 2 / 3 / 4 molecules: 100 / 200 / 300 / 500.
- Speed bonus: build it fast for up to ×2.
- Combo: 3 in a row ×1.5, 5 in a row ×2, 8 in a row ×3. A wrong mix or a skip resets it.
- **TURBO TIME:** the last 15 seconds are worth ×2.
- 24 molecules, dealt like cards, so none repeats in a round. They get harder as the round goes on.
- The champ bar shows the score to beat. Junior and Pro have separate leaderboards.

### Keyboard

| Key | Action |
|---|---|
| 1 to 6 | Add H, O, C, N, Na, Cl |
| Space / Enter | MIX |
| Backspace | Take out the last atom |
| S | Skip mission |
| Esc | Home (start screen); in a round it asks first |
| L | Leaderboard (on the start and Meet Robo screens) |
| M | Sound on/off |
| F | Full screen |
| J / P | Junior / Pro (on the Meet Robo screen) |
| ← / → | Switch Junior / Pro leaderboard |

## Running the stall

### Exhibition-day checklist

1. **Internet:** the game needs it. Check the stall laptop's Wi-Fi (a phone hotspot works as backup).
2. **Open the game** in Chrome or Edge and press **F** for full screen. Turn the volume up:
   sound starts after the first tap.
3. **Fresh boards (optional):** on `/admin`, export each board as CSV if you want to keep it,
   then **Reset board** for Junior and Pro.
4. **Play one round** yourself to check the sound and the leaderboard.
5. During the day, idle screens go back to the start screen by themselves (the leaderboard after 30 s).
6. If someone saves a rude name the filter missed, **Block** it on `/admin`.

### Admin page

Sign in at **`/admin`** with `ADMIN_PASSWORD`. You stay signed in for 8 hours. After 10 wrong
passwords from one network, sign-in pauses for 15 minutes.

- **Stats:** games today, in the last 7 days and all time (Junior and Pro), average and best
  points, scores saved, and games per day for the last 14 days (India time).
- **Molecules:** for each molecule, how often it came up, how often kids built it, skipped it or
  ran out of time on it, the average build time, wrong mixes and hints. Hardest first.
- **Leaderboards:** Junior and Pro, top 100. Select scores and **Remove** them, **Block** a name
  (removes its scores; anyone who uses it again shows as "Scientist"), **Export CSV**, or
  **Reset board** (type RESET to confirm).
- **Blocked names:** add or unblock names. Look-alikes match too ("L.u c-ky" = "lucky").

Rude English words (the `obscenity` word list) and common Hindi slang are blocked automatically,
and real names that only look rude (Harshit, Shital, Anushka, Anal, Dickson …) are allowed. To
change either list, edit `SAFE_NAMES`, `EXTRA_ANYWHERE` or `EXTRA_WORDS` in [`lib/names.js`](lib/names.js).

### If something goes wrong

| What you see | What to do |
|---|---|
| Robo: "the lab Wi-Fi is wobbly… trying again" | The connection dropped for a moment. The game retries by itself. |
| Robo: "I lost the connection to the lab" (back on the Meet Robo screen) | The internet is down. Fix the Wi-Fi and press Junior or Pro again. That round is not saved. |
| Robo: "Lots of scientists are playing right now" | More than 60 rounds started from one network in 10 minutes. Wait a minute. |
| The game says nothing works at all | Open `/api/health`. If it doesn't say `"ok":true`, check the latest deployment on Vercel. |
| The admin page says "not set up" | Add `ADMIN_PASSWORD` and `SESSION_SECRET` in Vercel, then redeploy. |

## Christmas skin

From 1 December to 1 January the game switches to Christmas by itself (going by the device's date):
snow and twinkly lights, a snowy hill and a tree on the start screen, a Santa hat on Robo, red
Start and Play again buttons, Christmas confetti, festive Robo lines, sleigh bells and a jollier tune.
Snow stays off the play screen so nothing covers the atoms.

- **Try it on any day:** open the game with `?season=christmas` (or `?season=none` to switch it off).
  This is remembered until the tab is closed.
- **Force it for everyone:** set `FORCE` at the top of [`public/js/season.js`](public/js/season.js).
- **Change it:** decorations and lines in `public/js/festive.js`, colours in `public/css/season.css`,
  the hat in `public/js/art.js`, bells and tune in `public/js/sound.js`.

## How the server keeps it fair

The server runs every round ([`lib/engine.js`](lib/engine.js)):

- It deals the molecules and keeps the 60-second clock. The clock stops during each celebration.
- MIX sends the atoms; the server checks them and works out the points (level, speed, combo,
  TURBO, Pro hint ×½). The browser only shows what the server says.
- The answers stay on the server ([`lib/molecules.js`](lib/molecules.js)). In Pro clue mode the
  browser gets only the clue, until Robo gives a hint (which halves the points) or the molecule is built.
- The leaderboard only takes a finished round the server ran, once, within 15 minutes.
- Refused: robot-fast mixes (under 0.3 s + 0.15 s per atom), mixes after time is up, replayed or
  out-of-order actions, calls from other websites, and more than 60 new rounds per network in
  10 minutes.
- What it can't stop: a determined person writing a bot that plays at human speed. Its best score
  is still limited by the game's own rules (time, speed bonus ×2, combo ×3, TURBO ×2).

The database (Supabase) has row level security on and no public access: only the game's server,
with the secret service_role key, can read or write it. Player IPs are never stored, only a
one-way hash used for rate limits.

## Set it up

### 1. Database (Supabase)

1. Create a Supabase project (region: Mumbai, close to the Vercel server).
2. Open **SQL Editor**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click
   **Run**. It's safe to run again after an update: it only adds what is missing.
3. In **Project Settings → API**, copy the **Project URL** and the **service_role** secret key.
   The secret key is used only on the server. Never put it in the front end or share it.

### 2. Hosting (Vercel)

1. Push this repo to GitHub.
2. On Vercel choose **Add New → Project** and import the repo. Keep the default settings:
   `vercel.json` already sets the output folder (`public/`) and the Mumbai region (`bom1`).
3. Under **Settings → Environment Variables**, add these (check the spelling carefully):

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | the Project URL from Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | the service_role key from Supabase (secret) |
   | `ADMIN_PASSWORD` | a long password (12+ characters), for the admin page |
   | `SESSION_SECRET` | 32+ random characters (`openssl rand -hex 32`) |

4. Deploy. Every push to `main` redeploys automatically. After changing a variable, redeploy.
5. Check `/api/health`.

On Vercel production the game refuses to run without Supabase, so scores are never silently lost.

### 3. On your computer

You need Node.js 22 or newer.

```bash
npm install
npm run dev     # then open http://localhost:3000
npm test        # game rules, API, cheat guards, admin sign-in, name filter, molecule data
```

The dev server serves `public/` and runs the `api/` functions the same way Vercel does, with the
same security headers from `vercel.json`. Without Supabase keys it keeps rounds and scores in
memory (they reset when it stops). To use the real database locally, copy `.env.example` to
`.env.local` and fill it in. `.env.local` is never committed.

## Change the game

- **Add a molecule:** copy an entry in [`lib/molecules.js`](lib/molecules.js) (server only) and
  change it. `atoms` and `bonds` draw the picture; `level` (1–4) sets when it appears and what it
  scores. `npm test` checks that the recipe matches the drawing.
- **Change what Robo says:** `public/js/data/robo-lines.js`.
- **Round length, points, TURBO, cheat limits:** top of `lib/engine.js` (the server decides).
  Hint timing: top of `public/js/game.js`. Level points: `lib/molecules.js` (and the copy shown
  on screen in `public/js/data/molecules.js`).

## Files

```
public/               the game and the admin page (served as is, no build step)
  index.html          all game screens
  admin.html          the admin page (css/admin.css, js/admin.js)
  css/                game styles: base, game, screens
  js/art.js           Robo, flask, molecules, icons (inline SVG)
  js/data/            atoms on the tray, points, Robo's lines
  js/game.js          the round on screen: atoms, MIX, hints, celebration, timer
  js/api.js           talking to the server, with retries
  js/screens.js       drawing the screens
  js/atoms.js         tap and drag (mouse + touch)
  js/reveal.js        the success celebration
  js/sound.js         sounds made in code (no audio files)
  js/board.js         leaderboard (from the server)
  js/main.js          wiring, keyboard, idle timers
  js/season.js        is it Christmas? (runs first)
  js/festive.js       Christmas decorations and Robo's festive lines
  assets/             logos and fonts
api/                  Vercel serverless functions
  round/[action].js   start, mix, next, skip, hint, end, save
  admin/[action].js   sign in, stats, molecules, boards, blocked names, CSV
  leaderboard.js      the top 10
  health.js           is the server up?
lib/                  server code
  engine.js           the round rules (clock, points, guards)
  molecules.js        the 24 molecules and their answers
  rounds.js           applies one action to a stored round, safely
  store.js            Supabase (and an in-memory store for local dev)
  names.js            the name filter
  admin-auth.js       admin sign-in
  http.js             shared helpers
supabase/schema.sql   database tables and functions, paste into Supabase
scripts/dev.mjs       local dev server
tests/                Node tests (npm test)
design/               blueprint and design mockups (not deployed)
vercel.json           output folder, region, security and cache headers
```
