import { useFocusEffect, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { SLOP_44, SLOP_44_ROOM } from "@/lib/tapSlop";
import { useInFlight } from "@/lib/useInFlight";
import { colors, fonts, pixelShadow } from "@/theme/theme";

/** The link's 3 × 5 chevron, as the hub's cards draw it. */
const CHEVRON_ROWS = ["100", "010", "001", "010", "100"] as const;

/** A link's label and chevron. */
function Inner({ label }: { label: string }) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <PixelArt rows={CHEVRON_ROWS} px={2} color={colors.ink} />
    </>
  );
}

/**
 * GALLERY and ALL PROGRESS (board Pg53Entry; GALLERY since round 79), as the
 * web's: under PROGRESS's charts, at the board's right edge, on two rows
 * where a language's names don't fit side by side. ALL PROGRESS opens the
 * Progress page at 4 WEEKS. `still` is the Wordbook's skeleton's, which
 * opens nothing.
 */
export function ProgressLinks({ still = false }: { still?: boolean }) {
  const t = useTranslations();
  const router = useRouter();
  // One push a press: a double tap would open a page twice, or both.
  const opening = useInFlight<true>();
  const links = [
    { href: "/wordbook/gallery", label: t("gallery.title") },
    { href: "/wordbook/progress", label: t("wordbook.progress.allProgress") },
  ] as const;

  // Back on the Wordbook, each opens again.
  useFocusEffect(opening.stop);

  return (
    <View style={styles.links}>
      {links.map(({ href, label }) =>
        still ? (
          <View key={href} style={styles.link}>
            <Inner label={label} />
          </View>
        ) : (
          <Pressable
            key={href}
            accessibilityRole="link"
            hitSlop={SLOP_44}
            onPress={() => {
              if (opening.start(true)) {
                router.push(href);
              }
            }}
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          >
            <Inner label={label} />
          </Pressable>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  links: {
    ...SLOP_44_ROOM,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 12,
  },
  link: {
    flexDirection: "row",
    alignItems: "center",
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
