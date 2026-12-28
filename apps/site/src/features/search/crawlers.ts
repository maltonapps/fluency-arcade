/**
 * What `robots.txt` says at the address it was asked for: the live website
 * allows everything but the API and names the sitemap; any other (a staging
 * address, this Mac) disallows everything, so it never competes with the
 * live one in search.
 */
export function robotsTxt(requestUrl: string, liveUrl: string): string {
  if (new URL(requestUrl).host !== new URL(liveUrl).host) {
    return "User-Agent: *\nDisallow: /\n";
  }

  return `User-Agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${new URL("/sitemap.xml", liveUrl).href}\n`;
}

/** The sitemap of these pages, at the live address. No dates: there is no real one to give. */
export function sitemapXml(paths: readonly string[], liveUrl: string): string {
  const urls = paths.map(
    (path) => `<url>\n<loc>${new URL(path, liveUrl).href}</loc>\n</url>\n`,
  );

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("")}</urlset>\n`;
}
