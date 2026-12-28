import type { MetadataRoute } from "next";

import { isProductionSite, siteUrl } from "@/config/deployment";

/**
 * Production allows everything but the API and links the sitemap. Previews
 * and local builds disallow everything, so they never compete with
 * production in search. Pages kept out of search use a noindex tag instead,
 * which a crawler can only read on a page it may fetch.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isProductionSite()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: new URL("/sitemap.xml", siteUrl()).href,
  };
}
