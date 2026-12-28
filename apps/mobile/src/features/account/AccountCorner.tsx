import { type ComponentRef, useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { usePremium } from "@/features/premium/usePremium";
import { langProps } from "@/lib/langProps";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

import { AccountInitial } from "./AccountInitial";
import { AccountMenu } from "./AccountMenu";
import { authClient } from "./authClient";

/** The menu's width, and its gap below the button. */
const MENU_WIDTH = 290;
const DROP = 10;

/**
 * The hub's corner (round 54, option B, R54BApp): one button, the
 * account's initial, opening the account menu under it. The edge turns yellow while the menu is open. Tapping outside the
 * menu or the device's back closes it.
 */
export function AccountCorner({ packId }: { packId: string }) {
  const t = useTranslations();
  const lang = useLocale();
  const { data } = authClient.useSession();
  // Read with the hub, so the menu opens with its row in place.
  const premiumShown = usePremium().data?.onSale === true;
  const button = useRef<ComponentRef<typeof View>>(null);
  // Where the menu opens, measured from the button; null while closed.
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);

  const open = () => {
    button.current?.measureInWindow((x, y, width, height) => {
      setAt({ top: y + height + DROP, right: x + width });
    });
  };

  const close = () => {
    setAt(null);
  };

  // Only a signed-in player reaches the hub (the protected routes); the
  // session is gone only in the moment signing out takes.
  if (data == null) {
    return null;
  }

  const name = data.user.username ?? data.user.name;

  return (
    <>
      <Pressable
        ref={button}
        accessibilityRole="button"
        accessibilityLabel={t("account.accountAria", { name })}
        aria-expanded={at != null}
        onPress={open}
        style={[styles.button, at != null && styles.open]}
      >
        <AccountInitial name={name} />
      </Pressable>
      <Modal
        transparent
        visible={at != null}
        animationType="none"
        statusBarTranslucent
        onRequestClose={close}
      >
        <Pressable
          accessibilityLabel={t("title.close")}
          onPress={close}
          style={StyleSheet.absoluteFill}
        />
        {at != null && (
          <View
            accessibilityViewIsModal
            // The interface language, for VoiceOver (iOS only in React Native).
            {...langProps(lang)}
            style={[styles.menu, { top: at.top, left: at.right - MENU_WIDTH }]}
          >
            <AccountMenu
              name={name}
              packId={packId}
              premiumShown={premiumShown}
              onClose={close}
            />
          </View>
        )}
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    width: 44,
    height: 44,
    borderWidth: BORDER,
    borderColor: colors.line,
  },
  open: { borderColor: colors.accent },
  menu: {
    position: "absolute",
    width: MENU_WIDTH,
    gap: 4,
    padding: 14,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
});
