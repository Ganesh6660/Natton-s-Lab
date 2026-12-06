/* POST /api/round/next  { roundId, n }
   After the celebration: deals the next mission. */
import { next, status } from "../../lib/engine.js";
import { handle } from "../../lib/http.js";
import { withRound } from "../../lib/rounds.js";

export const POST = handle(request => withRound(request, (s, now) => ({ ...next(s, now), status: status(s, now) })));
