import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { langProps } from "@/lib/langProps";
import { usePhoneColumn } from "@/lib/phoneColumn";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/**
 * A pop-up over the screen: its `title` and × in a head over `children`,
 * on a gold shadow, as an arcade game's HOW TO PLAY. × or the device's
 * back closes it. It is as wide as the screen leaves room for, or `width`,
 * in the middle.
 */
export function PixelDialog({
  title,
  width,
  onClose,
  children,
}: {
  title: string;
  width?: number;
  onClose: () => void;
  children: ReactNode;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const column = usePhoneColumn();

  return (
    <Modal
      transparent
      animationType="none"
      onRequestClose={onClose}
      // The dialog's name in a browser, where it is the dialog itself.
      aria-label={title}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.dialog,
            column,
            width !== undefined && { width, alignSelf: "center" },
          ]}
          accessibilityViewIsModal
          // The interface language, for VoiceOver (iOS only in React Native).
          {...langProps(lang)}
        >
          <View style={styles.head}>
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("title.close")}
              onPress={onClose}
              style={styles.close}
            >
              <Text style={styles.closeMark}>×</Text>
            </Pressable>
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 16,
    backgroundColor: "rgba(42, 36, 64, 0.8)",
  },
  dialog: {
    maxHeight: "90%",
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8, colors.accent),
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 16,
    borderBottomWidth: 3,
    borderColor: colors.track,
  },
  // Wraps beside the ×, which stays in the head on a narrow phone.
  title: {
    flexShrink: 1,
    // A title of two lines keeps clear of the border; one is no taller than the ×.
    paddingVertical: 8,
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    letterSpacing: 3,
    color: colors.ink,
  },
  close: {
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 48,
  },
  closeMark: { fontFamily: fonts.pixelBold, fontSize: 28, color: colors.ink },
});
