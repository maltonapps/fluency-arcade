import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { WideScroll } from "@/components/WideScroll";
import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

import { BOARD_SIZES } from "./boardArt";

/** YOUR SESSION's width beside the board on a landscape tablet (the web's 340px). */
const SESSION_WIDTH = 340;

/** How far a desktop's board reaches up, for its first row's focus corners. */
const WIDE_ABOVE = 16;

/**
 * The board's screen: the top (BACK, PRACTISE, sound), the board,
 * and YOUR SESSION, the first card over ABOUT n MIN and START. On a tablet
 * that is a panel under the board or `beside` it; on a phone the card fills
 * the room under the board, and START stays at the bottom while the rest
 * scrolls if it must. A desktop's is a tablet's, at the website's sizes.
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
  const wide = useWide();
  const panel = (
    <View
      {...(wide && {
        role: "region",
        "aria-label": t("study.board.session"),
      })}
      style={[
        styles.panel,
        beside && styles.panelBeside,
        wide && styles.widePanel,
        wide && !beside && styles.widePanelUnder,
      ]}
    >
      {card}
      {go}
    </View>
  );

  return (
    <>
      <AreaHeader
        title={t("study.practise")}
        strip={colors.player}
        back="/wordbook"
      />
      {children}
      {wide ? (
        <WideScroll wide={wide} above={WIDE_ABOVE}>
          <View style={[styles.wideBody, beside && styles.wideBeside]}>
            <View style={beside && styles.board}>{board}</View>
            {panel}
          </View>
        </WideScroll>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.body, beside && styles.beside]}
        >
          <View style={beside && styles.board}>{board}</View>
          {tablet ? panel : card}
        </ScrollView>
      )}
      {!tablet && <View style={styles.pinned}>{go}</View>}
    </>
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
  wideBody: { flexGrow: 1, gap: 20, paddingRight: 8 },
  wideBeside: { flexGrow: 0, flexDirection: "row", alignItems: "stretch" },
  widePanel: { minHeight: 0, marginBottom: 0 },
  widePanelUnder: { flexGrow: 1 },
  pinned: { paddingTop: 12, paddingBottom: 4 },
});
