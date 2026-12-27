import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { PixelArt } from "@/components/ui/PixelArt";
import { useTablet } from "@/lib/useTablet";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { BOARD_SIZES, CHEVRON_ROWS } from "./boardArt";

/** YOUR SESSION's width beside the board on a landscape tablet (the web's 340px). */
const SESSION_WIDTH = 340;

/** The narrowest phone whose bar has room for WORDBOOK's chevron beside PRACTISE in every language. */
const CHEVRON_WIDTH = 390;

/**
 * The board's screen: the top (BACK, PRACTISE, WORDBOOK, sound), the board,
 * and YOUR SESSION, the first card over ABOUT n MIN and START. On a tablet
 * that is a panel under the board or `beside` it; on a phone the card fills
 * the room under the board, and START stays at the bottom while the rest
 * scrolls if it must.
 */
export function BoardScreen({
  beside = false,
  board,
  card,
  go,
  children,
}: {
  beside?: boolean;
  board: ReactNode;
  card?: ReactNode;
  go: ReactNode;
  children?: ReactNode;
}) {
  const t = useTranslations();
  const tablet = useTablet();

  return (
    <>
      <AreaHeader
        title={t("study.practise")}
        strip={colors.player}
        back="/study"
        status={<WordbookLink />}
      />
      {children}
      <ScrollView
        contentContainerStyle={[styles.body, beside && styles.beside]}
      >
        <View style={beside && styles.board}>{board}</View>
        {tablet ? (
          <View style={[styles.panel, beside && styles.panelBeside]}>
            {card}
            {go}
          </View>
        ) : (
          card
        )}
      </ScrollView>
      {!tablet && <View style={styles.pinned}>{go}</View>}
    </>
  );
}

/**
 * WORDBOOK in the top bar, beside the sound button: its chevron alone on a
 * phone, and nothing on a narrow one, where PRACTISE needs the room and the
 * Wordbook is one BACK away (#1404), as on the web.
 */
function WordbookLink() {
  const t = useTranslations();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const tablet = useTablet();

  if (width < CHEVRON_WIDTH) {
    return null;
  }

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t("study.wordbook")}
      onPress={() => router.push("/wordbook")}
      style={({ pressed }) => [styles.wordbook, pressed && styles.pressed]}
    >
      {tablet && <Text style={styles.wordbookText}>{t("study.wordbook")}</Text>}
      <PixelArt rows={CHEVRON_ROWS} px={2} color={colors.board} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { flexGrow: 1, gap: 18, paddingTop: 20, paddingRight: 8 },
  beside: { flexGrow: 0, flexDirection: "row", alignItems: "stretch" },
  board: { flex: 1 },
  panel: {
    minHeight: 6 * BOARD_SIZES.row,
    gap: 12,
    padding: 16,
    // Room for the shadow.
    marginBottom: 8,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8, colors.accent),
  },
  /** YOUR SESSION beside the board: a fixed column, as the web's `.session`. */
  panelBeside: { width: SESSION_WIDTH },
  pinned: { paddingTop: 12, paddingBottom: 4 },
  wordbook: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 3,
    borderColor: colors.line,
  },
  pressed: { backgroundColor: colors.tile },
  wordbookText: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.board,
  },
});
