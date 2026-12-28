import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { Stik } from "@/features/coach/Stik";
import { colors, fonts } from "@/theme/theme";

/** An address that isn't one of the app's screens, as the website's 404 page: Stik dizzy above the message and BACK TO MENU, which goes to the first screen the player may see. */
export default function NotFound() {
  const t = useTranslations();
  const router = useRouter();

  return (
    <Screen>
      <View accessibilityRole="alert" style={styles.message}>
        <Stik pose="dizzy" />
        <Text accessibilityRole="header" style={styles.title}>
          {t("notFound.title")}
        </Text>
        <Text style={styles.body}>{t("notFound.body")}</Text>
        <PixelButton
          label={t("backToMenu")}
          onPress={() => {
            router.replace("/");
          }}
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
  body: {
    fontFamily: fonts.words,
    fontSize: 18,
    textAlign: "center",
    color: colors.line,
  },
});
