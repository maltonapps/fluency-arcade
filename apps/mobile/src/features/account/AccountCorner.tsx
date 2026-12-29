import {
  type ComponentRef,
  type KeyboardEvent,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  type View,
} from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { usePremium } from "@/features/premium/usePremium";
import { useSettings } from "@/features/settings/SettingsProvider";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts } from "@/theme/theme";

import { AccountInitial } from "./AccountInitial";
import { AccountMenu } from "./AccountMenu";
import { authClient } from "./authClient";
import { MenuPopup } from "./MenuPopup";
import { MENU_BUTTON } from "./menuRoles";

/** The menu's gap below the button. */
const DROP = 10;

/** The website's 5 × 3 caret, which says the button opens a menu. */
const CARET_ROWS = ["11111", "01110", "00100"] as const;

/**
 * The account button and its menu. On a phone the hub's corner (round 54,
 * option B, R54BApp): one button, the account's initial, its edge yellow
 * while the menu is open. On a desktop it has the account's name too, in the
 * frame of every page's corner (`PageCorner`). The menu opens under it and
 * stays there as a window is resized.
 */
export function AccountCorner() {
  const t = useTranslations();
  const wide = useWide();
  const { packId } = useSettings();
  const { data } = authClient.useSession();
  const { width, height } = useWindowDimensions();
  // Read with the page, so the menu opens with its row in place.
  const premiumShown = usePremium().data?.onSale === true;
  const button = useRef<ComponentRef<typeof View>>(null);
  // Where the menu opens, measured from the button; null while closed.
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);
  const isOpen = at != null;

  const open = () => {
    button.current?.measureInWindow((x, y, w, h) => {
      setAt({ top: y + h + DROP, right: x + w });
    });
  };

  // ↓ opens it too, as on the website.
  const openByKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      open();
    }
  };

  const close = () => {
    setAt(null);
  };

  const follow = useEffectEvent(() => {
    if (isOpen) {
      open();
    }
  });

  useEffect(() => {
    follow();
  }, [width, height]);

  // Only a signed-in player reaches a page with it (the protected routes); the
  // session is gone only in the moment signing out takes.
  if (data == null) {
    return null;
  }

  const name = data.user.username ?? data.user.name;
  const label = t("account.accountAria", { name });

  return (
    <>
      <Pressable
        ref={button}
        accessibilityRole="button"
        accessibilityLabel={label}
        aria-expanded={isOpen}
        onPress={open}
        {...MENU_BUTTON}
        // The browser's own event, which React Native's types don't name.
        {...({ onKeyDown: openByKey } as object)}
        style={({ hovered }) =>
          wide
            ? [
                styles.chip,
                hovered && styles.chipHover,
                isOpen && styles.chipOpen,
              ]
            : [styles.button, isOpen && styles.open]
        }
      >
        <AccountInitial name={name} />
        {wide && (
          <>
            <Text numberOfLines={1} style={styles.name}>
              {name.toUpperCase()}
            </Text>
            <PixelArt rows={CARET_ROWS} px={2} color={colors.line} />
          </>
        )}
      </Pressable>
      {isOpen && (
        <MenuPopup at={at} label={label} opener={button} onClose={close}>
          <AccountMenu
            name={name}
            packId={packId}
            premiumShown={premiumShown}
            onClose={close}
          />
        </MenuPopup>
      )}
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
  // A cell of the corner's frame, a line between it and the sound button.
  chip: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    gap: 10,
    maxWidth: 264,
    paddingLeft: 4,
    paddingRight: 12,
    borderLeftWidth: BORDER,
    borderColor: colors.line,
  },
  chipHover: { backgroundColor: colors.tileHover },
  chipOpen: { backgroundColor: "#4e4670" },
  // A long name is cut short; the button's label has it whole.
  name: {
    flexShrink: 1,
    fontFamily: fonts.pixel,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.board,
  },
});
