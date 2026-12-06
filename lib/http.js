/* Natton's Lab: small helpers shared by the api/ functions. */
import { createHash } from "node:crypto";
import { GameError } from "./engine.js";

export const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

/* only accept calls from the game's own pages (stops other sites posting scores from a visitor's browser) */
export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  try { return new URL(origin).host === request.headers.get("host"); } catch { return false; }
}

export async function readJson(request, max = 4096) {
  const text = await request.text();
  if (text.length > max) throw new GameError("too_big", 413);
  try { const v = JSON.parse(text || "{}"); return v && typeof v === "object" ? v : {}; }
  catch { throw new GameError("bad_json", 400); }
}

/* a one-way hash of the player's IP, for rate limits; the IP itself is never stored */
export function ipHash(request) {
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || request.headers.get("x-real-ip") || "local";
  return createHash("sha256").update(`${process.env.SESSION_SECRET || "nattons-lab"}:${ip}`).digest("hex").slice(0, 32);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = v => typeof v === "string" && UUID.test(v);

/* wraps a handler: same-origin check, known errors become clean JSON answers, the rest are logged */
export function handle(fn) {
  return async request => {
    try {
      if (request.method !== "GET" && !sameOrigin(request)) return json({ error: "forbidden" }, 403);
      return await fn(request);
    } catch (e) {
      if (e instanceof GameError) return json({ error: e.code, ...e.extra }, e.status);
      console.error(e);
      return json({ error: "server_error" }, 500);
    }
  };
}
