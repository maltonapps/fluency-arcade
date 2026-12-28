import { listPacks } from "@fluency-arcade/core/packs/index";
import { sql } from "drizzle-orm";

import { getDb } from "../../../server/db";
import { bestScore } from "../../../server/schema";

/** One best score kept in an account. */
type BestEntry = { packId: string; minigameId: string; score: number };

const MAX_SCORE = 10_000_000;
const ID = /^[a-z0-9-]{1,40}$/;

function isBestEntry(e: unknown): e is BestEntry {
  if (!e || typeof e !== "object") {
    return false;
  }

  const { packId, minigameId, score } = e as Record<string, unknown>;

  return (
    typeof packId === "string" &&
    listPacks().some((p) => p.id === packId) &&
    typeof minigameId === "string" &&
    ID.test(minigameId) &&
    Number.isInteger(score) &&
    (score as number) > 0 &&
    (score as number) <= MAX_SCORE
  );
}

/** Upsert a score, keeping whichever is higher: a new best the player just reached. */
async function keepHigher(userId: string, entry: BestEntry) {
  await getDb()
    .insert(bestScore)
    .values({ userId, ...entry })
    .onConflictDoUpdate({
      target: [bestScore.userId, bestScore.packId, bestScore.minigameId],
      set: {
        score: sql`greatest(${bestScore.score}, excluded.score)`,
        updatedAt: new Date(),
      },
    });
}

/**
 * Save a best score to an account, keeping whichever is higher: the one write
 * behind the web's server action and the mobile app's route. False for an
 * entry that isn't a best score, which isn't saved.
 */
export async function writeBest(
  userId: string,
  entry: unknown,
): Promise<boolean> {
  if (!isBestEntry(entry)) {
    return false;
  }

  await keepHigher(userId, entry);

  return true;
}
