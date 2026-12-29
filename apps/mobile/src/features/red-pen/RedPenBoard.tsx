import { FUSE_SEGMENTS } from "@fluency-arcade/core/config/game";
import type { RedPenState } from "@fluency-arcade/core/features/red-pen/redPenRun";
import type { ReactNode } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { Countdown } from "@/features/duel/Countdown";
import { SceneCountdown } from "@/game/minigames/typing-race/SceneCountdown";
import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";

import { BoardFrame, Tray } from "./BoardFrame";
import { Dust, FxSprites, Tick } from "./BoardFx";
import { type BoardLayout, INSET, PEN_COLORS } from "./boardLayout";
import { ChalkLine } from "./ChalkLine";
import { Note } from "./Note";
import { PenTiles } from "./PenTiles";

/** The web's `boardShake`: 240 ms, left, right and back. */
const SHAKE = { ms: 240, ...keyframes([0, 0.5, 1]) };
const SHAKE_X = [-6, 6, 0];

/** The board's box, shaken by each new miss (`hurtKey`, 0 before the first); still with Reduce Motion. */
function Shaken({
  hurtKey,
  layout: { art, top, bottom, margin, pad },
  children,
}: {
  hurtKey: number;
  layout: BoardLayout;
  children: ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const clock = useSpriteClock({
    ms: SHAKE.ms,
    easing: SHAKE.easing,
    still: reduceMotion || hurtKey === 0,
    once: true,
    replay: hurtKey,
    rest: "end",
  });
  const translateX = clock.interpolate({
    inputRange: SHAKE.inputRange,
    outputRange: SHAKE_X,
  });

  return (
    <Animated.View
      style={[
        styles.board,
        {
          top,
          right: margin,
          bottom,
          left: margin,
          padding: INSET * art + pad,
          transform: [{ translateX }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * The chalkboard (#1453, the web's `RedPenBoard`): the meaning on a pinned
 * note, the sentence as tiles and the time as a chalk line under it. After
 * an outcome the wrong tile gets its ring and right form, a wrong tap a
 * cross, and a right sentence the teal tick. Clean before the first
 * sentence, with the countdown on it.
 */
export function RedPenBoard({
  state,
  fuseLit,
  layout,
  onTap,
}: {
  state: RedPenState;
  fuseLit: number;
  layout: BoardLayout;
  onTap: (index: number) => void;
}) {
  const tablet = useTablet();
  const wide = useWide();
  const { phase, round, outcome, step, tapped, count, roundShownAt } = state;
  const { pen, translation } = round;
  const dealt = phase === "playing" || phase === "resolving";
  const judged = phase === "resolving" && outcome != null;
  const missed = judged && outcome.loser === "you";
  const { art } = layout;
  // On a phone START sits where the note is pinned: its room stays.
  const noNote = phase === "idle" && !tablet;

  return (
    <Shaken hurtKey={state.hurtKey} layout={layout}>
      <BoardFrame art={art} />
      <View style={noNote && styles.unseen}>
        <Note
          meaning={dealt && translation ? translation : null}
          layout={layout}
        />
      </View>
      <View style={[styles.sentence, { minHeight: layout.tilesHeight }]}>
        {dealt && pen && (
          <PenTiles
            // Keyed by the sentence, so each one is wiped on afresh.
            key={roundShownAt}
            pen={pen}
            lang={round.prompt}
            shown={judged || step === "fix"}
            tapped={tapped}
            fixing={phase === "playing" && step === "fix"}
            live={phase === "playing" && step === "spot"}
            layout={layout}
            onTap={onTap}
          />
        )}
        {judged && pen?.wrong === null && <Tick art={art} />}
      </View>
      <ChalkLine
        lit={dealt ? fuseLit : FUSE_SEGMENTS}
        active={phase === "playing"}
        layout={layout}
      />
      <Tray art={art} />
      <Dust missed={missed} fxKey={state.fxKey} art={art} />
      <FxSprites art={art} />
      {phase === "countdown" && wide && <SceneCountdown count={count} />}
      {phase === "countdown" && !wide && (
        <View pointerEvents="none" style={styles.countdown}>
          <Countdown count={count} light />
        </View>
      )}
    </Shaken>
  );
}

const styles = StyleSheet.create({
  board: { position: "absolute", backgroundColor: PEN_COLORS.slate },
  unseen: { opacity: 0 },
  sentence: { flexGrow: 1, flexShrink: 0 },
  countdown: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
});
