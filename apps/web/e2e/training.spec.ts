import { utcDay } from "@fluency-arcade/core/features/daily/daily";
import type {
  TrainingReason,
  TrainingSet,
} from "@fluency-arcade/core/features/training/training";
import { en } from "@fluency-arcade/core/i18n/en";
import { INTERFACE_LANG_CODES } from "@fluency-arcade/core/i18n/interfaceLangs";
import gaps from "@fluency-arcade/core/packs/es-en/gaps.json";
import { coursesFor, loadPack } from "@fluency-arcade/core/packs/index";
import * as schema from "@fluency-arcade/server/schema";
import { expect, type Locator, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";

import {
  answersTo,
  gapAnswers,
  LANGS,
  meaningsOf,
  targetFor,
} from "./fixtures/answers";
import { fastForwardTo, prompt } from "./fixtures/duel";
import { PACK, test as guest } from "./fixtures/guest";
import { everyFinding, seedHistory, WORDS } from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { LIVE_SITE_URL } from "./fixtures/liveSite";
import { givePremium } from "./fixtures/premium";
import { test as signedIn, testDb } from "./fixtures/signedIn";
import { t, textIn } from "./fixtures/text";

/** Daily training (#1436): its card on the hub, its sets one after another, its end, and who may play it. */

const hub = (page: Page) =>
  page.getByRole("navigation", { name: en.nav.areasLabel });

/** The hub's TRAINING, while it opens the training. */
const trainingCard = (page: Page) =>
  hub(page).getByRole("link", { name: en.training.title });

const padlock = (at: Locator) =>
  at.getByRole("img", { name: en.training.locked });

const main = (page: Page) => page.getByRole("main");

const start = (page: Page) =>
  main(page).getByRole("button", { name: en.start, exact: true });

/** The start screen's cards, by why each set was picked. */
const setNames = (page: Page) => main(page).getByRole("heading", { level: 2 });

/** The name of the set being played, on its board. */
const playing = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name, exact: true });

/** The playing set's bar, with `n` words right so far. */
const bar = (page: Page, n: number, total: number) =>
  main(page).getByRole("img", { name: t("daily.rightAria", { n, total }) });

/** Words with a gap sentence of their own, two for each game. */
const [due, trouble, topic, way] = (() => {
  const inGaps = new Set(gaps.map((g) => g.tests));
  const ids = WORDS.filter((w) => inGaps.has(w.id)).map((w) => w.id);

  return [0, 2, 4, 6].map((i) => ids.slice(i, i + 2));
})();

const set = (
  reason: TrainingReason,
  game: TrainingSet["game"],
  itemIds: string[],
): TrainingSet => ({
  reason,
  game,
  direction: game === "word-strike" ? "toTarget" : null,
  itemIds,
  ms: 60_000,
  right: null,
});

/** One short set of each reason, in each game. */
const SETS = [
  set({ kind: "due" }, "multiple-choice", due),
  set({ kind: "trouble" }, "matching-pairs", trouble),
  set({ kind: "topic", topic: "food" }, "gap-guard", topic),
  set({ kind: "way", way: "toTarget" }, "word-strike", way),
];

/** Keeps a training as START would have dealt it, `daysAgo` UTC days back. */
async function keepTraining(userId: string, sets: TrainingSet[], daysAgo = 0) {
  await testDb.insert(schema.training).values({
    userId,
    packId: PACK,
    day: utcDay(new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000)),
    sets,
  });
}

const keptSets = async (userId: string) =>
  (
    await testDb
      .select()
      .from(schema.training)
      .where(eq(schema.training.userId, userId))
  ).at(0)?.sets;

/** Presses START and waits for the first set's round. */
async function begin(page: Page) {
  await expectHydrated(start(page));
  await start(page).click();
}

/** Picks an option once the round is live: a right one, or a wrong one. */
async function pick(
  page: Page,
  accepted: () => Promise<string[]>,
  right: boolean,
) {
  const options = main(page)
    .getByRole("button")
    .and(page.locator(":not([aria-label])"));

  await fastForwardTo(page, options.first().and(page.locator(":enabled")));
  const answers = await accepted();
  // Each option's name: its text without the key number in front.
  const names = await options.evaluateAll((buttons) =>
    buttons.map((b) =>
      b.textContent.replace(
        b.querySelector("[aria-hidden='true']")?.textContent ?? "",
        "",
      ),
    ),
  );

  await options
    .nth(names.findIndex((n) => answers.includes(n) === right))
    .click();
}

const playDue = async (page: Page, right: boolean) => {
  await pick(
    page,
    async () => answersTo(await prompt(page).innerText()),
    right,
  );
};

const playTopic = async (page: Page) => {
  await pick(
    page,
    async () =>
      gapAnswers(await main(page).getByRole("paragraph").nth(1).innerText()),
    true,
  );
};

/** Clears the one board of trouble words. */
async function playTrouble(page: Page) {
  const board = page.getByRole("group", { name: en.matchBoardLabel });
  const side = (lang: string) => board.locator(`button[lang='${lang}']`);

  await fastForwardTo(
    page,
    side(LANGS.target).first().and(page.locator(":enabled")),
  );
  const meanings = await side(LANGS.base).allInnerTexts();

  for (const word of await side(LANGS.target).allInnerTexts()) {
    const meaning = meaningsOf(word).find((m) => meanings.includes(m)) ?? "";

    await side(LANGS.target).getByText(word, { exact: true }).click();
    await side(LANGS.base).getByText(meaning, { exact: true }).click();
  }
}

const playWay = async (page: Page) => {
  const input = page.getByRole("textbox", { name: en.inputLabel });

  await fastForwardTo(page, input.and(page.locator(":enabled")));
  await expect(input).toHaveValue("");
  await input.fill(targetFor(await prompt(page).innerText()));
  await input.press("Enter");
};

signedIn(
  "a full training: its sets follow one another, the end adds them up, and TRAINING on the hub is done",
  async ({ page, signedIn: player }) => {
    await givePremium(player.id);
    await keepTraining(player.id, SETS);
    await page.goto("/");
    await expectHydrated(trainingCard(page));
    await expect(padlock(trainingCard(page))).toHaveCount(0);
    await trainingCard(page).click();
    await expect(page).toHaveURL("/training");

    await expect(setNames(page)).toHaveText([
      en.study.sets.due,
      en.study.sets.trouble,
      en.topics.names.food,
      "ENGLISH TO SPANISH",
    ]);
    await expect(
      main(page).getByText(t("study.board.minutes", { min: 4 })),
    ).toBeVisible();
    await begin(page);

    await expect(playing(page, en.study.sets.due)).toBeVisible();
    await expect(main(page).getByText(en.training.title)).toBeVisible();
    await playDue(page, true);
    await expect(bar(page, 1, 2)).toBeVisible();
    await playDue(page, false);

    await fastForwardTo(page, playing(page, en.study.sets.trouble));
    await playTrouble(page);

    await fastForwardTo(page, playing(page, en.topics.names.food));
    await playTopic(page);
    await expect(bar(page, 1, 2)).toBeVisible();
    await playTopic(page);

    await fastForwardTo(page, playing(page, "ENGLISH TO SPANISH"));
    await playWay(page);
    await expect(bar(page, 1, 2)).toBeVisible();
    await playWay(page);

    await fastForwardTo(page, page.getByText(en.training.done));
    await expect(
      main(page).getByText(t("training.ofRight", { n: 8 })),
    ).toContainText("7");
    // RIGHT AT LAST: both trouble words.
    await expect(
      main(page)
        .getByRole("heading", { name: en.training.rightAtLast })
        .locator("..")
        .getByRole("listitem"),
    ).toHaveCount(2);
    expect((await keptSets(player.id))?.map((s) => s.right?.length)).toEqual([
      1, 2, 2, 2,
    ]);

    const menu = main(page).getByRole("link", { name: en.backToMenu });

    await expect(menu).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/");
    await expect(
      hub(page).getByText(en.training.title, { exact: true }),
    ).toBeVisible();
    await expect(trainingCard(page)).toHaveCount(0);

    // Opened again, it is still done.
    await page.goto("/training");
    await expect(page.getByText(en.training.done)).toBeVisible();
    await expect(start(page)).toHaveCount(0);
  },
);

signedIn(
  "leaving part way keeps the sets finished, and the same day goes on with the rest",
  async ({ page, signedIn: player }) => {
    await givePremium(player.id);
    await keepTraining(player.id, [
      set({ kind: "trouble" }, "matching-pairs", trouble),
      set({ kind: "due" }, "multiple-choice", due),
    ]);
    await page.goto("/training");
    await begin(page);
    await playTrouble(page);
    await fastForwardTo(page, playing(page, en.study.sets.due));

    await page.getByRole("button", { name: en.nav.backAria }).click();
    await expect(page).toHaveURL("/");
    await expectHydrated(trainingCard(page));
    await trainingCard(page).click();

    await expect(setNames(page)).toHaveText([en.study.sets.due]);
    await begin(page);
    await expect(playing(page, en.study.sets.due)).toBeVisible();
  },
);

signedIn(
  "a set whose answers weren't saved says so, and TRY AGAIN goes on to the next",
  async ({ page, signedIn: player }) => {
    await givePremium(player.id);
    await keepTraining(player.id, [
      set({ kind: "trouble" }, "matching-pairs", trouble),
      set({ kind: "due" }, "multiple-choice", due),
    ]);
    await page.goto("/training");
    await begin(page);
    await fastForwardTo(
      page,
      page
        .getByRole("group", { name: en.matchBoardLabel })
        .getByRole("button")
        .first(),
    );
    await page.route("**/training", (route) =>
      route.request().method() === "POST" ? route.abort() : route.fallback(),
    );
    await playTrouble(page);
    await fastForwardTo(page, page.getByText(en.gameNotSaved));
    await expect(playing(page, en.study.sets.trouble)).toBeVisible();

    await page.unroute("**/training");
    await page.getByRole("button", { name: en.wordbook.retry }).click();
    await expect(playing(page, en.study.sets.due)).toBeVisible();
    expect((await keptSets(player.id))?.at(0)?.right).toHaveLength(2);
  },
);

signedIn(
  "a free account's first training plays, dealt from its history and kept at START",
  async ({ page, signedIn: player }) => {
    await seedHistory(player.id, everyFinding(await loadPack(PACK)));
    await page.goto("/");
    await expectHydrated(trainingCard(page));
    await expect(padlock(trainingCard(page))).toHaveCount(0);
    await trainingCard(page).click();

    await expect(setNames(page).first()).toHaveText(en.study.sets.due);
    expect(await keptSets(player.id)).toBeUndefined();
    await begin(page);
    await expect(playing(page, en.study.sets.due)).toBeVisible();
    expect((await keptSets(player.id))?.at(0)?.reason).toEqual({ kind: "due" });
  },
);

signedIn(
  "a free account's second training is locked: its own sets, and GET PREMIUM in START's place",
  async ({ page, signedIn: player }) => {
    await seedHistory(player.id, everyFinding(await loadPack(PACK)));
    await keepTraining(player.id, SETS, 1);
    await page.goto("/");
    await expect(padlock(trainingCard(page))).toBeVisible();
    await expectHydrated(trainingCard(page));
    await trainingCard(page).click();

    await expect(setNames(page).first()).toHaveText(en.study.sets.due);
    await expect(start(page)).toHaveCount(0);
    await main(page).getByRole("link", { name: en.premium.getPremium }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: en.premium.title }),
    ).toBeVisible();
    await expect(
      page.getByRole("banner").getByRole("link", { name: en.nav.backAria }),
    ).toHaveAttribute("href", "/training");
  },
);

guest(
  "a guest's TRAINING has the padlock and asks to sign in, and /training goes to the hub",
  async ({ page }) => {
    await page.goto("/training");
    await expect(page).toHaveURL("/");
    const card = hub(page).getByRole("button", { name: en.training.title });

    await expectHydrated(card);
    await expect(padlock(card)).toBeVisible();
    await card.click();
    await expect(
      page.getByRole("dialog", { name: en.account.panelTitle }),
    ).toBeVisible();
  },
);

for (const [who, test] of [
  ["a guest", guest],
  ["an account", signedIn],
] as const) {
  test.describe("on the live site, while premium isn't on sale", () => {
    test.use({ baseURL: LIVE_SITE_URL });

    test(`${who}'s hub has DAILY alone, and /training is not found`, async ({
      page,
    }) => {
      await page.goto("/");
      await expect(hub(page).getByText(en.daily.tag)).toBeVisible();
      await expect(hub(page).getByText(en.training.title)).toHaveCount(0);

      await page.goto("/training");
      await expect(
        page.getByText(en.notFound.body).filter({ visible: true }),
      ).toBeVisible();
    });
  });
}

/** Phones, upright tablets and wide screens: the boards' sizes and the smallest phone. */
const SCREENS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
  { width: 1280, height: 800 },
];

for (const lang of INTERFACE_LANG_CODES) {
  const course = coursesFor(lang)[0];

  signedIn.describe(`in ${lang}`, () => {
    signedIn.use({ guestPack: course.id });

    signedIn(
      "the start screen and the end fit every screen, no text cut off",
      async ({ page, signedIn: player }) => {
        const text = textIn(lang);
        const pack = await loadPack(course.id);

        await givePremium(player.id);
        await seedHistory(player.id, everyFinding(pack), course.id);

        const expectFits = async (last: Locator) => {
          await expect(page.locator("[inert]")).toHaveCount(0);
          await page.evaluate(() => document.fonts.ready);

          for (const screen of SCREENS) {
            await page.setViewportSize(screen);
            const at = `at ${String(screen.width)}`;

            // Nothing wider than its box, nor the page than the screen.
            expect(
              await main(page).evaluate((el) => {
                // The end opens with its button focused, and the focus ring is drawn outside it.
                if (document.activeElement instanceof HTMLElement) {
                  document.activeElement.blur();
                }

                return [document.documentElement, ...el.querySelectorAll("*")]
                  .filter((e) => e.clientWidth > 0)
                  .filter((e) => e.scrollWidth > e.clientWidth + 1)
                  .map((e) => e.textContent);
              }),
              at,
            ).toEqual([]);

            if (screen.width >= 390) {
              await expect(last, at).toBeInViewport({ ratio: 1 });
            }
          }
        };

        await page.goto("/training");
        await expect(setNames(page).first()).toBeVisible();
        await expectFits(
          main(page).getByRole("button", { name: text("start"), exact: true }),
        );

        // The longest topic's name, and a finished set of each reason.
        const ids = pack.words.slice(0, 40).map((w) => w.id);
        const topics = Object.keys(
          en.topics.names,
        ) as (keyof typeof en.topics.names)[];
        const longest = topics.reduce((a, b) =>
          text(`topics.names.${b}`).length > text(`topics.names.${a}`).length
            ? b
            : a,
        );

        await testDb.insert(schema.training).values({
          userId: player.id,
          packId: course.id,
          day: utcDay(new Date()),
          sets: [
            { ...SETS[0], itemIds: ids, right: ids.slice(3) },
            { ...SETS[1], itemIds: ids, right: ids },
            {
              ...SETS[2],
              reason: { kind: "topic", topic: longest },
              itemIds: ids.slice(0, 8),
              right: [],
            },
            { ...SETS[3], itemIds: ids.slice(0, 5), right: ids.slice(0, 5) },
          ],
        });
        await page.goto("/training");
        await expect(page.getByText(text("training.done"))).toBeVisible();
        await expectFits(
          main(page).getByRole("link", { name: text("backToMenu") }),
        );
      },
    );
  });
}
