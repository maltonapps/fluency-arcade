import { RULES } from "@fluency-arcade/core/config/game";
import { padScore } from "@fluency-arcade/core/game/duel";
import { gameHref } from "@fluency-arcade/core/game/gamePaths";
import { en } from "@fluency-arcade/core/i18n/en";
import { bestScore } from "@fluency-arcade/server/schema";
import { expect } from "@playwright/test";
import { eq } from "drizzle-orm";

import { gameOver, playToGameOver, startAgain } from "./fixtures/duel";
import { PACK } from "./fixtures/guest";
import { numberDigits } from "./fixtures/heard";
import { expectHydrated } from "./fixtures/hydration";
import { test, testDb } from "./fixtures/signedIn";
import { t } from "./fixtures/text";

/** Games opened by their address, each with how its ready screen says a best of 7. */
const READY = [
  { game: "numbers", best: t("best", { score: "0007" }) },
  { game: "listening", best: t("best", { score: "0007" }) },
  { game: "typing-race", best: t("race.best", { n: 7 }) },
  // A practice game, as a hub tip opens.
  { game: "word-strike", best: t("best", { score: "0007" }) },
] as const;

test("a game opened by its address has the account's best on its ready screen (#1459)", async ({
  page,
  signedIn: player,
}) => {
  await testDb.insert(bestScore).values(
    READY.map(({ game }) => ({
      userId: player.id,
      packId: PACK,
      minigameId: game,
      score: 7,
    })),
  );

  for (const { game, best } of READY) {
    await page.goto(gameHref(game));
    await expect(page.getByRole("button", { name: en.start })).toBeVisible();
    await expect(page.getByText(best)).toBeVisible();
  }
});

test("Ticket office opened by its address says NEW BEST! once its best is beaten, and START has the new one to beat (#1459)", async ({
  page,
  signedIn: player,
}) => {
  await testDb.insert(bestScore).values({
    userId: player.id,
    packId: PACK,
    minigameId: "numbers",
    score: 1,
  });
  await page.goto(gameHref("numbers"));

  const start = page.getByRole("button", { name: en.start });
  const boxes = page.getByRole("main").getByRole("textbox");

  await expectHydrated(start);
  await start.click();
  await expect(boxes).toBeEditable();
  await boxes.fill(await numberDigits(page));
  await boxes.press("Enter");
  await expect(page.getByText(en.numbers.paid)).toBeVisible();

  await playToGameOver(page, RULES.startHearts);
  // The save reads the account's figures again: game over stays on screen through it.
  await expect(gameOver(page).getByText(en.newBest)).toBeVisible();

  const [saved] = await testDb
    .select()
    .from(bestScore)
    .where(eq(bestScore.userId, player.id));

  await startAgain(page);
  await expect(
    page.getByText(t("best", { score: padScore(saved.score) })),
  ).toBeVisible();
});
