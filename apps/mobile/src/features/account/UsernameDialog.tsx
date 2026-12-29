import { USERNAME } from "@fluency-arcade/core/config/game";
import {
  usernameAnswerOf,
  type UsernameFailure,
} from "@fluency-arcade/core/features/account/usernameFailure";
import { usernameAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { PixelDialog } from "@/components/ui/PixelDialog";
import { useInFlight } from "@/lib/useInFlight";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { readerOf } from "./accountReads";
import { accountStyles } from "./accountStyles";
import { saveAs } from "./api";
import { DialogCancel } from "./DialogCancel";

/** Saves the account's username through the server's username route: null once saved, else why not. */
async function changeUsername(
  player: string | undefined,
  username: string,
): Promise<UsernameFailure | null> {
  try {
    const response = await saveAs(player, usernameAddress(), {
      method: "POST",
      body: JSON.stringify({ username }),
    });

    return usernameAnswerOf(await response.json());
  } catch {
    // Offline, signed out, or another account has signed in.
    return "failed";
  }
}

/**
 * Changes the account's username, opened from the account page's CHANGE
 * (the web's `UsernameDialog`). The server checks every rule; a name it
 * refuses stays in the field with the reason under it until the next SAVE,
 * and a saved one calls `onSaved`, which shows it on the page and in the
 * menu, then closes.
 */
export function UsernameDialog({
  username,
  onSaved,
  onClose,
}: {
  username: string;
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const t = useTranslations();
  const wide = useWide();
  const [typed, setTyped] = useState(username);
  const { busy: saving, start, stop } = useInFlight<true>();
  const [failure, setFailure] = useState<UsernameFailure | null>(null);

  const queryClient = useQueryClient();

  const save = async () => {
    if (!start(true)) {
      return;
    }

    const result = await changeUsername(readerOf(queryClient), typed);

    if (result) {
      setFailure(result);
      stop();
    } else {
      await onSaved();
    }
  };

  return (
    <PixelDialog
      title={t("account.username.title")}
      wideWidth={480}
      onClose={onClose}
    >
      <View style={styles.body}>
        <TextInput
          accessibilityLabel={t("account.username.label")}
          value={typed}
          onChangeText={setTyped}
          maxLength={USERNAME.max}
          autoFocus
          selectTextOnFocus
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          spellCheck={false}
          returnKeyType="done"
          onSubmitEditing={() => void save()}
          style={styles.input}
        />
        {failure && (
          <Text accessibilityRole="alert" style={styles.problem}>
            {t(`account.username.problems.${failure}`)}
          </Text>
        )}
        <View style={accountStyles.actions}>
          <DialogCancel
            of="username"
            disabled={saving != null}
            onPress={onClose}
          />
          <PixelButton
            label={
              saving != null
                ? t("account.username.saving")
                : t("account.username.save")
            }
            disabled={saving != null}
            onPress={() => void save()}
            style={wide && styles.wideSave}
            labelStyle={[styles.saveLabel, wide && styles.wideSaveLabel]}
          />
        </View>
      </View>
    </PixelDialog>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14, padding: 16 },
  input: {
    height: 54,
    paddingHorizontal: 16,
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    color: colors.ink,
    backgroundColor: colors.white,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  problem: { fontFamily: fonts.words, fontSize: 15, color: colors.rivalInk },
  saveLabel: { fontSize: 16 },
  wideSave: {
    paddingHorizontal: 26,
    boxShadow: pixelShadow(4, colors.ink),
  },
  wideSaveLabel: { fontSize: 18 },
});
