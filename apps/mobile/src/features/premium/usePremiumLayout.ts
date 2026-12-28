import { StyleSheet } from "react-native";

import { useScreenSize } from "@/lib/useScreenSize";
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

/** The premium screen's sizes for the device, and whether its two boards stand side by side: on a tablet on its side. */
export function usePremiumLayout() {
  const { width, height } = useScreenSize();
  const tablet = width >= TABLET_WIDTH;

  return {
    styles: tablet ? TABLET : PHONE,
    beside: tablet && width > height,
    icon: tablet ? 37.5 : 28,
    crown: tablet ? 45 : 36,
  };
}
