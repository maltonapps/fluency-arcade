import { siteUrl } from "@fluency-arcade/server/config/deployment";
import type { MetadataRoute } from "next";

import { learnGamePaths } from "@fluency-arcade/web-ui/features/learn/learnGamePage.ts";
import { learnPaths } from "@fluency-arcade/web-ui/features/learn/learnPage.ts";
import { INDEXED_PATHS } from "@fluency-arcade/web-ui/lib/seo.ts";

/** The indexed pages on the production host, each language's public page and its game pages included. No `lastModified`: there is no real date to give. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [...INDEXED_PATHS, ...learnPaths(), ...(await learnGamePaths())].map(
    (path) => ({
      url: new URL(path, siteUrl()).href,
    }),
  );
}
