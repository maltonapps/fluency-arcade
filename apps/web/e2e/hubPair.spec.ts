import { de } from "@fluency-arcade/core/i18n/de";
import { en } from "@fluency-arcade/core/i18n/en";
import { es } from "@fluency-arcade/core/i18n/es";
import { fr } from "@fluency-arcade/core/i18n/fr";
import { ja } from "@fluency-arcade/core/i18n/ja";
import { ko } from "@fluency-arcade/core/i18n/ko";
import { pl } from "@fluency-arcade/core/i18n/pl";
import { zh } from "@fluency-arcade/core/i18n/zh";
import { expect, type Page } from "@playwright/test";

import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { test as signedIn } from "./fixtures/signedIn";

/**
 * The hub's LESSONS and WORDBOOK (#1416), the pair of half-size cards after
 * STORY, ARCADE, DAILY and TRAINING: what each opens, for a guest too, where every
 * BACK goes now the STUDY menu is gone, and the old `/study` links.
 */

const card = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: en.nav.areasLabel })
    .getByRole("link", { name, exact: true });

/** The top bar's BACK, landing on `to`. */
async function back(page: Page, to: string) {
  const link = page.getByRole("link", { name: en.nav.backAria, exact: true });

  await expectHydrated(link);
  await link.click();
  await expect(page).toHaveURL(to);
}

test("the hub's LESSONS and WORDBOOK open for a guest, and BACK and Escape come back to the hub", async ({
  page,
}) => {
  await page.goto("/");

  for (const leave of ["BACK", "Escape"]) {
    for (const [name, url] of [
      [en.lessons.title, "/study/lessons"],
      [en.wordbook.title, "/wordbook"],
    ] as const) {
      await expectHydrated(card(page, name));
      await card(page, name).click();
      await expect(page).toHaveURL(url);
      await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();

      if (url === "/wordbook") {
        await expect(
          page.getByRole("main").getByText(en.wordbook.guestTitle),
        ).toBeVisible();
      }

      if (leave === "BACK") {
        await back(page, "/");
      } else {
        await expectHydrated(
          page.getByRole("link", { name: en.nav.backAria, exact: true }),
        );
        await page.keyboard.press("Escape");
        await expect(page).toHaveURL("/");
      }
    }
  }
});

// One page load each: a load that cuts off BACK's own request makes Next.js load BACK's page over it.
for (const [name, url] of [
  ["PRACTISE", "/study/session"],
  ["the Gallery", "/wordbook/gallery"],
] as const) {
  test(`BACK from ${name} goes to the Wordbook`, async ({ page }) => {
    await page.goto(url);
    await back(page, "/wordbook");
  });

  test(`Escape from ${name} goes to the Wordbook`, async ({ page }) => {
    await page.goto(url);
    await expectHydrated(
      page.getByRole("link", { name: en.nav.backAria, exact: true }),
    );
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL("/wordbook");
  });
}

test("BACK from a scene's PRACTISE goes to the scene", async ({ page }) => {
  await page.goto("/study/session?scene=cafe");
  await back(page, "/story/cafe");
});

test("PRACTISE's top bar has no link to the Wordbook but BACK", async ({
  page,
}) => {
  await page.goto("/study/session");

  const bar = page.getByRole("banner");

  await expect(
    bar.getByRole("heading", { name: en.study.practise, level: 1 }),
  ).toBeVisible();
  await expect(bar.getByRole("link")).toHaveCount(1);
});

test("an old link to the STUDY menu opens the hub, by a redirect browsers don't keep", async ({
  page,
}) => {
  await page.goto("/study");
  await expect(page).toHaveURL("/");
  await expect(card(page, en.lessons.title)).toBeVisible();

  const response = await page.request.get("/study", { maxRedirects: 0 });

  expect(response.status()).toBe(307);
});

for (const deck of ["deck=due", "missed=word.dog&from=daily", "scene=cafe"]) {
  test(`an old study link with ?${deck} opens the options board`, async ({
    page,
  }) => {
    await page.goto(`/study?${deck}`);
    await expect(page).toHaveURL(`/study/session?${deck}`);
  });
}

signedIn(
  "the arrow keys move between DAILY and TRAINING and LESSONS and WORDBOOK, and within each pair",
  async ({ page }) => {
    await page.goto("/");

    const daily = card(page, en.daily.tag);
    const training = card(page, en.training.title);
    const lessons = card(page, en.lessons.title);
    const wordbook = card(page, en.wordbook.title);

    await expectHydrated(daily);

    // A phone has each pair side by side, one under the other; a desktop has
    // each one's cards one over the other, the pairs beside each other.
    const phone = (page.viewportSize()?.width ?? 0) < 600;
    const [to, within, out, first] = phone
      ? (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"] as const)
      : (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"] as const);

    for (const height of phone ? [844] : [800, 608]) {
      await page.setViewportSize({ width: phone ? 390 : 1366, height });
      await daily.focus();
      await page.keyboard.press(to);
      await expect(lessons).toBeFocused();
      await page.keyboard.press(within);
      await expect(wordbook).toBeFocused();
      await page.keyboard.press(out);
      await expect(training).toBeFocused();
      await page.keyboard.press(first);
      await expect(daily).toBeFocused();
    }
  },
);

signedIn("DAILY is orange, and ARCADE yellow", async ({ page }) => {
  await page.goto("/");
  await expect(card(page, en.daily.tag)).toHaveCSS(
    "border-top-color",
    "rgb(255, 138, 61)",
  );
  await expect(card(page, en.nav.arcade)).toHaveCSS(
    "border-top-color",
    "rgb(255, 210, 63)",
  );
});

test("LESSONS and WORDBOOK are side by side on a phone and an upright tablet, and one over the other in the last column on a wide one", async ({
  page,
}) => {
  await page.goto("/");
  await expectHydrated(card(page, en.lessons.title));

  const box = async (name: string) => {
    const at = await card(page, name).boundingBox();

    expect(at?.width).toBeGreaterThan(0);

    return at ?? { x: 0, y: 0, width: 0, height: 0 };
  };
  const phone = (page.viewportSize()?.width ?? 0) < 600;

  for (const [width, height] of phone
    ? [
        [320, 568],
        [390, 844],
      ]
    : [
        [820, 1180],
        [1180, 820],
        [1280, 800],
      ]) {
    await page.setViewportSize({ width, height });

    const arcade = await box(en.nav.arcade);
    const lessons = await box(en.lessons.title);
    const wordbook = await box(en.wordbook.title);

    // Two equal halves.
    expect(Math.abs(lessons.width - wordbook.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(lessons.height - wordbook.height)).toBeLessThanOrEqual(1);

    if (width < height) {
      expect(Math.abs(lessons.y - wordbook.y)).toBeLessThanOrEqual(1);
      expect(wordbook.x).toBeGreaterThan(lessons.x + lessons.width);
      expect(lessons.y).toBeGreaterThan(arcade.y + arcade.height);
    } else {
      expect(Math.abs(lessons.x - wordbook.x)).toBeLessThanOrEqual(1);
      expect(wordbook.y).toBeGreaterThan(lessons.y + lessons.height);
      expect(lessons.x).toBeGreaterThan(arcade.x + arcade.width);
      // Together as tall as a big card.
      expect(Math.abs(lessons.y - arcade.y)).toBeLessThanOrEqual(1);
      expect(
        Math.abs(wordbook.y + wordbook.height - (arcade.y + arcade.height)),
      ).toBeLessThanOrEqual(1);
    }
  }
});

test("on a desktop a big hub card has a 150px picture and a 34px name (round 77)", async ({
  page,
}) => {
  test.skip(
    (page.viewportSize()?.width ?? 0) < 1200,
    "a phone or tablet stacks the cards in rows, with their own sizes",
  );

  await page.goto("/");

  const arcade = card(page, en.nav.arcade);

  await expectHydrated(arcade);

  expect((await arcade.locator("svg").first().boundingBox())?.width).toBe(150);
  await expect(arcade.getByText(en.nav.arcade)).toHaveCSS("font-size", "34px");
});

/** A course for each interface language (the course's base language, ADR 0037). */
const INTERFACES = [
  ["es-en", en],
  ["en-de", de],
  ["en-es", es],
  ["en-fr", fr],
  ["en-pl", pl],
  ["en-ja", ja],
  ["en-ko", ko],
  ["en-zh", zh],
] as const;

/** The narrowest phone, the board's, and the widest. */
const PHONES = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 599, height: 900 },
];

/**
 * 1280 wide, a short laptop window (1366 by 768 less a taskbar and the
 * browser's bars), two big screens, the narrowest screen that sets the
 * cards side by side, and upright tablets, the narrowest and the board's.
 */
const WIDE_SCREENS = [
  { width: 1280, height: 800 },
  { width: 1366, height: 608 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1400 },
  { width: 600, height: 500 },
  { width: 600, height: 960 },
  { width: 820, height: 1180 },
];

for (const [pack, messages] of INTERFACES) {
  test.describe(`in the ${pack} course's interface language`, () => {
    test.use({ guestPack: pack });

    test("every hub card's name fits inside its card, clear of its picture", async ({
      page,
    }) => {
      await page.goto("/");

      // The links, a guest's locked DAILY and TRAINING's button.
      const cards = page
        .getByRole("navigation", { name: messages.nav.areasLabel })
        .locator("a, button, [role='link']");

      await expectHydrated(cards.last());
      await page.evaluate(() => document.fonts.ready);

      const phone = (page.viewportSize()?.width ?? 0) < 600;

      for (const screen of phone ? PHONES : WIDE_SCREENS) {
        await page.setViewportSize(screen);

        const at = `at ${String(screen.width)}x${String(screen.height)}`;

        // Each piece of text in a card against the room between the
        // card's padding, less the letter spacing after its last letter.
        const over = await cards.evaluateAll((links) =>
          links.flatMap((link) => {
            const style = getComputedStyle(link);
            const room =
              link.clientWidth -
              parseFloat(style.paddingLeft) -
              parseFloat(style.paddingRight);
            const walker = document.createTreeWalker(
              link,
              NodeFilter.SHOW_TEXT,
            );
            const wide: string[] = [];

            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
              const parent = node.parentElement;
              const range = document.createRange();

              range.selectNodeContents(node);

              const width =
                range.getBoundingClientRect().width -
                (parent
                  ? parseFloat(getComputedStyle(parent).letterSpacing) || 0
                  : 0);

              if (width > room) {
                wide.push(`${node.textContent ?? ""} ${String(width)}`);
              }
            }

            return wide;
          }),
        );

        expect(over, at).toEqual([]);

        // The name is under the picture, or beside it in a row, in a short
        // window too (DAILY's flame is the tallest).
        const gaps = await cards.evaluateAll((links) =>
          links.map((link) => {
            const picture = link.querySelector("svg")?.getBoundingClientRect();
            const texts = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
            const range = document.createRange();

            range.selectNodeContents(texts.nextNode() ?? link);

            const name = range.getBoundingClientRect();

            return Math.max(
              name.top - (picture?.bottom ?? Infinity),
              name.left - (picture?.right ?? Infinity),
            );
          }),
        );

        for (const gap of gaps) {
          expect(gap, at).toBeGreaterThanOrEqual(5);
        }
      }
    });
  });
}
