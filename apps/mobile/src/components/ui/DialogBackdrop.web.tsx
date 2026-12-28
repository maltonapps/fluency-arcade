import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { useWide } from "@/lib/WideScreen";

/** The screen behind a dialog: on a desktop layout dimmed and softly blurred (`web.css`), and a press on it closes the dialog, as on the website. */
export function DialogBackdrop({
  onClose,
  children,
}: {
  onClose: () => void;
  children: ReactNode;
}) {
  const wide = useWide();

  return (
    <View
      style={[styles.backdrop, wide && styles.wide]}
      {...(wide && { dataSet: { dialogBackdrop: true } })}
      // As the press starts, so dragging out of a box in the dialog isn't one.
      onPointerDown={(e) => {
        if (wide && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 16,
    backgroundColor: "rgba(42, 36, 64, 0.8)",
  },
  wide: { alignItems: "center", backgroundColor: "rgba(20, 16, 34, 0.6)" },
});
