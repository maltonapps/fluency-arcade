import { env } from "cloudflare:workers";

import { sitemapXml } from "../features/search/crawlers";
import { publicPaths } from "../features/search/publicPaths";

/** The website's pages for search engines, built ahead of time. */
export async function loader() {
  return new Response(sitemapXml(await publicPaths(), env.SITE_URL), {
    headers: { "Content-Type": "application/xml" },
  });
}
