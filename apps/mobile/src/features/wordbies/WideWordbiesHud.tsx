import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import { padScore } from "@fluency-arcade/core/game/duel";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Zoomed } from "@/components/Zoomed";
import { useBoardStyles } from "@/features/duel/boardStyles";
import { HudRow } from "@/features/duel/DuelFrame";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { WaveBar, WordbiesHearts } from "./HudParts";

/** One pixel of a heart, the same at every step, and the gap between two, as the question board's (`Hud`). */
const HEART = { px: 5, gap: 4 };

/** A desktop's HUD, as the website's: YOU and your hearts at the left; at the right the wave and the account's best over the score, with the combo beside it while it can still grow. BACK and sound are in the bar above the board. */
export function WideWordbiesHud({ state }: { state: WordbiesState }) {
  const t = useTranslations();
  const { s = 1 } = useWide() ?? {};
  const board = useBoardStyles();
  const { wave, best, score, clockAt, comboUntil } = state;
  const name = t("wordbies.wave", { n: wave });
  const combo = clockAt < comboUntil ? state.combo : 0;

  return (
    <Zoomed>
      <HudRow>
        <Text style={[styles.you, board?.you]}>{t("you")}</Text>
        <WordbiesHearts state={state} px={HEART.px / s} gap={HEART.gap} />
        <View style={styles.scoreBox}>
          <Text
            accessibilityLabel={best == null ? name : undefined}
            numberOfLines={1}
            style={[styles.best, board?.best]}
          >
            {name}
            {/* Its room is held until it is read, so WAVE stays put. */}
            <Text style={best == null && styles.unread}>
              {` · ${t("best", { score: padScore(best ?? 0) })}`}
            </Text>
          </Text>
          <View style={styles.scoreRow}>
            {combo > 1 && (
              <Text
                accessibilityRole="image"
                accessibilityLabel={t("arcade.comboAria", { n: combo })}
                style={styles.combo}
              >
                {t("arcade.combo", { n: combo })}
              </Text>
            )}
            <Text
              accessibilityRole="image"
              accessibilityLabel={`${t("score")} ${score}`}
              style={[styles.score, board?.score]}
            >
              {padScore(score)}
            </Text>
          </View>
        </View>
      </HudRow>
      <WaveBar state={state} />
    </Zoomed>
  );
}

const styles = StyleSheet.create({
  you: {
    fontFamily: fonts.pixelBold,
    letterSpacing: 1,
    color: colors.playerInk,
  },
  scoreBox: { alignItems: "flex-end", marginLeft: "auto" },
  best: { fontFamily: fonts.pixel, color: colors.muted },
  // Not read yet: in the board's colour, as text inside text takes no opacity.
  unread: { color: colors.board },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  combo: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.accent,
  },
  score: {
    fontFamily: fonts.pixelBold,
    fontVariant: ["tabular-nums"],
    color: colors.ink,
  },
});
