import { STORY_GAME_IDS, WORDBIES_ID } from "@fluency-arcade/core/config/game";
import {
  type GameOverReads,
  isGameOverReads,
} from "@fluency-arcade/core/features/coach/gameOverReads";
import { duelRecordOf } from "@fluency-arcade/core/features/duel/duelRecord";
import { duelSave } from "@fluency-arcade/core/features/duel/duelSave";
import type { GameToSave } from "@fluency-arcade/core/features/duel/gameSave";
import type { lessonRecordOf } from "@fluency-arcade/core/features/lessons/lessonRecord";
import type { knownRecordOf } from "@fluency-arcade/core/features/level-check/topicCheck";
import { storyRecordOf } from "@fluency-arcade/core/features/story/storyRecord";
import type { StoryDifficulty } from "@fluency-arcade/core/features/story/storyRounds";
import type { studyRecordOf } from "@fluency-arcade/core/features/study/flashcards";
import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import {
  wordbiesOffersBest,
  wordbiesRecord,
} from "@fluency-arcade/core/features/wordbies/wordbiesRecord";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import {
  keepsHistory,
  type MinigameId,
} from "@fluency-arcade/core/game/minigames/shared/ids";
import {
  raceScore,
  type RaceState,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import { raceRecord } from "@fluency-arcade/core/game/minigames/typing-race/raceRecord";
import { raceSave } from "@fluency-arcade/core/game/minigames/typing-race/raceSave";
import type { AnswerBy, Direction } from "@fluency-arcade/core/game/types";
import {
  type QueryClient,
  queryOptions,
  skipToken,
} from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";

import { api } from "@/features/account/api";
import { dailyQuery } from "@/features/daily/dailyStatus";
import { storyQuery } from "@/features/story/storyQueries";
import { studyShelfKey } from "@/features/study/studyShelfKey";
import { trainingKey } from "@/features/training/trainingQueries";
import { wordbookQuery } from "@/features/wordbook/wordbookQueries";

import { readDuelReadsAgain } from "./duelReads";
import { runSave } from "./runSave";

/** Which account's game this is: the pack, the minigame, the direction it asked in, for a daily challenge the UTC day of its set, for a daily training's set that training's day and the set's place in it, and for Dance-off how its difficulty has it answered. */
export type DuelMeta = {
  packId: string;
  minigameId: MinigameId;
  direction: Direction | null;
  daily?: { day: string };
  training?: { day: string; set: number };
  answerBy?: AnswerBy;
};

const bestPath = (packId: string, minigameId: string) =>
  `/api/packs/${encodeURIComponent(packId)}/bests/${encodeURIComponent(minigameId)}`;

/**
 * The account's best score in one minigame of a pack, 0 with none yet, as
 * it was when the app first asked.
 */
export const bestQuery = (packId: string, minigameId: string) =>
  queryOptions({
    queryKey: ["best", packId, minigameId],
    queryFn: async ({ client, queryKey }): Promise<number> => {
      const response = await api(bestPath(packId, minigameId));
      const body: unknown = await response.json();

      if (
        body === null ||
        typeof body !== "object" ||
        !("best" in body) ||
        typeof body.best !== "number"
      ) {
        throw new Error("Not a best score");
      }

      // A best saved while this was on its way is the newer one (OFFLINE PLAY reads it again).
      return Math.max(client.getQueryData<number>(queryKey) ?? 0, body.best);
    },
    // Read once: the app raises it itself when it saves a new best, so an
    // older read never replaces a best just saved. Signing out clears it, and
    // one OFFLINE PLAY restored is read again (`savedProgress`).
    staleTime: Infinity,
  });

/** Each round of a duel as game over's coach reads it: its item and whether it was right. */
export const coachRounds = (state: Pick<DuelState, "rounds">) =>
  state.rounds.map((r) => ({
    itemId: r.round.itemId,
    right: r.reason === "correct",
  }));

const NO_READS: GameOverReads = { totals: null, notes: {} };

/**
 * The account's misses before one game (`game`, its `startedAt`) and the
 * word notes of the items it missed, in one read. `sendGame` waits for it
 * before it sends the game, so the totals never include the game; never read
 * again (no stale time, no retry) for the same reason. An empty `missed`
 * skips it: a game with no miss.
 */
export const gameOverReadsQuery = (
  packId: string,
  missed: readonly string[],
  game: number,
) =>
  queryOptions({
    queryKey: ["gameOverReads", packId, game, missed],
    queryFn:
      missed.length > 0
        ? async (): Promise<GameOverReads> => {
            try {
              const query = missed
                .map((id) => `item=${encodeURIComponent(id)}`)
                .join("&");
              const response = await api(
                `/api/packs/${encodeURIComponent(packId)}/game-over?${query}`,
              );
              const body: unknown = await response.json();

              return isGameOverReads(body) ? body : NO_READS;
            } catch {
              // Offline: every miss counts as new, and the tip goes without its note.
              return NO_READS;
            }
          }
        : skipToken,
    staleTime: Infinity,
    retry: false,
    // With no connection it answers at once with no reads, not paused until there is one: the save waits for it.
    networkMode: "always",
  });

/**
 * One game an app sends to word history: when it started (the coach's reads
 * are keyed by it), its score, what `duelSave` or `raceSave` says to do
 * around the send, and the record itself.
 */
type GameSave = {
  startedAt: number;
  score: number;
  readFirst: readonly string[];
  offerBest: boolean;
  /** Null for a game that keeps no word history (Ticket office, an Avalanche run with no whole sentence): only its best is sent. */
  record:
    | ReturnType<typeof duelRecordOf>
    | ReturnType<typeof raceRecord>
    | ReturnType<typeof storyRecordOf>
    | ReturnType<typeof studyRecordOf>
    | ReturnType<typeof knownRecordOf>
    | ReturnType<typeof lessonRecordOf>
    | null;
};

/** Which game a save is of, and what else it moves: a daily challenge's streak, a training's sets, a story's cleared scenes. */
type SaveMeta = Pick<DuelMeta, "packId" | "daily" | "training"> & {
  minigameId: string;
  story?: true;
};

/**
 * Send the account's finished or abandoned game to its word history,
 * in one write (ADR 0008), and a finished one's score as its best when it may
 * be one (the server keeps the higher). A daily challenge's status is read
 * again once its run is in, so its streak is the new one, and a story game's
 * cleared scenes so a cleared scene shows. Sent again after a failure, the
 * record's id keeps it to one. Never rejects: answers whether all of it was saved.
 */
async function sendGame(
  queryClient: QueryClient,
  meta: SaveMeta,
  game: GameSave,
): Promise<boolean> {
  const { readFirst, offerBest, score } = game;

  try {
    if (readFirst.length > 0) {
      // Game over's coach reads the misses before this game is among them.
      await queryClient.query(
        gameOverReadsQuery(meta.packId, readFirst, game.startedAt),
      );
    }

    if (game.record) {
      await api("/api/duels", {
        method: "POST",
        body: JSON.stringify(game.record),
      });
    }

    if (offerBest) {
      const { packId, minigameId } = meta;

      await api(bestPath(packId, minigameId), {
        method: "PUT",
        body: JSON.stringify({ score }),
      });
      queryClient.setQueryData(bestQuery(packId, minigameId).queryKey, (best) =>
        Math.max(best ?? 0, score),
      );
    }

    if (meta.daily) {
      await queryClient.invalidateQueries({
        queryKey: dailyQuery(meta.packId).queryKey,
      });
    }

    if (meta.story) {
      await queryClient.invalidateQueries({
        queryKey: storyQuery(meta.packId).queryKey,
      });
    }

    return true;
  } catch {
    // Offline or signed out elsewhere: game over says the game wasn't saved, with TRY AGAIN.
    return false;
  }
}

/** Reads again what a saved game changes: the account's due cards and missed lists, the study shelf, and the Wordbook. */
async function readAgain(queryClient: QueryClient, packId: string) {
  await readDuelReadsAgain(queryClient, packId);
  // Every game changes the study shelf's decks, and a drill is played over
  // the shelf it came from (#883): read them again for the shelf BACK returns to.
  await queryClient.invalidateQueries({ queryKey: studyShelfKey(packId) });
  // The Wordbook and the gallery stay mounted under a game (#1455).
  await queryClient.invalidateQueries(wordbookQuery(packId));
}

/** `sendGame`, then what it changes read again, for a game with no game over (a flashcard session, a lesson's drill). */
export async function saveGame(
  queryClient: QueryClient,
  meta: SaveMeta,
  game: GameSave,
): Promise<boolean> {
  const saved = await sendGame(queryClient, meta, game);

  if (saved) {
    await readAgain(queryClient, meta.packId);
  }

  return saved;
}

/** A game as its game over saves it (`gameSaver`): told as soon as it is saved, the reads after. */
const toSave = (
  queryClient: QueryClient,
  meta: SaveMeta,
  game: GameSave,
): GameToSave => ({
  startedAt: game.startedAt,
  best: game.offerBest ? game.score : null,
  send: () => sendGame(queryClient, meta, game),
  after: async (saved) => {
    if (saved) {
      if (meta.training) {
        // The hub's card and the start screen: nothing waits for them.
        void queryClient.invalidateQueries({
          queryKey: trainingKey(meta.packId),
        });
      }

      await readAgain(queryClient, meta.packId);
    }
  },
});

/**
 * The account's finished or abandoned solo duel, sent as `sendGame` says.
 * Ticket office's number prompts aren't pack items: only its best is sent,
 * as on the web.
 */
export const duelToSave = (
  queryClient: QueryClient,
  meta: DuelMeta,
  state: DuelState,
  endedAt: number,
) => {
  const save = duelSave(state);

  return toSave(
    queryClient,
    meta,
    keepsHistory(meta.minigameId)
      ? {
          ...save,
          startedAt: state.startedAt,
          score: state.score,
          // The id keeps a duel sent twice to one row.
          record: duelRecordOf(randomUUID(), meta, state, endedAt),
        }
      : {
          readFirst: [],
          offerBest: save.offerBest,
          startedAt: state.startedAt,
          score: state.score,
          record: null,
        },
  );
};

/**
 * The account's finished or abandoned Typing race run, scored by its WPM.
 * One caught before its first whole sentence has no rounds: only its best is
 * sent (#1383).
 */
export const raceToSave = (
  queryClient: QueryClient,
  packId: string,
  state: RaceState,
  endedAt: number,
) => {
  const { hasRounds, ...save } = raceSave(state);

  return toSave(
    queryClient,
    { packId, minigameId: "typing-race" },
    {
      ...save,
      startedAt: state.startedAt,
      score: raceScore(state).wpm,
      record: hasRounds
        ? raceRecord(randomUUID(), packId, state, endedAt)
        : null,
    },
  );
};

/**
 * The account's finished or abandoned Wordbies run: its rounds as a
 * Word Strike duel in its direction (`wordbiesRecord`), and its score as
 * the best under Wordbies' own id when it may be one. No coach reads first:
 * Wordbies' game over has none.
 */
export const wordbiesToSave = (
  queryClient: QueryClient,
  packId: string,
  direction: Direction,
  state: WordbiesState,
  endedAt: number,
) =>
  toSave(
    queryClient,
    { packId, minigameId: WORDBIES_ID },
    {
      startedAt: state.startedAt,
      score: state.score,
      readFirst: [],
      offerBest: wordbiesOffersBest(state),
      record: wordbiesRecord(randomUUID(), packId, direction, state, endedAt),
    },
  );

/**
 * The account's finished or abandoned arcade run that plays by the duel's
 * rules but isn't a minigame (Red pen, Road signs): `recordOf` makes its
 * record for word history, and its score goes as the best under the game's own id (`gameId`)
 * when it may be one.
 */
export const runToSave = (
  queryClient: QueryClient,
  { packId, gameId }: { packId: string; gameId: string },
  state: DuelState,
  recordOf: (id: string) => ReturnType<typeof duelRecordOf>,
) =>
  toSave(
    queryClient,
    { packId, minigameId: gameId },
    runSave(state, recordOf(randomUUID())),
  );

/**
 * The account's finished or abandoned story game (#594) of a scene at a
 * difficulty, as a story duel (`storyRecordOf`). It keeps no best score,
 * and its game over has no coach, so nothing is read first.
 */
export const storyToSave = (
  queryClient: QueryClient,
  meta: { packId: string; sceneId: string; difficulty: StoryDifficulty },
  state: DuelState,
  endedAt: number,
) =>
  toSave(
    queryClient,
    {
      packId: meta.packId,
      minigameId: STORY_GAME_IDS[meta.difficulty],
      story: true,
    },
    {
      startedAt: state.startedAt,
      score: state.score,
      readFirst: [],
      offerBest: false,
      record: storyRecordOf(randomUUID(), meta, state, endedAt),
    },
  );
