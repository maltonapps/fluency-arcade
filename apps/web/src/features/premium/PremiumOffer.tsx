"use client";

import {
  PREMIUM_PERIODS,
  type PremiumPeriod,
} from "@fluency-arcade/core/features/premium/premium";
import {
  planPrices,
  TRIAL_DAYS,
} from "@fluency-arcade/core/features/premium/premiumOffer";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { ToggleGroup } from "@fluency-arcade/web-ui/components/ui/ToggleGroup.tsx";

import p from "./premium.module.css";

/**
 * The two plans, YEARLY picked, over `action` (the gold button) and what the
 * picked one costs: with the free trial, or without once the account has had
 * it.
 */
export function PremiumOffer({
  trialUsed,
  action,
}: {
  trialUsed: boolean;
  action: ReactNode;
}) {
  const t = useTranslations("premium");
  const prices = planPrices(useLocale());
  const [period, setPeriod] = useState<PremiumPeriod>("yearly");

  return (
    <>
      <ToggleGroup
        label={t("plansAria")}
        options={PREMIUM_PERIODS}
        value={period}
        onValueChange={setPeriod}
        className={p.plans}
        optionClassName={() => p.plan}
        renderOption={(option) => (
          <>
            <span className={p.planName}>{t(option)}</span>
            <span className={p.planPrice}>{prices[option]}</span>
            <span className={p.planMonth}>
              {option === "yearly"
                ? t("perMonth", { price: prices.yearlyPerMonth })
                : t("aMonth")}
            </span>
            {option === "yearly" && (
              <span className={p.bestValue}>{t("bestValue")}</span>
            )}
          </>
        )}
      />
      {action}
      <p className={p.terms}>
        {t(`terms.${trialUsed ? "noTrial" : "trial"}.${period}`, {
          days: TRIAL_DAYS,
          price: prices[period],
        })}
      </p>
    </>
  );
}
