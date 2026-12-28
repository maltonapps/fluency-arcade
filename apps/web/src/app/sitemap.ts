import type { MetadataRoute } from "next";

import { siteUrl } from "@/config/deployment";
import { learnGamePaths } from "@/features/learn/learnGamePage";
import { learnPaths } from "@/features/learn/learnPage";
import { INDEXED_PATHS } from "@/lib/seo";

/** The indexed pages on the production host, each language's public page and its game pages included. No `lastModified`: there is no real date to give. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [...INDEXED_PATHS, ...learnPaths(), ...(await learnGamePaths())].map(
    (path) => ({
      url: new URL(path, siteUrl()).href,
    }),
  );
}
