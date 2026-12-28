import { PACK_COOKIE } from "@fluency-arcade/core/features/language/packCookie";
import { type NextRequest, NextResponse } from "next/server.js";

import { shellPath } from "./features/language/shellPath.ts";

/**
 * Serves each page from its course's prerendered shell (ADR 0037): a rewrite
 * to `app/[lang]/`, the address and its query unchanged. A proxy rather
 * than `next.config.ts` rewrites, which tell the router every page was
 * rendered with no query, so `?window=3m` and the like kept the old page
 * (Matt, #1134). It reads the course cookie and does nothing else.
 */
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();

  url.pathname = shellPath(
    url.pathname,
    request.cookies.get(PACK_COOKIE)?.value,
  );

  return NextResponse.rewrite(url);
}

export const config = {
  // A literal, as Next reads it at build time: route handlers, Next's and
  // Vercel's own paths, the metadata files at the app's root and what
  // `public/` holds (its unit test lists the folder) skip the proxy.
  matcher: [
    "/((?!(?:api|_next|_vercel|__nextjs[^/]*|opengraph-image[^/]*|icon\\.png|apple-icon\\.png|robots\\.txt|ads\\.txt|app-ads\\.txt|sitemap\\.xml|manifest\\.webmanifest|brand|sounds|vendor|[^/]*\\.svg)(?:/|$)).*)",
  ],
};
