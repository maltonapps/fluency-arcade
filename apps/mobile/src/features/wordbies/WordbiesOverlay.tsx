import { type WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import { waveSize } from "@fluency-arcade/core/features/wordbies/wordbiesWaves";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Zoomed } from "@/components/Zoomed";
import { Countdown } from "@/features/duel/Countdown";
import { SceneCountdown } from "@/features/duel/SceneCountdown";
import { useAnnounce } from "@/lib/useAnnounce";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts } from "@/theme/theme";

import { useSceneLook } from "./useSceneLook";

/** Over the scene: 3 · 2 · 1 · GO!, and the WAVE band as each wave after the first sets off (`Wd53AApp`). START is in the arcade ready layer. */
export function WordbiesOverlay({ state }: { state: WordbiesState }) {
  const wide = useWide() !== null;
  const { phase, count, bandUntil } = state;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      {phase === "countdown" &&
        (wide ? (
          <SceneCountdown count={count} />
        ) : (
          <Countdown count={count} light />
        ))}
      {bandUntil !== null && <WaveBand wave={state.wave} />}
    </View>
  );
}

/** WAVE n and how many it sends, across the scene. */
function WaveBand({ wave }: { wave: number }) {
  const t = useTranslations();
  const wide = useWide() !== null;
  const { band } = useSceneLook();
  const title = t("wordbies.wave", { n: wave });
  const line = t("wordbies.waveLine", { n: waveSize(wave) });

  useAnnounce(`${title}. ${line}`);

  return (
    <View
      accessibilityLiveRegion="assertive"
      style={[styles.band, wide && styles.wideBand]}
    >
      <Zoomed style={styles.wideLines}>
        <Text
          style={[
            styles.bandTitle,
            { fontSize: band.title },
            wide && { lineHeight: band.title },
          ]}
        >
          {title}
        </Text>
        <Text style={[styles.bandLine, { fontSize: band.line }]}>{line}</Text>
      </Zoomed>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  band: {
    position: "absolute",
    top: "38%",
    right: 0,
    left: 0,
    alignItems: "center",
    gap: 5,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: colors.screen,
    borderTopWidth: BORDER,
    borderBottomWidth: BORDER,
    borderColor: colors.accent,
  },
  // The website's, its room at the window's step.
  wideBand: { paddingTop: 0, paddingBottom: 0 },
  wideLines: {
    alignItems: "center",
    gap: 5,
    paddingTop: 15,
    paddingBottom: 13,
  },
  bandTitle: {
    fontFamily: fonts.pixelBold,
    lineHeight: 34,
    letterSpacing: 5,
    color: colors.accent,
  },
  bandLine: {
    fontFamily: fonts.pixel,
    letterSpacing: 2,
    color: colors.line,
  },
});
