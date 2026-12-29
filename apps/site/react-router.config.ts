import type { Config } from "@react-router/dev/config";

import { publicPaths } from "./src/features/search/publicPaths.ts";

/** Every public page is built ahead of time, as a file; the Worker answers any other address. */
export default {
  appDirectory: "src",
  // The few pages that run in the browser know every route from the start: the first row a player opens waits for no lookup, nor breaks without a connection.
  routeDiscovery: { mode: "initial" },
  prerender: {
    paths: async () => [...(await publicPaths()), "/sitemap.xml"],
    concurrency: 4,
  },
} satisfies Config;
