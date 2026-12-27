import type { DailyItem } from "@fluency-arcade/core/features/daily/dailySet";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { Speaker } from "@/features/sound/Speaker";
import { PlayMark } from "@/features/story/StoryGlyphs";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { DailyFrame } from "./DailyFrame";
import { DailyItemRow } from "./DailyItemRow";
import { useSayItems } from "./useSayItems";

/**
 * The daily challenge's learn screen, TODAY'S 5 (round 60, option A, board
 * Dl60APhone, as the web builds it at phone width): the bar with BACK, the
 * DAILY strip, the streak's number and the sound button; the heading with
 * how many phrases and words and PLAY ALL; today's items in order, each with
 * a speaker; and START QUIZ. Speakers and PLAY ALL show only when a voice on
 * the device speaks the pack's language. Nothing is kept for this step.
 */
export function DailyLearn({
  pack,
  items,
  streak,
  onBack,
  onStart,
}: {
  pack: PackShell;
  items: DailyItem[];
  streak: number;
  onBack: () => void;
  onStart: () => void;
}) {
  const t = useTranslations();
  const { saying, canSay, sayOne, sayAll } = useSayItems(
    items,
    pack.meta.target,
  );
  const phrases = items.filter((i) => i.kind === "phrase").length;
  const counts = [
    ...(phrases > 0 ? [t("daily.learn.phrases", { n: phrases })] : []),
    t("daily.learn.words", { n: items.length - phrases }),
  ].join(" · ");

  return (
    <DailyFrame onBack={onBack} streak={streak}>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>
            {t("daily.learn.title", { n: items.length })}
          </Text>
          <Text style={styles.counts}>{counts}</Text>
        </View>
        {canSay && (
          <PixelButton
            variant="quiet"
            label={t("daily.learn.playAll")}
            icon={<Speaker on color={colors.board} waveColor={colors.accent} />}
            onPress={sayAll}
            style={styles.playAll}
          />
        )}
        <View
          accessibilityLabel={t("daily.learn.listAria")}
          style={styles.list}
        >
          {items.map((item, i) => (
            <DailyItemRow
              key={item.id}
              item={item}
              pack={pack}
              saying={saying === item.id}
              onSay={canSay ? () => sayOne(item.id) : undefined}
              last={i === items.length - 1}
            />
          ))}
        </View>
        <PixelButton
          label={t("daily.learn.startQuiz")}
          icon={<PlayMark color={colors.ink} />}
          onPress={onStart}
          style={styles.start}
        />
      </ScrollView>
    </DailyFrame>
  );
}

const styles = StyleSheet.create({
  body: { gap: 18, paddingTop: 14, paddingBottom: 16 },
  heading: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: 14,
  },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 3,
    color: colors.board,
  },
  counts: { fontFamily: fonts.words, fontSize: 17, color: colors.line },
  playAll: { alignSelf: "flex-start", paddingHorizontal: 14 },
  list: {
    // Room for the panel's shadow.
    marginRight: 8,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  start: { minHeight: 52 },
});
