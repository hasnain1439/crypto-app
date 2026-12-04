// Vercel serverless function for /api/cg/* -> CoinGecko, cached at the edge. See server/coingecko-proxy.js.
// Vercel (outside Next.js) has no catch-all routes, so vercel.json rewrites /api/cg/<path> to /api/cg?path=<path>.
import { handleCoingecko } from "../server/coingecko-proxy.js";

export default async function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  const path = url.searchParams.get("path") ?? url.pathname.replace(/^\/api\/cg\/?/, "");
  url.searchParams.delete("path");
  const out = await handleCoingecko(path, url.search);
  res.status(out.status);
  res.setHeader("content-type", "application/json; charset=utf-8");
  for (const [k, v] of Object.entries(out.headers)) res.setHeader(k, v);
  res.send(out.body);
}
