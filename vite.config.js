import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { coingeckoMiddleware } from "./server/coingecko-proxy.js";

// Serves /api/cg/* through the caching CoinGecko proxy in `npm run dev` and `npm run preview`.
function coingeckoProxy() {
  return {
    name: "coingecko-proxy",
    configureServer(server) {
      server.middlewares.use(coingeckoMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(coingeckoMiddleware());
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Make COINGECKO_API_KEY from .env available to the proxy (server side only; never bundled).
  const env = loadEnv(mode, process.cwd(), "COINGECKO_");
  Object.assign(process.env, env);
  return {
    plugins: [react(), coingeckoProxy()],
  };
});
