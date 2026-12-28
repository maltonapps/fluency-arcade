import { randomUUID } from "node:crypto";

import { en } from "@fluency-arcade/core/i18n/en";
import * as schema from "@fluency-arcade/server/schema";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

import { PACK, test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { test as signedIn, testDb } from "./fixtures/signedIn";

/**
 * A click on Stik plays a random reaction (#626).
 */

/**
 * The Stik on screen, by the pose he shows (he's hidden from screen readers);
 * the router keeps the pages before it, hidden, with their own Stik.
 */
const stik = (page: Page) =>
  page.locator("[data-pose]").filter({ visible: true });

test("a click on the hub's Stik plays a reaction, a new one each time", async ({
  page,
}) => {
  // Every random pick takes the last choice, so the reactions are known:
  // miss, then dizzy, as the same one never plays twice in a row.
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await page.goto("/");
  const hubStik = stik(page);

  // The coach's tip typed out, so his own pose stays put.
  await expect(page.locator('[data-phase="done"]')).toBeVisible();
  await expectHydrated(hubStik);
  await hubStik.click();
  await expect(hubStik).toHaveAttribute("data-pose", "miss");
  await hubStik.click();
  await expect(hubStik).toHaveAttribute("data-pose", "dizzy");
});

test("on a desktop the hub's bubble is as wide as its tip and button, from the first letter (round 77)", async ({
  page,
}) => {
  test.skip(
    (page.viewportSize()?.width ?? 0) < 1200,
    "a phone or tablet has the strip, as wide as the cards",
  );

  await page.goto("/");

  const region = page.locator("[data-phase]").filter({ visible: true });

  // The whole tip is laid out, unseen, before its first letter shows.
  await expect(region).toHaveAttribute("data-phase", /^(typing|done)$/);

  const typing = await region.boundingBox();

  await expect(region).toHaveAttribute("data-phase", "done");

  const done = await region.boundingBox();
  const row = await region.locator("..").boundingBox();
  const button = await region
    .getByRole("link", { name: en.lessons.title })
    .boundingBox();

  expect(done?.width).toBe(typing?.width);
  // A guest's short tip leaves most of the row empty.
  expect(done?.width).toBeLessThan((row?.width ?? 0) * 0.6);
  expect((button?.x ?? 0) + (button?.width ?? 0)).toBeLessThan(
    (done?.x ?? 0) + (done?.width ?? 0),
  );
});

test("a game screen's bar has no Stik: BACK and the sound button only (#924)", async ({
  page,
}) => {
  await page.goto("/arcade/word-strike");
  await expect(page.getByRole("button", { name: en.start })).toBeVisible();
  // Word Strike has no scene, so the bar was its only Stik.
  await expect(stik(page)).toHaveCount(0);
});

/**
 * An account in PACK that has played every ARCADE minigame (so no "not
 * tried yet" tip) and keeps these bests, and nothing else Stik would name:
 * the best tip, when it applies, is the hub's only tip.
 */
async function seedBests(userId: string, bests: Record<string, number>) {
  const at = new Date();

  await testDb.insert(schema.duel).values(
    ["typing-race", "listening", "numbers"].map((minigameId) => ({
      id: randomUUID(),
      userId,
      packId: PACK,
      minigameId,
      score: 1,
      stageReached: 1,
      rounds: 1,
      startedAt: at,
      endedAt: at,
    })),
  );
  await testDb.insert(schema.bestScore).values(
    Object.entries(bests).map(([minigameId, score]) => ({
      userId,
      packId: PACK,
      minigameId,
      score,
    })),
  );
}

const bestLine = (game: string, n: number) =>
  en.coach.best.replace("{game}", game).replace("{n}", String(n));

signedIn(
  "the hub's best tip names an ARCADE game, never a practice game, and PLAY opens it",
  async ({ page, signedIn: player }) => {
    await seedBests(player.id, {
      "word-strike": 900,
      "typing-race": 500,
      listening: 300,
    });
    await page.goto("/");

    const coach = page
      .getByRole("status")
      .filter({ hasText: bestLine(en.modes.listening, 300) })
      .locator("..");

    await expect(coach).toBeVisible();
    await coach.getByRole("link", { name: en.coach.play }).click();
    await expect(page).toHaveURL(/\/arcade\/dance-off$/);
  },
);

signedIn(
  "the hub's welcome tip sends an account with no game in the course to LESSONS (#1325)",
  async ({ page }) => {
    await page.goto("/");

    const coach = page
      .getByRole("status")
      .filter({ hasText: en.coach.welcome })
      .locator("..");

    await expect(coach).toBeVisible();
    await coach.getByRole("link", { name: en.lessons.title }).click();
    await expect(page).toHaveURL("/study/lessons");
  },
);

signedIn(
  "with only practice-game and Avalanche run bests, the hub gives no best tip",
  async ({ page, signedIn: player }) => {
    await seedBests(player.id, { "word-strike": 900, "typing-race": 500 });
    await page.goto("/");

    await expect(
      page.getByRole("status").filter({ hasText: en.coach.nudge }),
    ).toBeAttached();
    await expect(
      page.getByRole("status").filter({ hasText: en.modes["word-strike"] }),
    ).toHaveCount(0);
  },
);

signedIn(
  "a Ticket office best counts as played, though Ticket office keeps no duels (#1165)",
  async ({ page, signedIn: player }) => {
    // Only a Ticket office best: before #1165 the hub always gave the welcome tip.
    await testDb.insert(schema.bestScore).values({
      userId: player.id,
      packId: PACK,
      minigameId: "numbers",
      score: 860,
    });
    await page.goto("/");

    const tip = (text: string) =>
      page.getByRole("status").filter({ hasText: text });

    // The rotation gives the untried tip for another game or the best tip.
    await expect(
      tip(en.coach.untried.slice(0, en.coach.untried.indexOf("{game}")))
        .or(tip(bestLine(en.modes.numbers, 860)))
        .first(),
    ).toBeAttached();
    await expect(tip(en.coach.welcome)).toHaveCount(0);
    await expect(
      tip(en.coach.untried.replace("{game}", en.modes.numbers)),
    ).toHaveCount(0);
  },
);
