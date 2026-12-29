import {
  INTERFACE_LANG_CODES,
  type InterfaceLang,
  interfaceLangInfo,
} from "@fluency-arcade/core/i18n/interfaceLangs";
import { playerLangAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { PixelButton } from "@/components/ui/PixelButton";
import { PixelDialog } from "@/components/ui/PixelDialog";
import { ToggleRow } from "@/components/ui/ToggleRow";
import { usePlayerLang } from "@/features/language/usePlayerLang";
import { unlessBusy } from "@/lib/unlessBusy";
import { useInFlight } from "@/lib/useInFlight";
import { colors, fonts } from "@/theme/theme";

import { readerOf } from "./accountReads";
import { accountStyles } from "./accountStyles";
import { saveAs } from "./api";
import { authClient } from "./authClient";
import { DialogCancel } from "./DialogCancel";

/** The web's `SpeakingIcon`: a pixel head in profile, and its speech in gold. */
const HEAD_ROWS = [
  "01110000",
  "11111000",
  "11111000",
  "11110000",
  "11111000",
  "01111000",
  "01100000",
] as const;
const SPEECH_ROWS = [
  "00000000",
  "00000001",
  "00000010",
  "00000000",
  "00000010",
  "00000001",
] as const;

/** Saves the account's player language through the server's I SPEAK route: whether it was saved. */
async function changePlayerLang(
  player: string | undefined,
  lang: InterfaceLang,
): Promise<boolean> {
  try {
    const response = await saveAs(player, playerLangAddress(), {
      method: "POST",
      body: JSON.stringify({ lang }),
    });
    const answer: unknown = await response.json();

    return (
      answer != null &&
      typeof answer === "object" &&
      "saved" in answer &&
      answer.saved === true
    );
  } catch {
    // Offline, signed out, or another account has signed in.
    return false;
  }
}

/**
 * I SPEAK's dialog (the web's `PlayerLangDialog`): the player languages,
 * each in its own words, and SAVE. A saved language is read back into the
 * session, then `onSaved` closes it.
 */
function PlayerLangDialog({
  lang,
  onSaved,
  onClose,
}: {
  lang: InterfaceLang;
  onSaved: () => void;
  onClose: () => void;
}) {
  const t = useTranslations();
  const [picked, setPicked] = useState(lang);
  const { busy: saving, start, stop } = useInFlight<true>();
  const [failed, setFailed] = useState(false);
  const { refetch } = authClient.useSession();

  const queryClient = useQueryClient();

  const save = async () => {
    if (!start(true)) {
      return;
    }

    if (!(await changePlayerLang(readerOf(queryClient), picked))) {
      setFailed(true);
      stop();

      return;
    }

    // The session's cookie keeps the account for a few minutes: read it afresh.
    await refetch({ query: { disableCookieCache: true } });
    onSaved();
  };

  return (
    <PixelDialog
      title={t("account.playerLang.title")}
      // Open until the save answers.
      onClose={unlessBusy(saving != null, onClose)}
    >
      <View style={styles.body}>
        <ToggleRow
          label={t("account.playerLang.label")}
          options={INTERFACE_LANG_CODES.map((code) => ({
            value: code,
            label: interfaceLangInfo(code).ownName,
            lang: code,
          }))}
          value={picked}
          onChange={setPicked}
          onBoard
          cols={2}
        />
        {failed && (
          <Text accessibilityRole="alert" style={styles.failed}>
            {t("account.playerLang.failed")}
          </Text>
        )}
        <View style={accountStyles.actions}>
          <DialogCancel
            of="playerLang"
            disabled={saving != null}
            onPress={onClose}
          />
          <PixelButton
            label={
              saving != null
                ? t("account.playerLang.saving")
                : t("account.playerLang.save")
            }
            disabled={saving != null}
            onPress={() => void save()}
            labelStyle={styles.saveLabel}
          />
        </View>
      </View>
    </PixelDialog>
  );
}

/**
 * I SPEAK on the language step (#1219, the web's `PlayerLangButton`): the
 * player language in its own words, opening its dialog. Signed in only: a
 * guest goes by the device's language. Once saved, the step shows the new
 * language's courses where it is.
 */
export function PlayerLangButton({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useTranslations();
  const lang = usePlayerLang();
  const [open, setOpen] = useState(false);
  const { ownName } = interfaceLangInfo(lang);

  return (
    <>
      <PixelButton
        variant="quiet"
        icon={
          <View>
            <PixelArt rows={HEAD_ROWS} px={2} color={colors.board} />
            <View style={styles.speech}>
              <PixelArt rows={SPEECH_ROWS} px={2} color={colors.accent} />
            </View>
          </View>
        }
        label={ownName}
        accessibilityLabel={t("account.playerLang.buttonAria", {
          language: ownName,
        })}
        onPress={() => setOpen(true)}
        style={[styles.button, style]}
        labelStyle={styles.buttonLabel}
      />
      {open && (
        <PlayerLangDialog
          lang={lang}
          onSaved={() => setOpen(false)}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  speech: { position: "absolute", top: 0, left: 0 },
  button: { paddingHorizontal: 12 },
  buttonLabel: { fontFamily: fonts.words, fontSize: 15 },
  body: { gap: 14, padding: 16 },
  failed: { fontFamily: fonts.words, fontSize: 15, color: colors.rivalInk },
  saveLabel: { fontSize: 16 },
});
