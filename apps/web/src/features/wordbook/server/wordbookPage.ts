import {
  type BookKind,
  cutToKind,
  type KindBook,
  kindOfItem,
} from "@fluency-arcade/core/features/wordbook/bookKinds";
import type { Shown } from "@fluency-arcade/core/features/wordbook/wordbook";
import { findItem, isPackId, loadPack } from "@fluency-arcade/core/packs/index";
import { cacheLife, cacheTag } from "next/cache";

import { currentUserId } from "../../../server/auth";
import { readWordbookBoards } from "./wordbookBoards";
import { readWordbookGroups } from "./wordbookGroups";

import "server-only";

/** The tag on every Wordbook page; a duel recorded updates it. */
export const WORDBOOK_TAG = "wordbook";

/**
 * The signed-in account's Wordbook in one pack for the `/wordbook` page,
 * each group cut to its `shown` rows of the chosen kind (or with "all",
 * whole, both kinds), counted over every item for the boards. Null for a
 * guest or a pack the server doesn't know.
 * Private: it reads the session, so it is never kept in a shared server cache,
 * only by this browser's router for a few minutes. Updating `WORDBOOK_TAG` from
 * a server action (a duel recorded) clears the browser's copy.
 */
export async function loadWordbookGroups(
  packId: string,
  shown: Shown | "all",
  kind: BookKind,
): Promise<KindBook | null> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  const userId = await currentUserId();

  if (!userId || !isPackId(packId)) {
    return null;
  }

  const [book, pack] = await Promise.all([
    readWordbookGroups(userId, packId),
    loadPack(packId),
  ]);

  return cutToKind(
    book,
    kind,
    (itemId) => kindOfItem(findItem(pack, itemId)),
    shown,
  );
}

/**
 * The signed-in account's PROGRESS and the findings in one pack, for the
 * `/wordbook` page, kept like `loadWordbookGroups`. Null for a guest or a
 * pack the server doesn't know.
 */
export async function loadWordbookBoards(packId: string) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  const userId = await currentUserId();

  return userId && isPackId(packId) ? readWordbookBoards(userId, packId) : null;
}
