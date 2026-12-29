/**
 * Unit tests for working out a card from its answers (FSRS, #598).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createEmptyCard, fsrs, Rating } from "ts-fsrs";

import { cardOf, cardTimeline, comeBackTimes, isDue } from "./cardOf.ts";

const at = (iso: string) => new Date(iso);
const right = (iso: string) => ({ at: at(iso), right: true });
const miss = (iso: string) => ({ at: at(iso), right: false });

describe("cardOf", () => {
  it("is well remembered just after one right answer, and due again within days", () => {
    const card = cardOf(
      [right("2026-12-01T10:00:00Z")],
      at("2026-12-01T10:01:00Z"),
    );

    assert.ok(card.recall > 0.99, `recall ${card.recall}`);
    assert.ok(
      card.stability > 1 && card.stability < 5,
      `stability ${card.stability}`,
    );
    assert.equal(card.lastRight, true);
    assert.equal(card.lastMissedAt, null);
    assert.equal(isDue(card), false);
  });

  it("is due straight after a miss, even while recall is still high", () => {
    const card = cardOf(
      [right("2026-12-01T10:00:00Z"), miss("2026-12-03T10:00:00Z")],
      at("2026-12-03T10:00:30Z"),
    );

    assert.equal(card.lastRight, false);
    assert.deepEqual(card.lastMissedAt, at("2026-12-03T10:00:00Z"));
    assert.equal(isDue(card), true);
  });

  it("comes due once its recall chance falls under 90%", () => {
    const answers = [right("2026-12-01T10:00:00Z")];
    const soon = cardOf(answers, at("2026-12-02T10:00:00Z"));
    const later = cardOf(answers, at("2026-12-20T10:00:00Z"));

    assert.equal(isDue(soon), false);
    assert.ok(later.recall < 0.9, `recall ${later.recall}`);
    assert.equal(isDue(later), true);
    assert.ok(later.due <= at("2026-12-20T10:00:00Z"));
  });

  it("lasts longer after spaced right answers than after one", () => {
    const once = cardOf(
      [right("2026-12-01T10:00:00Z")],
      at("2026-12-10T10:00:00Z"),
    );
    const spaced = cardOf(
      [
        right("2026-12-01T10:00:00Z"),
        right("2026-12-04T10:00:00Z"),
        right("2026-12-09T10:00:00Z"),
      ],
      at("2026-12-10T10:00:00Z"),
    );

    assert.ok(spaced.stability > once.stability * 2);
    assert.ok(spaced.recall > once.recall);
  });

  it("counts same-day answers as reviews", () => {
    const once = cardOf(
      [miss("2026-12-01T10:00:00Z")],
      at("2026-12-01T12:00:00Z"),
    );
    const again = cardOf(
      [miss("2026-12-01T10:00:00Z"), right("2026-12-01T10:05:00Z")],
      at("2026-12-01T12:00:00Z"),
    );

    assert.notEqual(again.stability, once.stability);
    assert.equal(again.lastRight, true);
    assert.deepEqual(again.lastMissedAt, at("2026-12-01T10:00:00Z"));
  });

  it("replays answers oldest first, whatever order they come in", () => {
    const answers = [
      right("2026-12-01T10:00:00Z"),
      miss("2026-12-05T10:00:00Z"),
      right("2026-12-06T10:00:00Z"),
    ];
    const now = at("2026-12-07T10:00:00Z");

    assert.deepEqual(cardOf(answers.toReversed(), now), cardOf(answers, now));
    assert.equal(cardOf(answers.toReversed(), now).lastRight, true);
  });
});

describe("cardTimeline and FSRS", () => {
  it("give the recall chance and stability FSRS gives its own card, at every age and after every kind of answer", () => {
    const scheduler = fsrs({ request_retention: 0.9 });
    const start = at("2026-10-01T10:00:00Z").getTime();
    // Same-day answers, long gaps, misses in a row.
    const answers = [0, 0.01, 1, 1.2, 9, 40, 41, 41.5, 80].map((days, i) => ({
      at: new Date(start + days * 86_400_000),
      right: i % 4 !== 2 && i !== 7,
    }));
    const cardAt = cardTimeline(answers);
    let card = createEmptyCard(answers[0].at);

    for (const [i, answer] of answers.entries()) {
      card = scheduler.next(
        card,
        answer.at,
        answer.right ? Rating.Good : Rating.Again,
      ).card;

      const next = answers.at(i + 1)?.at.getTime() ?? Infinity;

      for (const days of [0, 0.5, 1, 7.9, 30, 400]) {
        const now = new Date(answer.at.getTime() + days * 86_400_000);

        if (now.getTime() < next) {
          const mine = cardAt(now);

          assert.equal(
            mine?.recall,
            scheduler.get_retrievability(card, now, false),
          );
          assert.equal(mine.stability, card.stability);
          assert.deepEqual(mine, cardOf(answers.slice(0, i + 1), now));
        }
      }
    }
  });
});

describe("cardTimeline", () => {
  const answers = [
    right("2026-11-01T10:00:00Z"),
    miss("2026-11-04T10:00:00Z"),
    right("2026-11-10T10:00:00Z"),
  ];

  it("is the card from the answers up to each moment, as cardOf works it out", () => {
    const cardAt = cardTimeline(answers);

    for (const iso of [
      "2026-11-02T00:00:00Z",
      "2026-11-04T10:00:00Z",
      "2026-11-30T00:00:00Z",
    ]) {
      assert.deepEqual(
        cardAt(at(iso)),
        cardOf(
          answers.filter((a) => a.at <= at(iso)),
          at(iso),
        ),
      );
    }
  });

  it("has no card before the first answer", () => {
    assert.equal(cardTimeline(answers)(at("2026-10-31T00:00:00Z")), null);
  });
});

const rated = (iso: string, rating: "again" | "hard" | "good" | "easy") => ({
  at: at(iso),
  right: rating !== "again",
  rating,
});

describe("cardOf with flashcard ratings", () => {
  const first = right("2026-12-01T10:00:00Z");
  const now = at("2026-12-04T10:00:00Z");
  const after = (rating: "again" | "hard" | "good" | "easy") =>
    cardOf([first, rated("2026-12-03T10:00:00Z", rating)], now);

  it("replays GOOD as a right answer, and AGAIN as a miss", () => {
    assert.deepEqual(
      after("good"),
      cardOf([first, right("2026-12-03T10:00:00Z")], now),
    );
    assert.deepEqual(
      after("again"),
      cardOf([first, miss("2026-12-03T10:00:00Z")], now),
    );
  });

  it("lasts longer the easier the rating: AGAIN, then HARD, then GOOD, then EASY", () => {
    const [again, hard, good, easy] = (
      ["again", "hard", "good", "easy"] as const
    ).map((r) => after(r).stability);

    assert.ok(again < hard, `again ${again}, hard ${hard}`);
    assert.ok(hard < good, `hard ${hard}, good ${good}`);
    assert.ok(good < easy, `good ${good}, easy ${easy}`);
  });

  it("leaves game rows as they were: right is Good, a miss is Again", () => {
    const answers = [first, miss("2026-12-02T10:00:00Z")];

    assert.deepEqual(
      cardOf(
        answers.map((a) => ({ ...a, rating: null })),
        now,
      ),
      cardOf(answers, now),
    );
  });
});

describe("comeBackTimes", () => {
  const now = at("2026-12-04T10:00:00Z");

  it("brings a new card back soonest after AGAIN and latest after EASY", () => {
    const times = comeBackTimes([], now);

    assert.ok(times.again < times.hard);
    assert.ok(times.hard <= times.good);
    assert.ok(times.good < times.easy);
    assert.ok(times.again > now);
  });

  it("is when the card comes due after HARD, GOOD and EASY, as the Wordbook shows (#1246)", () => {
    for (const answers of [[], [right("2026-12-01T10:00:00Z")]]) {
      const times = comeBackTimes(answers, now);

      for (const rating of ["hard", "good", "easy"] as const) {
        assert.deepEqual(
          times[rating],
          cardOf([...answers, { at: now, right: true, rating }], now).due,
          rating,
        );
      }
    }
  });

  it("brings the card back after AGAIN within the session, FSRS's own learning step", () => {
    const times = comeBackTimes([], now);

    assert.ok(times.again.getTime() - now.getTime() < 3_600_000);
  });

  it("says days, not minutes, for GOOD on a new card", () => {
    const { good } = comeBackTimes([], now);

    assert.equal((good.getTime() - now.getTime()) / 86_400_000, 3);
  });
});
