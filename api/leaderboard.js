/* GET /api/leaderboard?mode=junior|pro  →  the top 10 */
import { GameError, MODES } from "../lib/engine.js";
import { handle, json } from "../lib/http.js";
import { getStore } from "../lib/store.js";

export const GET = handle(async request => {
  const mode = new URL(request.url).searchParams.get("mode");
  if (!MODES.includes(mode)) throw new GameError("bad_mode", 400);
  return json({ mode, top: await getStore().topScores(mode, 10) });
});
