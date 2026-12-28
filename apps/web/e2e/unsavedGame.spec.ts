import { WORDBIES_ID } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { bestScore, duel } from "@fluency-arcade/server/schema";
import { expect, type Page } from "@playwright/test";
import { eq, inArray } from "drizzle-orm";

import { targetFor } from "./fixtures/answers";
import { fastForwardTo, gameOver } from "./fixtures/duel";
import { expectHydrated } from "./fixtures/hydration";
import { signInNewPlayer, test, testDb } from "./fixtures/signedIn";
import { t } from "./fixtures/text";

/** What happens to the game's saves: they never leave, their reply is lost once the server has them, or they get through. */
type Line = "cut" | "replyLost" | "up";

/** The page's connection for its server actions, the saves among them; reads are left alone. */
async function connection(page: Page) {
  let line: Line = "up";

  await page.route("**/arcade/wordbies", async (route) => {
    if (line === "up" || route.request().method() !== "POST") {
      await route.fallback();

      return;
    }

    if (line === "replyLost") {
      await route.fetch();
    }

    await route.abort();
  });

  return (next: Line) => {
    line = next;
  };
}

/** Plays Wordbies until one Wordbie is knocked out: a best for a new account. The rest get through. */
async function scoreOne(page: Page) {
  await page.goto("/arcade/wordbies");
  const start = page.getByRole("button", { name: en.start });

  await expectHydrated(start);
  await start.click();

  const walker = page
    .getByRole("list", { name: en.wordbies.sceneAria })
    .getByRole("listitem")
    .first();

  await fastForwardTo(page, walker);
  const input = page.getByRole("textbox", { name: en.inputLabel });

  await input.fill(targetFor((await walker.innerText()).split("\n")[0] ?? ""));
  await input.press("Enter");
  await expect(page.getByRole("img", { name: `${en.score} 1` })).toBeVisible();
}

test("a Wordbies best that couldn't be saved says so, and TRY AGAIN saves it once (#1396)", async ({
  page,
  signedIn: player,
}) => {
  const setLine = await connection(page);
  const duels = () =>
    testDb.select().from(duel).where(eq(duel.userId, player.id));
  const bests = () =>
    testDb.select().from(bestScore).where(eq(bestScore.userId, player.id));

  await scoreOne(page);

  setLine("cut");
  await fastForwardTo(page, gameOver(page));

  const notSaved = gameOver(page).getByText(en.gameNotSaved);
  const newBest = gameOver(page).getByText(en.newBest);
  const retry = gameOver(page).getByRole("button", {
    name: en.wordbook.retry,
  });
  const best = (score: string) => page.getByText(t("best", { score }));

  await expect(notSaved).toBeVisible();
  await expect(newBest).toHaveCount(0);
  await expect(best("0000")).toBeVisible();
  expect(await duels()).toHaveLength(0);

  // The server gets it this time, but the reply is lost: it still says so, and can be pressed again.
  setLine("replyLost");
  await retry.press("Enter");
  await expect.poll(duels).toHaveLength(1);
  await expect(retry).toBeEnabled();
  await expect(notSaved).toBeVisible();
  await expect(newBest).toHaveCount(0);

  setLine("up");
  await retry.press("Enter");
  await expect(newBest).toBeVisible();
  await expect(best("0001")).toBeVisible();
  await expect(notSaved).toHaveCount(0);
  // TRY AGAIN is gone, so focus goes on to START.
  await expect(
    gameOver(page).getByRole("button", { name: en.start }),
  ).toBeFocused();
  expect(await duels()).toHaveLength(1);
  expect((await bests()).map((b) => [b.minigameId, b.score])).toEqual([
    [WORDBIES_ID, 1],
  ]);
});

test("TRY AGAIN never saves a game to another account that signed in meanwhile (#1396)", async ({
  page,
  context,
  baseURL,
  signedIn: player,
}) => {
  const setLine = await connection(page);

  await scoreOne(page);
  setLine("cut");
  await fastForwardTo(page, gameOver(page));

  const notSaved = gameOver(page).getByText(en.gameNotSaved);
  const retry = gameOver(page).getByRole("button", {
    name: en.wordbook.retry,
  });

  await expect(notSaved).toBeVisible();

  // Another tab signs in as someone else; this page can't tell.
  const other = await signInNewPlayer(context, baseURL ?? "");

  setLine("up");
  const answered = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().includes("/wordbies"),
  );

  await retry.press("Enter");
  await answered;
  await expect(retry).toBeEnabled();
  await expect(notSaved).toBeVisible();
  await expect(gameOver(page).getByText(en.newBest)).toHaveCount(0);

  const both = [player.id, other.id];

  expect(
    await testDb.select().from(duel).where(inArray(duel.userId, both)),
  ).toHaveLength(0);
  expect(
    await testDb
      .select()
      .from(bestScore)
      .where(inArray(bestScore.userId, both)),
  ).toHaveLength(0);
});
