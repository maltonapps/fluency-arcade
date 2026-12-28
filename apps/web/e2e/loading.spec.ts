import {
  DAILY_ITEMS,
  DIFFICULTIES,
  SETTING_KEYS,
  WORD_LESSON,
} from "@fluency-arcade/core/config/game";
import { gameSettingKey } from "@fluency-arcade/core/features/arcade/arcadeGames";
import { PACK_COOKIE } from "@fluency-arcade/core/features/language/packCookie";
import { en } from "@fluency-arcade/core/i18n/en";
import {
  DEFAULT_INTERFACE_LANG,
  INTERFACE_LANG_CODES,
  type InterfaceLang,
} from "@fluency-arcade/core/i18n/interfaceLangs";
import { ko } from "@fluency-arcade/core/i18n/ko";
import {
  askableWords,
  coursesFor,
  loadPack,
} from "@fluency-arcade/core/packs/index";
import {
  type Browser,
  expect,
  type Locator,
  type Page,
} from "@playwright/test";

import { chip, chipName } from "./fixtures/chips";
import { test as guest } from "./fixtures/guest";
import {
  everyFinding,
  LONGEST,
  longestTwoGames,
  right,
  seedHistory,
  sixWays,
  WORDS,
  wrong,
} from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { givePremium } from "./fixtures/premium";
import { showProgressSkeleton } from "./fixtures/progressSkeleton";
import { test as signedIn } from "./fixtures/signedIn";
import {
  optionLine,
  sizeSlider,
  startStudy,
  studyBoard,
} from "./fixtures/study";
import { t, textIn } from "./fixtures/text";
import { openProgress, openWordbook } from "./fixtures/wordbook";

/**
 * Loading states (docs/standards/loading-states.md section 3, #458): each page's skeleton
 * puts the screen's main frame where the loaded screen has it, so nothing
 * moves when the pack and the account arrive. The skeleton is the page's
 * static shell; with JavaScript off React never swaps the streamed screen
 * in, so a second browser with it off keeps the skeleton on show.
 */

/**
 * The page at `url` as its static shell paints it, in a browser like `page`'s
 * with JavaScript off. `status: false` for a fallback with no LOADING line
 * (the hub's); `lang` is the shell's language, the course's base language.
 */
async function staticShell(
  page: Page,
  browser: Browser,
  url: string,
  {
    status = true,
    lang = DEFAULT_INTERFACE_LANG,
  }: { status?: boolean; lang?: InterfaceLang } = {},
) {
  const {
    viewport,
    userAgent,
    deviceScaleFactor,
    isMobile,
    hasTouch,
    baseURL,
  } = guest.info().project.use;
  const context = await browser.newContext({
    // The page's own size, when a test narrows it.
    viewport: page.viewportSize() ?? viewport,
    userAgent,
    deviceScaleFactor,
    isMobile,
    hasTouch,
    baseURL,
    javaScriptEnabled: false,
  });

  await context.addCookies(await page.context().cookies());
  const shell = await context.newPage();

  await shell.goto(url);

  if (status) {
    await expect(shell.getByRole("status")).toHaveText(
      textIn(lang)("nav.loading"),
    );
  }

  // Measured in the pixel font, as the loaded page is.
  await shell.evaluate(() => document.fonts.ready);

  return shell;
}

/**
 * The skeleton's `nth` element in `classes`: those of a loaded element that
 * the skeleton uses too. `scope` is where the skeleton is: an `inert` part,
 * or the whole page for a fallback that is the screen with no words yet (the
 * language step's).
 */
async function skeletonPart(
  shell: Page,
  classes: string,
  nth = 0,
  scope = "[inert]",
) {
  const selector = await shell.evaluate(
    ([list, root]) => {
      const used = new Set(
        [...document.querySelectorAll(`${root} *`)].flatMap((el) => [
          ...el.classList,
        ]),
      );

      return list
        .split(/\s+/)
        .filter((c) => used.has(c))
        .map((c) => `.${CSS.escape(c)}`)
        .join("");
    },
    [classes, scope],
  );

  expect(selector, `the skeleton has no part in "${classes}"`).not.toBe("");

  return shell.locator(`${scope} ${selector}`).nth(nth);
}

type Side = "x" | "y" | "width" | "height";

/**
 * A loaded part to find in the skeleton: its `nth` part with the same
 * classes, compared on `sides` (by default where it sits and how wide).
 */
type Part = { at: Locator; nth?: number; sides?: readonly Side[] };

/**
 * Each of `frames` on the loaded page sits where its part sits in the
 * skeleton, as wide, to within a pixel. Heights are left out unless a
 * part asks for them: a part may grow downwards once its words arrive
 * without moving anything above it.
 */
async function expectNoShift(
  page: Page,
  browser: Browser,
  url: string,
  frames: (Locator | Part)[],
  {
    status = true,
    scope = "[inert]",
    lang = DEFAULT_INTERFACE_LANG,
  }: { status?: boolean; scope?: string; lang?: InterfaceLang } = {},
) {
  const loaded = [];

  for (const frame of frames) {
    const {
      at,
      nth = 0,
      sides = ["x", "y", "width"],
    } = "at" in frame ? frame : { at: frame };

    await expect(at).toBeVisible();
    loaded.push({
      box: await at.boundingBox(),
      classes: (await at.getAttribute("class")) ?? "",
      nth,
      sides,
    });
  }

  const shell = await staticShell(page, browser, url, { status, lang });

  for (const { box, classes, nth, sides } of loaded) {
    const part = await skeletonPart(shell, classes, nth, scope);
    const shown = await part.boundingBox();

    expect(box).not.toBeNull();
    expect(shown).not.toBeNull();

    for (const side of sides) {
      const moved = Math.abs((shown?.[side] ?? 0) - (box?.[side] ?? 0));

      expect(
        moved,
        `${side} of "${classes}" ${String(nth)}`,
      ).toBeLessThanOrEqual(1);
    }
  }

  await shell.context().close();
}

const ALL_SIDES = ["x", "y", "width", "height"] as const;

guest("ARCADE: the cards don't move", async ({ page, browser }) => {
  await page.goto("/arcade");
  const list = page.getByRole("navigation", {
    name: en.arcadePage.listLabel,
  });

  await expect(list.getByRole("link").first()).toBeVisible();
  // The skeleton has the same links: measure once the streamed cards have replaced it.
  await expect(page.locator("[inert]")).toHaveCount(0);

  await expectNoShift(page, browser, "/arcade", [list]);
});

/** The premium screen's second board: the plans, or YOUR PLAN. */
const plansBoard = (page: Page) => page.getByRole("main").locator("section");

for (const [name, row, sides] of [
  ["no premium", null, undefined],
  ["a used trial", { until: new Date(0) }, undefined],
  // The tallest contents, whose room the skeleton holds.
  ["premium", {}, ALL_SIDES],
] as const) {
  signedIn(
    `PREMIUM: the plans' board doesn't move for an account with ${name}`,
    async ({ page, browser, signedIn: player }) => {
      if (row) {
        await givePremium(player.id, row);
      }

      await page.goto("/premium");
      await expect(page.locator("[inert]")).toHaveCount(0);
      await expectNoShift(page, browser, "/premium", [
        { at: plansBoard(page), sides },
      ]);
    },
  );
}

guest(
  "PREMIUM: a guest's plans' board doesn't move",
  async ({ page, browser }) => {
    await page.goto("/premium");
    await expect(page.locator("[inert]")).toHaveCount(0);
    await expectNoShift(page, browser, "/premium", [plansBoard(page)]);
  },
);

// The skeleton can't know the difficulty saved in the browser (#1377). On a phone the agreed looks differ, so the pot may settle there.
for (const difficulty of DIFFICULTIES) {
  const name = en.difficulty.names[difficulty];

  guest(
    `Letter soup on a tablet held upright: the pot and the clues don't move with ${name} saved`,
    async ({ page, browser }) => {
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.addInitScript(
        ([key, value]) => {
          localStorage.setItem(key, value);
        },
        [gameSettingKey(SETTING_KEYS.difficulty, "letter-soup"), difficulty],
      );
      await page.goto("/arcade/letter-soup");
      await expect(chip(page, en.difficulty.label)).toHaveAccessibleName(
        chipName(en.difficulty.label, name),
      );
      await expect(page.locator("[inert]")).toHaveCount(0);

      const clues = page.getByRole("main").locator("ol");

      await expectNoShift(page, browser, "/arcade/letter-soup", [
        { at: clues, sides: ALL_SIDES },
        // The pot, beside its clues.
        { at: clues.locator("xpath=preceding-sibling::*"), sides: ALL_SIDES },
      ]);
    },
  );
}

guest(
  "Word lessons: the topics' tiles don't move",
  async ({ page, browser }) => {
    await page.goto("/study/lessons");
    const tiles = page.getByRole("navigation", {
      name: en.lessons.topicsLabel,
    });

    await expectHydrated(tiles.getByRole("link").first());
    // Each tile's name, squares and count have their room in the skeleton's.
    await expectNoShift(page, browser, "/study/lessons", [
      tiles,
      { at: tiles.getByRole("link").first(), sides: ALL_SIDES },
      { at: tiles.getByRole("link").last(), nth: 9, sides: ALL_SIDES },
    ]);
  },
);

guest(
  "A word lesson: MEET's heading, its rows and START don't move",
  async ({ page, browser }) => {
    const url = "/study/lessons/food?n=1";

    await page.goto(url);
    const start = page.getByRole("button", {
      name: en.lessons.start,
      exact: true,
    });

    await expectHydrated(start);
    // The pack's notes are in the rows: a row with one stands no taller.
    await expectNoShift(page, browser, url, [
      page.getByRole("heading", {
        name: t("lessons.meet", { n: WORD_LESSON.words }),
      }),
      page.getByRole("list", { name: en.lessons.wordsLabel }),
      { at: start, sides: ALL_SIDES },
    ]);
  },
);

// The language step's shell can't know the player language: its tile area
// and heading take the same room for every one (#1059). CONTINUE's width
// follows its word, a follow-up; where it sits doesn't.
for (const { speaks, heading } of [
  { speaks: "ko-KR", heading: ko.nav.languageHeading },
  { speaks: "en-GB", heading: en.nav.languageHeading },
] as const) {
  guest.describe(`for a browser asking for ${speaks}`, () => {
    // The browser's languages, sent as Accept-Language.
    guest.use({ locale: speaks });

    guest(
      "the language step's heading, tiles and CONTINUE don't move",
      async ({ page, browser }) => {
        await page.goto("/language");
        const title = page.getByRole("heading", { name: heading });

        await expect(page.getByRole("radio").first()).toBeVisible();
        await expectNoShift(
          page,
          browser,
          "/language",
          [
            { at: title, sides: ALL_SIDES },
            {
              at: page.getByRole("radiogroup").locator(".."),
              sides: ALL_SIDES,
            },
            {
              at: page.getByRole("button", { name: /CONTINUE|계속/ }),
              sides: ["y", "height"],
            },
          ],
          { status: false, scope: "body" },
        );
      },
    );
  });
}

// The static shell can't know the pack, so `/read`'s skeleton is only what every lesson shares (#1044).
for (const { pack, voice, script } of [
  { pack: "ko-en", voice: "ko-KR", script: "hangul" },
  { pack: "ja-en", voice: "ja-JP", script: "japanese" },
  { pack: "zh-en", voice: "zh-CN", script: "han" },
] as const) {
  guest.describe(`on the ${pack} pack`, () => {
    guest.use({ guestPack: pack, voiceLang: voice });

    guest(
      `${en.script[script].title}: BACK and SKIP don't move`,
      async ({ page, browser }) => {
        await page.goto("/read");
        // Each lesson's first step (MEET, or TONES on Chinese, #1045) ends in PRACTISE.
        await expect(
          page.getByRole("button", { name: en.script.practise, exact: true }),
        ).toBeVisible();
        await expect(page.locator("[inert]")).toHaveCount(0);

        const all = ["x", "y", "width", "height"] as const;

        await expectNoShift(page, browser, "/read", [
          { at: page.getByRole("link", { name: en.nav.backAria }), sides: all },
          {
            at: page.getByRole("link", { name: en.script.skip }),
            sides: all,
          },
        ]);
      },
    );
  });
}

// The narrowest desktop's widths, where a chart's figures might wrap, and a big one (#1349).
for (const size of [
  { width: 1280, height: 800 },
  { width: 1300, height: 800 },
  { width: 1920, height: 1080 },
]) {
  signedIn(
    `Wordbook at ${String(size.width)}: PROGRESS and its charts keep their height`,
    async ({ page, browser, signedIn: player }) => {
      await page.setViewportSize(size);
      await seedHistory(player.id, [
        ...[30, 20, 10].map((daysAgo) => ({
          daysAgo,
          rounds: WORDS.slice(0, 12).map((w) => right(w)),
        })),
        { daysAgo: 1, rounds: WORDS.slice(0, 12).map((w) => wrong(w)) },
      ]);
      await openWordbook(page);

      const progress = page.getByRole("region", {
        name: en.wordbook.progress.title,
      });
      const sides = ["x", "y", "width", "height"] as const;

      await expectNoShift(
        page,
        browser,
        "/wordbook",
        [
          { at: progress, sides },
          { at: progress.getByRole("figure").first(), sides },
        ],
        { status: false },
      );
    },
  );
}

// German wraps TROUBLE WORDS' figures there: its skeleton takes the same lines (#1349).
signedIn(
  "in German at 1280 the Wordbook's PROGRESS and the Progress page's TROUBLE WORDS don't move",
  async ({ page, browser, context, baseURL, signedIn: player }) => {
    const words = textIn("de");
    // Ordinary short words, each on one line with its meaning.
    const short = askableWords(await loadPack("en-de"))
      .filter((w) => w.target.length <= 6 && w.base[0].length <= 6)
      .slice(0, 5);

    expect(short).toHaveLength(5);
    await context.addCookies([
      { name: PACK_COOKIE, value: "en-de", url: baseURL },
    ]);
    await page.setViewportSize({ width: 1280, height: 800 });
    await seedHistory(
      player.id,
      [
        { daysAgo: 20, rounds: short.map((w) => right(w)) },
        ...[4, 3, 2, 1].map((daysAgo) => ({
          daysAgo,
          rounds: short.map((w) => wrong(w)),
        })),
        // The last word right since: its row has no LAST n MISSED, and keeps the room.
        { daysAgo: 0, rounds: [right(short[4])] },
      ],
      "en-de",
    );
    await page.goto("/wordbook");

    const search = page.getByRole("searchbox", {
      name: words("wordbook.search"),
    });

    await expectHydrated(search);

    const sides = ["x", "y", "width", "height"] as const;
    const region = (name: string) => page.getByRole("region", { name });

    await expectNoShift(
      page,
      browser,
      "/wordbook",
      [{ at: region(words("wordbook.progress.title")), sides }],
      { status: false },
    );

    await openProgress(page);

    const trouble = region(words("wordbook.focus.troubleTitle"));

    // The first word, and the rest locked in one item (#1435).
    await expect(trouble.getByRole("listitem")).toHaveCount(2);

    // The page's own skeleton: the shell ends before the cards while premium is on sale (#1435).
    const [card, spots] = await findingBoxes(page, words);

    await showProgressSkeleton(page, await progressSource(page));
    const [cardLoading, spotsLoading] = await findingBoxes(page, words);

    expect(cardLoading).toEqual(card);
    // WEAK SPOTS has only the parts this account has, so not its height.
    expect({ ...spotsLoading, height: spots.height }).toEqual(spots);
  },
);

/** The Progress page's own source, its skeletons in it. */
const progressSource = async (page: Page) =>
  (await page.request.get("/wordbook/progress")).text();

/** Where TROUBLE WORDS and WEAK SPOTS are and their size, to the pixel, on the loaded Progress page or the skeleton set in its place, whose cards have no role to find them by. */
async function findingBoxes(page: Page, text: ReturnType<typeof textIn>) {
  const boxes = [];

  for (const title of [
    text("wordbook.focus.troubleTitle"),
    text("wordbook.focus.weakSpots"),
  ]) {
    const box = await page
      .locator("main section", {
        has: page.locator("h2", { hasText: title }),
      })
      .boundingBox();

    boxes.push({
      x: Math.round(box?.x ?? NaN),
      y: Math.round(box?.y ?? NaN),
      width: Math.round(box?.width ?? NaN),
      height: Math.round(box?.height ?? NaN),
    });
  }

  return boxes;
}

// At 320 German's TRIPS YOU UP and Spanish's RIGHT BUT SLOW took a line more than their skeleton (#1414).
for (const lang of INTERFACE_LANG_CODES) {
  signedIn(
    `at 320 in ${lang} the Progress page's TROUBLE WORDS and WEAK SPOTS are as tall as while they load`,
    async ({ page, context, baseURL, signedIn: player }) => {
      const text = textIn(lang);
      const packId = coursesFor(lang)[0].id;

      await context.addCookies([
        { name: PACK_COOKIE, value: packId, url: baseURL },
      ]);
      await page.setViewportSize({ width: 320, height: 700 });
      await seedHistory(
        player.id,
        everyFinding(await loadPack(packId)),
        packId,
      );
      await page.goto("/wordbook/progress");

      const region = (name: string) => page.getByRole("region", { name });
      const trouble = region(text("wordbook.focus.troubleTitle"));
      const spots = region(text("wordbook.focus.weakSpots"));
      // Not their place down the page: in some languages the first week's tags over them wrap (#1346).
      const sizes = async () =>
        (await findingBoxes(page, text)).map(({ x, width, height }) => ({
          x,
          width,
          height,
        }));
      const expectSkeletonAsTall = async () => {
        const loaded = await sizes();

        await showProgressSkeleton(page, await progressSource(page));
        expect(await sizes()).toEqual(loaded);
      };

      // Locked, for a free account (#1435).
      await expect(trouble.getByRole("listitem")).toHaveCount(2);
      await expect(spots.getByRole("link")).toHaveCount(4);
      await expectSkeletonAsTall();

      await givePremium(player.id);
      await openProgress(page);
      await expect(trouble.getByRole("listitem")).toHaveCount(5);
      await expect(spots.getByRole("group")).toHaveCount(4);
      await expectSkeletonAsTall();
    },
  );
}

// A new account has neither card: what follows them waits for that, so its figures never move up (#1414).
signedIn(
  "a new account's EACH DAY, PACK COVERAGE and BREAKDOWN don't move once they show",
  async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    // Each frame, how far each loaded part is under the head: its skeleton is inert.
    await page.addInitScript(() => {
      const seen: Record<string, number[]> = {};
      const watch = () => {
        const main = document.querySelector("main");

        for (const id of ["coverage-name", "breakdown-name"]) {
          const part = main?.querySelector(
            `:scope > :not([inert]) [aria-labelledby=${id}], :scope > [aria-labelledby=${id}]`,
          );

          // Nothing has a place while the page is still hidden.
          if (main && part?.getBoundingClientRect().height) {
            const y = Math.round(
              part.getBoundingClientRect().top -
                main.getBoundingClientRect().top,
            );

            seen[id] = [...new Set([...(seen[id] ?? []), y])];
          }
        }

        requestAnimationFrame(watch);
      };

      Object.assign(window, { seen });
      watch();
    });
    await page.goto("/wordbook/progress");
    await expect(page.locator("main [inert]")).toHaveCount(0);

    const seen = await page.evaluate(
      () => (window as unknown as { seen: Record<string, number[]> }).seen,
    );

    expect(seen["coverage-name"]).toHaveLength(1);
    expect(seen["breakdown-name"]).toHaveLength(1);
  },
);

signedIn(
  "Daily: BACK, the heading and START QUIZ don't move",
  async ({ page, browser }) => {
    await page.goto("/daily");
    await expect(
      page
        .getByRole("list", { name: en.daily.learn.listAria })
        .getByRole("listitem"),
    ).toHaveCount(DAILY_ITEMS);

    await expectNoShift(page, browser, "/daily", [
      page.getByRole("link", { name: en.nav.backAria }),
      page.getByRole("heading", { name: en.daily.tag, level: 1 }).locator(".."),
      page.getByRole("heading", {
        name: t("daily.learn.title", { n: DAILY_ITEMS }),
      }),
      page.getByRole("link", { name: en.daily.learn.startQuiz }),
    ]);
  },
);

signedIn(
  "Daily quiz: BACK, the DAILY strip, the count and the board don't move",
  async ({ page, browser }) => {
    await page.goto("/daily/quiz");
    await expect(page.getByRole("button", { name: en.start })).toBeVisible();

    await expectNoShift(page, browser, "/daily/quiz", [
      page.getByRole("button", { name: en.nav.backAria, exact: true }),
      page.getByRole("heading", { name: en.daily.tag, level: 1 }).locator(".."),
      page.getByText(t("daily.itemCount", { n: 1, total: DAILY_ITEMS })),
      page
        .getByRole("img", { name: `${en.score} 0` })
        // The score's box, the HUD, then the board.
        .locator("xpath=ancestor::div[3]"),
    ]);
  },
);

/** Study mode's board, its rows and YOUR SESSION; LEVEL shows only for NEW WORDS, in room of its own. */
const studyFrames = (page: Page) => [
  studyBoard(page),
  ...[
    en.study.board.deck,
    en.study.board.topic,
    en.study.board.direction,
    en.study.board.type,
  ].map((label, nth) => ({
    at: optionLine(page, label),
    // SIZE's row is the skeleton's fourth.
    nth: nth === 3 ? 4 : nth,
    sides: ["x", "y", "width", "height"] as const,
  })),
  sizeSlider(page).locator("../.."),
  page.getByRole("region", { name: en.study.board.session }),
];

signedIn(
  "Study: the board's rows, YOUR SESSION and START's line don't move",
  async ({ page, browser, signedIn: player }) => {
    // A card due, so DECK opens on DUE.
    await seedHistory(player.id, [
      { daysAgo: 1, rounds: [wrong(WORDS[0]), wrong(WORDS[1])] },
    ]);
    await page.goto("/study/session");
    const start = startStudy(page, 2);

    await expectHydrated(start);
    await expectNoShift(page, browser, "/study/session", [
      ...studyFrames(page),
      start.locator(".."),
    ]);
  },
);

guest(
  "Study as a guest: the greyed rows and YOUR SESSION don't move",
  async ({ page, browser }) => {
    await page.goto("/study/session");
    await expect(page.getByText(en.study.guestTitle)).toBeVisible();
    await expectNoShift(page, browser, "/study/session", studyFrames(page));
  },
);

/** The gallery's first and last frames (`main`'s `frame` elements), each with its picture, and each row `rows` finds in it (#1292). */
const galleryFrames = (
  page: Page,
  frame: string,
  count: number,
  rows: ((frame: Locator) => Locator)[] = [],
) => {
  const frames = page.getByRole("main").locator(frame);

  return [0, count - 1].flatMap((nth) => [
    { at: frames.nth(nth), nth, sides: ALL_SIDES },
    // The picture in its wooden frame: a button for an account.
    {
      at: frames.nth(nth).locator(":scope > :first-child"),
      nth,
      sides: ALL_SIDES,
    },
    ...rows.map((row) => ({
      at: row(frames.nth(nth)),
      nth,
      sides: ["x", "y", "height"] as const,
    })),
  ]);
};

// A new account's blank frames too: nothing only it sees stands over them.
for (const met of [true, false]) {
  signedIn(
    `Gallery${met ? "" : ", nothing answered yet"}: the frames, their pictures and STUDY's row don't move`,
    async ({ page, browser, signedIn: player }) => {
      if (met) {
        await seedHistory(player.id, [
          { daysAgo: 1, rounds: [right(WORDS[0])] },
        ]);
      }

      await page.goto("/wordbook/gallery");

      const frames = page
        .getByRole("list", { name: en.gallery.framesLabel })
        .getByRole("listitem");

      await expectHydrated(frames.first().getByRole("button"));
      await expectNoShift(
        page,
        browser,
        "/wordbook/gallery",
        galleryFrames(page, "li", await frames.count(), [
          // STUDY's row, around its link.
          (frame) => frame.getByRole("link").locator(".."),
        ]),
        // Its own line: "Loading the gallery".
        { status: false },
      );
    },
  );
}

guest(
  "Gallery as a guest: the blank frames don't move",
  async ({ page, browser }) => {
    await page.goto("/wordbook/gallery");
    await expect(
      page.getByRole("main").getByText(en.wordbook.guestTitle),
    ).toBeVisible();

    // The dimmed frames; the sign-in ask lies over them in an item of its own.
    const frame = "li[inert]";

    await expectNoShift(
      page,
      browser,
      "/wordbook/gallery",
      galleryFrames(
        page,
        frame,
        await page.getByRole("main").locator(frame).count(),
      ),
      { status: false },
    );
  },
);

/** `text` is painted in the static shell: shown, and not drawn in a see-through colour. */
async function expectPainted(shell: Page, text: string) {
  const word = shell.getByText(text, { exact: true }).locator("visible=true");

  await expect(word.first()).toBeVisible();
  const colours = await word
    .first()
    .evaluate((el) => [
      getComputedStyle(el).color,
      getComputedStyle(el).webkitTextFillColor,
    ]);

  for (const colour of colours) {
    expect(colour).not.toMatch(/rgba\(.*,\s*0\)|transparent/);
  }
}

guest(
  "fixed text is in the first paint: the hub's cards and a skeleton's words (#485, #819)",
  async ({ page, browser }) => {
    await page.goto("/");
    const hub = await staticShell(page, browser, "/", { status: false });

    // STORY waits in its place, as the hub's cards do for a pack with scenes (#819).
    await expectPainted(hub, en.nav.story);
    await expectPainted(hub, en.nav.arcade);
    await expectPainted(hub, en.wordbook.title);
    await hub.context().close();

    const arcade = await staticShell(page, browser, "/arcade");

    await expectPainted(arcade, en.arcadePage.lines.wordbies);
    await arcade.context().close();

    const study = await staticShell(page, browser, "/study/session");

    for (const label of [
      en.study.board.deck,
      en.study.board.topic,
      en.study.board.direction,
      en.study.board.size,
      en.study.board.type,
    ]) {
      await expectPainted(study, label);
    }

    await study.context().close();

    const wordbies = await staticShell(page, browser, "/arcade/wordbies");

    await expectPainted(wordbies, en.you);
    await wordbies.context().close();
  },
);

// One shell per interface language (#1134): a course's pages paint in its
// base language, with the hub's cards for its courses, and nothing moves.
for (const lang of INTERFACE_LANG_CODES) {
  const course = coursesFor(lang)[0];
  const text = textIn(lang);

  guest.describe(`in a course learned from ${lang} (${course.id})`, () => {
    // A voice for the course's language, so STORY stays as its shell draws it.
    guest.use({
      guestPack: course.id,
      voiceLang: course.target.code,
    });

    guest(
      "the hub's and ARCADE's cards and words are in its language from the first paint, and don't move",
      async ({ page, browser }) => {
        await page.goto("/");
        const cards = page.getByRole("navigation", {
          name: text("nav.areasLabel"),
        });

        await expectHydrated(cards.getByRole("link").first());
        await expectNoShift(
          page,
          browser,
          "/",
          [
            { at: cards, sides: ALL_SIDES },
            // LESSONS and WORDBOOK, the pair of half-size cards (#1416).
            ...(["lessons.title", "wordbook.title"] as const).map(
              (name, nth) => ({
                at: cards.getByRole("link", { name: text(name), exact: true }),
                nth,
                sides: ALL_SIDES,
              }),
            ),
          ],
          { status: false, scope: "body", lang },
        );

        const hub = await staticShell(page, browser, "/", {
          status: false,
          lang,
        });

        await expect(hub.locator("html")).toHaveAttribute("lang", lang);
        await expectPainted(hub, text("nav.arcade"));
        await expectPainted(hub, text("lessons.title"));
        await expectPainted(hub, text("wordbook.title"));
        await hub.context().close();

        await page.goto("/arcade");
        const list = page.getByRole("navigation", {
          name: text("arcadePage.listLabel"),
        });

        await expect(list.getByRole("link").first()).toBeVisible();
        await expect(page.locator("[inert]")).toHaveCount(0);
        await expectNoShift(page, browser, "/arcade", [list], { lang });

        const arcade = await staticShell(page, browser, "/arcade", { lang });

        await expect(arcade).toHaveTitle(new RegExp(text("nav.arcadeTitle")));
        await expectPainted(arcade, text("arcadePage.lines.wordbies"));
        await arcade.context().close();
      },
    );
  });
}

guest(
  "an arcade game's skeleton has no name plate, as the loaded game (#903)",
  async ({ page, browser }) => {
    await page.goto("/");
    // An arcade game has no name plate (#821), loading or loaded.
    const arcade = await staticShell(page, browser, "/arcade/dance-off");

    await expect(arcade.locator("[inert] h1")).toHaveCount(0);
    await arcade.context().close();
  },
);

signedIn(
  "Daily: the learn screen's frame is in the first paint (#502)",
  async ({ page, browser }) => {
    await page.goto("/");
    const shell = await staticShell(page, browser, "/daily");
    // With JavaScript off the streamed screen stays in Next's hidden div:
    // only what is shown counts.
    const shown = (text: string) =>
      shell.getByText(text, { exact: true }).locator("visible=true");

    // BACK's word is hidden on a phone: its link, named for screen readers, is there.
    await expect(
      shell
        .locator(`a[aria-label="${en.nav.backAria}"]`)
        .locator("visible=true"),
    ).toBeVisible();
    await expect(shell.locator("h1").locator("visible=true")).toHaveText(
      en.daily.tag,
    );
    await expect(
      shown(t("daily.learn.title", { n: DAILY_ITEMS })),
    ).toBeVisible();
    await expect(shown(en.daily.learn.startQuiz)).toBeVisible();
    await shell.context().close();
  },
);

/**
 * Every part of a word stats page that streams in, for a word answered in
 * `rows` games or more (`games` in all): the head's texts on their place
 * and height (their blocks are narrower), the tag's line, the switch and
 * chip row, TYPICAL SPEED, the first two BY GAME rows with their names,
 * counts and charts, and the key under them.
 */
function wordStatsParts(page: Page, rows: 1 | 2, games = 0): Part[] {
  // The streamed card: the skeleton's may still sit hidden in the page.
  const card = page.locator("article").filter({ visible: true });
  const text = ["x", "y", "height"] as const;
  const whole = ["x", "y", "width", "height"] as const;
  const byGame = card.locator("section").nth(1).getByRole("listitem");

  return [
    { at: card.locator("h2"), sides: text },
    // The meaning, then the label tag, whose width is its label's.
    { at: card.locator("h2 + span"), sides: text },
    { at: card.locator("h2 ~ span").nth(1), sides: ["y"] },
    { at: card.locator("p").first(), sides: text },
    {
      at: page
        .getByRole("navigation", { name: en.wordStats.rangeLabel })
        .locator(".."),
      sides: whole,
    },
    { at: page.getByRole("img").first(), sides: whole },
    ...Array.from({ length: rows }, (_, nth): Part[] => [
      { at: byGame.nth(nth), nth, sides: whole },
      { at: byGame.nth(nth).locator("> span").first(), nth, sides: text },
      { at: byGame.nth(nth).getByRole("img"), nth, sides: whole },
    ]).flat(),
    // The skeleton draws two rows, so the key under them matches a word with two games.
    ...(games === 2
      ? [
          {
            at: card.locator("p").filter({ hasText: en.wordStats.keySlower }),
            sides: whole,
          },
        ]
      : []),
  ];
}

signedIn(
  "Word stats: nothing that streams in moves, at a phone's and a desktop's width, for long words, names and counts",
  async ({ page, browser, isMobile, signedIn: player }) => {
    signedIn.slow(
      isMobile,
      "Nine word pages, each loaded and then streamed in again: 17-27s of 30s on a CI phone",
    );
    await givePremium(player.id);
    const [two, one, many] = [WORDS[30], WORDS[31], WORDS[32]];
    // The pack's longest meaning, played in every game, weak in Multiple choice.
    const [long] = WORDS.filter((w) => ![two, one, many].includes(w)).sort(
      (a, b) => (b.base[0]?.length ?? 0) - (a.base[0]?.length ?? 0),
    );

    await seedHistory(player.id, [
      { daysAgo: 2, rounds: [right(two), right(one)] },
      {
        daysAgo: 1,
        minigameId: "matching-pairs",
        rounds: [{ ...right(two), promptKind: "matchToTarget" as const }],
      },
      // "120 OF 120 RIGHT · LAST SEEN YESTERDAY" is wider than a 320px phone.
      { daysAgo: 1, rounds: Array.from({ length: 120 }, () => right(many)) },
      ...sixWays(long),
      { daysAgo: 1, rounds: [right(long), right(long), right(long)] },
      {
        daysAgo: 1,
        minigameId: "multiple-choice",
        rounds: [wrong(long), wrong(long), wrong(long)],
      },
      // The pack's longest target, of its words, phrases and grammar.
      ...longestTwoGames(),
    ]);

    for (const [word, width, rows, games] of [
      [two, null, 2, 2],
      [one, null, 1, 1],
      [many, 320, 1, 1],
      ...[320, 600, 1280].flatMap((w) => [
        [long, w, 2, 6] as const,
        [LONGEST, w, 2, 2] as const,
      ]),
    ] as const) {
      const url = `/wordbook/words/${encodeURIComponent(word.id)}`;

      if (width) {
        await page.setViewportSize({ width, height: 700 });
      }

      await page.goto(url);
      await expect(
        page.getByRole("heading", { name: word.target }),
      ).toBeVisible();

      await expectNoShift(
        page,
        browser,
        url,
        wordStatsParts(page, rows, games),
      );
    }
  },
);
