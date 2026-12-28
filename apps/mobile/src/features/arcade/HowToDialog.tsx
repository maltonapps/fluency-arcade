import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelDialog } from "@/components/ui/PixelDialog";
import { FindMyLevel } from "@/features/level-check/FindMyLevel";
import { colors, fonts } from "@/theme/theme";

/**
 * HOW TO PLAY for an arcade game, opened by its ? chip (#823): its steps,
 * numbered, then its rules and FIND MY LEVEL: every arcade game in the
 * app plays at a difficulty. × or the device's back closes it.
 */
export function HowToDialog({
  steps,
  rules,
  onClose,
}: {
  steps: readonly string[];
  rules: readonly string[];
  onClose: () => void;
}) {
  const t = useTranslations();

  return (
    <PixelDialog title={t("title.howTo")} wideWidth={640} onClose={onClose}>
      <ScrollView contentContainerStyle={styles.body}>
        {steps.map((step, i) => (
          <View key={step} style={styles.step}>
            <Text style={styles.n}>{i + 1}</Text>
            <Text style={styles.text}>{step}</Text>
          </View>
        ))}
        {rules.map((rule) => (
          <View key={rule} style={styles.rule}>
            <View style={styles.bullet} />
            <Text style={styles.text}>{rule}</Text>
          </View>
        ))}
        <FindMyLevel onOpen={onClose} />
      </ScrollView>
    </PixelDialog>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12, padding: 16 },
  step: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  n: {
    width: 28,
    height: 28,
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
    textAlign: "center",
    backgroundColor: colors.accent,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  rule: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  bullet: {
    width: 6,
    height: 6,
    marginTop: 9,
    backgroundColor: colors.softInk,
  },
  text: {
    flex: 1,
    fontFamily: fonts.words,
    fontSize: 16,
    lineHeight: 23,
    color: colors.ink,
  },
});
