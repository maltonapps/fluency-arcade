import type { PremiumPlan } from "@fluency-arcade/core/features/premium/premium";
import { CROWN_ART } from "@fluency-arcade/core/features/premium/premiumArt";
import {
  planDateText,
  planPrices,
} from "@fluency-arcade/core/features/premium/premiumOffer";
import { Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { accountStyles } from "@/features/account/accountStyles";
import { SLOP_44 } from "@/lib/tapSlop";

import { PremiumPicture } from "./PremiumPicture";
import { usePremiumLayout } from "./usePremiumLayout";

/** The plan, its price, the day it renews (or, cancelled, ends) and where it was bought. */
function PlanRows({ plan }: { plan: PremiumPlan }) {
  const t = useTranslations("premium");
  const lang = useLocale();
  const { styles } = usePremiumLayout();
  const rows = [
    { name: t("title"), value: t(plan.period) },
    {
      name: t("price"),
      value: t(plan.period === "yearly" ? "perYear" : "perMonth", {
        price: planPrices(lang)[plan.period],
      }),
    },
    {
      name: t(plan.renews ? "renews" : "ends"),
      value: planDateText(plan.until, lang),
    },
    { name: t("paidThrough"), value: t(`stores.${plan.store}`) },
  ];

  return rows.map(({ name, value }) => (
    <View key={name} accessible style={styles.planRow}>
      <Text style={styles.planRowName}>{name}</Text>
      <Text style={styles.planRowValue}>{value}</Text>
    </View>
  ));
}

/**
 * YOUR PLAN, for an account with premium (the web's `YourPlan`). A server
 * that doesn't send the plan leaves its rows out. MANAGE does nothing until
 * buying is built (#1437).
 */
export function YourPlan({ plan }: { plan: PremiumPlan | undefined }) {
  const t = useTranslations("premium");
  const { styles, crown } = usePremiumLayout();

  return (
    <>
      <View style={styles.planTitle}>
        <PremiumPicture rows={CROWN_ART} width={crown} />
        <Text accessibilityRole="header" style={styles.planTitleText}>
          {t("yourPlan")}
        </Text>
      </View>
      {plan && <PlanRows plan={plan} />}
      <PixelButton
        variant="quiet"
        label={t("manage")}
        onPress={() => undefined}
        style={[accountStyles.outlined, styles.manage]}
        hoverStyle={accountStyles.outlinedHover}
        labelStyle={[accountStyles.outlinedLabel, styles.manageLabel]}
        hitSlop={SLOP_44}
      />
    </>
  );
}
