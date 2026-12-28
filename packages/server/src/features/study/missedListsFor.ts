import {
  type MissedLists,
  missedListsOf,
} from "@fluency-arcade/core/features/study/missedLists";
import { MISSED_KINDS } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import type { PromptKind } from "@fluency-arcade/core/game/types";
import { z } from "zod";

const kindsSchema = z
  .array(z.enum(MISSED_KINDS))
  .min(1)
  .max(MISSED_KINDS.length);

/**
 * An account's missed lists for the prompt kinds a caller asked for, checked
 * as the caller sent them: none for kinds that aren't a list of prompt kinds,
 * and an empty list per kind for a pack that isn't one. The web's
 * `loadMissedLists` and the app's missed lists route both answer through it.
 */
export async function missedListsFor(
  userId: string,
  packId: unknown,
  promptKinds: unknown,
  deps: {
    isPackId: (id: unknown) => boolean;
    readMissedLists: (
      userId: string,
      packId: string,
      kinds: readonly PromptKind[],
    ) => Promise<MissedLists>;
  },
): Promise<MissedLists> {
  const kinds = kindsSchema.safeParse(promptKinds);

  if (!kinds.success) {
    return {};
  }

  // Not a pack: nothing missed in it.
  if (typeof packId !== "string" || !deps.isPackId(packId)) {
    return missedListsOf(kinds.data, []);
  }

  return deps.readMissedLists(userId, packId, kinds.data);
}
