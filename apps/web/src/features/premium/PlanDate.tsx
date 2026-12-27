"use client";

import { planDateText } from "@fluency-arcade/core/features/premium/premiumOffer";
import { useLocale } from "next-intl";
import { useSyncExternalStore } from "react";

const stay = () => () => {};

/** The day a plan renews or ends, by the player's calendar: the server's (UTC) for the first render, then the browser's. */
export function PlanDate({ until }: { until: string }) {
  const lang = useLocale();
  const inBrowser = useSyncExternalStore(
    stay,
    () => true,
    () => false,
  );

  return planDateText(until, lang, inBrowser ? undefined : "UTC");
}
