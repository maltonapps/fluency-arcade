import { PRACTICE_MIN_MISSED } from "@fluency-arcade/core/config/game";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";
import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import { modeName } from "@fluency-arcade/core/game/modeName";
import type { PromptKind } from "@fluency-arcade/core/game/types";
import { en } from "@fluency-arcade/core/i18n/en";
import gaps from "@fluency-arcade/core/packs/es-en/gaps.json";
import meta from "@fluency-arcade/core/packs/es-en/meta.json";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

import { PACK } from "./guest";
import { seedHistory, WORDS, wrong } from "./history";
import { expectHydrated } from "./hydration";
import { t } from "./text";

/** The practice games: off the ARCADE page, played from practice (ADR 0031). */
type PracticeGame =
  | "word-strike"
  | "gap-guard"
  | "multiple-choice"
  | "sentence-building"
  | "matching-pairs";

/** PACK's gap sentences still asked, one per item they test. */
const GAPS = gaps.filter(
  (g, i) =>
    !("retired" in g && g.retired) &&
    gaps.findIndex((o) => o.tests === g.tests) === i,
);

/** Enough missed items of a game's kind to practise, and for a full Matching pairs board. */
const MISSED = 6;

type SeedWord = Parameters<typeof wrong>[0];

/** A missed round of this prompt kind for each of the first `MISSED` words or gap sentences. */
function misses(kind: PromptKind, words: SeedWord[]) {
  if (kind === "gap") {
    return GAPS.slice(0, MISSED).map((g) => ({
      itemId: g.tests,
      promptId: g.id,
      promptKind: kind,
      outcome: "wrong" as const,
      given: null,
      answerMs: 2500,
    }));
  }

  return words.slice(0, MISSED).map((w) => ({ ...wrong(w), promptKind: kind }));
}

/** The prompt kind each practice game's misses are seeded in, and its way's name in the chooser (`wayName`). */
const WAYS: Record<PracticeGame, { kind: PromptKind; name: string }> = {
  "word-strike": {
    kind: "toTarget",
    name: t("practice.directionWay", {
      from: meta.base.name,
      to: meta.target.name,
    }),
  },
  "gap-guard": { kind: "gap", name: modeName(t, "gap-guard") },
  "multiple-choice": {
    kind: "toTarget",
    name: modeName(t, "multiple-choice"),
  },
  "sentence-building": {
    kind: "gap",
    name: modeName(t, "sentence-building"),
  },
  "matching-pairs": {
    kind: "matchToTarget",
    name: modeName(t, "matching-pairs"),
  },
};

/**
 * Seeds enough misses for a practice game's way in the hub's practice
 * chooser. Every other minigame is seeded as played, so the missed words are
 * Stik's only hub tip that applies, whatever the day's rotation. In PACK,
 * or for a game that asks words, in another pack with its `words`.
 */
export async function seedPractice(
  userId: string,
  game: PracticeGame,
  { packId, words }: { packId: string; words: SeedWord[] } = {
    packId: PACK,
    words: WORDS,
  },
) {
  const others = (Object.keys(HAS_CONTENT) as MinigameId[]).filter(
    (id) => id !== game,
  );
  const rounds = misses(WAYS[game].kind, words);

  expect(rounds.length).toBeGreaterThanOrEqual(PRACTICE_MIN_MISSED);
  await seedHistory(
    userId,
    [
      ...others.map((minigameId) => ({ daysAgo: 1, rounds: [], minigameId })),
      { daysAgo: 1, rounds, minigameId: game },
    ],
    packId,
  );
}

/** From the hub on screen, PRACTISE MISSED WORDS and the game's way in the chooser, up to the practice duel's START. */
export async function choosePractice(page: Page, game: PracticeGame) {
  const practise = page.getByRole("button", { name: en.practice.button });

  await expectHydrated(practise);
  await practise.click();
  await page
    .getByRole("dialog", { name: en.practice.chooserTitle })
    .getByRole("link", { name: new RegExp(`^${WAYS[game].name}: `) })
    .click();
  await expect(page).toHaveURL(/\/arcade\/[a-z-]+$/);
  await expect(page.getByRole("button", { name: en.start })).toBeVisible();
}

/** Seeds a practice game's misses, then opens its practice duel from the hub, and presses START: up to its first round. */
export async function startPractice(
  page: Page,
  userId: string,
  game: PracticeGame,
) {
  await seedPractice(userId, game);
  await page.goto("/");
  await choosePractice(page, game);
  await page.getByRole("button", { name: en.start }).click();
}
