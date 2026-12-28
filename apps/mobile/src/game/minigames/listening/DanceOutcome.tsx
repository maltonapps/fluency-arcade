import { dealtFuse, type DuelState } from "@fluency-arcade/core/game/duel";
import { beatsPerMinute } from "@fluency-arcade/core/game/minigames/listening/danceOff";
import type { Outcome } from "@fluency-arcade/core/game/types";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import type { Translator } from "@/game/minigames/minigameName";
import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useScreenSize } from "@/lib/useScreenSize";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { BEATS, PICTURE, pt } from "./danceFloor";
import { DanceSprite } from "./DanceSprite";

/** The beat's BPM now, or the next stage's (at this round's answer time) while the STAGE band shows (`next`). */
export const nextBeat = (state: DuelState, next: boolean) =>
  beatsPerMinute(
    next
      ? dealtFuse(state.minigame, state.stage + 1, state.round)
      : state.fuseMs,
  );

/** The web's `popUp`: the word over Stik rises into place in 3 steps. */
const POP_UP = { ms: 300, from: 10, ...keyframes([0, 1], 3) };

/** Where the word over Stik stands on (its bottom centre; higher over a sentence's wide card), and the card's centre and top (art pixels). */
const POP = { x: 132, y: 61, sentenceY: 55 };
const CARD = { x: 198, y: 58, width: 170 };

/** The word over Stik's head: POINT! (or COMEBACK), MISS, or LATE when the note got there first. */
function popOf(outcome: Outcome, t: Translator) {
  if (outcome.loser === "rival") {
    return {
      label: outcome.comeback ? t("comeback") : t("danceOff.point"),
      color: outcome.comeback ? colors.accent : colors.player,
    };
  }

  return {
    label:
      outcome.reason === "timeout" ? t("danceOff.late") : t("danceOff.miss"),
    color: colors.rival,
  };
}

/**
 * A round's outcome in the picture (the web's `DanceOutcome`): the word
 * over Stik, with sparks on a right answer. What was said is on the card
 * (`DanceCard`).
 */
export function DanceOutcome({ state }: { state: DuelState }) {
  const t = useTranslations();
  const { phase, outcome, round } = state;

  if (phase !== "resolving" || !outcome) {
    return null;
  }

  const right = outcome.loser === "rival";

  return (
    <>
      {right && (
        <>
          <DanceSprite
            sheet="beat"
            x={100}
            y={50}
            pose={{ frame: BEATS.burst }}
          />
          <DanceSprite
            sheet="beat"
            x={150}
            y={44}
            pose={{ frame: BEATS.burst }}
          />
        </>
      )}
      <Pop
        {...popOf(outcome, t)}
        y={round.promptKind === "gap" ? POP.sentenceY : POP.y}
      />
    </>
  );
}

/**
 * What was said, written on a card with its meaning, in the round's
 * outcome, unless the round clears a stage, when the STAGE band takes its
 * place. It sits in the floor, not the picture: at its slot in the picture
 * (`CARD`) where the floor has the room, and otherwise kept whole inside the
 * floor, its width capped by the floor's and its top no higher than the
 * floor's top edge, over the chips; a sentence's card is a size smaller than
 * the web's, so the longest fits. A short floor (a long sentence on a
 * 320-wide phone) crops the picture's top, where the slot is (#1118).
 */
export function DanceCard({ state }: { state: DuelState }) {
  const { phase, outcome, round } = state;

  if (phase !== "resolving" || !outcome || outcome.stageCleared) {
    return null;
  }

  const right = outcome.loser === "rival";
  // A sentence steps down a size, so the longest fits a 120 floor.
  const sentence = round.promptKind === "gap";

  return (
    <View aria-hidden pointerEvents="none" style={styles.cardSlot}>
      <View style={styles.cardOffset} />
      <View style={[styles.card, right && styles.cardRight]}>
        {/* The word and meaning wrap, as the web's: Android's fit-to-size
            measures a shrink-wrapped card one way and draws it another,
            which dropped a word's last syllable (#1118). */}
        <LangText
          t={round.prompt}
          numberOfLines={3}
          style={[
            styles.cardWord,
            sentence && styles.sentenceWord,
            right && styles.rightInk,
          ]}
        />
        {round.translation && (
          <LangText
            t={round.translation}
            numberOfLines={2}
            style={[styles.cardMeaning, sentence && styles.sentenceMeaning]}
          />
        )}
      </View>
    </View>
  );
}

/** POINT!, MISS or LATE, rising into place over Stik; held in place with Reduce Motion. */
function Pop({ label, color, y }: { label: string; color: string; y: number }) {
  const { width } = useScreenSize();
  // Centred over Stik, or from the screen's edge when the word is wider than that leaves (COMEBACK at 320dp).
  const left = pt(PICTURE.width) / 2 - width / 2 + 4;
  const still = useReduceMotion();
  const clock = useSpriteClock({
    ms: POP_UP.ms,
    easing: POP_UP.easing,
    still,
    once: true,
    rest: "end",
  });
  const translateY = clock.interpolate({
    inputRange: POP_UP.inputRange,
    outputRange: [POP_UP.from, 0],
  });

  return (
    <Animated.View
      aria-hidden
      style={[
        styles.popSlot,
        {
          left,
          bottom: pt(PICTURE.height - y),
          minWidth: 2 * (pt(POP.x) - left),
        },
        { transform: [{ translateY }] },
      ]}
    >
      <Text style={[styles.pop, { color }]}>{label}</Text>
    </Animated.View>
  );
}

/** STAGE n across the floor as a stage clears, under the chips (over them on a short floor): the beat before and after. */
export function StageBand({ state }: { state: DuelState }) {
  const t = useTranslations();
  const from = nextBeat(state, false);
  const to = nextBeat(state, true);

  return (
    <View pointerEvents="none" style={styles.bandSlot}>
      <View style={styles.bandAbove} />
      <View accessible style={styles.band}>
        <Text style={styles.bandTitle}>
          {t("arcade.stage", { stage: state.stage + 1 })}
        </Text>
        <Text style={styles.bandLine}>
          {from === to
            ? t("danceOff.sameBeat", { bpm: to })
            : t("danceOff.fasterBeat", { from, to })}
        </Text>
      </View>
      <View style={styles.bandBelow} />
    </View>
  );
}

const styles = StyleSheet.create({
  popSlot: {
    position: "absolute",
    alignItems: "center",
  },
  // The web's outlined pixel letters, drawn as the app's scenes draw theirs: a hard ink shadow.
  pop: {
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    letterSpacing: 1.6,
    textShadowColor: colors.ink,
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 0,
  },
  // From the slot's top down to the floor's bottom edge, never taller than the floor.
  cardSlot: {
    position: "absolute",
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 2,
    height: pt(PICTURE.height - CARD.y),
    maxHeight: "100%",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "flex-start",
    paddingHorizontal: 8,
  },
  // Sets the card's centre on the slot's x, right of the floor's centre; on a
  // narrow floor it gives way before the card does (its far higher shrink).
  cardOffset: {
    width: pt(2 * (CARD.x - PICTURE.width / 2)),
    flexShrink: 100,
  },
  // Never wider than its slot or the floor.
  card: {
    flexShrink: 1,
    maxWidth: pt(CARD.width),
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  cardRight: {
    backgroundColor: colors.playerPale,
    borderColor: colors.playerInk,
  },
  cardWord: {
    fontSize: 20,
    lineHeight: 22,
    color: colors.ink,
    textAlign: "center",
  },
  rightInk: { color: colors.playerInk },
  cardMeaning: { fontSize: 13, color: colors.muted, textAlign: "center" },
  sentenceWord: { fontSize: 16, lineHeight: 18 },
  sentenceMeaning: { fontSize: 12 },
  // The whole floor: the band 60 from its top, as the web's, or higher on a
  // short floor (a long sentence on a 320-wide phone), where the room above
  // it gives way first, so FASTER BEAT stays inside the floor (#1118).
  bandSlot: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 3,
  },
  bandAbove: { height: 60, flexShrink: 1 },
  bandBelow: { flexGrow: 1 },
  band: {
    flexShrink: 0,
    alignItems: "center",
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: colors.ink,
    borderTopWidth: BORDER,
    borderBottomWidth: BORDER,
    borderColor: colors.accent,
  },
  bandTitle: {
    fontFamily: fonts.pixelBold,
    fontSize: 30,
    letterSpacing: 3.6,
    color: colors.accent,
  },
  bandLine: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1.3,
    color: colors.board,
  },
});
