import { practiceMinutes } from "@fluency-arcade/core/features/wordbook/dueToday";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { PixelButton } from "@/components/ui/PixelButton";
import { onePress } from "@/lib/onePress";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { PLAY_ROWS } from "./boardArt";

/**
 * YOUR SESSION's foot (#1415): about how many minutes at the account's
 * average answer time (`answerMs`; null when unknown) beside START as STUDY
 * N, greyed while a deal is out or the deck is empty.
 */
export function SessionGo({
  size,
  empty,
  answerMs,
  busy,
  panel,
  onStart,
}: {
  size: number;
  empty: boolean;
  answerMs: number | null;
  busy: boolean;
  /** On a tablet's white panel, not the dark grid. */
  panel: boolean;
  onStart: () => void;
}) {
  const t = useTranslations();

  return (
    <GoRow
      panel={panel}
      minutes={
        answerMs !== null &&
        !empty &&
        t("study.board.minutes", { min: practiceMinutes(size, answerMs) })
      }
      label={
        empty ? t("study.board.nothing") : t("study.studyCount", { n: size })
      }
      off={empty || busy}
      play={!empty}
      onStart={onStart}
    />
  );
}

/** The foot's one line, START as wide as its text; shared with the skeleton. */
export function GoRow({
  panel,
  minutes,
  label,
  off,
  play,
  onStart,
}: {
  panel: boolean;
  minutes: ReactNode;
  label: string;
  off: boolean;
  play: boolean;
  onStart: () => void;
}) {
  const wide = useWide();

  return (
    <View
      style={[styles.go, wide && [styles.wideGo, { minHeight: 56 / wide.s }]]}
    >
      <Text
        style={[
          styles.minutes,
          panel && styles.minutesOnBoard,
          wide && styles.wideMinutes,
        ]}
      >
        {minutes}
      </Text>
      <PixelButton
        label={label}
        icon={play && <PixelArt rows={PLAY_ROWS} px={2} color={colors.ink} />}
        disabled={off}
        onPress={onePress(onStart)}
        style={[
          styles.start,
          wide && [styles.wideStart, { minHeight: 48 / wide.s }],
          wide && !play && styles.nothing,
        ]}
        labelStyle={[styles.startLabel, wide && !play && styles.nothingLabel]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  go: { flexDirection: "row", alignItems: "center", gap: 12 },
  minutes: {
    flex: 1,
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.line,
  },
  minutesOnBoard: { color: colors.softInk },
  start: { minHeight: 48, gap: 10, marginRight: 4 },
  startLabel: { fontSize: 16, letterSpacing: 2 },
  wideGo: { gap: 16 },
  wideMinutes: { fontSize: 13, color: colors.muted },
  wideStart: {
    gap: 12,
    marginRight: 0,
    paddingHorizontal: 20,
    paddingVertical: 0,
  },
  // With nothing to deal, a switched-off card's look.
  nothing: {
    backgroundColor: colors.track,
    borderColor: colors.trackEdge,
    borderStyle: "dashed",
    boxShadow: "none",
    opacity: 1,
  },
  nothingLabel: { color: colors.muted },
});
