import { courseLang } from "@fluency-arcade/core/i18n/courseLang";
import {
  focusManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { type ReactNode, Suspense, useEffect, useState } from "react";
import { AppState } from "react-native";

import { PackFonts } from "@/components/PackFonts";
import { useAskedPage } from "@/features/account/askedPage";
import { authClient } from "@/features/account/authClient";
import { sessionKnown } from "@/features/account/sessionKnown";
import { useSessionWait } from "@/features/account/sessionWait";
import { useAccountReads } from "@/features/account/useAccountReads";
import { signedOutScreen } from "@/features/level-check/firstScreen";
import { OfflinePlayProvider } from "@/features/offline-play/OfflinePlayProvider";
import { openedWith } from "@/features/play-link/startLink";
import { useDailyReminder } from "@/features/reminder/useDailyReminder";
import { readSettings } from "@/features/settings/deviceSettings";
import {
  SettingsProvider,
  useSettings,
} from "@/features/settings/SettingsProvider";
import { StoryStepsProvider } from "@/features/story/StoryStepsProvider";
import { InterfaceText } from "@/i18n/InterfaceText";
import {
  reportAccount,
  startCrashReports,
  withCrashReports,
} from "@/lib/crashReports";
import { ReduceMotionProvider } from "@/lib/ReduceMotionProvider";
import { watchConnection } from "@/lib/watchConnection";
import { colors } from "@/theme/theme";
import { useAppFonts } from "@/theme/useAppFonts";

import "@/i18n/pluralPolyfill";

startCrashReports();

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
 * in the signed-in list. On a phone the stack is always drawn, as Expo Router's
 * authentication guide does: only the splash waits, for the session stored
 * on the phone or, with none, the server's first answer (`sessionKnown`), so
 * a later read (the app back in front) never redraws the screens. A browser
 * has no splash, so there the stack itself waits for that first answer
 * (`useSessionWait`), and a sign-in goes back to the page asked for
 * (`useAskedPage`).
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
  const known = sessionKnown({ data, isPending });
  const drawn = useSessionWait(known);
  const askedPage = useAskedPage(signedIn);
  const readsReady = useAccountReads(userId);

  // No session with an error is a failed read (offline), not signed out.
  useDailyReminder(
    signedIn ? "in" : isPending || error != null ? "unknown" : "out",
  );

  // Error reports carry the account id and nothing else about the player;
  // signing out or deleting the account ends the session and clears it.
  useEffect(() => {
    reportAccount(userId);
  }, [userId]);

  if (!readsReady || !drawn) {
    return null;
  }

  return (
    <OfflinePlayProvider key={userId} accountId={userId}>
      {known && <Ready />}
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
        <Stack.Protected guard={!signedIn} redirectTo={askedPage}>
          <Stack.Screen name="start" />
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
      </Stack>
    </OfflinePlayProvider>
  );
}

/** The interface text in the chosen course's base language (ADR 0037), English before one is chosen, and in a browser the course's own fonts. */
function CourseText({ children }: { children: ReactNode }) {
  const { packId } = useSettings();

  return (
    <InterfaceText lang={courseLang(packId)}>
      <PackFonts packId={packId} />
      {children}
    </InterfaceText>
  );
}

/**
 * The app's frame: the two fonts, the remembered settings, the interface
 * text in the chosen course's base language, what is read of the account, story mode's steps
 * opened, and the screens, which change with no slide
 * (pixel style: no smooth motion).
 */
function RootLayout() {
  const fontsLoaded = useAppFonts();

  // The remembered settings, read once each time the frame mounts, not once
  // per module: Android can end the app's screen and start it again with the
  // JavaScript still running (a density change), and the settings changed
  // since the app opened must come back with it (#1283).
  const [stored] = useState(async () => openedWith(await readSettings()));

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

export default withCrashReports(RootLayout);
