import type { InterfaceLang } from "../../i18n/interfaceLangs.ts";
import type { PremiumPeriod } from "./premium.ts";

/** What premium costs, in US dollars, until the stores' own prices and currencies replace it (#1437). */
const PRICES = {
  yearly: 29.99,
  monthly: 4.99,
} as const satisfies Record<PremiumPeriod, number>;

/** How long the free trial lasts, on both plans. */
export const TRIAL_DAYS = 7;

/** The dollar sign as each language tells it from other dollars; the players see a plain $. */
const DOLLAR = /US\$|\$US|USD/;

/** The two plans' prices, and what the year comes to a month, written `lang`'s way. */
export function planPrices(lang: InterfaceLang) {
  const format = new Intl.NumberFormat(lang, {
    style: "currency",
    currency: "USD",
  });
  const written = (price: number) => format.format(price).replace(DOLLAR, "$");

  return {
    yearly: written(PRICES.yearly),
    yearlyPerMonth: written(PRICES.yearly / 12),
    monthly: written(PRICES.monthly),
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
