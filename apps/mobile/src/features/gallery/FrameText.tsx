import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";
import { isFinished } from "@fluency-arcade/core/features/gallery/paintedCells";
import { StyleSheet, Text, type TextStyle, View } from "react-native";
import { useTranslations } from "use-intl";

import { galleryStyles as g, LINE } from "./galleryStyles";

/** Two lines of a name's text, unseen: the room it always has, at the phone's own text size. */
export function TwoLines({
  style,
}: {
  style: Pick<TextStyle, "fontSize" | "lineHeight">;
}) {
  return (
    <Text
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[g.name, styles.room, style]}
    >
      {"x\nx"}
    </Text>
  );
}

/** The topic's name, always with two lines of room so the frames stay level, and its painted words out of all. */
export function FrameText({
  name,
  at,
  text,
}: {
  name: string;
  at: GalleryTopic;
  text: number;
}) {
  const t = useTranslations();
  const lineHeight = LINE * text;

  return (
    <>
      <View style={styles.name}>
        <TwoLines style={{ fontSize: text, lineHeight }} />
        <Text
          accessibilityRole="header"
          style={[g.name, styles.fill, { fontSize: text, lineHeight }]}
        >
          {name}
        </Text>
      </View>
      <Text
        style={[g.line, { fontSize: text - 1, lineHeight: LINE * (text - 1) }]}
      >
        {isFinished(at)
          ? t("gallery.finished", { words: at.words })
          : t("gallery.painted", { painted: at.painted, words: at.words })}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  name: { flexDirection: "row" },
  fill: { flex: 1 },
  // Beside the name, taking none of its width.
  room: { width: 12, marginRight: -16, opacity: 0 },
});
