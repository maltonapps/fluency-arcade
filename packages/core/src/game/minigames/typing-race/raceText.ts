/**
 * Typing race's text: the pieces a run deals (gap sentences with their gap
 * filled in, or word items where it has none) and their shuffled draw order. Plain functions
 * with no React; relative imports keep it loadable by `node --test`.
 */
import { DIFFICULTIES } from "../../../config/game.ts";
import { arcadeGaps } from "../../../features/arcade/arcadeWords.ts";
import { graphemes } from "../../../lib/graphemes.ts";
import { withoutClarifier } from "../../../lib/matching.ts";
import { drawOrder } from "../../../lib/random.ts";
import { askableGaps, askableWords } from "../../../packs/index.ts";
import type {
  GapPrompt,
  LanguagePack,
  WordItem,
} from "../../../packs/types.ts";
import type { Difficulty, MinigameOptions } from "../../types.ts";
import { fullSentence } from "../sentence-building/sentenceBuildingRounds.ts";
import { playedGrammar, sentencePool } from "../shared/grammarGaps.ts";

/** One dealt piece of text: a word item's target form (without its context), or a gap sentence filled in. */
export interface RacePiece {
  /** The item it counts under in word history. */
  itemId: string;
  /** The word's id, or the gap sentence's. */
  promptId: string;
  /** Its words as shown, split on spaces; a piece is finished with its last one. */
  words: string[];
  /** A sentence written without spaces: the words (its `tiles`) its one typed word counts as (#1375). */
  tiles?: string[];
  /** A sentence's meaning in the base language; absent for a word, whose meaning is its item's. */
  translation?: string;
}

/**
 * Text split into the words typed one by one. Any space splits, a no-break
 * one too (French's before ? and !), since a keyboard types it as Space.
 */
const typedWords = (text: string): string[] =>
  text.split(/\s+/u).filter(Boolean);

const wordPiece = (word: WordItem): RacePiece => ({
  itemId: word.id,
  promptId: word.id,
  words: typedWords(withoutClarifier(word.target)),
});

const gapPiece = (gap: GapPrompt): RacePiece => ({
  itemId: gap.tests,
  promptId: gap.id,
  words: typedWords(fullSentence(gap)),
  ...(gap.tiles && { tiles: gap.tiles }),
  translation: gap.translation,
});

/** A sentence's length as typed: its letters without its spaces, so Japanese and Chinese count like the rest. */
const typedLength = (gap: GapPrompt): number =>
  graphemes(fullSentence(gap).replace(/\s+/gu, "")).length;

/**
 * The difficulty's group (#1249): the pack's askable gap sentences split
 * into three equal groups by `typedLength`, EASY the shortest, NORMAL the
 * middle, HARD the longest. Ties go by id, so a group is the same every run.
 */
function lengthGroup(pack: LanguagePack, difficulty: Difficulty): GapPrompt[] {
  const byLength = askableGaps(pack)
    .map((gap) => ({ gap, length: typedLength(gap) }))
    .sort((a, b) => a.length - b.length || a.gap.id.localeCompare(b.gap.id));
  const third = DIFFICULTIES.indexOf(difficulty);
  const cut = (i: number) => Math.round((byLength.length * i) / 3);

  return byLength.slice(cut(third), cut(third + 1)).map((e) => e.gap);
}

/**
 * The gap sentences a run deals: a grammar point's with one (#1005), all
 * of them at any difficulty (`sentencePool`); else the difficulty's
 * `lengthGroup`, an arcade run's from it by the Wordbook (#1247).
 */
function raceGaps(
  pack: LanguagePack,
  opts: Pick<MinigameOptions, "difficulty" | "grammar" | "arcade">,
): GapPrompt[] {
  if (playedGrammar(pack, opts.grammar ?? null)) {
    return sentencePool(pack, opts);
  }

  const group = lengthGroup(pack, opts.difficulty);

  return opts.arcade ? arcadeGaps(pack, group, opts.arcade) : group;
}

/**
 * Everything the run can deal: its gap sentences (#1218, `raceGaps`). A
 * pack with no sentences deals every word instead, so a run never has
 * nothing to type (`hasContent` asks for words).
 */
export function racePool(
  pack: LanguagePack,
  opts: Pick<MinigameOptions, "difficulty" | "grammar" | "arcade">,
): RacePiece[] {
  const pool = raceGaps(pack, opts).map(gapPiece);

  return pool.length > 0 ? pool : askableWords(pack).map(wordPiece);
}

/** A run's draw order: shuffled, refilled endlessly, never the same piece twice in a row. */
export interface RaceDraw {
  next: () => RacePiece;
  /** Works these missed items (ids) in early from now on (ADR 0010). */
  workIn: (missedItemIds: readonly string[]) => void;
}

export function startRaceDraw(pool: readonly RacePiece[]): RaceDraw {
  const draw = drawOrder(pool);

  return {
    next: draw.next,
    workIn: (missedItemIds) => {
      const missed = new Set(missedItemIds);

      // Missed pieces come early in any order: Typing race has no due cards.
      draw.workIn((piece) => (missed.has(piece.itemId) ? 0 : undefined));
    },
  };
}

/** Pieces dealt from the draw until they hold at least `words` words. */
export function dealAhead(draw: RaceDraw, words: number): RacePiece[] {
  const pieces: RacePiece[] = [];
  let count = 0;

  while (count < words) {
    const piece = draw.next();

    pieces.push(piece);
    count += piece.words.length;
  }

  return pieces;
}
