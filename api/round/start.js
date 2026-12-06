/* POST /api/round/start  { mode: "junior" | "pro" }
   Starts a round on the server: deals the molecules, starts the clock, returns the first mission. */
import { randomUUID } from "node:crypto";
import { COUNTDOWN_MS, ROUND_MS, GameError, MODES, missionView, newRound, status } from "../../lib/engine.js";
import { handle, ipHash, json, readJson } from "../../lib/http.js";
import { getStore } from "../../lib/store.js";

const RATE = { rounds: 60, minutes: 10 };      // per network; a whole school on one Wi-Fi still fits

export const POST = handle(async request => {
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
  return json({
    roundId: id, mission: missionView(state), startsInMs: COUNTDOWN_MS, roundMs: ROUND_MS,
    champ: champ ? { name: champ.name, points: champ.points } : null, status: status(state, now),
  });
});
