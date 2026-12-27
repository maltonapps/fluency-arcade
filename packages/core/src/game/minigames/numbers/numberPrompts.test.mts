/**
 * Unit tests for Numbers' number prompts: how they are drawn, dealt and
 * checked. The saying is the app's (`Intl`), so a stand-in says them here.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fuseForStage, RULES } from "../../../config/game.ts";
import { seededRandom } from "../../../lib/random.ts";
import { loadPack } from "../../../packs/index.ts";
import { isRightAnswer } from "../../answer.ts";
import type { Difficulty } from "../../types.ts";
import { numberAnswer } from "./numberAnswer.ts";
import {
  drawNumberPrompt,
  isOpenBox,
  numberKindOf,
  type NumberPrompt,
  PRICE_AMOUNTS,
  type SaidPrompt,
  sampleNumberRound,
  shownAnswer,
  shownGiven,
  startNumberDraw,
} from "./numberPrompts.ts";

const korean = await loadPack("ko-en");
// Chinese has sums, prices, counts and number spelling (#991).
const chinese = await loadPack("zh-en");
// Chinese with no words for sums, no currency and no counters: times and dates only.
const { id, target, base, flag } = chinese.meta;
const pack = { ...chinese, meta: { id, target, base, flag } };

/** A written prompt as read, without the word joiners holding its units together. */
const read = (text: string) => text.replaceAll("\u2060", "");

/** Says a prompt the way a 12-hour clock would, and a price with a made-up sign, for the tests. */
const say = (prompt: SaidPrompt) => ({
  text:
    prompt.kind === "time"
      ? `${prompt.hour}h${prompt.minute}`
      : prompt.kind === "date"
        ? `${prompt.day}.${prompt.month}`
        : `$${prompt.amount} ${prompt.currency}`,
  twelveHour: true,
});

const many = (
  stage: number,
  year = 2027,
  meta: Parameters<typeof drawNumberPrompt>[0]["meta"] = {},
  difficulty: Difficulty = "normal",
) => {
  const random = seededRandom(`stage ${stage}`);

  return Array.from({ length: 400 }, () =>
    drawNumberPrompt({ stage, year, meta, random, difficulty }),
  );
};

const sums = (stage: number, difficulty: Difficulty = "normal") =>
  many(stage, 2027, korean.meta, difficulty).flatMap((p) =>
    p.kind === "sum" ? [p] : [],
  );

const sumOf = (p: Extract<NumberPrompt, { kind: "sum" }>) =>
  p.op === "plus" ? p.a + p.b : p.a - p.b;

describe("drawNumberPrompt", () => {
  it("mixes times and dates", () => {
    const kinds = new Set(many(1).map((p) => p.kind));

    assert.deepEqual([...kinds].sort(), ["date", "time"]);
  });

  it("mixes in sums, prices and counts for a pack with the words, a currency and counters", () => {
    const kinds = new Set(many(1, 2027, korean.meta).map((p) => p.kind));

    assert.deepEqual([...kinds].sort(), [
      "count",
      "date",
      "price",
      "sum",
      "time",
    ]);
  });

  it("deals no counts without counters", () => {
    const meta = {
      numbers: korean.meta.numbers,
      currency: korean.meta.currency,
    };

    assert.ok(!many(1, 2027, meta).some((p) => p.kind === "count"));
  });

  it("counts to 10 before stage 3, and up to 30 from it", () => {
    const counts = (stage: number) =>
      many(stage, 2027, korean.meta).flatMap((p) =>
        p.kind === "count" ? [p.count] : [],
      );

    assert.ok(counts(2).every((n) => n >= 1 && n <= 10));
    assert.ok(counts(3).some((n) => n > 10));
    assert.ok(counts(3).every((n) => n >= 1 && n <= 30));
  });

  it("deals no sums without the words, and no prices without a currency", () => {
    const kinds = (meta: Parameters<typeof many>[2]) =>
      new Set(many(1, 2027, meta).map((p) => p.kind));

    assert.ok(!kinds({ currency: "KRW" }).has("sum"));
    assert.ok(kinds({ currency: "KRW" }).has("price"));
    assert.ok(!kinds({ numbers: { plus: "+", minus: "-" } }).has("price"));
    assert.ok(kinds({ numbers: { plus: "+", minus: "-" } }).has("sum"));
  });

  it("keeps sums up to 20 before stage 3, and up to 100 from it", () => {
    for (const stage of [1, 2]) {
      assert.ok(sums(stage).every((p) => sumOf(p) <= 20));
    }

    assert.ok(sums(3).some((p) => sumOf(p) > 20));
    assert.ok(sums(3).every((p) => sumOf(p) <= 100));
  });

  it("adds and takes away whole numbers, never below 0", () => {
    const all = [...sums(1), ...sums(3)];

    assert.deepEqual([...new Set(all.map((p) => p.op))].sort(), [
      "minus",
      "plus",
    ]);

    for (const p of all) {
      assert.ok(Number.isInteger(p.a) && Number.isInteger(p.b));
      assert.ok(p.a >= 1 && p.b >= 1, `${p.a} ${p.op} ${p.b}`);
      assert.ok(sumOf(p) >= 0, `${p.a} ${p.op} ${p.b}`);
    }
  });

  it("sizes prices to the currency, whole amounts in its steps", () => {
    for (const currency of ["KRW", "JPY", "CNY", "EUR", "PLN"] as const) {
      const { min, max, step } = PRICE_AMOUNTS[currency];
      const prices = many(1, 2027, { currency }).flatMap((p) =>
        p.kind === "price" ? [p] : [],
      );

      assert.ok(prices.length > 0);

      for (const p of prices) {
        assert.equal(p.currency, currency);
        assert.ok(p.amount >= min && p.amount <= max, `${p.amount}`);
        assert.equal(p.amount % step, 0, `${p.amount}`);
      }
    }
  });

  it("asks won in hundreds from 1,000 to 50,000, and euros from 1 to 100", () => {
    assert.deepEqual(PRICE_AMOUNTS.KRW, { min: 1000, max: 50_000, step: 100 });
    assert.deepEqual(PRICE_AMOUNTS.EUR, { min: 1, max: 100, step: 1 });
  });

  it("asks whole, half and quarter hours before stage 3", () => {
    for (const stage of [1, 2]) {
      for (const p of many(stage)) {
        if (p.kind === "time") {
          assert.ok([0, 15, 30, 45].includes(p.minute), `${p.minute}`);
        }
      }
    }
  });

  it("asks any minute from stage 3", () => {
    const minutes = many(3).flatMap((p) =>
      p.kind === "time" ? [p.minute] : [],
    );

    assert.ok(minutes.some((m) => m % 15 !== 0));
    assert.ok(minutes.every((m) => m >= 0 && m <= 59));
  });

  it("asks hours of the whole day", () => {
    const hours = many(1).flatMap((p) => (p.kind === "time" ? [p.hour] : []));

    assert.ok(hours.some((h) => h >= 12));
    assert.ok(hours.some((h) => h < 12));
    assert.ok(hours.every((h) => h >= 0 && h <= 23));
  });

  it("asks only real days of the year", () => {
    for (const year of [2027, 2028]) {
      for (const p of many(1, year)) {
        if (p.kind === "date") {
          const real = new Date(Date.UTC(year, p.month - 1, p.day));

          assert.equal(real.getUTCMonth(), p.month - 1, `${p.day}/${p.month}`);
          assert.ok(p.day >= 1);
        }
      }
    }
  });
});

describe("drawNumberPrompt by difficulty", () => {
  const minutes = (stage: number, difficulty: Difficulty) =>
    many(stage, 2027, korean.meta, difficulty).flatMap((p) =>
      p.kind === "time" ? [p.minute] : [],
    );
  const counts = (stage: number, difficulty: Difficulty) =>
    many(stage, 2027, korean.meta, difficulty).flatMap((p) =>
      p.kind === "count" ? [p.count] : [],
    );

  it("keeps EASY on the easy rules all run: quarter hours, sums to 20, counts to 10", () => {
    for (const stage of [1, 3, 9]) {
      assert.ok(minutes(stage, "easy").every((m) => m % 15 === 0));
      assert.ok(sums(stage, "easy").every((p) => sumOf(p) <= 20));
      assert.ok(counts(stage, "easy").every((n) => n <= 10));
    }
  });

  it("gives HARD the harder rules from stage 1: any minute, sums to 100, counts to 30", () => {
    assert.ok(minutes(1, "hard").some((m) => m % 15 !== 0));
    assert.ok(sums(1, "hard").some((p) => sumOf(p) > 20));
    assert.ok(sums(1, "hard").every((p) => sumOf(p) <= 100));
    assert.ok(counts(1, "hard").some((n) => n > 10));
  });

  it("keeps NORMAL as before: the harder rules from stage 3", () => {
    assert.ok(minutes(2, "normal").every((m) => m % 15 === 0));
    assert.ok(minutes(3, "normal").some((m) => m % 15 !== 0));
  });

  it("asks the same prices and dates whatever the difficulty", () => {
    const others = (difficulty: Difficulty) =>
      many(1, 2027, korean.meta, difficulty).filter(
        (p) => p.kind === "price" || p.kind === "date",
      );

    assert.deepEqual(others("easy"), others("normal"));
    assert.deepEqual(others("hard"), others("normal"));
  });
});

describe("numberAnswer", () => {
  it("shows a pm hour on the 24-hour clock and accepts its 12-hour twin", () => {
    const time = { kind: "time", hour: 15, minute: 45 } as const;

    assert.deepEqual(numberAnswer(time, true), {
      digits: "1545",
      accepted: ["1545", "0345"],
    });
    assert.deepEqual(numberAnswer(time, false), {
      digits: "1545",
      accepted: ["1545", "0345"],
    });
  });

  it("shows an am hour as said on the 12-hour clock", () => {
    assert.deepEqual(numberAnswer({ kind: "time", hour: 0, minute: 5 }, true), {
      digits: "1205",
      accepted: ["1205", "0005"],
    });
  });

  it("takes midnight as 12 or 00, and noon as 12 only", () => {
    assert.deepEqual(
      numberAnswer({ kind: "time", hour: 0, minute: 5 }, true).accepted,
      ["1205", "0005"],
    );
    assert.deepEqual(
      numberAnswer({ kind: "time", hour: 12, minute: 30 }, true),
      { digits: "1230", accepted: ["1230"] },
    );
  });

  it("has one answer for a morning hour, the same on either clock", () => {
    assert.deepEqual(numberAnswer({ kind: "time", hour: 9, minute: 0 }, true), {
      digits: "0900",
      accepted: ["0900"],
    });
  });

  it("shows a date day then month and accepts it month then day too", () => {
    assert.deepEqual(numberAnswer({ kind: "date", month: 12, day: 4 }, false), {
      digits: "0412",
      accepted: ["0412", "1204"],
    });
  });

  it("has one answer for a date that reads the same in either order", () => {
    assert.deepEqual(numberAnswer({ kind: "date", month: 5, day: 5 }, false), {
      digits: "0505",
      accepted: ["0505"],
    });
  });
});

describe("numberAnswer for sums and prices", () => {
  it("is the sum's result, with no leading zeros", () => {
    assert.deepEqual(
      numberAnswer({ kind: "sum", a: 7, op: "plus", b: 5 }, false),
      { digits: "12", accepted: ["12"] },
    );
    assert.deepEqual(
      numberAnswer({ kind: "sum", a: 7, op: "minus", b: 7 }, false),
      { digits: "0", accepted: ["0"] },
    );
  });

  it("is the price's amount in digits", () => {
    assert.deepEqual(
      numberAnswer({ kind: "price", amount: 3000, currency: "KRW" }, false),
      { digits: "3000", accepted: ["3000"] },
    );
  });
});

describe("shownAnswer", () => {
  it("draws the colon or slash between the digits", () => {
    assert.equal(shownAnswer("time", "0345"), "03:45");
    assert.equal(shownAnswer("date", "1412"), "14/12");
  });

  it("shows a sum or a price as its bare digits", () => {
    assert.equal(shownAnswer("sum", "12"), "12");
    assert.equal(shownAnswer("price", "3000"), "3000");
  });
});

describe("shownGiven", () => {
  const round = (number: "time" | "price", options?: string[]) => ({
    promptId: "n1",
    number,
    options,
  });

  it("draws a typed answer as the ticket shows it", () => {
    assert.equal(shownGiven({ round: round("time"), given: "0345" }), "03:45");
    assert.equal(shownGiven({ round: round("price"), given: "3000" }), "3000");
  });

  it("keeps a picked answer as it was shown", () => {
    const picks = ["03:45", "04:45", "03:15", "05:45"];

    assert.equal(
      shownGiven({ round: round("time", picks), given: "04:45" }),
      "04:45",
    );
  });

  it("has nothing for a round that timed out", () => {
    assert.equal(shownGiven({ round: round("time") }), undefined);
  });
});

describe("isOpenBox", () => {
  it("opens one box for a sum or a price, and boxes the digits of a time or a date", () => {
    assert.ok(isOpenBox("sum") && isOpenBox("price") && isOpenBox("count"));
    assert.ok(!isOpenBox("time") && !isOpenBox("date"));
  });
});

describe("startNumberDraw", () => {
  it("deals spoken rounds in the pack's language, right only for the digits", () => {
    const draw = startNumberDraw(pack, say, { year: 2027 });
    const round = draw.next();

    assert.equal(round.spoken, true);
    assert.equal(round.prompt.lang, pack.meta.target.code);
    assert.ok(round.number);
    assert.match(round.reveal.text, /^\d\d[:/]\d\d$/);
    assert.ok(isRightAnswer(pack, round, round.reveal.text.replace(/\D/g, "")));
    assert.ok(!isRightAnswer(pack, round, "9999"));
  });

  it("moves to any minute once two stages are cleared", () => {
    const random = seededRandom("stages");
    const minutes = (n: number, draw: ReturnType<typeof startNumberDraw>) =>
      Array.from({ length: n }, () => draw.next()).flatMap((r) =>
        r.number === "time" ? [Number(r.reveal.text.slice(3))] : [],
      );
    const draw = startNumberDraw(pack, say, { year: 2027, random });

    assert.ok(minutes(100, draw).every((m) => m % 15 === 0));

    const round = draw.next();

    for (let i = 0; i < 2 * RULES.startHearts; i++) {
      draw.settle?.(round, i % 2 ? "correct" : "wrong");
      draw.settle?.(round, "correct");
    }

    assert.ok(minutes(100, draw).some((m) => m % 15 !== 0));
  });

  it("writes a sum with + or − and says it with the pack's own words, and writes a price in 元", () => {
    const random = seededRandom("chinese");
    const draw = startNumberDraw(chinese, say, { year: 2027, random });
    const rounds = Array.from({ length: 60 }, () => draw.next());
    const sum = rounds.find((r) => r.number === "sum");
    const price = rounds.find((r) => r.number === "price");

    assert.ok(sum && price);
    assert.match(read(sum.prompt.text), /^\D+ [+−] \D+$/);
    assert.equal(sum.prompt.lang, "zh-CN");
    assert.ok(sum.said);
    assert.match(
      read(sum.said.text),
      new RegExp(
        `^\\D+ (${Object.values(chinese.meta.numbers ?? {}).join("|")}) \\D+$`,
      ),
    );
    assert.equal(sum.said.lang, "zh-CN");
    assert.equal(price.said, undefined);
    assert.match(read(price.prompt.text), /^\D+元$/);

    for (const round of [sum, price]) {
      assert.match(round.reveal.text, /^\d+$/);
      assert.match(round.promptId, /^numbers:(sum|price):\d+$/);
      assert.ok(isRightAnswer(chinese, round, round.reveal.text));
      assert.ok(!isRightAnswer(chinese, round, `${round.reveal.text}1`));
    }
  });

  it("gives each prompt its own id", () => {
    const draw = startNumberDraw(pack, say, { year: 2027 });
    const a = draw.next();

    assert.match(a.promptId, /^numbers:(time|date):\d{4}$/);
    assert.equal(a.itemId, a.promptId);
  });
});

describe("startNumberDraw for counts", () => {
  it("says a pack word with its number and counter, right only for how many", () => {
    const random = seededRandom("counts");
    const draw = startNumberDraw(chinese, say, { year: 2027, random });
    const count = Array.from({ length: 60 }, () => draw.next()).find(
      (r) => r.number === "count",
    );

    assert.ok(count);
    assert.equal(count.written, true);
    assert.doesNotMatch(count.prompt.text, /\d/);
    assert.equal(count.prompt.lang, "zh-CN");
    assert.match(count.reveal.text, /^\d+$/);
    assert.match(count.promptId, /^numbers:count:\d+$/);
    assert.ok(isRightAnswer(chinese, count, count.reveal.text));
    assert.ok(!isRightAnswer(chinese, count, `${count.reveal.text}0`));
  });
});

describe("startNumberDraw for a pack with number spelling (#878)", () => {
  it("writes every kind of prompt out in the pack's words, shown and said, answered in digits", () => {
    const random = seededRandom("spelled");
    const draw = startNumberDraw(korean, say, {
      year: 2027,
      random,
      difficulty: "normal",
    });
    const rounds = Array.from({ length: 100 }, () => draw.next());

    assert.deepEqual([...new Set(rounds.map((r) => r.number))].sort(), [
      "count",
      "date",
      "price",
      "sum",
      "time",
    ]);

    for (const round of rounds) {
      assert.equal(round.written, true);
      assert.equal(round.prompt.lang, "ko");
      assert.doesNotMatch(round.prompt.text, /\d/);
      assert.ok(
        isRightAnswer(korean, round, round.reveal.text.replace(/\D/g, "")),
      );
    }
  });

  it("writes nothing out at HARD, where the prompt is only heard (#1248)", () => {
    const draw = startNumberDraw(korean, say, {
      year: 2027,
      random: seededRandom("by ear"),
      difficulty: "hard",
    });

    for (let i = 0; i < 50; i++) {
      const round = draw.next();

      assert.equal(round.written, undefined, round.promptId);
      assert.equal(round.spoken, true);
      assert.doesNotMatch(round.prompt.text, /\d/);
    }

    assert.equal(sampleNumberRound(korean, say, "hard").written, undefined);
  });

  it("shows a sum's operator as a symbol and says it in the pack's words (#964)", () => {
    const random = seededRandom("spelled sums");
    const draw = startNumberDraw(korean, say, { year: 2027, random });
    const sums = Array.from({ length: 80 }, () => draw.next()).filter(
      (r) => r.number === "sum",
    );
    const { plus, minus } = korean.meta.numbers ?? {};

    assert.ok(sums.length > 0);

    for (const round of sums) {
      const [a, op, b] = round.prompt.text.split(" ");

      assert.ok(op === "+" || op === "−", round.prompt.text);
      assert.ok(round.said);
      assert.equal(round.said.text, `${a} ${op === "+" ? plus : minus} ${b}`);
      assert.equal(round.said.lang, "ko");
    }
  });

  it("counts the pack's own word, looked up from the count", () => {
    const random = seededRandom("spelled counts");
    const draw = startNumberDraw(korean, say, { year: 2027, random });
    const count = Array.from({ length: 60 }, () => draw.next()).find(
      (r) => r.number === "count",
    );
    const words = new Set(
      korean.meta.counters?.items.map((i) => i.itemId.split(".")[0]),
    );

    assert.ok(count);
    assert.ok(words.has(count.prompt.text.split(" ")[0]));
  });

  it("writes the ready screen's round out too, on the 12-hour clock", () => {
    const round = sampleNumberRound(korean, say);

    assert.equal(round.prompt.text, "오후 세 시 사십오 분");
    assert.equal(round.written, true);
    assert.equal(round.reveal.text, "15:45");
    assert.deepEqual(round.accepted, ["1545", "0345"]);
  });

  it("writes Chinese's ready screen round out, its boxes on the 24-hour clock (#991)", () => {
    const round = sampleNumberRound(chinese, say);

    assert.equal(read(round.prompt.text), "下午三点四十五分");
    assert.equal(round.written, true);
    assert.equal(round.reveal.text, "15:45");
    assert.deepEqual(round.accepted, ["1545", "0345"]);
  });
});

describe("Numbers rounds' fuse", () => {
  /** The first round's fuse at a difficulty. */
  const fuseAt = (difficulty: "easy" | "normal" | "hard") =>
    startNumberDraw(pack, say, { year: 2027, difficulty }).next().fuse;

  it("picks at EASY's time, types at NORMAL's, and HARD types at NORMAL's too (#1248)", () => {
    assert.deepEqual(fuseAt("easy"), {
      of: "numbers-pick",
      difficulty: "easy",
    });
    assert.deepEqual(fuseAt("normal"), {
      of: "numbers-type",
      difficulty: "normal",
    });
    assert.deepEqual(fuseAt("hard"), {
      of: "numbers-type",
      difficulty: "normal",
    });
  });

  it("starts EASY at 10.8s down to 4.05s, and NORMAL and HARD at 16s down to 8s (#1376)", () => {
    const times = (difficulty: "easy" | "normal" | "hard") => {
      const fuse = fuseAt(difficulty);

      assert.ok(fuse);

      return [1, 2, 99].map((stage) =>
        fuseForStage(fuse.of, stage, fuse.difficulty),
      );
    };

    assert.deepEqual(times("easy"), [10_800, 9_450, 4_050]);
    assert.deepEqual(times("normal"), [16_000, 15_000, 8_000]);
    assert.deepEqual(times("hard"), [16_000, 15_000, 8_000]);
  });

  it("gives the ready screen's round the time the first round will have", () => {
    for (const difficulty of ["easy", "normal", "hard"] as const) {
      assert.deepEqual(
        sampleNumberRound(pack, say, difficulty).fuse,
        fuseAt(difficulty),
      );
    }
  });
});

describe("sampleNumberRound", () => {
  it("is the same time every call", () => {
    assert.deepEqual(
      sampleNumberRound(pack, say),
      sampleNumberRound(pack, say),
    );
    assert.equal(sampleNumberRound(pack, say).number, "time");
  });

  it("deals EASY's ready screen round four answers, the same every call, and NORMAL's and HARD's none", () => {
    const easy = sampleNumberRound(korean, say, "easy");

    assert.equal(easy.options?.length, 4);
    assert.ok(easy.options.includes(easy.reveal.text));
    assert.deepEqual(sampleNumberRound(korean, say, "easy"), easy);
    assert.equal(sampleNumberRound(korean, say, "normal").options, undefined);
    assert.equal(sampleNumberRound(korean, say, "hard").options, undefined);
  });
});

describe("numberKindOf", () => {
  it("reads a Numbers round's kind, and refuses any other round", () => {
    const round = sampleNumberRound(pack, say);

    assert.equal(numberKindOf(round), "time");
    assert.throws(() => numberKindOf({ ...round, number: undefined }));
  });
});

describe("startNumberDraw at EASY, picked from four", () => {
  /** How each kind's answer is shown on its ticket. */
  const SHAPE = {
    time: /^\d\d:\d\d$/,
    date: /^\d\d\/\d\d$/,
    sum: /^\d+$/,
    price: /^\d+$/,
    count: /^\d+$/,
  };

  it("deals four answers of the round's kind: the one said right, three others wrong on either clock", () => {
    const random = seededRandom("pick");
    const draw = startNumberDraw(korean, say, {
      year: 2027,
      random,
      difficulty: "easy",
    });
    const kinds = new Set<string>();

    for (let i = 0; i < 200; i++) {
      const round = draw.next();
      const kind = numberKindOf(round);
      const options = round.options ?? [];

      kinds.add(kind);
      assert.equal(options.length, 4, round.promptId);
      assert.equal(new Set(options).size, 4, round.promptId);
      assert.ok(options.includes(round.reveal.text), round.promptId);
      assert.ok(
        options.every((o) => SHAPE[kind].test(o)),
        options.join(" "),
      );
      assert.ok(isRightAnswer(korean, round, round.reveal.text));

      for (const wrong of options.filter((o) => o !== round.reveal.text)) {
        assert.ok(!isRightAnswer(korean, round, wrong), wrong);
        assert.ok(!round.accepted.includes(wrong.replace(/\D/g, "")), wrong);
      }
    }

    assert.deepEqual([...kinds].sort(), [
      "count",
      "date",
      "price",
      "sum",
      "time",
    ]);
  });

  it("deals wrong answers close to the right one (#963)", () => {
    const draw = startNumberDraw(korean, say, {
      year: 2027,
      random: seededRandom("close"),
      difficulty: "easy",
    });
    /** Minutes into the day, or days into 2027, of a shown answer. */
    const minutes = (o: string) =>
      Number(o.slice(0, 2)) * 60 + Number(o.slice(3));
    const day = (o: string) =>
      Date.UTC(2027, Number(o.slice(3)) - 1, Number(o.slice(0, 2))) /
      86_400_000;
    /** Whether a wrong answer is close to the right one by its kind's rule. */
    const isClose = {
      // An hour or a quarter or half hour off, on either clock.
      time: (o: string, right: string) =>
        [15, 30, 60, 660, 690, 705].includes(
          Math.abs(minutes(o) - minutes(right)) % 720,
        ),
      // A day or two off, or the same day a month off.
      date: (o: string, right: string) =>
        [1, 2].includes(Math.abs(day(o) - day(right))) ||
        (o.slice(0, 2) === right.slice(0, 2) &&
          [1, 11].includes(
            Math.abs(Number(o.slice(3)) - Number(right.slice(3))),
          )),
      sum: () => true,
      // As many digits, one changed or two swapped.
      price: (o: string, right: string) => {
        const apart = Array.from(o).flatMap((d, i) =>
          d === right[i] ? [] : [i],
        );

        return (
          o.length === right.length &&
          (apart.length === 1 ||
            (apart.length === 2 &&
              o[apart[0]] === right[apart[1]] &&
              o[apart[1]] === right[apart[0]]))
        );
      },
      count: (o: string, right: string) =>
        [1, 2].includes(Math.abs(Number(o) - Number(right))),
    };

    for (let i = 0; i < 300; i++) {
      const round = draw.next();
      const right = round.reveal.text;
      const wrong = (round.options ?? []).filter((o) => o !== right);
      const kind = numberKindOf(round);
      const close = wrong.filter((o) => isClose[kind](o, right));
      // A count of 1 or 10 (the most before stage 3) has only two close to it: its third is any other.
      const edge = kind === "count" && ["1", "10"].includes(right);

      assert.ok(
        close.length >= (edge ? 2 : 3),
        `${round.promptId}: ${wrong.join(" ")}`,
      );
    }
  });

  it("shows a pm time's options on the 24-hour clock, as its reveal", () => {
    const draw = startNumberDraw(korean, say, {
      year: 2027,
      random: seededRandom("pm"),
      difficulty: "easy",
    });
    const hours = new Set<number>();

    for (let i = 0; i < 200; i++) {
      const round = draw.next();

      if (round.number === "time") {
        for (const o of round.options ?? []) {
          hours.add(Number(o.slice(0, 2)));
        }
      }
    }

    assert.ok(
      [...hours].some((h) => h > 12),
      [...hours].join(" "),
    );
  });

  it("keeps a time's wrong answers to quarter hours before stage 3", () => {
    const draw = startNumberDraw(pack, say, {
      year: 2027,
      random: seededRandom("quarters"),
      difficulty: "easy",
    });

    for (let i = 0; i < 50; i++) {
      const round = draw.next();

      if (round.number === "time") {
        for (const o of round.options ?? []) {
          assert.equal(Number(o.slice(3)) % 15, 0, o);
        }
      }
    }
  });

  it("deals no options at NORMAL or HARD, which are typed", () => {
    for (const difficulty of ["normal", "hard"] as const) {
      assert.equal(
        startNumberDraw(pack, say, { year: 2027, difficulty }).next().options,
        undefined,
      );
    }
  });
});
