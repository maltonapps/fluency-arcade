import { LEVEL_CHECK, SETTING_KEYS } from "@fluency-arcade/core/config/game";
import {
  type Band,
  dealBand,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import { racePool } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import { en } from "@fluency-arcade/core/i18n/en";
import { loadMadeUp, loadPack } from "@fluency-arcade/core/packs/index";
import madeUp from "@fluency-arcade/core/packs/ko-en/madeUp.json";
import words from "@fluency-arcade/core/packs/ko-en/words.json";
import {
  type BrowserContext,
  expect,
  type Locator,
  type Page,
} from "@playwright/test";

import { LEVEL_CHECK_COOKIE } from "../src/features/level-check/levelCheckCookie";
import { chip, chipName, howToChip, setChip } from "./fixtures/chips";
import { fastForwardTo, openGameFromHub } from "./fixtures/duel";
import { expectHydrated } from "./fixtures/hydration";
import { accountChip, test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";
import { groupRows, openWordbook, wordRow } from "./fixtures/wordbook";

/**
 * The level check (#769): a new account on a pack with made-up words sees it
 * at `/` before the hub. Walked through on the Korean pack.
 */
test.use({ guestPack: "ko-en", voiceLang: "ko-KR", seenLevelCheck: false });

const hubLink = (page: Page) =>
  page.getByRole("link", { name: new RegExp(en.nav.arcade) });

const bandWords = (page: Page, n: number) =>
  page.getByRole("group", { name: t("levelCheck.bandWords", { n }) });

const topicWords = (page: Page, topic: keyof typeof en.topics.names) =>
  page.getByRole("group", {
    name: t("levelCheck.topicWords", { topic: en.topics.names[topic] }),
  });

/**
 * Taps `real` of the band's real words and `fake` of its made-up ones, a
 * level band by its number or a topic band by its tiles, then presses NEXT
 * (`next`: a click or a double-click); answers the real words tapped.
 */
async function tap(
  page: Page,
  band: number | Locator,
  real: number,
  fake: number,
  next: "click" | "dblclick" = "click",
) {
  const group = typeof band === "number" ? bandWords(page, band) : band;
  const tiles = group.getByRole("button");

  await expect(tiles).toHaveCount(15);

  const texts = await tiles.allTextContents();
  const isMadeUp = (text: string) => madeUp.includes(text);
  const picks = [
    ...texts.filter((x) => !isMadeUp(x)).slice(0, real),
    ...texts.filter(isMadeUp).slice(0, fake),
  ];

  for (const text of picks) {
    await group.getByRole("button", { name: text, exact: true }).click();
  }

  await expect(
    page.getByText(t("levelCheck.tapped", { n: real + fake })),
  ).toBeVisible();
  await page.getByRole("button", { name: en.levelCheck.next })[next]();

  return picks.filter((x) => !isMadeUp(x));
}

/**
 * WebKit drops a Secure cookie over http://localhost, where the tests run
 * (players are on https), so it gets the cookie the server sent.
 */
async function keepCookie(context: BrowserContext, baseURL?: string) {
  if (!(await context.cookies()).some((c) => c.name === LEVEL_CHECK_COOKIE)) {
    await context.addCookies([
      { name: LEVEL_CHECK_COOKIE, value: "1", url: baseURL },
    ]);
  }
}

/** Opens Avalanche run's ready screen, its DIFFICULTY chip live. */
async function openDifficulty(page: Page) {
  await page.goto("/arcade/avalanche-run");
  await expectHydrated(chip(page, en.difficulty.label));
}

/** The DIFFICULTY chip shows `name`. */
const expectDifficulty = (page: Page, name: string) =>
  expect(chip(page, en.difficulty.label)).toHaveAccessibleName(
    chipName(en.difficulty.label, name),
  );

/**
 * The level check's result: the shared difficulty, which study uses, and
 * the word level (#1247), both kept in this browser. Avalanche run, whose
 * difficulty was never changed, starts on the level found (#1344).
 */
async function expectLevelSet(
  page: Page,
  difficulty: Difficulty,
  wordLevel: string,
) {
  await openDifficulty(page);
  await expectDifficulty(page, en.difficulty.names[difficulty]);
  expect(
    await page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      [SETTING_KEYS.difficulty, SETTING_KEYS.wordLevel],
    ),
  ).toEqual([difficulty, wordLevel]);
}

/** FIND MY LEVEL, in the game's HOW TO PLAY. */
async function findMyLevel(page: Page) {
  await howToChip(page).click();

  return page.getByRole("link", { name: en.levelCheck.findMyLevel });
}

/** CAN YOU READ …? answered with `answer` (YES is picked at first). */
async function readsScript(page: Page, answer: "yes" | "notYet" = "yes") {
  const tile = page.getByRole("radio", {
    name: new RegExp(en.levelCheck.scriptAnswers[answer].name),
  });

  await expectHydrated(tile);
  await tile.click();
  await page.getByRole("button", { name: en.levelCheck.continue }).click();
}

/** BRAND NEW on Where are you?: EASY, with no word check. */
async function brandNew(page: Page) {
  const tile = page.getByRole("radio", {
    name: new RegExp(en.levelCheck.where.brandNew.name),
  });

  await expectHydrated(tile);
  await tile.click();
  await page.getByRole("button", { name: en.levelCheck.continue }).click();
}

/** Answers quick check `n` of 5 right or wrong; answers the word asked. */
async function answer(page: Page, n: number, right: boolean) {
  await expect(
    page.getByText(t("levelCheck.quickCount", { n, of: 5 })),
  ).toBeVisible();

  const word = await page.locator("main [lang=ko]").textContent();
  const meanings = new Set(
    words.filter((w) => w.target === word).flatMap((w) => w.base),
  );
  const options = page
    .getByRole("group", { name: en.levelCheck.meanings })
    .getByRole("button");
  const texts = await options.allTextContents();
  // Each option's text starts with its number key.
  const pick = texts.findIndex((x) => meanings.has(x.slice(1)) === right);

  await options.nth(pick).click();

  return word ?? "";
}

for (const [pack, language] of [
  ["es-en", "SPANISH"],
  ["fr-en", "FRENCH"],
  ["ja-en", "JAPANESE"],
] as const) {
  test.describe(pack, () => {
    test.use({ guestPack: pack });

    test(`A new account on the ${language} pack gets the level check and its first band`, async ({
      page,
    }) => {
      await page.goto("/");

      if (pack === "ja-en") {
        await readsScript(page);
      }

      await expect(
        page.getByRole("heading", {
          name: t("levelCheck.whereHeading", { language }),
        }),
      ).toBeVisible();

      const chats = page.getByRole("radio", {
        name: new RegExp(en.levelCheck.where.chats.name),
      });

      await expectHydrated(chats);
      await chats.click();
      await page.getByRole("button", { name: en.levelCheck.continue }).click();
      await expect(bandWords(page, 2).getByRole("button")).toHaveCount(15);
    });
  });
}

/** Opens the French pack's band `tier`, dealt with `word` in it; answers its tiles. */
async function openBandWith(page: Page, tier: Band, word: string) {
  const pack = await loadPack("fr-en");
  const deck = { pack, madeUp: await loadMadeUp("fr-en") };
  // The page deals its band from Math.random: one that deals the word.
  const deal = Array.from({ length: 999 }, (_, i) => (i + 1) / 1000).find((n) =>
    dealBand(deck, tier, String(n), 0).some((x) => x.text === word),
  );

  expect(deal).toBeDefined();
  await page.addInitScript((n) => {
    Math.random = () => n;
  }, deal ?? 0);
  await page.goto("/");

  const start = page.getByRole("radio", {
    name: new RegExp(en.levelCheck.where.chats.name),
  });

  await expectHydrated(start);
  await start.click();
  await page.getByRole("button", { name: en.levelCheck.continue }).click();

  const tiles = bandWords(page, tier).getByRole("button");

  await expect(tiles).toHaveCount(15);
  await page.evaluate(() => document.fonts.ready);

  return tiles;
}

/** Each tile's text, type size, lines, place in the grid and whether its text is inside its borders. */
const lookAt = (tiles: Locator) =>
  tiles.evaluateAll((all) =>
    all.map((tile) => {
      const range = document.createRange();

      range.selectNodeContents(tile);

      const text = range.getBoundingClientRect();
      const box = tile.getBoundingClientRect();
      // Its place in the grid, whatever a tap scrolls.
      const grid = tile.parentElement?.getBoundingClientRect() ?? box;
      const tops = Array.from(tile.querySelectorAll("span > span"), (word) =>
        Math.round(word.getBoundingClientRect().top),
      );

      return {
        text: tile.textContent,
        size: parseFloat(getComputedStyle(tile).fontSize),
        lines: new Set(tops).size,
        inside:
          text.width > 0 &&
          text.left >= box.left + tile.clientLeft &&
          text.right <= box.right - tile.clientLeft,
        // Half a pixel for rounding: a tall tile is exactly its text's height.
        insideHeight:
          text.height > 0 &&
          text.top >= box.top + tile.clientTop - 0.5 &&
          text.bottom <= box.bottom - tile.clientTop + 0.5,
        tile: [box.x - grid.x, box.y - grid.y, box.width, box.height].map(
          Math.round,
        ),
      };
    }),
  );

test.describe("fr-en, on a narrow phone", () => {
  test.use({ guestPack: "fr-en", viewport: { width: 320, height: 700 } });

  test("a chosen tile's tick is as big on the band's longest word as on its shortest (#1394)", async ({
    page,
  }) => {
    await page.goto("/");

    const chats = page.getByRole("radio", {
      name: new RegExp(en.levelCheck.where.chats.name),
    });

    await expectHydrated(chats);
    await chats.click();
    await page.getByRole("button", { name: en.levelCheck.continue }).click();

    const tiles = bandWords(page, 2).getByRole("button");

    await expect(tiles).toHaveCount(15);
    await page.evaluate(() => document.fonts.ready);

    const texts = (await tiles.allTextContents()).sort(
      (a, b) => a.length - b.length,
    );
    const tickWidth = async (text = "") => {
      const tile = bandWords(page, 2).getByRole("button", {
        name: text,
        exact: true,
      });

      await tile.click();

      return (await tile.locator("svg").boundingBox())?.width;
    };
    const short = await tickWidth(texts.at(0));

    expect(short).toBeGreaterThan(0);
    expect(await tickWidth(texts.at(-1))).toBe(short);
  });

  test("the course's longest word fits on one line in its tile, tapped or not, and the others keep their size (#1447)", async ({
    page,
  }) => {
    const word = "malheureusement";
    const tier = 2;
    const tiles = await openBandWith(page, tier, word);
    const look = () => lookAt(tiles);
    const before = await look();
    const sizeOf = (all: typeof before) =>
      all.find((x) => x.text === word)?.size ?? 0;
    const largest = Math.max(...before.map((x) => x.size));

    expect(before.filter((x) => !x.inside)).toEqual([]);
    expect(sizeOf(before)).toBeGreaterThan(0);
    expect(sizeOf(before)).toBeLessThan(largest);
    // A short word is as big as ever: most of a band's are.
    expect(before.filter((x) => x.size === largest).length).toBeGreaterThan(1);

    await tiles.getByText(word, { exact: true }).click();
    await expect(
      bandWords(page, tier).getByRole("button", { name: word, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");

    const after = await look();

    expect(after.map((x) => [x.size, x.tile])).toEqual(
      before.map((x) => [x.size, x.tile]),
    );
  });

  test("an entry of three lines is inside its tile, its row stays level, and a tap changes no size (#1497)", async ({
    page,
  }) => {
    const word = "la machine à laver";
    const tiles = await openBandWith(page, 2, word);
    const before = await lookAt(tiles);
    const tall = before.find((x) => x.text === word);
    const row = before.filter((x) => x.tile[1] === tall?.tile[1]);

    expect(tall?.lines).toBe(3);
    expect(before.filter((x) => !x.inside || !x.insideHeight)).toEqual([]);
    expect(row).toHaveLength(3);
    expect(new Set(row.map((x) => x.tile[3])).size).toBe(1);

    const tile = tiles.and(
      page.getByRole("button", { name: word, exact: true }),
    );

    await tile.click();
    await expect(tile).toHaveAttribute("aria-pressed", "true");
    expect((await lookAt(tiles)).map((x) => x.tile)).toEqual(
      before.map((x) => x.tile),
    );
  });
});

test("A new account can SKIP the level check, and then gets the hub", async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto("/");

  const skip = page.getByRole("button", { name: en.levelCheck.skip });

  await expectHydrated(skip);
  await expect(
    page.getByRole("heading", { name: en.levelCheck.script.hangul.heading }),
  ).toBeVisible();
  await skip.click();
  await expect(hubLink(page)).toBeVisible();

  await keepCookie(context, baseURL);

  await page.reload();
  await expect(hubLink(page)).toBeVisible();
});

test("NOT YET on CAN YOU READ HANGUL? sets EASY and opens LEARN HANGUL, whose SKIP opens the hub", async ({
  page,
  context,
  baseURL,
  isMobile,
}) => {
  await page.goto("/");
  // A phone shows the step's short text.
  await expect(
    page.getByText(
      t(isMobile ? "levelCheck.stepShort" : "levelCheck.step", {
        n: 1,
        // CAN YOU READ …?, the three of every check, and TOPICS YOU KNOW? (#1339).
        of: 5,
      }),
    ),
  ).toBeVisible();
  await readsScript(page, "notYet");
  await expect(page).toHaveURL("/read");
  await expect(
    page.getByRole("heading", { name: en.script.hangul.title }),
  ).toBeVisible();
  await expect(
    page.getByRole("group", { name: en.script.meetLabel }).getByRole("button"),
  ).toHaveCount(5);

  await keepCookie(context, baseURL);
  await page.getByRole("link", { name: en.script.skip }).click();
  await expect(hubLink(page)).toBeVisible();

  await expectLevelSet(page, "easy", "1");
});

test("A new account finds its level: band 2 fails, band 1 passes, 4 of 5 in the quick check sets NORMAL", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");

  // A double-click on YES's CONTINUE stops at WHERE ARE YOU?, whose
  // CONTINUE sits in the same place.
  await expectHydrated(
    page.getByRole("radio", {
      name: new RegExp(en.levelCheck.scriptAnswers.yes.name),
    }),
  );
  await page.getByRole("button", { name: en.levelCheck.continue }).dblclick();
  await expect(
    page.getByRole("heading", {
      name: t("levelCheck.whereHeading", { language: "KOREAN" }),
    }),
  ).toBeVisible();

  const chats = page.getByRole("radio", {
    name: new RegExp(en.levelCheck.where.chats.name),
  });

  await expectHydrated(chats);
  await chats.click();
  await page.getByRole("button", { name: en.levelCheck.continue }).click();

  // 6 real words and a made-up one: 6 − 2 = 4, under 8, so band 1 is next.
  await tap(page, 2, 6, 1);
  await tap(page, 1, 9, 0);

  for (const [i, right] of [true, true, false, true, true].entries()) {
    await answer(page, i + 1, right);
  }

  await expect(
    page.getByRole("img", {
      name: t("levelCheck.resultSet", {
        difficulty: en.difficulty.names.normal,
      }),
    }),
  ).toBeVisible();
  await expect(page.getByText(en.levelCheck.resultLine.level2)).toBeVisible();
  // A phone shows the rows' short text.
  await expect(
    page.getByText(
      t(isMobile ? "levelCheck.passedShort" : "levelCheck.passed", {
        n: 9,
        of: 10,
      }),
    ),
  ).toBeVisible();
  // Inside the result: on a phone the bar's step reads 4/5 too.
  await expect(
    page.getByRole("region", { name: en.levelCheck.resultHeading }).getByText(
      t(isMobile ? "levelCheck.quickRightShort" : "levelCheck.quickRight", {
        n: 4,
        of: 5,
      }),
      { exact: true },
    ),
  ).toBeVisible();
  // TOPICS YOU KNOW? is still to come: the result counts on and offers
  // CONTINUE, not DONE and START PLAYING (#1339).
  const stepText = (n: number) =>
    page
      .locator("header")
      .getByText(
        t(isMobile ? "levelCheck.stepShort" : "levelCheck.step", { n, of: 5 }),
        { exact: true },
      );

  await expect(stepText(4)).toBeVisible();
  await expect(page.getByText(en.levelCheck.done, { exact: true })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("button", { name: en.levelCheck.start }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: en.levelCheck.continue }).click();
  await expect(
    page.getByRole("heading", { name: en.levelCheck.topicsHeading }),
  ).toBeVisible();
  await expect(stepText(5)).toBeVisible();
  // Key 1 picks FOOD AND DRINK, yet Enter on a focused SKIP is still SKIP.
  await page.keyboard.press("1");
  await expect(
    page.getByRole("button", { name: en.topics.names.food, exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: en.levelCheck.skip }).focus();
  await page.keyboard.press("Enter");
  await expect(hubLink(page)).toBeVisible();

  // Study plays at NORMAL now and new words start at level 2, while each
  // game keeps its difficulty, with FIND MY LEVEL in its HOW TO PLAY.
  await expectLevelSet(page, "normal", "2");
  await expect(await findMyLevel(page)).toBeVisible();
});

test("TOPICS YOU KNOW? keeps the words proved in a passed topic band as known, and they show in the Wordbook", async ({
  page,
}) => {
  await page.goto("/");
  await readsScript(page);
  await page.getByRole("button", { name: en.levelCheck.continue }).click();
  // Band 1 fails, so the result is EASY with no quick check.
  await tap(page, 1, 0, 0);
  await page.getByRole("button", { name: en.levelCheck.continue }).click();

  const topic = (name: keyof typeof en.topics.names) =>
    page.getByRole("button", { name: en.topics.names[name], exact: true });

  await expectHydrated(topic("food"));
  await topic("food").click();
  await topic("travel").click();
  await topic("home").click();
  // Three picked: the rest can't be.
  await expect(topic("people")).toBeDisabled();
  await topic("home").click();
  await expect(topic("people")).toBeEnabled();
  await expect(topic("food")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: en.levelCheck.check }).click();

  // FOOD AND DRINK passes at 9; TRAVEL AND TRANSPORT fails at 3.
  // A double-click on NEXT ends this band only: the next one is still shown.
  const known = await tap(page, topicWords(page, "food"), 9, 0, "dblclick");
  const failed = await tap(page, topicWords(page, "travel"), 3, 0);
  const missed = await answer(page, 1, false);

  for (const n of [2, 3, 4, 5]) {
    await answer(page, n, true);
  }

  await expect(page.getByText(t("levelCheck.saved", { n: 8 }))).toBeVisible();
  await page.getByRole("button", { name: en.levelCheck.start }).click();
  await expect(hubLink(page)).toBeVisible();

  // A topic word known once, rated EASY: NEW in the Wordbook.
  await openWordbook(page, "/wordbook?new=20");
  await expect(groupRows(page, "new")).toHaveCount(8);
  await expect(
    wordRow(
      page,
      known.filter((w) => w !== missed),
    ).first(),
  ).toBeVisible();
  // A word tagged with both topics may have been tapped in each.
  await expect(
    wordRow(page, [missed, ...failed.filter((w) => !known.includes(w))]),
  ).toHaveCount(0);
});

test("FIND MY LEVEL retakes the check from a game's HOW TO PLAY, with BACK in place of SKIP", async ({
  page,
}) => {
  await openDifficulty(page);
  await (await findMyLevel(page)).click();
  await expect(page).toHaveURL("/level");
  await expect(page.getByRole("link", { name: en.nav.backAria })).toBeVisible();
  await expect(
    page.getByRole("button", { name: en.levelCheck.skip }),
  ).toHaveCount(0);
  await readsScript(page);
  await brandNew(page);
  await expect(page).toHaveURL("/arcade");

  await expectLevelSet(page, "easy", "1");
});

test("A game whose difficulty the player changed keeps it after the check (#1344)", async ({
  page,
}) => {
  await openDifficulty(page);
  await setChip(page, en.difficulty.label, en.difficulty.names.hard);
  await (await findMyLevel(page)).click();
  await expect(page).toHaveURL("/level");
  await readsScript(page);
  await brandNew(page);
  await expect(page).toHaveURL("/arcade");

  // Avalanche run stays on HARD; the shared difficulty is the level's.
  await openDifficulty(page);
  await expectDifficulty(page, en.difficulty.names.hard);
  expect(
    await page.evaluate(
      (key) => localStorage.getItem(key),
      SETTING_KEYS.difficulty,
    ),
  ).toBe("easy");
});

test("A Typing race all right after the check asks TOO EASY?, and MOVE UP sets the game's next difficulty", async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto("/");
  await readsScript(page);
  await brandNew(page);
  await expect(hubLink(page)).toBeVisible();
  await keepCookie(context, baseURL);
  // The loaded hub, not its loading state: a card tapped as one replaces the other is lost (#1272).
  await expect(accountChip(page)).toBeVisible();
  await openGameFromHub(page, en.modes["typing-race"]);
  await page.getByRole("button", { name: en.start }).click();
  // Korean has a keyboard of its own: its one-time tip comes first, and
  // GOT IT starts the race.
  await page.getByRole("button", { name: en.keyboardTip.done }).click();

  const text = page
    .locator("label")
    .filter({ hasText: en.race.textLabel })
    .locator("[lang='ko']");
  const input = page.getByRole("textbox", { name: en.race.inputLabel });

  await expect(text.locator(":scope > span").first()).toBeVisible();
  await expectHydrated(input);
  // Enough sentences right for the nudge to judge the game: a run deals
  // sentences only (#1218), each one round, ended by its . ? or !. A piece
  // can hold two sentences ("피곤해요. 집에서 쉬어요.", #1232), and a new
  // account's run deals its few new ones again and again (#1247), so typing
  // as many endings for each round as the longest piece has always finishes
  // enough rounds.
  const endsSentence = (word: string) => /[.?!]$/u.test(word);
  const mostEnds = Math.max(
    ...racePool(await loadPack("ko-en"), { difficulty: "easy" }).map(
      (piece) => piece.words.filter(endsSentence).length,
    ),
  );
  const words = text.locator(":scope > span");

  for (
    let i = 0, ended = 0;
    ended < LEVEL_CHECK.nudgeMinRounds * mostEnds;
    i++
  ) {
    const word = await words.nth(i).innerText();

    await input.pressSequentially(`${word} `);
    ended += endsSentence(word) ? 1 : 0;
  }

  // Nothing more typed: the snow catches Stik, which ends the run.
  await page.clock.fastForward(60_000);
  await fastForwardTo(page, page.getByText(en.gameOver));
  await expect(page.getByText(en.levelNudge.upTitle)).toBeVisible();
  await page
    .getByRole("button", {
      name: t("levelNudge.moveUp", { to: en.difficulty.names.normal }),
    })
    .click();
  await expect(page.getByText(en.levelNudge.upTitle)).toHaveCount(0);

  // The check started Typing race on EASY, the level found (#1344).
  await openDifficulty(page);
  await expectDifficulty(page, en.difficulty.names.normal);
});
