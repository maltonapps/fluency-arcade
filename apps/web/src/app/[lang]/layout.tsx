import { GAME_NAME } from "@fluency-arcade/core/config/game";
import {
  INTERFACE_LANG_CODES,
  type InterfaceLang,
  interfaceLangInfo,
} from "@fluency-arcade/core/i18n/interfaceLangs";
import { siteUrl } from "@fluency-arcade/server/config/deployment";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";

import { QueryProvider } from "@/components/QueryProvider";
import { siteCopy } from "@/config/site";
import { fill } from "@/fonts/fill";
import { pixel } from "@/fonts/pixel";
import { words } from "@/fonts/words";

import { SHARE_CARD } from "@fluency-arcade/web-ui/lib/seo.ts";

import "@fluency-arcade/web-ui/globals.css";

/**
 * The defaults every page builds on. Canonical and `og:url` are set per
 * indexed page (`indexedMetadata`), so a noindex page never points at another.
 */
export async function generateMetadata(): Promise<Metadata> {
  const copy = await siteCopy();

  return {
    metadataBase: siteUrl(),
    title: { default: copy.homeTitle, template: `%s · ${GAME_NAME}` },
    description: copy.descriptions["/"],
    openGraph: {
      type: "website",
      siteName: GAME_NAME,
      title: copy.homeTitle,
      description: copy.descriptions["/"],
    },
    twitter: {
      card: "summary_large_image",
      title: copy.homeTitle,
      description: copy.descriptions["/"],
      images: [{ ...SHARE_CARD, alt: copy.cardAlt }],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Android Chrome shrinks the page for the keyboard; iOS ignores this (see useViewportHeight).
  interactiveWidget: "resizes-content",
  themeColor: "#2A2440",
};

/**
 * One prerendered shell per interface language: `src/proxy.ts` rewrites
 * each address to its course's base language (ADR 0037), so the whole page
 * is in that language from its first paint.
 */
export function generateStaticParams(): { lang: InterfaceLang }[] {
  return INTERFACE_LANG_CODES.map((lang) => ({ lang }));
}

/** The page in its shell language, the `[lang]` root param, which next-intl's request config reads. */
export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const lang = await getLocale();
  const { dir, wordBreak } = interfaceLangInfo(lang);

  return (
    <html
      lang={lang}
      dir={dir}
      style={{ wordBreak }}
      className={`${pixel.variable} ${fill.variable} ${words.variable}`}
    >
      <body>
        <NextIntlClientProvider>
          <QueryProvider>{children}</QueryProvider>
        </NextIntlClientProvider>
        {/* Real players' web vitals and page views, cookieless (ADR 0020). */}
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
