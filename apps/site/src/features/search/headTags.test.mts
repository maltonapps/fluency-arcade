/**
 * Unit tests for a page's head tags: what search engines and link previews
 * read, with every address made whole.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { PageMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";

import { headTags } from "./headTags.ts";

const image = {
  url: "/card",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "The card",
} as unknown as PageMetadata["twitter"]["images"][number];

const page: PageMetadata = {
  title: "Learn Korean",
  description: "Korean words.",
  alternates: { canonical: "/learn/korean" },
  openGraph: {
    type: "website",
    siteName: "Pixel Quiz",
    title: "Learn Korean · Pixel Quiz",
    description: "Korean words.",
    url: "/learn/korean",
    images: [image],
  },
  twitter: {
    card: "summary_large_image",
    title: "Learn Korean · Pixel Quiz",
    description: "Korean words.",
    images: [image],
  },
};
const site = "https://example.com";
const tags = headTags(page, {
  siteName: "Pixel Quiz",
  siteUrl: site,
  shareImage: "/share/en.png",
});

describe("headTags", () => {
  it("adds the site's name to a page's own title", () => {
    assert.deepEqual(tags[0], { title: "Learn Korean · Pixel Quiz" });
  });

  it("keeps a whole title as it is", () => {
    const [title] = headTags(
      { ...page, title: { absolute: "Pixel Quiz" } },
      {
        siteName: "Pixel Quiz",
        siteUrl: site,
        shareImage: "/share/en.png",
      },
    );

    assert.deepEqual(title, { title: "Pixel Quiz" });
  });

  it("makes the canonical, sharing and image addresses whole", () => {
    const has = (tag: object) => {
      assert.ok(
        tags.some((t) => JSON.stringify(t) === JSON.stringify(tag)),
        JSON.stringify(tag),
      );
    };

    has({
      tagName: "link",
      rel: "canonical",
      href: "https://example.com/learn/korean",
    });
    has({ property: "og:url", content: "https://example.com/learn/korean" });
    has({ property: "og:image", content: "https://example.com/share/en.png" });
    has({ name: "twitter:image", content: "https://example.com/share/en.png" });
  });

  it("names the page in each other language, and none when there is no other", () => {
    const alternates = (languages?: Record<string, string>) =>
      headTags(
        { ...page, alternates: { canonical: "/learn/korean", languages } },
        {
          siteName: "Pixel Quiz",
          siteUrl: site,
          shareImage: "/share/en.png",
        },
      ).filter((t) => "rel" in t && t.rel === "alternate");

    assert.deepEqual(alternates(), []);
    assert.deepEqual(alternates({ en: "/a", ko: "/b" }), [
      {
        tagName: "link",
        rel: "alternate",
        hrefLang: "en",
        href: "https://example.com/a",
      },
      {
        tagName: "link",
        rel: "alternate",
        hrefLang: "ko",
        href: "https://example.com/b",
      },
    ]);
  });
});
