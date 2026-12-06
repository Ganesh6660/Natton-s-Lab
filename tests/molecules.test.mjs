/* Checks the molecule data: every recipe matches its drawing, bonds are valid,
   icons exist, and each level has enough molecules for a round. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const load = (...files) => {
  const ctx = { window: {} };
  ctx.window.window = ctx.window;
  vm.createContext(ctx.window);
  for (const f of files) vm.runInContext(readFileSync(new URL(`../public/js/${f}`, import.meta.url), "utf8"), ctx.window);
  return ctx.window.NL;
};
const NL = load("data/molecules.js");

test("ids are unique and every molecule has the fields the game needs", () => {
  const ids = NL.MOLECULES.map(m => m.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const m of NL.MOLECULES) {
    for (const k of ["id", "name", "formula", "recipe", "level", "icon", "mission", "fact", "atoms", "bonds"]) assert.ok(m[k] !== undefined, `${m.id} is missing ${k}`);
    assert.ok([1, 2, 3, 4].includes(m.level), `${m.id} level`);
  }
});

test("each recipe matches the atoms in its drawing", () => {
  const elements = new Set(NL.ATOMS.map(a => a.e));
  for (const m of NL.MOLECULES) {
    const drawn = {};
    for (const [e] of m.atoms) { assert.ok(elements.has(e), `${m.id}: unknown element ${e}`); drawn[e] = (drawn[e] || 0) + 1; }
    assert.deepEqual(drawn, JSON.parse(JSON.stringify(m.recipe)), m.id);
    assert.ok(m.atoms.length <= 8, `${m.id} needs more than the flask holds`);
  }
});

test("bonds join real atoms", () => {
  for (const m of NL.MOLECULES) for (const [a, b, kind] of m.bonds) {
    assert.ok(a >= 0 && a < m.atoms.length && b >= 0 && b < m.atoms.length && a !== b, `${m.id} bond ${a}-${b}`);
    assert.ok([0, 1, 2, 3].includes(kind), `${m.id} bond kind`);
  }
});

test("every level has molecules and points", () => {
  for (const lv of [1, 2, 3, 4]) {
    assert.ok(NL.MOLECULES.filter(m => m.level === lv).length >= 5, `level ${lv} needs at least 5 molecules`);
    assert.ok(NL.LEVEL_POINTS[lv] > 0);
  }
});

test("every icon exists in the artwork", () => {
  const src = readFileSync(new URL("../public/js/art.js", import.meta.url), "utf8");
  const names = new Set([...src.matchAll(/^\s{4}([a-z]+):\s*`/gm)].map(x => x[1]));
  for (const m of NL.MOLECULES) assert.ok(names.has(m.icon), `${m.id}: icon ${m.icon} is not drawn in art.js`);
});
