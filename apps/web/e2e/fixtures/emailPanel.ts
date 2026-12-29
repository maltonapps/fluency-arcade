import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import { expectHydrated } from "./hydration";
import { escapeRegExp, t } from "./text";

const text = en.account.email;

/** The sign-in panel, in whichever state it shows. */
export const panel = (page: Page) => page.getByRole("dialog");

/** The top bar's account chip, whoever is signed in. */
export const anyAccountChip = (page: Page) =>
  page.getByRole("button", {
    name: new RegExp(
      `^${escapeRegExp(t("account.accountAria", { name: "" }))}`,
    ),
  });

/**
 * Follows one of the panel's links to another state and waits for it. The
 * link submits the form, and React clears the fields when that request ends,
 * so filling them before the new title shows could be undone.
 */
export async function switchTo(page: Page, link: string, title: string) {
  await panel(page).getByRole("button", { name: link, exact: true }).click();
  await expect(page.getByRole("dialog", { name: title })).toBeVisible();
}

/** Fills the panel's email form (no password field when `password` is null) and presses its main button. */
export async function sendForm(
  page: Page,
  button: string,
  email: string | null,
  password: string | null,
) {
  if (email != null) {
    await panel(page).getByLabel(text.email).fill(email);
  }

  if (password != null) {
    await panel(page)
      .getByLabel(text.password, { exact: true })
      .or(panel(page).getByLabel(text.newPassword))
      .fill(password);
  }

  await panel(page).getByRole("button", { name: button, exact: true }).click();
}

export async function signOut(page: Page) {
  await expectHydrated(anyAccountChip(page));
  await anyAccountChip(page).click();
  await page.getByRole("menuitem", { name: en.account.signOut }).click();
  await expect(anyAccountChip(page)).toBeHidden();
}
