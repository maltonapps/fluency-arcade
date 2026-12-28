import type { EmailPanel } from "@fluency-arcade/core/features/account/emailPanel";
import { type ProviderId } from "@fluency-arcade/core/features/account/providers";
import { useRouter } from "expo-router";
import { type ComponentRef, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PageBack } from "@/components/PageBack";
import { Screen } from "@/components/Screen";
import { goBack } from "@/lib/goBack";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { Consent } from "./Consent";
import { EmailSignIn } from "./EmailSignIn";
import { ProviderButton } from "./ProviderButton";
import { cameBackRefused, SIGN_IN_BUTTONS, signInWith } from "./providerSignIn";

/** Below this width the title takes its smaller size. */
const NARROW = 360;

/** SIGN IN, or CREATE ACCOUNT while the form is `creating` one (#1397). */
function Title({ creating }: { creating: boolean }) {
  const t = useTranslations();
  const { width } = useScreenSize();
  const wide = useWide();

  return (
    <Text
      accessibilityRole="header"
      style={[
        styles.title,
        width < NARROW && styles.titleNarrow,
        wide && styles.wideTitle,
      ]}
    >
      {creating ? t("account.email.titles.signUp") : t("account.panelTitle")}
    </Text>
  );
}

/** The thin "or" line between the providers and the form. */
function Or() {
  const t = useTranslations();
  const wide = useWide();

  return (
    <View style={styles.or}>
      <View style={[styles.orLine, wide && styles.wideOrLine]} />
      <Text style={[styles.orText, wide && styles.wideOrText]}>
        {t("account.email.or")}
      </Text>
      <View style={[styles.orLine, wide && styles.wideOrLine]} />
    </View>
  );
}

/**
 * Sign-in, which a signed-out player reaches after the language step (the
 * app has no guests), with BACK to it (#1341): one button per OAuth provider (`signInButtons`), a thin "or" line, the email and
 * password form (`EmailSignIn`) and the consent line. Apple shows
 * here even where the web hides it (`shownProviders`): the release app talks
 * to the live server, which has Apple set up, and a dev build against a local
 * server without Apple's keys shows a button that fails (accepted on #660).
 * Apple on iPhone and Google (on iPhone once it has its iOS client id) sign
 * in through their own native sheets; Apple on Android, and Google on iPhone
 * without its client id, open the provider's page in the system browser
 * sheet. Their buttons, Apple black and Google blue at one size, follow the
 * brands' rules, so they are the screen's only controls not in pixel style.
 * On a desktop layout it is the website's sign-in dialog, in the middle of the
 * window under BACK, with the first button focused and arrows between them.
 * Once the session is in, the protected routes open the first screen, or in a
 * browser the page asked for.
 */
export function SignIn() {
  const t = useTranslations();
  const router = useRouter();
  const wide = useWide();
  // BACK goes beside the panel where there is room, so that is in the middle of the window.
  const beside = wide !== null && !wide.shortBar && !wide.upright;
  const first = useFirstFocus(wide !== null);
  const providers = useRef<ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState<ProviderId | null>(null);
  const [failed, setFailed] = useState(cameBackRefused);
  const [panel, setPanel] = useState<EmailPanel>({
    mode: "signIn",
    notice: null,
  });

  useArrowFocus(providers);

  const choose = async (provider: ProviderId) => {
    // Apple's button has no disabled state, so a second tap ends here.
    if (busy != null) {
      return;
    }

    setBusy(provider);
    setFailed(false);

    try {
      setFailed(await signInWith(provider));
    } catch {
      // Offline, or the server can't be reached.
      setFailed(true);
    }

    setBusy(null);
  };

  return (
    <Screen>
      <View style={[styles.top, beside && styles.topBeside]}>
        <PageBack
          onPress={() => goBack(router, "/start")}
          style={styles.back}
        />
      </View>
      <ScrollView
        style={wide && [styles.scroll, beside && styles.scrollBeside]}
        contentContainerStyle={wide ? styles.middle : styles.panel}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={wide ? styles.dialog : styles.inPanel}>
          <Title creating={panel.mode === "signUp"} />
          <Text style={[styles.body, wide && styles.wideBody]}>
            {t("account.appPanelBody")}
          </Text>
          <View ref={providers} style={styles.providers}>
            {SIGN_IN_BUTTONS.map(({ provider, native }, i) => (
              <ProviderButton
                key={provider}
                ref={i === 0 ? first : undefined}
                provider={provider}
                native={native}
                disabled={busy != null}
                onChoose={() => void choose(provider)}
              />
            ))}
          </View>
          {failed && (
            <Text
              accessibilityRole="alert"
              style={[styles.error, wide && styles.wideError]}
            >
              {t("account.signInFailed")}
            </Text>
          )}
          <Or />
          <EmailSignIn panel={panel} onPanel={setPanel} />
          <Consent />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row" },
  back: { paddingHorizontal: 12 },
  // Room for the pixel buttons' shadows.
  panel: { paddingTop: 28, paddingRight: 8, paddingBottom: 24 },
  inPanel: { gap: 18 },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 34,
    letterSpacing: 3,
    color: colors.board,
  },
  // Japanese's CREATE ACCOUNT on one line at 320: it would break inside a word.
  titleNarrow: { fontSize: 30 },
  body: { fontFamily: fonts.words, fontSize: 17, color: colors.board },
  // As wide as the fields and a pixel button's face inside its dark border.
  providers: { gap: 14, marginHorizontal: BORDER },
  error: { fontFamily: fonts.words, fontSize: 16, color: colors.accent },
  or: { flexDirection: "row", alignItems: "center", gap: 12 },
  orLine: { flex: 1, height: 2, backgroundColor: colors.muted },
  orText: { fontFamily: fonts.pixel, fontSize: 14, color: colors.line },
  // The website's sign-in dialog, 520 wide.
  topBeside: { position: "absolute", top: 28, left: 40, zIndex: 1 },
  // The scroll reaches the window's edges, past the page's margins.
  scroll: { marginHorizontal: -28, marginBottom: -32 },
  scrollBeside: { marginTop: -28 },
  middle: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  dialog: {
    gap: 18,
    width: 520,
    maxWidth: "100%",
    // Room for its shadow where the scroll ends.
    marginBottom: 10,
    paddingVertical: 32,
    paddingHorizontal: 36,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(10, colors.accent),
  },
  wideTitle: { fontSize: 32, color: colors.ink },
  wideBody: { fontSize: 18, color: colors.softInk },
  wideError: { fontSize: 15, color: colors.rivalInk },
  wideOrLine: { backgroundColor: colors.line },
  wideOrText: { color: colors.muted },
});
