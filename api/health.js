/* GET /api/health: shows that the server side is up. Used to check a deploy. */
export function GET() {
  return Response.json({ ok: true, game: "nattons-lab", time: new Date().toISOString() });
}
