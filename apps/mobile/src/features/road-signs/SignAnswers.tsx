import { FUSE_SEGMENTS } from "@fluency-arcade/core/config/game";
import { ROAD_SIGNS } from "@fluency-arcade/core/config/roadSigns";
import type { RoadSignsState } from "@fluency-arcade/core/features/road-signs/roadSigns";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Zoomed } from "@/components/Zoomed";
import { FuseBar } from "@/features/duel/FuseBar";
import { ChoiceControls } from "@/game/minigames/shared/ChoiceControls";
import { choiceFit, WIDE_PICK } from "@/game/minigames/shared/choiceFit";
import { groupProps } from "@/lib/ariaProps";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useScreenSize } from "@/lib/useScreenSize";
import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";
import { boardRoom } from "@/lib/wideSize";
import { BORDER, colors, fonts } from "@/theme/theme";

/**
 * The four answers under the scene (#1318): in place from the start, blank
 * and disabled while a sign is up, then the meanings to pick from, with the
 * answer time over them. On HARD a tag names the sign being answered, 1ST
 * then 2ND, its room kept so nothing moves.
 */
export function SignAnswers({
  state,
  fuseLit,
  onPick,
}: {
  state: RoadSignsState;
  fuseLit: number;
  onPick: (option: string) => void;
}) {
  const t = useTranslations();
  const tablet = useTablet();
  const wide = useWide();
  const { height, gap } = useAnswerSizes();
  const { fontScale } = useScreenSize();
  // The row's width once laid out: the answers are blank until long after.
  const [measured, setRow] = useState(0);
  const { phase, step, turn, outcome, round, difficulty } = state;
  const signUp = phase === "playing" && step === "sign";
  const answering = phase === "playing" && step === "answer";
  // Which sign the answers are for: shown from when they fill until the next sign rides in.
  const tagged = answering || phase === "resolving";
  const across = tablet ? 4 : 2;
  const side = wide?.low ? 12 : 20;
  const row = wide ? boardRoom(wide) - 2 * side : measured;

  return (
    <Zoomed>
      <View style={[styles.answers, tablet && { paddingHorizontal: side }]}>
        <View style={styles.clock}>
          {ROAD_SIGNS.signs[difficulty] > 1 && (
            <Text
              aria-hidden={!tagged}
              style={[styles.tag, !tagged && styles.tagOff]}
            >
              {turn === 0 ? t("roadSigns.first") : t("roadSigns.second")}
            </Text>
          )}
          <FuseBar
            lit={answering ? fuseLit : FUSE_SEGMENTS}
            style={[styles.fuse, !answering && styles.fuseIdle]}
          />
        </View>
        <View
          {...groupProps(t("roadSigns.answersAria"))}
          onLayout={(e) => setRow(e.nativeEvent.layout.width)}
        >
          <ChoiceControls
            round={round}
            // While a sign is up the row is as before the first round: blank and disabled.
            phase={signUp ? "countdown" : phase}
            outcome={outcome}
            onSubmit={onPick}
            across={tablet}
            fit={choiceFit(round.options, {
              width: (row - (across - 1) * gap) / across,
              height,
              fontScale,
              look: wide ? WIDE_PICK : undefined,
            })}
          />
        </View>
      </View>
    </Zoomed>
  );
}

const styles = StyleSheet.create({
  answers: {
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 14,
    backgroundColor: colors.strip,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
  clock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 22,
  },
  fuse: { flexShrink: 1, maxWidth: 360, marginTop: 0 },
  fuseIdle: { opacity: 0.45 },
  tag: {
    paddingHorizontal: 8,
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 1,
    color: colors.board,
    backgroundColor: colors.ink,
  },
  tagOff: { opacity: 0 },
});
