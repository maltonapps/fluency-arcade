import type { Config } from "@react-router/dev/config";
import { learnGamePaths } from "@fluency-arcade/web-ui/features/learn/learnGamePage.ts";
import { learnPaths } from "@fluency-arcade/web-ui/features/learn/learnPage.ts";

/** Every public page is built ahead of time, as a file; the Worker answers any other address. */
export default {
  appDirectory: "src",
  prerender: {
    paths: async () => [
      ...learnPaths(),
      ...(await learnGamePaths()),
      "/sitemap.xml",
    ],
    concurrency: 4,
  },
} satisfies Config;
