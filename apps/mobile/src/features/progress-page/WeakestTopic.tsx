import type { WeakTopic } from "@fluency-arcade/core/features/wordbook/weakestTopic";
import { useFocusEffect, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { boardStyles } from "@/features/wordbook/boardStyles";
import { useInFlight } from "@/lib/useInFlight";

import { findingsStyles } from "./findingsStyles";

/** WEAKEST TOPIC, as the web's (#1033): the topic's name over its SOLID words, and STUDY, which opens study mode on it (#1245). */
export function WeakestTopic({
  weak: { topic, solid, total },
}: {
  weak: WeakTopic;
}) {
  const t = useTranslations();
  const router = useRouter();
  const name = t(`topics.names.${topic}`);
  // One push a press: a double tap would open study mode twice.
  const opening = useInFlight<true>();

  // Back on the Progress page, STUDY opens study mode again.
  useFocusEffect(opening.stop);

  return (
    <View style={findingsStyles.part}>
      <Text accessibilityRole="header" style={boardStyles.caption}>
        {t("wordbook.focus.weakTopicTitle")}
      </Text>
      <View style={findingsStyles.weakRow}>
        <View style={findingsStyles.weakTopic}>
          <Text numberOfLines={2} style={findingsStyles.weakName}>
            {name}
          </Text>
          <Text style={findingsStyles.weakSolid}>
            {t("wordbook.focus.weakTopicSolid", { solid, total })}
          </Text>
        </View>
        <PixelButton
          label={t("study.study")}
          accessibilityLabel={t("wordbook.focus.weakTopicStudyAria", {
            name: name.toLowerCase(),
          })}
          onPress={() => {
            if (opening.start(true)) {
              router.push({ pathname: "/study/session", params: { topic } });
            }
          }}
          style={[findingsStyles.action, styles.play]}
          labelStyle={findingsStyles.actionLabel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  play: { flexShrink: 0, alignSelf: "center" },
});
