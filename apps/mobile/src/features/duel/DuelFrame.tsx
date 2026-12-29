import { createContext, type ReactNode, use } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { SoundButton } from "@/features/sound/SoundButton";
import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

import { useBoardStyles } from "./boardStyles";
import { BackButton, ModeBar } from "./FrameBars";

/** The web's `boardJolt`: 360 ms, side to side and settling from 75%. */
const JOLT = {
  ms: 360,
  ...keyframes([0, 0.12, 0.25, 0.37, 0.5, 0.62, 0.75, 1]),
};
const JOLT_X = [0, -10, 10, -8, 8, -4, 0, 0];

/** What the frame hands its HUD row: where BACK goes, and the status beside the sound button. */
type FrameNav = { onBack: () => void; backLabel?: string; status?: ReactNode };

/** What a phone's HUD row takes beside the game's own parts: BACK, the sound button, their gaps and the row's edges. */
export const HUD_FIXED = 106;

/** The room round a desktop's board inside its scroll: its shadow (8) and its jolt (10). */
const SCROLL_ROOM = 18;

const FrameNavContext = createContext<FrameNav | null>(null);

/**
 * The frame every game plays in (round 74, option A): on a phone the board
 * runs edge to edge, on a tablet it is a card 720 wide. BACK to the ARCADE
 * list and the sound button sit at the ends of the game's HUD row
 * (`HudRow`), both frameless lilac glyphs; no game has a name plate. The
 * board shrinks to stay above the keyboard. `backLabel` names where BACK
 * goes for screen readers, the menu unless told. `status` sits in the HUD
 * row beside the sound button (the daily quiz's "3 / 5"). The board jolts on
 * each new `jolt` (the game's `hurtKey`), still with Reduce Motion. With
 * `scroll` the board scrolls when it can't shrink enough (a game whose floor
 * has a minimum, on a short phone with the keyboard up), as the web's page
 * does, and Android keeps the focused box in view; `scroll` "fixed" holds it
 * to the screen's height, for a game over that scrolls its own panel. A tap
 * anywhere leaves the keyboard up, as without the scroll: the answer box
 * keeps it between rounds. On a desktop layout the board fills the frame,
 * with BACK and sound in a bar above it (`ModeBar`, or the screen's own
 * `bar`), as on the website.
 */
export function DuelFrame({
  onBack,
  backLabel,
  status,
  jolt = 0,
  scroll,
  bar,
  children,
}: FrameNav & {
  jolt?: number;
  scroll?: "grow" | "fixed";
  /** A desktop's, in `ModeBar`'s place: the daily quiz's. */
  bar?: ReactNode;
  children: ReactNode;
}) {
  const tablet = useTablet();
  const wide = useWide();
  const reduceMotion = useReduceMotion();
  const clock = useSpriteClock({
    ms: JOLT.ms,
    easing: JOLT.easing,
    still: reduceMotion || jolt === 0,
    once: true,
    replay: jolt,
    rest: "end",
  });
  const translateX = clock.interpolate({
    inputRange: JOLT.inputRange,
    outputRange: JOLT_X,
  });

  const content = (
    <Animated.View
      style={[
        styles.board,
        wide ? styles.wideCard : tablet && styles.card,
        { transform: [{ translateX }] },
      ]}
    >
      <FrameNavContext value={wide ? null : { onBack, backLabel, status }}>
        {children}
      </FrameNavContext>
    </Animated.View>
  );

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.fill, wide && { gap: 14 * wide.s }]}
    >
      {wide &&
        (bar ?? <ModeBar s={wide.s} onBack={onBack} backLabel={backLabel} />)}
      {scroll === undefined ? (
        content
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="always"
          style={wide && styles.wideScroll}
          contentContainerStyle={[
            scroll === "grow" ? styles.scrollGrow : styles.fill,
            wide && styles.wideScrolled,
          ]}
        >
          {content}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

/**
 * A game's HUD row: BACK first, then the game's own parts (hearts, stage,
 * score), the frame's status and the sound button last. Tighter on a phone
 * (round 74's HUD padding, 6).
 */
export function HudRow({ children }: { children: ReactNode }) {
  const nav = use(FrameNavContext);
  const tablet = useTablet();
  const board = useBoardStyles();

  return (
    <View
      style={[
        styles.hud,
        board?.hud ?? (tablet ? styles.hudTablet : styles.hudPhone),
      ]}
    >
      {nav && <BackButton onBack={nav.onBack} label={nav.backLabel} onBoard />}
      {children}
      {nav?.status}
      {nav && <SoundButton frameless onBoard />}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scrollGrow: { flexGrow: 1 },
  board: { flex: 1, backgroundColor: colors.board },
  // A tablet's card: 720 wide (round 74's slider), with room for its shadow.
  card: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    marginRight: 8,
    marginBottom: 8,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  // A scroll clips at its edges: it reaches into the screen's padding, for the board's shadow and its jolt.
  wideScroll: { marginHorizontal: -SCROLL_ROOM, marginBottom: -SCROLL_ROOM },
  wideScrolled: { paddingHorizontal: SCROLL_ROOM, paddingBottom: SCROLL_ROOM },
  // The website's board, with room for its shadow in the screen's padding.
  wideCard: {
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  hud: { flexDirection: "row", alignItems: "center" },
  hudPhone: { gap: 6, paddingVertical: 6, paddingLeft: 4, paddingRight: 2 },
  hudTablet: {
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 10,
  },
});
