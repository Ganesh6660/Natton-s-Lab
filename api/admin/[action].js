/* /api/admin/<action>: the admin page's server side. Everything except login needs the
   signed admin cookie (lib/admin-auth.js).

   POST login   { password }          signs in (10 wrong tries per 15 min per network, then wait)
   POST logout
   GET  me                            am I signed in?
   GET  stats                         games today / week / all time, points, games per day
   GET  molecules                     per molecule: shown, built, skipped, time, wrong mixes, hints
   GET  scores?mode=junior|pro        the top 100 of a board
   GET  export?mode=junior|pro        the whole board as a CSV file
   POST delete  { ids: [..] }         removes scores
   POST reset   { mode, confirm: "RESET" }   empties a board
   POST block   { name } | { scoreId }       blocks a name (and removes its scores)
   POST unblock { key }
   GET  blocked                       the blocked names */
import { GameError, MODES } from "../../lib/engine.js";
import { adminConfigured, clearCookie, isAdmin, passwordMatches, sessionCookie } from "../../lib/admin-auth.js";
import { handle, ipHash, json, readJson } from "../../lib/http.js";
import { byId } from "../../lib/molecules.js";
import { nameKey, tidy } from "../../lib/names.js";
import { getStore } from "../../lib/store.js";

const LOGIN_LIMIT = { tries: 10, minutes: 15 };
const withCookie = (data, cookie) => Response.json(data, { headers: { "cache-control": "no-store", "set-cookie": cookie } });
const modeOf = request => {
  const mode = new URL(request.url).searchParams.get("mode");
  if (!MODES.includes(mode)) throw new GameError("bad_mode", 400);
  return mode;
};

async function login(request) {
  if (!adminConfigured()) throw new GameError("admin_not_set_up", 503);
  const { password } = await readJson(request);
  const store = getStore(), ip = ipHash(request);
  const since = new Date(Date.now() - LOGIN_LIMIT.minutes * 60_000).toISOString();
  if ((await store.failedLogins(ip, since)) >= LOGIN_LIMIT.tries) throw new GameError("too_many_tries", 429);
  const ok = passwordMatches(password);
  await store.recordLogin(ip, ok);
  if (!ok) {
    await new Promise(r => setTimeout(r, 800));                 // slow down guessing
    throw new GameError("wrong_password", 401);
  }
  return withCookie({ ok: true }, sessionCookie());
}

/* CSV with each cell quoted; a leading = + - @ is defused so spreadsheets don't run it as a formula */
function csv(rows) {
  const cell = v => {
    let t = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return '"' + t.replace(/"/g, '""') + '"';
  };
  return rows.map(r => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
const istDate = iso => new Date(Date.parse(iso) + 5.5 * 3600_000).toISOString().slice(0, 16).replace("T", " ");

const READS = {
  me: async () => json({ ok: true }),
  stats: async () => json(await getStore().adminStats()),
  molecules: async () => {
    const rows = await getStore().moleculeStats();
    return json(rows.map(r => {
      const m = byId(r.id) || { name: r.id, formula: "", level: 0 };
      return { ...r, shown: +r.shown, built: +r.built, skipped: +r.skipped, unfinished: +r.unfinished, wrong: +r.wrong, hinted: +r.hinted,
        name: m.name, formula: m.formula, level: m.level };
    }));
  },
  scores: async request => json(await getStore().listScores(modeOf(request), 100)),
  blocked: async () => json(await getStore().blockedNames()),
  export: async request => {
    const mode = modeOf(request);
    const list = await getStore().listScores(mode, 10_000);
    const body = csv([["Rank", "Name", "Points", "Molecules", "Best combo", "Wrong mixes", "Hints", "Saved (India time)"],
      ...list.map((s, i) => [i + 1, s.name, s.points, s.molecules, s.best_streak, s.misses, s.hints, istDate(s.created_at)])]);
    const day = new Date().toISOString().slice(0, 10);
    return new Response(body, { headers: { "content-type": "text/csv; charset=utf-8", "cache-control": "no-store",
      "content-disposition": `attachment; filename="nattons-lab-${mode}-${day}.csv"` } });
  },
};

const WRITES = {
  logout: async () => withCookie({ ok: true }, clearCookie()),
  delete: async request => {
    const { ids } = await readJson(request);
    if (!Array.isArray(ids) || !ids.length || ids.length > 500 || !ids.every(Number.isInteger)) throw new GameError("bad_ids", 400);
    return json({ removed: await getStore().deleteScores(ids) });
  },
  reset: async request => {
    const { mode, confirm } = await readJson(request);
    if (!MODES.includes(mode)) throw new GameError("bad_mode", 400);
    if (confirm !== "RESET") throw new GameError("confirm_reset", 400);
    return json({ removed: await getStore().resetScores(mode) });
  },
  block: async request => {
    const body = await readJson(request), store = getStore();
    let name = tidy(body.name);
    if (body.scoreId !== undefined) {
      const s = await store.getScore(body.scoreId);
      if (!s) throw new GameError("no_score", 404);
      name = s.name;
    }
    if (!name) throw new GameError("bad_name", 400);
    const key = nameKey(name);
    await store.blockName(key, name);
    return json({ blocked: { name_key: key, name }, removed: await store.deleteScoresByNameKey(key) });
  },
  unblock: async request => {
    const { key } = await readJson(request);
    if (typeof key !== "string" || !key || key.length > 40) throw new GameError("bad_key", 400);
    await getStore().unblockName(key);
    return json({ ok: true });
  },
};

const route = method => handle(request => {
  const action = new URL(request.url).pathname.split("/").filter(Boolean).pop();
  if (method === "POST" && action === "login") return login(request);
  const table = method === "GET" ? READS : WRITES;
  if (!Object.hasOwn(table, action)) throw new GameError("not_found", 404);
  if (!isAdmin(request)) throw new GameError("not_signed_in", 401);
  return table[action](request);
});

export const GET = route("GET");
export const POST = route("POST");
