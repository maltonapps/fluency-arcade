import { galleryTopics } from "@fluency-arcade/core/features/gallery/galleryTopics";
import { paintCutOffs } from "@fluency-arcade/core/features/gallery/paintedCells";
import { en } from "@fluency-arcade/core/i18n/en";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { expect, type Page } from "@playwright/test";

import { seenKey } from "../src/features/gallery/seenPaint";
import { isGold } from "./fixtures/colour";
import { PACK, test as guest } from "./fixtures/guest";
import { right, seedHistory, WORDS } from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { signInNewPlayer, test } from "./fixtures/signedIn";
import { option } from "./fixtures/study";
import { t } from "./fixtures/text";

/**
 * The gallery (#1292): a framed pixel picture per topic that fills in as
 * the account learns the topic's words. A picture opens big with its three
 * counts, STUDY opens study mode on the topic, a later visit says how many
 * pixels are new, and a guest is asked to sign in.
 */

const TOPIC = "food";
const NAME = en.topics.names[TOPIC];

/** PACK's words in TOPIC, in pack order. */
const FOOD = WORDS.filter((w) => "topics" in w && w.topics?.includes(TOPIC));

const frames = (page: Page) =>
  page.getByRole("list", { name: en.gallery.framesLabel });

/** TOPIC's frame. */
const frame = (page: Page) =>
  frames(page)
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: NAME, exact: true }) });

/** STUDY for TOPIC, in its frame or its opened picture. */
const STUDY = t("wordbook.focus.weakTopicStudyAria", {
  name: NAME.toLowerCase(),
});

/** PACK's topics as a new account's gallery shows them. */
const blankTopics = async () => galleryTopics(await loadPack(PACK), []);

test("a picture opens by keyboard with its topic's three counts, and STUDY opens study mode on the topic", async ({
  page,
  signedIn,
}) => {
  const topics = await blankTopics();
  const words = topics.find((at) => at.topic === TOPIC)?.words ?? 0;
  const [solid, met] = FOOD;

  // One word right over two months (SOLID: painted), one met yesterday (sketched).
  await seedHistory(signedIn.id, [
    ...[60, 55, 40].map((daysAgo) => ({ daysAgo, rounds: [right(solid)] })),
    { daysAgo: 1, rounds: [right(solid), right(met)] },
  ]);
  await page.goto("/wordbook/gallery");

  await expect(
    page.getByRole("heading", { name: en.gallery.title, level: 1 }),
  ).toBeVisible();
  await expect(frames(page).getByRole("listitem")).toHaveCount(topics.length);
  await expect(frame(page)).toContainText(
    t("gallery.painted", { painted: 1, words }),
  );

  const picture = frame(page).getByRole("button", {
    name: t("gallery.pictureAria", {
      name: NAME,
      painted: 1,
      words,
      sketched: 1,
    }),
  });

  await expectHydrated(picture);
  await picture.focus();
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog", { name: NAME });

  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("listitem")).toHaveText([
    t("gallery.counts.painted", { n: 1 }),
    t("gallery.counts.sketched", { n: 1 }),
    t("gallery.counts.blank", { n: words - 2 }),
  ]);
  await expect(dialog.getByRole("link", { name: STUDY })).toHaveAttribute(
    "href",
    `/study/session?topic=${TOPIC}`,
  );

  // The pop-up's STUDY is its main action; the one under each picture is quiet (#1349).
  expect(await isGold(dialog.getByRole("link", { name: STUDY }))).toBe(true);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(picture).toBeFocused();
  expect(await isGold(frame(page).getByRole("link", { name: STUDY }))).toBe(
    false,
  );

  await frame(page).getByRole("link", { name: STUDY }).click();
  // Study mode keeps the topic and takes it out of the address as it opens.
  await expect(page).toHaveURL(/\/study\/session$/);
  await expect(option(page, en.study.board.topic)).toHaveValue(TOPIC);
});

/** The gallery opened from the study hub's card, as a player comes to it: its frames mount in the browser. */
async function openFromStudyHub(page: Page) {
  const card = page
    .getByRole("navigation", { name: en.study.hubLabel })
    .getByRole("link", { name: en.gallery.title, exact: true });

  await expectHydrated(card);
  await card.click();
  await expect(page).toHaveURL("/wordbook/gallery");
  await expectHydrated(frame(page).getByRole("button"));
}

/**
 * The gallery opened at its address, once this browser holds what the visit
 * showed `userId`: the counts are stored after the frames hydrate, and the
 * next visit is compared with them.
 */
async function firstVisit(page: Page, userId: string) {
  await page.goto("/wordbook/gallery");
  await expectHydrated(frame(page).getByRole("button"));
  await expect
    .poll(() =>
      page.evaluate((key) => localStorage.getItem(key), seenKey(userId, PACK)),
    )
    .not.toBeNull();
}

/** The words met between two visits: enough new pixels that the last ones draw in after a second, where a pixel once vanished again. */
const MET = FOOD.slice(0, 5);

/** MET, each answered right once today. */
const meetWords = (userId: string) =>
  seedHistory(userId, [{ daysAgo: 0, rounds: MET.map((w) => right(w)) }]);

/** Every `+n` on show. */
const plusses = (page: Page) => frames(page).getByText(/^\+\d+$/);

/** The picture's pixels still drawing in or not there yet: none once the draw-in is over. */
const hiddenPixels = (page: Page) =>
  frame(page)
    .getByRole("button")
    .evaluate(
      (el) =>
        [...el.querySelectorAll("svg g")].filter(
          (pixel) => getComputedStyle(pixel).opacity !== "1",
        ).length,
    );

/** TOPIC's picture with MET of its `words` met and none painted. */
const metPicture = (page: Page, words: number) =>
  frame(page).getByRole("button", {
    name: t("gallery.pictureAria", {
      name: NAME,
      painted: 0,
      words,
      sketched: MET.length,
    }),
  });

/** The animations running or waiting in TOPIC's picture. */
const drawing = (page: Page) =>
  frame(page)
    .getByRole("button")
    .evaluate((el) => el.getAnimations({ subtree: true }).length);

/** The pixels of TOPIC's picture set to draw in, each in a group of its own. */
const drawnIn = (page: Page) =>
  frame(page).getByRole("button").locator("svg g");

test("a new account's frames are blank; the next visit draws the new pixels in and counts them until the page is left", async ({
  page,
  signedIn,
}) => {
  const topics = await blankTopics();
  const words = topics.find((at) => at.topic === TOPIC)?.words ?? 0;
  // The pixels the met words sketch in.
  const fresh = paintCutOffs({ words, met: MET.length, painted: 0 }).sketched;
  const plus = frame(page).getByText(`+${String(fresh)}`, { exact: true });

  await firstVisit(page, signedIn.id);
  await expect(frames(page).getByRole("listitem")).toHaveCount(topics.length);
  await expect(frame(page)).toContainText(
    t("gallery.painted", { painted: 0, words }),
  );
  await expect(plusses(page)).toHaveCount(0);

  await meetWords(signedIn.id);
  await page.goto("/study");
  await openFromStudyHub(page);

  await expect(plus).toBeVisible();
  await expect(
    frame(page).getByText(t("gallery.freshAria", { n: fresh })),
  ).toBeAttached();
  await expect(drawnIn(page)).toHaveCount(fresh);
  // Some are due after a second.
  expect(
    await drawnIn(page).evaluateAll((pixels) =>
      Math.max(
        ...pixels.map((pixel) =>
          parseFloat(getComputedStyle(pixel).animationDelay),
        ),
      ),
    ),
  ).toBeGreaterThanOrEqual(1);
  // Every new pixel is there once the draw-in is over, the last ones too.
  await expect.poll(() => drawing(page)).toBe(0);
  expect(await hiddenPixels(page)).toBe(0);
  await expect(plus).toBeVisible();

  // Left by a link and opened again: seen now, so nothing is new or draws in.
  await page.getByRole("link", { name: en.nav.backAria, exact: true }).click();
  await expect(page).toHaveURL("/study");
  await openFromStudyHub(page);
  await expect(metPicture(page, words)).toBeVisible();
  await expect(plusses(page)).toHaveCount(0);
  await expect(drawnIn(page)).toHaveCount(0);

  // And on a full load after it.
  await page.reload();
  await expectHydrated(frame(page).getByRole("button"));
  await expect(plusses(page)).toHaveCount(0);
});

test("on a full page load the new pixels are counted", async ({
  page,
  signedIn,
}) => {
  await firstVisit(page, signedIn.id);
  await meetWords(signedIn.id);
  await page.reload();

  await expect(frame(page).getByText(/^\+\d+$/)).toBeVisible();
});

test("a second account in the same browser starts on its own first visit", async ({
  page,
  context,
  baseURL,
  signedIn,
}) => {
  const words =
    (await blankTopics()).find((at) => at.topic === TOPIC)?.words ?? 0;

  // The first account's visit, nothing met, kept by this browser.
  await firstVisit(page, signedIn.id);

  const second = await signInNewPlayer(context, baseURL ?? "");

  await meetWords(second.id);
  await page.goto("/study");
  await openFromStudyHub(page);

  // A first visit draws at once, with no +n.
  await expect(metPicture(page, words)).toBeVisible();
  await expect(plusses(page)).toHaveCount(0);
});

test("with less motion asked for, new pixels are counted but don't draw in", async ({
  page,
  signedIn,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await firstVisit(page, signedIn.id);
  await meetWords(signedIn.id);
  await page.goto("/study");
  await openFromStudyHub(page);

  await expect(frame(page).getByText(/^\+\d+$/)).toBeVisible();
  expect(await drawing(page)).toBe(0);
  expect(await hiddenPixels(page)).toBe(0);
});

guest(
  "a guest's gallery shows the topics' blank frames under the sign-in ask, with no STUDY",
  async ({ page }) => {
    const topics = await blankTopics();
    const main = page.getByRole("main");

    await page.goto("/wordbook/gallery");
    await expect(main.getByText(en.wordbook.guestTitle)).toBeVisible();
    await expect(
      main.getByRole("button", { name: en.account.signIn, exact: true }),
    ).toBeVisible();

    for (const at of topics) {
      await expect(
        main.getByText(en.topics.names[at.topic], { exact: true }),
      ).toBeVisible();
    }

    // Nothing to press but the sign-in ask: no picture opens and no STUDY.
    await expect(main.getByRole("link")).toHaveCount(0);
    await expect(main.getByRole("button")).toHaveCount(1);
  },
);
