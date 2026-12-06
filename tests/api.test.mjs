/* The api/ functions end to end, with the in-memory store (no Supabase needed). */
import { test } from "node:test";
import assert from "node:assert/strict";

delete process.env.SUPABASE_URL;
delete process.env.VERCEL_ENV;
process.env.ADMIN_PASSWORD = "admin-test-password";
process.env.SESSION_SECRET = "0123456789abcdef0123456789abcdef";
const round = await import("../api/round/[action].js");
const admin = await import("../api/admin/[action].js");
const board = await import("../api/leaderboard.js");
const { MOLECULES } = await import("../lib/molecules.js");
const ANSWER = Object.fromEntries(MOLECULES.map(m => [m.mission, m]));
const atomsOf = m => Object.entries(m.recipe).flatMap(([e, n]) => Array(n).fill(e));

const HOST = "nattons-lab.test";
let ip = 0;
function call(fn, path, body, { origin = `https://${HOST}`, cookie, method } = {}) {
  const headers = { host: HOST, "x-forwarded-for": `10.0.0.${++ip % 250}` };
  if (origin) headers.origin = origin;
  if (cookie) headers.cookie = cookie;
  if (body !== undefined) headers["content-type"] = "application/json";
  const req = new Request(`https://${HOST}/api/${path}`, { method: method || (body === undefined ? "GET" : "POST"), headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return fn(req).then(async r => ({ status: r.status, headers: r.headers, body: r.headers.get("content-type")?.includes("json") ? await r.json() : await r.text() }));
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

test("a round: start, a correct mix scores once, the next mission arrives", async () => {
  const s = await call(round.POST, "round/start", { mode: "pro" });
  assert.equal(s.status, 200);
  assert.equal(s.body.mission.recipe, undefined, "Pro level 1 shows the formula, not the recipe");
  const m = ANSWER[s.body.mission.mission];
  await sleep(s.body.startsInMs + 900);
  const mix = await call(round.POST, "round/mix", { roundId: s.body.roundId, n: 1, atoms: atomsOf(m) });
  assert.equal(mix.body.ok, true);
  const again = await call(round.POST, "round/mix", { roundId: s.body.roundId, n: 1, atoms: atomsOf(m) });
  assert.deepEqual(again.body, mix.body, "a retried action gets the same answer");
  const next = await call(round.POST, "round/next", { roundId: s.body.roundId, n: 2 });
  assert.equal(next.status, 200);
  assert.ok(next.body.mission.mission);
  const early = await call(round.POST, "round/save", { roundId: s.body.roundId, name: "Diya" });
  assert.equal(early.body.error, "not_over");
});

test("unknown actions, other websites and bad input are refused", async () => {
  assert.equal((await call(round.POST, "round/teleport", {})).status, 404);
  assert.equal((await call(round.POST, "round/start", { mode: "pro" }, { origin: "https://evil.example" })).status, 403);
  assert.equal((await call(round.POST, "round/start", { mode: "boss" })).body.error, "bad_mode");
  assert.equal((await call(round.POST, "round/mix", { roundId: "nope", n: 1, atoms: ["H"] })).body.error, "bad_round");
  assert.equal((await call(board.GET, "leaderboard?mode=all")).body.error, "bad_mode");
  assert.deepEqual((await call(board.GET, "leaderboard?mode=junior")).body, { mode: "junior", top: [] });
});

test("admin: locked without signing in; wrong password refused; signed in works", async () => {
  assert.equal((await call(admin.GET, "admin/stats")).status, 401);
  assert.equal((await call(admin.POST, "admin/reset", { mode: "pro", confirm: "RESET" })).status, 401);
  const bad = await call(admin.POST, "admin/login", { password: "guess" });
  assert.equal(bad.body.error, "wrong_password");
  const ok = await call(admin.POST, "admin/login", { password: "admin-test-password" });
  assert.equal(ok.status, 200);
  const cookie = ok.headers.get("set-cookie").split(";")[0];
  const stats = await call(admin.GET, "admin/stats", undefined, { cookie });
  assert.equal(stats.status, 200);
  assert.equal(stats.body.perDay.length, 14);
  assert.equal((await call(admin.POST, "admin/reset", { mode: "pro" }, { cookie })).body.error, "confirm_reset");
  assert.equal((await call(admin.POST, "admin/reset", { mode: "pro", confirm: "RESET" }, { cookie })).status, 200);
  const blocked = await call(admin.POST, "admin/block", { name: "Badname" }, { cookie });
  assert.equal(blocked.body.blocked.name_key, "badname");
  assert.equal((await call(admin.GET, "admin/blocked", undefined, { cookie })).body[0].name, "Badname");
  const csv = await call(admin.GET, "admin/export?mode=pro", undefined, { cookie });
  assert.match(csv.headers.get("content-disposition"), /attachment; filename="nattons-lab-pro-/);
  assert.match(csv.body, /^"Rank","Name","Points"/);
  /* a cross-site POST with the cookie is still refused (SameSite + origin check) */
  assert.equal((await call(admin.POST, "admin/delete", { ids: [1] }, { cookie, origin: "https://evil.example" })).status, 403);
});

test("admin sign-in pauses after 10 wrong tries from one network", async () => {
  const fixed = { "x-forwarded-for": "10.9.9.9" };
  const tryLogin = password => admin.POST(new Request(`https://${HOST}/api/admin/login`, { method: "POST",
    headers: { host: HOST, origin: `https://${HOST}`, "content-type": "application/json", ...fixed }, body: JSON.stringify({ password }) }));
  const results = [];
  for (let i = 0; i < 11; i++) results.push((await tryLogin("wrong" + i)).status);
  assert.deepEqual(results.slice(0, 10), Array(10).fill(401));
  assert.equal(results[10], 429);
  assert.equal((await tryLogin("admin-test-password")).status, 429, "even the right password waits");
});
