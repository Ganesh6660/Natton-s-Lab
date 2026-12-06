/* The server's round rules: clock, points, hidden answers and the guards against cheating. */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "../lib/engine.js";
import { byId } from "../lib/molecules.js";

const T0 = 1_000_000;
const atomsOf = id => Object.entries(byId(id).recipe).flatMap(([e, n]) => Array(n).fill(e));
const go = s => s.mission.startAt;                          // when the current mission starts
/* build the current molecule `ms` after it started */
const solve = (s, ms = 3000) => E.mix(s, atomsOf(s.mission.id), go(s) + ms);
const wrongAtoms = s => (atomsOf(s.mission.id).includes("Na") ? ["Cl", "Cl", "Cl"] : ["Na", "Na", "Na"]);

test("a round starts after the countdown with a level 1 molecule", () => {
  const s = E.newRound("pro", T0);
  assert.equal(go(s), T0 + E.COUNTDOWN_MS);
  assert.equal(byId(s.mission.id).level, 1);
  assert.equal(E.timeLeftMs(s, T0 + 1000), E.ROUND_MS);     // countdown is free
  assert.throws(() => E.newRound("expert", T0), { code: "bad_mode" });
});

test("Pro hides the answer from level 3 until a hint; Junior always shows it", () => {
  const s = E.newRound("pro", T0);
  s.mission.id = "ch4";
  const v = E.missionView(s);
  assert.equal(v.recipe, undefined); assert.equal(v.name, undefined); assert.equal(v.formula, undefined);
  assert.equal(v.mission, byId("ch4").mission);
  const h = E.hint(s, go(s) + 100);
  assert.deepEqual(h.recipe, { C: 1, H: 4 });
  assert.deepEqual(E.missionView(s).recipe, { C: 1, H: 4 });

  s.mission = { id: "co2", startAt: go(s), hint: 0, wrong: 0 };
  assert.equal(E.missionView(s).formula, byId("co2").formula);   // levels 1–2: formula only
  assert.equal(E.missionView(s).recipe, undefined);

  const j = E.newRound("junior", T0);
  j.mission.id = "ch4";
  assert.deepEqual(E.missionView(j).recipe, { C: 1, H: 4 });
});

test("a wrong mix resets the combo; in clue mode it only tells the atom count", () => {
  const s = E.newRound("pro", T0);
  s.mission.id = "ch4";
  s.streak = 4;
  const r = E.mix(s, ["C", "H"], go(s) + 2000);
  assert.deepEqual(r, { ok: false, atoms: 5 });
  assert.equal(s.streak, 0); assert.equal(s.misses, 1);
  const j = E.newRound("junior", T0);
  assert.equal(E.mix(j, wrongAtoms(j), go(j) + 2000).atoms, undefined);
});

test("points: base × speed × combo, rounded to 10", () => {
  const s = E.newRound("junior", T0);
  const lv = byId(s.mission.id).level;
  const r = solve(s, 3000);                                  // within 5 s: SUPER FAST ×2
  assert.equal(r.ok, true);
  assert.equal(r.pts, 100 * lv * 2);
  assert.equal(r.tags[0].t, "SUPER FAST ×2");
  const s2 = E.newRound("junior", T0);
  assert.equal(solve(s2, 25_000).pts, 100);                  // slow: base only
});

test("combo ×1.5 at 3 in a row, Pro hint halves", () => {
  const s = E.newRound("pro", T0);
  for (let i = 0; i < 2; i++) { solve(s, 25_000); E.next(s, s.revealUntil); }
  s.used = 0;                                                // keep clear of TURBO time
  s.mission.id = "h2";
  assert.equal(solve(s, 25_000).pts, 150);                   // 100 × 1.5
  E.next(s, s.revealUntil);
  s.used = 0;
  s.mission.id = "h2";
  E.hint(s, go(s) + 10);
  const r = solve(s, 25_000);
  assert.equal(r.pts, 80);                                    // 100 × 1.5 (4 in a row) × ½ = 75 → 80
  assert.ok(r.tags.some(t => t.t === "HINT ×½"));
});

test("the clock stops during the celebration, and the next mission can't start early for free", () => {
  const s = E.newRound("junior", T0);
  solve(s, 10_000);
  assert.equal(E.usedMs(s, s.correctAt + 1000), 10_000);     // paused during the reveal
  assert.throws(() => solve(s), { code: "not_playing" });
  /* asked straight away (tap to skip): starts after the 300 ms minimum */
  const t = s.correctAt;
  E.next(s, t + 100);
  assert.equal(go(s), t + E.MIN_REVEAL_MS);
  /* asked a moment before the end (prefetch): starts when the celebration ends */
  solve(s, 4000);
  const until = s.revealUntil;
  const r = E.next(s, until - 200);
  assert.equal(go(s), until);
  assert.equal(r.startsInMs, 200);
});

test("too-fast mixes are refused and nothing changes", () => {
  const s = E.newRound("pro", T0);
  assert.throws(() => E.mix(s, atomsOf(s.mission.id), go(s) + 550), { code: "too_fast" });
  assert.throws(() => E.mix(s, atomsOf(s.mission.id), T0), { code: "too_early" });
  assert.equal(s.points, 0);
});

test("bad atoms are refused", () => {
  const s = E.newRound("pro", T0);
  for (const atoms of [[], ["U"], Array(9).fill("H"), "HHO", null]) assert.throws(() => E.mix(s, atoms, go(s) + 3000), { code: "bad_atoms" });
});

test("TURBO doubles points in the last 15 seconds", () => {
  const s = E.newRound("junior", T0);
  s.used = E.ROUND_MS - 10_000 - 25_000;
  const r = solve(s, 25_000);                                // finished with 10 s left
  assert.ok(r.tags.some(t => t.t === "TURBO ×2"));
  assert.equal(r.pts, 100 * byId(s.built[0]).level * 2);
});

test("time up: late mixes are refused, the round ends once, no actions after", () => {
  const s = E.newRound("junior", T0);
  const late = go(s) + E.ROUND_MS + E.GRACE_MS + 10;
  assert.throws(() => E.mix(s, atomsOf(s.mission.id), late), { code: "time_up" });
  assert.throws(() => E.end(s, go(s) + 30_000), { code: "not_over" });
  const r = E.end(s, go(s) + E.ROUND_MS);
  assert.equal(r.points, 0);
  assert.equal(s.phase, "over");
  assert.deepEqual(E.end(s, go(s) + E.ROUND_MS + 99_000), r);  // same results again
  assert.throws(() => E.skip(s, go(s) + E.ROUND_MS), { code: "round_over" });
});

test("a full Pro round: harder molecules later, no repeats, boss molecules appear", () => {
  const s = E.newRound("pro", T0);
  const seen = [];
  while (E.timeLeftMs(s, go(s)) > 6000) {
    seen.push(s.mission.id);
    solve(s, 5000);
    E.next(s, s.revealUntil);
  }
  assert.equal(new Set(seen).size, seen.length);
  assert.equal(byId(seen[0]).level, 1);
  assert.ok(seen.some(id => byId(id).level === 4));
  assert.equal(s.built.length, seen.length);
});

test("Junior never gets a boss molecule", () => {
  const s = E.newRound("junior", T0);
  for (let i = 0; i < 30; i++) { assert.ok(byId(s.mission.id).level <= 3); E.skip(s, go(s) + 1000); }
});

test("skips count the time and reset the combo", () => {
  const s = E.newRound("pro", T0);
  s.streak = 3;
  E.skip(s, go(s) + 4000);
  assert.equal(s.used, 4000); assert.equal(s.streak, 0); assert.equal(s.skips, 1);
});
