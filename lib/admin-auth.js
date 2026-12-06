/* Natton's Lab: admin sign-in. One password (ADMIN_PASSWORD); a signed cookie keeps you
   signed in for 8 hours. The cookie can't be read by page scripts (HttpOnly), is only sent
   over HTTPS to this site (Secure, SameSite=Strict), and only to /api/admin. */
import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE = "nl_admin";
const SESSION_HOURS = 8;

const secret = () => process.env.SESSION_SECRET || "";
export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD && secret().length >= 16);

const sign = expires => createHmac("sha256", secret()).update(`admin:${expires}`).digest("hex");
function safeEqual(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/* compares fixed-length digests, so the check takes the same time for any guess */
export function passwordMatches(input) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || typeof input !== "string" || input.length > 200) return false;
  const digest = v => createHmac("sha256", "nattons-lab-password").update(v).digest("hex");
  return safeEqual(digest(input), digest(expected));
}

export function sessionCookie(now = Date.now()) {
  const expires = now + SESSION_HOURS * 3600_000;
  return `${COOKIE}=${expires}.${sign(expires)}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}`;
}
export const clearCookie = () => `${COOKIE}=; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export function isAdmin(request, now = Date.now()) {
  if (!adminConfigured()) return false;
  const raw = (request.headers.get("cookie") || "").split(/;\s*/).find(c => c.startsWith(COOKIE + "="));
  if (!raw) return false;
  const [expiresText, signature] = raw.slice(COOKIE.length + 1).split(".");
  const expires = Number(expiresText);
  if (!Number.isFinite(expires) || expires < now || !signature) return false;
  return safeEqual(signature, sign(expires));
}
