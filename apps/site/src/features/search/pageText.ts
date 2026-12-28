import { GAME_NAME } from "@fluency-arcade/core/config/game";
import type { InterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";
import { MESSAGES } from "@fluency-arcade/core/i18n/messages";
import { coursesFor } from "@fluency-arcade/core/packs/index";
import { env } from "cloudflare:workers";
import { createTranslator } from "use-intl";

import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";
import {
  type PageMetadata,
  type SeoCopy,
  seoCopy,
} from "@fluency-arcade/web-ui/lib/seo.ts";

import { headTags } from "./headTags";

/** What every page's loader answers: its language with its text, and its head tags. */
export async function pageText(
  lang: InterfaceLang,
  metadata: (copy: SeoCopy, t: Translator) => PageMetadata,
) {
  const messages = await MESSAGES[lang]();
  const t = createTranslator({ locale: lang, messages });
  const copy = seoCopy(
    GAME_NAME,
    coursesFor(lang).map((p) => p.target.name),
    { t, locale: lang },
  );

  return {
    lang,
    messages,
    head: headTags(metadata(copy, t), {
      siteName: GAME_NAME,
      siteUrl: env.SITE_URL,
      shareImage: `/share/${lang}.png`,
    }),
  };
}
