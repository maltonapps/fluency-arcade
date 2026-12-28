import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { OfflinePlayRow } from "@/features/offline-play/OfflinePlayRow";
import { usePremium } from "@/features/premium/usePremium";
import { NotificationsRow } from "@/features/reminder/NotificationsRow";
import { SLOP_44, SLOP_44_ROOM } from "@/lib/tapSlop";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { accountsQuery } from "./accountQueries";
import { accountStyles } from "./accountStyles";
import { authClient } from "./authClient";
import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { unanswered } from "./readLimit";
import { SignInMethods } from "./SignInMethods";
import { UsernameDialog } from "./UsernameDialog";

/** The board's USERNAME, with its CHANGE. */
function Username({
  username,
  onChange,
}: {
  username: string;
  onChange: () => void;
}) {
  const t = useTranslations();
  const wide = useWide();

  return (
    <View style={styles.section}>
      <Text
        accessibilityRole="header"
        style={[styles.label, wide && styles.wideLabel]}
      >
        {t("account.username.title")}
      </Text>
      <View style={styles.usernameLine}>
        <Text numberOfLines={1} style={styles.username}>
          {username.toUpperCase()}
        </Text>
        <PixelButton
          variant="quiet"
          label={t("account.username.change")}
          accessibilityLabel={t("account.username.changeAria")}
          onPress={onChange}
          style={[
            accountStyles.outlined,
            styles.change,
            wide && accountStyles.wideChange,
          ]}
          hoverStyle={accountStyles.outlinedHover}
          labelStyle={[
            accountStyles.outlinedLabel,
            styles.changeLabel,
            wide && accountStyles.wideChangeLabel,
          ]}
          hitSlop={SLOP_44}
        />
      </View>
    </View>
  );
}

/**
 * DELETE ACCOUNT under the board. On a desktop it comes in once the sign-in
 * methods are read, or can't be, and then stays: EMAIL's row or TRY AGAIN
 * would push it down.
 */
function DeleteAccount({ onPress }: { onPress: () => void }) {
  const t = useTranslations();
  const wide = useWide();
  const { data: accounts, isError, isPaused } = useQuery(accountsQuery);
  const [settled, setSettled] = useState(false);

  if (!settled && (accounts || unanswered({ isError, isPaused }))) {
    setSettled(true);
  }

  if (wide && !settled) {
    return null;
  }

  return (
    <View style={wide && styles.wideDeleteRow}>
      <Text
        accessibilityRole="button"
        onPress={onPress}
        style={[styles.delete, wide && styles.wideDelete]}
      >
        {t("account.delete.button")}
      </Text>
    </View>
  );
}

/**
 * The account page (the web's `AccountSettings`, round 47, option A at
 * phone width): one board with the USERNAME and its CHANGE, the
 * SIGN-IN METHODS, NOTIFICATIONS (round 50, A3) and, while premium is on
 * sale, OFFLINE PLAY (#1472), and DELETE ACCOUNT under it. Only a signed-in player
 * reaches it (the protected routes); the session is gone only in the moment
 * deleting the account takes.
 */
export function AccountPage() {
  const t = useTranslations();
  const { data, refetch } = authClient.useSession();
  const { data: premium } = usePremium();
  const wide = useWide();
  const [dialog, setDialog] = useState<"username" | "delete" | null>(null);

  if (data == null) {
    return <Screen>{null}</Screen>;
  }

  const username = data.user.username ?? data.user.name;

  // The session's cookie keeps the account for a few minutes: read it afresh.
  const showSaved = async () => {
    await refetch({ query: { disableCookieCache: true } });
    setDialog(null);
  };

  return (
    <Screen>
      <AreaHeader title={t("account.page.title")} strip={colors.line} />
      <ScrollView
        contentContainerStyle={[styles.page, wide && styles.widePage]}
      >
        <View
          accessibilityLabel={t("account.page.settingsAria")}
          style={[styles.board, wide && styles.wideBoard]}
        >
          <Username
            username={username}
            onChange={() => setDialog("username")}
          />
          <View style={accountStyles.rule} />
          <SignInMethods email={data.user.email} />
          <NotificationsRow />
          {premium?.onSale && <OfflinePlayRow locked={!premium.premium} />}
        </View>
        <DeleteAccount onPress={() => setDialog("delete")} />
      </ScrollView>
      {dialog === "username" && (
        <UsernameDialog
          username={username}
          onSaved={showSaved}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "delete" && (
        <DeleteAccountDialog onClose={() => setDialog(null)} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Room for the board's shadow.
  page: { gap: 16, paddingTop: 18, paddingRight: 8, paddingBottom: 24 },
  board: {
    gap: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.line,
    boxShadow: pixelShadow(8, colors.line),
  },
  // The website's desktop board, 512 wide in the middle, with room for its shadow.
  widePage: { gap: 17.6, paddingTop: 10, alignItems: "center" },
  wideBoard: {
    width: 512,
    maxWidth: "100%",
    paddingHorizontal: 24,
    paddingTop: 19.2,
    paddingBottom: 17.6,
    boxShadow: pixelShadow(10, colors.line),
  },
  section: { gap: 8 },
  label: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 3,
    color: colors.muted,
  },
  wideLabel: { fontSize: 10.4 },
  usernameLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    ...SLOP_44_ROOM,
  },
  username: {
    flex: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    letterSpacing: 3,
    color: colors.ink,
  },
  change: { paddingHorizontal: 16 },
  changeLabel: { fontSize: 14, letterSpacing: 2 },
  // Quiet on purpose: underlined red text under the board, the web's lighter red for the dark grid.
  delete: {
    alignSelf: "flex-start",
    paddingVertical: 12,
    fontFamily: fonts.pixel,
    fontSize: 14,
    letterSpacing: 1,
    color: colors.deleteInk,
    textDecorationLine: "underline",
  },
  // In line with the board's left edge.
  wideDeleteRow: { width: 512, maxWidth: "100%" },
  // The focus corners are placed on it.
  wideDelete: { position: "relative", fontSize: 12 },
});
