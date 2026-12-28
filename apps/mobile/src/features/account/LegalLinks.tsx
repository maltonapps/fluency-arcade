import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { TextLink } from "@/components/ui/TextLink";
import { colors } from "@/theme/theme";

/** The quiet Privacy, Terms and Credits links at the foot of the hub and the language step on a desktop, as on the website. */
export function LegalLinks() {
  const t = useTranslations();
  const look = { labelStyle: styles.label, hoverStyle: styles.hover };

  return (
    <View
      role="navigation"
      accessibilityLabel={t("legal.linksLabel")}
      style={styles.links}
    >
      <TextLink label={t("legal.privacyLink")} path="/privacy" {...look} />
      <TextLink label={t("legal.termsLink")} path="/terms" {...look} />
      <TextLink label={t("legal.creditsLink")} path="/credits" {...look} />
    </View>
  );
}

const styles = StyleSheet.create({
  // As tall as the website's links; their own room to press reaches past it.
  links: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 20,
  },
  label: { fontSize: 14, color: colors.line },
  hover: { color: colors.board },
});
