import {
  AVALANCHE,
  DEFAULT_DIFFICULTY,
  fuseForStage,
  LISTENING,
  RULES,
} from "@fluency-arcade/core/config/game";
import { beatsPerMinute } from "@fluency-arcade/core/game/minigames/listening/danceOff";
import {
  avalancheAt,
  avalanchePace,
} from "@fluency-arcade/core/game/minigames/typing-race/avalanche";
import { en } from "@fluency-arcade/core/i18n/en";
import type { Locator, Page } from "@playwright/test";
import { expect } from "@playwright/test";

import {
  answersTo,
  gapAnswers,
  LANGS,
  meaningsOf,
  sentenceWords,
  targetFor,
} from "./fixtures/answers";
import { setChip } from "./fixtures/chips";
import {
  band,
  fastForwardTo,
  gameOver,
  hearts,
  openGame,
  openGameFromHub,
  playToGameOver,
  stageBar,
  startAgain,
  startDuel,
} from "./fixtures/duel";
import { test } from "./fixtures/guest";
import { lastRate, lastSaid, numberDigits } from "./fixtures/heard";
import { expectHydrated } from "./fixtures/hydration";
import { macKoreanCalls, replayIme } from "./fixtures/macKorean";
import { startPractice } from "./fixtures/practice";
import { accountChip, test as signedIn } from "./fixtures/signedIn";
import { escapeRegExp, t } from "./fixtures/text";

/**
 * Each solo minigame from START to game over: one right answer, one wrong
 * one, the fuse running out on the hearts left, then START again. The games
 * on the ARCADE page are played as a guest; the practice games, off it, as
 * a practice duel from the hub's practice chooser (ADR 0031).
 */

/** The round's prompt: the first paragraph on the board. */
/** Stik's game over tip, once it says `line`: the live region holding only that line, not the game over panel around it. */
const coachSays = (page: Page, line: string) =>
  page
    .getByRole("status")
    .filter({ hasText: new RegExp(`^${escapeRegExp(line)}$`) });

const prompt = (page: Page) =>
  page.getByRole("main").getByRole("paragraph").first();

/** After one wrong answer, plays on to game over and starts again. */
async function finish(page: Page) {
  await expect(hearts(page, RULES.startHearts - 1)).toBeVisible();
  await playToGameOver(page, RULES.startHearts - 1);
  await startAgain(page);
}

signedIn("Word Strike", async ({ page, signedIn: player }) => {
  const input = page.getByRole("textbox", { name: en.inputLabel });
  const go = page.getByRole("button", { name: en.go });

  await startPractice(page, player.id, "word-strike");
  await expect(page.getByRole("img", { name: `${en.score} 0` })).toBeVisible();
  await expect(go).toBeEnabled();
  await input.fill(targetFor(await prompt(page).innerText()));
  await go.click();
  // Every item a practice duel asks was missed: a right answer is a comeback.
  await expect(band(page, en.comeback)).toBeVisible();
  await expect(
    page.getByRole("img", { name: new RegExp(`^${en.score} [1-9]\\d*$`) }),
  ).toBeVisible();

  await expect(go).toBeEnabled();
  await input.fill("zzzz");
  await go.click();
  await expect(band(page, en.wrong)).toBeVisible();
  await finish(page);
});

/** A choice minigame's answer buttons: every button on the board but the bar's. */
const choices = (page: Page) =>
  page
    .getByRole("main")
    .getByRole("button")
    .and(page.locator(":not([aria-label])"))
    .filter({ hasNotText: en.start });

/**
 * Picks the right option, then in the next round a wrong one. `rightAnswers`
 * reads the round on the board and says which answers it takes.
 */
async function answerChoices(
  page: Page,
  options: Locator,
  rightAnswers: () => Promise<string[]>,
) {
  const pick = async (right: boolean) => {
    await expect(options.first()).toBeEnabled();
    const accepted = await rightAnswers();
    // Each option's name: its text without the key number in front.
    const names = await options.evaluateAll((buttons) =>
      buttons.map((b) =>
        b.textContent.replace(
          b.querySelector("[aria-hidden='true']")?.textContent ?? "",
          "",
        ),
      ),
    );
    const index = names.findIndex((n) => accepted.includes(n) === right);

    if (index < 0) {
      throw new Error(
        `No ${right ? "right" : "wrong"} answer in ${names.join(", ")}`,
      );
    }

    await options.nth(index).click();
    await expect(
      right ? stageBar(page, 1) : hearts(page, RULES.startHearts - 1),
    ).toBeVisible();

    if (!right) {
      // The wrong pick struck, the right one shown beside it (round 68).
      await expect(options.nth(index).locator("s")).toHaveText(
        names[index]?.trim() ?? "",
      );
      await expect(
        options.nth(names.findIndex((n) => accepted.includes(n))),
      ).toHaveClass(/choiceReveal/);
    }
  };

  await pick(true);
  await pick(false);
}

signedIn("Gap Guard", async ({ page, signedIn: player }) => {
  await startPractice(page, player.id, "gap-guard");
  // The sentence with its gap, then its translation.
  await answerChoices(page, choices(page), async () =>
    gapAnswers(
      await page.getByRole("main").getByRole("paragraph").nth(1).innerText(),
    ),
  );
  await finish(page);
});

signedIn("Multiple choice", async ({ page, signedIn: player }) => {
  await startPractice(page, player.id, "multiple-choice");
  // It asks both ways: a meaning or a Spanish word.
  await answerChoices(page, choices(page), async () =>
    answersTo(await prompt(page).innerText()),
  );
  await finish(page);
});

test("Dance-off: Listening as an arcade game", async ({ page }) => {
  await openGame(page, en.modes.listening);
  await setChip(page, en.difficulty.label, en.difficulty.names.easy);
  await page.getByRole("button", { name: en.start }).click();
  // EASY (#1250): four meanings to pick from, nothing to type, at EASY's beat.
  await expect(
    page
      .getByRole("group", { name: en.listening.meaningPicksLabel })
      .getByRole("button")
      .first(),
  ).toBeEnabled();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await expect(
    page.getByText(
      t("danceOff.bpm", {
        bpm: beatsPerMinute(fuseForStage("words-pick", 1, "easy")),
      }),
    ),
  ).toBeVisible();
  // Said in the device's own voice for the pack's language: the fake es-ES
  // voice is marked default, so only `lang` is set, no voice (#838, #926).
  expect(
    await page.evaluate(() =>
      "e2eVoices" in window && Array.isArray(window.e2eVoices)
        ? (window.e2eVoices as unknown[]).at(-1)
        : null,
    ),
  ).toEqual({ lang: "es", voice: null });

  await fastForwardTo(page, band(page, en.danceOff.late));
  await expect(hearts(page, RULES.startHearts - 1)).toBeVisible();
  await playToGameOver(page, RULES.startHearts - 1);
  // The result shows the score as the HUD does: four digits, zero-padded.
  await expect(
    page.getByText(
      new RegExp(
        `^${en.danceOff.result.replace("{score}", "\\d{4}").replace("{stage}", "\\d+")}`,
      ),
    ),
  ).toBeVisible();
  await startAgain(page);
});

/**
 * Each kind of Ticket office round (Numbers), dealt for sure: every random
 * pick is `random`, and a pack with sums and prices picks its kind from TIME,
 * DATE, SUM and PRICE in that order. A right answer prints the ticket PAID, a
 * wrong one VOID with what it was.
 */
for (const [kind, random] of [
  ["time", 0.1],
  ["date", 0.3],
  ["sum", 0.6],
  ["price", 0.9],
] as const) {
  test(`Ticket office: ${kind}`, async ({ page }) => {
    const boxes = page.getByRole("main").getByRole("textbox");

    await page.addInitScript((r) => {
      Math.random = () => r;
    }, random);
    await startDuel(page, en.modes.numbers);
    await expect(
      page.getByText(en.numbers.kinds[kind], { exact: true }),
    ).toBeVisible();
    await expect(boxes).toBeEditable();
    // Spanish writes its prompts out in words, as said (#880); a sum said "siete más cinco" is shown "siete + cinco" (#964).
    const written = page.getByText(
      (await lastSaid(page)).replace(" más ", " + ").replace(" menos ", " − "),
      { exact: true },
    );

    await expect(written).toBeVisible();
    await boxes.fill(await numberDigits(page));
    await boxes.press("Enter");
    await expect(band(page, en.numbers.right)).toBeVisible();
    await expect(page.getByText(en.numbers.paid)).toBeVisible();
    // Once the round is over the bubble still shows what was said.
    await expect(written).toBeVisible();

    // The next round: PAID is gone. No time or date is written 99:99, no sum makes 9999 and no price in euros costs it.
    await expect(page.getByText(en.numbers.paid)).toBeHidden();
    await boxes.fill("9999");
    await boxes.press("Enter");
    await expect(
      band(page, t("numbers.wrong", { answer: "" }).trim()),
    ).toBeVisible();
    await expect(page.getByText(en.numbers.void)).toBeVisible();
    await expect(page.getByText(/^IT WAS/)).toBeVisible();
    await expect(hearts(page, RULES.startHearts - 1)).toBeVisible();
    await playToGameOver(page, RULES.startHearts - 1);
    // NO TICKET strikes what was typed under the answer, and says TOO SLOW for the rest (round 68).
    const missed = gameOver(page).getByRole("listitem");

    await expect(missed.first().locator("s")).toHaveText(/^99\D?99$/);
    await expect(missed.last()).toContainText(en.tooSlowShort);
    await startAgain(page);
  });
}

test("Ticket office keeps the answer box focused and editable between rounds, and drops what is typed then", async ({
  page,
}) => {
  const boxes = page.getByRole("main").getByRole("textbox");

  // Every round a time.
  await page.addInitScript(() => {
    Math.random = () => 0.1;
  });
  await startDuel(page, en.modes.numbers);
  await expect(boxes).toBeEditable();
  await boxes.fill(await numberDigits(page));
  await boxes.press("Enter");
  await expect(page.getByText(en.numbers.paid)).toBeVisible();

  // The round stays over while the test types: a read-only field would close a phone's keyboard (#1217).
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 50));
  await expect(page.getByText(en.numbers.paid)).toBeVisible();
  await expect(boxes).toBeFocused();
  await expect(boxes).toBeEditable();
  await boxes.pressSequentially("12");
  await expect(boxes).toHaveValue(/^\d{4}$/);

  await page.clock.resume();
  await expect(page.getByText(en.numbers.paid)).toBeHidden();
  await expect(boxes).toBeFocused();
  await expect(boxes).toHaveValue("");
});

test("Ticket office: a date typed month then day is PAID", async ({ page }) => {
  const boxes = page.getByRole("main").getByRole("textbox");

  await page.addInitScript(() => {
    Math.random = () => 0.3;
  });
  await startDuel(page, en.modes.numbers);
  await expect(
    page.getByText(en.numbers.kinds.date, { exact: true }),
  ).toBeVisible();
  await expect(boxes).toBeEditable();
  const dayMonth = await numberDigits(page);

  await boxes.fill(dayMonth.slice(2) + dayMonth.slice(0, 2));
  await boxes.press("Enter");
  await expect(band(page, en.numbers.right)).toBeVisible();
  await expect(page.getByText(en.numbers.paid)).toBeVisible();
});

test("Ticket office: a traveller served, the next out of patience, then NO TICKET at game over", async ({
  page,
}) => {
  const boxes = page.getByRole("main").getByRole("textbox");

  // Every round a time.
  await page.addInitScript(() => {
    Math.random = () => 0.1;
  });
  await startDuel(page, en.modes.numbers);
  await expect(boxes).toBeEditable();
  await boxes.fill(await numberDigits(page));
  await boxes.press("Enter");
  await expect(page.getByText(en.numbers.paid)).toBeVisible();

  // The next traveller runs out of patience: their ticket is VOID and a heart breaks.
  await expect(page.getByText(en.numbers.paid)).toBeHidden();
  await fastForwardTo(page, page.getByText(en.numbers.void));
  await expect(hearts(page, RULES.startHearts - 1)).toBeVisible();

  await playToGameOver(page, RULES.startHearts - 1);
  await expect(
    page.getByRole("heading", {
      name: t("numbers.noTicket", { n: RULES.startHearts }),
    }),
  ).toBeVisible();
  await expect(page.getByText(t("numbers.served", { n: 1 }))).toBeVisible();
  await expect(page.getByText(/ · SERVED 1$/)).toBeVisible();
  // Ticket office keeps no word history: a guest is asked to sign in, never promised a practice list.
  await expect(coachSays(page, en.coach.guest)).toBeVisible();
  await expect(page.getByText(/practice list/)).toHaveCount(0);
});

signedIn(
  "Ticket office: with no new best, an account's game over tip names no word and no Wordbook",
  async ({ page }) => {
    const boxes = page.getByRole("main").getByRole("textbox");

    await page.goto("/");
    // The loaded hub, not its loading state: a card tapped as one replaces the other is lost (#1272).
    await expect(accountChip(page)).toBeVisible();
    await openGameFromHub(page, en.modes.numbers);
    await page.getByRole("button", { name: en.start }).click();
    await expect(boxes).toBeEditable();
    await playToGameOver(page, RULES.startHearts);

    await expect(coachSays(page, en.coach.overUnkept)).toBeVisible();
    await expect(page.getByText(en.coach.overGeneral)).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: en.wordbook.gameOverLink }),
    ).toHaveCount(0);
  },
);

test("Ticket office: SLOWER and S say it slower, Space again while the ticket is empty", async ({
  page,
  isMobile,
}) => {
  const boxes = page.getByRole("main").getByRole("textbox");

  await startDuel(page, en.modes.numbers);
  await expect(boxes).toBeEditable();
  const said = await lastSaid(page);

  await page.getByRole("button", { name: en.listening.slowerAria }).click();
  await expect.poll(() => lastRate(page)).toBe(LISTENING.slowerRate);
  await expect.poll(() => lastSaid(page)).toBe(said);
  test.skip(isMobile, "Space and S are a keyboard's.");

  await boxes.press(" ");
  await expect.poll(() => lastRate(page)).toBe(1);

  // The answer is digits, so S says it slower even once something is typed.
  await boxes.press("1");
  await boxes.press("s");
  await expect.poll(() => lastRate(page)).toBe(LISTENING.slowerRate);
  await expect(boxes).toHaveValue("1");
});

test.describe("Ticket office in Japanese", () => {
  test.use({ guestPack: "ja-en", voiceLang: "ja-JP" });

  /**
   * A Japanese keyboard in hiragana mode types full-width digits (１５４５):
   * each counts as its digit, so the boxes fill and the answer is right (#921).
   */
  test("writes a time out in kanji, as said, and takes digits typed full-width", async ({
    page,
  }) => {
    const boxes = page.getByRole("main").getByRole("textbox");

    // Every round a time.
    await page.addInitScript(() => {
      Math.random = () => 0.1;
    });
    await startDuel(page, en.modes.numbers);
    await expect(
      page.getByText(en.numbers.kinds.time, { exact: true }),
    ).toBeVisible();
    await expect(boxes).toBeEditable();

    // Japanese writes its prompts out in kanji numerals (#990).
    const said = await lastSaid(page);

    // Read without the joiners that hold each unit on one line.
    expect(said.replaceAll("\u2060", "")).toMatch(/^午[前後]\D+時\D*$/);
    await expect(page.getByText(said, { exact: true })).toBeVisible();

    const digits = await numberDigits(page);

    await boxes.focus();
    await page.keyboard.insertText(
      digits.replace(/\d/g, (d) =>
        String.fromCharCode(d.charCodeAt(0) + 0xfee0),
      ),
    );
    await expect(boxes).toHaveValue(digits);
    await boxes.press("Enter");
    await expect(band(page, en.numbers.right)).toBeVisible();
    await expect(page.getByText(en.numbers.paid)).toBeVisible();
  });
});

test.describe("Ticket office in Korean", () => {
  // Counters are in the Korean, Japanese and Chinese packs only, and every pack writes its prompts out (#878, #991).
  test.use({ guestPack: "ko-en", voiceLang: "ko-KR" });

  /**
   * Korean picks its kind from TIME, DATE, SUM, PRICE and COUNT in that
   * order, so every random pick at 0.9 deals a COUNT of 10 of the last
   * counter's word.
   */
  test("writes a count out in words in the bubble, as said, answered with how many", async ({
    page,
  }) => {
    const box = page.getByRole("main").getByRole("textbox");

    await page.addInitScript(() => {
      Math.random = () => 0.9;
    });
    await startDuel(page, en.modes.numbers);
    await expect(
      page.getByText(en.numbers.kinds.count, { exact: true }),
    ).toBeVisible();
    await expect(page.getByText(en.numbers.asks.count)).toBeVisible();
    await expect(box).toBeEditable();

    const said = await lastSaid(page);
    const written = page.getByText(said, { exact: true });

    expect(said).toMatch(/^\S+ 열 권$/);
    await expect(written).toBeVisible();
    await expect(
      page.getByRole("button", { name: en.numbers.replayAria.count }),
    ).toBeVisible();
    await box.fill("10");
    await box.press("Enter");
    await expect(band(page, en.numbers.right)).toBeVisible();
    // Once the round is over the bubble still shows what was said.
    await expect(written).toBeVisible();

    // The next round: PAID is gone (the box stays editable between rounds, #1217).
    await expect(page.getByText(en.numbers.paid)).toBeHidden();
    await box.fill("99");
    await box.press("Enter");
    await expect(
      band(page, t("numbers.wrong", { answer: "" }).trim()),
    ).toBeVisible();
    await expect(written).toBeVisible();
    await finish(page);
  });
});

signedIn("Sentence building", async ({ page, signedIn: player }) => {
  const tiles = page.getByRole("group", { name: en.sentence.tileRow });

  /** Places the round's tiles in the sentence's order, or back to front, checks it, and returns its translation. */
  const build = async (order: "right" | "reversed") => {
    await expect(tiles.getByRole("button").first()).toBeEnabled();
    const translation = await prompt(page).innerText();
    // CHECK ends the tile row (#1305), so it is left out of the tiles.
    const words = sentenceWords(
      translation,
      await tiles
        .getByRole("button")
        .filter({ hasNotText: en.sentence.check })
        .allTextContents(),
    );

    for (const word of order === "right" ? words : words.reverse()) {
      await tiles
        .getByRole("button", { name: word, exact: true })
        .first()
        .click();
    }

    await page.getByRole("button", { name: en.sentence.check }).click();

    return translation;
  };

  await startPractice(page, player.id, "sentence-building");
  const first = await build("right");

  // Every item a practice duel asks was missed: a right answer is a comeback.
  await expect(band(page, en.comeback)).toBeVisible();

  // The next round's sentence.
  await expect(prompt(page)).not.toHaveText(first);
  await build("reversed");
  await expect(band(page, en.wrong)).toBeVisible();
  await finish(page);
});

signedIn("Matching Pairs", async ({ page, signedIn: player }) => {
  const board = page.getByRole("group", { name: en.matchBoardLabel });
  // Each tile is in Spanish or English; a cognate ("horrible") is both.
  const spanish = board.locator(`button[lang='${LANGS.target}']`);
  const english = board.locator(`button[lang='${LANGS.base}']`);
  const tile = (side: Locator, name: string) =>
    side.getByText(name, { exact: true });

  await startPractice(page, player.id, "matching-pairs");
  await expect(spanish.first()).toBeEnabled();
  const words = await spanish.allInnerTexts();
  const meanings = await english.allInnerTexts();
  const meaningOf = (word: string) =>
    meaningsOf(word).find((m) => meanings.includes(m));
  const word = words.find(meaningOf) ?? "";
  const meaning = meaningOf(word);

  if (!meaning) {
    throw new Error(
      `No pair on the board: ${[...words, ...meanings].join(", ")}`,
    );
  }

  await tile(spanish, word).click();
  await tile(english, meaning).click();
  await expect(tile(spanish, word)).toBeDisabled();

  // Another Spanish word with a meaning that isn't its own: a wrong pair.
  const other = words.find((w) => w !== word) ?? "";
  const notItsMeaning = meanings.find(
    (m) => m !== meaning && !meaningsOf(other).includes(m),
  );

  if (!notItsMeaning) {
    throw new Error(`No wrong pair on the board: ${meanings.join(", ")}`);
  }

  await tile(spanish, other).click();
  await tile(english, notItsMeaning).click();
  await finish(page);
});

test("Typing race", async ({ page }) => {
  // The text, empty for the countdown: its words come at GO.
  const text = page
    .locator("label")
    .filter({ hasText: en.race.textLabel })
    .locator(`[lang='${LANGS.target}']`);
  const input = page.getByRole("textbox", { name: en.race.inputLabel });

  await startDuel(page, en.modes["typing-race"]);
  await expect(text.locator(":scope > span").first()).toBeVisible();
  await expectHydrated(input);
  // Each word of the text is its own span.
  const first = await text.locator(":scope > span").first().innerText();

  await input.pressSequentially(`${first} zzzz `);
  // One word right of two finished.
  await expect(
    page.getByRole("img", { name: t("race.accuracyAria", { n: 50 }) }),
  ).toBeVisible();
  // Nothing more typed: the snow catches Stik well inside the minute.
  await page.clock.fastForward(60_000);
  await fastForwardTo(page, page.getByText(en.gameOver));
  await page.getByRole("button", { name: en.start }).click();
  await expect(input).toBeEditable();
});

test("Avalanche run has no time limit: past 1:00 the slope keeps getting steeper until the snow catches Stik", async ({
  page,
}) => {
  const text = page
    .locator("label")
    .filter({ hasText: en.race.textLabel })
    .locator(`[lang='${LANGS.target}']`);
  const input = page.getByRole("textbox", { name: en.race.inputLabel });
  const band = (n: number) =>
    page.getByRole("status").getByText(t("race.checkpoint", { n }));
  const clock = page.getByRole("timer");

  await startDuel(page, en.modes["typing-race"]);
  await expect(text.locator(":scope > span").first()).toBeVisible();
  await expectHydrated(input);
  // The clock holds between bursts, so each word lands when the test says.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  // Four words right every 5 s outrun a guest's set pace past 1:20, its
  // fourth checkpoint (the bursts land up to a few seconds later than
  // planned here).
  const burstMs = 5000;
  const perBurst = 4;
  const lastMs = AVALANCHE.checkpointEveryMs * 4;
  const counted = Array.from(
    { length: (lastMs / burstMs) * perBurst },
    (_, word) => ({
      word,
      part: 0,
      right: true,
      endedAt: burstMs * (Math.floor(word / perBurst) + 1) + 1000,
    }),
  );

  expect(
    avalancheAt(
      { startedAt: 0, counted },
      avalanchePace(null, DEFAULT_DIFFICULTY),
      lastMs + burstMs,
    ).caughtAt,
  ).toBeNull();

  let typed = 0;
  const burst = async () => {
    const words = await text.locator(":scope > span").allInnerTexts();

    await input.pressSequentially(
      `${words.slice(typed, typed + perBurst).join(" ")} `,
    );
    typed += perBurst;
    await expect(input).toHaveValue("");
  };
  // Bursts up to a few seconds before checkpoint `n`, then one second at a
  // time until its STEEPER! band shows (it stays up longer than a second).
  const burstsTo = async (n: number) => {
    const bursts = (AVALANCHE.checkpointEveryMs * n) / burstMs - 1;

    while (typed / perBurst < bursts) {
      await page.clock.fastForward(burstMs);
      await burst();
    }

    await fastForwardTo(page, band(n));
  };

  // 1:00 survived: no time limit, the third checkpoint.
  await burstsTo(3);
  await expect(clock).toHaveText(/1:0\d/);
  await expect(page.getByText(en.gameOver)).toHaveCount(0);
  await burst();
  // 1:20: steeper again.
  await burstsTo(4);
  await expect(clock).toHaveText(/1:2\d/);
  // Nothing more typed: the snow catches Stik, and game over shows how long
  // he lasted.
  await fastForwardTo(page, page.getByText(en.gameOver));
  await expect(
    page.getByRole("status").getByText(en.race.caught, { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(new RegExp(t("race.lasted", { time: "1:[2-9]\\d" }))),
  ).toBeVisible();
});

test("Avalanche run: the slope gets steeper, the lead meter empties, and the first catch ends the run", async ({
  page,
}) => {
  const start = page.getByRole("button", { name: en.start });
  const meter = (n: number) =>
    page.getByRole("img", {
      name: t("race.leadAria", { n, max: AVALANCHE.maxLead }),
    });
  const beat = (text: string) =>
    page.getByRole("status").getByText(text, { exact: true });
  const text = page
    .locator("label")
    .filter({ hasText: en.race.textLabel })
    .locator(`[lang='${LANGS.target}']`);
  const input = page.getByRole("textbox", { name: en.race.inputLabel });

  await openGame(page, en.modes["typing-race"]);
  await expectHydrated(start);
  // No lead meter on the ready screen or through the countdown (#962).
  await expect(meter(AVALANCHE.maxLead)).toBeHidden();
  // Paused before START, the run starts at a moment the test knows. The ready
  // screen runs no clock, so pausing a minute ahead jumps over nothing, and no
  // runner is slow enough for that minute to be past by the time it pauses.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60_000));
  await start.click();

  // Each beat of the countdown is on screen before the clock moves to the next.
  for (let n = RULES.countdownFrom - 1; n > 0; n--) {
    await page.clock.fastForward(RULES.countdownBeatMs);
    await expect(beat(String(n))).toBeVisible();
  }

  await page.clock.fastForward(RULES.countdownBeatMs);
  await expect(beat(en.countdownGo)).toBeVisible();
  await expect(meter(AVALANCHE.maxLead)).toBeHidden();
  await page.clock.fastForward(RULES.countdownGoMs);
  await expect(text.locator(":scope > span").first()).toBeVisible();
  await expectHydrated(input);
  // Stik sets off with his whole lead, shown by its pips alone.
  await expect(meter(AVALANCHE.maxLead)).toBeVisible();
  await expect(meter(AVALANCHE.maxLead)).toHaveText("");
  // At a guest's set pace, three words typed right halfway to the first
  // checkpoint keep Stik ahead of the wave until it, and no further.
  const first = AVALANCHE.checkpointEveryMs;
  const pace = avalanchePace(null, DEFAULT_DIFFICULTY);
  const counted = [0, 1, 2].map((word) => ({
    word,
    part: 0,
    right: true,
    endedAt: first / 2,
  }));
  const { caughtAt } = avalancheAt({ startedAt: 0, counted }, pace, 60_000);

  expect(caughtAt).toBeGreaterThan(first);
  await page.clock.fastForward(first / 2);
  const words = await text.locator(":scope > span").allInnerTexts();

  await input.pressSequentially(`${words.slice(0, 3).join(" ")} `);
  await expect(input).toHaveValue("");
  // 0:20 survived: the first checkpoint, still ahead.
  await page.clock.fastForward(first / 2);
  await expect(
    page.getByRole("status").getByText(en.race.steeper),
  ).toBeVisible();
  // The wave catches Stik (a tick after it, inside his tumble), and that is
  // the end of the run.
  await page.clock.fastForward(
    (caughtAt ?? 0) - first + AVALANCHE.tumbleMs / 2,
  );
  await expect(page.getByText(en.race.caughtPop)).toBeVisible();
  await expect(meter(0)).toBeVisible();
  await fastForwardTo(page, page.getByText(en.gameOver));
  await expect(
    page.getByRole("status").getByText(en.race.caught, { exact: true }),
  ).toBeVisible();
});

test.describe("Avalanche run in Korean", () => {
  test.use({ guestPack: "ko-en", voiceLang: "ko-KR" });

  test("takes words typed with the Mac's Korean input method", async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName !== "chromium",
      "Replayed through Chromium's input method handling",
    );
    const text = page
      .locator("label")
      .filter({ hasText: en.race.textLabel })
      .locator("[lang='ko']");
    const input = page.getByRole("textbox", { name: en.race.inputLabel });

    // A seeded draw, so a failure replays with the same words (a constant
    // Math.random stalls the draw). The replay covers double finals across
    // syllables, vowels typed as two keys and finals the next syllable takes.
    await page.addInitScript(() => {
      let seed = 10;

      Math.random = () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);

        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    });
    await startDuel(page, en.modes["typing-race"]);
    await page.getByRole("button", { name: en.keyboardTip.done }).click();
    await expect(text.locator(":scope > span").first()).toBeVisible();
    await expectHydrated(input);
    await expect(input).toBeFocused();
    // The run's first words up to the first with punctuation: the replay
    // types Hangul syllables only, and a sentence ends with its . or ?.
    const shown = await text.locator(":scope > span").allInnerTexts();
    const hangul = shown.findIndex((word) => !/^[가-힣]+$/u.test(word));
    const words = shown.slice(0, Math.min(3, hangul < 0 ? 3 : hangul));

    expect(words.length).toBeGreaterThan(0);

    for (const word of words) {
      await replayIme(page, macKoreanCalls(word));
      // Space finished the word, so the field is left empty for the next.
      await expect(input).toHaveValue("");
    }

    // Every word was finished as shown.
    await expect(
      page.getByRole("img", { name: t("race.accuracyAria", { n: 100 }) }),
    ).toBeVisible();
  });
});

test.describe("Avalanche run in Japanese", () => {
  test.use({ guestPack: "ja-en", voiceLang: "ja-JP" });

  test("counts a sentence's words as they are typed, before its Space (#1375)", async ({
    page,
  }) => {
    const text = page
      .locator("label")
      .filter({ hasText: en.race.textLabel })
      .locator("[lang='ja']");
    const input = page.getByRole("textbox", { name: en.race.inputLabel });

    await startDuel(page, en.modes["typing-race"]);
    await page.getByRole("button", { name: en.keyboardTip.done }).click();
    await expect(text.locator(":scope > span").first()).toBeVisible();
    await expectHydrated(input);
    // The whole sentence is one span, typed as it is written.
    const sentence = await text.locator(":scope > span").first().innerText();

    await input.pressSequentially(sentence);
    // Still being typed, and its words already count.
    await expect(input).toHaveValue(sentence);
    await expect(
      page.getByRole("img", { name: /^[1-9]\d* words? per minute$/ }),
    ).toBeVisible();
  });
});

test("Typing race counts every letter typed at speed", async ({ page }) => {
  const text = page
    .locator("label")
    .filter({ hasText: en.race.textLabel })
    .locator(`[lang='${LANGS.target}']`);
  const input = page.getByRole("textbox", { name: en.race.inputLabel });

  await startDuel(page, en.modes["typing-race"]);
  await expect(text.locator(":scope > span").first()).toBeVisible();
  await expectHydrated(input);
  // Whatever text was dealt: a letter after an accent is covered by raceCaret's unit test.
  const right = (await text.locator(":scope > span").allInnerTexts()).slice(
    0,
    4,
  );

  await input.pressSequentially(`${right.join(" ")} zzzz `);
  // Every word typed right is right: only the last one is wrong.
  const n = Math.round((right.length / (right.length + 1)) * 100);

  await expect(
    page.getByRole("img", { name: t("race.accuracyAria", { n }) }),
  ).toBeVisible();
});
