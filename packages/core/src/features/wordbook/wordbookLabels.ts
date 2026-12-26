/**
 * An account's items in one pack, labelled from its round log on read (#590)
 * and grouped in the Wordbook's order. Nothing is stored.
 */
import { type Card, cardOf, cardTimeline } from "../../game/fsrs/cardOf.ts";
import { type AnswerRow, cardAnswerOf } from "../../game/fsrs/dueCards.ts";
import { byLabel, type ItemLabel, itemLabel, type Label } from "./itemLabel.ts";

/**
 * An item with its label, when it was last answered outside Typing race,
 * when its soonest card comes due (`nextDue`, for the due forecast), and
 * whether it was rated on a flashcard (`studied`, the Flashcards game filter).
 */
export type LabelledItem = {
  itemId: string;
  label: ItemLabel;
  lastAt: Date;
  nextDue: Date;
  studied: boolean;
};

const time = (d: Date | null) => d?.getTime() ?? -Infinity;

/** One answer of one item, as its cards read it. */
type ItemAnswer = Omit<AnswerRow, "itemId">;

/** An item's cards as of `now`: one per prompt kind it was answered in, Typing race left out. */
const itemCards = (answers: readonly ItemAnswer[], now: Date): Card[] =>
  [
    ...Map.groupBy(
      answers.filter((a) => a.promptKind !== "typing"),
      (a) => a.promptKind,
    ).values(),
  ].map((kind) => cardOf(kind.map(cardAnswerOf), now));

/**
 * The items answered in `rows`, each labelled by `itemLabel` from one card
 * per prompt kind, as of `now`. Typing race answers never count, so an item
 * only typed is left out. In first-answered order.
 */
export function labelItems(
  rows: readonly AnswerRow[],
  now: Date,
): LabelledItem[] {
  const byItem = Map.groupBy(
    rows.filter((r) => r.promptKind !== "typing"),
    (r) => r.itemId,
  );

  return [...byItem].map(([itemId, answers]) => {
    const cards = itemCards(answers, now);

    return {
      itemId,
      label: itemLabel(cards, answers.length),
      lastAt: new Date(Math.max(...answers.map((a) => a.at.getTime()))),
      nextDue: new Date(Math.min(...cards.map((c) => c.due.getTime()))),
      studied: answers.some((a) => a.rating != null),
    };
  });
}

/**
 * An item's chance of being answered right now, 0 to 1: the lowest recall
 * among its cards. Null for an item only typed in Typing race, which has none,
 * and while its last answer is a miss: FSRS gives 100% right after any answer,
 * a miss included (#1396).
 */
export function itemRecall(
  answers: readonly ItemAnswer[],
  now: Date,
): number | null {
  const last = answers
    .filter((a) => a.promptKind !== "typing")
    .reduce<ItemAnswer | null>(
      (latest, a) => (latest && latest.at > a.at ? latest : a),
      null,
    );

  if (!last || !cardAnswerOf(last).right) {
    return null;
  }

  return Math.min(...itemCards(answers, now).map((c) => c.recall));
}

/**
 * Every item's label at any moment, from the answers up to it: each card
 * goes through FSRS once (`cardTimeline`), so the Progress page (#596)
 * reads the labels at every point of a chart in one pass over the round
 * log. Typing race answers never count; an item not yet answered then has
 * no label.
 */
export function labelTimeline(
  rows: readonly AnswerRow[],
): (at: Date) => Map<string, Label> {
  const byItem = [
    ...Map.groupBy(
      rows.filter((r) => r.promptKind !== "typing"),
      (r) => r.itemId,
    ),
  ].map(([itemId, answers]) => ({
    itemId,
    times: answers.map((a) => a.at.getTime()),
    cards: [...Map.groupBy(answers, (a) => a.promptKind).values()].map((kind) =>
      cardTimeline(kind.map(cardAnswerOf)),
    ),
  }));

  return (at) =>
    new Map(
      byItem.flatMap(({ itemId, times, cards }) => {
        const answers = times.filter((t) => t <= at.getTime()).length;
        const now = cards.flatMap((cardAt): Card[] => {
          const card = cardAt(at);

          return card ? [card] : [];
        });

        return answers > 0
          ? [[itemId, itemLabel(now, answers).label] as const]
          : [];
      }),
    );
}

/** How two items of one label sort; 0 when they tie. */
function sameLabelOrder(a: LabelledItem, b: LabelledItem): number {
  const x = a.label;
  const y = b.label;

  // A missed card first, most recently missed first; then the lowest recall.
  if (x.label === "due" && y.label === "due") {
    return time(y.missedAt) - time(x.missedAt) || x.recall - y.recall;
  }

  // The soonest due first.
  if (x.label === "learning" && y.label === "learning") {
    return x.due.getTime() - y.due.getTime();
  }

  // NEW and SOLID: the most recently answered first.
  return b.lastAt.getTime() - a.lastAt.getTime();
}

/**
 * The items in each label's group, every group present, each in its fixed
 * order; ties by item id. Grouped first, so the comparator only ever sees
 * two items of one label.
 */
export function groupByLabel<E extends LabelledItem>(
  items: readonly E[],
): Record<Label, E[]> {
  return byLabel((label) =>
    items
      .filter((i) => i.label.label === label)
      .sort((a, b) => sameLabelOrder(a, b) || a.itemId.localeCompare(b.itemId)),
  );
}
