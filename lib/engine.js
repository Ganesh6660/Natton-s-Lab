/* Natton's Lab: the round, run on the server. The browser only sends what the player did
   (the atoms in the flask, a hint, a skip); the server keeps the clock, deals the molecules
   and works out the points, so a score can't be faked.

   Pure functions over a plain JSON state (stored in the `rounds` table), easy to test.

   The clock: the 60 s count only while a mission is being played. It stops during the
   celebration after a correct mix (up to REVEAL_MS), like the game on screen. The next
   mission is sent only when the player asks for it (`next`), so the pause can't be used
   to think about a molecule nobody has seen yet. */
import { ELEMENTS, LEVEL_POINTS, MOLECULES, byId } from "./molecules.js";

export const ROUND_MS = 60_000;
export const COUNTDOWN_MS = 2_100;            // 3, 2, 1, GO! before the first mission
export const REVEAL_MS = { normal: 5_000, boss: 6_000 };   // time to enjoy the molecule and read its fun fact (a tap skips it)
export const MIN_REVEAL_MS = 300;             // earliest the celebration can be skipped
export const PREFETCH_MS = 250;               // the browser may ask for the next mission this early
export const TURBO_MS = 15_000;               // last 15 s are worth double
export const GRACE_MS = 1_500;                // a mix sent in the last moment still counts (network delay)
export const END_TOLERANCE_MS = 3_000;        // how far ahead the browser's clock may run
export const FLASK_MAX = 8;
export const MAX_EVENTS = 600;                // actions per round; far more than a person can do in a round
export const MAX_LEVEL = { junior: 3, pro: 4 };
export const MODES = ["junior", "pro"];

export class GameError extends Error {
  constructor(code, status = 409, extra = {}) { super(code); this.code = code; this.status = status; this.extra = extra; }
}

const shuffle = (a, rng) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const comboOf = n => (n >= 8 ? 3 : n >= 5 ? 2 : n >= 3 ? 1.5 : 1);

/* time used so far: finished missions, plus the one being played (0 during the countdown or a celebration) */
export function usedMs(s, now) {
  const live = s.phase === "play" ? Math.max(0, now - s.mission.startAt) : 0;
  return s.used + live;
}
export const timeLeftMs = (s, now) => ROUND_MS - usedMs(s, now);

/* ---------- missions: a shuffled deck per level, harder as the round goes on ---------- */
function targetLevel(mode, i) {
  if (mode === "junior") return i < 3 ? 1 : i < 6 ? 2 : 3;
  return i < 2 ? 1 : i < 4 ? 2 : i < 7 ? 3 : i % 2 ? 4 : 3;
}
function dealDecks(s, rng) {
  s.deck = {};
  for (let lv = 1; lv <= MAX_LEVEL[s.mode]; lv++) s.deck[lv] = shuffle(MOLECULES.filter(m => m.level === lv).map(m => m.id), rng);
}
function pickMission(s, startAt, rng) {
  const want = targetLevel(s.mode, s.order), max = MAX_LEVEL[s.mode];
  for (let tries = 0; tries < 2; tries++) {
    for (const d of [0, 1, -1, 2, -2, 3, -3]) {
      const lv = want + d;
      if (lv >= 1 && lv <= max && s.deck[lv].length) {
        s.order++;
        s.mission = { id: s.deck[lv].shift(), startAt, hint: 0, wrong: 0 };
        s.phase = "play";
        return;
      }
    }
    dealDecks(s, rng);                             // played them all: shuffle again
  }
  throw new Error("No molecules to deal.");
}

/* ---------- what the player may see ---------- */
/* Junior: everything. Pro: the formula for levels 1–2; from level 3 only the clue.
   After a hint (or once built) the name, formula and recipe are shown too. */
const recipeOpen = s => s.mode === "junior" || s.mission.hint >= 1;
export function missionView(s) {
  const m = byId(s.mission.id), open = recipeOpen(s);
  const v = { n: s.order, level: m.level, icon: m.icon, mission: m.mission, points: LEVEL_POINTS[m.level] };
  if (open || m.level <= 2) v.formula = m.formula;
  if (open) Object.assign(v, { name: m.name, recipe: m.recipe });
  return v;
}
export const moleculeView = m => ({ id: m.id, name: m.name, formula: m.formula, recipe: m.recipe, level: m.level, fact: m.fact, atoms: m.atoms, bonds: m.bonds });

export function status(s, now) {
  return {
    points: s.points, molecules: s.built.length, streak: s.streak, combo: comboOf(s.streak),
    timeLeftMs: Math.max(0, Math.round(timeLeftMs(s, now))), turbo: timeLeftMs(s, now) <= TURBO_MS, record: s.record,
  };
}

/* ---------- round lifecycle ---------- */
export function newRound(mode, now, champ = null, rng = Math.random) {
  if (!MODES.includes(mode)) throw new GameError("bad_mode", 400);
  const s = { v: 1, mode, startedAt: now, order: 0, used: 0, phase: "play", mission: null, deck: null,
    points: 0, streak: 0, bestStreak: 0, misses: 0, hints: 0, skips: 0, built: [], log: [], events: 0,
    champ: champ ? { name: champ.name, points: champ.points } : null, record: false, correctAt: 0, revealUntil: 0 };
  dealDecks(s, rng);
  pickMission(s, now + COUNTDOWN_MS, rng);
  return s;
}

function act(s, now) {
  if (s.phase === "over") throw new GameError("round_over");
  if (++s.events > MAX_EVENTS) throw new GameError("too_many_actions", 429);
  if (timeLeftMs(s, now) < -GRACE_MS) throw new GameError("time_up");
}
function needPlay(s, now) {
  if (s.phase !== "play") throw new GameError("not_playing");
  if (now < s.mission.startAt - 200) throw new GameError("too_early");
}

function scoreFor(s, m, missionMs, turbo) {
  const speed = Math.max(0, Math.min(1, (20_000 - missionMs) / 15_000));   // up to ×2 if built within 5 s
  const combo = comboOf(s.streak);
  const hinted = s.mode === "pro" && s.mission.hint >= 1;
  const tags = [];
  if (speed > 0.05) tags.push({ t: speed > 0.95 ? "SUPER FAST ×2" : "FAST ×" + (1 + speed).toFixed(1), c: "fast" });
  if (combo > 1) tags.push({ t: "COMBO ×" + combo, c: "combo" });
  if (turbo) tags.push({ t: "TURBO ×2", c: "turbo" });
  if (hinted) tags.push({ t: "HINT ×½", c: "hint" });
  const pts = Math.round((LEVEL_POINTS[m.level] * (1 + speed) * combo * (turbo ? 2 : 1) * (hinted ? 0.5 : 1)) / 10) * 10;
  return { pts, tags };
}

/* the player pressed MIX with these atoms */
export function mix(s, atoms, now) {
  act(s, now);
  needPlay(s, now);
  if (!Array.isArray(atoms) || atoms.length < 1 || atoms.length > FLASK_MAX || !atoms.every(e => ELEMENTS.includes(e))) throw new GameError("bad_atoms", 400);
  const m = byId(s.mission.id);
  const have = {};
  for (const e of atoms) have[e] = (have[e] || 0) + 1;
  const keys = new Set([...Object.keys(have), ...Object.keys(m.recipe)]);
  const right = [...keys].every(k => (have[k] || 0) === (m.recipe[k] || 0));
  const missionMs = Math.max(0, now - s.mission.startAt);

  if (!right) {
    s.misses++; s.mission.wrong++; s.streak = 0;
    /* when the recipe is hidden, only say how many atoms it needs */
    const out = { ok: false };
    if (!recipeOpen(s)) out.atoms = m.atoms.length;
    return out;
  }
  /* no person can read the mission, pick the atoms and press MIX this fast (2 atoms: 0.6 s) */
  if (missionMs < 300 + 150 * atoms.length) throw new GameError("too_fast", 429);

  const turbo = timeLeftMs(s, now) <= TURBO_MS;
  s.streak++;
  s.bestStreak = Math.max(s.bestStreak, s.streak);
  const { pts, tags } = scoreFor(s, m, missionMs, turbo);
  s.points += pts;
  s.used += missionMs;
  s.built.push(m.id);
  s.log.push({ id: m.id, r: "b", ms: missionMs, w: s.mission.wrong, h: s.mission.hint });
  s.phase = "reveal";
  s.correctAt = now;
  s.revealUntil = now + (m.level === 4 ? REVEAL_MS.boss : REVEAL_MS.normal);
  const beat = !!(s.champ && !s.record && s.points > s.champ.points);
  if (beat) s.record = true;
  return { ok: true, pts, tags, record: beat, molecule: moleculeView(m), revealMs: s.revealUntil - now };
}

/* the celebration is over (or skipped): deal the next mission */
export function next(s, now, rng = Math.random) {
  act(s, now);
  if (s.phase !== "reveal") throw new GameError("not_in_reveal");
  let startAt = Math.max(now, s.correctAt + MIN_REVEAL_MS);
  if (startAt >= s.revealUntil - PREFETCH_MS) startAt = s.revealUntil;    // asked a moment early: start on time
  startAt = Math.min(startAt, s.revealUntil);
  pickMission(s, startAt, rng);
  return { mission: missionView(s), startsInMs: Math.max(0, startAt - now) };
}

export function skip(s, now, rng = Math.random) {
  act(s, now);
  needPlay(s, now);
  const ms = Math.max(0, now - s.mission.startAt);
  s.used += ms;
  s.log.push({ id: s.mission.id, r: "s", ms, w: s.mission.wrong, h: s.mission.hint });
  s.streak = 0;
  s.skips++;
  pickMission(s, now, rng);
  return { mission: missionView(s) };
}

/* Robo's hint: opens the recipe. In Pro mode it halves this molecule's points. */
export function hint(s, now) {
  act(s, now);
  needPlay(s, now);
  if (s.mission.hint === 0) s.hints++;
  s.mission.hint = Math.min(2, s.mission.hint + 1);
  const m = byId(s.mission.id);
  return { level: s.mission.hint, name: m.name, formula: m.formula, recipe: m.recipe };
}

/* time is up: close the round and give the results */
export function end(s, now) {
  if (s.phase !== "over") {
    const left = timeLeftMs(s, now);
    if (left > END_TOLERANCE_MS) throw new GameError("not_over", 409, { timeLeftMs: Math.round(left) });
    if (s.phase === "play") s.log.push({ id: s.mission.id, r: "u", ms: Math.max(0, now - s.mission.startAt), w: s.mission.wrong, h: s.mission.hint });
    s.phase = "over";
    s.endedAt = now;
  }
  return results(s);
}

export const results = s => ({
  mode: s.mode, points: s.points, molecules: s.built.length, built: s.built.slice(),
  bestStreak: s.bestStreak, misses: s.misses, hints: s.hints, skips: s.skips, record: s.record,
});
