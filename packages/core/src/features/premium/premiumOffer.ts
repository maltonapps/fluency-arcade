import type { InterfaceLang } from "../../i18n/interfaceLangs.ts";
import type { PremiumPeriod } from "./premium.ts";

/** What premium costs, in US dollars, until the stores' own prices and currencies replace it (#1437). */
const PRICES = {
  yearly: 29.99,
  monthly: 4.99,
} as const satisfies Record<PremiumPeriod, number>;

/** How long the free trial lasts, on both plans. */
export const TRIAL_DAYS = 7;

/** The two plans' prices, and what the year comes to a month, written `lang`'s way. */
export function planPrices(lang: InterfaceLang) {
  const format = new Intl.NumberFormat(lang, {
    style: "currency",
    currency: "USD",
    currencyDisplay: "narrowSymbol",
  });

  return {
    yearly: format.format(PRICES.yearly),
    yearlyPerMonth: format.format(PRICES.yearly / 12),
    monthly: format.format(PRICES.monthly),
  };
}

/** The day a plan renews or ends, in `lang`: the player's own day, or that of `timeZone`. */
export const planDateText = (
  until: string,
  lang: InterfaceLang,
  timeZone?: string,
) =>
  new Intl.DateTimeFormat(lang, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  }).format(new Date(until));
