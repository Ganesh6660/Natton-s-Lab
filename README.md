# Natton's Lab

A 90-second science game for kids: build molecules with **Robo**, your AI lab buddy.
Made for the NATTON SkillX Junior exhibition stall.

## Run it on your computer

You need Node.js 22 or newer.

```bash
npm run dev     # then open http://localhost:3000
npm test        # checks the molecule data
```

The dev server serves `public/` and runs the `api/` functions the same way Vercel does,
with the same security headers from `vercel.json`.

## Deploy (Vercel)

1. Push this repo to GitHub.
2. On Vercel choose **Add New → Project** and import the repo. Keep the default settings:
   `vercel.json` already sets the output folder (`public/`) and the Mumbai region (`bom1`).
3. Deploy. Every push to `main` redeploys automatically.
4. Check the server side at `/api/health`.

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

- **Clear the leaderboard** (e.g. each morning): hold the SkillX logo for 3 seconds on the start
  screen or the leaderboard, then confirm.
- The leaderboard is still saved in this browser only. Phase 2 moves it online (Supabase) so every device shares one board.
- Idle screens return to the start screen by themselves (leaderboard after 30 s).
- Sound starts after the first tap or key press (browsers require this).

## Change the game

- **Add a molecule:** copy an entry in `public/js/data/molecules.js` and change it. `atoms` and `bonds`
  draw the picture. `level` (1–4) sets when it appears and what it scores.
- **Change what Robo says:** `public/js/data/robo-lines.js`.
- **Round length, hint timing, points, turbo:** top of `public/js/game.js`. Level points: `NL.LEVEL_POINTS` in `public/js/data/molecules.js`.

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
  js/board.js         leaderboard
  js/main.js          wiring, keyboard, idle timers
  assets/             logos and fonts
api/                  Vercel serverless functions
scripts/dev.mjs       local dev server
tests/                Node tests (npm test)
design/               blueprint and Phase 3 mockups (not deployed)
vercel.json           output folder, region, security and cache headers
```
