import { CLOCK_ROWS } from "@fluency-arcade/core/config/pixelArt";
import {
  clockText,
  raceScore,
  type RaceState,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { CappedText } from "@/components/ui/CappedText";
import { PixelArt } from "@/components/ui/PixelArt";
import { HUD_FIXED, HudRow } from "@/features/duel/DuelFrame";
import { textScaleIn } from "@/lib/narrowText";
import { useScreenSize } from "@/lib/useScreenSize";
import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { CLOCK_PX, HUD_TYPE, raceHudLayout, WIDEST_WPM } from "./raceHudLayout";
import { WideRaceHud } from "./WideRaceHud";

interface RaceHudProps {
  state: RaceState;
  /** The clock's last tick, for the WPM over the run so far. */
  now: number;
  secondsSurvived: number;
}

/** The run's HUD, a desktop's or a phone's. */
export const RaceHud = (props: RaceHudProps) =>
  useWide() ? <WideRaceHud {...props} /> : <PhoneRaceHud {...props} />;

/** How far the HUD's text may grow, and its layout: a tablet's row always has room. */
function useHudLayout() {
  const t = useTranslations();
  const tablet = useTablet();
  const { width, fontScale } = useScreenSize();
  const maxScale = textScaleIn(width, HUD_FIXED);
  const layout = tablet
    ? { narrow: false, stacked: false }
    : raceHudLayout({
        room: width - HUD_FIXED,
        scale: Math.min(fontScale, maxScale),
        unit: t("race.wpm"),
        accuracy: t("race.accuracy", { n: 100 }),
        best: t("race.best", { n: WIDEST_WPM }),
      });

  return { maxScale, ...layout };
}

/**
 * The run's HUD, between BACK and sound (board Av61A): time survived (#923),
 * WPM so far and accuracy, then the account's best; smaller on a phone
 * (round 74's score, 26), with the best under the accuracy. Where the
 * widest figures wouldn't fit so (`raceHudLayout`), they are smaller
 * still, over the best on a line of its own, and a long unit goes under its
 * figure: the sound button stays clear and the bar keeps its height all run,
 * from before the best is read, which its room is held for (#1425).
 */
function PhoneRaceHud({ state, now, secondsSurvived }: RaceHudProps) {
  const t = useTranslations();
  const tablet = useTablet();
  const unit = t("race.wpm");
  const { wpm, accuracy } = raceScore(state, now);
  const { maxScale, narrow, stacked } = useHudLayout();
  const value = [
    styles.value,
    !tablet && styles.phoneValue,
    narrow && styles.narrowValue,
  ];
  const best = <BestLine best={state.best} maxScale={maxScale} />;

  return (
    <HudRow>
      <View style={styles.left}>
        <View style={[styles.stats, narrow && styles.narrowGap]}>
          <View
            accessible
            accessibilityRole="timer"
            accessibilityLabel={t("race.timeSurvivedAria", {
              n: secondsSurvived,
            })}
            style={[styles.stat, narrow && styles.narrowGap]}
          >
            <PixelArt rows={CLOCK_ROWS} px={CLOCK_PX} color={colors.ink} />
            <CappedText maxScale={maxScale} style={value}>
              {clockText(secondsSurvived)}
            </CappedText>
          </View>
          <View
            accessible
            accessibilityLabel={t("race.wpmAria", { n: wpm })}
            style={[
              styles.stat,
              narrow && styles.narrowGap,
              stacked && styles.stacked,
            ]}
          >
            <CappedText maxScale={maxScale} style={value}>
              {wpm}
            </CappedText>
            <CappedText maxScale={maxScale} style={styles.unit}>
              {unit}
            </CappedText>
          </View>
          <View style={styles.right}>
            <CappedText
              accessibilityLabel={t("race.accuracyAria", { n: accuracy })}
              maxScale={maxScale}
              style={[
                value,
                tablet ? styles.accuracy : !narrow && styles.phoneAccuracy,
              ]}
            >
              {t("race.accuracy", { n: accuracy })}
            </CappedText>
            {!tablet && !narrow && best}
          </View>
        </View>
        {narrow && best}
      </View>
      {tablet && best}
    </HudRow>
  );
}

/** The account's best, unseen until it is read, in the room the widest takes, so its figures never move the row. */
function BestLine({
  best,
  maxScale,
}: {
  best: number | null;
  maxScale: number;
}) {
  const t = useTranslations();

  return (
    <View>
      <CappedText
        aria-hidden
        maxScale={maxScale}
        style={[styles.best, styles.unseen, styles.widest]}
      >
        {t("race.best", { n: WIDEST_WPM })}
      </CappedText>
      <CappedText
        aria-hidden={best == null}
        maxScale={maxScale}
        style={[styles.best, best == null && styles.unseen]}
      >
        {t("race.best", { n: best ?? 0 })}
      </CappedText>
    </View>
  );
}

const styles = StyleSheet.create({
  left: { flex: 1 },
  stats: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: HUD_TYPE.wide.gap,
  },
  stat: { flexDirection: "row", alignItems: "center", gap: HUD_TYPE.wide.gap },
  narrowGap: { gap: HUD_TYPE.narrow.gap },
  // The unit under its figure.
  stacked: { flexDirection: "column", alignItems: "flex-start", gap: 0 },
  value: {
    fontFamily: fonts.pixelBold,
    fontSize: 30,
    lineHeight: 34,
    fontVariant: ["tabular-nums"],
    color: colors.ink,
  },
  unit: {
    fontFamily: fonts.pixel,
    fontSize: HUD_TYPE.unit,
    letterSpacing: HUD_TYPE.spacing,
    color: colors.muted,
  },
  right: { alignItems: "flex-end" },
  best: {
    fontFamily: fonts.pixel,
    fontSize: HUD_TYPE.best,
    letterSpacing: HUD_TYPE.spacing,
    color: colors.muted,
    textAlign: "right",
  },
  // Unseen, and unheard by screen readers.
  unseen: { opacity: 0 },
  widest: { height: 0 },
  phoneValue: { fontSize: HUD_TYPE.wide.value, lineHeight: 26 },
  narrowValue: { fontSize: HUD_TYPE.narrow.value, lineHeight: 24 },
  // As wide as 100%, so the row doesn't move as the accuracy changes.
  accuracy: { minWidth: 76, textAlign: "right" },
  phoneAccuracy: { minWidth: HUD_TYPE.accuracy, textAlign: "right" },
});
