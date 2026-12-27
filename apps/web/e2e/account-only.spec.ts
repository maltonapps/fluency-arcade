import { sceneWordIds } from "@fluency-arcade/core/features/story/scenes";
import { en } from "@fluency-arcade/core/i18n/en";
import scenesJson from "@fluency-arcade/core/packs/es-en/scenes.json";
import { scenesSchema } from "@fluency-arcade/core/packs/schema";
import { expect, type Locator, type Page } from "@playwright/test";

import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { openStudy, option, optionLine, sizeSlider } from "./fixtures/study";

/**
 * The daily challenge, the Wordbook and study mode keep an account's history
 * (ADR 0008): a guest's DAILY card is locked, and the Wordbook and study mode
 * ask a guest to sign in. Playing them signed in is covered by the account
 * journeys.
 */

const signInDialog = (page: Page) =>
  page.getByRole("dialog", { name: en.account.panelTitle });

/** A guest's locked hub card, announced as a link that is unavailable. */
const lockedCard = (page: Page, name: string) =>
  page.getByRole("link", { name, exact: true });

/** Study mode's one SIGN IN, in START's place. */
const studySignIn = (page: Page) =>
  page
    .getByRole("main")
    .getByRole("button", { name: en.account.signIn, exact: true });

/** STUDY YOUR WORDS, in YOUR SESSION. */
const guestAsk = (page: Page) =>
  page.getByRole("heading", { name: en.study.guestTitle });

/** Scrolled to the end, SIGN IN is on screen and covers none of the sign-in ask over it. */
async function expectUncovered(page: Page) {
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  await expect(studySignIn(page)).toBeInViewport();
  const ask = await guestAsk(page).locator("..").boundingBox();
  const button = await studySignIn(page).boundingBox();

  expect(ask).not.toBeNull();
  expect(button?.y).toBeGreaterThanOrEqual(
    (ask?.y ?? 0) + (ask?.height ?? Infinity),
  );
}

/** `button` opens the sign-in dialog, and KEEP PLAYING AS A GUEST closes it. */
async function expectSignInOffer(page: Page, button: Locator) {
  await expectHydrated(button);
  await button.click();
  await expect(signInDialog(page)).toBeVisible();
  await signInDialog(page)
    .getByRole("button", { name: en.account.keepGuest })
    .click();
  await expect(signInDialog(page)).toBeHidden();
}

test("a guest's DAILY card is locked, and M opens nothing", async ({
  page,
}) => {
  await page.goto("/");
  const card = lockedCard(page, en.daily.tag);

  await expectHydrated(card);
  await expect(card).toBeDisabled();
  await expect(card).not.toHaveAttribute("href");
  await card.click({ force: true });
  // M opened the Multiplayer page before it was removed (#766).
  await page.keyboard.press("m");
  await expect(signInDialog(page)).toBeHidden();
  await expect(page).toHaveURL("/");
});

test("old Multiplayer, Versus and Arena links land on the hub (#766)", async ({
  page,
}) => {
  const arcade = page.getByRole("link", { name: new RegExp(en.nav.arcade) });

  for (const path of [
    "/multiplayer",
    "/versus",
    "/versus/BKTR",
    "/arena",
    "/arena/00000000-0000-4000-8000-000000000000",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL("/");
    await expect(arcade).toBeVisible();
  }
});

test("an old leaderboard link lands on the ARCADE page (#767, #823)", async ({
  page,
}) => {
  await page.goto("/leaderboard");
  await expect(page).toHaveURL("/arcade");
  await expect(
    page.getByRole("link", { name: new RegExp(en.modes["typing-race"], "i") }),
  ).toBeVisible();
});

const wordbookPrompt = (page: Page) =>
  page.getByRole("main").getByText(en.wordbook.guestTitle);

test("the daily challenge sends a guest back to the hub", async ({ page }) => {
  await page.goto("/daily");
  await expect(page).toHaveURL("/");
  await expect(lockedCard(page, en.daily.tag)).toBeVisible();
});

test("the study hub's PRACTISE opens study mode, which asks a guest to sign in and has no Anki export", async ({
  page,
}) => {
  const study = page.getByRole("link", { name: new RegExp(en.nav.study) });

  await page.goto("/");
  await expectHydrated(study);
  await study.click();
  await expect(page).toHaveURL("/study");
  await page
    .getByRole("link", { name: en.study.practise, exact: true })
    .click();
  await expect(page).toHaveURL("/study/session");
  await expect(guestAsk(page)).toBeVisible();
  await expect(studySignIn(page)).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: en.study.ankiExport }),
  ).toHaveCount(0);
  await expectSignInOffer(page, studySignIn(page));
});

test("a guest's PRACTISE: every row greyed, with the sign-in ask and SIGN IN in place of the card and START", async ({
  page,
}) => {
  await openStudy(page);
  const { deck, topic, direction, type, level } = en.study.board;

  for (const label of [deck, topic, direction, type]) {
    await expect(option(page, label)).toBeDisabled();
  }

  await expect(option(page, level)).toHaveCount(0);
  await expect(sizeSlider(page)).toHaveAttribute("aria-disabled", "true");
  await expect(guestAsk(page)).toBeVisible();
  await expect(page.getByRole("button", { name: /^STUDY/ })).toHaveCount(0);
  await expectUncovered(page);
  await expectSignInOffer(page, studySignIn(page));
});

test("a guest's PRACTISE from a scene: DECK shows SCENE and its count, greyed, with the sign-in ask", async ({
  page,
}) => {
  const [scene] = scenesSchema.parse(scenesJson);
  const { deck, type } = en.study.board;

  await openStudy(page, `/study/session?scene=${scene.id}`);
  await expect(optionLine(page, deck)).toContainText(
    `${en.study.sets.scene}${String(sceneWordIds(scene).length)}`,
  );
  await expect(option(page, deck)).toBeDisabled();
  await expect(option(page, type)).toBeDisabled();
  await expect(guestAsk(page)).toBeVisible();
  await expectUncovered(page);
  await expectSignInOffer(page, studySignIn(page));
});

test("the Wordbook asks a guest to sign in", async ({ page }) => {
  await page.goto("/wordbook");
  await expect(wordbookPrompt(page)).toBeVisible();
});
