import { FEATURE_ART } from "@fluency-arcade/core/features/premium/premiumArt";
import type { PremiumFeatureId } from "@fluency-arcade/core/features/premium/premiumFeatures";
import { type StyleProp, Text, View, type ViewStyle } from "react-native";
import { useTranslations } from "use-intl";

import { PremiumPicture } from "./PremiumPicture";
import { usePremiumLayout } from "./usePremiumLayout";

/** What premium has (the web's `PremiumList`): a line for each of `features`. */
export function PremiumList({
  features,
  style,
}: {
  features: readonly PremiumFeatureId[];
  style: StyleProp<ViewStyle>;
}) {
  const t = useTranslations("premium");
  const { styles, icon } = usePremiumLayout();

  return (
    <View
      accessibilityRole="list"
      accessibilityLabel={t("featuresAria")}
      style={[styles.board, styles.list, style]}
    >
      {features.map((id, i) => (
        <View
          key={id}
          accessible
          style={[styles.feature, i > 0 && styles.featureNext]}
        >
          <PremiumPicture rows={FEATURE_ART[id]} width={icon} />
          <View style={styles.featureText}>
            <Text style={styles.featureName}>{t(`features.${id}.name`)}</Text>
            <Text style={styles.featureBody}>{t(`features.${id}.body`)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}
