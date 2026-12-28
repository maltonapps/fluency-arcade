import { PixelifySans_400Regular } from "@expo-google-fonts/pixelify-sans/400Regular";
import { PixelifySans_700Bold } from "@expo-google-fonts/pixelify-sans/700Bold";
import { courseLang } from "@fluency-arcade/core/i18n/courseLang";
import * as Sentry from "@sentry/react-native";
import {
  focusManager,
  QueryClient,
  QueryClientProvider,
  useQueryClient,
} from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { type ReactNode, Suspense, useEffect, useState } from "react";
import { AppState } from "react-native";

import { authClient } from "@/features/account/authClient";
import { sessionKnown } from "@/features/account/sessionKnown";
import { feedbackIntegration } from "@/features/feedback/feedbackIntegration";
import { signedOutScreen } from "@/features/level-check/firstScreen";
import { OfflinePlayProvider } from "@/features/offline-play/OfflinePlayProvider";
import { useDailyReminder } from "@/features/reminder/useDailyReminder";
import { readSettings } from "@/features/settings/deviceSettings";
import {
  SettingsProvider,
  useSettings,
} from "@/features/settings/SettingsProvider";
import { StoryStepsProvider } from "@/features/story/StoryStepsProvider";
import { InterfaceText } from "@/i18n/InterfaceText";
import { breadcrumbWithoutQuery } from "@/lib/breadcrumbWithoutQuery";
import { envText } from "@/lib/envText";
import { ReduceMotionProvider } from "@/lib/ReduceMotionProvider";
import { watchConnection } from "@/lib/watchConnection";
import { colors } from "@/theme/theme";

import wordsFont from "../../assets/fonts/FluencyWords-Regular.ttf";

// Hermes has no Intl.PluralRules, which use-intl needs for the shared ICU
// plural messages ("# ITEMS", "Due again in # days"): the polyfill adds it,
// with the rules of every interface language (`PLURAL_RULES`; ADR 0023,
// ADR 0037). Matt approved it (2026-12-08). Formatters are made at render,
// after every import has run.
import "@formatjs/intl-pluralrules/polyfill.js";
import "@/i18n/pluralRules";

// Crash and error reports, with the web's privacy (ADR 0020,
// `apps/web/src/config/sentry.ts`): with no EXPO_PUBLIC_SENTRY_DSN (a
// development build) Sentry is off and sends nothing. No tracing, replay or
// logs; feedback from the account menu's SEND FEEDBACK. Of the player, only
// the account id (`Sentry.setUser` in `Screens`): no default PII, so no IP
// address, and no typed answer, and requests' breadcrumbs keep no query
// string. Request bodies and stack frame variables have no switch: this SDK
// never collects them.
Sentry.init({
  dsn: envText(process.env.EXPO_PUBLIC_SENTRY_DSN, ""),
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- core deprecates it for `dataCollection`, which the React Native SDK's options leave out: this is still its switch.
  sendDefaultPii: false,
  beforeBreadcrumb: breadcrumbWithoutQuery,
  integrations: [feedbackIntegration],
});

// The splash screen stays up until the fonts, the remembered settings and the stored session are in.
void SplashScreen.preventAutoHideAsync();

// With no connection, reads wait for one instead of failing.
watchConnection();

/** Keeps what the app reads of the account (its best score, game over's reads, its daily status). */
const queryClient = new QueryClient();

/** A screen with a game running: no swipe back. */
const GAME = { gestureEnabled: false };

/** Hides the splash screen once the first screen is drawn. */
function Ready() {
  useEffect(() => {
    SplashScreen.hide();
  }, []);

  return null;
}

/**
 * The screens: a signed-out player reaches
 * only the language step (`start`) and sign-in, and a signed-in one every
 * other screen (ADR 0008: the app has no guests). Signed out, the first
 * screen is the language step until a language is chosen on the device,
 * then sign-in (`signedOutScreen`, #1341). Expo Router's protected routes
 * send a player to the screens they may see as the session changes, and
 * drop the others from the back stack, so signing out can't go back to the
 * hub and signing in leaves no language step behind it. A new screen goes
 * in the signed-in list. The stack is always drawn, as Expo Router's
 * authentication guide does: only the splash waits, for the session stored
 * on the phone or, with none, the server's first answer (`sessionKnown`), so
 * a later read (the app back in front) never redraws the screens.
 *
 * Every way back (the on-screen BACK, the swipe from the left edge,
 * Android's back button) pops one screen. Screens with a game running turn
 * the swipe off, so a stray swipe can't quit it; BACK and Android's back
 * button still leave.
 */
function Screens() {
  const { data, error, isPending } = authClient.useSession();
  const signedIn = data != null;
  const { packId } = useSettings();
  const userId = data?.user.id;
  const queryClient = useQueryClient();

  // No session with an error is a failed read (offline), not signed out.
  useDailyReminder(
    signedIn ? "in" : isPending || error != null ? "unknown" : "out",
  );

  // Error reports carry the account id and nothing else about the player;
  // signing out or deleting the account ends the session and clears it.
  useEffect(() => {
    Sentry.setUser(userId ? { id: userId } : null);
  }, [userId]);

  // However the session ended (run out, or ended elsewhere), the next account
  // is never shown, nor has saved as its own, what this one read.
  useEffect(() => {
    if (userId == null) {
      queryClient.removeQueries();
    }
  }, [userId, queryClient]);

  return (
    <OfflinePlayProvider key={userId} accountId={userId}>
      {sessionKnown({ data, isPending }) && <Ready />}
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "none",
          contentStyle: { backgroundColor: colors.screen },
        }}
      >
        <Stack.Protected guard={signedIn} redirectTo={signedOutScreen(packId)}>
          <Stack.Screen name="index" />
          <Stack.Screen name="language" />
          <Stack.Screen name="arcade" />
          <Stack.Screen name="level" />
          <Stack.Screen name="read" />
          <Stack.Screen name="play/[minigame]" options={GAME} />
          <Stack.Screen name="wordbies" options={GAME} />
          <Stack.Screen name="red-pen" options={GAME} />
          <Stack.Screen name="road-signs" options={GAME} />
          <Stack.Screen name="daily" options={GAME} />
          <Stack.Screen name="training" />
          <Stack.Screen name="wordbook/index" />
          <Stack.Screen name="wordbook/progress" />
          <Stack.Screen name="wordbook/gallery" />
          <Stack.Screen name="study/session" />
          <Stack.Screen name="study/lessons/index" />
          <Stack.Screen name="study/lessons/[topic]" />
          <Stack.Screen name="account" />
          <Stack.Screen name="premium" />
          <Stack.Screen name="story/index" />
          <Stack.Screen name="story/[sceneId]/index" />
          <Stack.Screen name="story/[sceneId]/listen" />
          <Stack.Screen name="story/[sceneId]/words" />
          <Stack.Screen
            name="story/[sceneId]/play/[difficulty]"
            options={GAME}
          />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="start" />
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
      </Stack>
    </OfflinePlayProvider>
  );
}

/** The interface text in the chosen course's base language (ADR 0037); English before one is chosen. */
function CourseText({ children }: { children: ReactNode }) {
  const { packId } = useSettings();

  return <InterfaceText lang={courseLang(packId)}>{children}</InterfaceText>;
}

/**
 * The app's frame: the two fonts, the remembered settings, the interface
 * text in the chosen course's base language, what is read of the account, story mode's steps
 * opened, and the screens, which change with no slide
 * (pixel style: no smooth motion).
 */
function RootLayout() {
  const [fontsLoaded] = useFonts({
    PixelifySans_400Regular,
    PixelifySans_700Bold,
    FluencyWords: wordsFont,
  });

  // The remembered settings, read once each time the frame mounts, not once
  // per module: Android can end the app's screen and start it again with the
  // JavaScript still running (a density change), and the settings changed
  // since the app opened must come back with it (#1283).
  const [stored] = useState(readSettings);

  // The app back in front counts as focus, as TanStack Query's React Native
  // guide wires it: reads that may have changed (the daily status, after a
  // daily played on the web) are read again.
  useEffect(() => {
    const listener = AppState.addEventListener("change", (status) => {
      focusManager.setFocused(status === "active");
    });

    return () => listener.remove();
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <>
      <StatusBar style="light" />
      <Suspense fallback={null}>
        <QueryClientProvider client={queryClient}>
          <SettingsProvider stored={stored}>
            <CourseText>
              <StoryStepsProvider>
                <ReduceMotionProvider>
                  <Screens />
                </ReduceMotionProvider>
              </StoryStepsProvider>
            </CourseText>
          </SettingsProvider>
        </QueryClientProvider>
      </Suspense>
    </>
  );
}

// Sentry's wrap, as its Expo guide has it: a report lists the taps before
// it, named by the tapped element and never by its text, so a tapped answer
// is never sent.
export default Sentry.wrap(RootLayout, {
  touchEventBoundaryProps: { extractTextFromChildren: false },
});
