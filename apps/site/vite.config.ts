import { cloudflare } from "@cloudflare/vite-plugin";
import { operatorFrom } from "@fluency-arcade/web-ui/features/legal/operator.ts";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig, loadEnv, type Plugin } from "vite";

/** Stops a build with no operator, naming what is missing: the page that needs it would only answer 500. */
const operatorSet: Plugin = {
  name: "operator-set",
  apply: "build",
  // Not when the config loads: `react-router typegen` and knip load it as a build too.
  buildStart() {
    operatorFrom(this.environment.config.env, true);
  },
};

export default defineConfig(({ mode }) => {
  /** The API to ask in development, as the Worker's own reads do (README: New website). */
  const { API_URL } = loadEnv(mode, import.meta.dirname, "API_URL");

  return {
    // Vite puts small files inside the CSS, which would send every page every small font part.
    build: { assetsInlineLimit: 0 },
    // The settings the code reads at build time (`src/config/operator.ts`).
    envPrefix: ["VITE_", "OPERATOR_"],
    plugins: [
      operatorSet,
      cloudflare({ viteEnvironment: { name: "ssr" } }),
      reactRouter(),
    ],
    // The browser signs in at `/api` on the website's own address. Live, Cloudflare sends that to the API's Worker.
    server: { proxy: API_URL ? { "/api": API_URL } : undefined },
  };
});
