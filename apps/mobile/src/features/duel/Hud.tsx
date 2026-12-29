import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { ReactNode } from "react";
import { StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { HeartRow } from "@/components/ui/HeartRow";
import { Zoomed } from "@/components/Zoomed";
import { DailyProgress } from "@/features/daily/DailySquares";
import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts, PHONE_HEART_PX } from "@/theme/theme";

import { useBoardStyles } from "./boardStyles";
import { HudRow } from "./DuelFrame";
import { HudScore } from "./HudScore";
import { StageProgress } from "./StageProgress";

/** One pixel of a heart, and the gap between two. */
const DESKTOP_HEART = { px: 5, gap: 4 };

/**
 * Top of the board, in the frame's HUD row between BACK and sound: your
 * hearts (YOU named only on a tablet), the score, and stage progress underneath (a
 * daily challenge's squares, or `progress`, instead). An `arcade` game with
 * a scene (Ticket office, Dance-off) has no stage bar: its stage is named
 * over the score, and nor has Matching pairs on a desktop, whose fuse is
 * there. A game with `combo` (Ticket office) has its combo beside
 * the score, its points shown in the scene.
 */
export function Hud({
  state,
  progress,
  arcade = false,
  combo = false,
}: {
  state: DuelState;
  /** In the stage bar's place: a story game's line squares, a training's set. */
  progress?: ReactNode;
  arcade?: boolean;
  combo?: boolean;
}) {
  const t = useTranslations();
  const tablet = useTablet();
  const wide = useWide();
  const board = useBoardStyles();
  const { hearts, maxHearts, hurtKey } = state;
  const heartPx = wide
    ? // One size at every step, as the website's.
      DESKTOP_HEART.px / wide.s
    : tablet
      ? undefined
      : PHONE_HEART_PX;
  const daily = state.dailyTotal != null;
  const heartless = daily || state.training != null;

  return (
    <Zoomed>
      <HudRow>
        {/* A daily challenge and a training have no hearts of yours (round 45, option A): on a desktop their name stands there. */}
        {heartless ? (
          board && (
            <Text style={[styles.you, board.you]}>
              {t(daily ? "daily.tag" : "training.title")}
            </Text>
          )
        ) : (
          <>
            {tablet && <Text style={[styles.you, board?.you]}>{t("you")}</Text>}
            <HeartRow
              count={hearts.you}
              max={maxHearts}
              px={heartPx}
              gap={wide ? DESKTOP_HEART.gap : undefined}
              // The heart that just broke is the first empty one of your row.
              breakingIndex={hurtKey ? hearts.you : null}
              fxKey={hurtKey}
              label={t("heartsAria", {
                who: t("you"),
                n: hearts.you,
                max: maxHearts,
              })}
            />
          </>
        )}
        <HudScore state={state} arcade={arcade} combo={combo} />
      </HudRow>
      {!arcade &&
        (progress ??
          (daily ? (
            <DailyProgress state={state} />
          ) : (
            !(wide && state.round.board) && <StageProgress state={state} />
          )))}
    </Zoomed>
  );
}

const styles = StyleSheet.create({
  you: {
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 1,
    color: colors.playerInk,
  },
});
