import { randomInt, randomUUID } from "node:crypto";

import { EMAIL_ACCOUNT_NAME } from "@fluency-arcade/core/features/account/emailPanel";
import { en } from "@fluency-arcade/core/i18n/en";
import * as schema from "@fluency-arcade/server/schema";
import { expect, type Page } from "@playwright/test";

import { confirmLink, resetLink } from "./fixtures/email";
import { test as guest } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { testDb } from "./fixtures/signedIn";
import { openSignIn } from "./fixtures/signInPanel";
import { escapeRegExp, t } from "./fixtures/text";

/**
 * Each test signs in from its own address, as two players would: Better Auth
 * allows 3 sign-ins per 10 seconds from one IP, and the tests run in
 * parallel on one machine.
 */
const test = guest.extend({
  // Named `provide`, not `use`: the React hooks lint would take it for React's `use`.
  extraHTTPHeaders: async ({ extraHTTPHeaders }, provide) => {
    await provide({
      ...extraHTTPHeaders,
      "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`,
    });
  },
});

const PASSWORD = "first-pass-1";
const NEW_PASSWORD = "second-pass-2";

const text = en.account.email;

/** The sign-in panel, in whichever state it shows. */
const panel = (page: Page) => page.getByRole("dialog");

/** The top bar's account chip, whoever is signed in. */
const accountChip = (page: Page) =>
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
async function switchTo(page: Page, link: string, title: string) {
  await panel(page).getByRole("button", { name: link, exact: true }).click();
  await expect(page.getByRole("dialog", { name: title })).toBeVisible();
}

/** Fills the panel's email form (no password field when `password` is null) and presses its main button. */
async function sendForm(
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

async function signOut(page: Page) {
  await expectHydrated(accountChip(page));
  await accountChip(page).click();
  await page.getByRole("menuitem", { name: en.account.signOut }).click();
  await expect(accountChip(page)).toBeHidden();
}

test("CREATE ACCOUNT and SIGN IN keep the email and password already typed, FORGOT PASSWORD? only the email", async ({
  page,
  isMobile,
}) => {
  const email = `${randomUUID()}@e2e.invalid`;
  const emailField = panel(page).getByLabel(text.email);
  const passwordField = panel(page).getByLabel(text.password, { exact: true });

  await page.goto("/");
  await openSignIn(page, isMobile);
  await emailField.fill(email);
  await passwordField.fill(PASSWORD);

  // Typed before picking CREATE ACCOUNT: both are still there (#1339).
  await switchTo(page, text.createAccount, text.titles.signUp);
  await expect(emailField).toHaveValue(email);
  await expect(passwordField).toHaveValue(PASSWORD);

  await switchTo(page, text.signIn, en.account.panelTitle);
  await expect(emailField).toHaveValue(email);
  await expect(passwordField).toHaveValue(PASSWORD);

  // FORGOT PASSWORD? has no password field, and coming back starts it empty.
  await switchTo(page, text.forgot, text.titles.forgot);
  await expect(emailField).toHaveValue(email);
  await switchTo(page, text.signIn, en.account.panelTitle);
  await expect(passwordField).toHaveValue("");
});

test("a guest makes an account with email and password, confirms it and signs in", async ({
  page,
  isMobile,
}) => {
  const email = `${randomUUID()}@e2e.invalid`;

  await page.goto("/");
  await openSignIn(page, isMobile);
  await switchTo(page, text.createAccount, text.titles.signUp);
  await sendForm(page, text.createAccount, email, PASSWORD);
  await expect(panel(page).getByText(text.notices.checkEmail)).toBeVisible();

  // Not confirmed yet: signing in says so (and sends the link again).
  await switchTo(page, text.signIn, en.account.panelTitle);
  await sendForm(page, text.signIn, email, PASSWORD);
  await expect(panel(page).getByText(text.notices.confirmFirst)).toBeVisible();

  // The confirm link signs in and lands on the hub.
  await page.goto(await confirmLink(email));
  await expect(page).toHaveURL("/");
  // The account has the generic name, never part of the email.
  await expect(accountChip(page)).toHaveAccessibleName(
    t("account.accountAria", { name: EMAIL_ACCOUNT_NAME }),
  );

  await signOut(page);
  await openSignIn(page, isMobile);
  await sendForm(page, text.signIn, email, "not-the-password");
  await expect(panel(page).getByText(text.notices.wrong)).toBeVisible();

  // The email is kept after a wrong password.
  await sendForm(page, text.signIn, null, PASSWORD);
  await expect(accountChip(page)).toBeVisible();
  await expect(panel(page)).toBeHidden();
});

test("FORGOT PASSWORD? adds a password to an account made with a provider", async ({
  page,
  isMobile,
}) => {
  const id = randomUUID();
  const email = `${id}@e2e.invalid`;
  const name = "Provider Player";

  // An account made with Google: a confirmed email and no password.
  await testDb
    .insert(schema.user)
    .values({ id, name, email, emailVerified: true });

  await page.goto("/");
  await openSignIn(page, isMobile);

  // Making a second account with its email answers like any other sign-up.
  await switchTo(page, text.createAccount, text.titles.signUp);
  await sendForm(page, text.createAccount, email, PASSWORD);
  await expect(panel(page).getByText(text.notices.checkEmail)).toBeVisible();

  await switchTo(page, text.signIn, en.account.panelTitle);
  await switchTo(page, text.forgot, text.titles.forgot);
  await sendForm(page, text.sendLink, email, null);
  await expect(panel(page).getByText(text.notices.linkSent)).toBeVisible();

  // The link opens the hub's panel in CHOOSE A NEW PASSWORD.
  await page.goto(await resetLink(email));
  await expect(
    page.getByRole("dialog", { name: text.titles.reset }),
  ).toBeVisible();
  await sendForm(page, text.save, null, NEW_PASSWORD);
  await expect(panel(page).getByText(text.notices.passwordSaved)).toBeVisible();

  await sendForm(page, text.signIn, email, NEW_PASSWORD);
  await expect(accountChip(page)).toBeVisible();

  // The account page lists the new EMAIL method beside the account's email.
  await page.goto("/account");

  const emailRow = page.getByRole("listitem").filter({
    hasText: en.account.emailMethod,
  });

  await expect(emailRow.getByText(email)).toBeVisible();
  await expect(emailRow.getByText(en.account.linked)).toBeVisible();
});
