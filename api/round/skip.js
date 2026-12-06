/* POST /api/round/skip  { roundId, n }
   Skips the current mission (the combo resets). */
import { skip, status } from "../../lib/engine.js";
import { handle } from "../../lib/http.js";
import { withRound } from "../../lib/rounds.js";

export const POST = handle(request => withRound(request, (s, now) => ({ ...skip(s, now), status: status(s, now) })));
