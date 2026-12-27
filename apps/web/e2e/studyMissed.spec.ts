import { STUDY } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import { fastForwardTo, gameOver } from "./fixtures/duel";
import { test as guest } from "./fixtures/guest";
import { WORDS } from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { test as signedIn } from "./fixtures/signedIn";
import {
  expectOption,
  openStudy,
  option,
  sizeSlider,
  startStudy,
} from "./fixtures/study";
import { t } from "./fixtures/text";

/**
 * STUDY MISSED (#925): a game over with misses opens study mode on just
 * those words, DECK on LAST GAME named for the game and SIZE at all of
 * them (#1090); DAILY DONE's is in `daily.spec.ts`. A guest finds the
 * board locked behind the sign-in ask; an account studies it.
 */

/** A guest's carries the padlock's name before its own (#1339). */
const studyMissed = (page: Page) =>
  page.getByRole("link", { name: /STUDY MISSED \(\d+\)$/ });

guest(
  "a Wordbies run's misses: STUDY MISSED opens MISSED's deck, locked for a guest",
  async ({ page }) => {
    await page.goto("/arcade/wordbies");
    const start = page.getByRole("button", { name: en.start });

    await expectHydrated(start);
    await start.click();

    // No answers: every Wordbie walks through to Stik.
    await fastForwardTo(page, gameOver(page));
    const link = studyMissed(page);

    await expect(link).toBeVisible();
    // Locked for a guest: the locked scenes' padlock in the book's place.
    await expect(
      link.getByRole("img", { name: en.story.lockedAria }),
    ).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/study\/session\?missed=.+&from=wordbies$/);

    await expectOption(page, en.study.board.deck, en.study.sets.missed);
    await expect(page.getByText(en.study.guestTitle)).toBeVisible();
    await expect(
      page
        .getByRole("main")
        .getByRole("button", { name: en.account.signIn, exact: true }),
    ).toBeVisible();
    await expect(option(page, en.study.board.type)).toBeDisabled();
  },
);

guest("a run with no misses shows no STUDY MISSED", async ({ page }) => {
  await page.goto("/arcade/avalanche-run");
  const start = page.getByRole("button", { name: en.start });

  await expectHydrated(start);
  await start.click();

  // Nothing typed: the snow catches Stik, with no word missed.
  const over = page.getByRole("status").filter({ hasText: en.gameOver });

  await fastForwardTo(page, over);
  await expect(over.getByRole("button", { name: en.start })).toBeVisible();
  await expect(studyMissed(page)).toHaveCount(0);
});

guest(
  "a link with no word the pack has opens study mode on its usual deck",
  async ({ page }) => {
    await openStudy(page, "/study/session?missed=nope.nope&from=avalanche-run");
    await expectOption(page, en.study.board.deck, en.study.sets.due);
  },
);

signedIn(
  "an account studies the missed words as flashcards, named for the game",
  async ({ page }) => {
    const missed = WORDS.slice(0, STUDY.size + 2).map((w) => w.id);
    const n = missed.length;

    await openStudy(
      page,
      `/study/session?missed=${missed.join(",")}&from=avalanche-run`,
    );
    const game = t("study.missedIn", { game: en.modes["typing-race"] });

    await expectOption(page, en.study.board.deck, en.study.sets.missed);
    // SIZE at all of them, not STUDY.size.
    await expect(sizeSlider(page)).toHaveAttribute(
      "aria-valuetext",
      t("study.count", { n, total: n }),
    );
    await startStudy(page, n).click();

    await expect(
      page.getByText(t("study.sessionTitle", { set: game.toUpperCase() })),
    ).toBeVisible();
    await expect(
      page.getByRole("img", { name: t("study.countAria", { n: 1, total: n }) }),
    ).toBeVisible();
  },
);
