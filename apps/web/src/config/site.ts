import { GAME_NAME } from "@fluency-arcade/core/config/game";
import type { InterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";
import { coursesFor } from "@fluency-arcade/core/packs/index";
import { operatorFrom } from "@fluency-arcade/web-ui/features/legal/operator.ts";
import { seoCopy } from "@fluency-arcade/web-ui/lib/seo.ts";
import { getLocale, getTranslations } from "next-intl/server";

import "server-only";

/**
 * The site's production address, which canonical URLs, the sitemap and
 * robots.txt point at. Vercel sets `VERCEL_PROJECT_PRODUCTION_URL` on every
 * build (a host, no scheme), so a custom domain is picked up without a code
 * change; local builds fall back to the dev server.
 */
export function siteUrl(): URL {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

  return new URL(host ? `https://${host}` : "http://localhost:3000");
}

/** Whether this is the production deployment; previews and local builds must never be indexed. */
export const isProductionSite = () => process.env.VERCEL_ENV === "production";

/**
 * The SEO texts in `lang`, the page's shell language unless one is named (a
 * language page's, its course's base language; a file outside the pages'
 * root layout names one): the game's name and the target language of every
 * course learned from `lang`.
 */
export async function siteCopy(lang?: InterfaceLang) {
  const locale = lang ?? (await getLocale());

  return seoCopy(
    GAME_NAME,
    coursesFor(locale).map((p) => p.target.name),
    { t: await getTranslations({ locale }), locale },
  );
}

/** Who runs the site and how to reach them, as the Privacy Policy and Terms of Service name them. */
export const OPERATOR = operatorFrom(process.env, isProductionSite());
