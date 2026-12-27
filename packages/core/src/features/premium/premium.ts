/** What a premium subscription is paid by: the year or the month. */
export const PREMIUM_PERIODS = ["yearly", "monthly"] as const;
/** Where premium was bought: Apple's or Google's store in the app, or the website. */
export const PREMIUM_STORES = ["apple", "google", "web"] as const;

export type PremiumPeriod = (typeof PREMIUM_PERIODS)[number];
type PremiumStore = (typeof PREMIUM_STORES)[number];

/** The plan an account with premium is on. */
export type PremiumPlan = {
  period: PremiumPeriod;
  /** When it renews (on a free trial, when the first payment is taken) or, cancelled, ends: an ISO date and time. */
  until: string;
  store: PremiumStore;
  /** False once cancelled. */
  renews: boolean;
};

/**
 * What the server says of premium: whether it shows at all, and whether the
 * account has it. An account never has it while it isn't on sale. The rest
 * is optional, as a server older than the app doesn't send it.
 */
export type Premium = {
  onSale: boolean;
  premium: boolean;
  /** Whether the account has had its one free trial. */
  trialUsed?: boolean;
  /** Only with premium. */
  plan?: PremiumPlan;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object";

/** A plan as the server sent it; undefined for none, or one with a period, store or date this app doesn't know. */
function planFromJson(value: unknown): PremiumPlan | undefined {
  if (!isObject(value)) {
    return undefined;
  }

  const period = PREMIUM_PERIODS.find((p) => p === value.period);
  const store = PREMIUM_STORES.find((s) => s === value.store);
  const { until, renews } = value;

  if (
    !period ||
    !store ||
    typeof until !== "string" ||
    Number.isNaN(Date.parse(until)) ||
    typeof renews !== "boolean"
  ) {
    return undefined;
  }

  return { period, until, store, renews };
}

/**
 * The premium route's answer, as the mobile app reads it: null when it isn't
 * one. Only `onSale` and `premium` are needed; a field this app doesn't know
 * is left out.
 */
export function premiumFromJson(value: unknown): Premium | null {
  if (
    !isObject(value) ||
    typeof value.onSale !== "boolean" ||
    typeof value.premium !== "boolean"
  ) {
    return null;
  }

  const plan = planFromJson(value.plan);

  return {
    onSale: value.onSale,
    premium: value.premium,
    ...(typeof value.trialUsed === "boolean" && { trialUsed: value.trialUsed }),
    ...(plan && { plan }),
  };
}
