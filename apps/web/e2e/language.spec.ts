import { PACK_COOKIE } from "@fluency-arcade/core/features/language/packCookie";
import { en } from "@fluency-arcade/core/i18n/en";
import { test as base } from "@playwright/test";
import { expect } from "@playwright/test";

import { PACK } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";

/** A first visit: no language picked yet, so no guest fixture. */
const test = base;

test("a first visit picks a language, lands on the hub and remembers it", async ({
  page,
  context,
  baseURL,
}) => {
  const spanish = page.getByRole("radio", { name: /SPANISH/ });
  const arcade = page.getByRole("link", { name: new RegExp(en.nav.arcade) });

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: en.nav.languageHeading }),
  ).toBeVisible();
  await expectHydrated(spanish);
  await spanish.click();
  await expect(spanish).toBeChecked();
  const choice = page.waitForResponse(
    async (r) =>
      (await r.headerValue("set-cookie"))?.includes(PACK_COOKIE) === true,
  );

  await page.getByRole("button", { name: en.nav.continue }).click();
  // The choice is kept in the pack cookie.
  const cookie = (await (await choice).headerValue("set-cookie")) ?? "";

  expect(cookie).toContain(`${PACK_COOKIE}=${PACK}`);
  await expect(arcade).toBeVisible();
  await expect(page).toHaveURL("/");

  // WebKit drops a Secure cookie over http://localhost, where the tests run
  // (players are on https), so it gets the cookie the server sent.
  if (!(await context.cookies()).some((c) => c.name === PACK_COOKIE)) {
    await context.addCookies([
      { name: PACK_COOKIE, value: PACK, url: baseURL },
    ]);
  }

  // Remembered: the hub again on the next visit, Spanish picked on the language step.
  await page.reload();
  await expect(arcade).toBeVisible();
  await page.goto("/language");
  await expect(spanish).toBeChecked();

  // Screen readers can jump to the main content: one main landmark each on
  // the hub, the ARCADE page and a legal page.
  for (const path of ["/", "/arcade", "/privacy"]) {
    await page.goto(path);
    await expect(page.getByRole("main")).toBeVisible();
  }
});

test("a first visit's CONTINUE keeps the language picked at first", async ({
  page,
}) => {
  const korean = page.getByRole("radio", { name: /KOREAN/ });

  await page.goto("/");
  await expectHydrated(korean);
  await expect(korean).toBeChecked();

  const choice = page.waitForResponse(
    async (r) =>
      (await r.headerValue("set-cookie"))?.includes(PACK_COOKIE) === true,
  );

  await page.getByRole("button", { name: en.nav.continue }).click();
  expect((await (await choice).headerValue("set-cookie")) ?? "").toContain(
    `${PACK_COOKIE}=ko-en`,
  );
  await expect(
    page.getByRole("link", { name: new RegExp(en.nav.arcade) }),
  ).toBeVisible();
});
