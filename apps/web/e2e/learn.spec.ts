import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { PACK_COOKIE } from "@fluency-arcade/core/features/language/packCookie";
import { en } from "@fluency-arcade/core/i18n/en";
import { ko } from "@fluency-arcade/core/i18n/ko";
import {
  getPackShell,
  listPacks,
  loadPack,
} from "@fluency-arcade/core/packs/index";
import { expect, test } from "@playwright/test";

import {
  learnContent,
  learnCourses,
  learnLang,
  learnPath,
} from "@fluency-arcade/web-ui/features/learn/learnPage.ts";

import { textIn } from "./fixtures/text";

const korean = getPackShell("ko-en").meta;

/**
 * Each language's public page, on a first visit (no language picked yet):
 * it shows the language, and PLAY picks its pack and opens the hub, all in
 * the course's base language (#1067).
 */
for (const pack of learnCourses()) {
  test(`the ${pack.id} page leads into play`, async ({ page }) => {
    const t = textIn(learnLang(pack));
    const [easy] = learnContent(await loadPack(pack.id)).difficulties;

    await page.goto(learnPath(pack));
    await expect(
      page.getByRole("heading", { level: 1, name: pack.target.nativeName }),
    ).toBeVisible();
    await expect(
      page.getByRole("img", { name: t("learn.wordsCount", { n: easy.count }) }),
    ).toBeVisible();
    const choice = page.waitForResponse(
      async (r) =>
        (await r.headerValue("set-cookie"))?.includes(
          `${PACK_COOKIE}=${pack.id}`,
        ) === true,
    );

    // A form, so it works before hydration too.
    await page
      .getByRole("button", { name: t("learn.play") })
      .first()
      .click();
    await choice;
    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("link", { name: new RegExp(t("nav.arcade")) }),
    ).toBeVisible();
  });
}

/**
 * English for Korean speakers' page and its game pages (#1067): at their
 * own address, in Korean, with `lang="ko"`; Korean's page stays in English.
 */
test("a course learned from Korean has its pages in Korean", async ({
  page,
}) => {
  const course = getPackShell("en-ko").meta;
  const name = ko.modes["typing-race"];

  await page.goto("/learn/english-for-korean-speakers");
  await expect(
    page.getByText(
      textIn("ko")("learn.eyebrow", {
        language: course.target.name,
        base: course.base.name,
      }),
    ),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ko");
  await expect(
    page.getByRole("link", {
      name: textIn("ko")("learn.logoAria", { game: GAME_NAME }),
    }),
  ).toBeVisible();
  await expect(page).toHaveTitle(new RegExp(course.target.name));

  await page.getByRole("link", { name: new RegExp(name, "i") }).click();
  await expect(page).toHaveURL(
    "/learn/english-for-korean-speakers/avalanche-run",
  );
  await expect(
    page.getByRole("heading", { level: 1, name: name.toUpperCase() }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ko");

  await page.goto(learnPath(korean));
  await expect(
    page.getByRole("button", { name: en.learn.play }).first(),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

// Spanish has more than 999 words, so its count reads with a separator.
test("the Spanish page groups its word count", async ({ page }) => {
  const meta = listPacks().find((p) => p.target.name === "Spanish");

  if (!meta) {
    throw new Error("No Spanish pack");
  }

  const { counts } = learnContent(await loadPack(meta.id));
  const words = new Intl.NumberFormat("en").format(counts.words);

  await page.goto(learnPath(meta));
  await expect(
    page.getByText(`${words} ${meta.target.name} words`),
  ).toBeVisible();
});

/**
 * A language game page (#895), opened from its language page: PLAY picks
 * the language and opens the game's ready screen. Avalanche run, as it
 * needs no voice on the test browsers.
 */
test("a language page's game page leads into that game", async ({ page }) => {
  const name = en.modes["typing-race"];

  await page.goto(learnPath(korean));
  await page.getByRole("link", { name: new RegExp(name, "i") }).click();
  await expect(page).toHaveURL("/learn/korean/avalanche-run");
  await expect(
    page.getByRole("heading", { level: 1, name: name.toUpperCase() }),
  ).toBeVisible();
  await expect(page).toHaveTitle(new RegExp(`^${name}: a Korean typing game`));
  const choice = page.waitForResponse(
    async (r) =>
      (await r.headerValue("set-cookie"))?.includes(`${PACK_COOKIE}=ko-en`) ===
      true,
  );

  // A form, so it works before hydration too.
  await page.getByRole("button", { name: en.learn.play }).first().click();
  await choice;
  await expect(page).toHaveURL("/arcade/avalanche-run");
  await expect(page.getByRole("button", { name: en.start })).toBeVisible();
});

test("Ticket office's page shows what travellers ask for", async ({ page }) => {
  await page.goto("/learn/spanish/ticket-office");
  await expect(
    page.getByRole("heading", { name: en.learn.ticketHeading }),
  ).toBeVisible();
});

test("a game with no page shows the 404 page", async ({ page }) => {
  await page.goto("/learn/korean/nope");
  await expect(
    page.getByRole("heading", { name: en.notFound.title }),
  ).toBeVisible();
});
