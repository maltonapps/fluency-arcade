import type { DuelState } from "@fluency-arcade/core/game/duel";
import { travellerAt } from "@fluency-arcade/core/game/minigames/numbers/ticketOffice";
import { StyleSheet, View } from "react-native";

import { Stik } from "@/features/coach/Stik";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { colors } from "@/theme/theme";

import { Platform } from "./Platform";
import { CLOSED_HEIGHT, FLOOR, pt, standing } from "./sceneLayout";
import { Stepping } from "./Stepping";
import { TravellerSprite } from "./TravellerSprite";

/** Where the last traveller stops, stomping off along the platform. */
const STOMP_X = 156;

/**
 * Game over's picture over the shared panel (`Tk63AFOverPhone`): a strip of
 * the kiosk closed, the shutter down, the canopy over it, and the last
 * traveller stomping off, unserved. Decorative: the panel says the result.
 */
export function ClosedOffice({ state }: { state: DuelState }) {
  const still = useReduceMotion();
  const { castSeed, rounds } = state;

  return (
    <View aria-hidden style={styles.scene}>
      <Platform
        floor={FLOOR.closed}
        shutter
        rope={false}
        stik={<Stik pose="miss" still={still} />}
        people={
          rounds.length > 0 && (
            <Stepping
              from={-58}
              ms={1200}
              steps={10}
              style={{ ...standing(STOMP_X), zIndex: 7 }}
            >
              <TravellerSprite
                who={travellerAt(castSeed, rounds.length - 1)}
                face="stomp"
                mirrored
              />
            </Stepping>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    height: pt(CLOSED_HEIGHT),
    overflow: "hidden",
    backgroundColor: colors.ink,
  },
});
