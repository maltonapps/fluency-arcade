import type { FreshSessionFailure } from "@fluency-arcade/core/features/account/freshSession";
import { playedAsHeaders } from "@fluency-arcade/core/lib/playedAsHeader";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { PixelDialog } from "@/components/ui/PixelDialog";
import { Stik } from "@/features/coach/Stik";
import { deviceLessons } from "@/features/lessons/deviceLessons";
import { useDropReads } from "@/features/offline-play/useOfflinePlay";
import { useSettings } from "@/features/settings/SettingsProvider";
import { isNarrow } from "@/lib/narrowText";
import { useInFlight } from "@/lib/useInFlight";
import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { accountStyles } from "./accountStyles";
import { authClient } from "./authClient";
import { deleteAccount } from "./deleteAccount";
import { DialogCancel } from "./DialogCancel";

/**
 * Asks before deleting the account, opened from the account page (the
 * web's `DeleteAccountDialog`), with Stik wincing beside the warning, or
 * above it on a narrow phone, where beside him a long word would break. On
 * success the account is gone: nothing it read, nor a lesson it hadn't sent,
 * stays in the app, and the protected routes land on sign-in. On failure it
 * stays open and says why, with the account untouched.
 */
export function DeleteAccountDialog({
  account,
  onClose,
}: {
  /** The id of the account the page shows: the server deletes no other. */
  account: string;
  onClose: () => void;
}) {
  const t = useTranslations();
  const wide = useWide();
  const { width, fontScale } = useScreenSize();
  const queryClient = useQueryClient();
  const dropReads = useDropReads();
  const { setOfflinePlay } = useSettings();
  const { busy, start, stop } = useInFlight<true>();
  const [failure, setFailure] = useState<FreshSessionFailure | null>(null);

  const confirm = async () => {
    if (!start(true)) {
      return;
    }

    setFailure(null);

    const result = await deleteAccount(
      () => authClient.deleteUser({}, { headers: playedAsHeaders(account) }),
      async () => {
        // As signing out does, and the phone forgets the account had OFFLINE PLAY on, and its unsent lessons.
        await dropReads();
        setOfflinePlay(account, false);
        await deviceLessons.forget(queryClient, account);
      },
    );

    if (result) {
      stop();
      setFailure(result);
    }
  };

  return (
    <PixelDialog
      title={t("account.delete.title")}
      wideWidth={480}
      onClose={onClose}
    >
      <View style={styles.body}>
        <View
          style={[styles.warning, isNarrow(width, fontScale) && styles.stacked]}
        >
          <Stik pose="wince" />
          <Text style={styles.text}>{t("account.delete.body")}</Text>
        </View>
        {failure && (
          <Text accessibilityRole="alert" style={accountStyles.failure}>
            {failure === "signInAgain"
              ? t("account.delete.signInAgain")
              : t("account.delete.failed")}
          </Text>
        )}
        <View style={accountStyles.actions}>
          <DialogCancel of="delete" disabled={busy != null} onPress={onClose} />
          <PixelButton
            label={
              busy != null
                ? t("account.delete.deleting")
                : t("account.delete.confirm")
            }
            disabled={busy != null}
            onPress={() => void confirm()}
            style={[styles.confirm, wide && styles.wideConfirm]}
            hoverStyle={styles.confirmHover}
            labelStyle={[
              styles.confirmLabel,
              wide && accountStyles.wideButtonLabel,
            ]}
          />
        </View>
      </View>
    </PixelDialog>
  );
}

const styles = StyleSheet.create({
  body: { gap: 16, padding: 16 },
  warning: { flexDirection: "row", alignItems: "center", gap: 18 },
  stacked: { flexDirection: "column" },
  text: {
    flexShrink: 1,
    fontFamily: fonts.words,
    fontSize: 17,
    color: colors.softInk,
  },
  // The web's red DELETE ACCOUNT (`--danger`).
  confirm: { backgroundColor: colors.badInk, borderColor: colors.badInk },
  // `--danger-hover`.
  confirmHover: { backgroundColor: "#8a1830", borderColor: "#8a1830" },
  wideConfirm: { paddingHorizontal: 14, boxShadow: "none" },
  confirmLabel: { fontSize: 15, color: colors.white },
});
