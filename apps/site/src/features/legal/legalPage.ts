import { DEFAULT_INTERFACE_LANG } from "@fluency-arcade/core/i18n/interfaceLangs";

import { indexedMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";

import { pageText } from "../search/pageText";

export type LegalPage = "privacy" | "terms" | "credits";

/** What a legal page's loader answers. A page outside a course: always in the default interface language, whoever asks. */
export const legalPage = (page: LegalPage) =>
  pageText(DEFAULT_INTERFACE_LANG, (copy, t) =>
    indexedMetadata(copy, `/${page}`, t(`legal.${page}Title`)),
  );
