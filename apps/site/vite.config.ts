import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  // Vite puts small files inside the CSS, which would send every page every small font part.
  build: { assetsInlineLimit: 0 },
  plugins: [cloudflare({ viteEnvironment: { name: "ssr" } }), reactRouter()],
});
