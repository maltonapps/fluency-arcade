import type { Tile } from "@fluency-arcade/core/features/level-check/tiles";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { usePlaySound } from "@/features/sound/usePlaySound";
import { groupProps } from "@/lib/ariaProps";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useSettledPress } from "@/lib/useSettledPress";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { BandTile, WIDE_GAP } from "./BandTile";
import { levelStyles, useLevelWide, wideGo, wideLevel } from "./levelStyles";

/**
 * A word band (board Lv59BPhone, second screen), a level band or a topic
 * band (#1039) under its `name`: 15 tiles of its words and made-up words
 * in three columns, each a toggle tapped as known; the count tapped beside
 * NEXT, which ignores a double tap's second press on the next band. On a
 * desktop there are five columns, and the name is in the corner of a level
 * band's panel and of a topic's, where a phone has a topic's as its heading.
 */
export function BandStep({
  pack,
  name,
  topic = false,
  wordsLabel,
  tiles,
  tapped,
  onToggle,
  onNext,
}: {
  pack: LanguagePack;
  name: string;
  /** A topic band, not a level band. */
  topic?: boolean;
  /** The tile group's accessible name. */
  wordsLabel: string;
  tiles: readonly Tile[];
  /** The ids of the tiles tapped as known. */
  tapped: readonly string[];
  onToggle: (id: string) => void;
  onNext: () => void;
}) {
  const t = useTranslations();
  const playSound = usePlaySound();
  const settled = useSettledPress(wordsLabel);
  const wide = useLevelWide();
  const first = useFirstFocus(useWide() !== null);

  return (
    <View style={[levelStyles.panel, wide && wideLevel.panel]}>
      <View style={wide && levelStyles.panelHead}>
        <Text
          accessibilityRole="header"
          style={[levelStyles.heading, wide && wideLevel.heading]}
        >
          {topic && !wide ? name : t("levelCheck.bandHeading")}
        </Text>
        {wide && <Text style={styles.label}>{name}</Text>}
      </View>
      <Text style={levelStyles.line}>{t("levelCheck.bandLine")}</Text>
      <View
        {...groupProps(wordsLabel)}
        style={[styles.grid, wide && styles.wideGrid]}
      >
        {tiles.map((tile, i) => (
          <BandTile
            key={tile.id}
            ref={i === 0 ? first : undefined}
            text={tile.text}
            lang={pack.meta.target}
            on={tapped.includes(tile.id)}
            onToggle={() => onToggle(tile.id)}
          />
        ))}
      </View>
      <View style={styles.foot}>
        <Text style={styles.count}>
          {t("levelCheck.tapped", { n: tapped.length })}
        </Text>
        <PixelButton
          label={t("levelCheck.next")}
          // Its click only for a press it takes.
          silent
          onPress={settled(() => {
            playSound("click");
            onNext();
          })}
          style={[levelStyles.go, wide && wideGo(wide)]}
          labelStyle={levelStyles.goLabel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The band's name, in a desktop's panel.
  label: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.muted,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  wideGrid: { gap: WIDE_GAP },
  foot: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  count: {
    fontFamily: fonts.pixel,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.softInk,
  },
});
