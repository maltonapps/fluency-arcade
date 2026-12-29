import {
  isUnsaved,
  type SavedGame,
} from "@fluency-arcade/core/features/duel/gameSave";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

/** Under a game over's result when the game wasn't saved: says so, with TRY AGAIN (#1396). */
export function NotSaved({
  save,
  onRetry,
  start = false,
}: {
  save: SavedGame["save"];
  onRetry: () => void;
  /** Set from the left, in a desktop's row (`ScoreRow`). */
  start?: boolean;
}) {
  const t = useTranslations();
  const wide = useWide();

  return (
    isUnsaved({ save }) && (
      <View style={[styles.row, start && styles.start]}>
        <Text style={[styles.text, wide && styles.wideText]}>
          {t("gameNotSaved")}
        </Text>
        <PixelButton
          variant="quiet"
          label={t("wordbook.retry")}
          disabled={save === "retrying"}
          onPress={onRetry}
          // One height at every step, as the website's.
          style={[styles.retry, wide && { minHeight: 44 / wide.s }]}
          labelStyle={styles.retryLabel}
        />
      </View>
    )
  );
}

const styles = StyleSheet.create({
  // On a narrow phone TRY AGAIN wraps onto a line of its own.
  row: {
    alignSelf: "stretch",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    columnGap: 12,
    rowGap: 8,
    marginTop: 4,
  },
  start: { justifyContent: "flex-start" },
  text: {
    flexShrink: 1,
    fontFamily: fonts.words,
    fontSize: 16,
    lineHeight: 22,
    color: colors.wrongInk,
    textAlign: "center",
  },
  wideText: { fontSize: 18 },
  retry: { minHeight: 48, borderColor: colors.ink },
  retryLabel: { color: colors.ink },
});
