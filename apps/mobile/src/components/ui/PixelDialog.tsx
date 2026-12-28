import type { ReactNode } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { langProps } from "@/lib/langProps";
import { usePhoneColumn } from "@/lib/phoneColumn";
import { useReturnFocus } from "@/lib/useReturnFocus";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { DialogBackdrop } from "./DialogBackdrop";

/**
 * A pop-up over the screen: its `title` and × in a head over `children`,
 * on a gold shadow, as an arcade game's HOW TO PLAY. × or the device's
 * back closes it. It is as wide as the screen leaves room for, or `width`,
 * in the middle. On a desktop layout it has the website's look, `wideWidth`
 * wide before the window's size step.
 */
export function PixelDialog({
  title,
  width,
  wideWidth = 820,
  onClose,
  children,
}: {
  title: string;
  width?: number;
  wideWidth?: number;
  onClose: () => void;
  children: ReactNode;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const column = usePhoneColumn();
  const wide = useWide();

  useReturnFocus();

  return (
    <Modal
      transparent
      animationType="none"
      onRequestClose={onClose}
      // The dialog's name in a browser, where it is the dialog itself.
      aria-label={title}
    >
      <DialogBackdrop onClose={onClose}>
        <View
          style={[
            styles.dialog,
            wide
              ? [
                  styles.wide,
                  { zoom: wide.s, width: width ?? wideWidth } as ViewStyle,
                ]
              : [column, width !== undefined && { width, alignSelf: "center" }],
          ]}
          accessibilityViewIsModal
          // The interface language, for VoiceOver (iOS only in React Native).
          {...langProps(lang)}
        >
          <View style={[styles.head, wide && styles.wideHead]}>
            <Text
              accessibilityRole="header"
              style={[styles.title, wide && styles.wideTitle]}
            >
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("title.close")}
              onPress={onClose}
              style={({ hovered }) => [
                styles.close,
                wide && styles.wideClose,
                wide && hovered && styles.closeHover,
              ]}
            >
              <Text style={[styles.closeMark, wide && styles.wideMark]}>×</Text>
            </Pressable>
          </View>
          {children}
        </View>
      </DialogBackdrop>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
  // The website's dialog: with its children's own 16, 32 above and below and 36 at the sides.
  wide: {
    maxWidth: "100%",
    maxHeight: "100%",
    paddingVertical: 16,
    paddingHorizontal: 20,
    boxShadow: pixelShadow(10, colors.accent),
  },
  wideHead: { paddingTop: 16, paddingHorizontal: 16, borderBottomWidth: 0 },
  wideTitle: { paddingVertical: 0, fontSize: 32 },
  wideClose: {
    width: 40,
    height: 40,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  closeHover: { backgroundColor: colors.track },
  wideMark: { fontSize: 22 },
});
