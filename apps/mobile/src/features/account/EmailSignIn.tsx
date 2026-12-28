import {
  emailFormProblem,
  type EmailNotice,
  type EmailPanel,
  isProblem,
} from "@fluency-arcade/core/features/account/emailPanel";
import { type ComponentRef, useRef, useState } from "react";
import type { TextInput } from "react-native";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { TextLink } from "@/components/ui/TextLink";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts, pixelShadow } from "@/theme/theme";

import { type AppEmailMode, emailRequest } from "./emailAuth";
import { EmailField } from "./EmailField";

/** The form's main button in each state. */
const SUBMIT = {
  signIn: "signIn",
  signUp: "createAccount",
  forgot: "sendLink",
} as const satisfies Record<AppEmailMode, string>;

/** The app has no CHOOSE A NEW PASSWORD: the reset link opens the website. */
const appMode = (panel: EmailPanel): AppEmailMode =>
  panel.mode === "reset" ? "signIn" : panel.mode;

/** CREATE ACCOUNT and FORGOT PASSWORD? under SIGN IN, or the way back to SIGN IN. */
function ModeLinks({
  mode,
  onSwitch,
}: {
  mode: AppEmailMode;
  onSwitch: (mode: AppEmailMode) => void;
}) {
  const t = useTranslations();
  const wide = useWide();
  const link = [styles.link, wide && styles.wideLink];

  return (
    <View style={[styles.links, wide && styles.wideLinks]}>
      {mode === "signIn" ? (
        <>
          <TextLink
            label={t("account.email.createAccount")}
            onPress={() => onSwitch("signUp")}
            labelStyle={link}
          />
          <TextLink
            label={t("account.email.forgot")}
            onPress={() => onSwitch("forgot")}
            labelStyle={link}
          />
        </>
      ) : (
        <TextLink
          label={t("account.email.signIn")}
          onPress={() => onSwitch("signIn")}
          labelStyle={link}
        />
      )}
    </View>
  );
}

/** The line the form's last request left. */
function Notice({ notice }: { notice: EmailNotice }) {
  const t = useTranslations();
  const wide = useWide();
  const problem = isProblem(notice);

  return (
    <Text
      accessibilityRole={problem ? "alert" : undefined}
      accessibilityLiveRegion="polite"
      style={[
        problem ? styles.error : styles.notice,
        wide && (problem ? styles.wideError : styles.wideNotice),
      ]}
    >
      {t(`account.email.notices.${notice}`)}
    </Text>
  );
}

/**
 * The sign-in screen's EMAIL and PASSWORD form, under the providers, as on
 * the web's sign-in panel: SIGN IN, with CREATE ACCOUNT and FORGOT PASSWORD?
 * switching it to those states, and the line its last request left, or what stopped it before it was sent
 * (`emailFormProblem`). The screen holds `panel`, as its title names the state.
 */
export function EmailSignIn({
  panel,
  onPanel,
}: {
  panel: EmailPanel;
  onPanel: (panel: EmailPanel) => void;
}) {
  const t = useTranslations();
  const [fields, setFields] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const wide = useWide();

  const mode = appMode(panel);

  const submit = async () => {
    if (busy) {
      return;
    }

    const notice = emailFormProblem(mode, fields.email, fields.password);

    if (notice) {
      onPanel({ mode, notice });

      return;
    }

    setBusy(true);
    onPanel(await emailRequest(mode, fields.email, fields.password));
    setBusy(false);
  };

  return (
    <View style={styles.form}>
      <EmailField
        ref={emailRef}
        label={t("account.email.email")}
        value={fields.email}
        onChangeText={(email) => setFields({ ...fields, email })}
        autoComplete="email"
        keyboardType="email-address"
        textContentType="username"
        returnKeyType={mode === "forgot" ? "send" : "next"}
        submitBehavior={mode === "forgot" ? "blurAndSubmit" : "submit"}
        onSubmitEditing={() =>
          // As a form on the web, Enter sends it from any field.
          mode === "forgot" || wide
            ? void submit()
            : passwordRef.current?.focus()
        }
      />
      {mode !== "forgot" && (
        <EmailField
          ref={passwordRef}
          label={t("account.email.password")}
          value={fields.password}
          onChangeText={(password) => setFields({ ...fields, password })}
          secureTextEntry
          autoComplete={mode === "signIn" ? "current-password" : "new-password"}
          textContentType={mode === "signIn" ? "password" : "newPassword"}
          returnKeyType="go"
          onSubmitEditing={() => void submit()}
        />
      )}
      {panel.notice && <Notice notice={panel.notice} />}
      <PixelButton
        label={t(`account.email.${SUBMIT[mode]}`)}
        disabled={busy}
        onPress={() => void submit()}
        style={wide && styles.wideSubmit}
        labelStyle={styles.submitLabel}
      />
      <ModeLinks
        mode={mode}
        onSwitch={(to) => {
          onPanel({ mode: to, notice: null });

          // The link pressed is gone: a desktop's keys go on from the form's start.
          if (wide) {
            emailRef.current?.focus();
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 8 },
  notice: { fontFamily: fonts.words, fontSize: 16, color: colors.player },
  error: { fontFamily: fonts.words, fontSize: 16, color: colors.accent },
  submitLabel: { fontSize: 18, letterSpacing: 1 },
  wideNotice: { fontSize: 15, color: colors.playerInk },
  wideError: { fontSize: 15, color: colors.rivalInk },
  wideSubmit: { minHeight: 52, boxShadow: pixelShadow(4, colors.ink) },
  // In line with the fields, past the links' own room to tap.
  wideLinks: { marginHorizontal: -6 },
  wideLink: { color: colors.ink },
  // Where the two don't fit side by side, the second goes under the first.
  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  link: { fontFamily: fonts.pixel, fontSize: 14, color: colors.board },
});
