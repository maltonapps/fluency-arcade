import { GAME_SLUGS } from "@fluency-arcade/core/game/gamePaths";
import { INTERFACE_LANG_CODES } from "@fluency-arcade/core/i18n/interfaceLangs";
import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

/** The interface languages, as a regular expression's alternatives: each has a prerendered shell under `app/[lang]/`, which `src/proxy.ts` serves each page from (ADR 0037). */
const LANGS = INTERFACE_LANG_CODES.join("|");

const nextConfig: NextConfig = {
  cacheComponents: true,
  reactCompiler: true,
  partialPrefetching: true,
  // Workers open their own server at 127.0.0.1; the dev server allows only localhost unless told.
  allowedDevOrigins: ["127.0.0.1"],
  // The shared packages ship as TypeScript source (ADR 0025).
  transpilePackages: [
    "@fluency-arcade/core",
    "@fluency-arcade/server",
    "@fluency-arcade/web-ui",
  ],
  redirects() {
    return [
      // A shell's own address isn't one (ADR 0037): it opens the page at its plain address.
      // Redirects run before the proxy, so its rewrite to a shell never meets them.
      { source: `/:lang(${LANGS})`, destination: "/", permanent: true },
      {
        source: `/:lang(${LANGS})/:path*`,
        destination: "/:path*",
        permanent: true,
      },
      // Multiplayer was removed (#766): old Multiplayer, Versus and Arena links land on the hub.
      ...[
        "/multiplayer",
        "/versus",
        "/versus/:path*",
        "/arena",
        "/arena/:path*",
      ].map((source) => ({ source, destination: "/", permanent: true })),
      // Gauntlet and its leaderboards were removed (#767): old leaderboard links land on the ARCADE page.
      { source: "/leaderboard", destination: "/arcade", permanent: true },
      // Single player became ARCADE (#823): its doors page moved.
      { source: "/single-player", destination: "/arcade", permanent: true },
      // Each game moved to `/arcade/<slug>` (#894): Wordbies' page, and the game runner at `/play?game=<id>`.
      // The first rule a request matches wins, so `/play` with no or an unknown game lands on the ARCADE page.
      { source: "/wordbies", destination: "/arcade/wordbies", permanent: true },
      ...Object.entries(GAME_SLUGS).map(([game, slug]) => ({
        source: "/play",
        has: [{ type: "query" as const, key: "game", value: game }],
        destination: `/arcade/${slug}`,
        permanent: true,
      })),
      { source: "/play", destination: "/arcade", permanent: true },
      // The STUDY menu is gone (#1416): a link that picks a deck opens the options board on it, any other lands on the hub.
      ...["missed", "scene", "deck"].map((key) => ({
        source: "/study",
        has: [{ type: "query" as const, key }],
        destination: "/study/session",
        // Not cached by browsers, so `/study` can be a page again.
        permanent: false,
      })),
      { source: "/study", destination: "/", permanent: false },
    ];
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withSentryConfig(withNextIntl(nextConfig), {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Source maps are made and uploaded only with the token (production builds); they are deleted after upload, never served to players.
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  // No tracing or replay (ADR 0020), so their code stays out of the bundle.
  bundleSizeOptimizations: {
    excludeTracing: true,
    excludeReplayIframe: true,
    excludeReplayShadowDom: true,
    excludeReplayWorker: true,
    excludeDebugStatements: true,
  },
  silent: !process.env.CI,
  telemetry: false,
});
