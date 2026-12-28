import type { TrainingSet } from "@fluency-arcade/core/features/training/training";
import { rightAtLastWords } from "@fluency-arcade/core/features/training/trainingCards";
import { trainingSetName } from "@fluency-arcade/core/features/training/trainingSetName";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useAnnounce } from "@/lib/useAnnounce";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { RightAtLast } from "./RightAtLast";
import { SetResult } from "./SetResult";
import { Foot, page, useTrainingLayout } from "./TrainingScreen";

const sum = (counts: number[]) => counts.reduce((a, b) => a + b, 0);

/** Today's training done (round 80, boards training-end-*): the total right, a line for each set, RIGHT AT LAST and the way back to the menu. */
export function TrainingEnd({
  pack,
  sets,
  onMenu,
}: {
  pack: LanguagePack;
  sets: TrainingSet[];
  onMenu: () => void;
}) {
  const t = useTranslations();
  const layout = useTrainingLayout();
  const tablet = layout !== "phone";
  const right = sum(sets.map((set) => set.right?.length ?? 0));
  const total = sum(sets.map((set) => set.itemIds.length));
  const atLast = rightAtLastWords(pack, sets);

  useAnnounce(
    `${t("training.done")}. ${t("daily.rightAria", { n: right, total })}`,
  );

  return (
    <View
      style={[
        page.page,
        layout === "wide" && page.wide,
        layout === "tablet" && styles.tall,
      ]}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <View
          accessibilityLiveRegion="polite"
          style={[styles.board, tablet && styles.tabletBoard]}
        >
          <View style={[styles.head, tablet && styles.tabletHead]}>
            <Text
              accessibilityRole="header"
              style={[styles.title, tablet && styles.tabletTitle]}
            >
              {t("training.done")}
            </Text>
            <Text style={[styles.total, tablet && styles.tabletTotal]}>
              <Text style={[styles.number, tablet && styles.tabletNumber]}>
                {right}
              </Text>
              {`  ${t("training.ofRight", { n: total })}`}
            </Text>
          </View>
          {/* Index keys: the sets are fixed once the training is done. */}
          {sets.map((set, i) => (
            <SetResult
              key={i}
              name={trainingSetName(set.reason, pack, t)}
              set={set}
              tablet={tablet}
              last={i === sets.length - 1 && atLast.words.length === 0}
            />
          ))}
          <RightAtLast atLast={atLast} />
        </View>
      </ScrollView>
      <Foot>
        <PixelButton
          label={t("backToMenu")}
          onPress={onMenu}
          style={page.go}
          labelStyle={[page.goLabel, tablet && page.goLabelTablet]}
        />
      </Foot>
    </View>
  );
}

const styles = StyleSheet.create({
  // An upright tablet's lines spread out only so far.
  tall: { maxHeight: 975 },
  // Room for the board's shadow.
  scroll: { flexGrow: 1, paddingRight: 8, paddingBottom: 8 },
  board: {
    flexGrow: 1,
    padding: 12,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(6),
  },
  tabletBoard: {
    paddingHorizontal: 25,
    paddingTop: 22,
    paddingBottom: 17,
    boxShadow: pixelShadow(8),
  },
  head: {
    gap: 4,
    paddingBottom: 14,
    borderBottomWidth: 3,
    borderColor: colors.ink,
  },
  tabletHead: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    columnGap: 16,
    paddingBottom: 17,
  },
  title: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    letterSpacing: 2,
    color: colors.ink,
  },
  tabletTitle: { fontSize: 32 },
  total: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.muted,
  },
  tabletTotal: { fontSize: 16 },
  number: { fontSize: 36, color: colors.ink },
  tabletNumber: { fontSize: 45 },
});
