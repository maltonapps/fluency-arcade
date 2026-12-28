import { learnGamePaths } from "@fluency-arcade/web-ui/features/learn/learnGamePage.ts";
import { learnPaths } from "@fluency-arcade/web-ui/features/learn/learnPage.ts";
import { env } from "cloudflare:workers";

import { sitemapXml } from "../features/search/crawlers";

/** The website's pages for search engines, built ahead of time. */
export async function loader() {
  const paths = [...learnPaths(), ...(await learnGamePaths())];

  return new Response(sitemapXml(paths, env.SITE_URL), {
    headers: { "Content-Type": "application/xml" },
  });
}
