import { GAME_NAME } from "@fluency-arcade/core/config/game";
import type { InterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";
import { coursesFor } from "@fluency-arcade/core/packs/index";
import { isProductionSite } from "@fluency-arcade/server/config/deployment";
import { getLocale, getTranslations } from "next-intl/server";

import { operatorFrom } from "@fluency-arcade/web-ui/features/legal/operator.ts";
import { seoCopy } from "@fluency-arcade/web-ui/lib/seo.ts";

import "server-only";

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
