import { type WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import { padScore } from "@fluency-arcade/core/game/duel";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { CappedText } from "@/components/ui/CappedText";
import { HUD_FIXED, HudRow } from "@/features/duel/DuelFrame";
import { textScaleIn } from "@/lib/narrowText";
import { useScreenSize } from "@/lib/useScreenSize";
import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts, PHONE_HEART_PX } from "@/theme/theme";

import { WaveBar, WordbiesHearts } from "./HudParts";
import { WideWordbiesHud } from "./WideWordbiesHud";

/** The run's HUD, a desktop's or a phone's. */
export const WordbiesHud = (props: { state: WordbiesState }) =>
  useWide() ? <WideWordbiesHud {...props} /> : <PhoneHud {...props} />;

/**
 * Top of the Wordbies board (`Wd53AApp`), in the frame's HUD row between
 * BACK and sound: your hearts, the wave and an account's best over the
 * score, then the wave bar. A phone's is round 74's: no YOU, smaller
 * hearts and score, the wave over the best beside the score, wrapping
 * between words on a narrow phone, so the sound button stays on screen.
 */
function PhoneHud({ state }: { state: WordbiesState }) {
  const t = useTranslations();
  const tablet = useTablet();
  const maxScale = textScaleIn(useScreenSize().width, HUD_FIXED);
  const { wave, best, score } = state;

  return (
    <>
      <HudRow>
        {tablet && <Text style={styles.you}>{t("you")}</Text>}
        <WordbiesHearts
          state={state}
          px={tablet ? undefined : PHONE_HEART_PX}
        />
        <View style={[styles.scoreBox, !tablet && styles.phoneScoreBox]}>
          <View style={tablet ? styles.waveLine : styles.phoneWaveLine}>
            <CappedText
              maxScale={maxScale}
              style={[styles.wave, !tablet && styles.phoneLine]}
            >
              {t("wordbies.wave", { n: wave })}
            </CappedText>
            <CappedText
              maxScale={maxScale}
              // Its room is held until it is read, so WAVE stays put.
              style={[
                styles.best,
                !tablet && styles.phoneLine,
                best == null && styles.unread,
              ]}
            >
              {t("best", { score: padScore(best ?? 0) })}
            </CappedText>
          </View>
          <CappedText
            accessibilityLabel={`${t("score")} ${score}`}
            maxScale={maxScale}
            style={[styles.score, !tablet && styles.phoneScore]}
          >
            {padScore(score)}
          </CappedText>
        </View>
      </HudRow>
      <WaveBar state={state} style={!tablet && styles.phoneBar} />
    </>
  );
}

const styles = StyleSheet.create({
  you: {
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 1,
    color: colors.playerInk,
  },
  scoreBox: { flexShrink: 1, alignItems: "flex-end", marginLeft: "auto" },
  waveLine: { flexDirection: "row", gap: 14 },
  phoneScoreBox: { flexDirection: "row", alignItems: "center", gap: 6 },
  phoneWaveLine: { flexShrink: 1, alignItems: "flex-end" },
  phoneLine: { fontSize: 11, lineHeight: 12, textAlign: "right" },
  wave: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.ink,
  },
  // The account's best score, once read.
  best: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.muted,
  },
  // Not read yet: unseen, and unheard by screen readers.
  unread: { opacity: 0 },
  score: {
    fontFamily: fonts.pixelBold,
    fontSize: 32,
    lineHeight: 34,
    fontVariant: ["tabular-nums"],
    color: colors.ink,
  },
  // A phone's score (round 74's slider).
  phoneScore: { fontSize: 26, lineHeight: 28 },
  // Under the row's hearts and score, clear of BACK and sound.
  phoneBar: { marginHorizontal: 10, marginBottom: 6 },
});
