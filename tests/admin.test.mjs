/* Admin sign-in: the password check and the signed cookie. */
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.ADMIN_PASSWORD = "correct horse battery";
process.env.SESSION_SECRET = "0123456789abcdef0123456789abcdef";
const A = await import("../lib/admin-auth.js");
const req = cookie => ({ headers: new Headers(cookie ? { cookie } : {}) });
const valueOf = setCookie => setCookie.split(";")[0];

test("only the right password matches", () => {
  assert.equal(A.passwordMatches("correct horse battery"), true);
  for (const bad of ["correct horse batter", "", " correct horse battery", null, 42, "x".repeat(500)]) assert.equal(A.passwordMatches(bad), false);
});

test("a fresh session cookie signs you in; it is HttpOnly, Secure, Strict and only for /api/admin", () => {
  const c = A.sessionCookie();
  assert.match(c, /HttpOnly/); assert.match(c, /Secure/); assert.match(c, /SameSite=Strict/); assert.match(c, /Path=\/api\/admin/);
  assert.equal(A.isAdmin(req(valueOf(c))), true);
  assert.equal(A.isAdmin(req("other=1; " + valueOf(c))), true);
});

test("no cookie, a tampered cookie or an expired one does not sign you in", () => {
  const v = valueOf(A.sessionCookie());
  assert.equal(A.isAdmin(req()), false);
  assert.equal(A.isAdmin(req(v.slice(0, -1) + (v.endsWith("0") ? "1" : "0"))), false);
  const [name, rest] = v.split("=");
  const [, sig] = rest.split(".");
  assert.equal(A.isAdmin(req(`${name}=${Date.now() + 9e9}.${sig}`)), false);         // later expiry, old signature
  const old = valueOf(A.sessionCookie(Date.now() - 9 * 3600_000));
  assert.equal(A.isAdmin(req(old)), false);                                             // 8-hour session ran out
});

test("without a password or secret, nobody can sign in", () => {
  const v = valueOf(A.sessionCookie());
  const keep = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = "short";
  assert.equal(A.adminConfigured(), false);
  assert.equal(A.isAdmin(req(v)), false);
  process.env.SESSION_SECRET = keep;
});
