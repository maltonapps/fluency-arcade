/**
 * Study sets (#764): the cards a flashcard session deals, as a list of pack
 * items. DUE is the account's due cards in one prompt kind (`dueIdsOf`);
 * NEW WORDS, MISSED, TROUBLE WORDS, LEARNING, JUST MET and SOLID are here; SCENE is a story
 * mode scene's words (`sceneWordIds`).
 */
import { MAX_TIER } from "../../config/game.ts";
import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import type { Difficulty, Reason } from "../../game/types.ts";
import { findItem, wordsUpToTier } from "../../packs/index.ts";
import type { LanguagePack } from "../../packs/types.ts";
import type { Label } from "../wordbook/itemLabel.ts";
import { troubleWords } from "../wordbook/troubleWords.ts";
import { groupByLabel, labelItems } from "../wordbook/wordbookLabels.ts";

/**
 * NEW WORDS: the pack's askable words in the difficulty's tiers that the
 * account never answered in any prompt kind (`answered`), in pack order.
 * Gap sentences are left out.
 */
export const newWordIds = (
  pack: LanguagePack,
  answered: ReadonlySet<string>,
  difficulty: Difficulty,
): string[] =>
  wordsUpToTier(pack, MAX_TIER[difficulty])
    .filter((w) => !answered.has(w.id))
    .map((w) => w.id);

/**
 * MISSED (#925): the items a run missed, as its game over hands them to
 * study mode, kept to what a flashcard shows (the pack's words and
 * phrases), each once, in the order first missed. A gap sentence's round
 * counts under the item it tests, so a missed sentence comes in as its
 * word; a grammar point or a Ticket office number has no card.
 */
export const missedStudyIds = (
  pack: LanguagePack,
  itemIds: readonly string[],
): string[] => [...new Set(itemIds)].filter((id) => hasCard(pack, id));

/**
 * LAST GAME (#1090): the items the account's last game missed (answered
 * wrong or timed out), as `missedStudyIds` keeps a game over's, from its
 * rounds in the order played.
 */
export const lastGameStudyIds = (
  pack: LanguagePack,
  rounds: readonly { itemId: string; outcome: Reason }[],
): string[] =>
  missedStudyIds(
    pack,
    rounds.filter((r) => r.outcome !== "correct").map((r) => r.itemId),
  );

/** Whether a flashcard can show the item: the pack's words and phrases. */
function hasCard(pack: LanguagePack, itemId: string) {
  const kind = findItem(pack, itemId)?.kind;

  return kind === "word" || kind === "phrase";
}

/**
 * TROUBLE WORDS (#778): every item the Wordbook calls a trouble word
 * (`troubleWords`, with no top-5 cap), worst first as the Progress page ranks
 * them, kept to what a flashcard shows. In every prompt kind, so either
 * direction deals them.
 */
export const troubleStudyIds = (
  pack: LanguagePack,
  rows: readonly AnswerRow[],
): string[] =>
  troubleWords(rows, Infinity)
    .map((t) => t.itemId)
    .filter((id) => hasCard(pack, id));

/**
 * LEARNING (#778): every item whose Wordbook label is LEARNING as of `now`,
 * soonest due first as the Wordbook orders them, kept to what a flashcard
 * shows.
 */
export const learningStudyIds = (
  pack: LanguagePack,
  rows: readonly AnswerRow[],
  now: Date,
): string[] => labelStudyIds(pack, rows, now, "learning");

/**
 * JUST MET (#1040): every item whose Wordbook label is NEW as of `now`
 * (answered once or twice), most recently answered first as the Wordbook
 * orders them, kept to what a flashcard shows.
 */
export const justMetStudyIds = (
  pack: LanguagePack,
  rows: readonly AnswerRow[],
  now: Date,
): string[] => labelStudyIds(pack, rows, now, "new");

/**
 * SOLID (#1040): every item whose Wordbook label is SOLID as of `now`, most
 * recently answered first as the Wordbook orders them, kept to what a
 * flashcard shows.
 */
export const solidStudyIds = (
  pack: LanguagePack,
  rows: readonly AnswerRow[],
  now: Date,
): string[] => labelStudyIds(pack, rows, now, "solid");

/** One Wordbook label's group, in its order, kept to what a flashcard shows. */
function labelStudyIds(
  pack: LanguagePack,
  rows: readonly AnswerRow[],
  now: Date,
  label: Label,
): string[] {
  return groupByLabel(labelItems(rows, now))
    [label].map((i) => i.itemId)
    .filter((id) => hasCard(pack, id));
}

/** The study shelf's own decks, in its order (#778, #1040). */
export const SHELF_SETS = [
  "due",
  "new",
  "trouble",
  "learning",
  "justMet",
  "solid",
] as const;

/** WEAK SPOTS' linked decks (#1212): MIXED UP's and RIGHT BUT SLOW's, opened by their STUDY at `?deck=mixed` and `?deck=slow`. */
export const FOCUS_SETS = ["mixed", "slow"] as const;
export type FocusSet = (typeof FOCUS_SETS)[number];

/** A study link's `deck` param read as WEAK SPOTS' deck it names; null for any other, or none. */
export const focusSetOfParam = (
  deck: string | string[] | undefined,
): FocusSet | null => FOCUS_SETS.find((s) => s === deck) ?? null;

/** The study sets the study screen shows as decks, in its order: the shelf's own, then the linked deck's (a link's SCENE or MISSED, or WEAK SPOTS', `FOCUS_SETS`). */
export const STUDY_SETS = [
  ...SHELF_SETS,
  "scene",
  "missed",
  ...FOCUS_SETS,
] as const;
export type StudySet = (typeof STUDY_SETS)[number];
