import { siteBack } from "@fluency-arcade/core/features/premium/premiumBack";

import { SITE_URL } from "@/config/addresses";

/** BACK to the website's page the address names (`?from=`); undefined when it names none, so BACK stays in the app. */
export function toSite(from: string | undefined): (() => void) | undefined {
  const page = siteBack(from, SITE_URL);

  return page === null ? undefined : () => window.location.assign(page);
}
