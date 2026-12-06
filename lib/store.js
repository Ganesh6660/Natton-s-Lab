/* Natton's Lab: where rounds and scores are kept.
   Production: Supabase (Postgres), called through its REST API with the service key, on the server only.
   Local dev without Supabase: an in-memory store that resets when the server restarts.
   On Vercel production the game refuses to run without Supabase, so scores are never silently lost. */

const URL_ = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export class ConflictError extends Error {}
const SCORE_COLS = "id,mode,name,name_key,points,molecules,best_streak,misses,hints,created_at";

/* ---------- Supabase ---------- */
async function rest(path, { method = "GET", body, prefer, range } = {}) {
  const headers = { apikey: KEY, "content-type": "application/json" };
  if (!KEY.startsWith("sb_")) headers.authorization = `Bearer ${KEY}`;      // legacy JWT keys; new sb_secret keys go in apikey only
  if (prefer) headers.prefer = prefer;
  if (range) Object.assign(headers, { "range-unit": "items", range });
  const res = await fetch(`${URL_}/rest/v1/${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  if (res.status === 409) throw new ConflictError(await res.text());
  if (!res.ok) throw new Error(`Database error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res;
}
const rows = async res => (res.status === 204 ? [] : res.json());
function countOf(res) {
  const m = /\/(\d+)$/.exec(res.headers.get("content-range") || "");
  return m ? Number(m[1]) : 0;
}
const enc = encodeURIComponent;

const supabaseStore = {
  kind: "supabase",
  async createRound(r) {
    await rest("rounds", { method: "POST", body: r, prefer: "return=minimal" });
  },
  async getRound(id) {
    const [r] = await rows(await rest(`rounds?id=eq.${enc(id)}&select=id,mode,status,seq,state,ended_at`));
    return r || null;
  },
  /* only writes if nobody else changed the round since it was read (seq) */
  async updateRound(id, seq, patch) {
    const res = await rest(`rounds?id=eq.${enc(id)}&seq=eq.${seq}`, { method: "PATCH", body: { ...patch, seq: seq + 1 }, prefer: "return=representation" });
    return (await rows(res)).length === 1;
  },
  /* rounds nobody finished (closed tab, walked away) can never be saved; drop them after a day */
  async pruneAbandoned(beforeIso) {
    await rest(`rounds?status=eq.playing&created_at=lt.${enc(beforeIso)}`, { method: "DELETE", prefer: "return=minimal" });
  },
  async countRecentRounds(ipHash, sinceIso) {
    return countOf(await rest(`rounds?select=id&ip_hash=eq.${enc(ipHash)}&created_at=gte.${enc(sinceIso)}`, { method: "HEAD", prefer: "count=exact" }));
  },
  async topScores(mode, limit) {
    return rows(await rest(`scores?mode=eq.${enc(mode)}&select=id,name,points,molecules,misses,created_at&order=points.desc,molecules.desc,misses.asc,created_at.asc&limit=${limit}`));
  },
  async countAbove(mode, points) {
    return countOf(await rest(`scores?select=id&mode=eq.${enc(mode)}&points=gt.${Number(points)}`, { method: "HEAD", prefer: "count=exact" }));
  },
  async insertScore(row) {
    const [r] = await rows(await rest("scores?select=id,name,points,molecules,misses,created_at", { method: "POST", body: row, prefer: "return=representation" }));
    return r;
  },
  async isBlocked(nameKey) {
    return (await rows(await rest(`blocked_names?name_key=eq.${enc(nameKey)}&select=name_key`))).length > 0;
  },

  /* ---------- admin ---------- */
  async adminStats() { return (await rest("rpc/admin_stats", { method: "POST", body: {} })).json(); },
  async moleculeStats() { return (await rest("rpc/molecule_stats", { method: "POST", body: {} })).json(); },
  async listScores(mode, limit) {
    return rows(await rest(`scores?mode=eq.${enc(mode)}&select=${SCORE_COLS}&order=points.desc,molecules.desc,misses.asc,created_at.asc&limit=${limit}`));
  },
  async deleteScores(ids) {
    if (!ids.length) return 0;
    return (await rows(await rest(`scores?id=in.(${ids.map(Number).join(",")})&select=id`, { method: "DELETE", prefer: "return=representation" }))).length;
  },
  async resetScores(mode) {
    return (await rows(await rest(`scores?mode=eq.${enc(mode)}&select=id`, { method: "DELETE", prefer: "return=representation" }))).length;
  },
  async getScore(id) {
    const [r] = await rows(await rest(`scores?id=eq.${Number(id)}&select=${SCORE_COLS}`));
    return r || null;
  },
  async deleteScoresByNameKey(nameKey) {
    return (await rows(await rest(`scores?name_key=eq.${enc(nameKey)}&select=id`, { method: "DELETE", prefer: "return=representation" }))).length;
  },
  async blockName(nameKey, name) {
    await rest("blocked_names?on_conflict=name_key", { method: "POST", body: { name_key: nameKey, name }, prefer: "resolution=ignore-duplicates,return=minimal" });
  },
  async unblockName(nameKey) { await rest(`blocked_names?name_key=eq.${enc(nameKey)}`, { method: "DELETE" }); },
  async blockedNames() { return rows(await rest("blocked_names?select=name_key,name,created_at&order=created_at.desc")); },
  async recordLogin(ipHash, ok) { await rest("admin_logins", { method: "POST", body: { ip_hash: ipHash, ok }, prefer: "return=minimal" }); },
  async failedLogins(ipHash, sinceIso) {
    return countOf(await rest(`admin_logins?select=id&ip_hash=eq.${enc(ipHash)}&ok=is.false&created_at=gte.${enc(sinceIso)}`, { method: "HEAD", prefer: "count=exact" }));
  },
};

/* ---------- memory (local dev only) ---------- */
const mem = globalThis.__nattonsLabMem || (globalThis.__nattonsLabMem = { rounds: new Map(), scores: [], blocked: new Map(), logins: [], nextId: 1 });
const istDay = iso => new Date(Date.parse(iso) + 5.5 * 3600_000).toISOString().slice(0, 10);
const order = (a, b) => b.points - a.points || b.molecules - a.molecules || a.misses - b.misses || a.created_at.localeCompare(b.created_at);
const pick = s => ({ id: s.id, name: s.name, points: s.points, molecules: s.molecules, misses: s.misses, created_at: s.created_at });
const full = s => ({ ...pick(s), mode: s.mode, name_key: s.name_key, best_streak: s.best_streak, hints: s.hints });

const memoryStore = {
  kind: "memory",
  async createRound(r) { mem.rounds.set(r.id, { ...structuredClone(r), status: "playing", seq: 0, created_at: new Date().toISOString(), ended_at: null }); },
  async getRound(id) { const r = mem.rounds.get(id); return r ? structuredClone(r) : null; },
  async updateRound(id, seq, patch) {
    const r = mem.rounds.get(id);
    if (!r || r.seq !== seq) return false;
    Object.assign(r, structuredClone(patch), { seq: seq + 1 });
    return true;
  },
  async pruneAbandoned(beforeIso) { for (const [id, r] of mem.rounds) if (r.status === "playing" && r.created_at < beforeIso) mem.rounds.delete(id); },
  async countRecentRounds(ipHash, sinceIso) { return [...mem.rounds.values()].filter(r => r.ip_hash === ipHash && r.created_at >= sinceIso).length; },
  async topScores(mode, limit) { return mem.scores.filter(s => s.mode === mode).sort(order).slice(0, limit).map(pick); },
  async countAbove(mode, points) { return mem.scores.filter(s => s.mode === mode && s.points > points).length; },
  async insertScore(row) {
    if (mem.scores.some(s => s.round_id === row.round_id)) throw new ConflictError("duplicate round_id");
    const s = { ...row, id: mem.nextId++, created_at: new Date().toISOString() };
    mem.scores.push(s);
    return pick(s);
  },
  async isBlocked(nameKey) { return mem.blocked.has(nameKey); },

  async adminStats() {
    const over = [...mem.rounds.values()].filter(r => r.status === "over").map(r => ({ ...r, day: istDay(r.created_at) }));
    const today = istDay(new Date().toISOString());
    const days = Array.from({ length: 14 }, (_, k) => istDay(new Date(Date.now() - (13 - k) * 86_400_000).toISOString()));
    const max = mode => Math.max(0, ...over.filter(r => r.mode === mode).map(r => r.points));
    return {
      gamesToday: over.filter(r => r.day === today).length, gamesWeek: over.filter(r => r.day > days[6]).length, gamesAll: over.length,
      junior: over.filter(r => r.mode === "junior").length, pro: over.filter(r => r.mode === "pro").length,
      avgPoints: over.length ? Math.round(over.reduce((a, r) => a + r.points, 0) / over.length) : 0,
      bestJunior: max("junior"), bestPro: max("pro"), saved: mem.scores.length,
      perDay: days.map(day => ({ day, games: over.filter(r => r.day === day).length })),
    };
  },
  async moleculeStats() {
    const out = new Map();
    for (const r of mem.rounds.values()) {
      if (r.status !== "over") continue;
      for (const e of r.state.log) {
        const k = r.mode + ":" + e.id;
        const o = out.get(k) || { mode: r.mode, id: e.id, shown: 0, built: 0, skipped: 0, unfinished: 0, ms: 0, wrong: 0, hinted: 0 };
        o.shown++; o.wrong += e.w; if (e.h > 0) o.hinted++;
        if (e.r === "b") { o.built++; o.ms += e.ms; } else if (e.r === "s") o.skipped++; else o.unfinished++;
        out.set(k, o);
      }
    }
    return [...out.values()].map(({ ms, ...o }) => ({ ...o, avg_ms: o.built ? Math.round(ms / o.built) : null }));
  },
  async listScores(mode, limit) { return mem.scores.filter(s => s.mode === mode).sort(order).slice(0, limit).map(full); },
  async deleteScores(ids) { const before = mem.scores.length; mem.scores = mem.scores.filter(s => !ids.includes(s.id)); return before - mem.scores.length; },
  async resetScores(mode) { const before = mem.scores.length; mem.scores = mem.scores.filter(s => s.mode !== mode); return before - mem.scores.length; },
  async getScore(id) { const s = mem.scores.find(x => x.id === Number(id)); return s ? full(s) : null; },
  async deleteScoresByNameKey(nameKey) { const before = mem.scores.length; mem.scores = mem.scores.filter(s => s.name_key !== nameKey); return before - mem.scores.length; },
  async blockName(nameKey, name) { if (!mem.blocked.has(nameKey)) mem.blocked.set(nameKey, { name_key: nameKey, name, created_at: new Date().toISOString() }); },
  async unblockName(nameKey) { mem.blocked.delete(nameKey); },
  async blockedNames() { return [...mem.blocked.values()].reverse(); },
  async recordLogin(ipHash, ok) { mem.logins.push({ ip_hash: ipHash, ok, created_at: new Date().toISOString() }); },
  async failedLogins(ipHash, sinceIso) { return mem.logins.filter(l => l.ip_hash === ipHash && !l.ok && l.created_at >= sinceIso).length; },
};

export function getStore() {
  if (URL_ && KEY) return supabaseStore;
  if (process.env.VERCEL_ENV === "production") throw new Error("Supabase is not set up: add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel.");
  return memoryStore;
}
