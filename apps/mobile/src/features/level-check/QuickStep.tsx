import type { Round } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { colors, fonts } from "@/theme/theme";

import { levelStyles, useLevelWide, wideLevel } from "./levelStyles";
import { Meanings } from "./Meanings";

/**
 * The quick check (board Lv59BPhone, third screen): one of the words tapped
 * at a time with four meanings two by two, or on a desktop in a row with
 * their number keys. An answer moves straight on,
 * with no right or wrong shown, ignoring a double tap's second press on
 * the next word.
 */
export function QuickStep({
  pack,
  state,
  onAnswer,
}: {
  pack: LanguagePack;
  /** A level or topic quick check (#1039): its rounds and how many are answered. */
  state: { rounds: readonly Round[]; answered: number };
  onAnswer: (option: string) => void;
}) {
  const t = useTranslations();
  const wide = useLevelWide() !== null;
  const round = state.rounds.at(state.answered);
  const of = state.rounds.length;
  const counts = { n: state.answered + 1, of };

  return (
    <View style={[levelStyles.panel, wide && wideLevel.panel]}>
      <View style={levelStyles.panelHead}>
        <Text
          accessibilityRole="header"
          style={[levelStyles.heading, wide && wideLevel.heading]}
        >
          {t("levelCheck.quickHeading")}
        </Text>
        <Text style={styles.count}>{t("levelCheck.quickCount", counts)}</Text>
      </View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t("levelCheck.quickProgress", counts)}
        style={styles.steps}
      >
        {state.rounds.map((r, i) => (
          <View
            key={r.itemId}
            style={[
              styles.step,
              i < state.answered && styles.stepDone,
              i === state.answered && styles.stepNow,
            ]}
          />
        ))}
      </View>
      {round && (
        <View style={[styles.word, wide && styles.wideWord]}>
          <LangText
            t={round.prompt}
            style={[styles.target, wide && styles.wideTarget]}
          />
          <Text style={styles.wordLine}>{t("levelCheck.quickLine")}</Text>
        </View>
      )}
      {round && (
        <Meanings
          key={state.answered}
          options={round.options ?? []}
          lang={pack.meta.base}
          onAnswer={onAnswer}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  count: {
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.ink,
  },
  steps: { flexDirection: "row", gap: 4, height: 8 },
  step: { flex: 1, backgroundColor: colors.track },
  stepDone: { backgroundColor: colors.player },
  stepNow: { backgroundColor: colors.accent },
  word: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 18,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  target: { fontSize: 48, lineHeight: 56, color: colors.ink },
  wordLine: { fontFamily: fonts.words, fontSize: 15, color: colors.softInk },
  // A desktop's row of four, each with its key before it.
  wideWord: { paddingVertical: 26, paddingHorizontal: 16 },
  wideTarget: { fontSize: 64, lineHeight: 70.4 },
});
