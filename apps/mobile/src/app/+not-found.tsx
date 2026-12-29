import { useRouter } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { forgetAskedPage } from "@/features/account/askedPage";
import { Stik } from "@/features/coach/Stik";
import { ModeBar } from "@/features/duel/FrameBars";
import { useKey } from "@/lib/useKey";
import { useWide, WideScreen } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

/** An address that isn't one of the app's screens, as the website's 404 page: Stik dizzy above the message and BACK TO MENU, which goes to the first screen the player may see. */
export default function NotFound() {
  useEffect(forgetAskedPage, []);

  return (
    <WideScreen frame="message">
      <Message />
    </WideScreen>
  );
}

/** The message, on a desktop layout under the website's bar with BACK and the sound button. */
function Message() {
  const t = useTranslations();
  const router = useRouter();
  const wide = useWide();
  const toMenu = () => {
    router.replace("/");
  };

  useKey("Escape", toMenu, wide !== null);

  return (
    <Screen>
      {wide && <ModeBar s={1} onBack={toMenu} />}
      <View accessibilityRole="alert" style={styles.message}>
        <Stik pose="dizzy" />
        <Text accessibilityRole="header" style={styles.title}>
          {t("notFound.title")}
        </Text>
        <Text style={styles.body}>{t("notFound.body")}</Text>
        <PixelButton
          label={t("backToMenu")}
          onPress={toMenu}
          style={wide && styles.wideMenu}
          labelStyle={wide && styles.wideMenuLabel}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
  },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 40,
    letterSpacing: 3,
    color: colors.board,
  },
  // The website's menu size.
  wideMenu: { minHeight: 48, paddingHorizontal: 20 },
  wideMenuLabel: { fontSize: 16 },
  body: {
    fontFamily: fonts.words,
    fontSize: 18,
    textAlign: "center",
    color: colors.line,
  },
});
