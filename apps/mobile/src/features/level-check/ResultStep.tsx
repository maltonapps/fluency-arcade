import { DIFFICULTIES } from "@fluency-arcade/core/config/game";
import {
  difficultyForLevel,
  type LevelCheckState,
  wordLevelFor,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { onePress } from "@/lib/onePress";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { BandRows } from "./BandRows";
import { levelStyles, useLevelWide, wideGo, wideLevel } from "./levelStyles";

/**
 * The result (board Lv59BPhone, fourth screen): YOUR LEVEL, the difficulty
 * it sets on the EASY / NORMAL / HARD row, where new words start (#1247), each band and the
 * quick check's score, then START PLAYING, which sets it; CONTINUE where
 * `topicsFollow`, as TOPICS YOU KNOW? opens next (#1339).
 */
export function ResultStep({
  state,
  topicsFollow,
  onStart,
}: {
  state: Extract<LevelCheckState, { step: "result" }>;
  /** Whether TOPICS YOU KNOW? comes next, on a pack that offers topics. */
  topicsFollow: boolean;
  /** START PLAYING or CONTINUE, with the level found. */
  onStart: (level: number) => void;
}) {
  const t = useTranslations();
  const wide = useLevelWide();
  const go = useFirstFocus(useWide() !== null);
  const difficulty = difficultyForLevel(state.level);
  const name = t(`difficulty.names.${difficulty}`);

  return (
    <View
      style={[
        levelStyles.panel,
        levelStyles.resultPanel,
        wide && [wideLevel.panel, wideLevel.resultPanel],
      ]}
    >
      <Text
        accessibilityRole="header"
        style={[levelStyles.heading, wide && wideLevel.heading]}
      >
        {t("levelCheck.resultHeading")}
      </Text>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={t("levelCheck.resultSet", { difficulty: name })}
        style={styles.level}
      >
        <Text style={[styles.name, wide && styles.wideName]}>{name}</Text>
        <View style={styles.seg}>
          {DIFFICULTIES.map((d, i) => (
            <Text
              key={d}
              style={[
                styles.segText,
                i > 0 && styles.segAfter,
                d === difficulty && styles.segOn,
              ]}
            >
              {t(`difficulty.names.${d}`)}
            </Text>
          ))}
        </View>
      </View>
      <Text style={[levelStyles.line, wide && styles.wideLine]}>
        {t(`levelCheck.resultLine.level${wordLevelFor(state.level)}`)}
      </Text>
      <BandRows
        checked={state.checked}
        level={state.level}
        quick={state.quick}
      />
      <Text style={styles.keep}>{t("levelCheck.keepChecking")}</Text>
      <PixelButton
        ref={go}
        label={t(topicsFollow ? "levelCheck.continue" : "levelCheck.start")}
        onPress={onePress(() => onStart(state.level))}
        style={[levelStyles.go, wide && [wideGo(wide), wideLevel.goStart]]}
        labelStyle={levelStyles.goLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  level: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 14,
  },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 32,
    letterSpacing: 4,
    color: colors.ink,
  },
  wideName: { fontSize: 44, lineHeight: 44 },
  wideLine: { fontSize: 17, lineHeight: 23.8 },
  seg: { flexDirection: "row", borderWidth: 3, borderColor: colors.ink },
  segText: {
    paddingHorizontal: 12,
    fontFamily: fonts.pixel,
    fontSize: 13,
    lineHeight: 30,
    letterSpacing: 1,
    color: colors.ink,
  },
  segAfter: { borderLeftWidth: 3, borderColor: colors.ink },
  segOn: { fontFamily: fonts.pixelBold, backgroundColor: colors.player },
  keep: {
    fontFamily: fonts.words,
    fontSize: 15,
    lineHeight: 21,
    color: colors.softInk,
  },
});
