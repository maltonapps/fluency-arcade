import { isInterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";
import { MESSAGES } from "@fluency-arcade/core/i18n/messages";
import { notFound } from "next/navigation";
import { lang as shellLang } from "next/root-params";
import { getRequestConfig } from "next-intl/server";

import { INTL_TIME_ZONE } from "./interfaceLang";

/**
 * next-intl's request config (its documented setup for Cache Components).
 * Unless a language is asked for by name, the interface is in the page's
 * shell language, the `[lang]` root param: the chosen course's base language,
 * which `src/proxy.ts` rewrites every address to (ADR 0001, ADR 0037), so
 * each shell is prerendered in its language. The language step and `/learn`
 * ask for theirs by name, as do emails, route handlers and server actions,
 * which can't read root params.
 */
export default getRequestConfig(async ({ locale }) => {
  const lang = isInterfaceLang(locale) ? locale : await shellLang();

  if (!isInterfaceLang(lang)) {
    notFound();
  }

  return {
    locale: lang,
    messages: await MESSAGES[lang](),
    timeZone: INTL_TIME_ZONE,
  };
});
