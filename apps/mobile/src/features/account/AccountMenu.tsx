import { type Href, usePathname, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { FeedbackRow } from "@/features/feedback/FeedbackRow";
import { useDropReads } from "@/features/offline-play/useOfflinePlay";
import { PremiumRow } from "@/features/premium/PremiumRow";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts } from "@/theme/theme";

import { AboutRow } from "./About";
import { AccountInitial } from "./AccountInitial";
import { authClient } from "./authClient";
import { DailyRow } from "./DailyRow";
import { MENU_ROLES } from "./menuRoles";
import { AccountRow, LanguageRow, WordbookRow } from "./MenuRows";
import { menuStyles } from "./menuStyles";
import { signOut } from "./signOut";
import { SoundMenuRow } from "./SoundMenuRow";

/**
 * The account menu (round 54, option B, R54BApp), in the web menu's
 * order: the account's name, SOUND with its OFF / ON switch, WORDBOOK,
 * DAILY, PREMIUM while it is on sale, LANGUAGE with the chosen language, ACCOUNT, SEND FEEDBACK, then
 * the app's own ABOUT and SIGN OUT. SOUND leaves the menu open so the
 * player sees the switch change, and ABOUT opens its dialog over it; every
 * other row closes it and opens its screen, and signing out lands on
 * sign-in. On a desktop SOUND has its own button beside the menu's, so its
 * row isn't here. The rows about a language wait until one is chosen (the
 * account page opened by its address).
 */
export function AccountMenu({
  name,
  packId,
  premiumShown,
  onClose,
}: {
  name: string;
  packId: string | null;
  /** Whether premium is on sale, so its row shows. */
  premiumShown: boolean;
  onClose: () => void;
}) {
  const t = useTranslations();
  const router = useRouter();
  const dropReads = useDropReads();
  const [signOutFailed, setSignOutFailed] = useState(false);

  const wide = useWide() !== null;
  const pathname = usePathname();

  const open = (href: Href) => () => {
    onClose();

    // The page the menu is on is already open.
    if (href !== pathname) {
      router.push(href);
    }
  };

  const leave = async () => {
    // The session ends on the phone either way: the protected routes land on
    // sign-in and drop the hub from the back stack. The menu is still here to
    // say it failed only when the phone couldn't end it.
    const done = await signOut(dropReads, () => authClient.signOut());

    setSignOutFailed(!done);

    if (done) {
      onClose();
    }
  };

  return (
    <>
      <View style={[styles.head, wide && styles.wideHead]}>
        <AccountInitial name={name} large={wide} />
        <Text numberOfLines={1} style={[styles.name, wide && styles.wideName]}>
          {name.toUpperCase()}
        </Text>
      </View>
      {!wide && <SoundMenuRow />}
      {packId != null && (
        <>
          <WordbookRow packId={packId} onPress={open("/wordbook")} />
          <DailyRow packId={packId} onPress={open("/daily")} />
        </>
      )}
      {premiumShown && <PremiumRow onPress={open("/premium")} />}
      {packId != null && (
        <LanguageRow packId={packId} onPress={open("/language")} />
      )}
      <AccountRow onPress={open("/account")} />
      <FeedbackRow onClose={onClose} />
      <AboutRow />
      {signOutFailed && (
        <Text accessibilityRole="alert" style={styles.error}>
          {t("account.signOutFailed")}
        </Text>
      )}
      <Pressable
        accessibilityRole={MENU_ROLES.row}
        onPress={() => void leave()}
        style={({ hovered }) =>
          wide
            ? [styles.wideLast, hovered && styles.wideLastHover]
            : [menuStyles.row, styles.last]
        }
      >
        <Text
          style={[
            menuStyles.rowName,
            wide ? styles.wideSignOut : styles.signOut,
          ]}
        >
          {t("account.signOut")}
        </Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 4,
    paddingHorizontal: 8,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: colors.line,
  },
  // The website's desktop menu: no lines, and SIGN OUT a button of its own.
  wideHead: {
    gap: 12,
    paddingTop: 0,
    paddingHorizontal: 0,
    paddingBottom: 0,
    borderBottomWidth: 0,
  },
  wideName: { fontSize: 18, letterSpacing: 1 },
  wideLast: {
    alignSelf: "flex-start",
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 14,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  wideLastHover: { backgroundColor: colors.track },
  wideSignOut: { fontSize: 16, letterSpacing: 1 },
  name: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 17,
    letterSpacing: 2,
    color: colors.ink,
  },
  last: {
    minHeight: 46,
    marginTop: 4,
    borderTopWidth: 2,
    borderTopColor: colors.line,
  },
  signOut: { color: colors.badInk },
  error: {
    paddingHorizontal: 8,
    fontFamily: fonts.words,
    fontSize: 15,
    color: colors.badInk,
  },
});
