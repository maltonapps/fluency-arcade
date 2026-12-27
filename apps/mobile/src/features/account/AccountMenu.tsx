import { useQueryClient } from "@tanstack/react-query";
import { type Href, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { FeedbackRow } from "@/features/feedback/FeedbackRow";
import { PremiumRow } from "@/features/premium/PremiumRow";
import { colors, fonts } from "@/theme/theme";

import { AboutRow } from "./About";
import { AccountInitial } from "./AccountInitial";
import { authClient } from "./authClient";
import { AccountRow, DailyRow, LanguageRow, WordbookRow } from "./MenuRows";
import { menuStyles } from "./menuStyles";
import { SoundMenuRow } from "./SoundMenuRow";

/**
 * The hub corner's menu (round 54, option B, R54BApp), in the web menu's
 * order: the account's name, SOUND with its OFF / ON switch, WORDBOOK,
 * DAILY, PREMIUM while it is on sale, LANGUAGE with the chosen language, ACCOUNT, SEND FEEDBACK, then
 * the app's own ABOUT and SIGN OUT. SOUND leaves the menu open so the
 * player sees the switch change, and ABOUT opens its dialog over it; every
 * other row closes it and opens its screen, and signing out lands on
 * sign-in.
 */
export function AccountMenu({
  name,
  packId,
  premiumShown,
  onClose,
}: {
  name: string;
  packId: string;
  /** Whether premium is on sale, so its row shows. */
  premiumShown: boolean;
  onClose: () => void;
}) {
  const t = useTranslations();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [signOutFailed, setSignOutFailed] = useState(false);

  const open = (href: Href) => () => {
    onClose();
    router.push(href);
  };

  const signOut = async () => {
    try {
      // Better Auth reports a refused sign-out in `error`, not by throwing.
      const { error } = await authClient.signOut();

      setSignOutFailed(error != null);

      if (!error) {
        // Nothing the account read stays in the app. The protected routes
        // open sign-in and drop the hub from the back stack. Not `clear()`,
        // which would also drop a daily reminder change still waiting to run.
        queryClient.removeQueries();
        onClose();
      }
    } catch {
      // Offline: still signed in, and the menu says so.
      setSignOutFailed(true);
    }
  };

  return (
    <>
      <View style={styles.head}>
        <AccountInitial name={name} />
        <Text numberOfLines={1} style={styles.name}>
          {name.toUpperCase()}
        </Text>
      </View>
      <SoundMenuRow />
      <WordbookRow packId={packId} onPress={open("/wordbook")} />
      <DailyRow packId={packId} onPress={open("/daily")} />
      {premiumShown && <PremiumRow onPress={open("/premium")} />}
      <LanguageRow packId={packId} onPress={open("/language")} />
      <AccountRow onPress={open("/account")} />
      <FeedbackRow onClose={onClose} />
      <AboutRow />
      {signOutFailed && (
        <Text accessibilityRole="alert" style={styles.error}>
          {t("account.signOutFailed")}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => void signOut()}
        style={[menuStyles.row, styles.last]}
      >
        <Text style={[menuStyles.rowName, styles.signOut]}>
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
