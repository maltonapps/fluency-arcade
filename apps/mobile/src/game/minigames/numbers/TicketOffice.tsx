import { stikReaction } from "@fluency-arcade/core/features/coach/stik";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import {
  queueAt,
  queueLength,
  travellerAt,
} from "@fluency-arcade/core/game/minigames/numbers/ticketOffice";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Stik } from "@/features/coach/Stik";
import type { PlayAreaProps } from "@/game/controlsProps";
import { useKeyboardUp } from "@/lib/useKeyboardUp";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useScreenSize } from "@/lib/useScreenSize";
import { BORDER, colors, SHORT_HEIGHT } from "@/theme/theme";

import { useSpokenWord } from "../listening/useSpokenWord";
import { Hatch } from "./Hatch";
import { Platform, Queue } from "./Platform";
import { Points, SceneBands } from "./SceneBands";
import { FLOOR, openFloor, standing, WINDOW_X } from "./sceneLayout";
import { Stepping } from "./Stepping";
import { TicketStrip } from "./TicketStrip";
import { TravellerSprite } from "./TravellerSprite";

/**
 * Ticket office (round 63, option A final, `Tk63AF*Phone`): Numbers played
 * at a station ticket kiosk. The platform fills the board between the HUD
 * and the ticket printing under it, from the ready screen (the shutter
 * down, the queue already waiting, the ticket greyed out) to the last round.
 * While the keyboard is up on a short phone, REPLAY and SLOWER fold to icons
 * beside the ticket and the strip under the scene tightens, so the scene
 * keeps room for the traveller and their bubble (#1173). Each round's
 * saying is kept here, not in the hatch, so both can use it while the
 * ticket stays mounted between rounds and the keyboard stays up.
 */
export function TicketOffice({
  state,
  pack,
  fuseLit,
  onSubmit,
  onSpoken,
}: PlayAreaProps) {
  const { round, phase, outcome, rounds, fxKey } = state;
  // The round's number, so each round's ticket is fresh.
  const roundNo = rounds.length - (outcome ? 1 : 0);
  const waiting = phase === "idle" || phase === "countdown";
  const still = useReduceMotion();
  const stik = stikReaction(state, fuseLit);
  // The scene's size once laid out: a short one lowers the ground, and a
  // written round's bubble reaches its right edge.
  const [scene, setScene] = useState({ width: 0, height: 0 });
  const floor = scene.height ? openFloor(scene.height) : FLOOR.open;
  // A sum is shown with + and − but said in the pack's words (#964); nothing is said before the first round.
  const spoken = useSpokenWord(
    round.said ?? round.prompt,
    pack.meta.target.voices,
    onSpoken,
    waiting ? null : roundNo,
  );
  // With the keyboard up on a short phone, REPLAY and SLOWER fold beside the ticket (#1173).
  const short = useScreenSize().height < SHORT_HEIGHT;
  const folded = useKeyboardUp() && short && !waiting;

  return (
    <View style={styles.office}>
      <View
        accessibilityElementsHidden={waiting}
        style={styles.scene}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;

          // Inside the top border: the platform and the bubble are placed within it.
          setScene({ width, height: height - BORDER });
        }}
      >
        <Platform
          floor={floor}
          shutter={waiting}
          opening={phase === "countdown"}
          // Folded, the scene is too short for the awning over the traveller's head.
          awning={!folded}
          stik={
            <Stik
              key={fxKey}
              // The app's Stik has no look around: he idles while the fuse runs low.
              pose={stik.pose === "wait" ? "idle" : stik.pose}
              reactMs={stik.reactMs}
              still={still}
            />
          }
          people={
            <>
              <Travellers state={state} />
              {!waiting && (
                <Hatch
                  key={`hatch-${String(roundNo)}`}
                  state={state}
                  fuseLit={fuseLit}
                  who={travellerAt(state.castSeed, roundNo)}
                  walkUp={roundNo > 0}
                  spoken={spoken}
                  scene={scene}
                  floor={floor}
                  folded={folded}
                />
              )}
              <Points state={state} />
            </>
          }
        />
        <SceneBands state={state} />
      </View>
      <TicketStrip
        state={state}
        spoken={spoken}
        roundNo={roundNo}
        waiting={waiting}
        folded={folded}
        onSubmit={onSubmit}
      />
    </View>
  );
}

/**
 * On the platform: the queue, who waits at the shutter before the first
 * round, and the one served last walking off past the kiosk.
 */
function Travellers({ state }: { state: DuelState }) {
  const { phase, outcome, rounds, castSeed, stage } = state;
  const roundNo = rounds.length - (outcome ? 1 : 0);
  const waiting = phase === "idle" || phase === "countdown";
  const rush = phase === "resolving" && Boolean(outcome?.stageCleared);
  const atWindow = { ...standing(WINDOW_X), zIndex: 7 };

  return (
    <>
      <Queue
        // At RUSH HOUR the next stage's longer queue is already here, impatient.
        travellers={queueAt(
          castSeed,
          roundNo,
          queueLength(rush ? stage + 1 : stage, "phone"),
        )}
        impatient={rush}
        steppedUp={phase === "playing" && roundNo > 0 ? roundNo : undefined}
      />
      {/* The first traveller waits at the shutter, then is served there. */}
      {waiting && (
        <View style={atWindow}>
          <TravellerSprite who={travellerAt(castSeed, roundNo)} face="stand" />
        </View>
      )}
      {phase === "playing" && roundNo > 0 && (
        <Stepping
          key={`leaving-${String(roundNo)}`}
          from={0}
          to={-38}
          ms={600}
          steps={8}
          gone
          style={atWindow}
        >
          <TravellerSprite
            who={travellerAt(castSeed, roundNo - 1)}
            face="walk"
            mirrored
          />
        </Stepping>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  office: { flex: 1 },
  scene: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: colors.ink,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
});
