import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors } from "@/theme/theme";

import { LabelTag } from "./LabelTag";
import { LANE_NAMES } from "./LaneChart";
import { StatsKey } from "./StatsKey";
import {
  headStyles as h,
  SectionHead,
  statsStyles as s,
  WordStatsFrame,
} from "./WordStatsParts";
import { RangeSwitch } from "./WordStatsSwitches";

/** BY GAME rows the skeleton holds room for, the web's. */
const ROWS = 2;

/**
 * A word stats page while it loads (round 72 v2, loading board), the web's
 * `WordStatsSkeleton`: the card with its range switch, section heads and
 * key in place, no range on, and the word, counts, chips and charts as
 * flat blocks at their final heights. Hidden from screen readers but for
 * one LOADING… line.
 */
export function WordStatsSkeleton() {
  const t = useTranslations();

  return (
    <>
      <Text
        accessibilityRole="text"
        accessibilityLiveRegion="polite"
        style={styles.status}
      >
        {t("wordStats.loading")}
      </Text>
      <View aria-hidden pointerEvents="none">
        <WordStatsFrame>
          <HeadSkeleton />
          <View style={s.section}>
            <RangeSwitch range={null} />
            <View style={styles.chips}>
              <View style={[styles.block, styles.chipsBlock]} />
            </View>
          </View>
          <View style={s.section}>
            <SectionHead>{t("wordStats.typicalSpeed")}</SectionHead>
            <View style={styles.big}>
              <View style={[styles.block, styles.fill]} />
            </View>
            <View style={s.axis}>
              <Text style={[s.axisText, styles.hidden]}>x</Text>
            </View>
          </View>
          <View style={s.section}>
            <SectionHead>{t("wordbook.card.byGame")}</SectionHead>
            <View style={s.games}>
              {Array.from({ length: ROWS }, (_, i) => (
                <GameSkeleton key={i} last={i === ROWS - 1} />
              ))}
            </View>
          </View>
          <StatsKey />
        </WordStatsFrame>
      </View>
    </>
  );
}

/** The word, meaning and tag blocks, and the counts' two lines. */
function HeadSkeleton() {
  return (
    <>
      <View style={h.head}>
        <View style={[h.word, styles.wordBox]}>
          <View style={[styles.block, styles.wordLine]} />
        </View>
        <View style={[h.meaning, styles.meaningBox]}>
          <View style={[styles.block, styles.meaningLine]} />
        </View>
        {/* The tag's own box, unseen. */}
        <View style={styles.block}>
          <View style={styles.hidden}>
            <LabelTag label="learning" />
          </View>
        </View>
      </View>
      <View>
        <View style={[styles.block, styles.scoreLine]} />
        <View style={[styles.block, styles.scoreLine, styles.scoreNext]} />
      </View>
    </>
  );
}

/** One BY GAME row's blocks: its name and count, typical speed and chart. */
function GameSkeleton({ last }: { last: boolean }) {
  const t = useTranslations();

  return (
    <View style={[s.game, last && s.gameLast]}>
      <View style={s.top}>
        <View style={s.name}>
          <View style={s.way}>
            <View style={[styles.block, styles.nameLine]} />
          </View>
          <View style={s.count}>
            <View style={[styles.block, styles.countLine]} />
          </View>
        </View>
        <View style={s.typical}>
          <View style={[styles.block, styles.typicalBlock]} />
          <Text style={s.typicalLabel}>{t("wordbook.card.typical")}</Text>
        </View>
      </View>
      <View style={styles.mini}>
        <View style={[styles.block, styles.fill]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Read out, not shown: the blocks are what a sighted player sees.
  status: { position: "absolute", width: 1, height: 1, opacity: 0 },
  block: { backgroundColor: colors.track },
  fill: { flex: 1 },
  hidden: { opacity: 0 },
  // Each text's two lines' box, the block on its first line.
  wordBox: { width: "40%", maxWidth: 200 },
  wordLine: { height: 1.1 * 24 },
  meaningBox: { width: "20%", maxWidth: 100 },
  meaningLine: { height: 1.3 * 15 },
  scoreLine: { width: "70%", maxWidth: 260, height: 17 },
  scoreNext: { width: "50%" },
  chips: { height: 56 },
  chipsBlock: { height: 40 },
  // The charts' lanes, inside the room kept round them (`LaneChart`).
  big: {
    height: 200,
    paddingTop: 8,
    paddingRight: LANE_NAMES,
    paddingBottom: 6,
  },
  mini: { height: 72, paddingTop: 8, paddingBottom: 20 },
  nameLine: { width: "80%", height: 1.2 * 17 },
  countLine: { width: "50%", height: 1.2 * 14 },
  typicalBlock: { width: 40, height: 24 },
});
