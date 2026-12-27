import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { colors, fonts, pixelShadow } from "@/theme/theme";

/** The link's 3 × 5 chevron, as the hub's cards draw it. */
const CHEVRON_ROWS = ["100", "010", "001", "010", "100"] as const;

/** ALL PROGRESS's label and chevron. */
function Inner() {
  const t = useTranslations();

  return (
    <>
      <Text style={styles.label}>{t("wordbook.progress.allProgress")}</Text>
      <PixelArt rows={CHEVRON_ROWS} px={2} color={colors.ink} />
    </>
  );
}

/**
 * ALL PROGRESS (board Pg53Entry): under PROGRESS's charts, at the board's
 * right edge, it opens the Progress page at 4 WEEKS. `still` is the
 * Wordbook's skeleton's, which opens nothing.
 */
export function AllProgress({ still = false }: { still?: boolean }) {
  const router = useRouter();

  return still ? (
    <View style={styles.link}>
      <Inner />
    </View>
  ) : (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push("/wordbook/progress")}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Inner />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    justifyContent: "center",
    gap: 10,
    // A long label (GESAMTER FORTSCHRITT) wraps inside the board.
    maxWidth: "100%",
    minHeight: 44,
    paddingHorizontal: 18,
    backgroundColor: colors.board,
    borderWidth: 3,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  // Pressed in, as a button: the shadow taken up.
  pressed: {
    transform: [{ translateX: 4 }, { translateY: 4 }],
    boxShadow: "none",
  },
  label: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.ink,
  },
});
