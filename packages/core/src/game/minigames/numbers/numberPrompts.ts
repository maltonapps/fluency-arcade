/**
 * Numbers' number prompts: a time, a date, a sum, a price or a count, drawn at random,
 * said in the pack's language and answered in digits. A pack with a spelling
 * module writes each prompt out in words and says that (`./spelling.ts`, #878). Plain functions with no
 * `Intl` (Hermes lacks parts of it): the app says times, dates and prices with
 * its own formatting and hands back the words (ADR 0029); a sum is digits and
 * the pack's own words for plus and minus, shown as + and − (#964), a count digits and a counter
 * (`./counters.ts`).
 */
import { RULES } from "../../../config/game.ts";
import { seededRandom, shuffle } from "../../../lib/random.ts";
import type { LanguagePack, PackMeta } from "../../../packs/types.ts";
import {
  answerLang,
  type Difficulty,
  langText,
  type NumberKind,
  type Reason,
  type Round,
  type RoundDraw,
} from "../../types.ts";
import { closeAnswers } from "./closeAnswers.ts";
import {
  COUNT_MAX,
  type CountPrompt,
  drawCount,
  sayCount,
} from "./counters.ts";
import { numberAnswer } from "./numberAnswer.ts";
import { spellPrompt, SUM_SYMBOLS, sumText, sumWords } from "./spelling.ts";

type Currency = NonNullable<PackMeta["currency"]>;

/**
 * A number prompt: a time of day (hour 0–23), a day of the year (month 1–12),
 * a sum of two whole numbers, a whole price in the pack's currency, or a
 * count of a pack word. Generated, never a pack item itself.
 */
export type NumberPrompt =
  | { kind: "time"; hour: number; minute: number }
  | { kind: "date"; month: number; day: number }
  | { kind: "sum"; a: number; op: "plus" | "minus"; b: number }
  | { kind: "price"; amount: number; currency: Currency }
  | CountPrompt;

/** The prompts the app says; a sum and a count core says itself. */
export type SaidPrompt = Exclude<NumberPrompt, { kind: "sum" | "count" }>;

/**
 * How the app said a prompt: the words, and for a time whether its clock
 * counts 12 hours (오후 3:45) or 24 (15:45), so the boxes show an am hour as
 * said and a pm one on the 24-hour clock.
 */
export interface SaidNumber {
  text: string;
  twelveHour: boolean;
}

export type SayNumber = (prompt: SaidPrompt) => SaidNumber;

/** The kinds answered in four boxes, two pairs of digits. */
type BoxedKind = Extract<NumberKind, "time" | "date">;

/** What the answer boxes draw between the two pairs of digits. */
export const NUMBER_SEPARATOR: Record<BoxedKind, string> = {
  time: ":",
  date: "/",
};

/** A time or a date is four digits: HH:MM or DD/MM (day then month, the English base's order). */
export const NUMBER_DIGITS = 4;

/**
 * A sum, a price or a count is typed into one open box, the same size
 * whatever the answer, so it never shows how many digits; a time or a date
 * into four boxes.
 */
export const isOpenBox = (
  kind: NumberKind,
): kind is "sum" | "price" | "count" =>
  kind === "sum" || kind === "price" || kind === "count";

/**
 * On the easy rules a time is a whole, half or quarter hour, a sum makes at
 * most 20 and a count is at most 10; on the harder rules, any minute, sums
 * up to 100 and counts up to 30. NORMAL plays the harder rules from this
 * stage (#867).
 */
const HARDER_STAGE = 3;

/** Whether a round at this stage and difficulty is drawn on the harder rules: never on EASY, from stage 1 on HARD. */
const harderRules = (stage: number, difficulty: Difficulty): boolean =>
  difficulty === "hard" || (difficulty === "normal" && stage >= HARDER_STAGE);

/** The biggest result a sum makes on the easy and the harder rules. */
const SUM_MAX = { early: 20, later: 100 };

/** Minutes between the times asked: quarter hours on the easy rules, any minute on the harder. */
const minuteStep = (harder: boolean) => (harder ? 1 : 15);

/**
 * The whole amounts a PRICE round asks in each currency, sized to what things
 * cost there: won in hundreds, yen in tens, the rest in whole units.
 */
export const PRICE_AMOUNTS: Record<
  Currency,
  { min: number; max: number; step: number }
> = {
  KRW: { min: 1000, max: 50_000, step: 100 },
  JPY: { min: 100, max: 10_000, step: 10 },
  CNY: { min: 1, max: 500, step: 1 },
  EUR: { min: 1, max: 100, step: 1 },
  PLN: { min: 1, max: 400, step: 1 },
};

const pick = (n: number, random: () => number) => Math.floor(random() * n);

/** How many days the month has (1–12) in this year. */
const daysIn = (year: number, month: number) =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

/** A sum of two numbers from 1, its result at most `max` and never below 0. */
function drawSum(max: number, random: () => number): NumberPrompt {
  if (random() < 0.5) {
    const a = 1 + pick(max - 1, random);

    return { kind: "sum", a, op: "plus", b: 1 + pick(max - a, random) };
  }

  const a = 1 + pick(max, random);

  return { kind: "sum", a, op: "minus", b: 1 + pick(a, random) };
}

/** A whole price in the currency, one of its steps between its least and most. */
function drawPrice(currency: Currency, random: () => number): NumberPrompt {
  const { min, max, step } = PRICE_AMOUNTS[currency];
  const amount = min + step * pick((max - min) / step + 1, random);

  return { kind: "price", amount, currency };
}

/** The number prompts a draw deals in: how far in, at which difficulty, the year its dates fall in, and its random numbers. */
interface DrawSettings {
  stage: number;
  difficulty: Difficulty;
  year: number;
  random: () => number;
}

/**
 * Any kind the pack can say, in equal shares: a time and a date always, a sum
 * when it has the words for plus and minus, a price when it has a currency,
 * a count when it has counters.
 * A time's minute is a quarter hour and a sum makes at most 20 on the easy
 * rules (`harderRules`); prices and dates are the same at every difficulty.
 * A date is a real day of `year`.
 */
export function drawNumberPrompt({
  stage,
  difficulty = "normal",
  year,
  meta = {},
  random = Math.random,
}: {
  stage: number;
  difficulty?: Difficulty;
  year: number;
  meta?: Pick<PackMeta, "numbers" | "currency" | "counters">;
  random?: () => number;
}): NumberPrompt {
  const kinds: NumberKind[] = ["time", "date"];

  if (meta.numbers) {
    kinds.push("sum");
  }

  if (meta.currency) {
    kinds.push("price");
  }

  if (meta.counters) {
    kinds.push("count");
  }

  return drawOfKind(kinds[pick(kinds.length, random)], meta, {
    stage,
    difficulty,
    year,
    random,
  });
}

/** A prompt of this kind, which the pack can say. */
function drawOfKind(
  kind: NumberKind,
  { currency, counters }: Pick<PackMeta, "currency" | "counters">,
  { stage, difficulty, year, random }: DrawSettings,
): NumberPrompt {
  const harder = harderRules(stage, difficulty);

  if (kind === "sum") {
    return drawSum(harder ? SUM_MAX.later : SUM_MAX.early, random);
  }

  if (kind === "price" && currency) {
    return drawPrice(currency, random);
  }

  if (kind === "count" && counters) {
    return drawCount(counters, harder, random);
  }

  if (kind === "time") {
    const step = minuteStep(harder);
    const minute = step * pick(60 / step, random);

    return { kind: "time", hour: pick(24, random), minute };
  }

  const month = 1 + pick(12, random);

  return { kind: "date", month, day: 1 + pick(daysIn(year, month), random) };
}

/** Prompts drawn for a round's wrong answers before giving up: far more than the smallest kind (a count from 1 to 10) needs. */
const CHOICE_TRIES = 200;

/**
 * A round's four answers at EASY (#1248), shuffled: the one said and three
 * close wrong answers (`closeAnswers`, #963), as its boxes would show them,
 * none an answer the round takes (a time's other clock, a date's other
 * order). Only a kind too small to give three close ones at the stage is
 * filled with other prompts of its kind.
 */
function numberChoices(
  pack: LanguagePack,
  prompt: NumberPrompt,
  round: Pick<Round, "reveal" | "accepted">,
  twelveHour: boolean,
  settings: DrawSettings,
): string[] {
  const shown = new Set([round.reveal.text]);
  const harder = harderRules(settings.stage, settings.difficulty);
  const digitsOf = (other: NumberPrompt) =>
    numberAnswer(other, twelveHour).digits;
  const add = (digits: string) => {
    if (shown.size < RULES.choiceOptions && !round.accepted.includes(digits)) {
      shown.add(shownAnswer(prompt.kind, digits));
    }
  };
  const close = closeAnswers(prompt, twelveHour, {
    minuteStep: minuteStep(harder),
    sumMax: harder ? SUM_MAX.later : SUM_MAX.early,
    countMax: harder ? COUNT_MAX.later : COUNT_MAX.early,
    year: settings.year,
    prices: PRICE_AMOUNTS,
  });

  for (const digits of shuffle(close, settings.random)) {
    add(digits);
  }

  for (let i = 0; i < CHOICE_TRIES && shown.size < RULES.choiceOptions; i++) {
    add(digitsOf(drawOfKind(prompt.kind, pack.meta, settings)));
  }

  return shuffle([...shown], settings.random);
}

/** Digits as the boxes show them, with the colon or slash drawn between: 03:45, 14/12; a sum, a price or a count bare: 12, 3000. */
export const shownAnswer = (kind: NumberKind, digits: string): string =>
  isOpenBox(kind)
    ? digits
    : `${digits.slice(0, 2)}${NUMBER_SEPARATOR[kind]}${digits.slice(2)}`;

/** A Numbers round's kind, which sets its boxes; any other round is a bug, so it throws. */
export function numberKindOf(
  round: Pick<Round, "promptId" | "number">,
): NumberKind {
  if (!round.number) {
    throw new Error(`Round ${round.promptId} is not a number prompt`);
  }

  return round.number;
}

/** What was answered, as the ticket showed it: a typed answer is kept as bare digits, a pick as it was shown. */
export const shownGiven = ({
  round,
  given,
}: {
  round: Pick<Round, "promptId" | "number" | "options">;
  given?: string;
}): string | undefined =>
  given && !round.options ? shownAnswer(numberKindOf(round), given) : given;

/**
 * How Ticket office's difficulty plays (#1248): EASY picks from four at its
 * own time; NORMAL and HARD type, HARD with the prompt heard and not
 * written, at NORMAL's time, as taking the words away is HARD enough.
 */
const DEALS = {
  easy: { pick: true, written: true, time: "easy" },
  normal: { pick: false, written: true, time: "normal" },
  hard: { pick: false, written: false, time: "normal" },
} as const satisfies Record<
  Difficulty,
  { pick: boolean; written: boolean; time: Difficulty }
>;

/**
 * The round for a prompt: said once before the fuse starts (written out
 * too, for a pack with a spelling module, #878, except at HARD; a sum shown
 * with + and −, #964), answered in digits, or at EASY picked from four of
 * its kind drawn by `choices`. It plays at its difficulty's time (#867).
 */
function numberRound(
  pack: LanguagePack,
  prompt: NumberPrompt,
  say: SayNumber,
  difficulty: Difficulty,
  choices: DrawSettings,
): Round {
  const deal = DEALS[difficulty];
  const { target } = pack.meta;
  const spelled = spellPrompt(pack, prompt, SUM_SYMBOLS);
  const shown =
    spelled ??
    (prompt.kind === "sum"
      ? { text: sumText(pack, prompt, SUM_SYMBOLS), twelveHour: false }
      : prompt.kind === "count"
        ? { text: sayCount(pack, prompt), twelveHour: false }
        : say(prompt));
  const { digits, accepted } = numberAnswer(prompt, shown.twelveHour);
  const id = `numbers:${prompt.kind}:${digits}`;

  const round: Round = {
    itemId: id,
    promptId: id,
    tier: 1,
    // Never recorded: Numbers keeps no word history. Listening's kind, as both hear the target and answer.
    promptKind: "toBase",
    prompt: langText(target, shown.text),
    ...(prompt.kind === "sum" && {
      said: langText(target, sumText(pack, prompt, sumWords(pack))),
    }),
    accepted,
    reveal: langText(target, shownAnswer(prompt.kind, digits)),
    answerLang: answerLang(target),
    spoken: true,
    ...(spelled && deal.written && { written: true }),
    number: prompt.kind,
    fuse: {
      of: deal.pick ? "numbers-pick" : "numbers-type",
      difficulty: deal.time,
    },
  };

  return deal.pick
    ? {
        ...round,
        options: numberChoices(pack, prompt, round, shown.twelveHour, choices),
      }
    : round;
}

/**
 * The ready screen's round: always 3:45 in the afternoon, played as the
 * first round will be, at EASY with the same four answers every call.
 */
export const sampleNumberRound = (
  pack: LanguagePack,
  say: SayNumber,
  difficulty: Difficulty = "normal",
): Round =>
  numberRound(pack, { kind: "time", hour: 15, minute: 45 }, say, difficulty, {
    stage: 1,
    difficulty,
    // A time's answers fall on no date: any year will do.
    year: 2000,
    random: seededRandom("ticket-office:sample"),
  });

/**
 * A Numbers duel's draw: a fresh prompt each round, in random order, at the
 * difficulty's rules and time (#867), picked from four at EASY and typed
 * at NORMAL and HARD (#1248). It counts right answers as they settle to know the
 * stage, since a solo stage clears with the rival's last heart
 * (`RULES.startHearts` right answers).
 */
export function startNumberDraw(
  pack: LanguagePack,
  say: SayNumber,
  {
    year,
    difficulty = "normal",
    random = Math.random,
  }: {
    year: number;
    difficulty?: Difficulty;
    random?: () => number;
  },
): RoundDraw {
  let right = 0;

  return {
    next: () => {
      const settings = {
        stage: 1 + Math.floor(right / RULES.startHearts),
        difficulty,
        year,
        random,
      };

      return numberRound(
        pack,
        drawNumberPrompt({ ...settings, meta: pack.meta }),
        say,
        difficulty,
        settings,
      );
    },
    // Number prompts are generated: there are no due items to work in.
    workIn: () => undefined,
    settle: (_round: Round, reason: Reason) => {
      if (reason === "correct") {
        right += 1;
      }
    },
  };
}
