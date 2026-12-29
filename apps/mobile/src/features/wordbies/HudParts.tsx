import { WORDBIES } from "@fluency-arcade/core/config/game";
import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import { inDanger } from "@fluency-arcade/core/features/wordbies/wordbiesDanger";
import { waveSize } from "@fluency-arcade/core/features/wordbies/wordbiesWaves";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { useTranslations } from "use-intl";

import { HeartRow } from "@/components/ui/HeartRow";
import { colors } from "@/theme/theme";

/** Your hearts, the next to break beating while a Wordbie is close to Stik. */
export function WordbiesHearts({
  state,
  px,
  gap,
}: {
  state: WordbiesState;
  px: number | undefined;
  gap?: number;
}) {
  const t = useTranslations();
  const { hearts, hurtKey } = state;

  return (
    <HeartRow
      count={hearts}
      max={WORDBIES.hearts}
      px={px}
      gap={gap}
      breakingIndex={hurtKey ? hearts : null}
      fxKey={hurtKey}
      pulseIndex={inDanger(state) ? hearts - 1 : null}
      label={t("heartsAria", {
        who: t("you"),
        n: hearts,
        max: WORDBIES.hearts,
      })}
    />
  );
}

/** The wave's Wordbies knocked out so far, a chunk each. */
export function WaveBar({
  state: { wave, knocked },
  style,
}: {
  state: WordbiesState;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTranslations();
  const size = waveSize(wave);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t("wordbies.waveBarAria", { n: knocked, max: size })}
      accessibilityValue={{ min: 0, max: size, now: knocked }}
      style={[styles.bar, style]}
    >
      {/* Index keys: the chunks are fixed while a wave is on. */}
      {Array.from({ length: size }, (_, i) => (
        <View key={i} style={[styles.chunk, i < knocked && styles.chunkOn]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", gap: 4, height: 6 },
  chunk: { flex: 1, backgroundColor: colors.track },
  chunkOn: { backgroundColor: colors.accent },
});
