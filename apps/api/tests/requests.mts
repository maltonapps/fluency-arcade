/**
 * Every request the phone app makes to a route of ours, and to Better Auth
 * with a session. One list per function of `apiAddresses.ts`, so an address
 * added there fails the type check here until it has its requests.
 */
import {
  type Breakdown,
  BREAKDOWNS,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import { WINDOWS } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { FOCUS_SETS } from "@fluency-arcade/core/features/study/studySets";
import * as addresses from "@fluency-arcade/core/lib/apiAddresses";
import { listPacks } from "@fluency-arcade/core/packs/index";

import { PACK_ID, wordStrike } from "./players.mts";
import type { Asked } from "./servers.mts";

const played = wordStrike({ rounds: 3 }).rounds.map((r) => r.itemId);
const [item = ""] = played;
const otherPack =
  listPacks().find((pack) => pack.id !== PACK_ID)?.id ?? PACK_ID;

/** The packs asked about: the one played, one never played, and one that isn't a pack. */
const PACKS = [PACK_ID, otherPack, "nope"];

const NOT_JSON = "{not json";

/** A `method` request with each of these bodies. */
const sent = (method: string, path: string, bodies: unknown[]): Asked[] =>
  bodies.map((body) => ({ method, path, body }));

/** The one save `body`, made as another account: refused. */
const asAnother = (method: string, path: string, body: unknown): Asked => ({
  method,
  path,
  body,
  playedAs: "another account",
});

/** The requests, for the account `accountId`. A duel that is kept is `saves.test.mts`: each server would keep only the first. */
export const requestsOf = (accountId: string) =>
  ({
    duelsAddress: [
      { path: addresses.duelsAddress() },
      ...sent("POST", addresses.duelsAddress(), [
        NOT_JSON,
        { nonsense: true },
        { ...wordStrike({ rounds: 1 }), packId: "nope" },
      ]),
      asAnother("POST", addresses.duelsAddress(), wordStrike({ rounds: 1 })),
    ],
    premiumAddress: [{ path: addresses.premiumAddress() }],
    playerLangAddress: [
      ...sent("POST", addresses.playerLangAddress(), [
        { playerLang: "ko" },
        { playerLang: "xx" },
        NOT_JSON,
      ]),
      asAnother("POST", addresses.playerLangAddress(), { lang: "ko" }),
    ],
    usernameAddress: [
      ...sent("POST", addresses.usernameAddress(), [
        { username: `p${accountId.replace(/\W/g, "").slice(0, 12)}` },
        { username: "a" },
        NOT_JSON,
      ]),
      asAnother("POST", addresses.usernameAddress(), { username: "Free" }),
    ],
    bestAddress: [
      ...sent("PUT", addresses.bestAddress(PACK_ID, "word-strike"), [
        { score: 300 },
        { score: "x" },
        NOT_JSON,
      ]),
      asAnother("PUT", addresses.bestAddress(PACK_ID, "word-strike"), {
        score: 900,
      }),
      ...["word-strike", "wordbies", "nope"].map((game) => ({
        path: addresses.bestAddress(PACK_ID, game),
      })),
      { path: addresses.bestAddress("nope", "word-strike") },
    ],
    dailyAddress: PACKS.map((id) => ({ path: addresses.dailyAddress(id) })),
    dueAddress: PACKS.map((id) => ({ path: addresses.dueAddress(id) })),
    galleryAddress: PACKS.map((id) => ({ path: addresses.galleryAddress(id) })),
    gameOverAddress: PACKS.map((id) => ({
      path: addresses.gameOverAddress(id, [...played, "nope"]),
    })),
    lessonsAddress: [
      ...sent("POST", addresses.lessonsAddress(PACK_ID), [
        { account: accountId, done: { food: [1, 2] } },
        { account: "another account", done: { food: [3] } },
        NOT_JSON,
      ]),
      ...PACKS.map((id) => ({ path: addresses.lessonsAddress(id) })),
    ],
    missedAddress: PACKS.map((id) => ({
      path: addresses.missedAddress(id, ["toTarget", "toBase", "gap"]),
    })),
    progressAddress: [
      ...WINDOWS.map((w) => ({ path: addresses.progressAddress(PACK_ID, w) })),
      { path: addresses.progressAddress("nope", "4w") },
    ],
    breakdownAddress: [
      ...BREAKDOWNS.map((by) => ({
        path: addresses.breakdownAddress(PACK_ID, "3m", by),
      })),
      { path: addresses.breakdownAddress(PACK_ID, "3m", "nope" as Breakdown) },
    ],
    storyAddress: PACKS.map((id) => ({ path: addresses.storyAddress(id) })),
    studyAddress: [null, ...FOCUS_SETS].map((deck) => ({
      path: addresses.studyAddress(PACK_ID, deck),
    })),
    studyDealAddress: sent("POST", addresses.studyDealAddress(PACK_ID), [
      {
        set: "missed",
        missedIds: played,
        direction: "toTarget",
        difficulty: "easy",
      },
      { set: "due", direction: "toTarget", difficulty: "easy", size: 1000 },
      { set: "nope" },
      NOT_JSON,
    ]),
    trainingAddress: [
      ...sent("POST", addresses.trainingAddress(PACK_ID), [
        { level: 1 },
        { level: 9 },
        NOT_JSON,
      ]),
      asAnother("POST", addresses.trainingAddress(PACK_ID), { level: 1 }),
      ...PACKS.map((id) => ({ path: addresses.trainingAddress(id) })),
    ],
    trainingTodayAddress: PACKS.map((id) => ({
      path: addresses.trainingTodayAddress(id),
    })),
    wordbookAddress: PACKS.map((id) => ({
      path: addresses.wordbookAddress(id),
    })),
    wordStatsAddress: [item, "nope"].map((id) => ({
      path: addresses.wordStatsAddress(PACK_ID, id),
    })),
  }) satisfies Record<keyof typeof addresses, Asked[]>;

/** Better Auth's own addresses the app reads with a session; signing in and out is `signIn.test.mts`. */
export const SESSION_REQUESTS: Asked[] = [
  { path: "/api/auth/get-session" },
  { path: "/api/auth/list-accounts" },
];
