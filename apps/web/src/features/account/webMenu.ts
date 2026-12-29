import Link from "next/link";

import type { MenuSite } from "@fluency-arcade/web-ui/features/account/accountSite.ts";

/** Where this site's account menu leads. */
export const webMenu: MenuSite = {
  Link,
  dailyHref: "/daily",
  languageHref: "/language",
  accountHref: "/account",
};
