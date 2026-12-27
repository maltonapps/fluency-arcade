/**
 * Daily training's mix (#1436): up to four sets of what the account gets
 * wrong, worked out from the reads PRACTISE and the Progress page use, cut to
 * about `TRAINING.ms` at the player's own typical answer times, and filled up
 * to it with new words.
 */
import {
  PRACTICE_MIN_MISSED,
  RULES,
  WORD_LEVELS,
  WORDBOOK,
} from "../../config/game.ts";
import { TRAINING } from "../../config/training.ts";
import {
  type AnswerRow,
  dueCards,
  type TimedAnswerRow,
} from "../../game/fsrs/dueCards.ts";
import {
  answerKeys,
  shareAnswer,
} from "../../game/minigames/shared/sameAnswer.ts";
import { topicWords } from "../../game/minigames/shared/topicWords.ts";
import type { Direction, PromptKind, WordLevel } from "../../game/types.ts";
import { askableGaps, askableWords } from "../../packs/index.ts";
import type { LanguagePack } from "../../packs/types.ts";
import { exerciseDeal } from "../study/studyExercises.ts";
import { typicalMs } from "../wordbook/answerTimes.ts";
import { troubleWords } from "../wordbook/troubleWords.ts";
import { weakestTopic } from "../wordbook/weakestTopic.ts";
import { type WayRow, weakWays } from "../wordbook/weakWay.ts";
import { labelItems } from "../wordbook/wordbookLabels.ts";
import type {
  TrainingGame,
  TrainingMixes,
  TrainingReason,
  TrainingSet,
} from "./training.ts";

/** A round of the last `WORDBOOK.weakWayDays` days: its game, how it was answered and its time. */
export type RecentAnswer = WayRow & Pick<TimedAnswerRow, "answerMs">;

/** A set before its words are dealt: every word it could ask, first come first, and the game it asks them in. */
type Wanted = Pick<TrainingSet, "reason" | "game" | "direction"> & {
  itemIds: readonly string[];
};

type Way = Extract<TrainingReason, { kind: "way" }>["way"];

/** The drill that asks each way of answering, and the prompt kind it asks. */
const WAY_DRILLS: Record<
  Way,
  Pick<TrainingSet, "game" | "direction"> & { asks: PromptKind }
> = {
  toTarget: { game: "word-strike", direction: "toTarget", asks: "toTarget" },
  toBase: { game: "word-strike", direction: "toBase", asks: "toBase" },
  gap: { game: "gap-guard", direction: null, asks: "gap" },
  typing: { game: "word-strike", direction: "toTarget", asks: "toTarget" },
};

/** The words answered in this prompt kind, the lowest share right first, then the account's other words. */
function wayWords(rows: readonly AnswerRow[], asks: PromptKind): string[] {
  const shares = new Map<string, { right: number; total: number }>();

  for (const { itemId, promptKind, outcome } of rows) {
    if (promptKind === asks) {
      const share = shares.get(itemId) ?? { right: 0, total: 0 };

      share.total += 1;
      share.right += outcome === "correct" ? 1 : 0;
      shares.set(itemId, share);
    }
  }

  const asked = [...shares]
    .sort(([, a], [, b]) => a.right / a.total - b.right / b.total)
    .map(([itemId]) => itemId);

  return [...new Set([...asked, ...rows.map((r) => r.itemId)])];
}

/** The four sets the account's answers ask for, in the order a word goes to them. */
function wantedSets(
  pack: LanguagePack,
  rows: readonly TimedAnswerRow[],
  recent: readonly RecentAnswer[],
  now: Date,
): Wanted[] {
  const items = labelItems(rows, now);
  const topic = weakestTopic(pack, rows, items)?.topic;
  const way = weakWays(recent, now, { gaps: askableGaps(pack).length > 0 })
    .map((w) => w.way)
    .find((w) => w !== "listening");
  const wanted: Wanted[] = [
    {
      reason: { kind: "due" },
      game: "multiple-choice",
      direction: null,
      itemIds: [...new Set(dueCards(rows, now).map((c) => c.itemId))],
    },
    {
      reason: { kind: "trouble" },
      game: "matching-pairs",
      direction: null,
      itemIds: troubleWords(rows, Infinity).map((t) => t.itemId),
    },
  ];

  if (topic) {
    const solid = new Set(
      items.filter((i) => i.label.label === "solid").map((i) => i.itemId),
    );
    const met = new Set(rows.map((r) => r.itemId));

    wanted.push({
      reason: { kind: "topic", topic },
      game: "gap-guard",
      direction: null,
      // Words already met come before the topic's new ones.
      itemIds: topicWords(pack, topic)
        .map((w) => w.id)
        .filter((id) => !solid.has(id))
        .sort((a, b) => Number(met.has(b)) - Number(met.has(a))),
    });
  }

  if (way) {
    const { asks, ...drill } = WAY_DRILLS[way];

    wanted.push({
      reason: { kind: "way", way },
      ...drill,
      itemIds: wayWords(rows, asks),
    });
  }

  return wanted;
}

/** Drops each word a Matching pairs board can't tell from one before it (`sameAnswer`). */
function apart(pack: LanguagePack, itemIds: readonly string[]): string[] {
  const words = new Map(askableWords(pack).map((w) => [w.id, w]));
  const kept: { id: string; keys: ReturnType<typeof answerKeys> }[] = [];

  for (const id of itemIds) {
    const word = words.get(id);
    const keys = word && answerKeys(pack, word);

    if (keys && !kept.some((k) => shareAnswer(k.keys, keys))) {
      kept.push({ id, keys });
    }
  }

  return kept.map((k) => k.id);
}

/** The words among `itemIds` the game can ask, in their order. */
function askedIn(
  game: TrainingGame,
  pack: LanguagePack,
  itemIds: readonly string[],
): string[] {
  const asked = exerciseDeal(game, pack, itemIds);

  return game === "matching-pairs" ? apart(pack, asked) : asked;
}

/** How long one round of a game takes the player: its typical answer (any game's, or `WORDBOOK.answerTimeMs`, while it has none) and the pause after it. */
function roundTimes(recent: readonly RecentAnswer[]) {
  const any = typicalMs(recent) ?? WORDBOOK.answerTimeMs;

  return ({ game, direction }: Pick<TrainingSet, "game" | "direction">) =>
    (typicalMs(
      recent.filter(
        (r) =>
          r.minigameId === game &&
          (direction === null || r.promptKind === direction),
      ),
    ) ?? any) +
    // A board of pairs goes on without a pause.
    (game === "matching-pairs" ? 0 : RULES.hitPauseMs);
}

type RoundTime = ReturnType<typeof roundTimes>;

/** A set being dealt, with the words it could still take. */
type Dealt = { set: TrainingSet; more: string[] };

/**
 * One set within `share` ms, from its words not `taken` yet, in its own
 * game, or in Multiple choice, which asks any word, when that has too few
 * for it. Null when neither has enough.
 */
function dealSet(
  pack: LanguagePack,
  { reason, itemIds, ...drill }: Wanted,
  taken: ReadonlySet<string>,
  share: number,
  roundTime: RoundTime,
): Dealt | null {
  const free = itemIds.filter((id) => !taken.has(id));
  const drills: { game: TrainingGame; direction: Direction | null }[] = [
    drill,
    { game: "multiple-choice", direction: null },
  ];

  for (const { game, direction } of drills) {
    const asked = askedIn(game, pack, free);

    if (asked.length >= PRACTICE_MIN_MISSED) {
      const each = roundTime({ game, direction });
      const count = Math.max(PRACTICE_MIN_MISSED, Math.floor(share / each));
      const dealt = asked.slice(0, count);

      return {
        set: {
          reason,
          game,
          direction,
          itemIds: dealt,
          ms: Math.round(dealt.length * each),
          right: null,
        },
        more: asked.slice(count),
      };
    }
  }

  return null;
}

/** Gives the time still left to the sets that have more words, the first ones first. */
function topUp(
  dealt: readonly Dealt[],
  taken: Set<string>,
  time: number,
  roundTime: RoundTime,
): TrainingSet[] {
  let left = time;

  return dealt.map(({ set, more }) => {
    const each = roundTime(set);
    const added = more
      .filter((id) => !taken.has(id))
      .slice(0, Math.max(0, Math.floor(left / each)));

    added.forEach((id) => taken.add(id));
    left -= added.length * each;

    return {
      ...set,
      itemIds: [...set.itemIds, ...added],
      ms: Math.round((set.itemIds.length + added.length) * each),
    };
  });
}

/**
 * Deals the sets in order, each an even share of the time left, a word to
 * the first set that takes it. A set with too few words left is dropped and
 * the rest are dealt again without it, so its share goes to them.
 */
function dealSets(
  pack: LanguagePack,
  wanted: readonly Wanted[],
  roundTime: RoundTime,
): TrainingSet[] {
  const taken = new Set<string>();
  const dealt: Dealt[] = [];
  let left: number = TRAINING.ms;

  for (const [i, want] of wanted.entries()) {
    const share = left / (wanted.length - i);
    const next = dealSet(pack, want, taken, share, roundTime);

    if (!next) {
      return dealSets(
        pack,
        wanted.filter((w) => w !== want),
        roundTime,
      );
    }

    next.set.itemIds.forEach((id) => taken.add(id));
    left -= next.set.ms;
    dealt.push(next);
  }

  return topUp(dealt, taken, left, roundTime);
}

/** NEW WORDS for the time `sets` leave: words never `answered` and in none of them, from the word level's tier up, then the tiers below. None with four sets already, or too little time or too few words for a set. */
function newWords(
  pack: LanguagePack,
  sets: readonly TrainingSet[],
  answered: ReadonlySet<string>,
  level: WordLevel,
  roundTime: RoundTime,
): TrainingSet[] {
  const want: Wanted = {
    reason: { kind: "new" },
    game: "multiple-choice",
    direction: null,
    itemIds: askableWords(pack)
      .filter((w) => !answered.has(w.id))
      .sort(
        (a, b) =>
          Number(a.tier < level) - Number(b.tier < level) || a.tier - b.tier,
      )
      .map((w) => w.id),
  };
  const left = TRAINING.ms - sets.reduce((sum, set) => sum + set.ms, 0);

  if (
    sets.length >= TRAINING.maxSets ||
    left < PRACTICE_MIN_MISSED * roundTime(want)
  ) {
    return [];
  }

  const taken = new Set(sets.flatMap((set) => set.itemIds));
  const dealt = dealSet(pack, want, taken, left, roundTime);

  return dealt ? [dealt.set] : [];
}

/**
 * Today's sets from the account's round log in the pack (`rows`, Typing race
 * aside) and its last days' (`recent`): DUE, TROUBLE WORDS, the weakest topic
 * and the weakest way of answering, then NEW WORDS for the time they leave,
 * from the words not `answered` in any game. One mix for each word level,
 * which only the device knows; empty when the account has answered every word
 * and none of the others has anything.
 */
export function trainingMix({
  pack,
  rows,
  recent,
  answered,
  now,
}: {
  pack: LanguagePack;
  rows: readonly TimedAnswerRow[];
  recent: readonly RecentAnswer[];
  answered: ReadonlySet<string>;
  now: Date;
}): TrainingMixes {
  const roundTime = roundTimes(recent);
  const sets = dealSets(pack, wantedSets(pack, rows, recent, now), roundTime);
  const [one, two, three] = WORD_LEVELS.map((level) => [
    ...sets,
    ...newWords(pack, sets, answered, level, roundTime),
  ]);

  return { 1: one, 2: two, 3: three };
}
