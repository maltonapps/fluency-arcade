import { randomUUID } from "node:crypto";

import { en } from "@fluency-arcade/core/i18n/en";
import * as schema from "@fluency-arcade/server/schema";
import { expect, type Page } from "@playwright/test";
import { hashPassword } from "better-auth/crypto";

import { test as guest } from "../fixtures/guest";
import { PLAYER_NAME, test as signedIn, testDb } from "../fixtures/signedIn";
import { t } from "../fixtures/text";

/** The website of these tests (`EXPO_PUBLIC_SITE_URL`). */
const WEBSITE_URL = "http://localhost:3387";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const signInWith = (provider: "google" | "apple") =>
  t("account.signInWith", { provider: en.account.providers[provider] });

guest(
  "sign-in by keyboard: arrows between the choices, Escape is BACK, and Enter in a field sends the form",
  async ({ page }) => {
    const id = randomUUID();
    const email = `${id}@e2e.invalid`;
    const password = "first-pass-1";

    await testDb
      .insert(schema.user)
      .values({ id, name: PLAYER_NAME, email, emailVerified: true });
    await testDb.insert(schema.account).values({
      id: randomUUID(),
      accountId: id,
      providerId: "credential",
      userId: id,
      password: await hashPassword(password),
    });

    await page.goto("/sign-in");
    await expect(button(page, signInWith("google"))).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(button(page, signInWith("apple"))).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(button(page, signInWith("google"))).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL("/start");

    await page.goto("/sign-in");
    await page.getByLabel(en.account.email.password).fill(password);
    await page.getByLabel(en.account.email.email).fill(email);
    await page.keyboard.press("Enter");
    await expect(page).not.toHaveURL(/sign-in/);

    // In to the account's own page.
    await page.goto("/account");
    await expect(
      page.getByRole("heading", { name: en.account.page.title }),
    ).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();
  },
);

guest(
  "sign-in by keyboard: the form's links switch it, with focus on EMAIL",
  async ({ page }) => {
    const email = page.getByLabel(en.account.email.email);
    const title = (name: string) => page.getByRole("heading", { name });

    await page.goto("/sign-in");
    await button(page, en.account.email.createAccount).press("Enter");
    await expect(title(en.account.email.titles.signUp)).toBeVisible();
    await expect(email).toBeFocused();

    await button(page, en.account.email.signIn).press("Enter");
    await expect(title(en.account.panelTitle)).toBeVisible();
    await expect(email).toBeFocused();

    await button(page, en.account.email.forgot).press("Space");
    await expect(button(page, en.account.email.sendLink)).toBeVisible();
    await expect(email).toBeFocused();
  },
);

signedIn(
  "account: Escape closes a dialog, with focus back on what opened it, then goes BACK",
  async ({ page }) => {
    const change = button(page, en.account.username.changeAria);
    const dialog = page.getByRole("dialog", {
      name: en.account.username.title,
    });

    await page.goto("/account");
    await change.focus();
    await page.keyboard.press("Enter");
    await expect(
      dialog.getByRole("textbox", { name: en.account.username.label }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(change).toBeFocused();

    // A click on the dialog's own words leaves the focus on the page: Escape is still the dialog's.
    await page.keyboard.press("Enter");
    await dialog.getByRole("heading").click();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL("/account");

    await page.keyboard.press("Escape");
    await expect(page).toHaveURL("/");
  },
);

signedIn(
  "account: the board shows while the sign-in methods are read, and TRY AGAIN reads them again when they can't be",
  async ({ page }) => {
    const change = button(page, en.account.username.changeAria);
    const deleteAccount = button(page, en.account.delete.button);
    const retry = button(page, en.wordbook.retry);
    let answer = () => {};
    const held = new Promise<void>((resolve) => {
      answer = resolve;
    });
    let failing = true;

    await page.route("**/api/auth/list-accounts", async (route) => {
      await held;
      await (failing ? route.fulfill({ status: 500 }) : route.continue());
    });
    await page.goto("/account");
    await expect(change).toBeVisible();
    await expect(deleteAccount).toBeHidden();

    answer();
    // After the read's own retries.
    await expect(retry).toBeVisible({ timeout: 15_000 });
    await expect(change).toBeVisible();
    await expect(deleteAccount).toBeVisible();

    failing = false;
    await retry.click();
    await expect(
      button(
        page,
        t("account.linkAria", { provider: en.account.providers.google }),
      ),
    ).toBeVisible();
    await expect(retry).toBeHidden();
    await expect(deleteAccount).toBeVisible();
  },
);

signedIn(
  "premium: arrows pick a plan, and BACK goes to the page the address names, never off the site",
  async ({ page }) => {
    const plan = (name: string) => page.getByRole("radio", { name });

    await page.goto(`/premium?${new URLSearchParams({ from: "/account" })}`);
    await expect(plan(en.premium.yearly)).toBeChecked();
    await plan(en.premium.yearly).focus();
    await page.keyboard.press("ArrowDown");
    await expect(plan(en.premium.monthly)).toBeFocused();
    await expect(plan(en.premium.monthly)).toBeChecked();

    // A real address, which Enter opens.
    await expect(
      page.getByRole("link", { name: en.legal.termsLink }),
    ).toHaveAttribute("href", /\/terms$/);
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL("/account");

    await page.goto(
      `/premium?${new URLSearchParams({ from: "//example.com" })}`,
    );
    await button(page, en.nav.backAria).click();
    await expect(page).toHaveURL("/");
  },
);

signedIn(
  "premium: BACK returns to the website's page the address names, and to no other site's",
  async ({ page }) => {
    const from = `${WEBSITE_URL}/wordbook?topic=food`;

    await page.route(`${WEBSITE_URL}/wordbook**`, (route) =>
      route.fulfill({ body: "" }),
    );
    await page.goto(`/premium?${new URLSearchParams({ from })}`);
    await button(page, en.nav.backAria).click();
    await expect(page).toHaveURL(from);

    await page.goto(
      `/premium?${new URLSearchParams({ from: "https://example.com/" })}`,
    );
    await button(page, en.nav.backAria).click();
    await expect(page).toHaveURL("/");
  },
);
