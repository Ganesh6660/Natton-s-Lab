/* Natton's Lab: where rounds and scores are kept.
   Production: Supabase (Postgres), called through its REST API with the service key, on the server only.
   Local dev without Supabase: an in-memory store that resets when the server restarts.
   On Vercel production the game refuses to run without Supabase, so scores are never silently lost. */

const URL_ = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export class ConflictError extends Error {}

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
};

/* ---------- memory (local dev only) ---------- */
const mem = globalThis.__nattonsLabMem || (globalThis.__nattonsLabMem = { rounds: new Map(), scores: [], blocked: new Set(), nextId: 1 });
const order = (a, b) => b.points - a.points || b.molecules - a.molecules || a.misses - b.misses || a.created_at.localeCompare(b.created_at);
const pick = s => ({ id: s.id, name: s.name, points: s.points, molecules: s.molecules, misses: s.misses, created_at: s.created_at });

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
};

export function getStore() {
  if (URL_ && KEY) return supabaseStore;
  if (process.env.VERCEL_ENV === "production") throw new Error("Supabase is not set up: add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel.");
  return memoryStore;
}
