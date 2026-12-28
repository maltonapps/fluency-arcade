import type { MetaDescriptor } from "react-router";

import type { PageMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";

/**
 * A page's head tags as React Router takes them (a route's `meta`): title,
 * description, canonical, other languages, Open Graph and Twitter, each
 * address made whole with the live website's.
 */
export function headTags(
  { title, description, alternates, openGraph, twitter }: PageMetadata,
  {
    siteName,
    siteUrl,
    shareImage,
  }: {
    siteName: string;
    siteUrl: string;
    /** The sharing image in the page's language; the metadata's address is today's site's. */
    shareImage: string;
  },
): MetaDescriptor[] {
  const whole = (path: string) => new URL(path, siteUrl).href;

  return [
    {
      title:
        typeof title === "string" ? `${title} · ${siteName}` : title.absolute,
    },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: whole(alternates.canonical) },
    ...Object.entries(alternates.languages ?? {}).map(([hrefLang, path]) => ({
      tagName: "link",
      rel: "alternate",
      hrefLang,
      href: whole(path),
    })),
    { property: "og:title", content: openGraph.title },
    { property: "og:description", content: openGraph.description },
    { property: "og:url", content: whole(openGraph.url) },
    { property: "og:site_name", content: openGraph.siteName },
    ...openGraph.images.flatMap((image) => [
      { property: "og:image", content: whole(shareImage) },
      { property: "og:image:type", content: image.type },
      { property: "og:image:width", content: String(image.width) },
      { property: "og:image:height", content: String(image.height) },
      { property: "og:image:alt", content: image.alt },
    ]),
    { property: "og:type", content: openGraph.type },
    { name: "twitter:card", content: twitter.card },
    { name: "twitter:title", content: twitter.title },
    { name: "twitter:description", content: twitter.description },
    ...twitter.images.flatMap((image) => [
      { name: "twitter:image", content: whole(shareImage) },
      { name: "twitter:image:alt", content: image.alt },
      { name: "twitter:image:type", content: image.type },
      { name: "twitter:image:width", content: String(image.width) },
      { name: "twitter:image:height", content: String(image.height) },
    ]),
  ];
}
