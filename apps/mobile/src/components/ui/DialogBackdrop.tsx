import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

/** The dimmed screen behind a dialog. A desktop's is `DialogBackdrop.web.tsx`. */
export const DialogBackdrop = ({
  children,
}: {
  onClose: () => void;
  children: ReactNode;
}) => <View style={styles.backdrop}>{children}</View>;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 16,
    backgroundColor: "rgba(42, 36, 64, 0.8)",
  },
});
