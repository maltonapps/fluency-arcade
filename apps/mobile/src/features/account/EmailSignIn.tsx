import {
  emailFormProblem,
  type EmailPanel,
  isProblem,
} from "@fluency-arcade/core/features/account/emailPanel";
import {
  type ComponentProps,
  type ComponentRef,
  useRef,
  useState,
} from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { TextLink } from "@/components/ui/TextLink";
import { colors, fonts } from "@/theme/theme";

import { type AppEmailMode, emailRequest } from "./emailAuth";

/** The form's main button in each state. */
const SUBMIT = {
  signIn: "signIn",
  signUp: "createAccount",
  forgot: "sendLink",
} as const satisfies Record<AppEmailMode, string>;

/** The app has no CHOOSE A NEW PASSWORD: the reset link opens the website. */
const appMode = (panel: EmailPanel): AppEmailMode =>
  panel.mode === "reset" ? "signIn" : panel.mode;

/** One labelled field of the form. */
function Field({
  label,
  ...props
}: { label: string } & ComponentProps<typeof TextInput>) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.input}
        {...props}
      />
    </>
  );
}

/** CREATE ACCOUNT and FORGOT PASSWORD? under SIGN IN, or the way back to SIGN IN. */
function ModeLinks({
  mode,
  onSwitch,
}: {
  mode: AppEmailMode;
  onSwitch: (mode: AppEmailMode) => void;
}) {
  const t = useTranslations();

  return (
    <View style={styles.links}>
      {mode === "signIn" ? (
        <>
          <TextLink
            label={t("account.email.createAccount")}
            onPress={() => onSwitch("signUp")}
            labelStyle={styles.link}
          />
          <TextLink
            label={t("account.email.forgot")}
            onPress={() => onSwitch("forgot")}
            labelStyle={styles.link}
          />
        </>
      ) : (
        <TextLink
          label={t("account.email.signIn")}
          onPress={() => onSwitch("signIn")}
          labelStyle={styles.link}
        />
      )}
    </View>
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
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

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
      <Field
        label={t("account.email.email")}
        value={fields.email}
        onChangeText={(email) => setFields({ ...fields, email })}
        autoComplete="email"
        keyboardType="email-address"
        textContentType="username"
        returnKeyType={mode === "forgot" ? "send" : "next"}
        submitBehavior={mode === "forgot" ? "blurAndSubmit" : "submit"}
        onSubmitEditing={() =>
          mode === "forgot" ? void submit() : passwordRef.current?.focus()
        }
      />
      {mode !== "forgot" && (
        <Field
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
      {panel.notice && (
        <Text
          accessibilityRole={isProblem(panel.notice) ? "alert" : undefined}
          accessibilityLiveRegion="polite"
          style={isProblem(panel.notice) ? styles.error : styles.notice}
        >
          {t(`account.email.notices.${panel.notice}`)}
        </Text>
      )}
      <PixelButton
        label={t(`account.email.${SUBMIT[mode]}`)}
        disabled={busy}
        onPress={() => void submit()}
        labelStyle={styles.submitLabel}
      />
      <ModeLinks
        mode={mode}
        onSwitch={(to) => onPanel({ mode: to, notice: null })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 8 },
  label: {
    fontFamily: fonts.pixel,
    fontSize: 14,
    letterSpacing: 1,
    color: colors.board,
  },
  input: {
    height: 48,
    paddingHorizontal: 12,
    marginBottom: 6,
    fontFamily: fonts.words,
    fontSize: 18,
    color: colors.ink,
    backgroundColor: colors.white,
    borderWidth: 4,
    borderColor: colors.ink,
  },
  notice: { fontFamily: fonts.words, fontSize: 16, color: colors.player },
  error: { fontFamily: fonts.words, fontSize: 16, color: colors.accent },
  submitLabel: { fontSize: 18, letterSpacing: 1 },
  // Where the two don't fit side by side, the second goes under the first.
  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  link: { fontFamily: fonts.pixel, fontSize: 14, color: colors.board },
});
