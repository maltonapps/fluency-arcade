import type { DuelSoundPicker } from "@fluency-arcade/core/features/sound/arcadeDuelSounds";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { AnimatingPair } from "@fluency-arcade/core/game/matchBoard";
import type {
  MinigameId,
  RoundMinigameId,
} from "@fluency-arcade/core/game/minigames/shared/ids";
import type {
  ArcadeBook,
  Difficulty,
  MinigameOptions,
  Outcome,
  Phase,
  Round,
  RoundRules,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import type { ComponentType, ReactNode } from "react";

import type { Account } from "../features/account/useAccount";

/** Props for a minigame's title-screen preview and how-to steps. */
export interface ShowcaseProps {
  pack: LanguagePack;
  opts: MinigameOptions;
}

export interface ControlsProps {
  pack: LanguagePack;
  round: Round;
  /** Matching pairs: the pairs still animating. */
  animating?: readonly AnimatingPair[];
  phase: Phase;
  outcome: Outcome | null;
  /** `itemId` is the item the answer is for, when the player chose it (Matching pairs). */
  onSubmit: (answer: string, itemId?: string) => void;
}

/** Props for a minigame that draws the whole board under the header while a round is on. */
export interface PlayAreaProps {
  state: DuelState;
  pack: LanguagePack;
  fuseLit: number;
  onSubmit: (answer: string) => void;
  /** Listening: the round's word has been said once, so its fuse starts. */
  onSpoken: () => void;
}

/** Props for an arcade game's result at game over. */
export interface ArcadeResultProps {
  state: DuelState;
}

/**
 * How a minigame takes answers: controls in the strip under the shared prompt,
 * or its own play area in place of both. Neither shows at game over.
 */
interface StripView {
  Controls: ComponentType<ControlsProps>;
  /** Wraps the shared prompt with the minigame's own parts around it (the daily quiz's tag and speaker). */
  PromptFrame?: ComponentType<PromptFrameProps>;
  PlayArea?: never;
  arcade?: never;
}

/** Props for a minigame's frame around the shared prompt: the round, and the prompt itself. */
export interface PromptFrameProps {
  round: Round;
  children: ReactNode;
}

interface PlayAreaView {
  PlayArea: ComponentType<PlayAreaProps>;
  /**
   * An arcade game (#821; Dance-off, Ticket office): its play area is a
   * scene that also holds the ready screen, the countdown and game over's
   * picture, and the duel shows no name plate, stage bar or Stik on its bar.
   * `Result` is game over's line in place of the score; `review`, if any,
   * its list in place of the rounds lost (false when it has none);
   * `hudCombo` puts the combo beside the score; `sounds` picks its own
   * sounds in place of a duel's (#942).
   */
  arcade?: {
    Result: ComponentType<ArcadeResultProps>;
    review?: (state: DuelState) => ReactNode;
    hudCombo?: boolean;
    sounds?: DuelSoundPicker;
  };
  Controls?: never;
  PromptFrame?: never;
}

/**
 * A minigame module. It only produces rounds and renders where they are
 * answered; hearts, scoring, fuse and effects are shared and live in the duel
 * engine.
 */
export type Minigame =
  StripMinigame | (MinigameRules & PracticeRules & PlayAreaView);

/** A minigame answered in the strip under the shared prompt. */
export type StripMinigame = MinigameRules & Practised & StripView;

/**
 * Which missed items a minigame's practice duel can ask, or nothing for one
 * practice doesn't offer (Listening, for now). Its draw is its core rules'
 * `startPracticeDraw`.
 */
type PracticeRules = Practised | { practiceItems?: never };

interface Practised {
  /** The missed items (ids) this minigame can ask, any tier: a practice duel's pool. */
  practiceItems: (
    pack: LanguagePack,
    missedItemIds: readonly string[],
  ) => string[];
}

/** What every minigame has, whatever it plays: its settings and how-to. */
interface MinigameBasics<Id extends MinigameId> {
  id: Id;
  /** Whether the base/target direction toggle applies. Keep in step with `FIXED_DIRECTION_MINIGAMES` in `minigames/ids.ts`. */
  usesDirection: boolean;
  /** Whether the difficulty switch applies. */
  usesDifficulty: boolean;
  /** The player types each answer, in the round's answer language: its keyboard matters (`packages/core/src/lib/script.ts`). */
  typesAnswers?: true;
  /** Whether the pack has anything for this minigame to ask; its card hides otherwise. */
  hasContent: (pack: LanguagePack) => boolean;
  /** The three illustrated steps in the how-to panel. */
  HowTo: ComponentType<ShowcaseProps>;
}

interface MinigameRules extends MinigameBasics<RoundMinigameId>, RoundRules {
  Screen?: never;
}

/** Props for a minigame that runs its own screen in place of a duel. */
export interface MinigameScreenProps {
  pack: LanguagePack;
  difficulty: Difficulty;
  /** The account's best in this pack; null for a guest. */
  best: number | null;
  /** What an arcade run deals from (#1247); absent for a drill. */
  book?: ArcadeBook;
  account: Account;
  onMenu: () => void;
  /** Opens the sign-in dialog for a guest's coach tip. */
  onOpenSignIn: () => void;
  /** Its settings under START on the ready screen (`ReadyChips`). */
  settings: ReactNode;
}

/**
 * A minigame that runs its own screen instead of a duel of rounds, with no
 * hearts, stages or fuse (Typing race). It has no practice duel.
 */
export interface ScreenMinigame extends MinigameBasics<"typing-race"> {
  Screen: ComponentType<MinigameScreenProps>;
  practiceItems?: never;
}

/** Any minigame in the registry: one dealt in rounds, or one with its own screen. */
export type AnyMinigame = Minigame | ScreenMinigame;

/** Whether the minigame is dealt in rounds, as a duel needs. */
export const isRoundMinigame = (m: AnyMinigame): m is Minigame =>
  m.Screen === undefined;
