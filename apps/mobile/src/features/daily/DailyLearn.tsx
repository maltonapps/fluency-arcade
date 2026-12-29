import type { DailyItem } from "@fluency-arcade/core/features/daily/dailySet";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import type { ReactNode } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { WideScroll } from "@/components/WideScroll";
import { Speaker } from "@/features/sound/Speaker";
import { VoicePlace } from "@/features/sound/VoicePlace";
import { PlayMark } from "@/features/story/StoryGlyphs";
import { groupProps } from "@/lib/ariaProps";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { DailyCounts } from "./DailyCounts";
import { DailyFrame } from "./DailyFrame";
import { DailyItemRow } from "./DailyItemRow";
import { useSayItems } from "./useSayItems";

/**
 * The daily challenge's learn screen, TODAY'S 5 (round 60, option A, boards
 * Dl60APhone and Dl60ADesk, as the web builds it): the bar with BACK, the
 * DAILY strip, the streak and the sound button; the heading with how many
 * phrases and words and PLAY ALL; today's items in order, each with a
 * speaker; and START QUIZ. A desktop has the day beside the counts, a tag on
 * each item and a line beside START QUIZ. Speakers and PLAY ALL show only
 * when a voice on the device speaks the pack's language. Nothing is kept for
 * this step.
 */
export function DailyLearn({
  pack,
  items,
  day,
  streak,
  onBack,
  onStart,
}: {
  pack: PackShell;
  items: DailyItem[];
  /** The UTC day of the set. */
  day: string;
  streak: number;
  onBack: () => void;
  onStart: () => void;
}) {
  const t = useTranslations();
  const wide = useWide();
  const { saying, canSay, sayOne, sayAll } = useSayItems(
    items,
    pack.meta.target,
  );

  const playAll = (
    <VoicePlace canSay={canSay}>
      <PlayAll onPress={sayAll} />
    </VoicePlace>
  );

  return (
    <DailyFrame onBack={onBack} streak={streak}>
      <Page>
        <View
          style={[
            styles.heading,
            wide && [styles.wideHeading, { minHeight: 44 / wide.s }],
          ]}
        >
          <Text accessibilityRole="header" style={styles.title}>
            {t("daily.learn.title", { n: items.length })}
          </Text>
          <DailyCounts items={items} day={day} />
          {wide && playAll}
        </View>
        {!wide && playAll}
        <View
          {...groupProps(t("daily.learn.listAria"))}
          style={[
            styles.list,
            wide && [
              wideList,
              {
                marginRight: 8 / wide.s,
                boxShadow: pixelShadow(8 / wide.s),
              },
            ],
          ]}
        >
          {items.map((item, i) => (
            <DailyItemRow
              key={item.id}
              item={item}
              pack={pack}
              saying={saying === item.id}
              canSay={canSay}
              onSay={() => sayOne(item.id)}
              last={i === items.length - 1}
            />
          ))}
        </View>
        <Foot onStart={onStart} />
      </Page>
    </DailyFrame>
  );
}

/** START QUIZ, beside a desktop's line on what comes next. */
function Foot({ onStart }: { onStart: () => void }) {
  const t = useTranslations();
  const wide = useWide();

  return (
    <View style={wide && styles.wideFoot}>
      {wide && <Text style={styles.then}>{t("daily.learn.then")}</Text>}
      <PixelButton
        label={t("daily.learn.startQuiz")}
        icon={<PlayMark color={colors.ink} />}
        onPress={onStart}
        // One size at every step, as the website's.
        style={[
          styles.start,
          wide && {
            minHeight: 52 / wide.s,
            paddingHorizontal: 26 / wide.s,
          },
        ]}
        labelStyle={wide && { fontSize: 18 / wide.s }}
      />
    </View>
  );
}

/** What scrolls under the bar. */
function Page({ children }: { children: ReactNode }) {
  const wide = useWide();

  return wide ? (
    <WideScroll wide={wide} style={styles.wideBody}>
      {children}
    </WideScroll>
  ) : (
    <ScrollView contentContainerStyle={styles.body}>{children}</ScrollView>
  );
}

function PlayAll({ onPress }: { onPress: () => void }) {
  const t = useTranslations();
  const wide = useWide();

  return (
    <PixelButton
      variant="quiet"
      label={t("daily.learn.playAll")}
      icon={
        <Speaker
          on
          color={colors.board}
          px={wide ? 2 / wide.s : undefined}
          waveColor={colors.accent}
        />
      }
      onPress={onPress}
      style={[
        styles.playAll,
        wide && { minHeight: 44 / wide.s, paddingVertical: 4 / wide.s },
      ]}
    />
  );
}

/** A desktop's rows, as tall as the tallest: the browser's grid, which React Native's styles don't name. */
const wideList = {
  display: "grid",
  gridAutoRows: "minmax(66px, 1fr)",
} as unknown as ViewStyle;

const styles = StyleSheet.create({
  body: { gap: 18, paddingTop: 14, paddingBottom: 16 },
  heading: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: 14,
  },
  wideBody: { gap: 22 },
  wideHeading: { alignItems: "center", rowGap: 8 },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 3,
    color: colors.board,
  },
  wideFoot: { flexDirection: "row", alignItems: "center", gap: 16 },
  then: {
    flex: 1,
    fontFamily: fonts.words,
    fontSize: 17,
    color: colors.line,
  },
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
