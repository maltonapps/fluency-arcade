/**
 * Language pack schemas (ADR 0007). The TypeScript types in `./types.ts` are
 * inferred from these, and `pnpm check:packs` validates every pack with them.
 *
 * Pack content is **items** (what is learned: words, grammar points) and
 * **prompts** (one way of asking about an item: a gap sentence). Every entry
 * shares an envelope (`id`, `kind`, and `tests` on prompts) with a payload
 * per kind. Ids are unique within the pack and never reused or changed; to
 * drop an entry, set `retired: true` instead of deleting it.
 *
 * Objects are strict, so an unknown or misspelt field fails the check.
 */
import { z } from "zod";

import { FLAG_GRID, isOnFlagGrid } from "./flag.ts";
import { GRAMMAR_GROUPS } from "./grammarGroups.ts";
import { TOPICS } from "./topics.ts";
import { GAP_MARKER } from "./types.ts";
import { WORD_TYPES } from "./wordTypes.ts";

const text = z.string().trim().min(1);

/** One or two shared topic ids, none twice (#593, ADR 0035); an entry that fits none has none. */
const topics = z
  .array(z.enum(TOPICS))
  .min(1)
  .max(2)
  .refine((t) => new Set(t).size === t.length, "a topic is listed twice")
  .optional();

/** Stable id: no spaces, unique within the pack, never reused. */
const entryId = z.string().regex(/^\S+$/, "ids may not contain spaces");

const envelope = {
  id: entryId,
  /** Retired entries stay in the file so their id is never reused, but are never asked. */
  retired: z.boolean().optional(),
};

/** An item's tier, 1 (easiest) to 3 (ADR 0009). */
const tier = z.union([z.literal(1), z.literal(2), z.literal(3)]);

export const wordItemSchema = z.strictObject({
  ...envelope,
  kind: z.literal("word"),
  /**
   * Main target-language form (shown as the prompt). A word with more than one
   * meaning names the one meant in a clarifier, "bat (animal)", which is shown
   * but not typed or said.
   */
  target: text,
  /** Other accepted target-language spellings, if any. */
  targetAlt: z.array(text).min(1).optional(),
  /**
   * How the main form is read, e.g. "たべる" for "食べる" or "māo" (pinyin)
   * for "猫". Shown in small text under the word wherever
   * it appears, and accepted as an answer like the written form when it is in
   * the target's script (kana is, pinyin isn't). Omit it when the word is
   * written in that script already.
   */
  reading: text.optional(),
  /**
   * Accepted base-language answers; the first is the main one, shown as the
   * prompt. A meaning with several senses names its sense in a clarifier,
   * "to lose (an item)", which is shown but optional to type.
   */
  base: z.array(text).min(1),
  /** How hard the word is, 1 (easiest) to 3, from its source grade (ADR 0009). Difficulty picks which tiers a duel draws. */
  tier,
  /** A word worth knowing day to day (receipt, cash, toilet): the daily challenge asks two of them each day. */
  everyday: z.literal(true).optional(),
  /** The one or two topics the word clearly fits (#593, ADR 0035); a word that fits none has no topics and plays only under ALL. */
  topics,
  /** The word's class in the target language (#1204, ADR 0038), required so a new word can't miss SKILL's rows (#604). */
  wordType: z.enum(WORD_TYPES),
});

/**
 * A whole phrase as it is said, e.g. "계산서 주세요." (Could I get the bill,
 * please?). Only the daily challenge asks phrases for now; notes about when
 * to say one go in `notes.json`, like word notes.
 */
export const phraseItemSchema = z.strictObject({
  ...envelope,
  kind: z.literal("phrase"),
  /** The phrase as said, with its punctuation. */
  target: text,
  /** Accepted meanings; the first is the main one, shown. Each phrase means one clear thing. */
  base: z.array(text).min(1),
  /** How hard the phrase is, 1 (easiest) to 3 (ADR 0009). */
  tier,
});

/** A grammar point that isn't a word, e.g. the object particle 을/를. */
export const grammarItemSchema = z.strictObject({
  ...envelope,
  kind: z.literal("grammar"),
  /** Target-language forms as shown to the player, e.g. "을/를". */
  target: text,
  /** Short base-language description, e.g. "object particle". */
  base: text,
  /** How hard the grammar point is, 1 (easiest) to 3, set by hand in course order (ADR 0009). */
  tier,
  /** The shared grammar group it belongs to (#1204, ADR 0038). */
  group: z.enum(GRAMMAR_GROUPS),
});

/** A gap prompt's fields but its base-language translation, which a shared course leaves to its layers (#402). */
const gapFields = {
  ...envelope,
  kind: z.literal("gap"),
  /** Id of the one item this prompt tests. */
  tests: entryId,
  /** Target-language sentence containing exactly one GAP_MARKER. */
  sentence: text.refine((s) => s.split(GAP_MARKER).length === 2, {
    message: `must contain exactly one ${GAP_MARKER}`,
  }),
  answer: text,
  /** The one or two topics the whole sentence (and its translation) is about, not its tested item's (#1004, ADR 0035); a sentence that fits none plays only under ALL. */
  topics,
  /** Exactly three answer options including the correct one (the 1, 2, 3 keys and the how-to assume three). */
  options: z.array(text).length(3),
  /**
   * Other word orders Sentence building also accepts: full sentences (the
   * gap filled) with exactly the same words, capitals and opening and
   * final punctuation following the main sentence. Listed by hand; `pnpm
   * check:packs` checks them (`sentenceProblems`).
   */
  orders: z.array(text).optional(),
  /**
   * The filled sentence split into word tiles by hand, for a sentence
   * written without spaces: Sentence building deals these instead of
   * splitting on spaces, and joins them without spaces. Punctuation stays
   * on its tile. `pnpm check:packs` checks they join to the sentence and
   * that each order is made of them (`sentenceProblems`).
   */
  tiles: z.array(text).min(1).optional(),
  /**
   * The sentence starts with a name ("Ana come…"), so Sentence building's
   * first tile keeps its capital; without it the tile is lower-case, so the
   * capital doesn't give the first word away.
   */
  keepCapital: z.literal(true).optional(),
};

/** The answer is one of the options, and the options are all different. */
const checkOptions = <
  T extends z.ZodType<{ answer: string; options: string[] }>,
>(
  schema: T,
) =>
  schema
    .refine((g) => g.options.includes(g.answer), {
      message: "answer must be one of the options",
      path: ["answer"],
    })
    .refine((g) => new Set(g.options).size === g.options.length, {
      message: "options must be different",
      path: ["options"],
    });

export const gapPromptSchema = checkOptions(
  z.strictObject({
    ...gapFields,
    /** Base-language translation. */
    translation: text,
  }),
);

const languageInfoSchema = z.strictObject({
  /** Display name in the interface language, e.g. "Korean". */
  name: text,
  /** The language's name for itself, e.g. "한국어". Shown on the direction toggle. */
  nativeName: text,
  /** BCP-47 code, e.g. "ko". */
  code: text,
  dir: z.enum(["ltr", "rtl"]),
  /**
   * The script the language is typed in. Any script but "latin" needs a
   * keyboard of its own: an answer typed with none of its letters isn't sent,
   * and the first typing game shows how to add the keyboard.
   */
  script: z.enum(["latin", "hangul", "japanese", "han"]),
  /**
   * The keyboard's name in each phone's add-keyboard list, where it isn't
   * just `name`, e.g. "Japanese > Kana or Romaji" on an iPhone. Shown in the
   * one-time keyboard tip.
   */
  keyboards: z
    .strictObject({ iphone: text.optional(), android: text.optional() })
    .optional(),
  /**
   * CSS `word-break` for prompts in this language. Korean wants "keep-all"
   * (wrap at spaces); Japanese/Chinese want "normal". Defaults to "normal".
   */
  wordBreak: z.enum(["normal", "keep-all", "break-all"]).optional(),
  /**
   * Listening: device voices that speak this language well, best first:
   * Apple's ("Yuna"; its Premium and Enhanced versions count as it), Windows'
   * ("SunHi", inside "Microsoft SunHi Online (Natural) - Korean") and Google's.
   * A voice matches when its name contains `name`. Each word is said by the
   * best female or the best male one, at random. The game takes another voice
   * of the language when none is installed.
   */
  voices: z
    .array(z.strictObject({ name: text, gender: z.enum(["female", "male"]) }))
    .min(1)
    .optional(),
});

const flagColourSchema = z.strictObject({
  fill: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "fill must be a #RRGGBB colour"),
  rects: z
    .array(
      z.tuple([z.int(), z.int(), z.int(), z.int()]).refine(isOnFlagGrid, {
        message: `must have a size and lie on the ${FLAG_GRID.width} × ${FLAG_GRID.height} grid`,
      }),
    )
    .min(1),
});

const creditSchema = z.strictObject({
  name: text,
  author: text,
  url: z.url(),
  licence: text,
  /** How the source was used in this pack. */
  usage: text,
});

export const packMetaSchema = z.strictObject({
  id: text,
  /** Attribution for third-party data used in the pack. */
  credits: z.array(creditSchema).optional(),
  /** The language being learned. */
  target: languageInfoSchema,
  /** The language the learner already knows. */
  base: languageInfoSchema,
  /**
   * The language step's flag (`./flag.ts`): one entry per colour, its
   * rectangles as `[x, y, width, height]` on the 24 × 16 grid, drawn in order.
   * A language shows the flag of its best-known country.
   */
  flag: z.array(flagColourSchema).min(1),
  /**
   * System fonts, tried in turn, for the characters the words font (Jua,
   * `src/fonts/words.ts`) and the fill font lack, e.g. kanji: font names
   * only. Omit when Jua and the fill font draw everything.
   */
  fonts: z.strictObject({ system: z.array(text).min(1) }).optional(),
  /**
   * Numbers: the target language's words for plus and minus, as a sum is said
   * ("7 더하기 5"). A pack without them deals no SUM rounds.
   */
  numbers: z.strictObject({ plus: text, minus: text }).optional(),
  /**
   * Numbers: the ISO 4217 code of the money its PRICE rounds ask, the best-known
   * country's as for the flag. A pack without one deals no PRICE rounds.
   */
  currency: z.enum(["KRW", "JPY", "CNY", "EUR", "PLN"]).optional(),
  /**
   * Numbers: the counters its COUNT rounds say ("사과 3개"): each names a word
   * item and the counter said after its number, and `said` places the word
   * and the count in the pack's order ("{word} {count}", "{count}{word}").
   * A pack without them deals no COUNT rounds. Its checks beyond shape are
   * `counterProblems` in `../game/minigames/numbers/counters.ts`.
   */
  counters: z
    .strictObject({
      said: text,
      items: z.array(z.strictObject({ itemId: entryId, counter: text })).min(1),
    })
    .optional(),
});

const feedbackPhrasesSchema = z.strictObject({
  /** Shown on a right answer, e.g. "맞아요!". */
  correct: text,
  /** Shown on the comeback band, when an item last missed is answered right. */
  comeback: text.optional(),
  /** Shown on the stage-clear banner. */
  stageClear: text.optional(),
  /** Shown on the game-over banner. */
  gameOver: text.optional(),
});

export const matchingSettingsSchema = z
  .strictObject({
    /** Unicode normalisation form applied before comparison. Default "NFC". */
    normalization: z.enum(["NFC", "NFKC"]).optional(),
    /** Default true. */
    caseInsensitive: z.boolean().optional(),
    /** Strip combining accents (é → e). Default false. */
    ignoreDiacritics: z.boolean().optional(),
    /**
     * Letters typed as another spelling when diacritics are optional, keyed
     * by BCP-47 code of the answer language, e.g. { "pl": { "ł": "l" } } so
     * "chlopiec" matches "chłopiec", or { "de": { "ä": "ae" } } so "Maedchen"
     * matches "Mädchen". Folds before accents are stripped, so a folded
     * letter never falls back to its bare vowel; ignored unless
     * `ignoreDiacritics` is on. The upper case folds too.
     */
    foldLetters: z
      .record(z.string(), z.record(z.string().length(1), z.string().min(1)))
      .optional(),
    /** Ignore punctuation characters. Default false. */
    ignorePunctuation: z.boolean().optional(),
    /**
     * Leading words to ignore, keyed by BCP-47 code of the answer language,
     * e.g. { "en": ["a", "an", "the"] } so "a cat" matches "cat".
     */
    ignoreLeadingWords: z.record(z.string(), z.array(text)).optional(),
    /**
     * Leading words that mark a verb or adjective, keyed like
     * `ignoreLeadingWords`, e.g. { "en": ["to be", "to", "be"] } so "eat",
     * "to eat", "big" and "be big" all match. They are ignored when checking an
     * answer, but kept when grouping words by prompt, so the verb "to sleep"
     * and the noun "sleep" stay different prompts.
     */
    ignoreWordClassMarkers: z.record(z.string(), z.array(text)).optional(),
    /**
     * Leading words that join the next word with an apostrophe instead of a
     * space, keyed like `ignoreLeadingWords`, e.g. { "fr": ["l'"] } so "l'eau",
     * "leau" and "eau" all match "l'eau". Can't be combined with
     * `ignorePunctuation`, which would strip the apostrophe first.
     */
    ignoreElidedWords: z
      .record(z.string(), z.array(text.endsWith("'")))
      .optional(),
  })
  .refine((m) => !(m.ignorePunctuation && m.ignoreElidedWords), {
    message:
      "ignoreElidedWords can't be combined with ignorePunctuation, which strips the apostrophe first",
    path: ["ignoreElidedWords"],
  });

/** One pack's files, as the registry and the check script see them. */
export const languagePackSchema = z.strictObject({
  meta: packMetaSchema,
  words: z.array(wordItemSchema),
  grammar: z.array(grammarItemSchema),
  phrases: z.array(phraseItemSchema),
  gaps: z.array(gapPromptSchema),
  feedback: feedbackPhrasesSchema,
  matching: matchingSettingsSchema,
});

/** The pixel icons a scene can show; the apps draw each one. */
export const SCENE_ICONS = [
  "cup",
  "train",
  "apple",
  "bus",
  "bowl",
  "cross",
  "shirt",
  "envelope",
  "key",
  "ticket",
  "phone",
] as const;

/** One item a scene line uses, and the form it takes in the line when that isn't its target word ("주세요" for 주다). */
const sceneItemSchema = z.strictObject({
  id: entryId,
  form: text.optional(),
});

/**
 * One part of a scene line's breakdown (#783): a word or chunk as the line
 * says it, what it means there, and the grammar it shows. Its target side
 * first, its base side after: a shared course keeps one, its layers the
 * other (#402).
 */
const breakdownTarget = {
  /** The part as said in the line, e.g. "주세요". */
  text,
  /** The id of the pack's grammar point it uses, e.g. "grammar.counter-cups". */
  grammar: entryId.optional(),
};
const breakdownBase = {
  /** Its meaning in the base language, for this line only. */
  base: text,
  /** One short line on its grammar or usage. */
  note: text.optional(),
};

const lineTarget = {
  /** STAFF lines are heard; the player plays the YOU lines. */
  speaker: z.enum(["staff", "you"]),
  target: text,
  /** Other ways of typing a YOU line that are also right at Hard. */
  accepted: z.array(text).optional(),
  /**
   * The line split into word tiles by hand, for a line written
   * without spaces, as a gap prompt's `tiles` are: Easy's Sentence
   * building round deals these. `sceneProblems` checks they join
   * back into the line.
   */
  tiles: z.array(text).min(1).optional(),
  /** The pack items the line uses, in the order they appear. */
  items: z.array(sceneItemSchema),
};
const lineBase = { base: text };

const sceneTarget = {
  id: entryId,
  /** The scene's name in the target language, e.g. "카페에서". */
  target: text,
  icon: z.enum(SCENE_ICONS),
  /** A premium story (#1471, ADR 0040): locked for an account without premium. They come after the free ones. */
  premium: z.literal(true).optional(),
};
const sceneBase = {
  /** The scene's name in the base language, e.g. "At the café". */
  name: text,
};

/**
 * A pack's optional scenes (`scenes.json`, story mode, #594): short spoken
 * scenes played line by line. Its checks beyond shape are `sceneProblems` in
 * `../features/story/scenes.ts`.
 */
export const scenesSchema = z.array(
  z.strictObject({
    ...sceneTarget,
    ...sceneBase,
    lines: z
      .array(
        z.strictObject({
          ...lineTarget,
          ...lineBase,
          /** The line's parts in order, shown under it on LISTEN (#783). */
          breakdown: z
            .array(z.strictObject({ ...breakdownTarget, ...breakdownBase }))
            .min(1),
        }),
      )
      .min(1),
  }),
);

/**
 * A pack's optional made-up words (`madeUp.json`, #769): words that look like
 * the language's but aren't, mixed into the level check's bands. The checks
 * beyond shape are `madeUpProblems` in `./madeUp.ts`.
 */
export const madeUpSchema = z.array(text);

/**
 * A pack's optional word notes (`notes.json`): Stik's second sentence about a
 * word the player keeps missing. Server only, never in the pack shell; the
 * checks beyond shape are `noteProblems` in `./notes.ts`.
 */
export const wordNotesSchema = z.array(
  z.strictObject({ itemId: z.string(), note: z.string() }),
);

/*
 * A shared course (`<target>/`, e.g. `en/`, #402): one language's side of
 * every course that teaches it, with no base-language text. Each base
 * language adds a translation layer (`<target>-<base>/`), and the registry
 * joins the two into a pack (`./course.ts`).
 */

/** The shared course's `meta.json`: the language taught, its flag and Numbers' words. */
const courseMetaSchema = packMetaSchema.pick({
  target: true,
  flag: true,
  numbers: true,
  currency: true,
  counters: true,
});

export const courseSchema = z.strictObject({
  meta: courseMetaSchema,
  words: z.array(wordItemSchema.omit({ base: true })),
  grammar: z.array(grammarItemSchema.omit({ base: true })),
  phrases: z.array(phraseItemSchema.omit({ base: true })),
  gaps: z.array(checkOptions(z.strictObject(gapFields))),
  matching: matchingSettingsSchema,
});

export const courseScenesSchema = z.array(
  z.strictObject({
    ...sceneTarget,
    lines: z
      .array(
        z.strictObject({
          ...lineTarget,
          breakdown: z.array(z.strictObject(breakdownTarget)).min(1),
        }),
      )
      .min(1),
  }),
);

/** Base-language answers, the first the main one, as on a word or phrase. */
const answers = z.array(text).min(1);

/**
 * A translation layer: only what is in the base language, each file keyed by
 * the shared entry's id. Its `meta.json` names the pack, its base language
 * and the target language in it (`targetName`, the interface's name for it).
 * A scene's lines and their breakdown parts are in the shared course's order.
 */
export const layerSchema = z.strictObject({
  meta: packMetaSchema
    .pick({
      id: true,
      base: true,
      fonts: true,
      credits: true,
    })
    .extend({ targetName: text }),
  feedback: feedbackPhrasesSchema,
  words: z.record(entryId, answers),
  phrases: z.record(entryId, answers),
  grammar: z.record(entryId, text),
  gaps: z.record(entryId, text),
  scenes: z.record(
    entryId,
    z.strictObject({
      ...sceneBase,
      lines: z
        .array(
          z.strictObject({
            ...lineBase,
            breakdown: z.array(z.strictObject(breakdownBase)).min(1),
          }),
        )
        .min(1),
    }),
  ),
  /** How typed base-language answers are matched, where the shared course's settings don't cover them; joined over them. */
  matching: matchingSettingsSchema.optional(),
});

/**
 * A pack's optional script lesson letters (`script.json`, #995): the chart in
 * its order, each letter with its sound (the romanisation shown under it and
 * picked in the drill), the syllable the voice says for it (a lone letter
 * would be read out by its name) and its group, numbered from 1. A letter
 * with a `meaning` (a Chinese character, #1045) is drilled by its meaning
 * instead of its sound, and such a lesson has no chart strip. The checks
 * beyond shape are `scriptProblems` in `src/features/script/scriptLesson.ts`.
 */
export const scriptLettersSchema = z
  .array(
    z.strictObject({
      letter: text,
      sound: text,
      say: text,
      meaning: text.optional(),
      group: z.number().int().min(1),
    }),
  )
  .min(1);

/**
 * A pack's optional tones (`tones.json`, #1045), taught before its script
 * lesson's letters: each tone, tone 1 first, with the marks that write it in
 * a reading, an example syllable with its letter and meaning (said on tap)
 * and the pitch line drawn for it, as points in a 100 by 44 box, top down;
 * and the letters the tone drill plays. Those are the pack's tier-1 words of
 * one letter that a voice given the letter alone reads one way only (not 为,
 * wéi or wèi): the audio is the question. The checks beyond shape are
 * `toneProblems` in `src/features/script/tones.ts`. At most four tones: the
 * lesson draws four tone colours, on four-column rows.
 */
export const scriptTonesSchema = z.strictObject({
  tones: z
    .array(
      z.strictObject({
        marks: text,
        syllable: text,
        example: text,
        meaning: text,
        pitch: z
          .array(z.tuple([z.number(), z.number()]))
          .min(2)
          .max(4),
      }),
    )
    .min(2)
    .max(4),
  drill: z.array(text).min(1),
});
