/**
 * WEAK SPOTS' weakest topic (#1033): of the offered topics with a word
 * answered, the one with the lowest share of its words SOLID, read from the
 * same topic words as the Progress page's TOPIC rows (#1003). Worked out from
 * the round log on read; nothing is stored.
 */
import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import type { Topic } from "../../packs/topics.ts";
import type { LanguagePack } from "../../packs/types.ts";
import { breakdownTopics } from "../progress-page/breakdown.ts";
import type { LabelledItem } from "./wordbookLabels.ts";

/** The weakest topic: its SOLID words out of all its askable words. */
export type WeakTopic = { topic: Topic; solid: number; total: number };

/**
 * The weakest topic among the pack's offered topics with at least one of
 * their words answered outside Typing race, and not all of them SOLID: the
 * lowest SOLID share, then the lowest share of answers right, then the
 * topics' order. Null when none is, and while one offered topic holds every
 * answered topic word (an all-SOLID topic's count): one topic played has
 * nothing to be weaker than, though some of its words are in a second topic
 * too (#1339).
 */
export function weakestTopic(
  pack: LanguagePack,
  rows: Iterable<AnswerRow>,
  items: readonly Pick<LabelledItem, "itemId" | "label">[],
): WeakTopic | null {
  const solid = new Set(
    items.filter((i) => i.label.label === "solid").map((i) => i.itemId),
  );
  const played = new Map<string, { right: number; total: number }>();

  for (const r of rows) {
    if (r.promptKind !== "typing") {
      const word = played.get(r.itemId) ?? { right: 0, total: 0 };

      word.right += r.outcome === "correct" ? 1 : 0;
      word.total += 1;
      played.set(r.itemId, word);
    }
  }

  const answered = [...breakdownTopics(pack)].flatMap(([topic, words]) => {
    const answers = [...words].flatMap((id) => {
      const word = played.get(id);

      return word ? [{ id, ...word }] : [];
    });

    return answers.length > 0 ? [{ topic, words, answers }] : [];
  });

  // Words are in more than one topic (병원 is BODY and TOWN): one topic's run
  // answers words of others too, so "two topics played" is read from the
  // words, not from how many topics have one.
  const answeredWords = new Set(
    answered.flatMap(({ answers }) => answers.map((word) => word.id)),
  );

  if (
    answered.some(({ words }) =>
      [...answeredWords].every((id) => words.has(id)),
    )
  ) {
    return null;
  }

  const ranked = answered.flatMap(({ topic, words, answers }) => {
    const solidWords = [...words].filter((id) => solid.has(id)).length;

    if (solidWords === words.size) {
      return [];
    }

    const right = answers.reduce((n, word) => n + word.right, 0);
    const total = answers.reduce((n, word) => n + word.total, 0);

    return [
      {
        topic,
        solid: solidWords,
        total: words.size,
        share: solidWords / words.size,
        right: right / total,
      },
    ];
  });

  // A stable sort keeps the topics' order on a tie in both.
  const weakest = ranked
    .sort((a, b) => a.share - b.share || a.right - b.right)
    .at(0);

  return weakest
    ? { topic: weakest.topic, solid: weakest.solid, total: weakest.total }
    : null;
}
