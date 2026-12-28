import { GAME_NAME } from "@fluency-arcade/core/config/game";
import Constants from "expo-constants";
import { openBrowserAsync } from "expo-web-browser";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { PixelButton } from "@/components/ui/PixelButton";
import { PixelDialog } from "@/components/ui/PixelDialog";
import { SITE_URL } from "@/config/addresses";
import { SLOP_44 } from "@/lib/tapSlop";
import { colors, fonts } from "@/theme/theme";

import { accountStyles } from "./accountStyles";
import { MenuRow } from "./MenuRows";

/** ABOUT's 3 × 7 "i". */
const INFO_ROWS = ["010", "000", "110", "010", "010", "010", "111"] as const;

/** The web's pages ABOUT links to, each with its row's name. */
const LINKS = [
  { path: "/credits", key: "credits" },
  { path: "/privacy", key: "privacy" },
  { path: "/terms", key: "terms" },
] as const;

/**
 * ABOUT, opened from the account menu: the game's name, the app's version
 * (app.json's) and links to the web's Credits, Privacy Policy and Terms,
 * each opened in the browser sheet, as the sign-in consent line's are.
 * CLOSE, × or the device's back closes it.
 */
function AboutDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations();
  const version = Constants.expoConfig?.version;

  return (
    <PixelDialog title={t("account.menu.about")} onClose={onClose}>
      <View style={styles.body}>
        <View>
          <Text style={styles.game}>{GAME_NAME.toUpperCase()}</Text>
          {version != null && (
            <Text style={styles.version}>
              {t("account.about.version", { version })}
            </Text>
          )}
        </View>
        <View>
          {LINKS.map(({ path, key }) => (
            <Pressable
              key={path}
              accessibilityRole="link"
              accessibilityLabel={t(`account.about.${key}`)}
              onPress={() => void openBrowserAsync(`${SITE_URL}${path}`)}
              style={styles.link}
            >
              <Text style={styles.linkName}>{t(`account.about.${key}`)}</Text>
              <Text style={styles.linkName}>{">"}</Text>
            </Pressable>
          ))}
        </View>
        <View style={accountStyles.actions}>
          <PixelButton
            variant="quiet"
            label={t("account.about.close")}
            onPress={onClose}
            style={accountStyles.outlined}
            hitSlop={SLOP_44}
            labelStyle={accountStyles.outlinedLabel}
          />
        </View>
      </View>
    </PixelDialog>
  );
}

/** The account menu's ABOUT, which opens its dialog over the menu. */
export function AboutRow() {
  const t = useTranslations();
  const [open, setOpen] = useState(false);

  return (
    <>
      <MenuRow
        mark={<PixelArt rows={INFO_ROWS} px={2} color={colors.ink} />}
        name={t("account.menu.about")}
        onPress={() => setOpen(true)}
      />
      {open && <AboutDialog onClose={() => setOpen(false)} />}
    </>
  );
}

const styles = StyleSheet.create({
  body: { gap: 16, padding: 16 },
  game: {
    fontFamily: fonts.pixelBold,
    fontSize: 17,
    letterSpacing: 2,
    color: colors.ink,
  },
  version: {
    marginTop: 4,
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.softInk,
  },
  link: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 44,
    paddingHorizontal: 8,
    borderTopWidth: 2,
    borderTopColor: colors.line,
  },
  linkName: {
    flexShrink: 1,
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.ink,
  },
});
