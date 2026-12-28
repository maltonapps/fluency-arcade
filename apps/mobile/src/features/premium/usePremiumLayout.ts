import { StyleSheet, type TextStyle } from "react-native";

import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import {
  BORDER,
  colors,
  fonts,
  pixelShadow,
  TABLET_WIDTH,
} from "@/theme/theme";

/**
 * The premium screen's sizes (`premium.module.css`), at `s` times the
 * phone's: what a tablet draws larger, as the web's `--s`.
 */
const sheet = (s: number) =>
  StyleSheet.create({
    board: {
      paddingHorizontal: 12 * s,
      backgroundColor: colors.board,
      borderWidth: BORDER,
      borderColor: colors.ink,
      boxShadow: pixelShadow(6),
    },
    /* What premium has. */
    list: { paddingVertical: 4 },
    feature: {
      flexGrow: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 15 * s,
      paddingVertical: 5 * s,
      paddingHorizontal: 3 * s,
    },
    featureNext: { borderTopWidth: 2, borderTopColor: colors.track },
    featureText: { flexShrink: 1 },
    featureName: {
      fontFamily: fonts.pixelBold,
      fontSize: 14 * s,
      letterSpacing: 2,
      color: colors.ink,
    },
    featureBody: {
      fontFamily: fonts.words,
      fontSize: 15 * s,
      color: colors.muted,
    },
    /* The plans. */
    panel: {
      alignItems: "center",
      justifyContent: "center",
      paddingTop: 16 * s,
      paddingBottom: 10 * s,
    },
    plans: { flexDirection: "row", alignSelf: "stretch", gap: 10 },
    plansStacked: { flexDirection: "column", gap: 18 },
    plan: {
      gap: 2,
      padding: 10 * s,
      backgroundColor: colors.white,
      borderWidth: 3,
      borderColor: colors.ink,
    },
    planBeside: { flex: 1 },
    planOn: {
      backgroundColor: colors.playerPale,
      boxShadow: `inset 0 0 0 3px ${colors.player}`,
    },
    planName: {
      fontFamily: fonts.pixel,
      fontSize: 11.2 * s,
      letterSpacing: 2,
      color: colors.ink,
    },
    planPrice: {
      fontFamily: fonts.pixelBold,
      fontSize: 24 * s,
      color: colors.ink,
    },
    planMonth: {
      fontFamily: fonts.words,
      fontSize: 14 * s,
      color: colors.softInk,
    },
    bestValue: {
      position: "absolute",
      top: -12,
      right: 3,
      paddingVertical: 2,
      paddingHorizontal: 5,
      backgroundColor: colors.ink,
    },
    bestValueText: {
      fontFamily: fonts.pixelBold,
      fontSize: 10.5,
      letterSpacing: 1,
      color: colors.board,
    },
    action: {
      marginTop: 12 * s,
      paddingHorizontal: 22,
      boxShadow: pixelShadow(4, colors.ink),
    },
    actionLabel: { fontSize: 16 * s, textAlign: "center" },
    terms: {
      marginTop: 12 * s,
      fontFamily: fonts.words,
      fontSize: 14 * s,
      color: colors.softInk,
      textAlign: "center",
    },
    links: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "center",
      columnGap: 6 * s,
    },
    link: { fontSize: 14 * s, color: colors.muted },
    /* YOUR PLAN. */
    planTitle: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "stretch",
      gap: 10 * s,
      marginBottom: 10 * s,
    },
    planTitleText: {
      flexShrink: 1,
      fontFamily: fonts.pixelBold,
      fontSize: 16 * s,
      letterSpacing: 2,
      color: colors.ink,
    },
    planRow: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "stretch",
      justifyContent: "space-between",
      gap: 12,
      minHeight: 38 * s,
      borderBottomWidth: 2,
      borderBottomColor: colors.track,
    },
    planRowName: {
      flexShrink: 1,
      fontFamily: fonts.pixel,
      fontSize: 12 * s,
      letterSpacing: 2,
      color: colors.muted,
    },
    planRowValue: {
      flexShrink: 1,
      fontFamily: fonts.pixelBold,
      fontSize: 15 * s,
      letterSpacing: 1,
      color: colors.ink,
      textAlign: "right",
    },
    manage: {
      marginTop: 12 * s,
      paddingHorizontal: 16,
      borderWidth: 3,
      boxShadow: pixelShadow(4, colors.ink),
    },
    manageLabel: {
      fontFamily: fonts.pixelBold,
      fontSize: 13 * s,
      letterSpacing: 2,
    },
  });

const PHONE = sheet(1);
const TABLET = sheet(1.25);

/** Where the website's desktop screen isn't the phone's: the page is drawn at the window's step (`Wide.zoomed`), so at its `--s: 1` sizes. */
const wideSheet = (beside: boolean): typeof PHONE => {
  const wide = StyleSheet.create({
    board: { paddingHorizontal: 20, boxShadow: pixelShadow(8) },
    feature: { gap: 18, paddingHorizontal: 4 },
    panel: beside
      ? { paddingTop: 24, paddingBottom: 20 }
      : { paddingTop: 20, paddingBottom: 16 },
    plansStacked: { gap: 14.4 },
    plan: { paddingVertical: 16, paddingHorizontal: 13.6 },
    bestValue: { top: -11, right: 6, paddingVertical: 3, paddingHorizontal: 7 },
    bestValueText: { fontSize: 9, lineHeight: 12 },
    action: { minHeight: 48, marginTop: 18, paddingHorizontal: 20 },
    // Never one word alone on a second line, which React Native's styles can't ask for.
    terms: { marginTop: 18, textWrap: "balance" } as TextStyle,
    links: { marginTop: 12 },
    planTitle: { marginBottom: 14 },
    manage: { minHeight: 36, marginTop: 19 },
  });
  const sized = Object.entries(PHONE).map(([name, style]) => [
    name,
    [style, wide[name as keyof typeof wide]],
  ]);

  return Object.fromEntries(sized) as typeof PHONE;
};

const WIDE = wideSheet(true);
const WIDE_UPRIGHT = wideSheet(false);

/** The premium screen's sizes for the device, and whether its two boards stand side by side: on a tablet on its side, and a desktop. */
export function usePremiumLayout() {
  const { width, height } = useScreenSize();
  const wide = useWide();

  if (wide) {
    return {
      styles: wide.upright ? WIDE_UPRIGHT : WIDE,
      beside: !wide.upright,
      // A line's tallest: on a narrow window its text wraps onto three.
      wide: wide.upright ? 84 : wide.shortBar ? 92 : 76,
      icon: 30,
      crown: 36,
    };
  }

  const tablet = width >= TABLET_WIDTH;

  return {
    styles: tablet ? TABLET : PHONE,
    beside: tablet && width > height,
    wide: null,
    icon: tablet ? 37.5 : 28,
    crown: tablet ? 45 : 36,
  };
}
