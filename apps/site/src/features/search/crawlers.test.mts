/**
 * Unit tests for what search engines are told: which address may be
 * indexed, and the list of pages.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { robotsTxt, sitemapXml } from "./crawlers.ts";

const live = "https://www.example.com";

describe("robotsTxt", () => {
  it("lets search engines into the live address, all but the API, and names the sitemap", () => {
    assert.equal(
      robotsTxt("https://www.example.com/robots.txt", live),
      "User-Agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://www.example.com/sitemap.xml\n",
    );
  });

  it("keeps them out of every other address", () => {
    for (const other of [
      "https://staging.example.com/robots.txt",
      "https://example.com/robots.txt",
      "https://www.example.com.site.workers.dev/robots.txt",
      "http://localhost:5173/robots.txt",
    ]) {
      assert.equal(
        robotsTxt(other, live),
        "User-Agent: *\nDisallow: /\n",
        other,
      );
    }
  });
});

describe("sitemapXml", () => {
  it("lists each page at its whole address", () => {
    assert.equal(
      sitemapXml(["/learn/korean", "/learn/korean/dance-off"], live),
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url>
<loc>https://www.example.com/learn/korean</loc>
</url>
<url>
<loc>https://www.example.com/learn/korean/dance-off</loc>
</url>
</urlset>
`,
    );
  });
});
