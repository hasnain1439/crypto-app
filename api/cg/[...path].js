// Vercel serverless function: /api/cg/* -> CoinGecko, cached at the edge. See server/coingecko-proxy.js.
import { handleCoingecko } from "../../server/coingecko-proxy.js";

export default async function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  const out = await handleCoingecko(url.pathname.replace(/^\/api\/cg\//, ""), url.search);
  res.status(out.status);
  res.setHeader("content-type", "application/json; charset=utf-8");
  for (const [k, v] of Object.entries(out.headers)) res.setHeader(k, v);
  res.send(out.body);
}
