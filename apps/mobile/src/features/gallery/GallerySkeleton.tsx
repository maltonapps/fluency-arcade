import { TOPICS } from "@fluency-arcade/core/packs/topics";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { FrameGrid } from "./FrameGrid";
import { TwoLines } from "./FrameText";
import { GalleryHead } from "./GalleryHead";
import type { GalleryLayout } from "./galleryLayout";
import { galleryStyles as g, LINE } from "./galleryStyles";
import { Picture } from "./Picture";

/** One frame's blank canvas, and flat blocks where its name, its line and STUDY will be. */
function BlankFrame({ layout }: { layout: GalleryLayout }) {
  const { text } = layout;

  return (
    <View style={[g.frame, { width: layout.frame }]}>
      <Picture cells={[]} cell={layout.cell} />
      <View style={[g.block, styles.name]}>
        <TwoLines style={{ fontSize: text, lineHeight: LINE * text }} />
      </View>
      <View style={[g.block, styles.line]}>
        <Text
          style={[
            g.line,
            styles.unseen,
            { fontSize: text - 1, lineHeight: LINE * (text - 1) },
          ]}
        >
          0
        </Text>
      </View>
      <View style={g.studyRow}>
        <View style={[g.block, styles.study]} />
      </View>
    </View>
  );
}

/**
 * The gallery while the pack's words, the last visit's paint and the
 * Wordbook load, from the loaded frame's own parts, so nothing moves when
 * the numbers arrive. `frames` is how many topics the pack offers: every
 * one until its words are read, as every pack offers them all today.
 * Hidden from screen readers but for one LOADING… line.
 */
export function GallerySkeleton({
  language,
  frames = TOPICS.length,
  layout,
}: {
  language: string;
  frames?: number;
  layout: GalleryLayout;
}) {
  const t = useTranslations();

  return (
    <>
      <Text
        accessibilityRole="text"
        accessibilityLiveRegion="polite"
        style={styles.status}
      >
        {t("gallery.loading")}
      </Text>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.skeleton}
      >
        <GalleryHead language={language} done={null} layout={layout} />
        <FrameGrid
          items={Array.from({ length: frames }, (_, i) => i)}
          layout={layout}
        >
          {() => <BlankFrame layout={layout} />}
        </FrameGrid>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  // Read out, not shown: the blocks are what a sighted player sees.
  status: { position: "absolute", width: 1, height: 1, opacity: 0 },
  skeleton: { gap: 16 },
  unseen: { opacity: 0 },
  name: { width: "80%", marginLeft: 4 },
  line: { width: "90%", marginLeft: 4 },
  study: { width: 76, height: 44 },
});
