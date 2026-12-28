import { env } from "cloudflare:workers";

import {
  type LearnCourse,
  learnLang,
} from "@fluency-arcade/web-ui/features/learn/learnPage.ts";
import type { PageMetadata, SeoCopy } from "@fluency-arcade/web-ui/lib/seo.ts";

import { pageText } from "../search/pageText";

/** What every Learn page's loader answers: its language with its text, its head tags, and where PLAY leads. */
export async function pageData(
  course: LearnCourse,
  metadata: (copy: SeoCopy) => PageMetadata,
) {
  return {
    ...(await pageText(learnLang(course), metadata)),
    appUrl: env.PLAY_URL,
  };
}
