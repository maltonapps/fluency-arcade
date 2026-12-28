import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";
import {
  freshCount,
  isFinished,
  type PaintCutOffs,
  paintCutOffs,
  paintedCells,
  wordStates,
} from "@fluency-arcade/core/features/gallery/paintedCells";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { usePlaySound } from "@/features/sound/usePlaySound";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { colors, fonts } from "@/theme/theme";

import { arrivedAt } from "./arrivedAt";
import { FrameText } from "./FrameText";
import type { GalleryLayout } from "./galleryLayout";
import { galleryStyles as g } from "./galleryStyles";
import { Picture } from "./Picture";
import { PictureDialog } from "./PictureDialog";
import { Sparkle } from "./Sparkle";
import { StudyTopic } from "./StudyTopic";

/**
 * One frame of the gallery (#1455), as the web's: the topic's picture,
 * which opens big, over its name, its painted words out of all, and STUDY,
 * which opens study mode on the topic, with how many pixels are new since
 * `seen`, the paint of the last visit (null on a first one). The new pixels
 * draw in as `elapsed`, the gallery's clock, runs.
 */
export function Frame({
  at,
  seen,
  elapsed,
  layout,
  onStudy,
}: {
  at: GalleryTopic;
  seen: PaintCutOffs | null;
  elapsed: number;
  layout: GalleryLayout;
  onStudy: () => void;
}) {
  const t = useTranslations();
  const still = useReduceMotion();
  const playSound = usePlaySound();
  const [open, setOpen] = useState(false);
  const name = t(`topics.names.${at.topic}`);
  const finished = isFinished(at);
  const cells = paintedCells(at.topic, paintCutOffs(at), seen);
  const fresh = freshCount(cells);

  return (
    <View style={[g.frame, { width: layout.frame }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("gallery.pictureAria", {
          name,
          painted: at.painted,
          words: at.words,
          sketched: wordStates(at).sketched,
        })}
        onPress={() => {
          playSound("click");
          setOpen(true);
        }}
      >
        <Picture
          cells={cells}
          cell={layout.cell}
          arrived={arrivedAt(fresh, elapsed)}
          finished={finished}
        >
          {finished && fresh > 0 && !still && <Sparkle />}
        </Picture>
      </Pressable>
      <FrameText name={name} at={at} text={layout.text} />
      <View style={g.studyRow}>
        <StudyTopic
          name={name}
          quiet
          close={layout.closeStudy}
          onPress={onStudy}
        />
        {fresh > 0 && (
          <Text
            accessibilityLabel={t("gallery.freshAria", { n: fresh })}
            style={[styles.plus, { fontSize: layout.text + 1 }]}
          >
            +{fresh}
          </Text>
        )}
      </View>
      {open && (
        <PictureDialog
          at={at}
          name={name}
          onStudy={onStudy}
          onClose={() => setOpen(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  plus: {
    fontFamily: fonts.pixelBold,
    letterSpacing: 1,
    color: colors.player,
  },
});
