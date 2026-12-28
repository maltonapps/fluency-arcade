import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import { PACK } from "../fixtures/guest";
import { accountChip, test } from "../fixtures/signedIn";
import { t } from "../fixtures/text";

/** The website the game app was built with (`playwright.gameApp.config.ts`). */
const WEBSITE_URL = "http://localhost:3387";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const language = (page: Page, name: string) =>
  page.getByRole("radio", { name });

const menu = (page: Page) => page.getByRole("menu");

const row = (page: Page, name: string) => page.getByRole("menuitem", { name });

/** An arcade game's tile, by the name its label starts with. */
const tile = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^${name}\\.`) });

/** Opens the hub in a course; the PLAY link's address keeps the course on the device. */
async function openHub(page: Page) {
  await page.goto(`/?course=${PACK}`);
  await button(page, en.levelCheck.skip).click();
  await expect(accountChip(page)).toBeVisible();
}

test("a new account by keyboard: the language step, the hub, the arcade list and a game opened by its number", async ({
  page,
}) => {
  await page.goto("/");

  // Only a signed-in player's language step has I SPEAK.
  await expect(
    button(page, t("account.playerLang.buttonAria", { language: "English" })),
  ).toBeVisible();

  // The arrows move the pick, and Enter on it is CONTINUE.
  await expect(language(page, "Korean")).toBeChecked();
  await language(page, "Korean").focus();
  await page.keyboard.press("ArrowRight");
  await expect(language(page, "Spanish")).toBeFocused();
  await expect(language(page, "Spanish")).toBeChecked();
  await page.keyboard.press("Enter");
  await button(page, en.levelCheck.skip).click();

  // The cards are side by side, with the arrows between them.
  await expect(accountChip(page)).toBeVisible();
  await button(page, en.nav.story).focus();
  await page.keyboard.press("ArrowRight");
  await expect(button(page, en.nav.arcade)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/arcade");

  // A number opens the tile that shows it, and one no tile shows opens nothing.
  const fifth = tile(page, en.redPen.title);

  await expect(fifth).toBeEnabled();
  await expect(fifth).toContainText("5");
  await fifth.focus();
  await page.keyboard.press("7");
  await expect(fifth).toBeFocused();
  await expect(page).toHaveURL("/arcade");
  await page.keyboard.press("5");
  await expect(page).toHaveURL("/red-pen");
  await expect(button(page, en.start)).toBeFocused();

  // Escape is BACK, a screen at a time.
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/arcade");
  await expect(fifth).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/");
});

test("the account menu by keyboard: its rows by the arrows, Home and End, and Escape goes back to its button", async ({
  page,
}) => {
  await openHub(page);

  const chip = accountChip(page);

  await chip.focus();
  await page.keyboard.press("ArrowDown");
  await expect(menu(page)).toBeVisible();
  await expect(row(page, en.wordbook.title)).toBeFocused();
  await page.keyboard.press("End");
  await expect(row(page, en.account.signOut)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(row(page, en.account.menu.about)).toBeFocused();

  // ABOUT opens over the menu, and Escape closes one at a time.
  const about = page.getByRole("dialog", { name: en.account.menu.about });

  await page.keyboard.press("Enter");
  await expect(about).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(about).toBeHidden();
  await expect(row(page, en.account.menu.about)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu(page)).toBeHidden();
  await expect(chip).toBeFocused();
  await expect(page).toHaveURL(new RegExp(`/(\\?course=${PACK})?$`));

  // A menu's rows are pressed by Space too.
  await page.keyboard.press("Enter");
  await expect(menu(page)).toBeVisible();
  await page.keyboard.press("Home");
  await expect(row(page, en.wordbook.title)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page).toHaveURL(`${WEBSITE_URL}/wordbook?course=${PACK}`);
});

test("the account menu by mouse is on every menu page, and a click outside closes it", async ({
  page,
}) => {
  await openHub(page);
  await button(page, en.nav.arcade).click();
  await expect(page).toHaveURL("/arcade");

  await accountChip(page).click();
  await expect(menu(page)).toBeVisible();
  await page.mouse.click(20, 780);
  await expect(menu(page)).toBeHidden();
  await expect(page).toHaveURL("/arcade");

  await accountChip(page).click();
  await row(page, en.account.menu.account).click();
  await expect(page).toHaveURL("/account");

  // The page it is on is already open: its row only closes the menu.
  await accountChip(page).click();
  await row(page, en.account.menu.account).click();
  await expect(menu(page)).toBeHidden();
  await expect(page).toHaveURL("/account");
});
