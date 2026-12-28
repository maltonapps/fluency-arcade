import {
  type ComponentRef,
  type KeyboardEvent,
  useEffect,
  useEffectEvent,
  useRef,
} from "react";
import {
  Modal,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";
import { useLocale } from "use-intl";

import { langProps } from "@/lib/langProps";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useWide } from "@/lib/WideScreen";

import type { MenuPopupProps } from "./MenuPopup";
import { MENU_WIDTH, menuStyles } from "./menuStyles";

/** The rows the keys move between: not DAILY once it is done. */
const ROWS = '[role^="menuitem"]:not([aria-disabled="true"])';

/** Room kept between the menu and the window's bottom edge. */
const MARGIN = 16;

/** What a key pressed in the menu does, beside the arrows between its rows: see `MenuPopup`. */
function menuKey(e: KeyboardEvent, menu: HTMLElement, rows: HTMLElement[]) {
  // A key in ABOUT's dialog, which React hands on from its place in the menu.
  if (!(e.target instanceof HTMLElement) || !menu.contains(e.target)) {
    return;
  }

  const onMenu = e.target === menu;
  const first = e.key === "Home" || (onMenu && e.key === "ArrowDown");
  const last = e.key === "End" || (onMenu && e.key === "ArrowUp");

  if (first || last) {
    rows.at(first ? 0 : -1)?.focus();
  } else if (e.key === " " && !onMenu) {
    if (!e.repeat) {
      e.target.click();
    }
  } else if (e.key !== "Tab") {
    return;
  }

  e.preventDefault();
}

/**
 * The account menu's box in a browser, with the website's names and keys.
 * react-native-web's `Modal` closes it with Escape and keeps the focus in it;
 * the arrows are `useArrowFocus`. What is left is a menu's own: a keyboard
 * starts on the first row and a mouse on the menu itself, Home and End go to
 * its ends, Space presses a row (react-native-web's only presses buttons),
 * Tab stays, and the focus goes back to the button that opened it (Safari
 * doesn't focus a button that is clicked, so `Modal` can't).
 */
export function MenuPopup({
  at,
  label,
  opener,
  onClose,
  children,
}: MenuPopupProps) {
  const lang = useLocale();
  const wide = useWide();
  const { height } = useWindowDimensions();
  const s = wide?.s ?? 1;
  const menu = useRef<ComponentRef<typeof View>>(null);
  // react-native-web's refs are the browser's own elements.
  const element = () => menu.current as HTMLElement | null;
  const rows = () =>
    Array.from(element()?.querySelectorAll<HTMLElement>(ROWS) ?? []);

  useArrowFocus(menu);

  const openFocus = useEffectEvent(() => {
    const button = opener.current as HTMLElement | null;
    const byKey = button?.matches(":focus-visible") ?? false;

    (byKey ? rows().at(0) : element())?.focus({ preventScroll: true });

    return button;
  });

  useEffect(() => {
    const button = openFocus();

    return () => button?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    const box = element();

    if (box) {
      menuKey(e, box, rows());
    }
  };

  return (
    <Modal transparent animationType="none" onRequestClose={onClose}>
      <View
        style={StyleSheet.absoluteFill}
        // As the press starts, as on the website.
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      />
      <View style={[styles.place, { top: at.top, left: at.right }]}>
        <View
          ref={menu}
          role="menu"
          aria-label={label}
          tabIndex={-1}
          {...langProps(lang)}
          // The browser's own event, which React Native's types don't name.
          {...({ onKeyDown } as object)}
          style={[
            menuStyles.menu,
            wide && menuStyles.wideMenu,
            {
              zoom: s,
              marginLeft: -(wide ? WIDE_WIDTH : MENU_WIDTH),
              maxHeight: (height - at.top - MARGIN) / s,
              overflowY: "auto",
            } as ViewStyle,
          ]}
        >
          {children}
        </View>
      </View>
    </Modal>
  );
}

/** The website's menu, before the window's size step. */
const WIDE_WIDTH = menuStyles.wideMenu.width;

const styles = StyleSheet.create({
  place: { position: "absolute" },
});
