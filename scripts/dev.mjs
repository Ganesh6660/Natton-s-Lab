/* Local dev server: serves public/ and runs api/*.js the way Vercel does
   (each file exports GET / POST / ... taking a Request and returning a Response).
   Usage: npm run dev   then open http://localhost:3000 */
import { createServer } from "node:http";
import { readdir, readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const PUBLIC = join(ROOT, "public");
const PORT = Number(process.env.PORT) || 3000;
/* the same headers as on Vercel (security headers, CSP), read from vercel.json */
const HEADER_RULES = JSON.parse(await readFile(join(ROOT, "vercel.json"), "utf8")).headers
  .map(r => ({ re: new RegExp("^" + r.source.replace(/\(\.\*\)/g, ".*") + "$"), headers: r.headers }));
const vercelHeaders = path => Object.fromEntries(HEADER_RULES.filter(r => r.re.test(path))
  .flatMap(r => r.headers.map(h => [h.key.toLowerCase(), h.value])));
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png",
  ".woff2": "font/woff2", ".ico": "image/x-icon",
};

async function api(req, res, url) {
  const name = url.pathname.slice(5).replace(/\/$/, "");
  if (!/^[a-z0-9/_-]+$/i.test(name)) return send(res, 404, "Not found");
  /* api/a/b.js, or a dynamic api/a/[param].js like Vercel */
  const dir = join(ROOT, "api", name, "..");
  const candidates = [join(ROOT, "api", name + ".js")];
  try { for (const f of await readdir(dir)) if (/^\[\w+\]\.js$/.test(f)) candidates.push(join(dir, f)); } catch { /* no such folder */ }
  let mod;
  for (const file of candidates) {
    try { mod = await import(pathToFileURL(file).href + "?t=" + Date.now()); break; }
    catch (e) { if (e.code !== "ERR_MODULE_NOT_FOUND") throw e; }
  }
  if (!mod) return send(res, 404, "Not found");
  const handler = mod[req.method];
  if (!handler) return send(res, 405, "Method not allowed");
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const request = new Request(url, {
    method: req.method,
    headers: req.headers,
    body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks),
  });
  const response = await handler(request);
  res.writeHead(response.status, { "cache-control": "no-store", ...Object.fromEntries(response.headers) });
  res.end(Buffer.from(await response.arrayBuffer()));
}

async function file(res, url) {
  let path = normalize(join(PUBLIC, decodeURIComponent(url.pathname)));
  if (!path.startsWith(PUBLIC)) return send(res, 403, "Forbidden");
  try {
    if ((await stat(path)).isDirectory()) path = join(path, "index.html");
  } catch {
    if (!extname(path)) path += ".html";            // cleanUrls, like vercel.json
  }
  try {
    const body = await readFile(path);
    res.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(body);
  } catch {
    send(res, 404, "Not found");
  }
}

function send(res, status, text) {
  res.writeHead(status, { "content-type": "text/plain; charset=utf-8" });
  res.end(text);
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  for (const [k, v] of Object.entries(vercelHeaders(url.pathname))) if (k !== "strict-transport-security" && k !== "cache-control") res.setHeader(k, v);
  try {
    if (url.pathname.startsWith("/api/")) await api(req, res, url);
    else await file(res, url);
  } catch (e) {
    console.error(e);
    send(res, 500, "Server error");
  }
}).listen(PORT, () => console.log(`Natton's Lab on http://localhost:${PORT}`));
