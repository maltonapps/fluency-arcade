import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import type { ComponentType, ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Zoomed } from "@/components/Zoomed";
import { ReadyLayer } from "@/features/arcade/ReadyLayer";
import type { ControlsProps, PlayAreaProps } from "@/game/controlsProps";
import { ListeningPlayArea } from "@/game/minigames/listening/ListeningPlayArea";
import { MatchPlayArea } from "@/game/minigames/matching-pairs/MatchPlayArea";
import type { MobileRoundMinigameId } from "@/game/minigames/mobileMinigames";
import { SentencePlayArea } from "@/game/minigames/sentence-building/SentencePlayArea";
import { ChoiceControls } from "@/game/minigames/shared/ChoiceControls";
import { WordStrikeControls } from "@/game/minigames/word-strike/WordStrikeControls";
import { BORDER, colors } from "@/theme/theme";

import { useBoardStyles } from "./boardStyles";
import { PromptBoard } from "./PromptBoard";

/**
 * How each minigame takes answers: controls in the strip under the shared
 * prompt, or its own play area in place of both once the first round is on,
 * or from the ready screen for an arcade game's `scene` (Dance-off's floor,
 * which holds the countdown, START in its ready layer over it).
 */
const VIEWS: Record<
  MobileRoundMinigameId,
  | { Controls: ComponentType<ControlsProps>; PlayArea?: never; scene?: never }
  | {
      PlayArea: ComponentType<PlayAreaProps>;
      Controls?: never;
      scene?: boolean;
    }
> = {
  "word-strike": { Controls: WordStrikeControls },
  "gap-guard": { Controls: ChoiceControls },
  "multiple-choice": { Controls: ChoiceControls },
  "sentence-building": { PlayArea: SentencePlayArea },
  "matching-pairs": { PlayArea: MatchPlayArea },
  listening: { PlayArea: ListeningPlayArea, scene: true },
};

/** The board under the HUD before game over: the ready screen, the countdown and each round, in `minigameId`'s view. */
export function DuelBoard({
  state,
  pack,
  minigameId,
  fuseLit,
  onStart,
  onSubmit,
  onSpoken,
  stripNote,
  ready,
}: {
  state: DuelState;
  pack: LanguagePack;
  minigameId: MobileRoundMinigameId;
  fuseLit: number;
  onStart: () => void;
  onSubmit: (answer: string, itemId?: string) => void;
  onSpoken: () => void;
  /** Under the controls in their strip: a story game's Hard spacing hint. */
  stripNote?: ReactNode;
  /** An arcade game's row under START (`ReadyChips`): START then sits in its ready layer over the board. */
  ready?: ReactNode;
}) {
  const board = useBoardStyles();
  const { Controls, PlayArea, scene } = VIEWS[minigameId];
  // A play area shows from its first round: the board holds START and the countdown alone, unless it is a scene.
  const waiting = state.phase === "idle" || state.phase === "countdown";

  if (PlayArea && (!waiting || scene)) {
    return (
      <Zoomed style={styles.zoomed}>
        <PlayArea
          state={state}
          pack={pack}
          fuseLit={fuseLit}
          onSubmit={onSubmit}
          onSpoken={onSpoken}
        />
        {state.phase === "idle" && (
          <ReadyLayer onStart={onStart} settings={ready} />
        )}
      </Zoomed>
    );
  }

  return (
    <Zoomed style={styles.zoomed}>
      <PromptBoard
        state={state}
        pack={pack}
        fuseLit={fuseLit}
        onStart={ready ? undefined : onStart}
        alone={!Controls}
      />
      {Controls && (
        <View style={[styles.strip, board?.strip]}>
          <Controls
            round={state.round}
            phase={state.phase}
            outcome={state.outcome}
            onSubmit={onSubmit}
          />
          {stripNote}
        </View>
      )}
      {ready && state.phase === "idle" && (
        <ReadyLayer onStart={onStart} settings={ready} />
      )}
    </Zoomed>
  );
}

const styles = StyleSheet.create({
  zoomed: { flex: 1 },
  strip: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: colors.strip,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
});
