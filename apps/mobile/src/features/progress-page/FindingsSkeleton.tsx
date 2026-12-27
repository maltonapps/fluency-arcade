import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { boardStyles } from "@/features/wordbook/boardStyles";

import { findingsStyles as f } from "./findingsStyles";
import { progressStyles as p } from "./progressStyles";

/** Trouble word and meaning widths, as round 56's loading board draws them. */
const TROUBLE = [
  [70, 210],
  [84, 150],
  [64, 230],
  [76, 140],
  [56, 190],
] as const;

/** One of WEAK SPOTS' parts: its caption, blocks for its name and figure line, and its button's, in the part's row (`row`: a taller one, TRIPS YOU UP's and RIGHT BUT SLOW's or MIXED UP's). */
function Part({ caption, row }: { caption: string; row?: "long" | "pair" }) {
  return (
    <View style={f.part}>
      <Text style={boardStyles.caption}>{caption}</Text>
      <View
        style={[
          f.weakRow,
          row === "long" && f.longRow,
          row === "pair" && f.pairRow,
        ]}
      >
        <View style={f.weakTopic}>
          <View style={[p.block, styles.name]} />
          <View style={[p.block, styles.figures]} />
        </View>
        <View style={[p.block, styles.button]} />
      </View>
    </View>
  );
}

/** TROUBLE WORDS and WEAK SPOTS while they load: both cards whole, blocks in the loaded cards' own rows; hidden from screen readers, as the figures over them have the LOADING… line. */
export function FindingsSkeleton() {
  const t = useTranslations();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.cards}
    >
      <View style={p.card}>
        <Text style={p.name}>{t("wordbook.focus.troubleTitle")}</Text>
        <View style={f.troubleBox}>
          {TROUBLE.map(([word, meaning], i) => (
            <View
              key={word}
              style={[f.troubleRow, i === TROUBLE.length - 1 && f.lastRow]}
            >
              <View style={[p.block, styles.word, { width: word }]} />
              <View style={[p.block, styles.meaning, { width: meaning }]} />
              <View style={[p.block, styles.stat]} />
            </View>
          ))}
        </View>
      </View>
      <View style={p.card}>
        <Text style={p.name}>{t("wordbook.focus.weakSpots")}</Text>
        <Part caption={t("wordbook.focus.weakTopicTitle")} />
        <Part caption={t("wordbook.focus.tripsTitle")} row="long" />
        <Part caption={t("wordbook.focus.mixedTitle")} row="pair" />
        <Part caption={t("wordbook.focus.slowTitle")} row="long" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The page's own gap between its cards.
  cards: { gap: 24 },
  word: { height: 18 },
  meaning: { maxWidth: "80%", height: 14 },
  stat: { width: 90, height: 13 },
  name: { width: 150, maxWidth: "100%", height: 16 },
  figures: { width: 100, height: 12 },
  // STUDY's and PLAY's size.
  button: { width: 96, height: 44 },
});
