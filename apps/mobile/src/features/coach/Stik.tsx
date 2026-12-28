import { RULES } from "@fluency-arcade/core/config/game";
import {
  type TapPose,
  tapReaction,
} from "@fluency-arcade/core/features/coach/stikTap";
import { useEffect, useState } from "react";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";

import { useReduceMotion } from "@/lib/useReduceMotion";

import { STIK_ART, type StikPose } from "./stikArt";
import { StikDrawing } from "./StikDrawing";

/** A tap's reaction (#632): `from` is the placement's pose it was tapped over. */
interface Tap {
  pose: TapPose;
  from: StikPose;
  /** Counts taps, so each one restarts its reaction. */
  n: number;
  ended: boolean;
}

/**
 * Stik, the joystick character: idles, or plays a reaction once (`reactMs`
 * long) and goes back to idling. Key it by the event, so the same reaction
 * twice plays twice. A tap plays a random reaction, as on the web (#626);
 * the placement's own pose changing (a game's reaction) replaces it at once.
 * `still` holds his first frame (a paused run), though a game's reaction
 * plays: it is the game's news. Reduce Motion holds it for every pose, as
 * the web's reduced motion does. Decorative: what it shows is said around
 * it.
 */
export function Stik({
  pose,
  reactMs = RULES.hitPauseMs,
  still = false,
  style,
}: {
  pose: StikPose;
  reactMs?: number;
  still?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const reduceMotion = useReduceMotion();
  const [tap, setTap] = useState<Tap | null>(null);
  const [reacted, setReacted] = useState(false);

  // The placement's pose moving on (a game's reaction) ends the tap.
  if (tap && tap.from !== pose) {
    setTap(null);
  }

  const tapping = tap !== null && !tap.ended;
  // A reaction played once, by the game or before a tap, leaves Stik idling.
  const settled = "once" in STIK_ART[pose] && (reacted || tap) ? "idle" : pose;
  const shown = tapping ? tap.pose : settled;
  const gameReaction = !tapping && shown !== "idle" && shown === pose;

  useEffect(() => {
    if (!tap || tap.ended) {
      return;
    }

    const id = setTimeout(() => {
      setTap({ ...tap, ended: true });
    }, RULES.hitPauseMs);

    return () => {
      clearTimeout(id);
    };
  }, [tap]);

  return (
    // A touch easter egg only: hidden from screen readers and never focused,
    // so the answer box keeps the keyboard. Inside a door it plays instead of
    // opening it.
    <Pressable
      accessible={false}
      aria-hidden
      focusable={false}
      // A browser's Tab, which react-native-web's `focusable` leaves him in.
      tabIndex={-1}
      onPress={() => {
        setTap({
          pose: tapReaction(tap?.pose ?? null),
          from: pose,
          n: (tap?.n ?? 0) + 1,
          ended: false,
        });
      }}
      style={style}
    >
      <StikDrawing
        key={`${String(tap?.n ?? 0)}-${shown}`}
        pose={shown}
        ms={tapping ? RULES.hitPauseMs : reactMs}
        still={reduceMotion || (still && !gameReaction)}
        onEnd={
          gameReaction
            ? () => {
                setReacted(true);
              }
            : undefined
        }
      />
    </Pressable>
  );
}
