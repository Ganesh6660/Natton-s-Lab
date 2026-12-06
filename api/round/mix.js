/* POST /api/round/mix  { roundId, n, atoms: ["H", "H", "O"] }
   Checks the flask against the current molecule and works out the points on the server. */
import { mix, status } from "../../lib/engine.js";
import { handle } from "../../lib/http.js";
import { withRound } from "../../lib/rounds.js";

export const POST = handle(request => withRound(request, (s, now, body) => ({ ...mix(s, body.atoms, now), status: status(s, now) })));
