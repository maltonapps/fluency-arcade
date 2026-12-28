import { DAILY_ITEMS, DAILY_MIX } from "@fluency-arcade/core/config/game";
import { PACK_COOKIE } from "@fluency-arcade/core/features/language/packCookie";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import { meaningsOf } from "./fixtures/answers";
import { fastForwardTo, prompt } from "./fixtures/duel";
import { newSession, signIn, test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";

/** The hub's cards. */
const hubCards = (page: Page) =>
  page.getByRole("navigation", { name: en.nav.areasLabel });

/** The hub's DAILY card once today's is done: muted, with the streak's DAY 1 in its corner (#823). */
const doneCard = (page: Page) =>
  hubCards(page)
    .locator(":scope > div")
    .filter({ hasText: en.daily.tag })
    .filter({ hasText: t("daily.day", { n: 1 }) });

test("the daily, learned then played to the end through misses, is kept for the account", async ({
  page,
  context,
  baseURL,
  signedIn,
}) => {
  // Five rounds, then three page loads.
  test.slow();
  const asked = (n: number) =>
    page.getByRole("img", {
      name: t("daily.askedAria", { n, total: DAILY_ITEMS }),
    });
  const item = (n: number) =>
    page.getByRole("img", {
      name: t("daily.itemAria", { n, total: DAILY_ITEMS }),
    });
  const choices = page
    .getByRole("group", { name: en.daily.choicesAria })
    .getByRole("button");

  await page.goto("/");
  await page
    .getByRole("link", { name: new RegExp(`^${en.daily.tag}`) })
    .click();

  // The learn screen: today's phrases and words, then START QUIZ.
  await expect(
    page.getByRole("heading", {
      name: t("daily.learn.title", { n: DAILY_ITEMS }),
    }),
  ).toBeVisible();
  // Screen readers hear the streak by its label, not as a bare number.
  await expect(
    page.getByRole("img", { name: t("daily.learn.streakAria", { n: 0 }) }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("list", { name: en.daily.learn.listAria })
      .getByRole("listitem"),
  ).toHaveCount(DAILY_ITEMS);
  await expect(
    page.getByText(
      [
        t("daily.learn.phrases", { n: DAILY_MIX.phrases }),
        t("daily.learn.words", { n: DAILY_MIX.everyday }),
      ].join(" · "),
    ),
  ).toBeVisible();
  await page.getByRole("link", { name: en.daily.learn.startQuiz }).click();
  await expect(page).toHaveURL("/daily/quiz");

  await page.getByRole("button", { name: en.start }).click();
  await expect(asked(0)).toBeVisible();

  // Three right, a wrong pick, then a fuse runs out: the run never ends
  // early, however many are missed, and never clears a stage (#943).
  for (let round = 0; round < DAILY_ITEMS; round++) {
    await expect(choices).toHaveCount(4);
    await expect(choices.first()).toBeEnabled();
    await expect(asked(round)).toBeVisible();
    await expect(item(round + 1)).toBeVisible();

    if (round >= 4) {
      await fastForwardTo(page, asked(round + 1));
      continue;
    }

    const meanings = meaningsOf(await prompt(page).innerText());
    // Each option's name: its text without the key number in front.
    const names = await choices.evaluateAll((buttons) =>
      buttons.map((b) =>
        b.textContent.replace(
          b.querySelector("[aria-hidden='true']")?.textContent ?? "",
          "",
        ),
      ),
    );
    const index = names.findIndex((n) => meanings.includes(n) === round < 3);

    expect(index, `an option to pick in ${names.join(", ")}`).toBeGreaterThan(
      -1,
    );
    await choices.nth(index).click();
    await expect(asked(round + 1)).toBeVisible();

    if (round === 2) {
      await expect(page.getByText(en.correct, { exact: true })).toBeVisible();
      await expect(page.getByText(t("stageUp", { stage: 2 }))).toHaveCount(0);
    }
  }

  const done = page.getByRole("status").filter({ hasText: en.daily.done });

  await expect(done).toBeVisible();
  await expect(page.getByText(en.gameOver)).toHaveCount(0);
  // DAILY DONE drops the choices (round 46, option B).
  await expect(choices).toHaveCount(0);
  await expect(
    done.getByRole("img", {
      name: t("daily.rightAria", { n: DAILY_ITEMS - 2, total: DAILY_ITEMS }),
    }),
  ).toBeVisible();
  await expect(done).toContainText(t("daily.day", { n: 1 }));
  // The streak card's countdown to the next UTC day (round 69).
  await expect(done).toContainText(
    new RegExp(en.daily.nextIn.replace(/\{\w+\}/g, "\\d+")),
  );
  await expect(done.getByRole("listitem")).toHaveCount(2);
  // STUDY MISSED (#925): study mode's MISSED deck on the two items missed.
  await expect(
    done.getByRole("link", { name: t("studyMissed", { n: 2 }) }),
  ).toHaveAttribute("href", /^\/study\/session\?missed=[^&]+&from=daily$/);
  // An account's has the book: the padlock is a guest's (#1339).
  await expect(
    done.getByRole("img", { name: en.story.lockedAria }),
  ).toHaveCount(0);
  // Its BACK is named "Back", not "< BACK", and has focus.
  await expect(
    done.getByRole("button", { name: en.nav.backAria, exact: true }),
  ).toBeFocused();

  // Reopening it goes back to the hub, where the card shows it done.
  await page.goto("/daily");
  await expect(page).toHaveURL("/");
  await expect(doneCard(page)).toBeVisible();
  // Done, it opens nothing until tomorrow's.
  await expect(
    hubCards(page).getByRole("link", { name: new RegExp(en.daily.tag) }),
  ).toHaveCount(0);

  // Another session of the same player sees it done too.
  await context.clearCookies({ name: /better-auth/ });
  await signIn(context, baseURL ?? "", await newSession(signedIn.id));
  await page.reload();
  await expect(doneCard(page)).toBeVisible();
});

test("the Korean daily's learn screen lists three phrases, then two words", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    { name: PACK_COOKIE, value: "ko-en", url: baseURL },
  ]);
  await page.goto("/daily");

  const rows = page
    .getByRole("list", { name: en.daily.learn.listAria })
    .getByRole("listitem");

  await expect(rows).toHaveCount(DAILY_ITEMS);
  await expect(
    rows.getByText(en.daily.kind.phrase, { exact: true }),
  ).toHaveCount(3);
  await expect(rows.getByText(en.daily.kind.word, { exact: true })).toHaveCount(
    2,
  );
});
