import { FLASHCARDS_ID } from "@fluency-arcade/core/config/game";
import {
  sessionScore,
  type StudyCard,
  type StudyRecordDirection,
  studyRecordOf,
  type StudySession,
} from "@fluency-arcade/core/features/study/flashcards";
import type {
  StudyDeck,
  StudyExercise,
} from "@fluency-arcade/core/features/study/studyExercises";
import {
  focusDeckFromJson,
  studyCardsFromJson,
  studyShelfFromJson,
} from "@fluency-arcade/core/features/study/studyJson";
import type { StudyDirection } from "@fluency-arcade/core/features/study/studyOptions";
import type {
  FocusSet,
  StudySet,
} from "@fluency-arcade/core/features/study/studySets";
import type { StudyShelf } from "@fluency-arcade/core/features/study/studyShelf";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import {
  studyAddress,
  studyDealAddress,
} from "@fluency-arcade/core/lib/apiAddresses";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";

import { api } from "@/features/account/api";
import { saveGame } from "@/features/duel/accountSaves";

import { studyShelfKey } from "./studyShelfKey";

/**
 * The account's study shelf in one pack (#780): every deck the options
 * board deals (DUE in each direction and BOTH, NEW WORDS at each
 * difficulty, LAST GAME and the Wordbook's), the cards due tomorrow and
 * the average answer time, the web's own read, and with `deck` FOCUS
 * TODAY's linked deck (#1213; null when the server sends none), kept apart
 * from the plain shelf. Read again once any game is kept (`saveGame`).
 */
export const studyShelfQuery = (packId: string, deck: FocusSet | null) =>
  queryOptions({
    queryKey: deck ? [...studyShelfKey(packId), deck] : studyShelfKey(packId),
    queryFn: async (): Promise<{
      shelf: StudyShelf;
      focusDeck: StudyDeck | null;
    }> => {
      const json: unknown = await (
        await api(studyAddress(packId, deck))
      ).json();
      const shelf = studyShelfFromJson(json);

      if (!shelf) {
        throw new Error("Not a study shelf");
      }

      return { shelf, focusDeck: focusDeckFromJson(json) };
    },
  });

/** What a session is dealt from (#1094): its study set, its TOPIC (#1245; left out, ALL), direction (BOTH for Flashcards), difficulty, exercise and size, SCENE's scene and MISSED's items (left out, LAST GAME's). */
export type Deal = {
  set: StudySet;
  topic?: Topic;
  direction: StudyDirection;
  difficulty: Difficulty;
  exercise: StudyExercise;
  size: number;
  sceneId?: string;
  missedIds?: readonly string[];
};

/**
 * A session's cards from one study set, dealt by the server as on the web
 * (`readStudyDeal`), each with the direction it is asked in. Rejects when
 * offline or refused.
 */
export async function dealStudy(
  packId: string,
  deal: Deal,
): Promise<StudyCard[]> {
  const response = await api(studyDealAddress(packId), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(deal),
  });
  const cards = studyCardsFromJson(await response.json());

  if (!cards) {
    throw new Error("Not study cards");
  }

  return cards;
}

/**
 * Sends a flashcard session to word history as a solo duel of
 * `flashcards` (`studyRecordOf`), the way every game is sent; it keeps no
 * best score and has no coach. Once kept, the shelf and the Wordbook are
 * read again so their counts are current. `player` is the account that
 * played it. Never rejects: answers whether it was sent.
 */
export async function saveStudy(
  queryClient: QueryClient,
  meta: { packId: string } & StudyRecordDirection,
  session: StudySession,
  endedAt: number,
  player: string | undefined,
): Promise<boolean> {
  return saveGame(
    queryClient,
    { packId: meta.packId, minigameId: FLASHCARDS_ID },
    {
      startedAt: session.startedAt,
      score: sessionScore(session),
      readFirst: [],
      offerBest: false,
      // The id keeps a session sent twice to one row.
      record: studyRecordOf(randomUUID(), meta, session, endedAt),
    },
    player,
  );
}
