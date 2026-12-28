import { premiumHref } from "@fluency-arcade/core/features/premium/premiumBack";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import type { ProgressSite } from "@fluency-arcade/web-ui/features/progress-page/progressSite.ts";

import { practiceHref } from "./practiceHref";
import { SwitchLink } from "./SwitchLink";

/** This site's parts of the Progress page, in the page's shell language. */
export async function webProgress(): Promise<ProgressSite> {
  return {
    lang: await getLocale(),
    t: await getTranslations(),
    Link,
    SwitchLink,
    practiceHref,
    premiumHref,
  };
}
