import { cloudflare } from "@cloudflare/vite-plugin";
import { operatorFrom } from "@fluency-arcade/web-ui/features/legal/operator.ts";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig, type Plugin } from "vite";

/** Stops a build with no operator, naming what is missing: the page that needs it would only answer 500. */
const operatorSet: Plugin = {
  name: "operator-set",
  apply: "build",
  // Not when the config loads: `react-router typegen` and knip load it as a build too.
  buildStart() {
    operatorFrom(this.environment.config.env, true);
  },
};

export default defineConfig({
  // Vite puts small files inside the CSS, which would send every page every small font part.
  build: { assetsInlineLimit: 0 },
  // The settings the code reads at build time (`src/config/operator.ts`).
  envPrefix: ["VITE_", "OPERATOR_"],
  plugins: [
    operatorSet,
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    reactRouter(),
  ],
});
