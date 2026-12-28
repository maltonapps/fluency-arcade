"use server";

/*
 * The account reads a screen makes after the player acts, with no page
 * render to carry them: at a duel's start and game over, in the practice
 * chooser, on study mode's Anki export and STUDY, and the
 * word note game over's coach adds (pack content, for guests too). Every first-render read lives in
 * `src/server/data/` and comes from the page's Suspense hole instead. Each of
 * these is a public endpoint, so it reads the session itself and returns
 * only the caller's own data.
 */
import type { GameOverReads } from "@fluency-arcade/core/features/coach/gameOverReads";
import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import type { StudyCard } from "@fluency-arcade/core/features/study/flashcards";
import type { MissedLists } from "@fluency-arcade/core/features/study/missedLists";
import { LABELS } from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { GroupedEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import type { DueCard } from "@fluency-arcade/core/game/fsrs/dueCards";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { readGameOverReads } from "@fluency-arcade/server/features/coach/gameOverReads";
import { readDailyStatus } from "@fluency-arcade/server/features/daily/data/daily";
import { readDueCards } from "@fluency-arcade/server/features/study/data/due";
import { readMissedLists } from "@fluency-arcade/server/features/study/data/missed";
import { missedListsFor } from "@fluency-arcade/server/features/study/missedListsFor";
import { readStudyDeal } from "@fluency-arcade/server/features/study/studyDeal";
import { readWordbookGroups } from "@fluency-arcade/server/features/wordbook/wordbookGroups";

import { signedInUserId } from "./signedIn";

/**
 * Where the signed-in account stands today in this pack's daily challenge,
 * for a daily run's game over. Null for a guest, who has no streak (ADR 0008),
 * and for a pack that isn't one.
 */
export async function loadDaily(packId: unknown): Promise<DailyStatus | null> {
  const userId = await signedInUserId();

  if (!userId || !isPackId(packId)) {
    return null;
  }

  return readDailyStatus(userId, packId);
}

/**
 * The signed-in account's missed items for each prompt kind asked for: ids
 * whose last outcome in that kind wasn't right, for comebacks and practice.
 * One read for every kind, so the action queue isn't held up. Null for a guest.
 */
export async function loadMissedLists(
  packId: unknown,
  promptKinds: unknown,
): Promise<MissedLists | null> {
  const userId = await signedInUserId();

  if (!userId) {
    return null;
  }

  return missedListsFor(userId, packId, promptKinds, {
    isPackId,
    readMissedLists,
  });
}

/**
 * The signed-in account's due cards in this pack, most at risk first (#598),
 * for the draw order at a duel's start. Null for a guest, and empty for a
 * pack that isn't one.
 */
export async function loadDueCards(packId: unknown): Promise<DueCard[] | null> {
  const userId = await signedInUserId();

  if (!userId) {
    return null;
  }

  return isPackId(packId) ? readDueCards(userId, packId) : [];
}

/**
 * What the game over coach needs about the items missed in one game, in one
 * read so it lands in one go: the signed-in account's miss totals, and the
 * word notes for guests too. Null for a pack that isn't one or ids that
 * aren't a list of ids.
 */
export async function loadGameOverReads(
  packId: unknown,
  itemIds: unknown,
): Promise<GameOverReads | null> {
  return readGameOverReads(await signedInUserId(), packId, itemIds);
}

/**
 * Every item in the signed-in account's Wordbook for one pack, in group
 * order (`readWordbookGroups`), for the Anki export, which loads it only on
 * tap. Null for a guest or a pack the server doesn't know.
 */
export async function loadWordbookAll(
  packId: unknown,
): Promise<GroupedEntry[] | null> {
  const userId = await signedInUserId();

  if (!userId || !isPackId(packId)) {
    return null;
  }

  const { groups } = await readWordbookGroups(userId, packId);

  return LABELS.flatMap((label) => groups[label]);
}

/**
 * A flashcard session's cards for the signed-in account (`readStudyDeal`),
 * dealt when the player presses STUDY or STUDY MORE, after any session still
 * being sent is in. Null for a guest or a request that doesn't read.
 */
export async function loadStudyDeal(
  input: unknown,
): Promise<StudyCard[] | null> {
  const userId = await signedInUserId();

  return userId ? readStudyDeal(userId, input) : null;
}
