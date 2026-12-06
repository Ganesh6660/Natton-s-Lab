/* Natton's Lab: loads a round, applies one player action with the engine, saves it.
   - Each action carries a number `n` that goes up by one. If the same action arrives twice
     (the browser retried after a network blip), the saved answer is sent again instead of
     applying it twice.
   - Two writes to the same round can't overwrite each other: the update only succeeds if the
     round's `seq` is unchanged since it was read; otherwise it is read again and retried. */
import { GameError } from "./engine.js";
import { isUuid, json, readJson } from "./http.js";
import { getStore } from "./store.js";

/* decorate(res, state, store): optional async step to add to the answer (e.g. the leaderboard rank) */
export async function withRound(request, apply, decorate) {
  const body = await readJson(request);
  if (!isUuid(body.roundId)) throw new GameError("bad_round", 400);
  const n = Number(body.n);
  if (!Number.isInteger(n) || n < 1 || n > 100_000) throw new GameError("bad_action", 400);
  const store = getStore();

  for (let attempt = 0; attempt < 4; attempt++) {
    const row = await store.getRound(body.roundId);
    if (!row) throw new GameError("no_round", 404);
    const s = row.state;
    const last = s.lastAct || { n: 0 };
    if (n === last.n) return json(last.res);                       // a retry of the last action
    if (n < last.n) throw new GameError("stale_action", 409);

    const now = Date.now();
    let res = apply(s, now, body);                                  // may throw GameError (nothing is saved)
    if (decorate) res = await decorate(res, s, store);
    s.lastAct = { n, res };
    const patch = { state: s, points: s.points, molecules: s.built.length };
    if (s.phase === "over" && row.status !== "over") Object.assign(patch, { status: "over", ended_at: new Date(s.endedAt).toISOString() });
    if (await store.updateRound(row.id, row.seq, patch)) return json(res);
  }
  throw new GameError("busy", 503);
}
