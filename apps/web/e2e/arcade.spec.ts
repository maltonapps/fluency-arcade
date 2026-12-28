import { DIFFICULTIES, SETTING_KEYS } from "@fluency-arcade/core/config/game";
import { ARCADE_GAMES } from "@fluency-arcade/core/features/arcade/arcadeGames";
import { modeName } from "@fluency-arcade/core/game/modeName";
import { en } from "@fluency-arcade/core/i18n/en";
import { INTERFACE_LANG_CODES } from "@fluency-arcade/core/i18n/interfaceLangs";
import { coursesFor } from "@fluency-arcade/core/packs/index";
import { bestScore } from "@fluency-arcade/server/schema";
import { expect, type Locator, type Page } from "@playwright/test";

import { setChip } from "./fixtures/chips";
import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { test as signedIn, testDb } from "./fixtures/signedIn";
import { t, textIn } from "./fixtures/text";

/**
 * The ARCADE page (#823): every game as an equal card, Wordbies included,
 * opened from the hub, as tiles that fit one screen (#1328); Single
 * player's old addresses land on it.
 */

/** A game's card on the ARCADE page, which opens its ready screen. */
const card = (page: Page, name: string) =>
  page.getByRole("link", { name: new RegExp(name, "i") });

const GAMES = [
  en.wordbies.title,
  en.modes["typing-race"],
  en.modes.listening,
  en.modes.numbers,
  en.letterSoup.title,
  en.redPen.title,
  en.roadSigns.title,
];

test("the hub's ARCADE opens one list of every game", async ({ page }) => {
  await page.goto("/");
  const arcade = page.getByRole("link", { name: new RegExp(en.nav.arcade) });

  await expectHydrated(arcade);
  await arcade.click();
  await expect(page).toHaveURL("/arcade");
  await expect(page).toHaveTitle(new RegExp(`^${en.nav.arcadeTitle}`));

  for (const name of GAMES) {
    await expect(card(page, name)).toBeVisible();
  }

  // The practice games are played from practice, Daily and story mode.
  await expect(card(page, en.modes["word-strike"])).toHaveCount(0);

  await card(page, en.modes["typing-race"]).click();
  await expect(page).toHaveURL("/arcade/avalanche-run");
  await expect(page.getByRole("button", { name: en.start })).toBeVisible();
});

test("the spoken games show the headphones mark on their card and ready screen, the others don't (#1036)", async ({
  page,
}) => {
  const mark = (scope: Page | Locator) =>
    scope.getByRole("img", { name: en.arcadePage.needsSound });
  const spoken = {
    [en.wordbies.title]: ["/arcade/wordbies", false],
    [en.modes["typing-race"]]: ["/arcade/avalanche-run", false],
    [en.modes.listening]: ["/arcade/dance-off", true],
    [en.modes.numbers]: ["/arcade/ticket-office", true],
    [en.letterSoup.title]: ["/arcade/letter-soup", false],
    [en.redPen.title]: ["/arcade/red-pen", false],
    [en.roadSigns.title]: ["/arcade/road-signs", false],
  } as const;

  await page.goto("/arcade");

  for (const [name, [, shows]] of Object.entries(spoken)) {
    await expect(mark(card(page, name))).toHaveCount(shows ? 1 : 0);
  }

  for (const [url, shows] of Object.values(spoken)) {
    await page.goto(url);
    await expectHydrated(page.getByRole("button", { name: en.start }));
    await expect(mark(page)).toHaveCount(shows ? 1 : 0);
  }
});

test("a card reads its game's difficulty alone: Wordbies' answer language is on its ready screen (#1328)", async ({
  page,
}) => {
  await page.goto("/arcade/wordbies");
  await setChip(page, en.difficulty.label, en.difficulty.names.hard);
  await setChip(page, en.readyChips.languageLabel, "ENGLISH");
  await page.goto("/arcade");
  await expect(card(page, en.wordbies.title)).toContainText(
    en.difficulty.names.hard,
  );
  await expect(card(page, en.wordbies.title)).not.toContainText("ENGLISH");
  // Its line is read out.
  await expect(card(page, en.wordbies.title)).toContainText(
    en.arcadePage.lines.wordbies,
  );
});

test("every game fits one screen, the last row centred, and the arrow keys move into it and back (#1328)", async ({
  page,
  isMobile,
}) => {
  await page.goto("/arcade");
  await expectHydrated(card(page, en.roadSigns.title));

  const boxes = await Promise.all(
    GAMES.map(async (name) => {
      const box = await card(page, name).boundingBox();

      expect(box).not.toBeNull();

      return box ?? { x: 0, y: 0, width: 0, height: 0 };
    }),
  );
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };

  // Nothing to scroll to: the last card ends on screen.
  for (const box of boxes) {
    expect(box.y + box.height).toBeLessThanOrEqual(height);
  }

  // The last row isn't full: it sits as far from the left edge as from the right.
  const last = boxes.filter((box) => box.y === boxes[boxes.length - 1].y);
  const left = Math.min(...last.map((box) => box.x));
  const right = width - Math.max(...last.map((box) => box.x + box.width));

  expect(last.length).toBeLessThan(
    boxes.filter((box) => box.y === boxes[0].y).length,
  );
  expect(Math.abs(left - right)).toBeLessThan(2);

  if (isMobile) {
    return;
  }

  // Four and three on a desktop. Down from a row's end lands under it; sideways stays in the row.
  await card(page, GAMES[0]).focus();
  await page.keyboard.press("ArrowDown");
  await expect(card(page, GAMES[4])).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(card(page, GAMES[5])).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(card(page, GAMES[6])).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(card(page, GAMES[6])).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(card(page, GAMES[6])).not.toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(card(page, GAMES[3])).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(card(page, GAMES[6])).toBeFocused();
});

test("Single player's old addresses land on the ARCADE page", async ({
  page,
}) => {
  for (const path of ["/single-player", "/play", "/play?game=nope"]) {
    await page.goto(path);
    // A redirect keeps the query string, so `?game=nope` stays on.
    await expect(page).toHaveURL(/\/arcade(\?|$)/);
    await expect(card(page, en.wordbies.title)).toBeVisible();
  }
});

test("a game's old address lands on its own (#894)", async ({ page }) => {
  await page.goto("/wordbies");
  await expect(page).toHaveURL("/arcade/wordbies");
  await expect(page).toHaveTitle(new RegExp(`^${en.wordbies.title}`));

  await page.goto("/play?game=listening");
  await expect(page).toHaveURL(/^[^?]*\/arcade\/dance-off(\?|$)/);
  await expect(page.getByRole("button", { name: en.start })).toBeVisible();
});

test("a game's tab is titled by its name (#903)", async ({ page }) => {
  await page.goto("/arcade/dance-off");
  await expect(page).toHaveTitle(new RegExp(`^${en.modes.listening} · `));

  await page.goto("/arcade/word-strike");
  await expect(page).toHaveTitle(new RegExp(`^${en.modes["word-strike"]} · `));
});

test("an unknown game's address shows the 404 page", async ({ page }) => {
  await page.goto("/arcade/nope");
  await expect(
    page.getByRole("heading", { name: en.notFound.title }),
  ).toBeVisible();
});

test("a number key opens the game with that number", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "The number keys are for a keyboard.");
  await page.goto("/arcade");
  await expectHydrated(card(page, en.roadSigns.title));
  await page.keyboard.press("7");
  await expect(page).toHaveURL("/arcade/road-signs");
});

/** The space between the bottom of a game's answer row and the bottom of the window. */
const spaceBelow = (row: Locator) =>
  row.evaluate((el) => window.innerHeight - el.getBoundingClientRect().bottom);

/**
 * An answer row sits at the bottom of the window, under a scene that takes
 * the height left: only the strip's own padding and the board's edge are
 * below it, never an empty band (#840).
 */
async function expectAtBottom(page: Page, row: Locator) {
  await expect(row).toBeVisible();
  const height = await page.evaluate(() => window.innerHeight);

  await expect.poll(() => spaceBelow(row)).toBeLessThan(height * 0.15);
  await expect.poll(() => spaceBelow(row)).toBeGreaterThanOrEqual(0);
}

test("each arcade game's answer row sits at the bottom of the screen", async ({
  page,
}) => {
  // Dance-off's lowest row is its tiles, under the sentence box and its UNDO (#1305).
  await page.goto("/arcade/dance-off");
  await expectHydrated(page.getByRole("button", { name: en.start }));
  await page.getByRole("button", { name: en.start }).click();
  await expectAtBottom(
    page,
    page.getByRole("group", { name: en.sentence.tileRow }),
  );

  await page.goto("/arcade/wordbies");
  await expectAtBottom(
    page,
    page.getByRole("textbox", { name: en.inputLabel }),
  );

  // Avalanche run's answer row is its page of text.
  await page.goto("/arcade/avalanche-run");
  await expectHydrated(page.getByRole("button", { name: en.start }));
  await page.getByRole("button", { name: en.start }).click();
  await expectAtBottom(
    page,
    page.getByRole("group", { name: en.race.textLabel, exact: true }),
  );

  await page.goto("/arcade/ticket-office");
  await page.getByRole("button", { name: en.start }).click();
  const boxes = page.getByRole("main").getByRole("textbox");

  await expect(boxes.first()).toBeEditable();
  await expectAtBottom(page, boxes.last());
});

test.describe("with no voice for the language", () => {
  test.use({ voiceLang: "xx-XX" });

  test("Dance-off and Ticket office are dimmed with a note", async ({
    page,
  }) => {
    await page.goto("/arcade");
    await expect(
      page.getByText(t("arcadePage.noVoice", { language: "Spanish" })),
    ).toHaveCount(2);
    await expect(card(page, en.modes.listening)).toHaveCount(0);
    await expect(card(page, en.modes.numbers)).toHaveCount(0);
    await expect(card(page, en.modes["typing-race"])).toBeVisible();
  });
});

/** A best wider than any real one: five digits. */
const WIDE_BEST = 12345;

/** A small phone, the board's phone, and a phone held sideways, where the tiles are four across. */
const NARROW_SCREENS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 667, height: 375 },
];

/**
 * Each card as laid out: whether its difficulty, BEST's number and BEST's
 * label were all found, whether the difficulty meets either of the other
 * two, and its name's font size.
 */
const tiles = (
  page: Page,
  texts: { chip: string; score: string; labels: string[]; names: string[] },
) =>
  page
    .getByRole("main")
    .getByRole("link")
    .evaluateAll((cards, { chip, score, labels, names }) => {
      const meet = (a: DOMRect, b: DOMRect) =>
        a.left < b.right &&
        b.left < a.right &&
        a.top < b.bottom &&
        b.top < a.bottom;

      return cards.map((card) => {
        const leaf = (wanted: string[]) =>
          [...card.querySelectorAll("*")].find(
            (el) =>
              el.children.length === 0 &&
              wanted.includes(el.textContent.trim()),
          );
        const [difficulty, number, label, name] = [
          leaf([chip]),
          leaf([score]),
          leaf(labels),
          leaf(names),
        ];

        if (!difficulty || !number || !label || !name) {
          return { found: false, meets: false, nameSize: 0 };
        }

        const box = difficulty.getBoundingClientRect();

        return {
          found: true,
          meets:
            meet(box, number.getBoundingClientRect()) ||
            meet(box, label.getBoundingClientRect()),
          nameSize: parseFloat(getComputedStyle(name).fontSize),
        };
      });
    }, texts);

// The difficulty and BEST are two interface texts side by side: every
// interface language's, at each difficulty, on the narrowest tiles.
for (const lang of INTERFACE_LANG_CODES) {
  const course = coursesFor(lang)[0];
  const text = textIn(lang);

  signedIn.describe(`in a course learned from ${lang} (${course.id})`, () => {
    signedIn.use({ guestPack: course.id, voiceLang: course.target.code });

    signedIn(
      "a card's difficulty never meets its BEST, and no name is smaller than 11px (#1328)",
      async ({ page, signedIn: player }) => {
        await testDb.insert(bestScore).values(
          ARCADE_GAMES.map((minigameId) => ({
            userId: player.id,
            packId: course.id,
            minigameId,
            score: WIDE_BEST,
          })),
        );
        await page.goto("/arcade");

        for (const difficulty of DIFFICULTIES) {
          const chip = text(`difficulty.names.${difficulty}`);

          await page.evaluate(
            ([key, value]) => {
              window.localStorage.setItem(key, value);
            },
            [SETTING_KEYS.difficulty, difficulty],
          );
          await page.reload();
          await expect(
            page.getByRole("main").getByText(chip, { exact: true }),
          ).toHaveCount(ARCADE_GAMES.length);

          for (const screen of NARROW_SCREENS) {
            await page.setViewportSize(screen);

            const laidOut = await tiles(page, {
              chip,
              score: String(WIDE_BEST),
              labels: [text("arcadePage.best"), text("arcadePage.bestUnit")],
              names: ARCADE_GAMES.map((game) =>
                game === "wordbies"
                  ? text("wordbies.title")
                  : modeName(text, game),
              ),
            });
            const at = `${difficulty} at ${screen.width}x${screen.height}`;

            expect(laidOut, at).toHaveLength(ARCADE_GAMES.length);

            for (const [i, tile] of laidOut.entries()) {
              const which = `${ARCADE_GAMES[i]}, ${at}`;

              expect(tile.found, which).toBe(true);
              expect(tile.meets, which).toBe(false);
              expect(tile.nameSize, which).toBeGreaterThanOrEqual(11);
            }
          }
        }
      },
    );
  });
}
