import { DIFFICULTIES, MAX_TIER } from "@fluency-arcade/core/config/game";
import { buildChoiceRound } from "@fluency-arcade/core/game/minigames/multiple-choice/multipleChoiceRounds";
import {
  sampleSentence,
  sentenceWords,
} from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";
import { offeredGrammar } from "@fluency-arcade/core/game/minigames/shared/grammarGaps";
import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import {
  type Difficulty,
  type LangText,
  langText,
} from "@fluency-arcade/core/game/types";
import {
  DEFAULT_INTERFACE_LANG,
  type InterfaceLang,
  interfaceLangOf,
} from "@fluency-arcade/core/i18n/interfaceLangs";
import {
  askableGaps,
  askableWords,
  listPacks,
  wordsUpToTier,
} from "@fluency-arcade/core/packs/index";
import {
  GAP_MARKER,
  type LanguagePack,
  type PackMeta,
  type WordItem,
} from "@fluency-arcade/core/packs/types";

/**
 * The public language page (`/learn/korean`): its address and everything it
 * shows, taken from the pack (ADR 0001), in the course's base language.
 * Samples are the pack's first askable items, so the page is the same on
 * every build.
 */

/** The languages a course's page needs: its address and its interface language. */
export type LearnCourse = Pick<PackMeta, "target" | "base">;

/** Languages named in English, as every slug is: a pack names its languages in its own base language. */
const englishNames = new Intl.DisplayNames([DEFAULT_INTERFACE_LANG], {
  type: "language",
});

/** A name in a URL: lower case, words joined by hyphens. */
const urlWords = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * A course's slug: its target language's English name for a course learned
 * from English (`korean`), else both languages' (`english-for-korean-speakers`),
 * so courses of one target language never clash.
 */
export function learnSlug({ target, base }: LearnCourse): string {
  if (base.code === DEFAULT_INTERFACE_LANG) {
    return urlWords(target.name);
  }

  const english = (code: string) => urlWords(englishNames.of(code) ?? code);

  return `${english(target.code)}-for-${english(base.code)}-speakers`;
}

export const learnPath = (course: LearnCourse) => `/learn/${learnSlug(course)}`;

/** The page's interface language: the course's base language (ADR 0037). */
export const learnLang = ({ base }: LearnCourse): InterfaceLang =>
  interfaceLangOf(base.code);

/** The courses with a language page: every course, in registry order. */
export const learnCourses = () => listPacks();

/** Every language page, in registry order. */
export const learnPaths = () => learnCourses().map(learnPath);

/** The pack whose page this slug names, or null for none. */
export function packIdForSlug(slug: string): string | null {
  return learnCourses().find((p) => learnSlug(p) === slug)?.id ?? null;
}

/**
 * The pages of the courses teaching this one's target language, by base
 * language, as hreflang alternates: none when no other course teaches it.
 * `toPath` gives a course's page, a game page for a game's.
 */
export function learnAlternates(
  course: LearnCourse,
  courses: readonly LearnCourse[] = learnCourses(),
  toPath: (c: LearnCourse) => string = learnPath,
): Record<string, string> | undefined {
  const same = courses.filter((c) => c.target.code === course.target.code);

  return same.length > 1
    ? Object.fromEntries(same.map((c) => [c.base.code, toPath(c)]))
    : undefined;
}

/** A word and its meaning, each tagged with its language. */
export interface WordSample {
  /** The word's item id: two words can share a spelling. */
  id: string;
  word: LangText;
  meaning: LangText;
}

/** One real item per minigame card, shaped as the card draws it. */
export type GameSample =
  | ({ id: "word-strike" } & Omit<WordSample, "id">)
  | { id: "gap-guard"; before: LangText; answer: LangText; after: LangText }
  /** The meanings on offer for one word, the right one first. */
  | { id: "multiple-choice"; options: LangText[] }
  /** Three pairs as six tiles; the first word and its meaning are shown picked. */
  | { id: "matching-pairs"; tiles: { text: LangText; picked: boolean }[] }
  /** A sentence's words in order; the last is shown still to place. */
  | { id: "sentence-building"; words: LangText[] };

export interface DifficultySample {
  difficulty: Difficulty;
  /** Words a duel at this difficulty draws: this tier and every easier one. */
  count: number;
  /** The first words new at this difficulty. */
  samples: WordSample[];
}

/**
 * The minigames the page shows. Not Listening or Numbers: they need a voice
 * on the player's device, which a page built on the server can't know. Not
 * Typing race either, which has no board for this page yet.
 */
type CardId = Exclude<MinigameId, "listening" | "numbers" | "typing-race">;

/** The minigame cards' order, as on the agreed board: the word games, then the sentence ones. */
const CARD_ORDER: readonly CardId[] = [
  "word-strike",
  "gap-guard",
  "multiple-choice",
  "matching-pairs",
  "sentence-building",
];

const SAMPLE_WORDS = 4;
const SAMPLE_GRAMMAR = 5;

function wordSample(pack: LanguagePack, w: WordItem): WordSample {
  return {
    id: w.id,
    word: langText(pack.meta.target, w.target),
    meaning: langText(pack.meta.base, w.base[0]),
  };
}

function gameSample(pack: LanguagePack, id: CardId): GameSample {
  const { target, base } = pack.meta;
  const words = askableWords(pack);

  switch (id) {
    case "word-strike":
      return { ...wordSample(pack, words[0]), id };

    case "gap-guard": {
      const gap = askableGaps(pack)[0];
      const [before, after = ""] = gap.sentence.split(GAP_MARKER);

      return {
        id,
        before: langText(target, before),
        answer: langText(target, gap.answer),
        after: langText(target, after),
      };
    }

    case "multiple-choice": {
      const round = buildChoiceRound(pack, words[0], "toBase", false);

      return {
        id,
        options: (round.options ?? []).map((o) => langText(base, o)),
      };
    }

    case "matching-pairs": {
      const [a, b, c] = words.slice(0, 3).map((w) => wordSample(pack, w));
      const tile = (text: LangText, picked = false) => ({ text, picked });

      return {
        id,
        tiles: [
          tile(a.word, true),
          tile(b.meaning),
          tile(c.word),
          tile(c.meaning),
          tile(b.word),
          tile(a.meaning, true),
        ],
      };
    }

    case "sentence-building": {
      return {
        id,
        words: sentenceWords(sampleSentence(pack)).map((w) =>
          langText(target, w),
        ),
      };
    }
  }
}

/** Everything the page shows for this pack. */
export function learnContent(pack: LanguagePack) {
  const words = askableWords(pack);
  const grammar = pack.grammar.filter((g) => !g.retired);
  const offered = new Set(offeredGrammar(pack).map((g) => g.id));
  const games = CARD_ORDER.filter((id) => HAS_CONTENT[id](pack)).map((id) =>
    gameSample(pack, id),
  );

  return {
    counts: {
      words: words.length,
      sentences: askableGaps(pack).length,
      grammar: grammar.length,
    },
    games,
    difficulties: DIFFICULTIES.map((difficulty): DifficultySample => ({
      difficulty,
      count: wordsUpToTier(pack, MAX_TIER[difficulty]).length,
      samples: words
        .filter((w) => w.tier === MAX_TIER[difficulty])
        .slice(0, SAMPLE_WORDS)
        .map((w) => wordSample(pack, w)),
    })),
    grammar: grammar.slice(0, SAMPLE_GRAMMAR).map((g) => ({
      id: g.id,
      form: langText(pack.meta.target, g.target),
      meaning: langText(pack.meta.base, g.base),
      /** Avalanche run offers it (#1031), so the page starts a game on it. */
      offered: offered.has(g.id),
    })),
  };
}

export type LearnContent = ReturnType<typeof learnContent>;
