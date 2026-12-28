import { StyleSheet, Text, View } from "react-native";

import type { GalleryLayout } from "./galleryLayout";
import { galleryStyles as g } from "./galleryStyles";

/** The gallery's line over its frames: the pack's language and how many pictures are finished, a flat block while it isn't known (null). */
export function GalleryHead({
  language,
  done,
  layout,
}: {
  language: string;
  done: string | null;
  layout: GalleryLayout;
}) {
  return (
    <View style={[g.head, layout.headRow && g.headRow]}>
      <Text style={g.lang}>{language.toUpperCase()}</Text>
      {done === null ? (
        <View style={[g.block, styles.doneBlock]}>
          <Text style={[g.done, styles.unseen]}>0</Text>
        </View>
      ) : (
        <Text style={g.done}>{done}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  doneBlock: { width: 200 },
  // Its line's height, at the phone's own text size.
  unseen: { opacity: 0 },
});
