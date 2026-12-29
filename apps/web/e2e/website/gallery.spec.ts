import {
  type GalleryTopic,
  galleryTopics,
} from "@fluency-arcade/core/features/gallery/galleryTopics";
import { en } from "@fluency-arcade/core/i18n/en";
import { galleryAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { expect, type Page } from "@playwright/test";

import { PACK, test as guest } from "../fixtures/guest";
import { right, seedHistory, WORDS } from "../fixtures/history";
import { expectHydrated } from "../fixtures/hydration";
import { signInNewPlayer, test } from "../fixtures/signedIn";
import { t } from "../fixtures/text";
import {
  expectHeldWhileLoading,
  expectSignInPanel,
  failRead,
  GAME_APP,
} from "./site";

/**
 * The new website's gallery (#1550): today's page, whose parts have their own
 * tests (`gallery.spec.ts`), read here from the API with the visitor's cookie.
 */

const TOPIC = "food";
const NAME = en.topics.names[TOPIC];
const PATH = `/wordbook/gallery?course=${PACK}`;

/** PACK's words in TOPIC. */
const FOOD = WORDS.filter((w) => "topics" in w && w.topics?.includes(TOPIC));

const blankTopics = async (): Promise<GalleryTopic[]> =>
  galleryTopics(await loadPack(PACK), []);

const meet = (userId: string, count: number) =>
  seedHistory(userId, [
    { daysAgo: 0, rounds: FOOD.slice(0, count).map((w) => right(w)) },
  ]);

/** The name of TOPIC's picture with `met` words met and none painted. */
async function pictureName(met: number) {
  const words =
    (await blankTopics()).find((at) => at.topic === TOPIC)?.words ?? 0;

  return t("gallery.pictureAria", {
    name: NAME,
    painted: 0,
    words,
    sketched: met,
  });
}

const plusses = (page: Page) => page.getByRole("main").getByText(/^\+\d+$/);

test("GALLERY draws in the pixels new since the last visit, a picture opens big, its STUDY leads to the game app, and BACK to the Wordbook", async ({
  page,
  signedIn,
}) => {
  await page.goto(PATH);
  await expectHydrated(
    page.getByRole("button", { name: await pictureName(0) }),
  );
  await expect
    .poll(() =>
      page.evaluate(
        (id) => Object.keys(localStorage).some((k) => k.includes(id)),
        signedIn.id,
      ),
    )
    .toBe(true);
  await expect(plusses(page)).toHaveCount(0);

  await meet(signedIn.id, 5);
  await page.goto(`/wordbook?course=${PACK}`);

  const link = page.getByRole("link", { name: en.gallery.title, exact: true });

  await expectHydrated(link);
  await expectHeldWhileLoading(page, link);
  await expect(page).toHaveURL(PATH);

  const picture = page.getByRole("button", { name: await pictureName(5) });

  // Each new pixel is drawn in a group of its own, by the browser only.
  await expect(picture.locator("svg g")).not.toHaveCount(0);
  await expect(plusses(page).first()).toBeVisible();

  await picture.click();

  const dialog = page.getByRole("dialog", { name: NAME });
  const study = await dialog.getByRole("link").getAttribute("href");
  const url = new URL(study ?? "");

  expect(`${url.origin}${url.pathname}`).toBe(`${GAME_APP}/study/session`);
  expect(Object.fromEntries(url.searchParams)).toEqual({
    topic: TOPIC,
    course: PACK,
  });

  // Escape closes the picture before it is BACK.
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(PATH);
  await page.getByRole("link", { name: en.nav.backAria, exact: true }).click();
  await expect(page).toHaveURL(`/wordbook?course=${PACK}`);

  // The browser's Back shows the gallery again, with nothing new.
  await page.goBack();
  await expect(picture).toBeVisible();
  await expect(plusses(page)).toHaveCount(0);
});

test("pictures that didn't load say so, and TRY AGAIN shows them", async ({
  page,
  context,
  baseURL,
  signedIn,
}) => {
  await meet(signedIn.id, 1);

  const mend = await failRead(context, baseURL, galleryAddress(PACK));

  await page.goto(PATH);

  const retry = page
    .getByRole("alert")
    .getByRole("button", { name: en.wordbook.retry });

  await expectHydrated(retry);
  await mend();
  await retry.click();
  await expect(
    page.getByRole("button", { name: await pictureName(1) }),
  ).toBeVisible();
});

guest(
  "a visitor who isn't signed in sees every topic's blank frame and the sign-in message, whose button opens the sign-in panel",
  async ({ page }) => {
    await page.goto(PATH);

    for (const { topic } of await blankTopics()) {
      await expect(
        page.getByRole("main").getByText(en.topics.names[topic], {
          exact: true,
        }),
      ).toBeVisible();
    }

    await expectSignInPanel(page);
  },
);

guest(
  "two players reading at once each see only their own pictures",
  async ({ browser, baseURL }) => {
    const players = await Promise.all(
      [2, 4].map(async (met) => {
        const context = await browser.newContext({ baseURL });
        const { id } = await signInNewPlayer(context, baseURL ?? "");

        await meet(id, met);

        return { context, name: await pictureName(met) };
      }),
    );
    const names = players.map((p) => p.name);

    await Promise.all(
      Array.from({ length: 5 }).flatMap(() =>
        players.map(async ({ context, name: own }) => {
          const html = await (await context.request.get(PATH)).text();

          for (const name of names) {
            expect(html.includes(name), name).toBe(name === own);
          }
        }),
      ),
    );
    await Promise.all(players.map(({ context }) => context.close()));
  },
);
