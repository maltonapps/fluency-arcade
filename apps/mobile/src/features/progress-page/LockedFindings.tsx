import {
  WEAK_SPOTS,
  type WeakSpot,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LockedPress } from "@/features/premium/LockedPress";
import { lockedStyles } from "@/features/premium/lockedStyles";
import { LockIcon } from "@/features/premium/LockIcon";
import { boardStyles } from "@/features/wordbook/boardStyles";

import { findingsStyles as f } from "./findingsStyles";
import { progressStyles as p } from "./progressStyles";

/** The locked trouble words' block widths, as round 80's board draws them. */
const WORDS = [96, 70, 110, 60];

/** The most trouble words that show locked, all of them while the card loads. */
export const LOCKED_WORDS = WORDS.length;

/** The trouble words after the first, for a free account: a block and a lock each, one press over them all. */
export function LockedTrouble({ count }: { count: number }) {
  const t = useTranslations();
  const words = WORDS.slice(0, count);

  return (
    <View role="listitem">
      <LockedPress name={t("wordbook.focus.troubleTitle")}>
        {words.map((width, i) => (
          <View
            key={width}
            style={[
              f.troubleRow,
              styles.row,
              i === words.length - 1 && f.lastRow,
            ]}
          >
            <View style={[lockedStyles.ghost, { width }]} />
            <LockIcon />
          </View>
        ))}
      </LockedPress>
    </View>
  );
}

/** Each weak spot's caption, its row's own room and its two blocks' widths. */
const SPOTS = {
  weakTopic: { caption: "weakTopicTitle", row: null, name: 170, figures: 80 },
  weakWay: { caption: "tripsTitle", row: f.longRow, name: 140, figures: 120 },
  mixedUp: { caption: "mixedTitle", row: f.pairRow, name: 190, figures: 60 },
  slow: { caption: "slowTitle", row: f.longRow, name: 100, figures: 90 },
} as const;

/** One of WEAK SPOTS' parts for a free account: its caption over a block for its name, one for its figures, and a lock. */
function LockedSpot({ spot }: { spot: WeakSpot }) {
  const t = useTranslations();
  const { caption, row, name, figures } = SPOTS[spot];
  const title = t(`wordbook.focus.${caption}`);

  return (
    <LockedPress name={title} style={f.part}>
      <Text style={boardStyles.caption}>{title}</Text>
      <View style={[f.weakRow, row]}>
        <View style={styles.blocks}>
          <View style={[lockedStyles.ghost, { width: name }]} />
          <View
            style={[
              lockedStyles.ghost,
              lockedStyles.ghostSmall,
              { width: figures },
            ]}
          />
        </View>
        <LockIcon />
      </View>
    </LockedPress>
  );
}

/** WEAK SPOTS for a free account: the ones found, each locked; all four while they load. */
export function LockedSpots({
  spots = WEAK_SPOTS,
}: {
  spots?: readonly WeakSpot[];
}) {
  const t = useTranslations();

  return (
    <View style={p.card}>
      <Text accessibilityRole="header" style={p.name}>
        {t("wordbook.focus.weakSpots")}
      </Text>
      {spots.map((spot) => (
        <LockedSpot key={spot} spot={spot} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // One line, a block and a lock, as the web's.
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
  },
  blocks: { flex: 1, gap: 7, minWidth: 0 },
});
