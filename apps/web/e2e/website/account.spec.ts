import { randomUUID } from "node:crypto";

import {
  EMAIL_ACCOUNT_NAME,
  RESET_PATH,
} from "@fluency-arcade/core/features/account/emailPanel";
import { en } from "@fluency-arcade/core/i18n/en";
import { ANOTHER_ACCOUNT } from "@fluency-arcade/core/lib/playedAsHeader";
import * as schema from "@fluency-arcade/server/schema";
import { type BrowserContext, expect, type Page } from "@playwright/test";
import { and, eq, inArray } from "drizzle-orm";

import { confirmLink, resetLink } from "../fixtures/email";
import {
  anyAccountChip,
  panel,
  sendForm,
  signOut,
  switchTo,
} from "../fixtures/emailPanel";
import { PACK, test as guest } from "../fixtures/guest";
import { seedHistory, WORDS, wrong } from "../fixtures/history";
import { expectHydrated } from "../fixtures/hydration";
import {
  addMethods,
  newPasswordPlayer,
  newSession,
  signIn,
  signInNewPlayer,
  test as signedIn,
  testDb,
} from "../fixtures/signedIn";
import { openSignIn, signInButton } from "../fixtures/signInPanel";
import { t } from "../fixtures/text";
import { wordbookReady, wordRow } from "../fixtures/wordbook";
import { GAME_APP, premiumFrom, SITE_URL } from "./site";

/**
 * The new website's sign-in, account menu, account page and new password
 * (#1547): today's, whose parts have their own tests (`emailSignIn.spec.ts`,
 * `account.spec.ts`), on the website's own pages and address.
 */

const text = en.account.email;

const PASSWORD = "first-pass-1";
const NEW_PASSWORD = "second-pass-2";

const PROGRESS = `/wordbook/progress?course=${PACK}`;
const ACCOUNT = `/account?course=${PACK}`;

/** Where a visitor lands with no page to go back to, until the home page is built. */
const LANDING = `/wordbook?course=${PACK}`;

const newEmail = () => `${randomUUID()}@e2e.invalid`;

const guestTitle = (page: Page) =>
  page.getByRole("heading", { name: en.wordbook.guestTitle });

/** A page's address with the browser's own answer to what it asked Better Auth for: where it said to come back to. */
async function askedReturn(page: Page, path: string, press: Promise<void>) {
  const [request] = await Promise.all([
    page.waitForRequest((r) => new URL(r.url()).pathname === path),
    press,
  ]);

  return request.postDataJSON() as Record<string, string>;
}

async function openMenu(page: Page) {
  await expectHydrated(anyAccountChip(page));
  await anyAccountChip(page).click();

  return page.getByRole("menu");
}

/** Presses DELETE ACCOUNT and confirms it. */
async function pressDelete(page: Page) {
  const button = page.getByRole("button", { name: en.account.delete.button });
  const dialog = page.getByRole("dialog", { name: en.account.delete.title });

  await expectHydrated(button);
  await button.click();
  await dialog.getByRole("button", { name: en.account.delete.confirm }).click();

  return dialog;
}

/** Opens the account page, then signs another account in without the page knowing, as another tab would; gives its id. */
async function openAccountThenSwitch(page: Page, context: BrowserContext) {
  const id = randomUUID();

  await testDb.insert(schema.user).values({
    id,
    name: "Other Player",
    email: `${id}@e2e.invalid`,
    emailVerified: true,
  });
  await page.goto(ACCOUNT);
  await expectHydrated(anyAccountChip(page));
  // As a sign-out and a sign-in in another tab leave it: this page isn't told.
  await context.clearCookies();
  await signIn(context, SITE_URL, await newSession(id));

  return id;
}

guest(
  "a visitor makes an account over Progress, confirms it and is back there signed in, then signs out and in again",
  async ({ page }) => {
    const email = newEmail();

    await page.goto(PROGRESS);
    await openSignIn(page, false);
    await switchTo(page, text.createAccount, text.titles.signUp);

    const { callbackURL } = await askedReturn(
      page,
      "/api/auth/sign-up/email",
      sendForm(page, text.createAccount, email, PASSWORD),
    );

    expect(callbackURL).toBe(`${SITE_URL}${PROGRESS}`);
    await expect(panel(page).getByText(text.notices.checkEmail)).toBeVisible();

    await page.goto(await confirmLink(email, callbackURL));
    await expect(page).toHaveURL(PROGRESS);
    await expect(anyAccountChip(page)).toHaveAccessibleName(
      t("account.accountAria", { name: EMAIL_ACCOUNT_NAME }),
    );
    await expect(guestTitle(page)).toBeHidden();

    // No script on the page can read the session.
    const session = (await page.context().cookies()).filter(({ name }) =>
      name.includes("better-auth.session_"),
    );

    expect(session).not.toEqual([]);
    expect(session.every(({ httpOnly }) => httpOnly)).toBe(true);

    await signOut(page);
    await expect(page).toHaveURL(PROGRESS);
    await expect(guestTitle(page)).toBeVisible();

    await openSignIn(page, false);
    await sendForm(page, text.signIn, email, "not-the-password");
    await expect(panel(page).getByText(text.notices.wrong)).toBeVisible();
    await sendForm(page, text.signIn, null, PASSWORD);
    await expect(anyAccountChip(page)).toBeVisible();
    await expect(page).toHaveURL(PROGRESS);
    await expect(panel(page)).toBeHidden();
    await expect(guestTitle(page)).toBeHidden();
  },
);

guest(
  "a new password from the reset email signs in, and its link says so once it is used or has run out",
  async ({ page }) => {
    const { email } = await newPasswordPlayer();

    await page.goto(PROGRESS);
    await openSignIn(page, false);
    await switchTo(page, text.forgot, text.titles.forgot);

    const { redirectTo } = await askedReturn(
      page,
      "/api/auth/request-password-reset",
      sendForm(page, text.sendLink, email, null),
    );

    expect(redirectTo).toBe(`${SITE_URL}${RESET_PATH}`);
    await expect(panel(page).getByText(text.notices.linkSent)).toBeVisible();

    const link = await resetLink(email, redirectTo);
    const answer = await page.goto(link);

    expect(answer?.headers()["cache-control"]).toBe("private, no-store");
    await expect(
      page.getByRole("dialog", { name: text.titles.reset }),
    ).toBeVisible();
    await sendForm(page, text.save, null, NEW_PASSWORD);
    await expect(
      panel(page).getByText(text.notices.passwordSaved),
    ).toBeVisible();
    await sendForm(page, text.signIn, email, NEW_PASSWORD);
    await expect(page).toHaveURL("/wordbook");
    await expect(anyAccountChip(page)).toBeVisible();

    // The reset link's address isn't behind it.
    await page.goBack();
    await expect(page).toHaveURL(PROGRESS);

    await page.goto(link);
    await expect(panel(page).getByText(text.notices.linkExpired)).toBeVisible();
    await expect(
      panel(page).getByRole("button", { name: text.sendLink }),
    ).toBeVisible();
  },
);

guest(
  "Google is told to come back to the page the visitor is on, and one that refuses brings them there with the panel open",
  async ({ page }) => {
    await page.route("**/api/auth/sign-in/social", (route) =>
      route.fulfill({ status: 500, json: {} }),
    );
    await page.goto(PROGRESS);
    await openSignIn(page, false);

    const { callbackURL, errorCallbackURL } = await askedReturn(
      page,
      "/api/auth/sign-in/social",
      panel(page)
        .getByRole("button", {
          name: t("account.continueWith", { provider: "Google" }),
        })
        .click(),
    );

    expect(callbackURL).toBe(`${SITE_URL}${PROGRESS}`);
    expect(new URL(errorCallbackURL).origin).toBe(SITE_URL);

    await page.goto(`${errorCallbackURL}&error=access_denied`);
    await expect(panel(page).getByText(en.account.signInFailed)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel(page)).toBeHidden();
    await expect(page).toHaveURL(PROGRESS);
  },
);

guest(
  "a confirm link that ran out opens SIGN IN, which says so and not that a provider failed",
  async ({ page }) => {
    await page.goto(`${PROGRESS}&error=TOKEN_EXPIRED`);
    await expect(
      page.getByRole("dialog", { name: en.account.panelTitle }),
    ).toBeVisible();
    await expect(panel(page).getByText(text.notices.linkExpired)).toBeVisible();
    await expect(panel(page).getByText(en.account.signInFailed)).toBeHidden();
  },
);

guest(
  "an address outside our sites is refused as the page to come back to",
  async ({ request }) => {
    const outside = "https://example.com/wordbook";
    const email = newEmail();
    const headers = { origin: SITE_URL };
    const answers = await Promise.all([
      request.post("/api/auth/sign-in/social", {
        headers,
        data: { provider: "google", callbackURL: outside },
      }),
      request.post("/api/auth/sign-in/email", {
        headers,
        data: { email, password: PASSWORD, callbackURL: outside },
      }),
      request.post("/api/auth/request-password-reset", {
        headers,
        data: { email, redirectTo: outside },
      }),
      request.get(await confirmLink(email, outside), { maxRedirects: 0 }),
    ]);

    expect(answers.map((a) => a.status())).toEqual([403, 403, 403, 403]);
  },
);

guest(
  "/account sends a visitor who isn't signed in to the landing page",
  async ({ page }) => {
    await page.goto(ACCOUNT);
    await expect(page).toHaveURL(LANDING);
    await expect(guestTitle(page)).toBeVisible();
  },
);

guest(
  "on a phone the corner is one button, whose menu holds the sound, the language and SIGN IN",
  async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(PROGRESS);
    await expectHydrated(signInButton(page));
    await signInButton(page).click();

    const menu = page.getByRole("menu");

    await expect(
      menu.getByRole("menuitem", { name: en.account.menu.language }),
    ).toHaveAttribute("href", `${GAME_APP}/language?course=${PACK}`);
    await menu.getByRole("menuitem", { name: en.account.signIn }).click();
    await expect(
      page.getByRole("dialog", { name: en.account.panelTitle }),
    ).toBeVisible();
  },
);

signedIn(
  "the account menu shows the missed count and leads where each page is, the Wordbook with the filters last used",
  async ({ page, context, signedIn: player }) => {
    await seedHistory(player.id, [
      { daysAgo: 2, rounds: [wrong(WORDS[0]), wrong(WORDS[1])] },
    ]);
    await page.goto(LANDING);
    await wordbookReady(page);
    await page
      .getByRole("searchbox", { name: en.wordbook.search })
      .fill(WORDS[0].target);
    await expect(wordRow(page, WORDS[1].target)).toHaveCount(0);

    await page.goto(PROGRESS);

    const menu = await openMenu(page);
    const row = (name: string) => menu.getByRole("menuitem", { name });
    const filtered = `/wordbook?${new URLSearchParams({ q: WORDS[0].target, course: PACK }).toString()}`;

    await expect(row(en.wordbook.title)).toContainText("2");
    await expect(row(en.wordbook.title)).toHaveAttribute("href", filtered);
    await expect(row(en.daily.tag)).toHaveAttribute(
      "href",
      `${GAME_APP}/daily?course=${PACK}`,
    );
    await expect(row(en.account.menu.language)).toHaveAttribute(
      "href",
      `${GAME_APP}/language?course=${PACK}`,
    );
    await expect(row(en.premium.title)).toHaveAttribute(
      "href",
      premiumFrom(`${SITE_URL}${PROGRESS}`),
    );
    await row(en.account.menu.account).click();
    await expect(page).toHaveURL(ACCOUNT);

    // The next account in this browser starts with no search, in the address or the menu.
    await page.goto(filtered);
    await wordbookReady(page);
    await signOut(page);
    await expect(page).toHaveURL(LANDING);

    const next = await signInNewPlayer(context, SITE_URL);

    await seedHistory(next.id, [{ daysAgo: 2, rounds: [wrong(WORDS[2])] }]);
    await page.goto(PROGRESS);
    await openMenu(page);
    // The count comes with the remembered search's link: until then the row has a plain one.
    await expect(row(en.wordbook.title)).toContainText("1");
    await expect(row(en.wordbook.title)).toHaveAttribute("href", LANDING);
  },
);

signedIn(
  "signing out in one tab empties the page open in another",
  async ({ page, context }) => {
    const other = await context.newPage();

    await other.goto(LANDING);
    await expect(anyAccountChip(other)).toBeVisible();
    await expectHydrated(anyAccountChip(other));
    await page.goto(ACCOUNT);
    await signOut(page);
    await expect(page).toHaveURL(LANDING);
    await expect(guestTitle(page)).toBeVisible();
    await expect(guestTitle(other)).toBeVisible();
    await expect(anyAccountChip(other)).toBeHidden();
  },
);

signedIn("the account page changes the username", async ({ page }) => {
  await page.goto(ACCOUNT);

  const change = page.getByRole("button", {
    name: en.account.username.changeAria,
  });
  const dialog = page.getByRole("dialog", { name: en.account.username.title });
  const username = `E2E${String(Date.now() % 1_000_000)}`;

  await expectHydrated(change);
  await change.click();
  await dialog
    .getByRole("textbox", { name: en.account.username.label })
    .fill(username);
  await dialog.getByRole("button", { name: en.account.username.save }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(username, { exact: true })).toBeVisible();
});

signedIn(
  "deleting the account removes it and leaves a signed-out page",
  async ({ page, context, signedIn: player }) => {
    await page.goto(ACCOUNT);
    await pressDelete(page);
    await expect(page).toHaveURL(LANDING);
    await expect(guestTitle(page)).toBeVisible();
    expect(
      await testDb.$count(schema.user, inArray(schema.user.id, [player.id])),
    ).toBe(0);

    // The deleted session's cookie no longer signs anyone in.
    await signIn(context, SITE_URL, player.token);
    await page.reload();
    await expect(guestTitle(page)).toBeVisible();
  },
);

signedIn(
  "DELETE ACCOUNT deletes nothing once another account is signed in",
  async ({ page, context, signedIn: player }) => {
    const id = await openAccountThenSwitch(page, context);

    const dialog = await pressDelete(page);

    await expect(dialog.getByText(en.account.delete.failed)).toBeVisible();
    expect(
      await testDb.$count(
        schema.user,
        inArray(schema.user.id, [player.id, id]),
      ),
    ).toBe(2);
  },
);

signedIn(
  "LINK links nothing once another account is signed in",
  async ({ page, context }) => {
    await openAccountThenSwitch(page, context);

    const refused = page.waitForResponse("**/api/auth/link-social");

    await page
      .getByRole("button", {
        name: t("account.linkAria", { provider: "Google" }),
      })
      .click();
    expect((await refused).status()).toBe(ANOTHER_ACCOUNT);
    await expect(
      page.getByText(t("account.linkFailed", { provider: "Google" })),
    ).toBeVisible();
  },
);

signedIn(
  "a username that was saved but whose answer was lost is shown on the page",
  async ({ page }) => {
    await page.goto(ACCOUNT);
    await expectHydrated(anyAccountChip(page));
    await page.route("**/api/account/username", async (route) => {
      await route.fetch();
      await route.abort();
    });
    await page
      .getByRole("button", { name: en.account.username.changeAria })
      .click();

    const name = `E2E${String(Date.now() % 1_000_000)}`;
    const dialog = page.getByRole("dialog", {
      name: en.account.username.title,
    });

    await dialog
      .getByRole("textbox", { name: en.account.username.label })
      .fill(name);
    await dialog
      .getByRole("button", { name: en.account.username.save })
      .click();
    await expect(
      dialog.getByText(en.account.username.problems.failed),
    ).toBeVisible();
    await expect(page.getByText(name, { exact: true })).toBeVisible();
  },
);

signedIn(
  "a change after the session ended elsewhere leads to the landing page",
  async ({ page, context }) => {
    await page.goto(ACCOUNT);
    await expectHydrated(anyAccountChip(page));
    await context.clearCookies();
    await page
      .getByRole("button", { name: en.account.username.changeAria })
      .click();
    await page
      .getByRole("dialog", { name: en.account.username.title })
      .getByRole("button", { name: en.account.username.save })
      .click();
    await expect(page).toHaveURL(LANDING);
  },
);

signedIn(
  "the username and UNLINK change nothing once another account is signed in",
  async ({ page, context, signedIn: player }) => {
    await addMethods(player.id);

    const id = await openAccountThenSwitch(page, context);

    await addMethods(id);
    await page
      .getByRole("button", { name: en.account.username.changeAria })
      .click();

    const dialog = page.getByRole("dialog", {
      name: en.account.username.title,
    });

    await dialog
      .getByRole("textbox", { name: en.account.username.label })
      .fill("Not Theirs");
    await dialog
      .getByRole("button", { name: en.account.username.save })
      .click();
    await expect(
      dialog.getByText(en.account.username.problems.failed),
    ).toBeVisible();
    await dialog
      .getByRole("button", { name: en.account.username.cancel })
      .click();
    await page
      .getByRole("button", {
        name: t("account.unlinkAria", { provider: "Google" }),
      })
      .click();
    await expect(
      page.getByText(t("account.unlinkFailed", { provider: "Google" })),
    ).toBeVisible();

    const ids = [player.id, id];

    expect(
      await testDb.$count(schema.account, inArray(schema.account.userId, ids)),
    ).toBe(4);
    expect(
      await testDb.$count(
        schema.user,
        and(
          inArray(schema.user.id, ids),
          eq(schema.user.username, "Not Theirs"),
        ),
      ),
    ).toBe(0);
  },
);
