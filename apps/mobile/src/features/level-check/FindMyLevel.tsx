import { hasMadeUp } from "@fluency-arcade/core/packs/index";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { textLinkProps } from "@/components/ui/textLinkProps";
import { useSettings } from "@/features/settings/SettingsProvider";
import { colors, fonts } from "@/theme/theme";

/** The link's arrow, on a 4 × 7 pixel grid (the web's). */
const ARROW = ["1000", "0100", "0010", "0001", "0010", "0100", "1000"] as const;

/**
 * FIND MY LEVEL under a game's rules in HOW TO PLAY (#792, the web's #823):
 * closes the dialog (`onOpen`) and retakes the level check on the `level`
 * screen. Only in a pack with made-up words; nothing elsewhere.
 */
export function FindMyLevel({ onOpen }: { onOpen: () => void }) {
  const t = useTranslations();
  const router = useRouter();
  const { packId } = useSettings();

  if (packId == null || !hasMadeUp(packId)) {
    return null;
  }

  return (
    <Pressable
      {...textLinkProps({
        onPress: () => {
          onOpen();
          router.push("/level");
        },
      })}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Text style={styles.label}>{t("levelCheck.findMyLevel")}</Text>
      <PixelArt rows={ARROW} px={1.5} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  pressed: { borderColor: colors.accent },
  label: {
    fontFamily: fonts.pixel,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.ink,
  },
});
