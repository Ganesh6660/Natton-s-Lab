/* POST /api/round/hint  { roundId, n }
   Robo's hint: opens the recipe. In Pro mode it halves this molecule's points. */
import { hint, status } from "../../lib/engine.js";
import { handle } from "../../lib/http.js";
import { withRound } from "../../lib/rounds.js";

export const POST = handle(request => withRound(request, (s, now) => ({ ...hint(s, now), status: status(s, now) })));
