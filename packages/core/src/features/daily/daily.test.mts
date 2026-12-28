/**
 * Unit tests for the daily challenge's set, UTC day and streak.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DAILY_ITEMS } from "../../config/game.ts";
import { duelReducer, initialDuel, isDailyDone } from "../../game/duel.ts";
import { progressSquares } from "../../game/progressSquares.ts";
import type { Round } from "../../game/types.ts";
import { seededShuffle } from "../../lib/random.ts";
import type { LanguagePack } from "../../packs/types.ts";
import {
  clockAhead,
  completedDay,
  dailyItemNumber,
  dailyStatusOf,
  dayBefore,
  hubDailyStatus,
  isDailyRun,
  isDailyStatus,
  isLateDailyRun,
  menuDaily,
  msUntilNextDay,
  secondsUntilNextDay,
  shownStreak,
  streakAfter,
  timeLeftInDay,
  utcDay,
  weekStrip,
} from "./daily.ts";
import { dailyItems, dailyRound } from "./dailySet.ts";
import { STREAK_CASES } from "./streakCases.ts";

const words = Array.from({ length: 40 }, (_, i) => ({
  id: `w${i}`,
  kind: "word",
  target: `t${i}`,
  base: [`b${i}`],
  tier: 1 + (i % 3),
}));
const pack = {
  meta: { id: "xx", target: { code: "xx" }, base: { code: "en" } },
  matching: {},
  words,
  gaps: [],
  grammar: [],
  phrases: [],
} as unknown as LanguagePack;

/** Twelve phrases, tiers 1 to 3, one retired; every fourth word is an everyday word. */
const phrases = Array.from({ length: 12 }, (_, i) => ({
  id: `p${i}`,
  kind: "phrase",
  target: `phrase ${i}.`,
  base: [`Meaning ${i}.`],
  tier: 1 + (i % 3),
  ...(i === 11 && { retired: true }),
}));
const withPhrases = {
  ...pack,
  meta: { ...pack.meta, id: "ph" },
  words: words.map((w, i) => (i % 4 === 0 ? { ...w, everyday: true } : w)),
  phrases,
} as unknown as LanguagePack;

describe("utcDay", () => {
  it("changes at 00:00 UTC, whatever the local zone", () => {
    assert.equal(utcDay(new Date("2026-12-01T23:59:59.999Z")), "2026-12-01");
    assert.equal(utcDay(new Date("2026-12-02T00:00:00.000Z")), "2026-12-02");
    assert.equal(dayBefore("2026-03-01"), "2026-02-28");
  });
  it("counts down to the next midnight", () => {
    assert.equal(
      msUntilNextDay(new Date("2026-12-01T18:48:00Z")),
      (5 * 60 + 12) * 60_000,
    );
    assert.equal(
      msUntilNextDay(new Date("2026-12-01T00:00:00Z")),
      24 * 60 * 60_000,
    );
  });
});

describe("dailyItems", () => {
  it("is the same for everyone on a day, in the same order", () => {
    const a = dailyItems(withPhrases, "2026-12-01").map((w) => w.id);

    assert.deepEqual(
      a,
      dailyItems(withPhrases, "2026-12-01").map((w) => w.id),
    );
    assert.equal(a.length, DAILY_ITEMS);
    assert.equal(new Set(a).size, DAILY_ITEMS);
  });
  it("is 3 phrases, then 2 everyday words, all of Normal tiers and still asked", () => {
    const day = dailyItems(withPhrases, "2026-12-01");

    assert.deepEqual(
      day.map((i) => i.kind),
      ["phrase", "phrase", "phrase", "word", "word"],
    );
    assert.ok(day.every((i) => i.tier <= 2 && !i.retired));
    assert.ok(day.slice(3).every((w) => w.kind === "word" && w.everyday));
  });
  it("differs by day and by pack", () => {
    const day = dailyItems(withPhrases, "2026-12-01");

    assert.notDeepEqual(day, dailyItems(withPhrases, "2026-12-02"));
    const other: LanguagePack = {
      ...withPhrases,
      meta: { ...withPhrases.meta, id: "yy" },
    };

    assert.notDeepEqual(day, dailyItems(other, "2026-12-01"));
  });
  it("fills up with Normal-tier words in a pack with no phrases or everyday words", () => {
    const day = dailyItems(pack, "2026-12-01");

    assert.equal(day.length, DAILY_ITEMS);
    assert.equal(new Set(day.map((w) => w.id)).size, DAILY_ITEMS);
    assert.ok(day.every((w) => w.kind === "word" && w.tier <= 2));
  });
  it("fills only the gap in a pack short of phrases and everyday words", () => {
    const short = {
      ...withPhrases,
      words: words.map((w, i) => (i === 0 ? { ...w, everyday: true } : w)),
      phrases: phrases.slice(0, 1),
    } as unknown as LanguagePack;
    const day = dailyItems(short, "2026-12-01");

    assert.deepEqual(
      day.slice(0, 2).map((i) => i.id),
      ["p0", "w0"],
    );
    assert.equal(new Set(day.map((i) => i.id)).size, DAILY_ITEMS);
    assert.ok(day.slice(2).every((w) => w.kind === "word" && w.tier <= 2));
  });
  it("seeded shuffle keeps every item", () => {
    assert.deepEqual(
      [...seededShuffle([1, 2, 3, 4, 5], "s")].sort(),
      [1, 2, 3, 4, 5],
    );
  });
});

describe("dailyRound", () => {
  const [phrase, , , word] = dailyItems(withPhrases, "2026-12-01");

  it("asks a phrase to-base, its meaning picked from four phrases' meanings", () => {
    const round = dailyRound(withPhrases, phrase, Math.random);
    const options = round.options ?? [];
    const meanings = phrases.filter((p) => !p.retired).map((p) => p.base[0]);

    assert.equal(round.itemId, phrase.id);
    assert.equal(round.promptKind, "toBase");
    assert.equal(round.prompt.text, phrase.target);
    assert.equal(round.reveal.text, phrase.base[0]);
    assert.equal(options.length, 4);
    assert.equal(new Set(options).size, 4);
    assert.ok(options.includes(phrase.base[0]));
    assert.ok(options.every((o) => meanings.includes(o)));
  });
  it("asks a word to-base, its wrong options other words' meanings", () => {
    const round = dailyRound(withPhrases, word, Math.random);
    const options = round.options ?? [];

    assert.equal(round.promptKind, "toBase");
    assert.equal(options.length, 4);
    assert.equal(new Set(options).size, 4);
    assert.ok(options.every((o) => words.some((w) => w.base[0] === o)));
  });
  it("takes a phrase's wrong options from the nearest tier first, never a meaning that is the answer", () => {
    // A tier-1 phrase with the asked one's meaning: never a wrong option.
    const same = {
      ...withPhrases,
      phrases: [...phrases, { ...phrases[0], id: "twin", target: "twin." }],
    } as unknown as LanguagePack;
    const asked = same.phrases[0];
    const round = dailyRound(same, asked, null);
    const wrong = (round.options ?? []).filter((o) => o !== asked.base[0]);

    assert.equal(wrong.length, 3);
    assert.ok(
      wrong.every((o) => phrases.find((p) => p.base[0] === o)?.tier === 1),
    );
  });
  it("takes the phrases that look most like the asked one before nearer tiers", () => {
    const targets = [
      "abcd.",
      "abce.",
      "abcf.",
      "abdd.",
      "zzzz.",
      "yyyy.",
      "xxxx.",
    ];
    const lookAlike = {
      ...withPhrases,
      phrases: targets.map((target, i) => ({
        id: `l${i}`,
        kind: "phrase",
        target,
        base: [`Look ${i}.`],
        // The look-alikes are the farthest tier from the asked one.
        tier: i === 0 || i > 3 ? 1 : 3,
      })),
    } as unknown as LanguagePack;
    const asked = lookAlike.phrases[0];
    const round = dailyRound(lookAlike, asked, Math.random);

    assert.deepEqual((round.options ?? []).sort(), [
      "Look 0.",
      "Look 1.",
      "Look 2.",
      "Look 3.",
    ]);
  });
});

describe("daily run checks", () => {
  const day = "2026-12-01";
  const ids = dailyItems(withPhrases, day).map((w) => w.id);
  const run = {
    minigameId: "multiple-choice",
    promptKinds: ids.map(() => "toBase"),
    itemIds: ids,
  };

  it("accepts the set in order, whole or as far as it got", () => {
    assert.ok(isDailyRun(run, withPhrases, day));
    assert.ok(
      isDailyRun(
        {
          ...run,
          itemIds: ids.slice(0, 4),
          promptKinds: run.promptKinds.slice(0, 4),
        },
        withPhrases,
        day,
      ),
    );
  });
  it("rejects another order, too many rounds, another minigame or a round asked the other way", () => {
    assert.ok(
      !isDailyRun(
        { ...run, itemIds: [ids[1], ids[0], ...ids.slice(2)] },
        withPhrases,
        day,
      ),
    );
    assert.ok(
      !isDailyRun({ ...run, itemIds: [...ids, ids[0]] }, withPhrases, day),
    );
    assert.ok(
      !isDailyRun({ ...run, minigameId: "word-strike" }, withPhrases, day),
    );
    assert.ok(
      !isDailyRun(
        { ...run, promptKinds: ["toTarget", ...run.promptKinds.slice(1)] },
        withPhrases,
        day,
      ),
    );
  });
  it("takes a late run of items today's pack wouldn't deal, whole or as far as it got", () => {
    // The set before the pack gained words: none of it is the day's now.
    const itemIds = ["w1", "w2", "w3", "w5", "w6"];
    const late = { ...run, itemIds };

    assert.ok(!isDailyRun(late, withPhrases, day));
    assert.ok(isLateDailyRun(late));
    assert.ok(
      isLateDailyRun({
        ...late,
        itemIds: itemIds.slice(0, 4),
        promptKinds: run.promptKinds.slice(0, 4),
      }),
    );
    assert.equal(completedDay({ ...late, day }, withPhrases, day), day);
  });
  it("rejects a late run with an item twice, a sixth round, another minigame or a round asked the other way", () => {
    assert.ok(
      !isLateDailyRun({ ...run, itemIds: [...ids.slice(0, 4), ids[0]] }),
    );
    assert.ok(
      !isLateDailyRun({
        ...run,
        itemIds: [...ids, "w1"],
        promptKinds: [...run.promptKinds, "toBase"],
      }),
    );
    assert.ok(!isLateDailyRun({ ...run, minigameId: "word-strike" }));
    assert.ok(
      !isLateDailyRun({
        ...run,
        promptKinds: ["toTarget", ...run.promptKinds.slice(1)],
      }),
    );
  });
  it("counts only a full run dealt today", () => {
    assert.equal(completedDay({ ...run, day }, withPhrases, day), day);
    assert.equal(
      completedDay({ ...run, day, itemIds: ids.slice(0, 4) }, withPhrases, day),
      null,
    );
    assert.equal(
      completedDay({ ...run, day }, withPhrases, "2026-12-02"),
      null,
    );
  });
});

describe("streak", () => {
  for (const { name, kept, day, after } of STREAK_CASES) {
    // Around a month's end, so a day's number alone can't answer.
    const on = (n: number) => utcDay(new Date(Date.UTC(2026, 2, 2 + n)));

    it(name, () => {
      assert.deepEqual(
        streakAfter(kept && { ...kept, lastDay: on(kept.lastDay) }, on(day)),
        { ...after, lastDay: on(after.lastDay) },
      );
    });
  }

  it("shows a streak that is still alive, and 0 once a day was missed", () => {
    assert.equal(shownStreak(null, "2026-12-01"), 0);
    assert.equal(
      shownStreak({ lastDay: "2026-11-30", current: 4 }, "2026-12-01"),
      4,
    );
    assert.equal(
      shownStreak({ lastDay: "2026-11-29", current: 4 }, "2026-12-01"),
      0,
    );
  });
  it("the day changing at UTC midnight continues the run", () => {
    const row = {
      lastDay: utcDay(new Date("2026-12-01T23:59:59Z")),
      current: 2,
    };

    assert.deepEqual(
      streakAfter(row, utcDay(new Date("2026-12-02T00:00:00Z"))),
      { lastDay: "2026-12-02", current: 3 },
    );
  });
});

describe("a daily duel", () => {
  const round: Round = {
    itemId: "w0",
    promptId: "w0",
    tier: 1,
    promptKind: "toBase",
    prompt: { text: "t", lang: "xx", dir: "ltr" },
    accepted: ["b"],
    reveal: { text: "b", lang: "en", dir: "ltr" },
    answerLang: { code: "en", dir: "ltr", name: "Test", script: "latin" },
  };
  const play = (answers: ("rival" | "you")[], dailyTotal = 3) => {
    let s = duelReducer(
      initialDuel(round, { dailyTotal, minigame: "word-strike" }),
      {
        type: "countdown",
      },
    );

    s = duelReducer(s, { type: "start", round, at: 0 });

    return answers.reduce((st, loser, i) => {
      const next = duelReducer(st, {
        type: "resolve",
        loser,
        reason: loser === "rival" ? "correct" : "wrong",
        at: i,
      });

      return next.outcome?.gameOver
        ? duelReducer(next, { type: "gameOver" })
        : duelReducer(next, { type: "next", round, at: i });
    }, s);
  };

  it("ends after the last item and is done, win or lose", () => {
    const won = play(["rival", "rival", "rival"]);

    assert.equal(won.phase, "gameOver");
    assert.ok(isDailyDone(won));
    const lostLast = play(["rival", "rival", "you"]);

    assert.ok(isDailyDone(lostLast));
  });
  it("keeps going through any number of misses, and is done at the last item", () => {
    const misses = Array.from({ length: 9 }, () => "you" as const);

    assert.equal(play(misses, 10).phase, "playing");
    const allMissed = play([...misses, "you"], 10);

    assert.equal(allMissed.phase, "gameOver");
    assert.ok(isDailyDone(allMissed));
  });
  it("marks one square per item: right, missed, the one asked, then those to come", () => {
    assert.deepEqual(progressSquares(play(["rival", "you"], 4)), [
      "right",
      "missed",
      "now",
      "toCome",
    ]);
  });
  it("marks no square as asked while a round's band shows, or at the end", () => {
    const shown = duelReducer(play(["rival"], 3), {
      type: "resolve",
      loser: "you",
      reason: "timeout",
      at: 9,
    });

    assert.deepEqual(progressSquares(shown), ["right", "missed", "toCome"]);
    assert.deepEqual(
      progressSquares({ ...shown, dailyTotal: null, storyLines: 4 }),
      ["right", "missed", "toCome", "toCome"],
      "a story game has one square per YOU line",
    );
    assert.deepEqual(progressSquares(play(["rival", "you", "rival"])), [
      "right",
      "missed",
      "right",
    ]);
  });
  it("numbers the item being asked, or the one just answered while its band shows", () => {
    assert.equal(dailyItemNumber(play(["rival", "you"], 4)), 3);
    assert.equal(
      dailyItemNumber(
        duelReducer(play(["rival"], 3), {
          type: "resolve",
          loser: "you",
          reason: "timeout",
          at: 9,
        }),
      ),
      2,
    );
    assert.equal(dailyItemNumber(play(["rival", "you", "rival"])), 3);
  });
  it("is still being played before the last item, and never sets a best", () => {
    const mid = play(["rival", "you"], 10);

    assert.equal(mid.phase, "playing");
    assert.equal(play(["rival", "rival", "rival"]).newBest, false);
  });
});

describe("secondsUntilNextDay", () => {
  it("counts whole seconds to the next UTC midnight", () => {
    assert.equal(
      secondsUntilNextDay(new Date("2026-12-03T23:00:00Z")),
      60 * 60,
    );
  });

  it("rounds a part second up, so the cache never ends before midnight", () => {
    assert.equal(secondsUntilNextDay(new Date("2026-12-03T23:59:59.200Z")), 1);
  });
});

describe("dailyStatusOf", () => {
  const now = new Date("2026-12-03T10:00:00Z");

  it("is not done with no streak when the account never completed one", () => {
    assert.deepEqual(dailyStatusOf(null, now), {
      day: "2026-12-03",
      streak: 0,
      doneToday: false,
    });
  });

  it("keeps yesterday's run alive, not done today", () => {
    assert.deepEqual(
      dailyStatusOf({ lastDay: "2026-12-02", current: 4 }, now),
      { day: "2026-12-03", streak: 4, doneToday: false },
    );
  });

  it("is done once today's challenge is completed", () => {
    assert.deepEqual(
      dailyStatusOf({ lastDay: "2026-12-03", current: 5 }, now),
      { day: "2026-12-03", streak: 5, doneToday: true },
    );
  });
});

describe("hubDailyStatus", () => {
  const status = { day: "2026-12-04", streak: 6, doneToday: true };

  it("keeps the account's status when the pack has a daily today", () => {
    assert.deepEqual(hubDailyStatus(status, true), status);
  });

  it("shows a streak of 0, not done, when the pack has no daily today", () => {
    assert.deepEqual(hubDailyStatus(status, false), {
      day: "2026-12-04",
      streak: 0,
      doneToday: false,
    });
  });

  it("keeps a guest's null either way", () => {
    assert.equal(hubDailyStatus(null, true), null);
    assert.equal(hubDailyStatus(null, false), null);
  });
});

describe("menuDaily", () => {
  it("disables the account menu's DAILY row with DONE once today's daily is done", () => {
    assert.deepEqual(
      menuDaily({ day: "2026-12-03", streak: 3, doneToday: true }),
      { done: true },
    );
  });

  it("shows the streak's day while today's daily is still to play", () => {
    assert.deepEqual(
      menuDaily({ day: "2026-12-03", streak: 3, doneToday: false }),
      { done: false, streak: 3 },
    );
  });

  it("shows no day without a streak", () => {
    assert.deepEqual(
      menuDaily({ day: "2026-12-03", streak: 0, doneToday: false }),
      { done: false, streak: null },
    );
  });
});

describe("isDailyStatus", () => {
  it("takes a daily status as the route sends it", () => {
    assert.equal(
      isDailyStatus({ day: "2026-12-07", streak: 3, doneToday: true }),
      true,
    );
  });
  it("refuses anything else", () => {
    assert.equal(isDailyStatus(null), false);
    assert.equal(isDailyStatus("2026-12-07"), false);
    assert.equal(isDailyStatus({ day: "2026-12-07", streak: 3 }), false);
    assert.equal(
      isDailyStatus({ day: 20261207, streak: 3, doneToday: true }),
      false,
    );
    assert.equal(
      isDailyStatus({ day: "2026-12-07", streak: "3", doneToday: true }),
      false,
    );
    assert.equal(
      isDailyStatus({ day: "2026-12-07", streak: 3, doneToday: "yes" }),
      false,
    );
  });
});

describe("clockAhead", () => {
  const device = Date.parse("2026-12-07T23:59:58Z");

  it("is how far the server's clock is ahead of the device's, from the response's Date header", () => {
    assert.equal(clockAhead("Tue, 08 Dec 2026 00:00:03 GMT", device), 5000);
    assert.equal(clockAhead("Mon, 07 Dec 2026 23:59:48 GMT", device), -10_000);
  });
  it("is 0 without a date it can read: the device's clock stands", () => {
    assert.equal(clockAhead(null, device), 0);
    assert.equal(clockAhead("soon", device), 0);
  });
});

describe("weekStrip", () => {
  it("lights the streak's days this week up to today, Monday first", () => {
    // 2026-12-17 is a Thursday.
    assert.deepEqual(weekStrip("2026-12-17", 4), [
      "lit",
      "lit",
      "lit",
      "now",
      "later",
      "later",
      "later",
    ]);
  });

  it("leaves the days before a short streak unlit, with Sunday last", () => {
    // 2026-12-20 is a Sunday.
    assert.deepEqual(weekStrip("2026-12-20", 2), [
      "off",
      "off",
      "off",
      "off",
      "off",
      "lit",
      "now",
    ]);
  });
});

describe("timeLeftInDay", () => {
  it("counts down to the end of the given UTC day, rounded up", () => {
    assert.deepEqual(
      timeLeftInDay("2026-12-17", new Date("2026-12-17T17:17:30Z")),
      { hours: 6, minutes: 43 },
    );
  });

  it("is null once the day is over", () => {
    assert.equal(
      timeLeftInDay("2026-12-17", new Date("2026-12-18T00:00:00Z")),
      null,
    );
  });
});
