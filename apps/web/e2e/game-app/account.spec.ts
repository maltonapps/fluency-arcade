import { en } from "@fluency-arcade/core/i18n/en";
import { ANOTHER_ACCOUNT } from "@fluency-arcade/core/lib/playedAsHeader";
import * as schema from "@fluency-arcade/server/schema";
import { expect } from "@playwright/test";
import { inArray } from "drizzle-orm";

import {
  addMethods,
  signInNewPlayer,
  test,
  testDb,
} from "../fixtures/signedIn";
import { t } from "../fixtures/text";

test("DELETE ACCOUNT, LINK and UNLINK change nothing once another account is signed in", async ({
  page,
  context,
  baseURL,
  signedIn: first,
}) => {
  await addMethods(first.id);
  await page.goto("/account");

  const { google, apple } = en.account.providers;
  const unlink = page.getByRole("button", {
    name: t("account.unlinkAria", { provider: google }),
  });

  await expect(unlink).toBeVisible();
  // As a sign-out and a sign-in on the website leave it: this page isn't told.
  await context.clearCookies();

  const second = await signInNewPlayer(context, baseURL ?? "");

  await addMethods(second.id);

  // Twice: after the first the page has read the other account's methods.
  for (let i = 0; i < 2; i++) {
    const refused = page.waitForResponse("**/api/auth/unlink-account");
    const readAgain = page.waitForResponse("**/api/auth/list-accounts");

    await unlink.click();
    expect((await refused).status()).toBe(ANOTHER_ACCOUNT);
    await readAgain;
    await expect(
      page.getByText(t("account.unlinkFailed", { provider: google })),
    ).toBeVisible();
    await expect(unlink).toBeEnabled();
  }

  const refused = page.waitForResponse("**/api/auth/link-social");

  await page
    .getByRole("button", {
      name: t("account.linkAria", { provider: apple }),
      exact: true,
    })
    .click();
  expect((await refused).status()).toBe(ANOTHER_ACCOUNT);
  await expect(
    page.getByText(t("account.linkFailed", { provider: apple })),
  ).toBeVisible();

  await page.getByRole("button", { name: en.account.delete.button }).click();

  const dialog = page.getByRole("dialog", { name: en.account.delete.title });

  await dialog.getByRole("button", { name: en.account.delete.confirm }).click();
  await expect(dialog.getByText(en.account.delete.failed)).toBeVisible();

  const ids = [first.id, second.id];

  expect(await testDb.$count(schema.user, inArray(schema.user.id, ids))).toBe(
    2,
  );
  expect(
    await testDb.$count(schema.account, inArray(schema.account.userId, ids)),
  ).toBe(4);
});
