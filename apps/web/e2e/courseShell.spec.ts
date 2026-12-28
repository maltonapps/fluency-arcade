import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { PACK_COOKIE } from "@fluency-arcade/core/features/language/packCookie";
import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { ko } from "@fluency-arcade/core/i18n/ko";
import { expect, type Page } from "@playwright/test";

import { test as guest } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { accountChip, test as signedIn } from "./fixtures/signedIn";
import { signInButton } from "./fixtures/signInPanel";
import { textIn } from "./fixtures/text";

/**
 * Each page is served from its course's prerendered shell, picked from the
 * course cookie behind an unchanged address (#1134, ADR 0037).
 */

/** The hub's ARCADE card in `text`'s language. */
const arcadeCard = (page: Page, text: InterfaceText) =>
  page.getByRole("link", { name: new RegExp(text.nav.arcade) });

/** The ARCADE page's cards in `text`'s language. */
const arcadeList = (page: Page, text: InterfaceText) =>
  page.getByRole("navigation", { name: text.arcadePage.listLabel });

async function expectIn(page: Page, lang: string) {
  await expect(page.locator("html")).toHaveAttribute("lang", lang);
}

guest.describe("in English for Korean speakers", () => {
  guest.use({ guestPack: "en-ko" });

  guest(
    "a course in another language shows it on every page after it, by link and Back, with no page load",
    async ({ page, context, baseURL, browserName }) => {
      await page.goto("/arcade");
      await expect(arcadeList(page, ko)).toBeVisible();
      await expectIn(page, "ko");
      await expect(page).toHaveTitle(new RegExp(ko.nav.arcadeTitle));

      const back = page.getByRole("link", { name: ko.nav.backAria });

      await expectHydrated(back);
      await back.click();
      await expect(arcadeCard(page, ko)).toBeVisible();
      // Gone after a page load: every step below is a client navigation.
      await page.evaluate(() => {
        Object.assign(window, { sameDocument: true });
      });

      const logo = page.getByRole("link", {
        name: textIn("ko")("nav.logoAria", { game: GAME_NAME }),
      });

      await expectHydrated(logo);
      await logo.click();
      // The language step is in the player language, the browser's English.
      await expect(
        page.getByRole("heading", { name: en.nav.languageHeading }),
      ).toBeVisible();
      const korean = page.getByRole("radio", { name: /KOREAN/ });
      const continueButton = page.getByRole("button", {
        name: en.nav.continue,
      });

      // The step streams in as HTML before React owns it: a tap before then does nothing.
      await expectHydrated(korean);
      await korean.click();
      await expectHydrated(continueButton);

      // WebKit drops a Secure cookie over http://localhost, where the tests run
      // (players are on https), so it gets the new course's cookie before
      // CONTINUE: after it, the hub's links are already fetched for the old one.
      if (browserName === "webkit") {
        await context.addCookies([
          { name: PACK_COOKIE, value: "ko-en", url: baseURL },
        ]);
      }

      await continueButton.click();

      await expect(page).toHaveURL("/");
      await expect(arcadeCard(page, en)).toBeVisible();
      await expectIn(page, "en");

      await arcadeCard(page, en).click();
      await expect(page).toHaveURL("/arcade");
      await expect(arcadeList(page, en)).toBeVisible();
      await expectIn(page, "en");
      await expect(page).toHaveTitle(new RegExp(en.nav.arcadeTitle));

      // Back through the course change, to the Korean pages the router kept.
      await page.goBack();
      await expect(arcadeCard(page, en)).toBeVisible();
      expect(
        await page.evaluate(() => "sameDocument" in window),
        "no page load",
      ).toBe(true);
      // Further Backs may load the page once (ADR 0037), but each lands right.
      await page.goBack();
      await expect(page).toHaveURL("/language");
      await expect(
        page.getByRole("heading", { name: en.nav.languageHeading }),
      ).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL("/");
      await expect(arcadeCard(page, en)).toBeVisible();
      await expectIn(page, "en");
      await page.goBack();
      await expect(page).toHaveURL("/arcade");
      await expect(arcadeList(page, en)).toBeVisible();
      await expectIn(page, "en");
    },
  );

  guest(
    "a shell's own address opens the page at its plain address, in the course's language",
    async ({ page }) => {
      await page.goto("/en/arcade");
      await expect(page).toHaveURL("/arcade");
      await expect(arcadeList(page, ko)).toBeVisible();

      for (const path of ["/ko", "/ko/"]) {
        await page.goto(path);
        await expect(page).toHaveURL("/");
      }

      await expect(arcadeCard(page, ko)).toBeVisible();
    },
  );

  guest(
    "an unknown address, one part or deeper, is the 404 page with a 404 status",
    async ({ page }) => {
      for (const path of ["/foo", "/foo/bar/baz", "/foo.png"]) {
        const response = await page.goto(path);

        expect(response?.status(), path).toBe(404);
        // Error pages stay in English in every course.
        await expect(
          page.getByRole("heading", { name: en.notFound.title }),
        ).toBeVisible();
      }
    },
  );
});

signedIn("signing out leaves no page showing the account", async ({ page }) => {
  // The router keeps ARCADE, signed in.
  await page.goto("/arcade");
  await expect(accountChip(page)).toBeVisible();
  await page.goto("/");
  // The loaded hub, not its loading state: a card tapped as one replaces the other is lost (#1272).
  await expect(accountChip(page)).toBeVisible();
  await arcadeCard(page, en).click();
  await expect(arcadeList(page, en)).toBeVisible();
  await page.goBack();

  await expectHydrated(accountChip(page));
  await accountChip(page).click();
  await page
    .getByRole("menu")
    .getByRole("menuitem", { name: en.account.signOut })
    .click();
  await expect(signInButton(page)).toBeVisible();

  await arcadeCard(page, en).click();
  await expect(arcadeList(page, en)).toBeVisible();
  await expect(signInButton(page)).toBeVisible();
  await expect(accountChip(page)).toBeHidden();

  await page.goBack();
  await expect(arcadeCard(page, en)).toBeVisible();
  await expect(accountChip(page)).toBeHidden();
  await page.goBack();
  await expect(arcadeList(page, en)).toBeVisible();
  await expect(accountChip(page)).toBeHidden();
});
