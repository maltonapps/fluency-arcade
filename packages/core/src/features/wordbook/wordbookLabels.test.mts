/**
 * Unit tests for labelling an account's items from its round log and
 * grouping them in the Wordbook's order (#590).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cardOf } from "../../game/fsrs/cardOf.ts";
import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import type { PromptKind, Reason } from "../../game/types.ts";
import type { ItemLabel } from "./itemLabel.ts";
import {
  byItem,
  groupByLabel,
  itemRecall,
  labelItems,
  labelsByItem,
  labelTimeline,
  solidByItem,
  solidIn,
} from "./wordbookLabels.ts";

const at = (iso: string) => new Date(iso);
const NOW = at("2026-12-08T12:00:00Z");

const row = (
  itemId: string,
  iso: string,
  outcome: Reason = "correct",
  promptKind: PromptKind = "toTarget",
): AnswerRow => ({
  itemId,
  promptKind,
  outcome,
  at: at(iso),
  answerBy: null,
});

/** Right `n` times, an hour apart, the last an hour ago. */
const steady = (itemId: string, n: number): AnswerRow[] =>
  Array.from({ length: n }, (_, i) =>
    row(itemId, new Date(NOW.getTime() - (n - i) * 3_600_000).toISOString()),
  );

describe("labelItems", () => {
  it("marks the items rated on a flashcard as studied", () => {
    const items = labelItems(
      [
        { ...row("w1", "2026-12-08T11:00:00Z"), rating: "good" },
        row("w2", "2026-12-08T11:00:00Z"),
        { ...row("w2", "2026-12-08T11:30:00Z"), rating: null },
      ],
      NOW,
    );

    assert.deepEqual(
      items.map((i) => [i.itemId, i.studied]),
      [
        ["w1", true],
        ["w2", false],
      ],
    );
  });

  it("gives each item the soonest due time among its cards", () => {
    const toTarget = [row("w1", "2026-12-08T11:00:00Z")];
    const toBase = [
      row("w1", "2026-12-01T11:00:00Z", "correct", "toBase"),
      row("w1", "2026-12-03T11:00:00Z", "correct", "toBase"),
    ];
    const item = labelItems([...toTarget, ...toBase], NOW).at(0);
    const dues = [toTarget, toBase].map(
      (rows) =>
        cardOf(
          rows.map((r) => ({ at: r.at, right: true })),
          NOW,
        ).due,
    );

    assert.ok(item);
    assert.equal(
      item.nextDue.getTime(),
      Math.min(...dues.map((d) => d.getTime())),
    );
  });

  it("labels each item once, from its cards, with its last answer", () => {
    const items = labelItems(
      [
        row("w1", "2026-12-08T11:00:00Z", "wrong"),
        row("w1", "2026-12-08T10:00:00Z"),
        row("w2", "2026-12-08T11:30:00Z"),
      ],
      NOW,
    );

    assert.deepEqual(
      items.map((i) => [i.itemId, i.label.label, i.lastAt.toISOString()]),
      [
        ["w1", "due", "2026-12-08T11:00:00.000Z"],
        ["w2", "new", "2026-12-08T11:30:00.000Z"],
      ],
    );
  });

  it("ignores Typing race: an item only typed is left out, and typing never makes one due", () => {
    const items = labelItems(
      [
        row("typed", "2026-12-08T11:00:00Z", "wrong", "typing"),
        row("w1", "2026-12-08T11:00:00Z", "wrong", "typing"),
        row("w1", "2026-12-08T10:00:00Z"),
      ],
      NOW,
    );

    assert.deepEqual(
      items.map((i) => [i.itemId, i.label.label]),
      [["w1", "new"]],
    );
  });

  it("counts answers across prompt kinds for NEW", () => {
    const items = labelItems(
      [
        ...steady("w1", 2),
        row("w1", "2026-12-08T11:00:00Z", "correct", "toBase"),
      ],
      NOW,
    );

    assert.notEqual(items[0].label.label, "new");
  });
});

/** A labelled item for grouping. */
const item = (itemId: string, label: ItemLabel, lastIso = "2026-12-01") => ({
  itemId,
  label,
  lastAt: at(lastIso),
  nextDue: at(lastIso),
  studied: false,
});

describe("groupByLabel", () => {
  it("puts each item in its label's group, in each group's order", () => {
    const groups = groupByLabel([
      item("solidOld", { label: "solid", stability: 30 }, "2026-11-01"),
      item("dueLow", { label: "due", recall: 0.5, missedAt: null }),
      item("learnLate", { label: "learning", due: at("2026-12-20") }),
      item("newOld", { label: "new", answers: 1 }, "2026-11-30"),
      item("dueMissedOld", {
        label: "due",
        recall: 0.95,
        missedAt: at("2026-12-01"),
      }),
      item("dueHigh", { label: "due", recall: 0.8, missedAt: null }),
      item("solidNew", { label: "solid", stability: 30 }, "2026-12-05"),
      item("newNew", { label: "new", answers: 2 }, "2026-12-07"),
      item("dueMissedNew", {
        label: "due",
        recall: 0.99,
        missedAt: at("2026-12-07"),
      }),
      item("learnSoon", { label: "learning", due: at("2026-12-09") }),
    ]);
    const ids = (label: keyof typeof groups) =>
      groups[label].map((i) => i.itemId);

    assert.deepEqual(ids("due"), [
      "dueMissedNew",
      "dueMissedOld",
      "dueLow",
      "dueHigh",
    ]);
    assert.deepEqual(ids("learning"), ["learnSoon", "learnLate"]);
    assert.deepEqual(ids("new"), ["newNew", "newOld"]);
    assert.deepEqual(ids("solid"), ["solidNew", "solidOld"]);
  });

  it("keeps each group's order among many mixed labels whose last answers run the other way", () => {
    const day = (n: number) => new Date(NOW.getTime() - n * 86_400_000);
    const mixed = Array.from({ length: 300 }, (_, i) => {
      const id = `i${String(i).padStart(3, "0")}`;
      // Lower recall and sooner due come with older last answers here, against NEW's and SOLID's order.
      const lastAt = day(300 - i);
      const label: ItemLabel =
        i % 3 === 0
          ? { label: "due", recall: i / 300, missedAt: null }
          : i % 3 === 1
            ? { label: "learning", due: day(-i) }
            : { label: "new", answers: 1 };

      return { itemId: id, label, lastAt, nextDue: lastAt, studied: false };
    });
    // A fixed shuffle, so the input order says nothing.
    const shuffled = mixed.toSorted(
      (a, b) =>
        ((Number(a.itemId.slice(1)) * 7919) % 300) -
        ((Number(b.itemId.slice(1)) * 7919) % 300),
    );
    const groups = groupByLabel(shuffled);
    const ids = (label: keyof typeof groups) =>
      groups[label].map((i) => i.itemId);
    const of = (rest: number) =>
      mixed.filter((_, i) => i % 3 === rest).map((i) => i.itemId);

    assert.deepEqual(ids("due"), of(0));
    assert.deepEqual(ids("learning"), of(1));
    assert.deepEqual(ids("new"), of(2).toReversed());
  });

  it("breaks ties by item id", () => {
    const groups = groupByLabel([
      item("b", { label: "new", answers: 1 }),
      item("a", { label: "new", answers: 1 }),
    ]);

    assert.deepEqual(
      groups.new.map((i) => i.itemId),
      ["a", "b"],
    );
  });

  it("keeps every group, empty ones too", () => {
    assert.deepEqual(groupByLabel([]), {
      due: [],
      learning: [],
      new: [],
      solid: [],
    });
  });
});

describe("itemRecall", () => {
  it("is the lowest recall chance among the item's cards, as its DUE label says", () => {
    const rows = [
      row("w1", "2026-12-08T11:00:00Z", "wrong", "toBase"),
      ...steady("w1", 4),
    ];
    const label = labelItems(rows, NOW).at(0)?.label;

    assert.equal(label?.label, "due");
    assert.equal(itemRecall(rows, NOW), label.recall);
  });

  it("is high just after a run of right answers, and lower days later", () => {
    const rows = steady("w1", 4);
    const now = itemRecall(rows, NOW) ?? 0;
    const later = itemRecall(rows, at("2026-12-20T12:00:00Z")) ?? 1;

    assert.ok(now > 0.9 && now <= 1);
    assert.ok(later < now);
  });

  it("is null after a miss, until the next right answer", () => {
    const missed = [
      ...steady("w1", 2),
      row("w1", "2026-12-08T11:30:00Z", "timeout", "toBase"),
    ];

    assert.equal(itemRecall(missed, NOW), null);
    assert.ok(
      (itemRecall([...missed, row("w1", "2026-12-08T11:40:00Z")], NOW) ?? 0) >
        0.9,
    );
  });

  it("goes by the latest answer, in whatever order they come", () => {
    const right = row("w1", "2026-12-08T11:40:00Z");
    const wrong = row("w1", "2026-12-08T11:30:00Z", "wrong");

    assert.notEqual(itemRecall([right, wrong], NOW), null);
  });

  it("is null for an item only typed in Typing race, which has no card", () => {
    assert.equal(
      itemRecall([row("w1", "2026-12-08T11:00:00Z", "correct", "typing")], NOW),
      null,
    );
  });
});

describe("labelTimeline", () => {
  const rows = [
    row("s", "2026-10-01T10:00:00Z"),
    row("s", "2026-10-06T10:00:00Z"),
    row("s", "2026-11-01T10:00:00Z", "correct", "toBase"),
    row("s", "2026-11-02T10:00:00Z", "wrong", "toBase"),
    row("w", "2026-11-20T10:00:00Z", "wrong"),
    row("t", "2026-11-21T10:00:00Z", "correct", "typing"),
  ];

  it("labels each item at any moment from its answers up to then, as labelItems does", () => {
    const labelsAt = labelTimeline(rows);

    for (const iso of [
      "2026-09-30T00:00:00Z",
      "2026-10-20T00:00:00Z",
      "2026-11-03T00:00:00Z",
      "2026-12-08T12:00:00Z",
    ]) {
      const t = at(iso);

      assert.deepEqual(
        labelsAt(t),
        new Map(
          labelItems(
            rows.filter((r) => r.at <= t),
            t,
          ).map((i) => [i.itemId, i.label.label]),
        ),
      );
    }
  });
});

describe("solidByItem and labelsByItem", () => {
  const start = new Date("2026-09-01T10:00:00Z").getTime();
  const rows = Array.from({ length: 500 }, (_, i): AnswerRow => ({
    itemId: `item-${String((i * 7) % 19)}`,
    promptKind: i % 11 === 0 ? "typing" : i % 3 === 0 ? "toBase" : "toTarget",
    outcome: i % 9 === 4 ? "wrong" : "correct",
    at: new Date(start + i * 5 * 3_600_000),
    answerBy: i % 2 === 0 ? "pick" : null,
  }));
  const moments = [-1, 0, 20, 40, 70, 104, 200].map(
    (days) => new Date(start + days * 86_400_000),
  );

  it("say of every moment what the whole timeline says", () => {
    const labelsAt = labelTimeline(rows);
    const solid = solidByItem(byItem(rows))(moments);

    assert.ok(new Set(solid).size > 2, `solid ${solid.join()}`);
    assert.deepEqual(solid, solidIn(labelsAt)(moments));

    for (const at of moments) {
      assert.deepEqual(labelsByItem(byItem(rows), at), labelsAt(at));
    }
  });

  it("have nothing without answers", () => {
    assert.deepEqual(
      solidByItem([])(moments),
      moments.map(() => 0),
    );
    assert.deepEqual(labelsByItem([], moments[0]), new Map());
  });
});
