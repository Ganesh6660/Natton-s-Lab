/* POST /api/round/<action>: every round action in one function, so one warm server
   answers a whole round quickly (no cold start between MIX and the next mission).

   start  { mode }                 deals the molecules, starts the clock, returns the first mission
   mix    { roundId, n, atoms }    checks the flask; the server works out the points
   next   { roundId, n }           after the celebration: the next mission
   skip   { roundId, n }           skips the mission (the combo resets)
   hint   { roundId, n }           opens the recipe; in Pro it halves this molecule's points
   end    { roundId, n }           time is up: results and where they would rank
   save   { roundId, name }        puts a finished round on the leaderboard, once */
import { randomUUID } from "node:crypto";
import { COUNTDOWN_MS, ROUND_MS, GameError, MODES, end, hint, missionView, mix, newRound, next, results, skip, status } from "../../lib/engine.js";
import { handle, ipHash, isUuid, json, readJson } from "../../lib/http.js";
import { cleanName, nameKey } from "../../lib/names.js";
import { withRound } from "../../lib/rounds.js";
import { ConflictError, getStore } from "../../lib/store.js";

const RATE = { rounds: 60, minutes: 10 };      // per network; a whole school on one Wi-Fi still fits
const SAVE_WITHIN_MIN = 15;

async function start(request) {
  const { mode } = await readJson(request);
  if (!MODES.includes(mode)) throw new GameError("bad_mode", 400);
  const store = getStore();
  const ip = ipHash(request);
  const since = new Date(Date.now() - RATE.minutes * 60_000).toISOString();
  if ((await store.countRecentRounds(ip, since)) >= RATE.rounds) throw new GameError("slow_down", 429);

  const [champ] = await store.topScores(mode, 1);
  const now = Date.now();
  const state = newRound(mode, now, champ);
  const id = randomUUID();
  await store.createRound({ id, mode, ip_hash: ip, state, points: 0, molecules: 0 });
  /* now and then, tidy up rounds that were never finished (not waited for; a failure here doesn't matter) */
  if (Math.random() < 0.02) store.pruneAbandoned(new Date(now - 86_400_000).toISOString()).catch(e => console.warn("prune:", e.message));
  return json({
    roundId: id, mission: missionView(state), startsInMs: COUNTDOWN_MS, roundMs: ROUND_MS,
    champ: champ ? { name: champ.name, points: champ.points } : null, status: status(state, now),
  });
}

/* the points come from the server's own record of the round, never from the browser */
async function save(request) {
  const body = await readJson(request);
  if (!isUuid(body.roundId)) throw new GameError("bad_round", 400);
  const store = getStore();
  const row = await store.getRound(body.roundId);
  if (!row) throw new GameError("no_round", 404);
  if (row.status !== "over") throw new GameError("not_over", 409);
  if (Date.now() - Date.parse(row.ended_at) > SAVE_WITHIN_MIN * 60_000) throw new GameError("too_late", 409);
  const r = results(row.state);
  if (r.points <= 0) throw new GameError("no_points", 409);

  const name = await cleanName(body.name, k => store.isBlocked(k));
  let entry;
  try {
    entry = await store.insertScore({ round_id: row.id, mode: r.mode, name, name_key: nameKey(name), points: r.points,
      molecules: r.molecules, best_streak: r.bestStreak, misses: r.misses, hints: r.hints });
  } catch (e) {
    if (e instanceof ConflictError) throw new GameError("already_saved", 409);
    throw e;
  }
  const rank = (await store.countAbove(r.mode, r.points)) + 1;
  return json({ entry: { ...entry, mode: r.mode }, rank });
}

const ACTIONS = {
  start,
  save,
  mix: request => withRound(request, (s, now, body) => ({ ...mix(s, body.atoms, now), status: status(s, now) })),
  next: request => withRound(request, (s, now) => ({ ...next(s, now), status: status(s, now) })),
  skip: request => withRound(request, (s, now) => ({ ...skip(s, now), status: status(s, now) })),
  hint: request => withRound(request, (s, now) => ({ ...hint(s, now), status: status(s, now) })),
  end: request => withRound(request, (s, now) => end(s, now),
    async (res, s, store) => ({ ...res, champ: s.champ, rank: (await store.countAbove(s.mode, res.points)) + 1 })),
};

export const POST = handle(request => {
  const action = new URL(request.url).pathname.split("/").filter(Boolean).pop();
  const run = Object.hasOwn(ACTIONS, action) ? ACTIONS[action] : null;
  if (!run) throw new GameError("not_found", 404);
  return run(request);
});
