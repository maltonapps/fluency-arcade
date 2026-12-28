import { dailyItems } from "@fluency-arcade/core/features/daily/dailySet";
import { youLines } from "@fluency-arcade/core/features/story/scenes";
import {
  type StoryDifficulty,
  storyRound,
} from "@fluency-arcade/core/features/story/storyRounds";
import { type DuelState, initialDuel } from "@fluency-arcade/core/game/duel";
import type {
  MinigameOptions,
  RoundRules,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack, Scene } from "@fluency-arcade/core/packs/types";

/**
 * A solo duel on its ready screen. A practice duel's items aren't all ones
 * the account missed (NEW WORDS are none), so like any other duel it has no
 * missed items, and no comebacks, until the account's are read (#1394).
 */
export const openSoloDuel = (
  pack: LanguagePack,
  rules: RoundRules,
  opts: MinigameOptions,
  {
    practice,
    daily,
    story,
    training = null,
  }: {
    practice: boolean;
    daily: { day: string } | null;
    story: { scene: Scene; difficulty: StoryDifficulty } | null;
    training?: readonly string[] | null;
  },
): DuelState =>
  initialDuel(
    story
      ? storyRound(pack, story.scene, 0, story.difficulty)
      : rules.sampleRound(pack, opts),
    {
      minigame: rules.id,
      dailyTotal: daily && dailyItems(pack, daily.day).length,
      storyLines: story && youLines(story.scene).length,
      practice,
      training,
    },
  );
