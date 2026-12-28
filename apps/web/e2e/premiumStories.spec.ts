import {
  freeScenes,
  nextScene,
} from "@fluency-arcade/core/features/story/sceneList";
import {
  sceneWordIds,
  youLines,
} from "@fluency-arcade/core/features/story/scenes";
import { en } from "@fluency-arcade/core/i18n/en";
import scenesJson from "@fluency-arcade/core/packs/es-en/scenes.json";
import { scenesSchema } from "@fluency-arcade/core/packs/schema";
import * as schema from "@fluency-arcade/server/schema";
import { expect, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";

import { test as guest } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { LIVE_SITE_URL } from "./fixtures/liveSite";
import { givePremium } from "./fixtures/premium";
import { test as signedIn, testDb } from "./fixtures/signedIn";
import { build } from "./fixtures/story";
import { escapeRegExp, t } from "./fixtures/text";

/**
 * Premium stories (#1471): after the free ones in the list, open with
 * premium, locked for a free account (the premium screen) and a guest
 * (sign-in), and not there at all while premium isn't on sale. Played in
 * Spanish, the pack that has one.
 */
const SPANISH = { guestPack: "es-en", voiceLang: "es-ES" };

guest.use(SPANISH);
signedIn.use(SPANISH);

const scenes = scenesSchema.parse(scenesJson);
const free = freeScenes(scenes);
const story = scenes.find((s) => s.premium) ?? scenes[0];
const PREMIUM_FROM_LIST = `/premium?${new URLSearchParams({ from: "/story" }).toString()}`;

/** All four of the story's pages, each with a text only it has once open. */
const PAGE_TEXTS = {
  [`/story/${story.id}`]: story.target,
  [`/story/${story.id}/listen`]: story.lines[0].target,
  [`/story/${story.id}/words`]: t("story.wordsTitle", {
    n: sceneWordIds(story).length,
  }),
  [`/story/${story.id}/play/easy`]: story.lines[1].base,
};
const PAGES = Object.keys(PAGE_TEXTS);

const DAY_MS = 24 * 60 * 60 * 1000;

/** Moves the end of an account's premium to `fromNow`: past for one that ran out. */
const setPremiumEnd = (userId: string, fromNow: number) =>
  testDb
    .update(schema.premium)
    .set({ until: new Date(Date.now() + fromNow) })
    .where(eq(schema.premium.userId, userId));

const cards = (page: Page) => page.getByRole("main").getByRole("listitem");

const lockedStory = (page: Page) =>
  page.getByRole("main").getByRole("link", {
    name: `${story.name}, ${en.premium.title}`,
    exact: true,
  });

const back = (page: Page) =>
  page.getByRole("banner").getByRole("link", { name: en.nav.backAria });

const notFound = (page: Page) =>
  page.getByText(en.notFound.body).filter({ visible: true });

const notice = (page: Page) =>
  page.getByText(t("story.guestNotice", { n: free.length }));

signedIn(
  "a free account sees the premium story last and locked, and BACK from the premium screen returns to the list",
  async ({ page }) => {
    await page.goto("/story");
    await expect(cards(page)).toHaveCount(scenes.length);

    const locked = lockedStory(page);

    // In its place after the free ones, its name and counts readable, with no chip.
    await expect(
      cards(page).nth(free.length).getByRole("link"),
    ).toHaveAccessibleName(`${story.name}, ${en.premium.title}`);
    await expect(locked).toContainText(
      new RegExp(`${String(story.lines.length)} lines`),
    );
    await expect(locked).not.toContainText(en.story.play);
    await expect(cards(page).filter({ hasText: en.story.play })).toHaveCount(
      free.length,
    );

    await expectHydrated(locked);
    await locked.click();
    await expect(page).toHaveURL(PREMIUM_FROM_LIST);
    await expect(
      page.getByRole("heading", { level: 1, name: en.premium.title }),
    ).toBeVisible();

    await expectHydrated(back(page));
    await back(page).click();
    await expect(page).toHaveURL("/story");
    await expect(lockedStory(page)).toBeVisible();
  },
);

for (const [path, text] of Object.entries(PAGE_TEXTS)) {
  signedIn(
    `a free account's link to ${path} opens the premium screen`,
    async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(PREMIUM_FROM_LIST);
      await expect(back(page)).toHaveAttribute("href", "/story");
    },
  );

  signedIn(
    `an account with premium opens ${path}`,
    async ({ page, signedIn: player }) => {
      await givePremium(player.id);
      await page.goto(path);
      await expect(page.getByText(text).first()).toBeVisible();
      await expect(page).toHaveURL(path);
    },
  );

  guest(`a guest's link to ${path} goes back to the list`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL("/story");
    await expect(notice(page)).toBeVisible();
  });
}

guest(
  "a guest's premium story opens sign-in, and the notice counts the free scenes alone",
  async ({ page }) => {
    await page.goto("/story");
    await expect(notice(page)).toBeVisible();
    await expect(cards(page)).toHaveCount(scenes.length);

    const locked = cards(page)
      .nth(free.length)
      .getByRole("button", { name: new RegExp(escapeRegExp(story.name)) });

    await expectHydrated(locked);
    await locked.click();
    await expect(page.getByRole("dialog")).toBeVisible();
  },
);

signedIn(
  "with premium the story is played to CLEARED and goes on to the next one; once premium ends it is locked, and cleared again when it is back",
  async ({ page, signedIn: player }) => {
    const lines = youLines(story);

    await givePremium(player.id);
    await page.goto("/story");

    const card = page
      .getByRole("main")
      .getByRole("link", { name: new RegExp(escapeRegExp(story.name), "i") });

    await expect(card).toContainText(en.story.play);
    await expectHydrated(card);
    await card.click();
    await expect(page).toHaveURL(`/story/${story.id}`);
    await page.getByRole("link", { name: en.story.start }).click();

    for (const i of lines.keys()) {
      await build(page, lines, i, "right");
    }

    await expect(page.getByText(en.story.over.cleared)).toBeVisible();

    const next = nextScene(scenes, {}, story.id, true);

    await page.getByRole("link", { name: en.story.over.nextScene }).click();
    await expect(page).toHaveURL(`/story/${next?.id ?? ""}`);

    await page.goto("/story");
    await expect(card).toContainText(en.story.cleared);

    await setPremiumEnd(player.id, -DAY_MS);
    await page.goto("/story");
    await expect(lockedStory(page)).toBeVisible();
    await expect(lockedStory(page)).not.toContainText(en.story.cleared);

    await setPremiumEnd(player.id, DAY_MS);
    await page.goto("/story");
    await expect(card).toContainText(en.story.cleared);
  },
);

signedIn.describe("on the live site, while premium isn't on sale", () => {
  signedIn.use({ baseURL: LIVE_SITE_URL });

  signedIn(
    "an account has the free scenes alone, premium row or not, and a link to a premium story is not found",
    async ({ page, signedIn: player }) => {
      await givePremium(player.id);
      await page.goto("/story");
      await expect(cards(page)).toHaveCount(free.length);
      await expect(page.getByText(new RegExp(story.name, "i"))).toHaveCount(0);

      for (const path of PAGES) {
        await page.goto(path);
        await expect(notFound(page)).toBeVisible();
      }

      // Study mode opens on its own decks, as for a scene the pack doesn't have.
      await page.goto(`/study/session?scene=${story.id}`);
      await expect(
        page.getByRole("heading", { level: 1, name: en.study.practise }),
      ).toBeVisible();
      await expect(page.getByText(new RegExp(story.name, "i"))).toHaveCount(0);
    },
  );
});

guest.describe("on the live site, while premium isn't on sale", () => {
  guest.use({ baseURL: LIVE_SITE_URL });

  guest(
    "a guest's list and its notice have the free scenes alone, and a link to a premium story is not found",
    async ({ page }) => {
      await page.goto("/story");
      await expect(notice(page)).toBeVisible();
      await expect(cards(page)).toHaveCount(free.length);

      for (const path of PAGES) {
        await page.goto(path);
        await expect(notFound(page)).toBeVisible();
      }
    },
  );
});
