import type { RedPenState } from "@fluency-arcade/core/features/red-pen/redPenRun";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { KeyTag } from "@/components/ui/KeyTag";
import { PixelButton } from "@/components/ui/PixelButton";
import { Zoomed } from "@/components/Zoomed";
import { FeedbackBand } from "@/features/duel/FeedbackBand";
import { ChoiceControls } from "@/game/minigames/shared/ChoiceControls";
import { useAnnounce } from "@/lib/useAnnounce";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useKey } from "@/lib/useKey";
import { useScreenSize } from "@/lib/useScreenSize";
import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";
import { boardRoom } from "@/lib/wideSize";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

import { fixFit, wideFixFit } from "./fixFit";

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
  const wide = useWide();
  const { fontScale } = useScreenSize();
  const { round, phase, outcome } = state;

  const fit = wide
    ? wideFixFit(round.options ?? [], row, wide.s)
    : fixFit(round.options ?? [], { row, gap, height, fontScale });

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
        fit={fit}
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
  const wide = useWide();
  // Its sizes are at the window's step; the website's that don't grow with it are over `s`.
  const s = wide?.s ?? 1;
  const { height } = useAnswerSizes();
  // The row's width once laid out: the options come long after.
  const [measured, setWidth] = useState(0);
  const { phase, round, step } = state;
  const open =
    phase === "playing" && step === "spot" && round.pen?.allGood === true;
  const width = wide ? boardRoom(wide) : measured;
  const rowHeight = height + (tablet ? 24 : 20) / s;

  useKey("0", onAllGood, open && wide !== null);

  return (
    <Zoomed>
      <View
        style={[styles.answer, { height: rowHeight }]}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        {step === "fix" && round.pen?.fix ? (
          <FixOptions
            state={state}
            row={Math.min(FIX_MAX / s, width - 2 * PAD)}
            onFix={onFix}
          />
        ) : (
          <View>
            <PixelButton
              label={t("redPen.allGood")}
              onPress={onAllGood}
              silent
              disabled={!open}
              style={[
                styles.allGood,
                { height, paddingHorizontal: 28 / s },
                !open && styles.greyed,
              ]}
              labelStyle={[{ fontSize: 22 / s }, !open && styles.greyedLabel]}
            />
            {wide && <KeyTag name="0" offset={6} />}
          </View>
        )}
        <FeedbackBand
          state={state}
          pack={pack}
          cover={{ width, height: rowHeight - BORDER, low: true }}
        />
      </View>
    </Zoomed>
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
