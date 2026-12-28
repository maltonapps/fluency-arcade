import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { modeName } from "@fluency-arcade/core/game/modeName";
import { en } from "@fluency-arcade/core/i18n/en";
import { INTERFACE_LANG_CODES } from "@fluency-arcade/core/i18n/interfaceLangs";
import { MESSAGES } from "@fluency-arcade/core/i18n/messages";
import { expect, test } from "@playwright/test";
import { createTranslator } from "use-intl";

import {
  learnCourses,
  learnLang,
  learnPath,
} from "@fluency-arcade/web-ui/features/learn/learnPage.ts";

/** One language page per interface language, read with JavaScript off, and the game page it links to. */
for (const lang of INTERFACE_LANG_CODES) {
  test(`a Learn page in ${lang} works with no JavaScript`, async ({ page }) => {
    const course = learnCourses().find((c) => learnLang(c) === lang);

    if (!course) {
      throw new Error(`No course is learned from ${lang}`);
    }

    const t = createTranslator({
      locale: lang,
      messages: await MESSAGES[lang](),
    });
    const game = modeName(t, "typing-race");
    const play = page.getByRole("link", { name: t("learn.play"), exact: true });

    await page.goto(learnPath(course));
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(
      page.getByRole("heading", { level: 1, name: course.target.nativeName }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: t("learn.wordsHeading") }),
    ).toBeVisible();
    await expect(play.first()).toHaveAttribute(
      "href",
      `https://play.fluencyarcade.com/?course=${course.id}`,
    );

    await page.getByRole("link", { name: new RegExp(game, "i") }).click();
    await expect(page).toHaveURL(`${learnPath(course)}/avalanche-run`);
    await expect(
      page.getByRole("heading", { level: 1, name: game.toUpperCase() }),
    ).toBeVisible();
    await expect(play.first()).toHaveAttribute(
      "href",
      `https://play.fluencyarcade.com/?course=${course.id}&game=avalanche-run`,
    );
  });
}

test("an unknown language or game answers 404", async ({ page }) => {
  for (const path of ["/learn/nope", "/learn/korean/nope"]) {
    const answer = await page.goto(path);

    expect(answer?.status()).toBe(404);
    await expect(page).toHaveTitle(`${en.notFound.pageTitle} · ${GAME_NAME}`);
    await expect(
      page.getByRole("heading", { name: en.notFound.title }),
    ).toBeVisible();
    await expect(page.getByText(en.notFound.body)).toHaveCSS(
      "font-family",
      /Jua/,
    );
  }
});

test("a page's address has no slash at the end", async ({ page }) => {
  await page.goto("/learn/korean/");
  await expect(page).toHaveURL("/learn/korean");
});

test("an address that isn't the live one keeps search engines away", async ({
  request,
}) => {
  const robots = await request.get("/robots.txt");

  expect(await robots.text()).toBe("User-Agent: *\nDisallow: /\n");
});
