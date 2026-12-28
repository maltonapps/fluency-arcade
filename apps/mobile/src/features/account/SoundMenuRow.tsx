import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Speaker } from "@/features/sound/Speaker";
import { useSoundToggle } from "@/features/sound/useSoundToggle";
import { colors, fonts } from "@/theme/theme";

import { MENU_ROLES } from "./menuRoles";
import { menuStyles } from "./menuStyles";

/**
 * The account menu's SOUND row (round 54, option B): the same setting as
 * the sound button, with an OFF / ON switch that shows which it is. Screen
 * readers hear SOUND, a switch on or off.
 */
export function SoundMenuRow() {
  const t = useTranslations();
  const { on, toggle } = useSoundToggle();

  return (
    <Pressable
      accessibilityRole={MENU_ROLES.setting}
      accessibilityLabel={t("sound.menu")}
      aria-checked={on}
      onPress={toggle}
      style={menuStyles.row}
    >
      <Speaker on={on} color={colors.ink} waveColor={colors.playerInk} />
      <Text style={[menuStyles.rowName, menuStyles.grow]}>
        {t("sound.menu")}
      </Text>
      <View style={styles.switch}>
        <Text style={[styles.side, !on && styles.now]}>
          {t("sound.menuOff")}
        </Text>
        <Text style={[styles.side, on && styles.now]}>{t("sound.menuOn")}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The side that is now on teal.
  switch: { flexDirection: "row", borderWidth: 3, borderColor: colors.ink },
  side: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    fontFamily: fonts.pixel,
    fontSize: 12,
    color: colors.muted,
  },
  now: {
    fontFamily: fonts.pixelBold,
    color: colors.ink,
    backgroundColor: colors.player,
  },
});
