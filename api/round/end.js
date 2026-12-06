/* POST /api/round/end  { roundId, n }
   Time is up: closes the round and returns the results and where they would rank. */
import { end } from "../../lib/engine.js";
import { handle } from "../../lib/http.js";
import { withRound } from "../../lib/rounds.js";

export const POST = handle(request => withRound(request, (s, now) => end(s, now),
  async (res, s, store) => ({ ...res, champ: s.champ, rank: (await store.countAbove(s.mode, res.points)) + 1 })));
