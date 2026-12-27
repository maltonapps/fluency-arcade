import { WORDBOOK } from "@fluency-arcade/core/config/game";
import type { TroubleWord } from "@fluency-arcade/core/features/wordbook/troubleWords";
import { langText, mainMeaning } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { colors, fonts } from "@/theme/theme";

import { findingsStyles } from "./findingsStyles";
import { LockedTrouble } from "./LockedFindings";
import { progressStyles as p } from "./progressStyles";

/**
 * TROUBLE WORDS, as the web's: the items the account keeps missing, all
 * time, each with its target word, main meaning and how many it got right.
 * Rows are not pressable. `locked` more follow for a free account.
 */
export function TroubleWords({
  pack,
  trouble,
  locked,
}: {
  pack: LanguagePack;
  trouble: TroubleWord[];
  locked: number;
}) {
  const t = useTranslations();

  return (
    <View style={p.card}>
      <Text accessibilityRole="header" style={p.name}>
        {t("wordbook.focus.troubleTitle")}
      </Text>
      <View role="list" style={findingsStyles.troubleBox}>
        {trouble.map((word, i) => (
          <TroubleRow
            key={word.itemId}
            pack={pack}
            word={word}
            last={i === trouble.length - 1 && locked === 0}
          />
        ))}
        {locked > 0 && <LockedTrouble count={locked} />}
      </View>
    </View>
  );
}

/** One trouble word, a line each: its target word, its main meaning, its right answers and its misses in a row. */
function TroubleRow({
  pack,
  word: { itemId, right, total, missedLast },
  last,
}: {
  pack: LanguagePack;
  word: TroubleWord;
  /** The last row, on the box's own border. */
  last: boolean;
}) {
  const t = useTranslations();
  const item = findItem(pack, itemId);

  if (!item) {
    return null;
  }

  const { target, base } = pack.meta;

  return (
    <View
      role="listitem"
      style={[findingsStyles.troubleRow, last && findingsStyles.lastRow]}
    >
      <LangText t={langText(target, item.target)} style={styles.target} />
      <LangText t={langText(base, mainMeaning(item))} style={styles.meaning} />
      <Text style={styles.right}>
        {t("wordbook.focus.troubleRight", { right, total })}
      </Text>
      {missedLast >= WORDBOOK.troubleMissedLast && (
        <Text style={styles.missed}>
          {t("wordbook.focus.troubleMissed", { n: missedLast })}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  target: { fontSize: 18, lineHeight: 22, color: colors.ink },
  meaning: { fontSize: 14, lineHeight: 17, color: colors.muted },
  right: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    lineHeight: 16,
    letterSpacing: 1,
    color: colors.ink,
  },
  missed: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0.5,
    color: colors.muted,
  },
});
