/**
 * The address of every API route but sign-in's (`/api/auth/*`, Better
 * Auth's own), from the server's root: both apps call the API through these.
 * Installed phone apps call them too, so an address never changes.
 */
import type { Breakdown } from "../features/progress-page/breakdown.ts";
import type { ProgressWindow } from "../features/progress-page/progressSeries.ts";
import type { FocusSet } from "../features/study/studySets.ts";
import type { PromptKind } from "../game/types.ts";

const packAddress = (packId: string) =>
  `/api/packs/${encodeURIComponent(packId)}`;

/** A query that gives one name several values, in order: `item=a&item=b`. */
const listQuery = (name: string, values: readonly string[]) =>
  values.map((value) => `${name}=${encodeURIComponent(value)}`).join("&");

export const playerLangAddress = () => "/api/account/player-lang";

export const premiumAddress = () => "/api/account/premium";

export const usernameAddress = () => "/api/account/username";

/** Word history: whether the account has played, and where a game is sent. */
export const duelsAddress = () => "/api/duels";

/** `gameId` is a minigame's id, or an arcade game's own (Wordbies, Red pen). */
export const bestAddress = (packId: string, gameId: string) =>
  `${packAddress(packId)}/bests/${encodeURIComponent(gameId)}`;

export const dailyAddress = (packId: string) => `${packAddress(packId)}/daily`;

export const dueAddress = (packId: string) => `${packAddress(packId)}/due`;

export const galleryAddress = (packId: string) =>
  `${packAddress(packId)}/gallery`;

/** What game over's coach reads about the items a game missed. */
export const gameOverAddress = (packId: string, missed: readonly string[]) =>
  `${packAddress(packId)}/game-over?${listQuery("item", missed)}`;

/** The account's done word lessons: read, and added to. */
export const lessonsAddress = (packId: string) =>
  `${packAddress(packId)}/lessons`;

export const missedAddress = (packId: string, kinds: readonly PromptKind[]) =>
  `${packAddress(packId)}/missed?${listQuery("kind", kinds)}`;

export const progressAddress = (packId: string, window: ProgressWindow) =>
  `${packAddress(packId)}/progress?window=${window}`;

export const breakdownAddress = (
  packId: string,
  window: ProgressWindow,
  by: Breakdown,
) => `${packAddress(packId)}/progress/breakdown?window=${window}&by=${by}`;

export const storyAddress = (packId: string) => `${packAddress(packId)}/story`;

/** The study shelf, with `deck` FOCUS TODAY's linked deck too. */
export const studyAddress = (packId: string, deck: FocusSet | null) =>
  `${packAddress(packId)}/study${deck ? `?deck=${deck}` : ""}`;

export const studyDealAddress = (packId: string) =>
  `${packAddress(packId)}/study/deal`;

export const trainingAddress = (packId: string) =>
  `${packAddress(packId)}/training`;

export const trainingTodayAddress = (packId: string) =>
  `${packAddress(packId)}/training/today`;

export const wordbookAddress = (packId: string) =>
  `${packAddress(packId)}/wordbook`;

export const wordStatsAddress = (packId: string, itemId: string) =>
  `${packAddress(packId)}/words/${encodeURIComponent(itemId)}/stats`;
