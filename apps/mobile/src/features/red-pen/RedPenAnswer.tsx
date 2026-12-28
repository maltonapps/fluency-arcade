import type { RedPenState } from "@fluency-arcade/core/features/red-pen/redPenRun";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { FeedbackBand } from "@/features/duel/FeedbackBand";
import { ChoiceControls } from "@/game/minigames/shared/ChoiceControls";
import { useAnnounce } from "@/lib/useAnnounce";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useScreenSize } from "@/lib/useScreenSize";
import { useTablet } from "@/lib/useTablet";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

import { fixFit } from "./fixFit";

/** The row's padding each side, and the most HARD's options spread over. */
const PAD = 12;
const FIX_MAX = 640;

/** HARD's fix: the gap's three options in ALL GOOD's place, the one ringed on the board greyed. */
function FixOptions({
  state,
  row,
  onFix,
}: {
  state: RedPenState;
  row: number;
  onFix: (option: string) => void;
}) {
  const t = useTranslations();
  const { height, gap } = useAnswerSizes();
  const { fontScale } = useScreenSize();
  const { round, phase, outcome } = state;

  useAnnounce(t("redPen.fixAria"));

  return (
    <View
      role="group"
      aria-label={t("redPen.fixAria")}
      accessibilityLiveRegion="polite"
      style={{ width: row }}
    >
      <ChoiceControls
        round={round}
        phase={phase}
        outcome={outcome}
        onSubmit={onFix}
        barred={round.pen?.wrong?.filling}
        fit={fixFit(round.options ?? [], { row, gap, height, fontScale })}
      />
    </View>
  );
}

/**
 * The row under the board (#1453): ALL GOOD, only as wide as it needs
 * (greyed on EASY and before the first sentence), or HARD's three options
 * for the fix step in a row of the same height. The feedback band covers
 * the row after each outcome, never the sentence.
 */
export function RedPenAnswer({
  state,
  pack,
  onAllGood,
  onFix,
}: {
  state: RedPenState;
  pack: PackShell;
  onAllGood: () => void;
  onFix: (option: string) => void;
}) {
  const t = useTranslations();
  const tablet = useTablet();
  const { height } = useAnswerSizes();
  // The row's width once laid out: the options come long after.
  const [width, setWidth] = useState(0);
  const { phase, round, step } = state;
  const open =
    phase === "playing" && step === "spot" && round.pen?.allGood === true;
  const rowHeight = height + (tablet ? 24 : 20);

  return (
    <View
      style={[styles.answer, { height: rowHeight }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {step === "fix" && round.pen?.fix ? (
        <FixOptions
          state={state}
          row={Math.min(FIX_MAX, width - 2 * PAD)}
          onFix={onFix}
        />
      ) : (
        <PixelButton
          label={t("redPen.allGood")}
          onPress={onAllGood}
          silent
          disabled={!open}
          style={[styles.allGood, { height }, !open && styles.greyed]}
          labelStyle={!open && styles.greyedLabel}
        />
      )}
      <FeedbackBand
        state={state}
        pack={pack}
        cover={{ width, height: rowHeight - BORDER }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  answer: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: PAD,
    overflow: "hidden",
    backgroundColor: colors.strip,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
  allGood: {
    paddingHorizontal: 28,
    paddingVertical: 0,
    boxShadow: pixelShadow(4, colors.ink),
  },
  // Greyed where it stands, as the web's.
  greyed: {
    backgroundColor: colors.line,
    boxShadow: pixelShadow(4, colors.muted),
    opacity: 1,
  },
  greyedLabel: { color: colors.muted },
});
