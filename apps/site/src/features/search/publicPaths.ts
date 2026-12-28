import { learnGamePaths } from "@fluency-arcade/web-ui/features/learn/learnGamePage.ts";
import { learnPaths } from "@fluency-arcade/web-ui/features/learn/learnPage.ts";

/** Every page search engines index, in the sitemap's order; each is built ahead of time. */
export const publicPaths = async () => [
  "/privacy",
  "/terms",
  "/credits",
  ...learnPaths(),
  ...(await learnGamePaths()),
];
