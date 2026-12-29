import { PACK_COOKIE } from "@fluency-arcade/core/features/language/packCookie";
import { en } from "@fluency-arcade/core/i18n/en";
import { es } from "@fluency-arcade/core/i18n/es";
import { ko } from "@fluency-arcade/core/i18n/ko";
import { coursesFor } from "@fluency-arcade/core/packs/index";
import * as schema from "@fluency-arcade/server/schema";
import {
  expect,
  type Locator,
  type Page,
  test as base,
} from "@playwright/test";
import { inArray } from "drizzle-orm";

import { expectHydrated } from "./fixtures/hydration";
import {
  PLAYER_NAME,
  signInNewPlayer,
  test as signedIn,
  testDb,
} from "./fixtures/signedIn";
import { t } from "./fixtures/text";

/** The language step's tile for English, the one course for Korean speakers. */
const englishTile = (page: Page) =>
  page.getByRole("radio", { name: /English/ });

/** The hub's ARCADE card, in the interface language given. */
const arcade = (page: Page, text: { nav: { arcade: string } }) =>
  page.getByRole("link", { name: new RegExp(text.nav.arcade) });

base.describe("a guest whose browser asks for Korean", () => {
  // The browser's languages, sent as Accept-Language.
  base.use({ locale: "ko-KR" });

  base(
    "sees the language step in Korean with only English, and the hub in Korean",
    async ({ page }) => {
      await page.goto("/");
      await expect(
        page.getByRole("heading", { name: ko.nav.languageHeading }),
      ).toBeVisible();
      await expect(page.getByRole("radio")).toHaveCount(1);
      await expectHydrated(englishTile(page));
      await expect(englishTile(page)).toBeChecked();
      await expect(page.locator("html")).toHaveAttribute("lang", "ko");
      // A guest goes by the browser's language: no I SPEAK to change it.
      await expect(
        page.getByRole("button", { name: ko.account.playerLang.title }),
      ).toHaveCount(0);

      await page.getByRole("button", { name: ko.nav.continue }).click();
      await expect(arcade(page, ko)).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", "ko");

      // Pages outside a course stay English.
      await page.goto("/privacy");
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
    },
  );
});

base(
  "a guest whose browser asks for English sees the courses learned from English, and no Korean speakers' course",
  async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: en.nav.languageHeading }),
    ).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(coursesFor("en").length);
    await expect(englishTile(page)).toHaveCount(0);
  },
);

/** I SPEAK's button on the language step, in the step's language (`text`), naming the player language. */
const playerLangButton = (
  page: Page,
  language: string,
  text: typeof en | typeof ko | typeof es = en,
) =>
  page.getByRole("button", {
    name: text.account.playerLang.buttonAria.replace("{language}", language),
  });

/** I SPEAK's menu of player languages in its open dialog, labelled in the dialog's language (`text`). */
const playerLangMenu = (dialog: Locator, text: typeof en | typeof ko = en) =>
  dialog.getByRole("combobox", { name: text.account.playerLang.label });

signedIn(
  "I SPEAK sits on the language step, not in the account menu: saving shows the new language's courses there, and the course's interface stays after a reload",
  async ({ page, context, baseURL }) => {
    await page.goto("/");

    const chip = page.getByRole("button", {
      name: t("account.accountAria", { name: PLAYER_NAME }),
    });

    await expectHydrated(chip);
    await chip.click();

    const menu = page.getByRole("menu");

    await expect(
      menu.getByRole("menuitem", { name: en.account.menu.language }),
    ).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: /I speak/i })).toHaveCount(
      0,
    );
    await menu
      .getByRole("menuitem", { name: en.account.menu.language })
      .click();
    await expect(page).toHaveURL("/language");

    const button = playerLangButton(page, "English");
    const dialog = page.getByRole("dialog", {
      name: en.account.playerLang.title,
    });

    await expectHydrated(button);

    // Closing hands focus back to the button, the second time too, once the
    // dialog's code is loaded.
    for (let i = 0; i < 2; i++) {
      await button.click();
      await expect(dialog).toBeVisible();
      await dialog
        .getByRole("button", { name: en.account.playerLang.cancel })
        .press("Enter");
      await expect(dialog).toBeHidden();
      await expect(button).toBeFocused();
    }

    await button.click();
    await expect(playerLangMenu(dialog)).toHaveValue("en");
    await playerLangMenu(dialog).selectOption({ label: "한국어" });
    await dialog
      .getByRole("button", { name: en.account.playerLang.save })
      .click();

    // The step, in Korean with its one English course, the dialog closed and
    // no failure shown.
    await expect(
      page.getByRole("heading", { name: ko.nav.languageHeading }),
    ).toBeVisible();
    await expect(page).toHaveURL("/language");
    await expect(dialog).toBeHidden();
    await expect(page.getByText(en.account.playerLang.failed)).toHaveCount(0);
    // The step is drawn again in Korean; its new I SPEAK takes the focus.
    await expect(playerLangButton(page, "한국어", ko)).toBeFocused();
    await expect(page.getByRole("radio")).toHaveCount(1);
    await expect(englishTile(page)).toBeChecked();
    await page.getByRole("button", { name: ko.nav.continue }).click();
    await expect(arcade(page, ko)).toBeVisible();

    // WebKit drops a Secure cookie over http://localhost, where the tests run
    // (players are on https), so it gets the cookie the server sent.
    const kept = (await context.cookies()).some(
      (c) => c.name === PACK_COOKIE && c.value === "en-ko",
    );

    if (!kept) {
      await context.addCookies([
        { name: PACK_COOKIE, value: "en-ko", url: baseURL },
      ]);
    }

    await page.reload();
    await expect(arcade(page, ko)).toBeVisible();
  },
);

signedIn(
  "before any course is chosen, I SPEAK's SAVE shows the new language's courses on the first step",
  async ({ page, context }) => {
    await context.clearCookies({ name: PACK_COOKIE });
    await page.goto("/");

    const button = playerLangButton(page, "English");

    await expectHydrated(button);
    await expect(page.getByRole("link", { name: en.nav.backAria })).toHaveCount(
      0,
    );
    await button.click();

    const dialog = page.getByRole("dialog", {
      name: en.account.playerLang.title,
    });

    await playerLangMenu(dialog).selectOption({ label: "한국어" });
    await dialog
      .getByRole("button", { name: en.account.playerLang.save })
      .click();
    await expect(
      page.getByRole("heading", { name: ko.nav.languageHeading }),
    ).toBeVisible();
    await expect(page).toHaveURL("/");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("radio")).toHaveCount(1);
  },
);

signedIn(
  "a SAVE between two languages other than English keeps focus on I SPEAK, and coming back to the step later doesn't move focus there",
  async ({ page }) => {
    await page.goto("/language");

    const saveAs = async (
      opener: ReturnType<typeof playerLangButton>,
      text: typeof en | typeof ko,
      language: string,
    ) => {
      await opener.click();

      const dialog = page.getByRole("dialog", {
        name: text.account.playerLang.title,
      });

      await playerLangMenu(dialog, text).selectOption({ label: language });
      await dialog
        .getByRole("button", { name: text.account.playerLang.save })
        .click();
      await expect(dialog).toBeHidden();
    };

    await expectHydrated(playerLangButton(page, "English"));
    await saveAs(playerLangButton(page, "English"), en, "한국어");
    await expect(playerLangButton(page, "한국어", ko)).toBeFocused();
    await saveAs(playerLangButton(page, "한국어", ko), ko, "Español");
    await expect(playerLangButton(page, "Español", es)).toBeFocused();

    // Back to the hub, then to the step again from the account menu.
    await page.getByRole("link", { name: es.nav.backAria }).click();

    const chip = page.getByRole("button", {
      name: t("account.accountAria", { name: PLAYER_NAME }),
    });

    await expectHydrated(chip);
    await chip.click();
    await page
      .getByRole("menu")
      .getByRole("menuitem", { name: en.account.menu.language })
      .click();
    await expect(page).toHaveURL("/language");
    await expect(playerLangButton(page, "Español", es)).toBeVisible();
    await expect(playerLangButton(page, "Español", es)).not.toBeFocused();
  },
);

signedIn(
  "I SPEAK's SAVE changes nobody's language once another account is signed in (#1566)",
  async ({ page, context, baseURL, signedIn: first }) => {
    await page.goto("/language");

    const button = playerLangButton(page, "English");

    await expectHydrated(button);
    // As a sign-out and a sign-in in another tab leave it: this page isn't told.
    await context.clearCookies();

    const second = await signInNewPlayer(context, baseURL ?? "");

    await button.click();

    const dialog = page.getByRole("dialog", {
      name: en.account.playerLang.title,
    });

    await playerLangMenu(dialog).selectOption({ label: "한국어" });
    await dialog
      .getByRole("button", { name: en.account.playerLang.save })
      .click();
    await expect(dialog.getByText(en.account.playerLang.failed)).toBeVisible();
    expect(
      await testDb
        .select({ playerLang: schema.user.playerLang })
        .from(schema.user)
        .where(inArray(schema.user.id, [first.id, second.id])),
    ).toEqual([{ playerLang: null }, { playerLang: null }]);
  },
);

for (const width of [320, 390]) {
  signedIn(
    `at ${width}px, I SPEAK's dialog fits the screen: nothing in it scrolls sideways`,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto("/language");

      const button = playerLangButton(page, "English");

      await expectHydrated(button);
      await button.click();

      const dialog = page.getByRole("dialog", {
        name: en.account.playerLang.title,
      });

      await expect(playerLangMenu(dialog)).toBeVisible();

      const sideways = await dialog.evaluate((el) => {
        const all = [el, ...el.querySelectorAll("*")];
        const wide = all.filter((e) => e.scrollWidth > e.clientWidth);
        const box = el.getBoundingClientRect();

        return {
          wide: wide.map((e) => e.outerHTML.slice(0, 80)),
          page:
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
          outside: box.left < 0 || box.right > window.innerWidth,
        };
      });

      expect(sideways).toEqual({ wide: [], page: false, outside: false });
    },
  );
}

signedIn(
  "keyboard alone opens I SPEAK, chooses a language, saves and lands back on I SPEAK",
  async ({ page, isMobile }) => {
    signedIn.skip(isMobile, "A phone has no keyboard to tab with.");
    await page.goto("/language");

    const button = playerLangButton(page, "English");
    const dialog = page.getByRole("dialog", {
      name: en.account.playerLang.title,
    });

    await expectHydrated(button);
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();

    const menu = playerLangMenu(dialog);

    // The dialog opens on its close button; the menu is next.
    await expect(
      dialog.getByRole("button", { name: t("title.close") }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(menu).toBeFocused();

    // A closed native menu steps to the next language on ↓: English, Español.
    await page.keyboard.press("ArrowDown");
    await expect(menu).toHaveValue("es");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(
      dialog.getByRole("button", { name: en.account.playerLang.save }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(playerLangButton(page, "Español", es)).toBeFocused();
  },
);
