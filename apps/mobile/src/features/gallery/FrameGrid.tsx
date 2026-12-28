import { Fragment, type ReactNode } from "react";
import { View } from "react-native";

import type { GalleryLayout } from "./galleryLayout";
import { galleryStyles as g } from "./galleryStyles";

/** The frames in rows of `layout.columns`, in the middle of the screen; a last row that isn't full starts at the left. */
export function FrameGrid<T>({
  items,
  layout: { columns, gap, rowGap },
  label,
  children,
}: {
  items: readonly T[];
  layout: GalleryLayout;
  /** What the frames are, read out; none for the skeleton's. */
  label?: string;
  children: (item: T) => ReactNode;
}) {
  const rows = Array.from(
    { length: Math.ceil(items.length / columns) },
    (_, i) => items.slice(i * columns, (i + 1) * columns),
  );

  return (
    <View
      accessibilityRole="list"
      accessibilityLabel={label}
      style={[g.frames, { gap: rowGap }]}
    >
      {/* Index keys: the frames never move. */}
      {rows.map((row, i) => (
        <View key={i} style={[g.row, { gap }]}>
          {row.map((item, j) => (
            <Fragment key={j}>{children(item)}</Fragment>
          ))}
        </View>
      ))}
    </View>
  );
}
