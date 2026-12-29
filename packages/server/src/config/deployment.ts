/*
 * What this deployment is, read here only and passed on under our own names.
 * The API's settings are `LIVE_SITE` and `SITE_URL`; today's site has Vercel's
 * own two until it is retired (ADR 0046). With none of them set it is a test
 * copy, never the live site.
 */

/**
 * The site's address, which emails, canonical URLs, the sitemap and robots.txt
 * point at. Vercel sets `VERCEL_PROJECT_PRODUCTION_URL` on every build (a
 * host, no scheme), so a custom domain is picked up without a code change;
 * local builds fall back to the dev server.
 */
export function siteUrl(): URL {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

  return new URL(
    process.env.SITE_URL ||
      (host ? `https://${host}` : "http://localhost:3000"),
  );
}

/** Whether this is the live site; staging, previews and local builds must never be indexed, nor email a player. */
export const isProductionSite = () =>
  process.env.LIVE_SITE === "true" || process.env.VERCEL_ENV === "production";
