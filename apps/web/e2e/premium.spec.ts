import { randomInt, randomUUID } from "node:crypto";

import {
  finishedFeatures,
  PREMIUM_FEATURES,
} from "@fluency-arcade/core/features/premium/premiumFeatures";
import { planDateText } from "@fluency-arcade/core/features/premium/premiumOffer";
import { en } from "@fluency-arcade/core/i18n/en";
import * as schema from "@fluency-arcade/server/schema";
import { expect, type Page } from "@playwright/test";
import { hashPassword } from "better-auth/crypto";

import { test as guest } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { LIVE_SITE_URL } from "./fixtures/liveSite";
import { givePremium, type PremiumRow } from "./fixtures/premium";
import {
  accountChip,
  PLAYER_NAME,
  test as signedIn,
  testDb,
} from "./fixtures/signedIn";
import { openSignIn, signInButton } from "./fixtures/signInPanel";
import { t } from "./fixtures/text";

const DAY_MS = 24 * 60 * 60 * 1000;
const text = en.premium;

/** The names of the menu's rows, in order, once it is open. */
async function menuRows(page: Page) {
  const rows = page.getByRole("menu").getByRole("menuitem");

  await expect(
    rows.filter({ hasText: en.account.menu.language }),
  ).toBeVisible();

  // A row's text ends with its arrow, on a line of its own.
  const names = (await rows.allInnerTexts()).map((row) =>
    row.split("\n")[0].trim(),
  );

  // Read as whole names, so a check that a row is missing means it is.
  expect(names).toContain(en.account.menu.language);

  return names;
}

/** PREMIUM is the row just above LANGUAGE. */
async function expectRowAboveLanguage(page: Page) {
  const rows = await menuRows(page);

  expect(rows[rows.indexOf(en.account.menu.language) - 1]).toBe(text.title);
}

/** The premium screen has loaded: its skeleton, which holds the same words unseen, is gone. */
async function expectLoaded(page: Page) {
  await expect(
    page.getByRole("heading", { level: 1, name: text.title }),
  ).toBeVisible();
  await expect(page.locator("[inert]")).toHaveCount(0);
}

const backLink = (page: Page) =>
  page.getByRole("banner").getByRole("link", { name: en.nav.backAria });

const plan = (page: Page, name: string) => page.getByRole("radio", { name });

const goldButton = (page: Page, name: string) =>
  page.getByRole("main").getByRole("button", { name, exact: true });

/** One of YOUR PLAN's rows: its name and its value. */
const planRow = (page: Page, name: string) =>
  page
    .getByRole("main")
    .locator("dl > div")
    .filter({ has: page.getByRole("term").filter({ hasText: name }) });

signedIn(
  "PREMIUM in the account menu opens the plans, the line under the button follows the picked one, and BACK returns",
  async ({ page }) => {
    await page.goto("/wordbook");
    await expectHydrated(accountChip(page));
    await accountChip(page).click();
    await expectRowAboveLanguage(page);
    await page.getByRole("menuitem", { name: text.title }).click();

    await expectLoaded(page);
    await expect(
      goldButton(page, t("premium.tryFree", { days: 7 })),
    ).toBeVisible();
    await expect(plan(page, text.yearly)).toBeChecked();
    await expect(plan(page, text.yearly)).toContainText("$2.50 a month");
    await expect(
      page.getByText("Free for 7 days, then $29.99 a year until you cancel."),
    ).toBeVisible();

    await expectHydrated(plan(page, text.monthly));
    await plan(page, text.monthly).click();
    await expect(plan(page, text.monthly)).toBeChecked();
    await expect(plan(page, text.yearly)).not.toBeChecked();
    await expect(
      page.getByText("Free for 7 days, then $4.99 a month until you cancel."),
    ).toBeVisible();

    // What premium has: only what is finished.
    const finished = finishedFeatures(PREMIUM_FEATURES);

    await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(
      finished.length,
    );

    // Finding a purchase again is the mobile app's.
    await expect(page.getByText(text.restore)).toHaveCount(0);

    for (const [name, path] of [
      [en.legal.termsLink, "/terms"],
      [en.legal.privacyLink, "/privacy"],
    ]) {
      await expect(
        page.getByRole("main").getByRole("link", { name, exact: true }),
      ).toHaveAttribute("href", path);
    }

    await backLink(page).click();
    await expect(page).toHaveURL("/wordbook");
  },
);

signedIn(
  "an account that has had its free trial sees GET PREMIUM and no free days",
  async ({ page, signedIn: player }) => {
    await givePremium(player.id, { until: new Date(Date.now() - DAY_MS) });
    await page.goto("/premium");
    await expectLoaded(page);

    await expect(goldButton(page, text.getPremium)).toBeVisible();
    await expect(
      page.getByText("$29.99 a year. Renews until you cancel."),
    ).toBeVisible();
    await expect(page.getByText(text.yourPlan)).toHaveCount(0);

    // Opened by its address, BACK goes to the hub.
    await expect(backLink(page)).toHaveAttribute("href", "/");
  },
);

for (const { name, row, plan: planName, price, renews, store } of [
  {
    name: "on its free trial sees its plan, renewing on the day the trial ends",
    row: { trial: "on", until: new Date(Date.now() + 7 * DAY_MS) },
    plan: text.yearly,
    price: "$29.99 a year",
    renews: true,
    store: text.stores.web,
  },
  {
    name: "with premium bought in the App Store sees its plan and when it renews",
    row: { plan: "monthly", store: "apple" },
    plan: text.monthly,
    price: "$4.99 a month",
    renews: true,
    store: text.stores.apple,
  },
  {
    name: "that cancelled sees the day premium ends",
    row: { renews: false },
    plan: text.yearly,
    price: "$29.99 a year",
    renews: false,
    store: text.stores.web,
  },
] satisfies {
  name: string;
  row: Partial<PremiumRow>;
  plan: string;
  price: string;
  renews: boolean;
  store: string;
}[]) {
  signedIn(`an account ${name}`, async ({ page, signedIn: player }) => {
    const until = await givePremium(player.id, row);

    await page.goto("/premium");
    await expectLoaded(page);
    await expect(
      page.getByRole("heading", { level: 2, name: text.yourPlan }),
    ).toBeVisible();

    await expect(planRow(page, text.title)).toContainText(planName);
    await expect(planRow(page, text.price)).toContainText(price);
    await expect(planRow(page, text.paidThrough)).toContainText(store);
    // The browser's own day: it runs in this machine's time zone.
    await expect(planRow(page, renews ? text.renews : text.ends)).toContainText(
      planDateText(until.toISOString(), "en"),
    );
    await expect(planRow(page, renews ? text.ends : text.renews)).toHaveCount(
      0,
    );

    await expect(goldButton(page, text.manage)).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(0);
  });
}

/** A guest with an address of their own: Better Auth allows 3 sign-ins per 10 seconds from one IP. */
const guestSigningIn = guest.extend({
  // Named `provide`, not `use`: the React hooks lint would take it for React's `use`.
  extraHTTPHeaders: async ({ extraHTTPHeaders }, provide) => {
    await provide({
      ...extraHTTPHeaders,
      "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`,
    });
  },
});

guestSigningIn(
  "a guest sees the plans with SIGN IN, and comes back to them signed in",
  async ({ page, isMobile }) => {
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

    // On a phone the corner's menu has the row; a desktop guest's corner is SIGN IN alone.
    if (isMobile) {
      await page.goto("/arcade");
      await expectHydrated(signInButton(page));
      await signInButton(page).click();
      await expectRowAboveLanguage(page);
      await page.getByRole("menuitem", { name: text.title }).click();
    } else {
      await page.goto("/premium?from=/arcade");
    }

    await expectLoaded(page);

    await expect(
      page.getByText("Free for 7 days, then $29.99 a year until you cancel."),
    ).toBeVisible();
    await expect(plan(page, text.yearly)).toBeChecked();

    const signIn = goldButton(page, en.account.signIn);

    await expectHydrated(signIn);
    await signIn.click();

    const panel = page.getByRole("dialog");

    await panel.getByLabel(en.account.email.email).fill(email);
    await panel
      .getByLabel(en.account.email.password, { exact: true })
      .fill(password);
    await panel
      .getByRole("button", { name: en.account.email.signIn, exact: true })
      .click();

    // The same screen, now with the account's own button, and BACK where it was.
    await expect(
      goldButton(page, t("premium.tryFree", { days: 7 })),
    ).toBeVisible();
    await expect(panel).toBeHidden();
    await expect(page).toHaveURL(/\/premium\?from=/);
    await backLink(page).click();
    await expect(page).toHaveURL("/arcade");
  },
);

signedIn.describe("on the live site, while premium isn't on sale", () => {
  signedIn.use({ baseURL: LIVE_SITE_URL });

  signedIn(
    "an account's menu has no PREMIUM row, and /premium is not found",
    async ({ page, signedIn: player }) => {
      await givePremium(player.id);
      await page.goto("/");
      await expectHydrated(accountChip(page));
      await accountChip(page).click();
      expect(await menuRows(page)).not.toContain(text.title);

      await page.goto("/premium");
      await expect(
        page.getByText(en.notFound.body).filter({ visible: true }),
      ).toBeVisible();
      await expect(page.getByText(text.yourPlan)).toHaveCount(0);
    },
  );
});

guest.describe("on the live site, while premium isn't on sale", () => {
  guest.use({ baseURL: LIVE_SITE_URL });

  guest(
    "a guest's menu has no PREMIUM row, and /premium is not found",
    async ({ page, isMobile }) => {
      await page.goto("/");

      if (isMobile) {
        await expectHydrated(signInButton(page));
        await signInButton(page).click();
        expect(await menuRows(page)).not.toContain(text.title);
      } else {
        // The corner is SIGN IN alone: it opens the panel, not a menu.
        await openSignIn(page, isMobile);
        await expect(
          page.getByRole("dialog", { name: en.account.panelTitle }),
        ).toBeVisible();
      }

      await page.goto("/premium");
      await expect(
        page.getByText(en.notFound.body).filter({ visible: true }),
      ).toBeVisible();
    },
  );
});
