import { secondsText } from "@fluency-arcade/core/features/wordbook/rowText";
import type { SlowWords } from "@fluency-arcade/core/features/wordbook/wordbook";
import { langText } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useFocusEffect, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { boardStyles } from "@/features/wordbook/boardStyles";
import { useInFlight } from "@/lib/useInFlight";
import { fonts } from "@/theme/theme";

import { findingsStyles } from "./findingsStyles";

/** RIGHT BUT SLOW, as the web's (#1212, #1213): how many words are known but slow, over the slowest and its typical time, and STUDY, which opens study mode on them. */
export function RightButSlow({
  pack,
  slow: { count, slowest },
}: {
  pack: LanguagePack;
  slow: SlowWords;
}) {
  const t = useTranslations();
  const router = useRouter();
  // One push a press: a double tap would open study mode twice.
  const opening = useInFlight<true>();

  // Back on the Progress page, STUDY opens study mode again.
  useFocusEffect(opening.stop);

  const item = findItem(pack, slowest.itemId);

  if (!item) {
    return null;
  }

  return (
    <View style={findingsStyles.part}>
      <Text accessibilityRole="header" style={boardStyles.caption}>
        {t("wordbook.focus.slowTitle")}
      </Text>
      <View style={[findingsStyles.weakRow, findingsStyles.longRow]}>
        <View style={findingsStyles.weakTopic}>
          <Text style={findingsStyles.weakName}>
            {t("wordbook.focus.slowCount", { n: count })}
          </Text>
          <Text style={findingsStyles.weakSolid}>
            {t.rich("wordbook.focus.slowest", {
              word: () => (
                <LangText
                  t={langText(pack.meta.target, item.target)}
                  style={styles.word}
                />
              ),
              seconds: secondsText(slowest.typicalMs, t),
            })}
          </Text>
        </View>
        <PixelButton
          label={t("study.study")}
          accessibilityLabel={t("wordbook.focus.slowStudyAria", { n: count })}
          onPress={() => {
            if (opening.start(true)) {
              router.push({
                pathname: "/study/session",
                params: { deck: "slow" },
              });
            }
          }}
          style={[findingsStyles.action, styles.study]}
          labelStyle={findingsStyles.actionLabel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  word: { fontFamily: fonts.words, letterSpacing: 0 },
  study: { flexShrink: 0, alignSelf: "center" },
});
