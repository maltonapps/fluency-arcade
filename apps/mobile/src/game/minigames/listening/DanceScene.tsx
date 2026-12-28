import { DANCE_OFF, FUSE_SEGMENTS } from "@fluency-arcade/core/config/game";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import {
  comboLost,
  pipsWarn,
} from "@fluency-arcade/core/game/minigames/listening/danceOff";
import type { ReactNode } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import disco from "../../../../assets/brand/dance-off/disco.png";
import wall from "../../../../assets/brand/dance-off/wall.png";
import { BOOM, boomPose, PICTURE, pt, STIK, stikPose } from "./danceFloor";
import { DanceLane } from "./DanceLane";
import { DanceCard, DanceOutcome, nextBeat, StageBand } from "./DanceOutcome";
import { DanceSprite } from "./DanceSprite";

/** COMBO ×n from two right answers in a row, COMBO LOST on the miss that ends one, and the beat's BPM (the next stage's on the STAGE band). */
function Chips({ state }: { state: DuelState }) {
  const t = useTranslations();
  const { phase, outcome, combo } = state;
  const missed = phase === "resolving" && outcome?.loser === "you";
  const lost = missed ? comboLost(state.rounds) : 0;
  const banded = phase === "resolving" && outcome?.stageCleared === true;

  return (
    <>
      {lost >= 2 ? (
        <Text style={[styles.chip, styles.combo, styles.comboLost]}>
          {t("danceOff.comboLost")}
        </Text>
      ) : (
        !missed &&
        combo >= 2 && (
          <Text style={[styles.chip, styles.combo]}>
            {t("danceOff.combo", { n: combo })}
          </Text>
        )
      )}
      <Text style={[styles.chip, styles.bpm, banded && styles.chipGold]}>
        {t("danceOff.bpm", { bpm: nextBeat(state, banded) })}
      </Text>
    </>
  );
}

/**
 * Dance-off's disco floor (round 62, option A, boards Dn62F*Phone), as the
 * web's `DanceScene` draws it on a phone: Boom the boombox on the right
 * calls the word, and the note hops along the lane of beat pips to Stik on
 * the left. The picture stands on the floor's bottom edge at the app's art
 * size, cropped at the sides, and the wall's stripes carry on above it; a
 * short floor (a long sentence's tiles under it) crops its top, down to the web's 120px;
 * shorter than that, the screen scrolls (DuelFrame's `scroll`). At game over it is the
 * picture's lower half over the panel, the two dancing. `overlay` sits over
 * it: the countdown.
 */
export function DanceScene({
  state,
  calling = false,
  fuseLit = FUSE_SEGMENTS,
  overlay,
}: {
  state: DuelState;
  /** Boom is saying the word. */
  calling?: boolean;
  /** The round's fuse segments left: in its last quarter the last pips flash. */
  fuseLit?: number;
  overlay?: ReactNode;
}) {
  const beatMs = state.fuseMs / DANCE_OFF.roundBeats;
  const over = state.phase === "gameOver";
  const round = state.phase === "playing" || state.phase === "resolving";
  const banded =
    state.phase === "resolving" && state.outcome?.stageCleared === true;

  return (
    <View
      aria-hidden={!banded}
      style={[styles.scene, over && styles.sceneOver]}
    >
      <Image source={wall} resizeMode="stretch" style={styles.wall} />
      <View style={styles.picture}>
        <Image source={disco} style={styles.disco} />
        {round && <DanceLane state={state} warn={pipsWarn(fuseLit)} />}
        <DanceSprite
          sheet="boom"
          {...BOOM}
          pose={boomPose(state, calling, beatMs)}
        />
        <DanceSprite sheet="stik" {...STIK} pose={stikPose(state, beatMs)} />
        {round && <DanceOutcome state={state} />}
      </View>
      {!over && <Chips state={state} />}
      {round && <DanceCard state={state} />}
      {banded && <StageBand state={state} />}
      {overlay}
    </View>
  );
}

const styles = StyleSheet.create({
  // The floor takes the room the strip leaves, never under the web's 120px: a
  // short floor keeps Stik and Boom whole and crops the lane; the card
  // (`DanceCard`) stays inside it.
  scene: {
    flex: 1,
    minHeight: 120,
    overflow: "hidden",
    backgroundColor: colors.wrongPale,
    borderTopWidth: BORDER,
    borderBottomWidth: BORDER,
    borderColor: colors.ink,
  },
  // Game over's picture: the floor's lower half.
  sceneOver: {
    flex: 0,
    minHeight: 0,
    height: pt(PICTURE.height / 2),
    borderBottomWidth: 0,
  },
  // The wall's 32-pixel stripe (pale, a line, pink: disco.png's top row
  // without the lights), stretched up the floor and lined up with the
  // picture's, as the web's gradient. A set height, as an Image's own file
  // height (1px) wins over top and bottom.
  wall: {
    position: "absolute",
    top: 0,
    height: "100%",
    left: "50%",
    width: pt(PICTURE.width),
    marginLeft: -pt(PICTURE.width / 2),
  },
  picture: {
    position: "absolute",
    bottom: 0,
    left: "50%",
    width: pt(PICTURE.width),
    height: pt(PICTURE.height),
    marginLeft: -pt(PICTURE.width / 2),
  },
  disco: { width: pt(PICTURE.width), height: pt(PICTURE.height) },
  chip: {
    position: "absolute",
    top: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 0.8,
    color: colors.ink,
    backgroundColor: colors.board,
    borderWidth: 3,
    borderColor: colors.ink,
    boxShadow: pixelShadow(3, colors.ink),
  },
  bpm: { right: 8 },
  chipGold: { backgroundColor: colors.accent },
  combo: { left: 8, color: colors.playerInk },
  comboLost: { color: colors.wrongInk, backgroundColor: colors.wrongPale },
});
