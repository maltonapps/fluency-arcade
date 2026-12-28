import {
  builtSentence,
  builtSoFar,
} from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import type { Outcome, Phase, Round } from "@fluency-arcade/core/game/types";
import { type ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { WordBank } from "@/game/minigames/sentence-building/WordBank";
import { ChoiceControls } from "@/game/minigames/shared/ChoiceControls";
import { choiceFit } from "@/game/minigames/shared/choiceFit";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useScreenSize } from "@/lib/useScreenSize";
import { useTablet } from "@/lib/useTablet";

import { firstFit, STRIP_PAD } from "./answerRoom";
import { DanceBox, Unseen, useFits } from "./DanceBox";

/** A tablet's card is no wider than this inside its edges. */
const CARD_WIDTH = 700;

/** The tiles' type sizes and side padding: the longest sentence's shrink to two rows, never under 14. */
const TILE_SIZES = [
  { font: 18, pad: 6 },
  { font: 16, pad: 6 },
  { font: 14, pad: 4 },
  { font: 14, pad: 2, gap: 6 },
];

/** The tiles' room under their last row, for its shadows. */
const SHADOW = 4;

interface DanceAnswerProps {
  round: Round;
  /** The round's number: a new one starts with nothing placed. */
  roundNo: number;
  phase: Phase;
  outcome: Outcome | null;
  onSubmit: (answer: string) => void;
  /** REPLAY and SLOWER. */
  replay: ReactNode;
}

/**
 * Dance-off's answer under the floor by the difficulty (#1251, the web's
 * `DanceAnswer`), in the web's compact rows (#1306, the web's #1305): a
 * word's four meanings to pick from, or a sentence's tiles to build it
 * from. Picking and building take one height, and before the first round
 * the same room holds nothing, so neither START nor stepping the
 * difficulty moves the floor.
 */
export function DanceAnswer(props: DanceAnswerProps) {
  const { round, phase, roundNo } = props;
  const waiting = phase === "idle" || phase === "countdown";

  return round.promptKind === "gap" ? (
    <DanceBuild
      key={waiting ? "ready" : roundNo}
      waiting={waiting}
      {...props}
    />
  ) : (
    <DancePicks {...props} />
  );
}

/**
 * A word's four meanings. On a phone REPLAY and SLOWER take a slim row over
 * the four, two by two, centred in BUILD's room; on a tablet all six share
 * one row over the tiles' empty one.
 */
function DancePicks({
  round,
  phase,
  outcome,
  onSubmit,
  replay,
}: DanceAnswerProps) {
  const t = useTranslations();
  const tablet = useTablet();
  const { height, tap, gap } = useAnswerSizes();
  const { width, fontScale } = useScreenSize();
  const strip = Math.min(width, CARD_WIDTH) - 2 * STRIP_PAD;
  // Four in the row beside REPLAY and SLOWER, or two across the strip.
  const option = tablet
    ? (strip - 2 * (tap + gap) - 3 * gap) / 4
    : (strip - gap) / 2;
  // BUILD's box, buttons and two rows of tiles, less the four's and the slim row's height, split above and below.
  const spare = (2 * tap + gap - height) / 2;
  const picks = (
    <View
      accessibilityLabel={t("listening.meaningPicksLabel")}
      style={styles.grow}
    >
      <ChoiceControls
        round={round}
        phase={phase}
        outcome={outcome}
        onSubmit={onSubmit}
        across={tablet}
        fit={choiceFit(round.options, { width: option, height, fontScale })}
      />
    </View>
  );

  return tablet ? (
    <View style={{ gap, marginTop: gap }}>
      <View style={[styles.row, { gap }]}>
        {replay}
        {picks}
      </View>
      <View style={{ height: tap }} />
    </View>
  ) : (
    <View style={{ gap, marginTop: gap, paddingVertical: spare }}>
      <View style={styles.row}>{replay}</View>
      {picks}
    </View>
  );
}

/**
 * The sentence as built so far in its box with UNDO in its end, which takes
 * the last word back, CHECK, which checks the order once every tile is
 * placed, and the shuffled tiles. On a phone the box spans the strip over
 * REPLAY, SLOWER and CHECK, and two rows of tiles are kept from the ready
 * screen on; on a tablet REPLAY, SLOWER, the box and CHECK share one row.
 */
function DanceBuild({
  round,
  phase,
  outcome,
  onSubmit,
  replay,
  waiting,
}: DanceAnswerProps & { waiting: boolean }) {
  const t = useTranslations();
  const tablet = useTablet();
  const { height, tap, gap, slop, slopRoom } = useAnswerSizes();
  const live = phase === "playing";
  /** Tile indices in the order the player placed them. */
  const [placed, setPlaced] = useState<number[]>([]);
  const complete = placed.length === (round.options?.length ?? 0);

  const check = (
    <PixelButton
      label={t("sentence.check")}
      disabled={!live || !complete}
      onPress={() => onSubmit(builtSentence(round, placed))}
      hitSlop={tablet ? 0 : slop}
      // Before the first round the whole strip is faded already.
      style={[
        styles.check,
        { minHeight: tablet ? height : tap },
        waiting && styles.whole,
      ]}
      labelStyle={tablet ? styles.checkLabelTablet : styles.checkLabel}
    />
  );
  const box = (
    <DanceBox
      round={round}
      text={builtSoFar(round, placed)}
      outcome={outcome}
      waiting={waiting}
      canUndo={live && placed.length > 0}
      onUndo={() => setPlaced(placed.slice(0, -1))}
    />
  );
  const tiles = !waiting && (
    <DanceTiles
      round={round}
      placed={placed}
      live={live}
      onPlace={(tile) => setPlaced([...placed, tile])}
    />
  );

  return (
    <View style={{ gap, marginTop: gap }}>
      {tablet ? (
        <View style={[styles.row, { gap }]}>
          {replay}
          <View style={styles.grow}>{box}</View>
          {check}
        </View>
      ) : (
        <>
          {box}
          <View style={[styles.row, slopRoom]}>
            <View style={styles.grow}>{replay}</View>
            {check}
          </View>
        </>
      )}
      {/* Two rows of tiles, kept from the ready screen on. */}
      <View style={{ minHeight: 2 * tap + gap }}>{tiles}</View>
    </View>
  );
}

/**
 * The shuffled tiles at the largest of their sizes at which they take two
 * rows, measured from unseen copies at each, so a long sentence's fit; drawn
 * once every copy has been laid out, so a round never starts at a size it
 * then shrinks from.
 */
function DanceTiles(props: {
  round: Round;
  placed: readonly number[];
  live: boolean;
  onPlace: (tile: number) => void;
}) {
  const { tap, gap } = useAnswerSizes();
  const fits = useFits(TILE_SIZES.length);
  // Two rows, their shadow under the second.
  const size = TILE_SIZES[firstFit(fits.heights, 2 * tap + gap + SHADOW)];

  return (
    <>
      <View style={!fits.measured && styles.unmeasured}>
        <WordBank {...props} tight={size} />
      </View>
      <Unseen>
        {TILE_SIZES.map((tight, i) => (
          <View key={i} onLayout={fits.onLayout(i)}>
            <WordBank {...props} tight={tight} />
          </View>
        ))}
      </Unseen>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  grow: { flex: 1 },
  check: { paddingHorizontal: 12, paddingVertical: 0 },
  checkLabel: { fontSize: 16 },
  checkLabelTablet: { fontSize: 20 },
  whole: { opacity: 1 },
  unmeasured: { opacity: 0 },
});
