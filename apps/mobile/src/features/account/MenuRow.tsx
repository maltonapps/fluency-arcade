import type { ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";

import { useWide } from "@/lib/WideScreen";
import { colors } from "@/theme/theme";

import { MENU_ROLES } from "./menuRoles";
import { menuStyles } from "./menuStyles";

/** A row's insides: its mark, name and value, with a `>` on a desktop, as on the website. */
export function RowFace({
  mark,
  name,
  value,
  dim = false,
}: {
  mark: ReactNode;
  name: string;
  value?: ReactNode;
  /** DAILY once it is done: greyed, with no `>`. */
  dim?: boolean;
}) {
  const wide = useWide() !== null;

  return (
    <>
      <View style={[styles.mark, wide && styles.wideMark]}>{mark}</View>
      <Text
        style={[
          menuStyles.rowName,
          menuStyles.grow,
          wide && menuStyles.wideRowName,
          dim && styles.doneName,
        ]}
      >
        {name}
      </Text>
      {value}
      {wide && !dim && (
        <Text aria-hidden style={[menuStyles.rowName, menuStyles.wideRowName]}>
          {">"}
        </Text>
      )}
    </>
  );
}

/** One of the account menu's rows: its mark, name and an optional value; a tap closes the menu and opens its screen, or ABOUT's dialog. */
export function MenuRow({
  mark,
  name,
  value,
  label,
  onPress,
}: {
  mark: ReactNode;
  name: string;
  value?: ReactNode;
  /** The row's accessible name, when its value alone doesn't say what it is. */
  label?: string;
  onPress: () => void;
}) {
  const wide = useWide() !== null;

  return (
    <Pressable
      accessibilityRole={MENU_ROLES.row}
      accessibilityLabel={label}
      onPress={onPress}
      style={[menuStyles.row, wide && menuStyles.wideRow]}
    >
      <RowFace mark={mark} name={name} value={value} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Every row's mark in one column as wide as SOUND's speaker (9 pixels of 3), so the names line up.
  mark: { alignItems: "center", width: 27 },
  // The website's marks: a fifth bigger, in a narrower column.
  wideMark: { width: 16, zoom: 1.2 } as ViewStyle,
  doneName: { color: colors.muted },
});
