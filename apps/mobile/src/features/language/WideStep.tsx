import { INTERFACE_LANG_CODES } from "@fluency-arcade/core/i18n/interfaceLangs";
import { coursesFor } from "@fluency-arcade/core/packs/index";
import { type ComponentRef, type KeyboardEvent, useRef } from "react";
import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { WideScroll } from "@/components/WideScroll";
import { LegalLinks } from "@/features/account/LegalLinks";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useKey } from "@/lib/useKey";
import type { Wide } from "@/lib/wideSize";
import { colors, fonts } from "@/theme/theme";

import { languageTiles, tilesHeight } from "./languageTiles";
import { LogoRise } from "./LogoRise";
import { PackTile } from "./PackTile";

/** The longest course list any player language has: the tiles keep its room for every one, so I SPEAK moves nothing. */
const MOST = Math.max(
  ...INTERFACE_LANG_CODES.map((lang) => coursesFor(lang).length),
);

/** Scales the logo, 3 points a pixel, to the most whole screen pixels the window's step gives it. */
const logoZoom = (s: number) =>
  ({ zoom: Math.floor(3 * s) / (3 * s) }) as ViewStyle;

/** The language step on a desktop, as the website's: the logo, the flag grid and CONTINUE in the middle of the page. The arrow keys move the pick, and Enter on it is CONTINUE. */
export function WideStep({
  wide,
  courses,
  value,
  underCorners,
  onPick,
  onContinue,
}: {
  wide: Wide;
  courses: string[];
  value: string | undefined;
  /** The logo starts below BACK and I SPEAK, which it would reach beside them. */
  underCorners: boolean;
  onPick: (id: string) => void;
  onContinue: () => void;
}) {
  const t = useTranslations();
  const sizes = languageTiles(courses.length, wide);
  const room = tilesHeight(MOST, languageTiles(MOST, wide));
  const tiles = useRef<ComponentRef<typeof View>>(null);

  useArrowFocus(tiles);
  useKey("Enter", onContinue);

  // A focused tile keeps Enter to itself in react-native-web, so `useKey` never hears it.
  const enterOnTile = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.stopPropagation();
      onContinue();
    }
  };

  return (
    <WideScroll
      wide={wide}
      above={wide.frame.paddingTop}
      style={[styles.step, underCorners && styles.underCorners]}
    >
      <View style={logoZoom(wide.s)}>
        <LogoRise />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {t("nav.languageHeading")}
      </Text>
      <View style={[styles.room, { minHeight: room }]}>
        <View
          ref={tiles}
          accessibilityRole="radiogroup"
          accessibilityLabel={t("nav.languagesLabel")}
          // The browser's own event, which React Native's types don't name.
          {...({ onKeyDownCapture: enterOnTile } as object)}
          style={[styles.tiles, { width: sizes.row, gap: sizes.gap }]}
        >
          {courses.map((id) => (
            <PackTile
              key={id}
              id={id}
              width={sizes.width}
              wide={sizes}
              on={id === value}
              onPick={onPick}
            />
          ))}
        </View>
      </View>
      <PixelButton
        label={t("nav.continue")}
        disabled={value == null}
        onPress={onContinue}
        style={styles.continue}
        labelStyle={styles.continueLabel}
      />
      <LegalLinks />
    </WideScroll>
  );
}

const styles = StyleSheet.create({
  // Half the page's margin under the links, so all of it fits a 1280 × 800 window.
  step: {
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingBottom: 16,
  },
  underCorners: { paddingTop: 88 },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: 3,
    color: colors.board,
    textAlign: "center",
  },
  room: { justifyContent: "center" },
  // Room for the picked tile's shadow.
  tiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingRight: 10,
    paddingBottom: 10,
  },
  continue: { minHeight: 40, paddingHorizontal: 20, paddingVertical: 0 },
  continueLabel: { fontSize: 16 },
});
