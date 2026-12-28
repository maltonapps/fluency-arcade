import type { AccessibilityRole } from "react-native";

/** What the account menu's rows are to a screen reader: buttons on a phone, and a menu's items in a browser (`menuRoles.web.ts`). */
export const MENU_ROLES: Record<"row" | "setting", AccessibilityRole> & {
  /** A row that opens nothing now. */
  off?: AccessibilityRole;
} = { row: "button", setting: "switch" };

/** What the account button says it opens, in a browser. */
export const MENU_BUTTON: object = {};
