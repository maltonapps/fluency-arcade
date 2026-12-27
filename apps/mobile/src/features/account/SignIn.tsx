import type { EmailPanel } from "@fluency-arcade/core/features/account/emailPanel";
import { type ProviderId } from "@fluency-arcade/core/features/account/providers";
import * as AppleAuthentication from "expo-apple-authentication";
import { useRouter } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";
import { type ReactNode, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { goBack } from "@/lib/goBack";
import { BORDER, colors, fonts } from "@/theme/theme";

import { API_URL, authClient } from "./authClient";
import { BRAND_BUTTON, BrandButton } from "./BrandButton";
import { EmailSignIn } from "./EmailSignIn";
import { GOOGLE_IOS_CLIENT_ID, signInNatively } from "./nativeSignIn";
import { signInButtons } from "./signInButtons";

const BUTTONS = signInButtons(
  Platform.OS === "ios" ? "ios" : "android",
  GOOGLE_IOS_CLIENT_ID !== "",
);

/** A provider's page in the system browser sheet; resolves true when it failed. */
async function signInInBrowser(provider: ProviderId) {
  const { error } = await authClient.signIn.social({
    provider,
    callbackURL: "/",
  });

  // Closing the browser sheet is no error: the player stays here.
  return error != null;
}

/** One of the consent line's links, which opens the web app's page in the browser sheet. */
const legalLink = (path: "/terms" | "/privacy") =>
  function LegalLink(chunks: ReactNode) {
    return (
      <Text
        accessibilityRole="link"
        onPress={() => void openBrowserAsync(`${API_URL}${path}`)}
        style={styles.link}
      >
        {chunks}
      </Text>
    );
  };

/** Below this width the title takes its smaller size. */
const NARROW = 360;

/** SIGN IN, or CREATE ACCOUNT while the form is `creating` one (#1397). */
function Title({ creating }: { creating: boolean }) {
  const t = useTranslations();
  const { width } = useWindowDimensions();

  return (
    <Text
      accessibilityRole="header"
      style={[styles.title, width < NARROW && styles.titleNarrow]}
    >
      {creating ? t("account.email.titles.signUp") : t("account.panelTitle")}
    </Text>
  );
}

/** The consent line under the providers, with the Terms and the Privacy Policy linked. */
function Consent() {
  const t = useTranslations();

  return (
    <Text style={styles.consent}>
      {t.rich("legal.consent", {
        terms: legalLink("/terms"),
        privacy: legalLink("/privacy"),
      })}
    </Text>
  );
}

/**
 * One provider's button: Apple's own on iPhone, where it signs in natively,
 * and otherwise one drawn in the brand's style (`BrandButton`), which signs in
 * natively or opens the provider's page in the browser sheet.
 */
function ProviderButton({
  provider,
  native,
  disabled,
  onChoose,
}: {
  provider: ProviderId;
  native: boolean;
  disabled: boolean;
  onChoose: (signIn: () => Promise<boolean>) => void;
}) {
  if (native && provider === "apple") {
    return (
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
        cornerRadius={BRAND_BUTTON.cornerRadius}
        style={styles.apple}
        onPress={() => onChoose(() => signInNatively("apple"))}
      />
    );
  }

  return (
    <BrandButton
      provider={provider}
      disabled={disabled}
      onPress={() =>
        onChoose(() =>
          native ? signInNatively(provider) : signInInBrowser(provider),
        )
      }
    />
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
 * Once the session is in, the protected routes open the first screen.
 */
export function SignIn() {
  const t = useTranslations();
  const router = useRouter();
  const [busy, setBusy] = useState<ProviderId | null>(null);
  const [failed, setFailed] = useState(false);
  const [panel, setPanel] = useState<EmailPanel>({
    mode: "signIn",
    notice: null,
  });

  const choose = async (
    provider: ProviderId,
    signIn: () => Promise<boolean>,
  ) => {
    // Apple's button has no disabled state, so a second tap ends here.
    if (busy != null) {
      return;
    }

    setBusy(provider);
    setFailed(false);

    try {
      setFailed(await signIn());
    } catch {
      // Offline, or the server can't be reached.
      setFailed(true);
    }

    setBusy(null);
  };

  return (
    <Screen>
      <View style={styles.top}>
        <PixelButton
          variant="quiet"
          label="<"
          accessibilityLabel={t("nav.backAria")}
          onPress={() => goBack(router, "/start")}
          style={styles.back}
        />
      </View>
      <ScrollView
        contentContainerStyle={styles.panel}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Title creating={panel.mode === "signUp"} />
        <Text style={styles.body}>{t("account.appPanelBody")}</Text>
        <View style={styles.providers}>
          {BUTTONS.map(({ provider, native }) => (
            <ProviderButton
              key={provider}
              provider={provider}
              native={native}
              disabled={busy != null}
              onChoose={(signIn) => void choose(provider, signIn)}
            />
          ))}
        </View>
        {failed && (
          <Text accessibilityRole="alert" style={styles.error}>
            {t("account.signInFailed")}
          </Text>
        )}
        <View style={styles.or}>
          <View style={styles.orLine} />
          <Text style={styles.orText}>{t("account.email.or")}</Text>
          <View style={styles.orLine} />
        </View>
        <EmailSignIn panel={panel} onPanel={setPanel} />
        <Consent />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row" },
  back: { paddingHorizontal: 12 },
  // Room for the pixel buttons' shadows.
  panel: { gap: 18, paddingTop: 28, paddingRight: 8, paddingBottom: 24 },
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
  apple: { height: BRAND_BUTTON.height },
  error: { fontFamily: fonts.words, fontSize: 16, color: colors.accent },
  or: { flexDirection: "row", alignItems: "center", gap: 12 },
  orLine: { flex: 1, height: 2, backgroundColor: colors.muted },
  orText: { fontFamily: fonts.pixel, fontSize: 14, color: colors.line },
  consent: { fontFamily: fonts.words, fontSize: 14, color: colors.line },
  link: { color: colors.player, textDecorationLine: "underline" },
});
