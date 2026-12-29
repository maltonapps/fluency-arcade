import type { DailyItem } from "@fluency-arcade/core/features/daily/dailySet";
import {
  langText,
  mainMeaning,
  targetText,
} from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { SayButton } from "@/features/sound/SayButton";
import { VoicePlace } from "@/features/sound/VoicePlace";
import { LEAST_FONT } from "@/lib/fitStep";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

/**
 * One of today's items on the learn screen (board Dl60APhone): its speaker
 * (only where a voice can say it), then the target with its main meaning
 * under it, and on a desktop its PHRASE or WORD tag. The row being said is
 * lit (HEARING ONE).
 */
export function DailyItemRow({
  item,
  pack,
  saying,
  canSay,
  onSay,
  last,
}: {
  item: DailyItem;
  pack: PackShell;
  saying: boolean;
  /** Whether a voice on the device speaks the language. */
  canSay: boolean;
  onSay: () => void;
  /** The panel's last row: no rule under it. */
  last: boolean;
}) {
  const t = useTranslations();
  const wide = useWide();
  const { target, base } = pack.meta;

  return (
    <View
      style={[
        styles.row,
        wide && [
          styles.wideRow,
          {
            gap: 14 / wide.s,
            paddingHorizontal: 18 / wide.s,
            paddingVertical: 8 / wide.s,
          },
        ],
        saying && styles.rowSaying,
        last && styles.last,
      ]}
    >
      <VoicePlace canSay={canSay}>
        <SayButton text={item.target} saying={saying} onSay={onSay} />
      </VoicePlace>
      <View style={styles.words}>
        <LangText
          t={targetText(target, item)}
          style={[styles.target, wide && styles.wideTarget]}
        />
        <LangText
          t={langText(base, mainMeaning(item))}
          style={styles.meaning}
        />
      </View>
      {wide && (
        <Text style={[styles.tag, { fontSize: LEAST_FONT / wide.s }]}>
          {t(`daily.kind.${item.kind}`)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 88,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 3,
    borderColor: colors.track,
  },
  last: { borderBottomWidth: 0 },
  // HEARING ONE: the row being said, its speaker lit.
  rowSaying: { backgroundColor: colors.accentPale },
  words: { flex: 1, gap: 2, minWidth: 0 },
  // One height for all: the list is a grid of them.
  wideRow: { minHeight: 0 },
  target: { fontSize: 21, lineHeight: 26, color: colors.ink },
  wideTarget: { fontSize: 26, lineHeight: 30 },
  tag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontFamily: fonts.pixel,
    letterSpacing: 2,
    color: colors.muted,
    borderWidth: 2,
    borderColor: colors.line,
  },
  meaning: { fontSize: 15, lineHeight: 19, color: colors.muted },
});
