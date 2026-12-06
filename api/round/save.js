/* POST /api/round/save  { roundId, name }
   Puts a finished round on the leaderboard, once. The points come from the server's own
   record of the round, never from the browser. */
import { GameError, results } from "../../lib/engine.js";
import { handle, isUuid, json, readJson } from "../../lib/http.js";
import { cleanName, nameKey } from "../../lib/names.js";
import { ConflictError, getStore } from "../../lib/store.js";

const SAVE_WITHIN_MIN = 15;

export const POST = handle(async request => {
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
});
