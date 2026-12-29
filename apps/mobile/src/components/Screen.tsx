import type { ReactNode } from "react";
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocale } from "use-intl";

import { langProps } from "@/lib/langProps";
import { usePhoneColumn } from "@/lib/phoneColumn";
import { useNoHeldEnter } from "@/lib/useNoHeldEnter";
import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";
import type { Wide } from "@/lib/wideSize";
import { colors, GRID_CELL } from "@/theme/theme";

/** The dark grid that covers every screen: the game is the screen, not a box on it. */
function GridBackground() {
  const { width, height } = useWindowDimensions();

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      {/* Index keys: the lines are fixed while shown. */}
      {Array.from({ length: Math.ceil(width / GRID_CELL) }, (_, i) => (
        <View key={`x${i}`} style={[styles.down, { left: i * GRID_CELL }]} />
      ))}
      {Array.from({ length: Math.ceil(height / GRID_CELL) }, (_, i) => (
        <View key={`y${i}`} style={[styles.across, { top: i * GRID_CELL }]} />
      ))}
    </View>
  );
}

/** The website's page frame: a menu page and all in it drawn at the window's step with CSS's own `zoom`, as `Zoomed`; a game's margins alone, as its parts size themselves. */
const wideFrame = ({ s, zoomed, frame }: Wide): ViewStyle =>
  zoomed
    ? ({ zoom: s, ...frame } as ViewStyle)
    : {
        maxWidth: frame.maxWidth * s,
        maxHeight: frame.maxHeight && frame.maxHeight * s,
        paddingHorizontal: frame.paddingHorizontal * s,
        paddingVertical: frame.paddingTop * s,
      };

/**
 * A screen's frame: the dark grid, clear of the notch and the home bar. A
 * `game` runs edge to edge on a phone (round 74, option A): no margin
 * around it, only the safe areas. In a browser a screen with a desktop
 * layout has the website's frame, and the rest a phone's width in the
 * middle of a wide window, and a held Enter presses once: held as a game
 * ends, it never starts the next.
 */
export function Screen({
  game = false,
  children,
}: {
  game?: boolean;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const tablet = useTablet();
  const lang = useLocale();
  const wide = useWide();
  const column = usePhoneColumn();
  const margin = game && !tablet ? 0 : 12;

  useNoHeldEnter();

  return (
    // The interface language, for VoiceOver (iOS only in React Native).
    <View style={styles.screen} {...langProps(lang)}>
      <GridBackground />
      <View
        style={[
          styles.frame,
          wide
            ? [styles.wide, wide.upright && styles.upright, wideFrame(wide)]
            : [
                {
                  paddingTop: insets.top + margin,
                  paddingBottom: insets.bottom + margin,
                  paddingHorizontal: margin && 16,
                },
                column,
              ],
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.screen },
  frame: { flex: 1 },
  wide: { width: "100%", alignSelf: "center" },
  // In the middle of a tall window, where it doesn't fill it (a duel's).
  upright: { marginVertical: "auto" },
  down: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: colors.gridLine,
  },
  across: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.gridLine,
  },
});
