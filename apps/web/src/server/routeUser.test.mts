/**
 * Every API route asks who is signed in of its own request, so one player
 * can never get another's data (#1518).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { bestGet, bestPut } from "../features/account/server/bestRoute.ts";
import { playerLangPost } from "../features/account/server/playerLangRoute.ts";
import { usernamePost } from "../features/account/server/usernameRoute.ts";
import { gameOverGet } from "../features/coach/server/gameOverGet.ts";
import { dailyGet } from "../features/daily/server/dailyGet.ts";
import { duelsGet } from "../features/duel/server/duelsGet.ts";
import { duelsPost } from "../features/duel/server/duelsPost.ts";
import {
  lessonsGet,
  lessonsPost,
} from "../features/lessons/server/lessonsRoute.ts";
import { premiumGet } from "../features/premium/server/premiumGet.ts";
import {
  breakdownGet,
  progressGet,
} from "../features/progress-page/server/progressGet.ts";
import { storyGet } from "../features/story/server/storyGet.ts";
import { dueGet } from "../features/study/server/dueGet.ts";
import { missedGet } from "../features/study/server/missedGet.ts";
import { studyDealPost } from "../features/study/server/studyDealPost.ts";
import { studyShelfGet } from "../features/study/server/studyShelfGet.ts";
import {
  trainingGet,
  trainingPost,
  trainingTodayGet,
} from "../features/training/server/trainingRoutes.ts";
import { wordbookGet } from "../features/wordbook/server/wordbookGet.ts";
import { wordStatsGet } from "../features/wordbook/server/wordStatsGet.ts";

const isPackId = () => true;
const onSale = () => true;
const never = () => assert.fail("nothing is read or written for a guest");

type Asked = { currentUserId: (request: Request) => Promise<string | null> };
type Handler = (
  request: Request,
  ctx: {
    params: Promise<{ packId: string; minigameId: string; itemId: string }>;
  },
) => Promise<Response>;

/** Each route's handler, built on `asked` for the session. */
const ROUTES: Record<string, (asked: Asked) => Handler> = {
  bestGet: (a) => bestGet({ ...a, isPackId, readBests: never }),
  bestPut: (a) => bestPut({ ...a, writeBest: never }),
  playerLangPost: (a) => playerLangPost({ ...a, changePlayerLang: never }),
  usernamePost: (a) => usernamePost({ ...a, changeUsername: never }),
  gameOverGet: (a) => gameOverGet({ ...a, readGameOverReads: never }),
  dailyGet: (a) => dailyGet({ ...a, isPackId, readDailyStatus: never }),
  duelsGet: (a) => duelsGet({ ...a, hasPlayed: never }),
  duelsPost: (a) => duelsPost({ ...a, writeDuel: never }),
  lessonsGet: (a) => lessonsGet({ ...a, isPackId, readLessonsDone: never }),
  lessonsPost: (a) => lessonsPost({ ...a, isPackId, writeLessonsDone: never }),
  premiumGet: (a) => premiumGet({ ...a, readPremium: never }),
  progressGet: (a) =>
    progressGet({ ...a, readStatsLock: never, readAppProgress: never }),
  breakdownGet: (a) =>
    breakdownGet({ ...a, readStatsLock: never, readAppBreakdown: never }),
  storyGet: (a) => storyGet({ ...a, isPackId, readStory: never }),
  dueGet: (a) => dueGet({ ...a, isPackId, readDueCards: never }),
  missedGet: (a) => missedGet({ ...a, isPackId, readMissedLists: never }),
  studyDealPost: (a) => studyDealPost({ ...a, readStudyDeal: never }),
  studyShelfGet: (a) =>
    studyShelfGet({ ...a, readStudyShelf: never, readFocusDeck: never }),
  trainingGet: (a) => trainingGet({ ...a, onSale, read: never }),
  trainingPost: (a) => trainingPost({ ...a, onSale, start: never }),
  trainingTodayGet: (a) => trainingTodayGet({ ...a, onSale, read: never }),
  wordbookGet: (a) =>
    wordbookGet({ ...a, readStatsLock: never, readAppWordbook: never }),
  wordStatsGet: (a) =>
    wordStatsGet({ ...a, readStatsLock: never, loadWordbookItem: never }),
};

describe("every API route", () => {
  for (const [name, route] of Object.entries(ROUTES)) {
    it(`${name} asks who is signed in of its own request`, async () => {
      const asked: Request[] = [];
      const handler = route({
        currentUserId: (request) => {
          asked.push(request);

          return Promise.resolve(null);
        },
      });
      const request = new Request("http://localhost/api");
      const params = { packId: "es-en", minigameId: "words", itemId: "w1" };
      const res = await handler(request, { params: Promise.resolve(params) });

      assert.equal(res.status, 401);
      assert.equal(asked.length, 1);
      assert.equal(asked[0], request);
    });
  }
});
