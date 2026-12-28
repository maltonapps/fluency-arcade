import {
  PREMIUM_PERIODS,
  type PremiumPeriod,
} from "@fluency-arcade/core/features/premium/premium";
import {
  planPrices,
  TRIAL_DAYS,
} from "@fluency-arcade/core/features/premium/premiumOffer";
import { type ComponentRef, useRef, useState } from "react";
import { Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useArrowFocus } from "@/lib/useArrowFocus";

import { PlanTile } from "./PlanTile";
import { usePremiumLayout } from "./usePremiumLayout";

/**
 * The two plans, YEARLY picked, over the gold button and what the picked one
 * costs (the web's `PremiumOffer`): with the free trial, or without once the
 * account has had it. The button starts nothing until buying is built (#1437).
 */
export function PremiumOffer({ trialUsed }: { trialUsed: boolean }) {
  const t = useTranslations("premium");
  const prices = planPrices(useLocale());
  const { styles, beside } = usePremiumLayout();
  const plans = useRef<ComponentRef<typeof View>>(null);
  const [period, setPeriod] = useState<PremiumPeriod>("yearly");

  useArrowFocus(plans);

  return (
    <>
      <View
        ref={plans}
        accessibilityRole="radiogroup"
        accessibilityLabel={t("plansAria")}
        style={[styles.plans, beside && styles.plansStacked]}
      >
        {PREMIUM_PERIODS.map((option) => (
          <PlanTile
            key={option}
            period={option}
            on={option === period}
            onPick={setPeriod}
          />
        ))}
      </View>
      <PixelButton
        label={trialUsed ? t("getPremium") : t("tryFree", { days: TRIAL_DAYS })}
        onPress={() => undefined}
        style={styles.action}
        labelStyle={styles.actionLabel}
      />
      <Text
        // Never one word alone on a second line.
        textBreakStrategy="balanced"
        lineBreakStrategyIOS="push-out"
        style={styles.terms}
      >
        {t(`terms.${trialUsed ? "noTrial" : "trial"}.${period}`, {
          days: TRIAL_DAYS,
          price: prices[period],
        })}
      </Text>
    </>
  );
}
