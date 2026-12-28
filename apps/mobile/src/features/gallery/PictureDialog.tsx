import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";
import {
  type CellState,
  isFinished,
  paintCutOffs,
  paintedCells,
  wordStates,
} from "@fluency-arcade/core/features/gallery/paintedCells";
import { PixelRatio, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelDialog } from "@/components/ui/PixelDialog";
import { useScreenSize } from "@/lib/useScreenSize";
import { colors, fonts } from "@/theme/theme";

import { bigCell, dialogWidth } from "./galleryLayout";
import { Picture } from "./Picture";
import { StudyTopic } from "./StudyTopic";

/** Each count's state, in its pixel's colour. */
const SWATCHES = [
  ["painted", colors.rival],
  ["sketched", colors.line],
  ["blank", colors.board],
] as const satisfies readonly (readonly [CellState, string])[];

/**
 * A frame's picture opened big (#1455), as the web's: the picture, its
 * topic's words in three counts (painted, sketched, blank) and a gold STUDY.
 * Nothing draws in here: the frame behind it has shown what is new.
 */
export function PictureDialog({
  at,
  name,
  onStudy,
  onClose,
}: {
  at: GalleryTopic;
  name: string;
  onStudy: () => void;
  onClose: () => void;
}) {
  const t = useTranslations();
  const { width } = useScreenSize();
  const cell = bigCell({ width, scale: PixelRatio.get() });
  const counts = wordStates(at);

  return (
    <PixelDialog title={name} width={dialogWidth(cell)} onClose={onClose}>
      <ScrollView contentContainerStyle={styles.body}>
        <Picture
          cells={paintedCells(at.topic, paintCutOffs(at), null)}
          cell={cell}
          finished={isFinished(at)}
        />
        <View style={styles.counts}>
          {SWATCHES.map(([state, color]) => (
            <View key={state} style={styles.count}>
              <View style={[styles.swatch, { backgroundColor: color }]} />
              <Text style={styles.countText}>
                {t(`gallery.counts.${state}`, { n: counts[state] })}
              </Text>
            </View>
          ))}
        </View>
        <StudyTopic
          name={name}
          onPress={() => {
            // The dialog lies over every screen, so it closes first.
            onClose();
            onStudy();
          }}
        />
      </ScrollView>
    </PixelDialog>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: "center", gap: 16, padding: 16 },
  counts: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    rowGap: 6,
    columnGap: 10,
  },
  count: { flexDirection: "row", alignItems: "center", gap: 6 },
  swatch: {
    width: 14,
    height: 14,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  countText: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.ink,
  },
});
