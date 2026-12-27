import { createContext, type ReactNode, use } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { SoundButton } from "@/features/sound/SoundButton";
import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useTablet } from "@/lib/useTablet";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

/** BACK's pixel `<`, the web's 4 × 7 chevron. */
const CHEVRON = [
  "0001",
  "0010",
  "0100",
  "1000",
  "0100",
  "0010",
  "0001",
] as const;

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
 * keeps it between rounds.
 */
export function DuelFrame({
  onBack,
  backLabel,
  status,
  jolt = 0,
  scroll,
  children,
}: FrameNav & {
  jolt?: number;
  scroll?: "grow" | "fixed";
  children: ReactNode;
}) {
  const tablet = useTablet();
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
        tablet && styles.card,
        { transform: [{ translateX }] },
      ]}
    >
      <FrameNavContext value={{ onBack, backLabel, status }}>
        {children}
      </FrameNavContext>
    </Animated.View>
  );

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      {scroll === undefined ? (
        content
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="always"
          contentContainerStyle={
            scroll === "grow" ? styles.scrollGrow : styles.fill
          }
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

  return (
    <View style={[styles.hud, tablet ? styles.hudTablet : styles.hudPhone]}>
      {nav && <BackButton onBack={nav.onBack} label={nav.backLabel} onBoard />}
      {children}
      {nav?.status}
      {nav && <SoundButton frameless onBoard />}
    </View>
  );
}

/**
 * The game bar of a screen with no HUD (the daily learn screen): BACK's
 * frameless `<`, then `lead` beside it (its DAILY strip), `status` at the
 * right, and the sound button.
 */
export function FrameBar({
  onBack,
  backLabel,
  lead,
  status,
}: {
  onBack: () => void;
  backLabel?: string;
  lead?: ReactNode;
  status?: ReactNode;
}) {
  return (
    <View style={styles.bar}>
      <BackButton onBack={onBack} label={backLabel} />
      {lead}
      <View style={styles.status}>{status}</View>
      <SoundButton frameless />
    </View>
  );
}

/** BACK: the frameless pixel `<`, accent while pressed; on the light board (`onBoard`), muted, dark while pressed. */
function BackButton({
  onBack,
  label,
  onBoard = false,
}: {
  onBack: () => void;
  label?: string;
  onBoard?: boolean;
}) {
  const t = useTranslations();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? t("menuAria")}
      onPress={onBack}
      style={styles.back}
    >
      {({ pressed }) => (
        <PixelArt
          rows={CHEVRON}
          px={2}
          color={
            onBoard
              ? pressed
                ? colors.ink
                : colors.muted
              : pressed
                ? colors.accent
                : colors.line
          }
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scrollGrow: { flexGrow: 1 },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    // In line with the board's right edge, clear of its shadow.
    marginRight: 8,
  },
  status: { flex: 1, alignItems: "flex-end" },
  back: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 44,
    minHeight: 44,
  },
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
  hud: { flexDirection: "row", alignItems: "center" },
  hudPhone: { gap: 6, paddingVertical: 6, paddingLeft: 4, paddingRight: 2 },
  hudTablet: {
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 10,
  },
});
