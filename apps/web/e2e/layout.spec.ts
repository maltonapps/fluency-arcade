import {
  RULES,
  SCRIPT_LESSON,
  SETTING_KEYS,
  STORY_DIFFICULTIES,
  STUDY,
} from "@fluency-arcade/core/config/game";
import { LETTER_SOUP } from "@fluency-arcade/core/config/letterSoup";
import {
  ARCADE_GAMES,
  gameSettingKey,
} from "@fluency-arcade/core/features/arcade/arcadeGames";
import { lessonsDoneKey } from "@fluency-arcade/core/features/lessons/lessonsDone";
import { redPenGaps } from "@fluency-arcade/core/features/red-pen/redPenRounds";
import { offeredGrammar } from "@fluency-arcade/core/game/minigames/shared/grammarGaps";
import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { es } from "@fluency-arcade/core/i18n/es";
import {
  INTERFACE_LANG_CODES,
  type InterfaceLang,
} from "@fluency-arcade/core/i18n/interfaceLangs";
import {
  askableGaps,
  askableWords,
  coursesFor,
  listPacks,
  loadPack,
} from "@fluency-arcade/core/packs/index";
import japanesePhrases from "@fluency-arcade/core/packs/ja-en/phrases.json";
import kana from "@fluency-arcade/core/packs/ja-en/script.json";
import japaneseWords from "@fluency-arcade/core/packs/ja-en/words.json";
import hangul from "@fluency-arcade/core/packs/ko-en/script.json";
import characters from "@fluency-arcade/core/packs/zh-en/script.json";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { createTranslator } from "next-intl";

import { PACK_COOKIE } from "../src/features/language/packCookie";
import { learnGamePaths } from "../src/features/learn/learnGamePage";
import {
  learnCourses,
  learnLang,
  learnPath,
} from "../src/features/learn/learnPage";
import { FIT_STEPS_CHOICE } from "../src/lib/useFitText";
import { bestScore } from "../src/server/schema";
import { gapAnswers } from "./fixtures/answers";
import { setChip } from "./fixtures/chips";
import { fastForwardTo, gameOver, playToGameOver } from "./fixtures/duel";
import { fakeSpeech, PACK as PRACTICE_PACK } from "./fixtures/guest";
import { lastSaid, numberDigits } from "./fixtures/heard";
import {
  everyFinding,
  right,
  rightGap,
  seedHistory,
  sixWays,
  WORDS,
  wrong,
} from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { choosePractice, seedPractice } from "./fixtures/practice";
import { givePremium } from "./fixtures/premium";
import { allGood, hitBand, liveTile, onBoard, tiles } from "./fixtures/redPen";
import { test as signedIn, testDb } from "./fixtures/signedIn";
import { option, pickOption, startStudy } from "./fixtures/study";
import { textIn } from "./fixtures/text";
import {
  openProgress,
  openRow,
  openWordbook,
  wordRow,
} from "./fixtures/wordbook";

const messages: InterfaceText = en;
const t = createTranslator({ locale: "en", messages });

/**
 * The language the tests' guest has already picked, so `/` is the hub. Its
 * answers are typed with a keyboard of its own, so Typing race and Wordbies
 * open with the one-time keyboard tip. Speech is faked with a Korean voice,
 * so Ticket office (Numbers), a duel typed in digits, is on the ARCADE page.
 */
const PACK = "ko-en";

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: PACK_COOKIE, value: PACK, domain: "localhost", path: "/" },
  ]);
  await context.addInitScript(fakeSpeech, "ko-KR");
});

/** True when the page is wider than the screen, so it scrolls sideways. */
const scrollsSideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );

/** Stik's strip on the hub, with a guest's tip: the new guest's, or `line`. */
const hubCoach = (page: Page, line: string = en.coach.firstWords) =>
  page.getByRole("status").filter({ hasText: line }).locator("..");

/** One lesson of the course done in this browser, from the next page load: Stik then asks a guest to sign in (#1343). */
const seedLesson = (page: Page, pack: string = PACK) =>
  page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [lessonsDoneKey(pack), JSON.stringify({ food: [1] })],
  );

/** Starts a Ticket office duel from its ready screen, the answer input ready. */
async function startNumbers(page: Page) {
  await page.goto("/arcade/ticket-office");
  const start = page.getByRole("button", { name: en.start });

  // The game's page is static: a tap before hydration starts nothing.
  await expectHydrated(start);
  await start.click();
  await expect(page.getByRole("textbox")).toBeEditable();
}

/**
 * An iPhone keyboard: the visible part of the page shrinks to 370px and
 * Safari pans it 200px down; the layout viewport stays at full height.
 */
const KEYBOARD_UP = { top: 200, height: 370 };

/**
 * Safari rubber-banding at the end of a scroll: the visible part keeps its
 * full height and is reported 90px down.
 */
const BOUNCE = { top: 90, height: 844 };

async function moveViewport(page: Page, area: typeof KEYBOARD_UP) {
  await page.evaluate(({ top, height }) => {
    const vv = window.visualViewport;

    if (!vv) {
      throw new Error("No visualViewport");
    }

    Object.defineProperty(vv, "height", { get: () => height });
    Object.defineProperty(vv, "offsetTop", { get: () => top });
    vv.dispatchEvent(new Event("resize"));
    vv.dispatchEvent(new Event("scroll"));
  }, area);
}

/** A game's BACK in its bar: "Back", or, in an arcade game's round, "Back to the ready screen" (#1175). */
const gameBack = (page: Page) =>
  page.getByRole("button", {
    name: new RegExp(`^(${en.nav.backAria}|${en.nav.backToReadyAria})$`),
  });

/** The game re-lays itself out on the next render, so both edges are polled. */
async function expectAboveKeyboard(page: Page, bottom: Locator) {
  const modeBar = gameBack(page).locator("..");

  await expect
    .poll(async () => {
      const box = await bottom.boundingBox();

      return box ? box.y + box.height : Infinity;
    })
    .toBeLessThanOrEqual(KEYBOARD_UP.top + KEYBOARD_UP.height);
  await expect
    .poll(async () => (await modeBar.boundingBox())?.y ?? -Infinity)
    .toBeGreaterThanOrEqual(KEYBOARD_UP.top);
}

test("a phone's corner menu turns sound off, and a duel's sound button shows it", async ({
  page,
}) => {
  await page.goto("/");
  const corner = page.getByRole("button", { name: en.account.guestMenuAria });
  const soundButton = page.getByRole("button", { name: en.sound.buttonAria });

  // The phone's top bar has one corner button; SOUND is in its menu.
  await expect(corner).toBeVisible();
  await expect(soundButton).toBeHidden();
  await expectHydrated(corner);
  await corner.click();

  const sound = page.getByRole("menuitemcheckbox", { name: en.sound.menu });

  await expect(sound).toBeChecked();
  await sound.click();
  // The menu stays open, showing the change.
  await expect(sound).not.toBeChecked();

  await startNumbers(page);
  await expect(soundButton).toHaveAttribute("aria-pressed", "false");
  await soundButton.click();
  await expect(soundButton).toHaveAttribute("aria-pressed", "true");
});

test("a duel's answer box fits above the phone keyboard", async ({ page }) => {
  await startNumbers(page);
  await moveViewport(page, KEYBOARD_UP);
  await expectAboveKeyboard(page, page.getByRole("textbox"));
});

/**
 * Phones with the keyboard up (#1217): the visible part of the page at 390x844
 * as `KEYBOARD_UP`, and at 375x667 and 320x568 under iOS's number pad and
 * form bar, less a margin.
 */
const KEYBOARD_PHONES = [
  { width: 390, height: 844, visible: KEYBOARD_UP.height },
  { width: 375, height: 667, visible: 330 },
  { width: 320, height: 568, visible: 270 },
] as const;

/** Math.random's pick that deals each kind of number of Korean's five, in equal shares. */
const KIND_PICKS = [
  ["time", 0.1],
  ["date", 0.3],
  ["sum", 0.5],
  ["price", 0.7],
  ["count", 0.9],
] as const;

/** Whether the whole of this is on the screen, inside the visible part's height. */
async function expectInView(locator: Locator, visible: number) {
  await expect
    .poll(async () => {
      const box = await locator.boundingBox();
      const width = locator.page().viewportSize()?.width ?? 0;

      return Boolean(
        box &&
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= width &&
        box.y + box.height <= visible,
      );
    })
    .toBe(true);
}

for (const phone of KEYBOARD_PHONES) {
  for (const [kind, pick] of KIND_PICKS) {
    test(`Ticket office keeps the written prompt, REPLAY, SLOWER, the patience and the whole ticket, and a miss's IT WAS, above the keyboard at ${String(phone.width)}x${String(phone.height)}, for a ${kind}`, async ({
      page,
    }) => {
      await page.setViewportSize(phone);

      await page.goto("/arcade/ticket-office");
      await page.evaluate((p) => {
        Math.random = () => p;
      }, pick);
      const start = page.getByRole("button", { name: en.start });

      await expectHydrated(start);
      await start.click();
      await expect(page.getByRole("textbox")).toBeEditable();
      await moveViewport(page, { top: 0, height: phone.visible });

      const main = page.getByRole("main");

      for (const part of [
        // The written prompt: the one text in the pack's language (the answer box is the other).
        main.locator('span[lang="ko"]'),
        page.getByRole("button", { name: en.numbers.replayAria[kind] }),
        page.getByRole("button", { name: en.listening.slowerAria }),
        page.getByRole("meter", { name: en.timeLeftAria }),
        main.getByText(en.numbers.kinds[kind], { exact: true }),
        main.getByText(en.numbers.asks[kind], { exact: true }),
        main.getByText(/^№ /),
        page.getByRole("textbox"),
      ]) {
        await expectInView(part, phone.visible);
      }

      // A miss: what it was shows above the keyboard too, which stays up.
      await page.getByRole("textbox").fill("9999");
      await page.getByRole("textbox").press("Enter");
      await expectInView(main.getByText(/^IT WAS/), phone.visible);
    });
  }
}

/** The page's `Math.random` once `pickableRandom` runs: the picks a test deals from, in turn and over and over, while it has any. */
interface PickedWindow {
  e2ePicks?: { picks: number[]; at: number };
}

/** Swaps the page's `Math.random` for the picks `dealFrom` sets, else its own. */
function pickableRandom() {
  const own = Math.random.bind(Math);
  const picked = window as unknown as PickedWindow;

  Math.random = () => {
    const deal = picked.e2ePicks;

    return deal ? deal.picks[deal.at++ % deal.picks.length] : own();
  };
}

/** The next draws from `Math.random` are `picks`, from the first. */
const dealFrom = (page: Page, picks: readonly number[]) =>
  page.evaluate(
    (p) => {
      (window as unknown as PickedWindow).e2ePicks = { picks: p, at: 0 };
    },
    [...picks],
  );

/** A time on the hour (every 15 minutes on the easy rules, the first pick 0.1 a time). */
const onTheHour = (hour: number) => [0.1, 0.1, (hour + 0.5) / 24];

/**
 * Moves the clock on until the next round is live and said: a prompt other
 * than `before`, which it was until then.
 */
async function toNextRound(page: Page, before: string) {
  const box = page.getByRole("textbox");

  await expect(async () => {
    await page.clock.fastForward(1000);
    await expect(box).toBeEditable({ timeout: 100 });
    expect(await lastSaid(page)).not.toBe(before);
  }).toPass({ intervals: [0], timeout: 20_000 });
}

/**
 * Types `digits` for the round, which shows `outcome` (PAID or VOID), then
 * deals the next round from `picks`, up to when it's said. Nothing but the
 * next round draws at NORMAL, so the picks are set first.
 */
async function answerThenDeal(
  page: Page,
  digits: string,
  outcome: string,
  picks: readonly number[],
) {
  const box = page.getByRole("textbox");
  const before = await lastSaid(page);

  await dealFrom(page, picks);
  await box.fill(digits);
  await box.press("Enter");
  await expect(page.getByText(outcome).first()).toBeVisible();
  await toNextRound(page, before);
}

/**
 * Ticket office at NORMAL, played right for two stages (six rounds, each a
 * time on another hour) to stage 3, where NORMAL draws on the harder rules
 * (#1248), the longest prompts. Its first round there is dealt from `picks`.
 */
async function toStage3(page: Page, picks: readonly number[]) {
  await page.clock.install();
  await page.goto("/play?game=numbers");
  await setChip(page, en.difficulty.label, en.difficulty.names.normal);
  await page.evaluate(pickableRandom);
  await dealFrom(page, onTheHour(1));
  const before = await lastSaid(page);

  await page.getByRole("button", { name: en.start }).click();
  await toNextRound(page, before);

  const stage3 = RULES.startHearts * 2;

  for (let right = 1; right <= stage3; right++) {
    await answerThenDeal(
      page,
      await numberDigits(page),
      en.numbers.paid,
      right < stage3 ? onTheHour(right + 1) : picks,
    );
  }
}

/** A miss, then the next round dealt from `picks`, still at the stage. */
const missThenDeal = (page: Page, picks: readonly number[]) =>
  answerThenDeal(page, "9999", en.numbers.void, picks);

/**
 * The page at this size, once the window's resize event has been handled:
 * a fit measures again on it. Waiting frames instead can't work under
 * `page.clock`, whose animation frames are fake and not drawn, so they
 * could come before the event.
 */
async function resize(page: Page, size: { width: number; height: number }) {
  const now = page.viewportSize();

  if (now?.width === size.width && now.height === size.height) {
    return;
  }

  const resized = await page.evaluateHandle(() => ({
    done: new Promise<void>((done) =>
      window.addEventListener("resize", () => done(), { once: true }),
    ),
  }));

  await page.setViewportSize(size);
  await resized.evaluate(({ done }) => done);
  await resized.dispose();
}

/**
 * Ticket office's written prompt (#878) in the round on screen: whether its
 * line sits inside the scene that crops it, whether it keeps its units
 * whole, the line's height and where REPLAY is.
 */
async function writtenPrompt(
  page: Page,
  kind: keyof typeof en.numbers.replayAria = "count",
) {
  // A sum is said in the pack's words but shown with + and − (#964).
  const shown = (await lastSaid(page))
    .replace(/ (plus|más) /, " + ")
    .replace(/ (moins|menos|minus) /, " − ");
  const line = page.getByText(shown, { exact: true });
  const replay = await page
    .getByRole("button", { name: en.numbers.replayAria[kind] })
    .boundingBox();
  const fits = await line.evaluate((el) => {
    // The scene is the nearest box that hides what spills out of it.
    let scene = el.parentElement;

    while (scene && getComputedStyle(scene).overflow !== "hidden") {
      scene = scene.parentElement;
    }

    const box = el.getBoundingClientRect();
    const edge = scene?.getBoundingClientRect();

    return Boolean(
      edge &&
      box.left >= edge.left &&
      box.right <= edge.right &&
      box.top >= edge.top &&
      box.bottom <= edge.bottom &&
      el.scrollWidth <= el.clientWidth,
    );
  });

  // No line ends inside a unit the spelling holds together with U+2060 (#990).
  const keepsUnits = await line.evaluate((el) => {
    const text = el.textContent;
    const range = document.createRange();
    const node = el.firstChild;
    let lastTop: number | undefined;
    let joined = false;

    if (!node) {
      return true;
    }

    for (let i = 0; i < text.length; i++) {
      if (text[i] === "\u2060") {
        joined = true;
        continue;
      }

      range.setStart(node, i);
      range.setEnd(node, i + 1);

      const top = range.getBoundingClientRect().top;

      if (text[i].trim() && lastTop !== undefined && top > lastTop + 1) {
        if (joined) {
          return false;
        }
      }

      if (text[i].trim()) {
        lastTop = top;
      }

      joined = false;
    }

    return true;
  });
  const box = await line.boundingBox();

  return {
    fits,
    keepsUnits,
    height: box?.height,
    // Over REPLAY, so it hides nobody under the bubble.
    over: Boolean(box && replay && box.y + box.height <= replay.y),
    replay,
  };
}

test("Ticket office's written prompt fits the phone's scene, long or short, and REPLAY never moves", async ({
  page,
}) => {
  // Korean's [0.8] deals a COUNT of 25 of the puppy, a long line
  // (강아지 스물다섯 마리), and [0.97] a COUNT of 30 of the book, a short
  // one (책 서른 권).
  await toStage3(page, [0.8]);
  const long = await writtenPrompt(page);

  await missThenDeal(page, [0.97]);
  const short = await writtenPrompt(page);

  expect(long.fits).toBe(true);
  expect(short.fits).toBe(true);
  expect(long.height).toBe(short.height);
  expect(long.replay).toEqual(short.replay);
});

/**
 * Each pack that writes Ticket office's prompts out with a long line: its
 * longest prompt, by Math.random's picks, and a short one, a date.
 */
const WRITTEN = [
  {
    language: "Spanish",
    pack: "es-en",
    voice: "es-ES",
    // las cuatro y cincuenta y cuatro de la madrugada (#880)
    longest: { picks: [0.1, 54.5 / 60, 4.5 / 24], kind: "time" },
    // el diez de abril
    short: [0.3],
  },
  {
    language: "French",
    pack: "fr-en",
    voice: "fr-FR",
    // A sum on the harder rules, quatre-vingt-dix-sept − quatre-vingt-dix-sept (#988)
    longest: { picks: [0.6, 0.6, 0.965, 0.995], kind: "sum" },
    // le dix avril
    short: [0.3],
  },
  {
    language: "German",
    pack: "de-en",
    voice: "de-DE",
    // A sum on the harder rules, siebenundneunzig − siebenundneunzig (#1208)
    longest: { picks: [0.6, 0.6, 0.965, 0.995], kind: "sum" },
    // der zehnte April
    short: [0.3],
  },
  {
    language: "Polish",
    pack: "pl-en",
    voice: "pl-PL",
    // A sum on the harder rules, dziewięćdziesiąt dziewięć − dziewięćdziesiąt dziewięć (#989)
    longest: { picks: [0.6, 0.6, 0.985, 0.995], kind: "sum" },
    // dziesiąty kwietnia
    short: [0.3],
  },
  {
    language: "Japanese",
    pack: "ja-en",
    voice: "ja-JP",
    // 午後十一時五十九分 (#990)
    longest: { picks: [0.1, 59.5 / 60, 23.5 / 24], kind: "time" },
    // 四月十日
    short: [0.3],
  },
  {
    language: "Chinese",
    pack: "zh-en",
    voice: "zh-CN",
    // 晚上十一点五十九分 (#991)
    longest: { picks: [0.1, 59.5 / 60, 23.5 / 24], kind: "time" },
    // 四月十日
    short: [0.3],
  },
] as const;

for (const written of WRITTEN) {
  test.describe(`Ticket office's written prompt in ${written.language}`, () => {
    test.beforeEach(async ({ context }) => {
      await context.addCookies([
        {
          name: PACK_COOKIE,
          value: written.pack,
          domain: "localhost",
          path: "/",
        },
      ]);
      await context.addInitScript(fakeSpeech, written.voice);
    });

    // A longer line wraps upwards over SLOWER, so its height isn't the short
    // one's. A short phone scene folds the bubble under the scene's top, the
    // line under REPLAY and SLOWER (#1217); a scene too short for the line
    // over REPLAY has it fit all the same.
    test("fits the scene, longest or short, and REPLAY never moves", async ({
      page,
    }) => {
      const phone = page.viewportSize();

      expect(phone).not.toBeNull();

      const sizes = [
        { where: "over SLOWER in the phone's scene", size: phone, over: true },
        {
          where: "under REPLAY in a short phone scene",
          size: { width: 375, height: 667 },
          over: false,
        },
        {
          where: "in a scene too short for the line over REPLAY",
          size: { width: 1024, height: 640 },
          over: null,
        },
      ] as const;
      /** The round on screen measured at each size, back at the phone's after. */
      const atEachSize = async (kind: keyof typeof en.numbers.replayAria) => {
        const measured = [];

        for (const { size } of sizes) {
          if (size) {
            await resize(page, size);
          }

          measured.push(await writtenPrompt(page, kind));
        }

        return measured;
      };

      await toStage3(page, written.longest.picks);
      const longest = await atEachSize(written.longest.kind);

      await missThenDeal(page, written.short);
      const short = await atEachSize("date");

      sizes.forEach(({ where, over }, i) => {
        const [long, brief] = [longest[i], short[i]];

        expect(long.fits, `the longest fits ${where}`).toBe(true);
        expect(brief.fits, `the short one fits ${where}`).toBe(true);
        expect(long.replay, `REPLAY stays put ${where}`).toEqual(brief.replay);

        if (over !== null) {
          expect(long.keepsUnits, `the longest keeps its units ${where}`).toBe(
            true,
          );
          expect(long.over, `the longest sits ${where}`).toBe(over);
          expect(brief.over, `the short one sits ${where}`).toBe(over);
        }
      });
    });
  });
}

test.describe("Ticket office written, in Chinese", () => {
  test.beforeEach(async ({ context }) => {
    await context.addCookies([
      { name: PACK_COOKIE, value: "zh-en", domain: "localhost", path: "/" },
    ]);
    await context.addInitScript(fakeSpeech, "zh-CN");
  });

  test("keeps the written prompt in the bubble over the traveller once the round is over", async ({
    page,
  }) => {
    await page.goto("/play?game=numbers");

    const start = page.getByRole("button", { name: en.start });

    // START clicked before the page hydrates starts nothing.
    await expectHydrated(start);
    // Every random pick 0.1: a time.
    await page.evaluate(() => {
      Math.random = () => 0.1;
    });
    await start.click();

    const box = page.getByRole("textbox");

    await expect(box).toBeEditable();

    const replay = await page
      .getByRole("button", { name: en.numbers.replayAria.time })
      .boundingBox();
    const said = page
      .locator('[lang^="zh"]')
      .filter({ hasText: await lastSaid(page) });

    await box.fill("1111");
    await box.press("Enter");
    await expect(page.getByText(en.numbers.void)).toBeVisible();
    await expect(said.first()).toBeVisible();

    // Its left edge is REPLAY's, the bubble's, never out over the kiosk
    // (#880), once the board's jolt at the miss has settled.
    await expect
      .poll(async () => (await said.first().boundingBox())?.x)
      .toBe(replay?.x);
  });
});

test("A duel stays put when Safari bounces with no keyboard", async ({
  page,
}) => {
  const modeBar = gameBack(page).locator("..");

  await startNumbers(page);

  await expect(modeBar).toBeVisible();

  const before = (await modeBar.boundingBox())?.y;

  expect(before).toBeDefined();

  await moveViewport(page, BOUNCE);
  // Give the page a render to follow the bounce, as it did before #424.
  await page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      ),
  );
  expect((await modeBar.boundingBox())?.y).toBe(before);
});

/** The longest meaning in the packs (ja-en): it wraps to two lines on a phone (#658). */
const LONGEST_MEANING = "thanks for the food (before eating)";

/**
 * The first two Wordbies' word tags, top and bottom on the page, read in one
 * go since they walk; the scene's top and bottom come first. Both are given
 * the longest meaning first, so the tags are as tall as they get.
 */
const wordbieTags = (page: Page) =>
  page
    .getByRole("list", { name: en.wordbies.sceneAria })
    .evaluate((scene, meaning) => {
      const box = (el: Element | null) => {
        const r = el?.getBoundingClientRect();

        return r ? { top: r.top, bottom: r.bottom } : null;
      };
      const tags = [...scene.children]
        .slice(0, 2)
        .map((walker) => walker.firstElementChild);

      tags.forEach((tag) => {
        if (tag) {
          tag.textContent = meaning;
        }
      });

      return [box(scene), ...tags.map(box)];
    }, LONGEST_MEANING);

test("Wordbies' close word tags stay apart and in the scene above the phone keyboard, long meanings too", async ({
  page,
}) => {
  await page.goto("/arcade/wordbies");
  await page.getByRole("button", { name: en.start }).click();
  // PACK's one-time keyboard tip comes first.
  await page.getByRole("button", { name: en.keyboardTip.done }).click();
  await moveViewport(page, KEYBOARD_UP);

  // The second sets off close behind the first, so its tag takes the next level.
  await expect
    .poll(async () => {
      const [scene, first, second] = await wordbieTags(page);

      return (
        scene != null &&
        first != null &&
        second != null &&
        (first.bottom <= second.top || second.bottom <= first.top) &&
        [first, second].every(
          (tag) => tag.top >= scene.top && tag.bottom <= scene.bottom,
        )
      );
    })
    .toBe(true);
});

/** The room between each two neighbouring Wordbies on screen, left to right, in pixels; negative where they overlap. */
const wordbieGaps = (page: Page) =>
  page.getByRole("list", { name: en.wordbies.sceneAria }).evaluate((scene) => {
    const boxes = [...scene.children]
      .map((walker) => walker.getBoundingClientRect())
      .sort((a, b) => a.left - b.left);

    return boxes
      .slice(1)
      .map((box, i) => box.left - (boxes[i]?.right ?? -Infinity));
  });

test("Wordbies set off clear of each other on a phone (#1115)", async ({
  page,
}) => {
  await page.goto("/arcade/wordbies");
  await page.getByRole("button", { name: en.start }).click();
  await page.getByRole("button", { name: en.keyboardTip.done }).click();

  // The third sets off once the second has walked clear of the scene's edge.
  await expect
    .poll(async () => (await wordbieGaps(page)).length, { timeout: 20_000 })
    .toBeGreaterThanOrEqual(2);
  expect(Math.min(...(await wordbieGaps(page)))).toBeGreaterThanOrEqual(0);
});

test("Typing race's text fits above the phone keyboard", async ({ page }) => {
  await page.goto("/arcade/avalanche-run");
  const start = page.getByRole("button", { name: en.start });

  // A tap before hydration only focuses START, and the keyboard tip never opens.
  await expectHydrated(start);
  await start.click();
  await page.getByRole("button", { name: en.keyboardTip.done }).click();
  await expect(
    page.getByRole("textbox", { name: en.race.inputLabel }),
  ).toBeEditable();
  await moveViewport(page, KEYBOARD_UP);
  // The text board ends where the play area does: the last line shown.
  await expectAboveKeyboard(
    page,
    page.locator("label").filter({ hasText: en.race.textLabel }),
  );
});

/** Where a control sits on the page, or a failed test if it has no box. */
async function boxOf(control: Locator) {
  const at = await control.boundingBox();

  expect(at).not.toBeNull();

  return at ?? { x: 0, y: 0, width: 0, height: 0 };
}

/** Whether two boxes share a row: each starts above the other's foot. */
const sameRow = (
  a: { y: number; height: number },
  b: { y: number; height: number },
) => a.y < b.y + b.height && b.y < a.y + a.height;

/** The longest sentence the packs build (fr-en: 53 characters in 8 tiles). */
const LONGEST_SENTENCE =
  "Nous allons déménager dans un appartement plus grand.";

/**
 * Deals the longest sentence into the round on screen: its 8 tiles in the
 * tile row and, in Dance-off, all of it built in the box and said again in
 * a miss's note under the tiles. Then the text fitting measures again, as
 * it does on a resize.
 */
const dealLongestSentence = (page: Page, tileRow: string) =>
  page.getByRole("group", { name: tileRow }).evaluate((bank, sentence) => {
    const tile = bank.querySelector("button");
    const floor = bank.parentElement?.parentElement;
    const box = floor?.querySelector("output");
    const note = floor?.querySelector(":scope > p");

    if (!tile) {
      return;
    }

    // What closes the tiles' last row (Sentence building's CHECK) stays at its end.
    const closing = [...bank.children].filter(
      (child) =>
        child.className !== tile.className &&
        child.getAttribute("aria-hidden") !== "true",
    );

    bank.replaceChildren(
      ...sentence.split(" ").map((word) => {
        const copy = tile.cloneNode(true);

        copy.textContent = word;

        return copy;
      }),
      ...closing,
    );

    if (box) {
      box.textContent = sentence;
    }

    if (note) {
      note.textContent = `${sentence} · We are moving into a bigger flat.`;
    }

    window.dispatchEvent(new Event("resize"));
  }, LONGEST_SENTENCE);

for (const size of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
]) {
  test(`Dance-off's controls are one compact block at ${String(size.width)}x${String(size.height)}: START's row in the scene, UNDO in the sentence box, CHECK beside SLOWER, nothing off screen (#1305)`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto("/arcade/dance-off");
    const start = page.getByRole("button", { name: en.start });
    const replay = page.getByRole("button", {
      name: en.listening.replayAria,
      exact: true,
    });
    // The scene is the picture just before REPLAY on the floor.
    const scene = await boxOf(replay.locator("xpath=preceding-sibling::*[1]"));
    const chip = await boxOf(
      page.getByRole("button", { name: new RegExp(en.difficulty.label) }),
    );

    expect(chip.y + chip.height).toBeLessThanOrEqual(scene.y + scene.height);

    const builtBox = page.getByRole("status", {
      name: en.listening.builtLabel,
    });
    const ready = await boxOf(builtBox);

    await expectHydrated(start);
    await start.click();
    await expect(
      page
        .getByRole("group", { name: en.sentence.tileRow })
        .getByRole("button")
        .first(),
    ).toBeVisible();
    // The two tile rows are kept from the ready screen on: nothing moves on START.
    expect(await boxOf(builtBox)).toEqual(ready);

    await dealLongestSentence(page, en.sentence.tileRow);

    const built = await boxOf(builtBox);
    // The whole sentence shows, at 14px or more, ending before UNDO; the tiles' text is 12px or more.
    const shown = await builtBox.evaluate((box) => {
      const words = document.createRange();
      const tile = box.parentElement?.parentElement?.querySelector(
        "[role=group] button",
      );

      words.selectNodeContents(box);

      return {
        whole:
          box.scrollHeight <= box.clientHeight &&
          box.scrollWidth <= box.clientWidth,
        end: words.getBoundingClientRect().right,
        size: parseFloat(getComputedStyle(box).fontSize),
        tileSize: tile ? parseFloat(getComputedStyle(tile).fontSize) : 0,
      };
    });
    const note = await boxOf(builtBox.locator("xpath=../../p"));
    const undo = await boxOf(
      page.getByRole("button", { name: en.listening.undoAria }),
    );
    const slower = await boxOf(
      page.getByRole("button", { name: en.listening.slowerAria }),
    );
    const check = await boxOf(
      page.getByRole("button", { name: en.sentence.check }),
    );
    const lastTile = await boxOf(
      page
        .getByRole("group", { name: en.sentence.tileRow })
        .getByRole("button")
        .last(),
    );

    // UNDO in the box's right end, CHECK on SLOWER's row: neither has a row to itself.
    expect(sameRow(undo, built)).toBe(true);
    expect(undo.x + undo.width).toBeLessThanOrEqual(built.x + built.width);
    expect(undo.x).toBeGreaterThan(built.x);
    expect(sameRow(check, slower)).toBe(true);
    expect(shown.whole).toBe(true);
    expect(shown.end).toBeLessThanOrEqual(undo.x);
    expect(shown.size).toBeGreaterThanOrEqual(14);
    expect(shown.tileSize).toBeGreaterThanOrEqual(12);
    expect(lastTile.height).toBeGreaterThanOrEqual(44);

    for (const at of [built, check, lastTile, note]) {
      expect(at.x + at.width).toBeLessThanOrEqual(size.width);
      expect(at.y + at.height).toBeLessThanOrEqual(size.height);
    }

    expect(
      await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ]),
    ).toEqual([size.width, size.height]);
  });
}

test("Sentence building's longest sentence fits a 320x568 phone with the longest CHECK at the end of the tiles' last row, the tiles at least 44px tall, and CHECK stays put as tiles are placed (#1305)", async ({
  page,
  context,
}) => {
  // English for Spanish speakers: CHECK is COMPROBAR, the longest.
  await context.addCookies([
    { name: PACK_COOKIE, value: "en-es", domain: "localhost", path: "/" },
  ]);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/arcade/sentence-building");
  const start = page.getByRole("button", { name: es.start });

  await expectHydrated(start);
  await start.click();
  const checkButton = page.getByRole("button", { name: es.sentence.check });
  const tiles = page
    .getByRole("group", { name: es.sentence.tileRow })
    .getByRole("button")
    .filter({ hasNotText: es.sentence.check });

  await expect(tiles.first()).toBeVisible();
  const before = await boxOf(checkButton);

  await tiles.first().click();
  expect(await boxOf(checkButton)).toEqual(before);

  await dealLongestSentence(page, es.sentence.tileRow);

  const bank = await boxOf(
    page.getByRole("group", { name: es.sentence.tileRow }),
  );
  const check = await boxOf(checkButton);
  const last = await boxOf(tiles.last());

  expect(sameRow(check, last)).toBe(true);
  expect(check.x).toBeGreaterThan(last.x);
  expect(last.height).toBeGreaterThanOrEqual(44);
  expect(last.y + last.height).toBeLessThanOrEqual(bank.y + bank.height);
  expect(last.y + last.height).toBeLessThanOrEqual(568);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
    568,
  );
});

test("Sentence building's full stop stays on its last word's line when the words fill the line (#1398)", async ({
  page,
  context,
}) => {
  await context.addCookies([
    { name: PACK_COOKIE, value: "es-en", domain: "localhost", path: "/" },
  ]);
  // Wide, so any two words start on one line.
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("/arcade/sentence-building");
  const start = page.getByRole("button", { name: en.start });

  await expectHydrated(start);
  await start.click();
  const tiles = page
    .getByRole("group", { name: en.sentence.tileRow })
    .getByRole("button")
    .filter({ hasNotText: en.sentence.check });
  const built = page.getByRole("group", { name: en.sentence.answerRow });
  const words = built.getByRole("button");
  const ending = built.locator("span").last();

  await tiles.nth(0).click();
  await tiles.nth(1).click();
  await expect(words).toHaveCount(2);
  await expect(ending).toHaveText(/^[.!?]$/);
  await page.evaluate(() => document.fonts.ready);

  // From the box's first part: a sentence may open with ¿ or ¡.
  const first = await boxOf(built.locator(":scope > *").first());
  const last = await boxOf(words.last());

  expect(sameRow(first, last)).toBe(true);

  // Room for the opening mark and the two words, and nothing after them.
  await built.evaluate(
    (box, width) => {
      box.style.width = `${String(width)}px`;
    },
    last.x + last.width - first.x + 1,
  );

  const word = await boxOf(words.last());
  const end = await boxOf(ending);

  expect(end.width).toBeGreaterThan(0);
  expect(sameRow(end, word)).toBe(true);
  expect(end.x).toBeGreaterThan(word.x);
});

test("from 600px up, Sentence building's tiles are centred, never under CHECK, which keeps its corner whatever the round deals (#1305)", async ({
  page,
  context,
}) => {
  await context.addCookies([
    { name: PACK_COOKIE, value: "en-es", domain: "localhost", path: "/" },
  ]);
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("/arcade/sentence-building");
  const start = page.getByRole("button", { name: es.start });

  await expectHydrated(start);
  await start.click();
  const row = page.getByRole("group", { name: es.sentence.tileRow });
  const checkButton = page.getByRole("button", { name: es.sentence.check });
  const tiles = row
    .getByRole("button")
    .filter({ hasNotText: es.sentence.check });

  await expect(tiles.first()).toBeVisible();
  const check = await boxOf(checkButton);
  const bank = await boxOf(row);
  const first = await boxOf(tiles.first());
  const last = await boxOf(tiles.last());

  // A round on CHECK's row: as much room before the tiles as between them and CHECK.
  if (sameRow(first, check)) {
    const before = first.x - bank.x;
    const after = check.x - (last.x + last.width);

    expect(Math.abs(before - after)).toBeLessThan(48);
  }

  await tiles.first().click();
  expect(await boxOf(checkButton)).toEqual(check);

  await dealLongestSentence(page, es.sentence.tileRow);
  expect(await boxOf(checkButton)).toEqual(check);

  for (const tile of await tiles.all()) {
    const at = await boxOf(tile);

    expect(at.y + at.height).toBeLessThanOrEqual(bank.y + bank.height);

    if (sameRow(at, check)) {
      expect(at.x + at.width).toBeLessThanOrEqual(check.x);
    }
  }
});

test("from 600px up, Dance-off's REPLAY, SLOWER, sentence box and CHECK share one row, and EASY's four take the box's place (#1305)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/arcade/dance-off");
  await page.getByRole("button", { name: en.start }).click();
  const replay = page.getByRole("button", {
    name: en.listening.replayAria,
    exact: true,
  });

  await expect(
    page
      .getByRole("group", { name: en.sentence.tileRow })
      .getByRole("button")
      .first(),
  ).toBeVisible();

  const replayAt = await boxOf(replay);

  for (const control of [
    page.getByRole("button", { name: en.listening.slowerAria }),
    page.getByRole("status", { name: en.listening.builtLabel }),
    page.getByRole("button", { name: en.sentence.check }),
  ]) {
    expect(sameRow(await boxOf(control), replayAt)).toBe(true);
  }

  // EASY: the four in one row beside REPLAY, each keeping its word on one line.
  await page.goto("/arcade/dance-off");
  await setChip(page, en.difficulty.label, en.difficulty.names.easy);
  await page.getByRole("button", { name: en.start }).click();
  const answers = page
    .getByRole("group", { name: en.listening.meaningPicksLabel })
    .getByRole("button");

  await expect(answers.first()).toBeEnabled();
  await expect(answers).toHaveCount(4);

  for (const answer of await answers.all()) {
    const at = await boxOf(answer);

    expect(sameRow(at, await boxOf(replay))).toBe(true);
    expect(at.width).toBeGreaterThan(at.height);
  }
});

test("on a tablet held upright, game over stacks its header: Dance-off's result lines sit whole above START", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/arcade/dance-off");
  await page.getByRole("button", { name: en.start }).click();

  // Every heart run out, up to game over.
  await playToGameOver(page, RULES.startHearts);

  const over = gameOver(page);
  const beat = over.getByText(/^BEST COMBO/);
  const start = over.getByRole("button", { name: en.start });

  await expect(beat).toBeVisible();

  const beatAt = await beat.boundingBox();
  const startAt = await start.boundingBox();

  expect(beatAt).not.toBeNull();
  expect(startAt).not.toBeNull();

  if (beatAt && startAt) {
    // Under the result, not beside it, and the line keeps its words on one row.
    expect(startAt.y).toBeGreaterThanOrEqual(beatAt.y + beatAt.height);
    expect(beatAt.width).toBeGreaterThan(beatAt.height * 6);
  }
});

/**
 * Every arcade game's page: `tip` where PACK's one-time keyboard tip comes
 * first, and `stepMs` the jumps of the clock that lose its run with no
 * answer (a bowl of Letter soup takes a minute).
 */
const ARCADE_PAGES = [
  { path: "/arcade/wordbies", tip: true, stepMs: 1000 },
  { path: "/arcade/avalanche-run", tip: true, stepMs: 1000 },
  { path: "/arcade/dance-off", tip: false, stepMs: 1000 },
  { path: "/arcade/ticket-office", tip: false, stepMs: 1000 },
  { path: "/arcade/letter-soup", tip: false, stepMs: 30_000 },
  { path: "/arcade/red-pen", tip: false, stepMs: 1000 },
  { path: "/arcade/road-signs", tip: false, stepMs: 1000 },
] as const;

/** Where START's focus corners end under it, from the box that draws them, once the keyboard has the focus on it. */
async function focusCornersBottom(page: Page, start: Locator) {
  // Only keyboard focus draws the corners: away from START and back by Tab.
  await start.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(start).toBeFocused();

  return start.evaluate((button) => {
    const corners = getComputedStyle(button, "::after");

    // Placed from inside the button's border (`globals.css`).
    return corners.content === "none"
      ? null
      : button.getBoundingClientRect().bottom -
          parseFloat(getComputedStyle(button).borderBottomWidth) -
          parseFloat(corners.bottom);
  });
}

for (const { path, tip, stepMs } of ARCADE_PAGES) {
  test(`game over at ${path}: the strip of the scene is the shared height on a phone, START's focus corners stay clear of the link under it, and GAME OVER and START stay in view on a phone held sideways (#1347)`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.clock.install();
    await page.goto(path);
    const ready = page.getByRole("button", { name: en.start });

    await expectHydrated(ready);
    await ready.click();

    if (tip) {
      await page.getByRole("button", { name: en.keyboardTip.done }).click();
    }

    // No answer: every heart breaks, or the snow catches Stik.
    const over = gameOver(page);

    await expect(async () => {
      await page.clock.fastForward(stepMs);
      await expect(over).toBeVisible({ timeout: 100 });
    }).toPass({ intervals: [0], timeout: 60_000 });

    // The picture over the panel is as tall as every game's.
    const strip = await over.evaluate((panel) => ({
      height: panel.previousElementSibling?.getBoundingClientRect().height,
      shared: parseFloat(
        getComputedStyle(panel).getPropertyValue("--over-strip"),
      ),
    }));

    expect(strip.shared).toBeGreaterThan(0);
    expect(strip.height).toBe(strip.shared);

    const start = over.getByRole("button", { name: en.start });
    const missed = over.getByRole("link", { name: /^STUDY MISSED \(\d+\)$/ });

    // Ticket office and Avalanche run have no link under START.
    if ((await missed.count()) > 0) {
      const corners = await focusCornersBottom(page, start);

      expect(corners).not.toBeNull();
      expect((await missed.boundingBox())?.y).toBeGreaterThan(corners ?? 0);
    }

    // Held sideways there is no room for the strip: the result comes first.
    await page.setViewportSize({ width: 844, height: 390 });

    for (const part of [over.getByText(en.gameOver, { exact: true }), start]) {
      await expectInView(part, 390);
    }
  });
}

test("every arcade game's frame starts at the same height on a phone (#1347)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });

  const tops: number[] = [];

  for (const { path } of ARCADE_PAGES) {
    await page.goto(path);
    const start = page.getByRole("button", { name: en.start });

    await expect(start).toBeVisible();
    // The frame: the part of the page START is in, under the bar with BACK.
    tops.push(
      await start.evaluate((button) => {
        let frame: Element = button;

        while (frame.parentElement && frame.parentElement.tagName !== "MAIN") {
          frame = frame.parentElement;
        }

        return Math.round(frame.getBoundingClientRect().top);
      }),
    );
  }

  expect(tops).toEqual(ARCADE_PAGES.map(() => tops[0]));
  expect(tops[0]).toBeGreaterThan(0);
});

for (const size of [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1280, height: 800 },
]) {
  test(`3, 2 and 1 are one box, the same size in every arcade game and never cut off, at ${String(size.width)}x${String(size.height)} (#1349)`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize(size);
    await page.clock.install();

    // The keyboard tip was read before: its dialog loads on a timer, which the paused clock would hold.
    await page.addInitScript(() => {
      localStorage.setItem("keyboardTip.ko", "1");
    });

    const boxes: string[] = [];

    for (const { path } of ARCADE_PAGES) {
      await page.goto(path);
      const ready = page.getByRole("button", { name: en.start });

      await expectHydrated(ready);
      // From here the clock only moves when the test moves it, so each number waits to be read.
      await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60_000));
      await ready.click();

      // The number is announced from the game's live region.
      const live = page.locator('[aria-live="assertive"]');

      for (const n of ["3", "2", "1"]) {
        const number = live.getByText(n, { exact: true });

        await expect(async () => {
          if (!(await number.isVisible())) {
            await page.clock.fastForward(100);
          }

          await expect(number).toBeVisible({ timeout: 100 });
        }).toPass({ intervals: [0], timeout: 20_000 });
        // Whole inside the scene once its beat has settled.
        await expect(number).toBeInViewport({ ratio: 1 });
        boxes.push(
          await number.evaluate(
            (el) =>
              `${String((el as HTMLElement).offsetWidth)}x${String((el as HTMLElement).offsetHeight)}`,
          ),
        );
      }

      await page.clock.resume();
    }

    expect(new Set(boxes).size).toBe(1);
  });
}

for (const size of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`Avalanche run's scene and text strip stay put from 3, 2, 1 to the text at ${String(size.width)}x${String(size.height)} (#1392)`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.clock.install();
    // The keyboard tip was read before: its dialog loads on a timer, which the paused clock would hold.
    await page.addInitScript(() => {
      localStorage.setItem("keyboardTip.ko", "1");
    });
    await page.goto("/arcade/avalanche-run");
    const start = page.getByRole("button", { name: en.start });

    await expectHydrated(start);
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60_000));
    await start.click();

    const strip = page.getByRole("group", { name: en.race.textLabel });
    // The scene is the picture just before the strip.
    const scene = strip.locator("xpath=preceding-sibling::*[1]");
    const text = strip.locator('label [lang="ko"]');

    // The countdown: the strip is there, with no words yet.
    await expect(strip).toBeVisible();
    await expect(text).toHaveText("");
    await page.evaluate(() => document.fonts.ready);
    const before = [await boxOf(scene), await boxOf(strip)];

    expect(before[0].height).toBeGreaterThan(0);

    await expect(async () => {
      await page.clock.fastForward(500);
      await expect(text).not.toHaveText("", { timeout: 100 });
    }).toPass({ intervals: [0], timeout: 20_000 });
    expect([await boxOf(scene), await boxOf(strip)]).toEqual(before);
  });
}

test("Dance-off: tapping a tile moves no other at 390 wide (#1392)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/arcade/dance-off");
  await setChip(page, en.difficulty.label, en.difficulty.names.normal);
  const start = page.getByRole("button", { name: en.start });

  await expectHydrated(start);
  await start.click();

  const bank = page.getByRole("group", { name: en.sentence.tileRow });
  const left = bank.getByRole("button");

  await expect(left.first()).toBeVisible();
  // The words' font sets the tiles' widths.
  await page.evaluate(() => document.fonts.ready);
  // Every tile and space in the row, in order.
  const places = () =>
    bank.evaluate((row) =>
      Array.from(row.children, (tile) => {
        const { x, y, width, height } = tile.getBoundingClientRect();

        return { x, y, width, height };
      }),
    );
  const before = await places();

  expect(Math.min(...before.map((tile) => tile.width))).toBeGreaterThan(0);

  for (let tiles = before.length; tiles > 0; tiles--) {
    await left.first().click();
    await expect(left).toHaveCount(tiles - 1);
    expect(await places()).toEqual(before);
  }
});

for (const { width, height, visible } of [
  { width: 320, height: 568, visible: 568 },
  { width: 320, height: 568, visible: 270 },
  { width: 390, height: 844, visible: 844 },
  { width: 1280, height: 800, visible: 800 },
]) {
  test(`Ticket office's question is clear of the boxes' focus corners at ${String(width)}x${String(visible)} (#1392)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/arcade/ticket-office");
    await setChip(page, en.difficulty.label, en.difficulty.names.normal);
    // Every random pick 0.1: a time.
    await page.evaluate(() => {
      Math.random = () => 0.1;
    });
    const start = page.getByRole("button", { name: en.start });

    await expectHydrated(start);
    await start.click();
    const box = page.getByRole("textbox");

    await expect(box).toBeEditable();
    await expect(box).toBeFocused();
    await page.evaluate(() => document.fonts.ready);

    if (visible < height) {
      await moveViewport(page, { top: 0, height: visible });
    }

    const question = page
      .getByRole("main")
      .getByText(en.numbers.asks.time, { exact: true });

    await expect
      .poll(async () => {
        const asked = await boxOf(question);
        // The corners' top edge, drawn outside the field.
        const corners = await box.evaluate((input) => {
          const field = input.closest("[data-focus-field]");

          return field
            ? field.getBoundingClientRect().top +
                parseFloat(getComputedStyle(field, "::after").top)
            : 0;
        });

        return corners - (asked.y + asked.height);
      })
      .toBeGreaterThanOrEqual(0);
  });
}

// GO is a word, as long as its language makes it (Polish START!): in Letter
// soup, whose pot is narrower than the screen, and Road signs' scene.
for (const lang of ["fr", "de", "pl"] as const) {
  for (const size of [
    { width: 320, height: 568 },
    { width: 1280, height: 800 },
  ]) {
    test(`GO is whole inside the screen at ${String(size.width)}x${String(size.height)} in ${lang} (#1349)`, async ({
      page,
      context,
    }) => {
      const words = textIn(lang);

      await context.addCookies([
        {
          name: PACK_COOKIE,
          value: `en-${lang}`,
          domain: "localhost",
          path: "/",
        },
      ]);
      await page.setViewportSize(size);
      await page.clock.install();

      for (const path of ["/arcade/letter-soup", "/arcade/road-signs"]) {
        await page.goto(path);
        const ready = page.getByRole("button", {
          name: words("start"),
          exact: true,
        });

        await expectHydrated(ready);
        await page.clock.pauseAt(
          await page.evaluate(() => Date.now() + 60_000),
        );
        await ready.click();

        const go = page
          .locator('[aria-live="assertive"]')
          .getByText(words("countdownGo"), { exact: true });

        await expect(async () => {
          if (!(await go.isVisible())) {
            await page.clock.fastForward(100);
          }

          await expect(go).toBeVisible({ timeout: 100 });
        }).toPass({ intervals: [0], timeout: 20_000 });
        await expect(go).toBeInViewport({ ratio: 1 });
        await page.clock.resume();
      }
    });
  }
}

test("Ticket office's REPLAY and SLOWER are icon buttons on one row, on a phone and on a desktop (#1347)", async ({
  page,
}) => {
  for (const size of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(size);
    await startNumbers(page);

    const replay = page.getByRole("button", {
      name: new RegExp(`^(${Object.values(en.numbers.replayAria).join("|")})$`),
    });
    const slower = page.getByRole("button", {
      name: en.listening.slowerAria,
    });

    // Named for a screen reader, with no word on them.
    await expect(replay).toHaveText("");
    await expect(slower).toHaveText("");

    const [replayAt, slowerAt] = [await boxOf(replay), await boxOf(slower)];

    expect(sameRow(replayAt, slowerAt), `at ${String(size.width)}px`).toBe(
      true,
    );
    expect(replayAt.width).toBe(slowerAt.width);
  }
});

/** The lines a piece of text is laid out on, from its line boxes' tops. */
const textLines = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const range = document.createRange();

    range.selectNodeContents(el);

    return new Set([...range.getClientRects()].map((r) => Math.round(r.top)))
      .size;
  });

// Each width with a word that takes a line more beside its stat than without it.
for (const [width, wrapping] of [
  [320, "la luz"],
  [390, "el cajero automático"],
] as const) {
  signedIn(
    `a Wordbook row's arrow turns in place at ${String(width)}px (#1394)`,
    async ({ page, signedIn: player }) => {
      const words = [WORDS[0], ...WORDS.filter((w) => w.target === wrapping)];

      expect(words).toHaveLength(2);
      await page.setViewportSize({ width, height: 844 });
      // The history is seeded in the signed-in player's own pack, not this file's.
      await page.context().addCookies([
        {
          name: PACK_COOKIE,
          value: PRACTICE_PACK,
          domain: "localhost",
          path: "/",
        },
      ]);
      await seedHistory(player.id, [
        { daysAgo: 1, rounds: words.map((w) => wrong(w)) },
      ]);
      await openWordbook(page);
      await page.evaluate(() => document.fonts.ready);

      for (const { target } of words) {
        const row = wordRow(page, target);
        // From the row's top, so the page scrolling to the row doesn't count;
        // both read at once, so a scroll between the reads doesn't either.
        const place = () =>
          row.evaluate((el) => {
            const top = el.getBoundingClientRect().y;
            const arrow = el.querySelector("svg")?.getBoundingClientRect();

            return arrow && { x: arrow.x, y: arrow.y - top, w: arrow.width };
          });
        const closed = await place();

        expect(closed?.w).toBeGreaterThan(0);
        await openRow(page, target);
        await expect(row).toHaveAttribute("aria-expanded", "true");
        expect(await place()).toEqual(closed);
      }
    },
  );
}

// The longest minigame name, Sentence building's, is played from practice.
signedIn(
  "the game header stays on one line at 360px",
  async ({ page, signedIn: player }) => {
    const name = en.modes["sentence-building"];

    await page.setViewportSize({ width: 360, height: 740 });
    // The practice is seeded in the signed-in player's own pack, not this file's.
    await page.context().addCookies([
      {
        name: PACK_COOKIE,
        value: PRACTICE_PACK,
        domain: "localhost",
        path: "/",
      },
    ]);
    await seedPractice(player.id, "sentence-building");
    await page.goto("/");
    await choosePractice(page, "sentence-building");

    const plate = page.getByRole("main").getByRole("heading", { level: 1 });

    await expect(plate).toHaveText(name.toUpperCase());
    expect(await textLines(page, "main h1")).toBe(1);

    // BACK, Stik's slot and the sound button share the bar's one row.
    const back = await page
      .getByRole("button", { name: en.nav.backAria, exact: true })
      .boundingBox();
    const sound = await page
      .getByRole("button", { name: en.sound.buttonAria })
      .boundingBox();

    expect(back?.y).toBe(sound?.y);
    expect(await scrollsSideways(page)).toBe(false);
  },
);

// Japanese has the longest way name, ENGLISH TO JAPANESE (#592).
signedIn(
  "TRIPS YOU UP's way name wraps whole beside PLAY at 320px",
  async ({ page, signedIn: player }) => {
    const pack = "ja-en";
    const words = japaneseWords.slice(0, 20);
    const round = (
      w: (typeof japaneseWords)[number],
      promptKind: "toTarget" | "toBase",
      right: boolean,
    ) => ({
      itemId: w.id,
      promptId: w.id,
      promptKind,
      outcome: right ? ("correct" as const) : ("wrong" as const),
      given: right ? w.target : "zzzz",
      answerMs: 2000,
    });

    await page.setViewportSize({ width: 320, height: 700 });
    await page
      .context()
      .addCookies([
        { name: PACK_COOKIE, value: pack, domain: "localhost", path: "/" },
      ]);
    // Half right into Japanese, all right out of it.
    await seedHistory(
      player.id,
      [
        {
          daysAgo: 1,
          answerBy: "type",
          rounds: words.map((w, i) => round(w, "toTarget", i % 2 === 0)),
        },
        {
          daysAgo: 1,
          direction: "toBase",
          answerBy: "type",
          rounds: words.map((w) => round(w, "toBase", true)),
        },
      ],
      pack,
    );
    await openProgress(page);

    const part = page.getByRole("group", {
      name: en.wordbook.focus.tripsTitle,
    });
    const name = part.getByText("ENGLISH TO JAPANESE", { exact: true });
    const play = part.getByRole("link", { name: /^Play Wordbies/ });

    await expect(name).toBeVisible();
    // Whole: nothing clipped, and clear of PLAY.
    expect(await name.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );

    const [nameBox, playBox] = await Promise.all([
      name.boundingBox(),
      play.boundingBox(),
    ]);

    expect((nameBox?.x ?? 0) + (nameBox?.width ?? 0)).toBeLessThanOrEqual(
      playBox?.x ?? 0,
    );
    expect(await scrollsSideways(page)).toBe(false);
  },
);

test("the hub shows Stik's strip and ARCADE on the first screen", async ({
  page,
}) => {
  await page.goto("/");
  const coach = hubCoach(page);
  const arcade = page.getByRole("link", { name: new RegExp(en.nav.arcade) });

  await expect(coach).toBeInViewport({ ratio: 1 });
  await expect(arcade).toBeInViewport({ ratio: 1 });
});

test("Stik sends a guest with no lesson done to LESSONS (#1343)", async ({
  page,
}) => {
  await page.goto("/");
  const coach = hubCoach(page);

  await expect(coach.getByText(en.coach.guest)).toHaveCount(0);
  // The button takes taps once the tip has finished typing.
  await coach.getByRole("link", { name: en.lessons.title }).tap();
  await expect(page).toHaveURL("/study/lessons");
});

test("after a guest's first lesson, Stik's SIGN IN on the hub's strip opens sign-in", async ({
  page,
}) => {
  await seedLesson(page);
  await page.goto("/");
  const coach = hubCoach(page, en.coach.guest);

  await expect(coach.getByRole("link")).toHaveCount(0);
  // The button takes taps once the tip has finished typing.
  await coach.getByRole("button", { name: en.coach.signIn }).tap();
  await expect(
    page.getByRole("dialog", { name: en.account.panelTitle }),
  ).toBeVisible();
});

/** Game over's review heading after a Ticket office duel lost with no traveller served. */
const noTicket = t("numbers.noTicket", { n: RULES.startHearts });

/** Loses a Ticket office duel with a wrong answer for each heart, up to game over. */
async function loseNumbers(page: Page) {
  await startNumbers(page);
  const input = page.getByRole("textbox");

  for (let left = RULES.startHearts - 1; left >= 0; left--) {
    // The next round once the last one's VOID is gone: the box stays editable between rounds (#1217) and drops what is typed then.
    await expect(page.getByText(en.numbers.void)).toBeHidden();
    await expect(input).toBeEditable();
    // No time or date is written 99:99, no sum makes 9999 and no price costs it.
    await input.fill("9999");
    await input.press("Enter");
    // The next answer waits for this one's heart to break.
    await expect(
      page.getByRole("img", {
        name: t("heartsAria", {
          who: en.you,
          n: left,
          max: RULES.startHearts,
        }),
      }),
    ).toBeVisible();
  }

  await expect(page.getByText(noTicket)).toBeVisible();
}

test("Stik's strip at game over keeps the review list in place, and its SIGN IN opens sign-in", async ({
  page,
}) => {
  await loseNumbers(page);
  const review = page.getByText(noTicket);
  // Its place in the layout: tapping the button may scroll the board.
  const top = () =>
    review.evaluate((e) =>
      e instanceof HTMLElement ? e.offsetTop : Number.NaN,
    );
  const before = await top();

  // The button takes taps once the tip has typed in; the strip already had
  // the tip's size, so the list under it hasn't moved.
  await page.getByRole("button", { name: en.coach.signIn }).tap();
  await expect(
    page.getByRole("dialog", { name: en.account.panelTitle }),
  ).toBeVisible();
  expect(await top()).toBe(before);
});

/** Opens the hub or a game in `pack`, on the smallest phone. */
async function openInPack(page: Page, pack: string, path: string) {
  await page.setViewportSize({ width: 320, height: 568 });
  await page
    .context()
    .addCookies([
      { name: PACK_COOKIE, value: pack, domain: "localhost", path: "/" },
    ]);
  await page.goto(path);
}

/** Plays Gap Guard in `lang` without an answer, so every heart breaks and Stik's tip names a missed word; returns the game over's board. */
async function loseGapGuard(page: Page, lang: InterfaceLang) {
  const text = textIn(lang);

  await openInPack(page, `en-${lang}`, "/arcade/gap-guard");
  const start = page.getByRole("button", { name: text("start") });

  await expectHydrated(start);
  await start.click();
  const board = page.getByRole("status").filter({ hasText: text("gameOver") });

  await expect(async () => {
    await page.clock.fastForward(1000);
    await expect(board).toBeVisible({ timeout: 100 });
  }).toPass({ intervals: [0], timeout: 60_000 });

  return board;
}

/** Checks Stik's tip, its button and the button's label end inside the strip's padding at 320, 360 and 390. */
async function expectInsideStrip(page: Page, button: Locator) {
  // It is out of the accessibility tree until the tip has typed in.
  await expect(button).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 844 });

    /** How far the tip, the button and its label run past the strip's padding. */
    const past = await button.evaluate((action) => {
      const strip = action.closest("[data-phase]")?.parentElement;
      const tip = strip?.querySelector("p[aria-hidden]");

      if (!strip || !tip) {
        throw new Error("No strip with a tip around the button");
      }

      const style = getComputedStyle(strip);
      const edge =
        strip.getBoundingClientRect().right -
        parseFloat(style.borderRightWidth) -
        parseFloat(style.paddingRight);
      const label = document.createRange();

      label.selectNodeContents(action);

      return [tip, action, label].map(
        (part) => part.getBoundingClientRect().right - edge,
      );
    });

    expect(Math.max(...past), `at ${String(width)}`).toBeLessThanOrEqual(0.5);
    expect(await scrollsSideways(page)).toBe(false);
  }
}

// German's VOKABELHEFT ÖFFNEN is the longest button on game over's strip: it pushed the tip past the strip's edge (#1386).
signedIn(
  "Stik's tip and its Wordbook button stay inside the strip at game over in German, at 320, 360 and 390",
  async ({ page }) => {
    await loseGapGuard(page, "de");
    await expectInsideStrip(
      page,
      page.getByRole("link", { name: textIn("de")("wordbook.gameOverLink") }),
    );
  },
);

// DIFFICILE ran 69px past the card at 320, and むずかしい broke between its letters (#1393).
for (const lang of INTERFACE_LANG_CODES) {
  test(`a scene's difficulty switch stays inside its card, no option broken, at 320, 360 and 390 in ${lang}`, async ({
    page,
  }) => {
    const text = textIn(lang);

    await openInPack(page, coursesFor(lang)[0].id, "/story/cafe");
    const options = page
      .getByRole("region", { name: text("story.steps.play") })
      .getByRole("radio");

    await expect(options).toHaveCount(STORY_DIFFICULTIES.length);
    await page.evaluate(() => document.fonts.ready);

    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 844 });

      const measured = await options.evaluateAll((buttons) =>
        buttons.map((button) => {
          const card = button.closest("section");

          if (!card) {
            throw new Error("No card around the switch");
          }

          const label = document.createRange();

          label.selectNodeContents(button);

          const box = button.getBoundingClientRect();
          const words = label.getBoundingClientRect();
          const edge =
            card.getBoundingClientRect().right -
            parseFloat(getComputedStyle(card).paddingRight);

          return {
            width: words.width,
            pastCard: box.right - edge,
            pastOption: Math.max(
              words.right - box.right,
              box.left - words.left,
            ),
            lines: new Set([...label.getClientRects()].map((r) => r.top)).size,
          };
        }),
      );

      for (const option of measured) {
        expect(option.width).toBeGreaterThan(0);
        expect(option.pastCard, `at ${String(width)}`).toBeLessThanOrEqual(0.5);
        expect(option.pastOption, `at ${String(width)}`).toBeLessThanOrEqual(0);
        expect(option.lines, `at ${String(width)}`).toBe(1);
      }
    }
  });
}

// VERPASSTE WÖRTER ÜBEN ran off the right of the screen (#1389).
signedIn(
  "Stik's tip and its missed-words button stay inside the hub's strip in German, at 320, 360 and 390",
  async ({ page, signedIn: player }) => {
    const packId = "en-de";

    await seedPractice(player.id, "word-strike", {
      packId,
      words: askableWords(await loadPack(packId)),
    });
    await openInPack(page, packId, "/");
    await expectInsideStrip(
      page,
      page.getByRole("button", { name: textIn("de")("practice.button") }),
    );
  },
);

// PARTIE TERMINÉE was wider than the board, which scrolled sideways (#1389).
test("the French game over title fits its board, on two lines, at 320 and 360", async ({
  page,
}) => {
  const board = await loseGapGuard(page, "fr");
  const title = board.getByText(textIn("fr")("gameOver"), { exact: true });

  await page.evaluate(() => document.fonts.ready);

  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 568 });

    const lines = await title.evaluate((e) => {
      const words = document.createRange();

      words.selectNodeContents(e);

      return new Set([...words.getClientRects()].map((r) => r.top)).size;
    });

    expect(lines, `at ${String(width)}`).toBe(2);
    expect(
      await board.evaluate((e) => e.scrollWidth - e.clientWidth),
      `at ${String(width)}`,
    ).toBe(0);
  }
});

test("no screen scrolls sideways", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: new RegExp(en.nav.arcade) }),
  ).toBeVisible();
  expect(await scrollsSideways(page)).toBe(false);

  await page.goto("/arcade");
  await expect(
    page.getByRole("link", { name: new RegExp(en.modes["typing-race"], "i") }),
  ).toBeVisible();
  expect(await scrollsSideways(page)).toBe(false);

  await startNumbers(page);
  expect(await scrollsSideways(page)).toBe(false);
});

// A game page's title is a game's name in the page's language, COURSE À L'AVALANCHE the widest (#1261).
for (const meta of learnCourses()) {
  test(`no game's Learn page in ${meta.target.name} for ${meta.base.name} speakers scrolls sideways at 320`, async ({
    page,
  }) => {
    const paths = (await learnGamePaths()).filter((path) =>
      path.startsWith(`${learnPath(meta)}/`),
    );

    expect(paths.length).toBeGreaterThan(0);
    await page.setViewportSize({ width: 320, height: 700 });

    for (const path of paths) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await scrollsSideways(page), path).toBe(false);
    }
  });
}

/** The options on Gap Guard's ready screen, blank and disabled until a duel starts. */
const readyOptions = (page: Page) =>
  page.getByRole("main").locator("button:disabled");

/**
 * Writes each row of options into the buttons, has the game size them as it
 * does when the window resizes, and returns the options with a word broken
 * over two lines, whether the break is inside a run of letters, and the text
 * step their row was at.
 */
const brokenOptions = (
  options: Locator,
  rows: readonly (readonly string[])[],
) =>
  options.evaluateAll(async (buttons, all) => {
    const texts = buttons.flatMap((button) => {
      // The words after the key's number, in a box of their own or bare.
      const words = button.lastChild;
      const text = words instanceof Text ? words : words?.firstChild;

      return text instanceof Text ? [text] : [];
    });

    if (texts.length !== all[0].length) {
      throw new Error(
        `${String(texts.length)} options show, not ${String(all[0].length)}`,
      );
    }

    // Every letter once, so the font files that hold them are loaded.
    texts[0].data = [...new Set(all.flat().join(""))].join(" ");
    texts[0].parentElement?.getBoundingClientRect();
    await document.fonts.ready;

    if (buttons.some((button) => button.getClientRects().length === 0)) {
      throw new Error("The options aren't on screen to be measured");
    }

    // Whether one of `words` (whole words, or runs of letters between
    // hyphens and CJK characters) spans two lines.
    const breaks = (text: Text, words = /\S+/g) =>
      [...text.data.matchAll(words)].some((word) => {
        const range = document.createRange();

        range.setStart(text, word.index);
        range.setEnd(text, word.index + word[0].length);

        const tops = [...range.getClientRects()].map((r) => Math.round(r.top));

        return new Set(tops).size > 1;
      });

    return all.flatMap((options) => {
      for (const [i, text] of texts.entries()) {
        text.data = options[i];
      }

      window.dispatchEvent(new Event("resize"));

      return texts
        .filter((text) => breaks(text))
        .map((text) => ({
          option: text.data,
          letters: breaks(
            text,
            /[^\s\-\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\u30FC]+/gu,
          ),
          // The row's shared text step, on the words' box or their button.
          fit: getComputedStyle(text.parentElement ?? document.body)
            .getPropertyValue("--fit")
            .trim(),
        }));
    });
  }, rows);

/** The first pack of each target language: its gap sentences are the same in every pack that teaches it. */
const targetPacks = listPacks().filter(
  (meta, i, all) =>
    all.findIndex((m) => m.target.code === meta.target.code) === i,
);

// On a phone the options stack; side by side, a word too wide by the button's padding broke even on a desktop (勉強しませんでした, #1261).
for (const meta of targetPacks) {
  test(`Gap Guard never breaks a word of its options in ${meta.target.name}, and all three fit a 320x568 phone`, async ({
    page,
  }) => {
    const pack = await loadPack(meta.id);
    const rows = askableGaps(pack).map((gap) => gap.options);

    await page
      .context()
      .addCookies([
        { name: PACK_COOKIE, value: meta.id, domain: "localhost", path: "/" },
      ]);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/arcade/gap-guard");
    await expect(readyOptions(page)).toHaveCount(3);
    await expectHydrated(readyOptions(page).last());
    await expect(readyOptions(page).last()).toBeInViewport({ ratio: 1 });
    expect(await scrollsSideways(page)).toBe(false);

    for (const width of [320, 390, 599, 600, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      expect(
        await brokenOptions(readyOptions(page), rows),
        `at ${String(width)}`,
      ).toEqual([]);
    }
  });
}

// Wordbies' picks measured the buttons' padding as room for their words, and
// "conversation" broke between its letters on a 320px phone (#1277).
for (const meta of listPacks()) {
  test(`Wordbies' picks never break a word in ${meta.target.name} for ${meta.base.name} speakers on a 320x568 phone`, async ({
    page,
  }) => {
    const pack = await loadPack(meta.id);
    // A word alone in the row is the largest it is ever shown.
    const rows = pack.words
      .flatMap((word) => [word.target, word.base[0]])
      .map((option) => Array<string>(4).fill(option));
    const picks = page
      .getByRole("group", {
        name: textIn(learnLang(meta))("wordbies.picksLabel"),
      })
      .getByRole("button");

    await page
      .context()
      .addCookies([
        { name: PACK_COOKIE, value: meta.id, domain: "localhost", path: "/" },
      ]);
    // EASY, which picks from four (#1252), as the difficulty chip stores it.
    await page.addInitScript(
      (key) => {
        localStorage.setItem(key, "easy");
      },
      gameSettingKey(SETTING_KEYS.difficulty, "wordbies"),
    );
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/arcade/wordbies");
    await expect(picks).toHaveCount(4);
    await expectHydrated(picks.last());
    // At the smallest step a line may still break at a hyphen or between CJK
    // characters ("experience (hands-on)", "パーティー (祝いの会)"), never
    // inside a run of letters.
    const broken = await brokenOptions(picks, rows);

    expect(
      broken.filter(
        ({ fit, letters }) =>
          letters || fit !== String(FIT_STEPS_CHOICE.at(-1)),
      ),
    ).toEqual([]);
  });
}

/** Each option's text size and its button's height, read in one go. */
const optionSizes = (options: Locator) =>
  options.evaluateAll((buttons) =>
    buttons.map((button) => ({
      // The words' box: after the key's number, before a judged option's mark.
      text: getComputedStyle(button.children[1]).fontSize,
      height: button.getBoundingClientRect().height,
    })),
  );

/** Gap Guard's options in a round: START, BACK and the sound button aside. */
const liveOptions = (page: Page) =>
  page
    .getByRole("main")
    .getByRole("button")
    .and(page.locator(":not([aria-label])"));

/** The places among the options of a right one and a wrong one, in the live Gap Guard round. */
async function gapPicks(page: Page) {
  const answers = gapAnswers(
    await page.getByRole("main").getByRole("paragraph").nth(1).innerText(),
  );
  const texts = await liveOptions(page).evaluateAll((buttons) =>
    buttons.map((button) => button.children[1].textContent),
  );
  const isRight = (text: string) => answers.includes(text);

  return {
    right: texts.findIndex(isRight),
    wrong: texts.findIndex((text) => !isRight(text)),
  };
}

/** Where Gap Guard's clock starts. */
const GAP_CLOCK = new Date("2026-01-05T10:00:00");

/**
 * Starts Gap Guard at this size in the pack `gapAnswers` knows, up to its
 * first live round, where time stands still, so a judged round stays on
 * screen. The clock pauses on the ready screen, at a time fixed from where it
 * started, which the page can't have reached yet: pausing a moment ahead of
 * the time read from a running clock failed when that moment had passed, and
 * a clock paused before the page opens stops it hydrating.
 */
async function startGapGuard(
  page: Page,
  size: { width: number; height: number },
) {
  await page.context().addCookies([
    {
      name: PACK_COOKIE,
      value: PRACTICE_PACK,
      domain: "localhost",
      path: "/",
    },
  ]);
  await page.setViewportSize(size);
  await page.clock.install({ time: GAP_CLOCK });
  await page.goto("/arcade/gap-guard");
  const start = page.getByRole("button", { name: en.start });

  await expectHydrated(start);
  await page.clock.pauseAt(GAP_CLOCK.getTime() + 10 * 60 * 1000);
  await start.click();
  await fastForwardTo(
    page,
    page.getByRole("main").locator("button:enabled:not([aria-label])").nth(2),
  );
  await expect(liveOptions(page)).toHaveCount(3);
}

test("Gap Guard's options stay put on a 320x568 phone when a right one is picked and its points show", async ({
  page,
}) => {
  await startGapGuard(page, { width: 320, height: 568 });
  const options = liveOptions(page);
  const { right: pick } = await gapPicks(page);
  const tops = () =>
    options.evaluateAll((buttons) =>
      buttons.map((button) => button.getBoundingClientRect().top),
    );
  const before = await tops();

  await options.nth(pick).click();
  await expect(page.getByText(/^\+\d+$/)).toBeVisible();
  expect(await tops()).toEqual(before);
  await expect(options.last()).toBeInViewport({ ratio: 1 });
});

// A wrong pick's struck words went back to full size, and the row grew (#1261).
test("Gap Guard's options keep their text size and height when a wrong one is picked, and are measured again on a resize", async ({
  page,
}) => {
  // Side by side, the narrowest the row gets.
  await startGapGuard(page, { width: 600, height: 800 });
  const options = liveOptions(page);
  const { wrong } = await gapPicks(page);
  // Letters set wider than an option, so whichever row was dealt has to
  // shrink: at 2em a two-letter row ("su", "tu", "mi") could fit.
  const wide = await page.addStyleTag({
    content: "main button { letter-spacing: 8em }",
  });

  await resize(page, { width: 601, height: 800 });
  const full = await options
    .first()
    .evaluate((button) => getComputedStyle(button).fontSize);
  const before = await optionSizes(options);

  expect(before[0].text).not.toBe(full);
  await options.nth(wrong).click();
  await expect(options.nth(wrong).locator("s")).toBeVisible();
  expect(await optionSizes(options)).toEqual(before);

  // With its letters back to normal, a resize measures the judged row again.
  await wide.evaluate((style) => {
    style.parentNode?.removeChild(style);
  });
  await page.setViewportSize({ width: 390, height: 800 });
  await expect
    .poll(async () => (await optionSizes(options)).map(({ text }) => text))
    .not.toContain(before[0].text);
});

// The language's name and the footer's row of the other languages fit a 320px phone (#1238).
for (const meta of learnCourses()) {
  test(`the Learn page in ${meta.target.name} for ${meta.base.name} speakers doesn't scroll sideways at 320`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(learnPath(meta));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await scrollsSideways(page)).toBe(false);

    const others = learnCourses().filter(
      (c) => c.base.code === meta.base.code && c.id !== meta.id,
    );

    if (others.length === 0) {
      return;
    }

    const links = page
      .getByRole("navigation", {
        name: textIn(learnLang(meta))("learn.otherLanguages"),
      })
      .getByRole("link");

    await expect(links).toHaveCount(others.length);

    for (const link of await links.all()) {
      const box = await link.boundingBox();

      expect(box?.x).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
    }
  });
}

// Six compare chips are wider than a phone or a desktop card: only their row scrolls.
signedIn(
  "a word stats page with six games doesn't scroll sideways",
  async ({ page, signedIn: player }) => {
    await givePremium(player.id);
    const word = WORDS[33];

    await page.context().addCookies([
      {
        name: PACK_COOKIE,
        value: PRACTICE_PACK,
        domain: "localhost",
        path: "/",
      },
    ]);
    await seedHistory(player.id, sixWays(word));
    await page.goto(`/wordbook/words/${encodeURIComponent(word.id)}`);

    await expect(
      page
        .getByRole("list", { name: en.wordStats.gamesLabel })
        .getByRole("listitem"),
    ).toHaveCount(6);
    expect(await scrollsSideways(page)).toBe(false);

    // The row's scrollbar, where one is drawn, leaves the chips and their shadows whole.
    const row = page.getByRole("list", { name: en.wordStats.gamesLabel });
    const room = await row.evaluate((e) => e.clientHeight);
    const chip = await row.getByRole("listitem").first().boundingBox();

    expect(room).toBeGreaterThanOrEqual((chip?.height ?? Infinity) + 3);
  },
);

// A slow learner's widest figures: two-digit seconds, nearly every answer too slow, on every BREAKDOWN view.
signedIn(
  "the Progress page's BREAKDOWN cards hold their figures and the longest grammar names at 320px",
  async ({ page, signedIn: player }) => {
    await givePremium(player.id);
    await page.setViewportSize({ width: 320, height: 740 });
    await page.context().addCookies([
      {
        name: PACK_COOKIE,
        value: PRACTICE_PACK,
        domain: "localhost",
        path: "/",
      },
    ]);

    // One point at 12.5s and 90% too slow, the next at 100% too slow.
    const [slowest, stuck] = offeredGrammar(await loadPack(PRACTICE_PACK));
    const timeout = (id: string) => ({
      ...rightGap(id),
      outcome: "timeout" as const,
      given: null,
      answerMs: null,
    });

    await seedHistory(
      player.id,
      [60, 30, 10, 1].map((daysAgo) => ({
        daysAgo,
        minigameId: "gap-guard",
        rounds: [
          { ...rightGap(slowest.id), answerMs: 12_500 },
          ...Array.from({ length: 9 }, () => timeout(slowest.id)),
          ...Array.from({ length: 10 }, () => timeout(stuck.id)),
        ],
      })),
    );

    const table = page.getByRole("region", {
      name: en.progressPage.breakdown.name,
    });
    // Each card's contents that end past its border.
    const overflows = () =>
      table.getByRole("listitem").evaluateAll((cards) =>
        cards.flatMap((card) => {
          const box = card.getBoundingClientRect();
          const border = parseFloat(getComputedStyle(card).borderRightWidth);

          return [...card.querySelectorAll("*")]
            .filter(
              (e) => e.getBoundingClientRect().right > box.right - border + 0.5,
            )
            .map((e) => e.textContent);
        }),
      );

    await page.goto("/wordbook/progress");

    for (const by of await table
      .getByRole("navigation", { name: en.progressPage.breakdown.switchLabel })
      .getByRole("link")
      .allTextContents()) {
      await table.getByRole("link", { name: by, exact: true }).click();
      await expect(
        table.getByRole("link", { name: by, exact: true }),
      ).toHaveAttribute("aria-current", "page");
      await expect(table.getByRole("listitem").first()).toBeVisible();

      expect(await overflows(), by).toEqual([]);
    }

    // The longest grammar point name in any pack wraps inside its card.
    const named = await Promise.all(
      listPacks().map(async ({ id }) => ({
        id,
        longest: Math.max(
          ...offeredGrammar(await loadPack(id)).map(
            (g) => `${g.target} ${g.base}`.length,
          ),
        ),
      })),
    );
    const [widest] = named.sort((a, b) => b.longest - a.longest);

    await page
      .context()
      .addCookies([
        { name: PACK_COOKIE, value: widest.id, domain: "localhost", path: "/" },
      ]);
    await page.goto("/wordbook/progress?by=grammar");
    await expect(table.getByRole("listitem").first()).toBeVisible();
    expect(await overflows(), widest.id).toEqual([]);
    expect(await scrollsSideways(page)).toBe(false);
  },
);

// Which phrases today holds depends on the date, so the pack's longest is put in the first row.
signedIn(
  "a long Japanese phrase wraps on the daily's learn screen",
  async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page
      .context()
      .addCookies([
        { name: PACK_COOKIE, value: "ja-en", domain: "localhost", path: "/" },
      ]);
    await page.goto("/daily");

    const [longest] = japanesePhrases
      .map((p) => p.target)
      .sort((a, b) => b.length - a.length);
    const target = page
      .getByRole("list", { name: en.daily.learn.listAria })
      .getByRole("listitem")
      .first()
      .locator("[lang='ja']");

    await expect(target).toBeVisible();
    // Changed before React hydrates it, the phrase would be drawn again with today's (#1234).
    await expectHydrated(target);
    await target.evaluate((el, text) => {
      el.textContent = text;
    }, longest);

    expect(await scrollsSideways(page)).toBe(false);
  },
);

// Four names (TOPIC, #1003) once overran the card between its 600px and 768px layouts; Korean has five (GRAMMAR, #1032).
signedIn(
  "the Progress page's BREAKDOWN switch stays inside its card at every layout",
  async ({ page }) => {
    await page.goto("/wordbook/progress");
    const table = page.getByRole("region", {
      name: en.progressPage.breakdown.name,
    });
    const name = table.getByRole("heading", {
      name: en.progressPage.breakdown.name,
    });
    const nav = table.getByRole("navigation", {
      name: en.progressPage.breakdown.switchLabel,
    });

    await expect(nav.getByRole("link")).toHaveCount(5);
    // The skeleton has the same switch, so measure only once the loaded table has replaced it.
    await expect(
      page.locator("[inert] section[aria-labelledby=breakdown-name]"),
    ).toHaveCount(0);

    for (const width of [390, 600, 1000, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const [card, head, box] = await Promise.all(
        [table, name, nav].map((l) => l.boundingBox()),
      );
      // The card's content edge: as far in from its right as BREAKDOWN is from its left.
      const edge =
        (card?.x ?? NaN) * 2 + (card?.width ?? NaN) - (head?.x ?? NaN);

      expect((box?.x ?? NaN) + (box?.width ?? NaN)).toBeLessThanOrEqual(
        edge + 0.5,
      );
      expect(await scrollsSideways(page)).toBe(false);
    }
  },
);

/** `words` (the first four by default) played on each of `days` ago, in the history fixture's pack (not this file's), which the page then shows. A second seeding for the same player takes other words, as an item's stats are stored once. */
async function seedPlayed(
  page: Page,
  userId: string,
  days: readonly number[] = [60, 30, 10, 1],
  words = WORDS.slice(0, 4),
) {
  await page.context().addCookies([
    {
      name: PACK_COOKIE,
      value: PRACTICE_PACK,
      domain: "localhost",
      path: "/",
    },
  ]);
  await seedHistory(
    userId,
    days.map((daysAgo) => ({
      daysAgo,
      rounds: words.map((w) => right(w)),
    })),
  );
}

// Two-digit counts once wrapped a topic row's SOLID onto two lines between 768 and 1199px (#1003); its cards are narrowest just above 600 and 1000px.
signedIn(
  "a topic row's SOLID stays on one line with the widest figure, at every layout",
  async ({ page, signedIn: player }) => {
    await givePremium(player.id);
    await seedPlayed(page, player.id);
    await page.goto("/wordbook/progress?by=topic");
    const solid = page
      .getByRole("region", { name: en.progressPage.breakdown.name })
      .getByLabel(/ words solid, /)
      .first();

    await expect(solid).toBeVisible();
    // Text changed before React hydrates it is drawn again, and the element measured is gone (#1234): its figure holds it and its week change.
    await expectHydrated(solid.locator(".."));
    // The widest a topic under 100 words can show.
    await solid.evaluate((el) => {
      el.textContent = "99/99";

      if (el.nextElementSibling) {
        el.nextElementSibling.textContent = "▲ 99";
      }
    });

    for (const width of [360, 390, 600, 999, 1000, 1199, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const [value, figure] = await Promise.all([
        solid.boundingBox(),
        solid.locator("..").boundingBox(),
      ]);

      // The value and its week change on one line.
      expect(figure?.height ?? Infinity).toBeLessThan(
        1.5 * (value?.height ?? 0),
      );
      expect(await scrollsSideways(page)).toBe(false);
    }
  },
);

// The skeleton's rows were shorter than the loaded ones below 768px, so the table grew when it loaded (#1003).
signedIn(
  "the BREAKDOWN skeleton's cards are as tall as the loaded cards, at every layout",
  async ({ page, signedIn: player }) => {
    await givePremium(player.id);
    await seedPlayed(page, player.id);

    for (const by of ["skill", "topic"]) {
      const url = `/wordbook/progress?by=${by}`;

      await page.goto(url);
      // The page's own streamed skeleton, set beside the
      // loaded table in its view's classes: the first row of each is played.
      const html = await (await page.request.get(url)).text();

      await page.evaluate((source) => {
        const live = document.querySelector(
          "main section[aria-labelledby=breakdown-name]",
        );
        const skeleton = new DOMParser()
          .parseFromString(source, "text/html")
          .querySelector(
            // Past the shell's, which holds a free account's locked cards.
            "[inert] section[aria-labelledby=breakdown-name]:has(nav)",
          );

        if (live && skeleton) {
          const copy = document.importNode(skeleton, true);
          const holder = document.createElement("div");

          copy.className = live.className;
          holder.inert = true;
          holder.dataset.skeleton = "";
          holder.append(copy);
          live.after(holder);
        }
      }, html);

      const row = (scope: string) =>
        page
          .locator(`${scope} section[aria-labelledby=breakdown-name] li`)
          .first();

      for (const width of [390, 700, 1000, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        const [loaded, skeleton] = await Promise.all([
          row("main").boundingBox(),
          row("[data-skeleton]").boundingBox(),
        ]);

        expect(skeleton?.height).toBe(loaded?.height);
      }
    }
  },
);

/** The heights of the Progress page's head, figures card and lanes row: the loaded ones, then those of the skeletons streamed in `html`, the page's own source, set beside them. The findings between them, there only with something to work on, are left out. */
async function figureHeights(page: Page, html: string) {
  return page.evaluate((source) => {
    const main = document.querySelector("main");
    // The shell's own, the first of each: the figures', the findings' and the lanes'.
    const skeletons = [
      ...new DOMParser()
        .parseFromString(source, "text/html")
        .querySelectorAll("main > [inert]"),
    ].slice(0, 3);

    if (!main || skeletons.length < 3) {
      return null;
    }

    const heights = (parts: Element[]) => {
      const lanes = parts.find((el) =>
        el.querySelector("[aria-labelledby=coverage-name]"),
      );

      return [parts[0], parts[1], lanes].map((el) =>
        Math.round(el?.getBoundingClientRect().height ?? 0),
      );
    };
    const loaded = heights([...main.children]);
    const holder = document.createElement("div");

    // The page's own column, so each skeleton is as wide as in the shell.
    holder.className = main.className;
    holder.style.padding = "0";
    holder.setAttribute("data-skeleton", "");
    holder.append(...skeletons.map((el) => document.importNode(el, true)));
    main.append(holder);

    return {
      loaded,
      skeleton: heights([...holder.children].flatMap((el) => [...el.children])),
    };
  }, html);
}

/**
 * The Progress page's layouts (#1091): a phone's, and inside the screen
 * frame its narrow head, its one-line head, the lanes beside PACK COVERAGE
 * and a tall tablet's capped frame.
 */
const PROGRESS_SIZES = [
  [320, 700],
  [360, 740],
  [390, 844],
  [700, 900],
  [820, 1180],
  [1000, 800],
  [1024, 768],
  [1024, 1366],
  [1280, 800],
] as const;

// Round 73's rings and lanes (#1091): the head, figures and lanes don't move when they load, nor in a first week.
signedIn(
  "the Progress page's head, figures and lanes are as tall loading, loaded, locked and in a first week, at every layout",
  async ({ page, signedIn: player }) => {
    const sizes = async () => {
      await page.goto("/wordbook/progress");
      await expect(page.locator("main [inert]")).toHaveCount(0);
      // Read once for every layout: read again at each, it took most of the test's 30s on a slow runner.
      const html = await (await page.request.get("/wordbook/progress")).text();
      const all = [];

      for (const [width, height] of PROGRESS_SIZES) {
        await page.setViewportSize({ width, height });
        all.push(await figureHeights(page, html));
        await page.locator("main [data-skeleton]").evaluate((el) => {
          el.remove();
        });
      }

      return all;
    };
    // Before a first round, in a first week with rounds, then played for months.
    const none = await sizes();

    await seedPlayed(page, player.id, [2, 1], WORDS.slice(4, 8));
    const firstWeek = await sizes();

    // Free, with the premium parts locked, then with premium.
    await seedPlayed(page, player.id);
    const played = await sizes();

    await givePremium(player.id);
    const premium = await sizes();

    for (const state of [none, firstWeek, played, premium]) {
      state.forEach((s, i) => {
        expect(s?.skeleton).toEqual(s?.loaded);
        expect(s?.loaded).toEqual(played[i]?.loaded);
      });
    }
  },
);

// From 1000px PACK COVERAGE's rings overlapped and ran past their card, worst in a tall tablet's capped frame; on a 320px phone an opened card's charts and a card's SPEED line ran past it (#1091).
signedIn(
  "the Progress page's cards keep their rings, figures and opened charts inside them, at every layout",
  async ({ page, signedIn: player }) => {
    await givePremium(player.id);
    await seedPlayed(page, player.id);
    // The longest figures a card shows: a two-digit time and a two-digit share too slow, on a word seedPlayed left out.
    const word = WORDS[4];

    await seedHistory(player.id, [
      {
        daysAgo: 1,
        minigameId: "multiple-choice",
        rounds: [
          ...[1, 2, 3].map(() => ({ ...right(word), answerMs: 10_400 })),
          ...[1, 2].map(() => ({
            ...right(word),
            outcome: "timeout" as const,
            given: null,
            answerMs: null,
          })),
        ],
      },
    ]);
    await page.goto("/wordbook/progress");
    await expect(page.locator("main [inert]")).toHaveCount(0);

    const open = page.locator("main ol li button[aria-expanded]").first();

    await expectHydrated(open);
    await open.click();
    await expect(open).toHaveAttribute("aria-expanded", "true");

    for (const [width, height] of PROGRESS_SIZES) {
      await page.setViewportSize({ width, height });
      // Every part inside the content box (inside the padding) of the figures card, each card and an opened card's charts.
      const outside = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            "main > :nth-child(2), main section, main li > *",
          ),
        ].flatMap((box) => {
          const r = box.getBoundingClientRect();
          const css = getComputedStyle(box);
          const left =
            r.left +
            parseFloat(css.borderLeftWidth) +
            parseFloat(css.paddingLeft);
          const right =
            r.right -
            parseFloat(css.borderRightWidth) -
            parseFloat(css.paddingRight);

          return [...box.querySelectorAll("*")]
            .map((el) => ({ el, e: el.getBoundingClientRect() }))
            .filter(
              ({ e }) =>
                e.width > 1 && (e.left < left - 0.5 || e.right > right + 0.5),
            )
            .map(
              ({ el, e }) =>
                `${String(el.getAttribute("class"))} "${el.textContent}" ${String(e.left)}–${String(e.right)} (${String(left)}–${String(right)})`,
            );
        }),
      );

      expect(outside).toEqual([]);
      expect(await scrollsSideways(page)).toBe(false);
    }
  },
);

test("the script lesson's letter tiles share one row on a phone, with no sideways scroll", async ({
  page,
}) => {
  await page.goto("/read");

  const tiles = page
    .getByRole("group", { name: en.script.meetLabel })
    .getByRole("button");

  await expect(tiles).toHaveCount(5);

  const tops = await Promise.all(
    (await tiles.all()).map(async (tile) => (await tile.boundingBox())?.y),
  );

  expect(new Set(tops).size).toBe(1);
  expect(await scrollsSideways(page)).toBe(false);
});

/** START buttons are never full-width (#1345): at most this share of a phone's width. */
const COMPACT_SHARE = 0.6;

test("a lesson's START is compact and centred on a phone", async ({ page }) => {
  await page.goto("/study/lessons/food?n=1");

  const start = page.getByRole("button", {
    name: en.lessons.start,
    exact: true,
  });

  await expect(start).toBeVisible();

  const found = await start.boundingBox();
  const width = page.viewportSize()?.width ?? 0;

  expect(found?.width).toBeLessThan(width * COMPACT_SHARE);
  expect(
    Math.abs((found?.x ?? 0) + (found?.width ?? 0) / 2 - width / 2),
  ).toBeLessThan(4);
});

test("a scene's START is compact, at the row's end, on a phone", async ({
  page,
}) => {
  await page.goto("/story/cafe");

  const start = page.getByRole("link", { name: en.story.start });
  const levels = page.getByRole("radiogroup");

  await expect(start).toBeVisible();

  const found = await start.boundingBox();
  const row = await levels.boundingBox();
  const width = page.viewportSize()?.width ?? 0;

  expect(found?.width).toBeLessThan(width * COMPACT_SHARE);
  expect((found?.x ?? 0) + (found?.width ?? 0)).toBeGreaterThan(
    (row?.x ?? 0) + (row?.width ?? 0) - 12,
  );
});

test("a story row keeps its line and word counts on one line on a phone", async ({
  page,
}) => {
  await page.goto("/story");

  const counts = page.getByRole("main").getByText(/\d+ lines · \d+ words/);

  await expect(counts.first()).toBeVisible();

  // A second line would make it at least twice its text size tall (WebKit
  // gives no line height in px to divide by).
  const lines = await counts.evaluateAll((all) =>
    all.map((el) =>
      el.getBoundingClientRect().height <
      2 * Number.parseFloat(getComputedStyle(el).fontSize)
        ? 1
        : 2,
    ),
  );

  expect(lines.length).toBeGreaterThan(1);
  expect(new Set(lines)).toEqual(new Set([1]));
  expect(await scrollsSideways(page)).toBe(false);
});

for (const path of ["/arcade", "/study/lessons", "/story"]) {
  test(`${path}'s title sits in the top bar beside BACK on a phone (round 77)`, async ({
    page,
  }) => {
    await page.goto(path);

    const title = page.getByRole("heading", { level: 1 });
    const back = page.getByRole("link", { name: en.nav.backAria, exact: true });

    await expect(title).toBeVisible();

    const strip = await title.boundingBox();
    const button = await back.boundingBox();

    // One row: the title starts beside BACK and is no taller than it.
    expect(Math.abs((strip?.y ?? 0) - (button?.y ?? 0))).toBeLessThan(4);
    expect(strip?.x).toBeGreaterThan((button?.x ?? 0) + (button?.width ?? 0));
    expect(strip?.width).toBeLessThan((page.viewportSize()?.width ?? 0) / 2);
    expect(await scrollsSideways(page)).toBe(false);
  });
}

// Every page whose title is the same whatever it opens. PRACTISE and the legal pages were left on the strip when the others moved (#1404).
const TITLED_PAGES = [
  "/arcade",
  "/study/session",
  "/study/lessons",
  "/story",
  "/wordbook",
  "/wordbook/progress",
  "/wordbook/gallery",
  "/account",
  "/premium",
  "/daily",
  "/privacy",
  "/terms",
  "/credits",
];

/** The languages whose title for a word's stats is too long for the bar at 320, so it keeps the full-width strip. */
const LONG_WORD_STATS: readonly InterfaceLang[] = ["es", "fr"];

/** Checks the page's title is beside BACK and ends before the corner (or, `ownRow`, sits whole under them) at 320 and 390. */
async function expectTitlePlace(page: Page, path: string, ownRow: boolean) {
  await page.goto(path);

  const title = page.getByRole("heading", { level: 1 });

  await expect(title).toBeVisible();
  // The loaded page, not its skeleton (inert): /daily's shows a title and a corner too, and was measured as the page replaced it.
  await expect(page.locator("[inert]")).toHaveCount(0);
  // The corner is unseen until the account is read.
  await expect(
    page.getByRole("banner").getByRole("button").last(),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 693 });

    const place = await title.evaluate((h1) => {
      const bar = h1.closest("header");
      const back = bar?.querySelector("a")?.getBoundingClientRect();
      const corner = [...(bar?.lastElementChild?.querySelectorAll("*") ?? [])]
        .map((e) => e.getBoundingClientRect())
        .filter((box) => box.width > 0);

      if (!back || corner.length === 0) {
        throw new Error("No BACK or corner beside the title");
      }

      const box = h1.getBoundingClientRect();
      const inBar = box.top < back.bottom;

      return {
        ownRow: !inBar,
        clear:
          !inBar ||
          (box.left > back.right &&
            box.right < Math.min(...corner.map((c) => c.left))),
        whole: h1.scrollWidth <= h1.clientWidth,
      };
    });

    expect(place, `${path} at ${String(width)}px`).toEqual({
      ownRow,
      clear: true,
      whole: true,
    });
    expect(await scrollsSideways(page), path).toBe(false);
  }
}

// W TRAKCIE NAUKI and APRENDIENDO ran past their tiles, and TODO EL TIEMPO past its tab (#1414).
for (const lang of INTERFACE_LANG_CODES) {
  signedIn(
    `PROGRESS's counts, PRACTISE and the Progress page's window switch hold their words at every layout in ${lang}`,
    async ({ page, signedIn: player }) => {
      const text = textIn(lang);
      const packId = coursesFor(lang)[0].id;
      const words = await loadPack(packId);
      /** Texts past the edge of their own tile, button or tab, or whose tile is past `at`'s. */
      const spills = (at: Locator) =>
        at.evaluate((root) => {
          const edge = root.getBoundingClientRect().right;

          return [...root.querySelectorAll("*")]
            .filter((el) =>
              [...el.childNodes].some(
                (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim(),
              ),
            )
            .filter((el) => {
              const range = document.createRange();
              let box: Element | null = el;

              range.selectNodeContents(el);

              while (
                box &&
                box !== root &&
                getComputedStyle(box).borderRightWidth === "0px" &&
                getComputedStyle(box).display !== "grid"
              ) {
                box = box.parentElement;
              }

              const { right } = (box ?? root).getBoundingClientRect();

              return (
                range.getBoundingClientRect().right > right || right > edge
              );
            })
            .map((el) => el.textContent);
        });

      // Played, so 3 MONTHS and ALL TIME have their locks (#1435).
      await seedHistory(player.id, everyFinding(words), packId);

      for (const [url, part] of [
        [
          "/wordbook",
          page
            .getByRole("region", { name: text("wordbook.progress.title") })
            .locator("[class*=counts]"),
        ],
        [
          "/wordbook/progress",
          page.getByRole("navigation", {
            name: text("progressPage.windowLabel"),
          }),
        ],
      ] as const) {
        await openInPack(page, packId, url);
        await expect(page.locator("main [inert]")).toHaveCount(0);
        await page.evaluate(() => document.fonts.ready);

        for (const width of [320, 360, 390, 600, 720, 820, 1180, 1200, 1280]) {
          await page.setViewportSize({ width, height: 844 });
          expect(await spills(part), `${url} at ${String(width)}`).toEqual([]);
          expect(await scrollsSideways(page)).toBe(false);
        }
      }
    },
  );
}

for (const lang of INTERFACE_LANG_CODES) {
  signedIn(
    `every page's title is in the top bar, clear of its corner, at 320 and 390 in ${lang}, unless it is a named exception (#1404)`,
    async ({ page, signedIn: player }) => {
      // A word stats page is premium.
      await givePremium(player.id);
      const pack = coursesFor(lang)[0].id;
      const [word] = (await loadPack(pack)).words;

      await seedHistory(
        player.id,
        [
          {
            daysAgo: 1,
            rounds: [
              {
                itemId: word.id,
                promptId: word.id,
                promptKind: "toTarget",
                outcome: "correct",
                given: null,
                answerMs: 2000,
              },
            ],
          },
        ],
        pack,
      );
      await openInPack(page, pack, "/arcade");

      for (const path of TITLED_PAGES) {
        await expectTitlePlace(page, path, false);
      }

      await expectTitlePlace(
        page,
        `/wordbook/words/${encodeURIComponent(word.id)}`,
        LONG_WORD_STATS.includes(lang),
      );
    },
  );
}

// Agreed at 390×844 (#1434): the list and the plans on one screen, in every language.
for (const lang of INTERFACE_LANG_CODES) {
  signedIn(
    `the premium screen fits a 390×844 phone without scrolling, its plans' words inside their tiles, in ${lang}`,
    async ({ page }) => {
      await openInPack(page, coursesFor(lang)[0].id, "/premium");
      await page.setViewportSize({ width: 390, height: 844 });
      await expect(page.locator("[inert]")).toHaveCount(0);
      await expect(page.getByRole("radio")).toHaveCount(2);
      await page.evaluate(() => document.fonts.ready);

      expect(
        await page.evaluate(() => {
          const root = document.documentElement;

          return root.scrollHeight - root.clientHeight;
        }),
      ).toBeLessThanOrEqual(0);

      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 844 });
        expect(await scrollsSideways(page)).toBe(false);

        for (const tile of await page.getByRole("radio").all()) {
          expect(
            await tile.evaluate((el) => el.scrollWidth <= el.clientWidth),
          ).toBe(true);
        }
      }
    },
  );
}

signedIn(
  "PRACTISE keeps STUDY on screen on a phone, with the first card in the room over it, or none at 320×568 (#1415)",
  async ({ page, signedIn: player }) => {
    const [word] = WORDS;
    // The card's front: the way it is due is English → target.
    const firstCard = page
      .getByRole("region", { name: en.study.board.session })
      .getByText(word.base[0], { exact: true });

    await seedHistory(player.id, [{ daysAgo: 1, rounds: [wrong(word)] }]);
    // The pack `seedHistory` keeps the word in.
    await openInPack(page, PRACTICE_PACK, "/study/session");
    await expectHydrated(option(page, en.study.board.deck));
    await expect(startStudy(page, 1)).toBeInViewport({ ratio: 1 });
    await expect(firstCard).toBeHidden();
    await pickOption(page, en.study.board.deck, en.study.sets.new);
    await expect(option(page, en.study.board.level)).toBeInViewport();
    await expect(startStudy(page, STUDY.size)).toBeInViewport({ ratio: 1 });

    await pickOption(page, en.study.board.deck, en.study.sets.due);

    for (const height of [664, 844]) {
      await page.setViewportSize({ width: 390, height });
      await expect(firstCard).toBeInViewport({ ratio: 1 });
      await expect(startStudy(page, 1)).toBeInViewport({ ratio: 1 });
    }
  },
);

for (const lang of INTERFACE_LANG_CODES) {
  signedIn(
    `PRACTISE's rows keep one height with every choice whole at 320px in ${lang} (#1415)`,
    async ({ page }) => {
      const at = textIn(lang);

      await page.setViewportSize({ width: 320, height: 568 });
      await openInPack(page, coursesFor(lang)[0].id, "/study/session?deck=new");
      await page.evaluate(() => document.fonts.ready);

      const board = page.getByRole("region", { name: at("study.board.title") });
      const deck = board.getByRole("combobox", {
        name: at("study.board.deck"),
        exact: true,
      });

      await expectHydrated(deck);
      await deck.selectOption("new");

      // The whole row: the last one has no line under it, so its menu is taller.
      const { height } = await boxOf(deck.locator(".."));

      expect(height).toBeGreaterThan(0);

      for (const label of [
        "study.board.topic",
        "study.board.direction",
        "study.board.type",
        "study.board.level",
      ] as const) {
        const row = board.getByRole("combobox", {
          name: at(label),
          exact: true,
        });
        const values = await row
          .locator("option:enabled")
          .evaluateAll((all) => all.map((o) => (o as HTMLOptionElement).value));

        expect(values.length).toBeGreaterThan(1);

        for (const value of values) {
          await row.selectOption(value);
          expect((await boxOf(row.locator(".."))).height, value).toBeCloseTo(
            height,
            0,
          );
          expect(
            await row
              .locator("..")
              .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
            value,
          ).toBe(true);
        }
      }

      expect(await scrollsSideways(page)).toBe(false);
    },
  );
}

// RETOUR, S'ENTRAÎNER and SE CONNECTER are too wide for one row there (#1404).
test("a French guest's PRACTISE keeps its corner inside the bar on a narrow tablet", async ({
  page,
}) => {
  await openInPack(page, "en-fr", "/study/session");

  const bar = page.getByRole("banner");
  const signIn = bar.getByRole("button").last();

  await expect(signIn).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  for (const width of [600, 640, 700]) {
    await page.setViewportSize({ width, height: 960 });

    const edge = await boxOf(bar);
    const corner = await boxOf(signIn);

    expect(
      corner.x + corner.width,
      `at ${String(width)}px`,
    ).toBeLessThanOrEqual(edge.x + edge.width + 1);
    expect(await scrollsSideways(page)).toBe(false);
  }
});

test("a guest's story list has one SIGN IN, and a locked scene shows only its lock (round 77)", async ({
  page,
}) => {
  await page.goto("/story");

  const main = page.getByRole("main");
  const locked = main.getByRole("button", {
    name: new RegExp(en.story.lockedAria),
  });

  await expect(locked.first()).toBeVisible();
  await expect(locked.first()).not.toContainText(en.story.signIn);
  await expect(
    main.getByRole("button", { name: en.story.signIn, exact: true }),
  ).toHaveCount(1);

  // The lock still opens sign-in.
  await expectHydrated(locked.first());
  await locked.first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

/** A course for each interface language (the course's base language, ADR 0037). */
const INTERFACE_COURSES: [InterfaceLang, string][] = [
  ["en", "ko-en"],
  ["de", "en-de"],
  ["es", "en-es"],
  ["fr", "en-fr"],
  ["pl", "en-pl"],
  ["ja", "en-ja"],
  ["ko", "en-ko"],
  ["zh", "en-zh"],
];

// Stik's strip on the hub holds its room in the static shell, so a guest's
// cards don't move when the tip comes, with no lesson done (LESSONS) or one
// (SIGN IN, #1343), and its button stays inside it on the smallest phone (#1345).
for (const [lang, pack] of INTERFACE_COURSES) {
  test(`the hub's strip for a guest in ${lang} is as tall in its shell as loaded, its button inside it, at 320, 360 and 390`, async ({
    page,
    context,
    browser,
    baseURL,
  }) => {
    const text = textIn(lang);
    const cookie = {
      name: PACK_COOKIE,
      value: pack,
      domain: "localhost",
      path: "/",
    };
    // With JavaScript off the streamed hub never replaces the static shell.
    const still = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
    });
    const shell = await still.newPage();

    await context.addCookies([cookie]);
    await still.addCookies([cookie]);
    await shell.goto("/");
    await shell.evaluate(() => document.fonts.ready);

    for (const line of ["coach.firstWords", "coach.guest"] as const) {
      if (line === "coach.guest") {
        await seedLesson(page, pack);
      }

      await page.goto("/");

      const strip = hubCoach(page, text(line));
      const button =
        line === "coach.guest"
          ? strip.getByRole("button", { name: text("coach.signIn") })
          : strip.getByRole("link", { name: text("lessons.title") });

      await expect(button).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      const classes = (await strip.getAttribute("class")) ?? "";
      const held = shell
        .locator(`.${classes.trim().split(/\s+/).join(".")}`)
        .first();

      for (const width of [320, 360, 390]) {
        const at = `${line} at ${String(width)}`;

        await page.setViewportSize({ width, height: 844 });
        await shell.setViewportSize({ width, height: 844 });

        const loaded = await box(strip);
        const pressed = await box(button);
        const inset = await strip.evaluate((el) => {
          const style = getComputedStyle(el);

          return (
            Number.parseFloat(style.paddingRight) +
            Number.parseFloat(style.borderRightWidth)
          );
        });

        expect(pressed.height, at).toBe(48);
        expect(pressed.x, at).toBeGreaterThanOrEqual(loaded.x);
        expect(pressed.x + pressed.width, at).toBeLessThanOrEqual(
          loaded.x + loaded.width - inset + 0.5,
        );
        expect(
          Math.abs((await box(held)).height - loaded.height),
          at,
        ).toBeLessThanOrEqual(1);
      }
    }

    await still.close();
  });
}

/** What makes two buttons look one size: height, text size, side padding and shadow. */
const buttonSize = (at: Locator) =>
  at.evaluate((el) => {
    const style = getComputedStyle(el);

    return {
      height: el.getBoundingClientRect().height,
      fontSize: style.fontSize,
      padding: style.paddingLeft,
      shadow: style.boxShadow,
    };
  });

test("the yellow menu buttons share one size on a phone, the not-found page's with its black shadow", async ({
  page,
}) => {
  const sizes = [];

  for (const [path, role, name] of [
    ["/study/lessons/food?n=1", "button", en.lessons.start],
    ["/story/cafe", "link", en.story.start],
    ["/story", "button", en.story.signIn],
    ["/", "link", en.lessons.title],
    ["/language", "button", en.nav.continue],
    ["/no-such-page", "link", en.backToMenu],
    // Last: Stik's SIGN IN comes once a lesson is done.
    ["/", "button", en.coach.signIn],
  ] as const) {
    if (name === en.coach.signIn && path === "/") {
      await seedLesson(page);
    }

    await page.goto(path);

    // On the hub the button is Stik's: a card there is called LESSONS too.
    const within =
      path === "/"
        ? hubCoach(
            page,
            role === "button" ? en.coach.guest : en.coach.firstWords,
          )
        : page.getByRole("main");
    const button = within.getByRole(role, { name, exact: true });

    await expect(button).toBeVisible();
    sizes.push(await buttonSize(button));
  }

  expect(sizes[0]).toEqual({
    height: 48,
    fontSize: "16px",
    padding: "20px",
    shadow: "rgb(0, 0, 0) 4px 4px 0px 0px",
  });

  for (const size of sizes) {
    expect(size).toEqual(sizes[0]);
  }
});

test("PLAY on a Learn page is centred with room at its sides on a phone, at the top and at the foot", async ({
  page,
}) => {
  const width = page.viewportSize()?.width ?? 0;

  await page.goto(learnPath(learnCourses()[0]));

  const plays = page.getByRole("button", { name: en.learn.play });

  await expect(plays).toHaveCount(2);

  for (const play of await plays.all()) {
    const found = await box(play);

    expect(Math.abs(found.x + found.width / 2 - width / 2)).toBeLessThan(4);
    expect(found.width).toBeLessThan(width - 32);
    // The arrow and the word sit inside the padding.
    expect(await play.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
  }
});

test("the small links on a phone take a tap 20px above and below their text", async ({
  page,
}) => {
  const course = learnCourses()[0];

  for (const [path, label] of [
    ["/", en.legal.linksLabel],
    [learnPath(course), textIn(learnLang(course))("learn.otherLanguages")],
  ]) {
    await page.goto(path);

    const links = page
      .getByRole("navigation", { name: label })
      .getByRole("link");

    await expect(links.first()).toBeVisible();
    await links.first().scrollIntoViewIfNeeded();

    // What is under a finger 20px above and below each link's middle.
    const missed = await links.evaluateAll((all) =>
      all.flatMap((link) => {
        const { x, y, width, height } = link.getBoundingClientRect();

        return [-20, 20]
          .filter(
            (dy) =>
              document
                .elementFromPoint(x + width / 2, y + height / 2 + dy)
                ?.closest("a") !== link,
          )
          .map((dy) => `${link.textContent} ${String(dy)}`);
      }),
    );

    expect(missed, path).toEqual([]);
  }
});

signedIn(
  "signed in on a phone, DAILY's START QUIZ is compact and the account page's LINK looks like CHANGE: 44px high, no shadow",
  async ({ page }) => {
    await page.goto("/daily");

    const quiz = page.getByRole("link", { name: en.daily.learn.startQuiz });

    await expect(quiz).toBeVisible();
    expect((await box(quiz)).width).toBeLessThan(
      (page.viewportSize()?.width ?? 0) * COMPACT_SHARE,
    );

    await page.goto("/account");

    const change = page.getByRole("button", {
      name: en.account.username.changeAria,
    });
    const link = page.getByRole("button", {
      name: t("account.linkAria", { provider: en.account.providers.google }),
      exact: true,
    });

    await expect(change).toBeVisible();
    await expect(link).toBeVisible();

    const look = (at: Locator) =>
      at.evaluate((el) => {
        const style = getComputedStyle(el);

        return {
          height: el.getBoundingClientRect().height,
          fontSize: style.fontSize,
          border: style.border,
          background: style.backgroundColor,
          shadow: style.boxShadow,
        };
      });

    expect(await look(link)).toEqual(await look(change));
    expect(await look(link)).toMatchObject({ height: 44, shadow: "none" });
  },
);

type Box = { x: number; y: number; width: number; height: number };

/** A visible element's box. */
async function box(at: Locator): Promise<Box> {
  const found = await at.boundingBox();

  if (!found) {
    throw new Error(`${String(at)} has no box`);
  }

  return found;
}

/** Whether two boxes share any area. */
const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

/** Drills the script lesson's group on screen with every answer right, by its number key, to the next group's MEET. */
async function finishGroup(
  page: Page,
  letters: readonly { letter: string; sound: string }[],
) {
  const hear = t("script.sayLetter", { letter: "" });

  await page
    .getByRole("button", { name: en.script.practise, exact: true })
    .click();

  for (let n = 1; n <= SCRIPT_LESSON.drillRounds; n++) {
    const round = page.getByRole("img", {
      name: t("script.progress", { n, of: SCRIPT_LESSON.drillRounds }),
    });

    await expect(round).toBeVisible();

    const name = await page
      .getByRole("button", { name: new RegExp(`${hear}$`) })
      .getAttribute("aria-label");
    const sound = letters.find((l) => `${l.letter}${hear}` === name)?.sound;
    const options = await page
      .getByRole("group", { name: en.script.sounds })
      .getByRole("button")
      .allTextContents();

    // A choice button's text starts with its number key.
    await page.keyboard.press(
      String(options.findIndex((o) => o.slice(1) === sound) + 1),
    );
    // The pick's beat timer is set in an effect that can run after the key
    // press returns, so the clock moves on until this round has gone; the
    // next round's timer needs the next press, so no round is skipped.
    await expect(async () => {
      await page.clock.fastForward(SCRIPT_LESSON.wrongBeatMs);
      await expect(round).toBeHidden({ timeout: 500 });
    }).toPass();
  }
}

// On a narrow phone LEARN HIRAGANA ran under 1/9 and SKIP, and MEET's speaker marks over the letters (#1044).
for (const { pack, voice, script, groups, letters } of [
  {
    pack: "ko-en",
    voice: "ko-KR",
    script: "hangul",
    groups: 8,
    letters: hangul,
  },
  {
    pack: "ja-en",
    voice: "ja-JP",
    script: "japanese",
    groups: 10,
    letters: kana,
  },
] as const) {
  test.describe(`the script lesson on ${pack}`, () => {
    test.beforeEach(async ({ context }) => {
      await context.addCookies([
        { name: PACK_COOKIE, value: pack, domain: "localhost", path: "/" },
      ]);
      await context.addInitScript(fakeSpeech, voice);
    });

    test(`${en.script[script].title} stays clear of the group and SKIP, and MEET's speaker marks of the letters, at 320 and 360`, async ({
      page,
    }) => {
      for (const width of [320, 360]) {
        await page.setViewportSize({ width, height: 700 });
        await page.goto("/read");

        const tiles = page
          .getByRole("group", { name: en.script.meetLabel })
          .getByRole("button");

        await expect(tiles.first()).toBeVisible();

        const strip = await box(
          page.getByRole("heading", { name: en.script[script].title }),
        );
        const group = await box(
          page.getByText(t("script.groupShort", { n: 1, of: groups })),
        );
        const skip = await box(
          page.getByRole("link", { name: en.script.skip }),
        );

        expect(strip.x + strip.width).toBeLessThanOrEqual(group.x);
        expect(group.x + group.width).toBeLessThanOrEqual(skip.x);

        for (const tile of await tiles.all()) {
          const speaker = await box(tile.locator("svg"));
          const letter = await box(tile.locator("[lang]"));

          expect(overlap(speaker, letter)).toBe(false);
        }
      }
    });

    // At 390 LEARN HIRAGANA took one line through 9/10, then two at 10/10 (#1044).
    test(`${en.script[script].title} keeps its shape from the first group to the last, at 320 and 390`, async ({
      page,
    }) => {
      // Every group's drill, at two widths: Hangul's groups took WebKit past the default 30s (#1177's CI).
      test.slow();
      await page.clock.install();

      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 700 });
        await page.goto("/read");

        const title = page.getByRole("heading", {
          name: en.script[script].title,
        });

        await expectHydrated(
          page.getByRole("button", { name: en.script.practise, exact: true }),
        );
        const first = await box(title);

        for (let g = 1; g < groups; g++) {
          await finishGroup(page, letters);
        }

        // The group text and the widest value it is sized for say the same at the last group.
        const last = await box(
          page
            .getByText(t("script.groupShort", { n: groups, of: groups }))
            .first(),
        );

        expect(await box(title)).toEqual(first);
        expect(first.x + first.width).toBeLessThanOrEqual(last.x);
      }
    });
  });
}

/** Whether an element's content overflows its box, across or down. */
const overflows = (at: Locator) =>
  at.evaluate(
    (el) =>
      el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight,
  );

// Five characters, each with its pinyin and meaning, share a row on a 320px phone (#1045).
test.describe("the script lesson on zh-en", () => {
  test.beforeEach(async ({ context }) => {
    await context.addCookies([
      { name: PACK_COOKIE, value: "zh-en", domain: "localhost", path: "/" },
    ]);
    // A voice for another language only: the tones stay silent and the tone drill is skipped.
    await context.addInitScript(fakeSpeech, "ko-KR");
  });

  test("FOUR TONES, every group of characters and each drill's meanings fit a 320px phone", async ({
    page,
  }) => {
    // All 20 groups and their 160 drill rounds, each measured.
    test.slow();
    await page.clock.install();
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/read");

    const tones = page
      .getByRole("group", { name: en.script.tonesLabel })
      .getByRole("button");

    await expect(tones).toHaveCount(4);

    for (const tile of await tones.all()) {
      expect(await overflows(tile)).toBe(false);
    }

    expect(await scrollsSideways(page)).toBe(false);

    await page
      .getByRole("button", { name: en.script.practise, exact: true })
      .click();

    for (let group = 1; group <= 20; group++) {
      const tiles = page
        .getByRole("group", { name: en.script.meetLabel })
        .getByRole("button");

      await expect(tiles).toHaveCount(5);

      const tops = await Promise.all(
        (await tiles.all()).map(async (tile) => (await box(tile)).y),
      );

      expect(new Set(tops).size).toBe(1);

      for (const tile of await tiles.all()) {
        expect(await overflows(tile)).toBe(false);
      }

      expect(await scrollsSideways(page)).toBe(false);
      await page
        .getByRole("button", { name: en.script.practise, exact: true })
        .click();

      for (let n = 1; n <= SCRIPT_LESSON.drillRounds; n++) {
        await expect(
          page.getByRole("img", {
            name: t("script.progress", { n, of: SCRIPT_LESSON.drillRounds }),
          }),
        ).toBeVisible();

        const shown = await page
          .getByRole("main")
          .locator("[lang]")
          .textContent();
        const meanings = page
          .getByRole("group", { name: en.script.meanings })
          .getByRole("button");

        for (const pick of await meanings.all()) {
          expect(await overflows(pick)).toBe(false);
        }

        const options = await meanings.allTextContents();
        const meaning = characters.find((c) => c.letter === shown)?.meaning;

        // A choice button's text starts with its number key.
        await page.keyboard.press(
          String(options.findIndex((o) => o.slice(1) === meaning) + 1),
        );
        await page.clock.fastForward(SCRIPT_LESSON.wrongBeatMs);
      }
    }

    await expect(
      page.getByRole("heading", { name: en.script.han.done }),
    ).toBeVisible();
    expect(await scrollsSideways(page)).toBe(false);
  });
});

/**
 * A Learn page's grammar point on Avalanche run's ready screen (#1031):
 * each Learn page's pack's longest one keeps its chip and × on a 320px
 * phone and the test phone, with no sideways scroll, for every course
 * whose Learn page has one (#1067).
 */
for (const meta of learnCourses()) {
  test(`Avalanche run's grammar point chip fits a phone in ${meta.target.name}, its longest point too`, async ({
    page,
    context,
  }) => {
    const pack = await loadPack(meta.id);
    const longest = offeredGrammar(pack)
      .toSorted(
        (a, b) =>
          b.target.length + b.base.length - (a.target.length + a.base.length),
      )
      .at(0);

    // A course with no grammar point a game offers has no grammar button on its Learn page, so no chip.
    test.skip(!longest, `${meta.id} offers no grammar point`);

    if (!longest) {
      return;
    }

    await context.addCookies([
      { name: PACK_COOKIE, value: meta.id, domain: "localhost", path: "/" },
    ]);

    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(
        `/arcade/avalanche-run?grammar=${encodeURIComponent(longest.id)}`,
      );

      const clear = page.getByRole("button", {
        name: textIn(learnLang(meta))("readyChips.grammarClear", {
          form: longest.target,
          name: longest.base,
        }),
      });

      await expectHydrated(clear);

      const chip = await clear.locator("..").boundingBox();
      const x = await clear.boundingBox();

      expect(chip?.x).toBeGreaterThanOrEqual(0);
      expect((chip?.x ?? 0) + (chip?.width ?? 0)).toBeLessThanOrEqual(width);
      expect((x?.x ?? 0) + (x?.width ?? 0)).toBeLessThanOrEqual(width);
      expect(await scrollsSideways(page)).toBe(false);
    }
  });
}

// The gallery's frames (#1292) are two across on the narrowest phone, each topic's name in at most two lines, in every course's interface language.
for (const meta of listPacks()) {
  test(`the gallery's frames fit a 320px phone two across in ${meta.target.name} for ${meta.base.name} speakers`, async ({
    page,
    context,
  }) => {
    await context.addCookies([
      { name: PACK_COOKIE, value: meta.id, domain: "localhost", path: "/" },
    ]);
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/wordbook/gallery");

    // A guest's dimmed frames: an account's have the same names in the same places.
    const frames = page.getByRole("main").locator("li[inert]");

    await expect(frames.first()).toBeVisible();

    const boxes = await frames.evaluateAll((all) =>
      all.map((li) => {
        const { x, y, width } = li.getBoundingClientRect();
        const name = li.querySelector("h2");

        return {
          x,
          y,
          right: x + width,
          lines: name
            ? name.getBoundingClientRect().height /
              parseFloat(getComputedStyle(name).lineHeight)
            : 0,
        };
      }),
    );

    expect(boxes.length).toBeGreaterThan(2);
    expect(boxes[1].y).toBe(boxes[0].y);
    expect(boxes[1].x).toBeGreaterThan(boxes[0].right);
    expect(boxes[2].y).toBeGreaterThan(boxes[0].y);

    for (const box of boxes) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(320);
      expect(box.lines).toBeGreaterThan(0);
      expect(box.lines).toBeLessThanOrEqual(2.01);
    }

    // The sign-in ask lies under the first row's pictures, inside the page.
    const ask = await page
      .getByRole("main")
      .locator("li:not([inert])")
      .boundingBox();
    const picture = await frames.first().locator("svg").boundingBox();

    expect(ask?.y).toBeGreaterThan((picture?.y ?? 0) + (picture?.height ?? 0));
    expect(ask?.x).toBeGreaterThanOrEqual(0);
    expect((ask?.x ?? 0) + (ask?.width ?? 0)).toBeLessThanOrEqual(320);

    expect(await scrollsSideways(page)).toBe(false);
  });
}

// Letter soup (#1290): HARD's pot is the biggest, 7 by 7, with six clues
// under it. A whole phone screen, then the page a phone's browser leaves
// with its bars showing (iPhone 13, iPhone SE), where the stall has no room,
// and the smallest phone.
for (const phone of [
  { width: 390, height: 844 },
  { width: 390, height: 664 },
  { width: 375, height: 553 },
  { width: 320, height: 568 },
]) {
  test(`Letter soup's HARD pot, its six clues and the TIME UP band fit a ${String(phone.width)}x${String(phone.height)} phone, every letter 40px or more`, async ({
    page,
  }) => {
    const { side, timeMs } = LETTER_SOUP.pots.hard;
    const cells = page
      .getByRole("group", { name: t("letterSoup.potAria", { side }) })
      .getByRole("button");
    /** How far an element's bottom edge is below the window's. */
    const below = (part: Locator) =>
      part.evaluate(
        (el) => el.getBoundingClientRect().bottom - window.innerHeight,
      );

    await page.setViewportSize(phone);
    await page.clock.install();
    await page.goto("/arcade/letter-soup");
    await setChip(page, en.difficulty.label, en.difficulty.names.hard);
    // Paused before START, as Avalanche run's test is: from here the clock only
    // moves when the test moves it, so the bowl's time and the band wait for it.
    // The ready screen runs no clock, and no runner takes a minute to get here.
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60_000));
    await page.getByRole("button", { name: en.start }).click();
    await fastForwardTo(page, cells.first());
    await expect(cells).toHaveCount(side * side);

    const smallest = await cells.evaluateAll((letters) =>
      Math.min(
        ...letters.flatMap((letter) => {
          const box = letter.getBoundingClientRect();

          return [box.width, box.height];
        }),
      ),
    );

    // A letter is a tap target: 40px, less only by a part of a pixel.
    expect(Math.round(smallest)).toBeGreaterThanOrEqual(40);
    expect(await scrollsSideways(page)).toBe(false);

    // The six clues show whole under the pot while the bowl's time runs, with nothing to scroll to.
    const clues = page.getByRole("list", { name: en.letterSoup.cluesLabel });

    expect(await below(clues)).toBeLessThanOrEqual(0);

    // TIME UP is read on every phone, on the stall's wall or along the pot's rim, above the letters, and the clues stay where they were.
    // The bowl began within the last steps of the countdown, so the clock stops short of its end and walks up to it.
    const band = page.getByRole("status").filter({ hasText: en.timeUp });

    await page.clock.fastForward(timeMs - 3000);
    await expect(band).toBeHidden();
    await fastForwardTo(page, band);
    await expect(band).toBeInViewport({ ratio: 1 });
    expect(
      await band.evaluate((el) => el.getBoundingClientRect().bottom),
    ).toBeLessThanOrEqual(
      await cells.first().evaluate((el) => el.getBoundingClientRect().top),
    );
    expect(await below(clues)).toBeLessThanOrEqual(0);
  });
}

// Round 77 (#1349): beside the pot the clues share its height, and a phone held
// sideways gives them the width the pot leaves, never more.
for (const size of [
  { width: 1280, height: 800 },
  { width: 1366, height: 625 },
  { width: 844, height: 390 },
  { width: 667, height: 375 },
]) {
  test(`Letter soup's six clues start level with the pot and stay on the board at ${String(size.width)}x${String(size.height)} (#1349)`, async ({
    page,
  }) => {
    const { side, words } = LETTER_SOUP.pots.hard;
    const pot = page.getByRole("group", {
      name: t("letterSoup.potAria", { side }),
    });
    const clues = page.getByRole("list", { name: en.letterSoup.cluesLabel });

    await page.setViewportSize(size);
    await page.clock.install();
    await page.goto("/arcade/letter-soup");
    await setChip(page, en.difficulty.label, en.difficulty.names.hard);
    await page.getByRole("button", { name: en.start }).click();
    await fastForwardTo(page, pot.getByRole("button").first());
    await expect(clues.getByRole("listitem")).toHaveCount(words);

    const letters = await pot.boundingBox();
    const list = await clues.boundingBox();
    const boardRight = await clues.evaluate(
      (el) => el.parentElement?.getBoundingClientRect().right ?? 0,
    );

    expect(letters).not.toBeNull();
    expect(list).not.toBeNull();

    if (letters && list) {
      expect(list.x).toBeGreaterThan(letters.x + letters.width);
      expect(list.y).toBeLessThanOrEqual(letters.y);
      expect(list.y + list.height).toBeGreaterThanOrEqual(
        letters.y + letters.height,
      );
      expect(list.x + list.width).toBeLessThanOrEqual(boardRight);
    }
  });
}

// Red pen (#1308): the board is one height whatever the sentence, its tiles
// in up to three rows, each a finger tall, with ALL GOOD under it. A whole
// phone screen, the page a phone's browser leaves with its bars showing, and
// the smallest phone; in Korean, and in French, whose sentences run to
// eight words.
for (const pack of [PACK, "fr-en"]) {
  for (const phone of [
    { width: 390, height: 844 },
    { width: 390, height: 664 },
    { width: 375, height: 553 },
    { width: 320, height: 568 },
  ]) {
    test(`Red pen's sentences fit their board on a ${String(phone.width)}x${String(phone.height)} phone in ${pack}, and nothing moves from one to the next`, async ({
      context,
      page,
    }) => {
      const gaps = redPenGaps(await loadPack(pack));
      /** The chalkboard: the frame round the sentence's tiles. */
      const chalkboard = tiles(page).first().locator("xpath=../../..");
      /** Where the board and ALL GOOD sit, to the pixel. */
      const boxes = async () =>
        Promise.all(
          [chalkboard, allGood(page)].map(async (part) => {
            const b = await part.boundingBox();

            return b && [b.x, b.y, b.width, b.height].map(Math.round);
          }),
        );

      await context.addCookies([
        { name: PACK_COOKIE, value: pack, domain: "localhost", path: "/" },
      ]);
      await page.setViewportSize(phone);
      await page.clock.install();
      await page.goto("/arcade/red-pen");
      // EASY: every sentence has a wrong word to tap, so the run goes on.
      await setChip(page, en.difficulty.label, en.difficulty.names.easy);
      await page.getByRole("button", { name: en.start }).click();
      await fastForwardTo(page, liveTile(page));

      const first = await boxes();
      // The board fills the scene: only the clock's and the window's strip of wall over it, and the floor under it.
      const [board, scene] = await Promise.all([
        chalkboard.boundingBox(),
        chalkboard.locator("xpath=..").boundingBox(),
      ]);

      expect(board?.height ?? 0).toBeGreaterThanOrEqual(
        0.7 * (scene?.height ?? 0),
      );
      expect((board?.y ?? 0) - (scene?.y ?? 0)).toBeLessThanOrEqual(90);
      // And it ends inside the scene, which would cut its bottom frame off.
      expect((board?.y ?? 0) + (board?.height ?? 0)).toBeLessThanOrEqual(
        (scene?.y ?? 0) + (scene?.height ?? 0),
      );

      for (let round = 0; round < 6; round++) {
        const { wrong } = await onBoard(page, gaps);
        const frame = await chalkboard.boundingBox();
        const tileBoxes = await tiles(page).evaluateAll((all) =>
          all.map((tile) => {
            const b = tile.getBoundingClientRect();

            return {
              top: b.top,
              bottom: b.bottom,
              left: b.left,
              right: b.right,
            };
          }),
        );

        expect(await boxes()).toEqual(first);
        expect(await scrollsSideways(page)).toBe(false);
        await expect(allGood(page)).toBeInViewport({ ratio: 1 });

        for (const tile of tileBoxes) {
          // A tile is a tap target, whole inside the board.
          expect(Math.round(tile.bottom - tile.top)).toBeGreaterThanOrEqual(44);
          expect(tile.left).toBeGreaterThanOrEqual(frame?.x ?? 0);
          expect(tile.right).toBeLessThanOrEqual(
            (frame?.x ?? 0) + (frame?.width ?? 0),
          );
          expect(tile.top).toBeGreaterThanOrEqual(frame?.y ?? 0);
          expect(tile.bottom).toBeLessThanOrEqual(
            (frame?.y ?? 0) + (frame?.height ?? 0),
          );
        }

        // No more than three rows of tiles.
        expect(
          new Set(tileBoxes.map((tile) => Math.round(tile.top))).size,
        ).toBeLessThanOrEqual(3);

        await tiles(page)
          .nth(wrong ?? 0)
          .click();
        // The outcome's band is read whole, and the board stays where it was.
        await expect(hitBand(page)).toBeInViewport({ ratio: 1 });
        expect(await boxes()).toEqual(first);
        await fastForwardTo(page, liveTile(page));
      }
    });
  }
}

/**
 * Every word of these parts broken between its letters though it would fit on
 * one line of its box, as "AVALANCH/E RUN". The box is the part's nearest
 * `boxes` match. A word wider than its whole box may still be broken.
 */
const brokenWords = (parts: Locator, boxes: string) =>
  parts.evaluateAll(
    (all, boxSelector) =>
      all.flatMap((part) => {
        const box = part.closest(boxSelector);

        if (box == null) {
          throw new Error(`No ${boxSelector} around ${part.outerHTML}`);
        }

        const style = getComputedStyle(box);
        const inside =
          box.clientWidth -
          parseFloat(style.paddingLeft) -
          parseFloat(style.paddingRight);
        const texts = [...part.childNodes].filter((n) => n instanceof Text);
        const probe = document.createElement("span");

        // The part's own type on one line, to measure one word.
        probe.style.cssText = "position: absolute; white-space: nowrap";
        part.append(probe);

        const breaks = texts.flatMap((text) => {
          const range = document.createRange();
          const top = (i: number) => {
            range.setStart(text, i);
            range.setEnd(text, i + 1);

            return Math.round(range.getBoundingClientRect().top);
          };
          const value = text.data;
          const found: string[] = [];

          for (let i = 1; i < value.length; i++) {
            if (
              /\S\S/.test(value.slice(i - 1, i + 1)) &&
              top(i) !== top(i - 1)
            ) {
              const start = value.lastIndexOf(" ", i) + 1;
              const end =
                value.indexOf(" ", i) < 0
                  ? value.length
                  : value.indexOf(" ", i);

              probe.textContent = value.slice(start, end);

              if (probe.getBoundingClientRect().width <= inside) {
                found.push(`${value.slice(start, i)}/${value.slice(i, end)}`);
              }
            }
          }

          return found;
        });

        probe.remove();

        return breaks;
      }),
    boxes,
  );

/** Every card link's name broken inside a word that fits the card (#1322). */
const brokenNames = (cards: Locator) =>
  brokenWords(cards.locator("[class*='name' i]"), "a");

// Four cards across put each name in a narrow column beside its picture, so
// names broke inside a word (#1322). German has the longest names.
// Each course gets a voice in the language it teaches, so its spoken games'
// cards are lit and all of them show.
for (const course of [
  { language: "English", pack: PACK, voice: "ko-KR" },
  { language: "German", pack: "en-de", voice: "en-US" },
]) {
  test(`the ARCADE page's game names in ${course.language} break only between words at 1024x768 and 1280x800`, async ({
    page,
  }) => {
    await page.context().addInitScript(fakeSpeech, course.voice);
    await page.context().addCookies([
      {
        name: PACK_COOKIE,
        value: course.pack,
        domain: "localhost",
        path: "/",
      },
    ]);

    for (const size of [
      { width: 1024, height: 768 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/arcade");
      await expect(page.getByRole("main").getByRole("link")).toHaveCount(
        ARCADE_GAMES.length,
      );
      expect(
        await brokenNames(page.getByRole("main").getByRole("link")),
        `at ${String(size.width)}px`,
      ).toEqual([]);
    }
  });
}

// The Learn page's ARCADE list put all its games in one row, so names broke
// inside a word on tablets and desktops (#1337). German has the longest names.
for (const meta of learnCourses().filter((c) =>
  [PACK, "en-de"].includes(c.id),
)) {
  test(`the Learn page's ARCADE cards in ${meta.target.name} for ${meta.base.name} speakers wrap three across at 820x1180 and four at 1280x800, one width each, names breaking only between words`, async ({
    page,
  }) => {
    const cards = page
      .getByRole("region", {
        name: textIn(learnLang(meta))("learn.arcadeHeading"),
      })
      .getByRole("link");

    for (const { across, ...size } of [
      { width: 820, height: 1180, across: 3 },
      { width: 1280, height: 800, across: 4 },
    ]) {
      await page.setViewportSize(size);
      await page.goto(learnPath(meta));
      // The page is drawn on the server, so its cards come all at once.
      await expect(cards.first()).toBeVisible();

      const boxes = await cards.evaluateAll((links) =>
        links.map((link) => link.getBoundingClientRect()),
      );
      const at = `at ${String(size.width)}px`;

      // One row of 66 to 136px cards squeezed the names into narrow strips.
      expect(new Set(boxes.map((b) => Math.round(b.top))).size, at).toBe(
        Math.ceil(boxes.length / across),
      );
      expect(new Set(boxes.map((b) => Math.round(b.width))).size, at).toBe(1);
      expect(boxes[0]?.width, at).toBeGreaterThanOrEqual(180);
      expect(await brokenNames(cards), at).toEqual([]);
      expect(await scrollsSideways(page)).toBe(false);
    }
  });
}

/** How the Learn page's GAMES and words by difficulty are laid out (#1365). */
const learnCardLayout = (page: Page) =>
  page.evaluate(() => {
    const boxesOf = (selector: string) =>
      [...document.querySelectorAll(selector)].map((el) =>
        el.getBoundingClientRect(),
      );
    /** How many boxes each row holds, top to bottom. */
    const perRow = (boxes: DOMRect[]) => {
      const tops = boxes.map((b) => Math.round(b.top));

      return [...new Set(tops)].map(
        (top) => tops.filter((t) => t === top).length,
      );
    };
    const games = boxesOf("[aria-labelledby='learn-games'] li");
    const rows = perRow(games);
    const lastRow = games.slice(-(rows.at(-1) ?? 0));
    const left = Math.min(...games.map((b) => b.left));
    const right = Math.max(...games.map((b) => b.right));
    const lines = [
      ...document.querySelectorAll("[aria-labelledby='learn-words'] li"),
    ].map((line) => {
      const [word, meaning] = [...line.children].map((el) =>
        el.getBoundingClientRect(),
      );
      const end =
        line.getBoundingClientRect().right -
        parseFloat(getComputedStyle(line).paddingRight);

      return {
        text: line.textContent,
        atEnd: Math.abs(end - meaning.right) <= 1,
        // A meaning taller than its word has wrapped: only below the word, never beside it.
        whole: meaning.top >= word.bottom - 1 || meaning.height <= word.height,
      };
    });

    return {
      games: rows,
      // The last row's room before it less the room after it.
      offCentre: Math.round(
        Math.abs(
          (lastRow[0]?.left ?? NaN) -
            left -
            (right - (lastRow.at(-1)?.right ?? NaN)),
        ),
      ),
      pairs: perRow(boxesOf("[aria-labelledby='learn-games'] [class*='tile']")),
      difficulties: perRow(
        boxesOf("[aria-labelledby='learn-words'] div:has(> ul)"),
      ),
      meaningsOffEnd: lines.filter((l) => !l.atEnd).map((l) => l.text),
      meaningsSplit: lines.filter((l) => !l.whole).map((l) => l.text),
    };
  });

// GAMES put five cards in one row and the words by difficulty three narrow
// ones, so their words broke between letters on a tablet (#1365).
for (const meta of learnCourses().filter((c) =>
  [PACK, "en-de"].includes(c.id),
)) {
  test(`the Learn page's GAMES and word cards in ${meta.target.name} for ${meta.base.name} speakers wrap for a tablet at 820x1180 and 1024x768, keep one row at 1280x800, and break only between words`, async ({
    page,
  }) => {
    // Each card holds its sample's own boxes: a tile, an option, a word's line.
    const parts = page.locator(
      "[aria-labelledby='learn-games'] li span, [aria-labelledby='learn-words'] li span",
    );
    const boxes = "[class*='choice'], [class*='tile'], li > span:has(span), li";

    for (const { games, difficulties, ...size } of [
      { width: 820, height: 1180, games: [3, 2], difficulties: [1, 1, 1] },
      { width: 1024, height: 768, games: [3, 2], difficulties: [3] },
      { width: 1280, height: 800, games: [5], difficulties: [3] },
    ]) {
      await page.setViewportSize(size);
      await page.goto(learnPath(meta));
      await expect(parts.first()).toBeVisible();

      const at = `at ${String(size.width)}px`;

      const layout = await learnCardLayout(page);

      expect(layout.offCentre, at).toBeLessThanOrEqual(1);
      expect(layout, at).toMatchObject({
        games,
        pairs: [2, 2, 2],
        difficulties,
        meaningsOffEnd: [],
        meaningsSplit: [],
      });
      expect(await brokenWords(parts, boxes), at).toEqual([]);
      expect(await scrollsSideways(page), at).toBe(false);
    }
  });
}

// The ARCADE page (#1308, #1328): a tile holds its difficulty and an
// account's BEST inside its edge. German has the longest BEST (BESTWERT),
// and only an account has a BEST.
signedIn.describe("the ARCADE page in German", () => {
  const pack = "en-de";

  signedIn(
    "its cards hold an account's BEST at every desktop width",
    async ({ page, signedIn: player }) => {
      await page
        .context()
        .addCookies([
          { name: PACK_COOKIE, value: pack, domain: "localhost", path: "/" },
        ]);
      // An English voice after this file's Korean one, so the two spoken games' cards are lit.
      await page.context().addInitScript(fakeSpeech, "en-US");
      await testDb.insert(bestScore).values(
        ARCADE_GAMES.map((minigameId) => ({
          userId: player.id,
          packId: pack,
          minigameId,
          score: 8888,
        })),
      );

      for (const size of [
        { width: 1024, height: 768 },
        { width: 1180, height: 820 },
        { width: 1280, height: 800 },
        { width: 1440, height: 900 },
      ]) {
        await page.setViewportSize(size);
        await page.goto("/arcade");

        const cards = page.getByRole("main").getByRole("link");

        await expect(cards).toHaveCount(ARCADE_GAMES.length);
        await expect(cards.first()).toContainText("8888");

        // How far any part of a card runs past the card's own edge.
        const over = await cards.evaluateAll((all) =>
          all.map((card) => {
            const box = card.getBoundingClientRect();
            const style = getComputedStyle(card);
            // The card's inner edge: a part on its border is over it too.
            const edge = {
              right: box.right - parseFloat(style.borderRightWidth),
              bottom: box.bottom - parseFloat(style.borderBottomWidth),
            };

            return Math.max(
              0,
              ...[...card.querySelectorAll("*")]
                .filter((part) => {
                  // A badge on the card's corner (its number key, a spoken game's headphones) sits over the edge, and so do the parts drawn inside it.
                  for (
                    let el: Element | null = part;
                    el && el !== card;
                    el = el.parentElement
                  ) {
                    if (getComputedStyle(el).position === "absolute") {
                      return false;
                    }
                  }

                  return true;
                })
                .map((part) => {
                  const b = part.getBoundingClientRect();

                  return Math.max(b.right - edge.right, b.bottom - edge.bottom);
                }),
            );
          }),
        );

        expect(over, `at ${String(size.width)}px`).toEqual(
          ARCADE_GAMES.map(() => 0),
        );
        expect(await scrollsSideways(page)).toBe(false);
      }
    },
  );

  // German has the longest line over the score (WELLE 1 · BESTWERT 8888),
  // and only an account has a BEST; with it the HUD is as tall as without.
  signedIn(
    "the line over an arcade game's score, its stage, wave or bowl then the BEST, keeps to one line at 320 (#1347)",
    async ({ page, signedIn: player }) => {
      const text = textIn("de");
      const best = text("best", { score: "8888" });
      const lines = {
        "/arcade/wordbies": text("wordbies.wave", { n: 1 }),
        "/arcade/letter-soup": text("letterSoup.bowl", { n: 1 }),
        "/arcade/red-pen": text("arcade.stage", { stage: 1 }),
        "/arcade/road-signs": text("arcade.stage", { stage: 1 }),
      };

      await page
        .context()
        .addCookies([
          { name: PACK_COOKIE, value: pack, domain: "localhost", path: "/" },
        ]);
      await testDb.insert(bestScore).values(
        ARCADE_GAMES.map((minigameId) => ({
          userId: player.id,
          packId: pack,
          minigameId,
          score: 8888,
        })),
      );
      await page.setViewportSize({ width: 320, height: 568 });

      for (const [path, name] of Object.entries(lines)) {
        await page.goto(path);
        const line = page.getByText(`${name} · ${best}`, { exact: true });

        await expect(line, path).toBeVisible();
        // One line: no taller than its own text.
        expect(
          await line.evaluate(
            (el) =>
              el.getBoundingClientRect().height <
              1.5 * parseFloat(getComputedStyle(el).fontSize),
          ),
          path,
        ).toBe(true);
        expect(await scrollsSideways(page)).toBe(false);
      }
    },
  );
});

// Scene names and counts fell out of the fixed-height cards at 320px (#1324). A guest's SIGN IN is the widest button.
for (const pack of ["ja-en", "en-de"]) {
  test.describe(`the story list in ${pack}`, () => {
    test.beforeEach(async ({ context }) => {
      await context.addCookies([
        { name: PACK_COOKIE, value: pack, domain: "localhost", path: "/" },
      ]);
    });

    test("keeps every scene card's text inside the card and clear of its button on a phone", async ({
      page,
    }) => {
      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 693 });
        await page.goto("/story");

        const cards = page.getByRole("main").getByRole("listitem");

        await expect(cards.first()).toBeVisible();

        const wrong = await cards.evaluateAll((items) =>
          items.flatMap((item) => {
            const card = item.firstElementChild;
            const button = card?.lastElementChild;

            if (!card || !button) {
              return ["a card with no button"];
            }

            const box = card.getBoundingClientRect();
            const chip = button.getBoundingClientRect();

            return [...card.querySelectorAll("span")]
              .filter((part) => !button.contains(part))
              .flatMap((part) => {
                const b = part.getBoundingClientRect();

                if (b.width === 0) {
                  return [];
                }

                const outside =
                  b.top < box.top ||
                  b.bottom > box.bottom ||
                  b.left < box.left ||
                  b.right > box.right;
                const overButton =
                  b.left < chip.right &&
                  b.right > chip.left &&
                  b.top < chip.bottom &&
                  b.bottom > chip.top;

                return outside || overButton ? [part.textContent] : [];
              });
          }),
        );

        expect(wrong, `at ${String(width)}px`).toEqual([]);
      }
    });
  });
}
