import type { MatchingSettings } from "../packs/types.ts";

const PUNCTUATION = /[\p{P}\p{S}]/gu;
const COMBINING = /\p{M}/gu;
/** Curly and modifier-letter apostrophes, which phone keyboards type, count as straight ones. */
const APOSTROPHES = /[\u2019\u02BC]/g;
/** A clarifier in an accepted answer, " (an item)" in "to lose (an item)". */
const CLARIFIER = /\s*\([^)]*\)/g;

/** The pack's setting for `lang`, falling back from "en-GB" to "en". */
function forLang<T>(
  byLang: Partial<Record<string, T>> | undefined,
  lang: string,
): T | undefined {
  return byLang?.[lang] ?? byLang?.[lang.split("-")[0]];
}

/** The pack's word list for `lang`, empty if it has none. */
function listFor(
  lists: Partial<Record<string, string[]>> | undefined,
  lang: string,
): readonly string[] {
  return forLang(lists, lang) ?? [];
}

/**
 * Each letter in the pack's `foldLetters` for `lang`, either case, typed as
 * its plain spelling ("ł" as "l", "ä" as "ae"). Folds composed (NFC) text,
 * so "ä" is still one letter whether it was typed composed or decomposed.
 */
function foldLetters(s: string, settings: MatchingSettings, lang: string) {
  let folded = s.normalize("NFC");

  for (const [from, to] of Object.entries(
    forLang(settings.foldLetters, lang) ?? {},
  )) {
    const letter = from.normalize("NFC");

    folded = folded
      .replaceAll(letter, to)
      .replaceAll(letter.toUpperCase(), to.toUpperCase());
  }

  return folded;
}

/** Drops the first of `words` (longest first, so "to be" wins over "to") that starts `s`, if anything is left after it. */
function stripLeading(
  s: string,
  words: readonly string[],
  form: string,
): string {
  const candidates = words
    .map((w) => w.normalize(form).toLowerCase())
    .sort((a, b) => b.length - a.length);

  for (const w of candidates) {
    if (s.startsWith(w + " ") && s.length > w.length + 1) {
      return s.slice(w.length + 1);
    }
  }

  return s;
}

/** Splits the first of `words` ("l'") off the start of `s` ("l'eau"), if anything is left after it. */
function splitElided(
  s: string,
  words: readonly string[],
  form: string,
): [string, string] | null {
  for (const w of words.map((w) => w.normalize(form).toLowerCase())) {
    if (s.startsWith(w) && s.length > w.length) {
      return [w, s.slice(w.length).trimStart()];
    }
  }

  return null;
}

/** `text` with every curly or modifier-letter apostrophe typed as the straight one. */
export function straightApostrophes(text: string): string {
  return text.replace(APOSTROPHES, "'");
}

/** Unicode form, diacritics, punctuation, case and spacing, as the pack sets them. */
function clean(raw: string, settings: MatchingSettings, lang: string): string {
  const form = settings.normalization ?? "NFC";
  let s = straightApostrophes(raw.normalize(form)).trim();

  if (settings.ignoreDiacritics) {
    // Fold the pack's letters first, while "ä" is still "ä" and not "a", then
    // decompose, drop combining marks, recompose. Hangul jamo are letters,
    // not marks, so this is safe for Korean too.
    s = foldLetters(s, settings, lang)
      .normalize("NFD")
      .replace(COMBINING, "")
      .normalize(form);
  }

  if (settings.ignorePunctuation) {
    s = s.replace(PUNCTUATION, "");
  }

  if (settings.caseInsensitive ?? true) {
    // Not `toLocaleLowerCase(lang)`: about 1 ms a call on Android's Hermes,
    // which held GO for seconds (#1116), and the same for every pack's
    // languages (matching.test.mts).
    s = s.toLowerCase();
  }

  return s.replace(/\s+/g, " ").trim();
}

/** An answer normalised, and the elided word split off its start if it had one. */
function normalizeParts(
  raw: string,
  settings: MatchingSettings,
  lang: string,
  keepWordClassMarkers: boolean,
): { elided: string | null; rest: string } {
  const form = settings.normalization ?? "NFC";
  let s = clean(raw, settings, lang);

  if (!keepWordClassMarkers) {
    s = stripLeading(s, listFor(settings.ignoreWordClassMarkers, lang), form);
  }

  s = stripLeading(s, listFor(settings.ignoreLeadingWords, lang), form);
  const split = splitElided(s, listFor(settings.ignoreElidedWords, lang), form);

  return split
    ? { elided: split[0], rest: split[1] }
    : { elided: null, rest: s };
}

/** A meaning without its clarifier: "to lose (an item)" is "to lose". */
export function withoutClarifier(text: string): string {
  return text.replace(CLARIFIER, "").trim();
}

/** A meaning parted from the clarifier it ends with, for a screen that sets the two apart: "ticket (for a flight)" is "ticket" and "(for a flight)". */
export function splitTrailingClarifier(text: string): {
  meaning: string;
  clarifier: string;
} {
  const [, meaning, clarifier] = /^(.*\S)\s*(\([^)]*\))$/.exec(text) ?? [];

  return clarifier ? { meaning, clarifier } : { meaning: text, clarifier: "" };
}

/**
 * A form as it is said on its own, in lower case: its clarifier, a leading
 * word the pack ignores ("el agua") and an elided one ("l'été") dropped,
 * accents kept. Word-class markers stay: they are part of what is said.
 */
export function bareForm(
  raw: string,
  settings: MatchingSettings,
  lang: string,
): string {
  const form = settings.normalization ?? "NFC";
  const s = straightApostrophes(withoutClarifier(raw).normalize(form))
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  const led = stripLeading(s, listFor(settings.ignoreLeadingWords, lang), form);
  const split = splitElided(
    led,
    listFor(settings.ignoreElidedWords, lang),
    form,
  );

  return split ? split[1] : led;
}

/**
 * The meaning normalised apart from its clarifier, which is only cleaned and
 * joined back on, so a word-class marker or article never swallows it:
 * "to be (a state)" is "be (a state)", never "(a state)".
 */
function splitClarifier(raw: string, settings: MatchingSettings, lang: string) {
  const clarifier = clean(
    (raw.match(CLARIFIER) ?? []).join(" "),
    settings,
    lang,
  );

  return {
    plain: withoutClarifier(raw),
    suffix: clarifier ? ` ${clarifier}` : "",
  };
}

/**
 * Normalise one string according to the pack's matching settings.
 * `keepWordClassMarkers` keeps "to" in "to sleep", for grouping words by
 * prompt rather than checking an answer.
 */
export function normalizeAnswer(
  raw: string,
  settings: MatchingSettings,
  lang: string,
  { keepWordClassMarkers = false }: { keepWordClassMarkers?: boolean } = {},
): string {
  return normalizeParts(raw, settings, lang, keepWordClassMarkers).rest;
}

/**
 * The normalised forms that match one accepted answer: the answer itself and,
 * if it starts with an elided word, that word joined on without its
 * apostrophe ("l'eau" also matches "leau"). A clarifier is optional, so
 * "to lose (an item)" also matches "lose".
 */
function acceptedForms(
  answer: string,
  settings: MatchingSettings,
  lang: string,
): string[] {
  const { plain, suffix } = splitClarifier(answer, settings, lang);
  const { elided, rest } = normalizeParts(plain, settings, lang, false);
  const forms = elided ? [rest, elided.replace("'", "") + rest] : [rest];

  return suffix ? [...forms, ...forms.map((f) => f + suffix)] : forms;
}

/**
 * Every normalised form an accepted answer matches (`acceptedForms`), so a
 * caller can key a map by what the game accepts and look a given answer up
 * with `givenKey` (MIXED UP, #1212).
 */
export function acceptedKeys(
  accepted: readonly string[],
  settings: MatchingSettings,
  lang: string,
): string[] {
  return accepted.flatMap((a) => acceptedForms(a, settings, lang));
}

/** A given answer as `acceptedKeys` writes the forms it matches; null for one that normalises to nothing. */
export function givenKey(
  input: string,
  settings: MatchingSettings,
  lang: string,
): string | null {
  const { plain, suffix } = splitClarifier(input, settings, lang);
  const given = normalizeAnswer(plain, settings, lang);

  return given ? given + suffix : null;
}

/** Strict right/wrong check: no partial credit. */
export function isAcceptedAnswer(
  input: string,
  accepted: readonly string[],
  settings: MatchingSettings,
  lang: string,
): boolean {
  const given = givenKey(input, settings, lang);

  return (
    given !== null && acceptedKeys(accepted, settings, lang).includes(given)
  );
}
