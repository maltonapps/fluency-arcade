/**
 * The level check's rules (#769, ADR 0032): a new account taps the words it
 * knows in bands of the pack's tiers, with made-up words mixed in, proves a
 * few, and the level found sets the difficulty. Plain functions, loadable by
 * `node --test`.
 */
import { LEVEL_CHECK } from "../../config/game.ts";
import { isRightAnswer } from "../../game/answer.ts";
import { choiceRound } from "../../game/minigames/multiple-choice/multipleChoiceRounds.ts";
import type { Difficulty, Round, WordLevel } from "../../game/types.ts";
import { seededRandom, seededShuffle, shuffle } from "../../lib/random.ts";
import { askableWords } from "../../packs/index.ts";
import type { LanguagePack, PackShell, Script } from "../../packs/types.ts";
import { bandMadeUp, dealTiles, madeUpOrder, type Tile } from "./tiles.ts";

/** A band of the check: the pack's tier of the same number (ADR 0009). */
export type Band = 1 | 2 | 3;

/**
 * The answers to WHERE ARE YOU?, in the order its tiles show, each with the
 * band its word check starts at (BRAND NEW: none, EASY at once). The level
 * check's first screen and `/level`'s skeleton both list these.
 */
export const WHERE_ANSWERS = {
  brandNew: null,
  basics: 1,
  chats: 2,
  advanced: 3,
} as const satisfies Record<string, Band | null>;

export type WhereAnswer = keyof typeof WHERE_ANSWERS;

/** The answer picked at first, so a quick CONTINUE still checks. */
export const FIRST_WHERE: WhereAnswer = "basics";

/** A script CAN YOU READ …? asks about: any but latin letters. */
export type AskedScript = Exclude<Script, "latin">;

/**
 * The script the level check asks about first, on a pack not written in
 * latin letters (#790); null on a latin-script pack, which opens on WHERE
 * ARE YOU?.
 */
export function askedScript(pack: PackShell): AskedScript | null {
  const { script } = pack.meta.target;

  return script === "latin" ? null : script;
}

/**
 * The answers to CAN YOU READ …?, in the order its tiles show, each with the
 * WHERE ARE YOU? answer it gives: YES none, so WHERE ARE YOU? is asked next;
 * NOT YET is BRAND NEW (Easy), and then opens the script lesson on a pack
 * that has one (#995).
 */
export const SCRIPT_ANSWERS = {
  yes: null,
  notYet: "brandNew",
} as const satisfies Record<string, WhereAnswer | null>;

export type ScriptAnswer = keyof typeof SCRIPT_ANSWERS;

/** The answer picked at first, as A FEW BASICS is on WHERE ARE YOU?. */
export const FIRST_SCRIPT: ScriptAnswer = "yes";

/** One band as checked: the real words tapped as known, of how many real tiles, and whether it passed. */
export interface BandResult {
  band: Band;
  /** The ids of the real words tapped. */
  known: string[];
  /** How many real tiles the band showed. */
  real: number;
  passed: boolean;
}

/** A band's score: real words tapped, less `madeUpCost` for each made-up one. */
export const bandScore = (real: number, madeUp: number): number =>
  real - LEVEL_CHECK.madeUpCost * madeUp;

const isBand = (n: number): n is Band => n === 1 || n === 2 || n === 3;

/**
 * The band to show next, or null when the check of bands is over: the next
 * band up after a pass; after a fail, the band below while none has passed;
 * each band at most once.
 */
export function nextBand(
  start: Band,
  checked: readonly BandResult[],
): Band | null {
  const last = checked.at(-1);

  if (!last) {
    return start;
  }

  const next = last.passed ? last.band + 1 : last.band - 1;
  const goesDown = !last.passed && !checked.some((b) => b.passed);

  if (
    !isBand(next) ||
    (!last.passed && !goesDown) ||
    checked.some((b) => b.band === next)
  ) {
    return null;
  }

  return next;
}

/** The level found: the highest band passed (0 if none), one lower at `checkDrop` quick check misses. */
export function checkedLevel(
  checked: readonly BandResult[],
  misses: number,
): number {
  const passed = Math.max(
    0,
    ...checked.filter((b) => b.passed).map((b) => b.band),
  );

  return misses >= LEVEL_CHECK.checkDrop ? Math.max(0, passed - 1) : passed;
}

/** The word level a level sets (#1247): 1 at 0, 2 at 1 (its words are known), 3 from 2. */
export const wordLevelFor = (level: number): WordLevel =>
  level <= 0 ? 1 : level === 1 ? 2 : 3;

/** The difficulty a level sets: EASY at 0, NORMAL at 1, HARD from 2. */
export function difficultyForLevel(level: number): Difficulty {
  if (level <= 0) {
    return "easy";
  }

  return level === 1 ? "normal" : "hard";
}

/** What the check deals from: the pack and its made-up words. */
export interface LevelDeck {
  pack: LanguagePack;
  madeUp: readonly string[];
}

/** A band's tiles, by `seed`: `dealTiles` from the tier's words, shuffled, and the made-up words of the `index`th band dealt. */
export function dealBand(
  deck: LevelDeck,
  band: Band,
  seed: string,
  index: number,
): Tile[] {
  const random = seededRandom(`${seed}:${String(band)}`);
  const words = askableWords(deck.pack).filter((w) => w.tier === band);

  return dealTiles(
    shuffle(words, random),
    bandMadeUp(madeUpOrder(deck.madeUp, seed), index),
    random,
  );
}

/** The check's steps: CAN YOU READ …? on a pack `askedScript` names, then WHERE ARE YOU?, the bands, the quick check, the result and TOPICS YOU KNOW?. */
export type LevelCheckState =
  | { step: "script" }
  | { step: "where" }
  | {
      step: "band";
      start: Band;
      /** The band shown. */
      band: Band;
      seed: string;
      tiles: Tile[];
      /** The ids of the tiles tapped as known, in the order tapped. */
      tapped: string[];
      checked: BandResult[];
    }
  | {
      step: "quick";
      checked: BandResult[];
      /** Multiple choice rounds of words tapped in the highest band passed. */
      rounds: Round[];
      answered: number;
      misses: number;
      /** The made-up words no band showed, for the topic bands. */
      madeUpLeft: string[];
    }
  | {
      step: "result";
      checked: BandResult[];
      level: number;
      /** Null when no band passed, so there was no quick check. */
      quick: { right: number; of: number } | null;
      madeUpLeft: string[];
    }
  /**
   * TOPICS YOU KNOW? and its topic bands (`topicCheck.ts`), after START
   * PLAYING set `difficulty`; they deal from `madeUpLeft`, so they show no
   * made-up word a band showed (#1320).
   */
  | { step: "topics"; difficulty: Difficulty; madeUpLeft: string[] };

export type LevelCheckAction =
  /** CONTINUE on CAN YOU READ …? with YES. */
  | { type: "readsScript" }
  /** CONTINUE on WHERE ARE YOU?, at the band the answer starts at; `seed` deals every band. */
  | { type: "begin"; band: Band; seed: string }
  | { type: "toggle"; id: string }
  | { type: "next" }
  | { type: "answer"; option: string }
  /** START PLAYING on the result, on a pack that offers topics. */
  | { type: "topics" };

/** The check's first step: CAN YOU READ …? on a pack `askedScript` names, else WHERE ARE YOU?. */
export function firstStep(pack: PackShell): LevelCheckState {
  return askedScript(pack) ? { step: "script" } : { step: "where" };
}

/** Each step's number in STEP n OF 3; the result and TOPICS YOU KNOW? have none. */
const STEP_NUMBER = {
  where: 1,
  band: 2,
  quick: 3,
  result: null,
  topics: null,
} as const;

/**
 * How many numbered steps the check has: one more when the script is asked,
 * and one more where `topicsFollow`, the screen counting TOPICS YOU KNOW? as
 * its last step (#1339).
 */
export const stepCount = (scriptAsked: boolean, topicsFollow = false): number =>
  STEP_NUMBER.quick + (scriptAsked ? 1 : 0) + (topicsFollow ? 1 : 0);

/**
 * A step's number in STEP n OF `stepCount`, null for the result and TOPICS
 * YOU KNOW?; the script step is 1 and moves the rest one on. Where
 * `topicsFollow`, TOPICS YOU KNOW? is the last step and the result before it
 * keeps the quick check's number, so nothing says the check is over yet.
 */
export function stepNumber(
  step: LevelCheckState["step"],
  scriptAsked: boolean,
  topicsFollow = false,
): number | null {
  if (step === "script") {
    return 1;
  }

  if (topicsFollow && step !== "where" && step !== "band") {
    return stepCount(scriptAsked, true) - (step === "topics" ? 0 : 1);
  }

  const number = STEP_NUMBER[step];

  return number === null || !scriptAsked ? number : number + 1;
}

/**
 * A quick check's rounds: up to `checkWords` of the words `ids` names, each
 * asked as Multiple choice asks a word towards the base language, its wrong
 * meanings from the nearest tiers.
 */
export function quickRounds(
  deck: LevelDeck,
  ids: readonly string[],
  seed: string,
): Round[] {
  return seededShuffle(ids, `${seed}:check`)
    .slice(0, LEVEL_CHECK.checkWords)
    .flatMap((id) => {
      const word = deck.pack.words.find((w) => w.id === id);

      return word
        ? [
            choiceRound(
              deck.pack,
              word,
              "toBase",
              seededRandom(`${seed}:${id}`),
              () => true,
            ),
          ]
        : [];
    });
}

/** A band as tapped: the real words tapped, of how many real tiles, and whether its score passed. */
export function tapResult(
  tiles: readonly Tile[],
  tappedIds: readonly string[],
) {
  const tapped = tiles.filter((t) => tappedIds.includes(t.id));
  const known = tapped.filter((t) => t.real).map((t) => t.id);

  return {
    known,
    real: tiles.filter((t) => t.real).length,
    passed:
      bandScore(known.length, tapped.length - known.length) >=
      LEVEL_CHECK.passScore,
  };
}

/** After the bands: the quick check, or the result when no band passed. */
function afterBands(
  deck: LevelDeck,
  checked: BandResult[],
  seed: string,
): LevelCheckState {
  const best = checked
    .filter((b) => b.passed)
    .sort((a, b) => b.band - a.band)
    .at(0);
  const madeUpLeft = madeUpOrder(deck.madeUp, seed).slice(
    checked.length * LEVEL_CHECK.madeUpTiles,
  );

  if (!best) {
    return { step: "result", checked, level: 0, quick: null, madeUpLeft };
  }

  return {
    step: "quick",
    checked,
    rounds: quickRounds(deck, best.known, seed),
    answered: 0,
    misses: 0,
    madeUpLeft,
  };
}

/** The level check's rules: tapping tiles, moving between bands, and the quick check's answers. */
export function levelCheck(
  deck: LevelDeck,
  state: LevelCheckState,
  action: LevelCheckAction,
): LevelCheckState {
  switch (action.type) {
    case "readsScript":
      return state.step === "script" ? { step: "where" } : state;
    case "begin":
      if (state.step !== "where") {
        return state;
      }

      return {
        step: "band",
        start: action.band,
        band: action.band,
        seed: action.seed,
        tiles: dealBand(deck, action.band, action.seed, 0),
        tapped: [],
        checked: [],
      };
    case "toggle":
      if (state.step !== "band") {
        return state;
      }

      return {
        ...state,
        tapped: state.tapped.includes(action.id)
          ? state.tapped.filter((id) => id !== action.id)
          : [...state.tapped, action.id],
      };

    case "next": {
      if (state.step !== "band") {
        return state;
      }

      const checked = [
        ...state.checked,
        { band: state.band, ...tapResult(state.tiles, state.tapped) },
      ];
      const band = nextBand(state.start, checked);

      return band
        ? {
            ...state,
            band,
            tiles: dealBand(deck, band, state.seed, checked.length),
            tapped: [],
            checked,
          }
        : afterBands(deck, checked, state.seed);
    }

    case "answer": {
      const round = state.step === "quick" && state.rounds.at(state.answered);

      if (state.step !== "quick" || !round) {
        return state;
      }

      const answered = state.answered + 1;
      const misses =
        state.misses + (isRightAnswer(deck.pack, round, action.option) ? 0 : 1);

      return answered < state.rounds.length
        ? { ...state, answered, misses }
        : {
            step: "result",
            checked: state.checked,
            level: checkedLevel(state.checked, misses),
            quick: { right: answered - misses, of: answered },
            madeUpLeft: state.madeUpLeft,
          };
    }

    case "topics":
      return state.step === "result"
        ? {
            step: "topics",
            difficulty: difficultyForLevel(state.level),
            madeUpLeft: state.madeUpLeft,
          }
        : state;
  }
}
