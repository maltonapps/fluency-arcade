import type { PremiumPeriod } from "@fluency-arcade/core/features/premium/premium";
import { planPrices } from "@fluency-arcade/core/features/premium/premiumOffer";
import { Pressable, Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { usePlaySound } from "@/features/sound/usePlaySound";

import { usePremiumLayout } from "./usePremiumLayout";

/** One of the two plans to pick: its name, its price and what that is a month; YEARLY has the BEST VALUE badge. */
export function PlanTile({
  period,
  on,
  onPick,
}: {
  period: PremiumPeriod;
  on: boolean;
  onPick: (period: PremiumPeriod) => void;
}) {
  const t = useTranslations("premium");
  const prices = planPrices(useLocale());
  const { styles, beside } = usePremiumLayout();
  const playSound = usePlaySound();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      onPress={() => {
        if (!on) {
          playSound("toggle");
        }

        onPick(period);
      }}
      style={[
        styles.plan,
        // Side by side, the two share the row.
        !beside && styles.planBeside,
        on && styles.planOn,
      ]}
    >
      <Text style={styles.planName}>{t(period)}</Text>
      {/* A price too long for the tile is set smaller, never broken. */}
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.planPrice}>
        {prices[period]}
      </Text>
      <Text style={styles.planMonth}>
        {period === "yearly"
          ? t("perMonth", { price: prices.yearlyPerMonth })
          : t("aMonth")}
      </Text>
      {period === "yearly" && (
        <View style={styles.bestValue}>
          {/* One line, or it would cover the plan's name. */}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.bestValueText}
          >
            {t("bestValue")}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
