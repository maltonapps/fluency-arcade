import { randomUUID } from "node:crypto";

import {
  type ProviderId,
  PROVIDERS,
} from "@fluency-arcade/core/features/account/providers";
import { utcDay } from "@fluency-arcade/core/features/daily/daily";
import { en } from "@fluency-arcade/core/i18n/en";
import * as schema from "@fluency-arcade/server/schema";
import { expect, type Page } from "@playwright/test";
import { eq, inArray } from "drizzle-orm";

import { PACK } from "./fixtures/guest";
import { seedHistory, WORDS, wrong } from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import {
  accountChip,
  PLAYER_NAME,
  signIn,
  signInNewPlayer,
  test,
  testDb,
} from "./fixtures/signedIn";
import { openSignIn, signInButton } from "./fixtures/signInPanel";
import { t } from "./fixtures/text";

/** Opens the account menu from the top bar's account chip. */
async function openAccountMenu(page: Page) {
  await expectHydrated(accountChip(page));
  await accountChip(page).click();

  return page.getByRole("menu");
}

/** Gives the account two sign-in methods, Google and email, so either can be unlinked. */
async function addMethods(userId: string) {
  await testDb.insert(schema.account).values(
    (["google", "credential"] as const).map((providerId) => ({
      id: randomUUID(),
      accountId: randomUUID(),
      providerId,
      userId,
    })),
  );
}

test("signing out returns to the guest view, with the providers to sign in again", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  await expect(signInButton(page)).toBeHidden();

  const menu = await openAccountMenu(page);

  await expect(menu.getByText(PLAYER_NAME.toUpperCase())).toBeVisible();
  await menu.getByRole("menuitem", { name: en.account.signOut }).click();
  await expect(signInButton(page)).toBeVisible();
  await expect(accountChip(page)).toBeHidden();

  // Still a guest after a reload: the session is gone, not just hidden.
  await page.reload();
  await expect(accountChip(page)).toBeHidden();

  // The account page is for accounts: a guest lands on the hub.
  await page.goto("/account");
  await expect(page).toHaveURL("/");
  await openSignIn(page, isMobile);

  // The providers are listed, never clicked: no test reaches a real provider.
  const dialog = page.getByRole("dialog", { name: en.account.panelTitle });
  const providerButton = (provider: ProviderId) =>
    dialog.getByRole("button", {
      name: t("account.continueWith", {
        provider: en.account.providers[provider],
      }),
    });

  for (const provider of PROVIDERS.filter((id) => id !== "apple")) {
    await expect(providerButton(provider)).toBeVisible();
  }

  // The tests run without Apple's keys, so no Apple button that would fail.
  await expect(providerButton("apple")).toBeHidden();
});

test("deleting the account removes it, its done lessons included (#1480)", async ({
  page,
  context,
  baseURL,
  signedIn,
}) => {
  await testDb
    .insert(schema.lessonDone)
    .values({ userId: signedIn.id, packId: PACK, topic: "food", lesson: 1 });
  await page.goto("/account");

  const deleteButton = page.getByRole("button", {
    name: en.account.delete.button,
  });

  await expectHydrated(deleteButton);
  await deleteButton.click();
  await page
    .getByRole("dialog", { name: en.account.delete.title })
    .getByRole("button", { name: en.account.delete.confirm })
    .click();
  await expect(signInButton(page)).toBeVisible();
  await expect
    .poll(() => testDb.$count(schema.user, eq(schema.user.id, signedIn.id)))
    .toBe(0);
  expect(
    await testDb.$count(
      schema.lessonDone,
      eq(schema.lessonDone.userId, signedIn.id),
    ),
  ).toBe(0);

  // The deleted session's cookie no longer signs anyone in.
  await signIn(context, baseURL ?? "", signedIn.token);
  await page.reload();
  await expect(signInButton(page)).toBeVisible();
});

test("SEND FEEDBACK opens Sentry's form, which closes back to the account chip and sends", async ({
  page,
}) => {
  // The build's dummy DSN (playwright.config.ts): Sentry's reply, stubbed.
  await page.route("https://127.0.0.1:59999/**", (route) =>
    route.fulfill({ status: 200, body: "{}" }),
  );
  await page.clock.install();
  await page.goto("/");

  const openForm = async () => {
    const menu = await openAccountMenu(page);

    await menu
      .getByRole("menuitem", { name: en.account.menu.feedback })
      .click();

    const form = page.getByRole("dialog", { name: en.feedback.formTitle });

    await expect(form).toBeVisible();

    return form;
  };

  const form = await openForm();

  await form.getByRole("button", { name: en.feedback.cancel }).click();
  await expect(form).toBeHidden();
  await expect(accountChip(page)).toBeFocused();

  const again = await openForm();

  await again.getByRole("textbox").fill("The menu could use a dark mode.");
  await again.getByRole("button", { name: en.feedback.submit }).click();
  await expect(again).toBeHidden();

  // The player moves on while the thanks message shows; when it goes, focus stays.
  const thanks = page.getByText(en.feedback.success);
  const arcade = page.getByRole("link", { name: new RegExp(en.nav.arcade) });

  await expect(thanks).toBeVisible();
  await arcade.focus();
  // Sentry's thanks message stays 5s (SUCCESS_MESSAGE_TIMEOUT in @sentry/feedback).
  await page.clock.fastForward(5000);
  await expect(thanks).toBeHidden();
  await expect(arcade).toBeFocused();
});

test("the account menu's shortcuts lead to the account page, where the username changes", async ({
  page,
}) => {
  await page.goto("/");

  const menu = await openAccountMenu(page);

  for (const name of [
    en.wordbook.title,
    en.daily.tag,
    en.account.menu.language,
  ]) {
    await expect(menu.getByRole("menuitem", { name })).toBeVisible();
  }

  await menu.getByRole("menuitem", { name: en.account.menu.account }).click();
  await expect(page).toHaveURL("/account");
  await expect(
    page.getByRole("heading", { name: en.account.page.title }),
  ).toBeVisible();

  const username = `E2E${String(Date.now() % 1_000_000)}`;

  await page
    .getByRole("button", { name: en.account.username.changeAria })
    .click();

  const dialog = page.getByRole("dialog", { name: en.account.username.title });

  await dialog
    .getByRole("textbox", { name: en.account.username.label })
    .fill(username);
  await dialog.getByRole("button", { name: en.account.username.save }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(username, { exact: true })).toBeVisible();
});

test("the account menu's DAILY is marked done once today's daily is done", async ({
  page,
  signedIn,
}) => {
  await testDb.insert(schema.dailyStreak).values({
    userId: signedIn.id,
    packId: PACK,
    lastDay: utcDay(new Date()),
    current: 1,
    best: 1,
  });
  await page.goto("/");

  const menu = await openAccountMenu(page);

  await expect(
    menu.getByRole("menuitem", { name: en.account.menu.dailyDoneAria }),
  ).toHaveAttribute("aria-disabled", "true");
  await expect(
    menu.getByRole("menuitem", { name: en.daily.tag, exact: true }),
  ).toBeHidden();
});

test("on the account page, the account menu shows the Wordbook's missed count and DAILY", async ({
  page,
  signedIn,
}) => {
  await seedHistory(signedIn.id, [{ daysAgo: 1, rounds: [wrong(WORDS[0])] }]);
  await page.goto("/account");
  await expect(
    page.getByRole("heading", { name: en.account.username.title }),
  ).toBeVisible();

  const menu = await openAccountMenu(page);

  await expect(
    menu.getByRole("menuitem", { name: en.wordbook.missedRowAriaOne }),
  ).toBeVisible();
  await expect(
    menu.getByRole("menuitem", { name: en.daily.tag, exact: true }),
  ).toHaveAttribute("href", "/daily");
});

test("a sign-in method unlinks, and the last one can't be", async ({
  page,
  signedIn,
}) => {
  await addMethods(signedIn.id);
  await page.goto("/account");

  const unlink = (provider: string) =>
    page.getByRole("button", {
      name: t("account.unlinkAria", { provider }),
    });
  const google = en.account.providers.google;
  const email = en.account.email.methodName;

  await expect(unlink(email)).toBeVisible();
  // Apple isn't set up in the tests, so it isn't offered as a method.
  await expect(
    page.getByRole("button", {
      name: t("account.linkAria", { provider: en.account.providers.apple }),
    }),
  ).toBeHidden();
  await expectHydrated(unlink(google));
  await unlink(google).click();
  // Exact: "Link Google" is also inside "Unlink Google".
  await expect(
    page.getByRole("button", {
      name: t("account.linkAria", { provider: google }),
      exact: true,
    }),
  ).toBeVisible();
  // Email is the last method left: no UNLINK, so the account keeps a way in.
  await expect(unlink(email)).toBeHidden();
  await expect
    .poll(() =>
      testDb.$count(schema.account, eq(schema.account.userId, signedIn.id)),
    )
    .toBe(1);
});

test("a change on the account page changes nothing once another account is signed in (#1566)", async ({
  page,
  context,
  baseURL,
  signedIn: first,
}) => {
  await addMethods(first.id);
  await page.goto("/account");

  const change = page.getByRole("button", {
    name: en.account.username.changeAria,
  });

  await expectHydrated(change);

  // As a sign-out and a sign-in in another tab leave it: this page isn't told.
  await context.clearCookies();

  const second = await signInNewPlayer(context, baseURL ?? "");
  const ids = [first.id, second.id];

  await addMethods(second.id);

  const kept = async () => ({
    users: await testDb
      .select({ id: schema.user.id, username: schema.user.username })
      .from(schema.user)
      .where(inArray(schema.user.id, ids))
      .orderBy(schema.user.id),
    methods: await testDb.$count(
      schema.account,
      inArray(schema.account.userId, ids),
    ),
  });
  const before = await kept();

  await change.click();

  const username = page.getByRole("dialog", {
    name: en.account.username.title,
  });

  await username
    .getByRole("textbox", { name: en.account.username.label })
    .fill(`E2E${String(Date.now() % 1_000_000)}`);
  await username
    .getByRole("button", { name: en.account.username.save })
    .click();
  await expect(
    username.getByText(en.account.username.problems.failed),
  ).toBeVisible();
  await username
    .getByRole("button", { name: en.account.username.cancel })
    .click();

  const provider = en.account.providers.google;

  await page
    .getByRole("button", { name: t("account.unlinkAria", { provider }) })
    .click();
  await expect(
    page.getByText(t("account.unlinkFailed", { provider })),
  ).toBeVisible();

  await page.getByRole("button", { name: en.account.delete.button }).click();

  const deletion = page.getByRole("dialog", { name: en.account.delete.title });

  await deletion
    .getByRole("button", { name: en.account.delete.confirm })
    .click();
  await expect(deletion.getByText(en.account.delete.failed)).toBeVisible();

  expect(await kept()).toEqual(before);
});
