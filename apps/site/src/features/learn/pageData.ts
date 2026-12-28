import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { MESSAGES } from "@fluency-arcade/core/i18n/messages";
import { coursesFor } from "@fluency-arcade/core/packs/index";
import {
  type LearnCourse,
  learnLang,
} from "@fluency-arcade/web-ui/features/learn/learnPage.ts";
import {
  type PageMetadata,
  type SeoCopy,
  seoCopy,
} from "@fluency-arcade/web-ui/lib/seo.ts";
import { env } from "cloudflare:workers";
import { createTranslator } from "use-intl";

import { headTags } from "../search/headTags";

/** What every Learn page's loader answers: its language with its text, its head tags, and where PLAY leads. */
export async function pageData(
  course: LearnCourse,
  metadata: (copy: SeoCopy) => PageMetadata,
) {
  const lang = learnLang(course);
  const messages = await MESSAGES[lang]();
  const copy = seoCopy(
    GAME_NAME,
    coursesFor(lang).map((p) => p.target.name),
    { t: createTranslator({ locale: lang, messages }), locale: lang },
  );

  return {
    lang,
    messages,
    appUrl: env.PLAY_URL,
    head: headTags(metadata(copy), {
      siteName: GAME_NAME,
      siteUrl: env.SITE_URL,
    }),
  };
}
