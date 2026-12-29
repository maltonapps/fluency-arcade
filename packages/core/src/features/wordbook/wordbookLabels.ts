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

/** Each item's answers together, Typing race's left out: what the `ByItem` functions read, an item at a time. */
export const byItem = <R extends AnswerRow>(
  rows: readonly R[],
): Iterable<readonly R[]> =>
  Map.groupBy(
    rows.filter((r) => r.promptKind !== "typing"),
    (r) => r.itemId,
  ).values();

/**
 * Each item labelled by `itemLabel` from one card per prompt kind, as of
 * `now`, in the order given. `items` has each item's answers together (at
 * least one, none of Typing race), and only one item's are kept at a time.
 */
export const labelByItem = (
  items: Iterable<readonly AnswerRow[]>,
  now: Date,
): LabelledItem[] =>
  Array.from(items, (answers) => {
    const cards = itemCards(answers, now);

    return {
      itemId: answers[0].itemId,
      label: itemLabel(cards, answers.length),
      lastAt: new Date(Math.max(...answers.map((a) => a.at.getTime()))),
      nextDue: new Date(Math.min(...cards.map((c) => c.due.getTime()))),
      studied: answers.some((a) => a.rating != null),
    };
  });

/**
 * The items answered in `rows`, labelled as `labelByItem` does. Typing race
 * answers never count, so an item only typed is left out. In first-answered
 * order.
 */
export const labelItems = (
  rows: readonly AnswerRow[],
  now: Date,
): LabelledItem[] => labelByItem(byItem(rows), now);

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
 * An item's label at any moment, from the answers up to it (null before the
 * first): each card goes through FSRS once (`cardTimeline`). `answers` are
 * one item's, none of Typing race.
 */
function itemTimeline(
  answers: readonly AnswerRow[],
): (at: Date) => Label | null {
  const times = answers.map((a) => a.at.getTime());
  const cards = [...Map.groupBy(answers, (a) => a.promptKind).values()].map(
    (kind) => cardTimeline(kind.map(cardAnswerOf)),
  );

  return (at) => {
    const answered = times.filter((t) => t <= at.getTime()).length;

    return answered > 0
      ? itemLabel(
          cards.map((cardAt) => cardAt(at)).filter((card) => card !== null),
          answered,
        ).label
      : null;
  };
}

/**
 * Every item's label at any moment, so the Progress page's breakdown reads
 * the labels at every point of its charts in one pass over the round log.
 * Typing race answers never count; an item not yet answered then has
 * no label.
 */
export function labelTimeline(
  rows: readonly AnswerRow[],
): (at: Date) => Map<string, Label> {
  const timelines = Array.from(
    byItem(rows),
    (answers) => [answers[0].itemId, itemTimeline(answers)] as const,
  );

  return (at) => {
    const labels = new Map<string, Label>();

    for (const [itemId, labelAt] of timelines) {
      const label = labelAt(at);

      if (label) {
        labels.set(itemId, label);
      }
    }

    return labels;
  };
}

/** How many items were SOLID at each of some moments. */
export type SolidAt = (moments: readonly Date[]) => number[];

/** How many of the items `labelsAt` labels are SOLID at each moment. */
export const solidIn =
  (labelsAt: (at: Date) => ReadonlyMap<string, Label>): SolidAt =>
  (moments) =>
    moments.map(
      (at) => [...labelsAt(at).values()].filter((l) => l === "solid").length,
    );

/**
 * `solidIn` for `items` as `labelByItem` has them: every moment is counted
 * for one item before the next, so an account's timelines are never kept
 * together (#1563).
 */
export const solidByItem =
  (items: Iterable<readonly AnswerRow[]>): SolidAt =>
  (moments) => {
    const solid = moments.map(() => 0);

    for (const answers of items) {
      const labelAt = itemTimeline(answers);

      for (const [i, at] of moments.entries()) {
        solid[i] += labelAt(at) === "solid" ? 1 : 0;
      }
    }

    return solid;
  };

/** Each item's label at one moment, as `labelTimeline` gives it, of `items` as `labelByItem` has them. */
export function labelsByItem(
  items: Iterable<readonly AnswerRow[]>,
  at: Date,
): Map<string, Label> {
  const labels = new Map<string, Label>();

  for (const answers of items) {
    const label = itemTimeline(answers)(at);

    if (label) {
      labels.set(answers[0].itemId, label);
    }
  }

  return labels;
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
