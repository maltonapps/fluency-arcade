import type { ComponentRef, ReactNode, RefObject } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { langProps } from "@/lib/langProps";

import { MENU_WIDTH, menuStyles } from "./menuStyles";

export type MenuPopupProps = {
  /** Where the menu opens: its top, and its right edge. */
  at: { top: number; right: number };
  /** Its accessible name, in a browser. */
  label: string;
  /** The button that opened it. */
  opener: RefObject<ComponentRef<typeof View> | null>;
  onClose: () => void;
  children: ReactNode;
};

/** The account menu's box over the screen. Tapping outside it or the device's back closes it. */
export function MenuPopup({ at, onClose, children }: MenuPopupProps) {
  const t = useTranslations();
  const lang = useLocale();

  return (
    <Modal
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        accessibilityLabel={t("title.close")}
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View
        accessibilityViewIsModal
        // The interface language, for VoiceOver (iOS only in React Native).
        {...langProps(lang)}
        style={[
          menuStyles.menu,
          styles.place,
          { top: at.top, left: at.right - MENU_WIDTH },
        ]}
      >
        {children}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  place: { position: "absolute" },
});
