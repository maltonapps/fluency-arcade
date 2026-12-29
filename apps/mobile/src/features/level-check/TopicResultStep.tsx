import type { TopicCheckState } from "@fluency-arcade/core/features/level-check/topicCheck";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { QuickRow, ResultRow, ResultRows } from "./BandRows";
import { levelStyles, useLevelWide, wideGo, wideLevel } from "./levelStyles";

/**
 * TOPICS YOU KNOW?'s end, in the result's style (#1039, the web's #996):
 * each topic band's score as the result lists the level bands, the topic
 * quick check's, the words saved, then START PLAYING, which saves them and
 * leaves.
 */
export function TopicResultStep({
  state,
  busy,
  onStart,
}: {
  state: Extract<TopicCheckState, { step: "result" }>;
  /** Saving and leaving: START PLAYING does nothing more. */
  busy: boolean;
  onStart: () => void;
}) {
  const t = useTranslations();
  const wide = useLevelWide();
  const go = useFirstFocus(useWide() !== null);

  return (
    <View
      style={[
        levelStyles.panel,
        levelStyles.resultPanel,
        wide && [wideLevel.panel, wideLevel.resultPanel],
      ]}
    >
      <Text
        accessibilityRole="header"
        style={[levelStyles.heading, wide && wideLevel.heading]}
      >
        {t("levelCheck.topicsResultHeading")}
      </Text>
      <ResultRows>
        {state.checked.map((b, i) => {
          const counts = { n: b.known.length, of: b.real };

          return (
            <ResultRow
              key={b.topic}
              dot={b.passed ? colors.player : colors.white}
              name={t(`topics.names.${b.topic}`)}
              stat={
                b.passed
                  ? t(
                      wide ? "levelCheck.passed" : "levelCheck.passedShort",
                      counts,
                    )
                  : t("levelCheck.notPassed", counts)
              }
              first={i === 0}
            />
          );
        })}
        {state.quick && <QuickRow quick={state.quick} />}
      </ResultRows>
      <Text style={[styles.saved, wide && styles.wideSaved]}>
        {t("levelCheck.saved", { n: state.saved.length })}
      </Text>
      <PixelButton
        ref={go}
        label={t("levelCheck.start")}
        disabled={busy}
        onPress={onStart}
        style={[levelStyles.go, wide && [wideGo(wide), wideLevel.goStart]]}
        labelStyle={levelStyles.goLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  saved: {
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    letterSpacing: 3,
    color: colors.ink,
  },
  wideSaved: { fontSize: 44, lineHeight: 44, letterSpacing: 4 },
});
